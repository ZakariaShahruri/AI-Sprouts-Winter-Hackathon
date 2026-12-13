import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const ai = vi.hoisted(() => ({ callJson: vi.fn() }));
vi.mock("@/lib/ai/client", () => ({ callJson: ai.callJson }));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
}));

let n = 0;
function post(body: unknown): Request {
  n += 1;
  return new Request("http://localhost/api/family", {
    method: "POST",
    headers: { "x-forwarded-for": `10.8.0.${n}` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const g = (id: string, price: number) => ({
  id,
  name: id,
  price,
  category: "wild",
});
const body = {
  totalBudget: 100,
  people: [
    { name: "Ann", gifts: [g("a1", 20)] },
    { name: "Bo", gifts: [g("b1", 30)] },
  ],
};
const good = {
  allocations: [
    { recipientName: "Ann", giftId: "a1", allocation: 40, reason: "Cozy." },
    { recipientName: "Bo", giftId: "b1", allocation: 60, reason: "Fun." },
  ],
};

describe("POST /api/family", () => {
  beforeEach(() => {
    ai.callJson.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns Santa's allocation", async () => {
    ai.callJson.mockResolvedValue(good);
    const json = await (await POST(post(body))).json();
    expect(json.fallback).toBe(false);
    expect(json.allocations).toHaveLength(2);
  });

  it("retries once, then uses it when the second try is valid", async () => {
    ai.callJson
      .mockResolvedValueOnce({
        allocations: good.allocations.map((a) => ({ ...a, allocation: 90 })),
      })
      .mockResolvedValueOnce(good);
    const json = await (await POST(post(body))).json();
    expect(json.fallback).toBe(false);
    expect(ai.callJson).toHaveBeenCalledTimes(2);
  });

  it("falls back to an even split when both tries break the rules", async () => {
    ai.callJson.mockResolvedValue({
      allocations: good.allocations.map((a) => ({ ...a, allocation: 90 })),
    });
    const json = await (await POST(post(body))).json();
    expect(json.fallback).toBe(true);
    expect(json.allocations[0].allocation).toBe(50);
  });

  it("falls back when the AI throws", async () => {
    ai.callJson.mockRejectedValue(new Error("boom"));
    expect((await (await POST(post(body))).json()).fallback).toBe(true);
  });

  it("returns 400 for bad bodies", async () => {
    expect((await POST(post("nope"))).status).toBe(400);
    expect(
      (await POST(post({ ...body, people: body.people.slice(0, 1) }))).status,
    ).toBe(400);
  });
});
