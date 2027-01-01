/**
 * GPU rain: buffers and shader for `AtmosphericParticles3D`.
 *
 * @module components/shared/three/scene/rooftop
 * @korean 빗줄기형상
 */

import * as THREE from "three";

/** Height of the rain volume in meters; drops wrap around at the floor. */
export const RAIN_HEIGHT = 9;
const STREAK_LENGTH = 0.32;

/** Deterministic, evenly spread value in [0, 1) (R3 low-discrepancy sequence). */
function sequence(index: number, axis: 0 | 1 | 2): number {
  const step = [0.8191725134, 0.6710436067, 0.5497004779][axis];
  return (0.5 + index * step) % 1;
}

/** Two vertices per streak: the lower tip and the faded upper end. */
export function createRainGeometry(count: number, spread: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 6);
  const tails = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = (sequence(i, 0) - 0.5) * spread;
    const y = sequence(i, 1) * RAIN_HEIGHT;
    const z = (sequence(i, 2) - 0.5) * spread;
    positions.set([x, y, z, x, y, z], i * 6);
    tails[i * 2 + 1] = 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("tail", new THREE.BufferAttribute(tails, 1));
  return geometry;
}

/** Release both GPU objects owned by a rain system in one place. */
export function disposeRainResources(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
): void {
  geometry.dispose();
  material.dispose();
}

export function createRainMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uFall: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float tail;
      uniform float uFall;
      varying float vAlpha;
      void main() {
        vec3 drop = position;
        drop.y = mod(position.y - uFall, ${RAIN_HEIGHT.toFixed(1)});
        drop += vec3(0.05, ${STREAK_LENGTH.toFixed(2)}, 0.0) * tail;
        vec4 view = modelViewMatrix * vec4(drop, 1.0);
        // Hide streaks that would cross the lens or a fighter in close-up.
        vAlpha = (1.0 - tail) * smoothstep(1.5, 4.0, -view.z);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(vec3(0.62, 0.86, 0.92) * vAlpha * 0.32, 1.0);
      }
    `,
  });
}
