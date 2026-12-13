import { describe, expect, it, vi } from "vitest";

import { FIXTURES } from "@/lib/fixtures/registry";
import { getPreset } from "@/lib/presets";
import type { ElfTurnRequest } from "@/lib/schemas";

import { createLiveSource } from "./live";
import { DataSourceError, isRetryable } from "./types";

const walt = getPreset("walt").recipient;
const gifts = FIXTURES.walt.ideas;
const verdict = FIXTURES.walt.verdict;
const turn: ElfTurnRequest = {
  elf: "bolt",
  round: 1,
  recipient: walt,
  gifts,
  transcript: [],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A text stream that sends the given chunks, then either ends or hangs. */
function textStream(chunks: string[], { hang = false } = {}) {
  const encoder = new TextEncoder();
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      if (!hang) controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  return { body, wasCancelled: () => cancelled };
}

function mockFetch(response: Response | (() => Promise<Response>)) {
  return vi.fn<typeof fetch>(async () =>
    typeof response === "function" ? response() : response,
  );
}

describe("createLiveSource", () => {
  it("posts ideas requests and validates the answer", async () => {
    const fetchMock = mockFetch(jsonResponse({ gifts }));
    const source = createLiveSource({ fetch: fetchMock });
    const request = { recipient: walt, exclude: ["Socks"] };

    await expect(source.getIdeas(request)).resolves.toEqual({ gifts });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/ideas");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toEqual(request);
  });

  it("posts verdict requests to /api/santa", async () => {
    const fetchMock = mockFetch(jsonResponse({ verdict }));
    const source = createLiveSource({ fetch: fetchMock, baseUrl: "http://x" });
    await expect(
      source.getVerdict({ recipient: walt, gifts, transcript: [] }),
    ).resolves.toEqual({ verdict });
    expect(fetchMock.mock.calls[0]![0]).toBe("http://x/api/santa");
  });

  it.each([400, 429, 500, 502])("throws on status %i", async (status) => {
    const source = createLiveSource({
      fetch: mockFetch(jsonResponse({ error: "nope" }, status)),
    });
    const error = await source
      .getIdeas({ recipient: walt })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(DataSourceError);
    expect(error).toMatchObject({ kind: "http", status });
    expect(isRetryable(error)).toBe(status !== 400);
  });

  it("throws on a body that doesn't match the schema", async () => {
    const source = createLiveSource({
      fetch: mockFetch(jsonResponse({ gifts: [] })),
    });
    await expect(source.getIdeas({ recipient: walt })).rejects.toMatchObject({
      kind: "invalid-response",
    });
  });

  it("throws on a body that isn't JSON", async () => {
    const source = createLiveSource({
      fetch: mockFetch(new Response("<html>", { status: 200 })),
    });
    await expect(
      source.getVerdict({ recipient: walt, gifts, transcript: [] }),
    ).rejects.toMatchObject({ kind: "invalid-response" });
  });

  it("wraps network failures", async () => {
    const source = createLiveSource({
      fetch: vi.fn<typeof fetch>(async () => {
        throw new TypeError("Failed to fetch");
      }),
    });
    const error = await source
      .getIdeas({ recipient: walt })
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ kind: "network" });
    expect(isRetryable(error)).toBe(true);
  });

  it("streams an elf turn as text chunks", async () => {
    const { body } = textStream(["Let's be ", "sensible.", "<<<META>>>{}"]);
    const fetchMock = mockFetch(new Response(body));
    const source = createLiveSource({ fetch: fetchMock });

    const chunks: string[] = [];
    for await (const chunk of source.streamElfTurn(turn)) chunks.push(chunk);

    expect(chunks.join("")).toBe("Let's be sensible.<<<META>>>{}");
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/elf");
    expect(JSON.parse(fetchMock.mock.calls[0]![1]?.body as string)).toEqual(
      turn,
    );
  });

  it("throws before streaming on a bad status", async () => {
    const source = createLiveSource({
      fetch: mockFetch(new Response("busy", { status: 503 })),
    });
    const iterate = async () => {
      for await (const chunk of source.streamElfTurn(turn)) void chunk;
    };
    await expect(iterate()).rejects.toMatchObject({
      kind: "http",
      status: 503,
    });
  });

  it("stops and cancels the body when aborted mid-stream", async () => {
    const { body, wasCancelled } = textStream(["first ", "second "], {
      hang: true,
    });
    const source = createLiveSource({ fetch: mockFetch(new Response(body)) });
    const controller = new AbortController();
    const chunks: string[] = [];

    const iterate = async () => {
      for await (const chunk of source.streamElfTurn(turn, controller.signal)) {
        chunks.push(chunk);
        if (chunks.length === 2) controller.abort();
      }
    };

    await expect(iterate()).rejects.toMatchObject({ kind: "aborted" });
    expect(chunks).toEqual(["first ", "second "]);
    expect(wasCancelled()).toBe(true);
  });

  it("reports an abort before the response as aborted", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn<typeof fetch>(async () => {
      controller.abort();
      throw new DOMException("Aborted", "AbortError");
    });
    const source = createLiveSource({ fetch: fetchMock });
    const error = await source
      .getIdeas({ recipient: walt }, controller.signal)
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({ kind: "aborted" });
    expect(isRetryable(error)).toBe(false);
  });

  it("does not call fetch when already aborted", async () => {
    const fetchMock = mockFetch(jsonResponse({ gifts }));
    const source = createLiveSource({ fetch: fetchMock });
    await expect(
      source.getIdeas({ recipient: walt }, AbortSignal.abort()),
    ).rejects.toMatchObject({ kind: "aborted" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("wraps a stream that breaks off", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("half a "));
        controller.error(new Error("connection reset"));
      },
    });
    const source = createLiveSource({ fetch: mockFetch(new Response(body)) });
    const chunks: string[] = [];
    const iterate = async () => {
      for await (const chunk of source.streamElfTurn(turn)) chunks.push(chunk);
    };
    await expect(iterate()).rejects.toMatchObject({ kind: "network" });
  });
});

describe("isRetryable", () => {
  it("retries unknown errors", () => {
    expect(isRetryable(new Error("boom"))).toBe(true);
  });
});
