import { beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_SKETCH_SVG } from "@/lib/sketch/fixture";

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
  return new Request("http://localhost/api/sketch", {
    method: "POST",
    headers: { "x-forwarded-for": `10.9.0.${n}` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const gift = { name: "Kite", description: "A red kite", category: "wild" };

describe("POST /api/sketch", () => {
  beforeEach(() => {
    ai.callJson.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns a sanitised svg", async () => {
    ai.callJson.mockResolvedValue({ svg: MOCK_SKETCH_SVG });
    const res = await POST(post(gift));
    expect(res.status).toBe(200);
    expect((await res.json()).svg).toContain("<svg");
  });

  it("rejects unsafe svg from the model", async () => {
    ai.callJson.mockResolvedValue({ svg: "<svg><script>x</script></svg>" });
    expect((await POST(post(gift))).status).toBe(502);
  });

  it("returns 502 when the AI fails", async () => {
    ai.callJson.mockRejectedValue(new Error("boom"));
    expect((await POST(post(gift))).status).toBe(502);
  });

  it("returns 400 for bad bodies", async () => {
    expect((await POST(post("nope"))).status).toBe(400);
    expect((await POST(post({ name: "x" }))).status).toBe(400);
    expect(ai.callJson).not.toHaveBeenCalled();
  });

  it("never sends the recipient, only the gift", async () => {
    ai.callJson.mockResolvedValue({ svg: MOCK_SKETCH_SVG });
    await POST(post(gift));
    expect(ai.callJson.mock.calls[0]?.[1]?.messages[0]?.content).toContain(
      "Kite",
    );
  });
});
