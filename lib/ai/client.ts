import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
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
   * Accepted for forward compatibility but not sent: the SDK's API version
   * (2026-10-21) no longer takes sampling parameters.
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

let anthropic: Anthropic | undefined;

function getAnthropic(): Anthropic {
  anthropic ??= new Anthropic();
  return anthropic;
}

function shouldUseMock(): boolean {
  assertMockModeAllowed();
  return isMockMode();
}

/** Per-request options. Timeouts and retries get tuned here in Stage 3. */
function requestOptions(params: AiParams): Anthropic.RequestOptions {
  return { signal: params.signal };
}

function baseRequest(params: AiParams) {
  return {
    model: resolveModel(params.role),
    max_tokens: params.maxTokens,
    system: params.system,
    messages: params.messages,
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

async function completeJsonText<T>(
  schema: ZodType<T>,
  params: AiParams,
): Promise<string> {
  if (shouldUseMock())
    return mockCompleteJsonText(params.mockKey, params.signal);

  const message = await getAnthropic().messages.create(
    {
      ...baseRequest(params),
      output_config: { format: zodOutputFormat(schema) },
    },
    requestOptions(params),
  );

  if (message.stop_reason === "refusal") throw new AiOutputError("refusal");
  if (message.stop_reason === "max_tokens") {
    throw new AiOutputError("truncated");
  }

  return message.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("");
}

/** Asks for JSON matching the schema. Throws AiOutputError if it doesn't. */
export async function callJson<T>(
  schema: ZodType<T>,
  params: AiParams,
): Promise<T> {
  const text = await completeJsonText(schema, params);
  return parseJsonOutput(schema, text);
}

async function* streamFromAnthropic(params: AiParams): AsyncGenerator<string> {
  const stream = getAnthropic().messages.stream(
    baseRequest(params),
    requestOptions(params),
  );

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      yield event.delta.text;
    }
  }
}

/** Streams the model's reply as text deltas. */
export function streamText(params: AiParams): AsyncIterable<string> {
  if (shouldUseMock()) return mockStreamText(params.mockKey, params.signal);
  return streamFromAnthropic(params);
}
