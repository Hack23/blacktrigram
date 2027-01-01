/**
 * KoreanSignage3D - neon Hangul signs mounted on the arena structures.
 *
 * Each sign is a single textured quad. The texture is drawn locally with the
 * UI fonts (see `rooftop/neonSignTexture`), so no font is fetched at runtime.
 *
 * @korean 한글네온간판
 */

import { useFrame } from "@react-three/fiber";
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createNeonSignTexture, getNeonFlicker } from "./rooftop/neonSignTexture";
import type { SignSpec } from "./rooftop/rooftopLayout";

export interface KoreanSignage3DProps {
  readonly signs: readonly SignSpec[];
  /** Let damaged tubes flicker. Disable for reduced motion */
  readonly animated?: boolean;
}

const NeonSign3D: React.FC<{ readonly sign: SignSpec; readonly animated: boolean }> = ({
  sign,
  animated,
}) => {
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const texture = useMemo(() => createNeonSignTexture(sign), [sign]);
  useEffect(() => () => texture.dispose(), [texture]);

  const flickers = animated && sign.flicker === true;
  useFrame(({ clock }) => {
    const material = materialRef.current;
    if (!material) return;
    if (flickers) {
      material.color.setScalar(getNeonFlicker(clock.elapsedTime));
    } else if (material.color.getHex() !== 0xffffff) {
      // Do not leave a dim tube behind when reduced motion is enabled.
      material.color.setScalar(1);
    }
  });

  return (
    <mesh name={`neon-sign-${sign.id}`} position={sign.position as [number, number, number]}>
      <planeGeometry args={[sign.width, sign.height]} />
      <meshBasicMaterial ref={materialRef} map={texture} toneMapped={false} />
    </mesh>
  );
};

export const KoreanSignage3D: React.FC<KoreanSignage3DProps> = ({ signs, animated = true }) => (
  <group name="korean-signage">
    {signs.map((sign) => <NeonSign3D key={sign.id} sign={sign} animated={animated} />)}
  </group>
);

export default KoreanSignage3D;
