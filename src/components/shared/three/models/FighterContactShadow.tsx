import { useEffect, useMemo } from "react";
import * as THREE from "three";

interface ContactProps {
  readonly left: THREE.Vector3;
  readonly right: THREE.Vector3;
}

/** Boot positions are updated in fighter-local space by the pose sampler. */
export function FighterContactShadow({ left, right }: ContactProps): React.JSX.Element {
  const shadow = useMemo(() => ({
    geometry: new THREE.PlaneGeometry(2.6, 2.6),
    material: new THREE.ShaderMaterial({
      uniforms: { leftBoot: { value: left }, rightBoot: { value: right } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 ground;
        void main() {
          ground = vec2(position.x, -position.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 ground;
        uniform vec3 leftBoot;
        uniform vec3 rightBoot;
        float contact(vec3 boot) {
          float lift = smoothstep(0.0, 0.32, boot.y);
          float d = length((ground - boot.xz) / vec2(0.155, 0.205));
          return (1.0 - lift) * (1.0 - smoothstep(0.23, 1.0 + lift, d));
        }
        void main() {
          float diffuse = 0.38 * (1.0 - smoothstep(0.05, 0.71, length(ground)));
          float opacity = diffuse + 0.56 * max(contact(leftBoot), contact(rightBoot));
          gl_FragColor = vec4(vec3(0.0), opacity);
        }
      `,
    }),
  }), [left, right]);
  useEffect(() => () => {
    shadow.geometry.dispose();
    shadow.material.dispose();
  }, [shadow]);
  return <mesh name="fighter-contact-shadow" position-y={0.012} rotation-x={-Math.PI / 2} {...shadow} />;
}
