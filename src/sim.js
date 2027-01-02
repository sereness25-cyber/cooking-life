/* =========================================================
   COOKING LIFE — state, ingredient pieces, simulation, evaluation
   ========================================================= */
ING.egg.liq = '#f0c24a';
let S = null;
const K = () => S.kitchen;
const nid = () => (S.uidc = (S.uidc || 1) + 1);
const newPool = () => ({ comp: {}, ext: V0(), w: 0, water: 0, T: 22, boil: 0 });
function freshKitchen() {
  return {
    board: { pieces: [], dirty: 0 }, bowl: { pieces: [], pool: newPool() },
    pan: { pieces: [], T: 22, heat: 0, fats: {}, lid: false, pool: newPool(), maxT: 22, burnt: 0 },
    oven: { pieces: [], T: 22, set: 180, on: false, maxT: 22 },
    pot: { pieces: [], T: 22, heat: 0, oil: 0, oilType: 'oil', lid: false, pool: newPool(), lastStir: 0, maxT: 22, scorch: 0 },
    plate: { pieces: [], pool: newPool(), type: 'flat', sauces: [], specks: [], poolPos: [0, 0] },
    log: [], t: 0, used: false, seasonEv: [], tastes: 0, startMin: S ? S.min : 540
  };
}
const STATIONS = ['board', 'bowl', 'pan', 'pot', 'oven', 'plate'];
const ST_NAME = { board: 'まな板', bowl: 'ボウル', pan: 'フライパン', pot: '鍋', oven: 'オーブン', plate: '盛り付け' };
const panOil = P => Object.values(P.fats).reduce((a, b) => a + b, 0);

/* ---------- pieces ---------- */
function thick(p) {
  if (p.form === 'egg') return 34;
  if (p.pile) return Math.max(1.2, Math.min(p.dims[0], p.dims[1], p.dims[2]));
  return Math.max(1.2, Math.min(p.dims[0], p.dims[1], p.dims[2]));
}
function basePiece(id, g, q, fresh) {
  const I = ING[id] || ING.water;
  const c = I.store === 'fridge' ? 5 : 20;
  return {
    id: nid(), ing: id, seed: (Math.random() * 1e9) | 0, w: g, water0: g * (I.water || 0), moist: 1, comp: { [id]: g }, ext: V0(), q: q || 2, fresh: fresh == null ? 100 : fresh,
    n: 1, pile: false, form: 'solid', dims: I.dims.slice(), ax: 0, ay: 1, fw: I.dims[0], fh: I.dims[1], rot: 0, x: 0, y: 0,
    core: c, mxB: c, mxT: c, maxCore: c, dryB: 0, dryT: 0, brB: 0, brT: 0, soft: 0, peel: I.peel ? 0 : null, washed: false, cut: false, cuts: 0,
    hist: {}, coat: 0, contam: false, var: 0, stir: 0, uni: 1, air: 0, elastic: 0, shell: 0, section: false, glaze: 0, crisp: 0, ex: 0, stick: 0, shaped: false
  };
}
function makePieces(id, g, q, fresh) {
  const I = ING[id];
  const out = [];
  if (id === 'pork') {
    const n = Math.max(1, Math.round(g / I.slice));
    for (let i = 0; i < n; i++) { const p = basePiece(id, g / n, q, fresh); const k = Math.sqrt((g / n) / I.slice); p.dims = [180 * k, 40, 3]; p.fw = p.dims[0]; p.fh = 40; out.push(p); }
    return out;
  }
  const p = basePiece(id, g, q, fresh);
  const defW = I.unit === 'g' ? (I.buyQty || 100) : (I.unitW || 100);
  if (id === 'rice') { p.core = p.mxB = p.mxT = p.maxCore = 60; p.form = 'grain'; p.pile = true; p.n = Math.round(g * 45); p.dims = [5, 3, 3]; const a = Math.sqrt(g * 1000 / 22); p.fw = a * 1.15; p.fh = a * .87; }
  else if (I.kind === 'paste') { p.form = 'paste'; const k = Math.cbrt(g / defW); p.dims = I.dims.map(d => d * k); p.fw = p.dims[0]; p.fh = p.dims[1]; }
  else if (id === 'egg') { p.form = 'egg'; p.washed = true; }
  else if (id === 'pasta') { const k = Math.sqrt(g / 100); p.dims = [250, 22 * k, 22 * k]; p.fw = 250; p.fh = 22 * k; p.washed = true; }
  else if (I.raw) { const k = Math.sqrt(g / defW); p.dims = [I.dims[0] * k, I.dims[1] * k, I.dims[2]]; p.fw = p.dims[0]; p.fh = p.dims[1]; p.washed = true; }
  else { const k = Math.cbrt(g / defW); p.dims = I.dims.map(d => d * k); p.fw = p.dims[0]; p.fh = p.dims[1]; }
  if (I.kind === 'season') p.washed = true;
  pieceHook(p, I, g);
  out.push(p);
  return out;
}
function scalePiece(p, f) {
  p.w *= f; p.water0 *= f; p.coat *= f;
  for (const k in p.comp) p.comp[k] *= f;
  for (let i = 0; i < 8; i++) p.ext[i] *= f;
}
function clonePiece(p) { const c = JSON.parse(JSON.stringify(p)); c.id = nid(); c.seed = (Math.random() * 1e9) | 0; return c; }
function pieceName(p) {
  if (p.name) return p.name;
  const I = ING[p.ing]; let n = I ? I.name : '食材';
  if (p.form === 'egg') return '卵（殻付き）';
  if (p.ing === 'egg' && p.form === 'liquid') return p.stir > 1 ? 'いり卵' : '割った卵';
  return n;
}
function cutStyle(p) {
  const I = ING[p.ing] || {};
  if (p.form === 'liquid' || p.form === 'grain' || p.look === 'mix') return '';
  if (!p.cut) return p.form === 'paste' ? '' : (p.ing === 'pork' && Math.min(...p.dims) <= 7 ? '薄切り' : '丸ごと');   // 豚バラ薄切りは最初から薄切り。ブロック肉は丸ごと
  const d = p.dims.slice().sort((a, b) => a - b); const [a, b, c] = d;
  if (c <= 6.5) return 'みじん切り';
  if (a <= 3.6 && b <= 6) return '千切り';
  if (a <= 7 && b >= 16) return (I.look === 'onion' || I.look === 'carrot' || I.look === 'tomato' || I.look === 'negi') && p.ringish ? '輪切り' : '薄切り';
  if (a <= 7) return '細切り';
  if (c / a <= 1.9) return a >= 26 ? '大きめの角切り' : '角切り';
  return 'ぶつ切り';
}
function tasteVec(p) {
  const v = p.ext.slice();
  const qm = [.82, .82, .95, 1.05, 1.15, 1.25][clamp(Math.round(p.q || 2), 1, 5)];
  const fr = p.fresh < 40 ? .8 : p.fresh < 70 ? .92 : 1;
  for (const k in p.comp) {
    const I = ING[k]; if (!I) continue; const g = p.comp[k]; const T = I.taste;
    let ck = 0; if (I.cookShift) ck = clamp((p.maxCore - 50) / 30, 0, 1);
    for (let d = 0; d < 8; d++) {
      let t = T[d];
      if (I.cookShift) { if (d === 5) t *= (1 - ck * .9); if (d === 0) t *= (1 + ck * .9); if (d === 7 && I.aromaHeat) t *= (1 - ck * .3); }
      if (!I.kind || I.kind !== 'season') { if (d === 4 || d === 6 || d === 7) t *= qm * fr; }
      v[d] += g * t;
    }
  }
  return v;
}
function poolVec(pool) {
  const v = pool.ext.slice();
  for (const k in pool.comp) { const I = ING[k]; if (!I) continue; for (let d = 0; d < 8; d++) v[d] += pool.comp[k] * I.taste[d]; }
  return v;
}
function tasteOf(pieces, pools) {
  const v = V0(); let W = 0;
  for (const p of pieces) { const t = tasteVec(p); for (let d = 0; d < 8; d++) v[d] += t[d]; W += p.w; }
  for (const pl of pools) if (pl && pl.w > .5) { const t = poolVec(pl); for (let d = 0; d < 8; d++) v[d] += t[d]; W += pl.w; }
  return { c: v.map(x => W > 0 ? Math.max(0, x / W) : 0), W };
}
function compCol(comp) {
  let r = 0, g = 0, b = 0, ws = 0;
  for (const k in comp) {
    const I = ING[k]; if (!I) continue;
    const st = k === 'water' ? .04 : k === 'salt' || k === 'sugar' ? .05 : (k === 'oil' || k === 'oliveoil') ? .25 : I.kind === 'season' ? 2.5 : 1;
    const c = hx(I.liq || I.col); const w = comp[k] * st; r += c[0] * w; g += c[1] * w; b += c[2] * w; ws += w;
  }
  return ws ? [r / ws, g / ws, b / ws] : [200, 200, 200];
}
function nativeUmami(p) { let u = 0; for (const k in p.comp) { const I = ING[k]; if (I && I.kind !== 'season') u += p.comp[k] * I.taste[4]; } return u; }

/* ---------- heat model ---------- */
function heatPiece(p, Tb, Tt, mode, dt) {
  const I = ING[p.ing] || {};
  const th = thick(p);
  const liquidish = p.form === 'liquid';
  if (mode === 'boil' || mode === 'steam') { p.dryB = Math.max(0, p.dryB - dt * .05); p.dryT = Math.max(0, p.dryT - dt * .05); }
  else {
    const dm = (liquidish ? 2.2 : 1) * (p.coat > 0 ? 1.5 : 1);
    p.dryB = clamp(p.dryB + Math.max(0, Tb - 100) * .0008 * dt * dm, 0, 1);
    p.dryT = clamp(p.dryT + Math.max(0, Tt - 100) * .0008 * dt * dm, 0, 1);
  }
  const sB = Tb > 100 ? 100 + (Tb - 100) * p.dryB : Tb;
  let sT = Tt > 100 ? 100 + (Tt - 100) * p.dryT : Tt;
  if (mode === 'pan') sT = Math.max(sT, (p.core + sT) / 2);
  p.mxB = Math.max(p.mxB, sB); p.mxT = Math.max(p.mxT, sT);
  const avg = (sB + sT) / 2;
  const k = Math.min(1, 2.5 / (th * th) * dt * (p.pile ? 1.3 : 1));
  p.core += (avg - p.core) * k;
  if (p.water0 > 0 && p.moist > .25 && p.core > 100) p.core = 100;
  p.maxCore = Math.max(p.maxCore, p.core);
  // browning (Maillard / caramelisation)
  const br = (I.brown || 1) * (p.coat > 0 ? 1.25 : 1) * (p.glaze > .2 ? 1.2 : 1);
  const rate = T => T > 115 ? .0065 * Math.pow((T - 115) / 100, 1.5) * br : 0;
  let dB = rate(sB) * dt, dT = rate(sT) * dt;
  if (p.stick > .3) dB *= 1.25;
  const f = clamp(10 / th, .4, 1) * .9;
  const preB = p.brB, preT = p.brT;
  p.brB += dB; p.brT += dT;
  const good = Math.max(0, Math.min(1, p.brB) - Math.min(1, preB)) + Math.max(0, Math.min(1, p.brT) - Math.min(1, preT));
  const bad = Math.max(0, p.brB - Math.max(1, preB)) + Math.max(0, p.brT - Math.max(1, preT));
  if (good > 0) { const gw = good / 2 * p.w * f; p.ext[4] += gw * .9; p.ext[6] += gw * .5; p.ext[7] += gw * 1.3; if (I.caramel) p.ext[0] += gw * .9 * I.caramel; }
  if (bad > 0) { const bw = bad / 2 * p.w * f; p.ext[3] += bw * 3; p.ext[7] -= bw * 1; p.ext[4] -= bw * .5; }
  // aromatics bloom in hot oil
  if (I.aromaHeat && sB > 95 && sB < 190 && mode !== 'boil') p.ext[7] += dt * .0035 * p.w * 6;
  if (p.ing === 'pepper' || p.comp.pepper) { if (sB > 200) p.ext[3] += dt * .00002 * p.comp.pepper; }
  // herbs lose aroma with heat
  if (I.prof === 'herb' && p.core > 70) p.ext[7] -= dt * .02 * p.w;
  // moisture
  if (p.water0 > 0) {
    let loss = 0;
    const pr = PROF[I.prof] || {};
    if (p.core > 55) loss += (pr.moist || .15) * (p.core - 55) / 45 * dt / 100 * (1 + 8 / th);
    if (mode !== 'boil' && sB > 100) loss += .00018 * dt * (sB - 100) / 100 * (10 / th) * (liquidish ? 2 : 1);
    if (mode === 'fry') loss *= 1.4;
    if (isDough(p)) loss *= .12;
    loss = Math.min(loss, p.moist - .15);
    if (loss > 0) { p.moist -= loss; p.w -= loss * p.water0; }
  }
  // softening
  const pr = PROF[I.prof];
  if (pr && pr.softTime && p.core > 78) p.soft += dt * ((p.core - 78) / 22) / pr.softTime;
  if (p.ing === 'pasta' && mode === 'boil' && p.core > 85) {
    const dry = p.comp.pasta || p.w;
    const target = dry * (1 + 1.25 * Math.min(p.soft, 1.4));
    const add = Math.max(0, (target - p.w) * Math.min(1, .03 * dt));
    p.w += add; p.water0 += add;
    p.dims[1] = p.dims[2] = Math.max(p.dims[1], 22 * Math.sqrt(dry / 100) * (1 + .5 * Math.min(1, p.soft)));
  }
  if (p.ing === 'rice' && mode === 'pan') p.crisp = clamp(p.crisp + dt * Math.max(0, sB - 150) * .00008, 0, 1);
  if (p.coat > 0 && mode === 'fry' && sB > 140) p.crisp = clamp(p.crisp + dt * .006 * (sB - 140) / 40, 0, 1.3);
  if (mode === 'fry' && sB > 150) p.crisp = clamp(p.crisp + dt * .002, 0, 1.3);
  // timers
  if (Tb > 60 || Tt > 60) p.hist[mode] = (p.hist[mode] || 0) + dt;
}

/* ---------- station steps ---------- */
function panStep(dt) {
  const P = K().pan, tool = PANS[S.tools.pan] || PANS.nonstick;
  const target = 22 + P.heat * 26.5 * (tool.hot || 1);
  P.T += (target - P.T) * Math.min(1, tool.resp * dt);
  const oil = panOil(P);
  let load = 0;
  for (const p of P.pieces) load += (P.T - p.core) * p.w * .00008 * (1 - p.dryB * .5);
  P.T -= load * dt / tool.cap;
  // pan sauce (pool)
  const pool = P.pool;
  if (pool.water > .5) {
    if (P.T > 100) {
      const ev = Math.min(pool.water, (P.T - 100) * .028 * dt * (P.lid ? .35 : 1) + .002 * dt);
      pool.water -= ev; pool.w -= ev;
      P.T -= (P.T - 102) * Math.min(1, .08 * dt) * (pool.water / (pool.water + 25));
    }
  }
  pool.T = Math.min(P.T, pool.water > 1 ? 100 : P.T);
  if (pool.water > 5) pool.boil += P.T > 98 ? dt : 0;
  // glaze & burnt sauce
  const solids = pool.w - pool.water;
  if (solids > .5 && pool.water < 3 && P.T > 175) { pool.ext[3] += dt * .004 * solids * (P.T - 175) / 40; P.burnt += dt * .02; }
  if (P.fats.butter > 0 && P.T > 140) { const bt = Math.min(P.fats.butter, 30); if (P.T < 190) pool.ext[7] += dt * .004 * bt; else pool.ext[3] += dt * .01 * bt; }
  if (oil > 0 && P.T > 235) { pool.ext[3] += dt * .005 * oil; P.burnt += dt * .01; }
  const contact = (oil > 2 || tool.stick === 0) ? .96 : .86;
  const n = P.pieces.length;
  for (const p of P.pieces) {
    const Tb = P.T * (p.form === 'liquid' ? .97 : contact);
    const Tt = P.lid ? Math.min(98, 25 + P.T * .45) : 25 + .25 * (p.core - 25);
    heatPiece(p, Tb, Tt, 'pan', dt);
    const pr = PROF[ING[p.ing]?.prof] || {};
    if (tool.stick > 0 && oil < 2 && (pr.meat || p.ing === 'egg') && P.T > 90) p.stick = clamp(p.stick + dt * .006 * tool.stick, 0, 1);
    if (oil > .3) {
      const a = Math.min(oil * .5, p.w * .00045 * dt * (p.coat > 0 ? 2.2 : 1) * (P.T > 120 ? 1 : .3) * (p.ing === 'egg' ? 1.5 : 1));
      if (a > 0) { for (const k in P.fats) { const s = P.fats[k] / oil * a; P.fats[k] -= s; p.comp[k] = (p.comp[k] || 0) + s; } p.w += a; }
    }
  }
  // sauce coats pieces
  if (pool.w > .3 && n) {
    const tot = P.pieces.reduce((a, p) => a + p.w / Math.sqrt(thick(p)), 0) || 1;
    const fr = Math.min(.9, .045 * dt * (P.T > 90 ? 2 : 1) * (pool.water < 5 ? 1.8 : 1));
    for (const k in pool.comp) {
      if (k === 'water') continue; const I = ING[k]; if (!I) continue;
      const mv = pool.comp[k] * fr;
      if (mv <= 0) continue;
      pool.comp[k] -= mv; const wv = mv * (1 - (I.water || 0));
      for (const p of P.pieces) { const s = (p.w / Math.sqrt(thick(p))) / tot; p.comp[k] = (p.comp[k] || 0) + mv * s; p.w += wv * s; }
      pool.w -= wv;
    }
    for (let d = 0; d < 8; d++) { const mv = pool.ext[d] * fr; pool.ext[d] -= mv; for (const p of P.pieces) p.ext[d] += mv * (p.w / Math.sqrt(thick(p))) / tot; }
    if (pool.water < 8 && P.T > 110 && P.T < 185) {
      const sweet = (P.pieces.reduce((a, p) => a + (p.comp.sugar || 0) + (p.comp.mirin || 0) + (p.comp.ketchup || 0) + (p.comp.soy || 0) * .3, 0));
      if (sweet > 1) for (const p of P.pieces) { p.glaze = clamp(p.glaze + dt * .012, 0, 1); p.ext[7] += dt * .001 * p.w; }
    }
    if (pool.w < .3) { pool.w = 0; pool.water = 0; }
  }
  P.maxT = Math.max(P.maxT, P.T);
}
function potStep(dt) {
  const Q = K().pot;
  const pool = Q.pool;
  const pW = Q.pieces.reduce((a, p) => a + p.w, 0);
  Q.boilMode = pool.water > 15 ? 'water' : Q.oil > 120 ? 'oil' : 'dry';
  if (Q.boilMode === 'water') {
    const m = (pool.w + pW * .8) / 1000 + .4;
    Q.T += (Q.heat * .10 / m - (Q.T - 22) * .0012 * (Q.lid ? .5 : 1)) * dt;
    if (Q.T > 100) Q.T = 100;
    if (Q.T >= 99.3 && Q.heat > 0) { const ev = Math.min(pool.water - 1, Q.heat * .06 * dt * (Q.lid ? .25 : 1)); if (ev > 0) { pool.water -= ev; pool.w -= ev; } }
    if (Q.T > 90) pool.boil += dt;
    const sub = clamp(pool.water / (pW * .9 + 1), 0, 1);
    for (const p of Q.pieces) {
      const Tt = sub >= 1 ? Q.T : (Q.lid ? Math.min(Q.T, 98) : lerp(30, Q.T, sub));
      heatPiece(p, Q.T, Tt, 'boil', dt);
      if (p.ing === 'potato' && p.soft > 1.9 && !p.crumble) { p.crumble = 1; toastOnce('crumble' + p.id, 'じゃがいもが煮崩れてきた'); }
      if (p.ing === 'potato' && p.soft > 1.5) { const m2 = Math.min(p.w * .002 * dt, p.w * .3); p.w -= m2; p.comp.potato = (p.comp.potato || 0) * (p.w / (p.w + m2)); pool.comp.potato = (pool.comp.potato || 0) + m2; pool.w += m2; }
    }
    exchange(pool, Q.pieces, dt, Q.T);
    const solids = pool.w - pool.water;
    const thickR = (pool.comp.curry || 0) / Math.max(1, pool.w) + (pool.comp.flour || 0) / Math.max(1, pool.w) * 1.5;
    if (thickR > .045 && Q.heat > 4 && K().t - Q.lastStir > 25) { pool.ext[3] += dt * .0015 * pool.w * (Q.heat - 4) / 6; Q.scorch += dt; }
    pool.T = Q.T;
  } else if (Q.boilMode === 'oil') {
    const m = Q.oil / 1000 * .5 + .3;
    let load = 0;
    for (const p of Q.pieces) load += (Q.T - p.core) * p.w * .00004 * (p.moist > .5 ? 1.4 : 1);
    Q.T += (Q.heat * .11 / m - (Q.T - 22) * .0015 - load / m) * dt;
    Q.T = Math.min(Q.T, 290);
    if (Q.T > 230) toastOnce('smoke' + Math.floor(K().t / 120), '⚠ 揚げ油から煙が出ています！火を弱めましょう');
    for (const p of Q.pieces) {
      heatPiece(p, Q.T * .97, Q.T * .97, 'fry', dt);
      const a = Math.min(Q.oil * .2, p.w * .0006 * dt * (p.coat > 0 ? 1.6 : 1) * (Q.T < 150 ? 1.8 : 1));
      if (a > 0) { Q.oil -= a; p.comp[Q.oilType] = (p.comp[Q.oilType] || 0) + a; p.w += a; }
    }
    if (Q.T > 240) pool.ext[3] += 0;
    pool.T = Q.T;
  } else {
    Q.T += ((22 + Q.heat * 24) - Q.T) * Math.min(1, .02 * dt);
    for (const p of Q.pieces) {
      heatPiece(p, Q.T * .85, Q.lid && (p.ing === 'rice' || p.ing === 'kome') ? Math.max(30, p.core * .95) : 30, 'pan', dt);
      if (Q.oil > .3) { const a = Math.min(Q.oil, p.w * .0004 * dt); Q.oil -= a; p.comp[Q.oilType] = (p.comp[Q.oilType] || 0) + a; p.w += a; }
    }
    pool.T = Q.T;
  }
  Q.maxT = Math.max(Q.maxT, Q.T);
}
function exchange(pool, pieces, dt, T) {
  if (pool.w <= 1 || !pieces.length) return;
  for (const p of pieces) {
    const th = thick(p);
    const k = clamp(.0022 * dt * (T > 70 ? 2.5 : 1) * (8 / th), 0, .4);
    for (const s of new Set([...Object.keys(pool.comp), ...Object.keys(p.comp)])) {
      const I = ING[s]; if (!I || !I.sol || s === p.ing) continue;
      const cb = (pool.comp[s] || 0) / pool.w, cp = (p.comp[s] || 0) / p.w;
      let mv = (cb - cp) * k * Math.min(p.w, pool.w);
      if (mv > 0) mv = Math.min(mv, pool.comp[s] || 0); else mv = Math.max(mv, -(p.comp[s] || 0));
      pool.comp[s] = (pool.comp[s] || 0) - mv; p.comp[s] = (p.comp[s] || 0) + mv;
    }
    if (T > 70) {
      const nat = nativeUmami(p);
      if (p.ex < .45 && nat > 0) {
        const fr = Math.min(.45 - p.ex, .0009 * dt * (8 / th));
        const out = nat * fr; p.ex += fr;
        p.ext[4] -= out; pool.ext[4] += out * 1.15; p.ext[6] -= out * .4; pool.ext[6] += out * .5; pool.ext[7] += out * .2;
      }
    }
  }
}
function plateStep(dt) {
  const L = K().plate;
  for (const p of L.pieces) p.core += (24 - p.core) * clamp(.0016 * dt * (10 / thick(p)), 0, 1);
  if (L.pool.w > 0) L.pool.T += (24 - L.pool.T) * clamp(.0009 * dt * (L.type === 'deep' ? .8 : 1.3), 0, 1);
}
function idleStep(dt) {
  for (const st of ['board', 'bowl']) for (const p of K()[st].pieces) p.core += (22 - p.core) * clamp(.0004 * dt, 0, 1);
}
function simulate(dt) {
  const k = K(); k.t += dt;
  panStep(dt); potStep(dt); bakeHooks(dt); plateStep(dt); idleStep(dt);
  S.min += dt / 60;
}

/* ---------- pieces: operations ---------- */
function splitPiece(st, p, axis, f) {
  f = clamp(f, .03, .97);
  const L = K()[st].pieces; const idx = L.indexOf(p); if (idx < 0) return null;
  const di = axis === 'x' ? p.ax : p.ay;
  const span = axis === 'x' ? p.fw : p.fh;
  if (span * f < 1.2 || span * (1 - f) < 1.2) return null;
  const A = clonePiece(p), B = clonePiece(p);
  scalePiece(A, f); scalePiece(B, 1 - f);
  A.dims[di] = p.dims[di] * f; B.dims[di] = p.dims[di] * (1 - f);
  const sr = p.src || [0, 0, 1, 1];
  if (axis === 'x') { const m = sr[0] + (sr[2] - sr[0]) * f; A.src = [sr[0], sr[1], m, sr[3]]; B.src = [m, sr[1], sr[2], sr[3]]; }
  else { const m = sr[1] + (sr[3] - sr[1]) * f; A.src = [sr[0], sr[1], sr[2], m]; B.src = [sr[0], m, sr[2], sr[3]]; }
  A.peeledAtCut = B.peeledAtCut = (p.peel || 0) >= .85;
  const gap = 2.5;
  if (axis === 'x') { A.fw = p.fw * f; B.fw = p.fw * (1 - f); const left = p.x - p.fw / 2; A.x = left + A.fw / 2 - gap; B.x = left + A.fw + B.fw / 2 + gap; }
  else { A.fh = p.fh * f; B.fh = p.fh * (1 - f); const top = p.y - p.fh / 2; A.y = top + A.fh / 2 - gap; B.y = top + A.fh + B.fh / 2 + gap; }
  for (const q of [A, B]) {
    q.cut = true; q.cuts = (p.cuts || 0) + 1;
    if (p.maxCore > 42 && (ING[p.ing] || {}).raw) q.section = true;
    if (!p.cut && (ING[p.ing].look === 'onion' || ING[p.ing].look === 'carrot' || ING[p.ing].look === 'tomato' || ING[p.ing].look === 'negi')) q.ringish = axis === 'x' ? (p.dims[p.ax] >= p.dims[p.ay]) : (p.dims[p.ay] > p.dims[p.ax]);
    else q.ringish = p.ringish && p.ringAxis === axis;
    q.ringAxis = p.ringAxis || axis;
  }
  L.splice(idx, 1, A, B);
  return [A, B];
}
function chopPile(p) {
  let i = 0; for (let k = 1; k < 3; k++) if (p.dims[k] > p.dims[i]) i = k;
  if (p.dims[i] < 1.6) return false;
  const f = .62; p.dims[i] = Math.max(1.4, p.dims[i] * f); p.n = Math.round(p.n / f);
  p.var = clamp(p.var + .015 + Math.random() * .02 - lvl(S.skills.knife) * .003, 0, 1); p.cut = true; p.cuts++;
  return true;
}
function gatherPieces(st, list) {
  if (list.length < 2) return null;
  const L = K()[st].pieces;
  const g = mergeInto(list, { keepIng: true });
  g.pile = true; g.n = list.reduce((a, p) => a + (p.n || 1), 0);
  // weighted dims
  const W = list.reduce((a, p) => a + p.w, 0);
  g.dims = [0, 1, 2].map(i => list.reduce((a, p) => a + p.dims[i] * p.w, 0) / W);
  const sizes = list.map(p => p.w / (p.n || 1)); const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
  const sd = Math.sqrt(sizes.reduce((a, b) => a + (b - mean) ** 2, 0) / sizes.length);
  g.var = clamp(Math.max(...list.map(p => p.var || 0), sd / (mean || 1) * .8), 0, 1);
  const area = list.reduce((a, p) => a + p.fw * p.fh, 0) * .75;
  g.fw = Math.sqrt(area) * 1.15; g.fh = Math.sqrt(area) * .87;
  g.x = list.reduce((a, p) => a + p.x, 0) / list.length; g.y = list.reduce((a, p) => a + p.y, 0) / list.length;
  g.cut = list.some(p => p.cut); g.ringish = list[0].ringish; g.section = list.some(p => p.section);
  for (const p of list) { const i = L.indexOf(p); if (i >= 0) L.splice(i, 1); }
  L.push(g);
  return g;
}
function mergeInto(list, opt = {}) {
  const W = list.reduce((a, p) => a + p.w, 0) || 1;
  const m = basePiece(list[0].ing, 0, 2, 100);
  m.comp = {}; m.w = 0; m.water0 = 0;
  const wavg = key => list.reduce((a, p) => a + (p[key] || 0) * p.w, 0) / W;
  for (const p of list) {
    for (const k in p.comp) m.comp[k] = (m.comp[k] || 0) + p.comp[k];
    for (let d = 0; d < 8; d++) m.ext[d] += p.ext[d];
    m.w += p.w; m.water0 += p.water0; m.coat += p.coat || 0; m.shell += p.shell || 0;
    m.contam = m.contam || p.contam; for (const h in p.hist) m.hist[h] = Math.max(m.hist[h] || 0, p.hist[h]);
  }
  m.moist = m.water0 > 0 ? list.reduce((a, p) => a + p.moist * p.water0, 0) / m.water0 : 1;
  for (const key of ['core', 'brB', 'brT', 'soft', 'dryB', 'dryT', 'stir', 'air', 'elastic', 'glaze', 'crisp', 'q', 'var']) m[key] = wavg(key);
  m.maxCore = Math.min(...list.map(p => p.maxCore)); m.mxB = Math.min(...list.map(p => p.mxB)); m.mxT = Math.min(...list.map(p => p.mxT));
  m.fresh = Math.min(...list.map(p => p.fresh));
  m.washed = list.every(p => p.washed); m.peel = null;
  let dom = null, dg = -1; for (const k in m.comp) { const I = ING[k]; if (I && I.kind !== 'season' && m.comp[k] > dg) { dg = m.comp[k]; dom = k; } }
  m.ing = opt.keepIng ? list[0].ing : (dom || list[0].ing);
  m.x = list[0].x; m.y = list[0].y;
  if (!opt.keepIng) { m.look = 'mix'; m.mixCol = compCol(m.comp); }
  return m;
}
function mixtureForm(comp, w) {
  const meat = Object.keys(comp).some(k => ING[k] && ING[k].prof === 'mince');
  const flour = (comp.flour || 0) + (comp.katakuri || 0) + (comp.bflour || 0);
  const liq = (comp.milk || 0) + (comp.water || 0) + (comp.egg || 0) + (comp.cream || 0) + (comp.coconut || 0);
  if (meat || (flour / w > .25 && liq / w < .42)) return 'paste';
  return 'liquid';
}
function mixtureName(m) {
  const c = m.comp; const W = m.w;
  const fl0 = (c.bflour || 0) + (c.flour || 0);
  if (fl0 / W > .22) return c.yeast ? 'パン生地' : (c.egg || 0) / W > .25 ? 'ケーキ生地' : (c.butter || 0) > 0 ? 'クッキー生地' : '生地';
  const nonSea = Object.keys(c).filter(k => ING[k] && ING[k].kind !== 'season');
  if (!nonSea.length) return (c.cream || 0) / W > .5 ? (m.air > .55 ? 'ホイップクリーム' : '生クリーム') : '合わせ調味料';
  if ((c.mince || 0) > 0) return (c.onion || 0) > 0 ? 'ハンバーグだね' : 'ひき肉だね';
  if ((c.cream || 0) / W > .5) return m.air > .55 ? 'ホイップクリーム' : '生クリーム';
  if ((c.chocolate || 0) / W > .5) return '溶かしチョコ';
  const fl = (c.bflour || 0) + (c.flour || 0);
  if (fl / W > .22) return c.yeast ? 'パン生地' : (c.egg || 0) / W > .25 ? 'ケーキ生地' : (c.butter || 0) > 0 ? 'クッキー生地' : '生地';
  if ((c.egg || 0) / W > .15 && (c.milk || 0) / W > .3 && c.sugar) return 'プリン液';
  if ((c.egg || 0) / W > .4) return '卵液';
  if ((c.flour || 0) / W > .25) return '生地';
  return (ING[m.ing] ? ING[m.ing].name : '') + 'のミックス';
}
function crackEgg(p, speed) {
  // speed in mm/ms
  if (speed < .12) return 'weak';
  p.shell = speed > .55 ? clamp((speed - .55) * 2 + Math.random() * .4, .2, 1.2) : 0;
  const shellW = p.w * .12;
  scalePiece(p, (p.w - shellW) / p.w);
  p.form = 'liquid'; p.cracked = true; p.dims = [96, 86, 9]; p.fw = 96; p.fh = 86;
  return p.shell > 0 ? 'shell' : 'ok';
}

/* ---------- hygiene/safety ---------- */
function pieceSafe(p) {
  const issues = [];
  for (const k in p.comp) {
    const pr = PROF[(ING[k] || {}).prof];
    if (pr && pr.meat && pr.safe > 0 && p.comp[k] > 1 && p.maxCore < pr.safe) issues.push(`${ING[k].name}に火が通りきっていません（中が${Math.round(p.maxCore)}℃。${pr.safe}℃以上まで焼きましょう）`);
  }
  if (p.contam && p.maxCore < 75) issues.push(`${pieceName(p)}に、生肉をさわった包丁やまな板の菌がついています`);
  if (p.fresh < 12) issues.push(`${pieceName(p)}が傷んでいる`);
  if ((p.comp.egg || 0) > 0 && p.form === 'liquid' && p.maxCore < 60 && p.fresh < 60) issues.push('古い卵を生で使っています');
  return issues;
}

/* ---------- evaluation ---------- */
function texScore(p) {
  const sx = specialTex(p);
  if (sx != null) { let s2 = sx; const b2 = Math.max(p.brB, p.brT); if (b2 > 1.15) s2 *= Math.max(.15, 1 - (b2 - 1.15) * 1.3); return clamp(s2 - specialPenalty(p), 0, 1.1); }
  const I = ING[p.ing] || {}; const pr = PROF[I.prof] || {};
  let s = .8;
  if (p.look === 'mix' && p.form === 'paste') {
    const mp = PROF.mince; const mc = p.maxCore;
    s = mc < mp.safe ? .25 : mc <= mp.ideal[1] ? 1 : mc <= mp.ok[1] ? .8 : .55;
    s *= lerp(.7, 1, clamp((p.moist - .65) / .25, 0, 1));
    if (p.elastic < .3) s -= .15; else if (p.elastic > 1.8) s -= .1;
    if (p.form === 'paste' && !p.shaped && (p.hist.pan || 0) > 0) s -= .05;
  } else if (pr.meat) {
    const mc = p.maxCore;
    if (mc < 40) s = .2;
    else if (pr.safe > 0 && mc < pr.safe) s = .3;
    else if (mc >= pr.ideal[0] && mc <= pr.ideal[1]) s = 1;
    else if (mc >= pr.ok[0] && mc <= pr.ok[1]) s = .78;
    else if (mc > pr.over) s = .42; else s = .6;
    s *= lerp(.72, 1, clamp((p.moist - .68) / .25, 0, 1));
    const cooked = (p.hist.pan || 0) + (p.hist.fry || 0);
    const br = Math.max(p.brB, p.brT);
    if (cooked > 20) { if (br >= .35 && br <= 1) s += .08; else if (br < .15) s -= .08; }
    if (p.crisp > .5) s += .06;
  } else if (pr.egg) {
    if (p.form === 'egg') { const mc = p.maxCore; s = mc < 55 ? .4 : mc < 62 ? .75 : mc <= 80 ? 1 : mc <= 88 ? .85 : .7; }
    else {
      const set = p.mxB > 74 && p.maxCore > 64;
      if (!set) s = p.maxCore < 45 ? .35 : .55;
      else s = p.maxCore > 96 ? .68 : p.maxCore > 88 ? .85 : 1;
      if (p.air > .4) s += .05;
      if (p.look === 'mix' && p.uni < .7) s -= .1;
    }
  } else if (pr.rice) {
    s = .85 + ((p.hist.pan || 0) > 20 ? .1 : 0) + p.crisp * .05;
    if (p.moist < .7) s -= .2;
  } else if (pr.softTime) {
    const so = p.soft;
    if (so < .12) s = pr.rawOk;
    else if (so >= pr.ideal[0] && so <= pr.ideal[1]) s = 1;
    else if (so < pr.ideal[0]) s = lerp(Math.max(pr.rawOk, .4), 1, so / pr.ideal[0]);
    else if (so > pr.over) s = .45; else s = lerp(1, .6, (so - pr.ideal[1]) / (pr.over - pr.ideal[1]));
    if (p.crumble) s -= .1;
    if (p.crisp > .5) s += .05;
    if (I.peel && p.peel != null && p.peel < .7 && p.ing !== 'potato') s -= .2;
  }
  const br = Math.max(p.brB, p.brT);
  if (br > 1.15) s *= Math.max(.15, 1 - (br - 1.15) * 1.3);
  if (p.shell > 0) s -= .25 * Math.min(1, p.shell);
  s -= specialPenalty(p);
  return clamp(s, 0, 1.1);
}
function dishPieces() { const L = K().plate; return { pieces: L.pieces, pool: L.pool }; }
function features(pieces, pool, extraPool) {
  const ingG = {}, meth = {}, cutOf = {}, cutW = {};
  let filleted = false, tempered = false, proofMax = 0, glutenMax = 0, airMax = 0;
  let eggStir = 0, eggMixed = false, eggWhole = false, kneaded = false, beefThick = 0;
  const addM = (i, m) => { (meth[i] = meth[i] || new Set()).add(m); };
  for (const p of pieces) {
    const ms = [];
    if ((p.hist.pan || 0) > 15) ms.push('pan');
    if ((p.hist.boil || 0) > 20) ms.push('boil');
    if ((p.hist.fry || 0) > 15) ms.push('fry');
    if (!ms.length && p.maxCore < 50) ms.push('raw');
    if ((p.hist.mix || 0) > 0 || p.look === 'mix') ms.push('mix');
    for (const k in p.comp) { ingG[k] = (ingG[k] || 0) + p.comp[k]; for (const m of ms) addM(k, m); }
    const cs = cutStyle(p); if (cs && (!cutW[p.ing] || p.w > cutW[p.ing])) { cutW[p.ing] = p.w; cutOf[p.ing] = cs; }
    if (p.comp.egg) { eggStir = Math.max(eggStir, p.stir); if (p.look === 'mix') eggMixed = true; if (p.form === 'egg') eggWhole = true; }
    if (p.elastic > .3) kneaded = true;
    if ((p.hist.oven || 0) > 30) for (const k in p.comp) addM(k, 'oven');
    if (p.filleted) filleted = true; if (p.tState === 3 && p.core < 28) tempered = true;
    proofMax = Math.max(proofMax, p.proof || 0); glutenMax = Math.max(glutenMax, p.comp.yeast ? p.elastic : 0); airMax = Math.max(airMax, p.air || 0);
    if (p.ing === 'beef') beefThick = Math.max(beefThick, p.dims[2]);
  }
  if (pool && pool.w > .5) for (const k in pool.comp) { ingG[k] = (ingG[k] || 0) + pool.comp[k]; if (pool.boil > 20) addM(k, 'boil'); }
  if (extraPool && extraPool.w > .2) for (const k in extraPool.comp) ingG[k] = (ingG[k] || 0) + extraPool.comp[k];
  const soup = pool && pool.w >= 90 && pool.water / pool.w > .45;
  return { ingG, meth, cutOf, eggStir, eggMixed, eggWhole, kneaded, beefThick, soup, filleted, tempered, proofMax, glutenMax, airMax };
}
function matchRecipe(f) {
  const main = Object.keys(f.ingG).filter(k => ING[k] && (ING[k].kind !== 'season' || ING[k].main) && f.ingG[k] >= 6);
  const mainW = main.reduce((a, k) => a + f.ingG[k], 0) || 1;
  let best = null, bs = -1;
  for (const r of RECIPES) {
    if (typeof slSkip === 'function' && slSkip(r.id)) continue;   // 店のレベルでまだ解放されていないレシピ（shoplv.js）
    let tot = 0, got = 0;
    for (const n of r.need) {
      const ids = n.i.split('|');
      const w = ids.every(isSeason) ? .6 : 1; tot += w;
      const g = ids.reduce((a, id) => a + (f.ingG[id] || 0), 0);
      if (g < n.g * .6) continue;
      if (n.m) {
        if (ids.some(id => f.meth[id] && n.m.split('|').some(mm => f.meth[id].has(mm)))) got += w; else got += w * .35;
      } else got += w;
    }
    let sc = got / tot;
    if (r.chk) sc *= lerp(.55, 1, r.chk(f));
    const allowed = new Set([...r.need.flatMap(n => n.i.split('|')), ...(r.opt || [])]);
    let extra = 0;
    for (const i of main) if (!allowed.has(i)) { const sh = f.ingG[i] / mainW; if (sh > .08) extra += sh > .3 ? .28 : .13; }
    sc -= Math.min(.5, extra);
    if (sc > bs) { bs = sc; best = r; }
  }
  return { r: best, s: bs };
}
function creativeName(f, pieces, pool) {
  const main = Object.keys(f.ingG).filter(k => ING[k] && (ING[k].kind !== 'season' || ING[k].main) && k !== 'water').sort((a, b) => f.ingG[b] - f.ingG[a]);
  const nm = main.slice(0, 2).map(k => ING[k].name.replace('薄切り', '').replace('切り身', '').replace('ステーキ肉', '肉'));
  const ms = new Set(); for (const k of main) if (f.meth[k]) for (const m of f.meth[k]) ms.add(m);
  let tail = '盛り合わせ';
  if (ms.has('fry')) tail = '揚げ';
  else if (f.soup) tail = 'スープ';
  else if (ms.has('boil')) tail = '煮込み';
  else if (ms.has('pan')) tail = (f.ingG.soy || f.ingG.miso) ? '炒め' : 'ソテー';
  else if (ms.has('raw')) tail = (f.ingG.oliveoil || f.ingG.vinegar) ? 'サラダ' : '和え';
  if (!nm.length) return f.soup ? '特製スープ' : '特製ソース';
  return nm.join('と') + 'の' + tail;
}
function evaluateDish(pieces, pool, plate) {
  pieces = pieces.filter(p => p.w > .2);
  const hasPool = pool && pool.w > 2;
  if (!pieces.length && !hasPool) return null;
  const tv = tasteOf(pieces, [pool, plate ? plate.sauceP : null]);
  const c = tv.c; const W = tv.W;
  const f = features(pieces, pool, plate ? plate.sauceP : null);
  const notes = [];
  // ---- taste (30)
  const salt = c[1];
  const dessert = c[0] > 1.4 && salt < .6;
  let tS = dessert ? 9 * bell(c[0], 2.5, 8) + 5 * (salt > .02 && salt < .45 ? 1 : .6) : salt < .2 ? 1 : salt < 1 ? 8 * Math.exp(-(((salt - 1) / .42) ** 2)) : 8 * Math.exp(-(((salt - 1.05) / .3) ** 2));
  tS += dessert ? 6 * clamp(c[6] / 1.1, 0, 1) : 7 * clamp(c[4] / 1, 0, 1);
  tS += 5 * clamp(c[6] / .7, 0, 1) - (c[6] > 2.4 ? Math.min(3, (c[6] - 2.4) * 2) : 0);
  tS += 4 * clamp(c[7] / .45, 0, 1);
  let bal = 6;
  const bitterOk = (f.ingG.chocolate || 0) > 10 ? .9 : .25;
  if (c[3] > bitterOk) bal -= Math.min(5, (c[3] - bitterOk) * 6);
  if (c[0] > 1.6 && !dessert) bal -= Math.min(3, (c[0] - 1.6) * 2.5);
  if (c[2] > .9) bal -= Math.min(3, (c[2] - .9) * 3);
  if (c[5] > 1.4) bal -= Math.min(3, (c[5] - 1.4) * 2);
  if (c[2] > .12 && c[2] < .7 && c[4] > .6) bal += .5;
  if (c[0] > .25 && c[0] < 1.2 && c[1] > .6) bal += .5;
  tS += clamp(bal, 0, 6);
  notes.push(...specialNotes(pieces));
  if (salt < .45 && !dessert) notes.push('味が薄い'); else if (salt > 1.45) notes.push('塩辛い');
  if (c[3] > .35) notes.push('焦げの苦味');
  // 素材の質（★）と鮮度：★2がふつう。★が高いほど味の点が上がり、鮮度が落ちると下がる（数値は仮）
  const qW = pieces.reduce((a, p) => a + p.w, 0);
  const qAvg = qW ? pieces.reduce((a, p) => a + (Math.round(p.q) || 2) * p.w, 0) / qW : 2, fAvg = qW ? pieces.reduce((a, p) => a + (p.fresh == null ? 100 : p.fresh) * p.w, 0) / qW : 100;
  const qBon = clamp((qAvg - 2) * 2.5, -2.5, 7.5), fPen = fAvg < 40 ? -5 : fAvg < 70 ? -2 : 0;
  tS += qBon + fPen;
  if (qBon >= 2.5) notes.push(`素材が良い（★${r1(qAvg)}）`);   // 質が低い・鮮度が落ちた は severeAdj で文にする
  const taste = clamp(tS, 0, 30);
  // ---- texture (20)
  let tw = 0, ts = 0;
  for (const p of pieces) { const s = texScore(p); ts += s * p.w; tw += p.w; }
  if (hasPool) { let ps = 1; if (f.soup && pool.T < 45) ps = .85; ts += ps * pool.w * .5; tw += pool.w * .5; }
  const texture = clamp(20 * (tw ? ts / tw : .5), 0, 20);
  // ---- aroma (15)
  const burntW = pieces.reduce((a, p) => a + (Math.max(p.brB, p.brT) > 1.2 ? p.w : 0), 0);
  const burntShare = W ? burntW / W : 0;
  let aroma = 15 * clamp(c[7] / .5, 0, 1) - burntShare * 10 - (c[3] > .4 ? 3 : 0);
  if (f.soup && pool.T > 60) aroma += 1;
  aroma += qW ? clamp((qAvg - 2) * .8, -1, 2.4) + (fAvg < 40 ? -2 : fAvg < 70 ? -.8 : 0) : 0;   // 良い素材は香りも立つ
  aroma = clamp(aroma, 0, 15);
  // ---- look (15)
  let look = 0;
  const R = plateInner(plate ? plate.type : 'flat');
  const cols = new Set(); let area = 0, cx = 0, cy = 0, aw = 0, outside = 0, overlaps = 0;
  for (const p of pieces) {
    const col = pieceCol(p, 'best'); const br = Math.max(p.brB, p.brT);
    const cc = brownCol(col, br, p);
    const h = rgbHue(cc); const a = p.fw * p.fh;
    if (a > 60 || pieces.length < 3) cols.add(h.s < .18 ? (h.l > .7 ? 'w' : h.l < .25 ? 'k' : 'g') : Math.round(h.h / 30) % 12);
    area += a; cx += p.x * a; cy += p.y * a; aw += a;
    const d = Math.hypot(p.x, p.y) + Math.max(p.fw, p.fh) / 2;
    if (d > R) outside += Math.min(1, (d - R) / Math.max(p.fw, p.fh)) * a;
  }
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
    const a = pieces[i], b = pieces[j];
    if (Math.abs(a.x - b.x) < (a.fw + b.fw) / 2.4 && Math.abs(a.y - b.y) < (a.fh + b.fh) / 2.4) overlaps++;
  }
  if (hasPool) { cols.add(Math.round(rgbHue(compCol(pool.comp)).h / 30) % 12); area += Math.min(Math.PI * R * R * .7, pool.w * 1000 / 9); }
  if (plate && plate.sauces.length) cols.add('sauce');
  const nc = cols.size; look += [0, 1.5, 3, 4, 4.5][Math.min(4, nc)] || 4.5;
  const inner = Math.PI * R * R; const cov = area / inner;
  look += cov < .12 ? 1 : cov < .2 ? 2.2 : cov <= .62 ? 3 : cov <= .85 ? 2 : 1;
  if (aw) { const d = Math.hypot(cx / aw, cy / aw) / R; look += 3 * clamp(1 - d * 1.6, 0, 1); } else look += 2;
  look += overlaps > 0 ? 1.5 : pieces.length === 1 ? 1 : .5;
  if (plate && plate.sauces.length) look += 1;
  if (plate && plate.deco) look += dessertLook(plate);   // デザート台の飾り（sweets.js）
  if (pieces.some(p => (ING[p.ing] || {}).prof === 'herb' || p.comp.parsley || p.comp.basil)) look += 1;
  if (plate) { if (f.soup && plate.type === 'flat') { look -= 4; notes.push('汁物を平皿に盛っている'); } if (f.soup && plate.type !== 'flat') look += 1; }
  look -= burntShare * 6; look -= (aw ? outside / aw : 0) * 6;
  look = clamp(look, 0, 15);
  // ---- technique (15)
  let tech = 0;
  const groups = {};
  for (const p of pieces) if (p.cut && !p.pile && p.look !== 'mix') (groups[p.ing] = groups[p.ing] || []).push(p.w);
  let cvs = [];
  for (const k in groups) if (groups[k].length >= 2) { const a = groups[k]; const m = a.reduce((x, y) => x + y, 0) / a.length; const sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); cvs.push(sd / m); }
  const piles = pieces.filter(p => p.pile && p.cut);
  for (const p of piles) cvs.push(p.var * 1.2);
  tech += cvs.length ? 3 * clamp(1 - (cvs.reduce((a, b) => a + b, 0) / cvs.length) / .55, 0, 1) : 2.2;
  const pre = K().log.filter(e => e.k === 'addHot');
  const proteins = pre.filter(e => e.protein);
  tech += proteins.length ? 2 * clamp(proteins.reduce((a, e) => a + clamp((e.T - 100) / 70, 0, 1), 0) / proteins.length, 0, 1) : 1.6;
  const prot = pieces.filter(p => PROF[(ING[p.ing] || {}).prof]?.meat || p.comp.egg);
  tech += prot.length ? 3 * prot.reduce((a, p) => a + texScore(p), 0) / prot.length : 2.4;
  tech += 2 * clamp(1 - burntShare * 2.5, 0, 1);
  const sev = K().seasonEv; const during = sev.filter(e => e.when !== 'plate').length;
  tech += sev.length ? (during ? 2 : 1.2) : .8;
  let hyg = 2; if (pieces.some(p => p.contam)) hyg -= 1; if (pieces.some(p => p.shell > 0)) { hyg -= .8; notes.push('卵の殻が混入'); } if (pieces.some(p => !p.washed && (ING[p.ing] || {}).peel === undefined && p.maxCore < 60 && (ING[p.ing] || {}).cat === '野菜')) hyg -= .5;
  tech += clamp(hyg, 0, 2);
  tech += S.tools.sharp > 45 ? 1 : .4;
  tech = clamp(tech, 0, 15);
  // ---- classification
  const unsafe = []; for (const p of pieces) unsafe.push(...pieceSafe(p));
  const mr = matchRecipe(f);
  let cls = mr.s >= .85 ? '定番料理' : mr.s >= .55 ? 'アレンジ料理' : '創作料理';
  const nonSea = Object.keys(f.ingG).filter(k => ING[k] && (ING[k].kind !== 'season' || ING[k].main) && k !== 'water');
  // ---- creativity (5)
  let creat = cls === '定番料理' ? 1 + Math.min(1.5, (nonSea.length - (mr.r ? mr.r.need.length : 1)) * .5 + (plate && plate.sauces.length ? .5 : 0)) : cls === 'アレンジ料理' ? 3 + Math.min(1, nonSea.length * .2) : 3.6 + Math.min(1.4, nonSea.length * .35);
  creat = clamp(creat, 0, 5);
  const rawTotal = taste + texture + aroma + look + tech + creat;
  // シビアな点：料理の腕（レベル）で上限が上がる・品質と鮮度で下がる（severeAdj）
  const SV = severeAdj({ taste, texture, aroma, look, tech }, qAvg, fAvg, notes);
  let total = SV.taste + SV.texture + SV.aroma + SV.look + SV.tech + creat;
  if (burntShare > .5 || rawTotal < 25 || (!nonSea.length && !hasPool)) cls = '調理失敗';
  if (cls === '調理失敗') creat = 0, total = SV.taste + SV.texture + SV.aroma + SV.look + SV.tech;
  const name = cls === '定番料理' ? mr.r.name : cls === 'アレンジ料理' ? (() => { const ex = nonSea.filter(k => mr.r && !mr.r.need.some(n => n.i.split('|').includes(k))).sort((a, b) => f.ingG[b] - f.ingG[a])[0]; return ex ? `${ING[ex].name.replace('薄切り', '').replace('切り身', '')}入り${mr.r.name}` : `アレンジ${mr.r.name}`; })() : cls === '調理失敗' ? '失敗作' : creativeName(f, pieces, pool);
  const temp = (() => { let a = 0, w = 0; for (const p of pieces) { a += p.core * p.w; w += p.w; } if (hasPool) { a += pool.T * pool.w; w += pool.w; } return w ? a / w : 22; })();
  const meatG = Object.keys(f.ingG).filter(k => PROF[(ING[k] || {}).prof]?.meat).reduce((a, k) => a + f.ingG[k], 0);
  const vegG = Object.keys(f.ingG).filter(k => ['野菜', '香味野菜', 'ハーブ'].includes((ING[k] || {}).cat)).reduce((a, k) => a + f.ingG[k], 0);
  const cost = Object.keys(f.ingG).reduce((a, k) => a + f.ingG[k] * unitCost(k), 0);
  const avgQ = pieces.length ? pieces.reduce((a, p) => a + p.q * p.w, 0) / pieces.reduce((a, p) => a + p.w, 0) : 2;
  return { total: Math.round(total), sub: { taste: SV.taste, texture: SV.texture, aroma: SV.aroma, look: SV.look, tech: SV.tech, creat }, caps: SV.caps, cls, match: mr.r ? mr.r.id : null, matchScore: mr.s, name, c, W, f, ingG: f.ingG, notes, unsafe, temp, soup: f.soup, meatG, vegG, cost, avgQ, burntShare };
}
/** シビアな点（数値は仮）
 *  ・どの項目も「ちょうどいい」から外れるほど大きく下がる（1.35乗）
 *  ・料理の腕のレベルで上限：Lv1 は55%、1上がるごとに+5%、Lv10 で100%（味・香り＝味覚、食感＝火加減、見た目＝盛り付け、技術＝包丁と火加減）
 *  ・鮮度：平均90以上はそのまま、80〜 ×0.92、65〜 ×0.8、45〜 ×0.62、それより下 ×0.4（味・香り・食感。見た目は6割だけ効く）
 *  ・品質：★1 ×0.72、★2 ×0.88、★3 ×1、★4 ×1.04、★5 ×1.08（味・香り・食感） */
const SEV = { pow: 1.35, cap0: .55, capStep: .05 };
const sevCap = l => Math.min(1, SEV.cap0 + SEV.capStep * (l - 1));
const sevFresh = f => f >= 90 ? 1 : f >= 80 ? .92 : f >= 65 ? .8 : f >= 45 ? .62 : .4;
const sevQual = q => q <= 2 ? .72 + (Math.max(1, q) - 1) * .16 : q <= 3 ? .88 + (q - 2) * .12 : 1 + (Math.min(5, q) - 3) * .04;
function severeAdj(s, qAvg, fAvg, notes) {
  const L = k => lvl((S.skills || {})[k] || 0);
  const cv = (v, m) => m * Math.pow(clamp(v / m, 0, 1), SEV.pow);
  const caps = { taste: sevCap(L('taste')), heat: sevCap(L('heat')), plate: sevCap(L('plate')), knife: sevCap((L('knife') + L('heat')) / 2) };
  const ff = sevFresh(fAvg), qf = sevQual(qAvg);
  const o = {
    taste: Math.min(30, cv(s.taste, 30) * caps.taste * ff * qf), aroma: Math.min(15, cv(s.aroma, 15) * caps.taste * ff * qf),
    texture: Math.min(20, cv(s.texture, 20) * caps.heat * ff * qf), look: cv(s.look, 15) * caps.plate * (.4 + .6 * ff), tech: cv(s.tech, 15) * caps.knife, caps
  };
  if (ff < 1) notes.push(`食材の鮮度が落ちていて（平均${Math.round(fAvg)}）、味・香り・食感・見た目の点が下がりました。買った食材は早めに使うか、冷蔵庫にしまいましょう。`);
  if (qf < .88) notes.push(`食材の品質が低め（★${r1(qAvg)}）なので、味・香り・食感の点が下がりました。★の多い食材を使うと点が上がります。`);
  return o;
}
function plateInner(type) { return type === 'deep' ? 92 : type === 'bowl' ? 58 : type === 'don' ? 90 : 118; }
function rgbHue(c) {
  const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return { h, s, l };
}
function unitCost(id) { const I = ING[id]; if (!I || !I.buyQty) return 0; const per = I.price / I.buyQty; return I.unit === 'g' || I.unit === 'ml' ? per : per / (I.unitW || 1); }

/* ---------- tasting ---------- */
function tasteNoise() {
  if (S.tools.analyzer) return 0.02;
  const l = lvl(S.skills.taste); return [0, .32, .24, .17, .13, .09, .07, .05, .04, .03, .02][l];
}
function tasteComments(c) {
  const out = [];
  const s = c[1];
  out.push(s < .45 ? '塩味がかなり足りない' : s < .75 ? 'やや薄味' : s <= 1.25 ? 'ちょうどいい塩加減' : s <= 1.6 ? '塩味が少し強い' : 'しょっぱい！');
  if (c[4] < .45) out.push('うま味が物足りない'); else if (c[4] > 1.1) out.push('うま味がしっかり感じられる');
  if (c[0] > 1.5) out.push('甘すぎる'); else if (c[0] > .7) out.push('甘みがある');
  if (c[2] > .9) out.push('酸っぱい'); else if (c[2] > .3) out.push('ほどよい酸味');
  if (c[3] > .3) out.push('焦げたような苦味がある');
  if (c[5] > 1) out.push('かなり辛い'); else if (c[5] > .25) out.push('ピリッと辛い');
  if (c[6] > 2.2) out.push('油っぽい'); else if (c[6] > .8) out.push('コクがある');
  if (c[7] > .5) out.push('香りがよい'); else if (c[7] < .15) out.push('香りが弱い');
  return out;
}
function tasteHints(c, W) {
  const h = [];
  if (c[1] < .8) h.push(`塩をあと約${r1((.95 - c[1]) * W / 100)}g（または醤油 約${r1((.95 - c[1]) * W / 16)}ml）`);
  if (c[1] > 1.35) h.push(`しょっぱすぎます。塩の入っていない食材か水を約${Math.round(W * (c[1] / 1.05 - 1))}g足すと、ちょうどよくなります`);
  if (c[4] < .5) h.push('うま味を足すなら、醤油・味噌・コンソメを入れるか、肉や焼き色を足しましょう');
  if (c[7] < .2) h.push('香りを足すなら、にんにく・こしょう・ハーブを入れるか、焼き色をつけましょう');
  if (c[3] > .3) h.push('苦味は消せません。次は火を弱めるか、焦げたところを取りのぞきましょう');
  return h;
}

/* ---------- inventory ---------- */
function invAmt(id) { return S.inv.filter(l => l.id === id && !l.dish).reduce((a, l) => a + l.amt, 0); }
function invTake(id, amt) {
  // FIFO by freshness (oldest first)
  const lots = S.inv.filter(l => l.id === id && !l.dish).sort((a, b) => a.fresh - b.fresh);
  let need = amt; let qsum = 0, fsum = 0, got = 0;
  for (const l of lots) { if (need <= 1e-6) break; const t = Math.min(l.amt, need); l.amt -= t; need -= t; got += t; qsum += l.q * t; fsum += l.fresh * t; }
  S.inv = S.inv.filter(l => l.amt > 1e-6 || l.dish);
  return got ? { got, q: qsum / got, fresh: fsum / got } : null;
}
function invAdd(id, amt, q, fresh, loc) {
  const I = ING[id];
  const l = { uid: nid(), id, amt, q, fresh, loc: loc || I.store, day: S.day };
  const same = S.inv.find(x => x.id === id && !x.dish && x.q === q && x.loc === l.loc && Math.abs(x.fresh - fresh) < 3);
  if (same) { same.fresh = (same.fresh * same.amt + fresh * amt) / (same.amt + amt); same.amt += amt; return same; }
  S.inv.push(l); S.seen[id] = 1; return l;
}
function storageUse(loc) {
  return S.inv.filter(l => l.loc === loc).reduce((a, l) => { if (l.dish) return a + l.dish.w; const I = ING[l.id]; if (!I) return a; return a + (I.unit === 'g' || I.unit === 'ml' ? l.amt : l.amt * (I.unitW || 1)); }, 0);
}
const CAP = { room: 15000, fridge: 9000, freezer: 4000 };
function decayDay() {
  for (const l of S.inv) {
    const I = ING[l.id] || {}; const shelf = l.dish ? 3 : (I.shelf || 30);
    let mult = 1;
    if (l.loc === 'freezer') mult = .06; else if (l.loc === 'room' && I.store === 'fridge') mult = 3.5; else if (l.loc === 'fridge' && I.store === 'room') mult = .8;
    l.fresh = Math.max(0, l.fresh - 100 / shelf * mult * (l.dish ? 1 : .9));
    if (l.loc === 'freezer') l.frozen = 1;
  }
}

/* ---------- logging ---------- */
function logStep(text, extra) {
  const L = K().log; const last = L[L.length - 1];
  if (last && last.text === text) { last.n = (last.n || 1) + 1; return; }
  L.push(Object.assign({ t: Math.round(K().t), text }, extra || {}));
  if (L.length > 300) L.shift();
}
const seenToasts = new Set();
function toastOnce(key, msg) { if (seenToasts.has(key)) return; seenToasts.add(key); toast(msg); }
