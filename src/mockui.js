/* =========================================================
   COOKING LIFE — station / farm / forage visuals from the user's mockups
   ========================================================= */
const KI = {};
for (const k in KIT_IMG) { const im = new Image(); im.src = KIT_IMG[k]; KI[k] = im; }
const kOK = k => KI[k] && KI[k].complete && KI[k].naturalWidth > 0;
const TAB_ICON = { board: 't_board', bowl: 't_bowl', pan: 't_pan', pot: 't_pot', oven: 't_oven', plate: 't_plate' };

// image geometry (measured on the cut-outs): px per mm and the anchor point in image px
const IMG_GEO = {
  pan: { k: 'o_pan', ppm: 1.955, ax: 263, ay: 123 },
  pot: { k: 'o_pot', ppm: 1.878, ax: 284, ay: 90 },
  oven: { k: 'o_oven', ppm: 1.395, ax: 405, ay: 345 }
};
function imgDims(key) { const im = KI[key]; return [im.naturalWidth || 1, im.naturalHeight || 1]; }
function drawAnchored(g, st, s) {
  const d = IMG_GEO[st]; if (!kOK(d.k)) return false;
  const [w, h] = imgDims(d.k); const sc = s / d.ppm * (w / ({ pan: 524, pot: 570, oven: 802 }[st]));
  const f = s / d.ppm; const nat = { pan: [524, 328], pot: [570, 466], oven: [802, 550] }[st];
  g.drawImage(KI[d.k], -d.ax * f, -d.ay * f, nat[0] * f, nat[1] * f);
  return true;
}
function tableBg(g, decor) {
  if (kOK('k_wood')) { const im = KI.k_wood; const sc = Math.max(CW / im.naturalWidth, CH / im.naturalHeight); const w = im.naturalWidth * sc, h = im.naturalHeight * sc; g.drawImage(im, (CW - w) / 2, (CH - h) / 2, w, h); }
  else { g.fillStyle = '#3a2416'; g.fillRect(0, 0, CW, CH); }
  const v = g.createRadialGradient(CW / 2, CH * .45, Math.min(CW, CH) * .2, CW / 2, CH / 2, Math.max(CW, CH) * .75);
  v.addColorStop(0, 'rgba(255,190,110,.10)'); v.addColorStop(1, 'rgba(10,5,2,.55)'); g.fillStyle = v; g.fillRect(0, 0, CW, CH);
  const u = Math.min(CW, CH) / 420;
  for (const [k, x, y, w] of decor || []) if (kOK(k)) { const im = KI[k]; const ww = w * u, hh = ww * im.naturalHeight / im.naturalWidth; g.drawImage(im, x < 0 ? CW + x * u - ww : x * u, y < 0 ? CH + y * u - hh : y * u, ww, hh); }
}

const _geo0 = geo;
geo = function (st) {
  const W = CW, H = CH;
  if (st === 'board' && kOK('o_board')) { const s = Math.min((W - 2) / 440, (H - 10) / 292); return { cx: W / 2, cy: H / 2, s, ky: 1 }; }
  if (st === 'pan' && kOK('o_pan')) { const s = Math.min((W - 4) / 252, (H - 70) / (2 * 120 * .457 + 40)); const cy = Math.max((H - 60) / 2, 120 * .457 * s + 62); return { cx: W / 2, cy, s, ky: .457 }; }
  if (st === 'pot' && kOK('o_pot')) { const s = Math.min((W - 4) / 232, (H * .9) / (2 * 105 * .393 + 70)); const cy = Math.max(H * .3, 105 * .393 * s + 58); return { cx: W / 2, cy, s, ky: .393 }; }
  if (st === 'oven' && kOK('o_oven')) { const s = Math.min((W - 12) / (802 / 1.395), (H - 80) / (550 / 1.395)); const cy = (H - 70) / 2 + (345 - 275) / 1.395 * s; return { cx: W / 2, cy, s, ky: .35 }; }
  return _geo0(st);
};
const _potLY0 = potLY;
potLY = function (s) { return kOK('o_pot') ? 8 * s : _potLY0(s); };

const _drawBoard0 = drawBoard;
drawBoard = function (g) {
  if (!kOK('o_board')) return _drawBoard0(g);
  const G = geo('board'); const s = G.s; const B = K().board;
  tableBg(g, []);
  g.save(); g.translate(G.cx, G.cy);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
  g.drawImage(KI.o_board, -235 * s, -146 * s, 470 * s, 292 * s); g.shadowColor = 'transparent';
  if (B.dirty) { const R = mulberry(5); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(160,40,50,.12)'; g.beginPath(); g.ellipse((R() - .5) * 360 * s, (R() - .5) * 220 * s, 30 * s * R() + 8, 18 * s * R() + 6, R() * 3, 0, 7); g.fill(); } }
  if (UI.guide && lvl(S.skills.knife) >= 2) for (const p of B.pieces) if (UI.sel.has(p.id) && !p.pile && p.form !== 'liquid') {
    const step = UI.guideStep; g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([4, 4]); g.lineWidth = 1;
    for (let x = p.x - p.fw / 2 + step; x < p.x + p.fw / 2 - 1; x += step) { g.beginPath(); g.moveTo(x * s, (p.y - p.fh / 2 - 8) * s); g.lineTo(x * s, (p.y + p.fh / 2 + 8) * s); g.stroke(); }
    g.setLineDash([]);
  }
  for (const d of (B.debris || [])) { g.save(); g.translate(d.x * s, d.y * s); drawSpriteTinted(g, d.key, d.w * s, d.w * s * .6, []); g.restore(); }
  drawPiecesTop(g, B.pieces, s, 1, 'best');
  g.restore();
  drawKnifeTrail(g);
};

const _drawBowl0 = drawBowl;
drawBowl = function (g) {
  if (!kOK('o_bowl')) return _drawBowl0(g);
  const G = geo('bowl'); const s = G.s; const B = K().bowl;
  tableBg(g, [['d_whisk', -4, -4, 90]]);   // 左上の卵と粉の器は消した（ユーザーの希望）
  g.save(); g.translate(G.cx, G.cy);
  const w = 2 * 140 * s; const [iw, ih] = imgDims('o_bowl');
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
  g.drawImage(KI.o_bowl, -w / 2, -w * ih / iw / 2, w, w * ih / iw); g.shadowColor = 'transparent';
  if (B.pool.w > .5) { const c = compCol(B.pool.comp); const r = clamp(Math.sqrt(B.pool.w) * 6, 10, 90); if (!drawLiquidTex(g, poolTexKey(B.pool.comp), 0, 0, r * s, r * s * .9, c, .4)) { g.fillStyle = rgb(c, .65); g.beginPath(); g.ellipse(0, 0, r * s, r * s * .9, 0, 0, 7); g.fill(); } }
  for (const p of B.pieces) if (p.form === 'liquid' && p.look === 'mix') { const r = clamp(30 + Math.sqrt(p.w) * 6, 30, 104); p.fw = p.fh = r * 2; p.x = 0; p.y = 0; }
  // ご飯はボウルいっぱいの絵で（量で大きさが変わる）
  let rest = B.pieces; const rice = B.pieces.filter(p => p.ing === 'rice' && p.form !== 'liquid'); const rcv = rice.length && sprCanvas('ub_rice');
  if (rcv) {
    const W = rice.reduce((t, p) => t + p.w, 0); const r = clamp(45 + Math.sqrt(W) * 3.4, 55, 108);
    for (const p of rice) { p.x = 0; p.y = 0; p.fw = p.fh = r * 2; }
    const h = r * 2 * rcv.height / rcv.width; g.drawImage(rcv, -r * s, -h / 2 * s, r * 2 * s, h * s);
    rest = B.pieces.filter(p => !rice.includes(p));
  }
  drawPiecesTop(g, rest, s, 1, 'best');
  if (UI.stirFx > 0) { g.strokeStyle = `rgba(255,255,255,${UI.stirFx * .4})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 60 * s, UI.stirAng, UI.stirAng + 2.2); g.stroke(); }
  g.restore();
};

const _drawPan0 = drawPan;
drawPan = function (g, t) {
  if (!kOK('o_pan')) return _drawPan0(g, t);
  const G = geo('pan'); const s = G.s, ky = G.ky; const P = K().pan;
  tableBg(g, [['d_oil', 0, 4, 70]]);
  g.save(); g.translate(G.cx, G.cy + (P.shake > 0 ? -Math.sin(P.shake * 12) * 8 * P.shake : 0));
  flameRing(g, 0, 62 * s, 60 * s, 60 * s * ky, P.heat, t);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 8; drawAnchored(g, 'pan', s); g.shadowColor = 'transparent';
  const heatGlow = clamp((P.T - 160) / 140, 0, 1);
  if (heatGlow > 0) { g.fillStyle = `rgba(120,50,20,${heatGlow * .25})`; g.beginPath(); g.ellipse(0, 4 * s, 120 * s, 120 * s * ky, 0, 0, 7); g.fill(); }
  const oil = panOil(P);
  if (oil > .3) { g.fillStyle = `rgba(230,200,110,${clamp(oil / 25, .08, .3)})`; g.beginPath(); g.ellipse(-10 * s, 4 * s, clamp(40 + oil * 4, 40, 116) * s, clamp(40 + oil * 4, 40, 116) * s * ky, 0, 0, 7); g.fill(); }
  if (P.pool.w > .5) { const c = compCol(P.pool.comp); const r = clamp(Math.sqrt(P.pool.w) * 9, 14, 116); g.fillStyle = rgb(c, clamp(.35 + (1 - P.pool.water / Math.max(1, P.pool.w)) * .5, .35, .85)); g.beginPath(); g.ellipse(0, 4 * s, r * s, r * s * ky, 0, 0, 7); g.fill(); if (P.T > 99 && P.pool.water > 1) speckle(g, r * 2 * s, r * 2 * s * ky, mulberry((t * 20) | 0), 20, 'rgba(255,255,255,.5)', 2); }
  drawPiecesTop(g, [...P.pieces].sort((a, b) => a.y - b.y), s, ky, 'top');
  if (P.lid) { g.fillStyle = 'rgba(200,220,230,.18)'; g.beginPath(); g.ellipse(0, -10 * s, 128 * s, 128 * s * ky, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(220,235,240,.6)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(0, -40 * s, 14 * s, 8 * s, 0, 0, 7); g.fill(); }
  g.restore();
  for (const p of P.pieces) {
    const hot = P.T > 120 && p.moist > .5; const steam = p.core > 70 || (P.T > 100 && p.moist > .4);
    if (steam && Math.random() < .25) addParticle('steam', G.cx + p.x * s + (Math.random() - .5) * p.fw * s * .6, G.cy + p.y * s * ky - 10, s);
    if (hot && oil > 1 && Math.random() < .3) addParticle('spit', G.cx + p.x * s + (Math.random() - .5) * p.fw * s, G.cy + p.y * s * ky, s);
    if (Math.max(p.brB, p.brT) > 1.1 && Math.random() < .3) addParticle('smoke', G.cx + p.x * s, G.cy + p.y * s * ky - 10, s);
  }
  if (P.T > 235 && oil > 0 && Math.random() < .4) addParticle('smoke', G.cx + (Math.random() - .5) * 150 * s, G.cy, s);
};

const _drawPot0 = drawPot;
drawPot = function (g, t) {
  if (!kOK('o_pot')) return _drawPot0(g, t);
  const G = geo('pot'); const s = G.s, ky = G.ky; const Q = K().pot;
  tableBg(g, [['d_oil', 0, 4, 64]]);
  g.save(); g.translate(G.cx, G.cy);
  flameRing(g, 0, 150 * s, 70 * s, 70 * s * ky, Q.heat, t);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 8; drawAnchored(g, 'pot', s); g.shadowColor = 'transparent';
  const water = Q.pool.water, liq = Q.boilMode === 'oil' ? Q.oil : Q.pool.w; const ly = potLY(s); const IR = 105;
  g.save(); g.beginPath(); g.ellipse(0, ly, IR * s, IR * s * ky, 0, 0, 7); g.clip();
  if (liq <= 5) { const eg = g.createLinearGradient(0, ly - IR * s * ky, 0, ly + IR * s * ky); eg.addColorStop(0, '#8d8f90'); eg.addColorStop(1, '#4a4c4e'); g.fillStyle = eg; g.fillRect(-IR * s, ly - IR * s * ky, IR * 2 * s, IR * 2 * s * ky); }
  else { const c = Q.boilMode === 'oil' ? [214, 172, 72] : compCol(Q.pool.comp); const a = Q.boilMode === 'oil' ? .7 : clamp((1 - water / Math.max(1, Q.pool.w)) * 3, .05, .9); g.fillStyle = rgb(c, a); g.fillRect(-IR * s, ly - IR * s * ky, IR * 2 * s, IR * 2 * s * ky); }
  g.translate(0, ly);
  drawPiecesTop(g, [...Q.pieces].sort((a, b) => a.y - b.y), s * .9, ky, 'best');
  if (liq > 5) {
    const boil = Q.boilMode === 'oil' ? Q.pieces.reduce((a, p) => a + (p.moist > .3 && Q.T > 120 ? p.w : 0), 0) / 60 : clamp((Q.T - 80) / 20, 0, 1) * (Q.heat / 10) * 3;
    const n = Math.round(clamp(boil, 0, 4) * 22); const Rr = mulberry(((t * 6) | 0) + 3);
    for (let i = 0; i < n; i++) { const a = Rr() * 6.283, rr = Math.sqrt(Rr()) * (IR - 10); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.arc(Math.cos(a) * rr * s, Math.sin(a) * rr * s * ky, (1 + Rr() * 3) * s, 0, 7); g.stroke(); }
  }
  g.restore();
  if (Q.lid) { const lg = g.createRadialGradient(-30 * s, -40 * s, 10, 0, -10 * s, 118 * s); lg.addColorStop(0, '#f2f5f6'); lg.addColorStop(1, '#8c9498'); g.fillStyle = lg; g.beginPath(); g.ellipse(0, -6 * s, 118 * s, 118 * s * ky, 0, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(0, -16 * s, 16 * s, 8 * s, 0, 0, 7); g.fill(); }
  g.restore();
  if ((Q.T > 85 && liq > 5) || (Q.boilMode === 'oil' && Q.pieces.length && Q.T > 120)) for (let i = 0; i < 2; i++) if (Math.random() < .5) addParticle('steam', G.cx + (Math.random() - .5) * 160 * s, G.cy - 10, s);
  if (Q.boilMode === 'oil' && Q.T > 240 && Math.random() < .4) addParticle('smoke', G.cx + (Math.random() - .5) * 150 * s, G.cy, s);
};

const _drawOven0 = drawOven;
drawOven = function (g, t) {
  if (!kOK('o_oven')) return _drawOven0(g, t);
  const G = geo('oven'); const s = G.s, ky = G.ky; const O = K().oven;
  tableBg(g, []);
  g.save(); g.translate(G.cx, G.cy);
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 8; drawAnchored(g, 'oven', s); g.shadowColor = 'transparent';
  const glow = O.on ? clamp((O.T - 50) / 200, 0, 1) : clamp((O.T - 60) / 300, 0, .4);
  const f = s / 1.395; const wx = (80 - 405) * f, wy = (205 - 345) * f, ww = 650 * f, wh = 275 * f;
  if (glow > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const gg = g.createRadialGradient(0, wy + wh * .5, 10, 0, wy + wh * .5, ww * .6); gg.addColorStop(0, `rgba(255,120,40,${glow * .45})`); gg.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gg; g.fillRect(wx, wy, ww, wh); g.restore(); }
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
  drawPiecesTop(g, [...O.pieces].sort((a, b) => a.y - b.y), s, ky, 'top');
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 120 * f, wy); g.lineTo(wx + 40 * f, wy + wh); g.lineTo(wx, wy + wh); g.fill();
  g.restore();
  if (O.T > 120 && O.pieces.length && Math.random() < .2) addParticle('steam', G.cx + (Math.random() - .5) * 300 * s, G.cy - 40 * s, s);
};

const PLATE_IMG = { flat: ['o_plate', 140], deep: ['o_deep', 128], bowl: ['o_chawan', 72], don: ['o_chawan', 112] };   // どんぶりは、絵がないあいだ茶碗の絵を大きくして使う
const _drawPlateScene0 = drawPlateScene;
drawPlateScene = function (g, L, G, opt = {}) {
  const [key, outer] = PLATE_IMG[L.type] || PLATE_IMG.flat;
  if (!kOK(key)) return _drawPlateScene0(g, L, G, opt);
  const s = G.s, ky = G.ky || 1; const inner = plateInner(L.type);
  g.save(); g.translate(G.cx, G.cy); g.scale(1, ky);
  const [iw, ih] = imgDims(key); const w = 2 * outer * s * 1.02, h = w * ih / iw;
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.drawImage(KI[key], -w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  if (L.pool.w > 1) {
    const c = compCol(L.pool.comp); const thickish = (L.pool.w - L.pool.water) / L.pool.w;
    const r = Math.min(inner * .96, Math.sqrt(L.pool.w * 1000 / (L.type === 'flat' ? 6 : 14) / Math.PI));
    const [px, py] = L.type === 'flat' ? L.poolPos : [0, 0];
    if (!drawLiquidTex(g, poolTexKey(L.pool.comp), px * s, py * s, r * s, r * s * .96, c, .45)) { g.fillStyle = rgb(c, clamp(.35 + thickish * 3, .35, .95)); g.beginPath(); g.ellipse(px * s, py * s, r * s, r * s * .96, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse((px - r * .3) * s, (py - r * .35) * s, r * .35 * s, r * .1 * s, -.3, 0, 7); g.fill();
  }
  for (const sc of L.sauces) { g.strokeStyle = rgb(sc.c, .92); g.lineWidth = sc.w * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); sc.pts.forEach((q, i) => i ? g.lineTo(q[0] * s, q[1] * s) : g.moveTo(q[0] * s, q[1] * s)); g.stroke(); }
  if (opt.guide) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.setLineDash([3, 5]); g.beginPath(); g.arc(0, 0, inner * .55 * s, 0, 7); g.stroke(); g.setLineDash([]); }
  g.restore();
  g.save(); g.translate(G.cx, G.cy);
  drawPiecesTop(g, L.pieces, s, ky, 'best');
  g.scale(1, ky); for (const sp of L.specks) { g.fillStyle = sp.c; g.beginPath(); g.arc(sp.x * s, sp.y * s, Math.max(.7, sp.r * s), 0, 7); g.fill(); }
  g.restore();
  if (opt.steam && dishTemp(L) > 55) for (let i = 0; i < 2; i++) if (Math.random() < .4) addParticle('steam', G.cx + (Math.random() - .5) * 120 * s, G.cy - 20, s);
};
const _drawPlate0 = drawPlate;
drawPlate = function (g) {
  tableBg(g, [['d_jars', 0, 4, 70], ['d_oil', -0, 6, 56]]);
  drawPlateScene(g, K().plate, geo('plate'), { guide: lvl(S.skills.plate) >= 2 && UI.plateGuide, steam: true });
};

/* ---------- foraging scenes ---------- */
const FG_SCENE = {
  mountain: { img: 's_sato', basket: 'o_basket_sato', icon: '🌱', pts: [[.239, .526], [.464, .395], [.637, .573], [.145, .782], [.818, .752]] },
  shore: { img: 's_shore', basket: 'o_basket_shore', icon: '🐚', pts: [[.188, .425], [.564, .545], [.369, .674], [.145, .786], [.823, .678]] },
  forest: { img: 's_forest', basket: 'o_basket_forest', icon: '🍄', pts: [[.221, .439], [.517, .507], [.763, .408], [.179, .719], [.866, .723]] }
};
renderForage = function (el) {
  const st = forageState(); const L = FORAGE[FG.loc]; const SC = FG_SCENE[FG.loc];
  if (!st.spots[FG.loc] || st.spots[FG.loc].length !== SC.pts.length) { const R = mulberry(hashStr(FG.loc + S.day)); const items = L.items[season()] || []; st.spots[FG.loc] = SC.pts.map(([x, y]) => ({ x, y, item: R() < .7 && items.length ? items[(R() * items.length) | 0] : null, found: false })); }
  el.innerHTML = `<div class="mk-page"><div class="eyebrow">${season()}の採集・体力 ${st.stamina}</div><h2 class="mk-h">食材採集 <span aria-hidden="true">${SC.icon}</span></h2>
  <div class="row" style="margin-top:12px">${Object.entries(FORAGE).map(([id, f]) => `<button class="btn ${FG.loc === id ? 'on' : ''}" data-loc="${id}">${f.name}</button>`).join('')}</div>
  <p class="mk-p">景色の中の光る印をタップして探します（1回で体力1）。季節によって見つかるものが変わり、毎日入れ替わります。<br>今の季節の${L.name}：${[...new Set(L.items[season()] || [])].map(i => ING[i].name).join('・') || 'なし'}</p>
  <div class="mk-scene"><canvas id="fgCv"></canvas></div>
  <img class="mk-basket" src="${KIT_IMG[SC.basket]}" alt=""></div>`;
  el.querySelectorAll('[data-loc]').forEach(b => b.onclick = () => { FG.loc = b.dataset.loc; renderForage(el); });
  const c = $('#fgCv');
  c.onclick = e => {
    const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const sp = st.spots[FG.loc].find(q => Math.hypot((q.x - x) * 1.35, q.y - y) < .085);
    if (!sp) return toast('光る印のあたりを探してみよう');
    if (sp.found) return toast('ここはもう探した');
    if (st.stamina <= 0) return toast('今日はもう疲れた。また明日');
    st.stamina--; S.min += 15; sp.found = true;
    if (sp.item) { const I = ING[sp.item]; const amt = I.unit === 'g' ? (sp.item === 'asari' ? 150 : sp.item === 'wakame' ? 60 : 15) : 1 + ((Math.random() * 3) | 0); invAdd(sp.item, amt, 3 + (Math.random() < .3 ? 1 : 0), 100); S.seen[sp.item] = 1; toast(`${I.name}を見つけた！（${amt}${I.unit}）`); addSpec('farm', 2); }
    else toast('何もなかった…');
    save(); renderTop(); renderForage(el);
  };
  drawForage(c);
};
drawForage = function (c) {
  const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(r.width * d)) { c.width = r.width * d; c.height = r.height * d; }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const W = r.width, H = r.height; const SC = FG_SCENE[FG.loc];
  if (kOK(SC.img)) g.drawImage(KI[SC.img], 0, 0, W, H); else { g.fillStyle = '#3e5a34'; g.fillRect(0, 0, W, H); }
  const st = forageState(); const t = performance.now() / 1000;
  for (const sp of st.spots[FG.loc] || []) {
    const x = sp.x * W, y = sp.y * H, rr = Math.min(W, H) * .062;
    if (sp.found) {
      g.fillStyle = 'rgba(25,16,10,.82)'; g.beginPath(); g.arc(x, y, rr * 1.08, 0, 7); g.fill(); g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.stroke();
      if (sp.item) { const k = ING_SPR[sp.item]; const cv = k && sprCanvas(k); if (cv) { const s2 = rr * 1.5 / Math.max(cv.width, cv.height); g.drawImage(cv, x - cv.width * s2 / 2, y - cv.height * s2 / 2, cv.width * s2, cv.height * s2); } else { g.fillStyle = '#f2c063'; g.font = `700 ${rr}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✓', x, y); } }
      else { g.strokeStyle = '#a08060'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - rr * .4, y - rr * .4); g.lineTo(x + rr * .4, y + rr * .4); g.moveTo(x + rr * .4, y - rr * .4); g.lineTo(x - rr * .4, y + rr * .4); g.stroke(); }
    } else { const pulse = .5 + .5 * Math.sin(t * 3 + sp.x * 9); g.strokeStyle = `rgba(255,214,120,${.25 + pulse * .45})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, rr * (1.15 + pulse * .15), 0, 7); g.stroke(); }
  }
};
{ let left = Object.keys(KI).length; for (const k in KI) KI[k].addEventListener('load', () => { if (--left === 0 && typeof S !== 'undefined' && S && ['farm', 'forage'].includes(UI.screen)) render(); }); }
