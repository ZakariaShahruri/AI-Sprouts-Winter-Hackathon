import { expect, test } from "@playwright/test";

test("a verdict saves to the Nice List and survives a reload", async ({
  page,
}) => {
  await page.goto("/?replay=1");
  await page.locator('[data-preset="walt"]').click();
  await page
    .getByRole("button", { name: "Let the elves argue" })
    .click({ timeout: 20_000 });

  await page.getByRole("button", { name: "Skip to the verdict" }).click({
    timeout: 60_000,
  });
  const reveal = page.locator("[data-santa-reveal]");
  await expect(reveal).toHaveAttribute("data-step", "8", { timeout: 15_000 });

  await page.getByRole("button", { name: "Save to the Nice List" }).click();
  await expect(
    page.getByRole("button", { name: "Saved to the Nice List" }),
  ).toBeDisabled();
  const list = page.locator("[data-nice-list]");
  await expect(list).toBeVisible();
  await expect(list.getByRole("heading", { name: "Walt" })).toBeVisible();
  await page.screenshot({ path: "tmp/nice-list.png", fullPage: true });

  await page.reload();
  await expect(list).toBeVisible();
  await list.getByRole("button", { name: /^Remove/ }).click();
  await expect(list).toHaveCount(0);
});
