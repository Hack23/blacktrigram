import { beforeEach, describe, expect, it, vi } from "vitest";
import { AudioElementPool } from "./AudioPool";

// Note: Audio mock is provided by src/test/setup.ts (MockHTMLAudioElement)
// Tests should use the global mock instead of redefining locally

describe("AudioElementPool", () => {
  let audioPool: AudioElementPool;

  beforeEach(() => {
    audioPool = new AudioElementPool();
    vi.clearAllMocks();
  });

  describe("pool creation", () => {
    it("should create pool for audio asset", () => {
      const pool = audioPool.createPool("test_sound", "/test.mp3");

      expect(pool).toBeDefined();
      expect(audioPool.hasPool("test_sound")).toBe(true);
    });

    it("should return existing pool if already created", () => {
      const pool1 = audioPool.createPool("test_sound", "/test.mp3");
      const pool2 = audioPool.createPool("test_sound", "/test.mp3");

      expect(pool1).toBe(pool2);
    });

    it("should create pool with custom config", () => {
      const pool = audioPool.createPool("test_sound", "/test.mp3", {
        initialSize: 10,
        maxSize: 50,
        autoExpand: false,
      });

      const stats = pool.getStatistics();
      expect(stats.available).toBe(10);
    });

    it("should use default config when not provided", () => {
      const pool = audioPool.createPool("test_sound", "/test.mp3");

      const stats = pool.getStatistics();
      expect(stats.available).toBe(5); // Default initialSize
    });
  });

  describe("audio acquisition and release", () => {
    it("should acquire audio element from pool", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      const audio = audioPool.acquire("test_sound");

      expect(audio).not.toBeNull();
      // Check that audio is an instance of the global Audio constructor (from setup.ts)
      expect(audio).toBeInstanceOf(globalThis.Audio);
    });

    it("should release audio element back to pool", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      const audio = audioPool.acquire("test_sound");

      expect(audio).not.toBeNull();

      if (audio) {
        audioPool.release("test_sound", audio);

        const pool = audioPool.getPool("test_sound");
        const stats = pool?.getStatistics();
        expect(stats?.inUse).toBe(0);
      }
    });

    it("should reset audio element on release", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      const audio = audioPool.acquire("test_sound");

      if (audio) {
        audio.currentTime = 5.0;
        audioPool.release("test_sound", audio);

        expect(audio.pause).toHaveBeenCalled();
        expect(audio.currentTime).toBe(0);
      }
    });

    it("should warn when acquiring from non-existent pool", () => {
      const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const audio = audioPool.acquire("nonexistent");

      expect(audio).toBeNull();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        "No pool exists for asset: nonexistent"
      );

      consoleWarnSpy.mockRestore();
    });

    it("should warn when releasing to non-existent pool", () => {
      const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      // Use the global Audio constructor from setup.ts
      const audio = new (globalThis.Audio as any)();
      audioPool.release("nonexistent", audio as any);

      expect(consoleWarnSpy).toHaveBeenCalledWith(
        "No pool exists for asset: nonexistent"
      );

      consoleWarnSpy.mockRestore();
    });
  });

  describe("pool management", () => {
    it("should get pool for asset", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      const pool = audioPool.getPool("test_sound");

      expect(pool).toBeDefined();
    });

    it("should return undefined for non-existent pool", () => {
      const pool = audioPool.getPool("nonexistent");

      expect(pool).toBeUndefined();
    });

    it("should remove pool", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      expect(audioPool.hasPool("test_sound")).toBe(true);

      const removed = audioPool.removePool("test_sound");

      expect(removed).toBe(true);
      expect(audioPool.hasPool("test_sound")).toBe(false);
    });

    it("should return false when removing non-existent pool", () => {
      const removed = audioPool.removePool("nonexistent");

      expect(removed).toBe(false);
    });

    it("should clear all pools", () => {
      audioPool.createPool("sound1", "/sound1.mp3");
      audioPool.createPool("sound2", "/sound2.mp3");
      audioPool.createPool("sound3", "/sound3.mp3");

      expect(audioPool.getPoolCount()).toBe(3);

      audioPool.clearAll();

      expect(audioPool.getPoolCount()).toBe(0);
    });

    it("should release all audio in all pools", () => {
      audioPool.createPool("sound1", "/sound1.mp3");
      audioPool.createPool("sound2", "/sound2.mp3");

      audioPool.acquire("sound1");
      audioPool.acquire("sound1");
      audioPool.acquire("sound2");

      audioPool.releaseAll();

      const stats1 = audioPool.getPoolStatistics("sound1");
      const stats2 = audioPool.getPoolStatistics("sound2");

      expect(stats1?.inUse).toBe(0);
      expect(stats2?.inUse).toBe(0);
    });
  });

  describe("statistics", () => {
    it("should get statistics for specific pool", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      audioPool.acquire("test_sound");
      audioPool.acquire("test_sound");

      const stats = audioPool.getPoolStatistics("test_sound");

      expect(stats).toBeDefined();
      expect(stats?.inUse).toBe(2);
      expect(stats?.available).toBe(3); // 5 initial - 2 acquired
    });

    it("should return undefined for non-existent pool statistics", () => {
      const stats = audioPool.getPoolStatistics("nonexistent");

      expect(stats).toBeUndefined();
    });

    it("should get statistics for all pools", () => {
      audioPool.createPool("sound1", "/sound1.mp3");
      audioPool.createPool("sound2", "/sound2.mp3");

      audioPool.acquire("sound1");
      audioPool.acquire("sound2");

      const allStats = audioPool.getAllStatistics();

      expect(allStats.size).toBe(2);
      expect(allStats.has("sound1")).toBe(true);
      expect(allStats.has("sound2")).toBe(true);
    });
  });

  describe("pool existence checks", () => {
    it("should check if pool exists", () => {
      expect(audioPool.hasPool("test_sound")).toBe(false);

      audioPool.createPool("test_sound", "/test.mp3");

      expect(audioPool.hasPool("test_sound")).toBe(true);
    });

    it("should get pool count", () => {
      expect(audioPool.getPoolCount()).toBe(0);

      audioPool.createPool("sound1", "/sound1.mp3");
      audioPool.createPool("sound2", "/sound2.mp3");

      expect(audioPool.getPoolCount()).toBe(2);
    });
  });

  describe("audio element properties", () => {
    it("should create audio elements with correct src", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      const audio = audioPool.acquire("test_sound");

      expect(audio).not.toBeNull();
      expect(audio?.src).toBe("/test.mp3");
      expect(audio?.preload).toBe("auto");
    });

    it("should preload audio elements", () => {
      audioPool.createPool("test_sound", "/test.mp3");
      const audio = audioPool.acquire("test_sound");

      expect(audio?.load).toHaveBeenCalled();
    });
  });

  describe("multiple acquisitions", () => {
    it("should handle multiple acquisitions from same pool", () => {
      audioPool.createPool("test_sound", "/test.mp3", { initialSize: 10 });

      const audios: HTMLAudioElement[] = [];
      for (let i = 0; i < 5; i++) {
        const audio = audioPool.acquire("test_sound");
        if (audio) audios.push(audio);
      }

      expect(audios).toHaveLength(5);

      const stats = audioPool.getPoolStatistics("test_sound");
      expect(stats?.inUse).toBe(5);
      expect(stats?.available).toBe(5); // 10 initial - 5 acquired
    });

    it("should handle pool expansion", () => {
      audioPool.createPool("test_sound", "/test.mp3", {
        initialSize: 2,
        maxSize: 10,
        autoExpand: true,
      });

      // Acquire more than initial size
      const audio1 = audioPool.acquire("test_sound");
      const audio2 = audioPool.acquire("test_sound");
      const audio3 = audioPool.acquire("test_sound");

      expect(audio1).not.toBeNull();
      expect(audio2).not.toBeNull();
      expect(audio3).not.toBeNull();

      const stats = audioPool.getPoolStatistics("test_sound");
      expect(stats?.total).toBe(3);
    });
  });
});
