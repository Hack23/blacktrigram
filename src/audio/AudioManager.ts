import { AudioAssetLoader, LoadOptions } from "./AudioAssetLoader";
import { AudioCache, AudioCacheConfig } from "./AudioCache";
import {
  AudioFPSImpact,
  AudioMemoryStats,
  AudioMonitor,
  AudioPerformanceStats,
  MemoryWarning,
} from "./AudioMonitor";
import { AudioElementPool, PoolStatistics } from "./AudioPool";
import {
  AudioAsset,
  AudioConfig,
  IAudioManager,
  MusicTrackId,
  SoundEffectId,
} from "./types";

// Estimated average size per audio asset in MB (based on typical compressed audio file sizes)
const ESTIMATED_ASSET_SIZE_MB = 0.5;

/**
 * Critical assets that should never be evicted from cache
 * 캐시에서 절대 제거되지 않아야 하는 중요한 자산
 */
const CRITICAL_AUDIO_ASSETS = [
  // Menu sounds - instant playback required
  "menu_hover",
  "menu_select",
  "menu_click",
  "menu_navigate",
  "menu_back",
  // Common combat sounds - instant playback required
  "hit_impact",
  "hit_light",
  "hit_medium",
  "hit_heavy",
  "guard_block",
  "attack_whoosh",
  "attack_light",
  "stance_change",
] as const;

/**
 * Manages audio playback for the Black Trigram combat game.
 *
 * Handles music tracks, sound effects, and Korean martial arts audio
 * including technique sounds, trigram stance audio, and vital point hit
 * feedback. Uses an LRU asset cache, pooled `HTMLAudioElement` instances,
 * and an `AudioMonitor` for performance tracking.
 *
 * @example
 * ```ts
 * const audio = new AudioManager({ masterVolume: 0.8 });
 * await audio.initialize();
 * await audio.playMusic("dojang_theme");
 * await audio.playSFX("hit_medium");
 * ```
 *
 * @korean 오디오관리자
 */
export class AudioManager implements IAudioManager {
  private _masterVolume: number = 1.0;
  private _musicVolume: number = 0.7;
  private _sfxVolume: number = 0.8;
  private _voiceVolume: number = 0.9;
  private _muted: boolean = false;
  private _currentMusicTrack: string | null = null;
  private _fallbackMode: boolean = false;
  private currentMusic: HTMLAudioElement | null = null;
  private soundCache: Map<string, HTMLAudioElement> = new Map();
  private _isInitialized: boolean = false;

  /** Music assets currently being loaded — prevents race conditions on concurrent playMusic calls */
  private loadingMusic: Set<string> = new Set();

  private assetLoader: AudioAssetLoader;
  private audioPool: AudioElementPool;
  private monitor: AudioMonitor;
  private audioCache: AudioCache;
  private frequentSounds: Set<string> = new Set([
    "hit_light",
    "attack_light",
    "stance_change",
  ]);

  constructor(config?: Partial<AudioConfig>) {
    if (config) {
      this._masterVolume = config.masterVolume ?? 1.0;
      this._musicVolume = config.musicVolume ?? 0.7;
      this._sfxVolume = config.sfxVolume ?? 0.8;
      this._voiceVolume = config.voiceVolume ?? 0.9;
    }

    this.assetLoader = new AudioAssetLoader();
    this.audioPool = new AudioElementPool();
    this.monitor = new AudioMonitor();

    // Initialize AudioCache with 30MB limit and critical assets
    // 30MB 제한 및 중요 자산으로 AudioCache 초기화
    const cacheConfig: AudioCacheConfig = {
      maxSizeBytes: 30 * 1024 * 1024, // 30MB default
      criticalAssets: [...CRITICAL_AUDIO_ASSETS],
      debug: typeof process !== "undefined" && process?.env?.NODE_ENV === "development",
    };
    this.audioCache = new AudioCache(cacheConfig);
  }

  /**
   * Helper method to release pooled audio back to the pool after playback
   * @param id - Asset ID
   * @param audio - Audio element to release
   */
  private releasePooledAudio(id: string, audio: HTMLAudioElement): void {
    if (!audio.paused) {
      audio.addEventListener(
        "ended",
        () => {
          this.audioPool.release(id, audio);
        },
        { once: true }
      );
    } else {
      this.audioPool.release(id, audio);
    }
  }

  /** @returns Whether the audio system has been initialized */
  get isInitialized(): boolean {
    return this._isInitialized;
  }

  get fallbackMode(): boolean {
    return this._fallbackMode;
  }

  get currentMusicTrack(): string | null {
    return this._currentMusicTrack;
  }

  get masterVolume(): number {
    return this._masterVolume;
  }

  get sfxVolume(): number {
    return this._sfxVolume;
  }

  get musicVolume(): number {
    return this._musicVolume;
  }

  get voiceVolume(): number {
    return this._voiceVolume;
  }

  get muted(): boolean {
    return this._muted;
  }

  async initialize(config?: AudioConfig): Promise<void> {
    try {
      // Create AudioContext using globalThis for cross-platform compatibility
      const AudioContextClass =
        globalThis.AudioContext ||
        (globalThis as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      new AudioContextClass();
      this._isInitialized = true;
      this._fallbackMode = false;

      if (config) {
        this._masterVolume = config.masterVolume ?? this._masterVolume;
        this._musicVolume = config.musicVolume ?? this._musicVolume;
        this._sfxVolume = config.sfxVolume ?? this._sfxVolume;
        this._voiceVolume = config.voiceVolume ?? this._voiceVolume;
      }

      // Set memory threshold if configured
      if (config?.maxSimultaneousSounds) {
        const estimatedMemoryMB =
          config.maxSimultaneousSounds * ESTIMATED_ASSET_SIZE_MB;
        this.monitor.setMemoryThreshold(estimatedMemoryMB);
      }
    } catch (error) {
      console.warn(
        "AudioContext initialization failed, using fallback mode:",
        error
      );
      this._isInitialized = true;
      this._fallbackMode = true;
    }
  }

  async loadAsset(asset: AudioAsset, options?: LoadOptions): Promise<void> {
    const startTime = performance.now();

    try {
      // Check cache first - instant playback for cached assets
      // 캐시 먼저 확인 - 캐시된 자산의 즉시 재생
      const cachedAsset = this.audioCache.get(asset.id);
      if (cachedAsset) {
        // Asset already loaded in cache, use it
        const cached = this.soundCache.get(asset.id);
        if (cached) {
          return; // Already loaded and cached
        }
      }

      // Use faster timeouts for testing environment
      // Safely check for Node.js environment to avoid runtime errors in browsers
      const isTest =
        typeof process !== "undefined" && process?.env?.NODE_ENV === "test";
      const loadOptions: LoadOptions = {
        timeout: isTest ? 100 : 10000,
        maxRetries: isTest ? 1 : 3,
        retryDelay: isTest ? 10 : 1000,
        ...options,
      };

      // Use AudioAssetLoader with retry and fallback
      const result = await this.assetLoader.loadAsset(asset, loadOptions);

      if (result.success && result.audio) {
        result.audio.volume = asset.volume ?? 1.0;
        this.soundCache.set(asset.id, result.audio);

        // Estimate size for cache management
        // 캐시 관리를 위한 크기 추정
        const estimatedSize = this.estimateAudioSize(asset);

        // Add to LRU cache with size tracking
        // 크기 추적과 함께 LRU 캐시에 추가
        this.audioCache.set(asset.id, asset, estimatedSize);

        // Track performance and memory
        const loadTime = performance.now() - startTime;
        this.monitor.recordLoad(asset.id, loadTime, estimatedSize / (1024 * 1024));

        // Create pool for frequently used sounds
        if (this.frequentSounds.has(asset.id)) {
          this.audioPool.createPool(asset.id, asset.url, {
            initialSize: 3,
            maxSize: 10,
            autoExpand: true,
          });
        }
      } else {
        // Record failure
        const error = result.error ?? new Error("Unknown load error");
        this.monitor.recordLoadFailure(asset.id, error);

        // Still cache the placeholder audio if available
        if (result.audio) {
          this.soundCache.set(asset.id, result.audio);

          // Add to cache even if failed (placeholder)
          const estimatedSize = this.estimateAudioSize(asset);
          this.audioCache.set(asset.id, asset, estimatedSize);
        }
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.warn(`Failed to load audio asset ${asset.id}:`, err);
      this.monitor.recordLoadFailure(asset.id, err);
    }
  }

  /**
   * Estimate audio asset size in bytes
   * 바이트 단위의 오디오 자산 크기 추정
   *
   * @returns Estimated size in bytes
   */
  private estimateAudioSize(_asset: AudioAsset): number {
    // Use ESTIMATED_ASSET_SIZE_MB constant for consistent estimation
    // Conservative estimate: ~0.5MB per audio file (compressed MP3/WebM)
    return ESTIMATED_ASSET_SIZE_MB * 1024 * 1024;
  }

  async playSoundEffect(id: SoundEffectId): Promise<void> {
    if (this._muted) return;

    const playbackStart = performance.now();

    try {
      // Update cache access time for LRU tracking
      // LRU 추적을 위한 캐시 액세스 시간 업데이트
      this.audioCache.get(id);

      // Use pool for frequently played sounds
      if (this.frequentSounds.has(id) && this.audioPool.hasPool(id)) {
        const audio = this.audioPool.acquire(id);
        if (audio) {
          audio.volume = this._sfxVolume * this._masterVolume;
          await audio.play();

          // Release back to pool after playback (non-blocking)
          this.releasePooledAudio(id, audio);

          const latency = performance.now() - playbackStart;
          this.monitor.recordPlaybackLatency(latency);
          return;
        }
      }

      // Fallback to cached audio
      const audio = this.soundCache.get(id);
      if (audio) {
        audio.currentTime = 0;
        audio.volume = this._sfxVolume * this._masterVolume;
        await audio.play();

        const latency = performance.now() - playbackStart;
        this.monitor.recordPlaybackLatency(latency);
      }
    } catch (error) {
      console.warn(`Failed to play sound effect ${id}:`, error);
    }
  }

  /**
   * Alias for {@link playSoundEffect} — preferred for explicit volume control.
   * @param id - Sound effect identifier
   * @param volume - Override volume (defaults to sfxVolume × masterVolume)
   */
  async playSFX(id: SoundEffectId, volume?: number): Promise<void> {
    if (this._muted) return;

    const playbackStart = performance.now();

    try {
      // Update cache access time for LRU tracking
      // LRU 추적을 위한 캐시 액세스 시간 업데이트
      this.audioCache.get(id);

      // Use pool for frequently played sounds
      if (this.frequentSounds.has(id) && this.audioPool.hasPool(id)) {
        const audio = this.audioPool.acquire(id);
        if (audio) {
          audio.volume = (volume ?? this._sfxVolume) * this._masterVolume;
          await audio.play();

          // Release back to pool after playback (non-blocking)
          this.releasePooledAudio(id, audio);

          const latency = performance.now() - playbackStart;
          this.monitor.recordPlaybackLatency(latency);
          return;
        }
      }

      // Fallback to cached audio
      const audio = this.soundCache.get(id);
      if (audio) {
        audio.currentTime = 0;
        audio.volume = (volume ?? this._sfxVolume) * this._masterVolume;
        await audio.play();

        const latency = performance.now() - playbackStart;
        this.monitor.recordPlaybackLatency(latency);
      }
    } catch (error) {
      console.warn(`Failed to play sound effect ${id}:`, error);
    }
  }

  async playMusic(id: MusicTrackId, volume?: number): Promise<void> {
    if (this._muted) return;

    this.stopMusic();

    // Update cache access time for LRU tracking
    // LRU 추적을 위한 캐시 액세스 시간 업데이트
    this.audioCache.get(id);

    let audio = this.soundCache.get(id);
    
    // On-demand loading: If music not in cache, load it first
    // 온디맨드 로딩: 음악이 캐시에 없으면 먼저 로드
    if (!audio) {
      // Check if this music is already being loaded to prevent race conditions
      // JavaScript's single-threaded nature ensures atomic check-and-add operations
      // 레이스 컨디션 방지를 위해 이미 로드 중인지 확인
      // JavaScript의 싱글 스레드 특성으로 원자적 check-and-add 작업 보장
      if (this.loadingMusic.has(id)) {
        if (import.meta.env.DEV) {
          console.log(`[AudioManager] Music "${id}" is already being loaded, waiting...`);
        }
        // Wait for the ongoing load to complete
        // 진행 중인 로드가 완료될 때까지 대기
        await this.waitForMusicLoad(id);
        audio = this.soundCache.get(id);
      } else {
        // Mark as loading before starting the load (atomic operation in single-threaded JS)
        // 로드 시작 전에 로딩 중으로 표시 (싱글 스레드 JS에서 원자적 작업)
        this.loadingMusic.add(id);
        
        if (import.meta.env.DEV) {
          console.log(`[AudioManager] Music "${id}" not in cache, loading on-demand...`);
        }
        
        try {
          const { audioAssetRegistry } = await import("./AudioAssetRegistry");
          const musicAsset = audioAssetRegistry.getMusic(id);
          
          if (musicAsset) {
            try {
              await this.loadAsset(musicAsset);
              audio = this.soundCache.get(id);
              
              if (import.meta.env.DEV && audio) {
                console.log(`[AudioManager] Successfully loaded music "${id}" on-demand`);
              }
            } catch (error) {
              console.warn(`Failed to load music asset ${id} on-demand:`, error);
              return;
            }
          } else {
            console.warn(`Music asset not found in registry: ${id}`);
            return;
          }
        } finally {
          // Always remove from loading set when done
          // 완료 시 항상 로딩 세트에서 제거
          this.loadingMusic.delete(id);
        }
      }
    }

    if (audio) {
      try {
        audio.currentTime = 0;
        audio.volume = (volume ?? this._musicVolume) * this._masterVolume;
        audio.loop = true;
        this.currentMusic = audio;
        this._currentMusicTrack = id;
        await audio.play();
        
        if (import.meta.env.DEV) {
          console.log(`[AudioManager] Playing music: ${id} (volume: ${audio.volume.toFixed(2)})`);
        }
      } catch (error) {
        console.warn(`Failed to play music ${id}:`, error);
      }
    }
  }

  /**
   * Wait for a music asset to finish loading
   * 음악 자산 로드가 완료될 때까지 대기
   * @param id - Music track ID
   * @param maxWaitMs - Maximum time to wait in milliseconds
   */
  private async waitForMusicLoad(id: string, maxWaitMs: number = 5000): Promise<void> {
    const startTime = Date.now();
    const checkInterval = 100; // Check every 100ms
    
    while (this.loadingMusic.has(id)) {
      if (Date.now() - startTime > maxWaitMs) {
        console.warn(`[AudioManager] Timeout waiting for music "${id}" to load`);
        return;
      }
      await new Promise(resolve => setTimeout(resolve, checkInterval));
    }
  }

  stopMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.pause();
      this.currentMusic.currentTime = 0;
      this.currentMusic = null;
      this._currentMusicTrack = null;
    }
  }

  stopAll(): void {
    this.stopMusic();
    this.soundCache.forEach((audio) => {
      if (!audio.paused) {
        audio.pause();
        audio.currentTime = 0;
      }
    });
  }

  setVolume(type: "master" | "sfx" | "music" | "voice", volume: number): void {
    const clampedVolume = Math.max(0, Math.min(1, volume));

    switch (type) {
      case "master":
        this._masterVolume = clampedVolume;
        break;
      case "sfx":
        this._sfxVolume = clampedVolume;
        break;
      case "music":
        this._musicVolume = clampedVolume;
        if (this.currentMusic) {
          this.currentMusic.volume = this._musicVolume * this._masterVolume;
        }
        break;
      case "voice":
        this._voiceVolume = clampedVolume;
        break;
    }
  }

  mute(): void {
    this._muted = true;
    if (this.currentMusic) {
      this.currentMusic.volume = 0;
    }
  }

  unmute(): void {
    this._muted = false;
    if (this.currentMusic) {
      this.currentMusic.volume = this._musicVolume * this._masterVolume;
    }
  }

  async fadeOut(duration: number = 1000): Promise<void> {
    if (!this.currentMusic) return;

    const musicElement = this.currentMusic;
    return new Promise((resolve) => {
      const startVolume = musicElement.volume;
      const fadeStep = startVolume / (duration / 50);

      const fadeInterval = setInterval(() => {
        if (this.currentMusic && this.currentMusic.volume > 0) {
          this.currentMusic.volume = Math.max(
            0,
            this.currentMusic.volume - fadeStep
          );
        } else {
          clearInterval(fadeInterval);
          this.stopMusic();
          resolve();
        }
      }, 50);
    });
  }

  async fadeIn(trackId: MusicTrackId, duration: number = 1000): Promise<void> {
    await this.playMusic(trackId, 0);

    if (!this.currentMusic) return;

    return new Promise((resolve) => {
      const targetVolume = this._musicVolume * this._masterVolume;
      const fadeStep = targetVolume / (duration / 50);

      const fadeInterval = setInterval(() => {
        if (this.currentMusic && this.currentMusic.volume < targetVolume) {
          this.currentMusic.volume = Math.min(
            targetVolume,
            this.currentMusic.volume + fadeStep
          );
        } else {
          clearInterval(fadeInterval);
          resolve();
        }
      }, 50);
    });
  }

  async crossfade(
    fromTrackId: MusicTrackId,
    toTrackId: MusicTrackId,
    duration: number = 1000
  ): Promise<void> {
    const fadeOutPromise = this.fadeOut(duration);
    await fadeOutPromise;
    await this.fadeIn(toTrackId, duration);
    console.log(`Crossfaded from ${fromTrackId} to ${toTrackId}`);
  }

  /** @returns A snapshot of all currently loaded sound elements */
  getLoadedAssets(): ReadonlyMap<string, HTMLAudioElement> {
    return new Map(this.soundCache);
  }

  async playVoice(id: string): Promise<void> {
    return this.playSFX(id, this._voiceVolume);
  }

  async playKoreanTechniqueSound(
    techniqueId: string,
    archetype: string
  ): Promise<void> {
    const soundId = `${archetype}_${techniqueId}`;
    return this.playSoundEffect(soundId);
  }

  async playTrigramStanceSound(stance: string): Promise<void> {
    const soundId = `stance_${stance}`;
    return this.playSoundEffect(soundId);
  }

  async playVitalPointHitSound(severity: string): Promise<void> {
    const soundId = `vital_point_${severity}`;
    return this.playSoundEffect(soundId);
  }

  async playDojiangAmbience(): Promise<void> {
    return this.playMusic("dojang_ambience");
  }

  // Legacy getters for backward compatibility
  getMasterVolume(): number {
    return this._masterVolume;
  }

  getMusicVolume(): number {
    return this._musicVolume;
  }

  getSfxVolume(): number {
    return this._sfxVolume;
  }

  get initialized(): boolean {
    return this._isInitialized;
  }

  /**
   * Batch load multiple assets with progress tracking
   * @param assets - Array of audio assets to load
   * @param options - Optional load configuration (timeout, retries, etc.)
   * @param onProgress - Optional callback for progress updates with loaded and total counts
   * @returns Promise that resolves when all assets are processed
   */
  async batchLoadAssets(
    assets: readonly AudioAsset[],
    options?: LoadOptions,
    onProgress?: (loaded: number, total: number) => void
  ): Promise<void> {
    const results = await this.assetLoader.batchLoad(
      assets,
      options,
      (progress) => {
        onProgress?.(progress.loaded, progress.total);
      }
    );

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      const asset = assets[i];

      if (result.success && result.audio) {
        result.audio.volume = asset.volume ?? 1.0;
        this.soundCache.set(asset.id, result.audio);

        // Create pool for frequently used sounds
        if (this.frequentSounds.has(asset.id)) {
          this.audioPool.createPool(asset.id, asset.url, {
            initialSize: 3,
            maxSize: 10,
            autoExpand: true,
          });
        }
      }
    }
  }

  /**
   * Unload an asset to free memory
   * @param assetId - ID of the asset to unload
   * @returns true if asset was unloaded, false if asset was not found
   */
  unloadAsset(assetId: string): boolean {
    const audio = this.soundCache.get(assetId);
    if (audio) {
      audio.pause();
      audio.src = "";
      this.soundCache.delete(assetId);
    }

    // LRU 캐시에서 제거
    const removedFromCache = this.audioCache.remove(assetId);

    const unloaded = this.assetLoader.unloadAsset(assetId);

    if (this.audioPool.hasPool(assetId)) {
      this.audioPool.removePool(assetId);
    }

    this.monitor.unregisterAsset(assetId);

    return unloaded || audio !== undefined || removedFromCache;
  }

  /**
   * Get cache statistics including LRU cache metrics
   * LRU 캐시 메트릭을 포함한 캐시 통계 가져오기
   *
   * @returns Cache statistics
   */
  getCacheStats(): {
    readonly lruCache: {
      readonly totalSize: number;
      readonly assetCount: number;
      readonly criticalCount: number;
      readonly utilizationPercent: number;
      readonly evictionCount: number;
      readonly hitCount: number;
      readonly missCount: number;
      readonly hitRate: number;
    };
    readonly soundCache: number;
    readonly poolStats: Map<string, PoolStatistics>;
  } {
    return {
      lruCache: this.audioCache.getStats(),
      soundCache: this.soundCache.size,
      poolStats: this.audioPool.getAllStatistics(),
    };
  }

  /**
   * Get memory statistics including total loaded MB, asset count, and warnings
   * @returns Memory statistics object
   */
  getMemoryStats(): AudioMemoryStats {
    return this.monitor.getMemoryStats();
  }

  /**
   * Get performance statistics including load times and playback latency
   * @returns Performance statistics object
   */
  getPerformanceStats(): AudioPerformanceStats {
    return this.monitor.getPerformanceStats();
  }

  /**
   * Get FPS impact analysis showing baseline vs current FPS and detected drops
   * @returns FPS impact analysis object
   */
  getFPSImpact(): AudioFPSImpact {
    return this.monitor.getFPSImpact();
  }

  /**
   * Update FPS measurement for monitoring
   * @param fps - Current frames per second measurement
   */
  updateFPS(fps: number): void {
    this.monitor.updateFPS(fps);
  }

  /**
   * Get comprehensive monitoring report including memory, performance, FPS, and warnings
   * @returns Comprehensive monitoring report object
   */
  getMonitoringReport(): {
    readonly memory: AudioMemoryStats;
    readonly performance: AudioPerformanceStats;
    readonly fps: AudioFPSImpact;
    readonly warnings: readonly MemoryWarning[];
  } {
    return this.monitor.getReport();
  }

  /**
   * Get all memory warnings
   * @returns Array of memory warnings
   */
  getMemoryWarnings(): readonly MemoryWarning[] {
    return this.monitor.getWarnings();
  }

  /**
   * Clear memory warnings
   */
  clearMemoryWarnings(): void {
    this.monitor.clearWarnings();
  }

  /**
   * Get pool statistics for a specific asset or all pools
   * @param assetId - Optional asset ID to get specific pool stats
   * @returns Pool statistics for the specified asset or all pools
   */
  getPoolStatistics(
    assetId?: string
  ): PoolStatistics | Map<string, PoolStatistics> | undefined {
    if (assetId) {
      return this.audioPool.getPoolStatistics(assetId);
    }
    return this.audioPool.getAllStatistics();
  }

  /**
   * Get loader statistics including cached assets and loading state
   * @returns Loader statistics object
   */
  getLoaderStatistics(): {
    readonly cached: number;
    readonly loading: number;
    readonly totalAttempts: number;
  } {
    return this.assetLoader.getStatistics();
  }
}

export default AudioManager;
