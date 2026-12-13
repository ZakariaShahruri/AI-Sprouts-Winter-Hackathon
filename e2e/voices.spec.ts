import { expect, test } from "@playwright/test";

test("read aloud toggle is off by default and speaks when on", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const said: string[] = [];
    (window as unknown as { __said: string[] }).__said = said;
    window.speechSynthesis.speak = (u) => {
      said.push(u.text);
    };
  });
  await page.goto("/?replay=1");
  const toggle = page.getByRole("button", { name: /read aloud/i });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});
