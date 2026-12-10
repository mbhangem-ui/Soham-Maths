"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { useSelectedMoon } from "@/lib/store";
import type { MoonConfig } from "@/lib/types";

function ReferenceFor({ moon }: { moon: MoonConfig }) {
  const reference = moon.reference;
  const normal = useMemo(
    () => new THREE.Vector3(...reference.normal).normalize(),
    [reference.normal],
  );
  const quaternion = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        normal,
      ),
    [normal],
  );
  const planeSize = Math.max(3, moon.radius * 0.72);
  const gridLines = useMemo(() => {
    const step = planeSize / 5;
    const lines: [number, number, number][][] = [];
    for (let i = -5; i <= 5; i++) {
      lines.push([
        [i * step, -planeSize, 0],
        [i * step, planeSize, 0],
      ]);
      lines.push([
        [-planeSize, i * step, 0],
        [planeSize, i * step, 0],
      ]);
    }
    return lines;
  }, [planeSize]);

  return (
    <group position={reference.position} quaternion={quaternion}>
      {reference.usePlane && (
        <>
          <mesh>
            <circleGeometry args={[planeSize, 96]} />
            <meshBasicMaterial
              color={moon.color}
              transparent
              opacity={0.035}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[planeSize * 0.995, planeSize, 96]} />
            <meshBasicMaterial
              color={moon.color}
              transparent
              opacity={0.4}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {gridLines.map((points, index) => (
            <Line
              key={index}
              points={points}
              color="#f5efe2"
              lineWidth={1}
              transparent
              opacity={index % 2 === 0 ? 0.06 : 0.04}
            />
          ))}
        </>
      )}

      {/* Reference anchor */}
      <mesh>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial color="#f5efe2" />
      </mesh>

      {reference.usePoint && (
        <mesh>
          <sphereGeometry args={[reference.radius, 28, 28]} />
          <meshBasicMaterial
            color={moon.color}
            wireframe
            transparent
            opacity={0.12}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Crosshair */}
      <Line
        points={[
          [-0.8, 0, 0],
          [0.8, 0, 0],
        ]}
        color="#f5efe2"
        lineWidth={1}
        transparent
        opacity={0.4}
      />
      <Line
        points={[
          [0, -0.8, 0],
          [0, 0.8, 0],
        ]}
        color="#f5efe2"
        lineWidth={1}
        transparent
        opacity={0.4}
      />
      <Line
        points={[
          [0, 0, -0.8],
          [0, 0, 0.8],
        ]}
        color="#f5efe2"
        lineWidth={1}
        transparent
        opacity={0.4}
      />
    </group>
  );
}

export function Reference() {
  const moon = useSelectedMoon();
  if (!moon) return null;
  return <ReferenceFor moon={moon} />;
}
