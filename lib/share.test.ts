import { describe, expect, it } from "vitest";

import {
  decodeShare,
  encodeShare,
  revealPropsFromShare,
  sharePayload,
  shareUrl,
} from "@/lib/share";
import type { Gift, Verdict } from "@/lib/schemas";

const gift: Gift = {
  id: "g1",
  name: "A telescope",
  description: "Sees the stars.",
  estimatedPrice: 40,
  category: "meaningful",
  whyItFits: "Loves space.",
};
const verdict: Verdict = {
  pickGiftId: "g1",
  reason: "Santa likes stars.",
  rulings: { bolt: "Fine.", holly: "Lovely.", jinx: "Spooky." },
  tagPoem: ["One", "Two", "Three", "Four"],
  card: {
    priceRange: "$30-50",
    whereToFind: "A shop",
    wrappingTip: "Use foil",
    pairsWellWith: "Cocoa",
  },
  santaMood: "delighted",
};

describe("share link", () => {
  it("round-trips a verdict and stays short", async () => {
    const hash = await encodeShare(sharePayload("Maya", gift, verdict));
    expect(shareUrl("http://localhost:3000", hash)).toBeDefined();
    const back = await decodeShare("#" + hash);
    expect(back?.name).toBe("Maya");
    expect(revealPropsFromShare(back!).verdict.pickGiftId).toBe("g1");
  });

  it("rejects garbage, wrong prefixes and bad shapes", async () => {
    expect(await decodeShare("")).toBeUndefined();
    expect(await decodeShare("zzzz")).toBeUndefined();
    expect(await decodeShare("xabc")).toBeUndefined();
    const bad = "p" + btoa('{"name":"A"}').replace(/=+$/, "");
    expect(await decodeShare(bad)).toBeUndefined();
  });

  it("refuses links over the limit", () => {
    expect(shareUrl("http://x", "a".repeat(2000))).toBeUndefined();
  });
});
