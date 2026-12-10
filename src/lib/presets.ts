// Built-in planetary systems. Visual radii / periods are simplified for
// legibility; the real astronomical values are carried alongside and shown
// in the interface.

import {
  DEFAULT_VOICE,
  type InstrumentId,
  type MoonConfig,
  type PlanetConfig,
} from "./types";

interface MoonOptions {
  id: string;
  name: string;
  color: string;
  radius: number;
  period: number;
  inclination?: number;
  phase?: number;
  direction?: 1 | -1;
  helixAmp?: number;
  helixPitch?: number;
  helixOrientation?: number;
  instrument?: InstrumentId;
  gain?: number;
  real?: { periodDays: number; semiMajorAxisKm: number };
}

function moon(o: MoonOptions): MoonConfig {
  return {
    id: o.id,
    name: o.name,
    color: o.color,
    radius: o.radius,
    period: o.period,
    inclination: o.inclination ?? 0,
    phase: o.phase ?? 0,
    direction: o.direction ?? 1,
    helixAmp: o.helixAmp ?? 0,
    helixPitch: o.helixPitch ?? 0,
    helixOrientation: o.helixOrientation ?? 0,
    axis: "radial",
    markerOffset: 0.5,
    reference: {
      position: [0, 0, o.radius + 0.5],
      normal: [1, 0, 0],
      radius: 0.75,
      usePlane: true,
      usePoint: true,
    },
    voice: {
      ...DEFAULT_VOICE,
      instrument: o.instrument ?? "glass",
      gain: o.gain ?? 0.8,
    },
    real: o.real,
  };
}

export const EARTH: PlanetConfig = {
  id: "earth",
  name: "Earth",
  subtitle: "Terrestrial · Sol System",
  radius: 2,
  color: "#3b6ea5",
  accent: "#7bc4a4",
  texture: "earth",
  real: {
    fact: "Luna orbits at 384,400 km with a sidereal period of 27.32 days.",
  },
  moons: [
    moon({
      id: "earth-luna",
      name: "Luna",
      color: "#f5efe2",
      radius: 6.2,
      period: 16,
      inclination: 5.1,
      phase: 20,
      instrument: "glass",
      real: { periodDays: 27.32, semiMajorAxisKm: 384400 },
    }),
  ],
};

export const JUPITER: PlanetConfig = {
  id: "jupiter",
  name: "Jupiter",
  subtitle: "Gas Giant · Sol System",
  radius: 2.4,
  color: "#c9a27a",
  accent: "#e8c49a",
  texture: "jupiter",
  real: {
    fact: "The Galilean moons span 1.77 to 16.69 day periods.",
  },
  moons: [
    moon({
      id: "jupiter-io",
      name: "Io",
      color: "#f0a060",
      radius: 4.2,
      period: 9,
      inclination: 0.04,
      phase: 0,
      instrument: "bell",
      real: { periodDays: 1.769, semiMajorAxisKm: 421700 },
    }),
    moon({
      id: "jupiter-europa",
      name: "Europa",
      color: "#f5efe2",
      radius: 5.6,
      period: 14,
      inclination: 0.47,
      phase: 120,
      instrument: "pluck",
      real: { periodDays: 3.551, semiMajorAxisKm: 671034 },
    }),
    moon({
      id: "jupiter-ganymede",
      name: "Ganymede",
      color: "#9c7be0",
      radius: 7.2,
      period: 21,
      inclination: 0.2,
      phase: 240,
      instrument: "strings",
      helixAmp: 0.12,
      helixPitch: 0.35,
      real: { periodDays: 7.155, semiMajorAxisKm: 1070412 },
    }),
    moon({
      id: "jupiter-callisto",
      name: "Callisto",
      color: "#d8466e",
      radius: 9,
      period: 31,
      inclination: 0.28,
      phase: 60,
      instrument: "sub",
      real: { periodDays: 16.689, semiMajorAxisKm: 1882709 },
    }),
  ],
};

export const SATURN: PlanetConfig = {
  id: "saturn",
  name: "Saturn",
  subtitle: "Ringed Giant · Sol System",
  radius: 2.2,
  color: "#d9c39a",
  accent: "#f0dfb8",
  texture: "saturn",
  ring: true,
  real: {
    fact: "Titan takes 15.95 days; Enceladus only 1.37 days.",
  },
  moons: [
    moon({
      id: "saturn-enceladus",
      name: "Enceladus",
      color: "#ffc2de",
      radius: 4.2,
      period: 8,
      inclination: 0.02,
      phase: 300,
      instrument: "crystal",
      real: { periodDays: 1.37, semiMajorAxisKm: 238040 },
    }),
    moon({
      id: "saturn-rhea",
      name: "Rhea",
      color: "#f5efe2",
      radius: 5.6,
      period: 13,
      inclination: 0.35,
      phase: 40,
      instrument: "pluck",
      real: { periodDays: 4.518, semiMajorAxisKm: 527108 },
    }),
    moon({
      id: "saturn-titan",
      name: "Titan",
      color: "#f0a060",
      radius: 7.4,
      period: 22,
      inclination: 0.33,
      phase: 160,
      instrument: "strings",
      helixAmp: 0.16,
      helixPitch: 0.5,
      real: { periodDays: 15.945, semiMajorAxisKm: 1221870 },
    }),
    moon({
      id: "saturn-iapetus",
      name: "Iapetus",
      color: "#9c7be0",
      radius: 9.2,
      period: 34,
      inclination: 15.47,
      phase: 250,
      instrument: "sub",
      real: { periodDays: 79.321, semiMajorAxisKm: 3560820 },
    }),
  ],
};

export const ASTERION: PlanetConfig = {
  id: "asterion",
  name: "Asterion",
  subtitle: "Fictional System · Sector 9",
  radius: 2.1,
  color: "#6d5aa8",
  accent: "#b79cff",
  texture: "fictional",
  real: {
    fact: "A fictional system tuned for polyrhythms and helical orbits.",
  },
  moons: [
    moon({
      id: "asterion-vela",
      name: "Vela",
      color: "#9c7be0",
      radius: 4.2,
      period: 7,
      inclination: 8,
      phase: 0,
      helixAmp: 0.35,
      helixPitch: 0.9,
      helixOrientation: 15,
      instrument: "bell",
    }),
    moon({
      id: "asterion-orrin",
      name: "Orrin",
      color: "#f0a060",
      radius: 5.4,
      period: 11,
      inclination: 22,
      phase: 72,
      helixAmp: 0.28,
      helixPitch: -0.7,
      helixOrientation: -18,
      instrument: "pluck",
    }),
    moon({
      id: "asterion-sable",
      name: "Sable",
      color: "#d8466e",
      radius: 6.6,
      period: 17,
      inclination: 34,
      phase: 144,
      helixAmp: 0.42,
      helixPitch: 1.1,
      helixOrientation: 32,
      instrument: "strings",
    }),
    moon({
      id: "asterion-mira",
      name: "Mira",
      color: "#ff7fb0",
      radius: 8,
      period: 23,
      inclination: 12,
      phase: 216,
      helixAmp: 0.2,
      helixPitch: -0.5,
      helixOrientation: 5,
      instrument: "glass",
    }),
    moon({
      id: "asterion-thal",
      name: "Thal",
      color: "#f5efe2",
      radius: 9.4,
      period: 31,
      inclination: 47,
      phase: 288,
      helixAmp: 0.5,
      helixPitch: 1.4,
      helixOrientation: -40,
      instrument: "sub",
    }),
  ],
};

export const DEFAULT_PLANETS: PlanetConfig[] = [
  EARTH,
  JUPITER,
  SATURN,
  ASTERION,
];

export const DEFAULT_ACTIVE_PLANET = EARTH.id;
export const DEFAULT_SELECTED_MOON = EARTH.moons[0].id;

export function findPlanet(
  planets: PlanetConfig[],
  id: string,
): PlanetConfig | undefined {
  return planets.find((p) => p.id === id);
}

export function findMoon(
  planets: PlanetConfig[],
  moonId: string,
): { planet: PlanetConfig; moon: MoonConfig } | undefined {
  for (const planet of planets) {
    const moon = planet.moons.find((m) => m.id === moonId);
    if (moon) return { planet, moon };
  }
  return undefined;
}

export function deepCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
