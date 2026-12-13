import type { Metadata } from "next";
import type { CSSProperties } from "react";

import {
  AGE_GROUPS,
  CHEERS,
  DEBATE,
  ELVES,
  HECKLE_PLACEHOLDER,
  PRESETS,
  RECIPIENT,
  VERDICT,
  elfById,
  type MockElfId,
} from "../_shared/mock-content";
import styles from "./diorama.module.css";
import { toyBody, toyDisplay } from "./fonts";
import { PegDoll } from "./PegDoll";
import { TOY_ELF_COLOURS, TOY_ELF_EDGES, TOY_PAINTS } from "./tokens";

export const metadata: Metadata = {
  title: "Diorama | Art directions | Lab",
};

const TITLE_BLOCKS = ["T", "O", "Y", "C", "O", "U", "R", "T"] as const;
const BLOCK_PAINTS = ["#1F7A4C", "#C23A47", "#7046E0", "#D7263D"] as const;

const paintFor = (elf: MockElfId): CSSProperties =>
  ({
    "--paint": TOY_ELF_COLOURS[elf],
    "--edge": TOY_ELF_EDGES[elf],
  }) as CSSProperties;

function TitleBlocks() {
  return (
    <h1 className={styles.title}>
      <span className={styles.srOnly}>The Toy Box Court</span>
      <span className={styles.blocks} aria-hidden="true">
        {TITLE_BLOCKS.map((letter, index) => (
          <span
            key={index}
            className={styles.block}
            data-gap={index === 3 ? "" : undefined}
            style={
              {
                "--paint": BLOCK_PAINTS[index % BLOCK_PAINTS.length],
                rotate: `${[-4, 3, -2, 5, -3, 2, -5, 3][index]}deg`,
              } as CSSProperties
            }
          >
            {letter}
          </span>
        ))}
      </span>
    </h1>
  );
}

function Pitch() {
  return (
    <section data-section="pitch" className={styles.signWrap}>
      <div className={styles.sign}>
        <h2 className={styles.signTitle}>The pitch</h2>
        <p>
          The whole court is a painted wooden diorama sitting on Santa&rsquo;s
          workbench, the kind of toy you could pick up and turn over in your
          hands. Elves are turned peg dolls on round bases, speech is painted
          onto chunky plaques that stand in each elf&rsquo;s lane, cheers are
          beads slid along an abacus, and the verdict is a real gift box with a
          wooden tag. Bright, friendly paint, soft shadows, rounded everything
          and a gentle bounce. It turns the courtroom into a toy so the debate
          feels like play, and it reads from across the room on a demo screen.
        </p>
      </div>
      <span className={styles.post} aria-hidden="true" />
      <span className={styles.post} aria-hidden="true" />
    </section>
  );
}

function Tokens() {
  return (
    <section data-section="tokens" className={styles.tokens}>
      <h2 className={styles.sectionTitle}>Paint, type and blocks</h2>
      <ul className={styles.pots}>
        {TOY_PAINTS.map((pot) => (
          <li key={pot.hex} className={styles.pot}>
            <span
              className={styles.potTin}
              style={{ "--paint": pot.hex } as CSSProperties}
            />
            <span className={styles.potName}>{pot.name}</span>
            <span className={styles.potHex} data-hex={pot.hex}>
              {pot.hex}
            </span>
            <span className={styles.potUse}>{pot.use}</span>
          </li>
        ))}
      </ul>

      <div className={styles.kit}>
        <div className={styles.kitPiece}>
          <h3 className={styles.kitLabel}>Display: Lilita One</h3>
          <p className={styles.specXl}>Order! Order!</p>
          <p className={styles.specL}>Jinx makes his case</p>
          <p className={styles.specM}>12 cheers</p>
          <p className={styles.kitNote}>
            64 / 36 / 24px. Titles, names, numbers and buttons. Slight positive
            tracking at small sizes.
          </p>
        </div>
        <div className={styles.kitPiece}>
          <h3 className={styles.kitLabel}>Body: Fredoka</h3>
          <p className={styles.specBody}>
            BORING. Hear me out: the bird feeder, but with a tiny camera.
          </p>
          <p className={styles.specSmall}>Jinx, gleeful. Captions 15px, 500.</p>
          <p className={styles.kitNote}>
            18px, weight 450, on a 1.55 line. Round terminals match the sanded
            corners of the toys.
          </p>
        </div>
        <div className={styles.kitPiece}>
          <h3 className={styles.kitLabel}>Blocks, corners, finish</h3>
          <div className={styles.stack} aria-hidden="true">
            {[8, 16, 24, 32, 48].map((size) => (
              <span key={size} style={{ width: size, height: size }} />
            ))}
          </div>
          <p className={styles.kitNote}>
            Spacing 8, 16, 24, 32, 48. Radius 12 on small parts, 24 on plaques,
            full round on beads and bases. Every object has a solid 6px darker
            edge underneath and one soft contact shadow, like a toy under a desk
            lamp. Matte paint, no shine, no outlines.
          </p>
        </div>
      </div>
    </section>
  );
}

function Abacus({ elf }: { elf: MockElfId }) {
  return (
    <span className={styles.abacus} aria-hidden="true">
      {Array.from({ length: CHEERS[elf] }, (_, index) => (
        <span key={index} className={styles.bead} />
      ))}
    </span>
  );
}

function Debate() {
  return (
    <section data-section="debate" className={styles.debate}>
      <h2 className={styles.sectionTitle}>The diorama</h2>
      <div className={styles.box}>
        <p className={styles.boxLabel}>Case: {RECIPIENT.name}. Round two.</p>
        <ol className={styles.lanes}>
          {DEBATE.map((turn, index) => {
            if (turn.kind === "heckle") {
              return (
                <li key={index} className={styles.ticket}>
                  <span className={styles.ticketLabel}>From the crowd</span>
                  <span className={styles.ticketText}>{turn.text}</span>
                </li>
              );
            }
            const elf = elfById(turn.elf);
            return (
              <li
                key={index}
                className={styles.plaque}
                data-lane={turn.elf}
                style={paintFor(turn.elf)}
              >
                <p className={styles.plaqueHead}>
                  <span className={styles.plaqueName}>{elf.name}</span>
                  <span className={styles.plaqueMood}>{turn.mood}</span>
                </p>
                <p className={styles.plaqueText}>{turn.text}</p>
              </li>
            );
          })}
        </ol>

        <ul className={styles.floor}>
          {ELVES.map((elf) => (
            <li
              key={elf.id}
              className={styles.dollSlot}
              style={paintFor(elf.id)}
            >
              <PegDoll who={elf.id} className={styles.doll} />
              <p className={styles.dollName}>{elf.name}</p>
              <p className={styles.cheerCount}>
                <Abacus elf={elf.id} />
                <span>
                  <strong>{CHEERS[elf.id]}</strong> cheers
                </span>
              </p>
              <button type="button" className={styles.cheerButton}>
                Cheer {elf.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <form className={styles.shout}>
        <label htmlFor="dio-heckle" className={styles.shoutLabel}>
          Shout into the box
        </label>
        <div className={styles.shoutRow}>
          <input
            id="dio-heckle"
            name="heckle"
            className={styles.toyInput}
            placeholder={HECKLE_PLACEHOLDER}
            maxLength={120}
          />
          <button type="button" className={styles.goldButton}>
            Shout it
          </button>
        </div>
      </form>
    </section>
  );
}

function Verdict() {
  return (
    <section data-section="verdict" className={styles.verdict}>
      <h2 className={styles.sectionTitle}>Santa&rsquo;s verdict</h2>
      <div className={styles.verdictLayout}>
        <div className={styles.podiumSide}>
          <div className={styles.podium}>
            <PegDoll who="santa" className={styles.santa} />
            <p className={styles.santaLine}>{VERDICT.opening}</p>
          </div>
          <ul className={styles.rulingBlocks}>
            {ELVES.map((elf) => (
              <li
                key={elf.id}
                className={styles.rulingBlock}
                style={paintFor(elf.id)}
              >
                <span className={styles.rulingName}>{elf.name}</span>
                <span>{VERDICT.rulings[elf.id]}</span>
              </li>
            ))}
          </ul>
          <p className={styles.crowd}>{VERDICT.crowdNote}</p>
        </div>

        <div className={styles.giftSide}>
          <div className={styles.giftBox}>
            <span className={styles.lid} aria-hidden="true" />
            <span className={styles.bow} aria-hidden="true" />
            <div className={styles.giftFace}>
              <p className={styles.giftKicker}>The pick</p>
              <p className={styles.giftName}>{VERDICT.pick}</p>
            </div>
          </div>
          <p className={styles.reason}>{VERDICT.reason}</p>

          <div className={styles.verdictExtras}>
            <figure className={styles.woodTag}>
              <span className={styles.tagHole} aria-hidden="true" />
              <figcaption className={styles.tagTo}>
                For {RECIPIENT.name}
              </figcaption>
              <blockquote className={styles.poem}>
                {VERDICT.tagPoem.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </blockquote>
            </figure>

            <div className={styles.label}>
              <p className={styles.labelHead}>On the box</p>
              <dl className={styles.labelList}>
                <div>
                  <dt>Price range</dt>
                  <dd>{VERDICT.card.priceRange}</dd>
                </div>
                <div>
                  <dt>Find it at</dt>
                  <dd>{VERDICT.card.whereToFind}</dd>
                </div>
                <div>
                  <dt>Wrapping tip</dt>
                  <dd>{VERDICT.card.wrappingTip}</dd>
                </div>
                <div>
                  <dt>Pairs well with</dt>
                  <dd>{VERDICT.card.pairsWellWith}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Intake() {
  return (
    <section data-section="intake" className={styles.intake}>
      <h2 className={styles.sectionTitle}>Build a case</h2>
      <div className={styles.intakeLayout}>
        <form className={styles.panel}>
          <div className={styles.field}>
            <label htmlFor="dio-name" className={styles.fieldLabel}>
              Their name
            </label>
            <input
              id="dio-name"
              name="name"
              className={styles.toyInput}
              defaultValue={RECIPIENT.name}
              maxLength={40}
            />
          </div>

          <fieldset className={styles.field}>
            <legend className={styles.fieldLabel}>Age group</legend>
            <div className={styles.keys}>
              {AGE_GROUPS.map((group) => (
                <label key={group} className={styles.key}>
                  <input
                    type="radio"
                    name="ageGroup"
                    value={group}
                    defaultChecked={group === RECIPIENT.ageGroup}
                  />
                  <span>{group}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.field}>
            <legend className={styles.fieldLabel}>What they love</legend>
            <div className={styles.beads}>
              {RECIPIENT.interests.map((interest, index) => (
                <button
                  key={interest}
                  type="button"
                  aria-pressed="true"
                  className={styles.interestBead}
                  style={paintFor(ELVES[index % 3]?.id ?? "bolt")}
                >
                  {interest}
                </button>
              ))}
              <button type="button" className={styles.addBead}>
                Add one
              </button>
            </div>
          </fieldset>

          <div className={styles.field}>
            <label htmlFor="dio-budget" className={styles.fieldLabel}>
              Budget
            </label>
            <div className={styles.dial}>
              <button
                type="button"
                className={styles.dialButton}
                aria-label="Take five dollars off"
              >
                -
              </button>
              <span className={styles.dialWindow}>
                <span aria-hidden="true">$</span>
                <input
                  id="dio-budget"
                  name="budget"
                  inputMode="numeric"
                  className={styles.dialInput}
                  defaultValue={RECIPIENT.budget}
                />
              </span>
              <button
                type="button"
                className={styles.dialButton}
                aria-label="Add five dollars"
              >
                +
              </button>
            </div>
          </div>

          <button type="button" className={styles.windUp}>
            Wind up the elves
          </button>
        </form>

        <div className={styles.tokensTray}>
          <h3 className={styles.kitLabel}>Or pick a toy from the tray</h3>
          {PRESETS.map((preset, index) => (
            <button
              key={preset.name}
              type="button"
              className={styles.presetToken}
              style={paintFor(ELVES[index]?.id ?? "bolt")}
            >
              <span className={styles.presetCoin} aria-hidden="true">
                {preset.name[0]}
              </span>
              <span className={styles.presetText}>
                <span className={styles.presetName}>{preset.name}</span>
                <span className={styles.presetHint}>{preset.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function DioramaDirection() {
  return (
    <main
      className={`${styles.page} ${toyDisplay.variable} ${toyBody.variable}`}
    >
      <header className={styles.header}>
        <p className={styles.eyebrow}>Art direction three of three</p>
        <TitleBlocks />
        <p className={styles.subtitle}>A painted wooden toy diorama</p>
      </header>
      <Pitch />
      <Tokens />
      <Debate />
      <Verdict />
      <Intake />
      <footer className={styles.footer}>
        Lilita One and Fredoka, both SIL Open Font License, via Google Fonts.
      </footer>
    </main>
  );
}
