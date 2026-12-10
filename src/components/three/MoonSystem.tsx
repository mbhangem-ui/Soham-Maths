"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Line } from "@react-three/drei";
import * as THREE from "three";
import { useActivePlanet, useAppStore } from "@/lib/store";
import { getSimulation } from "@/lib/simulation";
import { sampleOrbit } from "@/lib/orbital";
import { moonTextures } from "@/lib/textures";
import type { MoonConfig } from "@/lib/types";

const UP = new THREE.Vector3(0, 1, 0);

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function Moon({ moon, selected }: { moon: MoonConfig; selected: boolean }) {
  const group = useRef<THREE.Group>(null);
  const axis = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const direction = useRef(new THREE.Vector3());

  const texture = useMemo(
    () => moonTextures(moon.color, (hashString(moon.id) % 90) + 1),
    [moon.color, moon.id],
  );

  const orbitPoints = useMemo(
    () => sampleOrbit(moon, 300).map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    [moon],
  );

  useFrame((_, delta) => {
    const frame = getSimulation().getFrame(moon.id);
    if (!frame || !group.current) return;
    group.current.position.set(
      frame.position[0],
      frame.position[1],
      frame.position[2],
    );
    if (axis.current) {
      direction.current.set(
        frame.axisDir[0],
        frame.axisDir[1],
        frame.axisDir[2],
      );
      axis.current.quaternion.setFromUnitVectors(UP, direction.current);
    }
    if (body.current) body.current.rotation.y += delta * 0.25;
  });

  return (
    <group ref={group}>
      <Line
        points={orbitPoints}
        color={moon.color}
        lineWidth={selected ? 1.6 : 1}
        transparent
        opacity={selected ? 0.6 : 0.22}
        dashed={!selected}
        dashSize={0.18}
        gapSize={0.14}
      />

      <mesh ref={body}>
        <sphereGeometry args={[0.3, 48, 48]} />
        <meshStandardMaterial
          map={texture.map}
          bumpMap={texture.bumpMap}
          bumpScale={0.02}
          roughness={0.92}
          metalness={0.02}
          emissive={moon.color}
          emissiveIntensity={0.16}
        />
      </mesh>

      {/* Axis marker */}
      <group ref={axis}>
        <mesh position={[0, moon.markerOffset / 2, 0]}>
          <cylinderGeometry args={[0.008, 0.008, moon.markerOffset, 4]} />
          <meshBasicMaterial
            color={moon.color}
            transparent
            opacity={0.85}
          />
        </mesh>
        <mesh position={[0, moon.markerOffset, 0]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshBasicMaterial color={moon.color} />
        </mesh>
      </group>

      {selected && (
        <Billboard>
          <mesh>
            <ringGeometry args={[0.44, 0.465, 48]} />
            <meshBasicMaterial
              color={moon.color}
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </Billboard>
      )}
    </group>
  );
}

export function MoonSystem() {
  const planet = useActivePlanet();
  const selectedMoonId = useAppStore((s) => s.selectedMoonId);
  if (!planet) return null;
  return (
    <group>
      {planet.moons.map((moon) => (
        <Moon
          key={moon.id}
          moon={moon}
          selected={moon.id === selectedMoonId}
        />
      ))}
    </group>
  );
}
