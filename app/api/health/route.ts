import { connection } from "next/server";
import { z } from "zod";

import { callJson } from "@/lib/ai/client";

const HealthLineSchema = z.object({ line: z.string().min(1).max(200) });

const SYSTEM_PROMPT =
  "You are Santa Claus. Reply with JSON only, shaped as {\"line\": string}.";
const USER_PROMPT =
  'Give one short, cheerful sentence that includes "ho ho ho".';

export async function GET(): Promise<Response> {
  // Run on every request, never at build time.
  await connection();

  try {
    const { line } = await callJson(HealthLineSchema, {
      role: "health",
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: USER_PROMPT }],
      maxTokens: 60,
      mockKey: "health",
    });
    return Response.json({ ok: true, line });
  } catch (error) {
    // Only the error type is logged: never prompts, replies or keys.
    console.error(
      "health check failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return Response.json({ ok: false }, { status: 502 });
  }
}
