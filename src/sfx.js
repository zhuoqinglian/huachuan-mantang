// Studio-Grade Procedural Web Audio Sound Engine (ZzFX 21-Parameter Core + Acoustic Mastering Bus)
// Designed for 《花串满堂》 — Layered Jade/Porcelain Foley, Stereo Pavilion Reverb, Warm Compressor & Silk Guzheng BGM

class ZzFXSoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.masterVolume = 0.78;
    this.bgmVolume = 0.24;
    this.lastPlayed = new Map();
    this.sampleRate = 44100;

    // Master studio bus nodes (initialized lazily on unlock)
    this.masterGain = null;
    this.compressor = null;
    this.sfxDryBus = null;
    this.reverbNode = null;
    this.reverbReturn = null;
    this.bgmGain = null;
    this.bgmReverbSend = null;

    // BGM Web Audio lookahead scheduler state
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._bgmNextTime = 0;
    this._bgmStepDur = 60 / 104 / 2; // 104 BPM eighth notes (~0.288s)
    this._bgmRunning = false;

    // Warm C-Major Pentatonic Scale (宫商角徵羽: C5..C7)
    this.pentatonicHz = [
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0,
    ];

    // 8-bar (64 eighth-note steps) lighthearted Chinese courtyard pentatonic loop
    const N = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0,
      C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
      C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5,
    };

    this.bgmLead = [
      N.E5, 0, N.G5, N.A5, N.G5, 0, N.E5, N.D5,
      N.C5, 0, N.D5, N.E5, N.G5, 0, 0, 0,
      N.A5, 0, N.C6, N.A5, N.G5, 0, N.E5, N.G5,
      N.D5, 0, N.E5, N.D5, N.C5, 0, 0, 0,
      N.G5, 0, N.A5, N.C6, N.A5, 0, N.G5, N.E5,
      N.D5, 0, N.E5, N.G5, N.E5, 0, N.D5, 0,
      N.C5, N.D5, N.E5, 0, N.G5, 0, N.A5, N.G5,
      N.E5, 0, N.D5, 0, N.C5, 0, 0, 0,
    ];

    this.bgmArp = [
      N.C4, 0, N.G4, 0, N.E4, 0, N.G4, 0,
      N.G3, 0, N.D4, 0, N.G4, 0, N.D4, 0,
      N.A3, 0, N.E4, 0, N.A4, 0, N.E4, 0,
      N.G3, 0, N.D4, 0, N.G4, 0, 0, 0,
      N.C4, 0, N.G4, 0, N.E4, 0, N.G4, 0,
      N.A3, 0, N.C4, 0, N.E4, 0, N.C4, 0,
      N.D4, 0, N.G4, 0, N.D4, 0, N.G4, 0,
      N.C4, 0, N.E4, 0, N.G4, 0, 0, 0,
    ];

    this.bgmBass = [
      N.C3, 0, 0, 0, N.G3, 0, 0, 0,
      N.G3, 0, 0, 0, N.D3, 0, 0, 0,
      N.A3, 0, 0, 0, N.E3, 0, 0, 0,
      N.G3, 0, 0, 0, N.D3, 0, 0, 0,
      N.C3, 0, 0, 0, N.G3, 0, 0, 0,
      N.F3, 0, 0, 0, N.C3, 0, 0, 0,
      N.D3, 0, 0, 0, N.G3, 0, 0, 0,
      N.C3, 0, 0, 0, N.C3, 0, 0, 0,
    ];

    // Declarative 21-parameter ZzFX Foley & Instrument Building Blocks
    // [vol, rand, freq, atk, sus, rel, shape, curve, slide, dSlide, pJump, pJumpT, rep, noise, mod, crush, delay, susVol, dec, trem, filter]
    this.bank = {
      // Crisp micro-transient clicks (wooden fingernail, porcelain contact, silk brush, brass clasp)
      woodClick: [0.22, 0.04, 1650, 0.001, 0.002, 0.016, 4, 1.35, -8, 0, 0, 0, 0, 0.35, 0, 0, 0, 0.35, 0.004, 0, 2400],
      porcelainTap: [0.24, 0.03, 2450, 0.001, 0.003, 0.02, 4, 1.2, -5, 0, 0, 0, 0, 0.28, 0, 0, 0, 0.3, 0.005, 0, 3200],
      silkBrush: [0.2, 0.04, 920, 0.01, 0.016, 0.078, 4, 0.9, 6, 0, 0, 0, 0, 0.42, 0, 0, 0, 0.52, 0.018, 0, 2100],
      brassClasp: [0.24, 0.02, 3100, 0.001, 0.003, 0.024, 4, 1.15, -4, 0, 0, 0, 0, 0.25, 0, 0, 0, 0.32, 0.006, 0, 4200],

      // Warm jade & porcelain tonal bodies (zero randomness for pure musical intonation)
      jadeBody: [0.46, 0, 523.25, 0.002, 0.012, 0.22, 0, 0.84, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.38, 0.032, 0, 3400],
      jadeHarmonic: [0.16, 0, 1046.5, 0.001, 0.006, 0.11, 1, 0.72, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0.018, 0, 4200],
      crystalGlint: [0.12, 0, 1567.98, 0.002, 0.006, 0.18, 0, 0.88, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.28, 0.022, 0, 5200],

      // Expressive plucked string & warm bass resonance
      guzhengPluck: [0.4, 0, 523.25, 0.002, 0.014, 0.3, 1, 0.74, 0, 0, 0, 0, 0, 0.02, 0, 0, 0, 0.36, 0.04, 0, 3200],
      warmBass: [0.34, 0, 261.63, 0.006, 0.02, 0.42, 0, 0.86, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.45, 0.045, 0, 950],

      // Tactile jade lift pop (clean 4th lift D5 -> G5)
      pickBody: [0.34, 0.01, 440, 0.002, 0.008, 0.055, 0, 0.86, 0, 0, 147.33, 0.011, 0, 0, 0, 0, 0, 0.55, 0.014, 0, 2600],
      // Luxury mechanical ceramic notch on magnetic drag hover
      hoverNotch: [0.14, 0.01, 1318.51, 0.001, 0.002, 0.022, 0, 0.82, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35, 0.005, 0, 3400],
      // Soft rosewood knock (UI button & muted invalid bounce)
      rosewoodKnock: [0.32, 0.015, 659.25, 0.002, 0.006, 0.042, 0, 0.86, -2.5, 0, 0, 0, 0, 0, 0, 0, 0, 0.45, 0.01, 0, 2200],
      mutedWood: [0.32, 0.02, 220, 0.003, 0.008, 0.068, 0, 0.9, -2.2, 0, 0, 0, 0, 0, 0, 0, 0, 0.42, 0.016, 0, 680],
    };

    // Multi-layered studio events (each layer has independent ZzFX preset, filter, wet reverb send & stereo pan)
    this.events = {
      pick: [
        { preset: 'woodClick', vol: 0.16, offset: 0, wet: 0.08, pan: 0, bp: 2200, bpQ: 1.2 },
        { preset: 'pickBody', vol: 0.32, offset: 0.002, wet: 0.24, pan: 0, lpf: 2600, expDecay: 0.065 },
        { preset: 'crystalGlint', freq: 1174.66, vol: 0.09, rel: 0.055, offset: 0.01, wet: 0.34, pan: 0.08, expDecay: 0.06 },
      ],
      hoverTick: [
        { preset: 'woodClick', freq: 1850, vol: 0.08, rel: 0.012, offset: 0, wet: 0.06, bp: 2600, bpQ: 1.5 },
        { preset: 'hoverNotch', vol: 0.12, offset: 0, wet: 0.16, expDecay: 0.024 },
      ],
      zipWhoosh: [
        { preset: 'silkBrush', vol: 0.19, offset: 0, wet: 0.28, bp: 1750, bpQ: 1.15, pan: -0.08 },
        { preset: 'jadeHarmonic', freq: 659.25, vol: 0.08, rel: 0.065, offset: 0.008, wet: 0.36, pan: 0.1, lpf: 2400, expDecay: 0.07 },
      ],
      uiClick: [
        { preset: 'woodClick', freq: 1500, vol: 0.15, rel: 0.012, offset: 0, wet: 0.08, bp: 1900, bpQ: 1.3 },
        { preset: 'rosewoodKnock', freq: 659.25, vol: 0.26, offset: 0.001, wet: 0.2, lpf: 2400, expDecay: 0.048 },
      ],
      invalid: [
        { preset: 'mutedWood', freq: 220, vol: 0.28, offset: 0, wet: 0.14, lpf: 640, expDecay: 0.065 },
        { preset: 'mutedWood', freq: 174.61, vol: 0.24, offset: 0.068, wet: 0.18, lpf: 560, expDecay: 0.08 },
      ],
      mysteryReveal: [
        { preset: 'silkBrush', vol: 0.15, rel: 0.06, offset: 0, wet: 0.25, bp: 2300, bpQ: 1.2 },
        { preset: 'jadeBody', freq: 783.99, vol: 0.34, rel: 0.2, offset: 0.012, wet: 0.38, pan: -0.22, expDecay: 0.2 },
        { preset: 'jadeBody', freq: 987.77, vol: 0.36, rel: 0.22, offset: 0.064, wet: 0.42, pan: 0.0, expDecay: 0.22 },
        { preset: 'jadeBody', freq: 1174.66, vol: 0.38, rel: 0.26, offset: 0.118, wet: 0.46, pan: 0.22, expDecay: 0.26 },
        { preset: 'crystalGlint', freq: 1567.98, vol: 0.18, rel: 0.3, offset: 0.145, wet: 0.56, pan: 0.12, expDecay: 0.32 },
      ],
      unlockRope: [
        { preset: 'brassClasp', vol: 0.2, offset: 0, wet: 0.18, bp: 3000, bpQ: 1.3 },
        { preset: 'guzhengPluck', freq: 880.0, vol: 0.36, rel: 0.22, offset: 0.036, wet: 0.38, pan: -0.15, expDecay: 0.24 },
        { preset: 'jadeBody', freq: 1318.51, vol: 0.4, rel: 0.28, offset: 0.095, wet: 0.44, pan: 0.16, expDecay: 0.3 },
        { preset: 'crystalGlint', freq: 1760.0, vol: 0.15, rel: 0.28, offset: 0.125, wet: 0.52, pan: 0.08, expDecay: 0.3 },
      ],
      booster: [
        { preset: 'silkBrush', vol: 0.14, rel: 0.065, offset: 0, wet: 0.28, bp: 2000, bpQ: 1.1 },
        { preset: 'guzhengPluck', freq: 523.25, vol: 0.32, rel: 0.18, offset: 0.0, wet: 0.34, pan: -0.26, expDecay: 0.19 },
        { preset: 'guzhengPluck', freq: 659.25, vol: 0.35, rel: 0.2, offset: 0.045, wet: 0.38, pan: -0.08, expDecay: 0.21 },
        { preset: 'guzhengPluck', freq: 783.99, vol: 0.38, rel: 0.24, offset: 0.09, wet: 0.42, pan: 0.1, expDecay: 0.25 },
        { preset: 'jadeBody', freq: 1046.5, vol: 0.42, rel: 0.32, offset: 0.138, wet: 0.48, pan: 0.26, expDecay: 0.34 },
      ],
      deadlock: [
        { preset: 'guzhengPluck', freq: 659.25, vol: 0.32, rel: 0.24, offset: 0.0, wet: 0.4, pan: -0.1, lpf: 2100, expDecay: 0.26 },
        { preset: 'guzhengPluck', freq: 587.33, vol: 0.3, rel: 0.26, offset: 0.12, wet: 0.42, pan: 0.05, lpf: 1900, expDecay: 0.28 },
        { preset: 'jadeBody', freq: 440.0, vol: 0.34, rel: 0.38, offset: 0.24, wet: 0.46, pan: 0.0, lpf: 1700, expDecay: 0.4 },
      ],
      victory: [
        { preset: 'warmBass', freq: 261.63, vol: 0.3, rel: 0.55, offset: 0.0, wet: 0.32, pan: 0, expDecay: 0.6 },
        { preset: 'guzhengPluck', freq: 523.25, vol: 0.34, rel: 0.22, offset: 0.0, wet: 0.36, pan: -0.34, expDecay: 0.24 },
        { preset: 'guzhengPluck', freq: 587.33, vol: 0.36, rel: 0.22, offset: 0.062, wet: 0.38, pan: -0.2, expDecay: 0.24 },
        { preset: 'guzhengPluck', freq: 659.25, vol: 0.38, rel: 0.24, offset: 0.124, wet: 0.4, pan: -0.06, expDecay: 0.26 },
        { preset: 'guzhengPluck', freq: 783.99, vol: 0.4, rel: 0.26, offset: 0.186, wet: 0.42, pan: 0.08, expDecay: 0.28 },
        { preset: 'guzhengPluck', freq: 880.0, vol: 0.42, rel: 0.28, offset: 0.252, wet: 0.45, pan: 0.22, expDecay: 0.3 },
        // Grand Cmaj9 resolution chord bloom
        { preset: 'warmBass', freq: 130.81, vol: 0.26, rel: 0.72, offset: 0.34, wet: 0.3, pan: 0, expDecay: 0.76 },
        { preset: 'jadeBody', freq: 1046.5, vol: 0.46, rel: 0.58, offset: 0.34, wet: 0.5, pan: -0.12, expDecay: 0.62 },
        { preset: 'jadeBody', freq: 1318.51, vol: 0.32, rel: 0.56, offset: 0.365, wet: 0.52, pan: 0.14, expDecay: 0.6 },
        { preset: 'crystalGlint', freq: 1567.98, vol: 0.22, rel: 0.52, offset: 0.395, wet: 0.58, pan: 0.28, expDecay: 0.56 },
        { preset: 'crystalGlint', freq: 2093.0, vol: 0.14, rel: 0.46, offset: 0.43, wet: 0.62, pan: -0.24, expDecay: 0.5 },
      ],
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopBgm(true);
        } else if (this.bgmEnabled && !this.muted && this.ctx) {
          this.startBgm();
        }
      });
    }
  }

  // Generate warm wooden-pavilion stereo impulse response for lush acoustic space
  _createPavilionIR(ctx, durationSec = 1.45) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, length, rate);

    // Deterministic mulberry32 PRNG so IR sounds consistent and musical across sessions
    let seed = 0x9e3779b9;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1;
    };

    // Early reflections (wooden courtyard pavilion geometry, in seconds)
    const early = [
      { t: 0.011, gL: 0.42, gR: 0.28 },
      { t: 0.021, gL: 0.24, gR: 0.38 },
      { t: 0.034, gL: 0.3, gR: 0.22 },
      { t: 0.049, gL: 0.18, gR: 0.26 },
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      // One-pole lowpass damping state for warm velvet silk tail (no metallic hiss)
      let lp = 0;
      const damp = 0.24;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const env = Math.pow(1 - progress, 3.1) * 0.45;
        const white = rand();
        lp += (white - lp) * damp;
        // Fade in tail smoothly over first 18ms so early reflections breathe cleanly
        const fadeIn = Math.min(1, i / (rate * 0.018));
        data[i] = lp * env * fadeIn;
      }
      for (const er of early) {
        const idx = Math.floor(er.t * rate);
        if (idx < length) {
          data[idx] += ch === 0 ? er.gL : er.gR;
        }
      }
    }
    return impulse;
  }

  _initAudioGraph() {
    const ctx = this.ctx;

    // Master bus: Soft dynamics compressor prevents harsh clipping & glues SFX + BGM
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -13;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3.8;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.15;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Dry SFX bus (gentle high-shelf air warmth)
    this.sfxDryBus = ctx.createGain();
    this.sfxDryBus.gain.value = 0.92;
    this.sfxDryBus.connect(this.compressor);

    // Lush Stereo Pavilion Reverb Return
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this._createPavilionIR(ctx, 1.45);

    const reverbTone = ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.value = 3600;

    this.reverbReturn = ctx.createGain();
    this.reverbReturn.gain.value = 0.56;

    this.reverbNode.connect(reverbTone);
    reverbTone.connect(this.reverbReturn);
    this.reverbReturn.connect(this.compressor);

    // BGM dedicated bus (with gentle reverb send for airy courtyard ambience)
    this.bgmGain = ctx.createGain();
    this.bgmGain.gain.value = this.bgmEnabled && !this.muted ? this.bgmVolume : 0;
    this.bgmGain.connect(this.compressor);

    this.bgmReverbSend = ctx.createGain();
    this.bgmReverbSend.gain.value = 0.36;
    this.bgmGain.connect(this.bgmReverbSend);
    this.bgmReverbSend.connect(this.reverbNode);
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this._initAudioGraph();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.bgmEnabled && !this.muted && !this._bgmRunning) this.startBgm();
      }).catch(() => {});
    } else if (this.ctx && this.bgmEnabled && !this.muted && !this._bgmRunning) {
      this.startBgm();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0 : this.masterVolume, now + 0.06);
    }
    this._syncBgmGain();
    if (this.muted) {
      this.stopBgm(true);
    } else if (this.bgmEnabled && this.ctx) {
      this.startBgm();
    }
    return this.muted;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.unlock();
      if (!this.muted) this.startBgm();
    } else {
      this.stopBgm(false);
    }
    this._syncBgmGain();
    return this.bgmEnabled;
  }

  _syncBgmGain() {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const target = this.bgmEnabled && !this.muted ? this.bgmVolume : 0;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
    this.bgmGain.gain.linearRampToValueAtTime(target, now + 0.16);
  }

  duckBgm(durationSec = 1.5) {
    if (!this.ctx || !this.bgmGain || !this.bgmEnabled || this.muted) return;
    const now = this.ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
    this.bgmGain.gain.linearRampToValueAtTime(this.bgmVolume * 0.18, now + 0.08);
    this.bgmGain.gain.setValueAtTime(this.bgmVolume * 0.18, now + durationSec);
    this.bgmGain.gain.linearRampToValueAtTime(this.bgmVolume, now + durationSec + 0.5);
  }

  startBgm() {
    if (!this.ctx || !this.bgmGain || this._bgmRunning || !this.bgmEnabled || this.muted) return;
    this._bgmRunning = true;
    this._bgmNextTime = this.ctx.currentTime + 0.08;
    this._syncBgmGain();
    this._bgmTimer = setInterval(() => this._tickBgm(), 90);
  }

  stopBgm(keepStep = false) {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
    this._bgmRunning = false;
    if (!keepStep) this._bgmStep = 0;
    this._syncBgmGain();
  }

  _tickBgm() {
    if (!this.ctx || !this._bgmRunning || this.ctx.state !== 'running') return;
    const lookahead = 0.26;
    while (this._bgmNextTime < this.ctx.currentTime + lookahead) {
      this._scheduleBgmStep(this._bgmStep, this._bgmNextTime);
      this._bgmStep = (this._bgmStep + 1) % this.bgmLead.length;
      this._bgmNextTime += this._bgmStepDur;
    }
  }

  _scheduleBgmStep(step, time) {
    const leadHz = this.bgmLead[step];
    const arpHz = this.bgmArp[step];
    const bassHz = this.bgmBass[step];

    // 1. Dual-detuned silk guzheng lead (warm organic chorus + dynamic filter pluck)
    if (leadHz) {
      this._playBgmGuzheng(leadHz, time, 0.28, 0.56, -0.16);
      if (step % 8 === 0) {
        this._playBgmBell(leadHz * 2, time + 0.008, 0.075, 0.34, 0.18);
      }
    }
    // 2. Warm plucked zhongruan harmony on right stereo pocket
    if (arpHz) {
      this._playBgmBell(arpHz, time, 0.14, 0.42, 0.22);
    }
    // 3. Soft velvet bass foundation in center
    if (bassHz) {
      this._playBgmBass(bassHz, time, 0.22, 0.68);
    }
    // 4. Delicate organic bamboo woodblock on offbeats
    if (step % 4 === 2) {
      this._playBgmWoodblock(time, step % 8 === 6 ? 1040 : 840, 0.045, 0.08);
    }
  }

  _connectPanned(node, destination, pan = 0) {
    if (this.ctx.createStereoPanner && Math.abs(pan) > 0.001) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      panner.connect(destination);
    } else {
      node.connect(destination);
    }
  }

  _playBgmGuzheng(freq, time, peakGain, duration, pan = 0) {
    const ctx = this.ctx;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freq * 1.0018, time);
    oscB.frequency.setValueAtTime(freq * 0.9982, time);

    filter.type = 'lowpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(3200, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + duration * 0.85);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.009);
    gain.gain.exponentialRampToValueAtTime(peakGain * 0.28, time + 0.11);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    this._connectPanned(gain, this.bgmGain, pan);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + duration + 0.03);
    oscB.stop(time + duration + 0.03);
  }

  _playBgmBell(freq, time, peakGain, duration, pan = 0) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    this._connectPanned(gain, this.bgmGain, pan);

    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  _playBgmBass(freq, time, peakGain, duration) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  _playBgmWoodblock(time, freq, peakGain, pan = 0) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.024);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq * 1.1, time);
    bp.Q.value = 1.6;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);

    osc.connect(bp);
    bp.connect(gain);
    this._connectPanned(gain, this.bgmGain, pan);

    osc.start(time);
    osc.stop(time + 0.038);
  }

  // Core ZzFX 21-parameter synthesizer (KilledByAPixel/ZzFX contract)
  buildSamples(
    volume = 1,
    randomness = 0.05,
    frequency = 220,
    attack = 0,
    sustain = 0,
    release = 0.1,
    shape = 0,
    shapeCurve = 1,
    slide = 0,
    deltaSlide = 0,
    pitchJump = 0,
    pitchJumpTime = 0,
    repeatTime = 0,
    noise = 0,
    modulation = 0,
    bitCrush = 0,
    delay = 0,
    sustainVolume = 1,
    decay = 0,
    tremolo = 0,
    filter = 0
  ) {
    const PI2 = Math.PI * 2;
    const sign = (v) => (v < 0 ? -1 : 1);
    const R = this.sampleRate;
    const startSlide = (slide *= (500 * PI2) / R / R);
    const startFreq = (frequency *= ((1 + randomness * 2 * Math.random() - randomness) * PI2) / R);
    const b = [];
    let t = 0;
    let tm = 0;
    let i = 0;
    let j = 1;
    let r = 0;
    let c = 0;
    let s = 0;
    let f;

    attack = attack * R + 9;
    decay *= R;
    sustain *= R;
    release = Math.max(release, 0.02) * R;
    delay *= R;
    deltaSlide *= (500 * PI2) / R ** 3;
    modulation *= PI2 / R;
    pitchJump *= PI2 / R;
    pitchJumpTime *= R;
    repeatTime = (repeatTime * R) | 0;

    // Biquad low-pass (>0) / high-pass (<0) filter
    let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    if (filter) {
      const w0 = (PI2 * Math.abs(filter)) / R;
      const cosW = Math.cos(w0);
      const alpha = Math.sin(w0) / 1.414;
      const a0 = 1 + alpha;
      if (filter > 0) {
        b0 = ((1 - cosW) / 2) / a0;
        b1 = (1 - cosW) / a0;
        b2 = b0;
      } else {
        b0 = ((1 + cosW) / 2) / a0;
        b1 = -(1 + cosW) / a0;
        b2 = b0;
      }
      a1 = (-2 * cosW) / a0;
      a2 = (1 - alpha) / a0;
    }

    const crushStep = (bitCrush * 100) | 0;
    const length = (attack + decay + sustain + release + delay) | 0;
    for (; i < length; b[i++] = s * volume) {
      if (!crushStep || !(++c % crushStep)) {
        s = shape
          ? shape > 1
            ? shape > 2
              ? shape > 3
                ? shape > 4
                  ? (t % PI2 < PI2 * 0.5 ? 1 : -1)
                  : Math.sin(t ** 3)
                : Math.max(Math.min(Math.tan(t), 1), -1)
              : 1 - (((((2 * t) / PI2) % 2) + 2) % 2)
            : 1 - 4 * Math.abs(Math.round(t / PI2) - t / PI2)
          : Math.sin(t);

        // Smooth curved acoustic envelope (natural exponential-like falloff on release)
        let env;
        if (i < attack) {
          env = i / attack;
        } else if (i < attack + decay) {
          const p = (i - attack) / decay;
          env = 1 - p * p * (1 - sustainVolume);
        } else if (i < attack + decay + sustain) {
          env = sustainVolume;
        } else if (i < length - delay) {
          const rem = (length - i - delay) / release;
          env = rem * rem * sustainVolume;
        } else {
          env = 0;
        }

        s =
          (repeatTime ? 1 - tremolo + tremolo * Math.sin((PI2 * i) / repeatTime) : 1) *
          sign(s) *
          Math.abs(s) ** shapeCurve *
          env;

        s = delay ? s / 2 + (delay > i ? 0 : ((i < length - delay ? 1 : (length - i) / delay) * b[(i - delay) | 0]) / 2) : s;

        if (filter) {
          const out = b0 * s + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
          x2 = x1; x1 = s; y2 = y1; y1 = out;
          s = out;
        }
      }

      f = (frequency += slide += deltaSlide) * Math.cos(modulation * tm++);
      t += f + f * noise * Math.sin(i ** 5);

      if (j && ++j > pitchJumpTime) {
        frequency += pitchJump;
        startFreq && (j = 0);
      }
      if (repeatTime && !(++r % repeatTime)) {
        frequency = startFreq;
        slide = startSlide;
        j = j || 1;
      }
    }

    // Ultra-short 48-sample de-click tail fade so buffers never pop
    const fadeN = Math.min(48, b.length);
    for (let k = 0; k < fadeN; k++) {
      b[b.length - 1 - k] *= k / fadeN;
    }
    return b;
  }

  // Schedule a single ZzFX layer through the acoustic channel strip (Filter + Exp Decay + Stereo Pan + Reverb Send)
  scheduleLayer(layer, baseOffsetSec = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.sfxDryBus) return;

    const base = this.bank[layer.preset];
    if (!base) return;

    const p = [...base];
    if (layer.vol !== undefined) p[0] = layer.vol;
    if (layer.rand !== undefined) p[1] = layer.rand;
    if (layer.freq !== undefined) {
      p[1] = 0; // exact pitch when melodic frequency is specified
      p[2] = layer.freq;
    }
    if (layer.rel !== undefined) p[5] = layer.rel;

    const samples = this.buildSamples(...p);
    if (!samples.length) return;

    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, samples.length, this.sampleRate);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const startTime = ctx.currentTime + Math.max(0, baseOffsetSec + (layer.offset || 0));
    let tail = source;

    // Optional studio channel EQ (bandpass for crisp foley transients, or lowpass for silky warmth)
    if (layer.bp) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(layer.bp, startTime);
      f.Q.value = layer.bpQ || 1.2;
      tail.connect(f);
      tail = f;
    } else if (layer.lpf) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(layer.lpf, startTime);
      tail.connect(f);
      tail = f;
    }

    // Optional exponential gain shaping for ultra-natural acoustic decay
    const envGain = ctx.createGain();
    envGain.gain.setValueAtTime(1.0, startTime);
    if (layer.expDecay) {
      envGain.gain.exponentialRampToValueAtTime(0.001, startTime + layer.expDecay);
    }
    tail.connect(envGain);
    tail = envGain;

    // Stereo placement
    const pan = layer.pan || 0;
    if (ctx.createStereoPanner && Math.abs(pan) > 0.001) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      tail.connect(panner);
      tail = panner;
    }

    // Dry route -> Master Compressor
    tail.connect(this.sfxDryBus);

    // Wet Pavilion Reverb Send
    const wet = layer.wet !== undefined ? layer.wet : 0.22;
    if (wet > 0.001 && this.reverbNode) {
      const send = ctx.createGain();
      send.gain.value = wet;
      tail.connect(send);
      send.connect(this.reverbNode);
    }

    source.start(startTime);
  }

  playLayers(layers, key = 'evt', cooldownMs = 40) {
    if (this.muted) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < cooldownMs) return;
    this.lastPlayed.set(key, now);

    for (const layer of layers) {
      this.scheduleLayer(layer, 0);
    }
  }

  play(name, cooldownMs = 40) {
    if (name === 'victory') this.duckBgm(1.65);
    const layers = this.events[name];
    if (layers) {
      this.playLayers(layers, name, cooldownMs);
      return;
    }
    if (this.bank[name]) {
      this.playLayers([{ preset: name }], name, cooldownMs);
    }
  }

  // Layered Porcelain-Jade Marimba Snap: ceramic clack transient + resonant jade tone + combo shimmer + stereo sweep
  playBeadSnap(stepIndex = 0, comboCount = 0) {
    if (this.muted) return;
    const key = `snap_${stepIndex}`;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < 22) return;
    this.lastPlayed.set(key, now);

    const idx = Math.min(this.pentatonicHz.length - 2, stepIndex + Math.min(comboCount, 4));
    const freq = this.pentatonicHz[idx];
    const pan = Math.max(-0.34, Math.min(0.34, (stepIndex - 1.5) * 0.14));
    const shimmerVol = Math.min(0.18, 0.075 + comboCount * 0.016);

    const layers = [
      // 1. Tactile porcelain-on-porcelain contact transient
      { preset: 'porcelainTap', freq: 2300 + stepIndex * 180, vol: 0.17, offset: 0, wet: 0.1, pan, bp: 2500, bpQ: 1.3 },
      // 2. Warm jade marimba fundamental
      { preset: 'jadeBody', freq, vol: 0.44, rel: 0.2, offset: 0.002, wet: 0.28, pan, lpf: 3600, expDecay: 0.21 },
      // 3. Soft wooden 2nd harmonic resonance
      { preset: 'jadeHarmonic', freq: Math.min(freq * 2, 3400), vol: 0.12, rel: 0.1, offset: 0.003, wet: 0.34, pan: pan * 0.8, expDecay: 0.11 },
      // 4. Glassy cloisonne crystal overtone that blooms on combos
      { preset: 'crystalGlint', freq: Math.min(freq * 2, 3520), vol: shimmerVol, rel: 0.18, offset: 0.012, wet: 0.48, pan: -pan * 0.5, expDecay: 0.19 },
    ];
    for (const l of layers) this.scheduleLayer(l, 0);
  }

  // Lush Stereo Guzheng Glissando + Jade Chime Bloom on Full Bouquet Completion
  playBouquetComplete(comboCount = 1) {
    const baseIdx = Math.min(Math.max(0, comboCount - 1), 3);
    const rootHz = this.pentatonicHz[baseIdx];
    const notes = [
      { preset: 'warmBass', freq: rootHz * 0.5, vol: 0.26, rel: 0.44, offset: 0.0, wet: 0.32, pan: 0, expDecay: 0.46 },
      { preset: 'silkBrush', vol: 0.14, rel: 0.06, offset: 0.0, wet: 0.24, pan: -0.2, bp: 2100, bpQ: 1.2 },
      { preset: 'guzhengPluck', freq: this.pentatonicHz[baseIdx], vol: 0.34, rel: 0.22, offset: 0.0, wet: 0.36, pan: -0.32, expDecay: 0.24 },
      { preset: 'guzhengPluck', freq: this.pentatonicHz[baseIdx + 2], vol: 0.37, rel: 0.24, offset: 0.044, wet: 0.4, pan: -0.1, expDecay: 0.26 },
      { preset: 'guzhengPluck', freq: this.pentatonicHz[baseIdx + 3], vol: 0.4, rel: 0.28, offset: 0.088, wet: 0.44, pan: 0.12, expDecay: 0.3 },
      { preset: 'jadeBody', freq: this.pentatonicHz[baseIdx + 5], vol: 0.46, rel: 0.42, offset: 0.136, wet: 0.5, pan: 0.3, expDecay: 0.44 },
      { preset: 'crystalGlint', freq: this.pentatonicHz[Math.min(this.pentatonicHz.length - 1, baseIdx + 7)], vol: 0.2, rel: 0.38, offset: 0.16, wet: 0.58, pan: 0.16, expDecay: 0.4 },
    ];
    this.playLayers(notes, 'bouquetComplete', 75);
  }
}

export const sfx = new ZzFXSoundManager();
