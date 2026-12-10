"use client";

// Expanding ring pulses at the reference point whenever a crossing fires.

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useAppStore } from "@/lib/store";

const POOL = 6;
const LIFE = 1.4;

interface Pulse {
  start: number;
  position: THREE.Vector3;
  color: string;
}

export function Pulses() {
  const latest = useAppStore((s) => s.events[0]);
  const planets = useAppStore((s) => s.planets);
  const { camera } = useThree();
  const slots = useRef<(Pulse | undefined)[]>(Array(POOL).fill(undefined));
  const nextSlot = useRef(0);
  const seen = useRef("");
  const groups = useRef<(THREE.Group | null)[]>(Array(POOL).fill(null));
  const materials = useRef<(THREE.MeshBasicMaterial | null)[]>(
    Array(POOL).fill(null),
  );

  useEffect(() => {
    if (!latest || latest.id === seen.current) return;
    seen.current = latest.id;
    let position = new THREE.Vector3();
    for (const planet of planets) {
      const moon = planet.moons.find((m) => m.id === latest.moonId);
      if (moon) {
        position = new THREE.Vector3(...moon.reference.position);
        break;
      }
    }
    const slot = nextSlot.current % POOL;
    nextSlot.current += 1;
    slots.current[slot] = {
      start: performance.now(),
      position,
      color: latest.color,
    };
  }, [latest, planets]);

  useFrame(() => {
    const now = performance.now();
    for (let i = 0; i < POOL; i++) {
      const group = groups.current[i];
      const material = materials.current[i];
      const pulse = slots.current[i];
      if (!group || !material) continue;
      if (!pulse) {
        group.visible = false;
        continue;
      }
      const age = (now - pulse.start) / 1000;
      if (age > LIFE) {
        group.visible = false;
        slots.current[i] = undefined;
        continue;
      }
      group.visible = true;
      group.position.copy(pulse.position);
      group.quaternion.copy(camera.quaternion);
      const scale = 0.7 + age * 5.2;
      group.scale.setScalar(scale);
      material.color.set(pulse.color);
      material.opacity = 0.55 * (1 - age / LIFE);
    }
  });

  return (
    <>
      {Array.from({ length: POOL }).map((_, index) => (
        <group
          key={index}
          ref={(element) => {
            groups.current[index] = element;
          }}
          visible={false}
        >
          <mesh>
            <ringGeometry args={[0.94, 1, 64]} />
            <meshBasicMaterial
              ref={(material) => {
                materials.current[index] = material;
              }}
              color="#ffffff"
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}
