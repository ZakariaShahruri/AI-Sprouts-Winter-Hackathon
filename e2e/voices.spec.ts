import { expect, test } from "@playwright/test";

test("read aloud toggle is off by default and switches on and off", async ({
  page,
}) => {
  await page.goto("/?replay=1");
  const toggle = page.getByRole("button", { name: /read aloud/i });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("the speak route gives no audio in mock mode", async ({ request }) => {
  const response = await request.post("/api/speak", {
    data: { character: "bolt", text: "Hello from the workshop." },
  });
  expect(response.status()).toBe(204);
});
