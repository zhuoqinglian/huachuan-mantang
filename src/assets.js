// Base64 Embedded Vector Art Assets (Zero-Dependency Out-of-the-Box + ArtCraft WebP Pipeline Compatible)
// Run `python3 tools/pack_assets.py` to upgrade any asset slot with ArtCraft-rendered WebP Base64 sprites.

function svgToBase64(svg) {
  const utf8 = unescape(encodeURIComponent(svg.trim()));
  return `data:image/svg+xml;base64,${btoa(utf8)}`;
}

function makeFlowerCharm(cOuter, cMid, cCore, petals = 8) {
  let petalSvg = '';
  for (let i = 0; i < petals; i++) {
    const rot = (360 / petals) * i;
    petalSvg += `<ellipse cx="80" cy="46" rx="17" ry="30" fill="url(#g)" stroke="#f5cc6a" stroke-width="2.6" transform="rotate(${rot} 80 86)"/>`;
  }
  return svgToBase64(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
      <defs>
        <radialGradient id="g" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stop-color="${cMid}"/>
          <stop offset="100%" stop-color="${cOuter}"/>
        </radialGradient>
        <radialGradient id="core" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stop-color="#fff8e1"/>
          <stop offset="55%" stop-color="#ffd54f"/>
          <stop offset="100%" stop-color="${cCore}"/>
        </radialGradient>
      </defs>
      <circle cx="80" cy="18" r="10" fill="none" stroke="#f5cc6a" stroke-width="5"/>
      ${petalSvg}
      <circle cx="80" cy="86" r="22" fill="url(#core)" stroke="#f5cc6a" stroke-width="3.5"/>
      <ellipse cx="73" cy="78" rx="7" ry="4" fill="rgba(255,255,255,0.55)" transform="rotate(-25 73 78)"/>
    </svg>
  `);
}

export const ASSETS_DATA = {
  bg_courtyard: svgToBase64(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#191636"/>
          <stop offset="48%" stop-color="#4e263b"/>
          <stop offset="78%" stop-color="#a85645"/>
          <stop offset="100%" stop-color="#2c1218"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="62%" r="48%">
          <stop offset="0%" stop-color="rgba(255,204,112,0.55)"/>
          <stop offset="100%" stop-color="rgba(255,204,112,0)"/>
        </radialGradient>
      </defs>
      <rect width="540" height="960" fill="url(#sky)"/>
      <rect width="540" height="960" fill="url(#glow)"/>
      <circle cx="90" cy="195" r="26" fill="#ff7043" opacity="0.85"/>
      <circle cx="452" cy="175" r="30" fill="#ff5722" opacity="0.85"/>
      <circle cx="150" cy="340" r="16" fill="#ffab40" opacity="0.5"/>
      <circle cx="395" cy="310" r="18" fill="#ffab40" opacity="0.45"/>
      <path d="M0 720 L540 720 L540 960 L0 960 Z" fill="#2d1419" opacity="0.72"/>
    </svg>
  `),
  charm_peony: makeFlowerCharm('#b71c1c', '#ff5252', '#ff8f00', 8),
  charm_sunflower: makeFlowerCharm('#e65100', '#ffd54f', '#6d4c41', 12),
  charm_hydrangea: makeFlowerCharm('#0d47a1', '#42a5f5', '#80d8ff', 8),
  charm_lotus: makeFlowerCharm('#1b5e20', '#4caf50', '#c8e6c9', 8),
  charm_orchid: makeFlowerCharm('#4a148c', '#ab47bc', '#f3e5f5', 6),
  charm_persimmon: makeFlowerCharm('#bf360c', '#ff7043', '#ffcc80', 5),
  charm_mystery: svgToBase64(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
      <defs>
        <radialGradient id="orb" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#3e3530"/>
          <stop offset="65%" stop-color="#1a1210"/>
          <stop offset="100%" stop-color="#090505"/>
        </radialGradient>
      </defs>
      <circle cx="80" cy="80" r="64" fill="url(#orb)" stroke="#f5cc6a" stroke-width="6"/>
      <circle cx="80" cy="80" r="52" fill="none" stroke="rgba(245,204,106,0.5)" stroke-width="2" stroke-dasharray="8 6"/>
      <text x="80" y="102" text-anchor="middle" font-size="68" font-weight="900" fill="#ffd54f" font-family="serif">?</text>
    </svg>
  `),
  ui_pavilion_beam: svgToBase64(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 165">
      <defs>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c62828"/>
          <stop offset="100%" stop-color="#5d0e11"/>
        </linearGradient>
      </defs>
      <path d="M12 68 Q135 28 270 18 Q405 28 528 68 L502 92 L38 92 Z" fill="url(#roof)" stroke="#f5cc6a" stroke-width="4"/>
      <rect x="44" y="92" width="452" height="58" rx="10" fill="rgba(52,10,14,0.88)" stroke="#f5cc6a" stroke-width="3"/>
      <circle cx="270" cy="38" r="12" fill="#ffd54f"/>
    </svg>
  `),
};

export const loadedImages = {};

export function preloadAssets() {
  return Promise.all(
    Object.entries(ASSETS_DATA).map(
      ([k, s]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => { loadedImages[k] = img; resolve(); };
          img.onerror = () => resolve();
          img.src = s;
        })
    )
  );
}
