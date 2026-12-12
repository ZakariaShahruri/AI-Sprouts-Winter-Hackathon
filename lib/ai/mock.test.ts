import {
  APIConnectionTimeoutError,
  APIUserAbortError,
} from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  getMockOptions,
  MOCK_HEALTH_LINE,
  mockCompleteJsonText,
  MockNotRegisteredError,
  mockStreamText,
  registerMockJson,
  registerMockStream,
  resetMock,
  setMockOptions,
} from "@/lib/ai/mock";

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const chunks: string[] = [];
  for await (const chunk of iterable) chunks.push(chunk);
  return chunks;
}

async function collectUntilError(
  iterable: AsyncIterable<string>,
): Promise<{ chunks: string[]; error: unknown }> {
  const chunks: string[] = [];
  try {
    for await (const chunk of iterable) chunks.push(chunk);
  } catch (error) {
    return { chunks, error };
  }
  return { chunks, error: undefined };
}

beforeEach(() => {
  resetMock();
  setMockOptions({ chunkDelayMs: 0 });
});

afterEach(() => {
  resetMock();
});

describe("mockCompleteJsonText", () => {
  it("answers the health key out of the box", async () => {
    const text = await mockCompleteJsonText("health");
    expect(JSON.parse(text)).toEqual({ line: MOCK_HEALTH_LINE });
    expect(MOCK_HEALTH_LINE.toLowerCase()).toContain("ho ho ho");
  });

  it("returns registered responses", async () => {
    registerMockJson("ideas", { gifts: [] });
    expect(JSON.parse(await mockCompleteJsonText("ideas"))).toEqual({
      gifts: [],
    });
  });

  it("throws for an unknown or missing key", async () => {
    await expect(mockCompleteJsonText("nope")).rejects.toBeInstanceOf(
      MockNotRegisteredError,
    );
    await expect(mockCompleteJsonText(undefined)).rejects.toBeInstanceOf(
      MockNotRegisteredError,
    );
  });

  it("can simulate a timeout", async () => {
    setMockOptions({ failure: "timeout" });
    await expect(mockCompleteJsonText("health")).rejects.toBeInstanceOf(
      APIConnectionTimeoutError,
    );
  });

  it("can return invalid JSON", async () => {
    setMockOptions({ failure: "invalid-json" });
    const text = await mockCompleteJsonText("health");
    expect(() => JSON.parse(text)).toThrow();
  });

  it("rejects when the signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      mockCompleteJsonText("health", controller.signal),
    ).rejects.toBeInstanceOf(APIUserAbortError);
  });
});

describe("mockStreamText", () => {
  const text = "Bolt here. The mug wins on pure numbers.";

  beforeEach(() => {
    registerMockStream("elf:bolt", text);
  });

  it("yields the registered text in small chunks", async () => {
    setMockOptions({ chunkSize: 5 });
    const chunks = await collect(mockStreamText("elf:bolt"));
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 5)).toBe(true);
    expect(chunks.join("")).toBe(text);
  });

  it("waits between chunks when a delay is set", async () => {
    setMockOptions({ chunkDelayMs: 5, chunkSize: 1000 });
    const started = Date.now();
    await collect(mockStreamText("elf:bolt"));
    expect(Date.now() - started).toBeGreaterThanOrEqual(4);
  });

  it("throws for an unknown key", async () => {
    const { error } = await collectUntilError(mockStreamText("elf:nobody"));
    expect(error).toBeInstanceOf(MockNotRegisteredError);
  });

  it("can stop early and throw", async () => {
    setMockOptions({ failure: "stream-cut", chunkSize: 4 });
    const { chunks, error } = await collectUntilError(
      mockStreamText("elf:bolt"),
    );
    expect(error).toBeInstanceOf(APIConnectionTimeoutError);
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.join("").length).toBeLessThan(text.length);
  });

  it("can stop early without an error", async () => {
    setMockOptions({ failure: "stream-truncate", chunkSize: 4 });
    const { chunks, error } = await collectUntilError(
      mockStreamText("elf:bolt"),
    );
    expect(error).toBeUndefined();
    expect(chunks.join("").length).toBeLessThan(text.length);
  });

  it("can simulate a timeout before any text", async () => {
    setMockOptions({ failure: "timeout" });
    const { chunks, error } = await collectUntilError(
      mockStreamText("elf:bolt"),
    );
    expect(chunks).toEqual([]);
    expect(error).toBeInstanceOf(APIConnectionTimeoutError);
  });

  it("stops when the signal aborts mid-stream", async () => {
    setMockOptions({ chunkDelayMs: 5, chunkSize: 2 });
    const controller = new AbortController();
    const chunks: string[] = [];
    let error: unknown;
    try {
      for await (const chunk of mockStreamText("elf:bolt", controller.signal)) {
        chunks.push(chunk);
        controller.abort();
      }
    } catch (caught) {
      error = caught;
    }
    expect(chunks).toHaveLength(1);
    expect(error).toBeInstanceOf(APIUserAbortError);
  });
});

describe("resetMock", () => {
  it("restores default fixtures and options", async () => {
    registerMockJson("health", { line: "changed" });
    setMockOptions({ failure: "timeout", chunkSize: 99 });
    resetMock();
    expect(getMockOptions()).toMatchObject({ failure: "none", chunkSize: 4 });
    expect(JSON.parse(await mockCompleteJsonText("health"))).toEqual({
      line: MOCK_HEALTH_LINE,
    });
  });
});
