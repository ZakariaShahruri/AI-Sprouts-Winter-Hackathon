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
  elfTurnNumber,
} from "../_shared/mock-content";
import { deckle } from "./deckle";
import { paperBody, paperDisplay } from "./fonts";
import styles from "./papercraft.module.css";
import { Puppet } from "./Puppet";
import { PAPER_ELF_COLOURS, PAPER_SWATCHES } from "./tokens";

export const metadata: Metadata = {
  title: "Papercraft | Art directions | Lab",
};

const torn = (seed: number, depth = 6): CSSProperties => ({
  clipPath: deckle(seed, { depth }),
});

const inkFor = (elf: keyof typeof PAPER_ELF_COLOURS): CSSProperties => ({
  color: PAPER_ELF_COLOURS[elf],
});

function Tally({ count }: { count: number }) {
  const groups = Array.from({ length: Math.ceil(count / 5) }, (_, index) =>
    Math.min(5, count - index * 5),
  );
  return (
    <span className={styles.tally} aria-hidden="true">
      {groups.map((size, index) => (
        <span
          key={index}
          className={size === 5 ? styles.tallyGate : styles.tallyGroup}
        >
          {Array.from({ length: Math.min(size, 4) }, (_, bar) => (
            <span key={bar} className={styles.tallyBar} />
          ))}
        </span>
      ))}
    </span>
  );
}

function Pitch() {
  return (
    <section data-section="pitch" className={styles.pitch}>
      <h2 className={styles.kicker}>The pitch</h2>
      <p className={styles.pitchText}>
        A storybook that has come to life on the kitchen table. Everything is
        cut, torn and layered paper: cream pages with ragged deckled edges,
        coloured card for the cast, kraft-paper sticks under every puppet. The
        courtroom is a toy theatre Santa built from a cereal box, so the elves
        argue as paper puppets on a little stage, the transcript is a string of
        torn notes pinned on a line, and the verdict arrives as a page in a
        picture book with a real gift tag tied on. It feels handmade, warm and a
        little wobbly, which is exactly what a workshop should feel like, and it
        reads like a bedtime story where the elves happen to be on trial.
      </p>
    </section>
  );
}

function Tokens() {
  return (
    <section data-section="tokens" className={styles.tokens}>
      <h2 className={styles.sectionTitle}>The paper box</h2>
      <p className={styles.sectionLede}>
        Ten sheets of card, two typefaces, one pair of scissors.
      </p>

      <ul className={styles.swatches}>
        {PAPER_SWATCHES.map((swatch, index) => (
          <li key={swatch.hex} className={styles.swatch}>
            <span className={styles.tape} aria-hidden="true" />
            <span
              className={styles.swatchChip}
              style={{ ...torn(index + 11, 4), background: swatch.hex }}
            />
            <span className={styles.swatchName}>{swatch.name}</span>
            <span className={styles.swatchHex} data-hex={swatch.hex}>
              {swatch.hex}
            </span>
            <span className={styles.swatchUse}>{swatch.use}</span>
          </li>
        ))}
      </ul>

      <div className={styles.typeSheet}>
        <div className={styles.typeCard} style={torn(5)}>
          <h3 className={styles.cardLabel}>Display: Caveat Brush</h3>
          <p className={styles.specimenXl}>The court is in session</p>
          <p className={styles.specimenL}>Bolt makes his case</p>
          <p className={styles.specimenM}>Order in the workshop</p>
          <p className={styles.note}>
            72 / 44 / 28px. Hand-lettered, used only for titles, names and the
            gift tag. Never for paragraphs.
          </p>
        </div>
        <div className={styles.typeCard} style={torn(6)}>
          <h3 className={styles.cardLabel}>Body: Alegreya</h3>
          <p className={styles.specimenBody}>
            Imagine Walt next spring, turning the pages of every bird he spotted
            this winter.
          </p>
          <p className={styles.specimenSmall}>
            <em>Holly, swooning.</em> Captions in italic, 15px.
          </p>
          <p className={styles.note}>
            18px on a 1.6 line, 15px captions. A book face with calligraphic
            roots, so it sits happily next to the brush lettering.
          </p>
        </div>
        <div className={styles.typeCard} style={torn(7)}>
          <h3 className={styles.cardLabel}>Spacing, edges, material</h3>
          <div className={styles.spaceRow} aria-hidden="true">
            {[4, 8, 16, 24, 40].map((size) => (
              <span key={size} style={{ width: size, height: size }} />
            ))}
          </div>
          <p className={styles.note}>
            Spacing 4, 8, 16, 24, 40. No rounded corners at all: every edge is
            torn (a seeded 4 to 8px deckle) or cut straight. Paper sits in
            layers with a short hard shadow plus a soft lift. A faint fibre
            noise covers every page. Washi tape and clothespins hold things up.
          </p>
        </div>
      </div>
    </section>
  );
}

function Debate() {
  return (
    <section data-section="debate" className={styles.debate}>
      <h2 className={styles.sectionTitle}>Tonight&rsquo;s puppet show</h2>
      <p className={styles.sectionLede}>
        The case of {RECIPIENT.name}. Round two, and the gallery is restless.
      </p>

      <div className={styles.theatre}>
        <div className={styles.curtain} aria-hidden="true" />
        <ol className={styles.line}>
          {DEBATE.map((turn, index) => {
            if (turn.kind === "heckle") {
              return (
                <li key={index} className={styles.heckleNote}>
                  <span className={styles.pin} aria-hidden="true" />
                  <div className={styles.heckleScrap} style={torn(index + 30)}>
                    <p className={styles.heckleLabel}>
                      Tossed from the gallery
                    </p>
                    <p className={styles.heckleText}>
                      &ldquo;{turn.text}&rdquo;
                    </p>
                  </div>
                </li>
              );
            }
            const elf = elfById(turn.elf);
            return (
              <li key={index} className={styles.noteItem} data-elf={turn.elf}>
                <span className={styles.pin} aria-hidden="true" />
                <div className={styles.scrap} style={torn(index + 20)}>
                  <p className={styles.scrapHead}>
                    <span className={styles.scrapName} style={inkFor(turn.elf)}>
                      {elf.name}
                    </span>
                    <span className={styles.scrapMood}>
                      turn {elfTurnNumber(index)}, {turn.mood}
                    </span>
                  </p>
                  <p className={styles.scrapText}>{turn.text}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <ul className={styles.stage}>
          {ELVES.map((elf) => (
            <li key={elf.id} className={styles.puppetSlot}>
              <Puppet who={elf.id} className={styles.puppet} />
              <p className={styles.puppetName} style={inkFor(elf.id)}>
                {elf.name}
              </p>
              <p className={styles.cheers}>
                <Tally count={CHEERS[elf.id]} />
                <span>{CHEERS[elf.id]} cheers</span>
              </p>
              <button type="button" className={styles.cheerButton}>
                Cheer for {elf.name}
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.stageFloor} aria-hidden="true" />
      </div>

      <form className={styles.heckleForm} style={torn(99, 5)}>
        <label htmlFor="pc-heckle" className={styles.heckleFormLabel}>
          Write a note for the stage
        </label>
        <div className={styles.heckleRow}>
          <input
            id="pc-heckle"
            name="heckle"
            className={styles.heckleInput}
            placeholder={HECKLE_PLACEHOLDER}
            maxLength={120}
          />
          <button type="button" className={styles.paperButton}>
            Toss it on stage
          </button>
        </div>
      </form>
    </section>
  );
}

function Verdict() {
  return (
    <section data-section="verdict" className={styles.verdict}>
      <h2 className={styles.sectionTitle}>And then Santa spoke</h2>
      <div className={styles.book}>
        <div className={styles.bookPage}>
          <Puppet who="santa" className={styles.santa} />
          <p className={styles.opening}>{VERDICT.opening}</p>
          <h3 className={styles.cardLabel}>The rulings</h3>
          <ul className={styles.rulings}>
            {ELVES.map((elf) => (
              <li key={elf.id}>
                <span className={styles.rulingName} style={inkFor(elf.id)}>
                  {elf.name}
                </span>
                <span>{VERDICT.rulings[elf.id]}</span>
              </li>
            ))}
          </ul>
          <p className={styles.crowd}>{VERDICT.crowdNote}</p>
        </div>

        <div className={styles.bookPage}>
          <h3 className={styles.cardLabel}>The gift</h3>
          <p className={styles.pick}>{VERDICT.pick}</p>
          <p className={styles.reason}>{VERDICT.reason}</p>

          <div className={styles.tagWrap}>
            <svg
              className={styles.string}
              viewBox="0 0 120 60"
              aria-hidden="true"
            >
              <path
                d="M2 8 C40 0 60 60 118 40"
                stroke="#B5262F"
                strokeWidth="3"
                fill="none"
              />
            </svg>
            <figure className={styles.tag}>
              <span className={styles.tagHole} aria-hidden="true" />
              <figcaption className={styles.tagTo}>
                For {RECIPIENT.name}
              </figcaption>
              <blockquote className={styles.poem}>
                {VERDICT.tagPoem.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </blockquote>
              <p className={styles.tagFrom}>Love, Santa</p>
            </figure>
          </div>

          <dl className={styles.recipeCard}>
            <div>
              <dt>Price range</dt>
              <dd>{VERDICT.card.priceRange}</dd>
            </div>
            <div>
              <dt>Where to find it</dt>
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
    </section>
  );
}

function Intake() {
  return (
    <section data-section="intake" className={styles.intake}>
      <h2 className={styles.sectionTitle}>Who is this gift for?</h2>
      <div className={styles.intakeLayout}>
        <form className={styles.bookplate} style={torn(77)}>
          <p className={styles.bookplateHead}>This story is about</p>
          <label htmlFor="pc-name" className={styles.fieldLabel}>
            Their name
          </label>
          <input
            id="pc-name"
            name="name"
            className={styles.lineInput}
            defaultValue={RECIPIENT.name}
            maxLength={40}
          />

          <fieldset className={styles.fieldset}>
            <legend className={styles.fieldLabel}>Age group</legend>
            <div className={styles.tabs}>
              {AGE_GROUPS.map((group) => (
                <label key={group} className={styles.tab}>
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

          <fieldset className={styles.fieldset}>
            <legend className={styles.fieldLabel}>Things they love</legend>
            <div className={styles.stickers}>
              {RECIPIENT.interests.map((interest, index) => (
                <button
                  key={interest}
                  type="button"
                  aria-pressed="true"
                  className={styles.sticker}
                  style={{ rotate: `${(index % 3) - 1}deg` }}
                >
                  {interest}
                </button>
              ))}
              <button type="button" className={styles.stickerAdd}>
                Add another
              </button>
            </div>
          </fieldset>

          <label htmlFor="pc-budget" className={styles.fieldLabel}>
            Budget, in dollars
          </label>
          <input
            id="pc-budget"
            name="budget"
            inputMode="numeric"
            className={styles.lineInput}
            defaultValue={RECIPIENT.budget}
          />

          <button type="button" className={styles.paperButtonLarge}>
            Raise the curtain
          </button>
        </form>

        <div className={styles.bookmarks}>
          <h3 className={styles.cardLabel}>Or start from a story</h3>
          {PRESETS.map((preset, index) => (
            <button
              key={preset.name}
              type="button"
              className={styles.bookmark}
              data-ribbon={index}
            >
              <span className={styles.bookmarkName}>{preset.name}</span>
              <span className={styles.bookmarkHint}>{preset.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function PapercraftDirection() {
  return (
    <main
      className={`${styles.page} ${paperDisplay.variable} ${paperBody.variable}`}
    >
      <header className={styles.cover}>
        <p className={styles.eyebrow}>Art direction one of three</p>
        <h1 className={styles.title}>The Paper Puppet Court</h1>
        <p className={styles.subtitle}>Storybook papercraft</p>
      </header>
      <Pitch />
      <Tokens />
      <Debate />
      <Verdict />
      <Intake />
      <footer className={styles.footer}>
        Caveat Brush and Alegreya, both SIL Open Font License, via Google Fonts.
      </footer>
    </main>
  );
}
