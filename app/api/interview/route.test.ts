import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetMock } from "@/lib/ai/mock";

import { POST } from "./route";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

const recipient = {
  name: "Walt",
  ageGroup: "senior",
  interests: ["birds"],
  budget: 40,
};

function post(body: unknown, ip = "1.1.1.1"): Request {
  return new Request("http://localhost/api/interview", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv("AI_MOCK", "1");
  vi.stubEnv("VERCEL_ENV", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  resetMock();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/interview", () => {
  it("returns two questions in mock mode", async () => {
    const res = await POST(post({ recipient }, "2.2.2.2"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.questions).toHaveLength(2);
  });

  it("rejects a bad body", async () => {
    expect((await POST(post({ nope: 1 }, "3.3.3.3"))).status).toBe(400);
    expect((await POST(post("not json", "3.3.3.4"))).status).toBe(400);
  });
});
