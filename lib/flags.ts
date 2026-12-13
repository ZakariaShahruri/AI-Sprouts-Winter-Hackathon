/**
 * Feature flags for stretch features. All off until a stage turns one on.
 * Read-only at runtime.
 */
export type FlagName =
  | "appeal"
  | "shareLink"
  | "sketch"
  | "interview"
  | "familyMode"
  | "budgetAudit"
  | "liveGallery"
  | "sound"
  | "rivalry";

export type Flags = Readonly<Record<FlagName, boolean>>;

export const flags: Flags = Object.freeze({
  appeal: false,
  shareLink: true,
  sketch: false,
  shareLink: false,
  sketch: true,
  interview: false,
  familyMode: false,
  budgetAudit: true,
  liveGallery: false,
  sound: false,
  rivalry: true,
});
