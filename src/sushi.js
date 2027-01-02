/* =========================================================
   COOKING LIFE — Ver.1.1  寿司・中華料理専門調理システム（第36〜39章）
   ========================================================= */
// ---------- station & skills ----------
STATIONS.splice(1, 0, 'sushi'); ST_NAME.sushi = '寿司台';
Object.assign(SPEC, { nigiri: '寿司握り', kiritsuke: '魚の切り付け', maki: '巻き寿司', shari: '炊飯・シャリ作り', wok: '中華鍋操作', wokheat: '中華火力管理', dimsum: '点心技術', seimen: '製麺技術' });
PANS.wok = { name: '中華鍋', resp: .09, cap: 1.6, stick: .5, col: '#2a2c2e', rim: '#3a3c3e', price: 5000, note: 'とても高温になります。上になぞって鍋をふると、中身が舞います', hot: 1.1, wok: 1 };
const isWok = () => S && S.tools && S.tools.pan === 'wok';

// ---------- ingredients ----------
D('kome', '米', '米', { unit: 'g', buyQty: 2000, price: 900, store: 'room', shelf: 365, water: .14, taste: [.4, 0, 0, .05, .1, 0, .2, .1], col: '#f1ede2', prof: 'none', dims: [5, 3, 3], shops: ['super'] });
D('tofu', '豆腐', '豆類', { unit: '丁', unitW: 300, buyQty: 1, price: 80, store: 'fridge', shelf: 5, water: .88, taste: [.2, 0, 0, 0, .5, 0, .6, .2], col: '#f6f3e8', prof: 'none', dims: [100, 70, 40], shops: ['super'] });
D('gyozakawa', '餃子の皮', '生地・皮', { unit: '枚', unitW: 6, buyQty: 24, price: 150, store: 'fridge', shelf: 7, water: .35, taste: [.1, .05, 0, 0, .05, 0, .05, .05], col: '#f3ead6', prof: 'none', dims: [80, 80, 1], shops: ['super'] });
D('harumakikawa', '春巻きの皮', '生地・皮', { unit: '枚', unitW: 10, buyQty: 10, price: 200, store: 'fridge', shelf: 14, water: .3, taste: [.1, .05, 0, 0, .05, 0, .1, .05], col: '#efe2c4', prof: 'none', dims: [190, 190, 1], shops: ['super', 'world'] });
D('aburaage', '油揚げ', '豆類', { unit: '枚', unitW: 25, buyQty: 2, price: 120, store: 'fridge', shelf: 5, water: .45, taste: [.1, .05, 0, 0, .6, 0, 2, .6], col: '#d9a050', prof: 'none', dims: [140, 70, 8], shops: ['super'] });
D('avocado', 'アボカド', '野菜', { unit: '個', unitW: 150, buyQty: 1, price: 150, store: 'room', shelf: 6, water: .73, fat: .15, taste: [.2, 0, 0, .1, .3, 0, 6, .5], col: '#4a6a2a', prof: 'none', dims: [100, 70, 65], peel: .2, shops: ['super', 'greengrocer'] });
const SF = (id, name, o) => D(id, name, '魚介類', Object.assign({ unit: 'g', buyQty: 100, store: 'fridge', shelf: 2, water: .7, prof: 'fish', raw: 1, sashimi: 1, tier: 1, dims: [90, 45, 18], shops: ['fishmonger', 'luxury'] }, o));
SF('ikura', 'いくら', { price: 900, taste: [.2, 1.2, 0, 0, 2.4, 0, 1.6, .8], col: '#e8501a', dims: [50, 50, 10], prof: 'none' });
SF('uni', 'うに', { buyQty: 50, price: 1500, taste: [1.4, .4, 0, .2, 3, 0, 2.4, 1.5], col: '#e8a030', dims: [50, 40, 10], prof: 'none' });
SF('kani', 'カニ（ボイル）', { price: 1200, taste: [1, .6, 0, 0, 2.4, 0, .6, 1], col: '#f08a6a', prof: 'none', raw: 0 });
SF('anago', '穴子（煮）', { price: 900, taste: [1.5, 1, 0, 0, 1.8, 0, 1.4, 1], col: '#9a6a3a', prof: 'none', raw: 0 });
SF('tobiko', 'とびっこ', { buyQty: 50, price: 500, taste: [.2, 1, 0, 0, 1.6, 0, .4, .5], col: '#f0701a', prof: 'none' });
SF('otoro', '大トロ', { price: 2500, taste: [0, .1, 0, 0, 2.2, 0, 3, .5], col: '#f0a0a8', shops: ['luxury'] });
SF('chutoro', '中トロ', { price: 1500, taste: [0, .1, 0, 0, 2.2, 0, 2, .5], col: '#d85a6a' });
SF('awabi', 'アワビ', { unit: '個', unitW: 80, buyQty: 1, price: 2000, taste: [.3, .4, 0, 0, 2.6, 0, .6, 1], col: '#c9b48a', prof: 'shell', shops: ['luxury'] });
SF('kinmedai', '金目鯛（切り身）', { price: 900, taste: [.3, .1, 0, 0, 1.8, 0, 1.4, .6], col: '#f0b0a0' });
D('wagyu', '和牛（A5）', '牛肉', { unit: 'g', buyQty: 100, price: 2500, store: 'fridge', shelf: 4, water: .5, fat: .35, taste: [.3, .08, 0, 0, 1.4, 0, 2.4, .8], col: '#d06070', ckCol: '#9a6a5a', prof: 'beef', dims: [100, 70, 15], raw: 1, sashimi: 1, tier: 1, shops: ['luxury', 'butcher'] });
D('fukahire', 'フカヒレ', '魚介類', { unit: 'g', buyQty: 50, price: 3000, store: 'fridge', shelf: 7, water: .7, taste: [0, .2, 0, 0, 1.2, 0, .4, .2], col: '#e8c890', prof: 'none', dims: [90, 60, 15], tier: 1, shops: ['luxury', 'world'] });
D('duck', '鴨肉', 'その他の肉', { unit: 'g', buyQty: 200, price: 1200, store: 'fridge', shelf: 4, water: .6, fat: .3, taste: [.1, .08, 0, 0, 1.4, 0, 1.8, 1], col: '#a8303a', ckCol: '#8a5040', prof: 'beef', dims: [150, 90, 25], raw: 1, brown: 1.3, tier: 1, shops: ['butcher', 'luxury'] });
SEA('doubanjiang', '豆板醤', '調味料', { buyQty: 200, price: 300, taste: [.5, 10, .5, 0, 6, 12, 1, 6], tsp: 6, col: '#a4281a', liq: '#a8301e', form: 'paste', water: .45, tint: 1, shops: ['world', 'super'] });
SEA('tianmianjiang', '甜麺醤', '調味料', { buyQty: 200, price: 300, taste: [10, 8, 0, 0, 6, 0, 3, 3], tsp: 6, col: '#3a1a0e', liq: '#4a2414', form: 'paste', water: .4, tint: 1, shops: ['world', 'super'] });
SEA('huajiao', '花椒', 'スパイス', { buyQty: 20, price: 400, taste: [0, 0, 0, 1, 0, 20, 0, 45], tsp: 1, col: '#7a2a1a', form: 'powder', sol: 0, spice: 1, shops: ['world', 'spice'] });
SEA('oystersauce', 'オイスターソース', '調味料', { unit: 'ml', buyQty: 250, price: 300, taste: [4, 9, 0, 0, 12, 0, 2, 3], tsp: 6, col: '#3a2010', liq: '#4a2a14', form: 'liquid', water: .5, tint: 1, shops: ['world', 'super'] });
SEA('garasoup', '鶏ガラスープの素', '調味料', { buyQty: 100, price: 250, taste: [1, 35, 0, 0, 25, 0, 3, 5], tsp: 2.5, col: '#e8d090', form: 'powder', shops: ['super', 'world'] });
SEA('wasabi', 'わさび', 'スパイス', { buyQty: 40, price: 200, taste: [0, 0, 0, .4, 0, 40, 0, 40], tsp: 1, col: '#8ab84a', form: 'paste', water: .5, sol: 0, shops: ['super', 'fishmonger'] });
SEA('katsuobushi', 'かつお節', '調味料', { buyQty: 30, price: 250, taste: [0, .5, 0, 0, 30, 0, 1, 20], tsp: 1, col: '#d9b090', form: 'powder', shops: ['super'] });
PROF.teuchi = { softTime: 240, ideal: [.8, 1.35], over: 2.2, rawOk: 0 };
D('teuchi', '手打ち麺', '麺類', { unit: 'g', buyQty: 0, price: 0, shelf: 2, water: .35, taste: [.05, .1, 0, 0, .1, 0, .2, .1], col: '#efe2c0', prof: 'teuchi', dims: [200, 4, 3], shops: [] });
SEASON_ORDER.push('doubanjiang', 'tianmianjiang', 'huajiao', 'oystersauce', 'garasoup', 'wasabi', 'katsuobushi');
ING.salmon.shops.push('luxury');

// ---------- small helpers ----------
const sushiOf = p => p && p.sushi;
const shariOK = p => p && (p.ing === 'rice') && (p.comp.vinegar || 0) > 0;
function newBlank(ing, w) { const p = basePiece(ing, w, 3, 100); p.comp = {}; p.w = 0; p.water0 = 0; return p; }
function absorbInto(dst, src) { for (const k in src.comp) dst.comp[k] = (dst.comp[k] || 0) + src.comp[k]; for (let d = 0; d < 8; d++) dst.ext[d] += src.ext[d]; dst.w += src.w; dst.water0 += src.water0; dst.coat += src.coat || 0; dst.contam = dst.contam || src.contam; dst.fresh = Math.min(dst.fresh, src.fresh); }
function removePieces(st, list) { const L = K()[st].pieces; for (const p of list) { const i = L.indexOf(p); if (i >= 0) L.splice(i, 1); } }

// ---------- kitchen state ----------
const _freshKitchen = freshKitchen;
freshKitchen = function () { const k = _freshKitchen(); k.sushi = { pieces: [], pool: newPool(), mode: 'move' }; return k; };
function ensureSushiKitchen() { if (S && S.kitchen && !S.kitchen.sushi) S.kitchen.sushi = { pieces: [], pool: newPool(), mode: 'move' }; }
const _migrate = migrate;
migrate = function (s) { const r = _migrate(s); if (r.kitchen && !r.kitchen.sushi) r.kitchen.sushi = { pieces: [], pool: newPool(), mode: 'move' }; return r; };

// ---------- piece creation ----------
const _pieceHook = pieceHook;
pieceHook = function (p, I, g) {
  _pieceHook(p, I, g);
  if (I.id === 'kome') { p.form = 'grain'; p.pile = true; p.n = Math.round(g * 50); p.dims = [5, 3, 3]; const a = Math.sqrt(g * 1000 / 20); p.fw = a * 1.15; p.fh = a * .87; p.dry = g; p.absorb = 0; p.cookR = 0; p.rinsed = 0; }
  if (I.id === 'gyozakawa' || I.id === 'harumakikawa') { p.wrap = true; p.washed = true; }
  if (I.id === 'ikura' || I.id === 'tobiko') { p.pile = true; p.n = Math.round(g * 4); p.dims = [5, 5, 5]; const a = Math.sqrt(g * 1000 / 8); p.fw = a; p.fh = a; }
  if (I.id === 'tofu') p.washed = true;
};

// ---------- simulation hooks ----------
const _bakeHooks = bakeHooks;
bakeHooks = function (dt) { _bakeHooks(dt); ensureSushiKitchen(); riceStep(dt); doughRest(dt); dumplingCheck(dt); wokHeat(dt); };
function riceStep(dt) {
  const Q = K().pot;
  for (const p of Q.pieces) {
    if (p.ing === 'kome') {
      if (Q.pool.water > 0 && Q.T > 55) { const a = Math.min(Q.pool.water, dt * clamp((Q.T - 50) / 50, 0, 1) * .0028 * p.dry); Q.pool.water -= a; Q.pool.w -= a; p.w += a; p.absorb += a; p.water0 += a; }
      if (p.core >= 90) p.cookR += dt / 420 * (p.absorb / p.dry > .7 ? 1 : .35);
      if (p.cookR >= 1 && Q.pool.water < 6) {
        const ratio = p.absorb / p.dry;
        p.riceQ = bell(ratio, 1.05, 1.45) * rinseQ(p.rinsed) * (p.brB > 1.1 ? .6 : 1);
        p.ing = 'rice'; p.comp = { rice: p.w }; p.form = 'grain'; p.moist = 1; p.cooked = 1; p.maxCore = Math.max(p.maxCore, 95);
        addSpec('shari', 6); toast(`ご飯が炊けた（水加減 ${ratio.toFixed(2)}倍・${p.riceQ > .85 ? 'ふっくら' : ratio < 1.05 ? '芯が残り気味' : ratio > 1.45 ? 'やわらかすぎ' : 'まずまず'}）`, 4000);
        logStep('ご飯を炊く');
      }
    } else if (p.ing === 'rice' && p.cooked && Q.heat === 0 && Q.lid) { p.murashi = (p.murashi || 0) + dt; if (p.murashi > 300 && !p.murashiDone) { p.murashiDone = 1; p.riceQ = Math.min(1.1, (p.riceQ || .8) + .1); toast('蒸らし完了。ご飯がつやつやに'); } }
    if (p.ing === 'tofu' && Q.T > 95 && Q.heat > 6) p.broken = (p.broken || 0) + dt * .0008;
  }
}
function doughRest(dt) { for (const st of ['board', 'bowl']) for (const p of K()[st].pieces) if (isDough(p) && !p.comp.yeast) p.restT = (p.restT || 0) + dt; }
function dumplingCheck(dt) {
  for (const st of ['pan', 'pot']) for (const p of K()[st].pieces) {
    const d = p.dump; if (!d || d.burst || d.checked || p.core < 70) continue; d.checked = true;
    const lim = { gyoza: 2.2, suigyoza: 2.2, xlb: 2.6, shumai: 2.9, harumaki: 3, nikuman: 1.7 }[d.type] || 2.4;
    const ratio = d.fill / Math.max(1, d.wrap);
    const prob = Math.max(0, (ratio - lim) * .8) + (1 - d.seal) * .55 - specLv('dimsum') * .03;
    if (Math.random() < prob) { d.burst = true; p.moist = Math.max(.4, p.moist - .15); toast(`⚠ ${pieceName(p)}が破れて具があふれた！（具が多すぎるか、包み方がゆるかったようです）`, 4000); }
  }
}
function wokHeat(dt) {
  if (!isWok()) return; const P = K().pan;
  if (P.T > 230 && P.pieces.length && P.heat >= 8) addSpec('wokheat', dt * .002);
}
// steamer
const _potStep = potStep;
potStep = function (dt) {
  const Q = K().pot;
  if (!Q.steamer || Q.pool.water < 15) return _potStep(dt);
  Q.boilMode = 'water';
  const m = Q.pool.w / 1000 + .5;
  Q.T += (Q.heat * .10 / m - (Q.T - 22) * .0012) * dt; if (Q.T > 100) Q.T = 100;
  if (Q.T >= 99.3 && Q.heat > 0) { const ev = Math.min(Q.pool.water - 1, Q.heat * .05 * dt * (Q.lid ? .4 : 1)); if (ev > 0) { Q.pool.water -= ev; Q.pool.w -= ev; } }
  const steamT = Q.T >= 97 ? (Q.lid ? 100 : 92) : Q.T * .8;
  for (const p of Q.pieces) heatPiece(p, steamT, steamT, 'steam', dt);
  Q.pool.T = Q.T; Q.maxT = Math.max(Q.maxT, Q.T);
};

// ---------- features / evaluation ----------
const _features = features;
features = function (pieces, pool, extraPool) {
  const f = _features(pieces, pool, extraPool);
  f.sushi = { types: new Set(), tops: new Set(), aburi: false, n: 0, dens: [] };
  f.dump = new Set(); f.burst = false;
  for (const p of pieces) {
    if ((p.hist.steam || 0) > 30) for (const k in p.comp) (f.meth[k] = f.meth[k] || new Set()).add('steam');
    const s = p.sushi; if (s && s.stage !== 'ball' && s.stage !== 'rolling') { f.sushi.types.add(s.stage); for (const t of s.tops || []) f.sushi.tops.add(t); if (s.aburi > .15) f.sushi.aburi = true; f.sushi.n++; }
    if (p.dump) { f.dump.add(p.dump.type); if (p.dump.burst) f.burst = true; }
    if (p.ing === 'teuchi') f.teuchi = true;
  }
  return f;
};
const _specialTex = specialTex;
specialTex = function (p) {
  const s = p.sushi;
  if (s) {
    const shariG = s.shariG || p.w; const vin = (p.comp.vinegar || 0) / Math.max(1, shariG);
    const shariQ = (s.riceQ != null ? s.riceQ : .8) * (.5 + .5 * bell(vin, .05, .13));
    const tempS = bell(s.shariT != null ? s.shariT : p.core, 22, 40);
    let v;
    if (s.stage === 'ball') v = .3;
    else if (s.stage === 'maki' || s.stage === 'log') v = .3 * bell(s.tight || 0, .45, .8) + .25 * shariQ + .2 * (s.cutQ != null ? s.cutQ : .8) + .15 * tempS + .1 * clamp((s.fillN || 0) / 2, 0, 1);
    else if (s.stage === 'rolling') v = .2;
    else {
      const ratio = (s.topG || 0) / Math.max(1, shariG);
      const ideal = s.stage === 'gunkan' ? [.25, .8] : s.stage === 'temaki' ? [.4, 1.4] : s.stage === 'inari' ? [.3, 1] : [.45, 1.15];
      const densS = s.stage === 'nigiri' ? bell(s.dens || 0, .48 - specLv('nigiri') * .01, .76 + specLv('nigiri') * .01) : .9;
      const shapeS = s.stage === 'nigiri' ? clamp((s.taps || 0) / 5, 0, 1) : .9;
      const thick = s.topTh || 7; const cutS = s.stage === 'nigiri' ? bell(thick, 4.5 - specLv('kiritsuke') * .1, 10) : 1;
      let topS = 1; if (s.aburi > 0) topS = s.aburi > 1 ? .4 : bell(s.aburi, .15, .75);
      v = .28 * densS + .12 * shapeS + .2 * shariQ + .12 * tempS + .14 * bell(ratio, ideal[0], ideal[1]) + .07 * cutS + .07 * topS;
      if ((s.dens || 0) > .95) v -= .25; if (s.stage === 'nigiri' && (s.dens || 0) < .25) v -= .2;
    }
    return clamp(v, 0, 1.05);
  }
  if (p.dump) {
    const d = p.dump; const pr = PROF.mince;
    let v = p.maxCore >= pr.safe ? .7 : .25;
    v += .12 * d.seal + .08 * bell(d.fill / Math.max(1, d.wrap), .9, 2.1);
    const br = Math.max(p.brB, p.brT);
    if (d.type === 'gyoza' && (p.hist.pan || 0) > 30) v += br >= .3 && br <= .95 ? .12 : -.05;
    if (['xlb', 'shumai', 'nikuman', 'suigyoza'].includes(d.type) && ((p.hist.steam || 0) + (p.hist.boil || 0)) > 60) v += .1;
    if (d.type === 'harumaki' && (p.hist.fry || 0) > 30) v += br >= .3 && br <= .9 ? .12 : 0;
    if (d.burst) v -= .35;
    return clamp(v, 0, 1.1);
  }
  if (p.ing === 'kome') return .05;
  if (p.ing === 'rice' && p.riceQ != null) { let v = .55 + .4 * p.riceQ; if ((p.hist.pan || 0) > 20) v += p.crisp * .1 - (p.moist > .97 ? .08 : 0); if (p.mash > 1) v -= .15; return clamp(v, 0, 1.05); }
  if (p.ing === 'tofu' || p.comp.tofu > p.w * .5) return clamp(.95 - Math.min(.6, (p.broken || 0) * .4), 0, 1);
  if (p.ing === 'teuchi') { const pr = PROF.teuchi; let v = p.soft < .12 ? 0 : p.soft < pr.ideal[0] ? lerp(.4, 1, p.soft / pr.ideal[0]) : p.soft <= pr.ideal[1] ? 1 : p.soft > pr.over ? .45 : .75; v *= .75 + .25 * bell(p.koshi || 0, .7, 2); v *= .85 + .15 * (p.even != null ? p.even : .7); return v; }
  return _specialTex(p);
};
const _pieceSafe = pieceSafe;
pieceSafe = function (p) {
  const out = [];
  if (p.sushi) {
    for (const t of p.sushi.topInfo || []) { const I = ING[t.ing] || {}; const pr = PROF[I.prof] || {}; if (t.raw && pr.meat && pr.safe > 0) out.push(`${I.name}の生食`); if (t.raw && I.raw && (pr.meat || I.prof === 'shell') && !(I.sashimi || t.q >= 3)) out.push(`${I.name}は刺身用ではない`); if (t.raw && I.raw && t.fresh < 70) out.push(`${I.name}の鮮度が刺身に不十分`); }
    if (p.contam) out.push('交差汚染'); return out;
  }
  const base = _pieceSafe(p);
  const I = ING[p.ing] || {};
  if (!p.dump && I.raw && (PROF[I.prof] || {}).meat && PROF[I.prof].safe === 0 && p.maxCore < 45 && ['fish', 'shell'].includes(I.prof === 'shell' ? 'shell' : I.prof)) {
    if (!(I.sashimi || p.q >= 3)) base.push(`${I.name}は刺身用ではありません（生では食べられません）`); else if (p.fresh < 70) base.push(`${I.name}の鮮度が刺身に不十分`);
  }
  return base;
};
const _creativeName = creativeName;
creativeName = function (f, pieces, pool) {
  if (f.sushi && f.sushi.n) { const tops = [...f.sushi.tops].map(i => (ING[i] || {}).name || i).slice(0, 2); return `創作寿司（${tops.join('・') || 'シャリ'}${f.sushi.aburi ? '・炙り' : ''}）`; }
  if (f.dump && f.dump.size) return `創作点心（${[...f.dump].map(t => DUMP_T[t].name).join('・')}）`;
  return _creativeName(f, pieces, pool);
};
const _specialNotes = specialNotes;
specialNotes = function (pieces) {
  const n = _specialNotes(pieces);
  if (pieces.some(p => p.sushi && (p.sushi.dens || 0) > .95)) n.push('シャリを握りすぎて潰れている');
  if (pieces.some(p => p.sushi && p.sushi.stage === 'nigiri' && (p.sushi.dens || 0) < .25)) n.push('握りが弱くシャリが崩れる');
  if (pieces.some(p => p.ing === 'kome')) n.push('米に芯が残っている');
  if (pieces.some(p => p.dump && p.dump.burst)) n.push('点心が破れている');
  if (pieces.some(p => (p.broken || 0) > 1)) n.push('豆腐が崩れている');
  if (pieces.some(p => p.comp.huajiao)) n.push('花椒のしびれ');
  return n;
};
const _pieceName = pieceName;
pieceName = function (p) {
  if (p.sushi) { const s = p.sushi; const t = (s.tops || []).map(i => (ING[i] || {}).name || '').join('・'); return { ball: 'シャリ玉', nigiri: `${t}の握り`, gunkan: `${t}の軍艦`, rolling: '巻いている途中', log: s.futo ? '太巻き（切る前）' : '細巻き（切る前）', maki: s.futo ? '太巻き' : '細巻き', temaki: '手巻き寿司', inari: 'いなり寿司', oshi: '押し寿司' }[s.stage] || '寿司'; }
  if (p.dump) return DUMP_T[p.dump.type].name + (p.dump.burst ? '（破れ）' : '');
  if (p.sheet) return '伸ばした生地';
  if (p.ing === 'kome') return p.absorb > 0 ? '炊いている米' : (p.rinsed >= 2.5 ? '研いだ米' : '米');
  if (p.ing === 'rice' && (p.comp.vinegar || 0) > 0 && !p.sushi) return 'シャリ（酢飯）';
  return _pieceName(p);
};

// ---------- sushi station actions ----------
function sushiActions() {
  const k = K(); ensureSushiKitchen(); const sel = selected(); const X = k.sushi;
  let h = actBtn('sm_move', '移動', { cls: X.mode === 'move' ? 'on' : '' }) + actBtn('sm_press', '✋ 握る', { cls: X.mode === 'press' ? 'on' : '' });
  h += actBtn('su_take', 'シャリを取る');
  const balls = sel.filter(p => p.sushi && p.sushi.stage === 'ball'); const others = sel.filter(p => !p.sushi);
  if (balls.length === 1 && others.length >= 1) h += actBtn('su_nigiri', 'ネタをのせる', { cls: 'pri' });
  if (balls.length === 1 && others.some(p => p.ing === 'nori')) h += actBtn('su_gunkan', '軍艦にする') + actBtn('su_temaki', '手巻きにする');
  if (balls.length === 1 && others.some(p => p.ing === 'aburaage')) h += actBtn('su_inari', 'いなりにする');
  if (sel.some(p => p.ing === 'nori') && sel.some(p => shariOK(p) && !p.sushi)) h += actBtn('su_roll', '巻きすで巻く', { cls: 'pri' });
  if (sel.some(p => shariOK(p) && !p.sushi) && sel.some(p => !shariOK(p) && !p.sushi && p.ing !== 'nori')) h += actBtn('su_oshi', '押し寿司にする');
  if (sel.some(p => p.sushi && p.sushi.stage === 'log')) h += actBtn('su_cut', '切り分ける');
  if (sel.some(p => p.sushi && p.sushi.tops && p.sushi.tops.length)) h += actBtn('su_aburi', '🔥 炙る');
  if (balls.length && specLv('nigiri') >= 3) h += actBtn('su_auto', '自動で握る');
  h += actBtn('selall', '全選択') + actBtn('taste', '味見');
  return h;
}
function extraChips(st) {
  const k = K(); let h = '';
  if (st === 'sushi') {
    ensureSushiKitchen(); const sel = selected(); const b = sel.find(p => p.sushi && (p.sushi.stage === 'ball' || p.sushi.stage === 'nigiri' || p.sushi.stage === 'rolling'));
    
    if (b && b.sushi.stage !== 'rolling' && specLv('nigiri') >= 2) { const d = b.sushi.dens || 0; h += `<div class="chip">握り ${specLv('nigiri') >= 2 ? `<span class="num">${Math.round(d * 100)}</span>（適正48〜76）` : d < .3 ? 'ゆるい' : d < .8 ? 'いい感じ' : 'かたい'}・形 ${Math.min(5, b.sushi.taps || 0)}/5</div>`; }
    if (b && b.sushi.stage === 'rolling' && specLv('maki') >= 2) h += `<div class="chip">巻き ${Math.round((b.sushi.roll || 0) * 100)}%${specLv('maki') >= 2 ? `・締め <span class="num">${Math.round((b.sushi.tight || 0) * 100)}</span>（適正45〜80）` : ''}</div>`;
  }
  if (st === 'pan' && isWok()) h += `<div class="chip">中華鍋：中を上へすばやくなぞると、鍋をふれます${specLv('wokheat') >= 2 ? '・適温230〜280℃' : ''}</div>`;
  if (st === 'bowl') { const r = k.bowl.pieces.find(p => p.ing === 'kome'); if (r && r.rinseDone) h += `<div class="chip">米：研ぎ終わり（${Math.min(3, r.rinsed || 0).toFixed(1)}/3）・${rinseWord(r.rinsed)}</div>`; else if (r && r.rinsed > 4.5) h += `<div class="chip">米：研ぎすぎです。米が割れてきたので、研ぎ汁を捨てよう</div>`; else if (r) h += `<div class="chip">米：研ぎ ${Math.min(3, r.rinsed || 0).toFixed(1)}/3${k.bowl.pool.water > 1 ? '・水を入れて円を描くと研げる' : '・水を入れて研ぐ'}</div>`; const sh = k.bowl.pieces.find(p => p.ing === 'rice' && p.comp.vinegar); if (sh) h += `<div class="chip">シャリ ${Math.round(sh.core)}℃${specLv('shari') >= 2 ? `・酢 ${(sh.comp.vinegar / sh.w * 100).toFixed(1)}%（適正5〜13%）` : ''}</div>`; }
  if (st === 'pot') { const r = k.pot.pieces.find(p => p.ing === 'kome'); if (r) h += `<div class="chip">炊飯 ${Math.round(Math.min(1, r.cookR) * 100)}%・吸水 ${(r.absorb / r.dry).toFixed(2)}倍${specLv('shari') >= 2 ? '（目安：米の1.2〜1.3倍の水）' : ''}</div>`; if (k.pot.steamer) h += '<div class="chip">せいろ：蒸して作ります（フタをするのがおすすめ）</div>'; }
  return h;
}
function sushiPtrKind(hit) {
  const X = K().sushi;
  if (hit && hit.sushi && hit.sushi.stage === 'rolling') return 'roll';
  if (X.mode === 'press' && hit && hit.sushi && (hit.sushi.stage === 'ball' || hit.sushi.stage === 'nigiri')) return 'press';
  return hit ? 'drag' : 'none';
}
function sushiPtrUp(pt, dt, last) {
  const st = UI.station;
  if (pt.kind === 'press') {
    const s = pt.hit.sushi;
    if (dt < 200 && !pt.moved) { s.taps = (s.taps || 0) + 1; s.dens = (s.dens || 0) + .025; sfx('pop'); }
    addSpec('nigiri', .5); if (s.dens > .95 && !s.warned) { s.warned = 1; toast('握りすぎてシャリが潰れた…'); }
    UI.sel.clear(); UI.sel.add(pt.hit.id); return true;
  }
  if (pt.kind === 'roll') {
    const G = geo('sushi'); const dy = (pt.y - last[1]) / G.s; if (dy < 25) return true;
    const sp = dy / Math.max(1, dt); const s = pt.hit.sushi;
    const tq = sp < .25 ? .3 : sp < 1.3 ? .65 + (Math.random() - .5) * .15 : .95;
    s.tight = s.roll ? (s.tight * s.roll + tq * .34) / (s.roll + .34) : tq; s.roll = Math.min(1, (s.roll || 0) + .34);
    addSpec('maki', 2); sfx('pop');
    if (s.roll >= 1) { s.stage = 'log'; s.futo = (s.fillN || 0) >= 3 || (s.shariG || 0) >= 150; pt.hit.fw = s.futo ? 200 : 180; pt.hit.fh = s.futo ? 55 : 32; toast(`巻き上がった（巻きのかたさ ${s.tight < .45 ? 'ゆるい' : s.tight > .8 ? 'きつい' : 'ちょうどいい'}）。「切り分ける」で切ろう`); logStep('巻きすで巻く'); }
    return true;
  }
  if (pt.kind === 'pleat') {
    if (pt.moved && dt > 200) return false;
    const d = pt.hit.dump; d.pleats++; const ideal = DUMP_T[d.type].pleat; d.seal = clamp(bell(d.pleats, ideal[0], ideal[1]) + specLv('dimsum') * .02, 0, 1); addSpec('dimsum', .6); sfx('pop');
    if (d.pleats === ideal[0]) toast(`${DUMP_T[d.type].name}：ひだ ${d.pleats}（きれいに閉じた）`);
    return true;
  }
  if (st === 'pan' && isWok() && pt.kind === 'stir' && dt < 380 && pt.y - last[1] > 40 && Math.abs(last[0] - pt.x) < 80) { toss(); return true; }
  return false;
}
// press: continuous while held
function pressTick(dtr) {
  const pt = UI.ptr; if (!pt || pt.kind !== 'press' || UI.station !== 'sushi') return;
  const held = performance.now() - pt.t0; if (held < 180) return;
  const s = pt.hit.sushi; s.dens = (s.dens || 0) + dtr * (.42 + Math.sin(held / 90) * .04) * (1 - specLv('nigiri') * .02);
  if (Math.random() < .1) addParticle('chip', CW / 2, CH / 2, 'rgba(255,255,255,.6)');
}
const DUMP_T = {
  gyoza: { name: '餃子', fill: 12, pleat: [5, 9], dims: [70, 36, 18] }, suigyoza: { name: '水餃子', fill: 12, pleat: [5, 9], dims: [62, 38, 20] },
  xlb: { name: '小籠包', fill: 14, pleat: [10, 16], dims: [44, 44, 30] }, shumai: { name: '焼売', fill: 15, pleat: [3, 6], dims: [36, 36, 30] },
  harumaki: { name: '春巻き', fill: 35, pleat: [2, 4], dims: [110, 32, 30] }, nikuman: { name: '肉まん', fill: 30, pleat: [10, 16], dims: [90, 90, 45] }
};

const _specialActs = specialActs;
specialActs = function (sel, st) {
  let b = _specialActs(sel, st); const p = sel[0];
  if ((st === 'board' || st === 'bowl') && sel.length === 1 && p.look === 'mix' && isDough(p) && !p.sheet) b += actBtn('dough_roll', '生地を伸ばす');
  if (st === 'board' && sel.length === 1 && p.sheet) b += actBtn('dough_noodle', '麺に切る') + actBtn('dough_wrap', '皮を型抜き');
  if ((st === 'board' || st === 'bowl') && sel.some(q => q.wrap) && sel.some(q => !q.wrap)) b += actBtn('dump_make', '包む', { cls: 'pri' });
  if (st === 'board' && sel.some(q => q.dump) && specLv('dimsum') >= 3) b += actBtn('dump_auto', 'まとめて包む');
  if (st === 'board' && sel.some(q => q.dump)) b += `<span class="pill">点心をタップしてひだを付ける</span>`;
  return b;
};
const _specialAction = specialAction;
specialAction = function (a) {
  if (_specialAction(a)) return true;
  const k = K(); ensureSushiKitchen(); const sel = selected(); const X = k.sushi;
  if (a === 'sm_move' || a === 'sm_press') { X.mode = a === 'sm_move' ? 'move' : 'press'; return true; }
  if (a === 'steamer') { k.pot.steamer = !k.pot.steamer; toast(k.pot.steamer ? 'せいろをのせた。お湯をわかしてフタをすると蒸せます' : 'せいろを外した'); return true; }
  if (a === 'fan') { const r = k.bowl.pieces.filter(p => p.ing === 'rice'); for (const p of r) { p.core = Math.max(22, p.core - 5); p.gloss = (p.gloss || 0) + .2; } toast('うちわであおいだ（シャリが冷めて、ツヤが出ます）'); addSpec('shari', 1); return true; }
  if (a === 'bowldrain') { k.bowl.pool = newPool(); for (const p of k.bowl.pieces) if (p.ing === 'kome' && (p.rinsed || 0) > 0) p.rinseDone = true; { const r = k.bowl.pieces.find(p => p.ing === 'kome'); toast('研ぎ汁を捨てました。' + (r ? rinseWord(r.rinsed) : '')); } return true; }
  if (a === 'su_take') return takeShari(), true;
  if (a === 'su_auto') { for (const p of sel) if (p.sushi && p.sushi.stage === 'ball') { p.sushi.dens = .62; p.sushi.taps = 5; } toast('手際よく握った'); return true; }
  if (a === 'su_nigiri' || a === 'su_gunkan' || a === 'su_temaki' || a === 'su_inari') return makeSushi(a.slice(3)), true;
  if (a === 'su_roll') return startRoll(), true;
  if (a === 'su_oshi') return makeOshi(), true;
  if (a === 'su_cut') return cutRoll(), true;
  if (a === 'su_aburi') { for (const p of sel) if (p.sushi && p.sushi.tops && p.sushi.tops.length) { p.sushi.aburi = (p.sushi.aburi || 0) + .32; p.brT += .32; p.ext[7] += p.w * .06; p.ext[4] += p.w * .02; if (p.sushi.aburi > 1) p.ext[3] += p.w * .05; for (const t of p.sushi.topInfo) t.raw = t.raw && p.sushi.aburi < .6; } sfx('crack'); toast('バーナーで炙った'); logStep('ネタを炙る'); return true; }
  if (a === 'dough_roll') return rollDough(sel[0]), true;
  if (a === 'dough_noodle') return noodleModal(sel[0]), true;
  if (a === 'dough_wrap') return cutWrappers(sel[0]), true;
  if (a === 'dump_make') return dumplingModal(), true;
  if (a === 'dump_auto') { for (const p of sel) if (p.dump) { const i = DUMP_T[p.dump.type].pleat; p.dump.pleats = Math.round((i[0] + i[1]) / 2); p.dump.seal = 1; } toast('手早く包んだ'); return true; }
  return false;
};
function takeShari() {
  const X = K().sushi; const src = selected().find(p => shariOK(p) && !p.sushi) || X.pieces.find(p => shariOK(p) && !p.sushi);
  if (!src) return toast('寿司台にシャリ（酢飯）がありません。ボウルでご飯と合わせ酢を混ぜて、寿司台へ移そう');
  const b = modal(`<h3>シャリを取る</h3><p class="muted" style="margin:0">残り ${Math.round(src.w)}g。にぎりは15〜20g、軍艦は12〜15g、手巻きは30〜40gが目安。</p><input type="range" id="sg" min="8" max="${Math.max(8, Math.floor(Math.min(src.w, 60)))}" value="${Math.min(18, Math.floor(src.w))}"><b class="num" id="sgv" style="font-size:22px">${Math.min(18, Math.floor(src.w))}g</b><label class="row muted"><input type="number" id="sn" min="1" max="12" value="1" style="width:70px"> 個つくる</label><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">取る</button></div>`);
  const r = b.querySelector('#sg'); r.oninput = () => b.querySelector('#sgv').textContent = r.value + 'g';
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    const g = +r.value; let n = clamp(+b.querySelector('#sn').value || 1, 1, 12); closeModal(); UI.sel.clear();
    for (let i = 0; i < n && src.w >= g + .5; i++) {
      const q = clonePiece(src); scalePiece(q, g / src.w); scalePiece(src, (src.w - g) / src.w); src.n = Math.max(1, Math.round(src.n * src.w / (src.w + g)));
      Object.assign(q, { pile: false, n: 1, form: 'solid', dims: [42, 22, 20], fw: 42, fh: 24, look: 'sushi', name: null });
      q.sushi = { stage: 'ball', shariG: g, dens: 0, taps: 0, riceQ: src.riceQ != null ? src.riceQ : .8, shariT: src.core, tops: [], topInfo: [] };
      placePiece('sushi', q); X.pieces.push(q); UI.sel.add(q.id);
    }
    if (src.w < 2) removePieces('sushi', [src]);
    logStep(`シャリを${g}gずつ取る`); updateKitchen();
  };
}
function topInfoOf(p) { return { ing: p.ing, raw: p.maxCore < 45, fresh: p.fresh, q: p.q }; }
// 切り付けのひと山から1切れ取り出す（残りはひと山のまま。最後の1切れはふつうの1切れに）
function kiriSliceDims(th) { return [Math.max(th * 4.5, 30), Math.max(th * 3, 22), th]; }
function kiriTakeOne(t) {
  if (!t || !t.kiri || !t.pile || (t.n || 1) < 2) return t;
  const n = t.n, th = t.kiriTh || 7; const one = clonePiece(t); scalePiece(one, 1 / n);
  one.n = 1; one.pile = false; one.dims = kiriSliceDims(th); one.fw = one.dims[0]; one.fh = one.dims[1];
  scalePiece(t, (n - 1) / n); t.n = n - 1;
  if (t.n === 1) { t.pile = false; t.dims = kiriSliceDims(th); t.fw = t.dims[0]; t.fh = t.dims[1]; } else { const f = Math.sqrt((n - 1) / n); t.fw *= f; t.fh *= f; }
  return one;
}
function makeSushi(type) {
  const X = K().sushi; const sel = selected();
  const ball = sel.find(p => p.sushi && p.sushi.stage === 'ball'); if (!ball) return;
  let tops = sel.filter(p => p !== ball && !p.sushi && p.ing !== 'nori' && p.ing !== 'aburaage' && p.ing !== 'rice');
  const nori = sel.find(p => p.ing === 'nori'); const age = sel.find(p => p.ing === 'aburaage');
  if (type === 'nigiri' && !tops.length) return toast('ネタを選んでください');
  if (type === 'gunkan' && !nori) return toast('海苔を選んでください');
  if (type === 'inari') tops = tops.filter(() => true);
  tops = tops.map(t => kiriTakeOne(t));   // 切り付けのひと山からは、1切れだけ使う
  const s = ball.sushi; s.stage = type; s.shariT = ball.core;
  for (const t of tops) { s.tops.push(t.ing); s.topInfo.push(topInfoOf(t)); s.topG = (s.topG || 0) + t.w; if (type === 'nigiri') s.topTh = Math.min(t.dims[0], t.dims[1], t.dims[2]); absorbInto(ball, t); }
  if (nori && type !== 'inari') { const g = Math.min(nori.w, 1.5); const q = clonePiece(nori); scalePiece(q, g / nori.w); absorbInto(ball, q); if (nori.w - g < .3) removePieces('sushi', [nori]); else scalePiece(nori, (nori.w - g) / nori.w); s.nori = true; }
  if (age && type === 'inari') { absorbInto(ball, age); s.topG = (s.topG || 0) + age.w; removePieces('sushi', [age]); }
  removePieces('sushi', tops);
  const dimsBy = { nigiri: [48, 24, 22], gunkan: [34, 30, 30], temaki: [90, 45, 40], inari: [55, 35, 30] }[type];
  ball.dims = dimsBy.slice(); ball.fw = dimsBy[0]; ball.fh = dimsBy[1];
  if (type === 'nigiri' && (s.dens || 0) < .2) toast('まだほとんど握れていません。シャリがくずれやすいです（「握る」にして押し続けよう）');
  addSpec('nigiri', 3); logStep(`${pieceName(ball)}を作る`);
  UI.sel.clear(); UI.sel.add(ball.id); updateKitchen();
}
function startRoll() {
  const X = K().sushi; const sel = selected();
  const nori = sel.find(p => p.ing === 'nori'); const shari = sel.find(p => shariOK(p) && !p.sushi);
  const fills = sel.filter(p => p !== nori && p !== shari && !p.sushi);
  const roll = clonePiece(shari); roll.pile = false; roll.n = 1; roll.form = 'solid'; roll.look = 'sushi';
  roll.sushi = { stage: 'rolling', shariG: shari.w, roll: 0, tight: 0, riceQ: shari.riceQ != null ? shari.riceQ : .8, shariT: shari.core, tops: fills.map(f => f.ing), topInfo: fills.map(topInfoOf), fillN: fills.length, topG: 0, nori: true };
  for (const f of fills) { roll.sushi.topG += f.w; absorbInto(roll, f); }
  absorbInto(roll, nori);
  roll.dims = [190, 120, 4]; roll.fw = 190; roll.fh = 120; roll.x = 0; roll.y = 0;
  removePieces('sushi', [nori, shari, ...fills]); X.pieces.push(roll); X.mode = 'move';
  UI.sel.clear(); UI.sel.add(roll.id); toast('巻きすの上に並べた。上になぞって巻こう（3回）'); updateKitchen();
}
function cutRoll() {
  const X = K().sushi; const log = selected().find(p => p.sushi && p.sushi.stage === 'log'); if (!log) return;
  const b = modal(`<h3>${esc(pieceName(log))}を切り分ける</h3><div class="row">${[4, 6, 8].map(n => `<button class="btn" data-n="${n}">${n}等分</button>`).join('')}</div><p class="muted" style="margin:0">包丁の切れ味 ${Math.round(S.tools.sharp)}%（切れ味が悪いと、切り口がつぶれます）</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-n]').forEach(x => x.onclick = () => {
    const n = +x.dataset.n; closeModal(); const s = log.sushi;
    const cutQ = clamp(S.tools.sharp / 85, .3, 1) * (s.tight < .35 ? .7 : 1) * (.85 + lvl(S.skills.knife) * .015);
    removePieces('sushi', [log]);
    for (let i = 0; i < n; i++) { const q = clonePiece(log); scalePiece(q, 1 / n); q.sushi = JSON.parse(JSON.stringify(s)); Object.assign(q.sushi, { stage: 'maki', cutQ, shariG: s.shariG / n, topG: s.topG / n }); const d = s.futo ? 52 : 30; q.dims = [d, d, 20]; q.fw = d; q.fh = d; q.x = log.x - log.fw / 2 + (i + .5) * log.fw / n; q.y = log.y; q.rot = 0; X.pieces.push(q); }
    S.tools.sharp = Math.max(5, S.tools.sharp - n * .15); sfx('chop'); addSpec('maki', 3); addXP('knife', n); logStep(`巻き寿司を${n}等分に切る`); UI.sel.clear(); updateKitchen();
  });
}
function makeOshi() {
  const X = K().sushi; const sel = selected(); const shari = sel.find(p => shariOK(p) && !p.sushi); const tops = sel.filter(p => p !== shari && !p.sushi && p.ing !== 'nori');
  const q = clonePiece(shari); q.pile = false; q.n = 1; q.form = 'solid'; q.look = 'sushi';
  q.sushi = { stage: 'oshi', shariG: shari.w, dens: .8, taps: 5, riceQ: shari.riceQ != null ? shari.riceQ : .8, shariT: shari.core, tops: tops.map(t => t.ing), topInfo: tops.map(topInfoOf), topG: 0 };
  for (const t of tops) { q.sushi.topG += t.w; absorbInto(q, t); }
  q.dims = [120, 60, 30]; q.fw = 120; q.fh = 60;
  removePieces('sushi', [shari, ...tops]); placePiece('sushi', q); X.pieces.push(q); toast('型で押して押し寿司にした'); addSpec('nigiri', 2); UI.sel.clear(); updateKitchen();
}

// ---------- dough, noodles, wrappers, dumplings ----------
function rollDough(p) {
  const area = p.w * 1000 / 2; const side = Math.sqrt(area);
  p.sheet = true; p.shaped = true; p.dims = [side, side, 2]; p.fw = side; p.fh = side; p.form = 'paste';
  p.even = clamp(.55 + specLv('seimen') * .05 + Math.random() * .15, 0, 1);
  addSpec('seimen', 2); toast(`生地を2mmに伸ばした${(p.restT || 0) > 900 ? '（よく寝かせたので伸ばしやすい）' : '（寝かせると扱いやすい）'}`); logStep('生地を伸ばす');
}
function noodleModal(p) {
  const b = modal(`<h3>麺に切る</h3><div class="row">${[['極細', 1.5], ['細麺', 2.5], ['中太', 4], ['太麺', 6]].map(([n, w]) => `<button class="btn" data-w="${w}">${n} ${w}mm</button>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-w]').forEach(x => x.onclick = () => {
    closeModal(); const w = +x.dataset.w; const L = K().board.pieces;
    const q = clonePiece(p); q.ing = 'teuchi'; { const salt = q.comp.salt || 0; q.comp = { teuchi: q.w - salt }; if (salt) q.comp.salt = salt; } q.look = null; q.mixCol = null; q.sheet = false; q.pile = true; q.form = 'solid'; q.shaped = false; q.cut = true;
    q.dims = [p.fw, w, 2]; q.n = Math.max(2, Math.round(p.fw / w)); q.koshi = p.elastic + ((p.restT || 0) > 900 ? .3 : 0); q.even = (p.even || .6) * (w < 2 ? .9 : 1); q.var = 1 - q.even; q.name = null;
    L.splice(L.indexOf(p), 1, q); addSpec('seimen', 4); sfx('chop'); toast(`${x.textContent.trim()}の手打ち麺ができた`); logStep('生地を切って麺にする'); UI.sel.clear(); updateKitchen();
  });
}
function cutWrappers(p) {
  const L = K().board.pieces; const n = Math.max(1, Math.floor(p.fw * p.fh / (Math.PI * 40 * 40) * .85)); L.splice(L.indexOf(p), 1);
  for (let i = 0; i < n; i++) { const q = clonePiece(p); scalePiece(q, 1 / n); Object.assign(q, { sheet: false, wrap: true, look: 'wrapper', dims: [80, 80, 2], fw: 80, fh: 80, form: 'solid' }); placePiece('board', q); L.push(q); }
  addSpec('dimsum', 2); toast(`皮を${n}枚型抜きした`); logStep('生地から皮を作る'); updateKitchen();
}
function dumplingModal() {
  const st = UI.station; const sel = selected(); const wraps = sel.filter(p => p.wrap); const fills = sel.filter(p => !p.wrap);
  const fillW = fills.reduce((a, p) => a + p.w, 0);
  const b = modal(`<h3>包む</h3><p class="muted" style="margin:0">皮 ${wraps.length}枚・具 ${Math.round(fillW)}g</p><div class="row" id="dt">${Object.entries(DUMP_T).map(([k, t], i) => `<button class="btn ${i === 0 ? 'on' : ''}" data-t="${k}">${t.name}</button>`).join('')}</div>
    <label class="muted" for="fg">1個あたりの具</label><input type="range" id="fg" min="4" max="45" value="12"><b class="num" id="fgv">12g</b>
    <p class="muted" style="margin:0;font-size:12px">具が多すぎたり、ひだが少なすぎると、加熱中に破れます。</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">包む</button></div>`);
  let type = 'gyoza'; const r = b.querySelector('#fg');
  b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { type = x.dataset.t; b.querySelectorAll('[data-t]').forEach(y => y.classList.toggle('on', y === x)); r.value = DUMP_T[type].fill; r.oninput(); });
  r.oninput = () => b.querySelector('#fgv').textContent = r.value + 'g';
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    closeModal(); const fg = +r.value; const n = Math.min(wraps.length, Math.floor(fillW / fg)); if (!n) return toast('具が足りません');
    const filling = fills.length === 1 ? fills[0] : mergeInto(fills); const T = DUMP_T[type];
    const made = [];
    for (let i = 0; i < n; i++) {
      const w = wraps[i]; const f = clonePiece(filling); scalePiece(f, fg / filling.w);
      const q = clonePiece(w); absorbInto(q, f); q.maxCore = Math.min(w.maxCore, f.maxCore); q.mxB = q.mxT = q.core;
      Object.assign(q, { wrap: false, look: 'dump', form: 'dumpling', dims: T.dims.slice(), fw: T.dims[0], fh: T.dims[1], ing: f.ing && ING[f.ing] && ING[f.ing].kind !== 'season' ? f.ing : 'mince', name: null });
      q.dump = { type, fill: f.w, wrap: w.w, pleats: 0, seal: 0, burst: false }; q.hist = {};
      made.push(q);
    }
    removePieces(st, [...wraps.slice(0, n)]);
    const used = fg * n; if (fills.length === 1) { if (filling.w - used < 1) removePieces(st, [filling]); else scalePiece(filling, (filling.w - used) / filling.w); } else removePieces(st, fills);
    UI.sel.clear(); for (const q of made) { placePiece(st, q); K()[st].pieces.push(q); }
    addSpec('dimsum', 2); toast(`${T.name}を${n}個包んだ。タップしてひだを付けよう`); logStep(`${T.name}を${n}個包む`); updateKitchen();
  };
}

// ---------- wok, tofu, rice rinsing ----------
const _toss = toss;
toss = function () {
  if (!isWok()) return _toss();
  const P = K().pan; P.shake = 1; P.T -= 2;
  for (const p of P.pieces) { p.jump = 1; if (Math.random() < .75) flipPiece(p); const ab = (p.brB + p.brT) / 2; p.brB = p.brT = ab * .985; p.dryB *= .7; p.x = (Math.random() - .5) * 150; p.y = (Math.random() - .5) * 150; if (p.form === 'liquid') p.stir += .35; if (P.T > 230) { p.ext[7] += p.w * .003; if (p.ing === 'rice') { p.crisp = clamp(p.crisp + .05, 0, 1); p.moist = Math.max(.6, p.moist - .008); } } if (p.ing === 'tofu') p.broken = (p.broken || 0) + .25; }
  if (P.T > 230) { for (let i = 0; i < 8; i++) addParticle('spit', CW / 2 + (Math.random() - .5) * 120, CH / 2, 1); }
  addSpec('wok', 1.2); logStep('中華鍋を振る');
};
const _panStir = panStir; panStir = function (drev) { _panStir(drev); for (const p of K().pan.pieces) if (p.ing === 'tofu' || p.comp.tofu > p.w * .5) p.broken = (p.broken || 0) + drev * .35; };
const _potStir = potStir; potStir = function (drev) { _potStir(drev); for (const p of K().pot.pieces) if (p.ing === 'tofu' || p.comp.tofu > p.w * .5) p.broken = (p.broken || 0) + drev * .25; };
// 研いだ量で、炊き上がりの出来が変わる（数値は仮）。研がない 0.4 → 3回で 1（いちばんおいしい）。研ぎすぎると米が割れて少し下がる
function rinseQ(r) { r = r || 0; if (r < 2.5) return .4 + .6 * r / 2.5; if (r <= 4.5) return 1; return Math.max(.85, 1 - (r - 4.5) * .05); }
function rinseWord(r) { r = r || 0; return r < .5 ? '研いでいないので、ぬかのにおいが残ります' : r < 1.5 ? '少しだけ研げています' : r < 2.5 ? 'もう少しでよく研げます' : r <= 4.5 ? 'よく研げています' : '研ぎすぎて、米が少し割れています'; }
const _bowlMix = bowlMix;
bowlMix = function (drev, speed, kn, dist) {
  const B = K().bowl; const kome = B.pieces.filter(p => p.ing === 'kome');
  if (kome.length && B.pool.w > 1 && Object.keys(B.pool.comp).every(k => k === 'water')) { if (kome.every(p => p.rinseDone)) return; for (const p of kome) if (!p.rinseDone) p.rinsed = (p.rinsed || 0) + drev * 1.2; if (Math.random() < drev) addSpec('shari', .5); return; }
  _bowlMix(drev, speed, kn, dist);
  for (const p of B.pieces) if (p.ing === 'rice' && p.comp.vinegar) { p.mixN = (p.mixN || 0) + drev; if (p.mixN > 4) p.mash = (p.mixN - 4) * .4; if (Math.random() < drev) addSpec('shari', .4); }
};
const _updateActions = updateActions;
updateActions = function () {
  _updateActions(); const el = $('#kAct'); if (!el) return; const k = K();
  if (UI.station === 'bowl') { let h = ''; if (k.bowl.pieces.some(p => p.ing === 'rice')) h += actBtn('fan', 'うちわであおぐ'); if (k.bowl.pool.w > 1 && k.bowl.pieces.some(p => p.ing === 'kome')) h += actBtn('bowldrain', '研ぎ汁を捨てる'); if (h) { el.insertAdjacentHTML('afterbegin', h); el.querySelectorAll('[data-a=fan],[data-a=bowldrain]').forEach(b => b.onclick = () => doAction(b.dataset.a)); } }
};

// ---------- drawing ----------
const _spriteDraw = spriteDraw;
// 米とご飯のユーザーの絵：まな板・ボウルは炊く前の米、鍋は「入れた米 → 炊いている途中 → 炊き上がり」
function riceArtKey(p) {
  const st = UI.station;
  if (p.ing === 'kome') {
    if (st === 'board' || st === 'bowl') return !(p.cookR > .02) && !(p.absorb > 0) ? (st === 'board' ? 'ue_kome_board' : 'ue_kome_bowl') : null;
    if (st === 'pot') { const Q = K().pot; return p.cookR > .02 || (Q && Q.T > 55) ? 'ue_kome_boil' : 'ue_kome_pot'; }
  }
  if (p.ing === 'rice' && st === 'pot') return 'ue_rice_pot';
  return null;
}
const RICE_POT_LV = { ue_kome_pot: [.82, .235, .367], ue_kome_boil: [.9, .17, .62], ue_rice_pot: [.95, .08, .8] };
// 米の絵は、置いた瞬間や炊けていく途中で切りかわるので、起動したら先に読んでおく（スマホ版は絵が別ファイルで、使うときに読むため）
window.addEventListener('load', () => setTimeout(() => { for (const k of ['ue_kome_board', 'ue_kome_bowl', 'ue_kome_pot', 'ue_kome_boil', 'ue_rice_pot']) if (typeof sprExtraLoad === 'function') sprExtraLoad(k); }, 300));
function riceArt(g, p, w, h) {
  const k = riceArtKey(p); if (!k || !SPRITE_EXTRA[k]) return false; const im = SPR.extra[k]; if (!im) return true;   // 読みこみ中は、古い米の絵を出さずに待つ
  const ar = im.width / im.height, st = UI.station;
  if ((st === 'pot' || st === 'bowl') && p.fw > 0) {
    // 鍋・ボウルの米は、入れ物の大きさに合わせる
    if (st === 'pot') {
      // 鍋は鍋の口（内側 110）を基準に、段階で変える：入れた米は底に小さく平たく、炊いている途中は少し上、炊き上がりは口の近くまでふくらむ
      const G = geo('pot'), sP = w / p.fw, Rr = 110 * G.s, lv = RICE_POT_LV[k];   // lv：大きさ・下へのずれ・平たさ
      const dw = Rr * 2 * lv[0], dh = dw * lv[2];   // 鍋は画面が斜めにつぶれるので、上から見た形で描く
      g.save(); g.rotate(-(p.rot || 0)); g.translate(-p.x * sP, -p.y * sP - potLY(G.s) / G.ky + Rr * lv[1] / G.ky); g.drawImage(im, -dw / 2, -dh / 2, dw, dh); g.restore(); return true;
    }
    const sP = w / p.fw, R = 102 * sP, dw = R * 2, dh = dw / ar;   // ボウルの底（112）に合わせる
    g.save(); g.rotate(-(p.rot || 0)); g.translate(-p.x * sP, -p.y * sP); g.drawImage(im, -dw / 2, -dh / 2, dw, dh); g.restore(); return true;
  }
  let dw = w * 1.1, dh = dw / ar; if (dh > h * 1.25) { dh = h * 1.25; dw = dh * ar; }
  g.drawImage(im, -dw / 2, -dh / 2, dw, dh); return true;
}
spriteDraw = function (g, p, s, w, h, view, br) { if (riceArt(g, p, w, h)) return true; if (p.sushi || p.dump || p.wrap || p.sheet || p.ing === 'tofu' || p.ing === 'kome' || p.ing === 'teuchi') return false; return _spriteDraw(g, p, s, w, h, view, br); };
const _specialDraw = specialDraw;
specialDraw = function (g, p, s, w, h, R, base, br, lk) {
  if (p.sushi) { drawSushi(g, p, s, w, h, R, br); return true; }
  if (p.dump) { drawDump(g, p, w, h, R, br); return true; }
  if (p.wrap) { g.fillStyle = rgb(brownCol([243, 234, 214], br, p), .92); g.beginPath(); if (p.ing === 'harumakikawa') rrect(g, -w / 2, -h / 2, w, h, 3); else g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,180,140,.6)'; g.lineWidth = 1; g.stroke(); return true; }
  if (p.sheet) { rrect(g, -w / 2, -h / 2, w, h, 6); g.fillStyle = radial(g, w, h, [244, 236, 214], .15, -.1); g.fill(); speckle(g, w, h, R, 30, 'rgba(255,255,255,.4)', 1.5); return true; }
  if (p.ing === 'tofu') { const c = brownCol(mixc([246, 243, 232], [200, 60, 40], clamp((p.comp.doubanjiang || 0) / p.w * 15, 0, .6)), br, p); const bk = clamp(p.broken || 0, 0, 1.5); blobPath(g, w, h, R, .04 + bk * .2, 12); g.fillStyle = radial(g, w, h, c, .2, -.15); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.stroke(); return true; }
  if (p.ing === 'teuchi') { drawPasta(g, p, w, h, R, [239, 226, 192], br); return true; }
  return _specialDraw(g, p, s, w, h, R, base, br, lk);
};
const _drawPile = drawPile;
drawPile = function (g, p, s, w, h, R, base, br, lk) {
  if (riceArt(g, p, w, h)) return;
  if (p.ing === 'kome') { const n = Math.min(p.n, 260); const ck = clamp(p.cookR || 0, 0, 1); for (let i = 0; i < n; i++) { const a = R() * 6.283, rr = Math.sqrt(R()) * .5; g.save(); g.translate(Math.cos(a) * rr * w, Math.sin(a) * rr * h); g.rotate(R() * 6.283); g.fillStyle = rgb(brownCol(mixc([236, 232, 218], [250, 249, 244], ck), br * (R() + .5), p), .9); g.beginPath(); g.ellipse(0, 0, Math.max(1.1, 2.2 * s * (1 + ck * .3)), Math.max(.7, 1.1 * s * (1 + ck * .3)), 0, 0, 7); g.fill(); g.restore(); } return; }
  if (p.ing === 'ikura' || p.ing === 'tobiko') { const n = Math.min(p.n, 120); for (let i = 0; i < n; i++) { const a = R() * 6.283, rr = Math.sqrt(R()) * .48; const r = (p.ing === 'ikura' ? 2.6 : 1.2) * s; g.fillStyle = radial(g, r * 2, r * 2, hx(ING[p.ing].col), .5, -.2); g.beginPath(); g.arc(Math.cos(a) * rr * w, Math.sin(a) * rr * h, Math.max(1, r), 0, 7); g.fill(); } return; }
  return _drawPile(g, p, s, w, h, R, base, br, lk);
};
function topColor(t, p) { const I = ING[t] || {}; return hx(I.col || '#e0a080'); }
function drawSushi(g, p, s, w, h, R, br) {
  const S2 = p.sushi; const st = S2.stage; const rice = [250, 249, 244];
  const riceBlob = (ww, hh, dens) => { blobPath(g, ww, hh, R, .06 + (1 - clamp(dens, 0, 1)) * .12, 16); g.fillStyle = radial(g, ww, hh, rice, .1, -.12); g.fill(); speckle(g, ww, hh, R, Math.min(60, ww * hh / 25), 'rgba(220,215,200,.7)', Math.max(.6, ww * .02)); if (dens > .95) { g.fillStyle = 'rgba(200,195,180,.35)'; g.fill(); } };
  const nori = (x, y, ww, hh) => { g.fillStyle = '#1d2a1a'; rrect(g, x, y, ww, hh, Math.min(ww, hh) * .2); g.fill(); g.strokeStyle = 'rgba(80,110,70,.4)'; g.lineWidth = 1; g.stroke(); };
  if (st === 'ball') { riceBlob(w, h, S2.dens || 0); return; }
  if (st === 'rolling') { g.fillStyle = '#c9b06a'; rrect(g, -w * .55, -h * .6, w * 1.1, h * 1.2, 4); g.fill(); g.strokeStyle = 'rgba(120,90,40,.6)'; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(-w * .55, i * h / 12); g.lineTo(w * .55, i * h / 12); g.stroke(); } const r = S2.roll || 0; nori(-w / 2, -h / 2 + h * r * .7, w, h * (1 - r * .7)); g.fillStyle = 'rgba(250,249,244,.95)'; rrect(g, -w / 2 + 4, -h / 2 + h * r * .7 + 4, w - 8, h * (1 - r * .7) * .7, 4); g.fill(); (S2.tops || []).forEach((t, i) => { g.fillStyle = rgb(topColor(t)); g.fillRect(-w / 2 + 8, -h * .05 + i * 5 + h * r * .3, w - 16, 4); }); return; }
  if (st === 'log') { const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#2c3a26'); gr.addColorStop(.5, '#1a2416'); gr.addColorStop(1, '#0e140c'); g.fillStyle = gr; rrect(g, -w / 2, -h / 2, w, h, h * .45); g.fill(); return; }
  if (st === 'maki') { g.fillStyle = '#1a2416'; g.beginPath(); g.arc(0, 0, w / 2, 0, 7); g.fill(); const cq = S2.cutQ != null ? S2.cutQ : 1; g.fillStyle = rgb(rice); blobPath(g, w * .86, h * .86, R, .02 + (1 - cq) * .15, 14); g.fill(); speckle(g, w * .8, h * .8, R, 30, 'rgba(220,215,200,.7)', Math.max(.6, w * .02)); const tops = S2.tops || []; tops.forEach((t, i) => { const a = i / Math.max(1, tops.length) * 6.283; const rr = tops.length > 1 ? w * .13 : 0; g.fillStyle = rgb(topColor(t)); g.beginPath(); g.ellipse(Math.cos(a) * rr, Math.sin(a) * rr, w * (tops.length > 2 ? .12 : .18), h * (tops.length > 2 ? .1 : .16), a, 0, 7); g.fill(); }); return; }
  if (st === 'inari') { g.fillStyle = radial(g, w, h, brownCol([214, 150, 70], .2, p), .2, -.25); blobPath(g, w, h, R, .08, 12); g.fill(); g.strokeStyle = 'rgba(120,70,20,.5)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo((R() - .5) * w * .7, (R() - .5) * h * .6); g.lineTo((R() - .5) * w * .7, (R() - .5) * h * .6); g.stroke(); } return; }
  if (st === 'temaki') { g.fillStyle = '#1a2416'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h / 2); g.closePath(); g.fill(); g.fillStyle = rgb(rice); g.beginPath(); g.ellipse(w * .28, 0, w * .2, h * .38, 0, 0, 7); g.fill(); (S2.tops || []).forEach((t, i) => { g.fillStyle = rgb(topColor(t)); g.beginPath(); g.ellipse(w * .32 + (i % 2) * 4, -h * .18 + i * h * .14, w * .12, h * .12, 0, 0, 7); g.fill(); }); return; }
  if (st === 'gunkan') { nori(-w / 2, -h / 2, w, h); g.fillStyle = rgb(rice); g.beginPath(); g.ellipse(0, 0, w * .4, h * .38, 0, 0, 7); g.fill(); const t = (S2.tops || [])[0]; const c = topColor(t); const beads = t === 'ikura' || t === 'tobiko'; if (beads) { for (let i = 0; i < 18; i++) { const a = R() * 6.283, rr = Math.sqrt(R()) * w * .32; g.fillStyle = radial(g, 6, 6, c, .5, -.2); g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr * .9, Math.max(1.2, w * (t === 'ikura' ? .08 : .04)), 0, 7); g.fill(); } } else { g.fillStyle = radial(g, w * .8, h * .8, brownCol(c, br, p), .2, -.2); blobPath(g, w * .78, h * .72, R, .2, 12); g.fill(); } return; }
  // nigiri / oshi
  const dens = S2.dens || 0; riceBlob(w * .92, h * .9, dens);
  const tops = S2.tops || []; const tc = tops.length ? topColor(tops[0]) : rice;
  const aburi = S2.aburi || 0; const topC = brownCol(tc, aburi * 1.1, p);
  g.save(); g.translate(0, -h * .06);
  blobPath(g, w * (st === 'oshi' ? 1 : 1.04), h * .82, R, .04, 14); g.fillStyle = radial(g, w, h * .8, topC, .25, -.2); g.fill();
  const I = ING[tops[0]] || {};
  if (I.prof === 'fish' || tops[0] === 'wagyu') { g.strokeStyle = `rgba(255,245,240,${tops[0] === 'otoro' ? .55 : .3})`; g.lineWidth = Math.max(.7, w * .02); for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-w * .4 + i * w * .1, -h * .35); g.quadraticCurveTo(-w * .3 + i * w * .1, 0, -w * .38 + i * w * .1, h * .35); g.stroke(); } }
  if (tops[0] === 'egg' || p.comp.egg > (S2.topG || 0) * .5) { nori(-w * .1, -h * .45, w * .2, h * .9); }
  if (aburi > .1) speckle(g, w, h * .8, R, 20, `rgba(60,30,10,${clamp(aburi * .6, 0, .7)})`, Math.max(.8, w * .03));
  if (tops.length > 1) { const c2 = topColor(tops[1]); for (let i = 0; i < 6; i++) { g.fillStyle = rgb(c2); g.beginPath(); g.arc((R() - .5) * w * .3, (R() - .5) * h * .3, Math.max(1, w * .05), 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-w * .15, -h * .2, w * .25, h * .06, -.2, 0, 7); g.fill();
  g.restore();
}
function drawDump(g, p, w, h, R, br) {
  const d = p.dump; const cooked = clamp((p.maxCore - 60) / 30, 0, 1);
  const skin = mixc([243, 234, 214], [246, 240, 228], cooked); const top = brownCol(skin, d.type === 'gyoza' ? p.brT : Math.max(p.brT, p.brB) * (d.type === 'harumaki' ? 1 : .3), p);
  if (d.type === 'gyoza' || d.type === 'suigyoza') {
    if (p.brB > .2) { g.fillStyle = rgb(brownCol(skin, p.brB, p), .9); g.beginPath(); g.ellipse(0, h * .1, w * .5, h * .42, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(-w / 2, h * .25); g.quadraticCurveTo(0, -h * .9, w / 2, h * .25); g.quadraticCurveTo(0, h * .55, -w / 2, h * .25); g.closePath(); g.fillStyle = radial(g, w, h, top, .25, -.2); g.fill();
    g.strokeStyle = 'rgba(190,170,130,.8)'; g.lineWidth = 1; const n = Math.min(12, d.pleats); for (let i = 0; i < n; i++) { const x = -w * .35 + i * w * .7 / Math.max(1, n - 1); g.beginPath(); g.moveTo(x, -h * .32); g.lineTo(x + w * .03, -h * .05); g.stroke(); }
  } else if (d.type === 'harumaki') { const c = brownCol([239, 226, 196], Math.max(p.brB, p.brT), p); rrect(g, -w / 2, -h / 2, w, h, h * .45); g.fillStyle = radial(g, w, h, c, .25, -.25); g.fill(); g.strokeStyle = 'rgba(160,120,60,.5)'; g.beginPath(); g.moveTo(-w * .3, -h / 2); g.lineTo(-w * .2, h / 2); g.stroke(); }
  else if (d.type === 'shumai') { g.fillStyle = radial(g, w, h, [232, 214, 170], .2, -.2); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill(); g.fillStyle = rgb(mixc([200, 120, 110], [170, 120, 100], cooked)); g.beginPath(); g.ellipse(0, 0, w * .32, h * .32, 0, 0, 7); g.fill(); g.fillStyle = '#e86a2a'; g.beginPath(); g.arc(0, 0, w * .08, 0, 7); g.fill(); }
  else { g.fillStyle = radial(g, w, h, top, .3, -.2); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,185,150,.8)'; g.lineWidth = 1; const n = Math.min(18, d.pleats); for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * 6.283; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + .4) * w * .2, Math.sin(a + .4) * h * .2, Math.cos(a) * w * .4, Math.sin(a) * h * .4); g.stroke(); } }
  if (d.burst) { g.fillStyle = 'rgba(150,80,60,.85)'; blobPath(g, w * .3, h * .25, R, .3, 8); g.fill(); }
}
function drawSushiStation(g, t) {
  ensureSushiKitchen(); const G = geo('sushi'); const s = G.s; const X = K().sushi;
  tableBg(g, [['d_jars', 0, 4, 60]]);
  g.save(); g.translate(G.cx, G.cy);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 8;
  const gr = g.createLinearGradient(0, -140 * s, 0, 140 * s); gr.addColorStop(0, '#d9b884'); gr.addColorStop(1, '#b8915a'); g.fillStyle = gr; rrect(g, -215 * s, -135 * s, 430 * s, 270 * s, 10 * s); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(120,80,40,.25)'; g.lineWidth = 1; for (let y = -130; y < 135; y += 9) { g.beginPath(); g.moveTo(-210 * s, y * s); g.lineTo(210 * s, (y + 2) * s); g.stroke(); }
  drawPiecesTop(g, X.pieces, s, 1, 'best');
  g.restore();
  pressTick(1 / 60);
}
const _geoS = geo;
geo = function (st) { if (st === 'sushi') { const s = Math.min((CW - 2) / 440, (CH - 10) / 292); return { cx: CW / 2, cy: CH / 2, s, ky: 1 }; } return _geoS(st); };
const _drawPanW = drawPan;
drawPan = function (g, t) { if (!isWok()) return _drawPanW(g, t); drawWok(g, t); };
function drawWok(g, t) {
  const G = geo('pan'); const s = G.s, ky = G.ky; const P = K().pan;
  tableBg(g, [['d_oil', 0, 4, 66]]);
  g.save(); g.translate(G.cx, G.cy + (P.shake > 0 ? -Math.sin(P.shake * 10) * 26 * P.shake : 0));
  flameRing(g, 0, 70 * s, 70 * s, 70 * s * ky, P.heat * 1.25, t);
  g.fillStyle = '#18191a'; rrect(g, -260 * s, -14 * s, 130 * s, 22 * s, 10 * s); g.fill();
  g.strokeStyle = '#2a2b2c'; g.lineWidth = 7 * s; g.beginPath(); g.arc(128 * s, -6 * s, 18 * s, -1.3, 1.3); g.stroke();
  const body = g.createRadialGradient(0, 40 * s, 10, 0, 20 * s, 150 * s); body.addColorStop(0, '#4a4c4f'); body.addColorStop(1, '#141516');
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, 132 * s, 132 * s * ky, 0, 0, Math.PI); g.quadraticCurveTo(0, 140 * s, -132 * s, 0); g.fill();
  const inner = g.createRadialGradient(-30 * s, -20 * s * ky, 10, 0, 0, 128 * s); const glow = clamp((P.T - 200) / 120, 0, 1);
  inner.addColorStop(0, rgb(mixc([92, 94, 98], [150, 80, 40], glow * .5))); inner.addColorStop(1, '#1e1f21');
  g.fillStyle = '#5a5c60'; g.beginPath(); g.ellipse(0, 0, 134 * s, 134 * s * ky, 0, 0, 7); g.fill();
  g.fillStyle = inner; g.beginPath(); g.ellipse(0, 4 * s, 126 * s, 126 * s * ky, 0, 0, 7); g.fill();
  const oil = panOil(P); if (oil > .3) { g.fillStyle = `rgba(230,200,110,${clamp(oil / 25, .08, .3)})`; g.beginPath(); g.ellipse(0, 20 * s * ky, 70 * s, 70 * s * ky, 0, 0, 7); g.fill(); }
  if (P.pool.w > .5) { const c = compCol(P.pool.comp); g.fillStyle = rgb(c, .7); g.beginPath(); g.ellipse(0, 22 * s * ky, clamp(Math.sqrt(P.pool.w) * 9, 14, 100) * s, clamp(Math.sqrt(P.pool.w) * 9, 14, 100) * s * ky, 0, 0, 7); g.fill(); }
  for (const p of P.pieces) if (p.jump > 0) p.jump = Math.max(0, p.jump - .04);
  const list = [...P.pieces].sort((a, b) => a.y - b.y);
  for (const p of list) { const j = p.jump || 0; g.save(); g.translate(0, -Math.sin(j * Math.PI) * 90 * s); drawPiecesTop(g, [p], s, ky, 'top'); g.restore(); }
  if (P.lid) { g.fillStyle = 'rgba(200,220,230,.18)'; g.beginPath(); g.ellipse(0, -10 * s, 128 * s, 128 * s * ky, 0, 0, 7); g.fill(); }
  g.restore();
  for (const p of P.pieces) if (P.T > 120 && p.moist > .5 && Math.random() < .3) addParticle('steam', G.cx + p.x * s, G.cy + p.y * s * ky - 10, s);
  if (P.T > 240 && Math.random() < .3) addParticle('smoke', G.cx + (Math.random() - .5) * 150 * s, G.cy, s);
}
/* ---- Ver.1.1 recipes: 寿司・中華 ---- */
const SU = (id, name, type, tops, o = {}) => NR(id, name, '寿司', [N('rice', o.rice || 12), N('vinegar', .3), ...tops.map(t => N(t, o.g || 5))], o.opt || ['wasabi', 'soy', 'nori'],
  o.steps || [`${tops.map(t => ING[t].name).join('・')}を${type === 'nigiri' ? '切り付ける（5〜9mmの厚さ）' : '用意する'}`, 'シャリを取る（にぎり15〜20g）', type === 'nigiri' ? '「握る」にして押して握り、タップで形を整える' : type === 'gunkan' ? 'シャリ玉と海苔とネタを選んで「軍艦にする」' : '寿司台で仕上げる', type === 'nigiri' ? 'シャリ玉とネタを選んで「ネタをのせる」' : '皿に盛る'],
  Object.assign({ spec: 'nigiri', chk: f => f.sushi.types.has(type) && tops.every(t => f.sushi.tops.has(t)) && (o.aburi == null || f.sushi.aburi === o.aburi) && (!o.min || f.sushi.n >= o.min) ? 1 : .2 }, o.x || {}));
SU('s_maguro', 'まぐろ寿司', 'nigiri', ['tuna'], { aburi: false });
SU('s_salmon', 'サーモン寿司', 'nigiri', ['salmon'], { aburi: false });
SU('s_ebi', 'えび寿司', 'nigiri', ['shrimp']);
SU('s_ika', 'いか寿司', 'nigiri', ['squid']);
SU('s_tamago', 'たまご寿司', 'nigiri', ['egg']);
SU('s_ikura', 'いくら軍艦', 'gunkan', ['ikura']);
SU('s_uni', 'うに軍艦', 'gunkan', ['uni']);
SU('s_negitoro', 'ねぎとろ軍艦', 'gunkan', ['tuna'], { opt: ['negi', 'chutoro', 'otoro', 'soy', 'wasabi'] });
SU('s_kani', 'かに寿司', 'nigiri', ['kani']);
SU('s_anago', '穴子寿司', 'nigiri', ['anago'], { opt: ['soy', 'sugar', 'mirin'] });
SU('s_aburisalmon', '炙りサーモン寿司', 'nigiri', ['salmon'], { aburi: true, opt: ['mayo', 'soy'] });
SU('s_otoro', '大トロ寿司', 'nigiri', ['otoro']);
SU('s_chutoro', '中トロ寿司', 'nigiri', ['chutoro']);
SU('s_awabi', 'アワビ寿司', 'nigiri', ['awabi']);
SU('s_hotate', 'ホタテ貝柱寿司', 'nigiri', ['scallop']);
SU('s_kinmedai', '金目鯛寿司', 'nigiri', ['kinmedai']);
SU('s_oyako', 'サーモンいくら親子寿司', 'nigiri', ['salmon', 'ikura']);
SU('s_aburiuni', '炙りウニ寿司', 'nigiri', ['uni'], { aburi: true });
SU('s_wagyu', '和牛炙り寿司', 'nigiri', ['wagyu'], { aburi: true });
SU('s_kanigunkan', 'カニ軍艦', 'gunkan', ['kani']);
SU('s_tobiko', 'とびっこ軍艦', 'gunkan', ['tobiko']);
NR('s_moriawase', '握り盛り合わせ', '寿司', [N('rice', 50), N('vinegar', 1)], ['tuna', 'salmon', 'shrimp', 'squid', 'egg', 'wasabi', 'soy', 'kani', 'anago'], ['ネタを4種類以上用意する', 'シャリを取って握る', 'それぞれネタをのせる', '皿に並べる'], { spec: 'nigiri', chk: f => f.sushi.types.has('nigiri') && f.sushi.tops.size >= 4 ? 1 : .3 });
NR('s_tokujo', '特上にぎり盛り', '寿司', [N('rice', 60), N('vinegar', 1), N('otoro|chutoro|uni|ikura|awabi', 8)], ['tuna', 'salmon', 'kinmedai', 'scallop', 'wasabi', 'soy'], ['高級ネタを含めて5種類以上', '一貫ずつ丁寧に握る', '盛り付けを美しく', '完成'], { spec: 'nigiri', chk: f => f.sushi.types.has('nigiri') && f.sushi.tops.size >= 5 ? 1 : .3 });
NR('s_temaki', '海鮮手巻き', '寿司', [N('rice', 25), N('nori', 1), N('tuna|salmon|ikura|shrimp|squid', 10)], ['kyuri', 'avocado', 'wasabi', 'soy'], ['シャリを30〜40g取る', '海苔・シャリ・具を選ぶ', '「手巻きにする」', '完成'], { spec: 'maki', chk: f => f.sushi.types.has('temaki') ? 1 : .2 });
NR('s_hosomaki', '細巻き（鉄火・かっぱ）', '寿司', [N('rice', 60), N('nori', 1), N('tuna|kyuri', 10)], ['wasabi', 'soy', 'sesame'], ['海苔とシャリ（ボウルのまま）と具を寿司台に置く', '選んで「巻きすで巻く」', '上へスワイプして巻く（3回）', '「切り分ける」で6等分'], { spec: 'maki', chk: f => f.sushi.types.has('maki') ? 1 : .2 });
NR('s_futomaki', '太巻き', '寿司', [N('rice', 120), N('nori', 2), N('egg|kyuri|kani|anago|shrimp', 20)], ['tuna', 'salmon', 'spinach', 'sugar'], ['具を3種類以上用意する', 'シャリを広げて具を並べる', '巻きすで巻く', '8等分に切る'], { spec: 'maki', chk: f => f.sushi.types.has('maki') && f.sushi.tops.size >= 3 ? 1 : .35 });
NR('s_oshi', '押し寿司（バッテラ）', '寿司', [N('rice', 80), N('vinegar', 2), N('saba|salmon', 30)], ['ginger', 'shiokonbu'], ['しめサバ（または鮭）を薄く切る', 'シャリとネタを選ぶ', '「押し寿司にする」', '切り分けて盛る'], { spec: 'nigiri', chk: f => f.sushi.types.has('oshi') ? 1 : .2 });
NR('s_inari', 'いなり寿司', '寿司', [N('rice', 30), N('vinegar', .5), N('aburaage', 15)], ['sugar', 'soy', 'mirin', 'sesame'], ['油揚げを醤油・砂糖で甘辛く煮る', 'シャリを取る', 'シャリ玉と油揚げを選んで「いなりにする」', '完成'], { spec: 'nigiri', chk: f => f.sushi.types.has('inari') ? 1 : .2 });
RECIPE.chirashi.need[0].i = 'rice';
// 中華
const DU = (id, name, type, need, opt, m, o = {}) => NR(id, name, '中華', need, opt, o.steps || ['具（ひき肉・野菜・調味料）をボウルでこねる', '皮と具を選んで「包む」', '点心をタップしてひだを付ける', { pan: 'フライパンで焼き、水を入れてフタをして蒸し焼き', boil: 'たっぷりの湯で茹でる', steam: '鍋に湯を沸かし、せいろをのせてフタをして蒸す', fry: '170℃の油で揚げる' }[m]], Object.assign({ spec: 'dimsum', chk: f => f.dump.has(type) && !f.burst ? 1 : f.dump.has(type) ? .7 : .25 }, o));
DU('gyoza', '焼き餃子', 'gyoza', [N('gyozakawa', 12, 'pan'), N('mince', 20, 'pan')], ['cabbage', 'negi', 'garlic', 'ginger', 'soy', 'sesameoil', 'vinegar'], 'pan');
DU('suigyoza', '水餃子', 'suigyoza', [N('gyozakawa', 12, 'boil'), N('mince', 20, 'boil')], ['hakusai', 'negi', 'ginger', 'soy', 'vinegar'], 'boil');
DU('shumai', '焼売', 'shumai', [N('gyozakawa', 6, 'steam'), N('mince', 15, 'steam')], ['onion', 'shiitake', 'katakuri', 'soy'], 'steam');
DU('xlb', '小籠包', 'xlb', [N('gyozakawa|flour', 6, 'steam'), N('mince', 14, 'steam')], ['garasoup', 'ginger', 'negi', 'soy'], 'steam');
DU('harumaki', '春巻き', 'harumaki', [N('harumakikawa', 10, 'fry'), N('pork|mince|shrimp', 15)], ['carrot', 'shiitake', 'cabbage', 'katakuri', 'oystersauce'], 'fry');
DU('nikuman', '肉まん', 'nikuman', [N('flour|bflour', 20, 'steam'), N('mince|pork', 20, 'steam')], ['yeast', 'sugar', 'shiitake', 'oystersauce'], 'steam');
DU('ebigyoza', '海老蒸し餃子', 'xlb', [N('gyozakawa|katakuri', 6, 'steam'), N('shrimp', 12, 'steam')], ['katakuri', 'salt', 'sesameoil'], 'steam', { chk: f => (f.dump.has('xlb') || f.dump.has('suigyoza')) && (f.ingG.shrimp || 0) > 10 ? 1 : .25 });
const CHN = (id, name, need, opt, steps, o = {}) => NR(id, name, '中華', need, opt, steps, Object.assign({ spec: 'world' }, o));
CHN('mapo', '麻婆豆腐', [N('tofu', 80, 'boil|pan'), N('mince', 20, 'pan|boil'), N('doubanjiang', 3)], ['tianmianjiang', 'garlic', 'ginger', 'negi', 'katakuri', 'garasoup', 'huajiao', 'sesameoil'], ['豆腐をさいの目に切る（崩さないように）', 'ひき肉を炒め、豆板醤・甜麺醤で香りを出す', '水・鶏ガラスープを加えて豆腐を煮る（混ぜすぎない）', '水溶き片栗粉でとろみ、ねぎを散らす']);   // 以前の chk（f.c && 1）は f.c が無く、いつも判定できずに定番料理にならなかったので外した
CHN('shisenmapo', '四川麻婆豆腐', [N('tofu', 80, 'boil|pan'), N('mince', 20), N('doubanjiang', 4), N('huajiao', .3)], ['chili', 'tianmianjiang', 'garlic', 'negi', 'katakuri'], ['麻婆豆腐と同じ手順', '花椒をたっぷり使う', '唐辛子で辛さを強める', '仕上げに花椒をふる']);
CHN('maponasu', '麻婆茄子', [N('nasu', 60, 'pan'), N('mince', 20, 'pan'), N('doubanjiang', 3)], ['tianmianjiang', 'garlic', 'negi', 'katakuri', 'oil'], ['なすを切って多めの油で炒める', 'ひき肉と豆板醤を炒める', 'なすを戻して煮絡める', 'とろみを付ける']);
CHN('ebimayo', 'エビマヨ', [N('shrimp', 50, 'fry|pan'), N('mayo', 8)], ['katakuri', 'ketchup', 'sugar', 'lettuce', 'lemon'], ['エビの殻・背わたを取る', '片栗粉をまぶして揚げる', 'マヨネーズソースで和える', 'レタスを添える']);
CHN('subuta', '酢豚', [N('pork', 60, 'fry|pan'), N('vinegar', 5), N('ketchup|sugar', 5)], ['onion', 'piman', 'carrot', 'paprika', 'katakuri', 'soy'], ['豚肉に片栗粉をまぶして揚げる', '野菜を炒める', '甘酢あん（酢・ケチャップ・砂糖）を作る', '全部を絡める']);
CHN('kurozu', '黒酢酢豚', [N('pork', 70, 'fry'), N('vinegar', 10), N('sugar', 6)], ['soy', 'katakuri'], ['豚肉を揚げる', '黒酢・砂糖・醤油を煮詰める', '豚肉に絡める', '盛り付ける'], { chk: f => (f.ingG.onion || f.ingG.piman) ? .6 : 1 });
CHN('hoikoro', '回鍋肉', [N('pork', 50, 'pan'), N('cabbage', 50, 'pan'), N('tianmianjiang|doubanjiang', 3)], ['piman', 'garlic', 'negi', 'oil'], ['キャベツはざく切り', '豚肉を炒める', 'キャベツを強火で炒める', '甜麺醤・豆板醤で味付け']);
CHN('happosai', '八宝菜', [N('hakusai|cabbage', 50, 'pan'), N('shrimp|squid|pork', 30, 'pan'), N('katakuri', 2)], ['carrot', 'shiitake', 'garasoup', 'oystersauce', 'piman'], ['具材を切る', '強火で炒める', '鶏ガラスープで煮る', '片栗粉でとろみを付ける']);
CHN('kakuni', '豚の角煮', [N('pork', 80, 'boil'), N('soy', 5), N('sugar|mirin', 4)], ['ginger', 'negi', 'egg'], ['豚肉を大きく切る', '下茹でして脂を抜く', '醤油・砂糖・生姜でじっくり煮込む', '煮汁ごと盛る'], { chk: f => 1 });
CHN('chukasoup', '中華スープ', [N('garasoup', 2), N('water', 150)], ['egg', 'negi', 'wakame', 'sesameoil', 'katakuri', 'corn'], ['鍋で湯を沸かす', '鶏ガラスープの素を溶く', '溶き卵・ねぎを加える', '器に注ぐ'], { chk: f => f.soup ? 1 : .4 });
CHN('tenshinhan', '天津飯', [N('egg', 60, 'pan'), N('rice', 100), N('katakuri', 2)], ['kani', 'negi', 'soy', 'sugar', 'vinegar', 'garasoup'], ['卵にカニ・ねぎを混ぜる', 'ふんわり焼いてご飯にのせる', '甘酢あんを作る', 'あんをかける']);
CHN('kanitama', 'カニ玉', [N('egg', 60, 'pan'), N('kani', 15)], ['negi', 'shiitake', 'katakuri', 'soy', 'sugar'], ['卵にカニを混ぜる', '強火でふんわり焼く', '甘酢あんを作る', 'あんをかける'], { chk: f => (f.ingG.rice || 0) > 50 ? .5 : 1 });
CHN('tantanmen', '担々麺', [N('ramen|teuchi', 80, 'boil'), N('mince', 20), N('sesame', 3), N('doubanjiang|chili', 1)], ['garasoup', 'water', 'komatsuna', 'negi', 'sesameoil', 'huajiao'], ['ひき肉を甜麺醤で炒めて肉味噌を作る', 'ごま・豆板醤・鶏ガラでスープを作る', '麺を茹でる', 'スープ・麺・肉味噌・青菜を盛る']);
CHN('ankakesoba', '五目あんかけ焼きそば', [N('ramen|teuchi', 80, 'pan'), N('katakuri', 2), N('cabbage|hakusai|shrimp|squid', 40)], ['carrot', 'shiitake', 'garasoup', 'oystersauce', 'pork'], ['麺を両面カリッと焼く', '具材を炒めて鶏ガラスープで煮る', '片栗粉でとろみを付ける', '麺にあんをかける']);
CHN('jajamen', 'ジャージャー麺', [N('ramen|udon|teuchi', 80, 'boil'), N('mince', 30, 'pan'), N('tianmianjiang', 5)], ['kyuri', 'negi', 'garlic', 'ginger'], ['ひき肉を甜麺醤で炒めて肉味噌を作る', '麺を茹でて冷水でしめる', 'きゅうりを千切りにする', '麺に肉味噌ときゅうりをのせる']);
CHN('kaisenankake', '海鮮あんかけ炒飯', [N('rice', 100, 'pan'), N('shrimp|squid|scallop', 30), N('katakuri', 2)], ['egg', 'negi', 'garasoup', 'oystersauce'], ['チャーハンを作る', '海鮮を炒めて鶏ガラスープで煮る', '片栗粉でとろみを付ける', 'チャーハンにあんをかける']);
CHN('fukahiresoup', 'フカヒレスープ', [N('fukahire', 10, 'boil'), N('garasoup|oystersauce', 2), N('katakuri', 1)], ['water', 'egg', 'negi', 'soy'], ['フカヒレを戻す', 'スープで煮込む', 'とろみを付ける', '器に注ぐ'], { chk: f => f.soup ? 1 : .5 });
CHN('fukahirenikomi', 'フカヒレの姿煮', [N('fukahire', 30, 'boil'), N('oystersauce|soy', 4)], ['garasoup', 'katakuri', 'komatsuna'], ['フカヒレを戻す', 'オイスターソースで煮込む', 'とろみを付ける', '青菜を添えて盛る'], { chk: f => f.soup ? .6 : 1 });
CHN('pekingduck', '北京ダック', [N('duck', 80, 'oven'), N('tianmianjiang', 3)], ['negi', 'kyuri', 'flour', 'honey', 'sugar'], ['鴨肉の皮に水あめ（はちみつ）を塗る', 'オーブンで皮をパリッと焼く', '薄く削ぎ切りにする', '甜麺醤・ねぎ・きゅうりと盛る']);
CHN('unifukahire', 'ウニとフカヒレのあんかけ', [N('uni', 10), N('fukahire', 10, 'boil'), N('katakuri', 1)], ['garasoup', 'oystersauce', 'ramen'], ['フカヒレを煮る', 'とろみを付ける', 'ウニをのせる', '器に盛る']);
CHN('teuchiudon', '手打ちうどん', [N('teuchi', 100, 'boil'), N('water', 150), N('soy|mirin', 4)], ['negi', 'katsuobushi', 'egg'], ['小麦粉と塩水をこねて寝かせる', '「生地を伸ばす」→「麺に切る（太麺）」', '茹でる', 'つゆに入れてねぎをのせる'], { genre: '和食', spec: 'seimen', chk: f => f.soup ? 1 : .5 });
for (const id of ['ramen', 'tsukemen', 'yakisoba', 'hiyashi', 'udon', 'shioyakisoba']) if (RECIPE[id]) RECIPE[id].need[0].i += '|teuchi';
RECIPE.chahan.steps = ['卵を割り、ねぎを刻む', '中華鍋を強火で煙が出るまで熱し、油を入れる', '卵→ご飯の順に入れ、上へスワイプして鍋を振る（パラパラに）', '塩・こしょう・醤油で仕上げる'];
for (const r of RECIPES) RECIPE[r.id] = r;
Object.assign(ING_SPR, { kome: 'rice' });
for (const r of RECIPES) if ((r.id.startsWith('s_') || ['gyoza', 'shumai', 'harumaki', 'xlb', 'mapo', 'ebimayo', 'subuta', 'hoikoro', 'tenshinhan', 'tantanmen', 'ankakesoba', 'fukahiresoup', 'fukahirenikomi', 'pekingduck', 'kaisenankake', 'kurozu', 'kanitama', 'shisenmapo', 'ebigyoza'].includes(r.id)) && SPRITE_MAP['dd_' + r.id]) RECIPE_SPR[r.id] = 'dd_' + r.id;
Object.assign(RECIPE_SPR, { chinjao: 'dd_chinjao', ebichili: 'dd_ebichili', suigyoza: 'dd_gyoza', nikuman: 'dd_xlb2', unifukahire: 'dd_unifukahire', s_futomaki: 'dd_s_tokujo', s_hosomaki: 'dd_s_kanigunkan', s_oshi: 'dd_s_salmon', s_inari: 'dd_s_tamago', maponasu: 'dd_mapo', chukasoup: 'dd_fukahiresoup', jajamen: 'dd_tantanmen', kakuni: 'dd_subuta', happosai: 'dd_ankakesoba', teuchiudon: 'dd_udon' });
Object.assign(ING_SPR, { umeboshi: 'ic_umeboshi', nori: 'ic_nori', shiokonbu: 'ic_konbu', katsuobushi: 'ic_katsuobushi', avocado: 'ic_avocado', ham: 'ic_ham', bacon: 'ic_bacon', tunacan: 'ic_tuna', corn: 'ic_corn', ikura: 'ikura', uni: 'dd_s_uni', });

RECIPE.ramen.chk = f => f.soup ? (f.teuchi && f.ingG.mirin ? .8 : 1) : .4;
