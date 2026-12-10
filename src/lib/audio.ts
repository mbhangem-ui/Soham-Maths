"use client";

// Tone.js audio engine. One polyphonic voice per moon, a shared master
// analyser chain, transport-based sequence replay and offline WAV rendering.

import * as Tone from "tone";
import type { MoonConfig, RecordedNote } from "./types";
import { encodeWav } from "./wav";

type Poly = Tone.PolySynth<Tone.Synth>;

interface Voice {
  synth: Poly;
  signature: string;
}

function volumeToDb(value: number): number {
  const clamped = Math.max(0.001, Math.min(1, value));
  return Tone.gainToDb(clamped) - 6;
}

export class AudioEngine {
  private started = false;
  private master: Tone.Volume | null = null;
  private wave: Tone.Analyser | null = null;
  private fft: Tone.Analyser | null = null;
  private voices = new Map<string, Voice>();
  private masterVolume = 0.65;
  private muted = false;

  isStarted(): boolean {
    return this.started;
  }

  async start(): Promise<boolean> {
    if (this.started) return true;
    try {
      await Tone.start();
    } catch {
      return false;
    }
    const master = new Tone.Volume(volumeToDb(this.masterVolume));
    const limiter = new Tone.Limiter(-1.5);
    const wave = new Tone.Analyser("waveform", 1024);
    const fft = new Tone.Analyser("fft", 256);
    master.chain(limiter, wave, fft, Tone.Destination);
    this.master = master;
    this.wave = wave;
    this.fft = fft;
    this.started = true;
    return true;
  }

  setMasterVolume(value: number): void {
    this.masterVolume = value;
    if (this.master && !this.muted) {
      this.master.volume.rampTo(volumeToDb(value), 0.08);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) {
      this.master.volume.value = muted
        ? -Infinity
        : volumeToDb(this.masterVolume);
    }
  }

  private getVoice(moon: MoonConfig): Voice {
    if (!this.master) {
      throw new Error("Audio engine not started");
    }
    let voice = this.voices.get(moon.id);
    if (!voice) {
      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: moon.voice.waveform },
        envelope: {
          attack: moon.voice.attack,
          decay: 0.2,
          sustain: 0.35,
          release: moon.voice.release,
        },
      }).connect(this.master);
      synth.maxPolyphony = 8;
      voice = { synth, signature: "" };
      this.voices.set(moon.id, voice);
    }
    const signature = `${moon.voice.waveform}-${moon.voice.attack}-${moon.voice.release}`;
    if (signature !== voice.signature) {
      voice.synth.set({
        oscillator: { type: moon.voice.waveform },
        envelope: {
          attack: moon.voice.attack,
          decay: 0.2,
          sustain: 0.35,
          release: moon.voice.release,
        },
      });
      voice.signature = signature;
    }
    return voice;
  }

  trigger(params: {
    moon: MoonConfig;
    frequency: number;
    duration: number;
    velocity?: number;
    time?: number;
  }): void {
    if (!this.started) return;
    try {
      const voice = this.getVoice(params.moon);
      const time = params.time ?? Tone.now() + 0.02;
      voice.synth.triggerAttackRelease(
        params.frequency,
        Math.max(0.05, params.duration),
        time,
        Math.max(0.02, Math.min(1, params.velocity ?? params.moon.voice.gain)),
      );
    } catch {
      // A failed note must never break the simulation loop.
    }
  }

  getWaveform(): Float32Array | null {
    if (!this.wave) return null;
    const value = this.wave.getValue();
    return value instanceof Float32Array ? value : null;
  }

  getSpectrum(): Float32Array | null {
    if (!this.fft) return null;
    const value = this.fft.getValue();
    return value instanceof Float32Array ? value : null;
  }

  /** Drop voices whose moons no longer exist. */
  prune(validIds: Set<string>): void {
    for (const [id, voice] of Array.from(this.voices.entries())) {
      if (!validIds.has(id)) {
        voice.synth.dispose();
        this.voices.delete(id);
      }
    }
  }

  playRecording(
    notes: RecordedNote[],
    loop: boolean,
    getMoon: (moonId: string) => MoonConfig | undefined,
  ): number {
    if (!this.started || notes.length === 0) return 0;
    const transport = Tone.Transport;
    transport.stop();
    transport.cancel();
    transport.loop = loop;
    transport.loopStart = 0;
    const end =
      Math.max(...notes.map((n) => n.time + n.duration + n.release)) + 0.5;
    transport.loopEnd = end;
    for (const note of notes) {
      transport.schedule((time) => {
        const moon = getMoon(note.moonId);
        if (!moon) return;
        try {
          this.getVoice(moon).synth.triggerAttackRelease(
            note.frequency,
            note.duration,
            time,
            note.velocity,
          );
        } catch {
          // ignore
        }
      }, note.time);
    }
    transport.start("+0.05");
    return end;
  }

  stopRecordingPlayback(): void {
    const transport = Tone.Transport;
    transport.stop();
    transport.cancel();
    transport.position = 0;
  }

  setReplayLoop(loop: boolean): void {
    Tone.Transport.loop = loop;
  }

  async renderRecordingToWav(notes: RecordedNote[]): Promise<Blob | null> {
    if (notes.length === 0) return null;
    const end =
      Math.max(...notes.map((n) => n.time + n.duration + n.release)) + 0.5;
    const rendered = await Tone.Offline(() => {
      const limiter = new Tone.Limiter(-2).toDestination();
      const synths = new Map<string, Poly>();
      const getSynth = (note: RecordedNote): Poly => {
        const key = `${note.waveform}-${note.attack}-${note.release}`;
        let synth = synths.get(key);
        if (!synth) {
          synth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: note.waveform },
            envelope: {
              attack: note.attack,
              decay: 0.2,
              sustain: 0.35,
              release: note.release,
            },
          }).connect(limiter);
          synth.maxPolyphony = 16;
          synths.set(key, synth);
        }
        return synth;
      };
      for (const note of notes) {
        getSynth(note).triggerAttackRelease(
          note.frequency,
          note.duration,
          note.time,
          note.velocity,
        );
      }
    }, end);
    const audioBuffer = rendered.get() as AudioBuffer;
    const channel = audioBuffer.getChannelData(0);
    // Gentle peak normalisation keeps the exported file clip-free.
    let peak = 0;
    for (let i = 0; i < channel.length; i++) {
      peak = Math.max(peak, Math.abs(channel[i]));
    }
    const gain = peak > 0.9 ? 0.9 / peak : 1;
    const samples =
      gain === 1 ? channel : channel.map((sample) => sample * gain);
    const wav = encodeWav(samples, audioBuffer.sampleRate);
    return new Blob([wav], { type: "audio/wav" });
  }
}

let instance: AudioEngine | null = null;

export function getAudioEngine(): AudioEngine {
  if (!instance) instance = new AudioEngine();
  return instance;
}
