import type { Metadata } from "next";

import { StageLab } from "./StageLab";

export const metadata: Metadata = {
  title: "Stage and verdict | Lab",
};

export default function StageLabPage() {
  return (
    <main className="surface-wood min-h-screen px-4 pb-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="py-12 text-center">
          <p className="caps text-brass-bright">Lab</p>
          <h1 className="mt-2 font-display text-title-1 text-surface-paper">
            The hearing and the judgment
          </h1>
        </header>
        <StageLab />
      </div>
    </main>
  );
}
