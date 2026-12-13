import type { ReactNode } from "react";

import type { CharacterId } from "./types";

/** Named drawings for one layer, e.g. mouth: { smirk, frown }. */
export type VariantMap = Readonly<Record<string, ReactNode>>;

/**
 * Everything drawn for one character. `body` and `head` never change; every
 * other layer is a set of named variants that a mood picks from.
 */
export type RigParts = {
  body: ReactNode;
  head: ReactNode;
  eyes: VariantMap;
  brows: VariantMap;
  mouth: VariantMap;
  arms: VariantMap;
  prop: VariantMap;
  fx: VariantMap;
};

/** One-shot or looping flourish on the whole figure. Static pose never depends on it. */
export const AVATAR_ANIMS = [
  "none",
  "settle",
  "ponder",
  "shake",
  "droop",
  "bounce",
] as const;

export type AvatarAnim = (typeof AVATAR_ANIMS)[number];

type VariantName<M extends VariantMap> = Extract<keyof M, string>;

/** Static head pose, kept outside animation so it survives reduced motion. */
export type HeadPose = { tilt?: number; dy?: number };

/** A mood is pure data: which variant each layer shows, plus a flourish. */
export type MoodConfig = {
  eyes: string;
  brows: string;
  mouth: string;
  arms: string;
  prop: string;
  fx: string | null;
  head?: HeadPose;
  anim: AvatarAnim;
};

/**
 * Authoring type for a character's mood file: same shape as MoodConfig, but
 * each layer only accepts variant names that exist in that character's parts.
 */
export type TypedMoodConfig<P extends RigParts> = {
  eyes: VariantName<P["eyes"]>;
  brows: VariantName<P["brows"]>;
  mouth: VariantName<P["mouth"]>;
  arms: VariantName<P["arms"]>;
  prop: VariantName<P["prop"]>;
  fx: VariantName<P["fx"]> | null;
  head?: HeadPose;
  anim: AvatarAnim;
};

export type CharacterRig = {
  id: CharacterId;
  name: string;
  /** Square viewBox side length in SVG units. */
  viewBoxSize: number;
  defaultMood: string;
  parts: RigParts;
  moods: Readonly<Record<string, MoodConfig>>;
};

/** The variant layers, in the order a mood config lists them. */
export const VARIANT_LAYERS = [
  "eyes",
  "brows",
  "mouth",
  "arms",
  "prop",
  "fx",
] as const;

export type VariantLayerName = (typeof VARIANT_LAYERS)[number];

/** Returns the mood if the rig has it, otherwise the rig's default mood. */
export function resolveMood(rig: CharacterRig, mood: string): string {
  return Object.hasOwn(rig.moods, mood) ? mood : rig.defaultMood;
}

export function avatarLabel(name: string, mood: string): string {
  return `${name}, ${mood}`;
}

export function headPoseTransform(pose: HeadPose | undefined): string {
  const tilt = pose?.tilt ?? 0;
  const dy = pose?.dy ?? 0;
  return `translate(0px, ${dy}px) rotate(${tilt}deg)`;
}

/** Lists mood/layer pairs that point at a variant the parts don't define. */
export function findMissingVariants(rig: CharacterRig): string[] {
  const missing: string[] = [];
  for (const [mood, config] of Object.entries(rig.moods)) {
    for (const layer of VARIANT_LAYERS) {
      const variant = config[layer];
      if (variant === null) continue;
      if (!Object.hasOwn(rig.parts[layer], variant)) {
        missing.push(`${mood}.${layer}=${variant}`);
      }
    }
  }
  return missing;
}
