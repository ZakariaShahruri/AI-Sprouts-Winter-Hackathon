import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const sdk = vi.hoisted(() => ({
  create: vi.fn(),
  stream: vi.fn(),
}));

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class FakeAnthropic {
    messages = { create: sdk.create, stream: sdk.stream };
  }
  return { ...actual, default: FakeAnthropic };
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

function textMessage(text: string, stopReason = "end_turn") {
  return { stop_reason: stopReason, content: [{ type: "text", text }] };
}

beforeEach(() => {
  sdk.create.mockReset();
  sdk.stream.mockReset();
});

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

  it("callJson answers from the mock without calling Anthropic", async () => {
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
    expect(sdk.stream).not.toHaveBeenCalled();
  });
});

describe("live mode (SDK mocked)", () => {
  beforeEach(() => {
    vi.stubEnv("AI_MOCK", "");
    vi.stubEnv("ANTHROPIC_MODEL", "");
    vi.stubEnv("ELF_MODEL", "model-elf");
  });

  it("callJson sends the request and validates the reply", async () => {
    sdk.create.mockResolvedValue(textMessage('{"line":"Ho ho ho!"}'));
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
      model: "claude-sonnet-5-5",
      max_tokens: 60,
      system: "Be jolly.",
      messages: baseParams.messages,
      output_config: { format: { type: "json_schema" } },
    });
    expect(body).not.toHaveProperty("temperature");
    expect(options).toEqual({ signal: controller.signal });
  });

  it.each([
    ["refusal", "refusal"],
    ["max_tokens", "truncated"],
  ])("callJson maps stop reason %s to %s", async (stopReason, reason) => {
    sdk.create.mockResolvedValue(textMessage('{"line":"x"}', stopReason));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason,
    });
  });

  it("callJson reports an empty reply", async () => {
    sdk.create.mockResolvedValue({ stop_reason: "end_turn", content: [] });
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toMatchObject({
      reason: "empty",
    });
  });

  it("callJson passes SDK errors through", async () => {
    sdk.create.mockRejectedValue(new Error("boom"));
    const { callJson } = await loadClient();
    await expect(callJson(LineSchema, baseParams)).rejects.toThrow("boom");
  });

  it("streamText yields only text deltas, using the role's model", async () => {
    async function* events() {
      yield { type: "message_start" };
      yield {
        type: "content_block_delta",
        delta: { type: "text_delta", text: "Jinx " },
      };
      yield {
        type: "content_block_delta",
        delta: { type: "input_json_delta", partial_json: "{}" },
      };
      yield {
        type: "content_block_delta",
        delta: { type: "text_delta", text: "wins." },
      };
    }
    sdk.stream.mockReturnValue(events());
    const { streamText } = await loadClient();

    const text = await collect(streamText({ ...baseParams, role: "elf" }));

    expect(text).toBe("Jinx wins.");
    expect(sdk.stream.mock.calls[0]?.[0]).toMatchObject({ model: "model-elf" });
  });
});
