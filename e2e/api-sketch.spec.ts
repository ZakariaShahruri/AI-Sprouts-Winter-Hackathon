import { expect, test } from "@playwright/test";

test("sketch route returns a safe svg in mock mode", async ({ request }) => {
  const response = await request.post("/api/sketch", {
    data: { name: "Kite", description: "A red kite", category: "wild" },
    headers: { "x-forwarded-for": "198.51.100.77" },
  });
  expect(response.status()).toBe(200);
  const { svg } = await response.json();
  expect(svg).toContain('viewBox="0 0 120 120"');
  expect(svg).not.toMatch(/script|url\(|href|on\w+=/i);
});

test("sketch route rejects a bad request", async ({ request }) => {
  const response = await request.post("/api/sketch", {
    data: { name: "" },
    headers: { "x-forwarded-for": "198.51.100.78" },
  });
  expect(response.status()).toBe(400);
});
