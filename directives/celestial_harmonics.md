# Celestial Harmonics

An interactive 3D orbital-to-music simulator. Moons orbit a planet on flat or
helical paths; a stationary reference point/plane detects exact crossings;
each crossing becomes a musical note, a recorded event, and a pulse in the
scene.

## Stack

Next.js 14 (App Router) · React 18 · TypeScript · Three.js · React Three Fiber ·
Drei · Postprocessing · Tone.js · Tailwind CSS · Framer Motion · Zustand.

## Commands

- `npm run dev` – development server on http://localhost:3000
- `npm run build` – production build + type check
- `npm start` – serve the production build
- `npx tsc --noEmit` – type check without touching `.next`

On this Windows machine the PowerShell execution policy blocks `npm.ps1`;
use `npm.cmd` instead.

## Architecture

| Layer | Location | Responsibility |
|---|---|---|
| Directive | `directives/` | This document: spec, decisions, known constraints |
| Orchestration | React components | UI, state, wiring, error handling |
| Execution | `src/lib/` | Deterministic math, simulation, audio, encoders |
| Rendering | `src/components/three/` | R3F scene objects (no business logic) |

### State

- `src/lib/store.ts` – Zustand store: systems, moons, audio settings, event
  log, stats, recording. Simulation clock and audio graph live **outside**
  React; the store holds configuration and throttled readouts.

### Simulation (`src/lib/orbital.ts`)

- Coiled orbit around the planet:
  `r(θ) = R + A·cos(2θ)`, `y(θ) = A·sin(2θ) + P·sin(θ/2)`, then tilted by
  inclination (X) and helix orientation (Z).
- The moon's **axis marker** (radial / normal / tangent / vertical) is the
  detected point.
- Plane crossing: sign change of `(marker − P)·N`. Point crossing: entering
  the proximity sphere `|marker − P| < R`.
- Crossing times are solved by **bisection on the analytic position** (40
  iterations) and merged/debounced to avoid double triggers.
- One shared clock: `θ += dir · 2π/period · dt · speed`.

### Audio (`src/lib/audio.ts`, `audioActions.ts`)

- Tone.js, one `PolySynth` per moon, master `Volume` + waveform/FFT analysers.
- `ensureAudio()` must run from a user gesture (Web Audio autoplay policy).
- Mapping modes in `src/lib/music.ts`: fixed pitch, interval frequency,
  scale quantise, celestial sequence.
- Recording replays through `Tone.Transport`; WAV export renders offline with
  `Tone.Offline` and a hand-written PCM encoder (`wav.ts`); MIDI export is a
  hand-written SMF encoder (`midi.ts`).

### UI

- Header: transport, speed, audio state.
- Left panel: systems, moons, orbital + helix + reference parameters.
- Centre: R3F scene with HUD (views, legend, coordinates).
- Right panel: mapping, scale, pitch, per-moon voice, live signal.
- Bottom console: record / replay / loop / clear, MIDI + WAV export, 30 s
  timeline, oscilloscope, spectrum, readout.
- Below `lg` the side panels move into a tabbed bottom sheet.

## Rendering notes

- Procedural textures only (`src/lib/textures.ts`): tileable value-noise fBm,
  bump/roughness maps, Earth cloud layer, fresnel atmosphere, banded ring
  shader. No external image assets.
- Axial tilt is visual only and must not affect the crossing mathematics.
- Presets carry real astronomical values (period days, semi-major axis km)
  and the interface labels visual scales as simplified.

## Known constraints / learnings

- Tone.js ships an ESM entry plus a UMD `browser` bundle. Webpack resolves the
  UMD bundle and loses named exports, so `next.config.mjs` aliases `tone` to
  `node_modules/tone/build/esm/index.js` (and `transpilePackages: ["tone"]`).
- `new Tone.PolySynth(Tone.Synth, options)` does not accept `maxPolyphony` in
  its options object; set `synth.maxPolyphony` afterwards.
- The whole app is client-only (`next/dynamic` with `ssr:false`) because the
  textures use canvas and Tone needs the Web Audio API.
- `Map` iteration requires `"target": "es2020"` or later in `tsconfig.json`.
