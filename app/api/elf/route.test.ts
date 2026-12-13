import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { streamText, type AiParams } from "@/lib/ai/client";
import { waltFixture } from "@/lib/fixtures/walt";
import type { ElfTurnRequest } from "@/lib/schemas";

import { POST } from "./route";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

vi.mock("@/lib/ai/client", () => ({ streamText: vi.fn() }));

const mockedStream = vi.mocked(streamText);

const body: ElfTurnRequest = {
  elf: "jinx",
  round: 2,
  recipient: waltFixture.recipient,
  gifts: waltFixture.ideas,
  transcript: waltFixture.transcript.slice(0, 6),
};

function post(payload: unknown, signal?: AbortSignal): Promise<Response> {
  return POST(
    new Request("http://localhost/api/elf", {
      method: "POST",
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
      signal,
    }),
  );
}

async function* fromChunks(chunks: string[]): AsyncGenerator<string> {
  for (const chunk of chunks) yield chunk;
}

/** Yields one chunk, then waits until the signal aborts. */
function hangingStream(params: AiParams): AsyncGenerator<string> {
  return (async function* () {
    yield "FIVE CHEERS!";
    await new Promise((_, reject) => {
      params.signal?.addEventListener("abort", () =>
        reject(new Error("aborted")),
      );
    });
  })();
}

beforeEach(() => {
  vi.stubEnv("AI_MOCK", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  mockedStream.mockReset();
});

describe("POST /api/elf", () => {
  it("streams every chunk straight through as plain text", async () => {
    const chunks = ["FIVE ", "CHEERS!", '\n<<<META>>>{"mood":"explosive"}'];
    mockedStream.mockReturnValue(fromChunks(chunks));

    const response = await post(body);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8",
    );
    expect(response.headers.get("cache-control")).toContain("no-store");

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    const received: string[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received.push(decoder.decode(value));
    }
    expect(received).toEqual(chunks);
  });

  it("accepts the optional rivalry counts and rejects bad ones", async () => {
    mockedStream.mockReturnValue(fromChunks(["hi"]));
    const ok = await post({ ...body, rivalry: { bolt: 1, holly: 0, jinx: 2 } });
    expect(ok.status).toBe(200);
    const bad = await post({
      ...body,
      rivalry: { bolt: -1, holly: 0, jinx: 2 },
    });
    expect(bad.status).toBe(400);
  });

  it("calls the model as this elf with its prompt and mock key", async () => {
    mockedStream.mockReturnValue(fromChunks(["Hi"]));
    await post(body);

    const params = mockedStream.mock.calls[0]![0];
    expect(params.role).toBe("elf");
    expect(params.system).toContain("You are Jinx");
    expect(params.messages[0]!.content).toContain("Bolt 1, Holly 3, Jinx 5");
    expect(params.maxTokens).toBeGreaterThanOrEqual(1000);
    expect(params.mockKey).toBe("elf:walt:4");
    expect(params.signal).toBeInstanceOf(AbortSignal);
  });

  it("caps the mock turn index at the last recorded turn", async () => {
    mockedStream.mockReturnValue(fromChunks(["Hi"]));
    const long = [...waltFixture.transcript, ...waltFixture.transcript];
    await post({ ...body, transcript: long });
    expect(mockedStream.mock.calls[0]![0].mockKey).toBe("elf:walt:5");
  });

  it.each([
    ["not JSON", "{oops"],
    ["an unknown elf", { ...body, elf: "rudolph" }],
    ["round 3", { ...body, round: 3 }],
    ["too few gifts", { ...body, gifts: body.gifts.slice(0, 2) }],
  ])("returns 400 for %s", async (_label, payload) => {
    const response = await post(payload);
    expect(response.status).toBe(400);
    expect(mockedStream).not.toHaveBeenCalled();
  });

  it("returns 502 when the model fails before the first chunk", async () => {
    mockedStream.mockReturnValue(
      (async function* () {
        throw new Error("upstream down");
      })(),
    );
    const response = await post(body);
    expect(response.status).toBe(502);
    expect(console.error).toHaveBeenCalledWith("elf start failed:", "Error");
  });

  it("returns 502 when the model sends nothing", async () => {
    mockedStream.mockReturnValue(fromChunks([]));
    expect((await post(body)).status).toBe(502);
  });

  it("errors the stream when the model fails mid-way", async () => {
    mockedStream.mockReturnValue(
      (async function* () {
        yield "Let's be";
        throw new Error("cut");
      })(),
    );
    const response = await post(body);
    const reader = response.body!.getReader();
    await reader.read();
    await expect(reader.read()).rejects.toThrow("cut");
  });

  it("aborts the upstream call when the client disconnects", async () => {
    mockedStream.mockImplementation(hangingStream);
    const client = new AbortController();
    const response = await post(body, client.signal);
    const upstreamSignal = mockedStream.mock.calls[0]![0].signal!;

    const reader = response.body!.getReader();
    await reader.read();
    expect(upstreamSignal.aborted).toBe(false);

    client.abort();
    expect(upstreamSignal.aborted).toBe(true);
  });

  it("aborts the upstream call when the response stream is cancelled", async () => {
    mockedStream.mockImplementation(hangingStream);
    const response = await post(body);
    const upstreamSignal = mockedStream.mock.calls[0]![0].signal!;

    await response.body!.cancel();
    expect(upstreamSignal.aborted).toBe(true);
  });
});
