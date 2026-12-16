import type { SynthProfile, Track } from '../types/music';
import { resolveTrackStream } from '../services/musicFeed';

type Listener = () => void;

const CHORD_PROGRESSIONS: Record<SynthProfile, number[][]> = {
  sufi: [
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 349.23], // Fmaj7
    [196.0, 246.94, 293.66, 392.0], // G6
    [164.81, 196.0, 246.94, 329.63], // Em7
  ],
  bollywood: [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0], // G
  ],
  hiphop: [
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 155.56, 196.0, 233.08], // Cm7
    [116.54, 146.83, 174.61, 220.0], // Bbmaj7
    [110.0, 138.59, 164.81, 196.0], // A7
  ],
  lofi: [
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [220.0, 261.63, 329.63, 392.0], // Am7
    [146.83, 185.0, 220.0, 261.63], // D7
  ],
  phonk: [
    [130.81, 155.56, 196.0, 233.08], // Cm7
    [103.83, 130.81, 155.56, 196.0], // Abmaj7
    [116.54, 146.83, 174.61, 207.65], // Bb7
    [98.0, 123.47, 146.83, 174.61], // G7
  ],
  pop: [
    [220.0, 277.18, 329.63, 440.0], // A
    [164.81, 207.65, 246.94, 329.63], // E
    [185.0, 220.0, 277.18, 329.63], // F#m7
    [146.83, 185.0, 220.0, 277.18], // Dmaj7
  ],
};

class HybridAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthIntervalId: number | null = null;
  private progressIntervalId: number | null = null;

  private currentTrack: Track | null = null;
  private isPlayingState = false;
  private usingNativeAudio = false;
  private currentTimeSec = 0;
  private durationSec = 30;
  private volume = 0.85;
  private stepCount = 0;
  private listeners = new Set<Listener>();
  private onEndedCallback: (() => void) | null = null;

  private ensureAudioEl(): HTMLAudioElement {
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.volume = this.volume;
      el.addEventListener('timeupdate', () => {
        if (this.usingNativeAudio) {
          this.currentTimeSec = el.currentTime || 0;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            this.durationSec = el.duration;
          }
          this.emit();
        }
      });
      el.addEventListener('ended', () => {
        if (this.usingNativeAudio) {
          this.isPlayingState = false;
          this.emit();
          this.onEndedCallback?.();
        }
      });
      el.addEventListener('error', () => {
        // Seamlessly fall back to synth groove if stream fails
        if (this.usingNativeAudio && this.currentTrack && this.isPlayingState) {
          this.usingNativeAudio = false;
          this.startSynthLoop(this.currentTrack);
        }
      });
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = this.volume * 0.28;
      this.masterGain.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  setOnEnded(cb: () => void) {
    this.onEndedCallback = cb;
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getSnapshot() {
    return {
      track: this.currentTrack,
      isPlaying: this.isPlayingState,
      currentTime: this.currentTimeSec,
      duration: this.durationSec,
      volume: this.volume,
      isLiveStream: this.usingNativeAudio,
    };
  }

  private stopSynth() {
    if (this.synthIntervalId !== null) {
      window.clearInterval(this.synthIntervalId);
      this.synthIntervalId = null;
    }
    if (this.progressIntervalId !== null) {
      window.clearInterval(this.progressIntervalId);
      this.progressIntervalId = null;
    }
  }

  private triggerSynthStep(track: Track) {
    const ctx = this.ensureAudioContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const progression = CHORD_PROGRESSIONS[track.synthProfile];
    const barIdx = Math.floor(this.stepCount / 8) % progression.length;
    const stepInBar = this.stepCount % 8;
    const chord = progression[barIdx];

    // Warm chord pad on beat 0
    if (stepInBar === 0) {
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.synthProfile === 'lofi' || track.synthProfile === 'sufi' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.11, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now);
        osc.stop(now + 1.5);
      });
    }

    // Plucked arpeggio / melodic motif
    if (stepInBar % 2 === 0 || track.synthProfile === 'sufi') {
      const note = chord[(stepInBar + barIdx) % chord.length] * (stepInBar === 4 ? 2 : 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = track.synthProfile === 'phonk' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.38);
    }

    // Deep sub kick on beats 0 and 4 (and syncopated beat 3 for hiphop/phonk)
    if (stepInBar === 0 || stepInBar === 4 || ((track.synthProfile === 'hiphop' || track.synthProfile === 'phonk') && stepInBar === 3)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    this.stepCount += 1;
  }

  private startSynthLoop(track: Track) {
    this.stopSynth();
    this.ensureAudioContext();
    const eighthMs = Math.max(160, Math.round((60 / track.bpm / 2) * 1000));
    this.triggerSynthStep(track);
    this.synthIntervalId = window.setInterval(() => {
      if (this.isPlayingState && !this.usingNativeAudio) {
        this.triggerSynthStep(track);
      }
    }, eighthMs);

    this.progressIntervalId = window.setInterval(() => {
      if (this.isPlayingState && !this.usingNativeAudio) {
        this.currentTimeSec += 0.25;
        if (this.currentTimeSec >= this.durationSec) {
          this.currentTimeSec = this.durationSec;
          this.isPlayingState = false;
          this.stopSynth();
          this.emit();
          this.onEndedCallback?.();
          return;
        }
        this.emit();
      }
    }, 250);
  }

  async playTrack(track: Track) {
    const isSameTrack = this.currentTrack?.id === track.id;
    if (isSameTrack && this.isPlayingState) {
      this.pause();
      return;
    }

    this.stopSynth();
    const el = this.ensureAudioEl();
    el.pause();

    this.currentTrack = track;
    this.currentTimeSec = isSameTrack ? this.currentTimeSec : 0;
    this.durationSec = track.previewUrl ? 30 : Math.min(track.durationSec, 180);
    this.isPlayingState = true;
    this.stepCount = 0;

    if (track.previewUrl) {
      this.usingNativeAudio = true;
      el.src = track.previewUrl;
      el.currentTime = this.currentTimeSec;
      el.play().catch(() => {
        this.usingNativeAudio = false;
        this.startSynthLoop(track);
      });
      this.emit();
      return;
    }

    // Immediate zero-latency start via Studio Synth Engine
    this.usingNativeAudio = false;
    this.startSynthLoop(track);
    this.emit();

    // Attempt silent background resolution to a real iTunes .m4a stream
    const resolved = await resolveTrackStream(track);
    if (
      resolved.previewUrl &&
      this.currentTrack?.id === track.id &&
      this.isPlayingState
    ) {
      track.previewUrl = resolved.previewUrl;
      if (resolved.artworkUrl && !track.coverImage) {
        track.coverImage = resolved.artworkUrl;
      }
      this.stopSynth();
      this.usingNativeAudio = true;
      el.src = resolved.previewUrl;
      el.currentTime = 0;
      this.currentTimeSec = 0;
      el.play().catch(() => {
        this.usingNativeAudio = false;
        this.startSynthLoop(track);
      });
      this.emit();
    }
  }

  togglePlayPause() {
    if (!this.currentTrack) return;
    if (this.isPlayingState) {
      this.pause();
    } else {
      this.resume();
    }
  }

  pause() {
    this.isPlayingState = false;
    if (this.usingNativeAudio && this.audioEl) {
      this.audioEl.pause();
    }
    this.stopSynth();
    this.emit();
  }

  resume() {
    if (!this.currentTrack) return;
    this.isPlayingState = true;
    if (this.usingNativeAudio && this.audioEl) {
      this.audioEl.play().catch(() => {
        this.usingNativeAudio = false;
        if (this.currentTrack) this.startSynthLoop(this.currentTrack);
      });
    } else {
      this.startSynthLoop(this.currentTrack);
    }
    this.emit();
  }

  seek(seconds: number) {
    const clamped = Math.max(0, Math.min(seconds, this.durationSec));
    this.currentTimeSec = clamped;
    if (this.usingNativeAudio && this.audioEl && Number.isFinite(this.audioEl.duration)) {
      this.audioEl.currentTime = clamped;
    }
    this.emit();
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.28, this.audioCtx.currentTime, 0.02);
    }
    this.emit();
  }
}

export const playerEngine = new HybridAudioEngine();
