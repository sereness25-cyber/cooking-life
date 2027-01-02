/* =========================================================
   COOKING LIFE — 店のレベル（数値は仮）
   ・お客さんに料理を出す・売れると店の経験値がたまる（1品 +10、売上100円ごとに +1。スタッフの店・市場は売上の分だけ）
   ・レベルが上がるとレシピ（1レベル最大5品）と食材が解放される（表は shoplv_data.js）
   ・まだ解放されていないレシピは図鑑で鍵つき、ガイドで作れない。食材は店で買えない
   ========================================================= */
function slState() { if (!S.shopLv) S.shopLv = { xp: 0 }; return S.shopLv; }
const slNeed = L => 100 + 40 * (L - 1);   // L → L+1 に必要な経験値
function slInfo(xp) { if (xp == null) xp = slState().xp; let L = 1, x = xp; while (L < SHOPLV.max && x >= slNeed(L)) { x -= slNeed(L); L++; } return { lv: L, cur: Math.floor(x), need: L < SHOPLV.max ? slNeed(L) : 0 }; }
const shopLv = () => slInfo().lv;
const recipeLv = id => SHOPLV.recipe[id] || 1;
const ingLv = id => SHOPLV.ing[id] || 1;
const recipeOpen = id => recipeLv(id) <= shopLv();
const ingOpen = id => ingLv(id) <= shopLv();
function slText() { const i = slInfo(); return i.need ? `店のレベル Lv${i.lv}（次まで ${i.cur}/${i.need}）` : `店のレベル Lv${i.lv}（最高）`; }
function shopXP(n) {
  n = Math.round(n); if (!S || !(n > 0)) return;
  const b = shopLv(); slState().xp += n; const a = shopLv();
  if (a > b) slLevelUp(b, a);
}
function slLevelUp(b, a) {
  const rs = RECIPES.filter(r => { const L = recipeLv(r.id); return L > b && L <= a; });
  const is = Object.values(ING).filter(I => { const L = ingLv(I.id); return L > b && L <= a && !I.free; });
  const show = () => {
    const m = modal(`<div class="eyebrow">店のレベルが上がりました</div><h3 style="margin:2px 0 8px">Lv${a} になりました</h3>
      ${rs.length ? `<p style="margin:6px 0"><b>新しく作れるレシピ</b><br>${rs.map(r => esc(r.name)).join('・')}</p>` : ''}
      ${is.length ? `<p style="margin:6px 0"><b>店で買えるようになった食材</b><br>${is.slice(0, 30).map(I => esc(I.name)).join('・')}${is.length > 30 ? ` ほか${is.length - 30}種類` : ''}</p>` : ''}
      <div class="row"><button class="btn pri" data-x="ok">OK</button></div>`);
    m.querySelector('[data-x=ok]').onclick = closeModal;
  };
  // ほかのポップアップ（審査の結果など）が出ているときは、閉じてから出す
  const wait = () => { if (document.querySelector('#modal .box')) return setTimeout(wait, 700); show(); };
  setTimeout(wait, 400);
  toast(`店のレベルが Lv${a} に上がりました`, 3500);
}
// ---- 経験値：お客さんに出す・売る ----
{
  const wrap = (name, per) => { if (typeof window[name] !== 'function') return; const f = window[name]; window[name] = function () { const m0 = S.money; const r = f.apply(this, arguments); const d = S.money - m0; if (d > 0) shopXP(per + d / 100); return r; }; };
  wrap('serveTo', 10); wrap('btSellOne', 10); wrap('btDeliver', 10); wrap('caseSell', 10);
  wrap('simStoreHour', 0); wrap('sellOne', 0);
}
if (typeof contestJudge === 'function') { const _cjSL = contestJudge; contestJudge = function () { const m0 = S.money; const r = _cjSL.apply(this, arguments); const d = S.money - m0; if (d > 0) shopXP(d / 100); return r; }; }
// ---- レシピがない料理は作れない：まだ解放されていないレシピには当てはめない（創作料理などになる） ----
let SL_ALL = false;
function slSkip(id) { return !SL_ALL && !(typeof c1On === 'function' && c1On()) && !recipeOpen(id); }
{
  const _mrSL = matchRecipe;
  matchRecipe = function (f) {
    SL_ALL = true; let all; try { all = _mrSL.apply(this, arguments); } finally { SL_ALL = false; }
    const res = _mrSL.apply(this, arguments);
    UI.slHit = all && all.r && all.s >= .85 && !recipeOpen(all.r.id) && !(typeof c1On === 'function' && c1On()) ? all.r.id : null;
    return res;
  };
  const _edSL = evaluateDish;
  evaluateDish = function () {
    UI.slHit = null; const ev = _edSL.apply(this, arguments);
    if (ev && UI.slHit && ev.match !== UI.slHit) { ev.slLocked = UI.slHit; const r = RECIPE[UI.slHit]; if (Array.isArray(ev.notes)) ev.notes.push(`「${r.name}」のレシピはまだないので、この料理にはなりません（店のレベル Lv${recipeLv(r.id)} で解放）`); }
    return ev;
  };
}
// 完成したとき、レシピがなくて別の料理になったら知らせる
if (typeof completeAt === 'function') { const _caSL = completeAt; completeAt = function () { const r = _caSL.apply(this, arguments); const L = K().plate; try { const ev = L && L.pieces.length ? evaluateDish(L.pieces, L.pool, L) : null; if (ev && ev.slLocked) toast(`「${RECIPE[ev.slLocked].name}」のレシピはまだありません。店のレベル Lv${recipeLv(ev.slLocked)} で作れるようになります`, 4500); } catch (e) { } return r; }; }
// ---- 食材：解放されていないものは店で買えない ----
{ const _iaSL = ingAvail; ingAvail = function (id) { return ingOpen(id) && _iaSL(id); }; }
// ---- 今ある食材で作れる料理：解放されたレシピだけ ----
if (typeof ccList === 'function') { const _ccSL = ccList; ccList = function () { const L = _ccSL.apply(this, arguments); if (L && L.now) { L.now = L.now.filter(x => recipeOpen(x.r.id)); L.one = L.one.filter(x => recipeOpen(x.r.id)); } return L; }; }
// ---- ガイド：解放されていないレシピは選べない（どこから選んでも） ----
{
  const chk = () => { const g = S && S.guide; if (typeof c1On === 'function' && c1On()) return; if (g && g.type === 'builtin' && g.id && RECIPE[g.id] && !recipeOpen(g.id)) { toast(`「${RECIPE[g.id].name}」は店のレベル Lv${recipeLv(g.id)} で作れるようになります`, 3500); S.guide = null; } };
  const _ukSL = updateKitchen; updateKitchen = function () { chk(); return _ukSL.apply(this, arguments); };
}
// ---- 店の画面：レベルと、まだ買えない食材 ----
{
  const _rsSL = renderShop;
  renderShop = function (el) {
    const r = _rsSL.apply(this, arguments);
    const h = el.querySelector('h2'); if (h && !el.querySelector('.sl-bar')) h.insertAdjacentHTML('afterend', `<div class="sl-bar">${slText()}</div>`);
    const body = el.querySelector('#shopBody');
    if (body && !UI.catalog) {
      const lv = shopLv();
      const lk = Object.values(ING).filter(I => I.shops && I.shops.includes(UI.shop) && !I.free && ingLv(I.id) > lv).sort((a, b) => ingLv(a.id) - ingLv(b.id));
      if (lk.length) body.insertAdjacentHTML('beforeend', `<div class="sl-lock"><b>🔒 まだ買えない食材</b>（店のレベルが上がると買えます）<div>${lk.slice(0, 40).map(I => `<span>${esc(I.name)} <small>Lv${ingLv(I.id)}</small></span>`).join('')}${lk.length > 40 ? `<span>ほか${lk.length - 40}種類</span>` : ''}</div></div>`);
    }
    return r;
  };
}
// ---- レシピ図鑑：鍵つきで見せる ----
{
  const _rrSL = renderRecipes;
  renderRecipes = function (el) {
    const r = _rrSL.apply(this, arguments);
    const h = el.querySelector('h2'); if (h && !el.querySelector('.sl-bar')) h.insertAdjacentHTML('afterend', `<div class="sl-bar">${slText()}</div>`);
    el.querySelectorAll('[data-bg]').forEach(b => { const id = b.dataset.bg; if (recipeOpen(id)) return; b.disabled = true; b.textContent = `🔒 Lv${recipeLv(id)}で解放`; const c = b.closest('.card'); if (c) c.classList.add('sl-locked'); });
    return r;
  };
}
{ const st = document.createElement('style'); st.textContent = '.sl-bar{margin:6px 0 2px;font-size:13px;color:var(--gold,#f2c063)}.sl-lock{margin-top:14px;padding:10px;border:1px dashed rgba(242,192,99,.4);border-radius:10px;font-size:12px;opacity:.85}.sl-lock div{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.sl-lock span{padding:2px 8px;border-radius:8px;background:rgba(255,255,255,.06)}.sl-lock small{opacity:.7}.card.sl-locked{opacity:.55}'; document.head.appendChild(st); }
// ---- レシピを選ばないと作れない：キッチンで食材を出すのは、解放されたレシピ（またはマイレシピ）を選んでいるときだけ ----
function slCanCook() {
  if (typeof c1On === 'function' && c1On()) return true;   // C-1グランプリは、いままでどおり
  const g = S.guide;
  if (g && g.type === 'mine') return true;
  if (g && g.type === 'builtin' && RECIPE[g.id] && recipeOpen(g.id)) return true;
  if (S.tut && S.tut.on) { S.guide = { type: 'builtin', id: 'medamayaki' }; UI.guideOpen = false; return true; }   // 案内の間は目玉焼き
  return false;
}
function slNeedRecipe() {
  const m = modal(`<div class="eyebrow">キッチン</div><h3 style="margin:2px 0 8px">先にレシピを選ぼう</h3>
    <p style="line-height:1.7;margin:6px 0">料理は、レシピを選んでから作ります。レシピを選ぶと、食材を出せるようになります。レシピは店のレベルが上がると増えます。</p>
    <div class="row"><button class="btn pri" data-x="go">レシピを選ぶ</button><button class="btn" data-x="no">やめる</button></div>`);
  m.querySelector('[data-x=go]').onclick = () => { closeModal(); if (typeof closeSheet === 'function') try { closeSheet(); } catch (e) { } UI.rtab = 'book'; go('recipes'); };
  m.querySelector('[data-x=no]').onclick = closeModal;
}
{
  const _tiSL = takeIng; takeIng = function () { if (!slCanCook()) { slNeedRecipe(); return; } return _tiSL.apply(this, arguments); };
  const _tlSL = takeLot; takeLot = function (uid) { const x = S.inv.find(l => l.uid === uid); if (x && !x.dish && !slCanCook()) { slNeedRecipe(); return; } return _tlSL.apply(this, arguments); };
}
