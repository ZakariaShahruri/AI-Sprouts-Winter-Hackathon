import { toElfStreams, type Fixture } from "@/lib/fixtures/fixture";
import { getPreset } from "@/lib/presets";
import type { Gift, TranscriptEntry, Verdict } from "@/lib/schemas";

const ideas: Gift[] = [
  {
    id: "maya-lunchbox",
    name: "Triceratops Lunchbox",
    description:
      "An insulated lunchbox shaped like a triceratops head, with three snack compartments and a sturdy handle.",
    estimatedPrice: 15,
    category: "useful",
    whyItFits:
      "She'll use it every school day, and the triceratops guards her crackers.",
  },
  {
    id: "maya-raincoat",
    name: "Solar System Raincoat",
    description:
      "A bright raincoat printed with all eight planets, with reflective stripes for dark winter mornings.",
    estimatedPrice: 24,
    category: "useful",
    whyItFits:
      "Space on every rainy walk to school, and drivers can see her coming.",
  },
  {
    id: "maya-star-map",
    name: "Birthday Star Map",
    description:
      "A printed poster of the night sky exactly as it looked the night she was born, with her name in the corner.",
    estimatedPrice: 20,
    category: "meaningful",
    whyItFits: "Her love of space, plus a piece of her own story on the wall.",
  },
  {
    id: "maya-storybook",
    name: "Dino Expedition Storybook Starring Maya",
    description:
      "A personalised picture book where Maya leads a daring dinosaur expedition, with her name on every page.",
    estimatedPrice: 24,
    category: "meaningful",
    whyItFits: "She gets to be the hero of her favourite subject.",
  },
  {
    id: "maya-slime-lab",
    name: "Glow-in-the-Dark Slime Lab",
    description:
      "A kit for mixing glowing, colour-changing slime, with safety goggles and a lab badge sticker.",
    estimatedPrice: 18,
    category: "wild",
    whyItFits:
      "Slime that glows, made by a scientist in goggles. Peak age nine.",
  },
  {
    id: "maya-volcano",
    name: "Erupting Dino Volcano Kit",
    description:
      "Build a volcano, hide dinosaur eggs inside, then set off a fizzy foam eruption to hatch them.",
    estimatedPrice: 21,
    category: "wild",
    whyItFits: "Dinosaurs, goo and an eruption, all in one box.",
  },
];

const transcript: TranscriptEntry[] = [
  {
    kind: "elf",
    elf: "bolt",
    text: "Let's be sensible. Maya takes lunch to school about 180 days a year, and the Triceratops Lunchbox shows up for every one of them. Jinx, before you say the word slime, I have already rolled up the good carpet.",
    mood: "calculating",
    championGiftId: "maya-lunchbox",
    targets: "jinx",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Oh, Bolt, a lunchbox? Imagine Maya at nine, at nineteen, at ninety, looking up at her Birthday Star Map and finding the exact sky from the night she arrived. It's not about the thing. It's about telling her she's part of the universe.",
    mood: "inspired",
    championGiftId: "maya-star-map",
    targets: "bolt",
  },
  {
    kind: "elf",
    elf: "jinx",
    text: "Hear me out: the Erupting Dino Volcano Kit. *KABOOM* Foam everywhere, baby dinosaurs hatching, a nine-year-old shrieking with joy! Holly, your star map is very pretty, but does it ERUPT?",
    mood: "explosive",
    championGiftId: "maya-volcano",
    targets: "holly",
  },
  { kind: "heckle", text: "What about the slime?! She literally said slime!" },
  {
    kind: "elf",
    elf: "bolt",
    text: "Slime. The gallery wants slime. Slime ends up on the carpet, in the dark, where nobody can find it. I'm keeping the Triceratops Lunchbox, which has never once leaked or hatched. Jinx, I can hear you thinking. Don't.",
    mood: "outraged",
    championGiftId: "maya-lunchbox",
    targets: "jinx",
  },
  { kind: "cheers", tally: { bolt: 1, holly: 4, jinx: 6 } },
  {
    kind: "elf",
    elf: "jinx",
    text: "SIX CHEERS and the gallery said SLIME! I'm switching to the Glow-in-the-Dark Slime Lab, because glowing goo beats regular goo every time. *bloop bloop* Captain Clipboard, I'll even let you label the jars.",
    mood: "gleeful",
    championGiftId: "maya-slime-lab",
    targets: "bolt",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Four cheers? I'm not crying, you're crying. Bolt, a lunchbox feeds her for a day, but the Birthday Star Map tells her she's made of stardust. Jinx, darling, the slime can glow right underneath it.",
    mood: "teary",
    championGiftId: "maya-star-map",
    targets: "bolt",
  },
];

const verdict: Verdict = {
  pickGiftId: "maya-star-map",
  reason:
    "Maya loves space, and this shows her the real sky from the night she was born. She'll keep it long after the slime dries out, and it fits the budget with room to spare.",
  rulings: {
    bolt: "Bolt, that lunchbox is so sensible it practically packs itself.",
    holly: "Holly, you've done it again, and now an old man needs a hanky.",
    jinx: "Jinx, you switched gifts halfway and somehow made it better. Please stay away from my carpet.",
  },
  crowdNote:
    "The gallery cheered loudest for Jinx and the slime. I heard you, slime fans. Loudly.",
  tagPoem: [
    "For Maya, bright as any star,",
    "Here's proof of just how grand you are.",
    "The sky that shone the night you came",
    "Still has a star that knows your name.",
  ],
  card: {
    priceRange: "$15 to $25",
    whereToFind: "Print shops or custom poster makers",
    wrappingTip:
      "Roll it in a tube and wrap it in dark blue paper with silver star stickers.",
    pairsWellWith: "A pack of glow-in-the-dark ceiling stars",
  },
  santaMood: "amused",
};

export const mayaFixture: Fixture = {
  recipient: getPreset("maya").recipient,
  ideas,
  transcript,
  elfStreams: toElfStreams(transcript),
  verdict,
};
