"use client";

import { useEffect, useState } from "react";
import { useActivePlanet, useAppStore } from "@/lib/store";
import { getSimulation } from "@/lib/simulation";
import { ensureAudio } from "@/lib/audioActions";
import { Dot, Segmented } from "./controls";
import { SoundOffIcon } from "./icons";
import type { Vec3Tuple } from "@/lib/types";

export function Hud() {
  const planet = useActivePlanet();
  const selectedMoonId = useAppStore((s) => s.selectedMoonId);
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const stats = useAppStore((s) => s.stats);
  const audioReady = useAppStore((s) => s.audioReady);
  const [position, setPosition] = useState<Vec3Tuple>([0, 0, 0]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const frame = getSimulation().getFrame(selectedMoonId);
      if (frame) setPosition(frame.position);
    }, 150);
    return () => window.clearInterval(interval);
  }, [selectedMoonId]);

  const moon = planet?.moons.find((m) => m.id === selectedMoonId);

  return (
    <>
      <div className="pointer-events-none absolute inset-2 z-10">
        <span className="absolute left-0 top-0 h-3 w-3 border-l border-t border-cream/15" />
        <span className="absolute right-0 top-0 h-3 w-3 border-r border-t border-cream/15" />
        <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-cream/15" />
        <span className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-cream/15" />
      </div>

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-lilac shadow-glow-sm" />
              <span className="meta">Live Simulation</span>
            </div>
            <div className="mt-1.5 font-display text-xl leading-none tracking-[0.02em] sm:text-2xl">
              {planet?.name.toUpperCase() ?? "—"}
            </div>
            <div className="mt-1.5 text-[8px] uppercase tracking-[0.22em] text-cream/30">
              {planet?.subtitle ?? "No system loaded"}
            </div>
          </div>
          <div className="pointer-events-auto">
            <Segmented
              compact
              options={[
                { value: "axial", label: "Axial" },
                { value: "equatorial", label: "Equatorial" },
                { value: "free", label: "Free" },
              ]}
              value={view}
              onChange={setView}
              className="bg-black/40 backdrop-blur-md"
            />
          </div>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1.5">
            {planet?.moons.map((m) => (
              <div
                key={m.id}
                className={
                  m.id === selectedMoonId
                    ? "flex items-center gap-1.5 text-[8px] uppercase tracking-[0.14em] text-cream/80"
                    : "flex items-center gap-1.5 text-[8px] uppercase tracking-[0.14em] text-cream/30"
                }
              >
                <Dot color={m.color} size={4} />
                {m.name}
                {m.real && (
                  <span className="font-mono text-[7px] text-cream/20">
                    {m.real.periodDays.toFixed(1)}d
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="text-right font-mono text-[7.5px] leading-relaxed text-cream/35 sm:text-[8px]">
            <div>SEL · {moon?.name.toUpperCase() ?? "—"}</div>
            <div>
              POS ·{" "}
              {position.map((value) => value.toFixed(2)).join(" / ")}
            </div>
            <div>
              REF N ·{" "}
              {(moon?.reference.normal ?? [0, 0, 1])
                .map((value) => value.toFixed(1))
                .join(" / ")}
            </div>
            <div>HITS · {String(stats.total).padStart(4, "0")}</div>
          </div>
        </div>
      </div>

      {!audioReady && (
        <button
          type="button"
          onClick={() => void ensureAudio()}
          className="absolute bottom-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-cream/20 bg-black/50 px-4 py-2 text-[8.5px] uppercase tracking-[0.2em] text-cream/60 backdrop-blur-md transition hover:border-cream/50 hover:text-cream lg:bottom-5"
        >
          <SoundOffIcon size={11} />
          Enable audio
        </button>
      )}
    </>
  );
}
