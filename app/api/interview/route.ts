import { connection } from "next/server";

import { callJson } from "@/lib/ai/client";
import { isMockMode } from "@/lib/ai/env";
import { registerMockJson } from "@/lib/ai/mock";
import {
  INTERVIEW_MAX_TOKENS,
  INTERVIEW_MOCK_KEY,
  InterviewQuestionsSchema,
  InterviewRequestSchema,
  buildInterviewPrompt,
} from "@/lib/interview";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

const limiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

const MOCK_QUESTIONS = {
  questions: [
    "Does your recipient have a favourite thing to collect?",
    "Is there something they'd never want to receive?",
  ],
};

function error(code: string, message: string, status: number): Response {
  return Response.json({ error: code, message }, { status });
}

export async function POST(request: Request): Promise<Response> {
  await connection();

  const rate = limiter.check(clientIp(request.headers));
  if (!rate.allowed) {
    return error("rate_limited", "Too many requests. Wait a moment.", 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("bad_request", "The request needs a recipient.", 400);
  }
  const parsed = InterviewRequestSchema.safeParse(body);
  if (!parsed.success) {
    return error("bad_request", "The request needs a recipient.", 400);
  }

  if (isMockMode()) registerMockJson(INTERVIEW_MOCK_KEY, MOCK_QUESTIONS);

  try {
    const prompt = buildInterviewPrompt(parsed.data);
    const output = await callJson(InterviewQuestionsSchema, {
      role: "ideas",
      system: prompt.system,
      messages: prompt.messages,
      maxTokens: INTERVIEW_MAX_TOKENS,
      signal: request.signal,
      mockKey: INTERVIEW_MOCK_KEY,
    });
    return Response.json(output);
  } catch (err) {
    console.error(
      "interview failed:",
      err instanceof Error ? err.name : "unknown",
    );
    return error("interview_unavailable", "Holly lost her notebook.", 502);
  }
}
