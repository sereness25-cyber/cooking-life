/* ---- スイーツ：洋菓子6品・和菓子6品と、その材料 ---- */
const SWEET_GENRES = ['製菓', '和菓子', '製パン'];   // 「スイーツ」でまとめて見せるジャンル
// 材料（数値は仮）
SEA('almondpow', 'アーモンドプードル', '製菓材料', { buyQty: 100, price: 450, taste: [.5, 0, 0, .1, .3, 0, 4, 6], tsp: 3, col: '#e8d3a8', form: 'coat', sol: 0, main: 1, shops: ['super', 'pastry'] });
D('marron', '栗の甘露煮', '製菓材料', { unit: 'g', buyQty: 150, price: 600, store: 'room', shelf: 60, water: .4, taste: [8, 0, 0, 0, .3, 0, 1, 4], look: 'generic', col: '#e3b44a', ckCol: '#d9a640', prof: 'fruit', dims: [30, 26, 24], shops: ['super', 'pastry'] });
SEA('shiratama', '白玉粉', '和菓子材料', { buyQty: 200, price: 300, taste: [.2, 0, 0, 0, 0, 0, .2, .1], tsp: 3, col: '#fbfaf6', form: 'coat', sol: 0, main: 1, shops: ['super', 'pastry'] });
SEA('warabiko', 'わらび餅粉', '和菓子材料', { buyQty: 150, price: 350, taste: [.1, 0, 0, 0, 0, 0, .1, .2], tsp: 3, col: '#efe9dc', form: 'coat', sol: 0, main: 1, shops: ['super', 'pastry'] });
SEA('anko', 'こしあん', '和菓子材料', { buyQty: 300, price: 400, taste: [14, .05, 0, 0, .2, 0, .5, 2], tsp: 15, spoonName: '大さじ', col: '#5a2a2a', liq: '#5a2a2a', form: 'paste', water: .4, store: 'fridge', shelf: 10, sol: 1, main: 1, shops: ['super', 'pastry'] });
SEA('tsubuan', 'つぶあん', '和菓子材料', { buyQty: 300, price: 400, taste: [13, .05, 0, .05, .3, 0, .5, 2.5], tsp: 15, spoonName: '大さじ', col: '#4a2222', liq: '#4a2222', form: 'paste', water: .4, store: 'fridge', shelf: 10, sol: 1, main: 1, shops: ['super', 'pastry'] });
D('azuki', '小豆', '和菓子材料', { unit: 'g', buyQty: 300, price: 450, store: 'room', shelf: 365, water: .15, taste: [.3, 0, 0, .1, .3, 0, .3, .5], look: 'generic', col: '#7a2a2a', ckCol: '#6a2626', prof: 'veg', kind: 'grain', hard: 2, dims: [60, 50, 10], shops: ['super', 'pastry'] });
SEA('kinako', 'きな粉', '和菓子材料', { buyQty: 100, price: 200, taste: [.8, 0, 0, .1, .3, 0, 1, 6], tsp: 2, col: '#d9b36a', form: 'powder', sol: 0, shops: ['super', 'pastry'] });
SEA('kuromitsu', '黒蜜', '和菓子材料', { buyQty: 150, price: 380, taste: [20, .05, 0, .3, 0, 0, .3, 4], tsp: 7, col: '#2a1608', liq: '#3a1e0a', form: 'liquid', water: .25, shops: ['super', 'pastry'] });
SEA('kanten', '粉寒天', '和菓子材料', { buyQty: 20, price: 250, taste: [0, 0, 0, 0, 0, 0, 0, 0], tsp: 1, col: '#f4f1e8', form: 'powder', sol: 1, shops: ['super', 'pastry'] });
SEASON_ORDER.push('almondpow', 'shiratama', 'warabiko', 'anko', 'tsubuan', 'kinako', 'kuromitsu', 'kanten');

// 白玉粉・わらび餅粉・アーモンドプードルも「粉」として生地になる
const _mixtureFormSW = mixtureForm;
mixtureForm = function (comp, w) {
  const extra = (comp.shiratama || 0) + (comp.warabiko || 0) + (comp.almondpow || 0);
  if (!extra) return _mixtureFormSW(comp, w);
  const flour = (comp.flour || 0) + (comp.katakuri || 0) + (comp.bflour || 0) + extra;
  const liq = (comp.milk || 0) + (comp.water || 0) + (comp.egg || 0) + (comp.cream || 0) + (comp.coconut || 0);
  return flour / w > .25 && liq / w < .42 ? 'paste' : _mixtureFormSW(comp, w);
};
const _mixtureNameSW = mixtureName;
mixtureName = function (m) {
  const c = m.comp, W = m.w;
  if ((c.shiratama || 0) / W > .22) return '白玉生地';
  if ((c.warabiko || 0) / W > .12) return 'わらび餅生地';
  return _mixtureNameSW(m);
};

// 洋菓子
NR('macaron', 'マカロン', '製菓', [N('eggwhite', 30, 'oven'), N('almondpow', 25), N('sugar', 25)], ['cocoa', 'matcha', 'strawberry', 'cream', 'butter', 'vanilla'], ['卵白を泡立ててメレンゲにする', 'アーモンドプードルと砂糖をさっくり混ぜる', '丸く絞って表面を乾かす', '150℃くらいのオーブンで焼き、クリームをはさむ'], { spec: 'pastry' });
NR('choux', 'シュークリーム', '製菓', [N('egg', 40, 'oven'), N('flour', 20), N('butter', 15), N('cream', 30)], ['milk', 'sugar', 'vanilla', 'eggyolk', 'water'], ['水とバターを温め、小麦粉を入れて練る', '卵を少しずつ混ぜてシュー生地にする', '丸く絞って200℃のオーブンでふくらませる', '冷ましてクリームを詰める'], { spec: 'pastry' });
NR('rollcake', 'ロールケーキ', '製菓', [N('egg', 60, 'oven'), N('flour', 25), N('sugar', 25), N('cream', 30)], ['strawberry', 'banana', 'mango', 'orange', 'matcha', 'cocoa', 'vanilla', 'milk', 'butter'], ['卵と砂糖をしっかり泡立てる', '小麦粉をさっくり混ぜ、薄く広げて焼く', '冷まして生クリームを塗る', 'くるっと巻いて切る'], { spec: 'pastry', chk: f => f.airMax > .5 ? 1 : .4 });
NR('muffin', 'マフィン', '製菓', [N('flour', 50, 'oven'), N('egg', 25), N('butter', 20), N('sugar', 20), N('milk', 30)], ['banana', 'chocolate', 'cocoa', 'vanilla', 'strawberry', 'honey'], ['バターと砂糖をすり混ぜる', '卵と牛乳を少しずつ混ぜる', '小麦粉をさっくり混ぜてカップに入れる', '180℃のオーブンで焼く'], { spec: 'pastry' });
NR('fruittart', 'フルーツタルト', '製菓', [N('flour', 30, 'oven'), N('butter', 15), N('cream', 20), N('strawberry|orange|mango|banana', 40)], ['sugar', 'egg', 'eggyolk', 'milk', 'vanilla', 'lemon', 'almondpow'], ['小麦粉・バター・砂糖でタルト生地を作る', '型に敷いてオーブンで焼く', '冷ましてクリームを詰める', '切った果物をきれいに並べる'], { spec: 'pastry' });
NR('montblanc', 'モンブラン', '製菓', [N('marron', 50), N('cream', 30), N('sugar', 8)], ['flour', 'butter', 'egg', 'eggwhite', 'vanilla', 'almondpow'], ['栗をつぶしてなめらかにする', '生クリームを泡立てる', '台にクリームをのせる', '栗のクリームを細く絞ってかける'], { spec: 'pastry' });
// 和菓子
NR('mitarashi', 'みたらし団子', '和菓子', [N('shiratama', 40, 'boil'), N('soy', 4), N('sugar', 8)], ['katakuri', 'mirin', 'water'], ['白玉粉に水を少しずつ入れてこねる', '丸めて、ゆでる（浮いてきたら冷水へ）', '醤油・砂糖・片栗粉でたれを作る', '団子にたれをかける'], { spec: 'pastry' });
NR('dorayaki', 'どら焼き', '和菓子', [N('flour', 35, 'pan'), N('egg', 30), N('sugar', 12), N('anko|tsubuan', 40)], ['honey', 'mirin', 'milk'], ['卵・砂糖・はちみつを混ぜる', '小麦粉を混ぜて生地にする', 'フライパンで丸く焼く', 'あんこをはさむ'], { spec: 'pastry' });
NR('ichigodaifuku', 'いちご大福', '和菓子', [N('shiratama', 35, 'boil'), N('anko|tsubuan', 30), N('strawberry', 15)], ['sugar', 'katakuri', 'water'], ['いちごをあんこで包む', '白玉粉・砂糖・水を混ぜてこねる', 'ゆでて、やわらかいおもちにする', '片栗粉をふって、おもちで包む'], { spec: 'pastry' });
NR('warabimochi', 'わらび餅', '和菓子', [N('warabiko', 30, 'pan|boil'), N('sugar', 10), N('kinako', 5)], ['kuromitsu', 'water'], ['わらび餅粉・砂糖・水を混ぜる', '鍋で混ぜながら、すき通るまで火を通す', '冷やして小さく切る', 'きな粉と黒蜜をかける'], { spec: 'pastry' });
NR('ohagi', 'おはぎ', '和菓子', [N('rice', 80), N('tsubuan|anko', 50)], ['kinako', 'sesame', 'sugar', 'salt'], ['ご飯を半分つぶす', '丸くにぎる', 'つぶあんで包む', '（きな粉やごまをまぶす）'], { spec: 'pastry' });
NR('matchayokan', '抹茶ようかん', '和菓子', [N('anko', 60, 'boil'), N('kanten', 2), N('matcha', 3)], ['sugar', 'water'], ['鍋で水と粉寒天を煮とかす', 'こしあん・抹茶・砂糖を入れて練る', '型に流す', '冷やし固めて切る'], { spec: 'pastry' });
for (const id of ['macaron', 'choux', 'rollcake', 'muffin', 'fruittart', 'montblanc', 'mitarashi', 'dorayaki', 'ichigodaifuku', 'warabimochi', 'ohagi', 'matchayokan']) RECIPE[id] = RECIPES.find(r => r.id === id);
// 似た材料のレシピと区別する（マフィン・ロールケーキが先に選ばれるように）
{
  const ck = RECIPE.cookie.chk; RECIPE.cookie.chk = f => (ck ? ck(f) : 1) * ((f.ingG.milk || 0) >= 15 && (f.ingG.egg || 0) >= 15 ? .85 : 1);
  const sp = RECIPE.sponge.chk; RECIPE.sponge.chk = f => (sp ? sp(f) : 1) * ((f.ingG.cream || 0) >= 20 ? .85 : 1);
}

/* ---- デザート台（設備の拡張で買う）：皿の画面で「絞る」「のせる」「ふる」 ---- */
FACIL_BUY.dessert = { name: 'デザート台', ic: '🍰', price: 35000, eff: '皿の画面で、生クリームなどを指で「絞る」・果物を「のせる」・粉砂糖などを「ふる」飾りつけができます（見た目の点が上がります）' };
const DZ_PIPE = ['cream', 'chocolate', 'anko', 'tsubuan', 'kuromitsu', 'honey'];
const DZ_DUST = [['sugar', '粉砂糖', '#fbfaf6'], ['cocoa', 'ココア', '#5a3220'], ['matcha', '抹茶', '#6a9a3a'], ['kinako', 'きな粉', '#d9b36a']];
const dzOn = () => facHas('dessert');
const dzTops = () => Object.values(ING).filter(I => (I.prof === 'fruit' || I.id === 'marron') && invAmt(I.id) > 0);
// 見た目の点：絞った +1・のせた +1・ふった +0.5（sim.js evaluateDish から呼ぶ）
function dessertLook(L) { const d = L && L.deco; if (!d) return 0; return (d.pipe ? 1 : 0) + (d.top ? 1 : 0) + (d.dust ? .5 : 0); }
const _sauceSourcesDZ = sauceSources;
sauceSources = function () {
  if (UI.plateMode !== 'pipe') return _sauceSourcesDZ();
  return DZ_PIPE.filter(id => ING[id] && invAmt(id) > 0).map(id => ({ id: 'inv:' + id, name: `${ING[id].name}（在庫${Math.round(invAmt(id))}g）`, inv: id }));
};
const _startSauceDZ = startSauce;
startSauce = function (pt) {
  if (UI.plateMode !== 'pipe') return _startSauceDZ(pt);
  const keep = UI.sauceSrc; UI.sauceSrc = UI.pipeSrc;
  if (!sauceSources().length) { toast('絞るもの（生クリーム・チョコ・あんこなど）がありません'); pt.kind = 'none'; UI.sauceSrc = keep; return; }
  _startSauceDZ(pt); UI.pipeSrc = UI.sauceSrc; UI.sauceSrc = keep;
  if (pt.stroke) { pt.stroke.w = 3.5; pt.stroke.pipe = 1; }
};
const _endSauceDZ = endSauce;
endSauce = function (pt) {
  const s = pt.stroke; _endSauceDZ(pt);
  if (!s || !s.pipe || s.pts.length < 2 || !K().plate.sauces.includes(s)) return;
  // 絞った線に、ぽってりした粒（しぼり）を並べる
  const L = K().plate; const col = '#' + s.c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); let acc = 0;
  for (let i = 1; i < s.pts.length; i++) { const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i]; acc += Math.hypot(x1 - x0, y1 - y0); if (acc >= 6) { acc = 0; L.specks.push({ x: x1, y: y1, r: 3.4, c: col }, { x: x1 - .9, y: y1 - 1, r: 1.1, c: '#fff6ea' }); } }
  L.deco = Object.assign(L.deco || {}, { pipe: 1 }); logStep('デザート台で絞る');
};
function dzTopSheet() {
  const L = dzTops();
  openSheet('dztop', 'のせる（デザート台）', body => {
    body.innerHTML = `<p class="muted" style="margin:0 0 8px">皿の料理の上に、果物などを1つのせます。</p>${L.length ? `<div class="sh3-recs">${L.map(I => `<button class="sh3-rec" data-dt="${I.id}"><b>${esc(I.name)}</b><small>在庫 ${Math.round(invAmt(I.id))}${I.unit}</small></button>`).join('')}</div>` : '<p class="muted">のせられる果物がありません（いちご・バナナ・栗の甘露煮など）</p>'}`;
    body.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => {
      const id = b.dataset.dt, I = ING[id]; closeModal();
      const n0 = K().plate.pieces.length; const st = UI.station; UI.station = 'plate'; takeIng(id, I.unit === 'g' ? 15 : 1); UI.station = st;
      const R = mulberry((Math.random() * 1e9) | 0); for (const p of K().plate.pieces.slice(n0)) { p.x = (R() - .5) * 50; p.y = (R() - .5) * 50; }
      if (K().plate.pieces.length > n0) { const Lp = K().plate; Lp.deco = Object.assign(Lp.deco || {}, { top: (Lp.deco && Lp.deco.top || 0) + 1 }); toast(`${I.name}をのせた`); }
      updateKitchen();
    });
  }, { icon: '🍓' });
}
function dzDust(id, col) {
  const L = K().plate; if (!L.pieces.length && L.pool.w < 1) return toast('皿が空です');
  if (invAmt(id) < .5) return toast(`${ING[id].name}がありません`);
  addSeasoning(id, 1, 'plate');
  const R = mulberry((Math.random() * 1e9) | 0); for (let i = 0; i < 90; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 60; L.specks.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: .5 + R() * .5, c: col }); }
  L.deco = Object.assign(L.deco || {}, { dust: 1 }); logStep(`デザート台で${ING[id].name}をふる`); toast(`${id === 'sugar' ? '粉砂糖' : ING[id].name}をふった`);
}
function dzDustSheet() {
  openSheet('dzdust', 'ふる（デザート台）', body => {
    body.innerHTML = `<p class="muted" style="margin:0 0 8px">皿の上に、茶こしで粉をふります（1g）。</p><div class="sh3-recs">${DZ_DUST.map(([id, nm]) => `<button class="sh3-rec ${invAmt(id) >= .5 ? '' : 'ng'}" data-dd="${id}"><b>${nm}</b><small>${invAmt(id) >= .5 ? '在庫 ' + Math.round(invAmt(id)) + 'g' : '在庫なし'}</small></button>`).join('')}</div>`;
    body.querySelectorAll('[data-dd]').forEach(b => b.onclick = () => { const d = DZ_DUST.find(x => x[0] === b.dataset.dd); closeModal(); dzDust(d[0], d[2]); updateKitchen(); });
  }, { icon: '🧂' });
}
KB_MODE.pm_pipe = '絞る';
const _updateActionsDZ = updateActions;
updateActions = function () {
  const r = _updateActionsDZ.apply(this, arguments);
  if (UI.station !== 'plate' || !dzOn()) { if (UI.plateMode === 'pipe' && UI.station === 'plate') UI.plateMode = 'move'; return r; }
  const el = $('#kAct'); if (!el) return r;
  const mk = (a, t, on) => { const b = document.createElement('button'); b.className = 'btn sm' + (on ? ' on' : ''); b.dataset.a = a; b.textContent = t; b.onclick = () => doAction(a); return b; };
  const seg = el.querySelector('.kb-seg'); if (seg && !seg.querySelector('[data-a=pm_pipe]')) seg.appendChild(mk('pm_pipe', '絞る', UI.plateMode === 'pipe'));
  const rows = [...el.querySelectorAll('.kb-row')];
  const row = document.createElement('div'); row.className = 'kb-row';
  row.innerHTML = '<span class="kb-lab">飾る</span>'; const sc = document.createElement('div'); sc.className = 'kb-sc';
  sc.append(mk('dz_top', '🍓 のせる'), mk('dz_dust', '粉をふる'));
  if (UI.plateMode === 'pipe') { const srcs = sauceSources(); const cur = srcs.find(s => s.id === UI.pipeSrc) || srcs[0]; sc.append(mk('dz_src', cur ? '絞る：' + ING[cur.inv].name + (srcs.length > 1 ? '（切りかえ）' : '') : '絞るものがありません')); }
  row.appendChild(sc); (rows[0] ? rows[0].after(row) : el.appendChild(row));
  return r;
};
const _specialActionDZ = specialAction;
specialAction = function (a) {
  if (a === 'dz_top') { dzTopSheet(); return true; }
  if (a === 'dz_dust') { dzDustSheet(); return true; }
  if (a === 'dz_src') { const s = sauceSources(); if (s.length) { const i = s.findIndex(x => x.id === UI.pipeSrc); UI.pipeSrc = s[(i + 1) % s.length].id; } return true; }
  return _specialActionDZ(a);
};
// クレープとパンケーキ：生地のうすさで分ける（牛乳が小麦粉の1.3倍以上ならクレープのうすい生地）
RECIPE.crepe.chk = f => (f.ingG.milk || 0) >= (f.ingG.flour || 0) * 1.3 ? 1 : .8;
RECIPE.pancake.chk = f => (f.ingG.milk || 0) < (f.ingG.flour || 0) * 1.3 ? 1 : .8;

// ユーザーの絵（sprites_extra.js の us_ 料理・ui_ 食材、facil_assets.js の dessert）
const SW_KEYS = [...['macaron', 'choux', 'rollcake', 'muffin', 'fruittart', 'montblanc', 'mitarashi', 'dorayaki', 'ichigodaifuku', 'warabimochi', 'ohagi', 'matchayokan'].map(k => 'us_' + k), ...['almondpow', 'marron', 'shiratama', 'warabiko', 'anko', 'tsubuan', 'azuki', 'kinako', 'kuromitsu', 'kanten'].map(k => 'ui_' + k)];
for (const k of SW_KEYS) if (!SPRITE_MAP[k]) SPRITE_MAP[k] = [0, 0, 1, 1];
const _sprCanvasSW = sprCanvas;
sprCanvas = function (key) { if (SW_KEYS.includes(key) && !SPR.extra[key]) return null; return _sprCanvasSW.apply(this, arguments); };
for (const k of SW_KEYS) { const id = k.slice(3); if (k.startsWith('us_')) RECIPE_SPR[id] = k; else ING_SPR[id] = k; }
Object.assign(FA_IC, { dessert: 'dessert' });
