import { expect, test, type Page } from "@playwright/test";

import { expectNoSeriousA11yViolations } from "./helpers/axe";

// The whole app on the home page, end to end. The server runs with
// AI_MOCK=1, so every answer comes from the recorded fixtures.

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Waits for Santa's reveal to play out, or presses Skip to cut it short. */
async function finishReveal(page: Page, { skip = false } = {}) {
  const reveal = page.locator("[data-santa-reveal]");
  await expect(reveal).toBeVisible({ timeout: 60_000 });
  if (skip) {
    await page.getByRole("button", { name: "Skip to the verdict" }).click();
  }
  await expect(reveal).toHaveAttribute("data-step", "8", { timeout: 15_000 });
  await expect(
    page.getByRole("button", { name: "Skip to the verdict" }),
  ).toHaveCount(0);
}

async function runCase(page: Page, presetId: string, { skip = false } = {}) {
  await page.locator(`[data-preset="${presetId}"]`).click();

  const startDebate = page.getByRole("button", { name: "Let the elves argue" });
  await expect(startDebate).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("[data-exhibit]")).toHaveCount(6);
  await startDebate.click();

  await finishReveal(page, { skip });
  await expect(
    page.getByText("It is therefore ordered that the gift be"),
  ).toBeVisible({
    timeout: 60_000,
  });
}

test("a preset runs from petition to Santa's judgment", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  await runCase(page, "walt");

  const hearing = page.getByRole("region", { name: "The hearing" });
  await expect(
    hearing.getByText("BOLT", { exact: false }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Ask the elves again" }),
  ).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  expect(errors).toEqual([]);
});

test("a heckle typed mid-debate lands in the record", async ({ page }) => {
  await page.goto("/?replay=1");
  await page.locator('[data-preset="maya"]').click();
  await page.getByRole("button", { name: "Let the elves argue" }).click({
    timeout: 20_000,
  });

  const heckle = page.getByRole("textbox", { name: /address the court/i });
  await expect(heckle).toBeEnabled({ timeout: 20_000 });
  await heckle.fill("She wants it to glow!");
  await heckle.press("Enter");

  await expect(page.getByText("She wants it to glow!")).toBeVisible({
    timeout: 30_000,
  });
  await finishReveal(page, { skip: true });
  await expect(
    page.getByText("It is therefore ordered that the gift be"),
  ).toBeVisible({
    timeout: 60_000,
  });
});

test("replay mode shows its banner and finishes a debate", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/?replay=1");
  await expect(page.getByText(/Replay mode/)).toBeVisible();
  await runCase(page, "theo", { skip: true });
  expect(errors).toEqual([]);
});
