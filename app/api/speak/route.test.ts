import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
}));

const create = vi.fn();
vi.mock("openai", () => ({
  default: class {
    audio = { speech: { create: (...args: unknown[]) => create(...args) } };
  },
}));

import { POST } from "@/app/api/speak/route";

function post(body: unknown, ip = "1.1.1.1") {
  return POST(
    new Request("http://localhost/api/speak", {
      method: "POST",
      headers: { "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  create.mockReset();
  vi.stubEnv("AI_MOCK", "");
});

describe("POST /api/speak", () => {
  it("returns mp3 audio with the character's voice and style", async () => {
    create.mockResolvedValue({
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    });
    const response = await post({ character: "santa", text: "Ho ho ho." });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
    const params = create.mock.calls[0]?.[0] as Record<string, string>;
    expect(params.voice).toBe("onyx");
    expect(params.instructions).toMatch(/jolly/i);
    expect(params.input).toBe("Ho ho ho.");
  });

  it("answers 204 in mock mode without calling the API", async () => {
    vi.stubEnv("AI_MOCK", "1");
    const response = await post({ character: "bolt", text: "Hello." });
    expect(response.status).toBe(204);
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects bad bodies and over-long text", async () => {
    expect((await post({ character: "nobody", text: "hi" })).status).toBe(400);
    expect((await post({ character: "bolt", text: "" })).status).toBe(400);
    expect(
      (await post({ character: "bolt", text: "a".repeat(601) })).status,
    ).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects text the content guard blocks", async () => {
    const response = await post({ character: "bolt", text: "a cold vodka" });
    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("gives no audio when the API fails", async () => {
    create.mockRejectedValue(new Error("boom"));
    const response = await post({ character: "holly", text: "Hello." });
    expect(response.status).toBe(502);
    expect(await response.text()).toBe("");
  });

  it("rate limits a noisy caller", async () => {
    create.mockResolvedValue({ arrayBuffer: async () => new ArrayBuffer(1) });
    let last = 200;
    for (let i = 0; i < 31; i++) {
      last = (await post({ character: "jinx", text: "Hi." }, "9.9.9.9")).status;
    }
    expect(last).toBe(429);
  });
});
