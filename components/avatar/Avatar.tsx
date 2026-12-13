import "./avatar.css";

import { VariantLayer, StaticLayer } from "./AvatarLayer";
import { PlaceholderAvatar } from "./PlaceholderAvatar";
import { getRig } from "./registry";
import { avatarLabel, headPoseTransform, resolveMood } from "./rig";
import { CHARACTER_MOODS, CHARACTER_NAMES, type AvatarProps } from "./types";

const DEFAULT_SIZE = 96;

function rootClassName(
  character: string,
  speaking: boolean,
  className?: string,
): string {
  return [
    "avatar",
    `avatar--${character}`,
    speaking ? "avatar--speaking" : "avatar--listening",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Shared renderer for every character. It knows nothing about any one
 * character: the rig supplies the drawings and the mood configs.
 */
export function Avatar({
  character,
  mood,
  speaking,
  size = DEFAULT_SIZE,
  className,
}: AvatarProps) {
  const rig = getRig(character);
  const rootClass = rootClassName(character, speaking, className);
  const name = CHARACTER_NAMES[character];

  if (!rig) {
    const moods: readonly string[] = CHARACTER_MOODS[character];
    const shownMood = moods.includes(mood) ? mood : (moods[0] ?? mood);
    return (
      <PlaceholderAvatar
        label={avatarLabel(name, shownMood)}
        initial={name.charAt(0)}
        size={size}
        className={rootClass}
      />
    );
  }

  const shownMood = resolveMood(rig, mood);
  const config = rig.moods[shownMood];
  if (!config) return null; // unreachable: resolveMood only returns known moods
  const { parts } = rig;
  const box = rig.viewBoxSize;

  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      width={size}
      height={size}
      role="img"
      aria-label={avatarLabel(rig.name, shownMood)}
      className={rootClass}
      data-character={character}
      data-mood={shownMood}
    >
      <g className="avatar__motion" aria-hidden="true">
        <g className={`avatar__anim avatar-anim--${config.anim}`}>
          <StaticLayer name="body">{parts.body}</StaticLayer>
          <VariantLayer
            name="prop"
            variants={parts.prop}
            active={config.prop}
          />
          <VariantLayer
            name="arms"
            variants={parts.arms}
            active={config.arms}
          />
          <g
            className="avatar__head"
            style={{ transform: headPoseTransform(config.head) }}
          >
            <StaticLayer name="head">{parts.head}</StaticLayer>
            <g data-layer="face">
              <VariantLayer
                name="eyes"
                variants={parts.eyes}
                active={config.eyes}
                className="avatar__eyes"
              />
              <VariantLayer
                name="brows"
                variants={parts.brows}
                active={config.brows}
              />
              <VariantLayer
                name="mouth"
                variants={parts.mouth}
                active={config.mouth}
                className="avatar__mouth"
              />
            </g>
          </g>
          <VariantLayer name="fx" variants={parts.fx} active={config.fx} />
        </g>
      </g>
    </svg>
  );
}
