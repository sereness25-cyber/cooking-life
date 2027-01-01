/* =========================================================
   COOKING LIFE — ご飯のたき方の案内 ＋ 炊き込みご飯（数値は仮）
   ・米を出すと、まな板・ボウル・鍋の「今の様子」に「ご飯：①〜」の手順が出る
   ・鍋：米と一緒に具（鶏肉・きのこ・にんじんなど）や醤油・みりんを入れて炊くと、炊き込みご飯になる
     （炊けたとき、煮汁の味がご飯にしみこむ。ご飯に takikomi のしるし）
   ・炊飯器：ボウルに米と具・調味料を入れて「炊飯器へ」→ 具も一緒に炊く
   ========================================================= */
// ---------- レシピ ----------
NR('takikomi', '炊き込みご飯', '和食', [N('rice', 150), N('chicken|c_momo|c_mune|aburaage', 25, 'boil'), N('carrot|shiitake|shimeji|maitake|enoki|eringi', 20, 'boil'), N('soy', 5)], ['mirin', 'konbu', 'salt', 'katsuobushi', 'ginger'],
  ['米を研ぐ', '鍋（または炊飯器）に米と水、醤油・みりんを入れる', '小さく切った鶏肉・にんじん・きのこをのせる', 'フタをして炊く']);
NR('kinokogohan', 'きのこご飯', '和食', [N('rice', 150), N('shimeji|maitake|shiitake|enoki|eringi', 40, 'boil'), N('soy', 5)], ['aburaage', 'mirin', 'konbu', 'salt'],
  ['米を研ぐ', '鍋（または炊飯器）に米と水、醤油を入れる', 'ほぐしたきのこをのせる', 'フタをして炊く']);
NR('cornrice', 'とうもろこしご飯', '和食', [N('rice', 150), N('toumorokoshi|corn', 40, 'boil'), N('salt', 1)], ['butter', 'soy', 'konbu'],
  ['米を研ぐ', '鍋（または炊飯器）に米と水、塩を入れる', 'とうもろこしの実をのせる', 'フタをして炊く']);
for (const r of RECIPES) RECIPE[r.id] = r;
{ const tk = f => f.takikomi ? 1 : .35; for (const id of ['takikomi', 'kinokogohan', 'cornrice', 'taimeshi']) if (RECIPE[id]) RECIPE[id].chk = tk; }
// 炊き込みご飯のしるし（評価で使う）
const _featuresTK = features;
features = function (pieces) { const f = _featuresTK.apply(this, arguments); f.takikomi = pieces.some(p => p.ing === 'rice' && p.takikomi); return f; };
const _pieceNameTK = pieceName;
pieceName = function (p) { return p && p.ing === 'rice' && p.takikomi ? '炊き込みご飯' : _pieceNameTK.apply(this, arguments); };

// ---------- 鍋：炊けたとき、具や調味料があれば炊き込みご飯に ----------
const TK_NOT = ['water'];
const _riceStepTK = riceStep;
riceStep = function (dt) {
  const Q = K().pot; const before = new Set(Q.pieces.filter(p => p.ing === 'kome').map(p => p.id));
  if (before.size) { const M = Q.tkMax = Q.tkMax || {}; for (const k in Q.pool.comp) if (!TK_NOT.includes(k)) M[k] = Math.max(M[k] || 0, Q.pool.comp[k]); }   // 米が吸った煮汁の味（吸った分だけ煮汁から減るので、いちばん多かった量を覚えておく）
  _riceStepTK.apply(this, arguments);
  const done = Q.pieces.filter(p => before.has(p.id) && p.ing === 'rice'); if (!done.length) return;
  const gu = Q.pieces.filter(p => p.ing !== 'rice' && p.ing !== 'kome' && p.form !== 'liquid');
  const M = Q.tkMax || {}; Q.tkMax = null;
  const sea = Object.keys(M).filter(k => M[k] > .05);
  if (!gu.length && !sea.length) return;
  const tot = done.reduce((a, p) => a + p.w, 0) || 1;
  for (const p of done) {
    const sh = p.w / tot;
    for (const k of sea) { const g = M[k] * .75 * sh; p.comp[k] = (p.comp[k] || 0) + g; p.w += g; }
    p.takikomi = 1; p.hist.boil = Math.max(p.hist.boil || 0, 60);
  }
  for (const k of sea) if (Q.pool.comp[k]) { Q.pool.w = Math.max(0, Q.pool.w - Q.pool.comp[k]); delete Q.pool.comp[k]; }
  toast('炊き込みご飯が炊けました！ 具と味がご飯にしみこんでいます', 4000);
};

// ---------- 炊飯器：ボウルの具・調味料も一緒に炊く ----------
const _rcPutSheetTK = rcPutSheet;
rcPutSheet = function (st) {
  const X = K()[st]; const gu = st === 'bowl' ? X.pieces.filter(p => p.ing !== 'kome' && p.form !== 'liquid') : [];
  const sea = st === 'bowl' && X.pool ? Object.keys(X.pool.comp).filter(k => k !== 'water' && X.pool.comp[k] > .05) : [];
  const R = rcState(); const wasOn = R.on;
  _rcPutSheetTK.apply(this, arguments);
  const b = document.querySelector('#modal .box'); if (!b || !(gu.length || sea.length)) return;
  const p = b.querySelector('p'); if (p) p.insertAdjacentHTML('beforeend', `<br><b style="color:#ffd27a">具（${gu.slice(0, 3).map(pieceName).join('・')}${sea.length ? (gu.length ? '・' : '') + sea.slice(0, 3).map(k => (ING[k] || {}).name || k).join('・') : ''}）も一緒に入れて、炊き込みご飯にします。</b>`);
  const ok = b.querySelector('[data-x=ok]'); if (!ok) return; const go0 = ok.onclick;
  ok.onclick = () => {
    const comp = {}; for (const k of sea) comp[k] = X.pool.comp[k];
    go0();
    if (!R.on || wasOn) return;
    R.mix = { ps: gu.map(q => JSON.parse(JSON.stringify(q))), comp };
    for (const q of gu) { const i = X.pieces.indexOf(q); if (i >= 0) X.pieces.splice(i, 1); UI.sel.delete(q.id); }
    X.pool = newPool(); logStep('具と調味料も炊飯器に入れる'); updateKitchen();
  };
};
const _rcTickTK = rcTick;
rcTick = function (dt) { const R = rcState(); const was = R.on; const t0 = toast; if (R.mix) toast = () => {}; try { _rcTickTK.apply(this, arguments); } finally { toast = t0; } if (was && R.done && R.mix) { R.mixW = R.w; toast('炊き込みご飯が炊けました！「炊飯器から盛る」で取り出せます', 4000); } };
const _rcTakeSheetTK = rcTakeSheet;
rcTakeSheet = function (st) {
  const R = rcState(); _rcTakeSheetTK.apply(this, arguments);
  if (!R.mix) return; const b = document.querySelector('#modal .box'); if (!b) return;
  const h = b.querySelector('h3'); if (h) h.textContent = '炊飯器から盛る（炊き込みご飯）';
  const ok = b.querySelector('[data-x=ok]'); if (!ok) return; const go0 = ok.onclick; const r = b.querySelector('#rcg');
  ok.onclick = () => {
    const X = K()[st]; const n0 = X.pieces.length; const w0 = R.w, g = Math.min(R.w, +r.value); const fr = g / Math.max(1, R.mixW || w0); const mix = R.mix;
    go0();
    for (const p of X.pieces.slice(n0)) if (p.ing === 'rice') { const sh = p.w / Math.max(1, g); for (const k in mix.comp) { const a = mix.comp[k] * fr * sh; p.comp[k] = (p.comp[k] || 0) + a; p.w += a; } p.takikomi = 1; p.hist.boil = 60; }
    for (const q of mix.ps) {
      const c = clonePiece(q); const s = fr; c.w = q.w * s; for (const k in c.comp) c.comp[k] = q.comp[k] * s; if (c.n) c.n = Math.max(1, Math.round(q.n * s));
      if (!c.pile && c.dims) { const k3 = Math.cbrt(Math.max(.05, s)); c.dims = c.dims.map(v => v * k3); }
      Object.assign(c, { core: 72, mxB: 72, mxT: 72, maxCore: Math.max(q.maxCore || 0, 95), moist: 1 }); c.hist = Object.assign({}, q.hist, { boil: 60 });
      addPieceTo(st, c);
    }
    if (!R.done) { R.mix = null; R.mixW = 0; }
    updateKitchen();
  };
};

// ---------- ご飯のたき方の案内（今の様子） ----------
const tkBar = v => { const n = Math.min(5, Math.floor(clamp(v, 0, 1) * 5 + 1e-9)); return '■'.repeat(n) + '□'.repeat(5 - n); };
function riceGuide(st) {
  const X = K()[st]; if (!X || !X.pieces) return null; const ks = X.pieces.filter(p => p.ing === 'kome'); if (!ks.length) return null;
  const dry = ks.reduce((a, p) => a + (p.dry || p.w), 0), rin = Math.min(...ks.map(p => p.rinsed || 0));
  if (st === 'board') return ['ご飯：①米をボウルに移そう', '米をタップして「移す」→「ボウル」。ボウルで研ぐと、おいしく炊けるよ'];
  if (st === 'bowl') {
    const gu = X.pieces.some(p => p.ing !== 'kome' && p.form !== 'liquid');
    if (rin >= 2.5) return ['ご飯：④炊こう（よく研げました）', gu ? '具も一緒に「炊飯器へ」で、炊き込みご飯になるよ' : '「炊飯器へ」を押すとかんたん。鍋で炊くなら、米をタップして「移す」→「鍋」（具や醤油を入れると炊き込みご飯）'];
    const wat = X.pool && X.pool.water > 1 && Object.keys(X.pool.comp).every(k => k === 'water');
    if (!wat) return ['ご飯：②研ぐための水を入れよう', '下の「調味料」タブから水を入れよう'];
    return [`ご飯：③米を研ごう ${tkBar(rin / 3)}`, 'ボウルの中を、指でぐるぐる円を描くようになぞろう'];
  }
  if (st === 'pot') {
    const Q = X; const need = Math.round(dry * 1.35), have = Q.pool.water + ks.reduce((a, p) => a + (p.absorb || 0), 0);
    const cooking = ks.some(p => (p.absorb || 0) > 1);
    if (!cooking && have < dry * 1.2) return [`ご飯：⑤水を入れよう（今 ${Math.round(have)}ml／目安 ${need}ml）`, `米 ${Math.round(dry)}g には、水 ${need}ml くらい。「調味料」タブから入れよう。具や醤油を入れると炊き込みご飯になるよ`];
    if (!Q.lid || !Q.heat) return ['ご飯：⑥フタをして火をつけよう', `${Q.lid ? '' : '「フタをする」を押して、'}下の「火力」を中火（5〜6）にしよう。フタをしないと、芯が残りやすいよ`];
    const pr = Math.min(...ks.map(p => Math.min(1, (p.cookR || 0))));
    return [`ご飯：炊いています ${tkBar(pr)}`, 'フタをしたまま待とう。水がなくなると炊きあがるよ'];
  }
  return null;
}
const _stgStatusTK = stgStatus;
stgStatus = function (st) {
  const g = riceGuide(st); if (g) return [g[0], g[1], null];
  const r = _stgStatusTK.apply(this, arguments);
  if (st === 'pot' && r) { const rd = K().pot.pieces.find(p => p.ing === 'rice' && p.murashiDone && p.absorb > 0); if (rd) return [`${pieceName(rd)}：蒸らせました（つやつや）`, '「量って盛る」で茶碗に盛るか、「完成！」を押そう', null]; }
  if (st === 'pot' && r) { const rc = K().pot.pieces.find(p => p.ing === 'rice' && p.cooked && !p.murashiDone && p.absorb > 0); if (rc) return [`${pieceName(rc)}が炊けた！`, '火を止めて、フタをしたまま5分おく（蒸らす）と、つやつやになるよ。「量って盛る」で茶碗へ', `${pieceName(rc)}が炊けた！ 火を止めて蒸らそう`]; }
  return r;
};
const _bowlStatusTK = bowlStatus;
bowlStatus = function () { const g = riceGuide('bowl'); return g || _bowlStatusTK.apply(this, arguments); };
