import { connection } from "next/server";

import { streamText } from "@/lib/ai/client";
import { isMockMode } from "@/lib/ai/env";
import {
  fixtureIdFor,
  mockKeys,
  registerFixtureMocks,
} from "@/lib/ai/mock-fixtures";
import { buildElfPrompt } from "@/lib/prompts/elf";
import { ElfTurnRequestSchema, type ElfTurnRequest } from "@/lib/schemas";

/**
 * Streams one elf's turn as plain text: the line, then META_DELIMITER and a
 * JSON trailer. The trailer is passed through untouched; the client parses it.
 */

// Reasoning tokens count toward this, so leave room for them plus ~200 words.
const ELF_MAX_TOKENS = 1500;
const LAST_MOCK_TURN = 5;

const STREAM_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Accel-Buffering": "no",
} as const;

function mockKeyFor(request: ElfTurnRequest): string {
  const turnIndex = request.transcript.filter((e) => e.kind === "elf").length;
  return mockKeys.elf(
    fixtureIdFor(request.recipient),
    Math.min(turnIndex, LAST_MOCK_TURN),
  );
}

async function readBody(request: Request): Promise<ElfTurnRequest | null> {
  try {
    const result = ElfTurnRequestSchema.safeParse(await request.json());
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function logFailure(stage: string, error: unknown): void {
  // Only the error type is logged: never prompts, replies or recipient data.
  console.error(
    `elf ${stage} failed:`,
    error instanceof Error ? error.name : "unknown",
  );
}

/** Wraps the iterator in a byte stream, starting with the chunk already read. */
function toResponseStream(
  first: string,
  iterator: AsyncIterator<string>,
  abortUpstream: () => void,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
    },
    async pull(controller) {
      try {
        const next = await iterator.next();
        if (next.done) controller.close();
        else controller.enqueue(encoder.encode(next.value));
      } catch (error) {
        logFailure("stream", error);
        controller.error(error);
      }
    },
    async cancel() {
      abortUpstream();
      await iterator.return?.();
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  await connection();

  const body = await readBody(request);
  if (!body) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (isMockMode()) registerFixtureMocks();

  const upstream = new AbortController();
  const signal = AbortSignal.any([request.signal, upstream.signal]);
  const { system, user } = buildElfPrompt(body);

  const iterator = streamText({
    role: "elf",
    system,
    messages: [{ role: "user", content: user }],
    maxTokens: ELF_MAX_TOKENS,
    signal,
    mockKey: mockKeyFor(body),
  })[Symbol.asyncIterator]();

  // Wait for the first chunk so an upstream failure can still be a clean 502.
  let first: IteratorResult<string>;
  try {
    first = await iterator.next();
  } catch (error) {
    logFailure("start", error);
    return Response.json({ error: "The elf lost its voice" }, { status: 502 });
  }
  if (first.done) {
    return Response.json({ error: "The elf lost its voice" }, { status: 502 });
  }

  const stream = toResponseStream(first.value, iterator, () =>
    upstream.abort(),
  );
  return new Response(stream, { headers: STREAM_HEADERS });
}
