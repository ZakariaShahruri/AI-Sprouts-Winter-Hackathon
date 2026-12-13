import "server-only";

import OpenAI from "openai";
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

/** Per-request options. Timeouts and retries get tuned here in Stage 3. */
function requestOptions(params: AiParams): OpenAI.RequestOptions {
  return { signal: params.signal };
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
): Promise<string> {
  if (shouldUseMock())
    return mockCompleteJsonText(params.mockKey, params.signal);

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

/** Asks for JSON matching the schema. Throws AiOutputError if it doesn't. */
export async function callJson<T>(
  schema: ZodType<T>,
  params: AiParams,
): Promise<T> {
  const text = await completeJsonText(schema, params);
  return parseJsonOutput(schema, text);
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

/** Streams the model's reply as text deltas. */
export function streamText(params: AiParams): AsyncIterable<string> {
  if (shouldUseMock()) return mockStreamText(params.mockKey, params.signal);
  return streamFromOpenAI(params);
}
