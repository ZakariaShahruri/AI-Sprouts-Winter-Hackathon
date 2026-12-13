import { connection } from "next/server";

import { callJson } from "@/lib/ai/client";
import { isMockMode } from "@/lib/ai/env";
import {
  fixtureIdFor,
  mockKeys,
  registerFixtureMocks,
} from "@/lib/ai/mock-fixtures";
import {
  IDEAS_MAX_TOKENS,
  IdeasModelOutputSchema,
  buildIdeasPrompt,
  cleanIdeas,
  describeProblems,
  isShowable,
  pickIdeas,
  type RawGift,
} from "@/lib/prompts/ideas";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import {
  IdeasRequestSchema,
  IdeasResponseSchema,
  type IdeasRequest,
  type IdeasResponse,
} from "@/lib/schemas";

const RATE_LIMIT = { limit: 10, windowMs: 60_000 };
const limiter = createRateLimiter(RATE_LIMIT);

/** Error codes the UI can switch on. */
type IdeasErrorCode = "bad_request" | "rate_limited" | "ideas_unavailable";

function errorResponse(
  code: IdeasErrorCode,
  message: string,
  status: number,
  headers?: HeadersInit,
): Response {
  return Response.json({ error: code, message }, { status, headers });
}

type ParsedBody = { ok: true; data: IdeasRequest } | { ok: false };

async function parseBody(request: Request): Promise<ParsedBody> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false };
  }
  const result = IdeasRequestSchema.safeParse(body);
  return result.success ? { ok: true, data: result.data } : { ok: false };
}

async function askModel(
  ideasRequest: IdeasRequest,
  retryNote: string | undefined,
  signal: AbortSignal,
): Promise<RawGift[]> {
  const prompt = buildIdeasPrompt(ideasRequest, retryNote);
  const output = await callJson(IdeasModelOutputSchema, {
    role: "ideas",
    system: prompt.system,
    messages: prompt.messages,
    maxTokens: IDEAS_MAX_TOKENS,
    signal,
    mockKey: mockKeys.ideas(fixtureIdFor(ideasRequest.recipient)),
  });
  return output.gifts;
}

class NotEnoughIdeasError extends Error {
  constructor() {
    super("Not enough usable gift ideas after a re-ask");
    this.name = "NotEnoughIdeasError";
  }
}

/**
 * Asks once, drops anything over budget or repeated, and if what's left is
 * too thin (under four gifts or a missing category) asks once more with a
 * note. The two answers are pooled, so good gifts from the first survive.
 */
async function findIdeas(
  ideasRequest: IdeasRequest,
  signal: AbortSignal,
): Promise<IdeasResponse> {
  const budget = ideasRequest.recipient.budget;

  const first = await askModel(ideasRequest, undefined, signal);
  let cleaned = cleanIdeas(first, budget);

  if (!isShowable(cleaned.gifts)) {
    const note = describeProblems(cleaned, budget);
    const second = await askModel(ideasRequest, note, signal);
    cleaned = cleanIdeas([...first, ...second], budget);
  }

  if (!isShowable(cleaned.gifts)) throw new NotEnoughIdeasError();

  const result = IdeasResponseSchema.safeParse({
    gifts: pickIdeas(cleaned.gifts),
  });
  if (!result.success) throw new NotEnoughIdeasError();
  return result.data;
}

export async function POST(request: Request): Promise<Response> {
  // Run on every request, never at build time.
  await connection();

  const rate = limiter.check(clientIp(request.headers));
  if (!rate.allowed) {
    const retryAfter = String(Math.max(1, Math.ceil(rate.retryAfterMs / 1000)));
    return errorResponse(
      "rate_limited",
      "Too many requests. Wait a moment and try again.",
      429,
      { "Retry-After": retryAfter },
    );
  }

  const body = await parseBody(request);
  if (!body.ok) {
    return errorResponse(
      "bad_request",
      "The request needs a valid recipient.",
      400,
    );
  }

  if (isMockMode()) registerFixtureMocks();

  try {
    const ideas = await findIdeas(body.data, request.signal);
    return Response.json(ideas);
  } catch (error) {
    // Only the error type is logged: never prompts, replies or recipients.
    console.error(
      "ideas failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return errorResponse(
      "ideas_unavailable",
      "The elves couldn't find gift ideas this time.",
      502,
    );
  }
}
