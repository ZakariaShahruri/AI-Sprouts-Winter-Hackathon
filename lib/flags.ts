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
  shareLink: false,
  sketch: false,
  interview: false,
  familyMode: false,
  budgetAudit: false,
  liveGallery: false,
  sound: false,
  rivalry: true,
});
