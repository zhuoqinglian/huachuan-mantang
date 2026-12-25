// Reverse-Shuffle Solvable Level Generator & Deadlock Detector for 《花串满堂》

import { CONFIG, CHARMS, getLevelSpec } from './config.js';

function createSeededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateLevel(levelNum) {
  const spec = getLevelSpec(levelNum);
  const rng = createSeededRng(levelNum * 7919 + 2026);
  const cap = CONFIG.beadsPerRope;
  const pool = CHARMS.slice(0, spec.colorCount).map((c) => c.id);
  const totalOrders = pool.length * spec.setsPerColor;

  const ropes = [];
  for (let r = 0; r < totalOrders; r++) {
    ropes.push({ beads: [], lockedByColor: null, restrictedColor: null, swayAngle: 0, swayVel: 0 });
  }
  for (let e = 0; e < spec.emptyRopes; e++) {
    ropes.push({ beads: [], lockedByColor: null, restrictedColor: null, swayAngle: 0, swayVel: 0 });
  }

  const bag = [];
  for (const colorId of pool) {
    for (let k = 0; k < cap * spec.setsPerColor; k++) bag.push(colorId);
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    let idx = 0, hasSolvedRope = false;
    for (let r = 0; r < totalOrders; r++) {
      ropes[r].beads = [];
      for (let k = 0; k < cap; k++) ropes[r].beads.push({ color: bag[idx++], hidden: false });
      if (ropes[r].beads.every((b) => b.color === ropes[r].beads[0].color)) hasSolvedRope = true;
    }
    if (!hasSolvedRope) break;
  }

  if (spec.mysteryRatio > 0) {
    for (let r = 0; r < totalOrders; r++) {
      const bArr = ropes[r].beads;
      for (let k = 0; k < bArr.length - 1; k++) {
        if (rng() < spec.mysteryRatio) bArr[k].hidden = true;
      }
    }
  }

  if (spec.lockedRopes > 0 && spec.emptyRopes >= 2) {
    ropes[ropes.length - 1].lockedByColor = pool[Math.floor(rng() * pool.length)];
  }
  if (spec.restrictedRopes > 0 && spec.emptyRopes >= 2 && !ropes[totalOrders].lockedByColor) {
    ropes[totalOrders].restrictedColor = pool[Math.floor(rng() * pool.length)];
  }

  return { spec, totalOrders, completedOrders: [], ropes };
}

export function getMovableCluster(rope) {
  if (!rope || rope.lockedByColor || rope.beads.length === 0) return null;
  const topIdx = rope.beads.length - 1;
  const tipColor = rope.beads[topIdx].color;
  let count = 1;
  for (let i = topIdx - 1; i >= 0; i--) {
    if (rope.beads[i].hidden) break;
    if (rope.beads[i].color === tipColor) count++;
    else break;
  }
  return { color: tipColor, count, startIndex: topIdx - count + 1 };
}

export function canMove(ropes, fromIdx, toIdx) {
  if (fromIdx === toIdx) return { ok: false, moveCount: 0 };
  const src = ropes[fromIdx], dst = ropes[toIdx];
  if (!src || !dst || src.lockedByColor || dst.lockedByColor) return { ok: false, moveCount: 0 };
  const cluster = getMovableCluster(src);
  if (!cluster) return { ok: false, moveCount: 0 };
  const freeSpace = CONFIG.beadsPerRope - dst.beads.length;
  if (freeSpace <= 0) return { ok: false, moveCount: 0 };
  if (dst.restrictedColor && dst.restrictedColor !== cluster.color) return { ok: false, moveCount: 0 };
  if (dst.beads.length > 0 && dst.beads[dst.beads.length - 1].color !== cluster.color) return { ok: false, moveCount: 0 };
  const moveCount = Math.min(cluster.count, freeSpace);
  return { ok: true, moveCount, color: cluster.color, isPointless: dst.beads.length === 0 && cluster.count === src.beads.length };
}

export function findBestMove(ropes) {
  let best = null, bestScore = -999;
  for (let i = 0; i < ropes.length; i++) {
    const cluster = getMovableCluster(ropes[i]);
    if (!cluster) continue;
    for (let j = 0; j < ropes.length; j++) {
      const check = canMove(ropes, i, j);
      if (!check.ok || check.isPointless) continue;
      const dst = ropes[j];
      let score = 0;
      if (dst.beads.length > 0 && dst.beads.length + check.moveCount === CONFIG.beadsPerRope && dst.beads.every((b) => b.color === cluster.color)) score += 100;
      score += dst.beads.length > 0 ? 35 + check.moveCount * 8 : 10;
      if (cluster.startIndex > 0 && ropes[i].beads[cluster.startIndex - 1].hidden) score += 22;
      if (check.moveCount === ropes[i].beads.length) score += 18;
      if (score > bestScore) { bestScore = score; best = { from: i, to: j, moveCount: check.moveCount, color: cluster.color }; }
    }
  }
  return best;
}

export function isRopeComplete(rope) {
  if (!rope || rope.beads.length !== CONFIG.beadsPerRope) return false;
  const c = rope.beads[0].color;
  return rope.beads.every((b) => !b.hidden && b.color === c);
}
