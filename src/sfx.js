// ZzFX 21-Parameter Procedural Web Audio Sound Engine & Sound Bank for 《花串满堂》

class ZzFXSoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 0.72;
    this.lastPlayed = new Map();
    this.sampleRate = 44100;
    this.pentatonicHz = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    this.bank = {
      pick: [0.42, 0.02, 480, 0.004, 0.012, 0.045, 1, 1.3, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0.85, 0.01, 0, 1800],
      zipWhoosh: [0.34, 0.04, 310, 0.008, 0.02, 0.08, 0, 1.1, 14, 0, 0, 0, 0, 0.08, 0, 0, 0, 0.7, 0.02, 0, 2200],
      beadSnap: [0.48, 0, 523.25, 0.003, 0.018, 0.09, 0, 1.0, 0, 0, 120, 0.025, 0, 0, 0, 0, 0.03, 0.85, 0.015, 0, 3200],
      mysteryReveal: [0.46, 0, 659.25, 0.01, 0.04, 0.18, 1, 1.15, 5, 0, 220, 0.05, 0, 0, 12, 0, 0.06, 0.8, 0.03, 0, 0],
      bouquetComplete: [0.55, 0, 523.25, 0.012, 0.14, 0.28, 1, 1.1, 3, 0, 261.63, 0.06, 0.06, 0, 0, 0, 0.09, 0.88, 0.04, 0, 0],
      unlockRope: [0.52, 0.03, 392, 0.006, 0.05, 0.16, 1, 1.4, 9, 0, 196, 0.04, 0, 0.15, 0, 0, 0.05, 0.85, 0.02, 0, 0],
      invalid: [0.38, 0.04, 175, 0.005, 0.02, 0.08, 3, 1.4, -7, 0, 0, 0, 0, 0.25, 0, 0, 0, 0.65, 0.02, 0, 900],
      uiClick: [0.35, 0.02, 620, 0.004, 0.01, 0.032, 1, 1.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 0.01, 0, 2800],
      booster: [0.48, 0, 440, 0.01, 0.08, 0.2, 0, 1.1, 8, 0, 220, 0.05, 0.05, 0, 0, 0, 0.07, 0.85, 0.03, 0, 0],
      deadlock: [0.5, 0.02, 220, 0.01, 0.12, 0.35, 1, 1.5, -3, 0, -55, 0.1, 0, 0.12, 4, 0, 0.1, 0.7, 0.05, 0.1, 1200],
      victory: [0.58, 0, 523.25, 0.015, 0.18, 0.42, 1, 1.05, 2, 0, 261.63, 0.08, 0.075, 0, 0, 0, 0.12, 0.9, 0.05, 0, 0],
    };
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  buildSamples(volume = 1, randomness = 0.05, frequency = 220, attack = 0, sustain = 0, release = 0.1, shape = 0, shapeCurve = 1, slide = 0, deltaSlide = 0, pitchJump = 0, pitchJumpTime = 0, repeatTime = 0, noise = 0, modulation = 0, bitCrush = 0, delay = 0, sustainVolume = 1, decay = 0, tremolo = 0, filter = 0) {
    const PI2 = Math.PI * 2;
    const sign = (v) => (v < 0 ? -1 : 1);
    const R = this.sampleRate;
    const startSlide = (slide *= (500 * PI2) / R / R);
    const startFreq = (frequency *= ((1 + randomness * 2 * Math.random() - randomness) * PI2) / R);
    let b = [], t = 0, tm = 0, i = 0, j = 1, r = 0, c = 0, s = 0, f;
    attack = attack * R + 9;
    decay *= R; sustain *= R; release = Math.max(release, 0.02) * R; delay *= R;
    deltaSlide *= (500 * PI2) / R ** 3; modulation *= PI2 / R;
    pitchJump *= PI2 / R; pitchJumpTime *= R; repeatTime = (repeatTime * R) | 0;
    let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    if (filter) {
      const w0 = (PI2 * Math.abs(filter)) / R, cosW = Math.cos(w0), alpha = Math.sin(w0) / 1.414, a0 = 1 + alpha;
      b0 = (filter > 0 ? (1 - cosW) / 2 : (1 + cosW) / 2) / a0;
      b1 = (filter > 0 ? 1 - cosW : -(1 + cosW)) / a0;
      b2 = b0; a1 = (-2 * cosW) / a0; a2 = (1 - alpha) / a0;
    }
    const length = (attack + decay + sustain + release + delay) | 0;
    for (; i < length; b[i++] = s * volume * this.masterVolume) {
      if (!(++c % ((bitCrush * 100) | 0))) {
        s = shape ? shape > 1 ? shape > 2 ? shape > 3 ? shape > 4 ? (t % PI2 < PI2 * 0.5 ? 1 : -1) : Math.sin(t ** 3) : Math.max(Math.min(Math.tan(t), 1), -1) : 1 - (((((2 * t) / PI2) % 2) + 2) % 2) : 1 - 4 * Math.abs(Math.round(t / PI2) - t / PI2) : Math.sin(t);
        s = (repeatTime ? 1 - tremolo + tremolo * Math.sin((PI2 * i) / repeatTime) : 1) * sign(s) * Math.abs(s) ** shapeCurve * (i < attack ? i / attack : i < attack + decay ? 1 - ((i - attack) / decay) * (1 - sustainVolume) : i < attack + decay + sustain ? sustainVolume : i < length - delay ? ((length - i - delay) / release) * sustainVolume : 0);
        s = delay ? s / 2 + (delay > i ? 0 : ((i < length - delay ? 1 : (length - i) / delay) * b[(i - delay) | 0]) / 2) : s;
        if (filter) { const out = b0 * s + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = s; y2 = y1; y1 = out; s = out; }
      }
      f = (frequency += slide += deltaSlide) * Math.cos(modulation * tm++);
      t += f + f * noise * Math.sin(i ** 5);
      if (j && ++j > pitchJumpTime) { frequency += pitchJump; startFreq && (j = 0); }
      if (repeatTime && !(++r % repeatTime)) { frequency = startFreq; slide = startSlide; j = j || 1; }
    }
    return b;
  }

  playRaw(params, key = 'raw', cooldownMs = 35) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = performance.now();
    if (now - (this.lastPlayed.get(key) || 0) < cooldownMs) return;
    this.lastPlayed.set(key, now);
    const samples = this.buildSamples(...params);
    const buffer = this.ctx.createBuffer(1, samples.length, this.sampleRate);
    buffer.getChannelData(0).set(samples);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    source.start();
  }

  play(name, cooldownMs = 40) {
    const preset = this.bank[name];
    if (preset) this.playRaw([...preset], name, cooldownMs);
  }

  playBeadSnap(stepIndex = 0, comboCount = 0) {
    const preset = [...this.bank.beadSnap];
    const idx = Math.min(this.pentatonicHz.length - 1, stepIndex + Math.min(comboCount, 4));
    preset[1] = 0;
    preset[2] = this.pentatonicHz[idx];
    this.playRaw(preset, `snap_${stepIndex}`, 24);
  }

  playBouquetComplete(comboCount = 1) {
    const preset = [...this.bank.bouquetComplete];
    const scaleBoost = Math.pow(2, Math.min(comboCount - 1, 5) / 12);
    preset[2] = 523.25 * scaleBoost;
    preset[10] = 261.63 * scaleBoost;
    this.playRaw(preset, 'bouquetComplete', 80);
  }
}

export const sfx = new ZzFXSoundManager();
