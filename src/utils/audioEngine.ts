class SudokuAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.6;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.25,
    delay = 0,
    slideTo: number | null = null,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  playSelect(): void {
    this.playTone(520, 0.06, 'sine', 0.12, 0, 620);
  }

  playPlace(): void {
    this.playTone(660, 0.12, 'triangle', 0.22, 0, 880);
    this.playTone(1320, 0.09, 'sine', 0.1, 0.02);
  }

  playNote(): void {
    this.playTone(980, 0.045, 'square', 0.07, 0, 760);
  }

  playErase(): void {
    this.playTone(340, 0.09, 'sine', 0.14, 0, 180);
  }

  playConflict(): void {
    this.playTone(145, 0.34, 'sawtooth', 0.26, 0, 95);
    this.playTone(138, 0.34, 'square', 0.16, 0.04, 88);
  }

  playCompleteGroup(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.26, 'triangle', 0.2, idx * 0.07);
    });
  }

  playVictory(): void {
    const melody = [
      { f: 523.25, d: 0.18, t: 0 },
      { f: 659.25, d: 0.18, t: 0.14 },
      { f: 783.99, d: 0.18, t: 0.28 },
      { f: 1046.5, d: 0.45, t: 0.42 },
      { f: 783.99, d: 0.18, t: 0.72 },
      { f: 1046.5, d: 0.65, t: 0.88 },
    ];
    melody.forEach((n) => {
      this.playTone(n.f, n.d, 'triangle', 0.24, n.t);
      this.playTone(n.f * 1.5, n.d * 0.8, 'sine', 0.1, n.t + 0.02);
    });
  }
}

export const audioEngine = new SudokuAudioEngine();
