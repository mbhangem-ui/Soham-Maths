// Shared domain types for Celestial Harmonics.

export type Waveform = "sine" | "square" | "triangle" | "sawtooth";

export type MappingMode = "fixed" | "interval" | "scale" | "sequence";

export type ScaleId = "major" | "minor" | "pentatonic" | "chromatic" | "custom";

export type AxisId = "radial" | "normal" | "tangent" | "vertical";

export type InstrumentId =
  | "glass"
  | "bell"
  | "pluck"
  | "strings"
  | "sub"
  | "crystal";

export type ViewPreset = "axial" | "equatorial" | "free";

export type Vec3Tuple = [number, number, number];

export interface ReferenceConfig {
  /** World-space anchor of the reference plane / point. */
  position: Vec3Tuple;
  /** Plane normal (not required to be unit length; it is normalised). */
  normal: Vec3Tuple;
  /** Radius of the proximity sphere around the reference point. */
  radius: number;
  usePlane: boolean;
  usePoint: boolean;
}

export interface MoonVoice {
  enabled: boolean;
  instrument: InstrumentId;
  gain: number;
  waveform: Waveform;
  attack: number;
  release: number;
}

export interface MoonConfig {
  id: string;
  name: string;
  color: string;
  /** Visual orbital radius in scene units. */
  radius: number;
  /** Visual orbital period in seconds of simulation time. */
  period: number;
  /** Orbital inclination in degrees. */
  inclination: number;
  /** Starting phase in degrees. */
  phase: number;
  direction: 1 | -1;
  /** Radius of the helical coil around the orbit. */
  helixAmp: number;
  /** Vertical advance per revolution. */
  helixPitch: number;
  /** Tilt of the helix axis in degrees. */
  helixOrientation: number;
  axis: AxisId;
  markerOffset: number;
  reference: ReferenceConfig;
  voice: MoonVoice;
  /** Real astronomical values, when the preset is based on a real body. */
  real?: { periodDays: number; semiMajorAxisKm: number };
}

export interface PlanetConfig {
  id: string;
  name: string;
  subtitle: string;
  radius: number;
  color: string;
  accent: string;
  texture: "earth" | "jupiter" | "saturn" | "fictional" | "mars";
  ring?: boolean;
  moons: MoonConfig[];
  real?: { fact: string };
}

export interface AudioSettings {
  baseFrequency: number;
  frequencyMultiplier: number;
  /** 0..1, mapped to dB by the audio engine. */
  volume: number;
  noteDuration: number;
  mapping: MappingMode;
  scale: ScaleId;
  /** Comma separated semitone offsets, used when scale === "custom". */
  customScale: string;
}

export interface CrossingEvent {
  id: string;
  moonId: string;
  moonName: string;
  color: string;
  simTime: number;
  wallTime: number;
  interval: number;
  frequency: number;
  note: string;
  bpm: number;
  detector: "plane" | "point";
  mode: MappingMode;
}

export interface RecordedNote {
  id: string;
  time: number;
  frequency: number;
  duration: number;
  moonId: string;
  moonName: string;
  color: string;
  velocity: number;
  instrument: InstrumentId;
  waveform: Waveform;
  attack: number;
  release: number;
  gain: number;
}

export interface Stats {
  lastFrequency: number;
  lastNote: string;
  lastInterval: number;
  bpm: number;
  total: number;
}

export interface MoonSnapshot {
  id: string;
  name: string;
  color: string;
  position: Vec3Tuple;
  marker: Vec3Tuple;
  axisDir: Vec3Tuple;
  crossings: number;
  enabled: boolean;
}

export const DEFAULT_STATS: Stats = {
  lastFrequency: 0,
  lastNote: "—",
  lastInterval: 0,
  bpm: 0,
  total: 0,
};

export const DEFAULT_AUDIO: AudioSettings = {
  baseFrequency: 220,
  frequencyMultiplier: 1,
  volume: 0.65,
  noteDuration: 0.9,
  mapping: "scale",
  scale: "pentatonic",
  customScale: "0, 2, 5, 7, 10",
};

export const DEFAULT_VOICE: MoonVoice = {
  enabled: true,
  instrument: "glass",
  gain: 0.8,
  waveform: "sine",
  attack: 0.02,
  release: 1.6,
};
