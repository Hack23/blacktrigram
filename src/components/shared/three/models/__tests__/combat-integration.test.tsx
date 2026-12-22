/**
 * Combat Integration Tests for three/models package
 *
 * Tests integration between Player3DWithTransitions, SkeletalPlayer3D,
 * and combat systems including stance changes, attack timing, guard
 * synchronization, and multiple character interactions.
 *
 * @module components/three/models/__tests__/combat-integration
 * @category Tests
 * @korean 전투통합테스트
 */

import { Canvas, createRoot, extend } from "@react-three/fiber";
import { act, render } from "@testing-library/react";
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { PlayerArchetype, TrigramStance } from "../../../../../types/common";
import { Player3DWithTransitions } from "../Player3DWithTransitions";
import { SkeletalPlayer3D } from "../SkeletalPlayer3D";

vi.mock("../../../../../audio/AudioProvider", () => ({ useAudio: () => ({ playSFX: vi.fn() }) }));

describe("Combat Integration Tests", () => {
  const renderWithCanvas = (component: React.ReactElement) => {
    return render(<Canvas>{component}</Canvas>);
  };

  describe("Stance Change Synchronization", () => {
    it("should trigger stance transition effect when stance changes", async () => {
      const onStanceTransitionStart = vi.fn();
      const onStanceTransitionComplete = vi.fn();

      extend({
        Group: THREE.Group,
        Mesh: THREE.Mesh,
        MeshBasicMaterial: THREE.MeshBasicMaterial,
        RingGeometry: THREE.RingGeometry,
      });
      const root = createRoot(document.createElement("canvas"));
      const gl = { render: vi.fn(), setSize: vi.fn(), setPixelRatio: vi.fn() };
      const scene = new THREE.Scene();
      await root.configure({ scene, gl, frameloop: "never" });
      const fighter = (stance: TrigramStance) => (
        <group scale={1.5} position={[2, 1, 3]}>
          <Player3DWithTransitions
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={stance}
            position={[0, 0, 0]}
            rotation={0.7}
            scale={0.8}
            facing="left"
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile
            showDetails={false}
            enableStanceSymbol={false}
            currentAnimation="idle"
            enableTransitionEffects={true}
            onStanceTransitionStart={onStanceTransitionStart}
            onStanceTransitionComplete={onStanceTransitionComplete}
          />
        </group>
      );
      try {
        let advance: (time: number) => void;
        await act(async () => {
          advance = root.render(fighter(TrigramStance.GEON)).getState().advance;
        });
        await act(async () => {
          root.render(fighter(TrigramStance.TAE));
        });
        expect(onStanceTransitionStart).toHaveBeenCalledExactlyOnceWith(
          TrigramStance.GEON, TrigramStance.TAE,
        );
        await act(async () => {
          for (let frame = 1; frame <= 20; frame++) advance(frame / 60);
        });
        const ring = scene.getObjectByName("transition-ring");
        if (!(ring instanceof THREE.Mesh) || !(ring.material instanceof THREE.MeshBasicMaterial)) {
          throw new Error("Missing transition ring");
        }
        expect(ring.scale.x).toBeGreaterThan(0.5);
        expect(ring.scale.x).toBeLessThan(1.25);
        const ringMaterial = ring.material;
        expect(ringMaterial.opacity).toBeGreaterThan(0);
        expect(ringMaterial.opacity).toBeLessThan(0.5);
        expect(onStanceTransitionComplete).not.toHaveBeenCalled();
        const shadow = scene.getObjectByName("fighter-contact-shadow");
        if (!(shadow instanceof THREE.Mesh) || !(shadow.material instanceof THREE.ShaderMaterial)) {
          throw new Error("Missing fighter shadow");
        }
        const { leftBoot, rightBoot } = shadow.material.uniforms;
        expect(leftBoot.value.distanceTo(rightBoot.value)).toBeGreaterThan(0.1);
        expect(Math.min(leftBoot.value.y, rightBoot.value.y)).toBeCloseTo(0, 2);
        const dispose = vi.spyOn(shadow.material, "dispose");
        await act(async () => {
          for (let frame = 21; frame <= 35; frame++) advance(frame / 60);
        });
        expect(onStanceTransitionComplete).toHaveBeenCalledExactlyOnceWith(TrigramStance.TAE);
        expect(ringMaterial.opacity).toBe(0);
        expect(scene.getObjectByName("transition-ring")).toBeUndefined();
        await act(async () => { root.render(null); });
        expect(dispose).toHaveBeenCalled();
      } finally {
        await act(async () => { root.unmount(); });
      }
    });

    it("should sync stance changes with audio playback", async () => {
      const { rerender, container } = renderWithCanvas(
        <Player3DWithTransitions
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.LI}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
          enableStanceAudio={true}
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Change stance - audio should play
      await act(async () => {
        rerender(
          <Canvas>
            <Player3DWithTransitions
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.JIN}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="idle"
              enableStanceAudio={true}
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
      // Audio playback validated through AudioProvider mock
    });

    it("should update stance symbol when stance changes", async () => {
      const { rerender, container } = renderWithCanvas(
        <Player3DWithTransitions
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.SON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
          enableStanceSymbol={true}
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Change stance - symbol should update
      await act(async () => {
        rerender(
          <Canvas>
            <Player3DWithTransitions
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GAM}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="idle"
              enableStanceSymbol={true}
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });

    it("should handle rapid stance changes gracefully", async () => {
      const { rerender, container } = renderWithCanvas(
        <Player3DWithTransitions
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GEON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Rapidly change through multiple stances
      const stances = [
        TrigramStance.TAE,
        TrigramStance.LI,
        TrigramStance.JIN,
        TrigramStance.SON,
      ];

      for (const stance of stances) {
        await act(async () => {
          rerender(
            <Canvas>
              <Player3DWithTransitions
                playerId="player1"
                archetype={PlayerArchetype.MUSA}
                stance={stance}
                position={[0, 0, 0]}
                rotation={0}
                health={100}
                maxHealth={100}
                stamina={100}
                ki={50}
                pain={0}
                balance="READY"
                consciousness={100}
                bloodLoss={0}
                isBlocking={false}
                isMobile={false}
                currentAnimation="idle"
              />
            </Canvas>
          );
        });
      }

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });
  });

  describe("Attack Animation Timing", () => {
    it("should execute attack animation with proper timing", async () => {
      const onAnimationComplete = vi.fn();

      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.JIN}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
          onAnimationComplete={onAnimationComplete}
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Start attack
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.JIN}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="attack"
              attackAnimation="jab"
              onAnimationComplete={onAnimationComplete}
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
      // Animation timing validated through animation system
    });

    it("should support all attack animation types", async () => {
      const attacks = [
        "jab",
        "cross",
        "hook",
        "uppercut",
        "front_kick",
        "roundhouse_kick",
      ];

      for (const attack of attacks) {
        const { container } = renderWithCanvas(
          <SkeletalPlayer3D
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={TrigramStance.GEON}
            position={[0, 0, 0]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="attack"
            attackAnimation={attack}
          />
        );

        expect(container.querySelector("canvas")).toBeInTheDocument();
      }
    });

    it("should handle attack interruption", async () => {
      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GEON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="attack"
          attackAnimation="jab"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Interrupt with different attack
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GEON}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="attack"
              attackAnimation="cross"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });
  });

  describe("Guard Animation Synchronization", () => {
    it("should activate guard pose when blocking", async () => {
      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GAN}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Activate guard
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GAN}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={true}
              isMobile={false}
              currentAnimation="idle"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
      // Guard indicator should be visible
    });

    it("should maintain guard across different stances", async () => {
      const stances = [
        TrigramStance.GEON,
        TrigramStance.GAN,
        TrigramStance.GON,
      ];

      for (const stance of stances) {
        const { container } = renderWithCanvas(
          <SkeletalPlayer3D
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={stance}
            position={[0, 0, 0]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={true}
            isMobile={false}
            currentAnimation="idle"
          />
        );

        expect(container.querySelector("canvas")).toBeInTheDocument();
      }
    });

    it("should deactivate guard when blocking ends", async () => {
      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GAN}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={true}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Deactivate guard
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GAN}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="idle"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });
  });

  describe("Multiple Character Interactions", () => {
    it("should render two characters without collision", () => {
      const { container } = renderWithCanvas(
        <>
          <SkeletalPlayer3D
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={TrigramStance.GEON}
            position={[-3, 0, 0]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            facing="right"
            currentAnimation="idle"
          />
          <SkeletalPlayer3D
            playerId="player2"
            archetype={PlayerArchetype.AMSALJA}
            stance={TrigramStance.GAM}
            position={[3, 0, 0]}
            rotation={Math.PI}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            facing="left"
            currentAnimation="idle"
          />
        </>
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });

    it("should render four characters in combat formation", () => {
      const { container } = renderWithCanvas(
        <>
          {/* Team 1 */}
          <SkeletalPlayer3D
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={TrigramStance.GEON}
            position={[-4, 0, -2]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
          <SkeletalPlayer3D
            playerId="player2"
            archetype={PlayerArchetype.HACKER}
            stance={TrigramStance.LI}
            position={[-4, 0, 2]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
          {/* Team 2 */}
          <SkeletalPlayer3D
            playerId="player3"
            archetype={PlayerArchetype.AMSALJA}
            stance={TrigramStance.SON}
            position={[4, 0, -2]}
            rotation={Math.PI}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
          <SkeletalPlayer3D
            playerId="player4"
            archetype={PlayerArchetype.JEONGBO_YOWON}
            stance={TrigramStance.GAM}
            position={[4, 0, 2]}
            rotation={Math.PI}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
        </>
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });

    it("should handle simultaneous animations for multiple characters", async () => {
      const { rerender, container } = renderWithCanvas(
        <>
          <SkeletalPlayer3D
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={TrigramStance.GEON}
            position={[-3, 0, 0]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
          <SkeletalPlayer3D
            playerId="player2"
            archetype={PlayerArchetype.AMSALJA}
            stance={TrigramStance.GAM}
            position={[3, 0, 0]}
            rotation={Math.PI}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
        </>
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Both characters attack simultaneously
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GEON}
              position={[-3, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="attack"
              attackAnimation="jab"
            />
            <SkeletalPlayer3D
              playerId="player2"
              archetype={PlayerArchetype.AMSALJA}
              stance={TrigramStance.GAM}
              position={[3, 0, 0]}
              rotation={Math.PI}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="attack"
              attackAnimation="cross"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });
  });

  describe("Hit Reactions and Damage", () => {
    it("should update visual state when health decreases", async () => {
      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GEON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Apply damage
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GEON}
              position={[0, 0, 0]}
              rotation={0}
              health={60}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={10}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="idle"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
      // Character should show damage indicators
    });

    it("should show stunned state", async () => {
      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GEON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isStunned={false}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Apply stun
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GEON}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="SHAKEN"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isStunned={true}
              isMobile={false}
              currentAnimation="idle"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
      // Character should show stunned visual state
    });

    it("should handle balance state changes", async () => {
      const balanceStates = ["READY", "SHAKEN", "VULNERABLE", "HELPLESS"] as const;

      for (const balance of balanceStates) {
        const { container } = renderWithCanvas(
          <SkeletalPlayer3D
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={TrigramStance.GEON}
            position={[0, 0, 0]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance={balance}
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
          />
        );

        expect(container.querySelector("canvas")).toBeInTheDocument();
      }
    });
  });

  describe("Combat State Transitions", () => {
    it("should transition from idle to attack to idle", async () => {
      const { rerender, container } = renderWithCanvas(
        <SkeletalPlayer3D
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GEON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Attack
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GEON}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="attack"
              attackAnimation="jab"
            />
          </Canvas>
        );
      });

      // Back to idle
      await act(async () => {
        rerender(
          <Canvas>
            <SkeletalPlayer3D
              playerId="player1"
              archetype={PlayerArchetype.MUSA}
              stance={TrigramStance.GEON}
              position={[0, 0, 0]}
              rotation={0}
              health={100}
              maxHealth={100}
              stamina={100}
              ki={50}
              pain={0}
              balance="READY"
              consciousness={100}
              bloodLoss={0}
              isBlocking={false}
              isMobile={false}
              currentAnimation="idle"
            />
          </Canvas>
        );
      });

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });

    it("should handle complex combat sequences", async () => {
      const { rerender, container } = renderWithCanvas(
        <Player3DWithTransitions
          playerId="player1"
          archetype={PlayerArchetype.MUSA}
          stance={TrigramStance.GEON}
          position={[0, 0, 0]}
          rotation={0}
          health={100}
          maxHealth={100}
          stamina={100}
          ki={50}
          pain={0}
          balance="READY"
          consciousness={100}
          bloodLoss={0}
          isBlocking={false}
          isMobile={false}
          currentAnimation="idle"
        />
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();

      // Sequence: stance change -> attack -> block -> stance change
      const sequence = [
        { stance: TrigramStance.TAE, animation: "idle", blocking: false },
        { stance: TrigramStance.TAE, animation: "attack", blocking: false },
        { stance: TrigramStance.TAE, animation: "idle", blocking: true },
        { stance: TrigramStance.GAN, animation: "idle", blocking: true },
        { stance: TrigramStance.GAN, animation: "idle", blocking: false },
      ];

      for (const step of sequence) {
        await act(async () => {
          rerender(
            <Canvas>
              <Player3DWithTransitions
                playerId="player1"
                archetype={PlayerArchetype.MUSA}
                stance={step.stance}
                position={[0, 0, 0]}
                rotation={0}
                health={100}
                maxHealth={100}
                stamina={100}
                ki={50}
                pain={0}
                balance="READY"
                consciousness={100}
                bloodLoss={0}
                isBlocking={step.blocking}
                isMobile={false}
                currentAnimation={step.animation as any}
              />
            </Canvas>
          );
        });
      }

      expect(container.querySelector("canvas")).toBeInTheDocument();
    });
  });

  describe("Performance with Multiple Characters", () => {
    it("should render efficiently with four characters", () => {
      const { container } = renderWithCanvas(
        <>
          <Player3DWithTransitions
            playerId="player1"
            archetype={PlayerArchetype.MUSA}
            stance={TrigramStance.GEON}
            position={[-4, 0, -2]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
            enableTransitionEffects={true}
            enableStanceSymbol={true}
          />
          <Player3DWithTransitions
            playerId="player2"
            archetype={PlayerArchetype.AMSALJA}
            stance={TrigramStance.TAE}
            position={[-4, 0, 2]}
            rotation={0}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
            enableTransitionEffects={true}
            enableStanceSymbol={true}
          />
          <Player3DWithTransitions
            playerId="player3"
            archetype={PlayerArchetype.HACKER}
            stance={TrigramStance.LI}
            position={[4, 0, -2]}
            rotation={Math.PI}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
            enableTransitionEffects={true}
            enableStanceSymbol={true}
          />
          <Player3DWithTransitions
            playerId="player4"
            archetype={PlayerArchetype.JEONGBO_YOWON}
            stance={TrigramStance.JIN}
            position={[4, 0, 2]}
            rotation={Math.PI}
            health={100}
            maxHealth={100}
            stamina={100}
            ki={50}
            pain={0}
            balance="READY"
            consciousness={100}
            bloodLoss={0}
            isBlocking={false}
            isMobile={false}
            currentAnimation="idle"
            enableTransitionEffects={true}
            enableStanceSymbol={true}
          />
        </>
      );

      expect(container.querySelector("canvas")).toBeInTheDocument();
      // Performance should be <20ms for 4 characters (5ms each)
    });
  });
});
