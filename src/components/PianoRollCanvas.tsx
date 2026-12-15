import React, { useEffect, useRef } from 'react';
import { GeneratedArrangement, TrackRole } from '../audio/genres';

interface PianoRollCanvasProps {
  arrangement: GeneratedArrangement;
  currentBeat: number;
  mutedTracks: Record<TrackRole, boolean>;
  onSeekBeat?: (beat: number) => void;
}

const TRACK_COLORS: Record<TrackRole, string> = {
  chords: '#E59F36',
  melody: '#60A5FA',
  bass: '#34D399',
  drums: '#A78BFA',
};

export const PianoRollCanvas: React.FC<PianoRollCanvasProps> = ({
  arrangement,
  currentBeat,
  mutedTracks,
  onSeekBeat,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#141518';
    ctx.fillRect(0, 0, w, h);

    const totalBeats = Math.max(1, arrangement.totalBeats);
    const minPitch = 30;
    const maxPitch = 96;
    const pitchRange = maxPitch - minPitch;

    // Section vertical dividers
    for (const sec of arrangement.sectionOffsets) {
      const x = (sec.startBar * 4 / totalBeats) * w;
      ctx.strokeStyle = '#252831';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();

      ctx.fillStyle = '#6B7280';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillText(sec.section.name, x + 5, 13);
    }

    // Horizontal pitch guide lines (C3, C4, C5)
    [48, 60, 72].forEach((p) => {
      const y = h - ((p - minPitch) / pitchRange) * (h - 20) - 6;
      ctx.strokeStyle = '#1E2028';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });

    // MIDI Note rectangles
    for (const ev of arrangement.events) {
      const x = (ev.startBeat / totalBeats) * w;
      const noteW = Math.max(2, (ev.durationBeats / totalBeats) * w);
      const normPitch = Math.max(0, Math.min(1, (ev.pitch - minPitch) / pitchRange));
      const y = h - normPitch * (h - 22) - 8;

      ctx.fillStyle = TRACK_COLORS[ev.track];
      ctx.globalAlpha = mutedTracks[ev.track] ? 0.14 : 0.35 + (ev.velocity / 127) * 0.55;
      ctx.fillRect(x, y, noteW, 3);
    }
    ctx.globalAlpha = 1;

    // Playhead
    const px = (currentBeat / totalBeats) * w;
    ctx.strokeStyle = '#F3F4F6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }, [arrangement, currentBeat, mutedTracks]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSeekBeat || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeekBeat(ratio * arrangement.totalBeats);
  };

  return (
    <div className="space-y-2">
      <canvas
        ref={canvasRef}
        width={960}
        height={210}
        onClick={handleClick}
        className="w-full h-[210px] rounded-md border border-[#2A2D36] cursor-pointer block"
      />
      <div className="flex flex-wrap items-center justify-between text-xs text-[#9CA3AF]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-xs bg-[#E59F36]" /> Chords
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-xs bg-[#60A5FA]" /> Melody
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-xs bg-[#34D399]" /> Bass
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-1.5 rounded-xs bg-[#A78BFA]" /> Drums
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums">
          Click timeline to scrub · {arrangement.events.length} MIDI events across {arrangement.totalBars} bars
        </span>
      </div>
    </div>
  );
};
