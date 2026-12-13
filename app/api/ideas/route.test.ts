import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AiParams } from "@/lib/ai/client";
import { FIXTURES } from "@/lib/fixtures/registry";
import { getPreset } from "@/lib/presets";
import {
  GIFT_CATEGORIES,
  IdeasResponseSchema,
  type Gift,
  type GiftCategory,
} from "@/lib/schemas";

import { POST } from "./route";

const ai = vi.hoisted(() => ({ callJson: vi.fn() }));

vi.mock("@/lib/ai/client", () => ({ callJson: ai.callJson }));

// connection() only works inside a Next request scope.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

const walt = getPreset("walt").recipient;
const waltIdeas = FIXTURES.walt.ideas;

// The limiter lives for the whole module, so each request gets its own IP
// unless a test sets one on purpose.
let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `10.0.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

function post(body: unknown, ip = nextIp()): Request {
  return new Request("http://localhost/api/ideas", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function gift(id: string, category: GiftCategory, price = 20): Gift {
  return {
    id,
    name: `Birding gift ${id}`,
    description: "A thing for birdwatching.",
    estimatedPrice: price,
    category,
    whyItFits: "He loves birds.",
  };
}

function callParams(index: number): AiParams {
  const call = ai.callJson.mock.calls[index];
  if (!call) throw new Error(`callJson call ${index} missing`);
  return call[1] as AiParams;
}

function promptText(index: number): string {
  return callParams(index)
    .messages.map((message) => message.content)
    .join("\n");
}

beforeEach(() => {
  ai.callJson.mockReset();
  vi.stubEnv("AI_MOCK", "1");
  vi.stubEnv("VERCEL_ENV", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/ideas", () => {
  it("returns the model's gifts on the happy path", async () => {
    ai.callJson.mockResolvedValue({ gifts: waltIdeas });

    const response = await POST(post({ recipient: walt }));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(IdeasResponseSchema.parse(body)).toEqual({ gifts: waltIdeas });
    expect(ai.callJson).toHaveBeenCalledTimes(1);

    const params = callParams(0);
    expect(params.role).toBe("ideas");
    expect(params.maxTokens).toBeGreaterThanOrEqual(600);
    expect(params.mockKey).toBe("ideas:walt");
    expect(params.signal).toBeInstanceOf(AbortSignal);
    expect(promptText(0)).toContain("birdwatching");
  });

  it("uses the generic mock fixture for a custom recipient", async () => {
    ai.callJson.mockResolvedValue({ gifts: waltIdeas });
    await POST(post({ recipient: { ...walt, name: "Aunt Bea" } }));
    expect(callParams(0).mockKey).toBe("ideas:generic");
  });

  it.each([
    ["not JSON", "{oops"],
    ["no recipient", {}],
    ["a negative budget", { recipient: { ...walt, budget: -5 } }],
    ["no interests", { recipient: { ...walt, interests: [] } }],
    ["a bad exclude list", { recipient: walt, exclude: "everything" }],
  ])("returns 400 for %s", async (_label, body) => {
    const response = await POST(post(body));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "bad_request",
      message: expect.any(String),
    });
    expect(ai.callJson).not.toHaveBeenCalled();
  });

  it("drops gifts over budget", async () => {
    ai.callJson.mockResolvedValue({
      gifts: [
        gift("a", "useful", 39),
        gift("b", "meaningful", 40),
        gift("c", "wild", 10),
        gift("d", "wild", 12),
        gift("pricey", "useful", 40.01),
      ],
    });

    const response = await POST(post({ recipient: walt }));
    const { gifts } = await response.json();

    expect(response.status).toBe(200);
    expect(gifts.map((g: Gift) => g.id)).toEqual(["a", "b", "c", "d"]);
    expect(ai.callJson).toHaveBeenCalledTimes(1);
  });

  it("drops duplicate gifts", async () => {
    ai.callJson.mockResolvedValue({
      gifts: [...waltIdeas, { ...waltIdeas[0], id: "again" }],
    });
    const response = await POST(post({ recipient: walt }));
    const { gifts } = await response.json();
    expect(gifts).toHaveLength(waltIdeas.length);
  });

  it("re-asks once with a note when a category is missing", async () => {
    ai.callJson
      .mockResolvedValueOnce({
        gifts: [
          gift("a", "useful"),
          gift("b", "useful"),
          gift("c", "meaningful"),
          gift("d", "meaningful"),
        ],
      })
      .mockResolvedValueOnce({
        gifts: [gift("w1", "wild"), gift("w2", "wild")],
      });

    const response = await POST(post({ recipient: walt }));
    const { gifts } = await response.json();

    expect(response.status).toBe(200);
    expect(ai.callJson).toHaveBeenCalledTimes(2);
    expect(promptText(0)).not.toContain("last answer had problems");
    expect(promptText(1)).toContain("No gift in the wild category.");
    expect(gifts).toHaveLength(6);
    const categories = new Set(gifts.map((g: Gift) => g.category));
    expect([...categories].sort()).toEqual([...GIFT_CATEGORIES].sort());
  });

  it("re-asks when too few gifts fit the budget", async () => {
    ai.callJson
      .mockResolvedValueOnce({
        gifts: [
          gift("a", "useful", 99),
          gift("b", "meaningful"),
          gift("c", "wild"),
        ],
      })
      .mockResolvedValueOnce({ gifts: waltIdeas });

    const response = await POST(post({ recipient: walt }));

    expect(response.status).toBe(200);
    expect(promptText(1)).toContain("cost more than the $40 budget");
    const { gifts } = await response.json();
    expect(gifts.length).toBeLessThanOrEqual(6);
    expect(gifts.every((g: Gift) => g.estimatedPrice <= 40)).toBe(true);
  });

  it("returns 502 when the re-ask still falls short", async () => {
    const noWild = {
      gifts: [
        gift("a", "useful"),
        gift("b", "useful"),
        gift("c", "meaningful"),
        gift("d", "meaningful"),
      ],
    };
    ai.callJson.mockResolvedValue(noWild);

    const response = await POST(post({ recipient: walt }));

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: "ideas_unavailable",
      message: expect.any(String),
    });
    expect(ai.callJson).toHaveBeenCalledTimes(2);
  });

  it("returns 502 when the model call fails", async () => {
    ai.callJson.mockRejectedValue(new Error("model down"));
    const response = await POST(post({ recipient: walt }));
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: "ideas_unavailable",
    });
    expect(console.error).toHaveBeenCalledWith("ideas failed:", "Error");
  });

  it("returns 502 when the re-ask itself fails", async () => {
    ai.callJson
      .mockResolvedValueOnce({ gifts: [gift("a", "useful")] })
      .mockRejectedValueOnce(new Error("model down"));
    const response = await POST(post({ recipient: walt }));
    expect(response.status).toBe(502);
  });

  it("never returns more than six gifts", async () => {
    const many = [
      ...waltIdeas,
      gift("x1", "useful"),
      gift("x2", "meaningful"),
      gift("x3", "wild"),
    ];
    ai.callJson.mockResolvedValue({ gifts: many });
    const { gifts } = await (await POST(post({ recipient: walt }))).json();
    expect(gifts).toHaveLength(6);
  });

  it("passes exclude through to the prompt", async () => {
    ai.callJson.mockResolvedValue({ gifts: waltIdeas });
    const exclude = ["Pocket Birding Binoculars", "Lap Desk for Crosswords"];

    await POST(post({ recipient: walt, exclude }));

    for (const name of exclude) expect(promptText(0)).toContain(name);
  });

  it("returns 429 once an IP goes over the limit", async () => {
    ai.callJson.mockResolvedValue({ gifts: waltIdeas });
    const ip = "203.0.113.7";

    for (let i = 0; i < 10; i += 1) {
      expect((await POST(post({ recipient: walt }, ip))).status).toBe(200);
    }
    const blocked = await POST(post({ recipient: walt }, ip));

    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    await expect(blocked.json()).resolves.toMatchObject({
      error: "rate_limited",
    });
    expect(ai.callJson).toHaveBeenCalledTimes(10);

    // Other callers are unaffected.
    expect((await POST(post({ recipient: walt }))).status).toBe(200);
  });
});
