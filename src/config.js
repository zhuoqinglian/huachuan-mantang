// Data-driven Game Design Studio tuning configuration for 《花串满堂》

export const CONFIG = {
  // Core gameplay rules
  beadsPerRope: 4,
  maxRopes: 8,
  emptyRopesNormal: 2,
  emptyRopesHard: 1,

  // Tactile zipper-sort feel
  zipBeadDelayMs: 45,
  zipFlightDurationMs: 260,
  collectFlightDurationMs: 440,
  hitBoxExpandPx: 18,

  // Rope spring physics (taut silk cord: high damping, tiny micro-sway, vertical weight bounce)
  ropeSpringStiffness: 240,
  ropeSpringDamping: 22,
  ropeMaxAngle: 0.055,
  ropeImpulseOnSnap: 0.55,
  ropeImpulseOnCollect: 0.9,

  // PixelFX game-feel timings
  hitStopCollectMs: 65,
  hitStopRevealMs: 30,
  shakeCollectAmp: 7.5,
  shakeSnapAmp: 2.2,
  comboWindowMs: 4500,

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

// 5-stage progressive difficulty wave (3爽 + 1难 + 1极难)
export function getLevelSpec(levelNum) {
  const wavePos = ((levelNum - 1) % 5) + 1; // 1..5
  const isHard = wavePos === 4;
  const isSuperHard = wavePos === 5;

  if (levelNum === 1) {
    return {
      level: 1,
      stageName: '初入花肆',
      badge: '新手教学',
      colorCount: 3,
      setsPerColor: 1,
      emptyRopes: 2,
      mysteryRatio: 0,
      lockedRopes: 0,
      restrictedRopes: 0,
      shuffleSteps: 14,
    };
  }
  if (levelNum === 2) {
    return {
      level: 2,
      stageName: '初入花肆',
      badge: '顺滑拉链',
      colorCount: 4,
      setsPerColor: 1,
      emptyRopes: 2,
      mysteryRatio: 0,
      lockedRopes: 0,
      restrictedRopes: 0,
      shuffleSteps: 22,
    };
  }

  const colorCount = Math.min(6, 4 + Math.floor((levelNum - 1) / 3));
  const emptyRopes = isSuperHard ? CONFIG.emptyRopesHard : CONFIG.emptyRopesNormal;
  const mysteryRatio =
    levelNum < 3
      ? 0
      : isSuperHard
      ? 0.45
      : isHard
      ? 0.35
      : Math.min(0.28, 0.14 + levelNum * 0.02);
  const lockedRopes = levelNum >= 4 ? (isSuperHard ? 1 : isHard ? 1 : 0) : 0;
  const restrictedRopes = levelNum >= 6 && (isHard || isSuperHard) ? 1 : 0;

  let stageName = '盲盒揭色';
  if (levelNum >= 6) stageName = '专属花架';
  else if (levelNum >= 4) stageName = '红绳封印';

  return {
    level: levelNum,
    stageName,
    badge: isSuperHard ? '极难大关' : isHard ? '进阶挑战' : '顺滑畅玩',
    isSuperHard,
    colorCount,
    setsPerColor: 1,
    emptyRopes,
    mysteryRatio,
    lockedRopes,
    restrictedRopes,
    shuffleSteps: 22 + levelNum * 4,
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
