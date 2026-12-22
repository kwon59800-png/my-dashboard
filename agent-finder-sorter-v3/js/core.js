'use strict';
/* agent-finder-sorter v3 · core: utils, layout, deck */
const DUR = 32.0;
const SCB = [0, 3.5, 9.0, 14.5, 21.5, 26.5, 32.0];
const N_TOT = 260, N_CULL = 38;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, t) => clamp((t - a) / (b - a));
const eOut = t => 1 - Math.pow(1 - clamp(t), 3);
const eOut2 = t => 1 - Math.pow(1 - clamp(t), 2);
const eIn = t => { t = clamp(t); return t * t * t; };
const eIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t, s = 1.9) => { t = clamp(t); const c = s + 1; return 1 + c * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };
const eBounce = t => { t = clamp(t); const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + .75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + .9375; } t -= 2.625 / d; return n * t * t + .984375; };
const spring = (t, k = 7, w = 13) => t <= 0 ? 0 : (t >= 1.6 ? 1 : 1 - Math.exp(-k * t) * Math.cos(w * t));
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/* ---------- layout (all numbers in canvas px of W x H) ---------- */
const AG_KEYS = ['dots', 'muse', 'duet', 'pickle'];
const AGC = ['#3B82F6', '#7B61FF', '#F59E0B', '#EF4444'];
const FNAME = ['01_영수증·세무', '02_여행·베스트샷', '03_업무문서', '04_검수·중복제거'];
function makeLayout(ratio) {
  if (ratio === '16:9') {
    const L = { ratio, W: 1920, H: 1080, k: 1.02, ah: 184, fs: 1 };
    L.cap = { x: 70, y: 78, w: 700, f: 54, sub: 26 };
    L.chip = { x: 70, y: 352, w: 360, h: 60 };
    L.slots = [0, 1, 2, 3].map(i => {
      const col = i % 2, row = i >> 1; const fw = 190, fh = 138;
      const fx = 70 + col * 380, fy = 468 + row * 300;
      return { fx, fy, fw, fh, mx: fx + fw / 2, my: fy + fh * .34, ax: fx + fw + 78, ay: fy + fh - 6, bx: fx + fw / 2, by: fy };
    });
    L.pile = { x: 820, y: 60, w: 1070, h: 970 };
    L.stage = { x: 800, y: 150, s: 1.1 };
    L.notif = { x: 70, y: 70 };
    L.home = L.slots.map(s => ({ x: s.ax, y: s.ay }));
    return L;
  }
  const L = { ratio: '9:16', W: 1080, H: 1920, k: 1.2, ah: 206, fs: 1 };
  L.cap = { x: 60, y: 266, w: 960, f: 58, sub: 28 };
  L.chip = { x: 540, y: 444, w: 420, h: 60 };
  L.slots = [0, 1, 2, 3].map(i => {
    const fw = 214, fh = 150; const fx = 135 + i * 270 - fw / 2, fy = 706;
    return { fx, fy, fw, fh, mx: fx + fw / 2, my: fy + fh * .34, ax: fx + fw / 2, ay: fy + 10, bx: fx + fw / 2, by: fy };
  });
  L.pile = { x: 20, y: 890, w: 1040, h: 990 };
  L.stage = { x: 40, y: 884, s: 1 };
  L.notif = { x: 380, y: 70 };
  L.home = L.slots.map(s => ({ x: s.ax, y: s.ay }));
  return L;
}

/* ---------- deck ---------- */
const REAL = ['approved_thumb_05.jpg', 'autumn_road_final.jpg', 'brochure_draft_02.jpg', 'cover_final_01.jpg', 'export_approved_02.jpg', 'export_final_08.png', 'fashion_shoot_08.jpg', 'final_cover_v2.jpg', 'final_cut_03.png', 'final_still_06.jpg', 'flower_macro_07.jpg', 'gift_box_pack_04.jpg', 'laptop_workspace_01.jpg', 'magazine_rack_ref.jpg', 'model_lookbook_04.jpg', 'mountain_lake_final.jpg', 'outdoor_man_09.jpg', 'packshot_box_03.jpg', 'perfume_still_02.jpg', 'port_logistics_02.jpg', 'portrait_closeup_05.jpg', 'portrait_outdoor_02.jpg', 'portrait_studio_01.jpg', 'product_bottle_02.jpg', 'product_flatlay_05.jpg', 'product_serum_01.jpg', 'publish_hero.jpg', 'reel_preview_02.mp4.jpg', 'ref_landscape_01.jpg', 'reference_cover.jpg', 'ship_ready_10.jpg', 'skincare_set_03.jpg', 'skyline_night_06.jpg', 'street_shot_31.jpg', 'street_shot_77.jpg', 'sunrise_sea_final.jpg', 'team_brainstorm_01.jpg', 'teaser_clip_01.mp4.jpg', 'tokyo_cityscape_03.jpg', 'trip_caribbean_01.jpg'];
const SYN_SHOT = ['research_note_01.png', 'article_clip_ai.png', 'meeting_minutes.png', 'design_mockup_v1.png', 'design_mockup_v3.png', 'moodboard_color.png', 'banner_sketch_02.png', 'chart_sales_q4.png', 'chart_traffic_weekly.png', 'dashboard_kpi.png', 'dashboard_revenue.png', 'term_build_log.png', 'code_snippet_01.png', 'sheet_budget.png', 'chart_cohort_retention.png', 'chart_funnel.png', 'screen_export_02.png', 'auto_summary_03.png'];
const SYN_DOC = ['invoice_1140.pdf.jpg', 'contract_scan_02.pdf.jpg', 'survey_raw_data.pdf.jpg', 'funnel_report.pdf.jpg', 'deliverable_09.pdf.jpg'];
const SYN_REC = ['receipt_20261204.jpg', 'receipt_20261209.jpg'];
const IMG_FILES = [...REAL, ...SYN_SHOT, ...SYN_DOC, ...SYN_REC];

function makeDeck() {
  const R = mulberry32(260122);
  const D = [];
  const pick = a => a[Math.floor(R() * a.length)];
  const pad = (n, w) => String(n).padStart(w, '0');
  const stamp = () => `스크린샷 2026-12-${pad(1 + Math.floor(R() * 21), 2)} 오후 ${1 + Math.floor(R() * 11)}.${pad(Math.floor(R() * 60), 2)}.${pad(Math.floor(R() * 60), 2)}.png`;
  const docN = ['최종_진짜최종_v' + (2 + Math.floor(R() * 5)) + '.pdf', '견적서_수정본.pdf', 'Scan_' + pad(Math.floor(R() * 300), 4) + '.pdf', '계약서_스캔_' + pad(Math.floor(R() * 40), 2) + '.pdf', '회의록_' + pad(1 + Math.floor(R() * 12), 2) + '월.pdf', '세금계산서_' + (1000 + Math.floor(R() * 900)) + '.pdf', '보고서_초안(복사)' + Math.floor(R() * 9) + '.pdf', '제안서_FINAL_' + Math.floor(R() * 9) + '.pdf', '발표자료_' + pad(Math.floor(R() * 50), 2) + '.pdf', '정산내역_' + pad(1 + Math.floor(R() * 12), 2) + '.pdf'];
  const add = (kind, cat, o = {}) => D.push(Object.assign({ kind, cat, id: D.length }, o));
  // hero cards
  add('receipt', 0, { hero: 'R', name: 'Scan_0042.pdf', newName: '2026-12_영수증_식대_48500원.pdf' });
  add('photo', 1, { hero: 'P', name: 'IMG_4821.JPG', newName: '2026-12-09_오사카_도톤보리.jpg', src: 'proc' });
  add('pdf', 2, { hero: 'D', name: '최종_진짜최종_v3.pdf', newName: '2026-12_정책보고서_초안_v3.pdf' });
  for (let i = 0; i < 26; i++) add('receipt', 0, { name: R() < .5 ? `${2026}12${pad(1 + Math.floor(R() * 21), 2)}_영수증.jpg` : 'Scan_' + pad(Math.floor(R() * 300), 4) + '.pdf' });
  for (let i = 0; i < 43; i++) add('pdf', 0, { name: pick(docN) });
  for (let i = 0; i < 43; i++) add('pdf', 2, { name: pick(docN) });
  for (let i = 0; i < 30; i++) add('shot', 2, { name: stamp() });
  for (let i = 0; i < 12; i++) add('video', 1, { name: R() < .5 ? 'IMG_' + (5000 + Math.floor(R() * 900)) + '.MOV' : 'MOV_' + pad(Math.floor(R() * 99), 4) + '.mp4' });
  const bestIdx = D.length;
  add('photo', 1, { best: true, name: 'IMG_' + 7311 + '.HEIC' });
  for (let i = 0; i < 64; i++) add('photo', 1, { name: 'IMG_' + (1000 + Math.floor(R() * 8900)) + (R() < .6 ? '.JPG' : '.HEIC') });
  // culls: 22 dup, 10 blur, 6 old shots
  const photos = D.filter(c => c.kind === 'photo' && !c.hero).map(c => c.id);
  const featDup = [];
  for (let i = 0; i < 3; i++) { add('photo', 3, { sub: 'dup', of: bestIdx, feat: 'A', name: 'IMG_7311 ' + (i + 2) + '.HEIC' }); featDup.push(D.length - 1); }
  for (let i = 0; i < 19; i++) { const o = photos[1 + Math.floor(R() * 40)]; add('photo', 3, { sub: 'dup', of: o, name: D[o].name.replace(/(\.\w+)$/, ' ' + (2 + (i % 3)) + '$1') }); }
  for (let i = 0; i < 10; i++) { const o = photos[10 + Math.floor(R() * 50)]; add('photo', 3, { sub: 'blur', of: o, feat: i < 2 ? 'B' : undefined, name: 'IMG_' + (2000 + Math.floor(R() * 5000)) + '.JPG' }); }
  for (let i = 0; i < 6; i++) add('shot', 3, { sub: 'old', feat: i < 5 ? 'C' : undefined, name: stamp() });
  // visual seeds
  D.forEach(c => { c.vs = Math.floor(R() * 1e9); c.zr = R(); c.sz = .92 + R() * .2; c.lab = R() < .42; });
  // hero + featured get high z
  D.forEach(c => { if (c.hero) c.zr = 2 + c.zr; });
  return D;
}
