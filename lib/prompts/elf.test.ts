import { describe, expect, it } from "vitest";

import { CHARACTERS } from "@/lib/characters";
import { waltFixture } from "@/lib/fixtures/walt";
import {
  buildElfPrompt,
  pendingHeckle,
  personaFor,
  rivalsOf,
} from "@/lib/prompts/elf";
import {
  ELF_IDS,
  ELF_TEXT_MAX,
  META_DELIMITER,
  type ElfId,
  type ElfTurnRequest,
  type TranscriptEntry,
} from "@/lib/schemas";

const { recipient, ideas: gifts, transcript } = waltFixture;

function request(
  elf: ElfId,
  round: 1 | 2,
  entries: TranscriptEntry[] = [],
): ElfTurnRequest {
  return { elf, round, recipient, gifts, transcript: entries };
}

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe("personas", () => {
  const traits: { [E in ElfId]: string[] } = {
    bolt: ["practical", "Let's be sensible", "I've run the numbers", "toaster"],
    holly: ["sentimental", "Imagine their face", "It's not about the thing"],
    jinx: ["chaotic", "Hear me out", "BORING", "Captain Clipboard"],
  };

  it.each(ELF_IDS)("%s has its key traits and every mood", (elf) => {
    const persona = personaFor(elf);
    for (const trait of traits[elf]) expect(persona).toContain(trait);
    for (const mood of CHARACTERS[elf].moods) expect(persona).toContain(mood);
  });

  it.each(ELF_IDS)("%s names both rivals", (elf) => {
    for (const rival of rivalsOf(elf)) {
      expect(personaFor(elf)).toContain(CHARACTERS[rival].name);
    }
  });

  it.each(ELF_IDS)("%s has the guardrails and stays short", (elf) => {
    const persona = personaFor(elf);
    expect(persona).toMatch(/family friendly/i);
    expect(persona).toMatch(/no emoji/i);
    expect(persona).toMatch(/never mention real brands, stores/i);
    expect(persona).toMatch(/never mention AI/i);
    expect(wordCount(persona)).toBeLessThanOrEqual(250);
  });

  it("keeps Jinx safe", () => {
    expect(personaFor("jinx")).toMatch(/never unkind and never unsafe/i);
  });
});

describe("pendingHeckle", () => {
  it("finds a heckle shouted since the last elf spoke", () => {
    expect(pendingHeckle(transcript.slice(0, 4))?.text).toBe(
      "Will nobody think of the puns? Walt NEEDS more puns!",
    );
  });

  it("ignores a heckle an elf has already answered", () => {
    expect(pendingHeckle(transcript.slice(0, 5))).toBeUndefined();
    expect(pendingHeckle([])).toBeUndefined();
  });
});

describe("buildElfPrompt", () => {
  it("uses the elf's persona as the system prompt", () => {
    for (const elf of ELF_IDS) {
      expect(buildElfPrompt(request(elf, 1)).system).toBe(personaFor(elf));
    }
  });

  it("includes the recipient and every gift with its id", () => {
    const { user } = buildElfPrompt(request("bolt", 1));
    expect(user).toContain("Grandpa Walt");
    expect(user).toContain("birdwatching");
    expect(user).toContain("$40");
    for (const gift of gifts) {
      expect(user).toContain(`"${gift.id}"`);
      expect(user).toContain(gift.name);
    }
  });

  it("includes the transcript so far", () => {
    const { user } = buildElfPrompt(
      request("holly", 1, transcript.slice(0, 1)),
    );
    expect(user).toContain("Save it for the card.");
    expect(user).toContain('backing "walt-lap-desk"');
  });

  it("says when nobody has spoken yet", () => {
    expect(buildElfPrompt(request("bolt", 1)).user).toContain(
      "Nobody has spoken yet",
    );
  });

  it("asks the elf to react first to the latest heckle", () => {
    const { user } = buildElfPrompt(request("bolt", 2, transcript.slice(0, 4)));
    expect(user).toContain(
      'The audience just shouted: "Will nobody think of the puns? Walt NEEDS more puns!"',
    );
    expect(user).toMatch(/React to it first/);
  });

  it("does not ask for a reaction when there is no fresh heckle", () => {
    const { user } = buildElfPrompt(request("bolt", 1, transcript.slice(0, 3)));
    expect(user).not.toContain("The audience just shouted");
  });

  it("includes the cheers tally", () => {
    const { user } = buildElfPrompt(request("jinx", 2, transcript.slice(0, 6)));
    expect(user).toContain("Bolt 1, Holly 3, Jinx 5");
    expect(user).toMatch(/brag if you lead, sulk if you trail/);
  });

  it("requires an attack on a rival by name in round 2 only", () => {
    const round2 = buildElfPrompt(request("holly", 2, transcript)).user;
    expect(round2).toContain(
      "MUST answer or attack at least one rival by name",
    );
    expect(round2).toContain("(Bolt or Jinx)");

    const round1 = buildElfPrompt(request("holly", 1)).user;
    expect(round1).not.toContain("MUST answer or attack");
    expect(round1).toContain("This is round 1");
  });

  it("asks for one gift and a short turn", () => {
    const { user } = buildElfPrompt(request("bolt", 1));
    expect(user).toContain("Champion exactly one gift");
    expect(user).toContain("2 to 4 sentences");
    expect(user).toContain(`under ${ELF_TEXT_MAX} characters`);
    expect(user).toContain("never reuse a line or joke");
    expect(user).toContain("never the person receiving the gift");
  });

  it.each(ELF_IDS)(
    "gives %s the META instruction with only its own moods",
    (elf) => {
      const { user } = buildElfPrompt(request(elf, 1));
      expect(user).toContain(META_DELIMITER);
      expect(user).toContain(
        `mood is one of: ${CHARACTERS[elf].moods.join(", ")}.`,
      );
      expect(user).toContain("championGiftId");

      const otherMoods = ELF_IDS.filter((other) => other !== elf)
        .flatMap((other) => CHARACTERS[other].moods)
        .filter((mood) => !CHARACTERS[elf].moods.some((own) => own === mood));
      for (const mood of otherMoods) expect(user).not.toContain(mood);
    },
  );

  it("only offers rivals as targets", () => {
    const { user } = buildElfPrompt(request("jinx", 1));
    expect(user).toContain('targets is "bolt" or "holly"');
  });

  it("includes optional recipient details when given", () => {
    const { user } = buildElfPrompt({
      ...request("bolt", 1),
      recipient: { ...recipient, vibe: "cosy", notes: "Loves owls." },
    });
    expect(user).toContain("Vibe: cosy");
    expect(user).toContain("Notes from the gift giver: Loves owls.");
  });
});

describe("rivalry context", () => {
  it("adds the scoreboard when wins exist", () => {
    const { user } = buildElfPrompt({
      ...request("bolt", 1),
      rivalry: { bolt: 3, holly: 5, jinx: 1 },
    });
    expect(user).toContain("Bolt 3, Holly 5, Jinx 1");
    expect(user).toContain("once");
  });

  it("leaves it out when absent or all zero", () => {
    expect(buildElfPrompt(request("bolt", 1)).user).not.toContain("scoreboard");
    const zero = {
      ...request("bolt", 1),
      rivalry: { bolt: 0, holly: 0, jinx: 0 },
    };
    expect(buildElfPrompt(zero).user).not.toContain("scoreboard");
  });
});
