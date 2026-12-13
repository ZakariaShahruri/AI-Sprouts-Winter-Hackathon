import {
  abortError,
  throwIfAborted,
  type DataSource,
} from "@/lib/data-source/types";
import { elfTurns, toElfStream, type Fixture } from "@/lib/fixtures/fixture";
import { FIXTURES, type FixtureId } from "@/lib/fixtures/registry";
import { PRESETS } from "@/lib/presets";
import {
  ELF_IDS,
  GIFTS_MIN,
  type ElfTurnRequest,
  type Gift,
  type Recipient,
} from "@/lib/schemas";

/**
 * Replays the recorded sessions in lib/fixtures. Elf turns stream in small
 * chunks, with an optional delay between them to fake typing.
 */

export type FixtureSourceOptions = {
  /** Characters per streamed chunk. */
  chunkSize?: number;
  /** Pause before each chunk, in ms. 0 streams as fast as possible. */
  chunkDelayMs?: number;
  /** Pause before ideas and the verdict arrive, in ms. */
  responseDelayMs?: number;
};

const DEFAULTS: Required<FixtureSourceOptions> = {
  chunkSize: 6,
  chunkDelayMs: 0,
  responseDelayMs: 0,
};

/**
 * Which fixture a recipient gets: its preset if the name matches, else
 * generic. Same rule as fixtureIdFor in lib/ai/mock-fixtures.ts, which can't
 * be imported here because it pulls in the server-side mock.
 */
export function fixtureIdForName(name: Recipient["name"]): FixtureId {
  const wanted = name.trim().toLowerCase();
  const preset = PRESETS.find(
    (candidate) => candidate.recipient.name.toLowerCase() === wanted,
  );
  return preset?.id ?? "generic";
}

export function fixtureFor(recipient: Pick<Recipient, "name">): Fixture {
  return FIXTURES[fixtureIdForName(recipient.name)];
}

/** The recorded stream for an elf's turn in a round, by elf rather than position. */
export function fixtureStreamFor(
  fixture: Fixture,
  request: Pick<ElfTurnRequest, "elf" | "round">,
): string {
  const turns = elfTurns(fixture.transcript);
  const perRound = ELF_IDS.length;
  const roundTurns = turns.slice(
    (request.round - 1) * perRound,
    request.round * perRound,
  );
  const turn =
    roundTurns.find((entry) => entry.elf === request.elf) ??
    turns.find((entry) => entry.elf === request.elf);
  return turn ? toElfStream(turn) : "";
}

/** Leaves out excluded gifts while enough are left; otherwise keeps them all. */
function withoutExcluded(gifts: Gift[], exclude: readonly string[] = []) {
  const excluded = new Set(exclude.map((name) => name.toLowerCase()));
  const kept = gifts.filter((gift) => !excluded.has(gift.name.toLowerCase()));
  return kept.length >= GIFTS_MIN ? kept : gifts;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal);
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function createFixtureSource(
  options: FixtureSourceOptions = {},
): DataSource {
  const { chunkSize, chunkDelayMs, responseDelayMs } = {
    ...DEFAULTS,
    ...options,
  };
  const size = Math.max(1, Math.floor(chunkSize));

  async function* streamElfTurn(
    request: ElfTurnRequest,
    signal?: AbortSignal,
  ): AsyncGenerator<string> {
    const text = fixtureStreamFor(fixtureFor(request.recipient), request);
    for (let at = 0; at < text.length; at += size) {
      await wait(chunkDelayMs, signal);
      // Lets other work (and the UI) run between chunks.
      await Promise.resolve();
      throwIfAborted(signal);
      yield text.slice(at, at + size);
    }
  }

  return {
    kind: "fixture",
    async getIdeas(request, signal) {
      await wait(responseDelayMs, signal);
      const fixture = fixtureFor(request.recipient);
      return { gifts: withoutExcluded(fixture.ideas, request.exclude) };
    },
    streamElfTurn,
    async getVerdict(request, signal) {
      await wait(responseDelayMs, signal);
      return { verdict: fixtureFor(request.recipient).verdict };
    },
  };
}
