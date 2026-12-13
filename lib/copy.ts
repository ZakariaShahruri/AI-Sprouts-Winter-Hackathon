/**
 * Every user-facing string, keyed by screen and then by purpose.
 * First draft. The final copy pass happens in Stage 7.
 */
export const copy = {
  app: {
    title: "Santa's Workshop Gift Finder",
    tagline: "Three elves argue. Santa decides. You get the perfect gift.",
  },
  form: {
    heading: "Who's on your list?",
    presetsHeading: "Or try one of ours",
    labels: {
      name: "Name",
      ageGroup: "Age group",
      interests: "Interests",
      budget: "Budget",
      vibe: "Vibe",
      notes: "Anything else the elves should know?",
    },
    placeholders: {
      name: "Grandpa Walt",
      interests: "Type an interest and press Enter",
      vibe: "Cozy, outdoorsy, chaotic...",
      notes: "Allergic to glitter, already owns three scarves...",
    },
    ageGroups: {
      kid: "Kid",
      teen: "Teen",
      adult: "Adult",
      senior: "Senior",
    },
    hints: {
      interests: "Add between 1 and 8.",
      budget: "Any amount from $1 to $10,000.",
      optional: "Optional",
    },
    removeInterest: "Remove interest",
    errors: {
      nameRequired: "The elves need a name to write on the tag.",
      nameTooLong: "That name won't fit on the tag. Keep it to 40 characters.",
      interestsRequired: "Add at least one interest so the elves have a clue.",
      interestsTooMany:
        "Eight interests is the limit. The elves get overexcited.",
      interestTooLong: "Keep each interest to 40 characters.",
      budgetRequired: "Set a budget. Bolt insists.",
      budgetRange: "The budget has to be between $1 and $10,000.",
    },
    submit: "Send it to the workshop",
  },
  loading: {
    ideas: "The elves are raiding the workshop shelves...",
    debate: "The elves are taking their places...",
    santa: "Santa is stroking his beard and thinking...",
  },
  waiting: {
    bolt: "Bolt is running the numbers...",
    holly: "Holly is dabbing her eyes and choosing her words...",
    jinx: "Jinx is plotting something...",
    santa: "Santa is weighing every argument...",
  },
  ideas: {
    heading: "What the elves found",
    estimatedPrice: "Estimated price",
    whyItFits: "Why it fits",
    categories: {
      useful: "Useful",
      meaningful: "Meaningful",
      wild: "Wild",
    },
    startDebate: "Let the elves argue",
    empty: "The shelves are bare. The elves found nothing in budget.",
  },
  debate: {
    heading: "The great gift debate",
    roundOne: "Round 1",
    roundTwo: "Round 2",
    champions: "Backing",
    heckle: {
      label: "Shout from the gallery",
      placeholder: "Shout from the gallery...",
      submit: "Shout",
      tooLong: "Too long to shout. Keep it to 120 characters.",
      rejected: "Santa covered the elves' ears. Try something kinder.",
      queued: "The elves heard you. Someone will answer next turn.",
    },
    cheers: {
      label: "Cheer",
      bolt: "Cheer for Bolt",
      holly: "Cheer for Holly",
      jinx: "Cheer for Jinx",
    },
    retryTurn: "Try that turn again",
    callSanta: "Call Santa",
    skipTurn: "Skip this turn",
  },
  verdict: {
    heading: "Santa's verdict",
    order: "Order in the workshop!",
    skip: "Skip the drumroll",
    stamp: "NICE LIST APPROVED",
    rulingsHeading: "Santa's rulings",
    crowdHeading: "A word for the gallery",
    pickHeading: "The pick",
    tag: {
      to: "To",
      from: "From",
      fromName: "Santa's Workshop",
      download: "Download the gift tag",
    },
    card: {
      heading: "Good to know",
      priceRange: "Price range",
      whereToFind: "Where to find it",
      wrappingTip: "Wrapping tip",
      pairsWellWith: "Pairs well with",
      priceNote: "Prices are elf estimates, not quotes.",
    },
    askAgain: "Ask the elves again",
    share: {
      copy: "Copy the verdict link",
      copied: "Verdict link copied",
      tooLong: "This verdict is too grand to fit in a link.",
      sharedHeading: "A verdict from Santa's Workshop",
      findYourOwn: "Find your own gift",
      badLink:
        "Oh dear, the elves can't read this verdict link. It may have been torn in the post.",
    },
    save: "Save to the Nice List",
    saved: "Saved to the Nice List",
    fallbackReason:
      "Santa's pen ran out of ink, so the elves counted the votes. This gift had the most support and fits the budget.",
  },
  reveal: {
    skip: "Skip to the verdict",
    bang: "Bang!",
    sound: "Courtroom sound",
    soundOn: "on",
    soundOff: "off",
  },
  deliberation: [
    "The court reviews the exhibits…",
    "Santa consults the Naughty-or-Nice ledger…",
    "Bolt objects to the pace…",
    "Holly dabs her eyes with a mitten…",
    "Jinx is told to sit down. Again.",
    "Santa strokes his beard, gravely…",
  ],
  court: {
    presiding: "The Hon. S. Claus, presiding",
    inRe: "In re",
    budget: "budget",
    recordLabel: "Official record",
    recordHead: "Official record of the hearing",
    fromGallery: "[From the gallery]",
    addressCourt: "Address the court",
    enterRecord: "Enter into the record",
    applaudGroup: "Applaud counsel",
    applaud: "Applaud {name}",
    cheers: "Cheers",
    back: "Back",
    next: "Next",
    speakerTitle: "{name}, {title}",
    counsel: {
      bolt: "Counsel for the Useful",
      holly: "Counsel for the Heartfelt",
      jinx: "Counsel for the Spectacular",
    },
  },
  readAloud: {
    label: "Read aloud",
    on: "on",
    off: "off",
  },
  list: {
    heading: "The Nice List",
    empty: "Nobody on the Nice List yet. Save a verdict to start it.",
    remove: "Remove",
  },
  sound: {
    mute: "Mute the elves",
    unmute: "Let the elves speak",
  },
  replay: {
    banner:
      "Replay mode: the workshop's wires are tangled, so you're watching a recorded debate.",
  },
  errors: {
    ideasFailed: "Jinx knocked over the idea shelf. Want to try again?",
    santaFailed: "Santa dozed off in his chair. Give him a nudge.",
    offline: "The workshop has lost its signal. Replay mode still works.",
    generic: "Something in the workshop went bang. Let's try that again.",
    elfFailed: {
      bolt: "Bolt dropped his clipboard mid-sentence.",
      holly: "Holly got a bit too emotional to finish.",
      jinx: "Jinx knocked over the server. Retrying...",
    },
    retry: "Try again",
    useReplay: "Watch a recorded debate",
    reset: "Start over",
  },
} as const;

export type Copy = typeof copy;
