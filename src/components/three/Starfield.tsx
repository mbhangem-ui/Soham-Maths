"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { glowTexture } from "@/lib/textures";

function seeded(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function buildStars(count: number, seed: number) {
  const rand = seeded(seed);
  const cream: number[] = [];
  const lilac: number[] = [];
  for (let i = 0; i < count; i++) {
    const r = 55 + rand() * 85;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi) * 0.7;
    const z = r * Math.sin(phi) * Math.sin(theta);
    if (rand() > 0.78) lilac.push(x, y, z);
    else cream.push(x, y, z);
  }
  return {
    cream: new Float32Array(cream),
    lilac: new Float32Array(lilac),
  };
}

export function Starfield() {
  const group = useRef<THREE.Group>(null);
  const { cream, lilac } = useMemo(() => buildStars(2200, 42), []);
  const glow = useMemo(() => glowTexture("#ffffff"), []);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.004;
  });

  return (
    <group ref={group}>
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[cream, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.3}
          sizeAttenuation
          color="#f5efe2"
          transparent
          opacity={0.8}
          depthWrite={false}
          fog={false}
        />
      </points>
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[lilac, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.42}
          sizeAttenuation
          color="#c8b4ff"
          transparent
          opacity={0.55}
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* Faint nebulae */}
      <sprite position={[-58, 20, -82]} scale={[95, 72, 1]}>
        <spriteMaterial
          map={glow}
          color="#6e4fc8"
          transparent
          opacity={0.17}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite position={[62, -14, -70]} scale={[80, 60, 1]}>
        <spriteMaterial
          map={glow}
          color="#d8466e"
          transparent
          opacity={0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <sprite position={[10, 34, -96]} scale={[120, 80, 1]}>
        <spriteMaterial
          map={glow}
          color="#9c7be0"
          transparent
          opacity={0.12}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}
