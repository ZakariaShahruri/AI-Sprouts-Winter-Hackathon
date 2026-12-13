import { expect, test } from "@playwright/test";

test("a phone cheer and heckle reach the room and the page loads", async ({
  page,
  request,
}) => {
  const room = "e2eroom1";
  expect(
    (
      await request.post(`/api/gallery/${room}`, {
        data: { kind: "cheer", elf: "holly" },
      })
    ).ok(),
  ).toBe(true);
  expect(
    (
      await request.post(`/api/gallery/${room}`, {
        data: { kind: "heckle", text: "Order in the court" },
      })
    ).ok(),
  ).toBe(true);
  const poll = await (await request.get(`/api/gallery/${room}?since=0`)).json();
  expect(poll.items).toHaveLength(2);

  await page.goto(`/gallery/${room}`);
  await expect(
    page.getByRole("heading", { name: "The public gallery" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Applaud Bolt/ }).click();
  await expect(page.getByText("Applause noted.")).toBeVisible();
});
