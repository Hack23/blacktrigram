import { DifficultyTier } from "../../../systems/ai/AdaptiveDifficulty";

export interface DifficultyOption {
  readonly tier: DifficultyTier;
  readonly korean: string;
  readonly english: string;
  readonly accent: string;
}

export const DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  { tier: DifficultyTier.BEGINNER, korean: "초보", english: "Beginner", accent: "#4ade80" },
  { tier: DifficultyTier.NOVICE, korean: "입문", english: "Novice", accent: "#22d3ee" },
  { tier: DifficultyTier.INTERMEDIATE, korean: "중급", english: "Inter", accent: "#facc15" },
  { tier: DifficultyTier.ADVANCED, korean: "고급", english: "Adv", accent: "#fb923c" },
  { tier: DifficultyTier.EXPERT, korean: "전문", english: "Expert", accent: "#f87171" },
] as const;
