import { Avatar } from "@/components/avatar/Avatar";
import { PlaceholderAvatar } from "@/components/avatar/PlaceholderAvatar";
import { getRig } from "@/components/avatar/registry";
import { avatarLabel } from "@/components/avatar/rig";
import { FIGURE_FILL } from "@/components/debate/elfStyles";
import { CHARACTERS } from "@/lib/characters";
import type { ElfAvatarProps } from "@/lib/props";
import type { CharacterId } from "@/lib/schemas";

// No motion until Stage 5: the rig's idle and speaking animations are held.
const STILL = "[&_*]:animate-none! [&_*]:transition-none!";

type CharacterFigureProps = {
  character: CharacterId;
  mood: string;
  speaking?: boolean;
  size?: number;
};

/**
 * A character in full colour: the drawn rig if there is one, otherwise a
 * placeholder in the character's figure colour.
 */
export function CharacterFigure({
  character,
  mood,
  speaking = false,
  size = 112,
}: CharacterFigureProps) {
  if (getRig(character)) {
    return (
      <Avatar
        character={character}
        mood={mood}
        speaking={speaking}
        size={size}
        className={STILL}
      />
    );
  }
  const { name } = CHARACTERS[character];
  return (
    <PlaceholderAvatar
      label={avatarLabel(name, mood)}
      initial={name.charAt(0)}
      size={size}
      className={`${FIGURE_FILL[character]} [&_text]:fill-ink`}
    />
  );
}

/** An elf's portrait. Bolt is drawn; Holly and Jinx arrive in Stage 4. */
export function ElfAvatar({ elf, mood, speaking = false }: ElfAvatarProps) {
  return <CharacterFigure character={elf} mood={mood} speaking={speaking} />;
}
