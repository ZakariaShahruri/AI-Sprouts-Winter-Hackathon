import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";

import { Avatar } from "@/components/avatar/Avatar";
import { formatPrice } from "@/lib/budget";
import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import { waltFixture } from "@/lib/fixtures/walt";
import { PRESETS } from "@/lib/presets";
import {
  AGE_GROUPS,
  ELF_IDS,
  type CharacterId,
  type ElfId,
  type TranscriptEntry,
} from "@/lib/schemas";
import {
  CHARACTER_COLORS,
  ROLE_COLORS,
  TEXT_PAIRS,
  TYPE_SCALE,
  type Hex,
} from "@/lib/tokens";

export const metadata: Metadata = {
  title: "Design tokens | Lab",
};

// Proves the Courtroom design system using only its tokens and utilities.
// Every specimen uses the Grandpa Walt fixture.

const { recipient, ideas, transcript, verdict } = waltFixture;

/** The first four elf turns and the heckle between them. */
const RECORD = transcript.slice(0, 5);

const CHEERS = transcript.find(
  (entry): entry is Extract<TranscriptEntry, { kind: "cheers" }> =>
    entry.kind === "cheers",
)?.tally ?? { bolt: 0, holly: 0, jinx: 0 };

const PICK =
  ideas.find((gift) => gift.id === verdict.pickGiftId)?.name ??
  verdict.pickGiftId;

/** Ink colour class per character. Literal so Tailwind sees it. */
const INK_CLASS: Record<CharacterId, string> = {
  bolt: "text-bolt-ink",
  holly: "text-holly-ink",
  jinx: "text-jinx-ink",
  santa: "text-santa-ink",
};

/** Placeholder avatars take the character's figure colour. */
const FIGURE_FILL: Record<CharacterId, string> = {
  bolt: "[&_circle]:fill-bolt-figure",
  holly: "[&_circle]:fill-holly-figure",
  jinx: "[&_circle]:fill-jinx-figure",
  santa: "[&_circle]:fill-santa-figure",
};

const TYPE_CLASS: Record<keyof typeof TYPE_SCALE, string> = {
  fine: "font-body text-fine",
  label: "font-body caps",
  body: "font-body text-body",
  record: "font-body text-record",
  speaker: "font-body text-speaker font-semibold",
  lede: "font-display text-lede italic",
  count: "font-body text-count font-semibold numerals",
  "title-3": "font-display text-title-3",
  "title-2": "font-display text-title-2",
  gift: "font-display text-gift",
  "title-1": "font-display text-title-1",
};

const TYPE_USE: Record<keyof typeof TYPE_SCALE, string> = {
  fine: "Small print that carries nothing important",
  label: "Caps labels and brass on wood, tracked 0.14em",
  body: "Body text on paper, the minimum",
  record: "The debate record at 1024px and up",
  speaker: "Speaker names in the record",
  lede: "Case names and ledes",
  count: "Cheer counts, tabular figures",
  "title-3": "Small titles",
  "title-2": "Section titles",
  gift: "The picked gift",
  "title-1": "Page titles",
};

function plateVar(id: CharacterId): CSSProperties {
  return { "--bench-plate": `var(--color-${id}-plate)` } as CSSProperties;
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-8 border-b border-brass pb-2 font-display text-title-2 text-surface-paper">
      {children}
    </h2>
  );
}

function pairsFor(hex: Hex): string[] {
  return TEXT_PAIRS.filter((pair) => pair.fg === hex || pair.bg === hex).map(
    (pair) => pair.label,
  );
}

function Swatch({ token, hex }: { token: string; hex: Hex }) {
  const pairs = pairsFor(hex);
  return (
    <li className="bg-surface-paper text-ink shadow-lamp-sm">
      <span
        className="block h-20 border-b-4 border-brass"
        style={{ background: `var(--color-${token})` }}
      />
      <div className="p-4">
        <p className="font-semibold">{token}</p>
        <p className="numerals text-ink-muted" data-hex={hex}>
          {hex}
        </p>
        <p className="mt-2 text-body text-ink-muted">
          {pairs.length > 0 ? `With: ${pairs.join("; ")}` : "Lines only"}
        </p>
      </div>
    </li>
  );
}

function Swatches() {
  return (
    <section data-section="swatches" className="py-12">
      <SectionTitle>Colour</SectionTitle>
      <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-5">
        {Object.entries(ROLE_COLORS).map(([token, hex]) => (
          <Swatch key={token} token={token} hex={hex} />
        ))}
      </ul>
      <h3 className="mt-12 mb-6 caps text-brass-bright">
        Characters: ink, plate, figure
      </h3>
      <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
        {(Object.keys(CHARACTER_COLORS) as CharacterId[]).map((id) => (
          <li key={id}>
            <p className="mb-3 caps text-brass-bright">{CHARACTERS[id].name}</p>
            <ul className="grid gap-4">
              {(["ink", "plate", "figure"] as const).map((role) => (
                <Swatch
                  key={role}
                  token={`${id}-${role}`}
                  hex={CHARACTER_COLORS[id][role]}
                />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TypeScale() {
  const sizes = Object.entries(TYPE_SCALE).sort(([, a], [, b]) => b - a) as [
    keyof typeof TYPE_SCALE,
    number,
  ][];
  return (
    <section data-section="type" className="py-12">
      <SectionTitle>Type</SectionTitle>
      <ol className="grid gap-6 bg-surface-paper p-8 text-ink shadow-lamp">
        {sizes.map(([name, px]) => (
          <li
            key={name}
            className="grid gap-2 border-b border-rule pb-4 md:grid-cols-[18rem_1fr]"
          >
            <p className="numerals text-body text-margin">
              text-{name}, {px}px. {TYPE_USE[name]}
            </p>
            <p className={TYPE_CLASS[name]}>{recipient.name}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Portrait({
  id,
  mood,
  size = 112,
}: {
  id: CharacterId;
  mood: string;
  size?: number;
}) {
  return (
    <div
      className="frame-portrait w-32 shrink-0 [&_*]:animate-none! [&_*]:transition-none!"
      style={plateVar(id)}
    >
      <Avatar
        character={id}
        mood={mood}
        speaking={false}
        size={size}
        className={`${FIGURE_FILL[id]} [&_text]:fill-ink`}
      />
    </div>
  );
}

function moodsFor(id: ElfId): string[] {
  const moods = transcript.flatMap((entry) =>
    entry.kind === "elf" && entry.elf === id ? [entry.mood] : [],
  );
  return id === "bolt" ? moods.slice(0, 2) : moods.slice(0, 1);
}

function Bench({ id }: { id: ElfId }) {
  const character = CHARACTERS[id];
  return (
    <li
      className="surface-bench flex flex-wrap items-center gap-4 p-4"
      style={plateVar(id)}
    >
      <div className="flex gap-2">
        {moodsFor(id).map((mood) => (
          <Portrait key={mood} id={id} mood={mood} />
        ))}
      </div>
      <div className="grid gap-2">
        <p className="nameplate">{character.name}</p>
        <p className="caps text-brass-bright">{copy.debate.cheers.label}</p>
        <p
          className="numerals font-body text-count font-semibold text-surface-paper"
          data-cheers={id}
        >
          {CHEERS[id]}
        </p>
      </div>
    </li>
  );
}

function RecordLine({ entry, line }: { entry: TranscriptEntry; line: number }) {
  if (entry.kind === "cheers") return null;
  const number = (
    <span className="absolute -left-14 w-8 text-right numerals text-label text-margin">
      {line}
    </span>
  );
  if (entry.kind === "santa") {
    return (
      <li className="relative mb-8 italic">
        {number}
        {entry.text}
      </li>
    );
  }
  if (entry.kind === "heckle") {
    return (
      <li className="relative mb-8 italic">
        {number}
        <span className="block font-semibold not-italic">
          [{copy.debate.heckle.label}]
        </span>
        {entry.text}
      </li>
    );
  }
  return (
    <li className="relative mb-8">
      {number}
      <span
        className={`block text-speaker font-semibold uppercase ${INK_CLASS[entry.elf]}`}
      >
        {CHARACTERS[entry.elf].name}{" "}
        <span className="text-body normal-case italic">({entry.mood})</span>
      </span>
      {entry.text}
    </li>
  );
}

function DebateSpecimen() {
  return (
    <section data-section="debate" className="py-12">
      <SectionTitle>{copy.debate.heading}</SectionTitle>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <ul className="grid content-start gap-6">
          {ELF_IDS.map((id) => (
            <Bench key={id} id={id} />
          ))}
        </ul>
        <div className="grid content-start gap-6">
          <ol className="surface-ledger text-body lg:text-record">
            {RECORD.map((entry, index) => (
              <RecordLine key={index} entry={entry} line={index + 1} />
            ))}
          </ol>
          <form className="grid gap-2">
            <label htmlFor="tokens-heckle" className="caps text-brass-bright">
              {copy.debate.heckle.label}
            </label>
            <div className="flex flex-wrap gap-4">
              <input
                id="tokens-heckle"
                name="heckle"
                maxLength={120}
                placeholder={copy.debate.heckle.placeholder}
                className="min-w-0 flex-1 rounded-paper border-2 border-brass bg-surface-paper px-4 py-2 text-body text-ink placeholder:text-ink-muted"
              />
              <button
                type="button"
                className="nameplate cursor-pointer hover:bg-brass-bright"
              >
                {copy.debate.heckle.submit}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

function VerdictSpecimen() {
  return (
    <section data-section="verdict" className="py-12">
      <SectionTitle>{copy.verdict.heading}</SectionTitle>
      <article className="mx-auto max-w-4xl bg-surface-paper p-8 text-ink shadow-lamp md:p-12">
        <div className="flex items-center gap-6">
          <Portrait id="santa" mood={verdict.santaMood} />
          <div>
            <p className="caps text-margin">{copy.verdict.order}</p>
            <p className="font-display text-lede italic">
              In the matter of {recipient.name}
            </p>
          </div>
        </div>
        <h3 className="mt-8 caps text-margin">{copy.verdict.rulingsHeading}</h3>
        <ol className="mt-4 grid gap-4">
          {ELF_IDS.map((id) => (
            <li key={id} className="text-lede">
              <span className={`font-semibold ${INK_CLASS[id]}`}>
                {CHARACTERS[id].name}.
              </span>{" "}
              {verdict.rulings[id]}
            </li>
          ))}
        </ol>
        <p className="mt-10 caps text-margin">{copy.verdict.pickHeading}</p>
        <p className="font-display text-gift text-ink" data-pick>
          {PICK}
        </p>
        <p className="mt-4 max-w-prose text-body">{verdict.reason}</p>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
          <p className="numerals text-body text-ink-muted">
            {copy.verdict.card.priceRange}: {verdict.card.priceRange}
          </p>
          <div className="seal" aria-hidden="true">
            SC
          </div>
        </div>
      </article>
    </section>
  );
}

const FIELD =
  "rounded-paper border-b-2 border-ink bg-transparent px-1 py-1 text-body text-ink";

function PetitionSpecimen() {
  const { labels } = copy.form;
  return (
    <section data-section="petition" className="py-12">
      <SectionTitle>{copy.form.heading}</SectionTitle>
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <form className="grid gap-6 bg-surface-paper p-8 text-ink shadow-lamp">
          <div className="grid gap-1">
            <label htmlFor="tokens-name" className="caps text-margin">
              {labels.name}
            </label>
            <input
              id="tokens-name"
              name="name"
              defaultValue={recipient.name}
              maxLength={40}
              className={FIELD}
            />
          </div>
          <fieldset className="grid gap-2">
            <legend className="mb-2 caps text-margin">{labels.ageGroup}</legend>
            <div className="flex flex-wrap gap-3">
              {AGE_GROUPS.map((group) => (
                <label
                  key={group}
                  className="flex cursor-pointer items-center gap-2 border border-ink px-3 py-1 text-body has-checked:bg-ink has-checked:text-surface-paper"
                >
                  <input
                    type="radio"
                    name="ageGroup"
                    value={group}
                    defaultChecked={group === recipient.ageGroup}
                    className="accent-ink"
                  />
                  {copy.form.ageGroups[group]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="mb-2 caps text-margin">
              {labels.interests}
            </legend>
            <div className="flex flex-wrap gap-3">
              {recipient.interests.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  aria-pressed="true"
                  className="nameplate cursor-pointer hover:bg-brass-bright"
                >
                  {interest}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-1">
            <label htmlFor="tokens-budget" className="caps text-margin">
              {labels.budget}
            </label>
            <input
              id="tokens-budget"
              name="budget"
              inputMode="numeric"
              defaultValue={formatPrice(recipient.budget)}
              className={`${FIELD} numerals w-40`}
            />
          </div>
          <button
            type="button"
            className="nameplate cursor-pointer justify-self-start px-6 py-2 hover:bg-brass-bright"
          >
            {copy.form.submit}
          </button>
        </form>
        <aside className="grid content-start gap-4">
          <h3 className="caps text-brass-bright">{copy.form.presetsHeading}</h3>
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="surface-bench cursor-pointer p-4 text-left font-display text-title-3 text-surface-paper hover:text-brass-bright"
            >
              {preset.label}
            </button>
          ))}
        </aside>
      </div>
    </section>
  );
}

export default function TokensLab() {
  return (
    <main className="surface-wood min-h-screen px-5 pb-16">
      <div className="mx-auto max-w-6xl">
        <header className="py-12 text-center">
          <p className="caps text-brass-bright">Lab</p>
          <h1 className="mt-2 font-display text-title-1 text-surface-paper">
            Design tokens
          </h1>
        </header>
        <Swatches />
        <TypeScale />
        <DebateSpecimen />
        <VerdictSpecimen />
        <PetitionSpecimen />
      </div>
    </main>
  );
}
