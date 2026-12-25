// 《花串满堂》20-Asset Base64 Data URI Bank
// Zero-dependency Base64 encoded assets out of the box; run `python3 tools/pack_assets.py`
// to hot-swap ArtCraft desktop WebP cutouts into WebP Base64 Data URIs.

function toBase64Svg(svg) {
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg.trim())));
}

function makeEnamelFlower(outer, mid, inner, petals = 8) {
  let p = '';
  for (let i = 0; i < petals; i++) {
    const a = (i * 360) / petals;
    p += `<ellipse cx="64" cy="28" rx="15" ry="25" fill="${outer}" stroke="#f5cc6a" stroke-width="2.2" transform="rotate(${a} 64 64)"/>`;
    p += `<ellipse cx="64" cy="36" rx="9" ry="16" fill="${mid}" opacity="0.85" transform="rotate(${a + 180 / petals} 64 64)"/>`;
  }
  return toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="g" cx="35%" cy="30%"><stop offset="0%" stop-color="#fff8dc"/><stop offset="50%" stop-color="${inner}"/><stop offset="100%" stop-color="${outer}"/></radialGradient></defs>
      ${p}
      <circle cx="64" cy="64" r="19" fill="url(#g)" stroke="#ffe8a3" stroke-width="3"/>
      <circle cx="58" cy="57" r="5" fill="#fff" opacity="0.55"/>
    </svg>
  `);
}

export const ASSETS = {
  bg_courtyard: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b0916"/><stop offset="45%" stop-color="#3c1522"/><stop offset="100%" stop-color="#1a060b"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stop-color="#ffb74d" stop-opacity="0.32"/><stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="540" height="960" fill="url(#sky)"/>
      <rect width="540" height="960" fill="url(#glow)"/>
      <circle cx="110" cy="220" r="24" fill="#ff9800" opacity="0.25"/>
      <circle cx="430" cy="250" r="30" fill="#ff7043" opacity="0.22"/>
      <path d="M0 780 Q270 730 540 780 L540 960 L0 960 Z" fill="#21090e"/>
    </svg>
  `),
  ui_pavilion_beam: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 246">
      <defs>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffd54f"/><stop offset="45%" stop-color="#c68419"/><stop offset="100%" stop-color="#6b1518"/>
        </linearGradient>
      </defs>
      <path d="M12 68 Q270 6 528 68 L484 114 L56 114 Z" fill="url(#roof)" stroke="#ffe082" stroke-width="4"/>
      <rect x="64" y="128" width="412" height="96" rx="18" fill="#320b18" stroke="#f5cc6a" stroke-width="5"/>
      <rect x="74" y="138" width="392" height="76" rx="12" fill="#250712" stroke="#b88224" stroke-width="2"/>
    </svg>
  `),
  ui_order_slot: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <circle cx="64" cy="64" r="58" fill="#b71c1c" stroke="#ffd54f" stroke-width="6"/>
      <circle cx="64" cy="64" r="46" fill="#2b0714" stroke="#f5cc6a" stroke-width="3"/>
      <path d="M64 42 C72 54 78 58 78 68 C78 76 72 82 64 82 C56 82 50 76 50 68 C50 58 56 54 64 42 Z" fill="none" stroke="rgba(245,204,106,0.45)" stroke-width="2.5"/>
    </svg>
  `),
  ui_crossbar_beam: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 94">
      <defs>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a62222"/><stop offset="50%" stop-color="#630f12"/><stop offset="100%" stop-color="#350709"/>
        </linearGradient>
      </defs>
      <rect x="34" y="22" width="472" height="50" rx="12" fill="url(#beam)" stroke="#f5cc6a" stroke-width="5"/>
      <circle cx="28" cy="47" r="22" fill="#d49b35" stroke="#ffe8a3" stroke-width="3"/>
      <circle cx="512" cy="47" r="22" fill="#d49b35" stroke="#ffe8a3" stroke-width="3"/>
    </svg>
  `),
  ui_rope_clasp: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 96">
      <circle cx="42" cy="54" r="30" fill="none" stroke="#c89436" stroke-width="11"/>
      <circle cx="42" cy="54" r="30" fill="none" stroke="#ffe082" stroke-width="2.5"/>
      <circle cx="42" cy="18" r="10" fill="#c62828" stroke="#ffd54f" stroke-width="3"/>
    </svg>
  `),
  ui_victory_crest: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 229">
      <path d="M58 118 Q250 82 442 118 L412 178 Q250 146 88 178 Z" fill="#b71c1c" stroke="#f5cc6a" stroke-width="6"/>
      <circle cx="250" cy="64" r="44" fill="#d49b35" stroke="#ffe8a3" stroke-width="5"/>
      <circle cx="250" cy="64" r="22" fill="#c62828" stroke="#ffd54f" stroke-width="3"/>
    </svg>
  `),
  ui_fortune_scroll: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 469 260">
      <rect x="36" y="34" width="397" height="192" rx="8" fill="#8e1515" stroke="#f5cc6a" stroke-width="5"/>
      <rect x="52" y="50" width="365" height="160" rx="4" fill="#f5e6c4" stroke="#c89436" stroke-width="3"/>
      <rect x="14" y="20" width="24" height="220" rx="10" fill="#5c0d10" stroke="#f5cc6a" stroke-width="4"/>
      <rect x="431" y="20" width="24" height="220" rx="10" fill="#5c0d10" stroke="#f5cc6a" stroke-width="4"/>
    </svg>
  `),
  charm_peony: makeEnamelFlower('#c62828', '#ff5252', '#ffd54f', 10),
  charm_sunflower: makeEnamelFlower('#f9a825', '#ffeb3b', '#8d4e00', 12),
  charm_hydrangea: makeEnamelFlower('#1565c0', '#64b5f6', '#e3f2fd', 8),
  charm_lotus: makeEnamelFlower('#2e7d32', '#66bb6a', '#fff59d', 8),
  charm_orchid: makeEnamelFlower('#7b1fa2', '#ce93d8', '#fce4ec', 6),
  charm_persimmon: makeEnamelFlower('#e65100', '#ff9800', '#ffe082', 8),
  charm_mystery: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="m" cx="35%" cy="30%"><stop offset="0%" stop-color="#7e57c2"/><stop offset="100%" stop-color="#28104a"/></radialGradient></defs>
      <circle cx="64" cy="64" r="52" fill="url(#m)" stroke="#f5cc6a" stroke-width="5"/>
      <circle cx="64" cy="64" r="42" fill="none" stroke="#ffe082" stroke-width="1.5" stroke-dasharray="6 5"/>
      <text x="64" y="82" text-anchor="middle" font-size="56" font-weight="900" fill="#ffe8a3" font-family="serif">?</text>
    </svg>
  `),
  icon_hint: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs><radialGradient id="l" cx="50%" cy="50%"><stop offset="0%" stop-color="#fff9c4"/><stop offset="65%" stop-color="#ffb300"/><stop offset="100%" stop-color="#b71c1c"/></radialGradient></defs>
      <path d="M64 12 V26 M36 32 L64 20 L92 32 L84 86 H44 Z" fill="url(#l)" stroke="#ffe082" stroke-width="4" stroke-linejoin="round"/>
      <path d="M64 86 V114 M54 102 H74" stroke="#f5cc6a" stroke-width="5" stroke-linecap="round"/>
    </svg>
  `),
  icon_undo: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <path d="M52 24 L20 52 L52 78 V60 C78 60 92 70 92 86 C92 96 82 104 68 104 H42" fill="none" stroke="#ffe082" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M52 24 L20 52 L52 78 V60 C78 60 92 70 92 86 C92 96 82 104 68 104 H42" fill="none" stroke="#2e7d32" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `),
  icon_rope: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <circle cx="64" cy="64" r="38" fill="none" stroke="#f5cc6a" stroke-width="10"/>
      <path d="M32 64 C32 32 96 32 96 64 C96 96 32 96 32 64 Z" fill="none" stroke="#c62828" stroke-width="11"/>
      <path d="M64 24 V104 M24 64 H104" stroke="#e53935" stroke-width="9" stroke-linecap="round"/>
      <circle cx="64" cy="64" r="10" fill="#ffe082"/>
    </svg>
  `),
  icon_reveal: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <circle cx="64" cy="56" r="38" fill="#1a237e" stroke="#f5cc6a" stroke-width="6"/>
      <path d="M32 56 Q64 28 96 56 Q64 84 32 56 Z" fill="#e1f5fe" stroke="#ffe082" stroke-width="3"/>
      <circle cx="64" cy="56" r="12" fill="#1976d2"/><circle cx="68" cy="52" r="4" fill="#fff"/>
      <path d="M64 94 V118" stroke="#f5cc6a" stroke-width="9" stroke-linecap="round"/>
    </svg>
  `),
  prop_tassel: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 160">
      <path d="M40 4 V28" stroke="#d32f2f" stroke-width="6" stroke-linecap="round"/>
      <polygon points="40,22 56,38 40,54 24,38" fill="#f5cc6a" stroke="#7c4d00" stroke-width="3"/>
      <path d="M28 50 L18 152 M34 52 L29 156 M40 52 V158 M46 52 L51 156 M52 50 L62 152" stroke="#c62828" stroke-width="6" stroke-linecap="round"/>
      <path d="M36 52 L32 146 M44 52 L48 146" stroke="#ff5252" stroke-width="2.5" stroke-linecap="round"/>
    </svg>
  `),
  prop_lock_seal: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 96">
      <path d="M32 42 V28 C32 14 96 14 96 28 V42" fill="none" stroke="#ffd54f" stroke-width="10" stroke-linecap="round"/>
      <rect x="18" y="38" width="92" height="48" rx="14" fill="#b71c1c" stroke="#f5cc6a" stroke-width="5"/>
      <path d="M36 62 Q50 48 64 62 T92 62" fill="none" stroke="#ffe082" stroke-width="4" stroke-linecap="round"/>
    </svg>
  `),
};

export const loadedImages = {};

export function preloadAssets() {
  const entries = Object.entries(ASSETS);
  return Promise.all(
    entries.map(([key, src]) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { loadedImages[key] = img; resolve(); };
        img.onerror = () => resolve();
        img.src = src;
      })
    )
  );
}
