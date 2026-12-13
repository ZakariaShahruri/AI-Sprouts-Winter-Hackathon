/**
 * A tiny Web Audio kit for the courtroom: a drumroll and a gavel knock,
 * synthesised on the fly with no audio files.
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
  readyContext();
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
export function playDrumroll(): () => void {
  const ctx = readyContext();
  if (!ctx) return NOOP;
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
export function playGavel(): void {
  const ctx = readyContext();
  if (!ctx) return;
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

/** Test hook: forget the context, the unlock and every running sound. */
export function resetSoundForTests(): void {
  stopAll();
  context = null;
  unlocked = false;
  listeners.clear();
}
