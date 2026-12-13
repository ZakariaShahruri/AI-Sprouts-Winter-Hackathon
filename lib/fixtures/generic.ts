import { toElfStreams, type Fixture } from "@/lib/fixtures/fixture";
import type { Gift, TranscriptEntry, Verdict } from "@/lib/schemas";

/**
 * Used in mock mode for any recipient that isn't a preset. Prices are kept
 * low so most budgets still leave enough gifts after the budget filter.
 */

const ideas: Gift[] = [
  {
    id: "generic-scraper",
    name: "Bench Scraper with Measurements",
    description:
      "A steel dough scraper with inch markings along the edge, for cutting, scooping and tidying the counter.",
    estimatedPrice: 10,
    category: "useful",
    whyItFits: "Every baking day ends with a cleaner counter.",
  },
  {
    id: "generic-mister",
    name: "Brass Plant Mister",
    description:
      "A small brass-coloured mister that sprays a fine cloud of water over her fussiest leaves.",
    estimatedPrice: 14,
    category: "useful",
    whyItFits: "Keeps her houseplants happy without drowning them.",
  },
  {
    id: "generic-recipe-box",
    name: "Family Recipe Card Box",
    description:
      "A little wooden box of blank recipe cards for all the recipes she makes from memory.",
    estimatedPrice: 15,
    category: "meaningful",
    whyItFits: "Her best bakes, written down so they can be passed on.",
  },
  {
    id: "generic-cutting-kit",
    name: "Plant Cutting Swap Kit",
    description:
      "Small glass jars, labels and twine for sharing cuttings of her plants with friends.",
    estimatedPrice: 12,
    category: "meaningful",
    whyItFits: "Her plants become gifts that keep growing in other homes.",
  },
  {
    id: "generic-bake-off-game",
    name: "Cookie Chaos Board Game",
    description:
      "A fast, silly board game where players race to bake the strangest cookie from ingredient cards.",
    estimatedPrice: 15,
    category: "wild",
    whyItFits: "Baking and board games in one box, with mild kitchen chaos.",
  },
  {
    id: "generic-googly-eyes",
    name: "Googly Eyes for Houseplants",
    description:
      "A pack of plant-safe googly eyes and tiny name tags, so every plant gets a face and a name.",
    estimatedPrice: 8,
    category: "wild",
    whyItFits:
      "Her plants finally get personalities. Some of them will be judgemental.",
  },
];

const transcript: TranscriptEntry[] = [
  {
    kind: "elf",
    elf: "bolt",
    text: "Let's be sensible. Juniper bakes every weekend, and the Bench Scraper with Measurements cuts, scoops and cleans in one tool. Holly, that's one tool, three jobs. Write that in your little album.",
    mood: "calculating",
    championGiftId: "generic-scraper",
    targets: "holly",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Bolt, you sweet spreadsheet. Imagine her niece, years from now, opening the Family Recipe Card Box and finding Juniper's handwriting on the lemon bars. It's not about the thing, it's about the recipe living on.",
    mood: "swooning",
    championGiftId: "generic-recipe-box",
    targets: "bolt",
  },
  {
    kind: "elf",
    elf: "jinx",
    text: "Hear me out: Googly Eyes for Houseplants. *boing* Every fern gets a face, every cactus gets a name, and Juniper never waters alone again. Captain Clipboard, can your scraper make a plant look surprised?",
    mood: "gleeful",
    championGiftId: "generic-googly-eyes",
    targets: "bolt",
  },
  {
    kind: "heckle",
    text: "The plants are going to judge her, Jinx. Is that a gift or a threat?",
  },
  {
    kind: "elf",
    elf: "bolt",
    text: "The gallery raises a fair safety concern. Thirty pairs of eyes watching you bake is a workplace hazard. My pick stays the Bench Scraper with Measurements, which has no eyes and no opinions. Jinx, put the eyes back in the box.",
    mood: "unimpressed",
    championGiftId: "generic-scraper",
    targets: "jinx",
  },
  { kind: "cheers", tally: { bolt: 2, holly: 2, jinx: 3 } },
  {
    kind: "elf",
    elf: "jinx",
    text: "A threat? It's a gift with OPINIONS. Fine, I'm switching to the Cookie Chaos Board Game, where the cookies get weird and nobody gets judged by a fern. *ding* Holly, play me for the lemon bars?",
    mood: "scheming",
    championGiftId: "generic-bake-off-game",
    targets: "holly",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Jinx, you know I can never resist a game night. But the Family Recipe Card Box means her lemon bars outlive us all, so I'm keeping it. Bolt, two cheers each, so the crowd thinks we're equally lovely.",
    mood: "inspired",
    championGiftId: "generic-recipe-box",
    targets: "bolt",
  },
];

const verdict: Verdict = {
  pickGiftId: "generic-recipe-box",
  reason:
    "Juniper loves to bake, and this keeps her best recipes in her own handwriting for everyone who comes after. It's simple, it's personal, and it fits the budget nicely.",
  rulings: {
    bolt: "Bolt, that scraper would tidy a whole workshop. Sensible, as always.",
    holly: "Holly, you found the gift with a story in it. Well done, my dear.",
    jinx: "Jinx, the googly eyes were a bold opening. The ferns are still staring at me.",
  },
  crowdNote:
    "The gallery cheered loudest for Jinx, and I agree the plants should not judge anyone.",
  tagPoem: [
    "For Juniper, queen of the cake,",
    "Write down the best things that you bake,",
    "So years from now, with flour and pen,",
    "We'll make your lemon bars again.",
  ],
  card: {
    priceRange: "$10 to $20",
    whereToFind: "Stationery shops or kitchen shops",
    wrappingTip:
      "Tie the box with baker's twine and tuck a cinnamon stick under the bow.",
    pairsWellWith: "A wooden spoon and a little jar of vanilla",
  },
  santaMood: "pondering",
};

export const genericFixture: Fixture = {
  recipient: {
    name: "Aunt Juniper",
    ageGroup: "adult",
    interests: ["baking", "houseplants", "board games"],
    budget: 30,
  },
  ideas,
  transcript,
  elfStreams: toElfStreams(transcript),
  verdict,
};
