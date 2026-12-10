"use client";

// Browser-audio bootstrap. Web Audio requires a user gesture, so every entry
// point funnels through ensureAudio().

import { getAudioEngine } from "./audio";
import { useAppStore } from "./store";

export async function ensureAudio(): Promise<boolean> {
  const engine = getAudioEngine();
  const ok = await engine.start();
  const state = useAppStore.getState();
  state.setAudioReady(ok);
  if (ok) {
    engine.setMasterVolume(state.audio.volume);
    engine.setMuted(false);
    if (!state.soundEnabled) state.toggleSound();
  }
  return ok;
}

export async function toggleSoundAction(): Promise<void> {
  const engine = getAudioEngine();
  if (!engine.isStarted()) {
    await ensureAudio();
    return;
  }
  useAppStore.getState().toggleSound();
  engine.setMuted(!useAppStore.getState().soundEnabled);
}
