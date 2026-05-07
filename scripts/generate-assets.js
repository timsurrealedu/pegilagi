#!/usr/bin/env node
// Generates icon.png (1024×1024) and splash-icon.png (512×512)
// with Pegilagi brand colors (red #ED1C24, white).
// Run from repo root: node scripts/generate-assets.js
// Requires: npm install --save-dev jimp (run once)

const path = require('path');
const { Jimp, HorizontalAlign, VerticalAlign } = require('jimp');

const RED   = 0xED1C24FF;
const WHITE = 0xFFFFFFFF;
const OUT   = path.join(__dirname, '../pegilagi/assets');

async function generate() {
  // ── Icon 1024×1024 ──────────────────────────────────────────────────────────
  const icon = new Jimp({ width: 1024, height: 1024, color: RED });

  // White rounded-rect background for the letter (centre 640×640)
  const cardSize = 640;
  const cardX = (1024 - cardSize) / 2;
  const cardY = (1024 - cardSize) / 2;
  for (let x = cardX; x < cardX + cardSize; x++) {
    for (let y = cardY; y < cardY + cardSize; y++) {
      const dx = Math.min(x - cardX, cardX + cardSize - 1 - x);
      const dy = Math.min(y - cardY, cardY + cardSize - 1 - y);
      const r  = 80; // corner radius
      if (dx < r && dy < r && Math.hypot(dx - r, dy - r) > r) continue;
      icon.setPixelColor(WHITE, x, y);
    }
  }

  // "P" glyph — drawn as red filled rectangles on the white card
  // Vertical stroke
  const strokeW = 60;
  const strokeH = 400;
  const gX = 1024 / 2 - 90;
  const gY = 1024 / 2 - 200;
  for (let x = gX; x < gX + strokeW; x++)
    for (let y = gY; y < gY + strokeH; y++)
      icon.setPixelColor(RED, x, y);

  // Top horizontal bar of P
  for (let x = gX; x < gX + 200; x++)
    for (let y = gY; y < gY + strokeW; y++)
      icon.setPixelColor(RED, x, y);

  // Bottom of the bowl
  for (let x = gX; x < gX + 200; x++)
    for (let y = gY + 180; y < gY + 180 + strokeW; y++)
      icon.setPixelColor(RED, x, y);

  // Right side of bowl
  for (let x = gX + 200 - strokeW; x < gX + 200; x++)
    for (let y = gY; y < gY + 180 + strokeW; y++)
      icon.setPixelColor(RED, x, y);

  await icon.write(path.join(OUT, 'icon.png'));
  console.log('✓ icon.png');

  // Adaptive icon — same but 108dp (1x) → use 432px for mdpi xxhdpi compat
  const adaptive = new Jimp({ width: 432, height: 432, color: RED });
  await adaptive.write(path.join(OUT, 'adaptive-icon.png'));
  console.log('✓ adaptive-icon.png');

  // ── Splash icon 512×512 ─────────────────────────────────────────────────────
  // White "P" on transparent — placed centred on the red splash background
  const splash = new Jimp({ width: 512, height: 512, color: 0x00000000 });

  const sw = 30, sh = 200, sx = 512 / 2 - 45, sy = 512 / 2 - 100;
  // Vertical stroke
  for (let x = sx; x < sx + sw; x++)
    for (let y = sy; y < sy + sh; y++)
      splash.setPixelColor(WHITE, x, y);
  // Top bar
  for (let x = sx; x < sx + 100; x++)
    for (let y = sy; y < sy + sw; y++)
      splash.setPixelColor(WHITE, x, y);
  // Bowl bottom
  for (let x = sx; x < sx + 100; x++)
    for (let y = sy + 90; y < sy + 90 + sw; y++)
      splash.setPixelColor(WHITE, x, y);
  // Bowl right
  for (let x = sx + 100 - sw; x < sx + 100; x++)
    for (let y = sy; y < sy + 90 + sw; y++)
      splash.setPixelColor(WHITE, x, y);

  await splash.write(path.join(OUT, 'splash-icon.png'));
  console.log('✓ splash-icon.png');

  // Favicon 48×48
  const fav = new Jimp({ width: 48, height: 48, color: RED });
  await fav.write(path.join(OUT, 'favicon.png'));
  console.log('✓ favicon.png');

  console.log('\nAll assets written to pegilagi/assets/');
}

generate().catch((e) => { console.error(e); process.exit(1); });
