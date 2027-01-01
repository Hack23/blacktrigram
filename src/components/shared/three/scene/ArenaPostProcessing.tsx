/**
 * Post-processing shared by every screen that shows the arena.
 *
 * Only for the desktop tier: mobile WebGL is more stable without it.
 *
 * @korean 경기장후처리효과
 */

import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import React from "react";
import { usePrefersReducedMotion } from "../../../../hooks/usePrefersReducedMotion";

export const ArenaPostProcessing: React.FC = () => {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <EffectComposer multisampling={4}>
      <Bloom
        luminanceThreshold={0.72}
        luminanceSmoothing={0.3}
        mipmapBlur
        intensity={0.82}
        radius={0.65}
      />
      <ChromaticAberration
        offset={[0.0006, 0.0006]}
        radialModulation={false}
        modulationOffset={0}
      />
      {/* The grain shader uses frame time; all remaining effects are static. */}
      {!reducedMotion && <Noise opacity={0.025} />}
      <Vignette eskil={false} offset={0.2} darkness={0.5} />
    </EffectComposer>
  );
};
