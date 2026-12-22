'use strict';
/* stage content (virtual 1000x700, origin = L.stage) */
const GLYPH = '가나다라마바사아자차카타파하0123456789ABCDEFXYZ_-';
const FILES = [
  { n: '2026-12-09_오사카_식대_48500원.pdf', tag: '오사카 영수증 식대 48500', sz: '212KB', c: '#ef4444' },
  { n: '2026-12-10_오사카_교통_IC카드충전.pdf', tag: '오사카 영수증 교통', sz: '188KB', c: '#ef4444' },
  { n: '2026-12-11_오사카_기념품_32800원.pdf', tag: '오사카 영수증 쇼핑 기념품', sz: '204KB', c: '#ef4444' },
  { n: '2026-12-09_오사카_도톤보리.jpg', tag: '오사카 사진 야경 인물', sz: '3.1MB', c: '#7B61FF' },
  { n: '2026-12_정책보고서_초안_v3.pdf', tag: '보고서 업무 문서 정책', sz: '2.4MB', c: '#2563eb' },
  { n: '2026-11_서울_택시_14200원.pdf', tag: '서울 영수증 교통', sz: '176KB', c: '#ef4444' },
  { n: '2026-12_정기총회_발표_v3.pptx', tag: '발표 업무 문서 총회', sz: '8.7MB', c: '#f59e0b' },
  { n: '2026-10_부산_출장_숙박_127000원.pdf', tag: '부산 영수증 숙박 출장', sz: '231KB', c: '#ef4444' },
  { n: '2026-12-05_제주_일몰_베스트.jpg', tag: '제주 사진 일몰 여행', sz: '4.0MB', c: '#7B61FF' },
  { n: '2026-12_월간_보고서_최종.pdf', tag: '보고서 업무 월간', sz: '1.9MB', c: '#2563eb' },
  { n: '2026-11_사무용품_영수증_23900원.pdf', tag: '영수증 사무용품', sz: '166KB', c: '#ef4444' },
  { n: '2026-12-02_스크린샷_매출대시보드.png', tag: '스크린샷 매출 대시보드', sz: '1.2MB', c: '#16a34a' }
];
function fileMatch(f, q) { const toks = q.trim().split(/\s+/).filter(Boolean); if (!toks.length) return true; const hay = (f.n + ' ' + f.tag).toLowerCase(); return toks.every(k => hay.includes(k.toLowerCase())); }
function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
const SEARCH_Q = '오사카 영수증';
function autoQuery(t) { const n = clamp(Math.floor((t - 27.35) / .16) + 1, 0, SEARCH_Q.length); return t < 27.35 ? '' : SEARCH_Q.slice(0, n); }
const CAN = { w: 300, h: 420 };

function drawHeroCard(g, src, cx, cy, sc, rot, al, shadow = true) {
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sc, sc); g.globalAlpha = al;
  if (shadow) { g.shadowColor = 'rgba(25,35,80,.35)'; g.shadowBlur = 26; g.shadowOffsetY = 10; }
  g.fillStyle = '#fff'; rr(g, -150, -210, 300, 420, 16); g.fill(); g.shadowColor = 'transparent';
  g.save(); rr(g, -150, -210, 300, 420, 16); g.clip(); g.drawImage(src, -150, -210, 300, 420); g.restore();
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(30,40,80,.18)'; rr(g, -150, -210, 300, 420, 16); g.stroke(); g.restore();
}
function toStage(x, y) { return [(x - L.stage.x) / L.stage.s, (y - L.stage.y) / L.stage.s]; }
function heroSrc(i) { return [HERO.receipt, HERO.photo, HERO.doc][i]; }

function drawStage(g, t, opt) {
  if (t >= 9.0 && t < 14.9) drawRows(g, t);
  if (t >= 3.5 && t < 14.9) drawHeroes(g, t);
  if (t >= 21.4 && t < 26.9) drawTable(g, t);
  if (t >= 26.5) drawFinder(g, t, opt);
}
/* ----- S2/S3 heroes ----- */
function chip(g, x, y, w, h, col, txt, a, f = 22) { if (a <= 0) return; g.save(); const cx = x + w / 2, cy = y + h / 2; popScale(g, cx, cy, eBack(a, 2.4)); g.globalAlpha = clamp(a * 2); g.shadowColor = 'rgba(30,45,90,.2)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = '#fff'; rr(g, x, y, w, h, h / 2); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = col; g.beginPath(); g.arc(x + h / 2, cy, h * .2, 0, 7); g.fill(); T(g, txt, x + h * .85, cy + 1, `800 ${f}px ${FONT}`, '#1b2440', 'left', 'middle'); g.restore(); }
function beamAt(g, cx, cy, w, h, p, col = '37,99,235') { // horizontal laser sweeping top->bottom in card rect (centered)
  const y = cy - h / 2 + p * h; const gr = g.createLinearGradient(0, y - 34, 0, y + 6); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},.38)`); g.fillStyle = gr; g.fillRect(cx - w / 2, y - 34, w, 40);
  g.save(); g.shadowColor = `rgba(${col},.95)`; g.shadowBlur = 16; g.fillStyle = `rgb(${col})`; g.fillRect(cx - w / 2 - 8, y - 2, w + 16, 4); g.restore();
}
function drawHeroes(g, t) {
  for (let i = 0; i < 3; i++) {
    const c = P.heroes[i], t0 = c.tLift; if (t < t0) continue; const src = heroSrc(i);
    let cx, cy, sc, rot = 0, al = 1;
    const inS3 = t >= 9.0;
    if (t < t0 + .5) { // fly from pile
      const p = eOut((t - t0) / .5); const [sx, sy] = toStage(c.x1, c.y1); const [ex, ey] = HERO_POS[i];
      cx = lerp(sx, ex, p); cy = lerp(sy, ey, p) - Math.sin(p * Math.PI) * 120; const s0 = c.spr.w * c.sc / L.stage.s / 300; sc = lerp(s0, 1, eBack(p, 1.6)); rot = lerp(c.r1, 0, p);
      if (p < .35) { // crossfade from small sprite
        const k = 1 - p / .35; drawSpr(g, c.spr, cx, cy, rot, c.sc / L.stage.s * lerp(1, 1.4, p / .35), k); al = 1 - k;
      }
    } else if (!inS3) { cx = HERO_POS[i][0]; cy = HERO_POS[i][1] + Math.sin(t * 2.2 + i) * 3; sc = 1; }
    else {
      const p = eIO((t - 9.0 - i * .1) / .5); const [tx, ty] = thumbPos(i); cx = lerp(HERO_POS[i][0], tx, p); cy = lerp(HERO_POS[i][1], ty, p); sc = lerp(1, .43, p);
      if (t >= 14.0 + i * .12) { // fly to folder
        const q = clamp((t - 14.0 - i * .12) / (P.heroArr[i] - 14.0 - i * .12)); const s = L.slots[c.cat]; const [mx, my] = toStage(s.mx, s.my); const p0 = [tx, ty], p2 = [mx, my], p1 = [(tx + mx) / 2, Math.min(ty, my) - 200];
        [cx, cy] = bez(p0, p1, p2, Math.pow(q, 1.3)); sc = lerp(.43, .16, q); rot = lerp(0, -.5, q);
        if (q >= 1) continue;
      }
    }
    drawHeroCard(g, src, cx, cy, sc, rot, al);
    if (!inS3 && t >= t0 + .5) drawScanOverlay(g, i, t, cx, cy);
  }
}
function drawScanOverlay(g, i, t, cx, cy) {
  const x0 = cx - 150, y0 = cy - 210;
  if (i === 0) { const ts = 4.0, te = 5.0; const p = ss(ts, te, t); const rows = HERO.recRows;
    for (const key of ['store', 'date', 'total']) { const [ry, rh] = rows[key]; if (p * 420 > ry) { const a = ss(ry, ry + 40, p * 420); g.fillStyle = `rgba(59,130,246,${.2 * a})`; rr(g, x0 + 10, y0 + ry, 280, rh, 8); g.fill(); g.strokeStyle = `rgba(37,99,235,${.9 * a})`; g.lineWidth = 2.5; rr(g, x0 + 10, y0 + ry, 280, rh, 8); g.stroke(); } }
    if (t > ts && t < te + .3) beamAt(g, cx, cy, 300, 420, clamp(p));
    chip(g, x0, y0 + 436, 300, 40, '#2563eb', '날짜  12/09', ss(4.4, 4.62, t)); chip(g, x0, y0 + 484, 300, 40, '#16a34a', '금액  48,500원', ss(4.75, 4.97, t)); chip(g, x0, y0 + 532, 300, 40, '#f59e0b', '분류  식당 · 식대', ss(5.1, 5.32, t));
  } else if (i === 1) { const ts = 5.5, te = 6.5; const p = ss(ts, te, t);
    const boxes = [{ x: 14, y: 40, w: 272, h: 222, l: '야경 96%', c: '#35e0ff', t0: 5.85 }, { x: 18, y: 148, w: 104, h: 64, l: '간판 91%', c: '#ffd23f', t0: 6.0 }, { x: 118, y: 270, w: 76, h: 112, l: '사람 98%', c: '#ff6fa8', t0: 6.15 }];
    if (t > ts && t < te + .3) beamAt(g, cx, cy, 300, 420, clamp(p), '53,224,255');
    for (const b of boxes) { const a = eOut((t - b.t0) / .25); if (a <= 0) continue; const w = b.w * (1.12 - .12 * a), h = b.h * (1.12 - .12 * a), bx = x0 + b.x + (b.w - w) / 2, by = y0 + b.y + (b.h - h) / 2; g.save(); g.globalAlpha = a; g.strokeStyle = b.c; g.lineWidth = 3; g.shadowColor = b.c; g.shadowBlur = 10; const k = 16;
      [[bx, by, 1, 1], [bx + w, by, -1, 1], [bx, by + h, 1, -1], [bx + w, by + h, -1, -1]].forEach(([px, py, sx, sy]) => { g.beginPath(); g.moveTo(px + sx * k, py); g.lineTo(px, py); g.lineTo(px, py + sy * k); g.stroke(); }); g.shadowColor = 'transparent';
      g.font = `800 18px ${FONT}`; const lw = g.measureText(b.l).width + 16; g.fillStyle = b.c; rr(g, bx, by - 26, lw, 24, 6); g.fill(); T(g, b.l, bx + 8, by - 14, `800 18px ${FONT}`, '#10142b', 'left', 'middle'); g.restore(); }
    chip(g, x0, y0 + 436, 300, 40, '#35b7d6', '#오사카', ss(6.05, 6.27, t)); chip(g, x0, y0 + 484, 300, 40, '#7B61FF', '#야경', ss(6.35, 6.57, t)); chip(g, x0, y0 + 532, 300, 40, '#ec4899', '#인물', ss(6.65, 6.87, t));
  } else { const ts = 6.5, te = 7.8; const p = ss(ts, te, t); const rows = HERO.docRows;
    for (const [ry, rh] of rows) { if (p * 420 > ry) { const a = ss(ry, ry + 40, p * 420); g.fillStyle = `rgba(245,158,11,${.22 * a})`; rr(g, x0 + 10, y0 + ry - 4, 280, rh + 8, 8); g.fill(); g.strokeStyle = `rgba(217,119,6,${.9 * a})`; g.lineWidth = 2.5; rr(g, x0 + 10, y0 + ry - 4, 280, rh + 8, 8); g.stroke(); } }
    if (t > ts && t < te + .3) beamAt(g, cx, cy, 300, 420, clamp(p), '245,158,11');
    chip(g, x0, y0 + 436, 300, 40, '#f59e0b', '요약 · 2026 정책보고서 초안', ss(7.2, 7.42, t), 19); chip(g, x0, y0 + 484, 300, 40, '#2563eb', '핵심 지표 3개 추출', ss(7.5, 7.72, t)); chip(g, x0, y0 + 532, 300, 40, '#16a34a', '일정 4건 감지', ss(7.8, 8.02, t));
  }
}
/* ----- S3 rename rows ----- */
function flapText(g, str, x, y, fs, t, t0, t1, maxW) {
  const n = str.length; g.font = `800 ${fs}px ${FONT}`; const ws = [...str].map(ch => g.measureText(ch).width + 3); let tot = ws.reduce((a, b) => a + b, 0) + n * 2; let sc = 1; if (tot > maxW) { sc = maxW / tot; }
  g.save(); g.translate(x, y); g.scale(sc, sc); let cx = 0; const th = fs * 1.38;
  for (let k = 0; k < n; k++) { const ch = str[k], w = ws[k]; const land = t0 + .1 + k * ((t1 - t0 - .18) / n); const fl = t < land; const dt = t - land;
    let sy = 1; if (dt >= 0 && dt < .12) sy = 1 - .75 * Math.sin(dt / .12 * Math.PI);
    g.save(); g.translate(cx + w / 2, th / 2); g.scale(1, sy);
    g.fillStyle = fl ? '#1d2540' : (dt < .25 ? '#dbe6ff' : '#eef3ff'); rr(g, -w / 2 - 1, -th / 2, w + 2, th, 6); g.fill();
    const gch = fl ? GLYPH[Math.floor(hash(Math.floor(t * 26) * 97 + k * 13) * GLYPH.length)] : ch;
    T(g, gch, 0, 2, `800 ${fs}px ${FONT}`, fl ? '#cfe0ff' : '#1d4fd8', 'center', 'middle'); g.restore(); cx += w + 2; }
  g.restore(); return Math.min(tot, maxW);
}
function drawRows(g, t) {
  const names = P.heroes.map(c => c);
  for (let i = 0; i < 3; i++) {
    const c = names[i], r = P.rename[i]; const y = ROW_Y[i]; const fly = Math.max(0, t - (14.0 + i * .12));
    const a0 = eBack((t - 9.0 - i * .1) / .4, 1.8) * (1 - ss(14.0 + i * .12, 14.4 + i * .12, t)); if (a0 <= 0) continue;
    g.save(); popScale(g, 500, y + ROW_H / 2, .92 + .08 * clamp(a0)); g.globalAlpha = clamp(a0);
    const act = t > r.t0 - .15 && t < r.t1 + .3; glass(g, 6, y, 988, ROW_H, 26, .9, act ? '#7B61FF' : 'rgba(120,140,200,.4)');
    if (act) { g.save(); g.strokeStyle = 'rgba(123,97,255,.35)'; g.lineWidth = 8; rr(g, 6, y, 988, ROW_H, 26); g.stroke(); g.restore(); }
    // thumb slot
    g.fillStyle = 'rgba(200,210,235,.35)'; rr(g, 40, y + 12, 130, 181, 14); g.fill();
    const done = t >= r.t1;
    T(g, '변경 전', 196, y + 38, `700 19px ${FONT}`, '#8a93aa', 'left', 'middle');
    const oldF = `700 28px ${FONT}`; g.font = oldF; const ow = g.measureText(c.name).width; T(g, c.name, 196, y + 76, oldF, done ? '#b3bace' : '#4a5470', 'left', 'middle');
    if (t > r.t0 - .05) { const lp = ss(r.t0 - .05, r.t0 + .3, t); g.strokeStyle = '#e5484d'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(196, y + 76); g.lineTo(196 + ow * lp, y + 76); g.stroke(); }
    T(g, '변경 후', 196, y + 112, `700 19px ${FONT}`, '#7B61FF', 'left', 'middle');
    if (t < r.t0) { T(g, 'AI가 이름을 짓는 중…', 196, y + 150, `700 26px ${FONT}`, '#9aa3b8', 'left', 'middle'); }
    else { flapText(g, c.newName, 196, y + 124, 34, t, r.t0, r.t1, 700); }
    // chips
    const tg = [['날짜', '#2563eb'], ['장소·내용', '#7B61FF'], ['금액', '#16a34a']]; const useTags = i === 0 ? [['날짜 12/09', '#2563eb'], ['장소 오사카', '#7B61FF'], ['내용 도톤보리', '#ec4899']] : i === 1 ? [['날짜 2026-12', '#2563eb'], ['분류 영수증', '#7B61FF'], ['금액 48,500원', '#16a34a']] : [['날짜 2026-12', '#2563eb'], ['내용 정책보고서', '#7B61FF'], ['버전 v3', '#f59e0b']];
    let cxs = 196; useTags.forEach((tt, k) => { const q = ss(r.t1 - .15 + k * .12, r.t1 + .1 + k * .12, t); g.font = `700 19px ${FONT}`; const w = g.measureText(tt[0]).width + 34; if (q > 0) { g.save(); popScale(g, cxs + w / 2, y + 177, eBack(q, 2)); pill(g, cxs, y + 162, w, 30, tt[1], tt[0], `700 19px ${FONT}`); g.restore(); } cxs += w + 10; });
    if (done) { const q = eBack((t - r.t1) / .3, 2.4); g.save(); popScale(g, 950, y + 40, q); g.fillStyle = '#16a34a'; g.beginPath(); g.arc(950, y + 40, 22, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(940, y + 40); g.lineTo(947, y + 47); g.lineTo(960, y + 32); g.stroke(); g.restore(); }
    g.restore();
  }
}
/* ----- S5 review table ----- */
function drawBin(g, x, y, t, open) {
  g.save(); g.translate(x, y); g.fillStyle = '#e8ecf7'; g.strokeStyle = '#8b97c0'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-34, -16); g.lineTo(34, -16); g.lineTo(28, 44); g.quadraticCurveTo(27, 50, 20, 50); g.lineTo(-20, 50); g.quadraticCurveTo(-27, 50, -28, 44); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#aab4d6'; g.lineWidth = 3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 12, -6); g.lineTo(i * 10, 40); g.stroke(); }
  g.save(); g.translate(-34, -18); g.rotate(-open * .5); g.fillStyle = '#dfe5f6'; g.strokeStyle = '#8b97c0'; g.lineWidth = 3; rr(g, -4, -10, 78, 12, 5); g.fill(); g.stroke(); rr(g, 24, -18, 22, 10, 4); g.fill(); g.stroke(); g.restore();
  g.restore();
}
function drawTable(g, t) {
  const a = eBack((t - 21.5) / .45, 1.6) * (1 - ss(26.35, 26.8, t)); if (a <= 0) return;
  g.save(); popScale(g, 500, 350, .9 + .1 * clamp(a)); g.globalAlpha = clamp(a);
  glass(g, 6, 6, 988, 684, 34, .9, 'rgba(120,140,200,.45)');
  T(g, '검수대', 190, 48, `800 30px ${FONT}`, '#1b2440', 'left', 'middle'); T(g, 'Pickle · 중복·흔들림·낡은 스크린샷 검사', 290, 49, `600 21px ${FONT}`, '#8a93aa', 'left', 'middle');
  const [mx, my] = toStage(L.slots[3].mx, L.slots[3].my);
  // bin
  const binX = 925, binY = 66; let bo = 0; for (const tt of P.cullDone) { const dt = t - tt; if (dt >= 0 && dt < .3) bo = Math.max(bo, Math.sin(dt / .3 * Math.PI)); }
  drawBin(g, binX, binY, t, bo);
  // group labels
  const sc = ss(22.4, 22.6, t); T(g, '연사 4장', 228, 112, `800 24px ${FONT}`, '#6b7590', 'left', 'middle'); T(g, '흔들린 사진', 228, 318, `800 24px ${FONT}`, '#6b7590', 'left', 'middle'); T(g, '낡은 스크린샷', 228, 490, `800 24px ${FONT}`, '#6b7590', 'left', 'middle');
  // featured
  for (const f of P.fl) {
    if (t < f.t0) continue; const c = f.c; const spr = c.spr; const sw = spr.w, sh = spr.h; const s = Math.min(f.w / sw, f.h / sh);
    let x = f.vx, y = f.vy, ss0 = s, rot = 0, al = 1;
    if (t < f.tLand) { const p = eOut((t - f.t0) / .42); const p0 = [mx, my], p2 = [f.vx, f.vy], p1 = [(mx + f.vx) / 2, Math.min(my, f.vy) - 140]; [x, y] = bez(p0, p1, p2, p); ss0 = lerp(.35, s, p); rot = lerp(-.6, 0, p); }
    const isBest = c.best;
    if (isBest && t >= f.tFly0) { const q = clamp((t - f.tFly0) / (P.tBestA - f.tFly0)); const [fx, fy] = toStage(L.slots[1].mx, L.slots[1].my); const p0 = [f.vx, f.vy], p2 = [fx, fy], p1 = [(f.vx + fx) / 2 - 100, Math.min(f.vy, fy) - 220]; [x, y] = bez(p0, p1, p2, Math.pow(q, 1.4)); ss0 = lerp(s * 1.12, s * .28, q); rot = lerp(0, .5, q); if (q >= 1) continue; }
    else if (!isBest && f.tBin && t >= f.tBin) { const q = clamp((t - f.tBin) / (f.tBinA - f.tBin)); const p0 = [f.vx, f.vy], p2 = [binX, binY + 6], p1 = [(f.vx + binX) / 2 + 40, Math.min(f.vy, binY) - 120]; [x, y] = bez(p0, p1, p2, Math.pow(q, 1.5)); ss0 = lerp(s, s * .22, q); rot = lerp(0, .9, q); al = 1 - ss(.8, 1, q); if (q >= 1) continue; }
    // best highlight
    const hl = isBest ? ss(P.tBest0, P.tBest0 + .2, t) : 0; if (isBest && hl > 0) { g.save(); g.shadowColor = '#fbbf24'; g.shadowBlur = 30 * hl; drawSpr(g, spr, x, y, rot, ss0 * (1 + .06 * hl), al); g.restore(); }
    drawSpr(g, spr, x, y, rot, ss0 * (1 + .06 * hl), al);
    const cw = spr.w * ss0, ch = spr.h * ss0;
    if (hl > 0) { g.save(); g.globalAlpha = hl; g.strokeStyle = '#f59e0b'; g.lineWidth = 6; rr(g, x - cw / 2 - 4, y - ch / 2 - 4, cw + 8, ch + 8, 12); g.stroke(); pill(g, x - 44, y - ch / 2 - 18, 88, 32, '#f59e0b', 'BEST', `800 20px ${FONT}`); g.restore(); }
    // scanning bar + score
    if (t >= f.tScore - .3 && t < f.tScore && t < (f.tBin || 99)) { const p = (t - (f.tScore - .3)) / .3; g.save(); g.strokeStyle = '#2563eb'; g.shadowColor = '#2563eb'; g.shadowBlur = 10; g.lineWidth = 3; g.beginPath(); g.moveTo(x - cw / 2, y - ch / 2 + p * ch); g.lineTo(x + cw / 2, y - ch / 2 + p * ch); g.stroke(); g.restore(); }
    if (t >= f.tScore && (!f.tBin || t < f.tBin) && !(isBest && t >= f.tFly0) && t >= f.tLand) {
      const q = eBack((t - f.tScore) / .22, 2.2); const col = isBest ? '#16a34a' : f.row === 'C' ? '#6b7280' : f.row === 'B' ? '#7c3aed' : '#d97706';
      const txt = f.row === 'C' ? '낡은 캡처' : (f.row === 'B' ? `선명도 ${f.score}점` : `선명도 ${f.score}점`); g.save(); popScale(g, x, y + ch / 2 + 21, q); pill(g, x - 76, y + ch / 2 + 4, 152, 34, col, txt, `800 21px ${FONT}`); g.restore(); }
    // stamp
    if (!isBest && f.tStamp && t >= f.tStamp && t < f.tBinA) {
      const q = clamp((t - f.tStamp) / .22); const sz = 1 + (1 - eOut(q)) * 1.1; const col = f.label === 'DUP' ? '#e03131' : f.label === 'BLUR' ? '#7c3aed' : '#4b5563';
      g.save(); g.translate(x, y); g.rotate(-.24 + rot); g.scale(sz, sz); g.globalAlpha = Math.min(1, q * 3) * al; g.strokeStyle = col; g.lineWidth = 5; g.fillStyle = 'rgba(255,255,255,.55)'; const sw2 = Math.max(70, cw * .78); rr(g, -sw2 / 2, -20, sw2, 40, 8); g.fill(); g.stroke(); T(g, f.label, 0, 2, `800 ${f.row === 'C' ? 24 : 28}px ${FONT}`, col, 'center', 'middle');
      if (q > .8 && t - f.tStamp < .4) { g.globalAlpha = (1 - (t - f.tStamp - .18) / .22) * .6; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 70 + (t - f.tStamp) * 140, 44 + (t - f.tStamp) * 90, 0, 0, 7); g.stroke(); }
      g.restore();
    }
  }
  // bulk stream
  for (const c of P.bulk) { if (t < c.tB0 || t >= c.tBA) continue; const q = (t - c.tB0) / (c.tBA - c.tB0); const p0 = [mx, my], p2 = [binX + c.bx * .3, binY + 8], p1 = [(mx + binX) / 2 + c.bx * 3, Math.min(my, binY) - 180]; const [x, y] = bez(p0, p1, p2, Math.pow(q, 1.25)); drawSpr(g, c.spr, x, y, q * 4 + c.id, lerp(.55, .18, q), 1 - ss(.85, 1, q)); }
  // +GB
  const gq = eBack((t - 25.9) / .4, 2.2); if (gq > 0) { g.save(); popScale(g, 560, 330, gq); g.shadowColor = 'rgba(22,163,74,.45)'; g.shadowBlur = 40; g.fillStyle = '#16a34a'; rr(g, 270, 270, 580, 130, 65); g.fill(); g.shadowColor = 'transparent'; T(g, '+4.2GB 확보', 560, 336, `800 78px ${FONT}`, '#fff', 'center', 'middle'); T(g, '중복·흔들림 38장 정리 완료', 560, 440, `800 32px ${FONT}`, '#1b2440', 'center', 'middle'); g.restore();
    for (let i = 0; i < 10; i++) { const d = t - 25.95; if (d < 0 || d > .7) continue; const ang = i / 10 * 6.283, r1 = 110 + d * 300; g.save(); g.globalAlpha = 1 - d / .7; g.fillStyle = ['#fbbf24', '#34d399', '#60a5fa'][i % 3]; g.translate(560 + Math.cos(ang) * r1 * 1.6, 335 + Math.sin(ang) * r1 * .8); g.rotate(ang + d * 5); g.fillRect(-7, -3, 14, 6); g.restore(); } }
  g.restore();
}
/* ----- S6 finder ----- */
function drawFinder(g, t, opt) {
  const a = eBack((t - 26.75) / .45, 1.8); if (a <= 0) return;
  const q = opt.q != null ? opt.q : autoQuery(t);
  g.save(); popScale(g, 500, 170, .9 + .1 * clamp(a)); g.globalAlpha = clamp(a);
  glass(g, 20, 4, 960, 366, 26, .95, 'rgba(120,140,200,.45)');
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(52 + i * 28, 32, 9, 0, 7); g.fill(); });
  T(g, 'agent-finder-sorter — 검색', 500, 33, `700 22px ${FONT}`, '#4a5470', 'center', 'middle');
  // search field
  g.fillStyle = '#eef1f9'; rr(g, 44, 58, 912, 56, 16); g.fill(); g.strokeStyle = q ? '#2563eb' : 'rgba(120,140,200,.5)'; g.lineWidth = q ? 2.6 : 1.5; rr(g, 44, 58, 912, 56, 16); g.stroke();
  g.strokeStyle = '#6b7590'; g.lineWidth = 3; g.beginPath(); g.arc(76, 85, 9, 0, 7); g.moveTo(83, 92); g.lineTo(92, 101); g.stroke();
  const qq = q || ''; if (qq) T(g, qq, 108, 87, `700 32px ${FONT}`, '#1b2440', 'left', 'middle'); else T(g, '검색', 108, 87, `500 28px ${FONT}`, '#9aa3b8', 'left', 'middle');
  g.font = `700 32px ${FONT}`; const tw = qq ? g.measureText(qq).width : 0; if (opt.focus || (t < 28.5 && t > 27.2) || opt.q != null) { if (Math.floor(t * 2.4) % 2 === 0 || opt.q != null) { g.fillStyle = '#2563eb'; g.fillRect(110 + tw, 70, 3, 32); } }
  const matches = FILES.filter(f => fileMatch(f, qq)); const showN = 5; const order = [...matches, ...FILES.filter(f => !fileMatch(f, qq))].slice(0, showN);
  const spd = qq === '오사카 영수증' || opt.q != null ? 1 : 1; const found = matches.length;
  if (qq.length >= 1) { const w = 230; const k = opt.q != null ? 1 : eBack((t - 28.5) / .3, 2.4); if (k > 0 && (qq === SEARCH_Q || opt.q != null)) { g.save(); popScale(g, 956 - w / 2, 86, k); pill(g, 956 - w - 6, 66, w, 40, '#16a34a', `0.2초 · ${found}개 찾음`, `800 21px ${FONT}`); g.restore(); } }
  order.forEach((f, i) => { const y = 126 + i * 47; const m = fileMatch(f, qq); const hl = qq && m ? 1 : 0; const lit = opt.q != null ? 1 : ss(28.5, 28.75, t);
    g.save(); g.globalAlpha = (qq && !m) ? .26 : 1; if (hl) { g.fillStyle = `rgba(250,204,21,${.34 * (qq === SEARCH_Q && opt.q == null ? lit : 1)})`; rr(g, 40, y, 920, 43, 12); g.fill(); g.fillStyle = '#f59e0b'; rr(g, 40, y + 5, 6, 33, 3); g.fill(); }
    g.fillStyle = f.c; rr(g, 60, y + 10, 22, 24, 5); g.fill(); T(g, f.n, 98, y + 22, `700 25px ${FONT}`, '#1b2440', 'left', 'middle'); T(g, f.sz, 940, y + 22, `500 20px ${MONO}`, '#8a93aa', 'right', 'middle'); g.restore(); });
  if (qq && !found) T(g, '검색 결과가 없습니다', 500, 230, `700 26px ${FONT}`, '#8a93aa', 'center', 'middle');
  g.restore();
  // stats card
  const sa = eBack((t - 27.5) / .45, 1.7); if (sa > 0) { g.save(); popScale(g, 500, 470, .92 + .08 * clamp(sa)); g.globalAlpha = clamp(sa);
    glass(g, 20, 384, 960, 212, 28, .95, 'rgba(120,140,200,.45)');
    const cnt = Math.round(260 * eOut((t - 27.55) / .9)); T(g, '정리 완료', 56, 426, `800 28px ${FONT}`, '#6b7590', 'left', 'middle');
    T(g, String(cnt), 56, 498, `800 92px ${FONT}`, '#16a34a', 'left', 'middle'); g.font = `800 92px ${FONT}`; const w1 = g.measureText(String(cnt)).width; T(g, ' / 260', 56 + w1, 508, `800 52px ${FONT}`, '#9aa3b8', 'left', 'middle');
    g.fillStyle = '#e6ebf6'; rr(g, 56, 556, 888, 14, 7); g.fill(); const gr = g.createLinearGradient(56, 0, 944, 0); gr.addColorStop(0, '#34d399'); gr.addColorStop(1, '#16a34a'); g.fillStyle = gr; rr(g, 56, 556, 888 * cnt / 260, 14, 7); g.fill();
    const chips = [['중복·흔들림 38장 제거', '#e5484d', 28.9], ['저장공간 +4.2GB', '#16a34a', 29.2], ['영수증 27장 자동 합산', '#2563eb', 29.5]];
    // chips row inside card right side
    chips.forEach((c, i) => { const k = eBack((t - c[2]) / .3, 2.4); if (k <= 0) return; const y = 410 + i * 52; g.save(); popScale(g, 760, y + 21, k); g.globalAlpha = clamp(k); g.font = `800 24px ${FONT}`; const w = 330; g.fillStyle = shade(c[1], .88); rr(g, 600, y, w, 42, 21); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.arc(624, y + 21, 7, 0, 7); g.fill(); T(g, c[0], 644, y + 22, `800 24px ${FONT}`, shade(c[1], -.35), 'left', 'middle'); g.restore(); });
    g.restore(); }
  // CTA
  const ca = eBack((t - 30.6) / .4, 2.2); if (ca > 0) { g.save(); popScale(g, 500, 650, ca * (1 + .012 * Math.sin(t * 6))); const gr = g.createLinearGradient(20, 0, 980, 0); gr.addColorStop(0, '#2563eb'); gr.addColorStop(1, '#7B61FF'); g.shadowColor = 'rgba(37,99,235,.4)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = gr; rr(g, 20, 612, 960, 76, 38); g.fill(); g.shadowColor = 'transparent';
    T(g, "댓글에 '정리' 남기면 전체 HTML 모션 파일 드려요", 500, 651, `800 30px ${FONT}`, '#fff', 'center', 'middle'); g.restore(); }
}
