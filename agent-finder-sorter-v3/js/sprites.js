'use strict';
/* sprites: card thumbnails, procedural art, hero cards */
const SPR = 2, PADC = 14;
const IMGS = {}, CHARS = {};
function loadAll() {
  const jobs = [];
  for (const f of IMG_FILES) jobs.push(new Promise(r => { const im = new Image(); im.onload = () => { IMGS[f] = im; r(); }; im.onerror = () => r(); im.src = 'assets/photos/' + f; }));
  for (const k of AG_KEYS) jobs.push(new Promise(r => { const im = new Image(); im.onload = () => { CHARS[k] = im; r(); }; im.onerror = () => r(); im.src = 'assets/char-' + (k === 'duet' ? 'aside' : k) + '.png'; }));
  const fonts = ['800 40px Pretendard', '700 40px Pretendard', '600 40px Pretendard', '500 40px Pretendard', '500 20px "IBM Plex Mono"'];
  for (const f of fonts) jobs.push(document.fonts.load(f, '가나다ABC123').catch(() => 0));
  return Promise.all(jobs);
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

function spriteBase(w, h, draw, o = {}) {
  const c = mkCanvas((w + PADC * 2) * SPR, (h + PADC * 2) * SPR), g = c.getContext('2d');
  g.scale(SPR, SPR); g.translate(PADC, PADC);
  const r = o.r ?? 8, b = o.b ?? 0;
  g.save(); g.shadowColor = 'rgba(25,35,70,.32)'; g.shadowBlur = 9; g.shadowOffsetY = 3.5; g.fillStyle = '#fff'; rr(g, 0, 0, w, h, r); g.fill(); g.restore();
  g.save(); rr(g, b, b, w - 2 * b, h - 2 * b, Math.max(2, r - b / 2)); g.clip(); g.translate(b, b);
  draw(g, w - 2 * b, h - 2 * b); g.restore();
  g.lineWidth = .8; g.strokeStyle = 'rgba(30,40,80,.14)'; rr(g, .4, .4, w - .8, h - .8, r); g.stroke();
  return { c, w, h };
}
function labelStrip(g, w, h, text) {
  g.fillStyle = 'rgba(14,20,40,.62)'; g.fillRect(0, h - 15, w, 15);
  g.fillStyle = '#fff'; g.font = '600 8.5px Pretendard'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(text.length > 22 ? text.slice(0, 21) + '…' : text, 5, h - 7.5);
}
function drawCrop(g, img, w, h, R, flipOk = true) {
  const iw = img.width, ih = img.height; const z = 1 + R() * .55; const sc = Math.max(w / iw, h / ih) * z; const dw = iw * sc, dh = ih * sc;
  const ox = -(dw - w) * R(), oy = -(dh - h) * R();
  g.save(); if (flipOk && R() < .4) { g.translate(w, 0); g.scale(-1, 1); }
  g.filter = `hue-rotate(${Math.floor((R() - .5) * 36)}deg) saturate(${(.85 + R() * .5).toFixed(2)}) brightness(${(.93 + R() * .18).toFixed(2)})`;
  g.drawImage(img, ox, oy, dw, dh); g.restore();
}
/* ---- procedural scenes ("photos") ---- */
const PAL = [['#ff8a5c', '#ffd9a0', '#4b3a7a', '#2a2150'], ['#6bb8ff', '#dff2ff', '#2b6cb0', '#173a63'], ['#0b1030', '#4a2f8a', '#ff6fa8', '#12122e'], ['#a8dd8c', '#f7f3b0', '#2f7d4f', '#17462b'], ['#f6a8c0', '#c5b7ff', '#4a5a9a', '#26305c'], ['#ffd27a', '#ff9e7a', '#7a4a6a', '#3a2440']];
function drawScene(g, w, h, seed) {
  const R = mulberry32(seed), p = PAL[Math.floor(R() * PAL.length)], k = Math.floor(R() * 4);
  const sky = g.createLinearGradient(0, 0, 0, h * .75); sky.addColorStop(0, p[0]); sky.addColorStop(1, p[1]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const sx = w * (.2 + R() * .6), sy = h * (.25 + R() * .25);
  const sun = g.createRadialGradient(sx, sy, 0, sx, sy, w * .22); sun.addColorStop(0, 'rgba(255,255,240,.95)'); sun.addColorStop(.35, 'rgba(255,240,200,.5)'); sun.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
  if (k === 1) { // sea
    g.fillStyle = p[2]; g.fillRect(0, h * .62, w, h * .38);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,255,255,${.08 + R() * .18})`; g.fillRect(w * R() * .8, h * (.64 + R() * .34), w * (.1 + R() * .3), 1.5); }
  } else if (k === 2) { // skyline
    g.fillStyle = p[3]; g.fillRect(0, h * .72, w, h * .28);
    let x = -5; while (x < w) { const bw = 10 + R() * 22, bh = h * (.2 + R() * .38); g.fillStyle = R() < .5 ? p[3] : '#1a1a3a'; g.fillRect(x, h * .78 - bh, bw, bh + h * .1);
      for (let yy = h * .78 - bh + 4; yy < h * .76; yy += 6) for (let xx = x + 2; xx < x + bw - 3; xx += 5) if (R() < .35) { g.fillStyle = R() < .5 ? '#ffd877' : '#8fd3ff'; g.fillRect(xx, yy, 2, 3); }
      x += bw + 1 + R() * 3; }
  } else { // mountains
    for (let l = 0; l < 3; l++) { g.fillStyle = l === 0 ? p[2] + 'cc' : l === 1 ? p[2] : p[3]; g.beginPath(); g.moveTo(0, h); let y0 = h * (.52 + l * .13); g.lineTo(0, y0);
      for (let x = 0; x <= w; x += w / 9) g.lineTo(x, y0 - R() * h * .24 + (l * 4)); g.lineTo(w, h); g.closePath(); g.fill(); }
  }
  if (k === 3) { for (let i = 0; i < 6; i++) { const x = R() * w, y = h * (.7 + R() * .2), s = 10 + R() * 14; g.fillStyle = '#143d27'; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x - s * .7, y); g.lineTo(x + s * .7, y); g.fill(); } }
}
function drawNeonCanal(g, w, h) { // 도톤보리풍 야경 (자체 제작)
  const R = mulberry32(4821);
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a0e2c'); sky.addColorStop(.45, '#26175a'); sky.addColorStop(.7, '#7b2f78'); sky.addColorStop(1, '#0d0a24'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const horizon = h * .62;
  const cols = ['#ff3d71', '#35e0ff', '#ffd23f', '#7cff6b', '#ff8a3d', '#b46bff'];
  // buildings both sides
  for (let side = 0; side < 2; side++) { let x = side ? w : 0; for (let i = 0; i < 6; i++) { const bw = w * (.14 + R() * .08), bh = h * (.3 + R() * .26); const bx = side ? x - bw : x; g.fillStyle = `rgb(${14 + Math.floor(R() * 18)},${12 + Math.floor(R() * 14)},${34 + Math.floor(R() * 26)})`; g.fillRect(bx, horizon - bh, bw, bh);
    for (let yy = horizon - bh + 8; yy < horizon - 6; yy += 11) for (let xx = bx + 5; xx < bx + bw - 6; xx += 9) if (R() < .45) { g.fillStyle = R() < .6 ? '#ffe39a' : '#9fe6ff'; g.fillRect(xx, yy, 4, 5); }
    const sc = cols[Math.floor(R() * cols.length)]; const sw = bw * .8, sh = 18 + R() * 14, sy = horizon - bh * (.25 + R() * .5);
    g.save(); g.shadowColor = sc; g.shadowBlur = 16; g.fillStyle = sc; g.fillRect(bx + bw * .1, sy, sw, sh); g.restore(); g.fillStyle = 'rgba(0,0,0,.35)'; g.font = '800 ' + Math.floor(sh * .7) + 'px Pretendard'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(['RAMEN', 'BAR', '焼', '食', 'KANI', 'たこ'][Math.floor(R() * 6)], bx + bw * .5, sy + sh * .52);
    x += side ? -bw * .86 : bw * .86; } }
  // canal + reflection
  g.fillStyle = '#0d0f2a'; g.fillRect(0, horizon, w, h - horizon);
  g.save(); g.globalAlpha = .38; g.translate(0, horizon * 2); g.scale(1, -1); g.beginPath(); g.rect(0, horizon - (h - horizon), w, h - horizon); g.clip(); g.drawImage(g.canvas, 0, 0, w * SPR_HERO, horizon * SPR_HERO, 0, 0, w, horizon); g.restore();
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.04 + R() * .08})`; g.fillRect(R() * w, horizon + R() * (h - horizon), 20 + R() * 60, 1.2); }
  // bridge lantern glows
  for (let i = 0; i < 8; i++) { const x = w * (.12 + i * .11), y = horizon + 6; const gg = g.createRadialGradient(x, y, 0, x, y, 14); gg.addColorStop(0, 'rgba(255,200,120,.95)'); gg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gg; g.fillRect(x - 14, y - 14, 28, 28); }
  // person silhouette (for vision box)
  const px = w * .52, py = h * .86; g.fillStyle = '#1a1230'; g.beginPath(); g.ellipse(px, py - 62, 11, 13, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(px - 16, py - 50, 32, 62, 9); g.fill(); g.fillStyle = '#e65a8a'; g.beginPath(); g.roundRect(px - 16, py - 48, 32, 26, 8); g.fill();
  g.fillStyle = '#ffd1b0'; g.beginPath(); g.ellipse(px, py - 62, 9, 11, 0, 0, 7); g.fill();
}
let SPR_HERO = 2;
/* ---- procedural docs ---- */
function drawReceiptProc(g, w, h, R, store) {
  g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#26304a'; g.font = '800 9px Pretendard'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(store, w / 2, 16);
  g.fillStyle = '#9aa3b8'; g.fillRect(8, 22, w - 16, 1);
  let y = 32; const rows = 5 + Math.floor(R() * 4);
  for (let i = 0; i < rows; i++) { g.fillStyle = '#c3c9d8'; g.fillRect(8, y, 12 + R() * (w * .42), 3); g.fillStyle = '#9aa3b8'; g.fillRect(w - 8 - 14 - R() * 12, y, 14 + R() * 6, 3); y += 9; }
  g.fillStyle = '#9aa3b8'; g.fillRect(8, y + 2, w - 16, 1); y += 12;
  g.fillStyle = '#26304a'; g.fillRect(8, y, 24, 5); g.fillStyle = '#d6453b'; g.fillRect(w - 8 - 30, y - 1, 30, 7);
  y += 16; g.fillStyle = '#c3c9d8'; for (let i = 0; i < 3; i++) { g.fillRect(8, y, w - 16 - R() * 24, 2.5); y += 7; }
  for (let x = 10; x < w - 10; x += 2 + R() * 2) { g.fillStyle = '#2a3350'; g.fillRect(x, h - 26, 1 + R() * 1.4, 14); }
}
function drawPdfProc(g, w, h, R, title, hue) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.fillStyle = `hsl(${hue},62%,52%)`; g.fillRect(0, 0, w, 24);
  g.fillStyle = '#fff'; g.font = '800 9px Pretendard'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title.slice(0, 10), 7, 12.5);
  g.fillStyle = '#e53935'; rr(g, w - 25, 5, 20, 12, 3); g.fill(); g.fillStyle = '#fff'; g.font = '800 7px Pretendard'; g.textAlign = 'center'; g.fillText('PDF', w - 15, 11.5);
  let y = 34; for (let i = 0; i < 4; i++) { g.fillStyle = '#d8dce8'; g.fillRect(8, y, w - 16 - R() * 26, 3.2); y += 8; }
  if (R() < .6) { g.fillStyle = '#eef1fa'; g.fillRect(8, y + 2, w - 16, 28); for (let i = 0; i < 5; i++) { g.fillStyle = `hsl(${hue + 8 * i},62%,${55 + i * 2}%)`; const bh = 6 + R() * 20; g.fillRect(14 + i * ((w - 28) / 5), y + 30 - bh, (w - 28) / 5 - 5, bh); } y += 38; }
  for (let i = 0; i < 6 && y < h - 8; i++) { g.fillStyle = '#d8dce8'; g.fillRect(8, y, w - 16 - R() * 30, 3.2); y += 8; }
}
function drawShotProc(g, w, h, R) {
  const dark = R() < .35, type = Math.floor(R() * 4), hue = Math.floor(R() * 360);
  g.fillStyle = dark ? '#161a2a' : '#f4f6fb'; g.fillRect(0, 0, w, h);
  g.fillStyle = dark ? '#252b42' : '#e3e7f1'; g.fillRect(0, 0, w, 12);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(7 + i * 8, 6, 2.6, 0, 7); g.fill(); });
  const bx = 8, by = 20, bw = w - 16, bh = h - 28;
  if (type === 0) { for (let i = 0; i < 7; i++) { const v = 8 + R() * (bh - 12); g.fillStyle = `hsl(${hue + i * 6},68%,${dark ? 60 : 56}%)`; g.fillRect(bx + i * (bw / 7), by + bh - v, bw / 7 - 4, v); } }
  else if (type === 1) { g.strokeStyle = `hsl(${hue},72%,58%)`; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 10; i++) { const x = bx + i * bw / 10, y = by + bh * (.2 + R() * .6); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.fillStyle = dark ? '#2a3150' : '#dfe4f1'; for (let i = 0; i < 3; i++) g.fillRect(bx, by + bh - 4 - i * 6, bw * (.4 + R() * .5), 2.5); }
  else if (type === 2) { for (let i = 0; i < 7; i++) { g.fillStyle = ['#7ee787', '#79c0ff', '#ffa657', '#d2a8ff'][Math.floor(R() * 4)]; g.fillRect(bx + (i % 3) * 6, by + i * 7, 14 + R() * (bw - 30), 3); } }
  else { for (let r = 0; r < 5; r++) for (let c2 = 0; c2 < 4; c2++) { g.fillStyle = (r + c2) % 2 ? (dark ? '#202741' : '#e9edf7') : (dark ? '#2a3150' : '#fff'); g.fillRect(bx + c2 * bw / 4, by + r * bh / 5, bw / 4 - 1, bh / 5 - 1); } }
}
const STORES = ['도톤보리 이자카야', '카페 모리', '로손 편의점', '서울식당', '스타벅스', '이마트24', '올리브영', '택시 영수증', '다이소', 'GS주유소'];
const DOCT = ['정책보고서', '견적서', '계약서', '회의록', '제안서', '발표자료', '세금계산서', '정산내역'];

function buildCardSprite(c, deckByIdx) {
  const R = mulberry32(c.vs);
  if (c.sub === 'dup') { const o = deckByIdx[c.of]; if (o.spr) return o.spr; }
  let w, h, draw, o = { r: 8 };
  const realImg = () => IMGS[REAL[Math.floor(R() * REAL.length)]];
  const withLab = (g, iw, ih) => { if (c.lab) labelStrip(g, iw, ih, c.name); };
  switch (c.kind) {
    case 'receipt': w = 82; h = 150; o.r = 4; { const st = STORES[Math.floor(R() * STORES.length)]; draw = (g, iw, ih) => drawReceiptProc(g, iw, ih, R, st); } break;
    case 'pdf': w = 100; h = 130; o.r = 5; { const t = DOCT[Math.floor(R() * DOCT.length)], hue = Math.floor(R() * 360); draw = (g, iw, ih) => { drawPdfProc(g, iw, ih, R, t, hue); withLab(g, iw, ih); }; } break;
    case 'shot': w = 156; h = 100; o.r = 7; { const im = R() < .5 ? IMGS[SYN_SHOT[Math.floor(R() * SYN_SHOT.length)]] : null; const old = c.sub === 'old';
      draw = (g, iw, ih) => { if (im) drawCrop(g, im, iw, ih, R, false); else drawShotProc(g, iw, ih, R); if (old) { g.fillStyle = 'rgba(180,176,160,.45)'; g.fillRect(0, 0, iw, ih); } withLab(g, iw, ih); }; } break;
    case 'video': w = 142; h = 94; o.r = 8; o.b = 3; { const im = realImg(); const dur = `0:${String(5 + Math.floor(R() * 54)).padStart(2, '0')}`;
      draw = (g, iw, ih) => { drawCrop(g, im, iw, ih, R); const gr = g.createLinearGradient(0, ih * .4, 0, ih); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = gr; g.fillRect(0, 0, iw, ih);
        g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(iw / 2, ih / 2, 14, 0, 7); g.fill(); g.fillStyle = '#1a2038'; g.beginPath(); g.moveTo(iw / 2 - 4, ih / 2 - 7); g.lineTo(iw / 2 + 8, ih / 2); g.lineTo(iw / 2 - 4, ih / 2 + 7); g.fill();
        g.fillStyle = '#fff'; g.font = '700 9px "IBM Plex Mono"'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText(dur, iw - 5, ih - 5); }; } break;
    default: { // photo
      const portrait = R() < .3; w = portrait ? 102 : 134; h = portrait ? 134 : 102; o.r = 8; o.b = 4;
      const src = c.sub === 'blur' ? deckByIdx[c.of] : c; const R2 = mulberry32(src.vs); const useScene = R2() < .46 || c.hero === 'P';
      const im = useScene ? null : IMGS[REAL[Math.floor(R2() * REAL.length)]]; const sceneSeed = Math.floor(R2() * 1e9);
      const blur = c.sub === 'blur';
      draw = (g, iw, ih) => {
        const cv = mkCanvas(iw * 2, ih * 2), q = cv.getContext('2d'); q.scale(2, 2);
        if (c.hero === 'P') drawNeonCanalFit(q, iw, ih); else if (im) drawCrop(q, im, iw, ih, mulberry32(src.vs + 7)); else drawScene(q, iw, ih, sceneSeed);
        g.save(); if (blur) g.filter = 'blur(3.4px) saturate(.85)'; g.drawImage(cv, blur ? -3 : 0, blur ? -3 : 0, iw + (blur ? 6 : 0), ih + (blur ? 6 : 0)); g.restore();
        if (!blur) withLab(g, iw, ih); };
    }
  }
  const spr = spriteBase(w, h, draw, o); c.spr = spr; return spr;
}
function drawNeonCanalFit(g, w, h) { const cv = HERO.photoSrc || (HERO.photoSrc = (() => { const cc = mkCanvas(300 * SPR_HERO, 420 * SPR_HERO), q = cc.getContext('2d'); q.scale(SPR_HERO, SPR_HERO); drawNeonCanal(q, 300, 420); return cc; })()); const sc = Math.max(w / 300, h / 420); g.drawImage(cv, 0, 0, 300 * SPR_HERO, 420 * SPR_HERO, (w - 300 * sc) / 2, (h - 420 * sc) / 2 - h * .02, 300 * sc, 420 * sc); }

/* ---- hero cards (300x420 design units, rendered once at 2x) ---- */
const HERO = {};
function buildHeroes() {
  // receipt
  { const c = mkCanvas(300 * SPR_HERO, 420 * SPR_HERO), g = c.getContext('2d'); g.scale(SPR_HERO, SPR_HERO);
    g.fillStyle = '#fffdf4'; g.beginPath(); g.moveTo(0, 0); g.lineTo(300, 0); g.lineTo(300, 404); for (let x = 300; x > 0; x -= 15) { g.lineTo(x - 7.5, 420); g.lineTo(x - 15, 404); } g.closePath(); g.fill();
    g.fillStyle = '#26304a'; g.textAlign = 'center'; g.font = '800 26px Pretendard'; g.fillText('도톤보리 이자카야', 150, 56);
    g.font = '500 15px Pretendard'; g.fillStyle = '#6b7590'; g.fillText('오사카시 주오구 도톤보리 1-6-8', 150, 80); g.fillText('TEL 06-1234-5678', 150, 100);
    g.setLineDash([5, 4]); g.strokeStyle = '#aab2c6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(18, 116); g.lineTo(282, 116); g.stroke();
    g.textAlign = 'left'; g.font = '600 17px Pretendard'; g.fillStyle = '#26304a'; g.fillText('결제일시', 22, 148); g.textAlign = 'right'; g.font = '800 19px "IBM Plex Mono"'; g.fillText('2026-12-09 19:42', 278, 148);
    g.textAlign = 'left'; g.font = '500 17px Pretendard'; g.fillStyle = '#4a5470';
    const it = [['생맥주 ×2', '12,000'], ['야키토리 모듬', '22,500'], ['오코노미야키', '14,000']]; it.forEach((r, i) => { g.textAlign = 'left'; g.fillText(r[0], 22, 192 + i * 32); g.textAlign = 'right'; g.font = '500 17px "IBM Plex Mono"'; g.fillText(r[1], 278, 192 + i * 32); g.font = '500 17px Pretendard'; });
    g.beginPath(); g.moveTo(18, 288); g.lineTo(282, 288); g.stroke(); g.setLineDash([]);
    g.textAlign = 'left'; g.font = '800 22px Pretendard'; g.fillStyle = '#26304a'; g.fillText('합계', 22, 330); g.textAlign = 'right'; g.font = '800 30px "IBM Plex Mono"'; g.fillStyle = '#d6453b'; g.fillText('48,500원', 278, 332);
    g.fillStyle = '#c3c9d8'; g.textAlign = 'left'; g.font = '500 13px Pretendard'; g.fillStyle = '#9aa3b8'; g.fillText('카드 승인 ****-4821 · 일시불', 22, 362);
    for (let x = 24; x < 276; x += 3 + (x * 7 % 3)) { g.fillStyle = '#2a3350'; g.fillRect(x, 376, 1.6 + (x % 3) * .6, 22); }
    HERO.receipt = c; HERO.recRows = { store: [34, 44], date: [128, 28], total: [308, 36] }; }
  // photo
  { const c = mkCanvas(300 * SPR_HERO, 420 * SPR_HERO), g = c.getContext('2d'); g.scale(SPR_HERO, SPR_HERO); drawNeonCanal(g, 300, 420); HERO.photo = c; HERO.photoSrc = c; }
  // doc
  { const c = mkCanvas(300 * SPR_HERO, 420 * SPR_HERO), g = c.getContext('2d'); g.scale(SPR_HERO, SPR_HERO);
    g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 420);
    g.fillStyle = '#2f5fd0'; g.fillRect(0, 0, 300, 70); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '800 23px Pretendard'; g.fillText('2026 정책보고서', 20, 36); g.font = '500 14px Pretendard'; g.fillText('초안 · 최종_진짜최종_v3', 20, 58);
    g.fillStyle = '#e53935'; rr(g, 236, 14, 50, 24, 6); g.fill(); g.fillStyle = '#fff'; g.font = '800 14px Pretendard'; g.textAlign = 'center'; g.fillText('PDF', 261, 31);
    g.textAlign = 'left'; g.fillStyle = '#1b2440'; g.font = '800 17px Pretendard'; g.fillText('1. 추진 배경', 20, 104);
    const ln = (y, w) => { g.fillStyle = '#d5daea'; rr(g, 20, y, w, 6, 3); g.fill(); };
    ln(118, 250); ln(132, 232); ln(146, 258); ln(160, 190);
    g.fillStyle = '#1b2440'; g.font = '800 17px Pretendard'; g.fillText('2. 핵심 지표', 20, 198);
    g.fillStyle = '#eef2fb'; rr(g, 20, 210, 260, 104, 10); g.fill();
    [.45, .7, .55, .9, .75].forEach((v, i) => { g.fillStyle = `hsl(${220 + i * 8},70%,${58 - i * 2}%)`; rr(g, 38 + i * 48, 300 - v * 76, 32, v * 76, 5); g.fill(); });
    g.fillStyle = '#1b2440'; g.font = '800 17px Pretendard'; g.fillText('3. 향후 일정', 20, 346);
    ln(358, 240); ln(372, 214); ln(386, 252); ln(400, 160);
    HERO.doc = c; HERO.docRows = [[100, 22], [194, 24], [342, 24]]; }
}
function buildAllSprites(deck) {
  buildHeroes();
  const byIdx = deck; for (const c of deck) if (c.sub !== 'dup') buildCardSprite(c, byIdx);
  for (const c of deck) if (c.sub === 'dup') c.spr = byIdx[c.of].spr;
}
