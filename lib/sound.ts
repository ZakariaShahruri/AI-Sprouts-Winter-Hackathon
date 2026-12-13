/**
 * A tiny Web Audio kit for the courtroom: gavel, drumroll, sleigh bells,
 * applause and a sparkle. The real recordings in public/audio/sfx are fetched
 * and decoded once, then cached; if one fails to load, a synthesised stand-in
 * plays instead.
 *
 * Nothing here ever throws. Without an AudioContext, before a user gesture
 * has unlocked audio, or with sound switched off, every call is a no-op.
 */

const STORAGE_KEY = "santa-workshop:sound";
const DRUMROLL_MAX_SECONDS = 30;

type AudioContextCtor = new () => AudioContext;

let context: AudioContext | null = null;
let unlocked = false;
const listeners = new Set<() => void>();

function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const scope = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return scope.AudioContext ?? scope.webkitAudioContext;
}

/** The shared context, once unlocked and only if sound is on. */
function readyContext(): AudioContext | null {
  if (!unlocked || !isSoundOn()) return null;
  try {
    if (!context) {
      const Ctor = audioContextCtor();
      if (!Ctor) return null;
      context = new Ctor();
    }
    if (context.state === "suspended") void context.resume().catch(() => {});
    return context;
  } catch {
    return null;
  }
}

// Preference --------------------------------------------------------------

/** Sound is on unless the visitor switched it off. */
export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode or no storage: the choice lasts for this page only.
  }
  if (!on) stopAll();
  for (const listener of listeners) listener();
}

/** For useSyncExternalStore. */
export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Browsers only allow audio after a gesture: call this from one. */
export function unlockSound(): void {
  unlocked = true;
  const ctx = readyContext();
  if (ctx) preloadAll(ctx);
}

// Sounds ------------------------------------------------------------------

const active = new Set<() => void>();

function stopAll(): void {
  for (const stop of [...active]) stop();
}

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

const NOOP = () => {};

/**
 * A soft snare roll that swells slowly. Returns a stop function that fades
 * it out; safe to call more than once.
 */
function synthDrumroll(ctx: AudioContext): () => void {
  try {
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx, 1);
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = 0.7;

    // A fast tremolo turns steady noise into separate strokes.
    const strokes = ctx.createGain();
    strokes.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 14;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(strokes.gain);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.05, now + 1);
    master.gain.linearRampToValueAtTime(0.09, now + 12);

    noise.connect(filter).connect(strokes).connect(master);
    master.connect(ctx.destination);
    noise.start(now);
    lfo.start(now);
    noise.stop(now + DRUMROLL_MAX_SECONDS);
    lfo.stop(now + DRUMROLL_MAX_SECONDS);

    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      active.delete(stop);
      try {
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(master.gain.value, t);
        master.gain.linearRampToValueAtTime(0.0001, t + 0.2);
        noise.stop(t + 0.25);
        lfo.stop(t + 0.25);
      } catch {
        // Already stopped.
      }
    };
    active.add(stop);
    return stop;
  } catch {
    return NOOP;
  }
}

/** One gavel knock: a low wooden thump with a sharp click on top. */
function synthGavel(ctx: AudioContext): void {
  try {
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    thump.type = "sine";
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(55, now + 0.25);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.6, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    thump.connect(thumpGain).connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.4);

    const click = ctx.createBufferSource();
    click.buffer = noiseBuffer(ctx, 0.06);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = "bandpass";
    clickFilter.frequency.value = 2400;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.35, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    click.connect(clickFilter).connect(clickGain).connect(ctx.destination);
    click.start(now);
  } catch {
    // Sound is a garnish; the verdict goes on without it.
  }
}

// Samples -----------------------------------------------------------------

const SAMPLE_URLS = {
  gavel: "/audio/sfx/gavel.mp3",
  drumroll: "/audio/sfx/drumroll.mp3",
  jingle: "/audio/sfx/jingle.mp3",
  cheer: "/audio/sfx/cheer.mp3",
  sparkle: "/audio/sfx/sparkle.mp3",
} as const;
type SampleName = keyof typeof SAMPLE_URLS;

const GAINS: Record<SampleName, number> = {
  gavel: 1,
  drumroll: 0.8,
  jingle: 0.7,
  cheer: 0.6,
  sparkle: 0.7,
};
const FADE_OUT_SECONDS = 0.25;
const CHEER_GAP_MS = 600;

const buffers = new Map<SampleName, AudioBuffer>();
const pending = new Map<SampleName, Promise<void>>();
const failed = new Set<SampleName>();
let lastCheerAt = -Infinity;

/** Fetch and decode a sample once. Never rejects; a failure is remembered. */
function loadSample(name: SampleName, ctx: AudioContext): void {
  if (buffers.has(name) || pending.has(name) || failed.has(name)) return;
  const job = (async () => {
    try {
      const response = await fetch(SAMPLE_URLS[name]);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      buffers.set(name, await ctx.decodeAudioData(bytes));
    } catch {
      failed.add(name);
    } finally {
      pending.delete(name);
    }
  })();
  pending.set(name, job);
}

function preloadAll(ctx: AudioContext): void {
  for (const name of Object.keys(SAMPLE_URLS) as SampleName[]) {
    loadSample(name, ctx);
  }
}

/**
 * Plays a decoded sample, optionally looping. Returns a stop function, or
 * undefined when the sample isn't ready (the caller then uses its fallback).
 */
function startSample(
  ctx: AudioContext,
  name: SampleName,
  loop: boolean,
): (() => void) | undefined {
  const buffer = buffers.get(name);
  if (!buffer) {
    loadSample(name, ctx);
    return undefined;
  }
  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const gain = ctx.createGain();
    gain.gain.value = GAINS[name];
    source.connect(gain).connect(ctx.destination);
    source.start();
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      active.delete(stop);
      try {
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(0.0001, t + FADE_OUT_SECONDS);
        source.stop(t + FADE_OUT_SECONDS + 0.05);
      } catch {
        // Already stopped.
      }
    };
    if (loop) active.add(stop);
    return stop;
  } catch {
    return undefined;
  }
}

/** A few quick sine notes: the stand-in when a recording can't load. */
function synthNotes(ctx: AudioContext, notes: readonly number[]): void {
  try {
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const at = now + i * 0.09;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(0.15, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.55);
    });
  } catch {
    // Sound is a garnish.
  }
}

function playOneShot(name: SampleName, fallback: (ctx: AudioContext) => void) {
  const ctx = readyContext();
  if (!ctx) return;
  if (!startSample(ctx, name, false)) fallback(ctx);
}

/** One gavel knock. */
export function playGavel(): void {
  playOneShot("gavel", synthGavel);
}

/** Sleigh bells, for the gift being named. */
export function playJingle(): void {
  playOneShot("jingle", (ctx) => synthNotes(ctx, [1568, 2093, 2637, 3136]));
}

/** Applause, at most once every 600 ms. */
export function playCheer(): void {
  const now = Date.now();
  if (now - lastCheerAt < CHEER_GAP_MS) return;
  lastCheerAt = now;
  playOneShot("cheer", (ctx) => synthNotes(ctx, [392, 494, 587]));
}

/** A descending chime, for the gift tag. */
export function playSparkle(): void {
  playOneShot("sparkle", (ctx) => synthNotes(ctx, [2637, 2093, 1568, 1319]));
}

/**
 * A drumroll that loops until the returned stop function runs, then fades
 * out. Safe to call stop more than once.
 */
export function playDrumroll(): () => void {
  const ctx = readyContext();
  if (!ctx) return NOOP;
  return startSample(ctx, "drumroll", true) ?? synthDrumroll(ctx);
}

/** Test hook: forget the context, the unlock and every running sound. */
export function resetSoundForTests(): void {
  stopAll();
  context = null;
  unlocked = false;
  listeners.clear();
  buffers.clear();
  pending.clear();
  failed.clear();
  lastCheerAt = -Infinity;
}
