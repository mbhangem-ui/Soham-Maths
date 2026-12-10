"use client";

import { clsx } from "clsx";
import { useAppStore, useSelectedMoon } from "@/lib/store";
import {
  formatHz,
  formatSeconds,
  getScaleSemitones,
  INSTRUMENT_IDS,
  INSTRUMENTS,
  MAPPING_MODES,
  NOTE_NAMES,
  SCALE_IDS,
  SCALES,
} from "@/lib/music";
import type { ScaleId, Waveform } from "@/lib/types";
import { getAudioEngine } from "@/lib/audio";
import { Dot, Panel, Section, Segmented, Slider, Toggle } from "./controls";

const WAVEFORMS: { value: Waveform; label: string }[] = [
  { value: "sine", label: "Sine" },
  { value: "square", label: "Sqr" },
  { value: "triangle", label: "Tri" },
  { value: "sawtooth", label: "Saw" },
];

function MiniStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.02] px-2 py-1.5">
      <div className="text-[7.5px] uppercase tracking-[0.16em] text-cream/30">
        {label}
      </div>
      <div
        className="mt-0.5 truncate font-mono text-[11px] tabular-nums"
        style={{ color: accent ?? "rgba(245,239,226,0.85)" }}
      >
        {value}
      </div>
    </div>
  );
}

export function RightPanel() {
  const moon = useSelectedMoon();
  const audio = useAppStore((s) => s.audio);
  const stats = useAppStore((s) => s.stats);
  const setAudio = useAppStore((s) => s.setAudio);
  const updateVoice = useAppStore((s) => s.updateVoice);

  const scaleNotes = getScaleSemitones(audio.scale, audio.customScale);
  const mapping = MAPPING_MODES.find((m) => m.id === audio.mapping);

  return (
    <Panel title="02 · Audio Synthesis" meta="TONE.JS" className="h-full">
      <Section title="Mapping Mode" meta={mapping?.short}>
        <div className="grid grid-cols-2 gap-1.5">
          {MAPPING_MODES.map((mode) => {
            const active = audio.mapping === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setAudio({ mapping: mode.id })}
                className={clsx(
                  "rounded-lg border p-2 text-left transition",
                  active
                    ? "border-lilac/50 bg-lilac/10"
                    : "border-white/10 bg-white/[0.02] hover:border-white/25",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] uppercase tracking-[0.1em] text-cream/80">
                    {mode.short}
                  </span>
                  {active && <Dot color="#9c7be0" size={4} />}
                </div>
                <p className="mt-1 text-[8px] leading-snug text-cream/35">
                  {mode.description}
                </p>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Musical Scale" meta={`${scaleNotes.length} NOTES`}>
        <div className="grid grid-cols-3 gap-1.5">
          {SCALE_IDS.map((id: ScaleId) => {
            const active = audio.scale === id;
            const label = id === "custom" ? "Custom" : SCALES[id].label;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAudio({ scale: id })}
                className={clsx(
                  "rounded-md border px-1.5 py-1.5 text-[9px] uppercase tracking-[0.08em] transition",
                  active
                    ? "border-lilac/50 bg-lilac/10 text-cream"
                    : "border-white/10 bg-white/[0.02] text-cream/45 hover:border-white/25 hover:text-cream/80",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {audio.scale === "custom" && (
          <input
            value={audio.customScale}
            onChange={(event) =>
              setAudio({ customScale: event.target.value })
            }
            placeholder="0, 2, 5, 7, 10"
            aria-label="Custom scale semitones"
            className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 font-mono text-[10px] text-cream/85 outline-none transition focus:border-lilac/50"
          />
        )}
        <div className="flex flex-wrap gap-1">
          {scaleNotes.map((semitone, index) => (
            <span
              key={`${semitone}-${index}`}
              className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8px] text-cream/50"
            >
              {NOTE_NAMES[((semitone % 12) + 12) % 12]}
            </span>
          ))}
        </div>
      </Section>

      <Section title="Pitch & Envelope">
        <Slider
          label="Base frequency"
          value={audio.baseFrequency}
          min={55}
          max={880}
          step={1}
          onChange={(baseFrequency) => setAudio({ baseFrequency })}
          valueLabel={formatHz(audio.baseFrequency)}
        />
        <Slider
          label="Frequency multiplier"
          value={audio.frequencyMultiplier}
          min={0.5}
          max={4}
          step={0.05}
          onChange={(frequencyMultiplier) => setAudio({ frequencyMultiplier })}
          valueLabel={`${audio.frequencyMultiplier.toFixed(2)}×`}
        />
        <Slider
          label="Note duration"
          value={audio.noteDuration}
          min={0.1}
          max={4}
          step={0.05}
          onChange={(noteDuration) => setAudio({ noteDuration })}
          valueLabel={`${audio.noteDuration.toFixed(2)} s`}
        />
        <Slider
          label="Master volume"
          value={audio.volume}
          min={0}
          max={1}
          step={0.01}
          onChange={(volume) => {
            setAudio({ volume });
            getAudioEngine().setMasterVolume(volume);
          }}
          valueLabel={`${Math.round(audio.volume * 100)}%`}
        />
      </Section>

      {moon && (
        <Section title="Moon Voice" meta={moon.name.toUpperCase()}>
          <div className="grid grid-cols-2 gap-1.5">
            {INSTRUMENT_IDS.map((id) => {
              const spec = INSTRUMENTS[id];
              const active = moon.voice.instrument === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    updateVoice(moon.id, {
                      instrument: id,
                      waveform: spec.waveform,
                      attack: spec.attack,
                      release: spec.release,
                    })
                  }
                  className={clsx(
                    "rounded-md border px-2 py-1.5 text-left transition",
                    active
                      ? "border-lilac/50 bg-lilac/10"
                      : "border-white/10 bg-white/[0.02] hover:border-white/25",
                  )}
                >
                  <div className="text-[9px] uppercase tracking-[0.08em] text-cream/80">
                    {spec.label}
                  </div>
                  <div className="mt-0.5 text-[7.5px] text-cream/30">
                    {spec.description}
                  </div>
                </button>
              );
            })}
          </div>
          <div>
            <div className="mb-1.5 text-[9.5px] uppercase tracking-[0.16em] text-cream/45">
              Waveform
            </div>
            <Segmented
              compact
              options={WAVEFORMS}
              value={moon.voice.waveform}
              onChange={(waveform) => updateVoice(moon.id, { waveform })}
            />
          </div>
          <Slider
            label="Attack"
            value={moon.voice.attack}
            min={0.001}
            max={1}
            step={0.005}
            onChange={(attack) => updateVoice(moon.id, { attack })}
            valueLabel={`${(moon.voice.attack * 1000).toFixed(0)} ms`}
          />
          <Slider
            label="Release"
            value={moon.voice.release}
            min={0.1}
            max={4}
            step={0.05}
            onChange={(release) => updateVoice(moon.id, { release })}
            valueLabel={`${moon.voice.release.toFixed(2)} s`}
          />
          <Slider
            label="Voice gain"
            value={moon.voice.gain}
            min={0}
            max={1}
            step={0.01}
            onChange={(gain) => updateVoice(moon.id, { gain })}
            valueLabel={`${Math.round(moon.voice.gain * 100)}%`}
          />
          <Toggle
            checked={moon.voice.enabled}
            onChange={(enabled) => updateVoice(moon.id, { enabled })}
            label="Moon audible"
          />
        </Section>
      )}

      <Section title="Live Signal" meta={stats.total ? `${stats.total} HITS` : undefined}>
        <div className="grid grid-cols-3 gap-1.5">
          <MiniStat
            label="Freq"
            value={formatHz(stats.lastFrequency)}
            accent="#c8b4ff"
          />
          <MiniStat label="Note" value={stats.lastNote} accent="#f5efe2" />
          <MiniStat label="ΔT" value={formatSeconds(stats.lastInterval)} />
          <MiniStat
            label="BPM"
            value={stats.bpm ? stats.bpm.toFixed(0) : "—"}
          />
          <MiniStat label="Hits" value={String(stats.total)} />
          <MiniStat
            label="Mode"
            value={audio.mapping.toUpperCase()}
          />
        </div>
      </Section>
    </Panel>
  );
}
