// 《花串满堂》AAA Core Game Engine v2 — Full-Frame Composition, Per-Bead Spring Physics, Elastic Catenary Ropes & 3-Phase Bouquet Zip

import { CONFIG, CHARM_MAP, FORTUNE_SLIPS } from './config.js';
import { ASSETS, preloadAssets, loadedImages } from './assets.js';
import { sfx } from './sfx.js';
import { VFXEngine } from './vfx.js';
import { generateLevel, getMovableCluster, canMove, findBestMove, isRopeComplete } from './levelGen.js';

function attachBeadPhysics(bead) {
  return {
    ...bead,
    scaleX: 1,
    scaleY: 1,
    velScaleX: 0,
    velScaleY: 0,
    offsetY: 0,
    velY: 0,
    flipT: 1, // < 1 animates 3D horizontal reveal flip
    inFlight: false,
  };
}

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
    this.zippingBouquets = []; // 3-phase: tighten -> launch -> slam into rack
    this.rackSlotPulse = []; // per-slot flash animation
    this.modalOpen = false;
    this.victoryFireworksActive = false;
    this._fwCooldown = 0;

    this.ui = {
      levelBadge: document.getElementById('hud-level'),
      stageTag: document.getElementById('hud-stage'),
      orderCount: document.getElementById('hud-orders'),
      progressFill: document.getElementById('hud-progress-fill'),
      coinCapsule: document.getElementById('hud-coin-capsule'),
      coinCount: document.getElementById('hud-coins'),
      comboPill: document.getElementById('hud-combo'),
      bgmBtn: document.getElementById('btn-bgm'),
      icoBgmOn: document.getElementById('ico-bgm-on'),
      icoBgmOff: document.getElementById('ico-bgm-off'),
      muteBtn: document.getElementById('btn-mute'),
      icoSoundOn: document.getElementById('ico-sound-on'),
      icoSoundOff: document.getElementById('ico-sound-off'),
      restartBtn: document.getElementById('btn-restart'),
      boosterHint: document.getElementById('booster-hint'),
      boosterUndo: document.getElementById('booster-undo'),
      boosterRope: document.getElementById('booster-rope'),
      boosterReveal: document.getElementById('booster-reveal'),
      victoryModal: document.getElementById('modal-victory'),
      fortuneTitle: document.getElementById('fortune-title'),
      fortuneVerse: document.getElementById('fortune-verse'),
      victoryLevelLabel: document.getElementById('victory-level-label'),
      victoryFlowers: document.getElementById('victory-flowers'),
      statMoves: document.getElementById('stat-moves'),
      statCombo: document.getElementById('stat-combo'),
      statCoins: document.getElementById('stat-coins'),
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
    this.bindBoosterArt();
    this.bindEvents();
    this.startLevel(1);
    requestAnimationFrame((t) => this.loop(t));
  }

  bindBoosterArt() {
    const map = [
      ['ico-booster-hint', ASSETS.icon_hint],
      ['ico-booster-undo', ASSETS.icon_undo],
      ['ico-booster-rope', ASSETS.icon_rope],
      ['ico-booster-reveal', ASSETS.icon_reveal],
      ['img-victory-crest', ASSETS.ui_victory_crest],
      ['img-fortune-scroll', ASSETS.ui_fortune_scroll],
      ['img-hud-level-plaque', ASSETS.ui_hud_level_plaque],
      ['img-hud-flower', ASSETS.ui_hud_flower_icon],
      ['img-hud-coin', ASSETS.ui_hud_coin_icon],
    ];
    for (const [id, uri] of map) {
      const el = document.getElementById(id);
      if (el && uri) el.src = uri;
    }
    if (ASSETS.ui_hud_btn_bezel) {
      document.querySelectorAll('.btn-bezel-art').forEach((el) => {
        el.src = ASSETS.ui_hud_btn_bezel;
      });
    }
  }

  resize() {
    this.canvas.width = this.W * this.dpr;
    this.canvas.height = this.H * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  // Rebalanced 9:16 AAA layout — fills frame harmoniously from top pavilion to bottom lacquer dock
  getLayout() {
    const count = this.state ? this.state.ropes.length : 5;
    const rackY = 221; // exact center of sculpted velvet order plaque inside ui_pavilion_beam
    const beamY = 306; // sculpted dragon-finial lacquer crossbar
    const sidePad = count >= 7 ? 54 : count === 6 ? 62 : 76;
    const usableW = this.W - sidePad * 2;
    const spacing = count > 1 ? usableW / (count - 1) : 0;
    const beadSize = count >= 7 ? 68 : count === 6 ? 76 : 84;
    const beadGap = 96;
    const topOffset = 68;
    const ropeLength = topOffset + (CONFIG.beadsPerRope - 1) * beadGap + 88;
    return { rackY, beamY, sidePad, spacing, beadSize, beadGap, topOffset, ropeLength };
  }

  getRopeX(idx, layout = this.getLayout()) {
    return this.state.ropes.length === 1 ? this.W / 2 : layout.sidePad + idx * layout.spacing;
  }

  getRackSlotPos(slotIdx) {
    const total = this.state ? this.state.totalOrders : 4;
    const gap = total >= 6 ? 58 : 66;
    const startX = this.W / 2 - ((Math.min(total, 6) - 1) * gap) / 2;
    return { x: startX + (slotIdx % 6) * gap, y: this.getLayout().rackY };
  }

  getBeadPos(ropeIdx, beadIdx, layout = this.getLayout()) {
    const rope = this.state.ropes[ropeIdx];
    const dist = layout.topOffset + beadIdx * layout.beadGap;
    const angle = rope ? rope.swayAngle : 0;
    const pullX = rope ? rope.pullX * (dist / layout.ropeLength) : 0;
    const pullY = rope ? rope.pullY * (dist / layout.ropeLength) * 0.45 : 0;
    const sagY = rope ? (rope.sagY || 0) * (dist / layout.ropeLength) : 0;
    const beadOffY = rope && rope.beads[beadIdx] ? rope.beads[beadIdx].offsetY || 0 : 0;
    return {
      x: this.getRopeX(ropeIdx, layout) + Math.sin(angle) * dist + pullX,
      y: layout.beamY + Math.cos(angle) * dist + pullY + sagY + beadOffY,
    };
  }

  startLevel(levelNum) {
    this.levelNum = levelNum;
    const raw = generateLevel(levelNum);
    raw.ropes = raw.ropes.map((r) => ({
      ...r,
      beads: r.beads.map(attachBeadPhysics),
      pullX: 0,
      pullY: 0,
      sagY: 0,
      sagVel: 0,
      tasselAngle: 0,
      tasselVel: 0,
      zipping: false,
    }));
    this.state = raw;
    this.history = [];
    this.selectedRope = -1;
    this.dragging = null;
    this.hintArc = null;
    this.flyingBeads = [];
    this.zippingBouquets = [];
    this.rackSlotPulse = new Array(raw.totalOrders).fill(0);
    this.combo = 0;
    this.maxCombo = 0;
    this.movesCount = 0;
    this.modalOpen = false;
    this.victoryFireworksActive = false;
    this._fwCooldown = 0;
    this.ui.victoryModal.classList.add('hidden');
    this.ui.deadlockModal.classList.add('hidden');

    // Graceful entrance wave across ropes & beads
    this.state.ropes.forEach((r, i) => {
      r.swayVel = (i % 2 === 0 ? 1 : -1) * 0.35;
      r.beads.forEach((b, k) => {
        b.offsetY = -28 - k * 10;
        b.velY = 0;
        b.scaleX = 0.85;
        b.scaleY = 1.15;
      });
    });
    this.syncHUD();
  }

  saveSnapshot() {
    this.history.push({
      completedOrders: [...this.state.completedOrders],
      ropes: this.state.ropes.map((r) => ({
        beads: r.beads.map((b) => attachBeadPhysics({ color: b.color, hidden: b.hidden })),
        lockedByColor: r.lockedByColor,
        restrictedColor: r.restrictedColor,
        swayAngle: 0,
        swayVel: 0,
        pullX: 0,
        pullY: 0,
        sagY: 0,
        sagVel: 0,
        tasselAngle: 0,
        tasselVel: 0,
        zipping: false,
      })),
    });
    if (this.history.length > 30) this.history.shift();
  }

  syncHUD() {
    const { spec, completedOrders, totalOrders } = this.state;
    this.ui.levelBadge.textContent = `第 ${spec.level} 关`;
    this.ui.stageTag.textContent = `${spec.stageName} · ${spec.badge}`;
    this.ui.stageTag.className = spec.isSuperHard ? 'stage-tag super-hard' : 'stage-tag';
    this.ui.orderCount.textContent = `${completedOrders.length} / ${totalOrders}`;
    if (this.ui.progressFill) {
      const pct = Math.min(100, Math.round((completedOrders.length / Math.max(1, totalOrders)) * 100));
      this.ui.progressFill.style.width = `${pct}%`;
    }
    const prevCoins = this.ui.coinCount.textContent;
    this.ui.coinCount.textContent = `${this.coins}`;
    if (prevCoins && prevCoins !== `${this.coins}` && this.ui.coinCapsule) {
      this.ui.coinCapsule.classList.remove('coin-bump');
      void this.ui.coinCapsule.offsetWidth;
      this.ui.coinCapsule.classList.add('coin-bump');
    }

    if (this.combo >= 2) {
      this.ui.comboPill.textContent = `${this.combo} 连串!`;
      this.ui.comboPill.classList.remove('hidden');
    } else {
      this.ui.comboPill.classList.add('hidden');
    }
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
    if (ly < layout.beamY - 26 || ly > layout.beamY + layout.ropeLength + 60) return -1;
    let bestIdx = -1, bestDist = Infinity;
    const hitHalfW = Math.max(layout.beadSize * 0.52, layout.spacing * 0.48) + CONFIG.hitBoxExpandPx * 0.4;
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
      if (rope.zipping) return;

      if (rope.lockedByColor) {
        sfx.play('invalid');
        rope.swayVel += 1.1;
        this.showToast(`凑齐 1 串【${CHARM_MAP[rope.lockedByColor]?.name || '指定花串'}】即可解开红绳封印`);
        return;
      }

      // Tap-to-zip if another rope is selected
      if (this.selectedRope !== -1 && this.selectedRope !== ropeIdx) {
        const check = canMove(this.state.ropes, this.selectedRope, ropeIdx);
        if (check.ok) {
          this.executeZipMove(this.selectedRope, ropeIdx, check.moveCount);
          this.selectedRope = -1;
          return;
        }
      }

      const cluster = getMovableCluster(rope);
      if (cluster) {
        sfx.play('pick', 30);
        rope.swayVel += (x < this.getRopeX(ropeIdx) ? -1 : 1) * 0.18;
        rope.sagVel += 45;
        // Squash-pop feedback on pickup!
        for (let k = cluster.startIndex; k < rope.beads.length; k++) {
          rope.beads[k].scaleX = 1.18;
          rope.beads[k].scaleY = 0.84;
        }
        this.dragging = {
          fromIdx: ropeIdx,
          cluster,
          startX: x,
          startY: y,
          curX: x,
          curY: y,
          prevX: x,
          tilt: 0,
          hoverToIdx: -1,
          moved: false,
        };
      } else {
        this.selectedRope = -1;
      }
    };

    const onMove = (e) => {
      if (!this.dragging) return;
      if (e.cancelable) e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      const { x, y } = this.toLogical(pt.clientX, pt.clientY);
      const vx = x - this.dragging.curX;
      this.dragging.prevX = this.dragging.curX;
      this.dragging.curX = x;
      this.dragging.curY = y;
      this.dragging.tilt = Math.max(-0.32, Math.min(0.32, this.dragging.tilt * 0.72 + vx * 0.015));

      if (Math.hypot(x - this.dragging.startX, y - this.dragging.startY) > 10) {
        this.dragging.moved = true;
      }

      // Elastic catenary pull on source rope while dragging!
      const srcRope = this.state.ropes[this.dragging.fromIdx];
      if (srcRope && this.dragging.moved) {
        const dx = x - this.getRopeX(this.dragging.fromIdx);
        const dy = y - (this.getLayout().beamY + 260);
        srcRope.pullX = Math.max(-16, Math.min(16, dx * 0.12));
        srcRope.pullY = Math.max(-8, Math.min(14, dy * 0.08));
      }

      const targetIdx = this.hitTestRope(x, y);
      if (
        targetIdx !== -1 &&
        targetIdx !== this.dragging.fromIdx &&
        !this.state.ropes[targetIdx].zipping &&
        canMove(this.state.ropes, this.dragging.fromIdx, targetIdx).ok
      ) {
        if (this.dragging.hoverToIdx !== targetIdx) {
          this.state.ropes[targetIdx].swayVel += (x > this.getRopeX(targetIdx) ? -0.22 : 0.22);
        }
        this.dragging.hoverToIdx = targetIdx;
      } else {
        this.dragging.hoverToIdx = -1;
      }
    };

    const onUp = () => {
      if (!this.dragging) return;
      const drag = this.dragging;
      this.dragging = null;

      // Twang release on source rope!
      const srcRope = this.state.ropes[drag.fromIdx];
      if (srcRope) {
        srcRope.swayVel += -srcRope.pullX * 0.015;
      }

      if (drag.moved) {
        if (drag.hoverToIdx !== -1) {
          const check = canMove(this.state.ropes, drag.fromIdx, drag.hoverToIdx);
          if (check.ok) {
            this.executeZipMove(drag.fromIdx, drag.hoverToIdx, check.moveCount, drag);
            this.selectedRope = -1;
            return;
          }
        }
        // Snap-back squash on cancel
        sfx.play('invalid', 50);
        if (srcRope) {
          for (let k = drag.cluster.startIndex; k < srcRope.beads.length; k++) {
            srcRope.beads[k].scaleX = 1.16;
            srcRope.beads[k].scaleY = 0.86;
          }
        }
        this.selectedRope = -1;
      } else {
        this.selectedRope = this.selectedRope === drag.fromIdx ? -1 : drag.fromIdx;
      }
    };

    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);

    if (this.ui.bgmBtn) {
      this.ui.bgmBtn.addEventListener('click', () => {
        const enabled = sfx.toggleBgm();
        this.ui.icoBgmOn.classList.toggle('hidden', !enabled);
        this.ui.icoBgmOff.classList.toggle('hidden', enabled);
        this.ui.bgmBtn.classList.toggle('is-off', !enabled);
        this.showToast(enabled ? '轻快五声伴奏已开启' : '背景伴奏已关闭');
      });
    }
    this.ui.muteBtn.addEventListener('click', () => {
      sfx.unlock();
      const muted = sfx.toggleMute();
      this.ui.icoSoundOn.classList.toggle('hidden', muted);
      this.ui.icoSoundOff.classList.toggle('hidden', !muted);
      this.ui.muteBtn.classList.toggle('is-off', muted);
    });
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

  executeZipMove(fromIdx, toIdx, moveCount, fromDrag = null) {
    this.saveSnapshot();
    this.hintArc = null;
    this.movesCount++;

    const src = this.state.ropes[fromIdx];
    const dst = this.state.ropes[toIdx];
    const layout = this.getLayout();

    sfx.play('zipWhoosh', 36);
    const dir = toIdx > fromIdx ? 1 : -1;
    src.swayVel -= dir * 0.45;
    src.sagVel -= 40;

    const now = performance.now();
    const startDstLen = dst.beads.length;
    const movedBeads = [];

    for (let k = 0; k < moveCount; k++) {
      const startPos = fromDrag
        ? { x: fromDrag.curX, y: fromDrag.curY - k * 34 }
        : this.getBeadPos(fromIdx, src.beads.length - 1, layout);
      movedBeads.push({ bead: src.beads.pop(), startPos });
    }

    // Reserve slots & launch crisp staggered zipper flights
    movedBeads.forEach((item, k) => {
      const targetSlot = startDstLen + k;
      const endPos = this.getBeadPos(toIdx, targetSlot, layout);
      const newBead = attachBeadPhysics({ color: item.bead.color, hidden: false });
      newBead.inFlight = true;
      dst.beads.push(newBead);

      this.flyingBeads.push({
        color: item.bead.color,
        toIdx,
        targetSlot,
        startPos: item.startPos,
        endPos,
        startTime: now + k * (fromDrag ? 32 : CONFIG.zipBeadDelayMs),
        duration: fromDrag ? 185 : CONFIG.zipFlightDurationMs,
        stepIndex: k,
        dir,
        isLast: k === movedBeads.length - 1,
      });
    });

    // 3D horizontal flip reveal for uncovered ? mystery bead!
    if (src.beads.length > 0 && src.beads[src.beads.length - 1].hidden) {
      const tip = src.beads[src.beads.length - 1];
      tip.hidden = false;
      tip.flipT = 0; // animate 0 -> 1
      const tipPos = this.getBeadPos(fromIdx, src.beads.length - 1, layout);
      sfx.play('mysteryReveal', 40);
      this.vfx.spawnMysteryReveal(tipPos.x, tipPos.y);
      this.vfx.triggerHitStop(CONFIG.hitStopRevealMs);
    }
  }

  onBeadLanded(flight) {
    const dst = this.state.ropes[flight.toIdx];
    if (dst && dst.beads[flight.targetSlot]) {
      const landed = dst.beads[flight.targetSlot];
      landed.inFlight = false;
      // AAA Impact Squash & Stretch!
      landed.scaleX = 1.28;
      landed.scaleY = 0.74;
      landed.offsetY = 12;
      landed.velY = -120;

      // Clack ripple through every bead above it on the rope!
      for (let i = 0; i < flight.targetSlot; i++) {
        const b = dst.beads[i];
        const falloff = 1 / (flight.targetSlot - i + 0.6);
        b.offsetY += 7 * falloff;
        b.scaleX = 1 + 0.14 * falloff;
        b.scaleY = 1 - 0.12 * falloff;
      }
    }

    const charm = CHARM_MAP[flight.color];
    sfx.playBeadSnap(flight.stepIndex, this.combo);
    dst.swayVel = Math.max(-1.6, Math.min(1.6, dst.swayVel + flight.dir * CONFIG.ropeImpulseOnSnap));
    dst.sagVel += 95;
    dst.tasselVel = Math.max(-3.5, Math.min(3.5, dst.tasselVel + flight.dir * 2.2));
    this.vfx.spawnSnapBurst(flight.endPos.x, flight.endPos.y, charm.palette);
    this.vfx.triggerShake(CONFIG.shakeSnapAmp, 85);

    if (flight.isLast) {
      if (isRopeComplete(dst)) {
        this.startBouquetZipSequence(flight.toIdx);
      } else {
        this.checkDeadlockDeferred();
      }
    }
  }

  // 3-Phase AAA Bouquet Sequence: 1) Zip-Tighten (150ms) -> 2) Hit-Stop + Golden Burst -> 3) Arc Slam into Top Medallion
  startBouquetZipSequence(ropeIdx) {
    const rope = this.state.ropes[ropeIdx];
    const colorId = rope.beads[0].color;
    const charm = CHARM_MAP[colorId];
    const layout = this.getLayout();

    rope.zipping = true;
    const now = performance.now();
    this.combo = now - this.lastCompleteTime <= CONFIG.comboWindowMs ? this.combo + 1 : 1;
    this.lastCompleteTime = now;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    const slotIdx = this.state.completedOrders.length;
    this.state.completedOrders.push(colorId);
    this.coins += 20 + this.combo * 5;

    const beadStartPositions = rope.beads.map((_, idx) => this.getBeadPos(ropeIdx, idx, layout));
    const centerPos = this.getBeadPos(ropeIdx, 1.5, layout);
    const rackPos = this.getRackSlotPos(slotIdx);

    // Clear logical rope immediately so player can keep playing seamlessly!
    rope.beads = [];
    rope.zipping = false;
    rope.swayVel += (ropeIdx % 2 === 0 ? 1 : -1) * CONFIG.ropeImpulseOnCollect;
    rope.sagVel -= 75;
    if (rope.restrictedColor === colorId) rope.restrictedColor = null;

    this.zippingBouquets.push({
      color: colorId,
      slotIdx,
      beadStartPositions,
      centerPos,
      rackPos,
      startTime: now,
      tightenDur: 150,
      launchDur: 380,
      burstFired: false,
      comboAtClear: this.combo,
      charm,
    });

    // Unlock sealed red-silk ropes waiting on this color
    this.state.ropes.forEach((r, idx) => {
      if (r.lockedByColor === colorId) {
        r.lockedByColor = null;
        const pos = this.getBeadPos(idx, 1, layout);
        r.swayVel += 1.0;
        sfx.play('unlockRope', 50);
        this.vfx.spawnMysteryReveal(pos.x, pos.y);
        this.vfx.spawnFloatingText(pos.x, pos.y, '红绳解封!', '#FFD54F', 20);
      }
    });

    this.syncHUD();
    if (this.state.completedOrders.length >= this.state.totalOrders) {
      setTimeout(() => this.showVictory(), 680);
    } else {
      this.checkDeadlockDeferred();
    }
  }

  checkDeadlockDeferred() {
    setTimeout(() => {
      if (this.modalOpen || this.flyingBeads.length > 0 || this.state.completedOrders.length >= this.state.totalOrders) return;
      if (!findBestMove(this.state.ropes)) {
        sfx.play('deadlock');
        this.modalOpen = true;
        this.ui.deadlockModal.classList.remove('hidden');
      }
    }, 360);
  }

  showVictory() {
    this.modalOpen = true;
    this.victoryFireworksActive = true;
    this._fwCooldown = 0.05;
    sfx.play('victory');

    const slip = FORTUNE_SLIPS[(this.levelNum - 1) % FORTUNE_SLIPS.length];
    this.ui.victoryLevelLabel.textContent = `第 ${this.levelNum} 关 · ${this.state.spec.stageName}通关`;
    this.ui.fortuneTitle.textContent = slip.title;
    this.ui.fortuneVerse.textContent = slip.verse;

    // Harvested bouquet trophy garland using exact painted enamel Base64 flowers
    if (this.ui.victoryFlowers) {
      this.ui.victoryFlowers.innerHTML = '';
      this.state.completedOrders.forEach((colorId, idx) => {
        const charm = CHARM_MAP[colorId];
        if (!charm) return;
        const badge = document.createElement('div');
        badge.className = 'v-flower-badge';
        badge.style.setProperty('--i', idx);
        const img = document.createElement('img');
        img.src = ASSETS[charm.assetKey] || '';
        img.alt = charm.name;
        badge.appendChild(img);
        this.ui.victoryFlowers.appendChild(badge);
      });
    }

    this.ui.statMoves.textContent = `${this.movesCount}`;
    this.ui.statCombo.textContent = `×${Math.max(1, this.maxCombo)}`;

    // Animated coin reward roll-up counter
    const targetCoins = this.state.totalOrders * 20;
    const startT = performance.now();
    const tickCoins = (now) => {
      const p = Math.min(1, (now - startT) / 620);
      const eased = 1 - Math.pow(1 - p, 3);
      this.ui.statCoins.textContent = `+${Math.round(targetCoins * eased)}`;
      if (p < 1) requestAnimationFrame(tickCoins);
    };
    requestAnimationFrame(tickCoins);

    this.ui.victoryModal.classList.remove('hidden');
  }

  // --- Boosters ---
  useHint() {
    sfx.unlock();
    const move = findBestMove(this.state.ropes);
    if (!move) { this.showToast('当前已无常规步数，试试 +1 金丝绳或重排吧！'); return; }
    if (this.boosters.hint > 0) this.boosters.hint--; else this.showToast('模拟激励视频：已补充妙计提示！');
    sfx.play('booster'); this.hintArc = { from: move.from, to: move.to, timer: 2.8 }; this.syncHUD();
  }

  useUndo(free = false) {
    sfx.unlock();
    if (this.history.length === 0) { this.showToast('已经是开局第一步啦'); return; }
    if (!free) { if (this.boosters.undo > 0) this.boosters.undo--; else this.showToast('模拟激励视频：免费悔步撤回！'); }
    const prev = this.history.pop();
    this.state.completedOrders = prev.completedOrders;
    this.state.ropes = prev.ropes;
    this.flyingBeads = []; this.selectedRope = -1; this.hintArc = null;
    sfx.play('uiClick'); this.syncHUD();
  }

  useExtraRope(free = false) {
    sfx.unlock();
    if (this.state.ropes.length >= CONFIG.maxRopes) { this.showToast('花架已挂满 8 根金丝绳啦'); return; }
    if (!free) { if (this.boosters.extraRope > 0) this.boosters.extraRope--; else this.showToast('模拟激励视频：已加挂 1 根金丝空绳！'); }
    this.saveSnapshot();
    this.state.ropes.push({ beads: [], lockedByColor: null, restrictedColor: null, swayAngle: 0.04, swayVel: -0.7, pullX: 0, pullY: 0, sagY: 0, sagVel: 60, tasselAngle: 0, tasselVel: 0, zipping: false });
    sfx.play('booster');
    const layout = this.getLayout(), newX = this.getRopeX(this.state.ropes.length - 1, layout);
    this.vfx.spawnMysteryReveal(newX, layout.beamY + 120);
    this.vfx.spawnFloatingText(newX - 28, layout.beamY + 90, '+1 金丝绳!', '#FFE082', 20);
    this.syncHUD();
  }

  useRevealOrShuffle() {
    sfx.unlock();
    const layout = this.getLayout(); let revealed = 0;
    this.state.ropes.forEach((r, rIdx) => r.beads.forEach((b, bIdx) => {
      if (b.hidden) { b.hidden = false; b.flipT = 0; revealed++; const pos = this.getBeadPos(rIdx, bIdx, layout); this.vfx.spawnMysteryReveal(pos.x, pos.y); }
    }));
    if (this.boosters.revealShuffle > 0) this.boosters.revealShuffle--; else this.showToast('模拟激励视频：道具已生效！');
    if (revealed > 0) { sfx.play('mysteryReveal'); this.vfx.triggerHitStop(CONFIG.hitStopRevealMs); this.showToast(`已透视掀开全部 ${revealed} 颗盲盒珠！`); }
    else {
      this.saveSnapshot();
      const bag = []; this.state.ropes.forEach((r) => r.beads.forEach((b) => bag.push(b.color)));
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      let idx = 0;
      this.state.ropes.forEach((r) => {
        for (let k = 0; k < r.beads.length; k++) { r.beads[k].color = bag[idx++]; r.beads[k].scaleX = 1.2; r.beads[k].scaleY = 0.82; }
        r.swayVel += (Math.random() - 0.5) * 1.2;
      });
      sfx.play('booster'); this.showToast('已重新洗牌布局！');
    }
    this.syncHUD();
  }

  // --- 60fps Loop ---
  loop(now) {
    const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    if (!this.vfx.update(rawDt)) this.updateSimulation(rawDt, now);
    this.render(now);
    requestAnimationFrame((t) => this.loop(t));
  }

  updateSimulation(dt, now) {
    if (this.state) {
      for (let rIdx = 0; rIdx < this.state.ropes.length; rIdx++) {
        const r = this.state.ropes[rIdx];
        // Taut, heavily damped angular spring (settles cleanly in ~0.3s, never drifts)
        const acc = -CONFIG.ropeSpringStiffness * r.swayAngle - CONFIG.ropeSpringDamping * r.swayVel;
        r.swayVel += acc * dt;
        r.swayAngle = Math.max(-CONFIG.ropeMaxAngle, Math.min(CONFIG.ropeMaxAngle, r.swayAngle + r.swayVel * dt));
        if (Math.abs(r.swayAngle) < 0.0005 && Math.abs(r.swayVel) < 0.005) {
          r.swayAngle = 0;
          r.swayVel = 0;
        }

        // Smooth decay of drag pull when not actively dragging this rope
        const isDraggingThis = this.dragging && this.dragging.moved && this.dragging.fromIdx === rIdx;
        if (!isDraggingThis) {
          const decay = Math.exp(-16 * dt);
          r.pullX *= decay;
          r.pullY *= decay;
          if (Math.abs(r.pullX) < 0.1) r.pullX = 0;
          if (Math.abs(r.pullY) < 0.1) r.pullY = 0;
        }

        // Crisp vertical weight-bounce spring (authentic silk-cord tug on bead land)
        const sagAcc = -320 * (r.sagY || 0) - 24 * (r.sagVel || 0);
        r.sagVel = (r.sagVel || 0) + sagAcc * dt;
        r.sagY = Math.max(-8, Math.min(16, (r.sagY || 0) + r.sagVel * dt));

        // Gentle secondary silk tassel lag
        const tAcc = -190 * (r.tasselAngle - r.swayAngle * 1.8) - 14 * r.tasselVel;
        r.tasselVel += tAcc * dt;
        r.tasselAngle = Math.max(-0.18, Math.min(0.18, r.tasselAngle + r.tasselVel * dt));

        // Per-bead squash-and-stretch & vertical settle spring!
        for (const b of r.beads) {
          const sxAcc = -320 * (b.scaleX - 1) - 16 * b.velScaleX;
          b.velScaleX += sxAcc * dt;
          b.scaleX += b.velScaleX * dt;

          const syAcc = -320 * (b.scaleY - 1) - 16 * b.velScaleY;
          b.velScaleY += syAcc * dt;
          b.scaleY += b.velScaleY * dt;

          const yAcc = -280 * b.offsetY - 15 * b.velY;
          b.velY += yAcc * dt;
          b.offsetY += b.velY * dt;

          if (b.flipT < 1) b.flipT = Math.min(1, b.flipT + dt * 4.5);
        }
      }
    }

    for (let i = 0; i < this.rackSlotPulse.length; i++) {
      if (this.rackSlotPulse[i] > 0) this.rackSlotPulse[i] = Math.max(0, this.rackSlotPulse[i] - dt * 2.5);
    }

    if (this.hintArc) { this.hintArc.timer -= dt; if (this.hintArc.timer <= 0) this.hintArc = null; }

    if (this.victoryFireworksActive) {
      this._fwCooldown -= dt;
      if (this._fwCooldown <= 0) {
        this._fwCooldown = 0.72 + Math.random() * 0.45;
        const fx = 90 + Math.random() * (this.W - 180);
        const fy = 120 + Math.random() * 320;
        const palettes = [['#B71C1C', '#FF5252', '#FFD54F', '#FFF8E1'], ['#F9A825', '#FFE082', '#FF8F00', '#FFFDE7'], ['#8E24AA', '#EA80FC', '#FFD54F', '#FCE4EC']];
        this.vfx.spawnSnapBurst(fx, fy, palettes[Math.floor(Math.random() * palettes.length)]);
      }
    }

    for (let i = this.flyingBeads.length - 1; i >= 0; i--) {
      if (now >= this.flyingBeads[i].startTime + this.flyingBeads[i].duration) {
        const f = this.flyingBeads.splice(i, 1)[0];
        this.onBeadLanded(f);
      }
    }

    // 3-phase bouquet completion update
    for (let i = this.zippingBouquets.length - 1; i >= 0; i--) {
      const z = this.zippingBouquets[i];
      const elapsed = now - z.startTime;
      if (elapsed >= z.tightenDur && !z.burstFired) {
        z.burstFired = true;
        this.vfx.triggerHitStop(CONFIG.hitStopCollectMs);
        this.vfx.triggerShake(CONFIG.shakeCollectAmp, 220);
        const callout = z.comboAtClear >= 2 ? `${z.charm.name} ×${z.comboAtClear}连串!` : `${z.charm.name} 成串!`;
        this.vfx.spawnBouquetCelebration(z.centerPos.x, z.centerPos.y, z.charm.palette, callout);
        sfx.playBouquetComplete(z.comboAtClear);
      }
      if (elapsed >= z.tightenDur + z.launchDur) {
        this.zippingBouquets.splice(i, 1);
        this.rackSlotPulse[z.slotIdx] = 1;
        this.vfx.spawnSnapBurst(z.rackPos.x, z.rackPos.y, z.charm.palette);
        sfx.playBeadSnap(5, z.comboAtClear);
      }
    }
  }

  render(now) {
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, this.W, this.H);
    ctx.translate(this.vfx.shakeOffset[0], this.vfx.shakeOffset[1]);

    // 1. Courtyard Background with cinematic warm vignette
    if (loadedImages.bg_courtyard) {
      ctx.drawImage(loadedImages.bg_courtyard, 0, 0, this.W, this.H);
      const grad = ctx.createLinearGradient(0, 0, 0, this.H);
      grad.addColorStop(0, 'rgba(18, 5, 9, 0.56)');
      grad.addColorStop(0.25, 'rgba(20, 6, 11, 0.36)');
      grad.addColorStop(0.8, 'rgba(18, 5, 10, 0.52)');
      grad.addColorStop(1, 'rgba(12, 3, 6, 0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    this.vfx.drawAmbient(ctx, this.W, this.H);

    // 2. Framed Chinese Silk-Lacquer Stage Panel (eliminates floating void & grounds the ropes!)
    this.drawStagePanel(ctx);

    this.vfx.drawLayer(ctx, 'back');

    // 3. Carved Pavilion Roof + Dedicated Recessed Order Tray
    if (loadedImages.ui_pavilion_beam) {
      const bw = 528;
      const bh = (loadedImages.ui_pavilion_beam.height / loadedImages.ui_pavilion_beam.width) * bw;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(loadedImages.ui_pavilion_beam, (this.W - bw) / 2, 48, bw, bh);
      ctx.restore();
    }

    if (this.state) {
      this.drawOrderTray(ctx);
      this.drawRopesAndBeads(ctx, now);
      this.drawHintArc(ctx, now);
      this.drawFlyingBeads(ctx, now);
      this.drawZippingBouquets(ctx, now);
      this.drawDragPreview(ctx);
    }

    this.vfx.drawLayer(ctx, 'front');
    ctx.restore();
  }

  drawStagePanel(ctx) {
    const layout = this.getLayout();
    const x = 18, y = layout.beamY + 4, w = this.W - 36, h = 548;
    ctx.save();
    // Translucent dark-plum silk curtain behind hanging ropes so glossy flowers pop!
    const bgGrad = ctx.createLinearGradient(0, y, 0, y + h);
    bgGrad.addColorStop(0, 'rgba(30, 8, 13, 0.72)');
    bgGrad.addColorStop(0.5, 'rgba(22, 6, 11, 0.58)');
    bgGrad.addColorStop(1, 'rgba(18, 4, 8, 0.78)');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    ctx.fill();

    // Double golden filigree border
    ctx.strokeStyle = 'rgba(245, 204, 106, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 204, 106, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 15);
    ctx.stroke();

    // Subtle decorative corner cloud accents
    const corners = [
      [x + 14, y + 14, 1, 1],
      [x + w - 14, y + 14, -1, 1],
      [x + 14, y + h - 14, 1, -1],
      [x + w - 14, y + h - 14, -1, -1],
    ];
    ctx.strokeStyle = 'rgba(245, 204, 106, 0.55)';
    ctx.lineWidth = 2;
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 16);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * 16, cy);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawOrderTray(ctx) {
    const total = this.state.totalOrders;
    const completed = this.state.completedOrders;
    const slotImg = loadedImages.ui_order_slot;
    const baseSize = total >= 6 ? 52 : 60;

    for (let i = 0; i < total; i++) {
      const { x, y } = this.getRackSlotPos(i);
      const pulse = this.rackSlotPulse[i] || 0;
      const inFlight = this.zippingBouquets.some((z) => z.slotIdx === i);

      ctx.save();
      if (pulse > 0) {
        ctx.shadowColor = 'rgba(255, 224, 130, 0.9)';
        ctx.shadowBlur = 18 * pulse;
      }
      const sz = baseSize * (1 + pulse * 0.14);
      if (slotImg) {
        ctx.drawImage(slotImg, x - sz / 2, y - sz / 2, sz, sz);
      } else {
        ctx.fillStyle = 'rgba(18, 4, 7, 0.78)';
        ctx.strokeStyle = 'rgba(245, 204, 106, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, sz * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (i < completed.length && !inFlight) {
        const img = loadedImages[CHARM_MAP[completed[i]].assetKey];
        const fs = (baseSize * 0.72) * (1 + pulse * 0.2);
        if (img) ctx.drawImage(img, x - fs / 2, y - fs / 2, fs, fs);
      }
      ctx.restore();
    }
  }

  drawRopesAndBeads(ctx, now) {
    const layout = this.getLayout();

    // Ornate carved lacquer crossbar with brass rivets
    ctx.save();
    if (loadedImages.ui_crossbar_beam) {
      const cbw = 532;
      const cbh = (loadedImages.ui_crossbar_beam.height / loadedImages.ui_crossbar_beam.width) * cbw;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(loadedImages.ui_crossbar_beam, (this.W - cbw) / 2, layout.beamY - cbh / 2, cbw, cbh);
    } else {
      const barGrad = ctx.createLinearGradient(0, layout.beamY - 12, 0, layout.beamY + 12);
      barGrad.addColorStop(0, '#8e2020');
      barGrad.addColorStop(0.5, '#4c0d10');
      barGrad.addColorStop(1, '#260507');
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(22, layout.beamY - 11, this.W - 44, 22, 11);
      ctx.fill();
      ctx.strokeStyle = '#f5cc6a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    this.state.ropes.forEach((rope, rIdx) => {
      const anchorX = this.getRopeX(rIdx, layout);
      const anchorY = layout.beamY;
      const endX = anchorX + Math.sin(rope.swayAngle) * layout.ropeLength + rope.pullX;
      const endY = anchorY + Math.cos(rope.swayAngle) * layout.ropeLength + rope.pullY * 0.45 + (rope.sagY || 0);
      const midX = (anchorX + endX) / 2 + rope.pullX * 0.35;
      const midY = (anchorY + endY) / 2;

      const isSelected = this.selectedRope === rIdx;
      const isHoverTarget = this.dragging && this.dragging.hoverToIdx === rIdx;

      // Warm golden spotlight column behind active/target rope
      if (isHoverTarget || isSelected) {
        ctx.save();
        const spot = ctx.createLinearGradient(0, anchorY, 0, endY + 24);
        spot.addColorStop(0, isHoverTarget ? 'rgba(255, 224, 130, 0.32)' : 'rgba(255, 193, 7, 0.18)');
        spot.addColorStop(1, 'rgba(255, 213, 79, 0.02)');
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.roundRect(anchorX - layout.beadSize * 0.56, anchorY + 10, layout.beadSize * 1.12, layout.ropeLength + 18, 28);
        ctx.fill();
        ctx.restore();
      }

      // Braided crimson-and-gold silk cord
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 3, 5, 0.55)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(anchorX, anchorY + 2); ctx.quadraticCurveTo(midX + 2, midY, endX + 2, endY); ctx.stroke();

      ctx.strokeStyle = rope.lockedByColor ? '#6d1b1b' : '#c62828';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(anchorX, anchorY); ctx.quadraticCurveTo(midX, midY, endX, endY); ctx.stroke();

      // Braided gold dashed thread wrap
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(anchorX, anchorY); ctx.quadraticCurveTo(midX, midY, endX, endY); ctx.stroke();
      ctx.setLineDash([]);

      // 4 subtle golden capacity knot markers along the silk rope!
      for (let s = 0; s < CONFIG.beadsPerRope; s++) {
        const sp = this.getBeadPos(rIdx, s, layout);
        ctx.fillStyle = 'rgba(245, 204, 106, 0.35)';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ornate carved brass top clasp ring
      if (loadedImages.ui_rope_clasp) {
        const cw = 32, ch = 36;
        ctx.save();
        if (rope.restrictedColor) {
          ctx.shadowColor = CHARM_MAP[rope.restrictedColor].glow;
          ctx.shadowBlur = 12;
        } else {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = 6;
        }
        ctx.drawImage(loadedImages.ui_rope_clasp, anchorX - cw / 2, anchorY - ch / 2 + 2, cw, ch);
        ctx.restore();
      } else {
        ctx.fillStyle = rope.restrictedColor ? CHARM_MAP[rope.restrictedColor].color : '#ffd54f';
        ctx.strokeStyle = '#5d3a00';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(anchorX, anchorY, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3b0a0e';
        ctx.beginPath(); ctx.arc(anchorX, anchorY, 4, 0, Math.PI * 2); ctx.fill();
      }

      // Painted Base64 crimson silk tassel swinging with pendulum physics
      ctx.translate(endX, endY);
      ctx.rotate(rope.tasselAngle * 0.65);
      if (loadedImages.prop_tassel) {
        ctx.shadowColor = 'rgba(10, 2, 4, 0.55)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 4;
        ctx.drawImage(loadedImages.prop_tassel, -17, -6, 34, 76);
      } else {
        for (let t = -2; t <= 2; t++) {
          ctx.strokeStyle = t % 2 === 0 ? '#d32f2f' : '#ff5252';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(t * 1.6, 5);
          ctx.lineTo(t * 3.4, 28 + (2 - Math.abs(t)) * 3);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffd54f';
        ctx.strokeStyle = '#7c4d00';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 2, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();

      // Ghost preview silhouette on hovered valid target rope!
      if (isHoverTarget && this.dragging) {
        const free = CONFIG.beadsPerRope - rope.beads.length;
        const previewCount = Math.min(this.dragging.cluster.count, free);
        ctx.save();
        ctx.globalAlpha = 0.36 + 0.14 * Math.sin(now * 0.012);
        for (let k = 0; k < previewCount; k++) {
          const gp = this.getBeadPos(rIdx, rope.beads.length + k, layout);
          this.drawCharmSprite(ctx, this.dragging.cluster.color, gp.x, gp.y, layout.beadSize * 0.94);
        }
        ctx.restore();
      }

      // Locked red-silk seal badge
      if (rope.lockedByColor) {
        const c = CHARM_MAP[rope.lockedByColor];
        const sealY = anchorY + 185;
        ctx.save();
        ctx.fillStyle = 'rgba(42, 8, 12, 0.92)';
        ctx.strokeStyle = c.glow;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(anchorX - 32, sealY - 32, 64, 64, 16); ctx.fill(); ctx.stroke();
        const lockImg = loadedImages[c.assetKey];
        if (lockImg) { ctx.globalAlpha = 0.72; ctx.drawImage(lockImg, anchorX - 22, sealY - 22, 44, 44); }
        ctx.globalAlpha = 1;
        if (loadedImages.prop_lock_seal) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
          ctx.shadowBlur = 8;
          ctx.drawImage(loadedImages.prop_lock_seal, anchorX - 24, sealY - 2, 48, 36);
        } else {
          ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(anchorX, sealY + 4, 7, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = '#f9a825';
          ctx.beginPath(); ctx.roundRect(anchorX - 10, sealY + 4, 20, 14, 3); ctx.fill();
        }
        ctx.restore();
        return;
      }

      // Draw beads with per-bead squash/stretch & 3D flip reveal!
      const movable = getMovableCluster(rope);
      rope.beads.forEach((bead, bIdx) => {
        if (bead.inFlight) return;
        if (this.dragging && this.dragging.moved && this.dragging.fromIdx === rIdx && bIdx >= this.dragging.cluster.startIndex) return;

        const pos = this.getBeadPos(rIdx, bIdx, layout);
        let drawY = pos.y;
        let sx = bead.scaleX;
        let sy = bead.scaleY;

        if (isSelected && movable && bIdx >= movable.startIndex) {
          drawY += 12 + Math.sin(now * 0.012) * 3.5;
          sx *= 1.08;
          sy *= 1.08;
        }

        // 3D horizontal flip animation when ? mystery bead uncovers
        let spriteKey = bead.hidden ? 'mystery' : bead.color;
        if (bead.flipT < 1) {
          const flipScaleX = Math.abs(Math.cos(bead.flipT * Math.PI));
          sx *= Math.max(0.08, flipScaleX);
          if (bead.flipT < 0.5) spriteKey = 'mystery';
        }

        this.drawCharmSprite(ctx, spriteKey, pos.x, drawY, layout.beadSize, sx, sy, rope.swayAngle * 0.35);
      });
    });
  }

  drawCharmSprite(ctx, colorOrMystery, x, y, size, sx = 1, sy = 1, rot = 0) {
    const key = colorOrMystery === 'mystery' ? 'charm_mystery' : CHARM_MAP[colorOrMystery].assetKey;
    const img = loadedImages[key];
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.shadowColor = 'rgba(14, 3, 6, 0.62)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    if (img) ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  drawFlyingBeads(ctx, now) {
    const layout = this.getLayout();
    for (const f of this.flyingBeads) {
      if (now < f.startTime) {
        this.drawCharmSprite(ctx, f.color, f.startPos.x, f.startPos.y, layout.beadSize);
        continue;
      }
      const t = Math.min(1, (now - f.startTime) / f.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const ctrlX = (f.startPos.x + f.endPos.x) / 2;
      const ctrlY = Math.min(f.startPos.y, f.endPos.y) - 105;
      const inv = 1 - ease;
      const x = inv * inv * f.startPos.x + 2 * inv * ease * ctrlX + ease * ease * f.endPos.x;
      const y = inv * inv * f.startPos.y + 2 * inv * ease * ctrlY + ease * ease * f.endPos.y;

      // Glowing golden ribbon arc trail
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.52)';
      ctx.lineWidth = 4.5 * (1 - t * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.startPos.x, f.startPos.y); ctx.quadraticCurveTo(ctrlX, ctrlY, x, y); ctx.stroke();
      ctx.restore();

      const stretch = 1 + Math.sin(t * Math.PI) * 0.18;
      this.drawCharmSprite(ctx, f.color, x, y, layout.beadSize, stretch, 1 / Math.sqrt(stretch), f.dir * Math.sin(t * Math.PI) * 0.22);
    }
  }

  // 3-Phase AAA Bouquet Animation: 4 beads zip tight -> golden glow -> launch into top medallion
  drawZippingBouquets(ctx, now) {
    const layout = this.getLayout();
    for (const z of this.zippingBouquets) {
      const elapsed = now - z.startTime;
      if (elapsed < z.tightenDur) {
        // Phase 1: Zip tightly together toward center
        const t = elapsed / z.tightenDur;
        const ease = t * t * (3 - 2 * t);
        for (const p of z.beadStartPositions) {
          const x = p.x + (z.centerPos.x - p.x) * ease;
          const y = p.y + (z.centerPos.y - p.y) * ease;
          this.drawCharmSprite(ctx, z.color, x, y, layout.beadSize * (1 + ease * 0.12));
        }
      } else {
        // Phase 3: Launch glowing bouquet cluster up to exact medallion slot
        const t = Math.min(1, (elapsed - z.tightenDur) / z.launchDur);
        const ease = 1 - Math.pow(1 - t, 3);
        const x = z.centerPos.x + (z.rackPos.x - z.centerPos.x) * ease;
        const y = z.centerPos.y + (z.rackPos.y - z.centerPos.y) * ease - Math.sin(t * Math.PI) * 65;
        const size = (layout.beadSize * 1.18) * (1 - t * 0.56);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 224, 130, 0.35)';
        ctx.beginPath(); ctx.arc(x, y, size * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        this.drawCharmSprite(ctx, z.color, x, y, size, 1, 1, t * Math.PI * 2);
      }
    }
  }

  drawDragPreview(ctx) {
    if (!this.dragging || !this.dragging.moved) return;
    const layout = this.getLayout();
    const { cluster, curX, curY, hoverToIdx, tilt } = this.dragging;

    if (hoverToIdx !== -1) {
      const targetPos = this.getBeadPos(hoverToIdx, this.state.ropes[hoverToIdx].beads.length, layout);
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#ffe8a3';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(curX, curY); ctx.lineTo(targetPos.x, targetPos.y); ctx.stroke();
      ctx.restore();
    }

    for (let k = 0; k < cluster.count; k++) {
      this.drawCharmSprite(ctx, cluster.color, curX, curY - k * 36, layout.beadSize * 1.08, 1.04, 0.96, tilt);
    }
  }

  drawHintArc(ctx, now) {
    if (!this.hintArc) return;
    const layout = this.getLayout();
    const p1 = this.getBeadPos(this.hintArc.from, Math.max(0, this.state.ropes[this.hintArc.from].beads.length - 1), layout);
    const p2 = this.getBeadPos(this.hintArc.to, this.state.ropes[this.hintArc.to].beads.length, layout);
    const ctrlX = (p1.x + p2.x) / 2, ctrlY = Math.min(p1.y, p2.y) - 105;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 130, ${0.55 + 0.45 * Math.sin(now * 0.01)})`;
    ctx.lineWidth = 5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -(now * 0.06);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(ctrlX, ctrlY, p2.x, p2.y); ctx.stroke();
    ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => { new HuachuanGame().init(); });
