import { expect, test, type Page } from "@playwright/test";

import { expectNoSeriousA11yViolations } from "./helpers/axe";

const STATES = [
  "mid-stream",
  "failed",
  "finished",
  "verdict",
  "verdict-no-note",
];

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const width of [1440, 390]) {
  test(`/lab/stage renders every state at ${width}px and passes axe`, async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/lab/stage");
    for (const id of STATES) {
      await expect(page.locator(`[data-state="${id}"]`)).toBeVisible();
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expectNoSeriousA11yViolations(page);
    expect(errors).toEqual([]);
  });
}

test("a heckle can be typed and entered into the record", async ({ page }) => {
  await page.goto("/lab/stage");
  const finished = page.locator('[data-state="finished"]');
  const input = finished.getByLabel("Address the court");
  await input.fill("  Let the puns be heard!  ");
  await finished.getByRole("button", { name: "Enter into the record" }).click();
  await expect(input).toHaveValue("");
  const record = finished.getByRole("region", { name: "Official record" });
  await expect(record.locator('[data-entry="heckle"]').last()).toContainText(
    "Let the puns be heard!",
  );
  await expect(record.getByText("Let the puns be heard!")).toBeInViewport();
});

test("the gallery can applaud from the keyboard", async ({ page }) => {
  await page.goto("/lab/stage");
  const finished = page.locator('[data-state="finished"]');
  await finished.getByRole("button", { name: /Applaud Jinx/ }).focus();
  await page.keyboard.press("Enter");
  await expect(finished.locator('[data-cheers="jinx"]')).toHaveText("6");
});

test("a failed turn can be retried", async ({ page }) => {
  await page.goto("/lab/stage");
  const failed = page.locator('[data-state="failed"]');
  await failed.getByRole("button", { name: "Try that turn again" }).click();
  await expect(failed.getByRole("status")).toContainText("Bolt");
});
