'use strict';
/* render: pure function of t */
let G, L, P, DECK, WALL;
const FONT = 'Pretendard, "Apple SD Gothic Neo", sans-serif', MONO = '"IBM Plex Mono", monospace';
function shade(hex, a) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = a < 0 ? 0 : 255, k = Math.abs(a); r = Math.round(r + (m - r) * k); g = Math.round(g + (m - g) * k); b = Math.round(b + (m - b) * k); return `rgb(${r},${g},${b})`; }
function T(g, s, x, y, font, col, al = 'left', bl = 'alphabetic') { g.font = font; g.fillStyle = col; g.textAlign = al; g.textBaseline = bl; g.fillText(s, x, y); }
function glass(g, x, y, w, h, r, a = .88, stroke = 'rgba(120,140,200,.35)', sh = true) { g.save(); if (sh) { g.shadowColor = 'rgba(30,45,90,.22)'; g.shadowBlur = 24; g.shadowOffsetY = 8; } g.fillStyle = `rgba(255,255,255,${a})`; rr(g, x, y, w, h, r); g.fill(); g.restore(); g.lineWidth = 1.5; g.strokeStyle = stroke; rr(g, x, y, w, h, r); g.stroke(); }
function pill(g, x, y, w, h, fill, txt, font, col = '#fff', al = 'center') { g.fillStyle = fill; rr(g, x, y, w, h, h / 2); g.fill(); if (txt) T(g, txt, al === 'center' ? x + w / 2 : x + 14, y + h / 2 + 1, font, col, al, 'middle'); }
function popScale(g, cx, cy, s) { g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); }

function setupRender(ctx, layout, deck) {
  G = ctx; L = layout; DECK = deck; P = buildPlan(L, deck);
  buildWall(); window.__P = P;
  P.arrBadge = [P.arr[0], P.arr[1], P.arr[2], deck.filter(c => c.cat === 3 && !c.best).map(c => c.tA).sort((a, b) => a - b)];
  P.arrAll = [...P.arr[0], ...P.arr[1], ...P.arr[2]].sort((a, b) => a - b);
  return P;
}
function buildWall() {
  const c = mkCanvas(L.W, L.H), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, L.W * .6, L.H); gr.addColorStop(0, '#d9e8ff'); gr.addColorStop(.45, '#ece4ff'); gr.addColorStop(1, '#ffe6d4'); g.fillStyle = gr; g.fillRect(0, 0, L.W, L.H);
  [[.15, .12, .5, 'rgba(120,170,255,.45)'], [.9, .35, .45, 'rgba(255,170,220,.35)'], [.3, .85, .55, 'rgba(255,200,150,.5)'], [.8, .95, .4, 'rgba(150,200,255,.35)']].forEach(([x, y, r, col]) => { const rg = g.createRadialGradient(x * L.W, y * L.H, 0, x * L.W, y * L.H, r * Math.max(L.W, L.H)); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, L.W, L.H); });
  WALL = c;
}
/* ---------- helpers ---------- */
function drawSpr(g, spr, x, y, rot, sc, al = 1) {
  const w = (spr.w + 2 * PADC) * sc, h = (spr.h + 2 * PADC) * sc; g.save(); g.translate(x, y); g.rotate(rot); if (al < 1) g.globalAlpha = al; g.drawImage(spr.c, -w / 2, -h / 2, w, h); g.restore();
}
function cardState(c, t) {
  if (c.hero && t >= c.tLift) return null;
  if (t >= c.tMag0) return null;
  if (c.tdrop >= 0 && t < c.tdrop) return null;
  let x, y, r, s = 1, q = ss(c.tcomp, c.tcomp + .6, t); q = eOut(q);
  x = lerp(c.x0, c.x1, q); y = lerp(c.y0, c.y1, q); r = lerp(c.r0, c.r1, q);
  if (c.tdrop >= 0 && t < c.tdrop + .55) { const p = (t - c.tdrop) / .55; y = lerp(-240, y, eBounce(p)); r += (1 - p) * 2.2; s = 1.08; }
  const jig = 1 - ss(2.4, 3.0, t); if (jig > 0) { x += Math.sin(t * 7.3 + c.id * 1.7) * 1.6 * jig; y += Math.cos(t * 6.1 + c.id) * 1.2 * jig; r += Math.sin(t * 3 + c.id) * .01 * jig; }
  return { x, y, r, s };
}
function bez(p0, p1, p2, t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
function countLE(arr, t) { let n = 0; for (let i = 0; i < arr.length; i++) { if (arr[i] <= t) n++; else break; } return n; }

/* ---------- main ---------- */
function render(t, opt = {}) {
  const g = G; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  const dpr = g.canvas.width / L.W; g.scale(dpr, dpr);
  // camera
  g.save();
  let zoom = 1, zcx = L.stage.x + 500 * L.stage.s, zcy = L.stage.y + 350 * L.stage.s;
  zoom += .05 * ss(21.5, 25.5, t) * (1 - ss(26.2, 26.7, t));
  if (zoom !== 1) { g.translate(zcx, zcy); g.scale(zoom, zoom); g.translate(-zcx, -zcy); }
  const shk = Math.max(0, 1 - t / 3.0) * 2.6; if (shk > 0) g.translate(Math.sin(t * 53) * shk, Math.cos(t * 41) * shk);
  g.drawImage(WALL, -20, -20, L.W + 40, L.H + 40);
  drawDock(g);
  drawPile(g, t);
  drawDim(g, t);
  drawFolders(g, t);
  g.save(); g.translate(L.stage.x, L.stage.y); g.scale(L.stage.s, L.stage.s); drawStage(g, t, opt); g.restore();
  drawAgents(g, t);
  drawParticles(g, t);
  g.restore();
  drawMenuBar(g, t); drawNotifs(g, t);
  if (!opt.nocap) { drawCaption(g, t); drawChip(g, t); }
  for (const b of P.bub) if (b.top && t >= b.t0 && t <= b.t1) { const p = agentPose(b.a, t); if (p) drawBubble(g, b, p, t); }
}

/* ---------- pile ---------- */
function drawPile(g, t) {
  const ord = P.order;
  for (let i = 0; i < ord.length; i++) {
    const c = ord[i], st = cardState(c, t); if (!st) continue;
    drawSpr(g, c.spr, st.x, st.y, st.r, c.sc * st.s);
    // scan flash (S2)
    const ds = t - c.tScan; if (ds > 0 && ds < .9 && t > 3.6 && t < 9.2) {
      const w = (c.spr.w) * c.sc, h = (c.spr.h) * c.sc; g.save(); g.translate(st.x, st.y); g.rotate(st.r);
      const a = ds < .3 ? 1 - ds / .3 : 0; if (a > 0) { g.fillStyle = `rgba(59,130,246,${.42 * a})`; rr(g, -w / 2, -h / 2, w, h, 8); g.fill(); }
      const sw = ds / .3; if (ds < .3) { g.strokeStyle = `rgba(37,99,235,${.9 * (1 - ds / .3)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(-w / 2, -h / 2 + sw * h); g.lineTo(w / 2, -h / 2 + sw * h); g.stroke(); }
      if (ds > .15 && ds < .9) { const p = ss(.15, .3, ds) * (1 - ss(.65, .9, ds)); g.globalAlpha = p; g.fillStyle = '#16a34a'; g.beginPath(); g.arc(w / 2 - 6, -h / 2 + 6, 9 * (.6 + .4 * p), 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(w / 2 - 10, -h / 2 + 6); g.lineTo(w / 2 - 7, -h / 2 + 9.5); g.lineTo(w / 2 - 2, -h / 2 + 2.5); g.stroke(); }
      g.restore();
    }
    const dr = t - c.tRen; if (dr > 0 && dr < .55 && t > 9.2 && t < 14.4) {
      const w = (c.spr.w) * c.sc, h = (c.spr.h) * c.sc; g.save(); g.translate(st.x, st.y); g.rotate(st.r); const p = dr / .55;
      g.strokeStyle = `rgba(124,92,255,${.85 * (1 - p)})`; g.lineWidth = 3; rr(g, -w / 2 - p * 6, -h / 2 - p * 6, w + p * 12, h + p * 12, 10); g.stroke();
      g.globalAlpha = Math.sin(p * Math.PI); pill(g, -22, -8, 44, 17, '#7B61FF', 'Aa', '800 11px ' + FONT); g.restore();
    }
  }
  // flights
  for (let i = 0; i < ord.length; i++) {
    const c = ord[i]; if (!c.trip || t < c.tMag0 || t >= c.tA) continue; const Tr = c.trip, a = Tr.a;
    const hand = [Tr.hx + c.stackOff[0], Tr.hy + c.stackOff[1]];
    const sl = L.slots[a]; const tgt = [sl.mx, sl.my];
    let x, y, r, s = c.sc, al = 1;
    if (t < c.tMag1) { const p = eOut((t - c.tMag0) / (c.tMag1 - c.tMag0)); x = lerp(c.x1, hand[0], p); y = lerp(c.y1, hand[1], p) - Math.sin(p * Math.PI) * 24; r = lerp(c.r1, c.k * .13 - .3, p); s = c.sc * (1 + .12 * Math.sin(p * Math.PI)); }
    else if (t < c.tL) { const wob = Math.sin((t - c.tMag1) * 30 + c.k) * 2; x = hand[0]; y = hand[1] + wob; r = c.k * .13 - .3; s = c.sc * .95; }
    else { const p = (t - c.tL) / (c.tA - c.tL); const mid = [(hand[0] + tgt[0]) / 2 + c.side, Math.min(hand[1], tgt[1]) - c.arc]; const pp = Math.pow(p, 1.35); [x, y] = bez(hand, mid, tgt, pp); r = lerp(c.k * .13 - .3, c.spin, p); s = c.sc * lerp(.95, .5, p); al = 1;
      for (let gh = 3; gh >= 1; gh--) { const pg = clamp(p - .06 * gh); if (pg <= 0) continue; const [gx, gy] = bez(hand, mid, tgt, Math.pow(pg, 1.35)); drawSpr(g, c.spr, gx, gy, lerp(c.k * .13 - .3, c.spin, pg), c.sc * lerp(.95, .5, pg) * .96, .2 / gh + .05); } }
    drawSpr(g, c.spr, x, y, r, s, al);
  }
}
function drawDim(g, t) {
  const a = .5 * ss(3.5, 3.9, t) * (1 - ss(14.0, 14.5, t)); if (a <= 0) return;
  g.fillStyle = `rgba(232,239,255,${a})`; g.fillRect(-20, -20, L.W + 40, L.H + 40);
}

/* ---------- folders ---------- */
function bounceOf(arr, t) { let b = 0; for (let i = 0; i < arr.length; i++) { const dt = t - arr[i]; if (dt >= 0 && dt < .45) b += Math.exp(-dt * 12) * Math.cos(dt * 40) * .55; } return clamp(b, -.35, 1.1); }
function folderGeom(a, t) {
  const s = L.slots[a], k = L.k; const pop = eBack((t - 3.0 - a * .1) / .5, 2.4);
  return { s, pop, b: bounceOf(P.arrBadge[a], t) };
}
function drawFolders(g, t) {
  if (t < 3.0) return;
  for (let a = 0; a < 4; a++) {
    const { s, pop, b } = folderGeom(a, t); if (pop <= 0) continue; const col = AGC[a];
    g.save(); const cx = s.fx + s.fw / 2, cy = s.fy + s.fh; g.translate(cx, cy); g.scale(pop * (1 + .06 * b), pop * (1 - .09 * b)); g.translate(-cx, -cy);
    // glass dock behind
    // back
    g.fillStyle = shade(col, -.22); rr(g, s.fx, s.fy + s.fh * .1, s.fw, s.fh * .9, 18); g.fill(); rr(g, s.fx, s.fy, s.fw * .42, s.fh * .22, 11); g.fill();
    g.restore();
  }
  // in-flight cards are drawn in drawPile (before this), so folder fronts cover the landing
  for (let a = 0; a < 4; a++) {
    const { s, pop, b } = folderGeom(a, t); if (pop <= 0) continue; const col = AGC[a];
    g.save(); const cx = s.fx + s.fw / 2, cy = s.fy + s.fh; g.translate(cx, cy); g.scale(pop * (1 + .06 * b), pop * (1 - .09 * b)); g.translate(-cx, -cy);
    g.save(); g.shadowColor = 'rgba(20,30,70,.35)'; g.shadowBlur = 20; g.shadowOffsetY = 8;
    const gr = g.createLinearGradient(0, s.fy + s.fh * .3, 0, s.fy + s.fh); gr.addColorStop(0, shade(col, .28)); gr.addColorStop(1, col); g.fillStyle = gr; rr(g, s.fx, s.fy + s.fh * .3, s.fw, s.fh * .7, 18); g.fill(); g.restore();
    g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, s.fx + 8, s.fy + s.fh * .3 + 2, s.fw - 16, 3, 2); g.fill();
    // label
    let fs = 25 * L.fs; g.font = `800 ${fs}px ${FONT}`; const tw = g.measureText(FNAME[a]).width; if (tw > s.fw - 26) fs = fs * (s.fw - 26) / tw;
    T(g, FNAME[a], s.fx + s.fw / 2, s.fy + s.fh * .73, `800 ${fs}px ${FONT}`, '#fff', 'center', 'middle');
    // badge
    const n = countLE(P.arrBadge[a], t); const bs = 1 + .35 * Math.max(0, b);
    g.save(); g.translate(s.fx + s.fw - 8, s.fy + 12); g.scale(bs, bs); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill();
    T(g, String(n), 0, 1, `800 ${n > 99 ? 20 : 24}px ${FONT}`, '#fff', 'center', 'middle'); g.restore();
    g.restore();
  }
}

/* ---------- agents ---------- */
function agentPose(a, t) {
  const segs = P.ag[a]; let s = null; for (let i = segs.length - 1; i >= 0; i--) { if (t >= segs[i].t0) { s = segs[i]; break; } }
  if (!s) return null;
  const k = L.k; let x, y, sx = 1, sy = 1, rot = 0, st = 0, dx = 0, dy = 0, fx = 'idle', landing = null;
  const q = clamp((t - s.t0) / Math.max(1e-6, s.t1 - s.t0));
  if (s.type === 'pop') {
    const p = q; const land = .42;
    if (p < land) { const f = eIn(p / land); x = s.x; y = s.y - (1 - f) * 560; sy = 1 + .18 * f; sx = 1 - .08 * f; }
    else { const u = (p - land) / (1 - land); x = s.x; y = s.y; const e = Math.exp(-u * 5) * Math.cos(u * 15); sy = 1 - .3 * e; sx = 1 + .22 * e; }
  } else if (s.type === 'run') {
    const p = eIO(q); x = lerp(s.x0, s.x1, p); y = lerp(s.y0, s.y1, p); const dist = Math.hypot(s.x1 - s.x0, s.y1 - s.y0); const dur = s.t1 - s.t0;
    const bell = Math.sin(Math.PI * q); y -= Math.min(60, dist * .09) * bell; st = clamp(dist / dur / 2200) * bell; dx = (s.x1 - s.x0); dy = (s.y1 - s.y0);
    sx = 1 - .1 * st; sy = 1 + .2 * st; rot = clamp(dx / (dist + 1)) * .16 * bell * (dist > 8 ? 1 : 0);
    if (q > .86) { const u = (q - .86) / .14; sy *= 1 - .12 * Math.sin(u * Math.PI); sx *= 1 + .1 * Math.sin(u * Math.PI); }
  } else {
    x = s.x ?? s.x1; y = s.y ?? s.y1; fx = s.fx || 'idle';
    const bob = Math.sin(t * 5.2 + a) * 2.2; y += bob * .5;
    if (fx === 'crouch') { const c = Math.sin(Math.PI * clamp(q)); sy = 1 - .26 * c; sx = 1 + .2 * c; }
    else if (fx === 'throw') { const u = clamp(q * 1.5); const c = Math.sin(Math.PI * u); sy = 1 + .2 * c; sx = 1 - .1 * c; y -= 26 * c; rot = -.12 * c; }
    else if (fx === 'cheer') { const per = .6, u = (((t - s.t0) / per) % 1 + 1) % 1; const h = Math.abs(Math.sin(Math.PI * u)) * 22 * k; y -= h; if (u < .12 || u > .92) { sy = .92; sx = 1.06; } rot = Math.sin(t * 6 + a * 2) * .05; }
    else if (fx === 'scan') { rot = Math.sin(t * 7 + a) * .05; y -= Math.abs(Math.sin(t * 4)) * 6; }
    else if (fx === 'type') { const u = (((t - s.t0) / .24) % 1 + 1) % 1; y -= Math.abs(Math.sin(Math.PI * u)) * 12; rot = Math.sin(t * 9) * .06; }
  }
  return { x, y, sx, sy, rot, st, dx, dy, fx, seg: s, q };
}
function drawAgents(g, t) {
  // draw order by y
  const poses = []; for (let a = 0; a < 4; a++) { const p = agentPose(a, t); if (p) poses.push([a, p]); }
  poses.sort((p, q) => p[1].y - q[1].y);
  for (const [a, p] of poses) drawAgent(g, a, p, t);
  for (const b of P.bub) if (!b.top && t >= b.t0 && t <= b.t1) { const p = agentPose(b.a, t); if (p) drawBubble(g, b, p, t); }
}
function drawAgent(g, a, p, t) {
  const im = CHARS[AG_KEYS[a]]; if (!im) return; const h = L.ah, w = h * im.width / im.height;
  const gy = p.seg.type === 'run' ? lerp(p.seg.y0, p.seg.y1, eIO(p.q)) : (p.seg.type === 'pop' ? p.seg.y : (p.seg.y ?? p.seg.y1));
  const lift = clamp((gy - p.y) / 90);
  // shadow
  g.save(); g.fillStyle = `rgba(30,40,80,${.22 * (1 - .5 * lift)})`; g.beginPath(); g.ellipse(p.x, gy + 2, w * .36 * (1 - .25 * lift), 9 * (1 - .3 * lift), 0, 0, 7); g.fill(); g.restore();
  // speed lines
  if (p.st > .3) { const d = Math.hypot(p.dx, p.dy) || 1, ux = p.dx / d, uy = p.dy / d; g.save(); g.strokeStyle = `rgba(80,100,200,${.55 * p.st})`; g.lineWidth = 4; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const ox = -uy * (i - 1.5) * 26, oy = ux * (i - 1.5) * 26; const sx0 = p.x - ux * 40 + ox, sy0 = p.y - h * .5 - uy * 40 + oy; g.beginPath(); g.moveTo(sx0, sy0); g.lineTo(sx0 - ux * (60 + i * 14), sy0 - uy * (60 + i * 14)); g.stroke(); } g.restore(); }
  // dust at landing
  if (p.seg.type === 'run') { /* handled below by previous-run lookup */ }
  g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(p.sx, p.sy); g.drawImage(im, -w / 2, -h, w, h); g.restore();
  // tools
  if (p.fx === 'scan') { const mx = p.x + w * .42, my = p.y - h * .5 + Math.sin(t * 6 + a) * 5; g.save(); g.strokeStyle = AGC[a]; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + 16, my + 16); g.lineTo(mx + 36, my + 40); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(mx, my, 22, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(mx, my, 22, 0, 7); g.stroke(); g.restore(); }
  // magnet ring (S4 crouch)
  if (p.fx === 'crouch' && p.seg.t0 > 14) { const u = p.q; g.save(); g.strokeStyle = AGC[a]; g.globalAlpha = .6 * (1 - u); g.lineWidth = 5; g.beginPath(); g.ellipse(p.x, p.y - h * .55, 90 * (1 - .6 * u), 52 * (1 - .6 * u), 0, 0, 7); g.stroke(); g.restore(); }
  // dust puffs after any run
  const segs = P.ag[a]; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (s.type === 'run' && t >= s.t1 && t < s.t1 + .3 && Math.hypot(s.x1 - s.x0, s.y1 - s.y0) > 60) { const u = (t - s.t1) / .3; g.save(); g.globalAlpha = .5 * (1 - u); g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const ang = Math.PI + k / 4 * Math.PI; g.beginPath(); g.arc(s.x1 + Math.cos(ang) * (18 + 36 * u), s.y1 - 4 + Math.sin(ang) * (8 + 10 * u) * -1, 6 + 8 * u, 0, 7); g.fill(); } g.restore(); break; } if (s.t0 > t) break; }
}
function drawBubble(g, b, p, t) {
  const im = CHARS[AG_KEYS[b.a]]; const k = clamp((t - b.t0) / .14), o = 1 - clamp((t - (b.t1 - .15)) / .15); const sc = eBack(k, 2.2) * (o > 0 ? 1 : 0); if (sc <= 0) return;
  const f = 26 * L.fs; g.font = `800 ${f}px ${FONT}`; const w = g.measureText(b.text).width + 36, h = f + 24;
  const x = Math.min(L.W - w / 2 - 18, Math.max(w / 2 + 18, p.x + (b.top ? -40 : 0))), y = Math.max(p.y - L.ah * p.sy - 22 + (b.top ? 30 : 0), b.top ? (L.ratio === '9:16' ? 484 : 0) : -1e9); g.save(); g.globalAlpha = Math.min(1, o); g.translate(x, y); g.scale(sc, sc);
  g.shadowColor = 'rgba(30,45,90,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = '#fff'; rr(g, -w / 2, -h, w, h, h / 2); g.fill(); g.beginPath(); g.moveTo(-10, -2); g.lineTo(0, 12); g.lineTo(10, -2); g.fill(); g.shadowColor = 'transparent';
  T(g, b.text, 0, -h / 2 + 1, `800 ${f}px ${FONT}`, AGC[b.a], 'center', 'middle'); g.restore();
}

/* ---------- particles / confetti ---------- */
function drawParticles(g, t) {
  if (t >= 29.4) {
    const R = mulberry32(99); const cols = ['#3B82F6', '#7B61FF', '#F59E0B', '#EF4444', '#22C55E', '#EC4899'];
    for (let i = 0; i < 90; i++) { const t0 = 29.4 + R() * .6, x0 = R() * L.W, vy = 220 + R() * 380, vx = (R() - .5) * 140, rot = R() * 6, w = 8 + R() * 10, col = cols[i % 6], ph = R() * 6;
      const d = t - t0; if (d < 0) continue; const y = -40 + vy * d + 40 * d * d, x = x0 + vx * d + Math.sin(d * 4 + ph) * 24; if (y > L.H + 30) continue;
      g.save(); g.translate(x, y); g.rotate(rot + d * 5); g.fillStyle = col; g.fillRect(-w / 2, -w / 4, w, w / 2); g.restore(); }
  }
  // clap bursts
  [[29.55, 0, 1], [30.15, 2, 3], [30.75, 1, 2]].forEach(([tc, a, b]) => { const d = t - tc; if (d < 0 || d > .5) return; const pa = agentPose(a, tc), pb = agentPose(b, tc); if (!pa || !pb) return; const cx = (pa.x + pb.x) / 2, cy = L.home[a].y - L.ah * .55;
    for (let i = 0; i < 8; i++) { const ang = i / 8 * 6.283; const r1 = 20 + d * 190; g.save(); g.globalAlpha = 1 - d / .5; g.fillStyle = ['#F59E0B', '#3B82F6', '#EF4444', '#7B61FF'][i % 4]; g.translate(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); g.rotate(ang + d * 6); g.fillRect(-6, -2.5, 12, 5); g.restore(); } });
}

/* ---------- menu bar / notifs / caption / chip ---------- */
function drawMenuBar(g, t) {
  g.fillStyle = 'rgba(245,247,255,.8)'; g.fillRect(0, 0, L.W, 52); g.fillStyle = 'rgba(120,130,170,.25)'; g.fillRect(0, 52, L.W, 1);
  const f = 22; T(g, '', 20, 28, f + 'px ' + FONT, '#1b2440', 'left', 'middle');
  g.fillStyle = '#1b2440'; g.beginPath(); g.arc(34, 27, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(245,247,255,1)'; g.beginPath(); g.arc(40, 22, 5, 0, 7); g.fill();
  T(g, 'Finder', 64, 28, `800 ${f}px ${FONT}`, '#1b2440', 'left', 'middle');
  if (L.W > 1500) ['파일', '편집', '보기', '이동', '윈도우', '도움말'].forEach((s, i) => T(g, s, 160 + i * 66, 28, `500 ${f}px ${FONT}`, '#1b2440', 'left', 'middle'));
  else ['파일', '편집', '보기'].forEach((s, i) => T(g, s, 156 + i * 60, 28, `500 ${f}px ${FONT}`, '#1b2440', 'left', 'middle'));
  T(g, '12월 22일 (화) 오후 3:12', L.W - 22, 28, `600 ${f}px ${FONT}`, '#1b2440', 'right', 'middle');
}
function drawNotifs(g, t) {
  const items = [{ t0: -.6, tit: '저장 공간 부족', sub: '남은 용량 0.4GB · 파일을 정리하세요', ic: '#ef4444' }, { t0: .45, tit: 'iCloud 저장 공간이 가득 찼습니다', sub: '사진 1,420장 백업이 중단되었습니다', ic: '#f59e0b' }];
  const w = L.ratio === '9:16' ? 660 : 640, h = 78; items.forEach((it, i) => {
    const tin = t - it.t0, tout = t - (2.9 + i * .1); if (tin < 0 || tout > .35) return;
    const px = L.ratio === '9:16' ? L.W - w - 18 : 1200; const x0 = L.W + 20; const x = lerp(x0, px, spring(tin / .55, 7, 12)) + eIn(tout / .35) * 800; const y = L.notif.y + 4 + i * (h + 10);
    g.save(); glass(g, x, y, w, h, 20, .94, 'rgba(120,140,200,.4)');
    g.fillStyle = it.ic; g.beginPath(); g.arc(x + 40, y + h / 2, 22, 0, 7); g.fill(); T(g, '!', x + 40, y + h / 2 + 1, `800 28px ${FONT}`, '#fff', 'center', 'middle');
    T(g, it.tit, x + 78, y + 32, `800 25px ${FONT}`, '#1b2440', 'left', 'alphabetic'); T(g, it.sub, x + 78, y + 61, `500 20px ${FONT}`, '#6b7590', 'left', 'alphabetic'); g.restore(); });
}
const CAPS = [
  { t0: 0, t1: 1.75, text: '파일 260개, 사진 1,420장…', kw: '260개', kc: '#e5484d', alert: true },
  { t0: 1.75, t1: 3.5, text: '이걸 아직도 손으로 정리해요?', kw: '손으로', kc: '#e5484d', alert: true },
  { t0: 3.5, t1: 9.0, tag: '1단계', text: 'AI가 파일 속을 직접 읽습니다', kw: '직접 읽습니다', kc: '#2563eb' },
  { t0: 9.0, t1: 14.5, tag: '2단계', text: '날짜·내용·금액까지 이름으로 자동 변환', kw: '이름으로 자동 변환', kc: '#7B61FF' },
  { t0: 14.5, t1: 21.5, tag: '3단계', text: '4명의 AI가 동시에 폴더별 자동 분류', kw: '동시에', kc: '#d97706' },
  { t0: 21.5, t1: 26.5, tag: '4단계', text: '중복·흔들린 사진 38장 정리, 4.2GB 확보', kw: '4.2GB 확보', kc: '#dc2626' },
  { t0: 26.5, t1: 30.0, tag: '5단계', text: '검색 0.2초, 완벽한 디지털 서재', kw: '0.2초', kc: '#16a34a' },
  { t0: 30.0, t1: 32.01, text: '당신의 2시간, AI는 30초.', kw: 'AI는 30초.', kc: '#2563eb', big: true }
];
function drawCaption(g, t) {
  const c = CAPS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const tin = t - c.t0, tout = c.t1 - t; const a = (c.t0 === 0 ? 1 : eOut(tin / .22)) * (c.t1 >= 32 ? 1 : clamp(tout / .12)); if (a <= 0) return;
  const maxW = L.cap.w - 70; let f = L.cap.f * (c.big ? 1.12 : 1); g.font = `800 ${f}px ${FONT}`; let lines = [c.text];
  while (g.measureText(c.text).width > maxW && f > L.cap.f * .72) { f -= 2; g.font = `800 ${f}px ${FONT}`; }
  if (g.measureText(c.text).width > maxW) { const sp = c.text.split(' '); let best = 1e9, bi = 1; for (let i = 1; i < sp.length; i++) { const a1 = sp.slice(0, i).join(' '), b1 = sp.slice(i).join(' '); const m = Math.max(g.measureText(a1).width, g.measureText(b1).width); if (m < best) { best = m; bi = i; } } lines = [sp.slice(0, bi).join(' '), sp.slice(bi).join(' ')]; while (Math.max(...lines.map(s => g.measureText(s).width)) > maxW && f > 28) { f -= 2; g.font = `800 ${f}px ${FONT}`; } }
  const lw = Math.max(...lines.map(s => g.measureText(s).width)); const pw = lw + 70, lh = f * 1.22, ph = lines.length * lh + 34 + (c.tag ? 44 : 0);
  const left = L.ratio === '9:16' ? (L.W - pw) / 2 : L.cap.x; const top = L.cap.y - (c.t0 === 0 ? 0 : 0) + (1 - a) * 14;
  g.save(); g.globalAlpha = a; const cx = left + pw / 2, cy = top + ph / 2; popScale(g, cx, cy, .94 + .06 * a);
  glass(g, left, top, pw, ph, 30, c.alert ? .94 : .9, c.alert ? 'rgba(229,72,77,.55)' : 'rgba(120,140,200,.4)');
  let y = top + 18;
  if (c.tag) { g.font = `800 ${f * .46}px ${FONT}`; const tw = g.measureText(c.tag).width + 30; pill(g, left + 28, y, tw, f * .46 + 16, c.kc, c.tag, `800 ${f * .46}px ${FONT}`); y += 44; }
  lines.forEach((ln, i) => { let x = left + 35; const ki = ln.indexOf(c.kw); g.font = `800 ${f}px ${FONT}`; const base = y + lh * (i + 1) - f * .22;
    if (ki >= 0) { const a1 = ln.slice(0, ki), a2 = ln.slice(ki, ki + c.kw.length), a3 = ln.slice(ki + c.kw.length); T(g, a1, x, base, `800 ${f}px ${FONT}`, '#1b2440'); x += g.measureText(a1).width; T(g, a2, x, base, `800 ${f}px ${FONT}`, c.kc); x += g.measureText(a2).width; T(g, a3, x, base, `800 ${f}px ${FONT}`, '#1b2440'); }
    else T(g, ln, x, base, `800 ${f}px ${FONT}`, '#1b2440'); });
  g.restore();
}
function doneCount(t) { return countLE(P.arrAll, t) + countLE(P.cullDone, t); }
function drawChip(g, t) {
  let label, num, tot = 260, col = '#e5484d', fin = false;
  if (t < 3.5) { label = '미정리 파일'; num = 260; col = '#e5484d'; tot = null; }
  else if (t < 9.0) { label = 'AI 스캔'; num = countLE(P.scanTs, t); col = '#2563eb'; }
  else if (t < 14.5) { label = '이름 변경'; num = countLE(P.renTs, t); col = '#7B61FF'; }
  else if (t < 26.5) { label = '정리 완료'; num = doneCount(t); col = '#d97706'; }
  else { label = '정리 완료'; num = 260; col = '#16a34a'; fin = true; }
  const w = L.chip.w, h = L.chip.h; const x = L.ratio === '9:16' ? L.chip.x - w / 2 : L.chip.x, y = L.chip.y;
  const k = t < 3.5 ? 1 : eOut((t - 3.5) / .2);
  g.save(); g.globalAlpha = Math.max(.0, k); glass(g, x, y, w, h, h / 2, .92, 'rgba(120,140,200,.4)');
  g.fillStyle = col; g.beginPath(); g.arc(x + 34, y + h / 2, 11, 0, 7); g.fill();
  T(g, label, x + 58, y + h / 2 + 1, `700 26px ${FONT}`, '#4a5470', 'left', 'middle');
  const ns = tot ? `${num} / ${tot}` : String(num); T(g, ns + (fin ? ' ✓' : ''), x + w - 26, y + h / 2 + 2, `800 32px ${MONO}`, col, 'right', 'middle'); g.restore();
}

function drawDock(g) {
  const bw = 800, bh = 128; const x = (L.W - bw) / 2, y = L.H - bh - (L.ratio === '9:16' ? 110 : 16);
  g.save(); g.shadowColor = 'rgba(30,45,90,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = 'rgba(255,255,255,.55)'; rr(g, x, y, bw, bh, 40); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; rr(g, x, y, bw, bh, 40); g.stroke();
  const cols = [['#60a5fa', '#2563eb'], ['#34d399', '#059669'], ['#fbbf24', '#d97706'], ['#f87171', '#dc2626'], ['#a78bfa', '#7c3aed'], ['#f472b6', '#db2777'], ['#38bdf8', '#0284c7'], ['#94a3b8', '#475569']];
  for (let i = 0; i < 8; i++) { const ix = x + 28 + i * 94, iy = y + 24, s = 80; const gr = g.createLinearGradient(0, iy, 0, iy + s); gr.addColorStop(0, cols[i][0]); gr.addColorStop(1, cols[i][1]); g.fillStyle = gr; rr(g, ix, iy, s, s, 20); g.fill();
    g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); if (i % 4 === 0) g.arc(ix + 40, iy + 40, 17, 0, 7); else if (i % 4 === 1) g.roundRect(ix + 22, iy + 22, 36, 36, 8); else if (i % 4 === 2) { g.moveTo(ix + 40, iy + 20); g.lineTo(ix + 60, iy + 58); g.lineTo(ix + 20, iy + 58); g.closePath(); } else { g.roundRect(ix + 20, iy + 30, 40, 22, 6); } g.fill(); }
}
