import { expect, test } from "@playwright/test";

import { MOCK_HEALTH_LINE } from "../lib/ai/mock";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

test("home page loads with the heading and passes axe", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Santa's Workshop Gift Finder",
    }),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);
});

test("health route answers with the mock line", async ({ request }) => {
  const response = await request.get("/api/health?ai=1");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({
    ok: true,
    line: MOCK_HEALTH_LINE,
  });
});
