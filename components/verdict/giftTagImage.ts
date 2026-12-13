import { ROLE_COLORS } from "@/lib/tokens";

export type GiftTagImage = {
  recipientName: string;
  giftName: string;
  poem: readonly string[];
  toLabel: string;
  byOrder: string;
  signOff: string;
};

export type TagFonts = { display: string; body: string };

/** The bits of a 2D context the tag needs, so tests can pass a fake. */
export type TagContext = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "font"
  | "textAlign"
  | "textBaseline"
  | "fillRect"
  | "strokeRect"
  | "beginPath"
  | "arc"
  | "fill"
  | "stroke"
  | "fillText"
  | "measureText"
>;

export type TagCanvas = {
  width: number;
  height: number;
  getContext(kind: "2d"): TagContext | null;
};

export const TAG_WIDTH = 1080;
const PAD = 110;
const TEXT_WIDTH = TAG_WIDTH - PAD * 2;

const FALLBACK_FONTS: TagFonts = {
  display: "Georgia, serif",
  body: "Georgia, serif",
};

/** "Walt O'Brien" becomes gift-tag-walt-o-brien.png. */
export function giftTagFileName(recipientName: string): string {
  const slug = recipientName
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug ? `gift-tag-${slug}.png` : "gift-tag.png";
}

/** Splits text into lines no wider than maxWidth at the context's font. */
export function wrapText(
  ctx: Pick<TagContext, "measureText">,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

type Block = {
  font: string;
  color: string;
  lines: string[];
  lineHeight: number;
  gapAfter: number;
};

function tagBlocks(
  ctx: TagContext,
  tag: GiftTagImage,
  fonts: TagFonts,
): Block[] {
  const block = (
    font: string,
    color: string,
    text: string | readonly string[],
    lineHeight: number,
    gapAfter: number,
  ): Block => {
    ctx.font = font;
    const parts = typeof text === "string" ? [text] : text;
    const lines = parts.flatMap((part) => wrapText(ctx, part, TEXT_WIDTH));
    return { font, color, lines, lineHeight, gapAfter };
  };
  return [
    block(
      `60px ${fonts.display}`,
      ROLE_COLORS.ink,
      `${tag.toLabel} ${tag.recipientName}`,
      72,
      28,
    ),
    block(`600 76px ${fonts.display}`, ROLE_COLORS.seal, tag.giftName, 86, 44),
    block(`italic 46px ${fonts.display}`, ROLE_COLORS.ink, tag.poem, 64, 52),
    block(
      `600 30px ${fonts.body}`,
      ROLE_COLORS.seal,
      tag.byOrder.toUpperCase(),
      40,
      18,
    ),
    block(
      `italic 40px ${fonts.display}`,
      ROLE_COLORS["ink-muted"],
      tag.signOff,
      52,
      0,
    ),
  ];
}

const TOP = 200;

/**
 * Draws the paper gift tag onto the canvas, sizing its height to the text:
 * the brass-ringed hole, who it's for, the gift, Santa's poem, his order
 * and the workshop's sign-off. Returns false if there's no 2D context.
 */
export function drawGiftTag(
  canvas: TagCanvas,
  tag: GiftTagImage,
  fonts: TagFonts = FALLBACK_FONTS,
): boolean {
  canvas.width = TAG_WIDTH;
  const measure = canvas.getContext("2d");
  if (!measure) return false;
  const textHeight = tagBlocks(measure, tag, fonts).reduce(
    (sum, block) =>
      sum + block.lines.length * block.lineHeight + block.gapAfter,
    0,
  );
  canvas.height = Math.ceil(TOP + textHeight + PAD);

  // Resizing clears the context, so draw from a fresh one.
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = ROLE_COLORS["surface-paper"];
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = ROLE_COLORS.brass;
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

  ctx.beginPath();
  ctx.arc(canvas.width / 2, 96, 22, 0, Math.PI * 2);
  ctx.fillStyle = ROLE_COLORS["surface-wood"];
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  let y = TOP;
  for (const block of tagBlocks(ctx, tag, fonts)) {
    ctx.font = block.font;
    ctx.fillStyle = block.color;
    for (const line of block.lines) {
      ctx.fillText(line, canvas.width / 2, y);
      y += block.lineHeight;
    }
    y += block.gapAfter;
  }
  return true;
}

/** The page's display and body font stacks, for drawing in the same type. */
export function pageFonts(): TagFonts {
  if (typeof document === "undefined") return FALLBACK_FONTS;
  const style = getComputedStyle(document.documentElement);
  return {
    display:
      style.getPropertyValue("--font-display").trim() || FALLBACK_FONTS.display,
    body: style.getPropertyValue("--font-body").trim() || FALLBACK_FONTS.body,
  };
}
