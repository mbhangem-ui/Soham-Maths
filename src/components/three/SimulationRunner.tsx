"use client";

// Drives the simulation inside the R3F frame loop: advances the orbital
// engine, converts crossings into musical events, triggers audio and records.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAppStore, uid } from "@/lib/store";
import { getSimulation } from "@/lib/simulation";
import { getAudioEngine } from "@/lib/audio";
import { decideNote, getScaleSemitones } from "@/lib/music";
import type { CrossingEvent } from "@/lib/types";

export function SimulationRunner() {
  const sequence = useRef(0);
  const lastPlanet = useRef("");

  useFrame((_, delta) => {
    const state = useAppStore.getState();
    const planet = state.planets.find((p) => p.id === state.activePlanetId);
    if (!planet) return;

    const engine = getSimulation();
    if (planet.id !== lastPlanet.current) {
      lastPlanet.current = planet.id;
      getAudioEngine().prune(new Set(planet.moons.map((m) => m.id)));
    }

    if (!state.playing) {
      engine.setPlanet(planet);
      return;
    }

    const { events } = engine.step(delta, planet, state.speed);
    if (events.length === 0) return;

    const audio = getAudioEngine();
    const scale = getScaleSemitones(
      state.audio.scale,
      state.audio.customScale,
    );

    for (const raw of events) {
      const moon = planet.moons.find((m) => m.id === raw.moonId);
      if (!moon) continue;

      const decision = decideNote({
        interval: raw.interval,
        referenceInterval: moon.period / 2,
        baseFrequency: state.audio.baseFrequency,
        multiplier: state.audio.frequencyMultiplier,
        mapping: state.audio.mapping,
        scaleSemitones: scale,
        sequenceDegree: sequence.current++,
      });

      const wallTime = performance.now();
      const event: CrossingEvent = {
        id: uid("ev"),
        moonId: moon.id,
        moonName: moon.name,
        color: moon.color,
        simTime: raw.simTime,
        wallTime,
        interval: raw.interval,
        frequency: decision.frequency,
        note: decision.note,
        bpm: 60 / Math.max(raw.interval, 1e-3),
        detector: raw.detector,
        mode: decision.mode,
      };
      state.pushEvent(event);

      if (moon.voice.enabled) {
        audio.trigger({
          moon,
          frequency: decision.frequency,
          duration: state.audio.noteDuration,
          velocity: moon.voice.gain,
        });
      }

      if (state.recordState === "recording") {
        state.addRecordedNote({
          id: uid("note"),
          time: Math.max(0, (wallTime - state.recordStart) / 1000),
          frequency: decision.frequency,
          duration: state.audio.noteDuration,
          moonId: moon.id,
          moonName: moon.name,
          color: moon.color,
          velocity: moon.voice.gain,
          instrument: moon.voice.instrument,
          waveform: moon.voice.waveform,
          attack: moon.voice.attack,
          release: moon.voice.release,
          gain: moon.voice.gain,
        });
      }
    }
  });

  return null;
}
