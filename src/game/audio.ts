class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public pickup() {
    this.playTone(523.25, 0.11, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.09, 0.07);
  }

  public dropoff() {
    this.playTone(587.33, 0.1, 'triangle', 0.1, 0);
    this.playTone(783.99, 0.1, 'triangle', 0.1, 0.07);
    this.playTone(1046.5, 0.22, 'triangle', 0.11, 0.14);
  }

  public overtake() {
    this.playTone(740, 0.08, 'sine', 0.06, 0);
  }

  public hit() {
    this.playTone(135, 0.18, 'sawtooth', 0.1, 0);
    this.playTone(95, 0.22, 'square', 0.08, 0.04);
  }

  public levelUp() {
    this.playTone(440, 0.12, 'triangle', 0.08, 0);
    this.playTone(554.37, 0.12, 'triangle', 0.08, 0.09);
    this.playTone(659.25, 0.18, 'triangle', 0.09, 0.18);
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.1, i * 0.1));
  }

  public gameOver() {
    this.playTone(392, 0.2, 'sawtooth', 0.08, 0);
    this.playTone(329.63, 0.2, 'sawtooth', 0.08, 0.16);
    this.playTone(261.63, 0.35, 'sawtooth', 0.08, 0.32);
  }
}

export const soundEngine = new SoundEngine();
