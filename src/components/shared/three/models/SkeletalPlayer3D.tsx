/**
 * SkeletalPlayer3D component with articulated body model
 *
 * Implements full skeletal rigging system for realistic fighter animations
 * with independent limb movement, elbow/knee joints, and attack animations.
 *
 * @module components/three/SkeletalPlayer3D
 * @category 3D Components
 * @korean 골격플레이어3D컴포넌트
 */

import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getArchetypePhysicalAttributes } from "../../../../data/archetypePhysicalAttributes";
import { useBalanceAnimations } from "../../../../hooks/useBalanceAnimations";
import { useHandPoseTransitions } from "../../../../hooks/useHandPoseTransitions";
import { useMuscleActivation } from "../../../../hooks/useMuscleActivation";
import { useSkeletalAnimation } from "../../../../hooks/useSkeletalAnimation";
import {
  createDefaultFacialDamage,
  createScaledHumanoidRig,
  getLegGeometryForAttributes,
  MAX_VISUAL_FRAME_DELTA_SECONDS,
  getExpressionFromCombatState,
  getHeadAngleRadians,
  lockFacing,
  unlockFacing,
  updateFacingTowardOpponent,
} from "../../../../systems/animation";
import { FONT_FAMILY, KOREAN_COLORS } from "../../../../types/constants";
import { FacialExpression } from "../../../../types/facial";
import type { Player3DUnifiedProps } from "../../../../types/player-visual";
import type { SkeletalRig } from "../../../../types/skeletal";
import { toHexColor } from "../../../../utils/colorHelpers";
import { FIGHTER_MAX_GROUND_CORRECTION_METERS } from "../../../../utils/characterScaling";
import { getArchetypeSkinTone } from "../../../../utils/colorUtils";
import BoneRenderer from "../anatomy/BoneRenderer";
import PlayerStateIndicators from "../effects/PlayerStateIndicators";
import { FighterContactShadow } from "./FighterContactShadow";
import { SkeletalRigContext } from "./SkeletalRigContext";
import { applyFighterCostumeXray, createFighterCostume, disposeFighterCostume, getBootSupportHeight, getFighterCostumeXrayOpacity, updateFighterCostume } from "./fighterCostume";
import { useFighterAppearance } from "./useFighterAppearance";

const TURN_DAMPING = 12;
const MAX_BOOT_CORRECTION_METERS = FIGHTER_MAX_GROUND_CORRECTION_METERS;

/**
 * Get stance-specific color from Korean theming
 *
 * @param stance - Current trigram stance
 * @returns Hex color number
 * @korean 자세색상가져오기
 */
const getStanceColor = (stance: string): number => {
  const stanceColors: Record<string, number> = {
    geon: KOREAN_COLORS.TRIGRAM_GEON_PRIMARY,
    tae: KOREAN_COLORS.TRIGRAM_TAE_PRIMARY,
    li: KOREAN_COLORS.TRIGRAM_LI_PRIMARY,
    jin: KOREAN_COLORS.TRIGRAM_JIN_PRIMARY,
    son: KOREAN_COLORS.TRIGRAM_SON_PRIMARY,
    gam: KOREAN_COLORS.TRIGRAM_GAM_PRIMARY,
    gan: KOREAN_COLORS.TRIGRAM_GAN_PRIMARY,
    gon: KOREAN_COLORS.TRIGRAM_GON_PRIMARY,
  };
  return stanceColors[stance] ?? KOREAN_COLORS.PRIMARY_CYAN;
};

/**
 * Get trigram symbol for stance
 *
 * @param stance - Current trigram stance
 * @returns Unicode trigram symbol
 * @korean 팔괘기호가져오기
 */
const getTrigramSymbol = (stance: string): string => {
  const symbols: Record<string, string> = {
    geon: "☰",
    tae: "☱",
    li: "☲",
    jin: "☳",
    son: "☴",
    gam: "☵",
    gan: "☶",
    gon: "☷",
  };
  return symbols[stance] ?? "☰";
};

/**
 * SkeletalPlayer3D Component
 *
 * Complete skeletal player with 28-bone rig and realistic animations.
 * Supports all Korean martial arts attack animations (jab, cross, kicks, block).
 *
 * @example
 * ```tsx
 * <SkeletalPlayer3D
 *   playerId="player1"
 *   archetype={PlayerArchetype.MUSA}
 *   stance={TrigramStance.GEON}
 *   position={[0, 0, 0]}
 *   rotation={0}
 *   health={85}
 *   maxHealth={100}
 *   stamina={60}
 *   ki={40}
 *   currentAnimation="attack"
 *   attackAnimation="jab"
 *   showDetails={true}
 * />
 * ```
 *
 * @korean 골격플레이어3D컴포넌트
 */
export const SkeletalPlayer3D: React.FC<
  Player3DUnifiedProps & {
    readonly attackAnimation?: string;
    readonly showSkeleton?: boolean;
    /** Make the costume translucent for an anatomical x-ray overlay. */
    readonly anatomyActive?: boolean;
    /**
     * Overlay strength in [0, 1] while `anatomyActive`. The costume fades
     * inversely (see `getFighterCostumeXrayOpacity`) so the slider keeps a
     * readable silhouette instead of a hard-coded ghost.
     */
    readonly anatomyOpacity?: number;
    /**
     * Overlays rendered inside the fighter's transformed root group (same
     * position/rotation/scale/sway as the costume). They receive the live
     * rig via {@link SkeletalRigContext} so bone-attached markers can track
     * the animated pose.
     */
    readonly children?: React.ReactNode;
  }
> = ({
  children,
  playerId,
  archetype,
  stance,
  position,
  rotation,
  health,
  maxHealth,
  stamina,
  ki,
  pain,
  balance,
  consciousness,
  bloodLoss,
  isBlocking,
  isStunned = false,
  isCountering = false,
  currentAnimation,
  playbackKey,
  clipTimeSeconds,
  isMobile,
  name,
  scale = 1,
  showDetails = true,
  facing = "right",
  showStanceIndicator = true,
  onAnimationComplete,
  attackAnimation,
  showSkeleton = false,
  anatomyActive = false,
  anatomyOpacity = 0.6,
  facialExpression,
  facialDamage,
  enableFacialExpressions = false,
  enableEyeTracking = true,
  opponentPosition,
  bodyFacing,
  onBodyFacingUpdate,
  laterality, // Stance laterality (left/right foot forward)
  moveDirection,
  movementSpeed,
  injuries,
}) => {
  const effectiveLaterality = laterality ?? "right";
  const physicalAttributes = useMemo(
    () => getArchetypePhysicalAttributes(archetype),
    [archetype],
  );

  const rig = useMemo<SkeletalRig>(
    () => createScaledHumanoidRig(physicalAttributes),
    [physicalAttributes],
  );
  const costume = useMemo(
    () => showSkeleton ? null : createFighterCostume(rig, archetype, isMobile),
    [rig, archetype, isMobile, showSkeleton],
  );
  const rigContextValue = useMemo(
    () => ({ rig, physicalAttributes, skeleton: costume?.skeleton ?? null, archetype }),
    [rig, physicalAttributes, costume, archetype],
  );
  const footBones = useMemo(() => ({
    left: costume?.skeleton.getBoneByName("foot_L"),
    right: costume?.skeleton.getBoneByName("foot_R"),
  }), [costume]);
  const soleProbe = useMemo(() => new THREE.Vector3(), []);
  const contacts = useMemo(() => ({
    left: new THREE.Vector3(),
    right: new THREE.Vector3(),
  }), []);
  const worldToFighter = useMemo(() => new THREE.Matrix4(), []);
  const facingGroup = useRef<THREE.Group>(null);
  const costumeMount = useRef<THREE.Group>(null);

  useEffect(() => () => {
    if (costume) disposeFighterCostume(costume);
  }, [costume]);
  useFighterAppearance(costume, archetype, isMobile, injuries);
  useLayoutEffect(() => {
    if (!costume || !anatomyActive) return undefined;
    return applyFighterCostumeXray(costume, getFighterCostumeXrayOpacity(anatomyOpacity));
  }, [costume, anatomyActive, anatomyOpacity]);

  const legGeometry = useMemo(
    () => getLegGeometryForAttributes(physicalAttributes),
    [physicalAttributes],
  );
  const { updateRigAnimation, diagonalRotationY } = useSkeletalAnimation({
    currentAnimation,
    playbackKey,
    attackAnimation,
    isBlocking,
    stance,
    laterality: effectiveLaterality, // Pass laterality for animation mirroring
    moveDirection,
    movementSpeed,
    legGeometry,
    physicalAttributes,
    onAnimationComplete,
  });

  const { leftHandState, rightHandState, updateHandAnimations } =
    useHandPoseTransitions({
      currentAnimation,
      attackAnimation,
      isBlocking,
      stance,
    });


  const { swayPosition, helplessRotation, updateBalanceAnimations } =
    useBalanceAnimations({
      balance,
    });

  const { muscleStates, updateMuscleActivations } = useMuscleActivation({
    currentAnimation,
    attackAnimation,
    isBlocking,
    stamina,
  });

  const skinTone = useMemo(() => getArchetypeSkinTone(archetype), [archetype]);

  const bodyColor = useMemo(() => {
    if (isStunned) return KOREAN_COLORS.WARNING_YELLOW;
    if (health / maxHealth < 0.3) return KOREAN_COLORS.ACCENT_RED;
    if (ki / 100 > 0.8) return KOREAN_COLORS.PRIMARY_CYAN;
    return skinTone; // Use archetype skin tone instead of primary color
  }, [isStunned, health, maxHealth, ki, skinTone]);

  const stanceColor = useMemo(() => getStanceColor(stance), [stance]);
  const trigramSymbol = useMemo(() => getTrigramSymbol(stance), [stance]);

  const [justHit, setJustHit] = useState(false);
  const [justLanded, setJustLanded] = useState(false);
  const lastHealthRef = useRef(health);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (showSkeleton && enableFacialExpressions && health < lastHealthRef.current) {
      setJustHit(true);
      timeoutId = setTimeout(() => setJustHit(false), 1000); // Clear after 1 second
    } else {
      setJustHit(false);
    }

    lastHealthRef.current = health;

    return () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [health, showSkeleton, enableFacialExpressions]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (showSkeleton && enableFacialExpressions && currentAnimation === "attack") {
      setJustLanded(true);
      timeoutId = setTimeout(() => setJustLanded(false), 500); // Clear after 0.5 seconds
    } else {
      setJustLanded(false);
    }

    return () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [currentAnimation, showSkeleton, enableFacialExpressions]);

  const calculatedExpression = useMemo(() => {
    if (!enableFacialExpressions) {
      return FacialExpression.NEUTRAL;
    }

    if (facialExpression) {
      return facialExpression;
    }

    return getExpressionFromCombatState(
      health,
      maxHealth,
      stamina,
      pain,
      consciousness,
      justHit,
      justLanded,
    );
  }, [
    enableFacialExpressions,
    facialExpression,
    health,
    maxHealth,
    stamina,
    pain,
    consciousness,
    justHit,
    justLanded,
  ]);

  const calculatedFacialDamage = useMemo(() => {
    return facialDamage ?? createDefaultFacialDamage();
  }, [facialDamage]);

  const opponentPos = useMemo(() => {
    if (opponentPosition) {
      return new THREE.Vector3(...opponentPosition);
    }
    return new THREE.Vector3(facing === "right" ? 5 : -5, 2, 0);
  }, [opponentPosition, facing]);


  const frameCounter = useRef(0);

  useFrame((_state, delta) => {
    const safeDelta = Math.min(delta, MAX_VISUAL_FRAME_DELTA_SECONDS);
    const isWalkingAnimation =
      currentAnimation === "walk" ||
      (typeof currentAnimation === "string" &&
        currentAnimation.startsWith("step_"));

    if (
      bodyFacing &&
      opponentPosition &&
      onBodyFacingUpdate &&
      !isWalkingAnimation
    ) {
      const playerPos = { x: position[0], y: position[2] }; // X and Z for 2D top-down
      const opponentPos = { x: opponentPosition[0], y: opponentPosition[2] };

      const isStepAnimation =
        typeof currentAnimation === "string" &&
        currentAnimation.startsWith("step_");
      const isTurnAnimation =
        typeof currentAnimation === "string" &&
        currentAnimation.startsWith("turn_");

      const shouldLock =
        currentAnimation === "attack" ||
        currentAnimation === "defend" ||
        isStepAnimation ||
        isTurnAnimation;

      let updatedFacing = bodyFacing;

      if (shouldLock && !bodyFacing.isLocked) {
        updatedFacing = lockFacing(bodyFacing);
      } else if (!shouldLock && bodyFacing.isLocked) {
        updatedFacing = unlockFacing(bodyFacing);
      }

      if (!updatedFacing.isLocked) {
        updatedFacing = updateFacingTowardOpponent(
          updatedFacing,
          playerPos,
          opponentPos,
          safeDelta,
          Date.now(),
        );
      }

      if (updatedFacing !== bodyFacing) {
        onBodyFacingUpdate(updatedFacing);
      }
    }


    frameCounter.current = (frameCounter.current + 1) % 10;

    updateRigAnimation(rig, safeDelta, clipTimeSeconds);

    updateHandAnimations(safeDelta);

    updateBalanceAnimations(safeDelta, frameCounter.current);

    if (showSkeleton) updateMuscleActivations(safeDelta, frameCounter.current);

    if (bodyFacing) {
      const head = rig.bones.get("head");
      if (head && currentAnimation === "idle") {
        const headRotation = getHeadAngleRadians(bodyFacing);
        head.rotation.y = THREE.MathUtils.clamp(headRotation, -0.38, 0.38);
      }
    }

    const mount = facingGroup.current;
    if (!mount) return;
    const diff = (diagonalRotationY ?? rotation) - mount.rotation.y;
    mount.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) *
      (1 - Math.exp(-TURN_DAMPING * safeDelta));

    if (costume && costumeMount.current && footBones.left && footBones.right) {
      updateFighterCostume(costume, rig, leftHandState, rightHandState);
      const groundMount = costumeMount.current;
      const grounded = currentAnimation === "idle" || currentAnimation === "defend" ||
        currentAnimation.startsWith("stance_");
      costume.updateWorldMatrix(true, true);
      worldToFighter.copy(mount.matrixWorld).invert();
      const leftHeight = getBootSupportHeight(footBones.left, soleProbe, contacts.left, worldToFighter);
      const rightHeight = getBootSupportHeight(footBones.right, soleProbe, contacts.right, worldToFighter);
      const relativeSole = Math.min(leftHeight, rightHeight) - groundMount.position.y;
      const correction = grounded ? -relativeSole : Math.max(0, -relativeSole);
      const previousY = groundMount.position.y;
      groundMount.position.y = THREE.MathUtils.damp(
        groundMount.position.y,
        THREE.MathUtils.clamp(correction, -MAX_BOOT_CORRECTION_METERS, MAX_BOOT_CORRECTION_METERS),
        24,
        safeDelta,
      );
      const lift = groundMount.position.y - previousY;
      contacts.left.setY(leftHeight + lift);
      contacts.right.setY(rightHeight + lift);
    }
  });
  const [initialRotation] = useState(rotation);

  return (
    <group
      ref={facingGroup}
      position={position}
      rotation-y={initialRotation}
      scale={[facing === "left" ? -scale : scale, scale, scale]}
      name={`skeletal-player3d-${playerId}`}
    >
      {costume && <FighterContactShadow {...contacts} />}
      {/* Inner group for sway animation and helpless lean */}
      <group position={swayPosition} rotation={[helplessRotation, 0, 0]}>
        <group ref={costumeMount}>
          {costume && <primitive object={costume} />}
          {/* Keep overlays in the same mount as the costume. Portalled markers
              inherit the actual bone hierarchy; the debug fallback also shares
              this transform instead of hovering in a sibling coordinate space. */}
          {children && (
            <SkeletalRigContext.Provider value={rigContextValue}>
              {children}
            </SkeletalRigContext.Provider>
          )}
        </group>
        {!costume && <BoneRenderer
          rig={rig}
          color={bodyColor}
          showBones={true}
          renderMode={showSkeleton ? "debug" : "solid"}
          leftHandState={leftHandState}
          rightHandState={rightHandState}
          cameraDistance={10}
          facialExpression={calculatedExpression}
          facialDamage={calculatedFacialDamage}
          opponentPosition={opponentPos}
          enableFacialExpressions={enableFacialExpressions}
          enableEyeTracking={enableEyeTracking}
          physicalAttributes={{
            muscleMass: physicalAttributes.muscleMass,
            fatMass: physicalAttributes.fatMass,
            shoulderWidth: physicalAttributes.shoulderWidth,
            torsoLength: physicalAttributes.torsoLength,
            armLength: physicalAttributes.armLength,
            legLength: physicalAttributes.legLength,
          }}
          muscleStates={muscleStates}
          isExhausted={stamina < 20}
          archetype={archetype}
        />}

        {/* A floor accent leaves the guard silhouette visible. */}
        {isBlocking && (
          <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.44, 0.46, 32]} />
            <meshBasicMaterial
              color={KOREAN_COLORS.PRIMARY_BLUE}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Counter indicator */}
        {isCountering && (
          <mesh position={[0, 1.5, 0]}>
            <torusGeometry args={[0.4, 0.05, 8, 32]} />
            <meshBasicMaterial color={KOREAN_COLORS.ACCENT_PURPLE} />
          </mesh>
        )}

        {/* Player name overlay */}
        {showDetails && name && (
          <Html
            position={[0, 2.13, 0]}
            center
            distanceFactor={isMobile ? 15 : 10}
            occlude={false}
            style={{ pointerEvents: "none", userSelect: "none" }}
          >
            <div
              style={{
                fontFamily: FONT_FAMILY.KOREAN,
                textAlign: "center",
                color: toHexColor(KOREAN_COLORS.TEXT_PRIMARY),
                textShadow: "0 0 4px rgba(0,0,0,0.8)",
              }}
            >
              {/* Player name */}
              <div
                style={{
                  fontSize: isMobile ? "12px" : "14px",
                  fontWeight: "bold",
                  marginBottom: "4px",
                }}
                data-testid="player-name"
              >
                {name.korean} | {name.english}
              </div>

              {/* Trigram symbol */}
              {showStanceIndicator && (
                <div
                  style={{
                    fontSize: isMobile ? "14px" : "16px",
                    color: toHexColor(stanceColor),
                  }}
                  data-testid="trigram-symbol"
                >
                  {trigramSymbol}
                </div>
              )}

              {/* Combat state text */}
              {(isBlocking || isStunned || isCountering) && (
                <div
                  style={{
                    fontSize: isMobile ? "10px" : "12px",
                    fontWeight: "bold",
                    color: toHexColor(KOREAN_COLORS.WARNING_YELLOW),
                    marginTop: "4px",
                  }}
                  data-testid="combat-state"
                >
                  {isBlocking ? "방어 | Guard" : isStunned ? "기절 | Stunned" : "반격 | Counter"}
                </div>
              )}
            </div>
          </Html>
        )}

        {/* State indicators (health, stamina, Ki, balance) */}
        {showDetails && (
          <PlayerStateIndicators
            health={health}
            maxHealth={maxHealth}
            stamina={stamina}
            ki={ki}
            balance={balance}
            consciousness={consciousness}
            pain={pain}
            bloodLoss={bloodLoss}
            isMobile={isMobile}
          />
        )}

      </group>{" "}
      {/* Close inner sway group */}
    </group>
  );
};

export default SkeletalPlayer3D;
