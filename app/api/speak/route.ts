import "server-only";

import OpenAI from "openai";
import { connection } from "next/server";
import { z } from "zod";

import { assertMockModeAllowed, isMockMode } from "@/lib/ai/env";
import { isFamilyFriendly } from "@/lib/content-guard";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { CharacterIdSchema } from "@/lib/schemas";
import {
  MAX_SPEECH_CHARS,
  SPEECH_MODEL,
  VOICE_STYLES,
} from "@/lib/voice-styles";

/**
 * Read-aloud audio for one line. Any failure means no audio (never an
 * exception the client has to handle), so the debate carries on silently.
 */

const SpeakRequestSchema = z.object({
  character: CharacterIdSchema,
  text: z.string().trim().min(1).max(MAX_SPEECH_CHARS),
});

const RATE_LIMIT = { limit: 30, windowMs: 60_000 };
const SPEECH_TIMEOUT_MS = 20_000;
const limiter = createRateLimiter(RATE_LIMIT);

let openai: OpenAI | undefined;

async function readBody(request: Request) {
  try {
    const result = SpeakRequestSchema.safeParse(await request.json());
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  await connection();
  assertMockModeAllowed();

  const body = await readBody(request);
  if (!body) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!isFamilyFriendly(body.text)) {
    return Response.json({ error: "Not family friendly" }, { status: 400 });
  }
  // Mock mode never touches the API, so CI stays free.
  if (isMockMode()) return new Response(null, { status: 204 });

  const rate = limiter.check(clientIp(request.headers));
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) },
      },
    );
  }

  try {
    openai ??= new OpenAI();
    const { voice, instructions } = VOICE_STYLES[body.character];
    const speech = await openai.audio.speech.create(
      {
        model: SPEECH_MODEL,
        voice,
        instructions,
        input: body.text,
        response_format: "mp3",
      },
      {
        signal: AbortSignal.any([
          request.signal,
          AbortSignal.timeout(SPEECH_TIMEOUT_MS),
        ]),
      },
    );
    const audio = await speech.arrayBuffer();
    return new Response(audio, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    // Never log the line itself.
    console.warn("speak: no audio");
    return new Response(null, { status: 502 });
  }
}
