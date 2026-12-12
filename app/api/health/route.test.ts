import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_HEALTH_LINE, resetMock, setMockOptions } from "@/lib/ai/mock";

import { GET } from "./route";

// connection() only works inside a Next request scope.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

beforeEach(() => {
  vi.stubEnv("AI_MOCK", "1");
  vi.stubEnv("VERCEL_ENV", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  resetMock();
});

const aiRequest = () => new Request("http://localhost/api/health?ai=1");

describe("GET /api/health", () => {
  it("answers without calling the model when ai=1 is missing", async () => {
    setMockOptions({ failure: "timeout" });
    const response = await GET(new Request("http://localhost/api/health"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it("returns the mock line", async () => {
    const response = await GET(aiRequest());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      line: MOCK_HEALTH_LINE,
    });
  });

  it("returns 502 with no details when the model output is bad", async () => {
    setMockOptions({ failure: "invalid-json" });
    const response = await GET(aiRequest());
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({ ok: false });
  });

  it("returns 502 when the model call times out", async () => {
    setMockOptions({ failure: "timeout" });
    const response = await GET(aiRequest());
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({ ok: false });
  });
});
