/**
 * Post-processing shared by every screen that shows the arena.
 *
 * Only for the desktop tier: mobile WebGL is more stable without it.
 *
 * @korean 경기장후처리효과
 */

import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import React from "react";

export const ArenaPostProcessing: React.FC = () => (
  <EffectComposer multisampling={4}>
    <Bloom
      luminanceThreshold={0.8}
      luminanceSmoothing={0.3}
      mipmapBlur
      intensity={0.7}
      radius={0.6}
    />
    <Noise opacity={0.03} />
    <Vignette eskil={false} offset={0.2} darkness={0.55} />
  </EffectComposer>
);
