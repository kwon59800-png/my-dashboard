'use strict';
/* plan: positions, trips, flights, agent tracks, events (all deterministic) */
const SLOT_DOTS = 0, SLOT_MUSE = 1, SLOT_DUET = 2, SLOT_PICKLE = 3;
function stageXY(L, x, y) { return [L.stage.x + x * L.stage.s, L.stage.y + y * L.stage.s]; }
const HERO_POS = [[150, 235], [500, 235], [850, 235]];       // stage virtual centers (300x420 cards)
const ROW_Y = [8, 233, 458], ROW_H = 205;
function thumbPos(i) { return [105, ROW_Y[i] + 102]; }        // stage virtual (center)

function buildPlan(L, deck) {
  const P = { L, deck, ev: [], ag: [[], [], [], []], bub: [], arr: [[], [], [], []], trips: [], cullDone: [], scan: [], ren: [], T: {} };
  const R = mulberry32(5150);
  const cards = deck;
  const pile = L.pile, W = L.W, H = L.H;
  const ev = (t, type, g = 1, a = -1) => P.ev.push({ t: +t.toFixed(3), type, g, a });
  P.addEv = ev;
  // ---- positions
  cards.forEach((c, i) => {
    let x, y; const q = R();
    if (q < .3) { x = W / 2 + (R() + R() + R() - 1.5) * W * .56; y = H * .6 + (R() + R() + R() - 1.5) * H * .5; }
    else { x = -34 + R() * (W + 68); y = 70 + R() * (H - 30); }
    c.x0 = clamp(x, -40, W + 40); c.y0 = clamp(y, 50, H + 40); c.r0 = (R() - .5) * 1.25;
    const inPile = c.x0 > pile.x + 30 && c.x0 < pile.x + pile.w - 30 && c.y0 > pile.y + 40 && c.y0 < pile.y + pile.h - 40;
    if (inPile) { c.x1 = c.x0 + (R() - .5) * 40; c.y1 = c.y0 + (R() - .5) * 40; }
    else { c.x1 = pile.x + 50 + (R() * .5 + R() * .5) * (pile.w - 100); c.y1 = pile.y + 50 + (R() * .55 + R() * .45) * (pile.h - 100); }
    c.x1 = clamp(c.x1, pile.x + 40, pile.x + pile.w - 40); c.y1 = clamp(c.y1, pile.y + 40, Math.min(H - 60, pile.y + pile.h - 30));
    c.r1 = (R() - .5) * 1.2; c.tcomp = 3.0 + R() * .45;
    c.tdrop = -1;
    c.z = c.zr; c.sc = c.sz * L.k;
    c.tMag0 = Infinity; c.tL = Infinity; c.tA = Infinity; c.trip = null;
  });
  // rainfall: 44 random non-hero cards drop during 0..2.3
  const cand = cards.filter(c => !c.hero); for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  cand.slice(0, 44).forEach((c, i) => { c.tdrop = (i / 44) * 2.3; });
  P.order = cards.slice().sort((a, b) => a.z - b.z);
  // ---- scan / rename ticks for pile
  cards.forEach(c => { c.tScan = 3.7 + R() * 4.9; c.tRen = 9.3 + R() * 4.3; });
  // ---- hero timeline
  P.heroes = [0, 1, 2].map(i => { const c = cards.find(k => k.hero === 'RPD'[i]); c.tLift = 3.55 + i * .13; return c; });
  P.heroArr = [14.62, 14.74, 14.86];
  P.heroes.forEach((c, i) => { c.tA = P.heroArr[i]; P.arr[c.cat].push(P.heroArr[i]); });
  // ---- trips
  const startOf = { 0: 14.45, 1: 14.47, 2: 14.49 };
  const sizes = {
    0: [4, 7, 9, 10, 10, 10, 10, 9],
    1: [4, 7, 9, 10, 10, 10, 10, 10, 6],
    2: [4, 7, 9, 9, 10, 10, 10, 9, 5],
    3: [9, 10, 10, 10]
  };
  const pool = a => cards.filter(c => !c.hero && c.cat === a || (a === 3 && c.best));
  const trips = [];
  for (let a = 0; a < 4; a++) {
    let rem = pool(a).filter(c => a === 3 ? true : !c.best).sort((p, q) => q.z - p.z);
    if (a === 1) rem = rem.filter(c => !c.best);
    const C = a === 3 ? .72 : a === 0 ? .7 : .66; let T0 = a === 3 ? 14.75 : startOf[a]; const sz = sizes[a];
    let sum = sz.reduce((s, v) => s + v, 0); if (sum !== rem.length) console.warn('size mismatch', a, sum, rem.length);
    let px = L.home[a].x, py = L.home[a].y;
    sz.forEach((n, j) => {
      if (!rem.length) return; n = Math.min(n, rem.length); const seed = rem[0];
      const rest = rem.slice(1).sort((p, q) => (Math.hypot(p.x1 - seed.x1, p.y1 - seed.y1) - Math.hypot(q.x1 - seed.x1, q.y1 - seed.y1)));
      const cl = [seed, ...rest.slice(0, n - 1)]; rem = rem.filter(c => !cl.includes(c));
      cl.sort((p, q) => Math.hypot(p.x1 - seed.x1, p.y1 - seed.y1) - Math.hypot(q.x1 - seed.x1, q.y1 - seed.y1));
      const cx = cl.reduce((s, c) => s + c.x1, 0) / cl.length, cy = cl.reduce((s, c) => s + c.y1, 0) / cl.length;
      const spotX = clamp(cx, 70, W - 70), spotY = clamp(cy + 46, pile.y + 60, H - 8);
      const Ts = T0 + j * C + (j === 0 ? 0 : 0); const first = j === 0;
      const rdur = first ? .34 : .24;
      const Tr = { a, j, Ts, spotX, spotY, hx: spotX, hy: spotY - L.ah * .92, cl, tRunEnd: Ts + rdur, tCrouch1: Ts + rdur + .16, tThrow1: Ts + rdur + .16 + .13 };
      const sl = P.slots = L.slots; const mx = L.slots[a].mx, my = L.slots[a].my;
      cl.forEach((c, k) => {
        const tM0 = Tr.tRunEnd - .08 + k * .008, tL = Tr.tCrouch1 + k * .013, tA = tL + .40;
        c.tMag0 = tM0; c.tMag1 = tM0 + .17; c.tL = tL; c.tA = tA; c.trip = Tr; c.k = k; c.n = n;
        c.arc = 150 + R() * 170; c.side = (R() - .5) * 120; c.spin = (R() - .5) * 7;
        c.stackOff = [Math.cos(k / n * 6.283 + j) * (12 + 5 * (k % 3)) * 1.4, Math.sin(k / n * 6.283 + j) * (10 + 4 * (k % 3)) * .6 - k * 2.2];
        P.arr[a].push(tA);
        ev(tM0, 'pick', .22, a); ev(tL, 'throw', .26, a); ev(tA, 'drop', .24, a);
      });
      P.ag[a].push({ t0: Ts, t1: Ts + rdur, type: 'run', x0: px, y0: py, x1: spotX, y1: spotY });
      P.ag[a].push({ t0: Ts + rdur, t1: Tr.tCrouch1, type: 'hold', fx: 'crouch', x: spotX, y: spotY });
      P.ag[a].push({ t0: Tr.tCrouch1, t1: Ts + C, type: 'hold', fx: 'throw', x: spotX, y: spotY });
      px = spotX; py = spotY; Tr.Tend = Ts + C; trips.push(Tr); P.trips.push(Tr);
    });
    P.T['end' + a] = px; P.tripEnd = P.tripEnd || {}; P.tripEnd[a] = { t: T0 + sz.length * C, x: px, y: py };
  }
  // best card is carried by Pickle (cat1): count its folder arrival later
  P.best = cards.find(c => c.best);
  // ---- agent timelines (non-trip parts)
  const home = L.home; const popT = [3.0, 3.12, 3.24, 3.36];
  const A = P.ag;
  const push0 = (a, s) => A[a].push(s);
  // collect S4 trips separately then rebuild ordered list
  const trip4 = A.map(l => l.slice()); for (let a = 0; a < 4; a++) A[a] = [];
  for (let a = 0; a < 4; a++) {
    push0(a, { t0: popT[a], t1: popT[a] + .6, type: 'pop', x: home[a].x, y: home[a].y });
  }
  const hold = (a, t0, t1, x, y, fx) => push0(a, { t0, t1, type: 'hold', fx, x, y });
  const run = (a, t0, t1, x0, y0, x1, y1) => push0(a, { t0, t1, type: 'run', x0, y0, x1, y1 });
  const [sx0, sy0] = stageXY(L, 0, 0), S = L.stage.s;
  const sp = (x, y) => stageXY(L, x, y);
  // ----- Dots (0)
  { const a = 0, h = home[a]; let [x1, y1] = sp(150, 470), [x2, y2] = sp(500, 470), [x3, y3] = sp(300, 560);
    hold(a, popT[a] + .6, 3.6, h.x, h.y, 'cheer');
    run(a, 3.6, 4.05, h.x, h.y, x1, y1); hold(a, 4.05, 5.4, x1, y1, 'scan');
    run(a, 5.4, 5.8, x1, y1, x2, y2); hold(a, 5.8, 7.3, x2, y2, 'scan');
    run(a, 7.3, 7.75, x2, y2, x3, y3); hold(a, 7.75, 9.0, x3, y3, 'cheer');
    run(a, 9.0, 9.55, x3, y3, h.x, h.y); hold(a, 9.55, 14.3, h.x, h.y, 'cheer');
    run(a, 14.3, 14.45, h.x, h.y, h.x, h.y); }
  // ----- Duet (2)
  { const a = 2, h = home[a]; let [x1, y1] = sp(850, 470), [x2, y2] = sp(700, 560);
    hold(a, popT[a] + .6, 4.6, h.x, h.y, 'cheer');
    run(a, 4.6, 5.1, h.x, h.y, x1, y1); hold(a, 5.1, 8.3, x1, y1, 'scan');
    run(a, 8.3, 8.8, x1, y1, h.x, h.y); hold(a, 8.8, 14.35, h.x, h.y, 'cheer'); run(a, 14.35, 14.49, h.x, h.y, h.x, h.y); }
  // ----- Muse (1): patrol S2, rename partner S3
  { const a = 1, h = home[a]; let t = popT[a] + .6; hold(a, t, 3.7, h.x, h.y, 'cheer'); t = 3.7; let cx = h.x, cy = h.y; let k = 0;
    const pts = [[L.slots[0].ax + (L.ratio === '9:16' ? 90 : 60), h.y + (L.ratio === '9:16' ? 70 : 0)], [L.slots[2].ax - (L.ratio === '9:16' ? 90 : 60), h.y + (L.ratio === '9:16' ? 70 : 0)]];
    while (t < 8.6) { const p = pts[k % 2]; run(a, t, t + .5, cx, cy, p[0], p[1]); hold(a, t + .5, t + .9, p[0], p[1], 'cheer'); cx = p[0]; cy = p[1]; t += .9; k++; }
    const rows = [0, 1, 2].map(i => sp(962, ROW_Y[i] + ROW_H - 6));
    run(a, t, 9.2, cx, cy, rows[0][0], rows[0][1]); hold(a, 9.2, 9.45, rows[0][0], rows[0][1], 'cheer'); hold(a, 9.45, 10.75, rows[0][0], rows[0][1], 'type');
    run(a, 10.75, 11.0, rows[0][0], rows[0][1], rows[1][0], rows[1][1]); hold(a, 11.0, 12.1, rows[1][0], rows[1][1], 'type');
    run(a, 12.1, 12.35, rows[1][0], rows[1][1], rows[2][0], rows[2][1]); hold(a, 12.35, 13.6, rows[2][0], rows[2][1], 'type');
    run(a, 13.6, 14.3, rows[2][0], rows[2][1], h.x, h.y); hold(a, 14.3, 14.47, h.x, h.y, 'cheer'); }
  // ----- Pickle (3): patrol S2, helper S3
  { const a = 3, h = home[a]; let t = popT[a] + .6; hold(a, t, 3.9, h.x, h.y, 'cheer'); t = 3.9; let cx = h.x, cy = h.y, k = 0;
    const pts = [[L.slots[2].ax + (L.ratio === '9:16' ? 40 : -40), h.y + (L.ratio === '9:16' ? 80 : 0)], [L.slots[1].ax + (L.ratio === '9:16' ? 40 : 40), h.y + (L.ratio === '9:16' ? 80 : 0)]];
    while (t < 8.8) { const p = pts[k % 2]; run(a, t, t + .5, cx, cy, p[0], p[1]); hold(a, t + .5, t + .95, p[0], p[1], 'scan'); cx = p[0]; cy = p[1]; t += .95; k++; }
    run(a, t, 9.4, cx, cy, h.x, h.y); hold(a, 9.4, 14.75, h.x, h.y, 'cheer'); }
  // ----- S4 trips
  for (let a = 0; a < 4; a++) { trip4[a].forEach(s => A[a].push(s)); }
  // ----- after S4
  const tEnd = a => P.tripEnd[a];
  for (let a = 0; a < 3; a++) {
    const e = tEnd(a), h = home[a], tt = Math.max(A[a][A[a].length - 1].t1, e.t - .05);
    const x = A[a][A[a].length - 1]; const lx = x.x1 ?? x.x, ly = x.y1 ?? x.y;
    run(a, tt, tt + .55, lx, ly, h.x, h.y); hold(a, tt + .55, 26.4, h.x, h.y, 'cheer');
  }
  { const a = 3, h = home[a]; const x = A[a][A[a].length - 1]; const lx = x.x1 ?? x.x, ly = x.y1 ?? x.y; const tt = x.t1;
    run(a, tt, tt + .5, lx, ly, h.x, h.y); hold(a, tt + .5, 21.1, h.x, h.y, 'cheer');
    const [tx, ty] = sp(92, 500); run(a, 21.1, 21.6, h.x, h.y, tx, ty); hold(a, 21.6, 22.4, tx, ty, 'cheer'); hold(a, 22.4, 23.8, tx, ty, 'scan'); hold(a, 23.8, 24.1, tx, ty, 'crouch'); hold(a, 24.1, 25.4, tx, ty, 'type'); hold(a, 25.4, 26.5, tx, ty, 'cheer'); }
  // S6: everybody cheers at home (continue)
  for (let a = 0; a < 3; a++) { /* hold continues to 26.4 */ hold(a, 26.4, 40, home[a].x, home[a].y, 'cheer'); }
  { const a = 3, h = home[a]; const [tx, ty] = sp(92, 500); run(a, 26.5, 27.0, tx, ty, h.x, h.y); hold(a, 27.0, 40, h.x, h.y, 'cheer'); }
  // bubbles
  P.bub = [
    { a: 0, t0: 3.35, t1: 4.6, text: '맡겨만 주세요!' }, { a: 1, t0: 3.5, t1: 4.7, text: '이름은 내가!' }, { a: 2, t0: 3.62, t1: 4.8, text: '문서는 맡겨!' }, { a: 3, t0: 3.74, t1: 4.9, text: '검수 준비 완료' },
    { a: 0, t0: 4.6, t1: 5.4, text: '영수증 읽는 중…', tip: 1 }, { a: 2, t0: 5.4, t1: 6.6, text: '요약 완료!', tip: 1 },
    { a: 1, t0: 9.5, t1: 10.5, text: '이름 바꿔요!' }, { a: 1, t0: 10.9, t1: 11.8, text: '날짜·장소·금액까지' }, { a: 1, t0: 12.2, t1: 13.3, text: '완료!' },
    { a: 0, t0: 14.9, t1: 15.8, text: '영수증 휙!' }, { a: 1, t0: 15.1, t1: 16.0, text: '사진 휙!' }, { a: 2, t0: 15.3, t1: 16.2, text: '문서 휙!' }, { a: 3, t0: 15.5, t1: 16.4, text: '중복 걸러요' },
    { a: 3, t0: 22.6, t1: 23.6, text: '선명도 체크!' }, { a: 1, t0: 24.1, t1: 25.0, text: '베스트 받았어!', top: 1 },
    { a: 0, t0: 29.5, t1: 30.4, text: '하이파이브!' }, { a: 2, t0: 29.9, t1: 30.8, text: '짝!' }
  ];
  // ---- S5 events
  const feat = { A: cards.filter(c => c.feat === 'A').concat([P.best]), B: cards.filter(c => c.feat === 'B'), C: cards.filter(c => c.feat === 'C') };
  P.feat = feat; const fl = []; // featured table order: A: 3 dups + best at idx 2 (so best sits 3rd); B; C
  const aOrder = [feat.A[0], feat.A[1], P.best, feat.A[2]]; // best is 3rd
  const tableXY = [];
  aOrder.forEach((c, i) => fl.push({ c, row: 'A', i, vx: 290 + i * 205, vy: 190, w: 170, h: 128, t0: 21.7 + fl.length * .07, score: [61, 72, 98, 66][i], label: c.best ? 'BEST' : 'DUP' }));
  feat.B.forEach((c, i) => fl.push({ c, row: 'B', i, vx: 290 + i * 170, vy: 380, w: 140, h: 105, t0: 21.7 + fl.length * .07, score: [31, 28][i], label: 'BLUR' }));
  feat.C.forEach((c, i) => fl.push({ c, row: 'C', i, vx: 270 + i * 165, vy: 560, w: 130, h: 84, t0: 21.7 + fl.length * .07, score: 0, label: 'OLD' }));
  fl.forEach((f, i) => { f.tLand = f.t0 + .42; f.tScore = f.row === 'A' ? 22.5 + f.i * .17 : f.row === 'B' ? 23.1 + f.i * .12 : 23.32 + f.i * .1; f.tStamp = f.c.best ? 0 : 24.12 + (i - (i > 2 ? 1 : 0)) * 0; });
  // stamps sequence (non-best)
  let si = 0; fl.forEach(f => { if (!f.c.best) { f.tStamp = 24.18 + si * .1; f.tBin = f.tStamp + .62 + si * .02; f.tBinA = f.tBin + .42; si++; ev(f.tStamp, 'stamp', .8); } });
  P.tBest0 = 23.75; P.tBestA = 24.45; fl.find(f => f.c.best).tFly0 = 24.0; P.arr[1].push(P.tBestA); ev(P.tBestA, 'drop', .4, 1);
  P.fl = fl;
  // 27 bulk culls stream
  const bulk = cards.filter(c => c.cat === 3 && !c.feat); P.bulk = bulk;
  bulk.forEach((c, j) => { c.tB0 = 25.05 + j * .033; c.tBA = c.tB0 + .45; c.bx = (R() - .5) * 30; });
  fl.forEach(f => { if (!f.c.best) P.cullDone.push(f.tBinA); }); bulk.forEach(c => P.cullDone.push(c.tBA));
  P.cullDone.sort((a, b) => a - b); P.arr.forEach(a => a.sort((x, y) => x - y));
  // ---- scan / rename counters
  P.scanTs = cards.map(c => c.tScan).sort((a, b) => a - b); P.renTs = cards.map(c => c.tRen).sort((a, b) => a - b);
  // ---- static events (S1/S2/S3/S6)
  [0.3, 0.95, 1.6].forEach(t => ev(t, 'notif', .9)); for (let i = 0; i < 22; i++) ev(.05 + i * .11, 'paper', .5 + R() * .3);
  [3.0, 3.12, 3.24, 3.36].forEach((t, a) => ev(t, 'appear', .8, a));
  for (let t = 3.65; t < 9.0; t += .3) ev(t, 'scantick', .34);
  [4.4, 4.75, 5.1, 6.05, 6.35, 6.65, 7.0, 7.1, 7.2].forEach(t => ev(t, 'tag', .7));
  [4.1, 5.8, 5.2].forEach(t => ev(t, 'beam', .6));
  P.rename = [{ i: 0, t0: 9.5, t1: 10.55 }, { i: 1, t0: 10.8, t1: 11.85 }, { i: 2, t0: 12.0, t1: 13.05 }];
  P.rename.forEach(r => { const n = cards.find(c => c.hero === 'RPD'[r.i]).newName.length; for (let k = 0; k < n; k += 2) ev(r.t0 + k * .025 * 1.0, 'key', .45); ev(r.t1 + .05, 'ding', .9); });
  [9.0, 9.12, 9.24].forEach(t => ev(t, 'paper', .6));
  P.heroArr.forEach((t, i) => ev(t, 'drop', .5, i)); [14.0, 14.12, 14.24].forEach(t => ev(t, 'throw', .5, 0));
  ev(21.55, 'whoosh', .7); for (let i = 0; i < 11; i++) ev(21.7 + i * .07, 'paper', .5);
  [22.5, 22.67, 22.84, 23.01, 23.1, 23.22, 23.32, 23.42, 23.52, 23.62, 23.72].forEach(t => ev(t, 'scantick', .5));
  ev(23.9, 'chime', .8); ev(24.0, 'whoosh', .6);
  fl.forEach(f => { if (!f.c.best) { ev(f.tBin, 'whoosh', .4); ev(f.tBinA, 'trash', .5); } });
  bulk.forEach((c, j) => { if (j % 2 === 0) ev(c.tB0, 'whoosh', .22); if (j % 3 === 0) ev(c.tBA, 'trash', .3); });
  ev(25.95, 'chime', 1.0); ev(26.0, 'gb', 1.0);
  ev(26.7, 'whoosh', .6); ev(26.9, 'pop', .8);
  const q = '오사카 영수증'; for (let k = 0; k < q.length; k++) ev(27.35 + k * .16, 'type', .5);
  ev(28.55, 'ding', 1.0); ev(28.62, 'tag', .7);
  ev(27.55, 'pop', .6); [28.9, 29.2, 29.5].forEach(t => ev(t, 'pop', .6)); ev(30.05, 'chime', .9); ev(30.6, 'pop', .8);
  [29.55, 30.15, 30.75].forEach(t => ev(t, 'clap', .8));
  ev(0, 'bgm', 1);
  P.events = P.ev.sort((a, b) => a.t - b.t);
  return P;
}
