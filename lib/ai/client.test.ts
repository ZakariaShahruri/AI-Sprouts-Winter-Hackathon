import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from "openai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const sdk = vi.hoisted(() => ({
  create: vi.fn(),
}));

vi.mock("openai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("openai")>();
  class FakeOpenAI {
    responses = { create: sdk.create };
  }
  return { ...actual, default: FakeOpenAI };
});

const LineSchema = z.object({ line: z.string() });

const baseParams = {
  role: "health" as const,
  system: "Be jolly.",
  messages: [{ role: "user" as const, content: "Say hi." }],
  maxTokens: 60,
  mockKey: "health",
};

async function loadClient() {
  vi.resetModules();
  return import("@/lib/ai/client");
}

async function loadMock() {
  return import("@/lib/ai/mock");
}

async function collect(iterable: AsyncIterable<string>): Promise<string> {
  let text = "";
  for await (const chunk of iterable) text += chunk;
  return text;
}

function textResponse(text: string) {
  return {
    status: "completed",
    output: [
      { type: "reasoning", content: [] },
      { type: "message", content: [{ type: "output_text", text }] },
    ],
  };
}

beforeEach(() => {
  sdk.create.mockReset();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  // Shortest backoff, so retry tests stay quick.
  vi.spyOn(Math, "random").mockReturnValue(0);
});

function httpError(status: number) {
  return APIError.generate(status, {}, `status ${status}`, new Headers());
}

/** An SDK call that only ends when its signal aborts, like a hung request. */
function hangUntilAborted(_body: unknown, options: { signal: AbortSignal }) {
  return new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () =>
      reject(new APIUserAbortError()),
    );
  });
}

function loggedLines(): Record<string, unknown>[] {
  const calls = [
    ...vi.mocked(console.info).mock.calls,
    ...vi.mocked(console.warn).mock.calls,
  ];
  return calls.map(([line]) => JSON.parse(String(line)));
}

describe("production guard", () => {
  it("throws at startup when AI_MOCK=1 in Vercel production", async () => {
    vi.stubEnv("AI_MOCK", "1");
    vi.stubEnv("VERCEL_ENV", "production");
    await expect(loadClient()).rejects.toThrow(/not allowed in production/);
  });

  it("loads in production when mock mode is off", async () => {
    vi.stubEnv("AI_MOCK", "");
    vi.stubEnv("VERCEL_ENV", "production");
    await expect(loadClient()).resolves.toBeDefined();
  });
});

describe("mock mode", () => {
  beforeEach(() => {
    vi.stubEnv("AI_MOCK", "1");
    vi.stubEnv("VERCEL_ENV", "");
  });

  it("callJson answers from the mock without calling OpenAI", async () => {
    const { callJson } = await loadClient();
    const { MOCK_HEALTH_LINE } = await loadMock();
    await expect(callJson(LineSchema, baseParams)).resolves.toEqual({
      line: MOCK_HEALTH_LINE,
    });
    expect(sdk.create).not.toHaveBeenCalled();
  });

  it("callJson throws AiOutputError on invalid JSON", async () => {
    const { callJson, AiOutputError } = await loadClient();
    const { setMockOptions } = await loadMock();
    setMockOptions({ failure: "invalid-json" });
    const result = callJson(LineSchema, baseParams);
    await expect(result).rejects.toBeInstanceOf(AiOutputError);
    await expect(result).rejects.toMatchObject({ reason: "invalid-json" });
  });

  it("callJson throws AiOutputError when the schema doesn't match", async () => {
    const { callJson } = await loadClient();
    const strict = z.object({ line: z.number() });
    await expect(callJson(strict, baseParams)).rejects.toMatchObject({
      name: "AiOutputError",
      reason: "schema-mismatch",
    });
  });

  it("streamText yields the registered stream", async () => {
    const { streamText } = await loadClient();
    const { registerMockStream, setMockOptions } = await loadMock();
    registerMockStream("elf:holly", "Holly says hello.");
    setMockOptions({ chunkDelayMs: 0 });
    const text = await collect(
      streamText({ ...baseParams, role: "elf", mockKey: "elf:holly" }),
    );
    expect(text).toBe("Holly says hello.");
    expect(sdk.create).not.toHaveBeenCalled();
  });
});

describe("live mode (SDK mocked)", () => {
  beforeEach(() => {
    vi.stubEnv("AI_MOCK", "");
    vi.stubEnv("OPENAI_MODEL", "");
    vi.stubEnv("ELF_MODEL", "model-elf");
  });

  it("callJson sends the request and validates the reply", async () => {
    sdk.create.mockResolvedValue(textResponse('{"line":"Ho ho ho!"}'));
    const { callJson } = await loadClient();
    const controller = new AbortController();

    const result = await callJson(LineSchema, {
      ...baseParams,
      temperature: 0.9,
      signal: controller.signal,
    });

    expect(result).toEqual({ line: "Ho ho ho!" });
    const [body, options] = sdk.create.mock.calls[0] ?? [];
    expect(body).toMatchObject({
      model: "gpt-6.2-sol",
      max_output_tokens: 60,
      instructions: "Be jolly.",
      input: baseParams.messages,
      text: { format: { type: "json_schema", name: "health_output" } },
    });
    expect(body).not.toHaveProperty("temperature");
    expect(options.maxRetries).toBe(0);
    expect(options.signal.aborted).toBe(false);
    controller.abort();
    expect(options.signal.aborted).toBe(true);
  });

  it.each([
    ["max_output_tokens", "truncated"],
    ["content_filter", "refusal"],
  ])("callJson maps incomplete reason %s to %s", async (why, reason) => {
    sdk.create.mockResolvedValue({
      status: "incomplete",
      incomplete_details: { reason: why },
      output: [],
    });
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason,
    });
  });

  it("callJson reports a refusal", async () => {
    sdk.create.mockResolvedValue({
      status: "completed",
      output: [
        { type: "message", content: [{ type: "refusal", refusal: "No." }] },
      ],
    });
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason: "refusal",
    });
  });

  it("callJson reports an empty reply", async () => {
    sdk.create.mockResolvedValue({ status: "completed", output: [] });
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason: "empty",
    });
  });

  it("callJson passes SDK errors through", async () => {
    sdk.create.mockRejectedValue(new Error("boom"));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toThrow("boom");
    expect(sdk.create).toHaveBeenCalledTimes(1);
  });

  it("streamText yields only text deltas, using the role's model", async () => {
    async function* events() {
      yield { type: "response.created" };
      yield { type: "response.output_text.delta", delta: "Jinx " };
      yield { type: "response.reasoning_summary_text.delta", delta: "hmm" };
      yield { type: "response.output_text.delta", delta: "wins." };
      yield { type: "response.completed" };
    }
    sdk.create.mockResolvedValue(events());
    const { streamText } = await loadClient();

    const text = await collect(streamText({ ...baseParams, role: "elf" }));

    expect(text).toBe("Jinx wins.");
    expect(sdk.create.mock.calls[0]?.[0]).toMatchObject({
      model: "model-elf",
      stream: true,
    });
  });
});

describe("hardening (SDK mocked)", () => {
  beforeEach(() => {
    vi.stubEnv("AI_MOCK", "");
    vi.stubEnv("OPENAI_MODEL", "model-x");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("times out a hung call after 20s, retries once, then gives up", async () => {
    vi.useFakeTimers();
    sdk.create.mockImplementation(hangUntilAborted);
    const { callJson } = await loadClient();

    const result = callJson(LineSchema, baseParams);
    const settled = expect(result).rejects.toBeInstanceOf(
      APIConnectionTimeoutError,
    );
    await vi.advanceTimersByTimeAsync(19_999);
    expect(sdk.create).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1 + 1_000 + 20_000);
    await settled;
    expect(sdk.create).toHaveBeenCalledTimes(2);
  });

  it("a caller abort is not reported as a timeout or retried", async () => {
    sdk.create.mockImplementation(hangUntilAborted);
    const { callJson } = await loadClient();
    const controller = new AbortController();

    const result = callJson(LineSchema, {
      ...baseParams,
      signal: controller.signal,
    });
    controller.abort();
    await expect(result).rejects.toBeInstanceOf(APIUserAbortError);
    expect(sdk.create).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a 429", () => httpError(429)],
    ["a 500", () => httpError(500)],
    ["a 503", () => httpError(503)],
    ["a timeout", () => new APIConnectionTimeoutError()],
    ["a connection error", () => new APIConnectionError({ message: "x" })],
  ])("retries once after %s", async (_label, makeError) => {
    sdk.create
      .mockRejectedValueOnce(makeError())
      .mockResolvedValueOnce(textResponse('{"line":"second time"}'));
    const { callJson } = await loadClient();

    await expect(callJson(LineSchema, baseParams)).resolves.toEqual({
      line: "second time",
    });
    expect(sdk.create).toHaveBeenCalledTimes(2);
  });

  it("retries only once on repeated server errors", async () => {
    sdk.create.mockRejectedValue(httpError(500));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      status: 500,
    });
    expect(sdk.create).toHaveBeenCalledTimes(2);
  });

  it.each([400, 401])("never retries a %i", async (status) => {
    sdk.create.mockRejectedValue(httpError(status));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      status,
    });
    expect(sdk.create).toHaveBeenCalledTimes(1);
  });

  it("never retries a refusal", async () => {
    sdk.create.mockResolvedValue({
      status: "completed",
      output: [
        { type: "message", content: [{ type: "refusal", refusal: "No." }] },
      ],
    });
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason: "refusal",
    });
    expect(sdk.create).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["invalid-json", textResponse("{nope")],
    ["schema-mismatch", textResponse('{"line":42}')],
    [
      "truncated",
      {
        status: "incomplete",
        incomplete_details: { reason: "max_output_tokens" },
        output: [],
      },
    ],
  ])("callJson retries once on %s", async (_reason, firstReply) => {
    sdk.create
      .mockResolvedValueOnce(firstReply)
      .mockResolvedValueOnce(textResponse('{"line":"fixed"}'));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).resolves.toEqual({
      line: "fixed",
    });
    expect(sdk.create).toHaveBeenCalledTimes(2);
  });

  it("callJson gives up after a second bad JSON reply", async () => {
    sdk.create.mockResolvedValue(textResponse("{nope"));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason: "invalid-json",
    });
    expect(sdk.create).toHaveBeenCalledTimes(2);
  });

  it("logs one line per call with no prompt or recipient data", async () => {
    sdk.create
      .mockRejectedValueOnce(httpError(503))
      .mockResolvedValueOnce(textResponse('{"line":"Ho!"}'));
    const { callJson } = await loadClient();

    await callJson(LineSchema, {
      ...baseParams,
      role: "ideas",
      system: "SECRET-SYSTEM",
      messages: [{ role: "user", content: "Grandpa Walt loves birdwatching" }],
    });

    const lines = loggedLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toEqual({
      event: "ai_call",
      kind: "json",
      role: "ideas",
      model: "model-x",
      mock: false,
      ms: expect.any(Number),
      outcome: "ok",
      retries: 1,
    });
    const raw = JSON.stringify(lines);
    expect(raw).not.toMatch(/Walt|birdwatching|SECRET-SYSTEM|Ho!/);
  });

  it("logs the failure reason when a call fails", async () => {
    sdk.create.mockRejectedValue(httpError(401));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toBeDefined();
    expect(loggedLines()).toEqual([
      expect.objectContaining({ outcome: "auth", retries: 0 }),
    ]);
  });
});

describe("stream hardening (SDK mocked)", () => {
  beforeEach(() => {
    vi.stubEnv("AI_MOCK", "");
  });

  async function* deltas(...parts: string[]) {
    for (const delta of parts) {
      yield { type: "response.output_text.delta", delta };
    }
  }

  it("retries once when the stream fails before the first chunk", async () => {
    sdk.create
      .mockRejectedValueOnce(httpError(429))
      .mockResolvedValueOnce(deltas("Hi ", "there."));
    const { streamText } = await loadClient();
    await expect(collect(streamText(baseParams))).resolves.toBe("Hi there.");
    expect(sdk.create).toHaveBeenCalledTimes(2);
    expect(loggedLines()).toEqual([
      expect.objectContaining({ kind: "stream", outcome: "ok", retries: 1 }),
    ]);
  });

  it("never retries once a chunk has arrived", async () => {
    async function* cutOff() {
      yield { type: "response.output_text.delta", delta: "Half a " };
      throw new APIConnectionError({ message: "dropped" });
    }
    sdk.create.mockResolvedValue(cutOff());
    const { streamText } = await loadClient();

    const seen: string[] = [];
    await expect(async () => {
      for await (const chunk of streamText(baseParams)) seen.push(chunk);
    }).rejects.toBeInstanceOf(APIConnectionError);
    expect(seen).toEqual(["Half a "]);
    expect(sdk.create).toHaveBeenCalledTimes(1);
    expect(loggedLines()).toEqual([
      expect.objectContaining({ outcome: "connection", retries: 0 }),
    ]);
  });

  it("never retries a 401", async () => {
    sdk.create.mockRejectedValue(httpError(401));
    const { streamText } = await loadClient();
    await expect(collect(streamText(baseParams))).rejects.toMatchObject({
      status: 401,
    });
    expect(sdk.create).toHaveBeenCalledTimes(1);
  });

  it("mock mode timeouts are retried once and still fail", async () => {
    vi.stubEnv("AI_MOCK", "1");
    const { streamText } = await loadClient();
    const { setMockOptions, resetMock } = await loadMock();
    setMockOptions({ failure: "timeout" });
    await expect(
      collect(streamText({ ...baseParams, mockKey: "elf:x" })),
    ).rejects.toBeInstanceOf(APIConnectionTimeoutError);
    expect(loggedLines()).toEqual([
      expect.objectContaining({ mock: true, outcome: "timeout", retries: 1 }),
    ]);
    resetMock();
  });
});
