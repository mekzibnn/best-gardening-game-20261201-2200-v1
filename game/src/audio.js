// Season's Bounty — audio.js
// Tiny WebAudio sound effects, synthesized on the spot: no audio files,
// no network. Everything is guarded so a missing AudioContext never
// breaks the game (headless screenshots included).

export class Sfx {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch (err) {
      return null;
    }
  }

  tone(freq, dur, type, vol, when = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + when;
      gain.gain.setValueAtTime(vol || 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {
      /* silent */
    }
  }

  click() { this.tone(520, 0.07, 'square', 0.05); }
  plant() { this.tone(300, 0.09, 'triangle', 0.09); this.tone(420, 0.1, 'triangle', 0.07, 0.06); }
  water() { this.tone(900, 0.16, 'sine', 0.05); this.tone(620, 0.18, 'sine', 0.05, 0.09); }
  harvest() { this.tone(660, 0.09, 'triangle', 0.09); this.tone(880, 0.14, 'triangle', 0.09, 0.08); }
  coin() { this.tone(1180, 0.1, 'sine', 0.08); this.tone(1560, 0.16, 'sine', 0.07, 0.07); }
  error() { this.tone(180, 0.14, 'sawtooth', 0.05); }
  day() { this.tone(523, 0.1, 'triangle', 0.08); this.tone(659, 0.1, 'triangle', 0.08, 0.1); this.tone(784, 0.16, 'triangle', 0.08, 0.2); }
}
