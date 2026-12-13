import { toElfStreams, type Fixture } from "@/lib/fixtures/fixture";
import { getPreset } from "@/lib/presets";
import type { Gift, TranscriptEntry, Verdict } from "@/lib/schemas";

const ideas: Gift[] = [
  {
    id: "walt-binoculars",
    name: "Pocket Birding Binoculars",
    description:
      "Compact, fog-proof binoculars that fit in a coat pocket, with a soft strap that won't tangle with his scarf.",
    estimatedPrice: 35,
    category: "useful",
    whyItFits:
      "He can spot a warbler from the porch without hauling out the big heavy pair.",
  },
  {
    id: "walt-lap-desk",
    name: "Lap Desk for Crosswords",
    description:
      "A padded lap desk with a pen loop, a clip to hold the newspaper flat and a small reading light.",
    estimatedPrice: 28,
    category: "useful",
    whyItFits:
      "Every morning crossword gets a proper home, even from the armchair.",
  },
  {
    id: "walt-journal",
    name: "Winter Birding Journal",
    description:
      "A cloth-bound journal with a page for each sighting: date, weather, bird, and a little box for a doodle.",
    estimatedPrice: 18,
    category: "meaningful",
    whyItFits:
      "A whole season of sightings he can flip back through, in his own handwriting.",
  },
  {
    id: "walt-family-crossword",
    name: "Custom Family Crossword",
    description:
      "A framed crossword where every clue is about Walt, his birds and the family's oldest in-jokes.",
    estimatedPrice: 25,
    category: "meaningful",
    whyItFits:
      "His two favourite things, puzzles and family, and every answer is part of his life.",
  },
  {
    id: "walt-camera-feeder",
    name: "Bird Feeder with a Tiny Camera",
    description:
      "A window bird feeder with a small built-in camera that snaps a photo of every feathered visitor.",
    estimatedPrice: 39,
    category: "wild",
    whyItFits:
      "His backyard birds get their own nature documentary, starring the chickadees.",
  },
  {
    id: "walt-pun-calendar",
    name: "Pun-a-Day Bird Calendar",
    description:
      "A desk calendar with one terrible bird pun for every day of the year, and space to write a worse one.",
    estimatedPrice: 15,
    category: "wild",
    whyItFits:
      "365 new puns to try on the family. Owl be honest, he has earned it.",
  },
];

const transcript: TranscriptEntry[] = [
  {
    kind: "elf",
    elf: "bolt",
    text: "Let's be sensible. Walt does a crossword every single morning, that's 365 solves a year, and the Lap Desk for Crosswords gives every one of them a proper home. Holly, I can already hear you getting misty. Save it for the card.",
    mood: "calculating",
    championGiftId: "walt-lap-desk",
    targets: "holly",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "It's not about the thing, Bolt, it's about the moment. Imagine Walt in March, flipping through his Winter Birding Journal and finding the morning the cardinal came back. Your lap desk holds a newspaper. This holds a whole winter.",
    mood: "swooning",
    championGiftId: "walt-journal",
    targets: "bolt",
  },
  {
    kind: "elf",
    elf: "jinx",
    text: "BORING and also BORING. Hear me out: the Bird Feeder with a Tiny Camera, so every chickadee gets its own close-up. *click click* Captain Clipboard, does your lap desk have a red carpet premiere?",
    mood: "gleeful",
    championGiftId: "walt-camera-feeder",
    targets: "bolt",
  },
  {
    kind: "heckle",
    text: "Will nobody think of the puns? Walt NEEDS more puns!",
  },
  {
    kind: "elf",
    elf: "bolt",
    text: "Noted, gallery. I've run the numbers on the Pun-a-Day Bird Calendar: 365 puns, zero of them useful, a perfect score on the wrong test. My pick stays the Lap Desk for Crosswords. Jinx, your feeder runs on batteries, and batteries are where joy goes to die.",
    mood: "unimpressed",
    championGiftId: "walt-lap-desk",
    targets: "jinx",
  },
  { kind: "cheers", tally: { bolt: 1, holly: 3, jinx: 5 } },
  {
    kind: "elf",
    elf: "jinx",
    text: "FIVE CHEERS! Hear that, Captain Clipboard? That's the sound of drama. Holly, picture it: the Bird Feeder with a Tiny Camera catches your cardinal coming back, so you get the memory AND the photo. *ding ding* Team-up?",
    mood: "explosive",
    championGiftId: "walt-camera-feeder",
    targets: "holly",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Oh, Jinx, you sweet little chaos goblin, that was almost poetic. But a camera sees the cardinal, and Walt's wobbly handwriting remembers how it felt, so I'm keeping the Winter Birding Journal. Bolt, three cheers says the crowd has a heart, even if your spreadsheet doesn't.",
    mood: "triumphant",
    championGiftId: "walt-journal",
    targets: "bolt",
  },
];

const verdict: Verdict = {
  pickGiftId: "walt-camera-feeder",
  reason:
    "Ho ho ho! Walt spends his mornings watching birds, and this lets him keep every single visitor. It turns his window into a front-row seat, and he'll have new photos to show at every family dinner.",
  rulings: {
    bolt: "Bolt, sensible as a snow shovel. That lap desk was a fine, fine argument.",
    holly:
      "Holly, you've warmed this old heart. Keep the journal in your pocket for his birthday.",
    jinx: "Jinx, the camera feeder is brilliant and under budget, which surprised all of us.",
  },
  crowdNote:
    "The gallery cheered loudest for Jinx, and whoever shouted about puns was not wrong.",
  tagPoem: [
    "For Walt, who knows each feather's name,",
    "Your window birds are bound for fame.",
    "Each finch and jay will strike a pose,",
    "And what they think of puns, who knows?",
  ],
  card: {
    priceRange: "$30 to $40",
    whereToFind: "Garden centres or wild bird hobby shops",
    wrappingTip:
      "Wrap it in brown paper and tie on a sprig of pine and a tiny bag of sunflower seeds.",
    pairsWellWith: "A bag of mixed birdseed and the Winter Birding Journal",
  },
  santaMood: "delighted",
};

export const waltFixture: Fixture = {
  recipient: getPreset("walt").recipient,
  ideas,
  transcript,
  elfStreams: toElfStreams(transcript),
  verdict,
};
