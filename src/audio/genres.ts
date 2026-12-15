export type GenreId =
  | 'ambient'
  | 'lofi'
  | 'neoclassical'
  | 'folk'
  | 'bossa'
  | 'newage';

export type TrackRole = 'chords' | 'melody' | 'bass' | 'drums';

export interface SectionSpec {
  id: string;
  name: string;
  bars: number;
  energy: number; // 0.1 to 1.0
  activeTracks: TrackRole[];
  description: string;
}

export interface ChordStep {
  roman: string;
  intervals: number[]; // semitones from root of chord
  rootOffset: number;  // semitones from song key root
  bars: number;
}

export interface M4LObjectNode {
  id: string;
  label: string;
  maxClass: string;
  x: number;
  y: number;
  role: 'control' | 'logic' | 'midi' | 'dsp' | 'liveapi';
  detail: string;
}

export interface M4LPatchConnection {
  from: string;
  to: string;
  outlet: number;
  inlet: number;
}

export interface GenrePreset {
  id: GenreId;
  name: string;
  deviceTitle: string;
  m4lDeviceType: 'Max MIDI Effect' | 'Max Instrument' | 'Max Audio Effect';
  summary: string;
  defaultBpm: number;
  bpmRange: [number, number];
  defaultRoot: number; // MIDI note 0-11 (C=0)
  scaleName: string;
  scaleIntervals: number[];
  swing: number; // 0 to 0.35
  defaultWarmth: number; // 0 to 1
  defaultReverb: number; // 0 to 1
  defaultDensity: number; // 0 to 1
  defaultHumanize: number; // 0 to 1
  textureType: 'rain' | 'vinyl' | 'ocean' | 'air';
  defaultTextureLevel: number;
  chordSynth: 'pad' | 'rhodes' | 'feltpiano' | 'nylon' | 'harp';
  melodySynth: 'shimmer' | 'bell' | 'cello' | 'pluck' | 'flute';
  drumStyle: 'none' | 'lofi' | 'brush' | 'bossa';
  chordProgressionA: ChordStep[];
  chordProgressionB: ChordStep[];
  sections: SectionSpec[];
  abletonRoutingTips: string[];
  recommendedLiveDevices: string[];
  m4lNodes: M4LObjectNode[];
  m4lConnections: M4LPatchConnection[];
}

export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export const GENRE_PRESETS: Record<GenreId, GenrePreset> = {
  ambient: {
    id: 'ambient',
    name: 'Ambient & Drone',
    deviceTitle: 'Drift Field M4L',
    m4lDeviceType: 'Max MIDI Effect',
    summary: 'Beatless atmospheric pads, slow Lydian harmonic drift, and generative shimmer MIDI for Drift or Wavetable.',
    defaultBpm: 58,
    bpmRange: [45, 72],
    defaultRoot: 2, // D
    scaleName: 'Lydian',
    scaleIntervals: [0, 2, 4, 6, 7, 9, 11],
    swing: 0,
    defaultWarmth: 0.48,
    defaultReverb: 0.88,
    defaultDensity: 0.45,
    defaultHumanize: 0.65,
    textureType: 'rain',
    defaultTextureLevel: 0.35,
    chordSynth: 'pad',
    melodySynth: 'shimmer',
    drumStyle: 'none',
    chordProgressionA: [
      { roman: 'Imaj9', rootOffset: 0, intervals: [0, 7, 11, 14, 16], bars: 4 },
      { roman: 'II6/9', rootOffset: 2, intervals: [0, 7, 11, 14, 18], bars: 4 },
    ],
    chordProgressionB: [
      { roman: 'vim11', rootOffset: 9, intervals: [0, 7, 10, 14, 17], bars: 4 },
      { roman: 'IVmaj7#11', rootOffset: 5, intervals: [0, 7, 11, 16, 18], bars: 4 },
    ],
    sections: [
      { id: 'intro', name: 'Fade-In Drone', bars: 8, energy: 0.25, activeTracks: ['chords'], description: 'Sustained root & fifth pad over soft rain ambience.' },
      { id: 'bloom', name: 'Harmonic Bloom', bars: 12, energy: 0.52, activeTracks: ['chords', 'melody'], description: 'Slow Lydian extensions with sparse high shimmer notes.' },
      { id: 'swell', name: 'Luminous Swell', bars: 16, energy: 0.78, activeTracks: ['chords', 'melody', 'bass'], description: 'Deep sub-octave anchor joins open harmonic swells.' },
      { id: 'outro', name: 'Stillness Outro', bars: 12, energy: 0.22, activeTracks: ['chords'], description: 'Sub and melody recede back into the ambient rain bed.' },
    ],
    abletonRoutingTips: [
      'Place on a MIDI track before Wavetable or Drift, followed by Ableton Hybrid Reverb (Shimmer mode).',
      'Automate the Warmth macro slowly over 32 bars using Live Modulation or LFO.',
      'Set Clip Launch Mode to Legato and enable Warp / Repitch on the accompanying texture track.',
    ],
    recommendedLiveDevices: ['Wavetable', 'Drift', 'Hybrid Reverb', 'Echo', 'Auto Filter'],
    m4lNodes: [
      { id: 'n1', label: 'live.thisdevice', maxClass: 'live.thisdevice', x: 30, y: 28, role: 'liveapi', detail: 'Syncs patch initialization with Ableton transport' },
      { id: 'n2', label: 'metro 4n @active 1', maxClass: 'metro', x: 210, y: 28, role: 'logic', detail: 'Host-locked quarter-note pulse clock' },
      { id: 'n3', label: 'live.dial Warmth', maxClass: 'live.dial', x: 390, y: 28, role: 'control', detail: 'Automatable Ableton parameter controlling filter & drift' },
      { id: 'n4', label: 'js relax_engine.js', maxClass: 'js', x: 210, y: 120, role: 'logic', detail: 'Generates Lydian drone voicings & sparse shimmer notes' },
      { id: 'n5', label: 'makenote 64 3800', maxClass: 'makenote', x: 110, y: 215, role: 'midi', detail: 'Formats overlapping sustained MIDI notes' },
      { id: 'n6', label: 'noise~ + lores~', maxClass: 'lores~', x: 350, y: 215, role: 'dsp', detail: 'Procedural filtered rain noise generator' },
      { id: 'n7', label: 'midiout / plugout~', maxClass: 'plugout~', x: 210, y: 305, role: 'midi', detail: 'Outputs MIDI to Ableton instrument & audio bed' },
    ],
    m4lConnections: [
      { from: 'n1', to: 'n2', outlet: 0, inlet: 0 },
      { from: 'n2', to: 'n4', outlet: 0, inlet: 0 },
      { from: 'n3', to: 'n4', outlet: 0, inlet: 1 },
      { from: 'n3', to: 'n6', outlet: 0, inlet: 1 },
      { from: 'n4', to: 'n5', outlet: 0, inlet: 0 },
      { from: 'n5', to: 'n7', outlet: 0, inlet: 0 },
      { from: 'n6', to: 'n7', outlet: 0, inlet: 1 },
    ],
  },

  lofi: {
    id: 'lofi',
    name: 'Lo-fi Hip-Hop',
    deviceTitle: 'Dusty Tape Chords M4L',
    m4lDeviceType: 'Max MIDI Effect',
    summary: 'Swung 74 BPM boom-bap pocket with warm Rhodes ii-V-I-vi jazz chords and dusty vinyl crackle.',
    defaultBpm: 74,
    bpmRange: [64, 88],
    defaultRoot: 5, // F
    scaleName: 'Dorian',
    scaleIntervals: [0, 2, 3, 5, 7, 9, 10],
    swing: 0.22,
    defaultWarmth: 0.42,
    defaultReverb: 0.45,
    defaultDensity: 0.65,
    defaultHumanize: 0.72,
    textureType: 'vinyl',
    defaultTextureLevel: 0.42,
    chordSynth: 'rhodes',
    melodySynth: 'bell',
    drumStyle: 'lofi',
    chordProgressionA: [
      { roman: 'ii9', rootOffset: 2, intervals: [0, 3, 7, 10, 14], bars: 1 },
      { roman: 'V13', rootOffset: 7, intervals: [0, 4, 10, 14, 21], bars: 1 },
      { roman: 'Imaj9', rootOffset: 0, intervals: [0, 4, 7, 11, 14], bars: 1 },
      { roman: 'vi9', rootOffset: 9, intervals: [0, 3, 7, 10, 14], bars: 1 },
    ],
    chordProgressionB: [
      { roman: 'IVmaj9', rootOffset: 5, intervals: [0, 4, 7, 11, 14], bars: 1 },
      { roman: 'iv6', rootOffset: 5, intervals: [0, 3, 7, 9], bars: 1 },
      { roman: 'iii7', rootOffset: 4, intervals: [0, 3, 7, 10], bars: 1 },
      { roman: 'VI7alt', rootOffset: 9, intervals: [0, 4, 10, 13], bars: 1 },
    ],
    sections: [
      { id: 'intro', name: 'Vinyl Intro', bars: 4, energy: 0.35, activeTracks: ['chords'], description: 'Warm filtered Rhodes chords over subtle vinyl dust.' },
      { id: 'grooveA', name: 'Main Groove A', bars: 16, energy: 0.78, activeTracks: ['chords', 'bass', 'drums'], description: 'Laid-back swung kick/snare pocket with sub bass.' },
      { id: 'break', name: 'Tape Breakdown', bars: 8, energy: 0.45, activeTracks: ['chords', 'melody'], description: 'Drums drop out while delicate bell motif floats above.' },
      { id: 'grooveB', name: 'Main Groove B', bars: 8, energy: 0.88, activeTracks: ['chords', 'melody', 'bass', 'drums'], description: 'Full chillhop arrangement with Rhodes, bells, and groove.' },
      { id: 'outro', name: 'Tape Stop Outro', bars: 4, energy: 0.28, activeTracks: ['chords', 'bass'], description: 'Beats exit cleanly, leaving warm chord decay and crackle.' },
    ],
    abletonRoutingTips: [
      'Route MIDI output to Ableton Electric or Rhodes rack, and follow with Vinyl Distortion + Echo.',
      'Send drums to a Drum Rack with transient softening and an Auto Filter at ~6.5 kHz.',
      'Use the LiveAPI Export button in this device to write a 16-bar clip straight into Session View.',
    ],
    recommendedLiveDevices: ['Electric', 'Drum Rack', 'Vinyl Distortion', 'Saturator', 'Redux'],
    m4lNodes: [
      { id: 'n1', label: 'transport / plugsync~', maxClass: 'plugsync~', x: 30, y: 28, role: 'liveapi', detail: 'Locks swing grid to Ableton Live bar/beat clock' },
      { id: 'n2', label: 'metro 16n @active 1', maxClass: 'metro', x: 210, y: 28, role: 'logic', detail: '16th-note step clock with swing offset' },
      { id: 'n3', label: 'live.dial Humanize', maxClass: 'live.dial', x: 390, y: 28, role: 'control', detail: 'Randomizes velocity & micro-timing in milliseconds' },
      { id: 'n4', label: 'js lofi_chords.js', maxClass: 'js', x: 210, y: 120, role: 'logic', detail: 'Builds ii-V-I-vi jazz voicings and boom-bap triggers' },
      { id: 'n5', label: 'pipe + delay', maxClass: 'pipe', x: 110, y: 215, role: 'midi', detail: 'Applies laid-back snare & chord strum micro-delays' },
      { id: 'n6', label: 'live.object create_clip', maxClass: 'live.object', x: 350, y: 215, role: 'liveapi', detail: 'Writes generated chords directly into Live clip slots' },
      { id: 'n7', label: 'midiout', maxClass: 'midiout', x: 210, y: 305, role: 'midi', detail: 'Streams live MIDI to Ableton Electric / Drum Rack' },
    ],
    m4lConnections: [
      { from: 'n1', to: 'n2', outlet: 0, inlet: 0 },
      { from: 'n2', to: 'n4', outlet: 0, inlet: 0 },
      { from: 'n3', to: 'n4', outlet: 0, inlet: 1 },
      { from: 'n4', to: 'n5', outlet: 0, inlet: 0 },
      { from: 'n4', to: 'n6', outlet: 1, inlet: 0 },
      { from: 'n5', to: 'n7', outlet: 0, inlet: 0 },
    ],
  },

  neoclassical: {
    id: 'neoclassical',
    name: 'Neo-Classical Piano',
    deviceTitle: 'Felt Chamber M4L',
    m4lDeviceType: 'Max MIDI Effect',
    summary: 'Intimate felt-piano arpeggios, expressive rubato phrasing, and warm cello sustain for quiet reflection.',
    defaultBpm: 66,
    bpmRange: [50, 84],
    defaultRoot: 9, // A
    scaleName: 'Natural Minor',
    scaleIntervals: [0, 2, 3, 5, 7, 8, 10],
    swing: 0.04,
    defaultWarmth: 0.55,
    defaultReverb: 0.72,
    defaultDensity: 0.6,
    defaultHumanize: 0.8,
    textureType: 'air',
    defaultTextureLevel: 0.2,
    chordSynth: 'feltpiano',
    melodySynth: 'cello',
    drumStyle: 'none',
    chordProgressionA: [
      { roman: 'i9', rootOffset: 0, intervals: [0, 7, 12, 14, 15], bars: 2 },
      { roman: 'VI', rootOffset: 8, intervals: [0, 7, 12, 16, 19], bars: 2 },
      { roman: 'III', rootOffset: 3, intervals: [0, 7, 12, 16, 19], bars: 2 },
      { roman: 'VII6', rootOffset: 10, intervals: [0, 7, 12, 16, 19], bars: 2 },
    ],
    chordProgressionB: [
      { roman: 'iv7', rootOffset: 5, intervals: [0, 7, 12, 15, 19], bars: 2 },
      { roman: 'i/III', rootOffset: 0, intervals: [3, 7, 12, 15, 19], bars: 2 },
      { roman: 'VIIsus4', rootOffset: 10, intervals: [0, 5, 7, 12, 14], bars: 2 },
      { roman: 'V7sus4', rootOffset: 7, intervals: [0, 5, 7, 12, 14], bars: 2 },
    ],
    sections: [
      { id: 'themeA', name: 'Felt Theme A', bars: 8, energy: 0.35, activeTracks: ['chords'], description: 'Close-mic repeating left-hand arpeggios.' },
      { id: 'melody', name: 'Singing Cello', bars: 12, energy: 0.6, activeTracks: ['chords', 'melody'], description: 'Expressive string motif floats above piano pulse.' },
      { id: 'lift', name: 'Emotional Lift', bars: 12, energy: 0.85, activeTracks: ['chords', 'melody', 'bass'], description: 'Deep cello bass octaves expand the dynamic range.' },
      { id: 'return', name: 'Quiet Return', bars: 8, energy: 0.4, activeTracks: ['chords', 'melody'], description: 'Dynamic drops back to intimate chamber voicing.' },
      { id: 'cadence', name: 'Suspended Cadence', bars: 4, energy: 0.2, activeTracks: ['chords'], description: 'Gentle unresolved ninth lingers into hall reverb.' },
    ],
    abletonRoutingTips: [
      'Route channel 1 to Spitfire LABS Soft Piano / Ableton Grand Piano with Soft Pedal engaged.',
      'Route channel 2 (Melody/Bass) to a warm solo cello patch with slow attack (~120 ms).',
      'Use Expression Control in Ableton to map Velocity to Low-Pass Filter for realistic felt dynamics.',
    ],
    recommendedLiveDevices: ['Grand Piano', 'Tension', 'Hybrid Reverb', 'Expression Control', 'Utility'],
    m4lNodes: [
      { id: 'n1', label: 'live.thisdevice', maxClass: 'live.thisdevice', x: 30, y: 28, role: 'liveapi', detail: 'Initializes felt piano voicing parameters' },
      { id: 'n2', label: 'metro 8n @active 1', maxClass: 'metro', x: 210, y: 28, role: 'logic', detail: 'Eighth-note arpeggio pulse generator' },
      { id: 'n3', label: 'live.dial Rubato', maxClass: 'live.dial', x: 390, y: 28, role: 'control', detail: 'Applies expressive timing push-pull per phrase' },
      { id: 'n4', label: 'js felt_arpeggiator.js', maxClass: 'js', x: 210, y: 120, role: 'logic', detail: 'Generates 1-5-9 piano patterns & cello counterline' },
      { id: 'n5', label: 'velocity curve', maxClass: 'table', x: 110, y: 215, role: 'midi', detail: 'Keeps MIDI velocity in soft 28–68 felt range' },
      { id: 'n6', label: 'makenote 52 950', maxClass: 'makenote', x: 350, y: 215, role: 'midi', detail: 'Sustains pedal-like overlapping note tails' },
      { id: 'n7', label: 'midiout', maxClass: 'midiout', x: 210, y: 305, role: 'midi', detail: 'Sends multi-channel MIDI to Piano & Strings tracks' },
    ],
    m4lConnections: [
      { from: 'n1', to: 'n2', outlet: 0, inlet: 0 },
      { from: 'n2', to: 'n4', outlet: 0, inlet: 0 },
      { from: 'n3', to: 'n4', outlet: 0, inlet: 1 },
      { from: 'n4', to: 'n5', outlet: 0, inlet: 0 },
      { from: 'n5', to: 'n6', outlet: 0, inlet: 0 },
      { from: 'n6', to: 'n7', outlet: 0, inlet: 0 },
    ],
  },

  folk: {
    id: 'folk',
    name: 'Acoustic & Indie Folk',
    deviceTitle: 'Timber Fingerpick M4L',
    m4lDeviceType: 'Max MIDI Effect',
    summary: 'Open-string acoustic guitar fingerpicking, warm sus2/add9 chords, upright bass, and soft brush pulse.',
    defaultBpm: 82,
    bpmRange: [68, 96],
    defaultRoot: 7, // G
    scaleName: 'Major',
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11],
    swing: 0.08,
    defaultWarmth: 0.62,
    defaultReverb: 0.42,
    defaultDensity: 0.68,
    defaultHumanize: 0.68,
    textureType: 'air',
    defaultTextureLevel: 0.18,
    chordSynth: 'nylon',
    melodySynth: 'pluck',
    drumStyle: 'brush',
    chordProgressionA: [
      { roman: 'Iadd9', rootOffset: 0, intervals: [0, 7, 12, 14, 16], bars: 1 },
      { roman: 'vi7', rootOffset: 9, intervals: [0, 7, 10, 12, 15], bars: 1 },
      { roman: 'IVadd9', rootOffset: 5, intervals: [0, 7, 12, 14, 16], bars: 1 },
      { roman: 'Vsus4', rootOffset: 7, intervals: [0, 5, 7, 12, 14], bars: 1 },
    ],
    chordProgressionB: [
      { roman: 'ii7', rootOffset: 2, intervals: [0, 7, 10, 12, 15], bars: 1 },
      { roman: 'iii7', rootOffset: 4, intervals: [0, 7, 10, 12, 15], bars: 1 },
      { roman: 'IVmaj7', rootOffset: 5, intervals: [0, 7, 11, 12, 16], bars: 1 },
      { roman: 'V6', rootOffset: 7, intervals: [0, 4, 7, 9, 12], bars: 1 },
    ],
    sections: [
      { id: 'intro', name: 'Guitar Intro', bars: 4, energy: 0.35, activeTracks: ['chords'], description: 'Intimate fingerpicked open acoustic voicings.' },
      { id: 'verse', name: 'Warm Verse', bars: 12, energy: 0.6, activeTracks: ['chords', 'bass'], description: 'Root upright bass enters beneath guitar pattern.' },
      { id: 'refrain', name: 'Gentle Refrain', bars: 8, energy: 0.85, activeTracks: ['chords', 'melody', 'bass', 'drums'], description: 'Soft brush groove and acoustic lead counter-melody.' },
      { id: 'bridge', name: 'Reflective Bridge', bars: 8, energy: 0.55, activeTracks: ['chords', 'melody', 'bass'], description: 'Drums step back for minor-seventh harmonic turn.' },
      { id: 'outro', name: 'Harmonic Outro', bars: 8, energy: 0.3, activeTracks: ['chords'], description: 'Guitar slows into clean open-string cadence.' },
    ],
    abletonRoutingTips: [
      'Route to Ableton Tension (Nylon Guitar preset) or an acoustic guitar Kontakt library.',
      'Add a subtle Room Reverb (decay ~1.1 s) and light Glue Compressor (2:1) for woody warmth.',
      'Pan the guitar slightly left (-12) and the pluck lead slightly right (+14) for stereo width.',
    ],
    recommendedLiveDevices: ['Tension', 'Simpler', 'Glue Compressor', 'Reverb', 'EQ Eight'],
    m4lNodes: [
      { id: 'n1', label: 'plugsync~', maxClass: 'plugsync~', x: 30, y: 28, role: 'liveapi', detail: 'Syncs fingerpicking pattern to Ableton bar phase' },
      { id: 'n2', label: 'metro 8n @active 1', maxClass: 'metro', x: 210, y: 28, role: 'logic', detail: 'Eighth-note Travis-picking step driver' },
      { id: 'n3', label: 'live.dial Strum', maxClass: 'live.dial', x: 390, y: 28, role: 'control', detail: 'Adjusts string-to-string pluck timing offset' },
      { id: 'n4', label: 'js folk_picker.js', maxClass: 'js', x: 210, y: 120, role: 'logic', detail: 'Maps chord intervals to 6-string fingerpicking order' },
      { id: 'n5', label: 'pipe 14', maxClass: 'pipe', x: 110, y: 215, role: 'midi', detail: 'Simulates thumb-to-finger string delay' },
      { id: 'n6', label: 'makenote 60 650', maxClass: 'makenote', x: 350, y: 215, role: 'midi', detail: 'Lets open strings ring naturally across beats' },
      { id: 'n7', label: 'midiout', maxClass: 'midiout', x: 210, y: 305, role: 'midi', detail: 'Outputs guitar, upright bass, and brush tracks' },
    ],
    m4lConnections: [
      { from: 'n1', to: 'n2', outlet: 0, inlet: 0 },
      { from: 'n2', to: 'n4', outlet: 0, inlet: 0 },
      { from: 'n3', to: 'n4', outlet: 0, inlet: 1 },
      { from: 'n4', to: 'n5', outlet: 0, inlet: 0 },
      { from: 'n5', to: 'n6', outlet: 0, inlet: 0 },
      { from: 'n6', to: 'n7', outlet: 0, inlet: 0 },
    ],
  },

  bossa: {
    id: 'bossa',
    name: 'Bossa Nova & Smooth Jazz',
    deviceTitle: 'Ipanema Clave M4L',
    m4lDeviceType: 'Max MIDI Effect',
    summary: 'Syncopated 3-2 Bossa nylon-guitar comping, walking bass, shaker/rimshot groove, and mellow flute lead.',
    defaultBpm: 96,
    bpmRange: [84, 114],
    defaultRoot: 0, // C
    scaleName: 'Major',
    scaleIntervals: [0, 2, 4, 5, 7, 9, 11],
    swing: 0.06,
    defaultWarmth: 0.68,
    defaultReverb: 0.38,
    defaultDensity: 0.72,
    defaultHumanize: 0.55,
    textureType: 'air',
    defaultTextureLevel: 0.14,
    chordSynth: 'nylon',
    melodySynth: 'flute',
    drumStyle: 'bossa',
    chordProgressionA: [
      { roman: 'Imaj9', rootOffset: 0, intervals: [0, 4, 7, 11, 14], bars: 1 },
      { roman: 'VI7b13', rootOffset: 9, intervals: [0, 4, 10, 14, 20], bars: 1 },
      { roman: 'ii9', rootOffset: 2, intervals: [0, 3, 7, 10, 14], bars: 1 },
      { roman: 'V13', rootOffset: 7, intervals: [0, 4, 10, 14, 21], bars: 1 },
    ],
    chordProgressionB: [
      { roman: 'IVmaj9', rootOffset: 5, intervals: [0, 4, 7, 11, 14], bars: 1 },
      { roman: 'iv9', rootOffset: 5, intervals: [0, 3, 7, 10, 14], bars: 1 },
      { roman: 'iii7', rootOffset: 4, intervals: [0, 3, 7, 10, 14], bars: 1 },
      { roman: 'VI7alt', rootOffset: 9, intervals: [0, 4, 10, 13, 15], bars: 1 },
    ],
    sections: [
      { id: 'intro', name: 'Clave & Nylon Intro', bars: 4, energy: 0.42, activeTracks: ['chords', 'drums'], description: 'Syncopated nylon comping with soft shaker and rimshot.' },
      { id: 'sectionA', name: 'A Section Groove', bars: 12, energy: 0.72, activeTracks: ['chords', 'bass', 'drums'], description: 'Root-fifth Bossa bass anchors extended jazz chords.' },
      { id: 'bridge', name: 'B Section Bridge', bars: 8, energy: 0.85, activeTracks: ['chords', 'melody', 'bass', 'drums'], description: 'Smooth IVmaj9 to iv9 modulation with mellow flute lead.' },
      { id: 'solo', name: 'Flute & Rhodes Lead', bars: 12, energy: 0.78, activeTracks: ['chords', 'melody', 'bass', 'drums'], description: 'Relaxed melodic phrasing over the A turnaround.' },
      { id: 'outro', name: 'Turnaround Outro', bars: 4, energy: 0.32, activeTracks: ['chords', 'bass'], description: 'Clean ii9–V13–Imaj9 resolution.' },
    ],
    abletonRoutingTips: [
      'Route Chords to a Nylon Guitar or Electric Piano, and Drums to a soft Latin percussion kit.',
      'Use Ableton Groove Pool (MPC 54% or gentle straight 16th humanize) for acoustic feel.',
      'Keep bass dry and centered while adding short plate reverb to rimshots and flute.',
    ],
    recommendedLiveDevices: ['Electric', 'Collision', 'Drum Rack', 'Channel EQ', 'Reverb'],
    m4lNodes: [
      { id: 'n1', label: 'plugsync~', maxClass: 'plugsync~', x: 30, y: 28, role: 'liveapi', detail: 'Tracks 2-bar 3-2 Bossa clave cycle in Live' },
      { id: 'n2', label: 'metro 8n @active 1', maxClass: 'metro', x: 210, y: 28, role: 'logic', detail: 'Syncopated 8th/16th Bossa rhythm generator' },
      { id: 'n3', label: 'live.tab Clave', maxClass: 'live.tab', x: 390, y: 28, role: 'control', detail: 'Switches between 3-2 and 2-3 Bossa comping patterns' },
      { id: 'n4', label: 'js bossa_clave.js', maxClass: 'js', x: 210, y: 120, role: 'logic', detail: 'Outputs jazz chord extensions, root-5 bass, and rim clicks' },
      { id: 'n5', label: 'counter 0 15', maxClass: 'counter', x: 110, y: 215, role: 'logic', detail: 'Tracks 2-bar rhythmic clave index' },
      { id: 'n6', label: 'makenote 58 280', maxClass: 'makenote', x: 350, y: 215, role: 'midi', detail: 'Short staccato & long sustained comping articulation' },
      { id: 'n7', label: 'midiout', maxClass: 'midiout', x: 210, y: 305, role: 'midi', detail: 'Feeds Live Nylon Guitar, Bass, and Percussion tracks' },
    ],
    m4lConnections: [
      { from: 'n1', to: 'n2', outlet: 0, inlet: 0 },
      { from: 'n2', to: 'n5', outlet: 0, inlet: 0 },
      { from: 'n5', to: 'n4', outlet: 0, inlet: 0 },
      { from: 'n3', to: 'n4', outlet: 0, inlet: 1 },
      { from: 'n4', to: 'n6', outlet: 0, inlet: 0 },
      { from: 'n6', to: 'n7', outlet: 0, inlet: 0 },
    ],
  },

  newage: {
    id: 'newage',
    name: 'New Age & Soundscape',
    deviceTitle: 'Sanctuary Bowl M4L',
    m4lDeviceType: 'Max MIDI Effect',
    summary: 'Consonant Eb pentatonic harp plucks, singing bowl intervals, and flute MIDI for Collision or Wavetable.',
    defaultBpm: 62,
    bpmRange: [48, 76],
    defaultRoot: 3, // Eb
    scaleName: 'Major Pentatonic',
    scaleIntervals: [0, 2, 4, 7, 9],
    swing: 0,
    defaultWarmth: 0.52,
    defaultReverb: 0.9,
    defaultDensity: 0.5,
    defaultHumanize: 0.7,
    textureType: 'ocean',
    defaultTextureLevel: 0.45,
    chordSynth: 'harp',
    melodySynth: 'flute',
    drumStyle: 'none',
    chordProgressionA: [
      { roman: 'I6/9', rootOffset: 0, intervals: [0, 7, 12, 14, 16], bars: 4 },
      { roman: 'vi9', rootOffset: 9, intervals: [0, 7, 12, 14, 15], bars: 4 },
    ],
    chordProgressionB: [
      { roman: 'IVadd9', rootOffset: 5, intervals: [0, 7, 12, 14, 16], bars: 4 },
      { roman: 'V6', rootOffset: 7, intervals: [0, 7, 12, 16, 21], bars: 4 },
    ],
    sections: [
      { id: 'ocean', name: 'Ocean Bed Intro', bars: 8, energy: 0.2, activeTracks: ['chords'], description: 'Slow ocean swell noise bed with singing bowl drone.' },
      { id: 'harp', name: 'Chime & Harp Motif', bars: 12, energy: 0.52, activeTracks: ['chords', 'melody'], description: 'Pentatonic harp intervals with gentle resonance.' },
      { id: 'sanctuary', name: 'Sanctuary Swell', bars: 16, energy: 0.8, activeTracks: ['chords', 'melody', 'bass'], description: 'Warm sub-drone, harp cascades, and soft pan flute.' },
      { id: 'breath', name: 'Breath Outro', bars: 12, energy: 0.22, activeTracks: ['chords'], description: 'Melodic voices fade gently into the ocean surf.' },
    ],
    abletonRoutingTips: [
      'Combine with Ableton Corpus or Collision tuned to pentatonic singing-bowl harmonics.',
      'Use an LFO on the Ocean Filter Cutoff (0.08 Hz) to simulate slow breathing waves.',
      'Keep everything tuned to 440 Hz or shift Master Fine Tune slightly if desired in Simpler/Wavetable.',
    ],
    recommendedLiveDevices: ['Collision', 'Wavetable', 'Hybrid Reverb', 'LFO', 'Auto Filter'],
    m4lNodes: [
      { id: 'n1', label: 'live.thisdevice', maxClass: 'live.thisdevice', x: 30, y: 28, role: 'liveapi', detail: 'Loads pentatonic harp & surf preset' },
      { id: 'n2', label: 'metro 4n @active 1', maxClass: 'metro', x: 210, y: 28, role: 'logic', detail: 'Slow meditative beat clock' },
      { id: 'n3', label: 'cycle~ 0.09', maxClass: 'cycle~', x: 390, y: 28, role: 'dsp', detail: 'Wave LFO modulating surf noise filter cutoff' },
      { id: 'n4', label: 'js sanctuary_gen.js', maxClass: 'js', x: 210, y: 120, role: 'logic', detail: 'Generates consonant pentatonic harp & flute phrases' },
      { id: 'n5', label: 'makenote 56 2200', maxClass: 'makenote', x: 110, y: 215, role: 'midi', detail: 'Long overlapping chime & harp note lengths' },
      { id: 'n6', label: 'pink~ + svf~', maxClass: 'svf~', x: 350, y: 215, role: 'dsp', detail: 'LFO-swept pink noise ocean surf generator' },
      { id: 'n7', label: 'midiout / plugout~', maxClass: 'plugout~', x: 210, y: 305, role: 'midi', detail: 'Outputs harmonic MIDI & stereo ocean ambience' },
    ],
    m4lConnections: [
      { from: 'n1', to: 'n2', outlet: 0, inlet: 0 },
      { from: 'n2', to: 'n4', outlet: 0, inlet: 0 },
      { from: 'n3', to: 'n6', outlet: 0, inlet: 1 },
      { from: 'n4', to: 'n5', outlet: 0, inlet: 0 },
      { from: 'n5', to: 'n7', outlet: 0, inlet: 0 },
      { from: 'n6', to: 'n7', outlet: 0, inlet: 1 },
    ],
  },
};

export interface MidiNoteEvent {
  track: TrackRole;
  pitch: number; // 0-127
  startBeat: number;
  durationBeats: number;
  velocity: number; // 1-127
  sectionId: string;
}

export interface GeneratedArrangement {
  totalBars: number;
  totalBeats: number;
  events: MidiNoteEvent[];
  sectionOffsets: { section: SectionSpec; startBar: number; endBar: number }[];
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateArrangement(
  genre: GenrePreset,
  rootNote: number,
  density: number,
  humanize: number,
  seed: number = 42
): GeneratedArrangement {
  const rand = seededRand(seed + rootNote * 17 + Math.round(density * 100));
  const events: MidiNoteEvent[] = [];
  const sectionOffsets: { section: SectionSpec; startBar: number; endBar: number }[] = [];

  let currentBar = 0;
  const baseRootMidi = 48 + rootNote; // C3..B3

  for (const section of genre.sections) {
    const startBar = currentBar;
    const endBar = currentBar + section.bars;
    sectionOffsets.push({ section, startBar, endBar });

    const useB =
      section.id === 'break' ||
      section.id === 'bridge' ||
      section.id === 'lift' ||
      section.id === 'bloom' ||
      section.id === 'sanctuary';
    const prog = useB ? genre.chordProgressionB : genre.chordProgressionA;

    let barCursor = 0;
    let chordIdx = 0;

    while (barCursor < section.bars) {
      const chord = prog[chordIdx % prog.length];
      const chordSpan = Math.min(chord.bars, section.bars - barCursor);
      const absBar = startBar + barCursor;
      const chordStartBeat = absBar * 4;
      const chordRoot = baseRootMidi + chord.rootOffset;

      const humanizeVel = (base: number) => {
        const delta = Math.round((rand() - 0.5) * 18 * humanize);
        return Math.max(18, Math.min(115, base + delta));
      };

      const humanizeBeat = (beat: number) => {
        const offset = (rand() - 0.5) * 0.06 * humanize;
        return Math.max(0, beat + offset);
      };

      // 1. CHORDS TRACK
      if (section.activeTracks.includes('chords')) {
        if (genre.id === 'ambient' || genre.id === 'newage') {
          if (genre.id === 'newage') {
            // Harp / gentle broken chord cascade across each bar
            for (let b = 0; b < chordSpan; b++) {
              const barBeat = (absBar + b) * 4;
              chord.intervals.forEach((iv, idx) => {
                if (idx === 0 || rand() < 0.45 + density * 0.5) {
                  events.push({
                    track: 'chords',
                    pitch: chordRoot + iv + (idx > 2 ? 12 : 0),
                    startBeat: humanizeBeat(barBeat + idx * 0.5),
                    durationBeats: 2.8,
                    velocity: humanizeVel(58 + section.energy * 16),
                    sectionId: section.id,
                  });
                }
              });
            }
          } else {
            // Ambient sustained pad across full chordSpan
            chord.intervals.forEach((iv, idx) => {
              events.push({
                track: 'chords',
                pitch: chordRoot + iv,
                startBeat: humanizeBeat(chordStartBeat + idx * 0.08),
                durationBeats: chordSpan * 4 - 0.25,
                velocity: humanizeVel(52 + section.energy * 18),
                sectionId: section.id,
              });
            });
          }
        } else if (genre.id === 'neoclassical') {
          // Felt piano 8th-note rolling arpeggio
          const pattern = [0, 1, 2, 3, 4, 3, 2, 1];
          for (let b = 0; b < chordSpan; b++) {
            const barBeat = (absBar + b) * 4;
            for (let step = 0; step < 8; step++) {
              if (step > 0 && rand() > 0.72 + density * 0.28) continue;
              const iv = chord.intervals[pattern[step] % chord.intervals.length];
              events.push({
                track: 'chords',
                pitch: chordRoot - 12 + iv,
                startBeat: humanizeBeat(barBeat + step * 0.5),
                durationBeats: step === 0 ? 3.5 : 1.2,
                velocity: humanizeVel(step === 0 ? 64 : 44 + section.energy * 12),
                sectionId: section.id,
              });
            }
          }
        } else if (genre.id === 'folk') {
          // Travis fingerpicking 8th-note pattern
          const pickOrder = [0, 2, 1, 3, 0, 4, 2, 1];
          for (let b = 0; b < chordSpan; b++) {
            const barBeat = (absBar + b) * 4;
            for (let step = 0; step < 8; step++) {
              if (step % 2 === 1 && rand() > 0.55 + density * 0.45) continue;
              const iv = chord.intervals[pickOrder[step] % chord.intervals.length];
              events.push({
                track: 'chords',
                pitch: chordRoot + iv,
                startBeat: humanizeBeat(barBeat + step * 0.5),
                durationBeats: 1.5,
                velocity: humanizeVel(step % 2 === 0 ? 68 : 52),
                sectionId: section.id,
              });
            }
          }
        } else if (genre.id === 'bossa') {
          // Syncopated Bossa Nova comping pattern per bar (beats: 0, 1.5, 3.0, + optional 3.5)
          const compBeats = [0, 1.5, 3.0];
          for (let b = 0; b < chordSpan; b++) {
            const barBeat = (absBar + b) * 4;
            compBeats.forEach((cb, cIdx) => {
              chord.intervals.forEach((iv, nIdx) => {
                events.push({
                  track: 'chords',
                  pitch: chordRoot + iv,
                  startBeat: humanizeBeat(barBeat + cb + nIdx * 0.025),
                  durationBeats: cIdx === 1 ? 1.2 : 0.85,
                  velocity: humanizeVel(58 + section.energy * 14),
                  sectionId: section.id,
                });
              });
            });
          }
        } else {
          // Lo-fi Rhodes warm strummed jazz chord
          for (let b = 0; b < chordSpan; b++) {
            const barBeat = (absBar + b) * 4;
            chord.intervals.forEach((iv, idx) => {
              events.push({
                track: 'chords',
                pitch: chordRoot + iv,
                startBeat: humanizeBeat(barBeat + idx * 0.035),
                durationBeats: 3.6,
                velocity: humanizeVel(60 + section.energy * 16),
                sectionId: section.id,
              });
            });
            // Subtle ghost chord anticipation at end of bar when density > 0.5
            if (density > 0.5 && rand() < 0.45) {
              chord.intervals.slice(1, 4).forEach((iv, idx) => {
                events.push({
                  track: 'chords',
                  pitch: chordRoot + iv,
                  startBeat: humanizeBeat(barBeat + 3.5 + idx * 0.02),
                  durationBeats: 0.45,
                  velocity: humanizeVel(38),
                  sectionId: section.id,
                });
              });
            }
          }
        }
      }

      // 2. BASS TRACK
      if (section.activeTracks.includes('bass')) {
        for (let b = 0; b < chordSpan; b++) {
          const barBeat = (absBar + b) * 4;
          const bassRoot = chordRoot - 12; // C2..B2 range
          if (genre.id === 'bossa') {
            // Classic Bossa root - fifth bass
            events.push({
              track: 'bass',
              pitch: bassRoot,
              startBeat: humanizeBeat(barBeat),
              durationBeats: 1.4,
              velocity: humanizeVel(76),
              sectionId: section.id,
            });
            events.push({
              track: 'bass',
              pitch: bassRoot + 7,
              startBeat: humanizeBeat(barBeat + 1.5),
              durationBeats: 0.9,
              velocity: humanizeVel(66),
              sectionId: section.id,
            });
            events.push({
              track: 'bass',
              pitch: bassRoot + 7,
              startBeat: humanizeBeat(barBeat + 2.5),
              durationBeats: 1.2,
              velocity: humanizeVel(68),
              sectionId: section.id,
            });
          } else {
            // Deep sub/upright anchor
            events.push({
              track: 'bass',
              pitch: bassRoot,
              startBeat: humanizeBeat(barBeat),
              durationBeats: genre.id === 'ambient' || genre.id === 'newage' ? 3.8 : 2.6,
              velocity: humanizeVel(72),
              sectionId: section.id,
            });
            if (genre.id === 'lofi' && rand() < 0.65) {
              events.push({
                track: 'bass',
                pitch: bassRoot + 7,
                startBeat: humanizeBeat(barBeat + 2.75),
                durationBeats: 1.0,
                velocity: humanizeVel(56),
                sectionId: section.id,
              });
            }
          }
        }
      }

      // 3. MELODY TRACK
      if (section.activeTracks.includes('melody')) {
        for (let b = 0; b < chordSpan; b++) {
          const barBeat = (absBar + b) * 4;
          const noteCount = Math.max(1, Math.round(1 + density * 3));
          for (let n = 0; n < noteCount; n++) {
            if (rand() > 0.35 + density * 0.55) continue;
            const scaleDeg = genre.scaleIntervals[Math.floor(rand() * genre.scaleIntervals.length)];
            const octaveOffset = genre.id === 'neoclassical' ? 12 : 24;
            const pitch = baseRootMidi + octaveOffset + scaleDeg;
            const stepSlot = Math.floor(rand() * 4) * 1.0 + (rand() < 0.35 ? 0.5 : 0);
            events.push({
              track: 'melody',
              pitch,
              startBeat: humanizeBeat(barBeat + stepSlot),
              durationBeats: genre.id === 'ambient' || genre.id === 'newage' ? 2.6 : 1.4,
              velocity: humanizeVel(54 + section.energy * 18),
              sectionId: section.id,
            });
          }
        }
      }

      // 4. DRUMS TRACK (GM Percussion MIDI: 36 Kick, 37 Rim/CrossStick, 38 Snare, 42 Closed Hat)
      if (section.activeTracks.includes('drums') && genre.drumStyle !== 'none') {
        for (let b = 0; b < chordSpan; b++) {
          const barBeat = (absBar + b) * 4;
          const swingOffset = genre.swing * 0.35;

          if (genre.drumStyle === 'lofi') {
            // Laid-back boom-bap
            [0, 1.75, 2.5].forEach((k, kIdx) => {
              if (kIdx === 1 && rand() > 0.55) return;
              events.push({
                track: 'drums',
                pitch: 36,
                startBeat: barBeat + k,
                durationBeats: 0.25,
                velocity: humanizeVel(kIdx === 0 ? 88 : 64),
                sectionId: section.id,
              });
            });
            // Snare on 2 & 4 with laid-back lag
            [1.04, 3.04].forEach((s) => {
              events.push({
                track: 'drums',
                pitch: 38,
                startBeat: barBeat + s,
                durationBeats: 0.25,
                velocity: humanizeVel(74),
                sectionId: section.id,
              });
            });
            // Swung 8th hats
            for (let h = 0; h < 8; h++) {
              const isOff = h % 2 === 1;
              events.push({
                track: 'drums',
                pitch: 42,
                startBeat: barBeat + h * 0.5 + (isOff ? swingOffset : 0),
                durationBeats: 0.2,
                velocity: humanizeVel(isOff ? 38 : 54),
                sectionId: section.id,
              });
            }
          } else if (genre.drumStyle === 'brush') {
            // Soft folk kick + brush pulse
            events.push({
              track: 'drums',
              pitch: 36,
              startBeat: barBeat,
              durationBeats: 0.25,
              velocity: humanizeVel(68),
              sectionId: section.id,
            });
            events.push({
              track: 'drums',
              pitch: 36,
              startBeat: barBeat + 2.5,
              durationBeats: 0.25,
              velocity: humanizeVel(52),
              sectionId: section.id,
            });
            [1, 3].forEach((s) => {
              events.push({
                track: 'drums',
                pitch: 37,
                startBeat: barBeat + s,
                durationBeats: 0.25,
                velocity: humanizeVel(54),
                sectionId: section.id,
              });
            });
            for (let h = 0; h < 8; h++) {
              events.push({
                track: 'drums',
                pitch: 42,
                startBeat: barBeat + h * 0.5,
                durationBeats: 0.2,
                velocity: humanizeVel(h % 2 === 0 ? 44 : 28),
                sectionId: section.id,
              });
            }
          } else if (genre.drumStyle === 'bossa') {
            // Surdo kick (0, 1.5, 2, 3.5) + Bossa rimshot clave + 8th shaker
            [0, 1.5, 2, 3.5].forEach((k, idx) => {
              events.push({
                track: 'drums',
                pitch: 36,
                startBeat: barBeat + k,
                durationBeats: 0.25,
                velocity: humanizeVel(idx % 2 === 0 ? 74 : 58),
                sectionId: section.id,
              });
            });
            const rimPattern = b % 2 === 0 ? [0, 1.5, 3] : [1, 2.5];
            rimPattern.forEach((r) => {
              events.push({
                track: 'drums',
                pitch: 37,
                startBeat: barBeat + r,
                durationBeats: 0.2,
                velocity: humanizeVel(64),
                sectionId: section.id,
              });
            });
            for (let h = 0; h < 8; h++) {
              events.push({
                track: 'drums',
                pitch: 42,
                startBeat: barBeat + h * 0.5,
                durationBeats: 0.15,
                velocity: humanizeVel(h % 2 === 0 ? 48 : 34),
                sectionId: section.id,
              });
            }
          }
        }
      }

      barCursor += chordSpan;
      chordIdx++;
    }

    currentBar = endBar;
  }

  events.sort((a, b) => a.startBeat - b.startBeat);

  return {
    totalBars: currentBar,
    totalBeats: currentBar * 4,
    events,
    sectionOffsets,
  };
}
