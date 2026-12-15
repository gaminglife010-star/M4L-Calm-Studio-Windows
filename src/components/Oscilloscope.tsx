import React, { useEffect, useRef } from 'react';
import { RelaxingAudioEngine } from '../audio/engine';

interface OscilloscopeProps {
  engine: RelaxingAudioEngine;
  isPlaying: boolean;
}

export const Oscilloscope: React.FC<OscilloscopeProps> = ({ engine, isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buffer = new Uint8Array(new ArrayBuffer(128));
    let rafId = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle center reference line
      ctx.strokeStyle = '#2A2D36';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const hasAudio = engine.getWaveformData(buffer);
      ctx.strokeStyle = hasAudio ? '#E59F36' : '#4B5563';
      ctx.lineWidth = 1.6;
      ctx.beginPath();

      for (let i = 0; i < buffer.length; i++) {
        const x = (i / (buffer.length - 1)) * w;
        const v = hasAudio ? (buffer[i] - 128) / 128 : 0;
        const y = h / 2 + v * (h * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (isPlaying) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [engine, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={180}
      height={36}
      aria-label="Live audio waveform oscilloscope"
      className="w-[180px] h-[36px] rounded bg-[#141518] border border-[#2A2D36]"
    />
  );
};
