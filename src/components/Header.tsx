"use client";

import { useAppStore } from "@/lib/store";
import { getSimulation } from "@/lib/simulation";
import { ensureAudio, toggleSoundAction } from "@/lib/audioActions";
import { DEFAULT_STATS } from "@/lib/types";
import { IconButton, Segmented } from "./ui/controls";
import {
  OrbitIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  RestartIcon,
  SoundOffIcon,
  SoundOnIcon,
} from "./ui/icons";

const SPEEDS = ["0.5", "1", "2", "4"];

export function Header() {
  const playing = useAppStore((s) => s.playing);
  const speed = useAppStore((s) => s.speed);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const audioReady = useAppStore((s) => s.audioReady);
  const activePlanetId = useAppStore((s) => s.activePlanetId);
  const togglePlaying = useAppStore((s) => s.togglePlaying);
  const setSpeed = useAppStore((s) => s.setSpeed);
  const reloadPreset = useAppStore((s) => s.reloadPreset);

  const handlePlay = async () => {
    if (!audioReady) await ensureAudio();
    togglePlaying();
  };

  const handleRestart = () => {
    getSimulation().reset();
    useAppStore.setState({ events: [], stats: DEFAULT_STATS });
  };

  const handleReset = () => {
    reloadPreset(activePlanetId);
    getSimulation().reset();
    useAppStore.setState({ events: [], stats: DEFAULT_STATS, speed: 1 });
  };

  return (
    <header className="relative z-20 flex h-[58px] shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-cream/80">
          <OrbitIcon size={17} />
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-[17px] leading-none tracking-[0.03em] sm:text-[20px]">
            CELESTIAL HARMONICS
          </h1>
          <p className="mt-1 hidden text-[8px] uppercase tracking-[0.3em] text-cream/35 sm:block">
            Orbital–Musical Laboratory
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <IconButton onClick={handleRestart} title="Restart the simulation clock">
          <RestartIcon size={13} />
        </IconButton>
        <button
          type="button"
          onClick={handlePlay}
          title={playing ? "Pause" : "Play"}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-[#151510] shadow-glow-sm transition hover:scale-105 active:scale-95"
        >
          {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
        </button>
        <IconButton onClick={handleReset} title="Reset the active preset">
          <ResetIcon size={13} />
        </IconButton>
        <div className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
        <Segmented
          compact
          className="hidden sm:flex"
          options={SPEEDS.map((value) => ({ value, label: `${value}×` }))}
          value={String(speed)}
          onChange={(value) => setSpeed(Number(value))}
        />
      </div>

      <div className="flex items-center gap-2">
        <span
          className={
            audioReady && soundEnabled
              ? "h-1.5 w-1.5 rounded-full bg-lilac shadow-glow-sm"
              : "h-1.5 w-1.5 rounded-full bg-cream/20"
          }
        />
        <button
          type="button"
          onClick={() => void toggleSoundAction()}
          aria-pressed={soundEnabled}
          aria-label="Toggle audio"
          className="flex h-7 items-center gap-1.5 rounded-md border border-white/10 px-2 text-cream/60 transition hover:border-white/25 hover:text-cream"
        >
          {audioReady && soundEnabled ? (
            <SoundOnIcon size={14} />
          ) : (
            <SoundOffIcon size={14} />
          )}
          <span className="hidden text-[8px] uppercase tracking-[0.16em] sm:inline">
            {audioReady ? (soundEnabled ? "Sound On" : "Muted") : "Enable Audio"}
          </span>
        </button>
      </div>
    </header>
  );
}
