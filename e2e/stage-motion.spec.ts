import { expect, test } from "@playwright/test";

// The stage, the snow and the gift tag download on a replay run.

async function startWalt(page: import("@playwright/test").Page) {
  await page.goto("/?replay=1");
  await page.locator('[data-preset="walt"]').click();
  const start = page.getByRole("button", { name: "Let the elves argue" });
  await expect(start).toBeVisible({ timeout: 20_000 });
  await start.click();
}

test("the speaking elf animates and the gift tag downloads", async ({
  page,
}) => {
  await startWalt(page);
  await expect(page.locator("[data-snow] .snow-flake")).toHaveCount(36);

  const speaker = page.locator("li[data-speaking] .avatar__motion").first();
  await expect(speaker).toBeVisible({ timeout: 30_000 });
  expect(
    await speaker.evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("avatar-bob");

  await expect(page.locator("[data-santa-reveal]")).toBeVisible({
    timeout: 60_000,
  });
  await page.getByRole("button", { name: "Skip to the verdict" }).click();
  const button = page.getByRole("button", { name: "Download the gift tag" });
  await expect(button).toBeVisible({ timeout: 15_000 });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button.click(),
  ]);
  expect(download.suggestedFilename()).toBe("gift-tag-grandpa-walt.png");
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the snow is hidden and the elves hold still", async ({ page }) => {
    await startWalt(page);
    expect(
      await page
        .locator("[data-snow]")
        .evaluate((el) => getComputedStyle(el).display),
    ).toBe("none");
    const speaker = page.locator("li[data-speaking] .avatar__motion").first();
    await expect(speaker).toBeVisible({ timeout: 30_000 });
    expect(
      await speaker.evaluate((el) => getComputedStyle(el).animationName),
    ).toBe("none");
  });
});
