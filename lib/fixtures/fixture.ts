import {
  META_DELIMITER,
  type ElfEntry,
  type ElfMeta,
  type Gift,
  type Recipient,
  type TranscriptEntry,
  type Verdict,
} from "@/lib/schemas";

/** A full recorded session: ideas, a six-turn debate and Santa's verdict. */
export type Fixture = {
  recipient: Recipient;
  ideas: Gift[];
  transcript: TranscriptEntry[];
  /** The raw text each elf turn streams, in turn order. */
  elfStreams: string[];
  verdict: Verdict;
};

export function elfTurns(transcript: readonly TranscriptEntry[]): ElfEntry[] {
  return transcript.filter((entry): entry is ElfEntry => entry.kind === "elf");
}

/** The exact text the model sends for a turn: the line, the delimiter, the meta. */
export function toElfStream(entry: ElfEntry): string {
  const meta: ElfMeta = {
    mood: entry.mood,
    championGiftId: entry.championGiftId,
    ...(entry.targets ? { targets: entry.targets } : {}),
  };
  return `${entry.text}\n${META_DELIMITER}${JSON.stringify(meta)}`;
}

export function toElfStreams(transcript: readonly TranscriptEntry[]): string[] {
  return elfTurns(transcript).map(toElfStream);
}
