'use strict';
const URLQ = new URLSearchParams(location.search);
const SHOOT = URLQ.get('shoot') === '1';
let ratio = URLQ.get('ratio') === '16:9' ? '16:9' : URLQ.get('ratio') === '9:16' ? '9:16' : (innerHeight >= innerWidth ? '9:16' : '16:9');
let tNow = parseFloat(URLQ.get('t') || '0') || 0, playing = !(URLQ.get('freeze') === '1'), loop = URLQ.get('loop') !== '0';
let userQ = null, lastTs = 0, cvs, ctx, deckG, READY = false, dprUse = 1;
const SCN = ['혼돈', '1 스캔', '2 이름', '3 분류', '4 검수', '5 검색'];

function fitCanvas() {
  const wrap = document.getElementById('wrap'); const bar = SHOOT ? 0 : 74;
  if (SHOOT) { wrap.style.transform = 'none'; wrap.style.left = '0'; wrap.style.top = '0'; return; }
  const s = Math.min(innerWidth / L.W, (innerHeight - bar) / L.H);
  wrap.style.transform = `scale(${s})`; wrap.style.left = (innerWidth - L.W * s) / 2 + 'px'; wrap.style.top = Math.max(0, (innerHeight - bar - L.H * s) / 2) + 'px';
  placeInput(s);
}
function placeInput(s) {
  const q = document.getElementById('q'); if (!q) return;
  const st = L.stage; const x = st.x + 44 * st.s, y = st.y + 58 * st.s, w = 912 * st.s, h = 56 * st.s;
  Object.assign(q.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', fontSize: 30 * st.s + 'px' });
}
function buildAll() {
  L = makeLayout(ratio); if (ratio === '9:16') L.stage.y = 872;
  if (ratio === '16:9') L.notif = { x: 1200, y: 66 };
  dprUse = SHOOT ? Math.min(2, window.devicePixelRatio || 1) : Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  cvs.width = Math.round(L.W * dprUse); cvs.height = Math.round(L.H * dprUse); cvs.style.width = L.W + 'px'; cvs.style.height = L.H + 'px';
  const wrap = document.getElementById('wrap'); wrap.style.width = L.W + 'px'; wrap.style.height = L.H + 'px';
  ctx = cvs.getContext('2d'); setupRender(ctx, L, deckG); fitCanvas();
  document.querySelectorAll('[data-ratio]').forEach(b => b.classList.toggle('on', b.dataset.ratio === ratio));
}
function frame(ts) {
  if (!lastTs) lastTs = ts; const dt = Math.min(.1, (ts - lastTs) / 1000); lastTs = ts;
  if (playing) { tNow += dt; if (tNow >= DUR) { if (loop) tNow = 0; else { tNow = DUR - .001; playing = false; syncUI(); } } }
  draw(); requestAnimationFrame(frame);
}
function draw() {
  if (window.__coverOn) return;
  render(tNow, { q: userQ, focus: document.activeElement && document.activeElement.id === 'q' });
  const sl = document.getElementById('seek'); if (sl && document.activeElement !== sl) sl.value = tNow;
  const tt = document.getElementById('tt'); if (tt) tt.textContent = tNow.toFixed(1) + ' / ' + DUR.toFixed(0) + 's';
  const hn = document.getElementById('hint'); if (hn) hn.classList.toggle('on', tNow >= 28.4 && !SHOOT);
  const q = document.getElementById('q'); if (q) q.style.pointerEvents = (tNow >= 27.0 && !SHOOT) ? 'auto' : 'none';
  document.querySelectorAll('[data-sc]').forEach(b => { const i = +b.dataset.sc; b.classList.toggle('on', tNow >= SCB[i] && tNow < SCB[i + 1]); });
}
function syncUI() { const b = document.getElementById('pp'); if (b) b.textContent = playing ? '일시정지' : '재생'; }
function seek(t) { tNow = clamp(t, 0, DUR - .001); userQ = null; const q = document.getElementById('q'); if (q) q.value = ''; draw(); }
function setRatio(r) { ratio = r; buildAll(); draw(); }
function drawCover() {
  const W = L.W, H = L.H, dpr = ctx.canvas.width / W;
  const mk = (t, nocap) => { const c = mkCanvas(ctx.canvas.width, ctx.canvas.height); const old = G; G = c.getContext('2d'); render(t, { nocap }); G = old; return c; };
  const A = mk(0.0, true), B = mk(31.0, true);
  const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); g.scale(dpr, dpr);
  g.drawImage(WALL, 0, 0, W, H);
  const pw = 510, ph = 907, py = 600, ax = 25, bx = 545;
  [[A, ax, '#e5484d'], [B, bx, '#16a34a']].forEach(([im, x, col]) => { g.save(); g.shadowColor = 'rgba(30,45,90,.35)'; g.shadowBlur = 36; g.shadowOffsetY = 14; g.fillStyle = '#fff'; rr(g, x, py, pw, ph, 34); g.fill(); g.restore(); g.save(); rr(g, x, py, pw, ph, 34); g.clip(); g.drawImage(im, x, py, pw, ph); g.restore(); g.lineWidth = 8; g.strokeStyle = col; rr(g, x, py, pw, ph, 34); g.stroke(); });
  pill(g, ax + 20, py - 38, 330, 76, '#e5484d', 'BEFORE · 정리 전', `800 34px ${FONT}`); pill(g, bx + pw - 350, py - 38, 330, 76, '#16a34a', 'AFTER · 정리 완료', `800 34px ${FONT}`);
  g.save(); g.shadowColor = 'rgba(30,45,90,.4)'; g.shadowBlur = 18; g.fillStyle = '#1b2440'; g.beginPath(); g.arc(W / 2, py + ph / 2, 52, 0, 7); g.fill(); g.restore(); T(g, 'VS', W / 2, py + ph / 2 + 2, `800 40px ${FONT}`, '#fff', 'center', 'middle');
  const f = 92; glass(g, 60, 110, W - 120, 330, 44, .96, 'rgba(120,140,200,.45)');
  T(g, '파일 260개,', W / 2, 205, `800 ${f}px ${FONT}`, '#1b2440', 'center', 'middle');
  g.font = `800 ${f}px ${FONT}`; const a1 = '30초면 ', a2 = '정리 끝'; const w1 = g.measureText(a1).width, w2 = g.measureText(a2).width; const x0 = W / 2 - (w1 + w2) / 2;
  T(g, a1, x0, 320, `800 ${f}px ${FONT}`, '#1b2440', 'left', 'middle'); T(g, a2, x0 + w1, 320, `800 ${f}px ${FONT}`, '#2563eb', 'left', 'middle');
  T(g, 'AI 4명이 파일 속을 읽고 이름까지 바꿔요', W / 2, 400, `700 34px ${FONT}`, '#6b7590', 'center', 'middle');
  pill(g, 60, 1560, 300, 66, '#fff', '중복·흔들림 38장 제거', `800 26px ${FONT}`, '#e5484d'); pill(g, 390, 1560, 290, 66, '#fff', '저장공간 +4.2GB', `800 26px ${FONT}`, '#16a34a'); pill(g, 710, 1560, 310, 66, '#fff', '검색 0.2초 · 260/260', `800 26px ${FONT}`, '#2563eb');
}
window.__demo = {
  cover() { playing = false; window.__coverOn = true; drawCover(); },
  seek(t) { tNow = clamp(t, 0, DUR); draw(); }, pause() { playing = false; syncUI(); }, play() { playing = true; syncUI(); }, setRatio,
  events() { return P.events; }, plan() { return { cards: DECK.map(c => ({ id: c.id, kind: c.kind, cat: c.cat, name: c.name, sub: c.sub, tA: isFinite(c.tA) ? c.tA : null, tL: isFinite(c.tL) ? c.tL : null })), arr: P.arr, cullDone: P.cullDone, heroArr: P.heroArr }; },
  state() { return { t: tNow, playing, ratio, done: doneCount(tNow), badges: [0, 1, 2, 3].map(a => countLE(P.arrBadge[a], tNow)) }; },
  agents(t) { return [0, 1, 2, 3].map(a => { const p = agentPose(a, t); return p && { a, x: Math.round(p.x), y: Math.round(p.y), fx: p.fx }; }); }
};
(async function main() {
  cvs = document.getElementById('cv');
  document.body.classList.toggle('shoot', SHOOT);
  await loadAll(); deckG = makeDeck(); buildAllSprites(deckG); buildAll();
  if (!SHOOT) {
    document.getElementById('pp').onclick = () => { playing = !playing; if (playing && userQ !== null) { userQ = null; document.getElementById('q').value = ''; } syncUI(); };
    document.getElementById('rs').onclick = () => { seek(0); playing = true; syncUI(); };
    document.getElementById('lp').onclick = e => { loop = !loop; e.target.classList.toggle('on', loop); };
    document.getElementById('lp').classList.toggle('on', loop);
    document.getElementById('seek').max = DUR; document.getElementById('seek').oninput = e => { seek(+e.target.value); };
    document.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { seek(SCB[+b.dataset.sc] + .02); playing = true; syncUI(); });
    document.querySelectorAll('[data-ratio]').forEach(b => b.onclick = () => setRatio(b.dataset.ratio));
    const q = document.getElementById('q');
    q.addEventListener('focus', () => { if (tNow < 29.0 || tNow > 31.9) { seek(31.0); } playing = false; syncUI(); });
    q.addEventListener('input', () => { userQ = q.value; playing = false; syncUI(); });
    q.addEventListener('keydown', e => { if (e.key === 'Escape') { userQ = null; q.value = ''; q.blur(); } e.stopPropagation(); });
    addEventListener('keydown', e => { if (e.target.id === 'q') return; if (e.code === 'Space') { e.preventDefault(); document.getElementById('pp').click(); } else if (e.key === 'r' || e.key === 'R') document.getElementById('rs').click(); else if (e.key === 'f' || e.key === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } else if (e.key === 'v' || e.key === 'V') setRatio(ratio === '9:16' ? '16:9' : '9:16'); else if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('nobar'); else if (e.key === 'ArrowRight') seek(tNow + 1); else if (e.key === 'ArrowLeft') seek(tNow - 1); else if (/^[1-6]$/.test(e.key)) { seek(SCB[+e.key - 1] + .02); } });
    addEventListener('resize', () => { fitCanvas(); });
    syncUI();
  }
  READY = true; window.READY = true; draw();
  requestAnimationFrame(frame);
})();
