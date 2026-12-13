import { toElfStreams, type Fixture } from "@/lib/fixtures/fixture";
import { getPreset } from "@/lib/presets";
import type { Gift, TranscriptEntry, Verdict } from "@/lib/schemas";

const ideas: Gift[] = [
  {
    id: "theo-skate-tool",
    name: "Skate Multi-Tool and Bearing Kit",
    description:
      "A pocket T-tool with every socket a skateboard needs, plus spare bearings and a little tin of bearing oil.",
    estimatedPrice: 30,
    category: "useful",
    whyItFits:
      "Loose trucks get fixed at the skatepark, so he isn't walking home.",
  },
  {
    id: "theo-tuner-capo",
    name: "Clip-On Tuner and Capo Set",
    description:
      "A clip-on headstock tuner, a quick-change capo and a tin of picks, all in a small zip case.",
    estimatedPrice: 25,
    category: "useful",
    whyItFits:
      "In tune in ten seconds, and the capo lets him play any song in his key.",
  },
  {
    id: "theo-strap",
    name: "Custom Engraved Guitar Strap",
    description:
      "A leather guitar strap with his initials and the date he learned his first song tooled into the end.",
    estimatedPrice: 45,
    category: "meaningful",
    whyItFits:
      "Every practice and every gig, he carries his own story on his shoulder.",
  },
  {
    id: "theo-casebook",
    name: "Detective's Casebook Journal",
    description:
      "A battered-looking notebook styled like an old detective's casebook, for lyrics, trick lists and plot theories.",
    estimatedPrice: 22,
    category: "meaningful",
    whyItFits:
      "For the reader who solves it by chapter three, and then writes a song about it.",
  },
  {
    id: "theo-escape-box",
    name: "Mystery Escape Room in a Box",
    description:
      "A boxed escape room with coded letters, a locked case and a whodunnit to crack at the kitchen table.",
    estimatedPrice: 35,
    category: "wild",
    whyItFits: "He gets to be the detective in his own mystery novel.",
  },
  {
    id: "theo-light-wheels",
    name: "Light-Up Skateboard Wheels",
    description:
      "Four wheels that glow and flash as they spin, powered by the ride itself. No batteries needed.",
    estimatedPrice: 55,
    category: "wild",
    whyItFits:
      "Evening sessions become a light show. People will notice. That's the point.",
  },
];

const transcript: TranscriptEntry[] = [
  {
    kind: "elf",
    elf: "bolt",
    text: "I've run the numbers. Theo tunes up every practice, and the Clip-On Tuner and Capo Set does it in ten seconds, which saves about two hours by March. Jinx, please step away from the glowing wheels.",
    mood: "smug",
    championGiftId: "theo-tuner-capo",
    targets: "jinx",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Two whole hours, Bolt, how romantic. Imagine Theo on his first real stage, with his initials and the day he learned his first song on the Custom Engraved Guitar Strap. It's not about the thing. It's about being the one who believed in him first.",
    mood: "swooning",
    championGiftId: "theo-strap",
    targets: "bolt",
  },
  {
    kind: "elf",
    elf: "jinx",
    text: "LIGHT. UP. WHEELS. *whoosh* Theo rolls into the skatepark at dusk on the Light-Up Skateboard Wheels, glowing like a comet, and every head turns. Holly, I adore you, but a strap just hangs there.",
    mood: "gleeful",
    championGiftId: "theo-light-wheels",
    targets: "holly",
  },
  {
    kind: "heckle",
    text: "Isn't he into mystery novels? Nobody has mentioned the mysteries!",
  },
  {
    kind: "elf",
    elf: "bolt",
    text: "A fair point from the gallery. I've run the numbers on the Mystery Escape Room in a Box: one box, four players, a full evening, no batteries and nothing that rolls into traffic. I'm switching. Jinx, that is what a safe thrill looks like.",
    mood: "calculating",
    championGiftId: "theo-escape-box",
    targets: "jinx",
  },
  { kind: "cheers", tally: { bolt: 4, holly: 2, jinx: 3 } },
  {
    kind: "elf",
    elf: "jinx",
    text: "Captain Clipboard picked a WILD gift and got four cheers for it? I am deeply offended and also weirdly proud. *sniff* But the Light-Up Skateboard Wheels still glow, Bolt, and your box doesn't.",
    mood: "offended",
    championGiftId: "theo-light-wheels",
    targets: "bolt",
  },
  {
    kind: "elf",
    elf: "holly",
    text: "Bolt, you old softie, an evening solving mysteries together is basically a memory. I'm so proud of you. But the Custom Engraved Guitar Strap goes to every gig he'll ever play, so I'm keeping it, and Jinx, your wheels can light his way home.",
    mood: "inspired",
    championGiftId: "theo-strap",
    targets: "bolt",
  },
];

const verdict: Verdict = {
  pickGiftId: "theo-escape-box",
  reason:
    "Theo loves a good mystery, and this lets him live inside one for an evening instead of only reading it. He can share it with friends, and it comes in well under budget.",
  rulings: {
    bolt: "Bolt, you picked the wild gift and made it sound sensible. I may need to sit down.",
    holly:
      "Holly, that strap would make any guitarist blush. A very fine runner-up.",
    jinx: "Jinx, the wheels were dazzling. My eyes still need a minute.",
  },
  crowdNote:
    "The gallery asked about the mysteries, and Bolt listened. Four cheers well earned.",
  tagPoem: [
    "For Theo, sharpest sleuth in town,",
    "Here's one more case to track down.",
    "Crack every code and turn each key,",
    "Then play the culprit's theme in C.",
  ],
  card: {
    priceRange: "$25 to $40",
    whereToFind: "Game shops, toy shops or puzzle shops",
    wrappingTip:
      "Wrap it in plain brown paper, stamp it CONFIDENTIAL in red and tie it with string.",
    pairsWellWith: "A fresh mystery novel and a big bowl of popcorn",
  },
  santaMood: "amused",
};

export const theoFixture: Fixture = {
  recipient: getPreset("theo").recipient,
  ideas,
  transcript,
  elfStreams: toElfStreams(transcript),
  verdict,
};
