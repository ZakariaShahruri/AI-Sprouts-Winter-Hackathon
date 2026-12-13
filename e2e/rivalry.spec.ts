import { expect, test } from "@playwright/test";

test("a verdict adds to the rivalry scoreboard", async ({ page }) => {
  await page.goto("/?replay=1");
  await expect(page.getByTestId("rivalry-line")).toHaveCount(0);
  await page.locator('[data-preset="walt"]').click();
  await page
    .getByRole("button", { name: "Let the elves argue" })
    .click({ timeout: 20_000 });
  await page.getByRole("button", { name: "Skip to the verdict" }).click({
    timeout: 60_000,
  });
  await expect(page.locator("[data-santa-reveal]")).toHaveAttribute(
    "data-step",
    "8",
    { timeout: 15_000 },
  );
  await expect(page.getByTestId("rivalry-line")).toContainText(
    "Wins this season:",
  );
});
