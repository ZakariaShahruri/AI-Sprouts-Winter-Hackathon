import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Cameo } from "./courtroom/Cameo";
import { courtBody, courtDisplay } from "./courtroom/fonts";
import { PegDoll } from "./diorama/PegDoll";
import { toyBody, toyDisplay } from "./diorama/fonts";
import styles from "./directions.module.css";
import { deckle } from "./papercraft/deckle";
import { paperBody, paperDisplay } from "./papercraft/fonts";
import { Puppet } from "./papercraft/Puppet";

export const metadata: Metadata = {
  title: "Art directions | Lab",
};

type Direction = {
  slug: string;
  number: string;
  title: string;
  summary: string;
  preview: ReactNode;
};

const ELF_IDS = ["bolt", "holly", "jinx"] as const;

const DIRECTIONS: Direction[] = [
  {
    slug: "papercraft",
    number: "One",
    title: "Papercraft",
    summary:
      "A storybook toy theatre. Torn paper, puppets on sticks, notes pinned on a line.",
    preview: (
      <div className={`${styles.thumb} ${styles.thumbPaper}`}>
        <p
          className={styles.paperTitle}
          style={{ clipPath: deckle(4, { depth: 4 }) }}
        >
          The Paper Puppet Court
        </p>
        <div className={styles.thumbCast}>
          {ELF_IDS.map((id) => (
            <Puppet key={id} who={id} className={styles.thumbFigure} />
          ))}
        </div>
      </div>
    ),
  },
  {
    slug: "courtroom",
    number: "Two",
    title: "Courtroom",
    summary:
      "Walnut panelling and brass. The debate is the official record, the verdict a sealed judgment.",
    preview: (
      <div className={`${styles.thumb} ${styles.thumbCourt}`}>
        <p className={styles.courtTitle}>In the Matter of Gifts</p>
        <div className={styles.thumbCast}>
          {ELF_IDS.map((id) => (
            <Cameo key={id} who={id} className={styles.thumbCameo} />
          ))}
        </div>
        <p className={styles.courtLedger}>
          <strong>BOLT (smug):</strong> I&rsquo;ve run the numbers.
        </p>
      </div>
    ),
  },
  {
    slug: "diorama",
    number: "Three",
    title: "Diorama",
    summary:
      "A painted wooden toy. Peg dolls, chunky plaques, beads for cheers, a real gift box.",
    preview: (
      <div className={`${styles.thumb} ${styles.thumbToy}`}>
        <p className={styles.toyBlocks} aria-hidden="true">
          {["T", "O", "Y"].map((letter, index) => (
            <span key={letter} data-paint={index}>
              {letter}
            </span>
          ))}
        </p>
        <div className={`${styles.thumbCast} ${styles.toyFloor}`}>
          {ELF_IDS.map((id) => (
            <PegDoll key={id} who={id} className={styles.thumbFigure} />
          ))}
        </div>
      </div>
    ),
  },
];

const FONT_VARIABLES = [
  paperDisplay,
  paperBody,
  courtDisplay,
  courtBody,
  toyDisplay,
  toyBody,
]
  .map((font) => font.variable)
  .join(" ");

export default function DirectionsIndex() {
  return (
    <main className={`${styles.page} ${FONT_VARIABLES}`}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Lab</p>
        <h1 className={styles.title}>Three art directions</h1>
        <p className={styles.lede}>
          Each page has a pitch, a token sheet, and mock debate, verdict and
          intake screens built from the same Grandpa Walt case, so they can be
          compared side by side.
        </p>
      </header>
      <ul className={styles.list}>
        {DIRECTIONS.map((direction) => (
          <li key={direction.slug}>
            <Link
              href={`/lab/directions/${direction.slug}`}
              className={styles.card}
            >
              <div aria-hidden="true">{direction.preview}</div>
              <p className={styles.cardNumber}>Direction {direction.number}</p>
              <h2 className={styles.cardTitle}>{direction.title}</h2>
              <p className={styles.cardSummary}>{direction.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
