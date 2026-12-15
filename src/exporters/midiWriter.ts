import { GeneratedArrangement, GenrePreset, TrackRole } from '../audio/genres';

const PPQ = 480; // Ticks per quarter note

function writeVarLen(value: number): number[] {
  let buffer = value & 0x7f;
  const bytes: number[] = [];
  while ((value >>= 7) > 0) {
    buffer <<= 8;
    buffer |= (value & 0x7f) | 0x80;
  }
  while (true) {
    bytes.push(buffer & 0xff);
    if (buffer & 0x80) {
      buffer >>= 8;
    } else {
      break;
    }
  }
  return bytes;
}

function uint32BE(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}

function uint16BE(n: number): number[] {
  return [(n >>> 8) & 0xff, n & 0xff];
}

function asciiBytes(str: string): number[] {
  return Array.from(str).map((c) => c.charCodeAt(0) & 0x7f);
}

function buildTrackChunk(events: { tick: number; bytes: number[] }[]): number[] {
  events.sort((a, b) => a.tick - b.tick);
  const trackData: number[] = [];
  let lastTick = 0;

  for (const ev of events) {
    const delta = Math.max(0, ev.tick - lastTick);
    lastTick = ev.tick;
    trackData.push(...writeVarLen(delta), ...ev.bytes);
  }

  // End of track meta event
  trackData.push(0x00, 0xff, 0x2f, 0x00);

  return [...asciiBytes('MTrk'), ...uint32BE(trackData.length), ...trackData];
}

/**
 * Generates a valid Standard MIDI File (Format 1, multi-track) containing
 * Tempo Map + Chords + Melody + Bass + Drums across the full song structure.
 * Ready to drag-and-drop directly into Ableton Live Arrangement or Session View.
 */
export function buildMidiFileBytes(
  genre: GenrePreset,
  arrangement: GeneratedArrangement,
  bpm: number
): Uint8Array {
  const trackOrder: { role: TrackRole; label: string; channel: number }[] = [
    { role: 'chords', label: `${genre.name} - Chords`, channel: 0 },
    { role: 'melody', label: `${genre.name} - Melody`, channel: 1 },
    { role: 'bass', label: `${genre.name} - Bass`, channel: 2 },
    { role: 'drums', label: `${genre.name} - Drums`, channel: 9 },
  ];

  // Track 0: Conductor / Tempo Track
  const microsecondsPerBeat = Math.round(60_000_000 / bpm);
  const tempoBytes = [
    0xff,
    0x51,
    0x03,
    (microsecondsPerBeat >> 16) & 0xff,
    (microsecondsPerBeat >> 8) & 0xff,
    microsecondsPerBeat & 0xff,
  ];
  const nameBytes = asciiBytes(genre.deviceTitle);
  const conductorEvents: { tick: number; bytes: number[] }[] = [
    { tick: 0, bytes: [0xff, 0x03, nameBytes.length, ...nameBytes] },
    { tick: 0, bytes: tempoBytes },
    { tick: 0, bytes: [0xff, 0x58, 0x04, 4, 2, 24, 8] }, // 4/4 time
  ];

  // Add arrangement section markers
  for (const sec of arrangement.sectionOffsets) {
    const marker = asciiBytes(sec.section.name);
    conductorEvents.push({
      tick: Math.round(sec.startBar * 4 * PPQ),
      bytes: [0xff, 0x06, marker.length, ...marker],
    });
  }

  const tracks: number[][] = [buildTrackChunk(conductorEvents)];

  for (const t of trackOrder) {
    const noteEvents = arrangement.events.filter((e) => e.track === t.role);
    if (noteEvents.length === 0) continue;

    const rawEvents: { tick: number; bytes: number[] }[] = [];
    const tName = asciiBytes(t.label);
    rawEvents.push({ tick: 0, bytes: [0xff, 0x03, tName.length, ...tName] });

    for (const n of noteEvents) {
      const startTick = Math.max(0, Math.round(n.startBeat * PPQ));
      const endTick = Math.max(startTick + 15, Math.round((n.startBeat + n.durationBeats) * PPQ));
      const pitch = Math.max(0, Math.min(127, Math.round(n.pitch)));
      const vel = Math.max(1, Math.min(127, Math.round(n.velocity)));
      rawEvents.push({ tick: startTick, bytes: [0x90 | t.channel, pitch, vel] });
      rawEvents.push({ tick: endTick, bytes: [0x80 | t.channel, pitch, 0x00] });
    }

    tracks.push(buildTrackChunk(rawEvents));
  }

  const header = [
    ...asciiBytes('MThd'),
    ...uint32BE(6),
    ...uint16BE(1), // Format 1 multi-track
    ...uint16BE(tracks.length),
    ...uint16BE(PPQ),
  ];

  const allBytes = [...header, ...tracks.flat()];
  return new Uint8Array(allBytes);
}
