import { expect, test, type Page } from "@playwright/test";

import { expectNoSeriousA11yViolations } from "./helpers/axe";

const EXPECTED_PAGES = [
  "/lab/tokens",
  "/lab/directions/courtroom",
  "/lab/avatar",
  "/lab/contracts",
  "/lab/intake",
  "/lab/stage",
];

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function labLinks(page: Page): Promise<string[]> {
  await page.goto("/lab");
  return page
    .getByRole("main")
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    );
}

test("the lab index lists every lab page", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  const links = await labLinks(page);
  expect(links).toEqual(expect.arrayContaining(EXPECTED_PAGES));
  await expectNoSeriousA11yViolations(page);
  expect(errors).toEqual([]);
});

for (const href of EXPECTED_PAGES) {
  test(`${href} loads with no console errors and passes axe`, async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    const response = await page.goto(href);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    expect(errors).toEqual([]);
  });
}

test("every page in the lab index is covered here", async ({ page }) => {
  const links = await labLinks(page);
  expect([...links].sort()).toEqual([...EXPECTED_PAGES].sort());
});

test("tokens page keeps its specimens on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/lab/tokens");
  for (const id of ["swatches", "type", "debate", "verdict", "petition"]) {
    await expect(page.locator(`[data-section="${id}"]`)).toBeVisible();
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
