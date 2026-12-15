import { GeneratedArrangement, GenrePreset, MidiNoteEvent, TrackRole } from './genres';

export interface PlaybackParams {
  bpm: number;
  warmth: number; // 0..1 controls lowpass cutoff
  reverb: number; // 0..1 controls wet reverb send
  textureLevel: number; // 0..1 controls ambient noise bed
  masterVolume: number; // 0..1
  mutedTracks: Record<TrackRole, boolean>;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class RelaxingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private textureGain: GainNode | null = null;
  private textureFilter: BiquadFilterNode | null = null;
  private textureLfo: OscillatorNode | null = null;
  private textureSource: AudioBufferSourceNode | null = null;
  private analyser: AnalyserNode | null = null;

  private isPlaying = false;
  private timerId: number | null = null;
  private currentBeat = 0;
  private nextNoteIndex = 0;
  private lastTickTime = 0;
  private activeTextureType: string | null = null;

  private arrangement: GeneratedArrangement | null = null;
  private preset: GenrePreset | null = null;
  private params: PlaybackParams = {
    bpm: 70,
    warmth: 0.5,
    reverb: 0.6,
    textureLevel: 0.3,
    masterVolume: 0.75,
    mutedTracks: { chords: false, melody: false, bass: false, drums: false },
  };
  private onProgress: ((beat: number) => void) | null = null;

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.params.masterVolume;

    this.warmthFilter = this.ctx.createBiquadFilter();
    this.warmthFilter.type = 'lowpass';
    this.warmthFilter.Q.value = 0.7;
    this.updateWarmthFilter(this.params.warmth);

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.82;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = this.params.reverb * 0.75;

    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this.createImpulseResponse(this.ctx, 3.2, 2.4);

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;

    // Routing: voices -> warmthFilter -> (dryGain + convolver->wetGain) -> masterGain -> analyser -> destination
    this.warmthFilter.connect(this.dryGain);
    this.warmthFilter.connect(this.convolver);
    this.convolver.connect(this.wetGain);

    this.dryGain.connect(this.masterGain);
    this.wetGain.connect(this.masterGain);

    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  private createImpulseResponse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Soft damped tail so reverb sounds warm, never metallic
        lp = lp * 0.68 + white * 0.32;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  private createTextureBuffer(ctx: AudioContext, type: 'rain' | 'vinyl' | 'ocean' | 'air'): AudioBuffer {
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        let sample = (b0 + b1 + b2) * 0.35;

        if (type === 'vinyl') {
          const crackle = Math.random() < 0.0018 ? (Math.random() * 2 - 1) * 0.45 : 0;
          sample = sample * 0.25 + crackle;
        } else if (type === 'rain') {
          sample = sample * 0.6 + white * 0.04;
        } else if (type === 'ocean') {
          sample = (b0 + b1) * 0.65;
        } else {
          sample = b0 * 0.45;
        }
        data[i] = Math.max(-1, Math.min(1, sample));
      }
    }
    return buffer;
  }

  private startTexture(type: 'rain' | 'vinyl' | 'ocean' | 'air') {
    if (!this.ctx || !this.masterGain) return;
    if (this.textureSource && this.activeTextureType === type) return;
    this.stopTexture();

    this.activeTextureType = type;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createTextureBuffer(this.ctx, type);
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = type === 'vinyl' ? 'bandpass' : 'lowpass';
    filter.frequency.value = type === 'vinyl' ? 1800 : type === 'ocean' ? 520 : type === 'rain' ? 2200 : 900;
    filter.Q.value = type === 'vinyl' ? 0.8 : 0.6;

    const gain = this.ctx.createGain();
    gain.gain.value = this.params.textureLevel * (type === 'vinyl' ? 0.26 : 0.22);

    if (type === 'ocean') {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 280;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.textureLfo = lfo;
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.textureSource = src;
    this.textureFilter = filter;
    this.textureGain = gain;
  }

  private stopTexture() {
    try {
      this.textureSource?.stop();
      this.textureSource?.disconnect();
    } catch {
      // ignore if already stopped
    }
    try {
      this.textureLfo?.stop();
      this.textureLfo?.disconnect();
    } catch {
      // ignore
    }
    this.textureSource = null;
    this.textureLfo = null;
    this.textureFilter = null;
    this.textureGain = null;
    this.activeTextureType = null;
  }

  private updateWarmthFilter(warmth: number) {
    if (!this.warmthFilter || !this.ctx) return;
    // warmth 0 = dark warm (750Hz), warmth 1 = bright clear (12500Hz)
    const freq = 750 * Math.pow(16, warmth);
    this.warmthFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
  }

  public updateParams(next: Partial<PlaybackParams>) {
    this.params = { ...this.params, ...next };
    if (!this.ctx) return;
    if (next.masterVolume !== undefined && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(next.masterVolume, this.ctx.currentTime, 0.04);
    }
    if (next.warmth !== undefined) {
      this.updateWarmthFilter(next.warmth);
    }
    if (next.reverb !== undefined && this.wetGain) {
      this.wetGain.gain.setTargetAtTime(next.reverb * 0.85, this.ctx.currentTime, 0.06);
    }
    if (next.textureLevel !== undefined && this.textureGain && this.preset) {
      const scale = this.preset.textureType === 'vinyl' ? 0.26 : 0.22;
      this.textureGain.gain.setTargetAtTime(next.textureLevel * scale, this.ctx.currentTime, 0.08);
    }
  }

  public loadArrangement(preset: GenrePreset, arrangement: GeneratedArrangement) {
    this.preset = preset;
    this.arrangement = arrangement;
    if (this.currentBeat >= arrangement.totalBeats) {
      this.currentBeat = 0;
    }
    this.syncNoteIndexToBeat(this.currentBeat);
    if (this.isPlaying) {
      this.startTexture(preset.textureType);
    }
  }

  private syncNoteIndexToBeat(beat: number) {
    if (!this.arrangement) {
      this.nextNoteIndex = 0;
      return;
    }
    const idx = this.arrangement.events.findIndex((e) => e.startBeat >= beat - 0.001);
    this.nextNoteIndex = idx === -1 ? this.arrangement.events.length : idx;
  }

  public async play(onProgress: (beat: number) => void, startBeat?: number) {
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.onProgress = onProgress;
    if (startBeat !== undefined) {
      this.currentBeat = startBeat;
    }
    this.syncNoteIndexToBeat(this.currentBeat);
    this.isPlaying = true;
    this.lastTickTime = this.ctx.currentTime;

    if (this.preset) {
      this.startTexture(this.preset.textureType);
    }

    if (this.timerId !== null) window.clearInterval(this.timerId);
    this.timerId = window.setInterval(() => this.schedulerTick(), 30);
  }

  public pause() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.stopTexture();
  }

  public stop() {
    this.pause();
    this.currentBeat = 0;
    this.nextNoteIndex = 0;
    this.onProgress?.(0);
  }

  public seekToBeat(beat: number) {
    this.currentBeat = Math.max(0, beat);
    this.syncNoteIndexToBeat(this.currentBeat);
    this.onProgress?.(this.currentBeat);
  }

  public getWaveformData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  private schedulerTick() {
    if (!this.ctx || !this.isPlaying || !this.arrangement || !this.preset) return;
    const now = this.ctx.currentTime;
    const dt = Math.min(0.15, now - this.lastTickTime);
    this.lastTickTime = now;

    const beatsPerSec = this.params.bpm / 60;
    const prevBeat = this.currentBeat;
    this.currentBeat += dt * beatsPerSec;

    if (this.currentBeat >= this.arrangement.totalBeats) {
      this.currentBeat = this.currentBeat % this.arrangement.totalBeats;
      this.nextNoteIndex = 0;
    }

    const lookaheadBeats = 0.22 * beatsPerSec;
    const windowEnd = this.currentBeat + lookaheadBeats;

    const events = this.arrangement.events;
    while (this.nextNoteIndex < events.length) {
      const ev = events[this.nextNoteIndex];
      if (ev.startBeat <= windowEnd) {
        if (ev.startBeat >= prevBeat - 0.05 && !this.params.mutedTracks[ev.track]) {
          const offsetSec = Math.max(0, (ev.startBeat - this.currentBeat) / beatsPerSec);
          const durSec = Math.max(0.08, ev.durationBeats / beatsPerSec);
          this.triggerEvent(ev, now + offsetSec, durSec);
        }
        this.nextNoteIndex++;
      } else {
        break;
      }
    }

    this.onProgress?.(this.currentBeat);
  }

  private triggerEvent(ev: MidiNoteEvent, time: number, durSec: number) {
    if (!this.ctx || !this.warmthFilter || !this.preset) return;
    const vel = ev.velocity / 127;

    if (ev.track === 'drums') {
      this.triggerDrum(ev.pitch, time, vel);
      return;
    }

    if (ev.track === 'bass') {
      this.triggerBass(ev.pitch, time, durSec, vel);
      return;
    }

    if (ev.track === 'chords') {
      switch (this.preset.chordSynth) {
        case 'pad':
          this.triggerPad(ev.pitch, time, durSec, vel);
          break;
        case 'rhodes':
          this.triggerRhodes(ev.pitch, time, durSec, vel);
          break;
        case 'feltpiano':
          this.triggerFeltPiano(ev.pitch, time, durSec, vel);
          break;
        case 'nylon':
          this.triggerPluck(ev.pitch, time, durSec, vel, 1300);
          break;
        case 'harp':
          this.triggerPluck(ev.pitch, time, durSec, vel, 2400);
          break;
      }
      return;
    }

    if (ev.track === 'melody') {
      switch (this.preset.melodySynth) {
        case 'shimmer':
          this.triggerPad(ev.pitch, time, durSec, vel * 0.65);
          break;
        case 'bell':
          this.triggerRhodes(ev.pitch, time, durSec, vel * 0.72);
          break;
        case 'cello':
          this.triggerCello(ev.pitch, time, durSec, vel * 0.78);
          break;
        case 'pluck':
          this.triggerPluck(ev.pitch, time, durSec, vel * 0.8, 1900);
          break;
        case 'flute':
          this.triggerFlute(ev.pitch, time, durSec, vel * 0.72);
          break;
      }
    }
  }

  private triggerPad(midi: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.0035, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, time);

    const env = this.ctx.createGain();
    const attack = Math.min(1.1, dur * 0.35);
    const release = 1.2;
    const peak = vel * 0.085;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + attack);
    env.gain.setValueAtTime(peak * 0.85, time + dur);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + release);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(this.warmthFilter);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + release + 0.05);
    osc2.stop(time + dur + release + 0.05);
  }

  private triggerRhodes(midi: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();

    carrier.type = 'sine';
    mod.type = 'sine';
    carrier.frequency.setValueAtTime(freq, time);
    mod.frequency.setValueAtTime(freq * 2, time);

    modGain.gain.setValueAtTime(freq * 0.85 * vel, time);
    modGain.gain.exponentialRampToValueAtTime(0.1, time + 0.35);

    const env = this.ctx.createGain();
    const peak = vel * 0.14;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.012);
    env.gain.exponentialRampToValueAtTime(peak * 0.25, time + Math.min(dur, 1.4));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(this.warmthFilter);

    carrier.start(time);
    mod.start(time);
    carrier.stop(time + dur + 0.4);
    mod.stop(time + dur + 0.4);
  }

  private triggerFeltPiano(midi: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    osc.type = 'triangle';
    oscSub.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    oscSub.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100 + vel * 900, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + 0.8);

    const env = this.ctx.createGain();
    const peak = vel * 0.16;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.65);

    osc.connect(filter);
    oscSub.connect(filter);
    filter.connect(env);
    env.connect(this.warmthFilter);

    osc.start(time);
    oscSub.start(time);
    osc.stop(time + dur + 0.7);
    oscSub.stop(time + dur + 0.7);
  }

  private triggerPluck(midi: number, time: number, dur: number, vel: number, brightHz: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(brightHz, time);
    filter.frequency.exponentialRampToValueAtTime(380, time + 0.65);

    const env = this.ctx.createGain();
    const peak = vel * 0.14;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.warmthFilter);

    osc.start(time);
    osc.stop(time + dur + 0.4);
  }

  private triggerCello(midi: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(880, time);

    const env = this.ctx.createGain();
    const peak = vel * 0.095;
    const attack = Math.min(0.28, dur * 0.3);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + attack);
    env.gain.setValueAtTime(peak * 0.8, time + dur);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.45);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.warmthFilter);

    osc.start(time);
    osc.stop(time + dur + 0.5);
  }

  private triggerFlute(midi: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.frequency.value = 4.6;
    vibGain.gain.value = 3.2;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const env = this.ctx.createGain();
    const peak = vel * 0.11;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

    osc.connect(env);
    env.connect(this.warmthFilter);

    osc.start(time);
    vib.start(time);
    osc.stop(time + dur + 0.4);
    vib.stop(time + dur + 0.4);
  }

  private triggerBass(midi: number, time: number, dur: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    const env = this.ctx.createGain();
    const peak = vel * 0.22;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.22);

    osc.connect(env);
    env.connect(this.warmthFilter);
    osc.start(time);
    osc.stop(time + dur + 0.26);
  }

  private triggerDrum(pitch: number, time: number, vel: number) {
    if (!this.ctx || !this.warmthFilter) return;

    if (pitch === 36) {
      // Soft Kick
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.14);
      env.gain.setValueAtTime(vel * 0.38, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
      osc.connect(env);
      env.connect(this.warmthFilter);
      osc.start(time);
      osc.stop(time + 0.26);
    } else if (pitch === 37) {
      // Rim / Cross Stick
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, time);
      osc.frequency.exponentialRampToValueAtTime(380, time + 0.035);
      env.gain.setValueAtTime(vel * 0.14, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      osc.connect(env);
      env.connect(this.warmthFilter);
      osc.start(time);
      osc.stop(time + 0.07);
    } else {
      // Snare (38) or Hat / Brush (42) via short filtered noise
      const len = Math.floor(this.ctx.sampleRate * (pitch === 38 ? 0.16 : 0.06));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = pitch === 38 ? 'bandpass' : 'highpass';
      filter.frequency.value = pitch === 38 ? 1400 : 5200;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(vel * (pitch === 38 ? 0.16 : 0.07), time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + (pitch === 38 ? 0.16 : 0.055));

      src.connect(filter);
      filter.connect(env);
      env.connect(this.warmthFilter);
      src.start(time);
    }
  }
}
