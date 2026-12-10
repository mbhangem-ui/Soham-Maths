"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { useAppStore } from "@/lib/store";
import { getAudioEngine } from "@/lib/audio";
import { ensureAudio } from "@/lib/audioActions";
import { downloadBlob, downloadBytes } from "@/lib/download";
import { encodeMidi } from "@/lib/midi";
import { formatHz, formatSeconds } from "@/lib/music";
import { useCanvasLoop } from "@/hooks/useCanvasLoop";
import { ActionButton } from "./controls";
import {
  DownloadIcon,
  LoopIcon,
  RecordIcon,
  ReplayIcon,
  StopIcon,
  TrashIcon,
} from "./icons";

function Waveform() {
  const canvasRef = useCanvasLoop((ctx, width, height) => {
    ctx.strokeStyle = "rgba(245,239,226,0.06)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (height / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    const data = getAudioEngine().getWaveform();
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "#9c7be0");
    gradient.addColorStop(0.55, "#f5efe2");
    gradient.addColorStop(1, "#f0a060");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.3;
    ctx.shadowColor = "rgba(156,123,224,0.75)";
    ctx.shadowBlur = 7;
    ctx.beginPath();
    if (!data) {
      for (let x = 0; x <= width; x += 2) {
        const y = height / 2 + Math.sin(x * 0.045) * 1.4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else {
      for (let i = 0; i < data.length; i++) {
        const x = (i / (data.length - 1)) * width;
        const y = height / 2 - data[i] * height * 0.42;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  });
  return <canvas ref={canvasRef} className="h-full w-full" />;
}

function Spectrum() {
  const canvasRef = useCanvasLoop((ctx, width, height) => {
    const data = getAudioEngine().getSpectrum();
    const gradient = ctx.createLinearGradient(0, height, 0, 0);
    gradient.addColorStop(0, "#f0a060");
    gradient.addColorStop(0.5, "#d8466e");
    gradient.addColorStop(1, "#9c7be0");
    ctx.fillStyle = gradient;
    const bars = 72;
    const gap = 1.5;
    const barWidth = Math.max(1, (width - bars * gap) / bars);
    for (let i = 0; i < bars; i++) {
      let value = 0;
      if (data) {
        const from = Math.floor((i / bars) * data.length);
        const to = Math.max(from + 1, Math.floor(((i + 1) / bars) * data.length));
        let sum = 0;
        for (let j = from; j < to; j++) sum += data[j];
        const db = sum / (to - from);
        value = Math.max(0, Math.min(1, (db + 100) / 100));
      } else {
        value = 0.02;
      }
      const barHeight = Math.max(1, Math.pow(value, 1.3) * height);
      const x = i * (barWidth + gap);
      ctx.globalAlpha = 0.35 + value * 0.65;
      ctx.fillRect(x, height - barHeight, barWidth, barHeight);
    }
    ctx.globalAlpha = 1;
  });
  return <canvas ref={canvasRef} className="h-full w-full" />;
}

function Timeline() {
  const canvasRef = useCanvasLoop((ctx, width, height) => {
    const state = useAppStore.getState();
    const now = performance.now();
    const windowMs = 30000;
    const start = now - windowMs;

    ctx.strokeStyle = "rgba(245,239,226,0.05)";
    ctx.lineWidth = 1;
    ctx.font = "7px monospace";
    for (let s = 0; s <= 30; s += 5) {
      const x = (s / 30) * width;
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.fillStyle = "rgba(245,239,226,0.22)";
      ctx.fillText(`${30 - s}s`, x + 3, height - 3);
    }

    ctx.fillStyle = "rgba(245,239,226,0.3)";
    ctx.font = "7.5px monospace";
    ctx.fillText("EVENT TIMELINE · 30 S", 4, 8);

    for (const event of state.events) {
      const ratio = (event.wallTime - start) / windowMs;
      if (ratio < 0 || ratio > 1) continue;
      const x = ratio * width;
      ctx.globalAlpha = Math.max(0.12, ratio);
      ctx.strokeStyle = event.color;
      ctx.beginPath();
      ctx.moveTo(x, height * 0.2);
      ctx.lineTo(x, height * 0.72);
      ctx.stroke();
      ctx.fillStyle = event.color;
      ctx.beginPath();
      ctx.arc(x, height * 0.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (state.recordedNotes.length && state.recordStart) {
      for (const note of state.recordedNotes) {
        const noteStart = state.recordStart + note.time * 1000;
        const x = ((noteStart - start) / windowMs) * width;
        const w = Math.max(2, ((note.duration * 1000) / windowMs) * width);
        if (x + w < 0 || x > width) continue;
        ctx.fillStyle = `${note.color}66`;
        ctx.fillRect(x, height * 0.78, w, height * 0.14);
      }
    }

    ctx.strokeStyle = "rgba(245,239,226,0.4)";
    ctx.beginPath();
    ctx.moveTo(width - 0.5, 0);
    ctx.lineTo(width - 0.5, height);
    ctx.stroke();
  });
  return <canvas ref={canvasRef} className="h-full w-full" />;
}

function Readout() {
  const stats = useAppStore((s) => s.stats);
  const events = useAppStore((s) => s.events);
  const recordedNotes = useAppStore((s) => s.recordedNotes);
  return (
    <div className="flex h-full min-h-0 flex-col justify-between gap-1">
      <div>
        <div className="text-[7.5px] uppercase tracking-[0.16em] text-cream/30">
          Current note
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-[27px] leading-none text-cream">
            {stats.lastNote}
          </span>
          <span className="font-mono text-[8.5px] text-cream/35">
            {formatHz(stats.lastFrequency)}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-3 font-mono text-[8.5px] leading-relaxed">
        <span className="text-cream/30">ΔT</span>
        <span className="text-right text-cream/75">
          {formatSeconds(stats.lastInterval)}
        </span>
        <span className="text-cream/30">BPM</span>
        <span className="text-right text-cream/75">
          {stats.bpm ? stats.bpm.toFixed(0) : "—"}
        </span>
        <span className="text-cream/30">HITS</span>
        <span className="text-right text-cream/75">{stats.total}</span>
        <span className="text-cream/30">SEQ</span>
        <span className="text-right text-cream/75">
          {recordedNotes.length}
        </span>
      </div>
      <div className="flex flex-wrap gap-1 overflow-hidden">
        {events.slice(0, 4).map((event) => (
          <span
            key={event.id}
            className="rounded border px-1 py-0.5 font-mono text-[7px]"
            style={{ borderColor: `${event.color}44`, color: event.color }}
          >
            {event.moonName}·{event.note}
          </span>
        ))}
      </div>
    </div>
  );
}

function Cell({
  label,
  meta,
  children,
  className,
}: {
  label: string;
  meta?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "flex min-h-0 flex-col rounded-lg border border-white/[0.07] bg-white/[0.015] p-2",
        className,
      )}
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[7.5px] uppercase tracking-[0.16em] text-cream/35">
          {label}
        </span>
        {meta && (
          <span className="font-mono text-[7px] text-cream/20">{meta}</span>
        )}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

export function BottomPanel({ embedded = false }: { embedded?: boolean }) {
  const recordState = useAppStore((s) => s.recordState);
  const recordedNotes = useAppStore((s) => s.recordedNotes);
  const loop = useAppStore((s) => s.loop);
  const replaying = useAppStore((s) => s.replaying);
  const startRecording = useAppStore((s) => s.startRecording);
  const stopRecording = useAppStore((s) => s.stopRecording);
  const clearRecording = useAppStore((s) => s.clearRecording);
  const setReplaying = useAppStore((s) => s.setReplaying);
  const toggleLoop = useAppStore((s) => s.toggleLoop);
  const [exporting, setExporting] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const length =
    recordedNotes.length > 0
      ? Math.max(...recordedNotes.map((n) => n.time + n.duration))
      : 0;

  const clearTimer = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const handleRecord = async () => {
    if (recordState === "recording") {
      stopRecording();
      return;
    }
    const ok = await ensureAudio();
    if (!ok) return;
    startRecording();
  };

  const handleReplay = async () => {
    if (recordedNotes.length === 0) return;
    if (replaying) {
      getAudioEngine().stopRecordingPlayback();
      setReplaying(false);
      clearTimer();
      return;
    }
    const ok = await ensureAudio();
    if (!ok) return;
    const getMoon = (id: string) =>
      useAppStore
        .getState()
        .planets.flatMap((p) => p.moons)
        .find((m) => m.id === id);
    const total = getAudioEngine().playRecording(recordedNotes, loop, getMoon);
    setReplaying(true);
    if (!loop) {
      clearTimer();
      timer.current = window.setTimeout(
        () => setReplaying(false),
        total * 1000 + 150,
      );
    }
  };

  const handleStop = () => {
    if (recordState === "recording") stopRecording();
    getAudioEngine().stopRecordingPlayback();
    setReplaying(false);
    clearTimer();
  };

  const handleLoop = () => {
    toggleLoop();
    getAudioEngine().setReplayLoop(!loop);
  };

  const handleClear = () => {
    handleStop();
    clearRecording();
  };

  const handleMidi = () => {
    if (recordedNotes.length === 0) return;
    downloadBytes(
      encodeMidi(recordedNotes),
      "celestial-harmonics.mid",
      "audio/midi",
    );
  };

  const handleWav = async () => {
    if (recordedNotes.length === 0 || exporting) return;
    setExporting(true);
    try {
      const blob = await getAudioEngine().renderRecordingToWav(recordedNotes);
      if (blob) downloadBlob(blob, "celestial-harmonics.wav");
    } finally {
      setExporting(false);
    }
  };

  return (
    <section
      className={clsx(
        "relative z-10 shrink-0",
        embedded
          ? "px-0 py-0"
          : "border-t border-white/[0.06] px-3 py-3 lg:px-4",
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <ActionButton
          onClick={() => void handleRecord()}
          active={recordState === "recording"}
          className={
            recordState === "recording"
              ? "border-rose/60 bg-rose/15 text-rose"
              : ""
          }
        >
          <RecordIcon size={8} />
          {recordState === "recording" ? "Stop Rec" : "Record"}
        </ActionButton>
        <ActionButton
          onClick={() => void handleReplay()}
          active={replaying}
          disabled={recordedNotes.length === 0}
        >
          <ReplayIcon size={10} />
          Replay
        </ActionButton>
        <ActionButton
          onClick={handleStop}
          disabled={!replaying && recordState !== "recording"}
        >
          <StopIcon size={9} />
          Stop
        </ActionButton>
        <ActionButton onClick={handleLoop} active={loop}>
          <LoopIcon size={10} />
          Loop
        </ActionButton>
        <ActionButton
          onClick={handleClear}
          disabled={recordedNotes.length === 0}
        >
          <TrashIcon size={10} />
          Clear
        </ActionButton>

        <div className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />

        <div className="font-mono text-[8px] uppercase tracking-[0.1em]">
          <span
            className={
              recordState === "recording"
                ? "animate-pulse text-rose"
                : replaying
                  ? "text-lilac"
                  : "text-cream/35"
            }
          >
            {recordState === "recording"
              ? "● Recording"
              : replaying
                ? "Replaying"
                : `${recordedNotes.length} notes captured`}
          </span>
          <span className="ml-2 text-cream/20">
            {length > 0 ? `${length.toFixed(1)} s` : "0.0 s"}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <ActionButton
            onClick={handleMidi}
            disabled={recordedNotes.length === 0}
            title="Export recorded sequence as MIDI"
          >
            <DownloadIcon size={10} />
            MIDI
          </ActionButton>
          <ActionButton
            onClick={() => void handleWav()}
            disabled={recordedNotes.length === 0 || exporting}
            title="Render recorded sequence to WAV"
          >
            <DownloadIcon size={10} />
            {exporting ? "Rendering…" : "WAV"}
          </ActionButton>
        </div>
      </div>

      <div
        className={clsx(
          "mt-2.5 grid gap-2",
          embedded
            ? "grid-cols-1"
            : "h-[112px] grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_0.9fr]",
        )}
      >
        <Cell label="Timeline" meta="30 S" className={embedded ? "h-[86px]" : ""}>
          <Timeline />
        </Cell>
        <Cell label="Waveform" meta="OSC" className={embedded ? "h-[86px]" : ""}>
          <Waveform />
        </Cell>
        <Cell label="Spectrum" meta="FFT" className={embedded ? "h-[86px]" : ""}>
          <Spectrum />
        </Cell>
        <Cell label="Readout" className={embedded ? "h-[120px]" : ""}>
          <Readout />
        </Cell>
      </div>
    </section>
  );
}
