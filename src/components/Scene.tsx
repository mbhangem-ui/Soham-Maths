"use client";

import { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { Planet } from "./three/Planet";
import { MoonSystem } from "./three/MoonSystem";
import { Reference } from "./three/Reference";
import { Pulses } from "./three/Pulses";
import { Starfield } from "./three/Starfield";
import { SimulationRunner } from "./three/SimulationRunner";
import { CameraRig } from "./three/CameraRig";
import { Effects } from "./three/Effects";

function MeasurementRings() {
  const rings = useMemo(() => {
    const result: { radius: number; points: [number, number, number][] }[] = [];
    for (const radius of [4, 6, 8, 10]) {
      const points: [number, number, number][] = [];
      for (let i = 0; i <= 128; i++) {
        const angle = (i / 128) * Math.PI * 2;
        points.push([
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius,
        ]);
      }
      result.push({ radius, points });
    }
    return result;
  }, []);

  return (
    <group>
      {rings.map((ring) => (
        <Line
          key={ring.radius}
          points={ring.points}
          color="#f5efe2"
          lineWidth={1}
          transparent
          opacity={0.05}
        />
      ))}
      <Line
        points={[
          [-11, 0, 0],
          [11, 0, 0],
        ]}
        color="#f5efe2"
        lineWidth={1}
        transparent
        opacity={0.08}
      />
      <Line
        points={[
          [0, 0, -11],
          [0, 0, 11],
        ]}
        color="#f5efe2"
        lineWidth={1}
        transparent
        opacity={0.08}
      />
    </group>
  );
}

export function Scene() {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 7, 16], fov: 42, near: 0.1, far: 400 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
    >
      <color attach="background" args={["#050308"]} />
      <fog attach="fog" args={["#050308", 46, 120]} />
      <ambientLight intensity={0.22} />
      <directionalLight
        position={[12, 9, 8]}
        intensity={3.2}
        color="#fff2df"
      />
      <pointLight position={[-12, -5, -9]} intensity={2.4} color="#6e4fc8" />
      <pointLight position={[4, 6, -12]} intensity={1.1} color="#d8466e" />

      <SimulationRunner />
      <Planet />
      <MoonSystem />
      <Reference />
      <Pulses />
      <Starfield />
      <MeasurementRings />
      <CameraRig />

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.6}
        zoomSpeed={0.7}
        panSpeed={0.6}
        minDistance={4}
        maxDistance={48}
        maxPolarAngle={Math.PI * 0.94}
      />

      <Effects />
    </Canvas>
  );
}
