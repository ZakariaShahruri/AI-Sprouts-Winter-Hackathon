import type { Preset } from "@/lib/presets";
import type {
  CheersTally,
  ElfId,
  ElfMood,
  Gift,
  GiftCardInfo,
  HeckleEntry,
  Recipient,
  Rulings,
  SavedGift,
  TagPoem,
  TranscriptEntry,
  Verdict,
} from "@/lib/schemas";

/**
 * Prop types for every planned component. Types only. Ask the orchestrator
 * before adding to them.
 */

// components/workshop/

export type RecipientFormProps = {
  initialRecipient?: Recipient;
  disabled?: boolean;
  onSubmit: (recipient: Recipient) => void;
};

export type PresetChipsProps = {
  presets: readonly Preset[];
  disabled?: boolean;
  onPick: (preset: Preset) => void;
};

export type InterestChipsProps = {
  interests: string[];
  disabled?: boolean;
  error?: string;
  onChange: (interests: string[]) => void;
};

export type BudgetInputProps = {
  /** Undefined while the field is empty. */
  value: number | undefined;
  disabled?: boolean;
  error?: string;
  onChange: (value: number | undefined) => void;
};

// components/ideas/

export type IdeaCardProps = {
  gift: Gift;
  /** Elves currently backing this gift, shown as badges. */
  championedBy?: ElfId[];
};

export type IdeaCardsProps = {
  gifts: Gift[];
  championsByGift?: Partial<Record<string, ElfId[]>>;
};

// components/debate/

export type ElfMoods = Record<ElfId, ElfMood>;

export type TurnStatus = "streaming" | "done" | "failed";

export type DebateStageProps = {
  gifts: Gift[];
  transcript: TranscriptEntry[];
  moods: ElfMoods;
  /** The elf whose turn it is, if any. */
  activeElf?: ElfId;
  /** Text streamed so far for the active turn. */
  streamingText?: string;
  onRetryTurn?: () => void;
};

export type ElfAvatarProps = {
  elf: ElfId;
  mood: ElfMood;
  speaking?: boolean;
};

export type ChatBubbleProps = {
  elf: ElfId;
  text: string;
  status: TurnStatus;
  /** Name of the gift the elf is backing, once known. */
  championName?: string;
  onRetry?: () => void;
};

export type HeckleBubbleProps = {
  entry: HeckleEntry;
};

export type TypingIndicatorProps = {
  elf: ElfId;
};

export type HeckleBarProps = {
  disabled?: boolean;
  onHeckle: (text: string) => void;
};

export type CheerButtonsProps = {
  tally: CheersTally;
  disabled?: boolean;
  onCheer: (elf: ElfId) => void;
};

// components/verdict/

export type SantaRevealProps = {
  verdict: Verdict;
  pick: Gift;
  recipient: Recipient;
  onDone?: () => void;
};

export type RulingsProps = {
  rulings: Rulings;
};

export type GiftTagProps = {
  recipientName: string;
  poem: TagPoem;
  /** The picked gift, for Jinx's sketch. Optional. */
  gift?: Gift;
};

export type GiftCardProps = {
  gift: Gift;
  card: GiftCardInfo;
};

// components/list/

export type SavedListProps = {
  items: SavedGift[];
  onRemove: (id: string) => void;
};

// components/ui/

export type MuteToggleProps = {
  muted: boolean;
  onToggle: () => void;
};

export type ReplayBannerProps = {
  onExit?: () => void;
};

export type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
  onUseReplay?: () => void;
};
