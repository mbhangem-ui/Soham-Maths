"use client";

// Smoothly flies the camera to the axial / equatorial view presets.
// Any manual orbit input switches the view back to free.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useAppStore } from "@/lib/store";

export function CameraRig() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const { camera } = useThree();
  const controls = useThree((state) => state.controls) as
    | { target: THREE.Vector3; update: () => void; addEventListener: Function; removeEventListener: Function }
    | null;
  const target = useMemo(() => new THREE.Vector3(), []);
  const origin = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const active = useRef(false);

  useEffect(() => {
    if (view === "axial") {
      target.set(0, 17.5, 0.01);
      active.current = true;
    } else if (view === "equatorial") {
      target.set(0, 2.4, 17.5);
      active.current = true;
    } else {
      active.current = false;
    }
  }, [view, target]);

  useEffect(() => {
    if (!controls) return;
    const onStart = () => {
      if (useAppStore.getState().view !== "free") setView("free");
    };
    controls.addEventListener("start", onStart);
    return () => controls.removeEventListener("start", onStart);
  }, [controls, setView]);

  useFrame((_, delta) => {
    if (!active.current) return;
    if (camera.position.distanceTo(target) < 0.04) {
      active.current = false;
      return;
    }
    const t = 1 - Math.exp(-delta * 3.5);
    camera.position.lerp(target, t);
    camera.lookAt(origin);
    if (controls) {
      controls.target.lerp(origin, t);
      controls.update();
    }
  });

  return null;
}
