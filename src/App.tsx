import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RelaxingAudioEngine } from './audio/engine';
import {
  GENRE_PRESETS,
  GenreId,
  M4LObjectNode,
  NOTE_NAMES,
  TrackRole,
  generateArrangement,
} from './audio/genres';
import { Oscilloscope } from './components/Oscilloscope';
import { PatcherDiagram } from './components/PatcherDiagram';
import { PianoRollCanvas } from './components/PianoRollCanvas';
import { RotaryDial } from './components/RotaryDial';
import { generateMaxJsCode, generateMaxPatJson } from './exporters/maxForLive';
import { buildMidiFileBytes } from './exporters/midiWriter';

type WorkspaceTab = 'rack' | 'structure' | 'patcher' | 'guide';

interface SavedPreset {
  id: string;
  name: string;
  genreId: GenreId;
  bpm: number;
  rootNote: number;
  density: number;
  humanize: number;
  warmth: number;
  reverb: number;
  textureLevel: number;
  createdAt: string;
}

const STORAGE_KEY = 'm4l_calm_studio_presets_v1';

const GENRE_ORDER: GenreId[] = [
  'ambient',
  'lofi',
  'neoclassical',
  'folk',
  'bossa',
  'newage',
];

function triggerDownload(filename: string, content: string | Uint8Array, mime: string) {
  const blobPart: BlobPart =
    typeof content === 'string' ? content : new Uint8Array(content);
  const blob = new Blob([blobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('rack');
  const [genreId, setGenreId] = useState<GenreId>('lofi');

  const preset = GENRE_PRESETS[genreId];

  const [bpm, setBpm] = useState<number>(preset.defaultBpm);
  const [rootNote, setRootNote] = useState<number>(preset.defaultRoot);
  const [density, setDensity] = useState<number>(preset.defaultDensity);
  const [humanize, setHumanize] = useState<number>(preset.defaultHumanize);
  const [warmth, setWarmth] = useState<number>(preset.defaultWarmth);
  const [reverb, setReverb] = useState<number>(preset.defaultReverb);
  const [textureLevel, setTextureLevel] = useState<number>(preset.defaultTextureLevel);
  const [masterVolume, setMasterVolume] = useState<number>(0.78);
  const [seed, setSeed] = useState<number>(42);

  const [mutedTracks, setMutedTracks] = useState<Record<TrackRole, boolean>>({
    chords: false,
    melody: false,
    bass: false,
    drums: false,
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  const [codeTab, setCodeTab] = useState<'maxpat' | 'js'>('maxpat');
  const [selectedNode, setSelectedNode] = useState<M4LObjectNode | null>(
    preset.m4lNodes[3] ?? preset.m4lNodes[0] ?? null
  );
  const [copiedType, setCopiedType] = useState<'maxpat' | 'js' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedPreset[]) : [];
    } catch {
      return [];
    }
  });
  const [presetNameInput, setPresetNameInput] = useState<string>('');

  const engineRef = useRef<RelaxingAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new RelaxingAudioEngine();
  }
  const engine = engineRef.current;

  const arrangement = useMemo(
    () => generateArrangement(preset, rootNote, density, humanize, seed),
    [preset, rootNote, density, humanize, seed]
  );

  // Sync engine whenever arrangement or audio parameters change
  useEffect(() => {
    engine.loadArrangement(preset, arrangement);
  }, [engine, preset, arrangement]);

  useEffect(() => {
    engine.updateParams({
      bpm,
      warmth,
      reverb,
      textureLevel,
      masterVolume,
      mutedTracks,
    });
  }, [engine, bpm, warmth, reverb, textureLevel, masterVolume, mutedTracks]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      engine.stop();
    };
  }, [engine]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSelectGenre = (nextId: GenreId) => {
    const next = GENRE_PRESETS[nextId];
    setGenreId(nextId);
    setBpm(next.defaultBpm);
    setRootNote(next.defaultRoot);
    setDensity(next.defaultDensity);
    setHumanize(next.defaultHumanize);
    setWarmth(next.defaultWarmth);
    setReverb(next.defaultReverb);
    setTextureLevel(next.defaultTextureLevel);
    setMutedTracks({ chords: false, melody: false, bass: false, drums: false });
    setSelectedNode(next.m4lNodes[3] ?? next.m4lNodes[0] ?? null);
    setCurrentBeat(0);
    engine.seekToBeat(0);
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      await engine.play((beat) => setCurrentBeat(beat));
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    engine.stop();
    setIsPlaying(false);
    setCurrentBeat(0);
  };

  const handleSeekBeat = (beat: number) => {
    engine.seekToBeat(beat);
    setCurrentBeat(beat);
  };

  const handleResetDefaults = () => {
    setBpm(preset.defaultBpm);
    setRootNote(preset.defaultRoot);
    setDensity(preset.defaultDensity);
    setHumanize(preset.defaultHumanize);
    setWarmth(preset.defaultWarmth);
    setReverb(preset.defaultReverb);
    setTextureLevel(preset.defaultTextureLevel);
    setSeed(42);
    showNotice(`Restored factory defaults for ${preset.name}`);
  };

  const handleToggleMute = (role: TrackRole) => {
    setMutedTracks((prev) => ({ ...prev, [role]: !prev[role] }));
  };

  const deviceConfig = useMemo(
    () => ({
      bpm,
      rootNote,
      density,
      humanize,
      warmth,
      reverb,
      textureLevel,
    }),
    [bpm, rootNote, density, humanize, warmth, reverb, textureLevel]
  );

  const maxPatJson = useMemo(
    () => generateMaxPatJson(preset, deviceConfig),
    [preset, deviceConfig]
  );

  const maxJsCode = useMemo(
    () => generateMaxJsCode(preset, deviceConfig),
    [preset, deviceConfig]
  );

  const handleDownloadMaxPat = () => {
    triggerDownload(
      `${preset.id}_relax_m4l.maxpat`,
      maxPatJson,
      'application/json'
    );
    showNotice(`Downloaded ${preset.id}_relax_m4l.maxpat`);
  };

  const handleDownloadJs = () => {
    triggerDownload(
      `relax_${preset.id}_engine.js`,
      maxJsCode,
      'text/javascript'
    );
    showNotice(`Downloaded relax_${preset.id}_engine.js`);
  };

  const handleDownloadMidi = () => {
    const bytes = buildMidiFileBytes(preset, arrangement, bpm);
    const keyLabel = NOTE_NAMES[rootNote].replace('#', 'sharp');
    triggerDownload(
      `${preset.id}_${keyLabel}_${bpm}bpm.mid`,
      bytes,
      'audio/midi'
    );
    showNotice(`Downloaded ${arrangement.totalBars}-bar multi-track MIDI file`);
  };

  const handleCopyCode = async (which: 'maxpat' | 'js') => {
    try {
      await navigator.clipboard.writeText(which === 'maxpat' ? maxPatJson : maxJsCode);
      setCopiedType(which);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      showNotice('Clipboard unavailable — use the Download button instead.');
    }
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      presetNameInput.trim() ||
      `${preset.name} (${NOTE_NAMES[rootNote]} · ${bpm} BPM)`;
    const item: SavedPreset = {
      id: `${Date.now()}`,
      name: label,
      genreId,
      bpm,
      rootNote,
      density,
      humanize,
      warmth,
      reverb,
      textureLevel,
      createdAt: new Date().toLocaleDateString(),
    };
    const next = [item, ...savedPresets].slice(0, 12);
    setSavedPresets(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setPresetNameInput('');
    showNotice(`Saved snapshot "${label}"`);
  };

  const handleLoadSavedPreset = (item: SavedPreset) => {
    setGenreId(item.genreId);
    setBpm(item.bpm);
    setRootNote(item.rootNote);
    setDensity(item.density);
    setHumanize(item.humanize);
    setWarmth(item.warmth);
    setReverb(item.reverb);
    setTextureLevel(item.textureLevel);
    setSelectedNode(GENRE_PRESETS[item.genreId].m4lNodes[0] ?? null);
    showNotice(`Loaded "${item.name}"`);
  };

  const handleDeleteSavedPreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const currentBar = Math.floor(currentBeat / 4) + 1;
  const currentSubBeat = Math.floor(currentBeat % 4) + 1;

  const activeSectionObj =
    arrangement.sectionOffsets.find(
      (s) => currentBeat >= s.startBar * 4 && currentBeat < s.endBar * 4
    ) ?? arrangement.sectionOffsets[0];

  const trackMeta: { role: TrackRole; label: string; synthName: string }[] = [
    { role: 'chords', label: 'Chords & Harmony', synthName: preset.chordSynth },
    { role: 'melody', label: 'Lead Motif', synthName: preset.melodySynth },
    { role: 'bass', label: 'Sub / Bass Anchor', synthName: 'warm sine' },
    {
      role: 'drums',
      label: 'Percussion Groove',
      synthName: preset.drumStyle === 'none' ? 'inactive in genre' : preset.drumStyle,
    },
  ];

  return (
    <div className="min-h-screen bg-[#141518] text-[#E6E8EC] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="h-14 border-b border-[#272A32] bg-[#17191D] px-6 flex items-center justify-between gap-8 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('rack');
          }}
          className="text-base font-semibold tracking-tight text-[#F3F4F6] whitespace-nowrap shrink-0"
        >
          M4L Calm Studio
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto">
          {(
            [
              { id: 'rack', label: 'Rack Device' },
              { id: 'structure', label: 'Song Structure' },
              { id: 'patcher', label: 'Patcher Blueprint' },
              { id: 'guide', label: 'Ableton Guide' },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#E59F36] text-[#F3F4F6]'
                    : 'border-transparent text-[#9CA3AF] hover:text-[#E6E8EC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            onClick={handleDownloadMaxPat}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#E59F36] text-[#141518] rounded-md hover:bg-[#EEB253] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .maxpat
          </button>
        </div>
      </header>

      {/* Main Studio Body: Sidebar + Main Device Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Sidebar: Genre Selector & User Presets */}
        <aside className="w-full lg:w-68 border-b lg:border-b-0 lg:border-r border-[#272A32] bg-[#16181C] p-4 flex flex-col gap-6 shrink-0">
          <div>
            <h2 className="text-xs font-semibold text-[#9CA3AF] tracking-wide mb-3">
              Relaxing Music Genres
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              {GENRE_ORDER.map((id) => {
                const g = GENRE_PRESETS[id];
                const selected = id === genreId;
                return (
                  <button
                    key={id}
                    onClick={() => handleSelectGenre(id)}
                    className={`text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#21242B] border-[#E59F36]/70 text-[#F3F4F6]'
                        : 'bg-transparent border-transparent hover:bg-[#1C1E24] text-[#C4C8D0]'
                    }`}
                  >
                    <div className="text-sm font-medium leading-snug truncate">
                      {g.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#8B92A0] mt-0.5 tabular-nums truncate">
                      {g.defaultBpm} BPM · {g.scaleName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#272A32] pt-4">
            <h2 className="text-xs font-semibold text-[#9CA3AF] tracking-wide mb-2.5">
              Save Device Snapshot
            </h2>
            <form onSubmit={handleSavePreset} className="flex gap-2">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="Snapshot name"
                className="flex-1 min-w-0 bg-[#111215] border border-[#2A2D36] rounded-md px-2.5 py-1.5 text-xs text-[#E6E8EC] placeholder:text-[#6B7280] focus:outline-none focus:border-[#E59F36]"
              />
              <button
                type="submit"
                title="Save current settings"
                className="px-2.5 py-1.5 bg-[#23262E] hover:bg-[#2C303A] border border-[#323642] rounded-md text-xs font-medium text-[#E6E8EC] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            </form>

            {savedPresets.length > 0 ? (
              <div className="mt-3 space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {savedPresets.map((sp) => (
                  <div
                    key={sp.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-[#1B1D23] border border-[#272A32]"
                  >
                    <button
                      onClick={() => handleLoadSavedPreset(sp)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-xs font-medium text-[#E6E8EC] truncate">
                        {sp.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#8B92A0] tabular-nums">
                        {NOTE_NAMES[sp.rootNote]} · {sp.bpm} BPM
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteSavedPreset(sp.id)}
                      aria-label={`Delete ${sp.name}`}
                      className="p-1 text-[#6B7280] hover:text-[#EF4444] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2.5 text-xs text-[#6B7280] leading-relaxed">
                Save custom key, tempo, and dial settings locally to recall them later.
              </p>
            )}
          </div>
        </aside>

        {/* Main Studio Viewport */}
        <main className="flex-1 min-w-0 p-5 lg:p-7 space-y-6 overflow-y-auto">
          {/* Transport & Live Telemetry Bar */}
          <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handleTogglePlay}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isPlaying
                    ? 'bg-[#2A2E38] text-[#F3F4F6] border border-[#3D4250]'
                    : 'bg-[#E59F36] text-[#141518] hover:bg-[#EEB253]'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" /> Audition
                  </>
                )}
              </button>

              <button
                onClick={handleStop}
                aria-label="Stop playback"
                className="p-2 rounded-md bg-[#22252C] hover:bg-[#2B2E37] border border-[#2E323C] text-[#D1D5DB] cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => {
                  setSeed((s) => s + 1);
                  showNotice('Generated fresh melodic & rhythmic variation');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#22252C] hover:bg-[#2B2E37] border border-[#2E323C] text-xs font-medium text-[#E6E8EC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                New Variation
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="root-select"
                  className="text-xs text-[#9CA3AF] whitespace-nowrap"
                >
                  Key
                </label>
                <select
                  id="root-select"
                  value={rootNote}
                  onChange={(e) => setRootNote(Number(e.target.value))}
                  className="bg-[#141518] border border-[#2E323C] rounded-md px-2.5 py-1.5 text-xs font-mono text-[#E6E8EC] focus:outline-none focus:border-[#E59F36]"
                >
                  {NOTE_NAMES.map((n, idx) => (
                    <option key={n} value={idx}>
                      {n} {preset.scaleName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="bpm-input"
                  className="text-xs text-[#9CA3AF] whitespace-nowrap"
                >
                  Tempo
                </label>
                <input
                  id="bpm-input"
                  type="number"
                  min={preset.bpmRange[0]}
                  max={preset.bpmRange[1]}
                  value={bpm}
                  onChange={(e) =>
                    setBpm(
                      Math.max(
                        40,
                        Math.min(140, Number(e.target.value) || preset.defaultBpm)
                      )
                    )
                  }
                  className="w-16 bg-[#141518] border border-[#2E323C] rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-[#E6E8EC] focus:outline-none focus:border-[#E59F36]"
                />
                <span className="text-xs font-mono text-[#6B7280]">BPM</span>
              </div>

              <div className="font-mono text-xs tabular-nums text-[#E6E8EC] bg-[#141518] border border-[#2A2D36] rounded-md px-3 py-1.5 whitespace-nowrap">
                Bar {String(currentBar).padStart(2, '0')} · Beat {currentSubBeat}
              </div>

              <Oscilloscope engine={engine} isPlaying={isPlaying} />
            </div>
          </section>

          {notice && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-md bg-[#20242C] border border-[#E59F36]/40 text-xs text-[#F3F4F6] flex items-center justify-between"
            >
              <span>{notice}</span>
              <button
                onClick={() => setNotice(null)}
                className="text-[#9CA3AF] hover:text-[#F3F4F6] text-xs cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: RACK DEVICE */}
          {activeTab === 'rack' && (
            <div className="space-y-6">
              {/* Max for Live Device Faceplate */}
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#272A32] bg-[#1E2128] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-lg font-semibold text-[#F3F4F6] text-balance">
                      {preset.deviceTitle}
                    </h1>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">
                      {preset.m4lDeviceType} · {preset.name} · {arrangement.totalBars} Bars · Section:{' '}
                      <span className="text-[#E6E8EC] font-medium">
                        {activeSectionObj?.section.name}
                      </span>
                    </p>
                  </div>

                  <button
                    onClick={handleResetDefaults}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#242832] hover:bg-[#2D323E] border border-[#343947] text-xs font-medium text-[#D1D5DB] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Dials
                  </button>
                </div>

                <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Rotary Dials Bank */}
                  <div className="xl:col-span-7 grid grid-cols-3 sm:grid-cols-6 gap-4 py-2">
                    <RotaryDial
                      label="Density"
                      value={density}
                      min={0.1}
                      max={1}
                      defaultValue={preset.defaultDensity}
                      onChange={setDensity}
                    />
                    <RotaryDial
                      label="Humanize"
                      value={humanize}
                      min={0}
                      max={1}
                      defaultValue={preset.defaultHumanize}
                      onChange={setHumanize}
                    />
                    <RotaryDial
                      label="Warmth"
                      value={warmth}
                      min={0}
                      max={1}
                      defaultValue={preset.defaultWarmth}
                      onChange={setWarmth}
                    />
                    <RotaryDial
                      label="Reverb"
                      value={reverb}
                      min={0}
                      max={1}
                      defaultValue={preset.defaultReverb}
                      onChange={setReverb}
                    />
                    <RotaryDial
                      label={`Bed (${preset.textureType})`}
                      value={textureLevel}
                      min={0}
                      max={1}
                      defaultValue={preset.defaultTextureLevel}
                      onChange={setTextureLevel}
                      accentColor="#34D399"
                    />
                    <RotaryDial
                      label="Master"
                      value={masterVolume}
                      min={0}
                      max={1}
                      defaultValue={0.78}
                      onChange={setMasterVolume}
                      accentColor="#60A5FA"
                    />
                  </div>

                  {/* 4-Track Live Layer Mixer */}
                  <div className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-[#272A32] pt-4 xl:pt-0 xl:pl-6 space-y-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#9CA3AF]">
                        Active Generator Layers
                      </span>
                      <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                        {NOTE_NAMES[rootNote]} {preset.scaleName}
                      </span>
                    </div>

                    {trackMeta.map((t) => {
                      const inSection =
                        activeSectionObj?.section.activeTracks.includes(t.role) ?? false;
                      const unavailable =
                        t.role === 'drums' && preset.drumStyle === 'none';
                      const muted = mutedTracks[t.role];

                      return (
                        <div
                          key={t.role}
                          className="flex items-center justify-between px-3 py-2 rounded-md bg-[#141518] border border-[#262932]"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#E6E8EC] truncate">
                              {t.label}
                            </div>
                            <div className="text-[11px] font-mono text-[#8B92A0] truncate">
                              {t.synthName} ·{' '}
                              {unavailable
                                ? 'disabled'
                                : inSection
                                ? 'active in section'
                                : 'resting'}
                            </div>
                          </div>
                          <button
                            disabled={unavailable}
                            onClick={() => handleToggleMute(t.role)}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                              unavailable
                                ? 'opacity-40 cursor-not-allowed bg-[#1E2028] text-[#6B7280]'
                                : muted
                                ? 'bg-[#2A1F23] text-[#F87171] border border-[#7F1D1D]'
                                : 'bg-[#222630] text-[#E6E8EC] hover:bg-[#2B303C]'
                            }`}
                          >
                            {muted ? (
                              <>
                                <VolumeX className="w-3 h-3" /> Muted
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" /> Active
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Arrangement Structure Timeline */}
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F3F4F6]">
                      Full Genre Arrangement Structure
                    </h2>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">
                      {preset.summary}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                    {arrangement.totalBars} Bars Total
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                  {arrangement.sectionOffsets.map(({ section, startBar, endBar }) => {
                    const isCurrent = activeSectionObj?.section.id === section.id;
                    return (
                      <button
                        key={section.id}
                        onClick={() => handleSeekBeat(startBar * 4)}
                        className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#25221C] border-[#E59F36]'
                            : 'bg-[#141518] border-[#262932] hover:border-[#3A3F4B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F3F4F6] truncate">
                            {section.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#9CA3AF] tabular-nums shrink-0">
                            {section.bars}b
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full bg-[#242730] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#E59F36]"
                            style={{ width: `${Math.round(section.energy * 100)}%` }}
                          />
                        </div>
                        <div className="mt-2 text-[11px] font-mono text-[#8B92A0] tabular-nums">
                          Bars {startBar + 1}–{endBar}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <PianoRollCanvas
                  arrangement={arrangement}
                  currentBeat={currentBeat}
                  mutedTracks={mutedTracks}
                  onSeekBeat={handleSeekBeat}
                />
              </section>

              {/* Direct Ableton Live Export Bar */}
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">
                    Export for Ableton Live & Max for Live
                  </h2>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">
                    Download the Max patcher (.maxpat), its LiveAPI companion script (.js), or the full {arrangement.totalBars}-bar multi-track MIDI file (.mid).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    onClick={handleDownloadMaxPat}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#E59F36] text-[#141518] hover:bg-[#EEB253] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .maxpat
                  </button>
                  <button
                    onClick={handleDownloadJs}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#242832] hover:bg-[#2E3340] border border-[#343947] text-xs font-medium text-[#E6E8EC] whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .js Engine
                  </button>
                  <button
                    onClick={handleDownloadMidi}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#242832] hover:bg-[#2E3340] border border-[#343947] text-xs font-medium text-[#E6E8EC] whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .mid ({arrangement.totalBars} Bars)
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: SONG STRUCTURE */}
          {activeTab === 'structure' && (
            <div className="space-y-6">
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-lg font-semibold text-[#F3F4F6]">
                      {preset.name} — Compositional Structure
                    </h1>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">
                      Key: {NOTE_NAMES[rootNote]} {preset.scaleName} · Tempo: {bpm} BPM · Swing: {Math.round(preset.swing * 100)}%
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadMidi}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#E59F36] text-[#141518] hover:bg-[#EEB253] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Full MIDI
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#2A2D36] text-[#9CA3AF]">
                        <th className="py-2.5 pr-4 font-medium">Section</th>
                        <th className="py-2.5 px-4 font-medium">Bars</th>
                        <th className="py-2.5 px-4 font-medium">Energy</th>
                        <th className="py-2.5 px-4 font-medium">Active Layers</th>
                        <th className="py-2.5 pl-4 font-medium">Arrangement Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#23262F]">
                      {arrangement.sectionOffsets.map(({ section, startBar, endBar }) => (
                        <tr
                          key={section.id}
                          onClick={() => handleSeekBeat(startBar * 4)}
                          className="hover:bg-[#20232A] cursor-pointer"
                        >
                          <td className="py-3 pr-4 font-medium text-[#F3F4F6] whitespace-nowrap">
                            {section.name}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-[#D1D5DB] whitespace-nowrap">
                            {startBar + 1}–{endBar} ({section.bars})
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-[#E59F36] whitespace-nowrap">
                            {Math.round(section.energy * 100)}%
                          </td>
                          <td className="py-3 px-4 text-[#C4C8D0] whitespace-nowrap">
                            {section.activeTracks.join(' · ')}
                          </td>
                          <td className="py-3 pl-4 text-[#9CA3AF]">
                            {section.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">
                    Primary Progression (A Sections)
                  </h2>
                  <div className="divide-y divide-[#23262F]">
                    {preset.chordProgressionA.map((ch, idx) => (
                      <div
                        key={idx}
                        className="py-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-mono font-semibold text-[#E59F36]">
                          {ch.roman}
                        </span>
                        <span className="font-mono tabular-nums text-[#9CA3AF]">
                          Root +{ch.rootOffset} st · Intervals [{ch.intervals.join(', ')}]
                        </span>
                        <span className="font-mono tabular-nums text-[#D1D5DB]">
                          {ch.bars} {ch.bars === 1 ? 'bar' : 'bars'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">
                    Contrast Progression (Bridge / Lift)
                  </h2>
                  <div className="divide-y divide-[#23262F]">
                    {preset.chordProgressionB.map((ch, idx) => (
                      <div
                        key={idx}
                        className="py-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-mono font-semibold text-[#60A5FA]">
                          {ch.roman}
                        </span>
                        <span className="font-mono tabular-nums text-[#9CA3AF]">
                          Root +{ch.rootOffset} st · Intervals [{ch.intervals.join(', ')}]
                        </span>
                        <span className="font-mono tabular-nums text-[#D1D5DB]">
                          {ch.bars} {ch.bars === 1 ? 'bar' : 'bars'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5">
                <PianoRollCanvas
                  arrangement={arrangement}
                  currentBeat={currentBeat}
                  mutedTracks={mutedTracks}
                  onSeekBeat={handleSeekBeat}
                />
              </section>
            </div>
          )}

          {/* TAB 3: PATCHER BLUEPRINT */}
          {activeTab === 'patcher' && (
            <div className="space-y-6">
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-lg font-semibold text-[#F3F4F6]">
                      Max for Live Patcher Blueprint — {preset.deviceTitle}
                    </h1>
                    <p className="text-xs text-[#9CA3AF] mt-0.5">
                      Click any Max object below to inspect its inlets, outlets, and role inside Ableton Live.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                    <Sliders className="w-3.5 h-3.5 text-[#E59F36]" />
                    <span>{preset.m4lDeviceType}</span>
                  </div>
                </div>

                <PatcherDiagram
                  genre={preset}
                  selectedNodeId={selectedNode?.id ?? null}
                  onSelectNode={setSelectedNode}
                />

                {selectedNode && (
                  <div className="p-4 rounded-md bg-[#141518] border border-[#2A2D36] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono text-[#E59F36]">
                        [{selectedNode.label}] · class: {selectedNode.maxClass}
                      </div>
                      <p className="text-sm text-[#E6E8EC] mt-1">
                        {selectedNode.detail}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#8B92A0]">
                      Role: {selectedNode.role}
                    </span>
                  </div>
                )}
              </section>

              {/* MaxPat JSON & Companion JS Code Inspector */}
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-[#272A32] bg-[#1E2128] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 bg-[#141518] p-1 rounded-md border border-[#2A2D36]">
                    <button
                      onClick={() => setCodeTab('maxpat')}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                        codeTab === 'maxpat'
                          ? 'bg-[#262A34] text-[#F3F4F6]'
                          : 'text-[#9CA3AF] hover:text-[#E6E8EC]'
                      }`}
                    >
                      {preset.id}_relax_m4l.maxpat
                    </button>
                    <button
                      onClick={() => setCodeTab('js')}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                        codeTab === 'js'
                          ? 'bg-[#262A34] text-[#F3F4F6]'
                          : 'text-[#9CA3AF] hover:text-[#E6E8EC]'
                      }`}
                    >
                      relax_{preset.id}_engine.js
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyCode(codeTab)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#242832] hover:bg-[#2D323E] border border-[#343947] text-xs font-medium text-[#E6E8EC] whitespace-nowrap cursor-pointer"
                    >
                      {copiedType === codeTab ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#34D399]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy Code
                        </>
                      )}
                    </button>
                    <button
                      onClick={codeTab === 'maxpat' ? handleDownloadMaxPat : handleDownloadJs}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E59F36] text-[#141518] hover:bg-[#EEB253] text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download File
                    </button>
                  </div>
                </div>

                <pre className="p-5 text-xs font-mono text-[#CBD5E1] bg-[#141518] max-h-[380px] overflow-auto leading-relaxed">
                  {codeTab === 'maxpat' ? maxPatJson : maxJsCode}
                </pre>
              </section>
            </div>
          )}

          {/* TAB 4: ABLETON GUIDE */}
          {activeTab === 'guide' && (
            <div className="space-y-6">
              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-6 space-y-5">
                <div>
                  <h1 className="text-lg font-semibold text-[#F3F4F6]">
                    Installing & Using {preset.deviceTitle} in Ableton Live
                  </h1>
                  <p className="text-sm text-[#9CA3AF] mt-1">
                    Follow these steps to compile your exported Max for Live files into an Ableton Live .amxd device or drop the full arrangement straight into your project.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-4 rounded-md bg-[#141518] border border-[#272A32] space-y-2.5">
                    <h2 className="text-sm font-semibold text-[#F3F4F6]">
                      01. Download Both Max Files Together
                    </h2>
                    <p className="text-xs text-[#9CA3AF] leading-relaxed">
                      Download both <span className="font-mono text-[#E6E8EC]">{preset.id}_relax_m4l.maxpat</span> and{' '}
                      <span className="font-mono text-[#E6E8EC]">relax_{preset.id}_engine.js</span> and place them inside the same folder (for example, your Ableton User Library under Max MIDI Effect).
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        onClick={handleDownloadMaxPat}
                        className="px-3 py-1.5 rounded bg-[#E59F36] text-[#141518] text-xs font-semibold cursor-pointer"
                      >
                        Download .maxpat
                      </button>
                      <button
                        onClick={handleDownloadJs}
                        className="px-3 py-1.5 rounded bg-[#242832] text-[#E6E8EC] text-xs font-medium cursor-pointer"
                      >
                        Download .js
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-md bg-[#141518] border border-[#272A32] space-y-2.5">
                    <h2 className="text-sm font-semibold text-[#F3F4F6]">
                      02. Load as Max MIDI Effect + Add an Instrument
                    </h2>
                    <p className="text-xs text-[#9CA3AF] leading-relaxed">
                      In Ableton Live 12, drop an empty <span className="text-[#E6E8EC] font-medium">Max MIDI Effect</span> onto a MIDI track, then place an Ableton Instrument (such as <span className="text-[#E6E8EC]">Wavetable, Drift, Electric, or Collision</span>) <span className="text-[#E6E8EC] font-medium">after it</span>. Click the Edit icon on the Max device, open <span className="font-mono text-[#E6E8EC]">.maxpat</span> in Max, and save as <span className="font-mono text-[#E6E8EC]">.amxd</span>.
                    </p>
                  </div>

                  <div className="p-4 rounded-md bg-[#141518] border border-[#272A32] space-y-2.5">
                    <h2 className="text-sm font-semibold text-[#F3F4F6]">
                      03. Write Clips in Arrangement or Session View
                    </h2>
                    <p className="text-xs text-[#9CA3AF] leading-relaxed">
                      In <span className="text-[#E6E8EC] font-medium">Arrangement View</span>, double-click/select an empty MIDI clip so it opens in the Clip Detail view, then click <span className="font-mono text-[#E59F36]">Write Clip</span>. In <span className="text-[#E6E8EC] font-medium">Session View</span>, click any empty MIDI slot and click <span className="font-mono text-[#E59F36]">Write Clip</span>—the status line on the device will confirm the notes written.
                    </p>
                  </div>

                  <div className="p-4 rounded-md bg-[#141518] border border-[#272A32] space-y-2.5">
                    <h2 className="text-sm font-semibold text-[#F3F4F6]">
                      04. Instant Multi-Track MIDI Arrangement
                    </h2>
                    <p className="text-xs text-[#9CA3AF] leading-relaxed">
                      Want the complete {arrangement.totalBars}-bar structure immediately? Export the multi-track <span className="font-mono text-[#E6E8EC]">.mid</span> file and drag it into Ableton Arrangement View—Live will automatically split Chords, Melody, Bass, and Drums onto separate tracks with tempo and section markers.
                    </p>
                    <button
                      onClick={handleDownloadMidi}
                      className="px-3 py-1.5 rounded bg-[#242832] hover:bg-[#2E3340] text-[#E6E8EC] text-xs font-medium cursor-pointer"
                    >
                      Download Multi-Track .mid
                    </button>
                  </div>
                </div>
              </section>

              <section className="bg-[#1A1C21] border border-[#2A2D36] rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">
                    Ableton Signal Chain Tips ({preset.name})
                  </h2>
                  <ul className="space-y-2.5 text-xs text-[#C4C8D0] leading-relaxed list-disc pl-4">
                    {preset.abletonRoutingTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <h2 className="text-sm font-semibold text-[#F3F4F6]">
                    Recommended Ableton Stock Devices
                  </h2>
                  <div className="divide-y divide-[#23262F]">
                    {preset.recommendedLiveDevices.map((dev, idx) => (
                      <div
                        key={dev}
                        className="py-2 flex items-center justify-between text-xs"
                      >
                        <span className="text-[#E6E8EC] font-medium">
                          {String(idx + 1).padStart(2, '0')}. {dev}
                        </span>
                        <span className="font-mono text-[#8B92A0]">
                          Ableton Live Suite / Standard
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
