import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lab | Santa's Workshop Gift Finder",
};

type LabPage = { href: string; title: string };

const LAB_PAGES: LabPage[] = [
  {
    href: "/lab/tokens",
    title: "Design tokens: colour, type, surfaces and full specimens",
  },
  {
    href: "/lab/directions/courtroom",
    title: "Courtroom direction: the frozen art direction reference",
  },
  {
    href: "/lab/avatar",
    title: "Avatar: switch Bolt's moods and toggle speaking",
  },
  {
    href: "/lab/contracts",
    title: "Contracts: the recorded fixtures, read out plainly",
  },
  {
    href: "/lab/intake",
    title: "Intake: the petition form, presets and exhibit cards",
  },
  { href: "/lab/stage", title: "Stage: the hearing and the judgment" },
];

export default function LabIndex() {
  return (
    <main>
      <h1>Lab</h1>
      {LAB_PAGES.length === 0 ? (
        <p>No lab pages yet. Later stages add them here.</p>
      ) : (
        <ul>
          {LAB_PAGES.map((page) => (
            <li key={page.href}>
              <Link href={page.href}>{page.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
