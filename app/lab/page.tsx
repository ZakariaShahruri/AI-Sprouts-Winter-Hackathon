import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lab | Santa's Workshop Gift Finder",
};

type LabPage = { href: string; title: string };

const LAB_PAGES: LabPage[] = [];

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
