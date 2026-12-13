import { connection } from "next/server";

import { callJson } from "@/lib/ai/client";
import { isMockMode } from "@/lib/ai/env";
import { registerMockJson } from "@/lib/ai/mock";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { SketchRequestSchema } from "@/lib/schemas-sketch";
import { MOCK_SKETCH_SVG } from "@/lib/sketch/fixture";
import {
  SKETCH_MAX_TOKENS,
  SKETCH_TIMEOUT_MS,
  SketchModelOutputSchema,
  buildSketchPrompt,
} from "@/lib/sketch/prompt";
import { sanitizeSketch } from "@/lib/sketch/sanitize";

const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 });
const MOCK_KEY = "sketch";

function fail(code: string, message: string, status: number): Response {
  return Response.json({ error: code, message }, { status });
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
  const parsed = SketchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail("bad_request", "The sketch needs a gift.", 400);
  }

  if (isMockMode()) registerMockJson(MOCK_KEY, { svg: MOCK_SKETCH_SVG });

  try {
    const prompt = buildSketchPrompt(parsed.data);
    const output = await callJson(SketchModelOutputSchema, {
      role: "ideas",
      system: prompt.system,
      messages: prompt.messages,
      maxTokens: SKETCH_MAX_TOKENS,
      signal: AbortSignal.any([
        request.signal,
        AbortSignal.timeout(SKETCH_TIMEOUT_MS),
      ]),
      mockKey: MOCK_KEY,
    });
    const svg = sanitizeSketch(output.svg);
    if (!svg) return fail("sketch_unusable", "Jinx's doodle was smudged.", 502);
    return Response.json({ svg });
  } catch (error) {
    console.error(
      "sketch failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return fail("sketch_unavailable", "Jinx dropped his pencil.", 502);
  }
}
