// 《花串满堂》AAA Core Game Engine — Zipper-Sort Hanging Rope Physics, Dual-Mode Input, Boosters & Fortune Loop

import { CONFIG, CHARM_MAP, FORTUNE_SLIPS } from './config.js';
import { preloadAssets, loadedImages } from './assets.js';
import { sfx } from './sfx.js';
import { VFXEngine } from './vfx.js';
import { generateLevel, getMovableCluster, canMove, findBestMove, isRopeComplete } from './levelGen.js';

class HuachuanGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.vfx = new VFXEngine();
    this.W = 540;
    this.H = 960;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.levelNum = 1;
    this.state = null;
    this.history = [];
    this.boosters = { ...CONFIG.initialBoosters };
    this.coins = 120;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastCompleteTime = 0;
    this.movesCount = 0;

    this.selectedRope = -1;
    this.dragging = null;
    this.hintArc = null;
    this.flyingBeads = [];
    this.collectingRopes = [];
    this.modalOpen = false;

    this.ui = {
      levelBadge: document.getElementById('hud-level'),
      stageTag: document.getElementById('hud-stage'),
      orderCount: document.getElementById('hud-orders'),
      coinCount: document.getElementById('hud-coins'),
      comboPill: document.getElementById('hud-combo'),
      muteBtn: document.getElementById('btn-mute'),
      restartBtn: document.getElementById('btn-restart'),
      boosterHint: document.getElementById('booster-hint'),
      boosterUndo: document.getElementById('booster-undo'),
      boosterRope: document.getElementById('booster-rope'),
      boosterReveal: document.getElementById('booster-reveal'),
      victoryModal: document.getElementById('modal-victory'),
      fortuneTitle: document.getElementById('fortune-title'),
      fortuneVerse: document.getElementById('fortune-verse'),
      victoryStats: document.getElementById('victory-stats'),
      btnNextLevel: document.getElementById('btn-next-level'),
      btnCopyFortune: document.getElementById('btn-copy-fortune'),
      deadlockModal: document.getElementById('modal-deadlock'),
      btnDeadlockUndo: document.getElementById('btn-deadlock-undo'),
      btnDeadlockRope: document.getElementById('btn-deadlock-rope'),
      btnDeadlockRestart: document.getElementById('btn-deadlock-restart'),
      toast: document.getElementById('toast'),
    };
    this.lastFrameTime = performance.now();
  }

  async init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    await preloadAssets();
    this.bindEvents();
    this.startLevel(1);
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    this.canvas.width = this.W * this.dpr;
    this.canvas.height = this.H * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  getLayout() {
    const count = this.state ? this.state.ropes.length : 5;
    const beamY = 238;
    const sidePad = count >= 7 ? 38 : count === 6 ? 48 : 62;
    const usableW = this.W - sidePad * 2;
    const spacing = count > 1 ? usableW / (count - 1) : 0;
    const beadSize = count >= 7 ? 64 : count === 6 ? 70 : 76;
    const beadGap = count >= 7 ? 68 : 74;
    const topOffset = 58;
    const ropeLength = topOffset + CONFIG.beadsPerRope * beadGap + 24;
    return { beamY, sidePad, spacing, beadSize, beadGap, topOffset, ropeLength };
  }

  getRopeX(idx, layout = this.getLayout()) {
    return this.state.ropes.length === 1 ? this.W / 2 : layout.sidePad + idx * layout.spacing;
  }

  getBeadPos(ropeIdx, beadIdx, layout = this.getLayout()) {
    const rope = this.state.ropes[ropeIdx];
    const dist = layout.topOffset + beadIdx * layout.beadGap;
    const angle = rope ? rope.swayAngle : 0;
    return { x: this.getRopeX(ropeIdx, layout) + Math.sin(angle) * dist, y: layout.beamY + Math.cos(angle) * dist };
  }

  startLevel(levelNum) {
    this.levelNum = levelNum;
    this.state = generateLevel(levelNum);
    this.history = [];
    this.selectedRope = -1;
    this.dragging = null;
    this.hintArc = null;
    this.flyingBeads = [];
    this.collectingRopes = [];
    this.combo = 0;
    this.maxCombo = 0;
    this.movesCount = 0;
    this.modalOpen = false;
    this.ui.victoryModal.classList.add('hidden');
    this.ui.deadlockModal.classList.add('hidden');
    this.state.ropes.forEach((r, i) => { r.swayVel = (i % 2 === 0 ? 1 : -1) * (1.2 + i * 0.15); });
    this.syncHUD();
  }

  saveSnapshot() {
    this.history.push({
      completedOrders: [...this.state.completedOrders],
      ropes: this.state.ropes.map((r) => ({ beads: r.beads.map((b) => ({ ...b })), lockedByColor: r.lockedByColor, restrictedColor: r.restrictedColor, swayAngle: 0, swayVel: 0 })),
    });
    if (this.history.length > 30) this.history.shift();
  }

  syncHUD() {
    const { spec, completedOrders, totalOrders } = this.state;
    this.ui.levelBadge.textContent = `第 ${spec.level} 关`;
    this.ui.stageTag.textContent = `${spec.stageName} · ${spec.badge}`;
    this.ui.stageTag.className = spec.isSuperHard ? 'stage-tag super-hard' : 'stage-tag';
    this.ui.orderCount.textContent = `${completedOrders.length} / ${totalOrders}`;
    this.ui.coinCount.textContent = `${this.coins}`;
    if (this.combo >= 2) { this.ui.comboPill.textContent = `${this.combo} 连串!`; this.ui.comboPill.classList.remove('hidden'); }
    else this.ui.comboPill.classList.add('hidden');
    this.setBoosterCount(this.ui.boosterHint, this.boosters.hint);
    this.setBoosterCount(this.ui.boosterUndo, this.boosters.undo);
    this.setBoosterCount(this.ui.boosterRope, this.boosters.extraRope);
    this.setBoosterCount(this.ui.boosterReveal, this.boosters.revealShuffle);
  }

  setBoosterCount(btn, count) {
    const badge = btn.querySelector('.b-count');
    if (badge) badge.textContent = count > 0 ? `${count}` : '广告';
  }

  showToast(msg) {
    this.ui.toast.textContent = msg;
    this.ui.toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.ui.toast.classList.add('hidden'), 1800);
  }

  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * this.W, y: ((clientY - rect.top) / rect.height) * this.H };
  }

  hitTestRope(lx, ly) {
    const layout = this.getLayout();
    if (ly < layout.beamY - 24 || ly > layout.beamY + layout.ropeLength + 70) return -1;
    let bestIdx = -1, bestDist = Infinity;
    const hitHalfW = Math.max(layout.beadSize * 0.55, layout.spacing * 0.48) + CONFIG.hitBoxExpandPx * 0.4;
    for (let i = 0; i < this.state.ropes.length; i++) {
      const d = Math.abs(lx - this.getRopeX(i, layout));
      if (d < hitHalfW && d < bestDist) { bestDist = d; bestIdx = i; }
    }
    return bestIdx;
  }

  bindEvents() {
    const onDown = (e) => {
      if (this.modalOpen) return;
      sfx.unlock();
      const pt = e.touches ? e.touches[0] : e;
      const { x, y } = this.toLogical(pt.clientX, pt.clientY);
      const ropeIdx = this.hitTestRope(x, y);
      if (ropeIdx < 0) { this.selectedRope = -1; return; }
      const rope = this.state.ropes[ropeIdx];
      if (rope.lockedByColor) {
        sfx.play('invalid'); rope.swayVel += 6;
        this.showToast(`凑齐 1 串【${CHARM_MAP[rope.lockedByColor]?.name || '指定花串'}】即可解开红绳封印`);
        return;
      }
      if (this.selectedRope !== -1 && this.selectedRope !== ropeIdx) {
        const check = canMove(this.state.ropes, this.selectedRope, ropeIdx);
        if (check.ok) { this.executeZipMove(this.selectedRope, ropeIdx, check.moveCount); this.selectedRope = -1; return; }
      }
      const cluster = getMovableCluster(rope);
      if (cluster) {
        sfx.play('pick', 30);
        rope.swayVel += (x < this.getRopeX(ropeIdx) ? -1 : 1) * 3.5;
        this.dragging = { fromIdx: ropeIdx, cluster, startX: x, startY: y, curX: x, curY: y, hoverToIdx: -1, moved: false };
      } else { this.selectedRope = -1; }
    };

    const onMove = (e) => {
      if (!this.dragging) return;
      if (e.cancelable) e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      const { x, y } = this.toLogical(pt.clientX, pt.clientY);
      this.dragging.curX = x; this.dragging.curY = y;
      if (Math.hypot(x - this.dragging.startX, y - this.dragging.startY) > 12) this.dragging.moved = true;
      const targetIdx = this.hitTestRope(x, y);
      this.dragging.hoverToIdx = (targetIdx !== -1 && targetIdx !== this.dragging.fromIdx && canMove(this.state.ropes, this.dragging.fromIdx, targetIdx).ok) ? targetIdx : -1;
    };

    const onUp = () => {
      if (!this.dragging) return;
      const drag = this.dragging; this.dragging = null;
      if (drag.moved) {
        if (drag.hoverToIdx !== -1) {
          const check = canMove(this.state.ropes, drag.fromIdx, drag.hoverToIdx);
          if (check.ok) { this.executeZipMove(drag.fromIdx, drag.hoverToIdx, check.moveCount); this.selectedRope = -1; return; }
        }
        sfx.play('invalid', 50); this.selectedRope = -1;
      } else {
        this.selectedRope = this.selectedRope === drag.fromIdx ? -1 : drag.fromIdx;
      }
    };

    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);

    this.ui.muteBtn.addEventListener('click', () => { sfx.unlock(); this.ui.muteBtn.textContent = sfx.toggleMute() ? '🔇' : '🔊'; });
    this.ui.restartBtn.addEventListener('click', () => { sfx.play('uiClick'); this.startLevel(this.levelNum); });
    this.ui.boosterHint.addEventListener('click', () => this.useHint());
    this.ui.boosterUndo.addEventListener('click', () => this.useUndo());
    this.ui.boosterRope.addEventListener('click', () => this.useExtraRope());
    this.ui.boosterReveal.addEventListener('click', () => this.useRevealOrShuffle());
    this.ui.btnNextLevel.addEventListener('click', () => { sfx.play('uiClick'); this.startLevel(this.levelNum + 1); });
    this.ui.btnCopyFortune.addEventListener('click', () => {
      sfx.play('uiClick');
      const txt = `【花串满堂】我刚通关第 ${this.levelNum} 关，抽中「${this.ui.fortuneTitle.textContent}」：${this.ui.fortuneVerse.textContent}`;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => this.showToast('好运签文案已复制，快去分享吧!'));
      else this.showToast('已生成好运签!');
    });
    this.ui.btnDeadlockUndo.addEventListener('click', () => { this.modalOpen = false; this.ui.deadlockModal.classList.add('hidden'); this.useUndo(true); });
    this.ui.btnDeadlockRope.addEventListener('click', () => { this.modalOpen = false; this.ui.deadlockModal.classList.add('hidden'); this.useExtraRope(true); });
    this.ui.btnDeadlockRestart.addEventListener('click', () => { sfx.play('uiClick'); this.startLevel(this.levelNum); });
  }

  executeZipMove(fromIdx, toIdx, moveCount) {
    this.saveSnapshot();
    this.hintArc = null;
    this.movesCount++;
    const src = this.state.ropes[fromIdx], dst = this.state.ropes[toIdx], layout = this.getLayout();
    sfx.play('zipWhoosh', 40);
    const dir = toIdx > fromIdx ? 1 : -1;
    src.swayVel -= dir * 5.5;
    const now = performance.now(), startDstLen = dst.beads.length;
    const movedBeads = [];
    for (let k = 0; k < moveCount; k++) {
      const startPos = this.getBeadPos(fromIdx, src.beads.length - 1, layout);
      movedBeads.push({ bead: src.beads.pop(), startPos });
    }
    movedBeads.forEach((item, k) => {
      const targetSlot = startDstLen + k;
      const endPos = this.getBeadPos(toIdx, targetSlot, layout);
      dst.beads.push({ color: item.bead.color, hidden: false, inFlight: true });
      this.flyingBeads.push({ color: item.bead.color, toIdx, targetSlot, startPos: item.startPos, endPos, startTime: now + k * CONFIG.zipBeadDelayMs, duration: CONFIG.zipFlightDurationMs, stepIndex: k, dir, isLast: k === movedBeads.length - 1 });
    });
    if (src.beads.length > 0 && src.beads[src.beads.length - 1].hidden) {
      src.beads[src.beads.length - 1].hidden = false;
      const tipPos = this.getBeadPos(fromIdx, src.beads.length - 1, layout);
      sfx.play('mysteryReveal', 40);
      this.vfx.spawnMysteryReveal(tipPos.x, tipPos.y);
      this.vfx.triggerHitStop(CONFIG.hitStopRevealMs);
    }
  }

  onBeadLanded(flight) {
    const dst = this.state.ropes[flight.toIdx];
    if (dst && dst.beads[flight.targetSlot]) dst.beads[flight.targetSlot].inFlight = false;
    const charm = CHARM_MAP[flight.color];
    sfx.playBeadSnap(flight.stepIndex, this.combo);
    dst.swayVel += flight.dir * (CONFIG.ropeImpulseOnSnap * 0.45);
    this.vfx.spawnSnapBurst(flight.endPos.x, flight.endPos.y, charm.palette);
    this.vfx.triggerShake(CONFIG.shakeSnapAmp, 90);
    if (flight.isLast) {
      if (isRopeComplete(dst)) this.triggerBouquetComplete(flight.toIdx);
      else this.checkDeadlockDeferred();
    }
  }

  triggerBouquetComplete(ropeIdx) {
    const rope = this.state.ropes[ropeIdx], colorId = rope.beads[0].color, charm = CHARM_MAP[colorId];
    const layout = this.getLayout(), midPos = this.getBeadPos(ropeIdx, 1.5, layout);
    const now = performance.now();
    this.combo = now - this.lastCompleteTime <= CONFIG.comboWindowMs ? this.combo + 1 : 1;
    this.lastCompleteTime = now;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    rope.beads = [];
    rope.swayVel += (ropeIdx % 2 === 0 ? 1 : -1) * CONFIG.ropeImpulseOnCollect * 0.45;
    if (rope.restrictedColor === colorId) rope.restrictedColor = null;
    this.state.completedOrders.push(colorId);
    this.coins += 20 + this.combo * 5;
    this.vfx.triggerHitStop(CONFIG.hitStopCollectMs);
    this.vfx.triggerShake(CONFIG.shakeCollectAmp, 220);
    this.vfx.spawnBouquetCelebration(midPos.x, midPos.y, charm.palette, this.combo >= 2 ? `${charm.name} ×${this.combo}连串!` : `${charm.name} 成串!`);
    sfx.playBouquetComplete(this.combo);
    this.state.ropes.forEach((r, idx) => {
      if (r.lockedByColor === colorId) {
        r.lockedByColor = null;
        const pos = this.getBeadPos(idx, 1, layout);
        r.swayVel += 10; sfx.play('unlockRope', 50);
        this.vfx.spawnMysteryReveal(pos.x, pos.y);
        this.vfx.spawnFloatingText(pos.x, pos.y, '红绳解封!', '#FFD54F', 20);
      }
    });
    const slotIdx = this.state.completedOrders.length - 1;
    this.collectingRopes.push({ color: colorId, startX: midPos.x, startY: midPos.y, endX: 115 + (slotIdx % 6) * 62, endY: 148, startTime: performance.now(), duration: CONFIG.collectFlightDurationMs });
    this.syncHUD();
    if (this.state.completedOrders.length >= this.state.totalOrders) setTimeout(() => this.showVictory(), 560);
    else this.checkDeadlockDeferred();
  }

  checkDeadlockDeferred() {
    setTimeout(() => {
      if (this.modalOpen || this.flyingBeads.length > 0 || this.state.completedOrders.length >= this.state.totalOrders) return;
      if (!findBestMove(this.state.ropes)) { sfx.play('deadlock'); this.modalOpen = true; this.ui.deadlockModal.classList.remove('hidden'); }
    }, 340);
  }

  showVictory() {
    this.modalOpen = true; sfx.play('victory');
    const slip = FORTUNE_SLIPS[(this.levelNum - 1) % FORTUNE_SLIPS.length];
    this.ui.fortuneTitle.textContent = slip.title;
    this.ui.fortuneVerse.textContent = slip.verse;
    this.ui.victoryStats.textContent = `步数 ${this.movesCount} · 最高连串 ×${Math.max(1, this.maxCombo)} · 奖励 +${this.state.totalOrders * 20} 吉运币`;
    this.ui.victoryModal.classList.remove('hidden');
  }

  useHint() {
    sfx.unlock();
    const move = findBestMove(this.state.ropes);
    if (!move) { this.showToast('当前已无常规步数，试试 +1 空绳或重排吧！'); return; }
    if (this.boosters.hint > 0) this.boosters.hint--; else this.showToast('模拟激励视频：已免费补充提示！');
    sfx.play('booster'); this.hintArc = { from: move.from, to: move.to, timer: 2.6 }; this.syncHUD();
  }

  useUndo(free = false) {
    sfx.unlock();
    if (this.history.length === 0) { this.showToast('已经是开局第一步啦'); return; }
    if (!free) { if (this.boosters.undo > 0) this.boosters.undo--; else this.showToast('模拟激励视频：免费撤回 1 步！'); }
    const prev = this.history.pop();
    this.state.completedOrders = prev.completedOrders; this.state.ropes = prev.ropes;
    this.flyingBeads = []; this.selectedRope = -1; this.hintArc = null;
    sfx.play('uiClick'); this.syncHUD();
  }

  useExtraRope(free = false) {
    sfx.unlock();
    if (this.state.ropes.length >= CONFIG.maxRopes) { this.showToast('花架已挂满 8 根绳，无法再加啦'); return; }
    if (!free) { if (this.boosters.extraRope > 0) this.boosters.extraRope--; else this.showToast('模拟激励视频：已加挂 1 根金穗空绳！'); }
    this.saveSnapshot();
    this.state.ropes.push({ beads: [], lockedByColor: null, restrictedColor: null, swayAngle: 0.25, swayVel: -6 });
    sfx.play('booster');
    const layout = this.getLayout(), newX = this.getRopeX(this.state.ropes.length - 1, layout);
    this.vfx.spawnMysteryReveal(newX, layout.beamY + 90);
    this.vfx.spawnFloatingText(newX - 24, layout.beamY + 70, '+1 空绳!', '#FFE082', 20);
    this.syncHUD();
  }

  useRevealOrShuffle() {
    sfx.unlock();
    const layout = this.getLayout(); let revealed = 0;
    this.state.ropes.forEach((r, rIdx) => r.beads.forEach((b, bIdx) => {
      if (b.hidden) { b.hidden = false; revealed++; const pos = this.getBeadPos(rIdx, bIdx, layout); this.vfx.spawnMysteryReveal(pos.x, pos.y); }
    }));
    if (this.boosters.revealShuffle > 0) this.boosters.revealShuffle--; else this.showToast('模拟激励视频：道具已生效！');
    if (revealed > 0) { sfx.play('mysteryReveal'); this.vfx.triggerHitStop(CONFIG.hitStopRevealMs); this.showToast(`已透视掀开全部 ${revealed} 颗盲盒珠！`); }
    else {
      this.saveSnapshot();
      const bag = []; this.state.ropes.forEach((r) => r.beads.forEach((b) => bag.push(b.color)));
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      let idx = 0;
      this.state.ropes.forEach((r) => { for (let k = 0; k < r.beads.length; k++) r.beads[k].color = bag[idx++]; r.swayVel += (Math.random() - 0.5) * 10; });
      sfx.play('booster'); this.showToast('已重新洗牌布局！');
    }
    this.syncHUD();
  }

  loop(now) {
    const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    if (!this.vfx.update(rawDt)) this.updateSimulation(rawDt, now);
    this.render(now);
    requestAnimationFrame((t) => this.loop(t));
  }

  updateSimulation(dt, now) {
    if (this.state) {
      for (const r of this.state.ropes) {
        const acc = -CONFIG.ropeSpringStiffness * r.swayAngle - (1 - CONFIG.ropeSpringDamping) * 18 * r.swayVel;
        r.swayVel += acc * dt; r.swayAngle = Math.max(-0.32, Math.min(0.32, r.swayAngle + r.swayVel * dt));
      }
    }
    if (this.hintArc) { this.hintArc.timer -= dt; if (this.hintArc.timer <= 0) this.hintArc = null; }
    for (let i = this.flyingBeads.length - 1; i >= 0; i--) {
      if (now >= this.flyingBeads[i].startTime + this.flyingBeads[i].duration) { const f = this.flyingBeads.splice(i, 1)[0]; this.onBeadLanded(f); }
    }
    for (let i = this.collectingRopes.length - 1; i >= 0; i--) {
      const c = this.collectingRopes[i];
      if (now >= c.startTime + c.duration) { this.collectingRopes.splice(i, 1); this.vfx.spawnSnapBurst(c.endX, c.endY, CHARM_MAP[c.color].palette); }
    }
  }

  render(now) {
    const ctx = this.ctx;
    ctx.save(); ctx.clearRect(0, 0, this.W, this.H);
    ctx.translate(this.vfx.shakeOffset[0], this.vfx.shakeOffset[1]);
    if (loadedImages.bg_courtyard) {
      ctx.drawImage(loadedImages.bg_courtyard, 0, 0, this.W, this.H);
      const grad = ctx.createLinearGradient(0, 0, 0, this.H);
      grad.addColorStop(0, 'rgba(20, 8, 12, 0.42)'); grad.addColorStop(0.28, 'rgba(24, 10, 16, 0.28)');
      grad.addColorStop(0.75, 'rgba(20, 8, 14, 0.44)'); grad.addColorStop(1, 'rgba(14, 5, 10, 0.72)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, this.W, this.H);
    }
    this.vfx.drawAmbient(ctx, this.W, this.H);
    this.vfx.drawLayer(ctx, 'back');
    if (loadedImages.ui_pavilion_beam) {
      const bw = 532, bh = (loadedImages.ui_pavilion_beam.height / loadedImages.ui_pavilion_beam.width) * bw;
      ctx.drawImage(loadedImages.ui_pavilion_beam, (this.W - bw) / 2, 56, bw, bh);
    }
    if (this.state) {
      this.drawCollectedRack(ctx); this.drawRopesAndBeads(ctx, now);
      this.drawHintArc(ctx, now); this.drawFlyingBeads(ctx, now);
      this.drawCollectingBouquets(ctx, now); this.drawDragPreview(ctx);
    }
    this.vfx.drawLayer(ctx, 'front');
    ctx.restore();
  }

  drawCollectedRack(ctx) {
    const orders = this.state.completedOrders, total = this.state.totalOrders;
    const startX = this.W / 2 - ((Math.min(total, 6) - 1) * 58) / 2;
    for (let i = 0; i < total; i++) {
      const x = startX + (i % 6) * 58, y = 176;
      ctx.save(); ctx.fillStyle = 'rgba(42, 12, 14, 0.65)'; ctx.strokeStyle = 'rgba(255, 213, 79, 0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (i < orders.length) { const img = loadedImages[CHARM_MAP[orders[i]].assetKey]; if (img) ctx.drawImage(img, x - 19, y - 19, 38, 38); }
      ctx.restore();
    }
  }

  drawRopesAndBeads(ctx, now) {
    const layout = this.getLayout();
    ctx.save();
    const barGrad = ctx.createLinearGradient(0, layout.beamY - 12, 0, layout.beamY + 10);
    barGrad.addColorStop(0, '#7A1C1C'); barGrad.addColorStop(0.5, '#4A0E0E'); barGrad.addColorStop(1, '#290606');
    ctx.fillStyle = barGrad; ctx.beginPath(); ctx.roundRect(18, layout.beamY - 10, this.W - 36, 18, 9); ctx.fill();
    ctx.strokeStyle = '#E6B450'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();

    this.state.ropes.forEach((rope, rIdx) => {
      const anchorX = this.getRopeX(rIdx, layout), anchorY = layout.beamY;
      const endX = anchorX + Math.sin(rope.swayAngle) * layout.ropeLength, endY = anchorY + Math.cos(rope.swayAngle) * layout.ropeLength;
      const isSelected = this.selectedRope === rIdx, isHoverTarget = this.dragging && this.dragging.hoverToIdx === rIdx;
      if (isHoverTarget || isSelected) {
        ctx.save(); ctx.strokeStyle = isHoverTarget ? 'rgba(255, 224, 130, 0.55)' : 'rgba(255, 193, 7, 0.32)';
        ctx.lineWidth = layout.beadSize + 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(anchorX, anchorY + 26); ctx.lineTo(endX, endY); ctx.stroke(); ctx.restore();
      }
      const midX = (anchorX + endX) / 2 + Math.sin(rope.swayAngle) * 10, midY = (anchorY + endY) / 2;
      ctx.save();
      ctx.strokeStyle = rope.lockedByColor ? '#7E2020' : '#D32F2F'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(anchorX, anchorY); ctx.quadraticCurveTo(midX, midY, endX, endY); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 215, 100, 0.65)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(anchorX - 1, anchorY); ctx.quadraticCurveTo(midX - 1, midY, endX - 1, endY); ctx.stroke();
      ctx.fillStyle = rope.restrictedColor ? CHARM_MAP[rope.restrictedColor].color : '#FFD54F'; ctx.strokeStyle = '#5D3A00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(anchorX, anchorY, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.moveTo(endX - 6, endY + 16); ctx.lineTo(endX, endY - 2); ctx.lineTo(endX + 6, endY + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFD54F'; ctx.beginPath(); ctx.arc(endX, endY, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();

      if (rope.lockedByColor) {
        const c = CHARM_MAP[rope.lockedByColor], sealY = anchorY + 140;
        ctx.save(); ctx.fillStyle = 'rgba(42, 10, 12, 0.88)'; ctx.strokeStyle = c.glow; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(anchorX - 28, sealY - 28, 56, 56, 14); ctx.fill(); ctx.stroke();
        const lockImg = loadedImages[c.assetKey];
        if (lockImg) { ctx.globalAlpha = 0.72; ctx.drawImage(lockImg, anchorX - 18, sealY - 18, 36, 36); }
        ctx.globalAlpha = 1; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', anchorX, sealY + 18); ctx.restore();
        return;
      }
      const movable = getMovableCluster(rope);
      rope.beads.forEach((bead, bIdx) => {
        if (bead.inFlight) return;
        if (this.dragging && this.dragging.moved && this.dragging.fromIdx === rIdx && bIdx >= this.dragging.cluster.startIndex) return;
        const pos = this.getBeadPos(rIdx, bIdx, layout);
        let drawY = pos.y, scale = 1;
        if (isSelected && movable && bIdx >= movable.startIndex) { drawY += 10 + Math.sin(now * 0.012) * 3; scale = 1.08; }
        this.drawCharmSprite(ctx, bead.hidden ? 'mystery' : bead.color, pos.x, drawY, layout.beadSize * scale);
      });
    });
  }

  drawCharmSprite(ctx, colorOrMystery, x, y, size) {
    const key = colorOrMystery === 'mystery' ? 'charm_mystery' : CHARM_MAP[colorOrMystery].assetKey;
    const img = loadedImages[key];
    ctx.save(); ctx.shadowColor = 'rgba(18, 4, 8, 0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
    if (img) ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    ctx.restore();
  }

  drawFlyingBeads(ctx, now) {
    const layout = this.getLayout();
    for (const f of this.flyingBeads) {
      if (now < f.startTime) { this.drawCharmSprite(ctx, f.color, f.startPos.x, f.startPos.y, layout.beadSize); continue; }
      const t = Math.min(1, (now - f.startTime) / f.duration), ease = 1 - Math.pow(1 - t, 3);
      const ctrlX = (f.startPos.x + f.endPos.x) / 2, ctrlY = Math.min(f.startPos.y, f.endPos.y) - 90, inv = 1 - ease;
      const x = inv * inv * f.startPos.x + 2 * inv * ease * ctrlX + ease * ease * f.endPos.x;
      const y = inv * inv * f.startPos.y + 2 * inv * ease * ctrlY + ease * ease * f.endPos.y;
      ctx.save(); ctx.strokeStyle = 'rgba(255, 224, 130, 0.45)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(f.startPos.x, f.startPos.y); ctx.quadraticCurveTo(ctrlX, ctrlY, x, y); ctx.stroke(); ctx.restore();
      this.drawCharmSprite(ctx, f.color, x, y, layout.beadSize * (1 + Math.sin(t * Math.PI) * 0.16));
    }
  }

  drawCollectingBouquets(ctx, now) {
    for (const c of this.collectingRopes) {
      const t = Math.min(1, (now - c.startTime) / c.duration), ease = 1 - Math.pow(1 - t, 3);
      const x = c.startX + (c.endX - c.startX) * ease, y = c.startY + (c.endY - c.startY) * ease - Math.sin(t * Math.PI) * 70;
      this.drawCharmSprite(ctx, c.color, x, y, 90 * (1 - t * 0.55));
    }
  }

  drawDragPreview(ctx) {
    if (!this.dragging || !this.dragging.moved) return;
    const layout = this.getLayout(), { cluster, curX, curY, hoverToIdx } = this.dragging;
    if (hoverToIdx !== -1) {
      const targetPos = this.getBeadPos(hoverToIdx, this.state.ropes[hoverToIdx].beads.length, layout);
      ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#FFE082'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(curX, curY); ctx.lineTo(targetPos.x, targetPos.y); ctx.stroke(); ctx.restore();
    }
    for (let k = 0; k < cluster.count; k++) this.drawCharmSprite(ctx, cluster.color, curX, curY - k * 34, layout.beadSize * 1.06);
  }

  drawHintArc(ctx, now) {
    if (!this.hintArc) return;
    const layout = this.getLayout();
    const p1 = this.getBeadPos(this.hintArc.from, Math.max(0, this.state.ropes[this.hintArc.from].beads.length - 1), layout);
    const p2 = this.getBeadPos(this.hintArc.to, this.state.ropes[this.hintArc.to].beads.length, layout);
    const ctrlX = (p1.x + p2.x) / 2, ctrlY = Math.min(p1.y, p2.y) - 95;
    ctx.save(); ctx.strokeStyle = `rgba(255, 224, 130, ${0.55 + 0.45 * Math.sin(now * 0.01)})`;
    ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -(now * 0.06);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(ctrlX, ctrlY, p2.x, p2.y); ctx.stroke(); ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => { new HuachuanGame().init(); });
