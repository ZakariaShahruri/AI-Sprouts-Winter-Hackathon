import type { Metadata } from "next";

import { AvatarLab } from "@/components/avatar/lab/AvatarLab";

export const metadata: Metadata = {
  title: "Avatar lab | Santa's Workshop Gift Finder",
};

export default function AvatarLabPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <h1 className="text-2xl font-bold">Avatar lab</h1>
      <p className="text-sm text-neutral-700">
        The whole cast. Pick a character, switch moods to see the layers
        cross-fade, and toggle speaking for the mouth flap and bob. When not
        speaking they breathe slowly and blink now and then.
      </p>
      <AvatarLab />
      <p className="text-sm text-neutral-700">
        Reduced motion: with the system setting &ldquo;reduce motion&rdquo; on,
        every avatar animation and transition is switched off. Each mood still
        shows its full static pose (face, arms, clipboard and effect), and
        speaking changes nothing visible.
      </p>
    </main>
  );
}
