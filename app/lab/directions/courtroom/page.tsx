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
} from "../_shared/mock-content";
import { Cameo } from "./Cameo";
import styles from "./courtroom.module.css";
import { courtBody, courtDisplay } from "./fonts";
import { COUNSEL_TITLES, COURT_ELF_COLOURS, COURT_SWATCHES } from "./tokens";

export const metadata: Metadata = {
  title: "Courtroom | Art directions | Lab",
};

const ROMAN = ["I", "II", "III", "IV"] as const;
const EXHIBIT = "ABCDEFGHIJKLMNOP";

const benchColour = (elf: keyof typeof COURT_ELF_COLOURS): CSSProperties =>
  ({ "--bench": COURT_ELF_COLOURS[elf] }) as CSSProperties;

function Pitch() {
  return (
    <section data-section="pitch" className={styles.pitch}>
      <h2 className={styles.plaqueLabel}>Opening statement</h2>
      <p className={styles.pitchText}>
        Behind the toy shelves there is a proper court. Walnut panelling, brass
        nameplates, a judge&rsquo;s bench that smells of pine polish. This
        direction plays the courtroom completely straight, and that is the joke:
        three elves arguing over a bird feeder with the gravity of a landmark
        case. The debate is not a chat, it is the official record, typed onto
        ruled ledger paper with line numbers and a red margin. The verdict is a
        judgment sealed in wax, and the intake is a petition you fill in by
        hand. Rich, warm and old-fashioned, with the candlelit hush of a court
        sitting on Christmas Eve.
      </p>
    </section>
  );
}

function Tokens() {
  return (
    <section data-section="tokens" className={styles.tokens}>
      <h2 className={styles.sectionTitle}>Schedule of exhibits</h2>
      <ol className={styles.exhibits}>
        {COURT_SWATCHES.map((swatch, index) => (
          <li key={swatch.hex} className={styles.exhibit}>
            <span
              className={styles.exhibitChip}
              style={{ background: swatch.hex }}
            />
            <span className={styles.exhibitTag}>Exhibit {EXHIBIT[index]}</span>
            <span className={styles.exhibitName}>{swatch.name}</span>
            <span className={styles.exhibitHex} data-hex={swatch.hex}>
              {swatch.hex}
            </span>
            <span className={styles.exhibitUse}>{swatch.use}</span>
          </li>
        ))}
      </ol>

      <div className={styles.typeDocket}>
        <article className={styles.ledgerCard}>
          <h3 className={styles.docketHead}>Exhibit M: the display face</h3>
          <p className={styles.specDisplayXl}>Order in the workshop</p>
          <p className={styles.specDisplayL}>
            <em>In the matter of Grandpa Walt</em>
          </p>
          <p className={styles.specDisplayM}>Judgment of the court</p>
          <p className={styles.specNote}>
            IM Fell English, 64 / 40 / 26px. Titles, the judge&rsquo;s words and
            the decree. Italic for case names.
          </p>
        </article>
        <article className={styles.ledgerCard}>
          <h3 className={styles.docketHead}>Exhibit N: the record face</h3>
          <p className={styles.specBody}>
            <span className={styles.speaker}>Holly (swooning):</span> Imagine
            Walt next spring, turning the pages of every bird he spotted this
            winter.
          </p>
          <p className={styles.specLabel}>Brass nameplate, 13px caps</p>
          <p className={styles.specNote}>
            Spectral, 18px on a 32px ruled line, 600 for speakers. Caps get
            0.14em tracking. Numbers are tabular so line numbers align.
          </p>
        </article>
        <article className={styles.ledgerCard}>
          <h3 className={styles.docketHead}>Exhibit O: particulars</h3>
          <ul className={styles.particulars}>
            <li>Baseline grid of 8px; ledger lines every 32px.</li>
            <li>
              Radius 0 on paper, 2px on brass plates, round only on seals.
            </li>
            <li>Wood is a fine vertical grain in two browns, never a photo.</li>
            <li>Brass gets a single light edge on top. No glows, no gloss.</li>
            <li>Paper shadows are deep and soft, as if lit by one lamp.</li>
          </ul>
        </article>
      </div>
    </section>
  );
}

function Debate() {
  return (
    <section data-section="debate" className={styles.debate}>
      <h2 className={styles.sectionTitle}>The hearing</h2>

      <div className={styles.judgeBench}>
        <Cameo who="santa" className={styles.judgeCameo} />
        <div>
          <p className={styles.nameplate}>The Hon. S. Claus, presiding</p>
          <p className={styles.caseLine}>
            <em>
              In re {RECIPIENT.name}, age group {RECIPIENT.ageGroup}, budget $
              {RECIPIENT.budget}
            </em>
          </p>
        </div>
      </div>

      <div className={styles.courtFloor}>
        <ul className={styles.benches}>
          {ELVES.map((elf) => (
            <li
              key={elf.id}
              className={styles.bench}
              style={benchColour(elf.id)}
            >
              <Cameo who={elf.id} className={styles.benchCameo} />
              <div className={styles.benchFront}>
                <p className={styles.nameplate}>{elf.name}</p>
                <p className={styles.counsel}>{COUNSEL_TITLES[elf.id]}</p>
                <p className={styles.gallery}>
                  Gallery: <strong>{CHEERS[elf.id]}</strong> cheers
                </p>
                <button type="button" className={styles.applaud}>
                  Applaud {elf.name}
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className={styles.recordWrap}>
          <div className={styles.record}>
            <p className={styles.recordHead}>
              Official record. Round two, Christmas Eve sitting.
            </p>
            <ol className={styles.transcript}>
              {DEBATE.map((turn, index) => {
                if (turn.kind === "heckle") {
                  return (
                    <li key={index} className={styles.heckleEntry}>
                      <span className={styles.speaker}>[From the gallery]</span>{" "}
                      {turn.text}{" "}
                      <span className={styles.clerk}>
                        (The judge calls for order.)
                      </span>
                    </li>
                  );
                }
                const elf = elfById(turn.elf);
                return (
                  <li
                    key={index}
                    className={styles.entry}
                    style={benchColour(turn.elf)}
                  >
                    <span className={styles.speaker}>
                      {elf.name.toUpperCase()} ({turn.mood}):
                    </span>{" "}
                    {turn.text}
                  </li>
                );
              })}
            </ol>
          </div>

          <form className={styles.address}>
            <label htmlFor="ct-heckle" className={styles.plaqueLabel}>
              Address the court
            </label>
            <div className={styles.addressRow}>
              <input
                id="ct-heckle"
                name="heckle"
                className={styles.addressInput}
                placeholder={HECKLE_PLACEHOLDER}
                maxLength={120}
              />
              <button type="button" className={styles.brassButton}>
                Enter into the record
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

function Verdict() {
  return (
    <section data-section="verdict" className={styles.verdict}>
      <h2 className={styles.sectionTitle}>Judgment</h2>
      <article className={styles.decree}>
        <p className={styles.decreeCourt}>
          The High Court of the North Pole Workshop
        </p>
        <h3 className={styles.decreeTitle}>
          <em>In the matter of {RECIPIENT.name}</em>
        </h3>
        <p className={styles.decreeOpening}>{VERDICT.opening}</p>

        <ol className={styles.rulings}>
          {ELVES.map((elf, index) => (
            <li key={elf.id}>
              <span className={styles.rulingNumber}>{ROMAN[index]}.</span>
              <p>
                <span className={styles.rulingName} style={benchColour(elf.id)}>
                  As to {elf.name}.
                </span>{" "}
                {VERDICT.rulings[elf.id]}
              </p>
            </li>
          ))}
        </ol>

        <p className={styles.ordered}>
          It is therefore ordered that the gift be
        </p>
        <p className={styles.pick}>{VERDICT.pick}</p>
        <p className={styles.reason}>{VERDICT.reason}</p>
        <p className={styles.notes}>
          <span className={styles.speaker}>The court notes:</span>{" "}
          {VERDICT.crowdNote}
        </p>

        <div className={styles.signature}>
          <p className={styles.signedBy}>S. Claus</p>
          <p className={styles.signedRole}>Presiding, 24 December</p>
        </div>
        <div className={styles.seal} aria-hidden="true">
          <span>SC</span>
        </div>
      </article>

      <div className={styles.awardRow}>
        <figure className={styles.tag}>
          <span className={styles.eyelet} aria-hidden="true" />
          <figcaption className={styles.tagTo}>To {RECIPIENT.name}</figcaption>
          <blockquote className={styles.poem}>
            {VERDICT.tagPoem.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </blockquote>
          <p className={styles.tagFrom}>By order of Santa</p>
        </figure>

        <div className={styles.particularCard}>
          <h3 id="ct-particulars" className={styles.docketHead}>
            Particulars of the award
          </h3>
          <table
            className={styles.particularTable}
            aria-labelledby="ct-particulars"
          >
            <tbody>
              <tr>
                <th scope="row">Price range</th>
                <td>{VERDICT.card.priceRange}</td>
              </tr>
              <tr>
                <th scope="row">Where to find it</th>
                <td>{VERDICT.card.whereToFind}</td>
              </tr>
              <tr>
                <th scope="row">Wrapping tip</th>
                <td>{VERDICT.card.wrappingTip}</td>
              </tr>
              <tr>
                <th scope="row">Pairs well with</th>
                <td>{VERDICT.card.pairsWellWith}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Intake() {
  return (
    <section data-section="intake" className={styles.intake}>
      <h2 className={styles.sectionTitle}>Petition for a gift</h2>
      <div className={styles.intakeLayout}>
        <form className={styles.petition}>
          <p className={styles.petitionHead}>
            Form G-1. To be filed by Christmas Eve.
          </p>
          <div className={styles.clause}>
            <span>The petitioner asks the court to find a gift for</span>
            <span className={styles.blank}>
              <input
                id="ct-name"
                name="name"
                className={styles.blankInput}
                defaultValue={RECIPIENT.name}
                maxLength={40}
              />
              <label htmlFor="ct-name" className={styles.blankLabel}>
                name of the recipient
              </label>
            </span>
          </div>

          <fieldset className={styles.clauseSet}>
            <legend className={styles.clauseLegend}>
              who belongs to the age group of
            </legend>
            <div className={styles.checks}>
              {AGE_GROUPS.map((group) => (
                <label key={group} className={styles.check}>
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

          <fieldset className={styles.clauseSet}>
            <legend className={styles.clauseLegend}>
              and is known to be fond of
            </legend>
            <div className={styles.entered}>
              {RECIPIENT.interests.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  aria-pressed="true"
                  className={styles.enteredItem}
                >
                  {interest}
                </button>
              ))}
              <button type="button" className={styles.enteredAdd}>
                Add an interest
              </button>
            </div>
          </fieldset>

          <div className={styles.clause}>
            <span>at a cost not to exceed $</span>
            <span className={styles.blank}>
              <input
                id="ct-budget"
                name="budget"
                inputMode="numeric"
                className={`${styles.blankInput} ${styles.blankShort}`}
                defaultValue={RECIPIENT.budget}
              />
              <label htmlFor="ct-budget" className={styles.blankLabel}>
                budget, not to exceed
              </label>
            </span>
          </div>

          <button type="button" className={styles.brassButtonLarge}>
            File the petition
          </button>
        </form>

        <aside className={styles.precedents}>
          <h3 className={styles.plaqueLabel}>Precedents on file</h3>
          {PRESETS.map((preset, index) => (
            <button key={preset.name} type="button" className={styles.folder}>
              <span className={styles.folderNo}>Case {index + 1}</span>
              <span className={styles.folderName}>{preset.name}</span>
              <span className={styles.folderHint}>{preset.hint}</span>
            </button>
          ))}
        </aside>
      </div>
    </section>
  );
}

export default function CourtroomDirection() {
  return (
    <main
      className={`${styles.page} ${courtDisplay.variable} ${courtBody.variable}`}
    >
      <header className={styles.crest}>
        <p className={styles.crestTop}>
          The High Court of the North Pole Workshop
        </p>
        <h1 className={styles.title}>In the Matter of Gifts</h1>
        <p className={styles.crestBottom}>
          Art direction two of three. The courtroom.
        </p>
      </header>
      <Pitch />
      <Tokens />
      <Debate />
      <Verdict />
      <Intake />
      <footer className={styles.footer}>
        IM Fell English and Spectral, both SIL Open Font License, via Google
        Fonts.
      </footer>
    </main>
  );
}
