import { expect, test } from "@playwright/test";

import { expectNoSeriousA11yViolations } from "./helpers/axe";

test.describe("intake lab", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab/intake");
  });

  test("files a petition from the keyboard and echoes the payload", async ({
    page,
  }) => {
    const petition = page.locator('[data-section="empty"]');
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
    await page.keyboard.type("cozy");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");

    const echo = petition.locator("[data-payload]");
    await expect(echo).toContainText('"name": "Aunt Bea"');
    const payload = JSON.parse((await echo.textContent()) ?? "{}");
    expect(payload).toEqual({
      name: "Aunt Bea",
      ageGroup: "adult",
      interests: ["jigsaws", "tea"],
      budget: 30,
      vibe: "cozy",
    });
  });

  test("a failed submit moves focus to the first problem", async ({ page }) => {
    const petition = page.locator('[data-section="empty"]');
    await petition.getByRole("button", { name: "File the petition" }).click();
    await expect(petition.getByLabel("Name", { exact: true })).toBeFocused();
    await expect(
      petition.getByText("The elves need a name to write on the tag."),
    ).toBeVisible();
  });

  test("picking a precedent fills the petition", async ({ page }) => {
    const preset = page.locator('[data-section="preset"]');
    await preset.getByRole("button", { name: /Maya/ }).click();
    await expect(preset.getByLabel("Name", { exact: true })).toHaveValue(
      "Maya",
    );
    await expect(preset.getByRole("radio", { name: "Kid" })).toBeChecked();
    await preset.getByRole("button", { name: "File the petition" }).click();
    await expect(preset.locator("[data-payload]")).toContainText("dinosaurs");
  });

  test("passes axe and fits a phone", async ({ page }) => {
    await expectNoSeriousA11yViolations(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
