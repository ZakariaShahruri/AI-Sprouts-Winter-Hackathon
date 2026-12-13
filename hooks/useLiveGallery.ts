import { useEffect, useRef, useSyncExternalStore } from "react";

import { flags } from "@/lib/flags";
import { GalleryPollSchema } from "@/lib/live/gallery-types";
import type { ElfId } from "@/lib/schemas";
import type { WorkshopState } from "@/lib/workshop-machine";

const POLL_MS = 2000;
const noopSubscribe = () => () => {};
const readOrigin = () => window.location.origin;
const serverOrigin = () => "";

// One room per page load, made on the client (never during prerender).
let roomId: string | undefined;
const readRoom = () => (roomId ??= randomRoom());

function randomRoom(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("");
}

type Options = {
  enabled: boolean;
  state: WorkshopState;
  heckle: (text: string) => boolean;
  cheer: (elf: ElfId) => void;
};

/**
 * While the debate runs, polls the room every 2 s. Phone cheers go straight
 * to the tally; phone heckles wait in a queue and enter the debate one at a
 * time. Errors are silent. Returns the join URL, or undefined while off.
 */
export function useLiveGallery({ enabled, state, heckle, cheer }: Options) {
  const active = flags.liveGallery && enabled && state.phase === "debating";
  const room = useSyncExternalStore(noopSubscribe, readRoom, serverOrigin);
  const origin = useSyncExternalStore(noopSubscribe, readOrigin, serverOrigin);
  const cursor = useRef(0);
  const queue = useRef<string[]>([]);
  const latest = useRef({ state, heckle, cheer });
  useEffect(() => {
    latest.current = { state, heckle, cheer };
  });

  useEffect(() => {
    if (!active || !room) return;
    let stopped = false;
    const tick = async () => {
      try {
        const response = await fetch(
          `/api/gallery/${room}?since=${cursor.current}`,
          { cache: "no-store" },
        );
        if (!response.ok || stopped) return;
        const poll = GalleryPollSchema.safeParse(await response.json());
        if (!poll.success || stopped) return;
        cursor.current = poll.data.next;
        for (const item of poll.data.items) {
          if (item.kind === "cheer") latest.current.cheer(item.elf);
          else if (queue.current.length < 20) queue.current.push(item.text);
        }
      } catch {
        // Silent: the gallery is a bonus, never a blocker.
      }
      const { state: s, heckle: send } = latest.current;
      if (queue.current.length > 0 && s.pendingHeckles.length === 0) {
        if (send(queue.current[0]!)) queue.current.shift();
      }
    };
    const timer = setInterval(() => void tick(), POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [active, room]);

  return active && origin && room ? `${origin}/gallery/${room}` : undefined;
}
