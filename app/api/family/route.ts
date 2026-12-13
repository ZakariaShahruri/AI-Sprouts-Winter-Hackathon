import { connection } from "next/server";

import { callJson } from "@/lib/ai/client";
import { isMockMode } from "@/lib/ai/env";
import { registerMockJson } from "@/lib/ai/mock";
import { copy } from "@/lib/copy";
import { allFamilyFriendly } from "@/lib/content-guard";
import {
  FAMILY_MAX_TOKENS,
  FAMILY_TIMEOUT_MS,
  buildFamilyPrompt,
} from "@/lib/family/prompt";
import { evenSplit, isValidAllocation } from "@/lib/family/resolve";
import {
  FamilyModelOutputSchema,
  FamilyRequestSchema,
  type FamilyAllocation,
  type FamilyRequest,
} from "@/lib/family/schema";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

const limiter = createRateLimiter({ limit: 20, windowMs: 60_000 });
const MOCK_KEY = "family";
const ATTEMPTS = 2;

function fail(code: string, message: string, status: number): Response {
  return Response.json({ error: code, message }, { status });
}

function fallback(request: FamilyRequest): Response {
  const allocations = evenSplit(request, () => copy.family.fallbackReason);
  return Response.json({ allocations, fallback: true });
}

async function askSanta(
  request: FamilyRequest,
  signal: AbortSignal,
): Promise<FamilyAllocation[] | null> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    try {
      const prompt = buildFamilyPrompt(request, attempt > 0);
      const output = await callJson(FamilyModelOutputSchema, {
        role: "santa",
        system: prompt.system,
        messages: prompt.messages,
        maxTokens: FAMILY_MAX_TOKENS,
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(FAMILY_TIMEOUT_MS),
        ]),
        mockKey: MOCK_KEY,
      });
      const ok =
        isValidAllocation(request, output.allocations) &&
        allFamilyFriendly(output.allocations.map((a) => a.reason));
      if (ok) return output.allocations;
    } catch (error) {
      console.error(
        "family failed:",
        error instanceof Error ? error.name : "unknown",
      );
    }
  }
  return null;
}

export async function POST(request: Request): Promise<Response> {
  await connection();

  if (!limiter.check(clientIp(request.headers)).allowed) {
    return fail("rate_limited", "Too many requests. Wait a moment.", 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = undefined;
  }
  const parsed = FamilyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(
      "bad_request",
      "Santa needs two or more people and a budget.",
      400,
    );
  }

  if (isMockMode()) {
    const split = evenSplit(parsed.data, (name) => `Santa's pick for ${name}.`);
    registerMockJson(MOCK_KEY, { allocations: split });
  }

  const allocations = await askSanta(parsed.data, request.signal);
  if (!allocations) return fallback(parsed.data);
  return Response.json({ allocations, fallback: false });
}
