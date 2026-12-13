import { describe, expect, it } from "vitest";

import {
  IDEAS_SYSTEM_PROMPT,
  IdeasModelOutputSchema,
  buildIdeasPrompt,
  cleanIdeas,
  clip,
  describeProblems,
  isShowable,
  missingCategories,
  pickIdeas,
  type RawGift,
} from "@/lib/prompts/ideas";
import { getPreset } from "@/lib/presets";
import {
  GIFT_DESCRIPTION_MAX,
  GIFT_ID_MAX,
  type Gift,
  type GiftCategory,
  type IdeasRequest,
} from "@/lib/schemas";

const walt = getPreset("walt").recipient;

function request(overrides: Partial<IdeasRequest> = {}): IdeasRequest {
  return { recipient: walt, ...overrides };
}

function userText(req: IdeasRequest, note?: string): string {
  const prompt = buildIdeasPrompt(req, note);
  expect(prompt.messages).toHaveLength(1);
  return prompt.messages[0]?.content ?? "";
}

function raw(overrides: Partial<RawGift> = {}): RawGift {
  return {
    id: "bird-journal",
    name: "Birding Journal",
    description: "A cloth journal for sightings.",
    estimatedPrice: 18,
    category: "meaningful",
    whyItFits: "A season of birdwatching in his own words.",
    ...overrides,
  };
}

function gift(id: string, category: GiftCategory, price = 10): Gift {
  return {
    id,
    name: `Gift ${id}`,
    description: "Something.",
    estimatedPrice: price,
    category,
    whyItFits: "Because.",
  };
}

describe("buildIdeasPrompt", () => {
  it("includes every interest and the budget", () => {
    const text = userText(request());
    for (const interest of walt.interests) expect(text).toContain(interest);
    expect(text).toContain("$40 per gift");
    expect(text).toContain("40 or less");
  });

  it("includes the name, age group and optional details", () => {
    const text = userText(
      request({
        recipient: { ...walt, vibe: "cozy", notes: "Hates glitter." },
      }),
    );
    expect(text).toContain("Grandpa Walt");
    expect(text).toContain("senior");
    expect(text).toContain("cozy");
    expect(text).toContain("Hates glitter.");
  });

  it("lists the exclude names", () => {
    const text = userText(
      request({ exclude: ["Pocket Birding Binoculars", "Lap Desk"] }),
    );
    expect(text).toContain("Already suggested");
    expect(text).toContain("- Pocket Birding Binoculars");
    expect(text).toContain("- Lap Desk");
  });

  it("leaves the exclude section out when there's nothing to exclude", () => {
    expect(userText(request({ exclude: [] }))).not.toContain(
      "Already suggested",
    );
  });

  it("states the category rule", () => {
    expect(IDEAS_SYSTEM_PROMPT).toContain(
      '2 "useful", 2 "meaningful" and 2 "wild"',
    );
    expect(userText(request())).toContain("2 useful, 2 meaningful, 2 wild");
  });

  it("states the specificity, pricing, brand and safety rules", () => {
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/actual interests/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/a nice scarf/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/Never go over/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/No brand names, store names/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/URLs/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/Family-friendly/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/must be safe/);
    expect(IDEAS_SYSTEM_PROMPT).toMatch(/short, unique/);
  });

  it("adds the retry note only when given", () => {
    expect(userText(request())).not.toContain("last answer");
    const text = userText(request(), "No gift in the wild category.");
    expect(text).toContain(
      "Your last answer had problems: No gift in the wild category.",
    );
  });

  it("is pure: the same input gives the same prompt", () => {
    expect(buildIdeasPrompt(request())).toEqual(buildIdeasPrompt(request()));
  });
});

describe("IdeasModelOutputSchema", () => {
  it("accepts long text, which gets clipped later", () => {
    const long = raw({ description: "x".repeat(500) });
    expect(IdeasModelOutputSchema.safeParse({ gifts: [long] }).success).toBe(
      true,
    );
  });
});

describe("clip", () => {
  it("leaves short text alone, apart from whitespace", () => {
    expect(clip("  a   b ", 10)).toBe("a b");
  });

  it("cuts at a word boundary and adds an ellipsis", () => {
    const result = clip("the quick brown fox jumps", 16);
    expect(result).toBe("the quick brown…");
    expect(result.length).toBeLessThanOrEqual(16);
  });
});

describe("cleanIdeas", () => {
  it("drops gifts over budget and counts them", () => {
    const result = cleanIdeas(
      [raw(), raw({ id: "pricey", name: "Pricey", estimatedPrice: 41 })],
      40,
    );
    expect(result.gifts.map((g) => g.id)).toEqual(["bird-journal"]);
    expect(result.overBudget).toBe(1);
  });

  it("keeps a gift priced exactly at the budget", () => {
    expect(cleanIdeas([raw({ estimatedPrice: 40 })], 40).gifts).toHaveLength(1);
  });

  it("drops repeats by name, ignoring case and punctuation", () => {
    const result = cleanIdeas(
      [raw(), raw({ id: "other", name: "birding journal!" })],
      40,
    );
    expect(result.gifts).toHaveLength(1);
    expect(result.duplicates).toBe(1);
  });

  it("makes repeated ids unique and slugs messy ones", () => {
    const result = cleanIdeas(
      [
        raw({ id: "same", name: "One" }),
        raw({ id: "same", name: "Two" }),
        raw({ id: "  Big Bird!! ", name: "Three" }),
        raw({ id: "", name: "Fancy Feeder" }),
      ],
      40,
    );
    expect(result.gifts.map((g) => g.id)).toEqual([
      "same",
      "same-2",
      "big-bird",
      "fancy-feeder",
    ]);
  });

  it("caps long text and long ids", () => {
    const result = cleanIdeas(
      [raw({ id: "a".repeat(80), description: "word ".repeat(80) })],
      40,
    );
    const [only] = result.gifts;
    expect(only?.id.length).toBeLessThanOrEqual(GIFT_ID_MAX);
    expect(only?.description.length).toBeLessThanOrEqual(GIFT_DESCRIPTION_MAX);
  });

  it("drops malformed gifts", () => {
    const result = cleanIdeas(
      [raw({ name: "  ", id: "x" }), raw({ estimatedPrice: 0 })],
      40,
    );
    expect(result.gifts).toEqual([]);
    expect(result.invalid).toBe(2);
  });
});

describe("checks", () => {
  const full = [
    gift("a", "useful"),
    gift("b", "meaningful"),
    gift("c", "wild"),
    gift("d", "wild"),
  ];

  it("isShowable needs four gifts and every category", () => {
    expect(isShowable(full)).toBe(true);
    expect(isShowable(full.slice(0, 3))).toBe(false);
    expect(isShowable(full.map((g) => ({ ...g, category: "useful" })))).toBe(
      false,
    );
  });

  it("missingCategories names what's missing", () => {
    expect(missingCategories([gift("a", "useful")])).toEqual([
      "meaningful",
      "wild",
    ]);
  });

  it("describeProblems says what was wrong", () => {
    const note = describeProblems(
      {
        gifts: [gift("a", "useful")],
        overBudget: 2,
        duplicates: 1,
        invalid: 0,
        unsuitable: 0,
      },
      25,
    );
    expect(note).toContain("2 gift(s) cost more than the $25 budget.");
    expect(note).toContain("1 gift(s) were repeats.");
    expect(note).toContain("No gift in the meaningful or wild category.");
    expect(note).toContain("Only 1 usable gift(s)");
  });

  it("describeProblems is empty for a good list", () => {
    expect(
      describeProblems(
        {
          gifts: full,
          overBudget: 0,
          duplicates: 0,
          invalid: 0,
          unsuitable: 0,
        },
        40,
      ),
    ).toBe("");
  });
});

describe("pickIdeas", () => {
  it("returns short lists unchanged", () => {
    expect(pickIdeas([gift("a", "useful")])).toHaveLength(1);
  });

  it("caps at six and keeps every category", () => {
    const many = [
      ...["a", "b", "c", "d", "e", "f"].map((id) => gift(id, "useful")),
      gift("m", "meaningful"),
      gift("w", "wild"),
    ];
    const picked = pickIdeas(many);
    expect(picked).toHaveLength(6);
    expect(missingCategories(picked)).toEqual([]);
    expect(picked.map((g) => g.id)).toEqual(["a", "b", "c", "d", "m", "w"]);
  });
});

describe("cleanIdeas family-friendly filter", () => {
  it("drops a gift whose name has a double meaning and says why", () => {
    const cleaned = cleanIdeas(
      [
        {
          id: "socks",
          name: "Pair of Tits Birdwatching Socks",
          description: "Socks with little birds on them.",
          estimatedPrice: 12,
          category: "wild",
          whyItFits: "He loves birdwatching.",
        },
      ],
      40,
    );
    expect(cleaned.gifts).toEqual([]);
    expect(cleaned.unsuitable).toBe(1);
    expect(describeProblems(cleaned, 40)).toContain("double meaning");
  });
});
