import { expect, test } from "@playwright/test";

test("Santa splits one budget across the Nice List", async ({ page }) => {
  await page.addInitScript(() => {
    const gift = (id: string, price: number) => ({
      id,
      name: `Gift ${id}`,
      description: "A nice thing",
      estimatedPrice: price,
      category: "wild",
      whyItFits: "It fits.",
    });
    const entry = (name: string, id: string, price: number) => ({
      id: `${name.toLowerCase()}::${id}`,
      recipientName: name,
      gift: gift(id, price),
      savedAt: "2026-12-01T00:00:00.000Z",
    });
    localStorage.setItem(
      "nice-list",
      JSON.stringify([entry("Ann", "a1", 20), entry("Bo", "b1", 30)]),
    );
  });
  await page.goto("/?replay=1");
  await page.locator("[data-family-open]").click();
  await page.getByRole("button", { name: "Ask Santa to divide it" }).click();
  const panel = page.locator("[data-family-panel]");
  await expect(panel.getByText("Spending")).toBeVisible({ timeout: 20_000 });
  await expect(panel.getByText("Gift a1")).toBeVisible();
});
