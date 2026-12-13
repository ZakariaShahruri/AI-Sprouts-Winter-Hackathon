import type { Metadata } from "next";
import type { ReactNode } from "react";

import { IdeaCards } from "@/components/ideas/IdeaCards";
import { IdeaCardsSkeleton } from "@/components/ideas/IdeaCardsSkeleton";
import { waltFixture } from "@/lib/fixtures/walt";
import type { ElfId, Recipient, TranscriptEntry } from "@/lib/schemas";

import { FormDemo, PresetDemo } from "./PetitionDemos";

export const metadata: Metadata = {
  title: "Intake | Lab",
};

// Every state of the petition and the exhibits, on the Grandpa Walt case.

const { recipient: WALT, ideas, transcript } = waltFixture;

/** A prefilled petition that breaks the rules, so its errors show. */
const INVALID: Recipient = {
  name: "",
  ageGroup: "senior",
  interests: [],
  budget: 0,
};

/** Each gift's backers, from every elf's latest champion in the debate. */
function championsByGift(
  entries: readonly TranscriptEntry[],
): Partial<Record<string, ElfId[]>> {
  const latest = new Map<ElfId, string>();
  for (const entry of entries) {
    if (entry.kind === "elf") latest.set(entry.elf, entry.championGiftId);
  }
  const byGift: Partial<Record<string, ElfId[]>> = {};
  for (const [elf, giftId] of latest) {
    byGift[giftId] = [...(byGift[giftId] ?? []), elf];
  }
  return byGift;
}

function State({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section data-section={id} className="py-12">
      <h2 className="mb-8 border-b border-brass pb-2 font-display text-title-2 text-surface-paper">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function IntakeLab() {
  return (
    <main className="surface-wood min-h-screen px-5 pb-16">
      <div className="mx-auto max-w-6xl">
        <header className="py-12 text-center">
          <p className="caps text-brass-bright">Lab</p>
          <h1 className="mt-2 font-display text-title-1 text-surface-paper">
            The petition
          </h1>
        </header>
        <State id="empty" title="An empty petition">
          <FormDemo />
        </State>
        <State id="invalid" title="A petition with errors">
          <FormDemo initialRecipient={INVALID} />
        </State>
        <State id="disabled" title="Filed and waiting">
          <FormDemo initialRecipient={WALT} disabled />
        </State>
        <State id="preset" title="A precedent picked">
          <PresetDemo />
        </State>
        <State id="ideas-loading" title="Exhibits on their way">
          <IdeaCardsSkeleton />
        </State>
        <State id="ideas-loaded" title="Exhibits with champions">
          <IdeaCards
            gifts={ideas}
            championsByGift={championsByGift(transcript)}
          />
        </State>
      </div>
    </main>
  );
}
