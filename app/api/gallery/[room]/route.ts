import { connection } from "next/server";

import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import { addGalleryItem, readGalleryItems } from "@/lib/live-gallery";
import { passesGuard } from "@/lib/live/gallery-guard";
import { GalleryPostSchema, ROOM_ID_PATTERN } from "@/lib/live/gallery-types";

type Context = { params: Promise<{ room: string }> };

const limiter = createRateLimiter({ limit: 20, windowMs: 60_000 });

/** Phones add a heckle or a cheer to the room. */
export async function POST(request: Request, context: Context) {
  await connection();
  const { room } = await context.params;
  if (!ROOM_ID_PATTERN.test(room)) {
    return Response.json({ error: "Unknown room" }, { status: 404 });
  }
  if (!limiter.check(clientIp(request.headers)).allowed) {
    return Response.json(
      { error: "Easy there, the court is busy" },
      { status: 429 },
    );
  }
  const body = await request.json().catch(() => undefined);
  const parsed = GalleryPostSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "That did not look right" }, { status: 400 });
  }
  if (!passesGuard(parsed.data)) {
    return Response.json({ error: "Keep it family friendly" }, { status: 422 });
  }
  try {
    const ok = await addGalleryItem(room, parsed.data);
    return ok
      ? Response.json({ ok: true })
      : Response.json({ error: "The gallery is full" }, { status: 429 });
  } catch {
    return Response.json({ error: "The gallery is closed" }, { status: 503 });
  }
}

/** The host polls for items since a cursor. */
export async function GET(request: Request, context: Context) {
  await connection();
  const { room } = await context.params;
  if (!ROOM_ID_PATTERN.test(room)) {
    return Response.json({ error: "Unknown room" }, { status: 404 });
  }
  const raw = Number(new URL(request.url).searchParams.get("since") ?? 0);
  const since = Number.isInteger(raw) && raw >= 0 ? raw : 0;
  try {
    return Response.json(await readGalleryItems(room, since), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "The gallery is closed" }, { status: 503 });
  }
}
