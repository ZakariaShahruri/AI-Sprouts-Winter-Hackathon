// Mock content shared by the three art directions, so they can be compared
// on composition and material rather than on copy. Local types on purpose:
// the real contracts land in lib/schemas.ts in another brief.

export type MockElfId = "bolt" | "holly" | "jinx";

export type MockElf = {
  id: MockElfId;
  name: string;
  role: string;
  motto: string;
};

export type MockGift = {
  id: string;
  name: string;
  championedBy: MockElfId;
};

export type MockTurn =
  | { kind: "elf"; elf: MockElfId; mood: string; text: string }
  | { kind: "heckle"; text: string };

export const ELVES: readonly MockElf[] = [
  {
    id: "bolt",
    name: "Bolt",
    role: "The practical one",
    motto: "I've run the numbers.",
  },
  {
    id: "holly",
    name: "Holly",
    role: "The sentimental one",
    motto: "Imagine their face.",
  },
  {
    id: "jinx",
    name: "Jinx",
    role: "The chaotic one",
    motto: "Hear me out.",
  },
];

export const RECIPIENT = {
  name: "Grandpa Walt",
  ageGroup: "Senior",
  interests: ["Birdwatching", "Crosswords", "Gardening", "Jazz records"],
  budget: 80,
} as const;

export const AGE_GROUPS = ["Kid", "Teen", "Adult", "Senior"] as const;

export const PRESETS = [
  { name: "Grandpa Walt", hint: "birds, crosswords, $80" },
  { name: "Auntie Rosa", hint: "sourdough, salsa, $50" },
  { name: "Little Pip", hint: "dinosaurs, age 7, $30" },
] as const;

export const GIFTS: readonly MockGift[] = [
  { id: "g1", name: "Insulated field mug", championedBy: "bolt" },
  { id: "g2", name: "Bird-spotting journal", championedBy: "holly" },
  { id: "g3", name: "Camera bird feeder", championedBy: "jinx" },
];

export const DEBATE: readonly MockTurn[] = [
  {
    kind: "elf",
    elf: "bolt",
    mood: "smug",
    text: "I've run the numbers. An insulated mug goes on every bird walk, twice a day, for years. Holly, a journal is lovely, but it can't keep his coffee hot at six in the morning.",
  },
  {
    kind: "elf",
    elf: "holly",
    mood: "swooning",
    text: "Imagine Walt next spring, turning the pages of every bird he spotted this winter. Bolt, your mug keeps his coffee warm. This keeps him warm. It's not about the thing.",
  },
  {
    kind: "elf",
    elf: "jinx",
    mood: "gleeful",
    text: "BORING. Hear me out: the bird feeder, but with a tiny camera, so Walt gets his own nature documentary every morning. Ding ding! Captain Clipboard, do your numbers have drama?",
  },
  { kind: "heckle", text: "Walt already owns six mugs!" },
  {
    kind: "elf",
    elf: "bolt",
    mood: "defeated",
    text: "Six mugs. Noted. Fine: the camera feeder gets checked daily, runs on one battery a month and sits under budget. I hate that it adds up. I'm switching sides.",
  },
];

export const CHEERS: Readonly<Record<MockElfId, number>> = {
  bolt: 4,
  holly: 9,
  jinx: 12,
};

export const HECKLE_PLACEHOLDER = "Shout something from the gallery";

export const VERDICT = {
  opening: "Ho ho ho. Order in the workshop.",
  rulings: {
    bolt: "Sensible as a snow shovel, and brave enough to change your mind.",
    holly:
      "You've warmed this old heart again. Keep the journal idea for next year.",
    jinx: "Brilliant, and under budget, which surprised all of us.",
  } satisfies Record<MockElfId, string>,
  pick: "Camera bird feeder",
  reason:
    "Walt spends his mornings at the window with binoculars. Now the birds come to him, and he can show the grandkids every visitor.",
  crowdNote:
    "The gallery cheered Jinx twelve times and reminded us about the mugs. Both were noted.",
  tagPoem: [
    "To Walt, who knows each bird by song,",
    "who keeps his window watch all winter long:",
    "now every robin, wren and jay",
    "can star in your own show each day.",
  ],
  card: {
    priceRange: "$50 to $75",
    whereToFind: "Garden centres and bird supply shops",
    wrappingTip: "Wrap it in a seed sack and tie on a sprig of pine",
    pairsWellWith: "A bag of mixed seed and a pocket bird guide",
  },
} as const;

export function elfById(id: MockElfId): MockElf {
  const elf = ELVES.find((candidate) => candidate.id === id);
  if (!elf) throw new Error(`Unknown elf: ${id}`);
  return elf;
}

/** 1-based count of elf turns up to and including the turn at `index`. */
export function elfTurnNumber(index: number): number {
  return DEBATE.slice(0, index + 1).filter((turn) => turn.kind === "elf")
    .length;
}
