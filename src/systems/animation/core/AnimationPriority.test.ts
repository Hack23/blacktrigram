/**
 * Unit tests for AnimationPriority system
 *
 * Tests animation priority comparison, interrupt logic, conflict resolution,
 * animation queue, and interruptibility windows.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  AnimationQueue,
  canInterrupt,
  type AnimationRequest,
} from "./AnimationPriority";
import { AnimationPriority, AnimationState } from "./types";

describe("AnimationPriority", () => {

  describe("canInterrupt", () => {
    it("should allow same priority animations to transition", () => {
      expect(canInterrupt(AnimationState.WALK, AnimationState.WALK, true)).toBe(
        true,
      );
      expect(
        canInterrupt(AnimationState.WALK, AnimationState.WALK, false),
      ).toBe(true);
    });

    it("should allow higher priority to interrupt interruptible animations", () => {
      expect(
        canInterrupt(AnimationState.ATTACK, AnimationState.HIT, true),
      ).toBe(true);
      expect(
        canInterrupt(AnimationState.DEFEND, AnimationState.ATTACK, true),
      ).toBe(true);
      expect(canInterrupt(AnimationState.IDLE, AnimationState.WALK, true)).toBe(
        true,
      );
    });

    it("should not allow lower priority to interrupt interruptible animations", () => {
      expect(
        canInterrupt(AnimationState.HIT, AnimationState.ATTACK, true),
      ).toBe(false);
      expect(
        canInterrupt(AnimationState.ATTACK, AnimationState.DEFEND, true),
      ).toBe(false);
      expect(canInterrupt(AnimationState.WALK, AnimationState.IDLE, true)).toBe(
        false,
      );
    });

    it("should not allow lower priority to interrupt non-interruptible animations", () => {
      expect(
        canInterrupt(AnimationState.HIT, AnimationState.ATTACK, false),
      ).toBe(false);
      expect(
        canInterrupt(AnimationState.ATTACK, AnimationState.WALK, false),
      ).toBe(false);
    });

    it("should allow higher priority to interrupt non-interruptible animations", () => {
      expect(
        canInterrupt(AnimationState.ATTACK, AnimationState.HIT, false),
      ).toBe(true);
      expect(
        canInterrupt(AnimationState.DEFEND, AnimationState.HIT, false),
      ).toBe(true);
      expect(
        canInterrupt(AnimationState.STANCE_CHANGE, AnimationState.KO, false),
      ).toBe(true);
    });

    it("should handle KO animation (highest priority)", () => {
      expect(canInterrupt(AnimationState.ATTACK, AnimationState.KO, true)).toBe(
        true,
      );
      expect(canInterrupt(AnimationState.HIT, AnimationState.KO, true)).toBe(
        true,
      );
      expect(canInterrupt(AnimationState.KO, AnimationState.IDLE, true)).toBe(
        false,
      );
      expect(canInterrupt(AnimationState.KO, AnimationState.HIT, true)).toBe(
        false,
      );
    });
  });

  // ===== Korean Terminology Tests =====

  // ===== Conflict Resolution Tests =====

  // ===== Animation Queue Tests =====

  describe("AnimationQueue", () => {
    let queue: AnimationQueue;

    beforeEach(() => {
      queue = new AnimationQueue(3, "timestamp");
    });

    it("should enqueue and dequeue requests correctly", () => {
      const req: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      };

      expect(queue.enqueue(req)).toBe(true);
      expect(queue.size()).toBe(1);

      const dequeued = queue.dequeue();
      expect(dequeued).toEqual(req);
      expect(queue.isEmpty()).toBe(true);
    });

    it("should maintain priority order", () => {
      const lowPriority: AnimationRequest = {
        state: AnimationState.WALK,
        timestamp: 1000,
        priority: AnimationPriority.WALK,
      };
      const mediumPriority: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1001,
        priority: AnimationPriority.ATTACK,
      };
      const highPriority: AnimationRequest = {
        state: AnimationState.HIT,
        timestamp: 1002,
        priority: AnimationPriority.HIT,
      };

      queue.enqueue(lowPriority);
      queue.enqueue(highPriority);
      queue.enqueue(mediumPriority);

      // Should dequeue in priority order: HIT > ATTACK > WALK
      expect(queue.dequeue()?.state).toBe(AnimationState.HIT);
      expect(queue.dequeue()?.state).toBe(AnimationState.ATTACK);
      expect(queue.dequeue()?.state).toBe(AnimationState.WALK);
    });

    it("should respect max queue size", () => {
      const req1: AnimationRequest = {
        state: AnimationState.WALK,
        timestamp: 1000,
        priority: AnimationPriority.WALK, // Priority 1
      };
      const req2: AnimationRequest = {
        state: AnimationState.RUN,
        timestamp: 1001,
        priority: AnimationPriority.RUN, // Priority 2
      };
      const req3: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1002,
        priority: AnimationPriority.ATTACK, // Priority 5
      };
      const req4LowerPriority: AnimationRequest = {
        state: AnimationState.IDLE,
        timestamp: 1003,
        priority: AnimationPriority.IDLE, // Priority 0 - lowest priority
      };

      expect(queue.enqueue(req1)).toBe(true);
      expect(queue.enqueue(req2)).toBe(true);
      expect(queue.enqueue(req3)).toBe(true);
      expect(queue.isFull()).toBe(true);

      // Fourth enqueue should fail (priority 0 is lower than lowest existing priority 1)
      expect(queue.enqueue(req4LowerPriority)).toBe(false);
      expect(queue.size()).toBe(3);
    });

    it("should replace lower priority when full", () => {
      const lowPriority: AnimationRequest = {
        state: AnimationState.WALK,
        timestamp: 1000,
        priority: AnimationPriority.WALK,
      };
      const mediumPriority: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1001,
        priority: AnimationPriority.ATTACK,
      };
      const highPriority: AnimationRequest = {
        state: AnimationState.HIT,
        timestamp: 1002,
        priority: AnimationPriority.HIT,
      };
      const veryHighPriority: AnimationRequest = {
        state: AnimationState.KO,
        timestamp: 1003,
        priority: AnimationPriority.KO,
      };

      queue.enqueue(lowPriority);
      queue.enqueue(mediumPriority);
      queue.enqueue(highPriority);

      // Queue is full, but KO has higher priority than WALK
      expect(queue.enqueue(veryHighPriority)).toBe(true);
      expect(queue.size()).toBe(3);

      // WALK should have been replaced
      const states = queue.getAll().map((r) => r.state);
      expect(states).not.toContain(AnimationState.WALK);
      expect(states).toContain(AnimationState.KO);
    });

    it("should handle equal priority with conflict resolution", () => {
      const req1: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      };
      const req2: AnimationRequest = {
        state: AnimationState.STEP_FORWARD,
        timestamp: 1001,
        priority: AnimationPriority.ATTACK,
      };

      queue.enqueue(req1);
      queue.enqueue(req2);

      // With timestamp strategy, earlier request (req1) should be dequeued first
      const dequeued = queue.dequeue();
      expect(dequeued?.state).toBe(AnimationState.ATTACK);
    });

    it("should peek without removing", () => {
      const req: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      };

      queue.enqueue(req);

      expect(queue.peek()).toEqual(req);
      expect(queue.size()).toBe(1); // Still in queue
    });

    it("should clear all requests", () => {
      queue.enqueue({
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      });
      queue.enqueue({
        state: AnimationState.DEFEND,
        timestamp: 1001,
        priority: AnimationPriority.DEFEND,
      });

      expect(queue.size()).toBe(2);

      queue.clear();

      expect(queue.isEmpty()).toBe(true);
      expect(queue.size()).toBe(0);
    });

    it("should return null when dequeuing empty queue", () => {
      expect(queue.dequeue()).toBeNull();
    });

    it("should return null when peeking empty queue", () => {
      expect(queue.peek()).toBeNull();
    });

    it("should support different conflict resolution strategies", () => {
      const timestampQueue = new AnimationQueue(3, "timestamp");
      const requestedQueue = new AnimationQueue(3, "requested");

      const req1: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      };
      const req2: AnimationRequest = {
        state: AnimationState.STEP_FORWARD,
        timestamp: 1001,
        priority: AnimationPriority.ATTACK,
      };

      timestampQueue.enqueue(req1);
      timestampQueue.enqueue(req2);

      requestedQueue.enqueue(req1);
      requestedQueue.enqueue(req2);

      // Timestamp queue: earlier request wins
      expect(timestampQueue.dequeue()?.state).toBe(AnimationState.ATTACK);

      // Requested queue: later request wins
      expect(requestedQueue.dequeue()?.state).toBe(AnimationState.STEP_FORWARD);
    });

    it("should correctly report full/empty states", () => {
      expect(queue.isEmpty()).toBe(true);
      expect(queue.isFull()).toBe(false);

      queue.enqueue({
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      });

      expect(queue.isEmpty()).toBe(false);
      expect(queue.isFull()).toBe(false);

      queue.enqueue({
        state: AnimationState.DEFEND,
        timestamp: 1001,
        priority: AnimationPriority.DEFEND,
      });
      queue.enqueue({
        state: AnimationState.HIT,
        timestamp: 1002,
        priority: AnimationPriority.HIT,
      });

      expect(queue.isFull()).toBe(true);

      queue.clear();

      expect(queue.isEmpty()).toBe(true);
    });

    it("should provide read-only access to all requests", () => {
      const req1: AnimationRequest = {
        state: AnimationState.ATTACK,
        timestamp: 1000,
        priority: AnimationPriority.ATTACK,
      };
      const req2: AnimationRequest = {
        state: AnimationState.DEFEND,
        timestamp: 1001,
        priority: AnimationPriority.DEFEND,
      };

      queue.enqueue(req1);
      queue.enqueue(req2);

      const all = queue.getAll();
      expect(all.length).toBe(2);

      // Modifying returned array shouldn't affect queue
      // @ts-expect-error - Testing immutability
      all.push({
        state: AnimationState.HIT,
        timestamp: 1002,
        priority: AnimationPriority.HIT,
      });

      expect(queue.size()).toBe(2);
    });
  });

  // ===== Interruptibility Window Tests =====

});

describe("AnimationQueue conflict strategies (forced/state_order/current)", () => {
  const req = (
    state: AnimationState,
    timestamp: number,
    forced?: boolean,
  ): AnimationRequest => ({
    state,
    timestamp,
    priority: AnimationPriority.ATTACK,
    ...(forced === undefined ? {} : { forced }),
  });

  it("lets a forced request win over an earlier non-forced request", () => {
    const q = new AnimationQueue(3, "timestamp");
    q.enqueue(req(AnimationState.ATTACK, 1000));
    q.enqueue(req(AnimationState.DEFEND, 1001, true));
    expect(q.dequeue()?.state).toBe(AnimationState.DEFEND);
  });

  it("keeps a forced incumbent over a later non-forced request", () => {
    const q = new AnimationQueue(3, "timestamp");
    q.enqueue(req(AnimationState.ATTACK, 1000, true));
    q.enqueue(req(AnimationState.DEFEND, 1001));
    expect(q.dequeue()?.state).toBe(AnimationState.ATTACK);
  });

  it("resolves equal-priority conflicts by state order under state_order", () => {
    const q = new AnimationQueue(3, "state_order");
    // STEP_FORWARD was requested first (and would win by timestamp), but
    // "attack" sorts before "step_forward", so the state_order strategy
    // selects ATTACK.
    q.enqueue(req(AnimationState.STEP_FORWARD, 1000));
    q.enqueue(req(AnimationState.ATTACK, 1001));
    expect(q.dequeue()?.state).toBe(AnimationState.ATTACK);
  });

  it("always keeps the incumbent under the current strategy, ignoring timestamps", () => {
    const q = new AnimationQueue(3, "current");
    // Incumbent has the LATER timestamp; timestamp strategy would pick the
    // earlier one enqueued second, current strategy must keep the first.
    q.enqueue(req(AnimationState.DEFEND, 2000));
    q.enqueue(req(AnimationState.ATTACK, 1000));
    expect(q.dequeue()?.state).toBe(AnimationState.DEFEND);
  });
});

describe("AnimationQueue unknown conflict strategy falls back to timestamp", () => {
  it("resolves equal-priority conflicts by timestamp for an unrecognized strategy", () => {
    const q = new AnimationQueue(3, "bogus_strategy" as never);
    const early: AnimationRequest = {
      state: AnimationState.DEFEND,
      timestamp: 1000,
      priority: AnimationPriority.ATTACK,
    };
    const late: AnimationRequest = {
      state: AnimationState.ATTACK,
      timestamp: 2000,
      priority: AnimationPriority.ATTACK,
    };
    q.enqueue(late);
    q.enqueue(early);
    // Default branch = timestamp strategy: the earlier request wins even
    // though it was enqueued second.
    expect(q.dequeue()?.state).toBe(AnimationState.DEFEND);
  });
});
