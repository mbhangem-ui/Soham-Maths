// Minimal Standard MIDI File encoder (format 0, one track, 120 BPM).
// Notes are converted from their recorded wall-clock timestamps.

import type { RecordedNote } from "./types";

const TICKS_PER_BEAT = 480;
const BPM = 120;
const TICKS_PER_SECOND = TICKS_PER_BEAT * (BPM / 60);

function writeVarLen(value: number, out: number[]): void {
  let buffer = value & 0x7f;
  while ((value >>= 7)) {
    buffer <<= 8;
    buffer |= (value & 0x7f) | 0x80;
  }
  for (;;) {
    out.push(buffer & 0xff);
    if (buffer & 0x80) buffer >>= 8;
    else break;
  }
}

interface MidiEvent {
  tick: number;
  order: number;
  data: number[];
}

export function encodeMidi(notes: RecordedNote[]): Uint8Array {
  const events: MidiEvent[] = [];
  for (const note of notes) {
    const midi = Math.max(
      0,
      Math.min(
        127,
        Math.round(69 + 12 * Math.log2(Math.max(note.frequency, 1) / 440)),
      ),
    );
    const velocity = Math.max(
      1,
      Math.min(127, Math.round(90 * note.velocity + 20)),
    );
    const start = Math.max(0, Math.round(note.time * TICKS_PER_SECOND));
    const end = Math.max(
      start + 10,
      Math.round((note.time + Math.max(note.duration, 0.05)) * TICKS_PER_SECOND),
    );
    events.push({ tick: start, order: 1, data: [0x90, midi, velocity] });
    events.push({ tick: end, order: 0, data: [0x80, midi, 0] });
  }
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);

  const track: number[] = [];
  // Tempo meta event: 500,000 microseconds per beat.
  writeVarLen(0, track);
  track.push(0xff, 0x51, 0x03, 0x07, 0xa1, 0x20);

  let previousTick = 0;
  for (const event of events) {
    writeVarLen(event.tick - previousTick, track);
    track.push(...event.data);
    previousTick = event.tick;
  }
  // End of track.
  writeVarLen(0, track);
  track.push(0xff, 0x2f, 0x00);

  const header = [
    0x4d, 0x54, 0x68, 0x64, // MThd
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00, // format 0
    0x00, 0x01, // one track
    0x01, 0xe0, // 480 division
  ];
  const trackHeader = [
    0x4d, 0x54, 0x72, 0x6b, // MTrk
    (track.length >>> 24) & 0xff,
    (track.length >>> 16) & 0xff,
    (track.length >>> 8) & 0xff,
    track.length & 0xff,
  ];
  return new Uint8Array([...header, ...trackHeader, ...track]);
}
