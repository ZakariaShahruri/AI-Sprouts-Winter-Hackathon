import { z } from "zod";

import {
  AGE_GROUPS,
  GiftSchema,
  RecipientSchema,
  VerdictSchema,
  type Gift,
  type Verdict,
} from "@/lib/schemas";
import type { SantaRevealProps } from "@/lib/props";

/**
 * Shareable verdict links. The verdict is packed into the URL hash so no
 * server or storage is needed: JSON, deflated when the browser can, then
 * base64url. A prefix says which form it is ("z" deflated, "p" plain).
 */

export const SHARE_URL_MAX = 2000;

export const SharePayloadSchema = z.object({
  name: RecipientSchema.shape.name,
  gift: GiftSchema,
  verdict: VerdictSchema.omit({ pickGiftId: true, crowdNote: true }),
});
export type SharePayload = z.infer<typeof SharePayloadSchema>;

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function pipe(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  void writer.write(bytes as BufferSource).catch(() => {});
  void writer.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

export function sharePayload(
  recipientName: string,
  gift: Gift,
  verdict: Verdict,
): SharePayload {
  const { pickGiftId: _pick, crowdNote: _note, ...rest } = verdict;
  void _pick;
  void _note;
  return { name: recipientName, gift, verdict: rest };
}

/** The hash (without "#") for a payload. */
export async function encodeShare(payload: SharePayload): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (typeof CompressionStream !== "undefined") {
    try {
      return (
        "z" +
        toBase64Url(await pipe(bytes, new CompressionStream("deflate-raw")))
      );
    } catch {
      // fall through to the plain form
    }
  }
  return "p" + toBase64Url(bytes);
}

const DECODE_TIMEOUT_MS = 2000;

/** Reads a hash back into a payload. Returns undefined for anything invalid. */
export function decodeShare(hash: string): Promise<SharePayload | undefined> {
  // Some browsers never settle on a corrupt deflate stream, so cap the wait.
  const timeout = new Promise<undefined>((resolve) =>
    setTimeout(() => resolve(undefined), DECODE_TIMEOUT_MS),
  );
  return Promise.race([decodeHash(hash), timeout]);
}

async function decodeHash(hash: string): Promise<SharePayload | undefined> {
  try {
    const text = hash.replace(/^#/, "");
    const kind = text[0];
    let bytes = fromBase64Url(text.slice(1));
    if (kind === "z") {
      bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    } else if (kind !== "p") {
      return undefined;
    }
    const parsed = SharePayloadSchema.safeParse(
      JSON.parse(new TextDecoder().decode(bytes)),
    );
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

/** Full link for the hash, or undefined when it would be too long. */
export function shareUrl(origin: string, hash: string): string | undefined {
  const url = `${origin}/#${hash}`;
  return url.length < SHARE_URL_MAX ? url : undefined;
}

/** Props for the existing verdict components. */
export function revealPropsFromShare(payload: SharePayload): SantaRevealProps {
  return {
    verdict: { ...payload.verdict, pickGiftId: payload.gift.id },
    pick: payload.gift,
    recipient: {
      name: payload.name,
      ageGroup: AGE_GROUPS[0],
      interests: ["gifts"],
      budget: Math.max(1, Math.ceil(payload.gift.estimatedPrice)),
    },
  };
}
