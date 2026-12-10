// Deterministic orbital simulation + exact crossing detection.
// The moon follows a coiled (toroidal-helix) orbit around the planet:
//   r(theta) = R + A cos(2 theta)
//   y(theta) = A sin(2 theta) + P sin(theta / 2) + helix offset
// The path is then tilted by the orbital inclination and helix orientation.
// Crossing times are refined with bisection on the analytic position, so the
// events are mathematically accurate rather than frame-approximate.

import type { MoonConfig, PlanetConfig, Vec3Tuple } from "./types";

export type V3 = [number, number, number];

export interface MoonFrameState {
  id: string;
  theta: number;
  position: V3;
  marker: V3;
  axisDir: V3;
  normal: V3;
  crossings: number;
}

export interface RawCrossing {
  moonId: string;
  simTime: number;
  interval: number;
  detector: "plane" | "point";
  position: V3;
}

interface MoonMotionState {
  theta: number;
  prevPlaneDist: number | null;
  pointInside: boolean;
  lastEventTime: number;
  crossings: number;
  refSignature: string;
}

const TWO_PI = Math.PI * 2;

export function normalize(v: V3): V3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function dot(a: V3, b: V3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function distance(a: V3, b: V3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Rotate a vector by inclination around X, then orientation around Z. */
function tilt(p: V3, inclinationRad: number, orientationRad: number): V3 {
  const ci = Math.cos(inclinationRad);
  const si = Math.sin(inclinationRad);
  const x1 = p[0];
  const y1 = p[1] * ci - p[2] * si;
  const z1 = p[1] * si + p[2] * ci;
  const co = Math.cos(orientationRad);
  const so = Math.sin(orientationRad);
  return [x1 * co - y1 * so, x1 * so + y1 * co, z1];
}

function refSignature(moon: MoonConfig): string {
  const r = moon.reference;
  return [
    r.position.join(","),
    r.normal.join(","),
    r.radius,
    r.usePlane ? 1 : 0,
    r.usePoint ? 1 : 0,
    moon.axis,
    moon.markerOffset,
  ].join("|");
}

function localPosition(
  moon: MoonConfig,
  theta: number,
  inclinationRad: number,
  orientationRad: number,
): V3 {
  const coil = moon.helixAmp;
  const radius = moon.radius + coil * Math.cos(2 * theta);
  const x = radius * Math.cos(theta);
  const z = radius * Math.sin(theta);
  const y =
    coil * Math.sin(2 * theta) + moon.helixPitch * Math.sin(theta / 2);
  return tilt([x, y + moon.helixPitch * 0.5, z], inclinationRad, orientationRad);
}

function axisVector(
  axis: MoonConfig["axis"],
  position: V3,
  normal: V3,
  direction: 1 | -1,
): V3 {
  if (axis === "normal") return normal;
  if (axis === "vertical") return [0, 1, 0];
  const radial = normalize(position);
  if (axis === "radial") return radial;
  // tangent
  return normalize(cross(normal, radial)).map((c) => c * direction) as V3;
}

function markerAt(
  moon: MoonConfig,
  theta: number,
  inclinationRad: number,
  orientationRad: number,
): { marker: V3; position: V3; axisDir: V3; normal: V3 } {
  const position = localPosition(moon, theta, inclinationRad, orientationRad);
  const normal = tilt([0, 1, 0], inclinationRad, orientationRad);
  const axisDir = axisVector(moon.axis, position, normal, moon.direction);
  const marker: V3 = [
    position[0] + axisDir[0] * moon.markerOffset,
    position[1] + axisDir[1] * moon.markerOffset,
    position[2] + axisDir[2] * moon.markerOffset,
  ];
  return { marker, position, axisDir, normal };
}

function bisect(
  f: (s: number) => number,
  a: number,
  b: number,
  fa: number,
): number {
  let lo = a;
  let hi = b;
  let flo = fa;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (fm === 0) return mid;
    if (flo * fm < 0) {
      hi = mid;
    } else {
      lo = mid;
      flo = fm;
    }
  }
  return (lo + hi) / 2;
}

export class SimulationEngine {
  time = 0;
  planetId = "";
  speed = 1;
  private motions = new Map<string, MoonMotionState>();
  frames = new Map<string, MoonFrameState>();

  reset(): void {
    this.time = 0;
    this.motions.clear();
    this.frames.clear();
  }

  setPlanet(planet: PlanetConfig): void {
    if (planet.id !== this.planetId) {
      this.planetId = planet.id;
      this.time = 0;
      this.motions.clear();
      this.frames.clear();
    }
    // Drop states for removed moons.
    for (const id of Array.from(this.motions.keys())) {
      if (!planet.moons.some((m) => m.id === id)) {
        this.motions.delete(id);
        this.frames.delete(id);
      }
    }
  }

  /** Advance the simulation and return every exact crossing in this step. */
  step(
    dtReal: number,
    planet: PlanetConfig,
    speed: number,
  ): { events: RawCrossing[]; time: number } {
    this.setPlanet(planet);
    this.speed = speed;
    const dt = Math.min(Math.max(dtReal, 0), 0.05) * speed;
    this.time += dt;
    const events: RawCrossing[] = [];

    for (const moon of planet.moons) {
      const inclination = (moon.inclination * Math.PI) / 180;
      const orientation = (moon.helixOrientation * Math.PI) / 180;
      const omega = (TWO_PI / Math.max(moon.period, 0.2)) * moon.direction;

      let motion = this.motions.get(moon.id);
      if (!motion) {
        motion = {
          theta: (moon.phase * Math.PI) / 180,
          prevPlaneDist: null,
          pointInside: false,
          lastEventTime: -1,
          crossings: 0,
          refSignature: refSignature(moon),
        };
        this.motions.set(moon.id, motion);
      }
      // Moving the reference / axis invalidates the detector's history.
      const sig = refSignature(moon);
      if (sig !== motion.refSignature) {
        motion.refSignature = sig;
        motion.prevPlaneDist = null;
        motion.pointInside = false;
      }

      const theta0 = motion.theta;
      const dTheta = omega * dt;
      const ref = moon.reference;
      const planePoint: V3 = ref.position;
      const planeNormal = normalize(ref.normal);

      const markerAtS = (s: number) => {
        const t = theta0 + (dTheta * s) / dt;
        return markerAt(moon, t, inclination, orientation);
      };

      const planeDist = (s: number) => {
        const m = markerAtS(s);
        return dot(
          [
            m.marker[0] - planePoint[0],
            m.marker[1] - planePoint[1],
            m.marker[2] - planePoint[2],
          ],
          planeNormal,
        );
      };

      const pointGap = (s: number) => {
        const m = markerAtS(s);
        return distance(m.marker, planePoint) - ref.radius;
      };

      if (dt > 0) {
        // --- Plane crossing -------------------------------------------------
        if (ref.usePlane) {
          const d0 = planeDist(0);
          const d1 = planeDist(dt);
          if (motion.prevPlaneDist === null) {
            motion.prevPlaneDist = d0;
          }
          const prev = motion.prevPlaneDist;
          if (prev * d1 < 0) {
            const s = bisect(planeDist, 0, dt, prev);
            const simTime = this.time - dt + s;
            events.push(
              this.makeEvent(moon, motion, simTime, "plane", markerAtS(s).marker),
            );
          }
          motion.prevPlaneDist = d1;
        } else {
          motion.prevPlaneDist = null;
        }

        // --- Reference point proximity --------------------------------------
        if (ref.usePoint) {
          const g0 = pointGap(0);
          const g1 = pointGap(dt);
          if (!motion.pointInside && g0 > 0 && g1 <= 0) {
            const s = bisect(pointGap, 0, dt, g0);
            const simTime = this.time - dt + s;
            motion.pointInside = true;
            events.push(
              this.makeEvent(moon, motion, simTime, "point", markerAtS(s).marker),
            );
          } else if (g1 > 0) {
            motion.pointInside = false;
          }
        } else {
          motion.pointInside = false;
        }
      }

      motion.theta = theta0 + dTheta;
      const final = markerAt(moon, motion.theta, inclination, orientation);
      this.frames.set(moon.id, {
        id: moon.id,
        theta: motion.theta,
        position: final.position,
        marker: final.marker,
        axisDir: final.axisDir,
        normal: final.normal,
        crossings: motion.crossings,
      });
    }

    // Merge duplicate triggers from the two detectors, and enforce debounce.
    const byMoon = new Map<string, RawCrossing[]>();
    for (const e of events) {
      const list = byMoon.get(e.moonId) ?? [];
      list.push(e);
      byMoon.set(e.moonId, list);
    }
    const merged: RawCrossing[] = [];
    for (const list of byMoon.values()) {
      list.sort((a, b) => a.simTime - b.simTime);
      let last = -Infinity;
      for (const e of list) {
        if (e.simTime - last < 0.12) continue;
        last = e.simTime;
        merged.push(e);
      }
    }
    merged.sort((a, b) => a.simTime - b.simTime);
    return { events: merged, time: this.time };
  }

  private makeEvent(
    moon: MoonConfig,
    motion: MoonMotionState,
    simTime: number,
    detector: "plane" | "point",
    position: V3,
  ): RawCrossing {
    if (simTime - motion.lastEventTime < 0.12) {
      return {
        moonId: moon.id,
        simTime,
        interval: 0,
        detector,
        position,
      };
    }
    const interval =
      motion.lastEventTime < 0
        ? moon.period / 2
        : Math.max(simTime - motion.lastEventTime, 1e-4);
    motion.lastEventTime = simTime;
    motion.crossings += 1;
    return { moonId: moon.id, simTime, interval, detector, position };
  }

  getFrame(id: string): MoonFrameState | undefined {
    return this.frames.get(id);
  }
}

export function positionAt(
  moon: MoonConfig,
  theta: number,
): { position: V3; normal: V3 } {
  const inclination = (moon.inclination * Math.PI) / 180;
  const orientation = (moon.helixOrientation * Math.PI) / 180;
  return {
    position: localPosition(moon, theta, inclination, orientation),
    normal: tilt([0, 1, 0], inclination, orientation),
  };
}

/** Sampled coil for the 3D trajectory line. */
export function sampleOrbit(moon: MoonConfig, samples = 360): V3[] {
  const inclination = (moon.inclination * Math.PI) / 180;
  const orientation = (moon.helixOrientation * Math.PI) / 180;
  const start = (moon.phase * Math.PI) / 180;
  const points: V3[] = [];
  for (let i = 0; i <= samples; i++) {
    const theta = start + (i / samples) * TWO_PI;
    points.push(localPosition(moon, theta, inclination, orientation));
  }
  return points;
}
