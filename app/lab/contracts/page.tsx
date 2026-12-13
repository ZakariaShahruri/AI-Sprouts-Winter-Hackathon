"use client";

import { useState } from "react";

import { formatPrice } from "@/lib/budget";
import { CHARACTERS } from "@/lib/characters";
import type { Fixture } from "@/lib/fixtures/fixture";
import { FIXTURE_IDS, FIXTURES, type FixtureId } from "@/lib/fixtures/registry";
import { PRESETS } from "@/lib/presets";
import type { Gift, TranscriptEntry } from "@/lib/schemas";

// Plain readout of the fixtures, for reading them in a browser. No styling.

function fixtureLabel(id: FixtureId): string {
  return PRESETS.find((preset) => preset.id === id)?.label ?? "Anyone else";
}

function giftName(gifts: Gift[], id: string): string {
  return gifts.find((gift) => gift.id === id)?.name ?? id;
}

function TranscriptLine({
  entry,
  gifts,
}: {
  entry: TranscriptEntry;
  gifts: Gift[];
}) {
  if (entry.kind === "heckle") {
    return (
      <p>
        <strong>Gallery:</strong> {entry.text}
      </p>
    );
  }
  if (entry.kind === "santa") {
    return (
      <p>
        <strong>Santa:</strong> {entry.text}
      </p>
    );
  }
  if (entry.kind === "cheers") {
    const { bolt, holly, jinx } = entry.tally;
    return (
      <p>
        <strong>Cheers:</strong> Bolt {bolt}, Holly {holly}, Jinx {jinx}
      </p>
    );
  }
  const target = entry.targets ? CHARACTERS[entry.targets].name : "nobody";
  return (
    <p>
      <strong>{CHARACTERS[entry.elf].name}</strong> ({entry.mood}, backing{" "}
      {giftName(gifts, entry.championGiftId)}, answering {target}): {entry.text}
    </p>
  );
}

function FixtureView({ fixture }: { fixture: Fixture }) {
  const { recipient, ideas, transcript, verdict } = fixture;
  return (
    <article>
      <h2>{recipient.name}</h2>
      <p>
        {recipient.ageGroup}, likes {recipient.interests.join(", ")}, budget{" "}
        {formatPrice(recipient.budget)}
      </p>

      <h3>Ideas</h3>
      <ul>
        {ideas.map((gift) => (
          <li key={gift.id}>
            <strong>{gift.name}</strong> ({gift.category},{" "}
            {formatPrice(gift.estimatedPrice)}): {gift.description}{" "}
            <em>{gift.whyItFits}</em>
          </li>
        ))}
      </ul>

      <h3>Debate</h3>
      {transcript.map((entry, index) => (
        <TranscriptLine key={index} entry={entry} gifts={ideas} />
      ))}

      <h3>Verdict</h3>
      <p>
        <strong>Pick:</strong> {giftName(ideas, verdict.pickGiftId)} (Santa is{" "}
        {verdict.santaMood})
      </p>
      <p>{verdict.reason}</p>
      <ul>
        <li>Bolt: {verdict.rulings.bolt}</li>
        <li>Holly: {verdict.rulings.holly}</li>
        <li>Jinx: {verdict.rulings.jinx}</li>
      </ul>
      {verdict.crowdNote && <p>Crowd: {verdict.crowdNote}</p>}
      <p>
        {verdict.tagPoem.map((line) => (
          <span key={line}>
            {line}
            <br />
          </span>
        ))}
      </p>
      <ul>
        <li>Price range: {verdict.card.priceRange}</li>
        <li>Where to find it: {verdict.card.whereToFind}</li>
        <li>Wrapping tip: {verdict.card.wrappingTip}</li>
        <li>Pairs well with: {verdict.card.pairsWellWith}</li>
      </ul>
    </article>
  );
}

export default function ContractsLab() {
  const [selected, setSelected] = useState<FixtureId>("walt");

  return (
    <main>
      <h1>Contracts lab</h1>
      <nav aria-label="Fixtures">
        <ul>
          {FIXTURE_IDS.map((id) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={id === selected}
                onClick={() => setSelected(id)}
              >
                {fixtureLabel(id)}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <FixtureView fixture={FIXTURES[selected]} />
    </main>
  );
}
