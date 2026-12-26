/**
 * Three.js Object Pool for Animation Performance
 * 
 * Specialized object pooling for frequently created Three.js objects
 * to reduce garbage collection pressure during animation updates.
 * 
 * Target: Reduce ~1,344 object allocations per frame to near-zero.
 * 
 * @module utils/threeObjectPool
 * @category Performance
 * @korean Three.js객체풀
 */

import * as THREE from "three";

/**
 * Pool for THREE.Euler objects used in bone rotations
 * 
 * Reduces GC pressure from creating new Euler objects every frame.
 * Prewarmed with 200 objects (2 characters × 28 bones × 3.5 keyframes avg)
 * 
 * @korean 오일러풀
 */
class EulerPool {
  private pool: THREE.Euler[] = [];
  private readonly maxSize: number;

  constructor(maxSize = 500) {
    this.maxSize = maxSize;
  }

  /**
   * Acquire an Euler object from the pool
   * @returns Pooled or new Euler object (reset to 0,0,0)
   */
  acquire(): THREE.Euler {
    const euler = this.pool.pop();
    if (euler) {
      euler.set(0, 0, 0);
      return euler;
    }
    return new THREE.Euler(0, 0, 0);
  }

  /**
   * Return an Euler object to the pool
   * @param euler - Euler object to return
   */
  release(euler: THREE.Euler): void {
    if (this.pool.length < this.maxSize) {
      this.pool.push(euler);
    }
  }

  /**
   * Pre-populate pool with objects
   * @param count - Number of objects to create
   */
  prewarm(count: number): void {
    const toCreate = Math.min(count, this.maxSize - this.pool.length);
    for (let i = 0; i < toCreate; i++) {
      this.pool.push(new THREE.Euler(0, 0, 0));
    }
  }

  /**
   * Get current pool size
   */
  get size(): number {
    return this.pool.length;
  }

  /**
   * Clear all pooled objects
   */
  clear(): void {
    this.pool = [];
  }
}

/**
 * Pool for THREE.Vector3 objects used in bone positions
 * 
 * Reduces GC pressure from creating new Vector3 objects every frame.
 * Prewarmed with 200 objects (2 characters × 28 bones × 3.5 keyframes avg)
 * 
 * @korean 벡터3풀
 */
class Vector3Pool {
  private pool: THREE.Vector3[] = [];
  private readonly maxSize: number;

  constructor(maxSize = 500) {
    this.maxSize = maxSize;
  }

  /**
   * Acquire a Vector3 object from the pool
   * @returns Pooled or new Vector3 object (reset to 0,0,0)
   */
  acquire(): THREE.Vector3 {
    const vector = this.pool.pop();
    if (vector) {
      vector.set(0, 0, 0);
      return vector;
    }
    return new THREE.Vector3(0, 0, 0);
  }

  /**
   * Return a Vector3 object to the pool
   * @param vector - Vector3 object to return
   */
  release(vector: THREE.Vector3): void {
    if (this.pool.length < this.maxSize) {
      this.pool.push(vector);
    }
  }

  /**
   * Pre-populate pool with objects
   * @param count - Number of objects to create
   */
  prewarm(count: number): void {
    const toCreate = Math.min(count, this.maxSize - this.pool.length);
    for (let i = 0; i < toCreate; i++) {
      this.pool.push(new THREE.Vector3(0, 0, 0));
    }
  }

  /**
   * Get current pool size
   */
  get size(): number {
    return this.pool.length;
  }

  /**
   * Clear all pooled objects
   */
  clear(): void {
    this.pool = [];
  }
}

/**
 * Pool for THREE.Matrix4 objects used in bone transformations
 * 
 * Reduces GC pressure from creating new Matrix4 objects during calculations.
 * Prewarmed with 100 objects (2 characters × 28 bones × 2 temp matrices)
 * 
 * @korean 행렬4풀
 */
class Matrix4Pool {
  private pool: THREE.Matrix4[] = [];
  private readonly maxSize: number;

  constructor(maxSize = 200) {
    this.maxSize = maxSize;
  }

  /**
   * Acquire a Matrix4 object from the pool
   * @returns Pooled or new Matrix4 object (reset to identity)
   */
  acquire(): THREE.Matrix4 {
    const matrix = this.pool.pop();
    if (matrix) {
      matrix.identity();
      return matrix;
    }
    return new THREE.Matrix4();
  }

  /**
   * Return a Matrix4 object to the pool
   * @param matrix - Matrix4 object to return
   */
  release(matrix: THREE.Matrix4): void {
    if (this.pool.length < this.maxSize) {
      this.pool.push(matrix);
    }
  }

  /**
   * Pre-populate pool with objects
   * @param count - Number of objects to create
   */
  prewarm(count: number): void {
    const toCreate = Math.min(count, this.maxSize - this.pool.length);
    for (let i = 0; i < toCreate; i++) {
      this.pool.push(new THREE.Matrix4());
    }
  }

  /**
   * Get current pool size
   */
  get size(): number {
    return this.pool.length;
  }

  /**
   * Clear all pooled objects
   */
  clear(): void {
    this.pool = [];
  }
}

/**
 * Pool for THREE.Quaternion objects used in rotations
 * 
 * Reduces GC pressure from quaternion operations.
 * Prewarmed with 100 objects (2 characters × 28 bones × 2 temp quaternions)
 * 
 * @korean 쿼터니언풀
 */
class QuaternionPool {
  private pool: THREE.Quaternion[] = [];
  private readonly maxSize: number;

  constructor(maxSize = 200) {
    this.maxSize = maxSize;
  }

  /**
   * Acquire a Quaternion object from the pool
   * @returns Pooled or new Quaternion object (reset to identity)
   */
  acquire(): THREE.Quaternion {
    const quat = this.pool.pop();
    if (quat) {
      quat.set(0, 0, 0, 1);
      return quat;
    }
    return new THREE.Quaternion(0, 0, 0, 1);
  }

  /**
   * Return a Quaternion object to the pool
   * @param quat - Quaternion object to return
   */
  release(quat: THREE.Quaternion): void {
    if (this.pool.length < this.maxSize) {
      this.pool.push(quat);
    }
  }

  /**
   * Pre-populate pool with objects
   * @param count - Number of objects to create
   */
  prewarm(count: number): void {
    const toCreate = Math.min(count, this.maxSize - this.pool.length);
    for (let i = 0; i < toCreate; i++) {
      this.pool.push(new THREE.Quaternion(0, 0, 0, 1));
    }
  }

  /**
   * Get current pool size
   */
  get size(): number {
    return this.pool.length;
  }

  /**
   * Clear all pooled objects
   */
  clear(): void {
    this.pool = [];
  }
}

/**
 * Pool for THREE.Color objects used in material and particle effects
 * 
 * Reduces GC pressure from creating new Color objects for visual effects,
 * particle systems, and dynamic material updates.
 * Prewarmed with 50 objects for typical combat scenarios.
 * 
 * @korean 색상풀
 */
class ColorPool {
  private pool: THREE.Color[] = [];
  private readonly maxSize: number;

  constructor(maxSize = 100) {
    this.maxSize = maxSize;
  }

  /**
   * Acquire a Color object from the pool
   * @returns Pooled or new Color object (reset to white)
   */
  acquire(): THREE.Color {
    const color = this.pool.pop();
    if (color) {
      color.set(0xffffff);
      return color;
    }
    return new THREE.Color(0xffffff);
  }

  /**
   * Return a Color object to the pool
   * @param color - Color object to return
   */
  release(color: THREE.Color): void {
    if (this.pool.length < this.maxSize) {
      this.pool.push(color);
    }
  }

  /**
   * Pre-populate pool with objects
   * @param count - Number of objects to create
   */
  prewarm(count: number): void {
    const toCreate = Math.min(count, this.maxSize - this.pool.length);
    for (let i = 0; i < toCreate; i++) {
      this.pool.push(new THREE.Color(0xffffff));
    }
  }

  /**
   * Get current pool size
   */
  get size(): number {
    return this.pool.length;
  }

  /**
   * Clear all pooled objects
   */
  clear(): void {
    this.pool = [];
  }
}

/**
 * Global Three.js object pools
 * 
 * Singleton pools for animation system to reduce GC pressure.
 * Prewarmed during app initialization for optimal performance.
 * 
 * @example
 * ```typescript
 * // Acquire temporary Euler for calculation
 * const tempEuler = ThreeObjectPools.euler.acquire();
 * tempEuler.set(x, y, z);
 * // ... use tempEuler ...
 * ThreeObjectPools.euler.release(tempEuler);
 * 
 * // Acquire temporary Color for particle effect
 * const tempColor = ThreeObjectPools.color.acquire();
 * tempColor.set(0xff0000);
 * // ... use tempColor ...
 * ThreeObjectPools.color.release(tempColor);
 * 
 * // Prewarm pools on app start
 * ThreeObjectPools.prewarmAll();
 * ```
 * 
 * @korean Three.js객체풀들
 */
export const ThreeObjectPools = {
  /** Euler rotation pool */
  euler: new EulerPool(500),
  
  /** Vector3 position pool */
  vector3: new Vector3Pool(500),
  
  /** Matrix4 transformation pool */
  matrix4: new Matrix4Pool(200),
  
  /** Quaternion rotation pool */
  quaternion: new QuaternionPool(200),

  /** Color pool for materials and effects */
  color: new ColorPool(100),

  /**
   * Pre-populate all pools with recommended sizes
   * 
   * Call this during app initialization for optimal performance.
   * Recommended sizes based on 2 characters with 28 bones each plus effects:
   * - Euler: 200 objects (rotations)
   * - Vector3: 200 objects (positions, velocities)
   * - Matrix4: 100 objects (transformations)
   * - Quaternion: 100 objects (rotations)
   * - Color: 50 objects (particle effects, materials)
   */
  prewarmAll(): void {
    this.euler.prewarm(200);
    this.vector3.prewarm(200);
    this.matrix4.prewarm(100);
    this.quaternion.prewarm(100);
    this.color.prewarm(50);
  },

  /**
   * Get current status of all pools
   * @returns Pool status for monitoring
   */
  getStatus(): {
    euler: number;
    vector3: number;
    matrix4: number;
    quaternion: number;
    color: number;
  } {
    return {
      euler: this.euler.size,
      vector3: this.vector3.size,
      matrix4: this.matrix4.size,
      quaternion: this.quaternion.size,
      color: this.color.size,
    };
  },

  /**
   * Clear all pools (useful for testing)
   */
  clearAll(): void {
    this.euler.clear();
    this.vector3.clear();
    this.matrix4.clear();
    this.quaternion.clear();
    this.color.clear();
  },
} as const;

