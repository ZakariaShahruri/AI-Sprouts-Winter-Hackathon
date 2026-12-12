import {
  APIConnectionTimeoutError,
  APIUserAbortError,
} from "@anthropic-ai/sdk";

/**
 * Mock AI mode, used when AI_MOCK=1 (local dev, CI and e2e tests).
 * It answers with registered fixtures instead of calling Anthropic, and has
 * failure hooks so tests can drive the error paths.
 */

export type MockFailure =
  | "none"
  | "timeout" // throws the SDK's timeout error
  | "invalid-json" // callJson gets text that is not JSON
  | "stream-cut" // stream yields about half its text, then throws
  | "stream-truncate"; // stream yields about half its text, then ends quietly

export type MockOptions = {
  failure: MockFailure;
  chunkDelayMs: number;
  chunkSize: number;
};

const DEFAULT_OPTIONS: MockOptions = {
  failure: "none",
  chunkDelayMs: 20,
  chunkSize: 4,
};

export const MOCK_HEALTH_LINE =
  "Ho ho ho! The workshop elves are wide awake and ready to help!";

function defaultJsonResponses(): Map<string, unknown> {
  return new Map<string, unknown>([["health", { line: MOCK_HEALTH_LINE }]]);
}

let jsonResponses = defaultJsonResponses();
let streamResponses = new Map<string, string>();
let options: MockOptions = { ...DEFAULT_OPTIONS };

export class MockNotRegisteredError extends Error {
  constructor(kind: "json" | "stream", key: string | undefined) {
    super(`No mock ${kind} response registered for key "${key ?? ""}"`);
    this.name = "MockNotRegisteredError";
  }
}

export function registerMockJson(key: string, value: unknown): void {
  jsonResponses.set(key, value);
}

export function registerMockStream(key: string, text: string): void {
  streamResponses.set(key, text);
}

export function setMockOptions(next: Partial<MockOptions>): void {
  options = { ...options, ...next };
}

export function getMockOptions(): Readonly<MockOptions> {
  return options;
}

/** Restores the default fixtures and options. For tests. */
export function resetMock(): void {
  jsonResponses = defaultJsonResponses();
  streamResponses = new Map();
  options = { ...DEFAULT_OPTIONS };
}

function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) throw new APIUserAbortError();
}

function sleep(ms: number, signal: AbortSignal | undefined): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new APIUserAbortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Returns the raw text the model would have produced for a JSON call. */
export async function mockCompleteJsonText(
  mockKey: string | undefined,
  signal?: AbortSignal,
): Promise<string> {
  throwIfAborted(signal);
  if (options.failure === "timeout") throw new APIConnectionTimeoutError();
  if (options.failure === "invalid-json") return "Ho ho... {not json";

  if (mockKey === undefined || !jsonResponses.has(mockKey)) {
    throw new MockNotRegisteredError("json", mockKey);
  }
  return JSON.stringify(jsonResponses.get(mockKey));
}

function splitIntoChunks(text: string, size: number): string[] {
  const chunkSize = Math.max(1, size);
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize));
  }
  return chunks;
}

/** Yields the registered text for a stream call in small chunks. */
export async function* mockStreamText(
  mockKey: string | undefined,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  throwIfAborted(signal);
  if (options.failure === "timeout") throw new APIConnectionTimeoutError();

  const text = mockKey === undefined ? undefined : streamResponses.get(mockKey);
  if (text === undefined) throw new MockNotRegisteredError("stream", mockKey);

  const chunks = splitIntoChunks(text, options.chunkSize);
  const stopsEarly =
    options.failure === "stream-cut" || options.failure === "stream-truncate";
  const limit = stopsEarly ? Math.floor(chunks.length / 2) : chunks.length;

  for (const chunk of chunks.slice(0, limit)) {
    await sleep(options.chunkDelayMs, signal);
    throwIfAborted(signal);
    yield chunk;
  }

  if (options.failure === "stream-cut") throw new APIConnectionTimeoutError();
}
