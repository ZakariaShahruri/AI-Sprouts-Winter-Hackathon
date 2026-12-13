import {
  ELF_TEXT_MAX,
  ElfIdSchema,
  META_DELIMITER,
  NEUTRAL_MOOD,
  isMoodFor,
  type ElfId,
  type ElfMeta,
  type ElfMood,
  type Gift,
} from "@/lib/schemas";

/**
 * Splits a streamed elf turn into the line shown on screen and the JSON meta
 * trailer after META_DELIMITER. Feed it chunks with push(), then call finish()
 * once the stream ends.
 */

/** The start of the delimiter. Models sometimes drop the closing ">>>". */
const META_MARKER = META_DELIMITER.slice(0, META_DELIMITER.indexOf(">"));
const META_CLOSE = META_DELIMITER.slice(META_MARKER.length);
const ELLIPSIS = "…";

export type ElfStreamResult = {
  /** The final line, trimmed and capped at ELF_TEXT_MAX. Empty if nothing came. */
  text: string;
  meta: ElfMeta;
  /** True when any part of the meta had to be guessed. */
  usedFallback: boolean;
};

export type ElfStreamSplitter = {
  /** Adds a chunk and returns all the text that is safe to show so far. */
  push(chunk: string): string;
  finish(): ElfStreamResult;
};

export type SplitterOptions = {
  elf: ElfId;
  gifts: readonly Gift[];
  /** The elf's champion from an earlier turn, used before guessing. */
  previousChampionId?: string;
};

export function createElfStreamSplitter(
  options: SplitterOptions,
): ElfStreamSplitter {
  let raw = "";
  return {
    push(chunk) {
      raw += chunk;
      return capText(visiblePart(raw).trimStart());
    },
    finish() {
      const { body, trailer } = splitRaw(raw);
      const text = capText(body.trim());
      const { meta, usedFallback } = resolveMeta(trailer, text, options);
      return { text, meta, usedFallback };
    },
  };
}

/** Everything before the marker, holding back a possible half marker. */
function visiblePart(raw: string): string {
  const markerAt = raw.indexOf(META_MARKER);
  if (markerAt >= 0) return raw.slice(0, markerAt);
  return raw.slice(0, raw.length - partialMarkerLength(raw));
}

/** How many trailing characters could be the start of the marker. */
function partialMarkerLength(raw: string): number {
  const longest = Math.min(META_MARKER.length - 1, raw.length);
  for (let length = longest; length > 0; length--) {
    if (raw.endsWith(META_MARKER.slice(0, length))) return length;
  }
  return 0;
}

function splitRaw(raw: string): { body: string; trailer?: string } {
  const markerAt = raw.indexOf(META_MARKER);
  if (markerAt < 0) return { body: visiblePart(raw) };
  let trailer = raw.slice(markerAt + META_MARKER.length);
  if (trailer.startsWith(META_CLOSE))
    trailer = trailer.slice(META_CLOSE.length);
  return { body: raw.slice(0, markerAt), trailer };
}

/** Caps text at ELF_TEXT_MAX, cutting at a word break and adding an ellipsis. */
export function capText(text: string): string {
  if (text.length <= ELF_TEXT_MAX) return text;
  let cut = text.slice(0, ELF_TEXT_MAX - ELLIPSIS.length);
  const lastSpace = cut.lastIndexOf(" ");
  if (lastSpace > ELF_TEXT_MAX * 0.8) cut = cut.slice(0, lastSpace);
  return cut.trimEnd() + ELLIPSIS;
}

function parseTrailer(trailer: string | undefined): Record<string, unknown> {
  if (trailer === undefined) return {};
  const start = trailer.indexOf("{");
  const end = trailer.lastIndexOf("}");
  if (start < 0 || end <= start) return {};
  try {
    const parsed: unknown = JSON.parse(trailer.slice(start, end + 1));
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Keeps each meta field that is valid for this elf and guesses the rest. */
function resolveMeta(
  trailer: string | undefined,
  text: string,
  options: SplitterOptions,
): { meta: ElfMeta; usedFallback: boolean } {
  const parsed = parseTrailer(trailer);
  const { elf, gifts } = options;

  const moodValid =
    typeof parsed.mood === "string" && isMoodFor(elf, parsed.mood);
  const mood = moodValid ? (parsed.mood as ElfMood) : NEUTRAL_MOOD;

  const championValid = gifts.some((gift) => gift.id === parsed.championGiftId);
  const championGiftId = championValid
    ? (parsed.championGiftId as string)
    : guessChampion(text, options);

  const target = ElfIdSchema.safeParse(parsed.targets);
  const targets = target.success && target.data !== elf ? target.data : null;

  return {
    meta: { mood, championGiftId, ...(targets ? { targets } : {}) },
    usedFallback: !moodValid || !championValid,
  };
}

/**
 * The gift named most often in the text, ties going to the one named last.
 * Falls back to the elf's previous champion, then to the first gift.
 */
export function guessChampion(
  text: string,
  { gifts, previousChampionId }: Omit<SplitterOptions, "elf">,
): string {
  const lowered = text.toLowerCase();
  let best: { id: string; count: number; last: number } | undefined;
  for (const gift of gifts) {
    const name = gift.name.toLowerCase();
    const count = lowered.split(name).length - 1;
    if (count === 0) continue;
    const last = lowered.lastIndexOf(name);
    if (
      !best ||
      count > best.count ||
      (count === best.count && last > best.last)
    ) {
      best = { id: gift.id, count, last };
    }
  }
  if (best) return best.id;
  if (gifts.some((gift) => gift.id === previousChampionId)) {
    return previousChampionId as string;
  }
  return gifts[0]?.id ?? "";
}
