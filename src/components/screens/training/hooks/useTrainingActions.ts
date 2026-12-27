import { useCallback, useEffect, useRef } from "react";
import type { useCombatAudio } from "../../combat/hooks/useCombatAudio";
import type { useAudio } from "../../../../audio/AudioProvider";
import { getArchetypePhysicalAttributes } from "../../../../data/archetypePhysicalAttributes";
import type { usePlayerAnimation } from "../../../../hooks/usePlayerAnimation";
import { resolveTechniqueAnimation } from "../../../../systems/animation";
import { getAnimationForTechniqueOrDefault } from "../../../../systems/animation/core/TechniqueAnimationMapping";
import { physicalReachCalculator } from "../../../../systems/physics";
import { KoreanTechniquesSystem } from "../../../../systems/trigram/KoreanTechniques";
import { TRIGRAM_STANCES_ORDER } from "../../../../systems/trigram/types";
import type { PlayerState } from "../../../../systems/player";
import type { PlayerArchetype, TrigramStance } from "../../../../types/common";
import type { Technique } from "../../../../types/technique";
import { DEFAULT_BODY_RADIUS_METERS } from "../../../../types/physicsConstants";
import { getAttackPresentation } from "../../../../utils/attackPresentation";
import { calculateDistance3D } from "../../../../utils/math";
import { convertTechniqueToKorean } from "../../../../data/techniqueCombatAdapter";
import { VitalPointSystem } from "../../../../systems/VitalPointSystem";
import { calculateVitalQuality } from "../../../../systems/vitalpoint/VitalTargeting";
import { getVitalPointBodyPosition } from "../../../../systems/vitalpoint/VitalPointBodyMapping";
import type { KoreanTechnique } from "../../../../systems/vitalpoint/types";
import type { AnimationType } from "../../../../systems/animation";
import type { TrainingActions, TrainingScreenState } from "./useTrainingState";

/** Shared training vital-point resolver (meridian state persists per session). */
const trainingVitalPointSystem = new VitalPointSystem();

type TrainingPoint = [number, number, number];

/** Snapshot of one accepted game animation; changing the selection does not modify it. */
export interface TrainingAttack {
  readonly animation: string;
  readonly duration: number;
  readonly impactFrame: number;
  readonly reach: number;
  readonly key: number;
  /** Combat definition snapshot for vital-point resolution at impact. */
  readonly technique: KoreanTechnique;
  readonly animationType: AnimationType;
}

/** Resolve the same authored clip shown in Combat and the matching practice range. */
export function getTrainingTechnique(
  technique: Technique,
  archetype: PlayerArchetype,
  stance: TrigramStance,
): Omit<TrainingAttack, "key"> {
  const definition = KoreanTechniquesSystem.getTechniqueById(technique.id);
  const animation = resolveTechniqueAnimation(definition ?? technique);
  const animationType =
    definition?.animationType ??
    getAnimationForTechniqueOrDefault(technique.id).type;
  return {
    animation,
    ...getAttackPresentation(animation),
    reach: physicalReachCalculator.calculateMaxReach(
      getArchetypePhysicalAttributes(archetype),
      animationType,
      stance,
      definition?.reachConfig,
      technique.id,
    ),
    technique: definition ?? convertTechniqueToKorean(technique, stance),
    animationType,
  };
}

interface TrainingActionOptions {
  readonly state: TrainingScreenState;
  readonly actions: TrainingActions;
  readonly player: TrainingPoint;
  readonly dummy: TrainingPoint;
  readonly archetype: PlayerArchetype;
  readonly stance: TrigramStance;
  readonly audio: Pick<ReturnType<typeof useAudio>, "playSFX">;
  readonly sounds: Pick<ReturnType<typeof useCombatAudio>, "playAttackSound" | "playBoneImpactSound">;
  readonly animation: Pick<ReturnType<typeof usePlayerAnimation>, "currentState" | "transitionToAttack" | "transitionToStanceGuard" | "transitionToStanceChange">;
  readonly onPlayerUpdate: (updates: Partial<PlayerState>) => void;
  readonly onStartAttack: (attack: TrainingAttack) => void;
}

function registerPracticeImpact(options: TrainingActionOptions, attack: TrainingAttack): void {
  const { state, actions, player, dummy, audio, sounds, archetype, stance } = options;
  if (!state.isTraining || state.dummyHealth <= 0) return;
  const { reach, technique, animationType } = attack;
  const gap = Math.max(0, calculateDistance3D(player, dummy) - DEFAULT_BODY_RADIUS_METERS);
  const position: TrainingPoint = [dummy[0], 1.25, dummy[2]];
  if (gap > reach || reach <= 0) {
    actions.registerMiss();
    actions.setFeedback("사정거리 밖 | Out of reach");
    actions.addHitEffect({ position, type: "miss", visible: true });
    void audio.playSFX("menu_navigate");
    return;
  }

  // Vital attempt: the player's selected point wins (that is what training
  // selection is for); otherwise the technique's declared primary target.
  // The strike must actually travel through the point's height band — see
  // calculateVitalQuality (shared with CombatSystem).
  const reachMargin01 = Math.min(1, Math.max(0, (reach - gap) / 0.35));
  const targetId =
    state.selectedVitalPoint ?? technique.targetVitalPointIds?.[0];
  const dummyAttrs = getArchetypePhysicalAttributes(archetype);
  if (targetId) {
    const point = trainingVitalPointSystem.getVitalPointById(targetId);
    if (point) {
      const quality = calculateVitalQuality({
        vitalPoint: point,
        technique,
        animationType,
        attackerAttributes: dummyAttrs,
        defenderAttributes: dummyAttrs,
        reachMargin01,
      });
      // Chance roll on purpose (same rule as CombatSystem's vital resolution),
      // so a target is never a guaranteed hit: tests must stub Math.random().
      if (quality > 0.02 && Math.random() < quality) {
        const result = trainingVitalPointSystem.processTargetedHit(
          targetId,
          quality,
          archetype,
          archetype,
          stance,
        );
        const pointY = getVitalPointBodyPosition(point.id, point.position, {
          physicalAttributes: dummyAttrs,
          archetype,
        })[1];
        const vitalPosition: TrainingPoint = [dummy[0], pointY, dummy[2]];
        const damage = Math.max(1, result.damage);
        actions.registerHit(Math.round(quality * 100), damage, true);
        actions.setFeedback(`급소 타격! | Vital Point Hit (${point.names.english})`);
        actions.addHitEffect({ position: vitalPosition, type: "perfect", visible: true, damage });
        void sounds.playBoneImpactSound({
          damage, remainingHealth: Math.max(0, state.dummyHealth - damage),
          hitPosition: { x: vitalPosition[0], y: vitalPosition[1], z: vitalPosition[2] },
        });
        return;
      }
      // Vital attempt whiffed on geometry (wrong height band / too hard a
      // target): be honest about it instead of silently scoring a body hit.
      actions.registerMiss();
      actions.setFeedback(`급소 빗나감 | Off-target (${point.names.english})`);
      actions.addHitEffect({ position, type: "miss", visible: true });
      void audio.playSFX("menu_navigate");
      return;
    }
  }

  const accuracy = 1 - gap / reach * 0.3;
  // Scale with the technique's own power — previously every non-vital
  // strike dealt a flat ~15 damage regardless of technique.
  const damage = Math.max(1, Math.round(accuracy * (technique.damage || 15)));
  const perfect = accuracy > 0.9;
  actions.registerHit(Math.round(accuracy * 100), damage, perfect);
  actions.setFeedback(perfect ? "완벽한 타격! | Perfect Strike!" : "타격 성공 | Strike Success");
  actions.addHitEffect({ position, type: perfect ? "perfect" : "success", visible: true, damage });
  void sounds.playBoneImpactSound({
    damage, remainingHealth: Math.max(0, state.dummyHealth - damage),
    hitPosition: { x: position[0], y: position[1], z: position[2] },
  });
}

/** Owns the accepted attack and its single impact on the shared animation clock. */
export function useTrainingActions(options: TrainingActionOptions): {
  readonly handleStartTraining: () => void;
  readonly handleStopTraining: () => void;
  readonly handleDummyDefeated: () => void;
  readonly handleStanceChange: (index: number) => void;
  readonly handleAttack: (technique: Technique) => boolean;
  readonly handleAttackFrame: (frame: number) => void;
  readonly clearAttack: () => void;
} {
  const { state, actions, archetype, stance, audio, sounds, animation, onPlayerUpdate, onStartAttack } = options;
  const pending = useRef<TrainingAttack | null>(null);
  const nextAttackKey = useRef(0);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearAttack = useCallback(() => { pending.current = null; }, []);
  const clearReset = useCallback(() => {
    if (resetTimer.current !== null) clearTimeout(resetTimer.current);
    resetTimer.current = null;
  }, []);
  useEffect(() => clearReset, [clearReset]);

  const handleStartTraining = useCallback(() => {
    clearReset();
    actions.startTraining();
    void audio.playSFX("menu_select");
  }, [actions, audio, clearReset]);
  const handleStopTraining = useCallback(() => {
    clearAttack();
    clearReset();
    actions.stopTraining();
    void animation.transitionToStanceGuard(stance);
    void audio.playSFX("menu_back");
  }, [actions, animation, audio, clearAttack, clearReset, stance]);
  const handleDummyDefeated = useCallback(() => {
    actions.setFeedback("훈련 더미 무력화! | Dummy Defeated!");
    void audio.playSFX("ki_release");
    clearReset();
    resetTimer.current = setTimeout(() => {
      resetTimer.current = null;
      actions.resetDummy();
    }, 2000);
  }, [actions, audio, clearReset]);
  const handleStanceChange = useCallback((index: number) => {
    const next = TRIGRAM_STANCES_ORDER[index];
    if (!next || next === stance || animation.currentState === "attack") return;
    actions.setStanceIndex(index);
    animation.transitionToStanceChange(stance, next);
    onPlayerUpdate({ currentStance: next });
  }, [actions, animation, onPlayerUpdate, stance]);
  const handleAttack = useCallback((technique: Technique): boolean => {
    if (!state.isTraining || state.dummyHealth <= 0 || pending.current || animation.currentState === "attack") return false;
    const presentation = getTrainingTechnique(technique, archetype, stance);
    if (!animation.transitionToAttack(presentation.duration)) return false;
    const attack = { ...presentation, key: ++nextAttackKey.current };
    pending.current = attack;
    onStartAttack(attack);
    actions.setFeedback(`${technique.name.korean} | ${technique.name.english}`);
    const damage = technique.damage.max;
    void sounds.playAttackSound(damage >= 40 ? "critical" : damage >= 25 ? "heavy" : damage >= 10 ? "medium" : "light");
    return true;
  }, [actions, animation, archetype, onStartAttack, sounds, stance, state.dummyHealth, state.isTraining]);
  const handleAttackFrame = useCallback((frame: number) => {
    const attack = pending.current;
    if (!attack || frame < attack.impactFrame) return;
    pending.current = null;
    registerPracticeImpact(options, attack);
  }, [options]);

  return { handleStartTraining, handleStopTraining, handleDummyDefeated, handleStanceChange, handleAttack, handleAttackFrame, clearAttack };
}
