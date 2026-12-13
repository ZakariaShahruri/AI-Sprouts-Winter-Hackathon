import { flags } from "@/lib/flags";
import { getRivalryCounts, hasAnyWins } from "@/lib/rivalry";
import type { z } from "zod";

import {
  DataSourceError,
  abortError,
  throwIfAborted,
  type DataSource,
} from "@/lib/data-source/types";
import {
  IdeasResponseSchema,
  SantaResponseSchema,
  type ElfTurnRequest,
} from "@/lib/schemas";

/** Calls /api/ideas, /api/elf (streamed) and /api/santa. */

export type LiveSourceOptions = {
  /** Prefix for the API paths. Empty means same origin. */
  baseUrl?: string;
  fetch?: typeof fetch;
};

export function createLiveSource(options: LiveSourceOptions = {}): DataSource {
  const baseUrl = options.baseUrl ?? "";
  const doFetch = options.fetch ?? ((...args) => fetch(...args));

  async function post(
    path: string,
    body: unknown,
    signal?: AbortSignal,
  ): Promise<Response> {
    throwIfAborted(signal);
    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
    } catch (error) {
      if (signal?.aborted) throw abortError();
      throw new DataSourceError("network", `Could not reach ${path}`, {
        cause: error,
      });
    }
    if (!response.ok) {
      throw new DataSourceError("http", `${path} answered ${response.status}`, {
        status: response.status,
      });
    }
    return response;
  }

  async function postJson<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    const response = await post(path, body, signal);
    let json: unknown;
    try {
      json = await response.json();
    } catch (error) {
      if (signal?.aborted) throw abortError();
      throw new DataSourceError("invalid-response", `${path} sent bad JSON`, {
        cause: error,
      });
    }
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new DataSourceError(
        "invalid-response",
        `${path} sent an unexpected shape`,
        { cause: parsed.error },
      );
    }
    return parsed.data;
  }

  async function* streamElfTurn(
    request: ElfTurnRequest,
    signal?: AbortSignal,
  ): AsyncGenerator<string> {
    const counts = flags.rivalry ? getRivalryCounts() : undefined;
    const rivalry = counts && hasAnyWins(counts) ? counts : undefined;
    const response = await post(
      "/api/elf",
      rivalry ? { ...request, rivalry } : request,
      signal,
    );
    if (!response.body) {
      throw new DataSourceError("invalid-response", "/api/elf sent no body");
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        let result: ReadableStreamReadResult<Uint8Array>;
        try {
          result = await readOrAbort(reader, signal);
        } catch (error) {
          if (signal?.aborted) throw abortError();
          throw new DataSourceError("network", "The elf stream broke off", {
            cause: error,
          });
        }
        if (result.done) break;
        const text = decoder.decode(result.value, { stream: true });
        if (text) yield text;
      }
      const tail = decoder.decode();
      if (tail) yield tail;
    } finally {
      // Stops the download if the caller gives up early or we were aborted.
      reader.cancel().catch(() => {});
    }
  }

  return {
    kind: "live",
    getIdeas: (request, signal) =>
      postJson("/api/ideas", request, IdeasResponseSchema, signal),
    streamElfTurn,
    getVerdict: (request, signal) =>
      postJson("/api/santa", request, SantaResponseSchema, signal),
  };
}

/** Reads the next chunk, or rejects as soon as the signal aborts. */
function readOrAbort(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  signal?: AbortSignal,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  if (!signal) return reader.read();
  throwIfAborted(signal);
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener("abort", onAbort, { once: true });
    reader
      .read()
      .then(resolve, reject)
      .finally(() => {
        signal.removeEventListener("abort", onAbort);
      });
  });
}
