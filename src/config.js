// Data-driven Game Design Studio tuning configuration for 《花串满堂》

export const CONFIG = {
  // Core gameplay rules (Dual-Row Rack supports 8..14 ropes!)
  beadsPerRope: 4,
  maxRopes: 14,
  emptyRopesNormal: 2,
  emptyRopesHard: 2,

  // Tactile zipper-sort feel (snappy magnetic timing)
  zipBeadDelayMs: 28,
  zipFlightDurationMs: 175,
  collectFlightDurationMs: 360,
  hitBoxExpandPx: 24,

  // Rope spring physics (taut silk cord: high damping, crisp micro-sway, vertical weight bounce)
  ropeSpringStiffness: 260,
  ropeSpringDamping: 23,
  ropeMaxAngle: 0.05,
  ropeImpulseOnSnap: 0.48,
  ropeImpulseOnCollect: 0.85,

  // PixelFX game-feel timings
  hitStopCollectMs: 55,
  hitStopRevealMs: 26,
  shakeCollectAmp: 7.0,
  shakeSnapAmp: 2.0,
  comboWindowMs: 4800,

  // Booster initial stock (IAA-ready refillable)
  initialBoosters: {
    hint: 3,
    undo: 5,
    extraRope: 2,
    revealShuffle: 2,
  },
};

export const CHARMS = [
  {
    id: 'peony',
    name: '富贵牡丹',
    assetKey: 'charm_peony',
    color: '#E53935',
    glow: '#FF8A80',
    palette: ['#5C0B0B', '#B71C1C', '#E53935', '#FF8A80', '#FFF3E0'],
  },
  {
    id: 'sunflower',
    name: '向阳金葵',
    assetKey: 'charm_sunflower',
    color: '#F9A825',
    glow: '#FFE57F',
    palette: ['#5D3A00', '#C67C00', '#F9A825', '#FFE57F', '#FFFDE7'],
  },
  {
    id: 'hydrangea',
    name: '青花绣球',
    assetKey: 'charm_hydrangea',
    color: '#1E88E5',
    glow: '#80D8FF',
    palette: ['#0B2545', '#1565C0', '#1E88E5', '#80D8FF', '#E1F5FE'],
  },
  {
    id: 'lotus',
    name: '翡翠碧莲',
    assetKey: 'charm_lotus',
    color: '#2E9D68',
    glow: '#69F0AE',
    palette: ['#0A3622', '#1B6B46', '#2E9D68', '#69F0AE', '#E8F5E9'],
  },
  {
    id: 'orchid',
    name: '紫气幽兰',
    assetKey: 'charm_orchid',
    color: '#8E44AD',
    glow: '#EA80FC',
    palette: ['#2C0E3B', '#6A1B9A', '#8E44AD', '#EA80FC', '#F3E5F5'],
  },
  {
    id: 'persimmon',
    name: '事事如意',
    assetKey: 'charm_persimmon',
    color: '#F4511E',
    glow: '#FFAB91',
    palette: ['#5A1A06', '#BF360C', '#F4511E', '#FFAB91', '#FBE9E7'],
  },
];

export const CHARM_MAP = Object.fromEntries(CHARMS.map((c) => [c.id, c]));

// 5-stage progressive difficulty wave with rich dual-row 8..12 rope boards for longer, deeper play sessions
export function getLevelSpec(levelNum) {
  const wavePos = ((levelNum - 1) % 5) + 1; // 1..5
  const isHard = wavePos === 4;
  const isSuperHard = wavePos === 5;

  if (levelNum === 1) {
    return {
      level: 1,
      stageName: '初入花肆',
      badge: '双排启程',
      colorCount: 5,
      filledRopes: 6, // 6 bouquets + 2 empty = 8 ropes (2x4)
      emptyRopes: 2,
      mysteryRatio: 0,
      lockedRopes: 0,
      restrictedRopes: 0,
    };
  }
  if (levelNum === 2) {
    return {
      level: 2,
      stageName: '初入花肆',
      badge: '丝滑拉链',
      colorCount: 5,
      filledRopes: 8, // 8 bouquets + 2 empty = 10 ropes (2x5)
      emptyRopes: 2,
      mysteryRatio: 0,
      lockedRopes: 0,
      restrictedRopes: 0,
    };
  }
  if (levelNum === 3) {
    return {
      level: 3,
      stageName: '盲盒揭色',
      badge: '惊喜连串',
      colorCount: 6,
      filledRopes: 8, // 8 bouquets + 2 empty = 10 ropes (2x5)
      emptyRopes: 2,
      mysteryRatio: 0.18,
      lockedRopes: 0,
      restrictedRopes: 0,
    };
  }

  const colorCount = 6;
  const filledRopes = levelNum >= 4 ? 10 : 8; // 10 bouquets + 2 empty = 12 ropes (2x6)
  const emptyRopes = 2;
  const mysteryRatio = isSuperHard
    ? 0.38
    : isHard
    ? 0.28
    : Math.min(0.24, 0.14 + levelNum * 0.015);
  const lockedRopes = isHard || isSuperHard ? 1 : 0;
  const restrictedRopes = levelNum >= 5 && isSuperHard ? 1 : 0;

  let stageName = '满堂花架';
  if (isSuperHard) stageName = '御苑盛会';
  else if (lockedRopes > 0) stageName = '红绳封印';
  else if (levelNum >= 6) stageName = '繁花锦簇';

  return {
    level: levelNum,
    stageName,
    badge: isSuperHard ? '极难大关' : isHard ? '进阶挑战' : '十串畅玩',
    isSuperHard,
    colorCount,
    filledRopes,
    emptyRopes,
    mysteryRatio,
    lockedRopes,
    restrictedRopes,
  };
}

export const FORTUNE_SLIPS = [
  { title: '上上签 · 花开富贵', verse: '一串牡丹满堂春，财源滚滚自登门。' },
  { title: '大吉签 · 事事如意', verse: '红绳系得同心结，万事顺遂无烦忧。' },
  { title: '鸿运签 · 紫气东来', verse: '兰香绕梁逢贵人，所行皆是坦途景。' },
  { title: '锦鲤签 · 步步生莲', verse: '碧莲出水清风至，好运连连不绝期。' },
  { title: '如意签 · 向阳而生', verse: '金葵映日照前程，所愿皆成喜盈门。' },
  { title: '满堂签 · 青花雅韵', verse: '绣球成串添吉庆，岁岁常安福满堂。' },
];
