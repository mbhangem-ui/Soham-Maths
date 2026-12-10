"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { Header } from "./Header";
import { LeftPanel } from "./ui/LeftPanel";
import { RightPanel } from "./ui/RightPanel";
import { BottomPanel } from "./ui/BottomPanel";
import { Hud } from "./ui/Hud";
import { MobileDock } from "./MobileDock";
import { useAppStore } from "@/lib/store";
import { getAudioEngine } from "@/lib/audio";

const Scene = dynamic(() => import("./Scene").then((m) => m.Scene), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cream/60" />
    </div>
  ),
});

export function App() {
  const volume = useAppStore((s) => s.audio.volume);
  const audioReady = useAppStore((s) => s.audioReady);

  useEffect(() => {
    if (audioReady) getAudioEngine().setMasterVolume(volume);
  }, [volume, audioReady]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        useAppStore.getState().togglePlaying();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-void text-cream">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -left-1/4 top-[-20%] h-[60vh] w-[60vw] rounded-full bg-[radial-gradient(circle,rgba(110,79,200,0.16),transparent_65%)] blur-2xl" />
        <div className="absolute right-[-10%] top-[30%] h-[50vh] w-[40vw] rounded-full bg-[radial-gradient(circle,rgba(216,70,110,0.08),transparent_65%)] blur-2xl" />
        <div className="absolute bottom-[-20%] left-[30%] h-[50vh] w-[50vw] rounded-full bg-[radial-gradient(circle,rgba(240,160,96,0.05),transparent_65%)] blur-2xl" />
      </div>

      <Header />

      <main className="relative z-10 flex min-h-0 flex-1 gap-2 p-2 pb-[68px] lg:gap-3 lg:p-3">
        <aside className="hidden w-[298px] shrink-0 lg:block xl:w-[320px]">
          <LeftPanel />
        </aside>

        <section className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07050c]">
          <Scene />
          <Hud />
        </section>

        <aside className="hidden w-[298px] shrink-0 lg:block xl:w-[320px]">
          <RightPanel />
        </aside>
      </main>

      <div className="hidden lg:block">
        <BottomPanel />
      </div>

      <MobileDock />
    </div>
  );
}
