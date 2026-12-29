/**
 * Tests for KickPhaseApplicator
 *
 * Phases are RIGHT-leg authored in rig-true signs for the T-pose
 * SkeletonRig (legs along -Y at rest): hip flexion is X-negative,
 * knee flexion is X-positive, hip abduction is Z-positive. Left-leg
 * application mirrors (x, -y, -z). These tests pin that convention —
 * the previous suite pinned the inverted signs under which builder
 * kicks extended backward and hyperextended the knee.
 *
 * @module systems/animation/__tests__/KickPhaseApplicator.test
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  applyKickPhaseToConfig,
  getKickPhase,
  getKneePhase,
  type KickPhase,
} from './KickPhaseApplicator';
import { KeyframeConfig } from './KeyframeConfig';
import { BoneName } from '@/types/skeletal';
import { KICK_PHASES, KNEE_PHASES } from './MartialArtsConstants';

describe('KickPhaseApplicator', () => {
  let config: KeyframeConfig;

  beforeEach(() => {
    config = new KeyframeConfig();
  });

  describe('applyKickPhaseToConfig - rig-true signs', () => {
    it('applies chamber with hip flexion (X-) and knee flexion (X+)', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.CHAMBER, { side: 'right' });

      expect(config.rotations.get(BoneName.HIP_R)?.x).toBe(
        KICK_PHASES.CHAMBER.hip[0],
      );
      expect(KICK_PHASES.CHAMBER.hip[0]).toBeLessThan(0); // flexion forward
      expect(config.rotations.get(BoneName.KNEE_R)?.x).toBe(
        KICK_PHASES.CHAMBER.knee[0],
      );
      expect(KICK_PHASES.CHAMBER.knee[0]).toBeGreaterThan(0); // flexion folds heel back
    });

    it('applies extension with near-straight knee', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.EXTENSION, { side: 'right' });

      expect(config.rotations.get(BoneName.HIP_R)?.x).toBe(
        KICK_PHASES.EXTENSION.hip[0],
      );
      expect(KICK_PHASES.EXTENSION.knee[0]).toBeGreaterThan(0);
      expect(KICK_PHASES.EXTENSION.knee[0]).toBeLessThan(0.35);
    });

    it('includes ankle from the phase (no separate opt-in)', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.CHAMBER, { side: 'right' });

      expect(config.rotations.get(BoneName.FOOT_R)?.x).toBe(
        KICK_PHASES.CHAMBER.ankle[0],
      );
    });

    it('includes support knee on the opposite leg', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.CHAMBER, { side: 'right' });

      expect(config.rotations.get(BoneName.KNEE_L)?.x).toBe(
        KICK_PHASES.CHAMBER.supportKnee[0],
      );
    });

    it('never writes limb position offsets (rotation-only)', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.ROUNDHOUSE_EXTENSION, {
        side: 'right',
      });

      expect(config.positions.size).toBe(0);
    });

    it('keeps spine contribution relative (no corkscrew stacking)', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.ROUNDHOUSE_EXTENSION, {
        side: 'right',
      });

      const spine = config.rotations.get(BoneName.SPINE_UPPER);
      expect(spine).toBeDefined();
      expect(Math.abs(spine!.y)).toBeLessThan(0.5);
      // Pelvis carries the turn
      const phase = KICK_PHASES.ROUNDHOUSE_EXTENSION;
      const pelvisY = (phase as KickPhase).pelvisY ?? phase.pelvis[1];
      expect(config.rotations.get(BoneName.PELVIS)?.y).toBe(pelvisY);
      expect(Math.abs(pelvisY)).toBeGreaterThan(1);
    });
  });

  describe('mirroring to the left leg', () => {
    it('mirrors hip Z (abduction) and pelvis Y', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.ROUNDHOUSE_CHAMBER, {
        side: 'left',
      });

      expect(config.rotations.get(BoneName.HIP_L)?.z).toBe(
        -KICK_PHASES.ROUNDHOUSE_CHAMBER.hip[2],
      );
      expect(config.rotations.get(BoneName.HIP_L)?.x).toBe(
        KICK_PHASES.ROUNDHOUSE_CHAMBER.hip[0],
      );
      expect(config.rotations.get(BoneName.PELVIS)?.y).toBe(
        -KICK_PHASES.ROUNDHOUSE_CHAMBER.pelvis[1],
      );
      // Support knee swaps to the right leg
      expect(config.rotations.has(BoneName.KNEE_R)).toBe(true);
    });

    it('defaults to the right leg', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.CHAMBER);

      expect(config.rotations.has(BoneName.HIP_R)).toBe(true);
      expect(config.rotations.has(BoneName.KNEE_R)).toBe(true);
    });
  });

  describe('spin phases', () => {
    it('keeps near-full turns on the pelvis only', () => {
      applyKickPhaseToConfig(config, KICK_PHASES.SPINNING_HEEL_CONTACT, {
        side: 'right',
      });

      const phase = KICK_PHASES.SPINNING_HEEL_CONTACT;
      expect(config.rotations.get(BoneName.PELVIS)?.y).toBe(
        (phase as KickPhase).pelvisY ?? phase.pelvis[1],
      );
      expect(Math.abs(config.rotations.get(BoneName.SPINE_UPPER)?.y ?? 0)).toBeLessThan(0.2);
    });
  });

  describe('knee phases', () => {
    it('drives the knee point with hip flexion past horizontal', () => {
      applyKickPhaseToConfig(config, KNEE_PHASES.DRIVE, { side: 'right' });

      const hipX = config.rotations.get(BoneName.HIP_R)?.x ?? 0;
      const kneeX = config.rotations.get(BoneName.KNEE_R)?.x ?? 0;
      expect(hipX).toBeLessThanOrEqual(-1.7); // thigh speared up-forward
      expect(kneeX).toBeGreaterThan(1.2); // shin folded under — knee leads
    });

    it('getKneePhase returns the named phase', () => {
      expect(getKneePhase('DRIVE')).toBe(KNEE_PHASES.DRIVE);
    });
  });

  describe('helpers', () => {
    it('getKickPhase returns the named phase', () => {
      expect(getKickPhase('CHAMBER')).toBe(KICK_PHASES.CHAMBER);
      expect(getKickPhase('BACK_EXTENSION')).toBe(KICK_PHASES.BACK_EXTENSION);
    });

    it('handles phases without optional properties', () => {
      const minimalPhase = {
        hip: [-1.0, 0, 0] as const,
        knee: [1.5, 0, 0] as const,
      };

      expect(() => {
        applyKickPhaseToConfig(config, minimalPhase, { side: 'right' });
      }).not.toThrow();

      expect(config.rotations.has(BoneName.HIP_R)).toBe(true);
      expect(config.rotations.has(BoneName.PELVIS)).toBe(false);
    });

    it('handles both sides for every phase family', () => {
      for (const phase of Object.values(KICK_PHASES)) {
        for (const side of ['left', 'right'] as const) {
          const cfg = new KeyframeConfig();
          expect(() => applyKickPhaseToConfig(cfg, phase, { side })).not.toThrow();
          expect(cfg.rotations.size).toBeGreaterThan(0);
        }
      }
    });
  });
});
