"use client";

// Central application state (zustand). The simulation clock and audio graph
// live outside React; this store holds configuration and throttled readouts.

import { create } from "zustand";
import {
  DEFAULT_AUDIO,
  DEFAULT_STATS,
  type AudioSettings,
  type CrossingEvent,
  type MoonConfig,
  type MoonVoice,
  type PlanetConfig,
  type RecordedNote,
  type ReferenceConfig,
  type Stats,
  type ViewPreset,
} from "./types";
import {
  DEFAULT_ACTIVE_PLANET,
  DEFAULT_PLANETS,
  DEFAULT_SELECTED_MOON,
  deepCopy,
} from "./presets";

const MOON_COLORS = [
  "#9c7be0",
  "#f0a060",
  "#d8466e",
  "#ff7fb0",
  "#f5efe2",
  "#6e4fc8",
];

let counter = 0;
function uid(prefix: string): string {
  counter += 1;
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}-${counter}`;
}

export type RecordState = "idle" | "recording" | "recorded";

interface AppStore {
  planets: PlanetConfig[];
  activePlanetId: string;
  selectedMoonId: string;
  playing: boolean;
  speed: number;
  view: ViewPreset;
  audio: AudioSettings;
  events: CrossingEvent[];
  stats: Stats;
  audioReady: boolean;
  soundEnabled: boolean;
  recordState: RecordState;
  recordedNotes: RecordedNote[];
  recordStart: number;
  replaying: boolean;
  loop: boolean;

  setPlaying: (v: boolean) => void;
  togglePlaying: () => void;
  setSpeed: (v: number) => void;
  setView: (v: ViewPreset) => void;
  setAudio: (patch: Partial<AudioSettings>) => void;
  selectPlanet: (id: string) => void;
  selectMoon: (id: string) => void;
  updateMoon: (moonId: string, updater: (moon: MoonConfig) => MoonConfig) => void;
  updateReference: (moonId: string, patch: Partial<ReferenceConfig>) => void;
  updateVoice: (moonId: string, patch: Partial<MoonVoice>) => void;
  addMoon: () => void;
  removeMoon: (moonId: string) => void;
  addPlanet: () => void;
  removePlanet: (planetId: string) => void;
  reloadPreset: (planetId: string) => void;
  pushEvent: (event: CrossingEvent) => void;
  setAudioReady: (v: boolean) => void;
  toggleSound: () => void;
  startRecording: () => void;
  stopRecording: () => void;
  clearRecording: () => void;
  addRecordedNote: (note: RecordedNote) => void;
  setReplaying: (v: boolean) => void;
  toggleLoop: () => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  planets: DEFAULT_PLANETS,
  activePlanetId: DEFAULT_ACTIVE_PLANET,
  selectedMoonId: DEFAULT_SELECTED_MOON,
  playing: true,
  speed: 1,
  view: "equatorial",
  audio: DEFAULT_AUDIO,
  events: [],
  stats: DEFAULT_STATS,
  audioReady: false,
  soundEnabled: false,
  recordState: "idle",
  recordedNotes: [],
  recordStart: 0,
  replaying: false,
  loop: false,

  setPlaying: (v) => set({ playing: v }),
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  setSpeed: (v) => set({ speed: v }),
  setView: (v) => set({ view: v }),
  setAudio: (patch) =>
    set((s) => ({ audio: { ...s.audio, ...patch } })),

  selectPlanet: (id) => {
    const planet = get().planets.find((p) => p.id === id);
    if (!planet) return;
    set({
      activePlanetId: id,
      selectedMoonId: planet.moons[0]?.id ?? "",
      events: [],
      stats: DEFAULT_STATS,
    });
  },

  selectMoon: (id) => set({ selectedMoonId: id }),

  updateMoon: (moonId, updater) =>
    set((s) => ({
      planets: s.planets.map((planet) =>
        planet.moons.some((m) => m.id === moonId)
          ? {
              ...planet,
              moons: planet.moons.map((m) => (m.id === moonId ? updater(m) : m)),
            }
          : planet,
      ),
    })),

  updateReference: (moonId, patch) =>
    get().updateMoon(moonId, (m) => ({
      ...m,
      reference: { ...m.reference, ...patch },
    })),

  updateVoice: (moonId, patch) =>
    get().updateMoon(moonId, (m) => ({
      ...m,
      voice: { ...m.voice, ...patch },
    })),

  addMoon: () => {
    const state = get();
    const planet = state.planets.find((p) => p.id === state.activePlanetId);
    if (!planet) return;
    const template =
      planet.moons.find((m) => m.id === state.selectedMoonId) ??
      planet.moons[0];
    if (!template) return;
    const copy = deepCopy(template);
    const index = planet.moons.length;
    const moon: MoonConfig = {
      ...copy,
      id: uid("moon"),
      name: `Moon ${index + 1}`,
      color: MOON_COLORS[index % MOON_COLORS.length],
      radius: Math.min(11, template.radius + 1.4),
      period: Math.max(4, Math.round(template.period * 1.45)),
      phase: (template.phase + 90) % 360,
      real: undefined,
      reference: {
        ...copy.reference,
        position: [0, 0, Math.min(11, template.radius + 1.9)],
      },
    };
    set((s) => ({
      planets: s.planets.map((p) =>
        p.id === planet.id ? { ...p, moons: [...p.moons, moon] } : p,
      ),
      selectedMoonId: moon.id,
    }));
  },

  removeMoon: (moonId) => {
    const state = get();
    const planet = state.planets.find((p) =>
      p.moons.some((m) => m.id === moonId),
    );
    if (!planet || planet.moons.length <= 1) return;
    const remaining = planet.moons.filter((m) => m.id !== moonId);
    set((s) => ({
      planets: s.planets.map((p) =>
        p.id === planet.id ? { ...p, moons: remaining } : p,
      ),
      selectedMoonId:
        s.selectedMoonId === moonId ? remaining[0].id : s.selectedMoonId,
    }));
  },

  addPlanet: () => {
    const state = get();
    const source = state.planets.find((p) => p.id === state.activePlanetId);
    if (!source) return;
    const copy = deepCopy(source);
    const planet: PlanetConfig = {
      ...copy,
      id: uid("planet"),
      name: `${source.name} ${state.planets.length + 1}`,
      subtitle: "Custom System",
      moons: copy.moons.map((m, i) => ({
        ...m,
        id: uid("moon"),
        name: `${m.name} ${i + 1}`,
      })),
      real: undefined,
    };
    set((s) => ({
      planets: [...s.planets, planet],
      activePlanetId: planet.id,
      selectedMoonId: planet.moons[0]?.id ?? "",
      events: [],
      stats: DEFAULT_STATS,
    }));
  },

  removePlanet: (planetId) => {
    const state = get();
    if (state.planets.length <= 1) return;
    const remaining = state.planets.filter((p) => p.id !== planetId);
    const nextActive =
      state.activePlanetId === planetId
        ? remaining[0]
        : state.planets.find((p) => p.id === state.activePlanetId)!;
    set({
      planets: remaining,
      activePlanetId: nextActive.id,
      selectedMoonId: nextActive.moons[0]?.id ?? "",
      events: [],
      stats: DEFAULT_STATS,
    });
  },

  reloadPreset: (planetId) => {
    const preset = DEFAULT_PLANETS.find((p) => p.id === planetId);
    if (!preset) return;
    const fresh = deepCopy(preset);
    set((s) => ({
      planets: s.planets.map((p) => (p.id === planetId ? fresh : p)),
      selectedMoonId: fresh.moons[0]?.id ?? s.selectedMoonId,
      events: [],
      stats: DEFAULT_STATS,
    }));
  },

  pushEvent: (event) =>
    set((s) => ({
      events: [event, ...s.events].slice(0, 120),
      stats: {
        lastFrequency: event.frequency,
        lastNote: event.note,
        lastInterval: event.interval,
        bpm: event.bpm,
        total: s.stats.total + 1,
      },
    })),

  setAudioReady: (v) => set({ audioReady: v }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),

  startRecording: () =>
    set({
      recordState: "recording",
      recordedNotes: [],
      recordStart:
        typeof performance !== "undefined" ? performance.now() : Date.now(),
      replaying: false,
    }),

  stopRecording: () =>
    set((s) =>
      s.recordState === "recording"
        ? { recordState: s.recordedNotes.length ? "recorded" : "idle" }
        : {},
    ),

  clearRecording: () =>
    set({ recordedNotes: [], recordState: "idle", replaying: false }),

  addRecordedNote: (note) =>
    set((s) =>
      s.recordState === "recording"
        ? { recordedNotes: [...s.recordedNotes, note].slice(0, 500) }
        : {},
    ),

  setReplaying: (v) => set({ replaying: v }),
  toggleLoop: () => set((s) => ({ loop: !s.loop })),
}));

export function useActivePlanet(): PlanetConfig | undefined {
  return useAppStore((s) => s.planets.find((p) => p.id === s.activePlanetId));
}

export function useSelectedMoon(): MoonConfig | undefined {
  return useAppStore((s) =>
    s.planets.flatMap((p) => p.moons).find((m) => m.id === s.selectedMoonId),
  );
}

export { uid };
