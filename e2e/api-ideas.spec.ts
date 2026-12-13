import { expect, test } from "@playwright/test";

import { PRESETS } from "../lib/presets";
import {
  GIFT_CATEGORIES,
  GIFTS_MAX,
  GIFTS_MIN,
  IdeasResponseSchema,
} from "../lib/schemas";

// Each request gets its own IP so the per-IP rate limit never trips here.
function headersFor(index: number) {
  return { "x-forwarded-for": `198.51.100.${index + 1}` };
}

for (const [index, preset] of PRESETS.entries()) {
  test(`ideas for ${preset.label}: 4 to 6 gifts, in budget, every category`, async ({
    request,
  }) => {
    const response = await request.post("/api/ideas", {
      data: { recipient: preset.recipient },
      headers: headersFor(index),
    });
    expect(response.status()).toBe(200);

    const { gifts } = IdeasResponseSchema.parse(await response.json());
    expect(gifts.length).toBeGreaterThanOrEqual(GIFTS_MIN);
    expect(gifts.length).toBeLessThanOrEqual(GIFTS_MAX);
    for (const gift of gifts) {
      expect(gift.estimatedPrice).toBeLessThanOrEqual(preset.recipient.budget);
    }
    const categories = new Set(gifts.map((gift) => gift.category));
    expect([...categories].sort()).toEqual([...GIFT_CATEGORIES].sort());
  });
}

test("ideas rejects a bad body with 400", async ({ request }) => {
  const response = await request.post("/api/ideas", {
    data: { recipient: { name: "" } },
    headers: headersFor(50),
  });
  expect(response.status()).toBe(400);
  expect(await response.json()).toMatchObject({ error: "bad_request" });
});
