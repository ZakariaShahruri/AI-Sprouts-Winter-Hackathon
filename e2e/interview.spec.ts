import { expect, test, type Page } from "@playwright/test";

async function filePetition(page: Page) {
  await page.goto("/");
  const petition = page.locator("#petition");
  await petition.getByLabel("Name", { exact: true }).focus();
  await page.keyboard.type("Aunt Bea");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Tab");
  await page.keyboard.type("jigsaws");
  await page.keyboard.press("Enter");
  await page.keyboard.type("tea,");
  await page.keyboard.press("Tab");
  await page.keyboard.type("30");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await petition.getByRole("button", { name: "File the petition" }).click();
}

test("Holly interviews before ideas, and Continue loads ideas", async ({
  page,
}) => {
  await filePetition(page);
  const interview = page.getByTestId("interview");
  await expect(interview).toBeVisible({ timeout: 15_000 });
  await interview.getByRole("textbox").first().fill("Robins");
  await interview.getByRole("button", { name: /Continue/ }).click();
  await expect(
    page.getByRole("button", { name: "Let the elves argue" }),
  ).toBeVisible({ timeout: 30_000 });
});

test("Skip goes straight to ideas", async ({ page }) => {
  await filePetition(page);
  await page
    .getByTestId("interview")
    .getByRole("button", { name: /Skip/ })
    .click({ timeout: 15_000 });
  await expect(
    page.getByRole("button", { name: "Let the elves argue" }),
  ).toBeVisible({ timeout: 30_000 });
});

test("presets and replay skip the interview", async ({ page }) => {
  await page.goto("/?replay=1");
  await page.locator('[data-preset="walt"]').click();
  await expect(page.getByTestId("interview")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Let the elves argue" }),
  ).toBeVisible({ timeout: 30_000 });
});
