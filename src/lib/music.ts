// Music theory helpers: scales, note naming, mapping modes, instruments.

import type {
  InstrumentId,
  MappingMode,
  ScaleId,
  Waveform,
} from "./types";

export const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export const SCALES: Record<
  Exclude<ScaleId, "custom">,
  { label: string; semitones: number[]; hint: string }
> = {
  major: {
    label: "Major",
    semitones: [0, 2, 4, 5, 7, 9, 11],
    hint: "Ionian · bright",
  },
  minor: {
    label: "Minor",
    semitones: [0, 2, 3, 5, 7, 8, 10],
    hint: "Aeolian · nocturnal",
  },
  pentatonic: {
    label: "Pentatonic",
    semitones: [0, 2, 4, 7, 9],
    hint: "Five notes · open",
  },
  chromatic: {
    label: "Chromatic",
    semitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    hint: "Twelve · dense",
  },
};

export const SCALE_IDS: ScaleId[] = [
  "major",
  "minor",
  "pentatonic",
  "chromatic",
  "custom",
];

export function parseCustomScale(input: string): number[] {
  const values = input
    .split(/[,\s]+/)
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v));
  const set = new Set(
    values.map((v) => ((Math.round(v) % 12) + 12) % 12),
  );
  if (set.size === 0) return [0, 2, 4, 7, 9];
  return Array.from(set).sort((a, b) => a - b);
}

export function getScaleSemitones(scale: ScaleId, custom: string): number[] {
  if (scale === "custom") return parseCustomScale(custom);
  return SCALES[scale].semitones;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToMidi(freq: number): number {
  return 69 + 12 * Math.log2(Math.max(freq, 1e-6) / 440);
}

export function noteName(freq: number): string {
  if (!Number.isFinite(freq) || freq <= 0) return "—";
  const midi = Math.round(frequencyToMidi(freq));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

export interface NoteDecision {
  frequency: number;
  midi: number;
  note: string;
  mode: MappingMode;
  scaleDegree: number;
}

interface DecideOptions {
  interval: number;
  referenceInterval: number;
  baseFrequency: number;
  multiplier: number;
  mapping: MappingMode;
  scaleSemitones: number[];
  sequenceDegree: number;
}

function snapToScale(semitones: number, scale: number[]): number {
  if (!scale.length) return semitones;
  const octave = Math.floor(semitones / 12);
  let best = semitones;
  let bestDist = Infinity;
  for (let o = octave - 1; o <= octave + 1; o++) {
    for (const degree of scale) {
      const candidate = degree + o * 12;
      const dist = Math.abs(candidate - semitones);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
  }
  return best;
}

export function decideNote(options: DecideOptions): NoteDecision {
  const {
    interval,
    referenceInterval,
    baseFrequency,
    multiplier,
    mapping,
    scaleSemitones,
    sequenceDegree,
  } = options;

  const safeInterval = Math.max(interval, 1e-3);
  const ratio = referenceInterval / safeInterval;
  const rawSemitones = Math.max(
    -36,
    Math.min(36, 12 * Math.log2(Math.max(ratio, 0.01))),
  );

  let semitones = 0;
  let scaleDegree = 0;

  switch (mapping) {
    case "fixed":
      semitones = 0;
      break;
    case "interval": {
      // Continuous pitch from the crossing interval; multiplier bends it.
      const freq =
        baseFrequency * multiplier * Math.max(0.25, Math.min(4, ratio));
      const midi = Math.round(frequencyToMidi(freq));
      return {
        frequency: freq,
        midi,
        note: noteName(freq),
        mode: mapping,
        scaleDegree: 0,
      };
    }
    case "scale": {
      semitones = snapToScale(rawSemitones, scaleSemitones);
      scaleDegree =
        scaleSemitones.length > 0
          ? scaleSemitones.indexOf(((semitones % 12) + 12) % 12)
          : 0;
      break;
    }
    case "sequence": {
      const length = Math.max(scaleSemitones.length, 1);
      const cycle = Math.floor(sequenceDegree / length);
      const degree = scaleSemitones[sequenceDegree % length];
      semitones = degree + 12 * (cycle % 3);
      scaleDegree = sequenceDegree % length;
      break;
    }
  }

  const frequency =
    baseFrequency * multiplier * Math.pow(2, semitones / 12);
  return {
    frequency,
    midi: Math.round(frequencyToMidi(frequency)),
    note: noteName(frequency),
    mode: mapping,
    scaleDegree,
  };
}

export interface InstrumentSpec {
  label: string;
  short: string;
  waveform: Waveform;
  attack: number;
  release: number;
  description: string;
}

export const INSTRUMENTS: Record<InstrumentId, InstrumentSpec> = {
  glass: {
    label: "Glass Pad",
    short: "GLASS",
    waveform: "sine",
    attack: 0.28,
    release: 2.2,
    description: "Soft sine bloom",
  },
  bell: {
    label: "Celestial Bell",
    short: "BELL",
    waveform: "triangle",
    attack: 0.005,
    release: 2.6,
    description: "Long ringing triangle",
  },
  pluck: {
    label: "Wisteria Pluck",
    short: "PLUCK",
    waveform: "triangle",
    attack: 0.004,
    release: 0.7,
    description: "Short bright pluck",
  },
  strings: {
    label: "Solar Strings",
    short: "STRINGS",
    waveform: "sawtooth",
    attack: 0.16,
    release: 1.4,
    description: "Bowed sawtooth",
  },
  sub: {
    label: "Sub Meridian",
    short: "SUB",
    waveform: "sine",
    attack: 0.06,
    release: 2.0,
    description: "Deep sine anchor",
  },
  crystal: {
    label: "Crystal Shard",
    short: "CRYSTAL",
    waveform: "square",
    attack: 0.002,
    release: 0.5,
    description: "Glassy square tick",
  },
};

export const INSTRUMENT_IDS: InstrumentId[] = [
  "glass",
  "bell",
  "pluck",
  "strings",
  "sub",
  "crystal",
];

export const MAPPING_MODES: {
  id: MappingMode;
  label: string;
  short: string;
  description: string;
}[] = [
  {
    id: "fixed",
    label: "Fixed Pitch",
    short: "FIXED",
    description: "Every crossing sounds the same note.",
  },
  {
    id: "interval",
    label: "Frequency Mapping",
    short: "INTERVAL",
    description: "The crossing interval bends the pitch continuously.",
  },
  {
    id: "scale",
    label: "Musical Scale",
    short: "SCALE",
    description: "Intervals snap to notes of the selected scale.",
  },
  {
    id: "sequence",
    label: "Celestial Sequence",
    short: "SEQUENCE",
    description: "A repeating pattern cycles with every crossing.",
  },
];

export function formatHz(freq: number): string {
  if (!Number.isFinite(freq) || freq <= 0) return "—";
  return freq >= 1000 ? `${(freq / 1000).toFixed(2)} kHz` : `${freq.toFixed(1)} Hz`;
}

export function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—";
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)} ms`;
  return `${seconds.toFixed(2)} s`;
}
