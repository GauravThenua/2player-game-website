// Zero-dependency Web Audio API sound effects

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('duoplay_muted') === '1';
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('duoplay_muted', this.muted ? '1' : '0');
    return this.muted;
  }

  tone(freq, dur = 0.1, type = 'sine', vol = 0.12, slide = null) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  click() { this.tone(520, 0.06, 'triangle', 0.08, 620); }
  pop() { this.tone(360, 0.09, 'sine', 0.1, 680); }
  dice() {
    [220, 310, 270, 390, 460].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.055, 'square', 0.045), i * 48);
    });
  }
  hit() { this.tone(180, 0.18, 'sawtooth', 0.11, 70); }
  miss() { this.tone(240, 0.14, 'sine', 0.07, 150); }
  capture() {
    this.tone(440, 0.09, 'triangle', 0.12);
    setTimeout(() => this.tone(660, 0.12, 'triangle', 0.12), 70);
  }
  score() {
    this.tone(523, 0.1, 'triangle', 0.11);
    setTimeout(() => this.tone(659, 0.12, 'triangle', 0.12), 80);
  }
  go() { this.tone(880, 0.25, 'triangle', 0.14, 1180); }
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.13), i * 105));
  }
  lose() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'sawtooth', 0.08), i * 110));
  }
  draw() {
    this.tone(440, 0.14, 'sine', 0.09);
    setTimeout(() => this.tone(440, 0.18, 'sine', 0.09), 150);
  }
}

export const sound = new SoundEngine();
