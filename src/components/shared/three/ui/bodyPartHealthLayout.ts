import { BodyPart, BodyPartHealth } from "../../../../systems/bodypart/types";

/**
 * Layout-only fallback used by side HUDs while body-part tracking is unavailable.
 * The HUD hides this placeholder with `visibility`/`aria-hidden`; it must never
 * be presented as live health data.
 */
export const UNTRACKED_BODY_PART_HEALTH: BodyPartHealth = {
  [BodyPart.HEAD]: 100,
  [BodyPart.NECK]: 100,
  [BodyPart.TORSO_UPPER]: 100,
  [BodyPart.TORSO_LOWER]: 100,
  [BodyPart.ARM_LEFT]: 100,
  [BodyPart.ARM_RIGHT]: 100,
  [BodyPart.LEG_LEFT]: 100,
  [BodyPart.LEG_RIGHT]: 100,
};
