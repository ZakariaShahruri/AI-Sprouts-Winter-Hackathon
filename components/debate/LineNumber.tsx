/** The clerk's line number in the ledger margin. */
export function LineNumber({ line }: { line: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-0 -left-14 w-8 text-right numerals text-label leading-(--spacing-line) text-margin not-italic"
    >
      {line}
    </span>
  );
}
