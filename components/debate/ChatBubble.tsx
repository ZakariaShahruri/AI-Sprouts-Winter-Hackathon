import { INK_CLASS } from "@/components/debate/elfStyles";
import { LineNumber } from "@/components/debate/LineNumber";
import { TypingIndicator } from "@/components/debate/TypingIndicator";
import { CHARACTERS } from "@/lib/characters";
import { copy } from "@/lib/copy";
import type { ChatBubbleProps } from "@/lib/props";
import type { ElfMood } from "@/lib/schemas";

type Props = ChatBubbleProps & {
  /** Shown in brackets after the name once the turn is done. */
  mood?: ElfMood;
  /** The clerk's line number in the margin. */
  line?: number;
  /** Marked while "Back" reviews this entry. */
  reviewed?: boolean;
};

const ON_PAPER_BUTTON =
  "nameplate mt-2 cursor-pointer hover:bg-brass-bright focus-visible:outline-ink";

/** One entry on the official record: the speaker, their mood and their words. */
export function ChatBubble({
  elf,
  text,
  status,
  championName,
  onRetry,
  mood,
  line,
  reviewed = false,
}: Props) {
  const { name } = CHARACTERS[elf];
  return (
    <li
      className={`relative mb-8 ${reviewed ? "outline-2 outline-offset-4 outline-brass" : ""}`}
      data-entry="elf"
      data-status={status}
      data-reviewed={reviewed || undefined}
      aria-current={reviewed ? "true" : undefined}
    >
      {line !== undefined && <LineNumber line={line} />}
      <span
        data-speaker
        className={`block font-display text-speaker uppercase ${INK_CLASS[elf]}`}
      >
        {name}
        {mood && (
          <span className="font-body text-body normal-case italic">
            {" "}
            ({mood})
          </span>
        )}
      </span>
      {championName && (
        <span className="block text-ink-muted italic">
          {copy.debate.champions}: {championName}
        </span>
      )}
      {text && <span className="block">{text}</span>}
      {status === "streaming" && <TypingIndicator elf={elf} />}
      {status === "failed" && (
        <span className="block" role="alert">
          <span className="block text-margin italic">
            {copy.errors.elfFailed[elf]}
          </span>
          {onRetry && (
            <button type="button" className={ON_PAPER_BUTTON} onClick={onRetry}>
              {copy.debate.retryTurn}
            </button>
          )}
        </span>
      )}
    </li>
  );
}
