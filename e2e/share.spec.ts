import { expect, test } from "@playwright/test";

test("a verdict link opens a read-only verdict, and bad links are friendly", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?replay=1");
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
  await page.getByRole("button", { name: "Copy the verdict link" }).click();
  await expect(page.locator("[data-share-link]")).toHaveText(
    "Verdict link copied",
  );
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link.length).toBeLessThan(2000);

  await page.goto(link);
  const shared = page.locator("[data-shared-verdict]");
  await expect(shared).toBeVisible();
  await expect(shared.locator("[data-santa-reveal]")).toBeVisible();
  await shared.getByRole("button", { name: "Find your own gift" }).click();
  await expect(shared).toHaveCount(0);

  await page.goto("/?bad=1#zgarbage");
  await expect(page.locator("[data-shared-verdict]")).toContainText(
    "verdict link",
  );
});
