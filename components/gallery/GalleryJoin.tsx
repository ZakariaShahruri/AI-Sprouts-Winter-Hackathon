import { copy } from "@/lib/copy";
import { encodeQr } from "@/lib/live/qr";

/** "Join the gallery": a QR code (inline SVG) and the short URL beneath it. */
export function GalleryJoin({ url }: { url: string }) {
  const grid = encodeQr(url);
  const quiet = 2;
  return (
    <aside
      data-testid="gallery-join"
      className="grid justify-items-start gap-2"
    >
      <p className="caps text-brass-bright">{copy.gallery.joinHeading}</p>
      {grid ? (
        <svg
          role="img"
          aria-label={copy.gallery.joinHint}
          viewBox={`0 0 ${grid.length + quiet * 2} ${grid.length + quiet * 2}`}
          className="size-32 bg-white"
          shapeRendering="crispEdges"
        >
          {grid.flatMap((row, y) =>
            row.map((dark, x) =>
              dark ? (
                <rect
                  key={`${x}-${y}`}
                  x={x + quiet}
                  y={y + quiet}
                  width="1"
                  height="1"
                  fill="#000"
                />
              ) : null,
            ),
          )}
        </svg>
      ) : null}
      <p className="text-ink-muted">{copy.gallery.joinHint}</p>
      <p className={grid ? "break-all text-label" : "break-all text-title"}>
        {url}
      </p>
    </aside>
  );
}
