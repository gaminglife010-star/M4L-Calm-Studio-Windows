import { GenrePreset, NOTE_NAMES } from '../audio/genres';

export interface DeviceConfig {
  bpm: number;
  rootNote: number;
  density: number;
  humanize: number;
  warmth: number;
  reverb: number;
  textureLevel: number;
}

/**
 * Generates a real Cycling '74 Max / Max for Live (.maxpat) JSON Max MIDI Effect
 * tailored to the chosen relaxing music genre, with Presentation Mode controls,
 * MIDI passthrough (midiin -> midiout), live status readout, and Live 12 LiveAPI clip writer.
 */
export function generateMaxPatJson(genre: GenrePreset, config: DeviceConfig): string {
  const jsFilename = `relax_${genre.id}_engine.js`;

  const boxes: Record<string, unknown>[] = [
    {
      box: {
        id: 'obj-comment-title',
        maxclass: 'comment',
        numinlets: 1,
        numoutlets: 0,
        patching_rect: [30, 16, 420, 22],
        presentation: 1,
        presentation_rect: [12, 8, 320, 20],
        text: `${genre.deviceTitle} (${genre.name})`,
        fontface: 1,
        fontsize: 12,
      },
    },
    {
      box: {
        id: 'obj-thisdevice',
        maxclass: 'live.thisdevice',
        numinlets: 1,
        numoutlets: 3,
        outlettype: ['', '', ''],
        patching_rect: [30, 56, 110, 22],
      },
    },
    {
      box: {
        id: 'obj-toggle',
        maxclass: 'live.text',
        numinlets: 1,
        numoutlets: 2,
        outlettype: ['', ''],
        parameter_enable: 1,
        patching_rect: [30, 100, 74, 22],
        presentation: 1,
        presentation_rect: [12, 36, 74, 22],
        text: 'Run',
        texton: 'Running',
        saved_attribute_attributes: {
          valueof: {
            parameter_longname: 'Run Generator',
            parameter_shortname: 'Run',
            parameter_type: 2,
            parameter_enum: ['Off', 'On'],
            parameter_initial_enable: 1,
            parameter_initial: [0],
          },
        },
      },
    },
    {
      box: {
        id: 'obj-createclip-btn',
        maxclass: 'live.text',
        mode: 0,
        numinlets: 1,
        numoutlets: 2,
        outlettype: ['', ''],
        parameter_enable: 0,
        patching_rect: [122, 100, 105, 22],
        presentation: 1,
        presentation_rect: [12, 66, 74, 22],
        text: 'Write Clip',
      },
    },
    {
      box: {
        id: 'obj-msg-createclip',
        maxclass: 'message',
        numinlets: 2,
        numoutlets: 1,
        outlettype: [''],
        patching_rect: [122, 136, 98, 22],
        text: 'create_live_clip',
      },
    },
    {
      box: {
        id: 'obj-metro',
        maxclass: 'metro',
        numinlets: 2,
        numoutlets: 1,
        outlettype: ['bang'],
        patching_rect: [30, 144, 72, 22],
        text: 'metro 8n',
      },
    },
    {
      box: {
        id: 'obj-dial-root',
        maxclass: 'live.dial',
        numinlets: 1,
        numoutlets: 2,
        outlettype: ['', 'float'],
        parameter_enable: 1,
        patching_rect: [250, 82, 48, 48],
        presentation: 1,
        presentation_rect: [100, 34, 48, 48],
        saved_attribute_attributes: {
          valueof: {
            parameter_longname: 'Root Note',
            parameter_shortname: 'Root',
            parameter_type: 1,
            parameter_mmin: 0,
            parameter_mmax: 11,
            parameter_initial_enable: 1,
            parameter_initial: [config.rootNote],
            parameter_unitstyle: 0,
          },
        },
      },
    },
    {
      box: {
        id: 'obj-prepend-root',
        maxclass: 'prepend',
        numinlets: 1,
        numoutlets: 1,
        outlettype: [''],
        patching_rect: [250, 144, 64, 22],
        text: 'set_root',
      },
    },
    {
      box: {
        id: 'obj-dial-density',
        maxclass: 'live.dial',
        numinlets: 1,
        numoutlets: 2,
        outlettype: ['', 'float'],
        parameter_enable: 1,
        patching_rect: [324, 82, 48, 48],
        presentation: 1,
        presentation_rect: [158, 34, 48, 48],
        saved_attribute_attributes: {
          valueof: {
            parameter_longname: 'Note Density',
            parameter_shortname: 'Density',
            parameter_type: 0,
            parameter_mmin: 0,
            parameter_mmax: 100,
            parameter_initial_enable: 1,
            parameter_initial: [Math.round(config.density * 100)],
            parameter_unitstyle: 5,
          },
        },
      },
    },
    {
      box: {
        id: 'obj-prepend-density',
        maxclass: 'prepend',
        numinlets: 1,
        numoutlets: 1,
        outlettype: [''],
        patching_rect: [324, 144, 78, 22],
        text: 'set_density',
      },
    },
    {
      box: {
        id: 'obj-dial-humanize',
        maxclass: 'live.dial',
        numinlets: 1,
        numoutlets: 2,
        outlettype: ['', 'float'],
        parameter_enable: 1,
        patching_rect: [408, 82, 48, 48],
        presentation: 1,
        presentation_rect: [216, 34, 48, 48],
        saved_attribute_attributes: {
          valueof: {
            parameter_longname: 'Humanize',
            parameter_shortname: 'Human',
            parameter_type: 0,
            parameter_mmin: 0,
            parameter_mmax: 100,
            parameter_initial_enable: 1,
            parameter_initial: [Math.round(config.humanize * 100)],
            parameter_unitstyle: 5,
          },
        },
      },
    },
    {
      box: {
        id: 'obj-prepend-humanize',
        maxclass: 'prepend',
        numinlets: 1,
        numoutlets: 1,
        outlettype: [''],
        patching_rect: [408, 144, 84, 22],
        text: 'set_humanize',
      },
    },
    {
      box: {
        id: 'obj-js',
        maxclass: 'newobj',
        numinlets: 1,
        numoutlets: 2,
        outlettype: ['', ''],
        patching_rect: [160, 210, 170, 22],
        text: `js ${jsFilename}`,
      },
    },
    {
      box: {
        id: 'obj-prepend-status',
        maxclass: 'prepend',
        numinlets: 1,
        numoutlets: 1,
        outlettype: [''],
        patching_rect: [311, 250, 44, 22],
        text: 'set',
      },
    },
    {
      box: {
        id: 'obj-status',
        maxclass: 'comment',
        numinlets: 1,
        numoutlets: 0,
        patching_rect: [311, 284, 260, 20],
        presentation: 1,
        presentation_rect: [12, 98, 290, 18],
        text: 'Select a MIDI clip or empty slot, then click Write Clip',
        fontsize: 10,
      },
    },
    {
      box: {
        id: 'obj-makenote',
        maxclass: 'newobj',
        numinlets: 3,
        numoutlets: 2,
        outlettype: ['float', 'float'],
        patching_rect: [160, 254, 120, 22],
        text: 'makenote 64 900',
      },
    },
    {
      box: {
        id: 'obj-pack-note',
        maxclass: 'newobj',
        numinlets: 2,
        numoutlets: 1,
        outlettype: [''],
        patching_rect: [160, 284, 70, 22],
        text: 'pack 0 0',
      },
    },
    {
      box: {
        id: 'obj-midiformat',
        maxclass: 'newobj',
        numinlets: 7,
        numoutlets: 1,
        outlettype: ['int'],
        patching_rect: [160, 312, 120, 22],
        text: 'midiformat',
      },
    },
    {
      box: {
        id: 'obj-midiin',
        maxclass: 'newobj',
        numinlets: 1,
        numoutlets: 1,
        outlettype: ['int'],
        patching_rect: [72, 312, 48, 22],
        text: 'midiin',
      },
    },
    {
      box: {
        id: 'obj-midiout',
        maxclass: 'newobj',
        numinlets: 1,
        numoutlets: 0,
        patching_rect: [160, 358, 65, 22],
        text: 'midiout',
      },
    },
  ];

  const lines: Record<string, unknown>[] = [
    { patchline: { source: ['obj-toggle', 0], destination: ['obj-metro', 0] } },
    { patchline: { source: ['obj-metro', 0], destination: ['obj-js', 0] } },
    { patchline: { source: ['obj-createclip-btn', 0], destination: ['obj-msg-createclip', 0] } },
    { patchline: { source: ['obj-msg-createclip', 0], destination: ['obj-js', 0] } },
    { patchline: { source: ['obj-dial-root', 0], destination: ['obj-prepend-root', 0] } },
    { patchline: { source: ['obj-prepend-root', 0], destination: ['obj-js', 0] } },
    { patchline: { source: ['obj-dial-density', 0], destination: ['obj-prepend-density', 0] } },
    { patchline: { source: ['obj-prepend-density', 0], destination: ['obj-js', 0] } },
    { patchline: { source: ['obj-dial-humanize', 0], destination: ['obj-prepend-humanize', 0] } },
    { patchline: { source: ['obj-prepend-humanize', 0], destination: ['obj-js', 0] } },
    { patchline: { source: ['obj-js', 0], destination: ['obj-makenote', 0] } },
    { patchline: { source: ['obj-js', 1], destination: ['obj-prepend-status', 0] } },
    { patchline: { source: ['obj-prepend-status', 0], destination: ['obj-status', 0] } },
    { patchline: { source: ['obj-makenote', 0], destination: ['obj-pack-note', 0] } },
    { patchline: { source: ['obj-makenote', 1], destination: ['obj-pack-note', 1] } },
    { patchline: { source: ['obj-pack-note', 0], destination: ['obj-midiformat', 0] } },
    { patchline: { source: ['obj-midiformat', 0], destination: ['obj-midiout', 0] } },
    { patchline: { source: ['obj-midiin', 0], destination: ['obj-midiout', 0] } },
  ];

  const patch = {
    patcher: {
      fileversion: 1,
      appversion: {
        major: 8,
        minor: 6,
        revision: 2,
        architecture: 'x64',
        modernui: 1,
      },
      classnamespace: 'box',
      rect: [120, 120, 680, 440],
      openinpresentation: 1,
      bglocked: 0,
      default_fontsize: 11.0,
      default_fontname: 'Arial',
      boxes,
      lines,
    },
  };

  return JSON.stringify(patch, null, 2);
}

/**
 * Generates the companion Max [js] script for Ableton Live 11 & 12.
 * Supports real-time step playback (`bang()`) AND direct LiveAPI MIDI clip writing (`create_live_clip()`)
 * in BOTH Arrangement View (selected detail_clip) and Session View (highlighted_clip_slot / selected_track).
 */
export function generateMaxJsCode(genre: GenrePreset, config: DeviceConfig): string {
  const rootName = NOTE_NAMES[config.rootNote];
  const progA = JSON.stringify(
    genre.chordProgressionA.map((c) => ({
      roman: c.roman,
      rootOffset: c.rootOffset,
      intervals: c.intervals,
      bars: c.bars,
    }))
  );
  const scaleJson = JSON.stringify(genre.scaleIntervals);

  return `/*
 * ${genre.deviceTitle} — Max for Live 12 Companion JS Engine
 * Genre: ${genre.name} (${genre.scaleName} in ${rootName}, ${config.bpm} BPM)
 * Save this file in the exact same folder as your .maxpat / .amxd device as:
 *   relax_${genre.id}_engine.js
 */

autowatch = 1;
inlets = 1;
outlets = 2; // outlet 0: [pitch, velocity, duration_ms] -> makenote | outlet 1: status message

var rootNote = ${48 + config.rootNote}; // Base MIDI root (${rootName}3)
var density = ${config.density.toFixed(2)};
var humanize = ${config.humanize.toFixed(2)};
var scaleIntervals = ${scaleJson};
var progressionA = ${progA};

var stepIndex = 0;
var chordIndex = 0;
var stepsPerBar = 8;

function set_root(val) {
  rootNote = 48 + Math.max(0, Math.min(11, Math.floor(val)));
}

function set_density(pct) {
  density = Math.max(0, Math.min(1, pct / 100));
}

function set_humanize(pct) {
  humanize = Math.max(0, Math.min(1, pct / 100));
}

function humanizeVel(base) {
  var offset = Math.round((Math.random() - 0.5) * 18 * humanize);
  return Math.max(20, Math.min(115, base + offset));
}

function bang() {
  var barStep = stepIndex % stepsPerBar;
  var chord = progressionA[chordIndex % progressionA.length];
  var chordRoot = rootNote + chord.rootOffset;

  if (barStep === 0) {
    for (var i = 0; i < chord.intervals.length; i++) {
      var pitch = chordRoot + chord.intervals[i];
      var vel = humanizeVel(58);
      var dur = ${genre.id === 'ambient' || genre.id === 'newage' ? 3200 : 1450};
      outlet(0, [pitch, vel, dur]);
    }
  } else if (${genre.id === 'neoclassical' || genre.id === 'folk' ? 'true' : 'false'}) {
    if (Math.random() < 0.4 + density * 0.55) {
      var idx = barStep % chord.intervals.length;
      outlet(0, [chordRoot + chord.intervals[idx], humanizeVel(48), 650]);
    }
  }

  if (barStep % 2 === 0 && Math.random() < 0.25 + density * 0.55) {
    var deg = scaleIntervals[Math.floor(Math.random() * scaleIntervals.length)];
    var melPitch = rootNote + 24 + deg;
    outlet(0, [melPitch, humanizeVel(54), 950]);
  }

  stepIndex++;
  if (stepIndex % (stepsPerBar * chord.bars) === 0) {
    chordIndex++;
  }
}

function buildGenreNotes(totalBars) {
  var notes = [];
  var beatCursor = 0;

  for (var b = 0; b < totalBars; b++) {
    var chord = progressionA[b % progressionA.length];
    var cRoot = rootNote + chord.rootOffset;

    for (var i = 0; i < chord.intervals.length; i++) {
      notes.push({
        pitch: Math.max(0, Math.min(127, cRoot + chord.intervals[i])),
        start_time: Number((beatCursor + i * 0.03).toFixed(4)),
        duration: 3.6,
        velocity: humanizeVel(60),
        mute: 0
      });
    }

    notes.push({
      pitch: Math.max(0, Math.min(127, cRoot - 12)),
      start_time: Number(beatCursor.toFixed(4)),
      duration: 3.5,
      velocity: humanizeVel(74),
      mute: 0
    });

    if (Math.random() < 0.45 + density * 0.5) {
      var deg = scaleIntervals[Math.floor(Math.random() * scaleIntervals.length)];
      notes.push({
        pitch: Math.max(0, Math.min(127, rootNote + 24 + deg)),
        start_time: Number((beatCursor + (Math.floor(Math.random() * 3) * 1.0 + 0.5)).toFixed(4)),
        duration: 1.5,
        velocity: humanizeVel(56),
        mute: 0
      });
    }

    beatCursor += 4;
  }
  return notes;
}

function writeNotesToClip(clip, notes, totalBeats) {
  // Live 11/12 dictionary API (add_new_notes)
  try {
    clip.call("remove_notes_extended", 0, 128, 0, Math.max(totalBeats, 64));
  } catch (e1) {}

  try {
    var d = new Dict();
    d.parse(JSON.stringify({ notes: notes }));
    clip.call("add_new_notes", d);
    return true;
  } catch (e2) {
    // Fallback for legacy Live 10/11
    try {
      clip.call("set_notes");
      clip.call("notes", notes.length);
      for (var n = 0; n < notes.length; n++) {
        var item = notes[n];
        clip.call("note", item.pitch, item.start_time, item.duration, item.velocity, 0);
      }
      clip.call("done");
      return true;
    } catch (e3) {
      post("M4L Calm Studio write error: " + e3 + "\\n");
      return false;
    }
  }
}

/**
 * Live 12 Action:
 * 1) If a MIDI clip is selected (including Arrangement View clips!), writes notes directly into it.
 * 2) Otherwise creates an 8-bar clip in the highlighted Session View slot or first empty slot on the selected MIDI track.
 */
function create_live_clip() {
  var totalBars = 8;
  var totalBeats = totalBars * 4;
  var notes = buildGenreNotes(totalBars);

  // 1. Check currently open/selected clip (works in Arrangement View when a MIDI clip is clicked!)
  var detailClip = new LiveAPI(null, "live_set view detail_clip");
  if (detailClip && Number(detailClip.id) !== 0) {
    var isMidi = detailClip.get("is_midi_clip");
    if (isMidi && Number(isMidi[0]) === 1) {
      var clipLen = Number(detailClip.get("length")[0]) || totalBeats;
      var targetBars = Math.max(1, Math.min(16, Math.round(clipLen / 4)));
      var arrNotes = buildGenreNotes(targetBars);
      if (writeNotesToClip(detailClip, arrNotes, targetBars * 4)) {
        detailClip.set("name", "${genre.name}");
        outlet(1, "Wrote " + arrNotes.length + " notes into selected MIDI clip");
        return;
      }
    }
  }

  // 2. Check highlighted Session View clip slot
  var slot = new LiveAPI(null, "live_set view highlighted_clip_slot");
  if (slot && Number(slot.id) !== 0) {
    try {
      var hasClip = slot.get("has_clip");
      if (hasClip && Number(hasClip[0]) === 1) {
        slot.call("delete_clip");
      }
      slot.call("create_clip", totalBeats);
      var newClip = new LiveAPI(null, "id " + slot.id + " clip");
      if (newClip && Number(newClip.id) !== 0 && writeNotesToClip(newClip, notes, totalBeats)) {
        newClip.set("name", "${genre.name}");
        outlet(1, "Created 8-bar clip (" + notes.length + " notes) in Session View");
        return;
      }
    } catch (errSlot) {}
  }

  // 3. Fallback: first empty clip slot on currently selected MIDI track
  var track = new LiveAPI(null, "live_set view selected_track");
  if (track && Number(track.id) !== 0) {
    var hasMidi = track.get("has_midi_input");
    if (!hasMidi || Number(hasMidi[0]) === 0) {
      outlet(1, "Select a MIDI track or MIDI clip first (Audio track selected)");
      return;
    }
    for (var s = 0; s < 8; s++) {
      var cSlot = new LiveAPI(null, "id " + track.id + " clip_slots " + s);
      if (cSlot && Number(cSlot.id) !== 0 && Number(cSlot.get("has_clip")[0]) === 0) {
        cSlot.call("create_clip", totalBeats);
        var created = new LiveAPI(null, "id " + cSlot.id + " clip");
        if (created && Number(created.id) !== 0 && writeNotesToClip(created, notes, totalBeats)) {
          created.set("name", "${genre.name}");
          outlet(1, "Created 8-bar clip in Track slot " + (s + 1));
          return;
        }
      }
    }
  }

  outlet(1, "Highlight a MIDI clip in Arrangement or empty Session slot");
}
`;
}
