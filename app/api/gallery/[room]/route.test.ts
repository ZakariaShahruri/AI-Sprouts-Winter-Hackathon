import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
}));

import { resetMemoryGallery } from "@/lib/live-gallery";
import { GET, POST } from "./route";

const ctx = (room: string) => ({ params: Promise.resolve({ room }) });
const post = (room: string, body: unknown) =>
  POST(
    new Request("http://x/api/gallery/" + room, {
      method: "POST",
      body: JSON.stringify(body),
    }),
    ctx(room),
  );
const get = (room: string, since = 0) =>
  GET(new Request(`http://x/api/gallery/${room}?since=${since}`), ctx(room));

describe("gallery route", () => {
  beforeEach(() => resetMemoryGallery());

  it("round-trips a heckle and a cheer", async () => {
    expect(
      (await post("room123", { kind: "heckle", text: "Go Holly" })).status,
    ).toBe(200);
    expect((await post("room123", { kind: "cheer", elf: "jinx" })).status).toBe(
      200,
    );
    const body = await (await get("room123")).json();
    expect(body.items).toHaveLength(2);
    expect(body.next).toBe(2);
  });

  it("rejects bad rooms, bad bodies and long heckles", async () => {
    expect((await post("BAD!", { kind: "cheer", elf: "bolt" })).status).toBe(
      404,
    );
    expect(
      (await post("room123", { kind: "cheer", elf: "grinch" })).status,
    ).toBe(400);
    expect(
      (await post("room123", { kind: "heckle", text: "x".repeat(81) })).status,
    ).toBe(400);
  });

  it("blocks heckles that fail the content guard", async () => {
    expect(
      (await post("room123", { kind: "heckle", text: "bring the vape" }))
        .status,
    ).toBe(422);
  });
});
