import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GalleryRoom } from "@/components/gallery/GalleryRoom";
import { GalleryJoin } from "@/components/gallery/GalleryJoin";
import { copy } from "@/lib/copy";

afterEach(() => vi.unstubAllGlobals());

describe("GalleryRoom", () => {
  it("posts a heckle to the room", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);
    render(<GalleryRoom room="room123" />);
    await userEvent.type(
      screen.getByLabelText(copy.gallery.heckleLabel),
      "Order!",
    );
    await userEvent.click(
      screen.getByRole("button", { name: copy.gallery.heckleSend }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/gallery/room123");
    expect(JSON.parse(init.body)).toEqual({ kind: "heckle", text: "Order!" });
    expect(await screen.findByText(copy.gallery.heckleSent)).toBeTruthy();
  });

  it("posts a cheer and shows a friendly error when it fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    render(<GalleryRoom room="room123" />);
    await userEvent.click(screen.getByRole("button", { name: /Applaud Bolt/ }));
    expect(await screen.findByText(copy.gallery.failed)).toBeTruthy();
  });
});

describe("GalleryJoin", () => {
  it("shows a QR svg and the url", () => {
    render(<GalleryJoin url="https://x.test/gallery/abc123" />);
    expect(screen.getByRole("img")).toBeTruthy();
    expect(screen.getByText("https://x.test/gallery/abc123")).toBeTruthy();
  });
});
