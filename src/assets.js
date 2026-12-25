// 《花串满堂》Base64 Asset Registry (24 Imperial Cloisonné Assets)
// Includes zero-dependency SVG Base64 defaults for immediate GitHub Pages/local playback;
// run `python3 tools/pack_assets.py` to hot-swap ArtCraft high-res WebP Base64 cutouts.

function toBase64Svg(svg) {
  const bytes = new TextEncoder().encode(svg.trim());
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}

function makeFlowerSvg(c1, c2, core, petals = 8) {
  let petalPaths = '';
  for (let i = 0; i < petals; i++) {
    const a = (i * 360) / petals;
    petalPaths += `<ellipse cx="64" cy="30" rx="16" ry="25" fill="url(#pg)" stroke="#f5cc6a" stroke-width="2.2" transform="rotate(${a} 64 64)"/>`;
  }
  return toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs>
        <radialGradient id="pg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </radialGradient>
        <radialGradient id="cg" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#fff8d6"/>
          <stop offset="60%" stop-color="${core}"/>
          <stop offset="100%" stop-color="#9e6200"/>
        </radialGradient>
      </defs>
      <circle cx="64" cy="64" r="54" fill="rgba(255,215,120,0.12)"/>
      ${petalPaths}
      <circle cx="64" cy="64" r="17" fill="url(#cg)" stroke="#ffe8a3" stroke-width="2.5"/>
    </svg>
  `);
}

export const ASSETS = {
  bg_courtyard: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#220810"/>
          <stop offset="50%" stop-color="#3c1118"/>
          <stop offset="100%" stop-color="#170408"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stop-color="rgba(255,190,90,0.28)"/>
          <stop offset="100%" stop-color="rgba(255,190,90,0)"/>
        </radialGradient>
      </defs>
      <rect width="540" height="960" fill="url(#sky)"/>
      <rect width="540" height="960" fill="url(#glow)"/>
      <circle cx="95" cy="180" r="24" fill="#ff7043" opacity="0.35"/>
      <circle cx="445" cy="210" r="28" fill="#ffb300" opacity="0.3"/>
    </svg>
  `),
  charm_peony: makeFlowerSvg('#ff5252', '#9b0000', '#ffd54f', 8),
  charm_sunflower: makeFlowerSvg('#ffe082', '#e65100', '#6d3b00', 10),
  charm_hydrangea: makeFlowerSvg('#80d8ff', '#1565c0', '#ffe082', 8),
  charm_lotus: makeFlowerSvg('#69f0ae', '#00695c', '#ffd54f', 8),
  charm_orchid: makeFlowerSvg('#ea80fc', '#6a1b9a', '#ffe082', 6),
  charm_persimmon: makeFlowerSvg('#ffab40', '#bf360c', '#fff176', 6),
  charm_mystery: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs>
        <radialGradient id="mg" cx="40%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#4e1828"/>
          <stop offset="100%" stop-color="#1c060d"/>
        </radialGradient>
      </defs>
      <circle cx="64" cy="64" r="52" fill="url(#mg)" stroke="#f5cc6a" stroke-width="5"/>
      <circle cx="64" cy="64" r="42" fill="none" stroke="#ffe8a3" stroke-width="1.5" stroke-dasharray="6 5"/>
      <text x="64" y="83" text-anchor="middle" font-size="56" font-weight="900" fill="#ffe082" font-family="serif">?</text>
    </svg>
  `),
  ui_pavilion_beam: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 240">
      <defs>
        <linearGradient id="rf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a51c1c"/>
          <stop offset="100%" stop-color="#4e0a0e"/>
        </linearGradient>
      </defs>
      <path d="M16 112 Q270 18 524 112 L495 142 L45 142 Z" fill="url(#rf)" stroke="#f5cc6a" stroke-width="4"/>
      <rect x="64" y="138" width="412" height="84" rx="18" fill="#2b060a" stroke="#f5cc6a" stroke-width="3.5"/>
    </svg>
  `),
  icon_hint: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="34" fill="#ffca28" stroke="#fff3c4" stroke-width="3"/>
      <text x="48" y="61" text-anchor="middle" font-size="38" font-weight="900" fill="#5d1014">计</text>
    </svg>
  `),
  icon_undo: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="34" fill="#26a69a" stroke="#ffe8a3" stroke-width="3"/>
      <path d="M62 58 A18 18 0 1 0 36 38 L28 38 L40 26 L40 34" fill="none" stroke="#fff8e1" stroke-width="6" stroke-linecap="round"/>
    </svg>
  `),
  icon_rope: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="34" fill="#c62828" stroke="#f5cc6a" stroke-width="3"/>
      <path d="M48 24 V72 M24 48 H72" stroke="#ffe082" stroke-width="8" stroke-linecap="round"/>
    </svg>
  `),
  icon_reveal: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="34" fill="#6a1b9a" stroke="#ffe082" stroke-width="3"/>
      <ellipse cx="48" cy="48" rx="22" ry="13" fill="none" stroke="#fff3c4" stroke-width="4.5"/>
      <circle cx="48" cy="48" r="7" fill="#ffd54f"/>
    </svg>
  `),
  prop_tassel: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 140">
      <circle cx="32" cy="18" r="10" fill="#ffd54f" stroke="#8d5500" stroke-width="2.5"/>
      <path d="M22 30 L42 30 L48 128 L38 122 L32 132 L26 122 L16 128 Z" fill="#c62828" stroke="#f5cc6a" stroke-width="2"/>
    </svg>
  `),
  prop_lock_seal: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72">
      <path d="M28 30 V18 A20 20 0 0 1 68 18 V30" fill="none" stroke="#ffd54f" stroke-width="6"/>
      <rect x="16" y="28" width="64" height="36" rx="8" fill="#8e1515" stroke="#f5cc6a" stroke-width="3"/>
      <circle cx="48" cy="46" r="6" fill="#ffe082"/>
    </svg>
  `),
  ui_order_slot: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="42" fill="#210509" stroke="#f5cc6a" stroke-width="4.5"/>
      <circle cx="48" cy="48" r="33" fill="none" stroke="rgba(255,224,130,0.45)" stroke-width="2" stroke-dasharray="5 4"/>
    </svg>
  `),
  ui_rope_clasp: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72">
      <circle cx="32" cy="28" r="16" fill="#ffd54f" stroke="#7c4d00" stroke-width="3.5"/>
      <circle cx="32" cy="28" r="7" fill="#3b0a0e"/>
      <rect x="26" y="42" width="12" height="18" rx="4" fill="#f5cc6a" stroke="#7c4d00" stroke-width="2"/>
    </svg>
  `),
  ui_crossbar_beam: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 56">
      <rect x="14" y="12" width="512" height="32" rx="16" fill="#5d1014" stroke="#f5cc6a" stroke-width="3.5"/>
      <circle cx="32" cy="28" r="8" fill="#ffd54f"/>
      <circle cx="508" cy="28" r="8" fill="#ffd54f"/>
    </svg>
  `),
  ui_victory_crest: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 180">
      <path d="M24 72 L456 72 L434 148 L46 148 Z" fill="#a8131a" stroke="#f5cc6a" stroke-width="5"/>
      <path d="M180 72 Q240 10 300 72 Z" fill="#ffd54f" stroke="#8d5500" stroke-width="3"/>
    </svg>
  `),
  ui_fortune_scroll: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 180">
      <rect x="26" y="22" width="408" height="136" rx="10" fill="#f6e3ba" stroke="#b88224" stroke-width="4"/>
      <rect x="10" y="10" width="24" height="160" rx="8" fill="#7c1d1d" stroke="#f5cc6a" stroke-width="3"/>
      <rect x="426" y="10" width="24" height="160" rx="8" fill="#7c1d1d" stroke="#f5cc6a" stroke-width="3"/>
    </svg>
  `),
  ui_hud_level_plaque: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 154">
      <defs>
        <linearGradient id="plqBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5d1016"/>
          <stop offset="55%" stop-color="#31060b"/>
          <stop offset="100%" stop-color="#1a0205"/>
        </linearGradient>
        <linearGradient id="plqGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff4c4"/>
          <stop offset="50%" stop-color="#f5cc6a"/>
          <stop offset="100%" stop-color="#a86e14"/>
        </linearGradient>
      </defs>
      <path d="M196 42 Q240 2 284 42 Z" fill="url(#plqGold)" stroke="#6d3f00" stroke-width="3"/>
      <rect x="34" y="34" width="412" height="106" rx="26" fill="url(#plqBg)" stroke="url(#plqGold)" stroke-width="6"/>
      <rect x="48" y="46" width="384" height="82" rx="18" fill="none" stroke="rgba(255,232,163,0.45)" stroke-width="2"/>
      <circle cx="24" cy="87" r="14" fill="url(#plqGold)" stroke="#6d3f00" stroke-width="2.5"/>
      <circle cx="456" cy="87" r="14" fill="url(#plqGold)" stroke="#6d3f00" stroke-width="2.5"/>
    </svg>
  `),
  ui_hud_flower_icon: makeFlowerSvg('#ff4081', '#880e4f', '#ffe082', 8),
  ui_hud_coin_icon: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 144">
      <defs>
        <radialGradient id="coinG" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#fff7c2"/>
          <stop offset="55%" stop-color="#f5bc38"/>
          <stop offset="100%" stop-color="#9e6200"/>
        </radialGradient>
      </defs>
      <path d="M52 24 Q64 4 76 24 L68 38 L60 38 Z" fill="#c62828" stroke="#f5cc6a" stroke-width="2"/>
      <circle cx="64" cy="82" r="48" fill="url(#coinG)" stroke="#fff3c4" stroke-width="4"/>
      <circle cx="64" cy="82" r="37" fill="none" stroke="#8d5500" stroke-width="2.5"/>
      <rect x="49" y="67" width="30" height="30" rx="3" fill="#210509" stroke="#ffe082" stroke-width="3"/>
    </svg>
  `),
  ui_hud_btn_bezel: toBase64Svg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs>
        <radialGradient id="bezIn" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#5a1118"/>
          <stop offset="100%" stop-color="#1e0307"/>
        </radialGradient>
        <linearGradient id="bezG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff3c4"/>
          <stop offset="50%" stop-color="#f5cc6a"/>
          <stop offset="100%" stop-color="#9c6310"/>
        </linearGradient>
      </defs>
      <circle cx="64" cy="64" r="56" fill="url(#bezIn)" stroke="url(#bezG)" stroke-width="10"/>
      <circle cx="64" cy="64" r="44" fill="none" stroke="rgba(255,232,163,0.5)" stroke-width="2"/>
      <circle cx="64" cy="10" r="5" fill="#d32f2f" stroke="#ffe8a3" stroke-width="1.5"/>
      <circle cx="64" cy="118" r="5" fill="#d32f2f" stroke="#ffe8a3" stroke-width="1.5"/>
      <circle cx="10" cy="64" r="5" fill="#d32f2f" stroke="#ffe8a3" stroke-width="1.5"/>
      <circle cx="118" cy="64" r="5" fill="#d32f2f" stroke="#ffe8a3" stroke-width="1.5"/>
    </svg>
  `),
};

export const loadedImages = {};

export function preloadAssets() {
  const entries = Object.entries(ASSETS);
  return Promise.all(
    entries.map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            loadedImages[key] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = src;
        })
    )
  );
}
