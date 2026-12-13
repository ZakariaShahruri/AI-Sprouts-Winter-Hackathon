import { copy } from "@/lib/copy";
import type { TypingIndicatorProps } from "@/lib/props";

/** "Holly is dabbing her eyes..." with three still dots. Announced once. */
export function TypingIndicator({ elf }: TypingIndicatorProps) {
  return (
    <span
      role="status"
      className="flex items-center gap-3 text-body text-ink-muted italic"
      data-typing={elf}
    >
      <span aria-hidden="true" className="flex gap-1">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="size-2 rounded-seal bg-ink-muted" />
        ))}
      </span>
      <span>{copy.waiting[elf]}</span>
    </span>
  );
}
