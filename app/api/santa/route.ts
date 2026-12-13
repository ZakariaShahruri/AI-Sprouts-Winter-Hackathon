import { connection } from "next/server";

import { AiOutputError, callJson, type AiParams } from "@/lib/ai/client";
import { isMockMode } from "@/lib/ai/env";
import {
  fixtureIdFor,
  mockKeys,
  registerFixtureMocks,
} from "@/lib/ai/mock-fixtures";
import { buildSantaPrompt, buildSantaRetryMessage } from "@/lib/prompts/santa";
import {
  SantaModelOutputSchema,
  SantaRequestSchema,
  verdictFromModelOutput,
  type SantaRequest,
  type SantaResponse,
  type Verdict,
} from "@/lib/schemas";
import { guardVerdict, hasAffordableGift } from "@/lib/verdict-guard";

/**
 * Santa's verdict. Once the body is valid this always answers with a valid,
 * in-budget verdict: a bad pick is re-asked once, then a fallback is used.
 */

// Structured output plus reasoning: leave plenty of room.
const SANTA_MAX_TOKENS = 2000;

const NO_CACHE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

async function readBody(request: Request): Promise<SantaRequest | null> {
  try {
    const result = SantaRequestSchema.safeParse(await request.json());
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function askSanta(body: SantaRequest, signal: AbortSignal) {
  const { system, user } = buildSantaPrompt(body);
  return async (retryReason?: string): Promise<Verdict> => {
    const messages: AiParams["messages"] = [{ role: "user", content: user }];
    if (retryReason) {
      messages.push({
        role: "user",
        content: buildSantaRetryMessage(retryReason),
      });
    }
    const output = await callJson(SantaModelOutputSchema, {
      role: "santa",
      system,
      messages,
      maxTokens: SANTA_MAX_TOKENS,
      signal,
      mockKey: mockKeys.santa(fixtureIdFor(body.recipient)),
    });
    return verdictFromModelOutput(output);
  };
}

/** Bad output is worth one more try; timeouts and network errors are not. */
function isRetryable(error: unknown): boolean {
  return error instanceof AiOutputError;
}

export async function POST(request: Request): Promise<Response> {
  await connection();

  const body = await readBody(request);
  if (!body) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!hasAffordableGift(body)) {
    return Response.json({ error: "No gift fits the budget" }, { status: 400 });
  }

  if (isMockMode()) registerFixtureMocks();

  const { verdict, source } = await guardVerdict(
    body,
    askSanta(body, request.signal),
    isRetryable,
  );
  // Only the outcome is logged: never prompts, replies or recipient data.
  if (source !== "model") console.warn(`santa verdict came from: ${source}`);

  const response: SantaResponse = { verdict };
  return Response.json(response, { headers: NO_CACHE });
}
