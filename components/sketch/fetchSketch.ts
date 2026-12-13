import { SketchResponseSchema } from "@/lib/schemas-sketch";
import type { Gift } from "@/lib/schemas";
import { SKETCH_TIMEOUT_MS } from "@/lib/sketch/prompt";
import { MOCK_SKETCH_SVG } from "@/lib/sketch/fixture";
import { sanitizeSketch } from "@/lib/sketch/sanitize";

/** Replay and the lab pages never spend API credit on doodles. */
function usesRecordedSketch(): boolean {
  try {
    return (
      process.env.NEXT_PUBLIC_FORCE_DEMO_MODE === "1" ||
      new URLSearchParams(window.location.search).get("replay") === "1" ||
      window.location.pathname.startsWith("/lab")
    );
  } catch {
    return false;
  }
}

/** Asks for a doodle. Returns clean SVG, or null on any failure or timeout. */
export async function fetchSketch(
  gift: Pick<Gift, "name" | "description" | "category">,
  signal?: AbortSignal,
): Promise<string | null> {
  if (usesRecordedSketch()) return sanitizeSketch(MOCK_SKETCH_SVG);
  try {
    const timeout = AbortSignal.timeout(SKETCH_TIMEOUT_MS);
    const response = await fetch("/api/sketch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: gift.name,
        description: gift.description,
        category: gift.category,
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) return null;
    const parsed = SketchResponseSchema.safeParse(await response.json());
    // Sanitised again here: never trust the wire.
    return parsed.success ? sanitizeSketch(parsed.data.svg) : null;
  } catch {
    return null;
  }
}
