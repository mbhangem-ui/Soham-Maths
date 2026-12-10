"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useActivePlanet } from "@/lib/store";
import { planetTextures } from "@/lib/textures";
import type { PlanetConfig } from "@/lib/types";

// Axial tilts are the real ones where applicable (degrees).
const AXIAL_TILT: Record<string, number> = {
  earth: 23.4,
  jupiter: 3.1,
  saturn: 26.7,
  mars: 25.2,
  fictional: 12,
};

const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const atmosphereFragment = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  uniform vec3 uColor;
  uniform float uIntensity;
  void main() {
    float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 3.0);
    gl_FragColor = vec4(uColor, fresnel * uIntensity);
  }
`;

function Atmosphere({ radius, color }: { radius: number; color: string }) {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 1.6 },
    }),
    [color],
  );
  return (
    <mesh>
      <sphereGeometry args={[radius, 64, 64]} />
      <shaderMaterial
        transparent
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={atmosphereVertex}
        fragmentShader={atmosphereFragment}
      />
    </mesh>
  );
}

const ringVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ringFragment = /* glsl */ `
  varying vec2 vPos;
  uniform float uInner;
  uniform float uOuter;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  float hash(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }
  void main() {
    float r = length(vPos);
    float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
    float bands = 0.5 + 0.5 * sin(t * 140.0) * sin(t * 37.0 + 1.7);
    float fine = hash(floor(t * 260.0));
    float cassini = smoothstep(0.40, 0.44, t) * (1.0 - smoothstep(0.47, 0.51, t));
    float inner = smoothstep(0.0, 0.04, t);
    float outer = 1.0 - smoothstep(0.88, 1.0, t);
    float alpha = (0.10 + bands * 0.4 + fine * 0.14) * inner * outer * (1.0 - cassini * 0.92);
    vec3 col = mix(uColorA, uColorB, bands * 0.7 + fine * 0.3);
    gl_FragColor = vec4(col, alpha);
  }
`;

function Rings({ planet }: { planet: PlanetConfig }) {
  const uniforms = useMemo(
    () => ({
      uInner: { value: planet.radius * 1.42 },
      uOuter: { value: planet.radius * 2.5 },
      uColorA: { value: new THREE.Color(planet.accent) },
      uColorB: { value: new THREE.Color("#8a7058") },
    }),
    [planet.radius, planet.accent],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry
        args={[planet.radius * 1.42, planet.radius * 2.5, 256, 1]}
      />
      <shaderMaterial
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={ringVertex}
        fragmentShader={ringFragment}
      />
    </mesh>
  );
}

export function Planet() {
  const planet = useActivePlanet();
  const sphere = useRef<THREE.Mesh>(null);
  const clouds = useRef<THREE.Mesh>(null);

  const textures = useMemo(
    () => (planet ? planetTextures(planet) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [planet?.texture, planet?.color, planet?.accent],
  );

  const tilt = planet
    ? ((AXIAL_TILT[planet.texture] ?? 10) * Math.PI) / 180
    : 0;

  useFrame((_, delta) => {
    if (sphere.current) sphere.current.rotation.y += delta * 0.035;
    if (clouds.current) clouds.current.rotation.y += delta * 0.052;
  });

  if (!planet || !textures) return null;

  return (
    <group>
      <group rotation={[0, 0, tilt]}>
        <mesh ref={sphere}>
          <sphereGeometry args={[planet.radius, 96, 96]} />
          <meshStandardMaterial
            map={textures.map}
            bumpMap={textures.bumpMap}
            bumpScale={0.055}
            roughnessMap={textures.roughnessMap}
            roughness={textures.roughnessMap ? 1 : 0.78}
            metalness={0.04}
            emissive={planet.color}
            emissiveIntensity={0.025}
          />
        </mesh>

        {textures.clouds && (
          <mesh ref={clouds} scale={1.014}>
            <sphereGeometry args={[planet.radius, 64, 64]} />
            <meshStandardMaterial
              map={textures.clouds}
              transparent
              opacity={0.85}
              depthWrite={false}
              roughness={1}
              metalness={0}
            />
          </mesh>
        )}

        {/* Equatorial measurement line */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[planet.radius * 1.26, planet.radius * 1.263, 160]}
          />
          <meshBasicMaterial
            color="#f5efe2"
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Polar axis */}
        <mesh>
          <cylinderGeometry
            args={[0.005, 0.005, planet.radius * 3.6, 4]}
          />
          <meshBasicMaterial
            color="#f5efe2"
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>

        {planet.ring && <Rings planet={planet} />}
      </group>

      <Atmosphere radius={planet.radius * 1.09} color={planet.accent} />

      <pointLight
        color={planet.accent}
        intensity={5}
        distance={24}
        decay={2}
      />
    </group>
  );
}
