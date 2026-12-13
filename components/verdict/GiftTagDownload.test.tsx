import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const drawGiftTag = vi.fn(() => true);
vi.mock("@/components/verdict/giftTagImage", async (orig) => ({
  ...(await orig<typeof import("@/components/verdict/giftTagImage")>()),
  drawGiftTag: (...args: unknown[]) => drawGiftTag(...(args as [])),
}));

import { GiftTagDownload } from "@/components/verdict/GiftTagDownload";

const TAG = {
  recipientName: "Walt",
  giftName: "A brass telescope",
  poem: ["One", "Two", "Three", "Four"],
  toLabel: "To",
  byOrder: "By order of Santa",
  signOff: "From Santa's Workshop",
};

afterEach(() => vi.restoreAllMocks());

describe("GiftTagDownload", () => {
  it("draws the tag and saves it as a PNG named after the recipient", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      function (callback) {
        callback(blob);
      },
    );
    URL.createObjectURL = vi.fn(() => "blob:tag");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("gift-tag-walt.png");
        expect(this.href).toBe("blob:tag");
      });

    render(<GiftTagDownload tag={TAG} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Download the gift tag" }),
    );

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect(drawGiftTag).toHaveBeenCalledWith(
      expect.any(HTMLCanvasElement),
      TAG,
      expect.anything(),
    );
    expect(screen.getByRole("button")).toBeEnabled();
  });
});
