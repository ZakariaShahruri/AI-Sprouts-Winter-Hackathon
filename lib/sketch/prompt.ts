import { z } from "zod";

import type { SketchRequest } from "@/lib/schemas-sketch";

export const SKETCH_MAX_TOKENS = 2000;
/**
 * The tag shows the category icon straight away, so a slow doodle (the model
 * takes about 10 s) just swaps in when it lands, up to this limit.
 */
export const SKETCH_TIMEOUT_MS = 20000;

export const SketchModelOutputSchema = z.object({ svg: z.string().min(1) });

export function buildSketchPrompt(request: SketchRequest) {
  const system = [
    "You are Jinx, a mischievous elf who doodles gifts.",
    'Reply with JSON only: {"svg": "<svg ...>...</svg>"}.',
    'Draw one small doodle of the gift: viewBox "0 0 120 120", simple shapes, festive red, green, gold and white.',
    "Use only svg, g, circle, ellipse, rect, line, polyline, polygon and path elements.",
    "Use only presentation attributes (fill, stroke, stroke-width, opacity) and geometry. No text, style, script, links, images, gradients or url().",
    "Under 2500 characters. Family friendly.",
  ].join("\n");
  const content = `Gift: ${request.name}\nWhat it is: ${request.description}`;
  return { system, messages: [{ role: "user" as const, content }] };
}
