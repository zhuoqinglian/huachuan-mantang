// ZzFX 21-Parameter Procedural Web Audio Sound Engine & Sunny Pentatonic BGM for 《花串满堂》
// Modeled on KilledByAPixel/ZzFX — Bright Jade-Marimba / Guzheng Pentatonic Audio + Toggleable 8-Bar Looping BGM

class ZzFXSoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.masterVolume = 0.68;
    this.bgmVolume = 0.28;
    this.lastPlayed = new Map();
    this.sampleRate = 44100;

    // BGM Web Audio lookahead scheduler state
    this.bgmGain = null;
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._bgmNextTime = 0;
    this._bgmStepDur = 60 / 104 / 2; // 104 BPM eighth notes (~0.288s)
    this._bgmRunning = false;

    // Bright C-Major Pentatonic Scale (宫商角徵羽: C5, D5, E5, G5, A5, C6, D6, E6, G6, A6, C7)
    this.pentatonicHz = [
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0,
    ];

    // 8-bar (64 eighth-note steps) lighthearted Chinese courtyard pentatonic loop (0 = rest)
    const N = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0,
      C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
      C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5,
    };

    // Lead: breezy guzheng/pipa pentatonic melody (bouncy & sunny, plenty of breathing room)
    this.bgmLead = [
      // Bar 1 (C)
      N.E5, 0, N.G5, N.A5, N.G5, 0, N.E5, N.D5,
      // Bar 2 (G)
      N.C5, 0, N.D5, N.E5, N.G5, 0, 0, 0,
      // Bar 3 (Am)
      N.A5, 0, N.C6, N.A5, N.G5, 0, N.E5, N.G5,
      // Bar 4 (G -> turnaround)
      N.D5, 0, N.E5, N.D5, N.C5, 0, 0, 0,
      // Bar 5 (C bright lift)
      N.G5, 0, N.A5, N.C6, N.A5, 0, N.G5, N.E5,
      // Bar 6 (Am/F warm)
      N.D5, 0, N.E5, N.G5, N.E5, 0, N.D5, 0,
      // Bar 7 (Dm7/G playful bounce)
      N.C5, N.D5, N.E5, 0, N.G5, 0, N.A5, N.G5,
      // Bar 8 (C home resolution)
      N.E5, 0, N.D5, 0, N.C5, 0, 0, 0,
    ];

    // Accompaniment: warm plucked zhongruan / marimba broken harmony
    this.bgmArp = [
      // Bar 1 (C)
      N.C4, 0, N.G4, 0, N.E4, 0, N.G4, 0,
      // Bar 2 (G)
      N.G3, 0, N.D4, 0, N.G4, 0, N.D4, 0,
      // Bar 3 (Am)
      N.A3, 0, N.E4, 0, N.A4, 0, N.E4, 0,
      // Bar 4 (G)
      N.G3, 0, N.D4, 0, N.G4, 0, 0, 0,
      // Bar 5 (C)
      N.C4, 0, N.G4, 0, N.E4, 0, N.G4, 0,
      // Bar 6 (Fmaj7/Am)
      N.A3, 0, N.C4, 0, N.E4, 0, N.C4, 0,
      // Bar 7 (D/G)
      N.D4, 0, N.G4, 0, N.D4, 0, N.G4, 0,
      // Bar 8 (C)
      N.C4, 0, N.E4, 0, N.G4, 0, 0, 0,
    ];

    // Gentle low bass pulse on bar downbeats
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

    // Declarative 21-parameter ZzFX presets (pure sine/soft-triangle, zero eerie wobble or metallic delay)
    this.bank = {
      // Crisp jade-bead lift pop (D5 -> G5 exact 4th interval, bubbly & light)
      pick: [0.36, 0.01, 587.33, 0.002, 0.008, 0.036, 0, 0.88, 0, 0, 196.66, 0.012, 0, 0, 0, 0, 0, 0.85, 0.008, 0, 3400],
      // Soft airy silk brush whoosh (short & gentle, no ghost whistle)
      zipWhoosh: [0.22, 0.03, 660, 0.004, 0.006, 0.042, 0, 0.72, 4, 0, 0, 0, 0, 0.02, 0, 0, 0, 0.55, 0.012, 0, 2200],
      // Pure jade marimba pluck (base frequency dynamically set to pentatonic scale)
      beadSnap: [0.46, 0, 523.25, 0.002, 0.01, 0.095, 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.48, 0.018, 0, 4200],
      // Crystal overtone sparkle layered softly atop beadSnap
      beadSparkle: [0.15, 0, 1046.5, 0.001, 0.004, 0.038, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.4, 0.008, 0, 6200],
      // Gentle friendly wooden bounce-back (no harsh noise)
      invalid: [0.32, 0.02, 240, 0.003, 0.01, 0.062, 0, 0.9, -3, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.015, 0, 950],
      // Crisp bright wooden UI tick (G5)
      uiClick: [0.3, 0.01, 783.99, 0.002, 0.006, 0.028, 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.75, 0.008, 0, 3600],
      // Subtle magnetic hover notch when dragging across a valid target rope
      hoverTick: [0.14, 0.01, 987.77, 0.001, 0.004, 0.018, 0, 0.85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.005, 0, 4200],
      // Warm melodic chime note template used by musical sequences
      chimeNote: [0.42, 0, 523.25, 0.003, 0.016, 0.17, 0, 0.84, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.52, 0.024, 0, 4600],
      // Bright guzheng-like plucked harmonic note template for arpeggios
      guzhengNote: [0.38, 0, 523.25, 0.002, 0.012, 0.22, 1, 0.78, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.45, 0.028, 0, 3800],
    };

    // Multi-note sunny musical phrases scheduled with sample-accurate Web Audio timing
    this.sequences = {
      mysteryReveal: [
        { preset: 'chimeNote', freq: 783.99, offset: 0.0, vol: 0.36, rel: 0.12 },
        { preset: 'chimeNote', freq: 1046.5, offset: 0.052, vol: 0.4, rel: 0.15 },
        { preset: 'chimeNote', freq: 1318.51, offset: 0.104, vol: 0.44, rel: 0.22 },
      ],
      unlockRope: [
        { preset: 'uiClick', freq: 783.99, offset: 0.0, vol: 0.34, rel: 0.04 },
        { preset: 'chimeNote', freq: 1174.66, offset: 0.055, vol: 0.42, rel: 0.16 },
        { preset: 'chimeNote', freq: 1567.98, offset: 0.115, vol: 0.46, rel: 0.24 },
      ],
      booster: [
        { preset: 'guzhengNote', freq: 523.25, offset: 0.0, vol: 0.36, rel: 0.12 },
        { preset: 'guzhengNote', freq: 783.99, offset: 0.055, vol: 0.4, rel: 0.15 },
        { preset: 'chimeNote', freq: 1046.5, offset: 0.11, vol: 0.45, rel: 0.22 },
      ],
      deadlock: [
        { preset: 'chimeNote', freq: 659.25, offset: 0.0, vol: 0.36, rel: 0.14 },
        { preset: 'chimeNote', freq: 523.25, offset: 0.135, vol: 0.38, rel: 0.22 },
      ],
      victory: [
        { preset: 'guzhengNote', freq: 523.25, offset: 0.0, vol: 0.38, rel: 0.14 },
        { preset: 'guzhengNote', freq: 587.33, offset: 0.072, vol: 0.4, rel: 0.14 },
        { preset: 'guzhengNote', freq: 659.25, offset: 0.144, vol: 0.42, rel: 0.16 },
        { preset: 'guzhengNote', freq: 783.99, offset: 0.216, vol: 0.45, rel: 0.18 },
        { preset: 'chimeNote', freq: 880.0, offset: 0.3, vol: 0.44, rel: 0.2 },
        { preset: 'chimeNote', freq: 1046.5, offset: 0.395, vol: 0.5, rel: 0.38 },
        { preset: 'chimeNote', freq: 1318.51, offset: 0.42, vol: 0.32, rel: 0.38 },
        { preset: 'beadSparkle', freq: 1567.98, offset: 0.45, vol: 0.24, rel: 0.32 },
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

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.bgmEnabled && !this.muted ? this.bgmVolume : 0;
        this.bgmGain.connect(this.ctx.destination);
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
    this.bgmGain.gain.linearRampToValueAtTime(target, now + 0.14);
  }

  duckBgm(durationSec = 1.25) {
    if (!this.ctx || !this.bgmGain || !this.bgmEnabled || this.muted) return;
    const now = this.ctx.currentTime;
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
    this.bgmGain.gain.linearRampToValueAtTime(this.bgmVolume * 0.22, now + 0.08);
    this.bgmGain.gain.setValueAtTime(this.bgmVolume * 0.22, now + durationSec);
    this.bgmGain.gain.linearRampToValueAtTime(this.bgmVolume, now + durationSec + 0.45);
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

    // 1. Lead bright guzheng pluck
    if (leadHz) {
      this._playBgmPluck(leadHz, time, 0.34, 0.42, 'triangle', 2400);
      // Soft octave-up harmonic glint on bar accents
      if (step % 8 === 0) {
        this._playBgmPluck(leadHz * 2, time, 0.09, 0.16, 'sine', 4200);
      }
    }
    // 2. Warm broken-chord zhongruan accompaniment
    if (arpHz) {
      this._playBgmPluck(arpHz, time, 0.17, 0.32, 'sine', 1600);
    }
    // 3. Soft cozy low bass foundation
    if (bassHz) {
      this._playBgmPluck(bassHz, time, 0.2, 0.55, 'sine', 650);
    }
    // 4. Light bamboo woodblock pulse on beats 2 & 4 (offbeat lift)
    if (step % 4 === 2) {
      this._playBgmWoodTick(time, step % 8 === 6 ? 1120 : 880, 0.055);
    }
  }

  _playBgmPluck(freq, time, peakGain, duration, waveType = 'triangle', cutoff = 2200) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, cutoff * 0.32), time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  _playBgmWoodTick(time, freq, peakGain) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, time + 0.026);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.028);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.032);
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
    for (; i < length; b[i++] = s * volume * this.masterVolume) {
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

        const env =
          i < attack
            ? i / attack
            : i < attack + decay
            ? 1 - ((i - attack) / decay) * (1 - sustainVolume)
            : i < attack + decay + sustain
            ? sustainVolume
            : i < length - delay
            ? ((length - i - delay) / release) * sustainVolume
            : 0;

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
    return b;
  }

  scheduleRaw(params, offsetSec = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const samples = this.buildSamples(...params);
    if (!samples.length) return;
    const buffer = this.ctx.createBuffer(1, samples.length, this.sampleRate);
    buffer.getChannelData(0).set(samples);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    source.start(this.ctx.currentTime + Math.max(0, offsetSec));
  }

  playRaw(params, key = 'raw', cooldownMs = 35, offsetSec = 0) {
    if (this.muted) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < cooldownMs) return;
    this.lastPlayed.set(key, now);
    this.scheduleRaw(params, offsetSec);
  }

  playSequence(notes, key = 'seq', cooldownMs = 60) {
    if (this.muted) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < cooldownMs) return;
    this.lastPlayed.set(key, now);

    for (const n of notes) {
      const base = this.bank[n.preset || 'chimeNote'];
      if (!base) continue;
      const p = [...base];
      p[0] = n.vol ?? p[0];
      p[1] = 0; // deterministic pure pitch
      p[2] = n.freq;
      if (n.rel !== undefined) p[5] = n.rel;
      this.scheduleRaw(p, n.offset || 0);
    }
  }

  play(name, cooldownMs = 40) {
    if (name === 'victory') this.duckBgm(1.3);
    if (this.sequences[name]) {
      this.playSequence(this.sequences[name], name, cooldownMs);
      return;
    }
    const preset = this.bank[name];
    if (!preset) return;
    this.playRaw([...preset], name, cooldownMs);
  }

  // Crisp, sunny pentatonic jade-marimba climb on every bead landing (zero dissonance!)
  playBeadSnap(stepIndex = 0, comboCount = 0) {
    if (this.muted) return;
    const key = `snap_${stepIndex}`;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < 24) return;
    this.lastPlayed.set(key, now);

    const idx = Math.min(this.pentatonicHz.length - 2, stepIndex + Math.min(comboCount, 4));
    const freq = this.pentatonicHz[idx];

    const body = [...this.bank.beadSnap];
    body[1] = 0;
    body[2] = freq;
    this.scheduleRaw(body, 0);

    // Subtle octave-up crystal overtone for glassy enamel tactile snap
    const spark = [...this.bank.beadSparkle];
    spark[1] = 0;
    spark[2] = Math.min(freq * 2, 3200);
    this.scheduleRaw(spark, 0);
  }

  // Joyful 4-note guzheng pentatonic arpeggio when a full bouquet completes!
  playBouquetComplete(comboCount = 1) {
    const baseIdx = Math.min(Math.max(0, comboCount - 1), 3);
    const notes = [
      { preset: 'guzhengNote', freq: this.pentatonicHz[baseIdx], offset: 0.0, vol: 0.36, rel: 0.15 },
      { preset: 'guzhengNote', freq: this.pentatonicHz[baseIdx + 2], offset: 0.048, vol: 0.4, rel: 0.17 },
      { preset: 'guzhengNote', freq: this.pentatonicHz[baseIdx + 3], offset: 0.096, vol: 0.43, rel: 0.2 },
      { preset: 'chimeNote', freq: this.pentatonicHz[baseIdx + 5], offset: 0.148, vol: 0.48, rel: 0.32 },
      { preset: 'beadSparkle', freq: this.pentatonicHz[Math.min(this.pentatonicHz.length - 1, baseIdx + 7)], offset: 0.165, vol: 0.2, rel: 0.24 },
    ];
    this.playSequence(notes, 'bouquetComplete', 80);
  }
}

export const sfx = new ZzFXSoundManager();
