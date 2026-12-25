// PixelFX-inspired Dual-Buffer VFX & Game-Feel Engine (Wind-up, Hit-Stop, Screen Shake, Additive Glow)

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class VFXEngine {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.floatTexts = [];
    this.seedCounter = 1337;
    this.hitStopTimer = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeAmp = 0;
    this.shakeOffset = [0, 0];

    this.ambientMotes = [];
    const rng = mulberry32(20261225);
    for (let i = 0; i < 24; i++) {
      this.ambientMotes.push({ x: rng(), y: rng(), r: 1.5 + rng() * 2.5, vy: 0.012 + rng() * 0.022, vx: (rng() - 0.5) * 0.01, phase: rng() * Math.PI * 2, alpha: 0.25 + rng() * 0.45 });
    }
  }

  triggerHitStop(ms) { this.hitStopTimer = Math.max(this.hitStopTimer, ms / 1000); }
  triggerShake(amp, durationMs = 180) { this.shakeAmp = Math.max(this.shakeAmp, amp); this.shakeDuration = durationMs / 1000; this.shakeTime = this.shakeDuration; }

  spawnSnapBurst(x, y, palette) {
    const rng = mulberry32(++this.seedCounter * 97);
    this.rings.push({ x, y, r: 8, maxR: 46, life: 0, maxLife: 0.28, color: palette[3] || '#FFE082', layer: 'front', lineWidth: 3 });
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + (rng() - 0.5) * 0.35;
      const spd = 75 + rng() * 140;
      this.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 30, g: 260, size: 3 + rng() * 3.5, life: 0, maxLife: 0.28 + rng() * 0.18, color: palette[Math.floor(rng() * palette.length)], additive: i % 2 === 0, shape: i % 3 === 0 ? 'diamond' : 'circle', rot: rng() * Math.PI, vrot: (rng() - 0.5) * 8, layer: 'front' });
    }
  }

  spawnBouquetCelebration(x, y, palette, labelText = '成串大吉!') {
    const rng = mulberry32(++this.seedCounter * 313);
    this.rings.push({ x, y, r: 16, maxR: 115, life: 0, maxLife: 0.48, color: '#FFD54F', layer: 'back', lineWidth: 6 });
    this.rings.push({ x, y, r: 8, maxR: 82, life: 0, maxLife: 0.36, color: palette[3] || '#FFFFFF', layer: 'front', lineWidth: 3 });
    for (let i = 0; i < 34; i++) {
      const ang = rng() * Math.PI * 2;
      const spd = 90 + rng() * 260;
      const isSpark = i < 16;
      this.particles.push({ x: x + (rng() - 0.5) * 20, y: y + (rng() - 0.5) * 40, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 90, g: isSpark ? 220 : 140, size: isSpark ? 3 + rng() * 4 : 5 + rng() * 5, life: 0, maxLife: 0.45 + rng() * 0.45, color: isSpark ? '#FFF176' : palette[Math.floor(rng() * palette.length)], additive: isSpark, shape: isSpark ? 'diamond' : 'petal', rot: rng() * Math.PI * 2, vrot: (rng() - 0.5) * 10, layer: isSpark ? 'front' : 'back' });
    }
    this.spawnFloatingText(x, y - 24, labelText, '#FFE082', 24);
  }

  spawnMysteryReveal(x, y) {
    const rng = mulberry32(++this.seedCounter * 71);
    this.rings.push({ x, y, r: 10, maxR: 58, life: 0, maxLife: 0.34, color: '#FFD54F', layer: 'front', lineWidth: 4 });
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16;
      const spd = 60 + rng() * 110;
      this.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, g: 60, size: 3 + rng() * 3, life: 0, maxLife: 0.35 + rng() * 0.15, color: i % 2 === 0 ? '#FFE57F' : '#FFFFFF', additive: true, shape: 'diamond', rot: ang, vrot: 6, layer: 'front' });
    }
  }

  spawnFloatingText(x, y, text, color = '#FFE082', size = 22) {
    this.floatTexts.push({ x, y, text, color, size, life: 0, maxLife: 0.95 });
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const ratio = this.shakeDuration > 0 ? this.shakeTime / this.shakeDuration : 0;
      const mag = this.shakeAmp * ratio * ratio;
      const angle = this.shakeTime * 190;
      this.shakeOffset[0] = Math.cos(angle) * mag;
      this.shakeOffset[1] = Math.sin(angle * 1.3) * mag;
    } else {
      this.shakeOffset[0] = 0; this.shakeOffset[1] = 0; this.shakeAmp = 0;
    }

    for (const m of this.ambientMotes) {
      m.y -= m.vy * dt;
      m.x += Math.sin(performance.now() * 0.001 + m.phase) * 0.008 * dt + m.vx * dt;
      if (m.y < -0.05) { m.y = 1.05; m.x = (m.x + 0.37) % 1; }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { this.particles.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.rot += p.vrot * dt;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      this.floatTexts[i].life += dt;
      if (this.floatTexts[i].life >= this.floatTexts[i].maxLife) this.floatTexts.splice(i, 1);
    }

    if (this.hitStopTimer > 0) { this.hitStopTimer = Math.max(0, this.hitStopTimer - dt); return true; }
    return false;
  }

  drawAmbient(ctx, width, height) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const m of this.ambientMotes) {
      const pulse = 0.6 + 0.4 * Math.sin(performance.now() * 0.002 + m.phase);
      ctx.globalAlpha = m.alpha * pulse; ctx.fillStyle = '#FFD180';
      ctx.beginPath(); ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawLayer(ctx, layerName) {
    for (const r of this.rings) {
      if (r.layer !== layerName) continue;
      const t = r.life / r.maxLife, ease = 1 - (1 - t) * (1 - t), rad = r.r + (r.maxR - r.r) * ease;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = r.color; ctx.lineWidth = r.lineWidth * (1 - t * 0.6);
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    for (const p of this.particles) {
      if (p.layer !== layerName) continue;
      const t = p.life / p.maxLife, alpha = Math.max(0, 1 - t * t), s = p.size * (1 - t * 0.5);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = alpha;
      if (p.additive) ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.color;
      if (p.shape === 'diamond') {
        ctx.beginPath(); ctx.moveTo(0, -s * 1.4); ctx.lineTo(s * 0.85, 0); ctx.lineTo(0, s * 1.4); ctx.lineTo(-s * 0.85, 0); ctx.closePath(); ctx.fill();
      } else if (p.shape === 'petal') {
        ctx.beginPath(); ctx.ellipse(0, 0, s * 1.35, s * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    if (layerName === 'front') {
      for (const ft of this.floatTexts) {
        const t = ft.life / ft.maxLife, yOff = -48 * (1 - Math.pow(1 - t, 3));
        const popScale = t < 0.14 ? 0.6 + (t / 0.14) * 0.55 : t < 0.25 ? 1.15 - ((t - 0.14) / 0.11) * 0.15 : 1;
        ctx.save(); ctx.translate(ft.x, ft.y + yOff); ctx.scale(popScale, popScale);
        ctx.globalAlpha = t > 0.7 ? Math.max(0, (1 - t) / 0.3) : 1;
        ctx.font = `900 ${ft.size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(58, 12, 12, 0.9)'; ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color; ctx.fillText(ft.text, 0, 0); ctx.restore();
      }
    }
  }
}
