import "server-only";

import OpenAI, {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { ZodType } from "zod";

import {
  assertMockModeAllowed,
  isMockMode,
  resolveModel,
  type AiRole,
} from "@/lib/ai/env";
import { mockCompleteJsonText, mockStreamText } from "@/lib/ai/mock";

export type AiParams = {
  role: AiRole;
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  maxTokens: number;
  /**
   * Accepted for forward compatibility but not sent: reasoning models reject
   * sampling parameters.
   */
  temperature?: number;
  signal?: AbortSignal;
  /** Which fixture mock mode answers with. */
  mockKey?: string;
};

export type AiOutputFailure =
  "empty" | "invalid-json" | "schema-mismatch" | "refusal" | "truncated";

/** The model answered, but not with output we can use. */
export class AiOutputError extends Error {
  readonly reason: AiOutputFailure;

  constructor(reason: AiOutputFailure) {
    super(`AI output unusable: ${reason}`);
    this.name = "AiOutputError";
    this.reason = reason;
  }
}

// Fail at startup if mock mode is switched on in production.
assertMockModeAllowed();

let openai: OpenAI | undefined;

function getOpenAI(): OpenAI {
  openai ??= new OpenAI();
  return openai;
}

function shouldUseMock(): boolean {
  assertMockModeAllowed();
  return isMockMode();
}

/** Per-request options. Retries are ours, so the SDK never retries itself. */
function requestOptions(params: AiParams): OpenAI.RequestOptions {
  return { signal: params.signal, maxRetries: 0 };
}

function baseRequest(params: AiParams) {
  return {
    model: resolveModel(params.role),
    max_output_tokens: params.maxTokens,
    instructions: params.system,
    input: params.messages,
  };
}

function parseJsonOutput<T>(schema: ZodType<T>, text: string): T {
  if (text.trim() === "") throw new AiOutputError("empty");

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AiOutputError("invalid-json");
  }

  const result = schema.safeParse(data);
  if (!result.success) throw new AiOutputError("schema-mismatch");
  return result.data;
}

type ResponseLike = {
  status?: string | null;
  incomplete_details?: { reason?: string | null } | null;
  output?: { type: string; content?: { type: string; text?: string }[] }[];
};

function outputText(response: ResponseLike): string {
  let text = "";
  for (const item of response.output ?? []) {
    if (item.type !== "message") continue;
    for (const part of item.content ?? []) {
      if (part.type === "refusal") throw new AiOutputError("refusal");
      if (part.type === "output_text") text += part.text ?? "";
    }
  }
  return text;
}

function checkStatus(response: ResponseLike): void {
  if (response.status !== "incomplete") return;
  const reason = response.incomplete_details?.reason;
  if (reason === "content_filter") throw new AiOutputError("refusal");
  throw new AiOutputError("truncated");
}

async function completeJsonText<T>(
  schema: ZodType<T>,
  params: AiParams,
  useMock: boolean,
): Promise<string> {
  if (useMock) return mockCompleteJsonText(params.mockKey, params.signal);

  const response = await getOpenAI().responses.create(
    {
      ...baseRequest(params),
      text: { format: zodTextFormat(schema, `${params.role}_output`) },
    },
    requestOptions(params),
  );

  checkStatus(response as ResponseLike);
  return outputText(response as ResponseLike);
}

// ---------------------------------------------------------------------------
// Timeout, retry and logging
// ---------------------------------------------------------------------------

/** Each attempt gets this long (for streams: this long between chunks). */
const CALL_TIMEOUT_MS = 20_000;
const BACKOFF_BASE_MS = 300;
const BACKOFF_JITTER_MS = 400;
const MAX_RETRIES = 1;

type Outcome =
  | "ok"
  | "cancelled"
  | "timeout"
  | "rate-limit"
  | "server-error"
  | "connection"
  | "aborted"
  | "auth"
  | "bad-request"
  | "http-error"
  | "error"
  | AiOutputFailure;

const TRANSPORT_RETRYABLE: ReadonlySet<Outcome> = new Set<Outcome>([
  "timeout",
  "rate-limit",
  "server-error",
  "connection",
]);

const JSON_RETRYABLE: ReadonlySet<Outcome> = new Set<Outcome>([
  ...TRANSPORT_RETRYABLE,
  "invalid-json",
  "schema-mismatch",
  "truncated",
]);

function classifyError(error: unknown): Outcome {
  if (error instanceof AiOutputError) return error.reason;
  // Subclasses first: these all extend APIError.
  if (error instanceof APIConnectionTimeoutError) return "timeout";
  if (error instanceof APIConnectionError) return "connection";
  if (error instanceof APIUserAbortError) return "aborted";
  if (error instanceof APIError) {
    const status = error.status ?? 0;
    if (status === 429) return "rate-limit";
    if (status >= 500) return "server-error";
    if (status === 401 || status === 403) return "auth";
    if (status === 400) return "bad-request";
    return "http-error";
  }
  return "error";
}

/**
 * An abort signal that fires after CALL_TIMEOUT_MS or when the caller's own
 * signal fires. reset() restarts the clock (streams call it on every chunk).
 */
class AttemptTimer {
  private readonly controller = new AbortController();
  private timer: ReturnType<typeof setTimeout> | undefined;
  readonly signal: AbortSignal;

  constructor(private readonly callerSignal: AbortSignal | undefined) {
    this.signal = callerSignal
      ? AbortSignal.any([callerSignal, this.controller.signal])
      : this.controller.signal;
    this.reset();
  }

  reset(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.controller.abort(), CALL_TIMEOUT_MS);
  }

  clear(): void {
    clearTimeout(this.timer);
  }

  /** Our own timeout surfaces as an abort; report it as a timeout instead. */
  translate(error: unknown): unknown {
    const timedOut =
      this.controller.signal.aborted && !this.callerSignal?.aborted;
    if (!timedOut) return error;
    return new APIConnectionTimeoutError({
      message: `AI call timed out after ${CALL_TIMEOUT_MS}ms`,
    });
  }
}

function backoff(useMock: boolean, signal: AbortSignal | undefined) {
  if (useMock) return Promise.resolve();
  const ms = BACKOFF_BASE_MS + Math.random() * BACKOFF_JITTER_MS;
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done, { once: true });
  });
}

function canRetry(
  outcome: Outcome,
  retryable: ReadonlySet<Outcome>,
  retries: number,
  signal: AbortSignal | undefined,
): boolean {
  return retries < MAX_RETRIES && retryable.has(outcome) && !signal?.aborted;
}

/** One line per call. Never includes prompts, replies or recipient data. */
function logCall(
  params: AiParams,
  kind: "json" | "stream",
  useMock: boolean,
  startedAt: number,
  outcome: Outcome,
  retries: number,
): void {
  const line = {
    event: "ai_call",
    kind,
    role: params.role,
    model: resolveModel(params.role),
    mock: useMock,
    ms: Math.round(performance.now() - startedAt),
    outcome,
    retries,
  };
  if (outcome === "ok") console.info(JSON.stringify(line));
  else console.warn(JSON.stringify(line));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Asks for JSON matching the schema. Throws AiOutputError if it doesn't.
 * Retries once on a timeout, rate limit, server or connection error, or on
 * unusable JSON (invalid, wrong shape or cut off).
 */
export async function callJson<T>(
  schema: ZodType<T>,
  params: AiParams,
): Promise<T> {
  const useMock = shouldUseMock();
  const startedAt = performance.now();
  let retries = 0;

  for (;;) {
    const timer = new AttemptTimer(params.signal);
    try {
      const attemptParams = { ...params, signal: timer.signal };
      const text = await completeJsonText(schema, attemptParams, useMock);
      const result = parseJsonOutput(schema, text);
      logCall(params, "json", useMock, startedAt, "ok", retries);
      return result;
    } catch (raw) {
      const error = timer.translate(raw);
      const outcome = classifyError(error);
      if (canRetry(outcome, JSON_RETRYABLE, retries, params.signal)) {
        retries += 1;
        await backoff(useMock, params.signal);
        continue;
      }
      logCall(params, "json", useMock, startedAt, outcome, retries);
      throw error;
    } finally {
      timer.clear();
    }
  }
}

async function* streamFromOpenAI(params: AiParams): AsyncGenerator<string> {
  const stream = await getOpenAI().responses.create(
    { ...baseRequest(params), stream: true },
    requestOptions(params),
  );

  for await (const event of stream) {
    if (event.type === "response.output_text.delta") yield event.delta;
  }
}

function openStream(params: AiParams, useMock: boolean): AsyncIterable<string> {
  return useMock
    ? mockStreamText(params.mockKey, params.signal)
    : streamFromOpenAI(params);
}

/**
 * Retries once if the stream fails before its first chunk. Once text has
 * arrived it is never retried, so the reader never sees a line twice.
 */
async function* streamWithRetry(
  params: AiParams,
  useMock: boolean,
): AsyncGenerator<string> {
  const startedAt = performance.now();
  let retries = 0;
  let started = false;
  let outcome: Outcome = "cancelled";

  try {
    for (;;) {
      const timer = new AttemptTimer(params.signal);
      try {
        const source = openStream({ ...params, signal: timer.signal }, useMock);
        for await (const chunk of source) {
          timer.reset();
          started = true;
          yield chunk;
        }
        outcome = "ok";
        return;
      } catch (raw) {
        const error = timer.translate(raw);
        const failure = classifyError(error);
        if (
          !started &&
          canRetry(failure, TRANSPORT_RETRYABLE, retries, params.signal)
        ) {
          retries += 1;
          await backoff(useMock, params.signal);
          continue;
        }
        outcome = failure;
        throw error;
      } finally {
        timer.clear();
      }
    }
  } finally {
    logCall(params, "stream", useMock, startedAt, outcome, retries);
  }
}

/** Streams the model's reply as text deltas. */
export function streamText(params: AiParams): AsyncIterable<string> {
  return streamWithRetry(params, shouldUseMock());
}
