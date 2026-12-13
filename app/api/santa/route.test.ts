import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AiOutputError, callJson } from "@/lib/ai/client";
import { waltFixture } from "@/lib/fixtures/walt";
import {
  SantaResponseSchema,
  type SantaModelOutput,
  type SantaRequest,
} from "@/lib/schemas";

import { POST } from "./route";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

vi.mock("@/lib/ai/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/client")>()),
  callJson: vi.fn(),
}));

const mockedCall = vi.mocked(callJson);

const walt: SantaRequest = {
  recipient: waltFixture.recipient,
  gifts: waltFixture.ideas,
  transcript: waltFixture.transcript,
};

const modelOutput: SantaModelOutput = {
  ...waltFixture.verdict,
  crowdNote: waltFixture.verdict.crowdNote ?? null,
  tagPoem: [...waltFixture.verdict.tagPoem],
};

// The camera feeder costs $39, so a $30 budget makes the model's pick too pricey.
const tight: SantaRequest = {
  ...walt,
  recipient: { ...walt.recipient, budget: 30 },
};

function post(payload: unknown): Promise<Response> {
  return POST(
    new Request("http://localhost/api/santa", {
      method: "POST",
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
    }),
  );
}

async function verdictFrom(response: Response) {
  expect(response.status).toBe(200);
  return SantaResponseSchema.parse(await response.json()).verdict;
}

beforeEach(() => {
  vi.stubEnv("AI_MOCK", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  mockedCall.mockReset();
});

describe("POST /api/santa", () => {
  it("returns the model's verdict on the happy path", async () => {
    mockedCall.mockResolvedValue(modelOutput);
    const response = await post(walt);
    const verdict = await verdictFrom(response);

    expect(verdict).toEqual(waltFixture.verdict);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(mockedCall).toHaveBeenCalledTimes(1);
  });

  it("asks as Santa with enough tokens and the walt mock key", async () => {
    mockedCall.mockResolvedValue(modelOutput);
    await post(walt);
    const params = mockedCall.mock.calls[0]![1];
    expect(params.role).toBe("santa");
    expect(params.maxTokens).toBeGreaterThanOrEqual(800);
    expect(params.mockKey).toBe("santa:walt");
    expect(params.system).toContain("You are Santa Claus");
    expect(params.messages).toHaveLength(1);
  });

  it("drops a null crowd note", async () => {
    mockedCall.mockResolvedValue({ ...modelOutput, crowdNote: null });
    const verdict = await verdictFrom(await post(walt));
    expect(verdict).not.toHaveProperty("crowdNote");
  });

  it("re-asks with the reason when the pick is over budget", async () => {
    mockedCall
      .mockResolvedValueOnce(modelOutput)
      .mockResolvedValueOnce({ ...modelOutput, pickGiftId: "walt-journal" });
    const verdict = await verdictFrom(await post(tight));

    expect(verdict.pickGiftId).toBe("walt-journal");
    expect(verdict.reason).toBe(modelOutput.reason);
    expect(console.warn).toHaveBeenCalledWith("santa verdict came from: retry");
    const retry = mockedCall.mock.calls[1]![1].messages;
    expect(retry).toHaveLength(2);
    expect(retry[1]!.content).toContain("over the $30 budget");
  });

  it("falls back after an over-budget pick and an over-budget re-ask", async () => {
    mockedCall.mockResolvedValue(modelOutput);
    const verdict = await verdictFrom(await post(tight));

    expect(mockedCall).toHaveBeenCalledTimes(2);
    expect(verdict.pickGiftId).toBe("walt-journal");
    expect(verdict.reason).toContain("Ho ho ho");
    expect(console.warn).toHaveBeenCalledWith(
      "santa verdict came from: fallback",
    );
  });

  it("falls back when the pick is an unknown gift id", async () => {
    mockedCall.mockResolvedValue({ ...modelOutput, pickGiftId: "walt-pony" });
    const verdict = await verdictFrom(await post(walt));
    expect(walt.gifts.map((gift) => gift.id)).toContain(verdict.pickGiftId);
  });

  it("re-asks once after unusable output, then falls back", async () => {
    mockedCall.mockRejectedValue(new AiOutputError("schema-mismatch"));
    const verdict = await verdictFrom(await post(walt));
    expect(mockedCall).toHaveBeenCalledTimes(2);
    expect(verdict.pickGiftId).toBe("walt-camera-feeder");
  });

  it("still returns a valid verdict when the model call errors", async () => {
    mockedCall.mockRejectedValue(new Error("timeout"));
    const verdict = await verdictFrom(await post(tight));
    expect(mockedCall).toHaveBeenCalledTimes(1);
    expect(verdict.pickGiftId).toBe("walt-journal");
  });

  it.each([
    ["not JSON", "{oops"],
    ["no recipient", { gifts: walt.gifts, transcript: [] }],
    ["too few gifts", { ...walt, gifts: walt.gifts.slice(0, 3) }],
  ])("returns 400 for %s", async (_label, payload) => {
    expect((await post(payload)).status).toBe(400);
    expect(mockedCall).not.toHaveBeenCalled();
  });

  it("returns 400 without calling the model when nothing fits the budget", async () => {
    const broke = { ...walt, recipient: { ...walt.recipient, budget: 5 } };
    const response = await post(broke);
    expect(response.status).toBe(400);
    expect(mockedCall).not.toHaveBeenCalled();
  });
});
