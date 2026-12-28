/* =========================================================
   COOKING LIFE — 便利な機能
   ① 今ある食材で作れる料理：冷蔵庫・食材棚にあるものだけで作れる料理と、あと1品で作れる料理の一覧
      （傷みそうな食材を使う料理を上に。押すとレシピガイドで作り始める／足りない1品はショップのカートへ）
   ② キッチンの「元に戻す」：切る・移す・入れる・捨てるなど、直前の操作を取り消す（5回まで）
   ========================================================= */

/* ---------- ① 今ある食材で作れる料理 ---------- */
const ccUnitG = (I, n) => I.unit === 'g' || I.unit === 'ml' ? n : n * (I.unitW || 1);
/** 使える量（g）。傷んだ食材（鮮度25未満）と料理の作り置きは数えない */
function ccHave(id) { const I = ING[id]; if (!I) return 0; return ccUnitG(I, S.inv.filter(l => l.id === id && !l.dish && l.fresh >= 25).reduce((a, l) => a + l.amt, 0)); }
function ccSoonIds() { const s = new Set(); for (const l of S.inv) if (!l.dish && l.fresh >= 25 && l.loc !== 'freezer' && typeof iv3Days === 'function' && iv3Days(l) <= 2) s.add(l.id); return s; }
/** 料理ごとに、足りない材料を調べる。{ r, miss:[名前], missIds:[[候補id]], soon:[使う傷みそうな食材の名前] } */
function ccCheck(r, soonSet) {
  const miss = [], missIds = [], soon = []; let real = 0;
  for (const n of r.need || []) {
    const ids = n.i.split('|').filter(i => ING[i]); if (!ids.length) continue;
    if (ids.some(i => ING[i].free)) continue;
    const g = (n.g || 1) * .999; const ok = ids.filter(i => ccHave(i) >= g);
    if (ok.length) { real++; const sn = ok.find(i => soonSet.has(i)); if (sn) soon.push(ING[sn].name); }
    else { miss.push(ids.map(i => ING[i].name).join('か')); missIds.push(ids); }
  }
  return { r, miss, missIds, soon, real };
}
function ccList() {
  const soonSet = ccSoonIds(); const all = RECIPES.map(r => ccCheck(r, soonSet)).filter(x => x.real > 0 && x.miss.length <= 1);
  const known = r => S.discovered[r.id] != null;
  all.sort((a, b) => a.miss.length - b.miss.length || b.soon.length - a.soon.length || (known(b.r) ? 1 : 0) - (known(a.r) ? 1 : 0) || (S.discovered[b.r.id] || 0) - (S.discovered[a.r.id] || 0));
  return { now: all.filter(x => !x.miss.length), one: all.filter(x => x.miss.length === 1) };
}
function ccRow(x) {
  const r = x.r, lk = S.discovered[r.id] == null; const k = RECIPE_SPR[r.id]; const cv = !lk && k && typeof sprCanvas === 'function' ? sprCanvas(k) : null;
  const nm = lk ? '？？？（まだ作っていない料理）' : r.name;
  const sub = [lk ? `ヒント：${r.need.slice(0, 2).map(n => n.i.split('|').map(i => ING[i] ? ING[i].name : i).join('/')).join('＋')}` : `${r.genre}${S.discovered[r.id] ? `・最高 ${S.discovered[r.id]}点` : ''}`];
  if (x.soon.length) sub.push(`<b class="cc-soon">傷みそうな${x.soon.slice(0, 2).join('・')}を使う</b>`);
  if (x.miss.length) sub.push(`<b class="cc-miss">足りない：${esc(x.miss[0])}</b>`);
  return `<div class="item cc-it"><div class="cc-im" data-cci="${r.id}">${cv ? '' : '🍽'}</div><div class="grow"><div class="t">${esc(nm)}</div><div class="s">${sub.join('・')}</div></div>
    <div class="cc-bs">${x.miss.length ? `<button class="btn sm" data-ccb="${r.id}">買う</button>` : ''}<button class="btn sm ${x.miss.length ? '' : 'pri'}" data-ccg="${r.id}">ガイドで作る</button></div></div>`;
}
function canCookSheet() {
  openSheet('cancook', '今ある食材で作れる料理', body => {
    const L = ccList(); const f = UI.ccF || 'all';
    const flt = a => f === 'soon' ? a.filter(x => x.soon.length) : a;
    const now = flt(L.now), one = flt(L.one);
    body.innerHTML = `<div class="row cc-f"><button class="btn sm ${f === 'all' ? 'on' : ''}" data-ccf="all">すべて</button><button class="btn sm ${f === 'soon' ? 'on' : ''}" data-ccf="soon">傷みそうな食材を使う</button></div>
      <h4 class="cc-h">今すぐ作れる（${now.length}品）</h4>${now.length ? `<div class="list">${now.slice(0, 40).map(ccRow).join('')}</div>` : '<p class="muted">今ある食材だけで作れる料理はありません。下の「あと1品」を見てみよう。</p>'}
      <h4 class="cc-h">あと1品で作れる（${one.length}品）</h4>${one.length ? `<div class="list">${one.slice(0, 40).map(ccRow).join('')}</div>` : '<p class="muted">ありません</p>'}`;
    body.querySelectorAll('[data-ccf]').forEach(b => b.onclick = () => { UI.ccF = b.dataset.ccf; canCookSheet(); });
    body.querySelectorAll('[data-cci]').forEach(d => { const k = RECIPE_SPR[d.dataset.cci]; if (S.discovered[d.dataset.cci] == null || !k) return; const cv = sprCanvas(k); if (cv) { const im = document.createElement('img'); im.src = cv.toDataURL(); d.appendChild(im); } });
    body.querySelectorAll('[data-ccg]').forEach(b => b.onclick = () => { closeModal(); S.guide = { type: 'builtin', id: b.dataset.ccg }; UI.guideOpen = false; go('kitchen'); });
    body.querySelectorAll('[data-ccb]').forEach(b => b.onclick = () => {
      const r = RECIPE[b.dataset.ccb]; const nd = typeof sh3Need === 'function' ? sh3Need(r) : null;
      if (!nd || !nd.buy.length) return toast(nd && nd.ng ? '今は買えるお店が開いていません' : '足りない食材がありません');
      sh3AddBuy(nd.buy); closeModal(); toast(`${nd.miss.join('・')}をカートに入れた`); go('shop');
    });
  }, { sub: '冷蔵庫・食材棚にある食材で調べます（傷んだ食材は数えません）' });
}
const ccBtn = () => `<button class="btn cc-open" data-ccopen>🍳 今ある食材で作れる料理</button>`;
// レシピ図鑑・冷蔵庫に入口
const _renderRecipesCC = renderRecipes;
renderRecipes = function (el) {
  const r = _renderRecipesCC.apply(this, arguments);
  const h2 = el.querySelector('h2'); if (h2 && !el.querySelector('[data-ccopen]')) { h2.insertAdjacentHTML('afterend', ccBtn()); el.querySelector('[data-ccopen]').onclick = canCookSheet; }
  return r;
};
const _renderInvCC = renderInv;
renderInv = function (el) {
  const r = _renderInvCC.apply(this, arguments);
  const at = el.querySelector('#iv3'); if (at && !el.querySelector('[data-ccopen]')) { at.insertAdjacentHTML('afterend', ccBtn()); el.querySelector('[data-ccopen]').onclick = canCookSheet; }
  return r;
};

/* ---------- ② キッチンの「元に戻す」 ---------- */
const UNDO = { stack: [], pend: null, epoch: 0 };
const UNDO_MAX = 5;
function undoSnap() { return JSON.stringify({ k: S.kitchen, inv: S.inv, waste: S.waste, wasteCost: S.wasteCost, wasteDay: S.wasteDay, sharp: S.sharp }); }
/** 形が変わったか（温度などは見ない）：機材の食材・重さ・切り方・皮・ソース、在庫の量 */
function undoSig() {
  const k = S.kitchen; const out = [];
  for (const st of ['board', 'bowl', 'pan', 'pot', 'oven', 'plate', 'sushi']) { const X = k[st]; if (!X) continue; out.push(st + ':' + (X.pieces || []).map(p => p.id + '/' + Math.round(p.w) + (p.cut ? 'c' + (p.cutN || '') : '') + (p.peel != null ? 'p' + Math.round(p.peel * 5) : '') + (p.look || '')).join(',') + '|' + (X.pool ? Math.round(X.pool.w) : '') + '|' + ((X.sauces || []).length) + '|' + (X.deco ? JSON.stringify(X.deco) : '') + '|' + (X.type || '')); }
  out.push(S.inv.map(l => l.uid + ':' + Math.round(l.amt * 10)).join(','));
  return out.join(';');
}
function undoClear() { UNDO.stack.length = 0; UNDO.pend = null; UNDO.epoch++; undoBtn(); }
function undoLabel(log0) { const L = (K().log || []).filter(e => e.text); const e = L.length > log0 ? L[L.length - 1] : null; return e ? e.text : '直前の操作'; }
function undoBegin(ev) {
  if (!S || UI.screen !== 'kitchen') return;
  const t = ev.target; if (t.closest && t.closest('#modal, .sheet, [data-sp="undo"]')) return;
  UNDO.pend = { snap: undoSnap(), sig: undoSig(), epoch: UNDO.epoch, log0: (K().log || []).filter(e => e.text).length };
}
function undoCommit() {
  const p = UNDO.pend; if (!p || !S || UI.screen !== 'kitchen') return; UNDO.pend = null;
  if (p.epoch !== UNDO.epoch || undoSig() === p.sig) return;
  UNDO.stack.push({ snap: p.snap, label: undoLabel(p.log0) }); if (UNDO.stack.length > UNDO_MAX) UNDO.stack.shift(); undoBtn();
}
document.addEventListener('pointerdown', undoBegin, true);
document.addEventListener('pointerup', () => setTimeout(undoCommit, 60), true);
document.addEventListener('click', () => setTimeout(undoCommit, 60), true);
function undoDo() {
  const it = UNDO.stack.pop(); if (!it) return toast('戻せる操作はありません');
  const o = JSON.parse(it.snap); S.kitchen = o.k; S.inv = o.inv; S.waste = o.waste; S.wasteCost = o.wasteCost; S.wasteDay = o.wasteDay; if (o.sharp != null) S.sharp = o.sharp;
  UNDO.pend = null; UI.sel.clear(); toast(`元に戻した：${it.label}`); save(); render(); undoBtn();
}
function undoBtn() {
  const box = document.querySelector('#hud .hud-clk'); if (!box) return; let b = box.querySelector('[data-sp="undo"]');
  const n = UNDO.stack.length;
  if (!n) { if (b) b.remove(); return; }
  if (!b) { box.insertAdjacentHTML('afterbegin', `<button class="btn sm undo-b" data-sp="undo" aria-label="元に戻す">↶ 戻す</button>`); b = box.querySelector('[data-sp="undo"]'); b.onclick = e => { e.stopPropagation(); undoDo(); }; }
  b.title = `元に戻す：${UNDO.stack[n - 1].label}`;
}
const _updateHudU = updateHud; updateHud = function () { const r = _updateHudU.apply(this, arguments); undoBtn(); return r; };
const _updateKitchenU = updateKitchen; updateKitchen = function () { const r = _updateKitchenU.apply(this, arguments); undoBtn(); return r; };
// 料理を完成させた・日が変わったら、戻せないようにする（ごほうびを二重に受け取れないように）
const _finishDishU = finishDish; finishDish = function () { undoClear(); return _finishDishU.apply(this, arguments); };
const _endDayU = endDay; endDay = function () { undoClear(); return _endDayU.apply(this, arguments); };
// キッチンから出た・お客さんに出した・ショーケースに並べたら戻せない（買い物やお金が二重にならないように）
const _goU = go; go = function (scr) { if (scr !== 'kitchen') undoClear(); return _goU.apply(this, arguments); };
const _serveToU = serveTo; serveTo = function () { undoClear(); return _serveToU.apply(this, arguments); };
if (typeof caseAdd === 'function') { const _ca = caseAdd; caseAdd = function () { undoClear(); return _ca.apply(this, arguments); }; }
if (typeof startGame === 'function') { const _sg = startGame; startGame = function () { undoClear(); return _sg.apply(this, arguments); }; }

document.head.insertAdjacentHTML('beforeend', `<style>
.cc-open{width:100%;justify-content:center;margin:8px 0 4px;font-weight:800}
.cc-f{margin:2px 0 6px}.cc-h{margin:10px 0 4px;color:#ffd98a;font-size:14px}
.cc-it{align-items:center;gap:8px}.cc-im{flex:none;width:52px;height:40px;display:flex;align-items:center;justify-content:center;font-size:22px}.cc-im img{max-width:100%;max-height:100%;object-fit:contain}
.cc-it .s{line-height:1.45}.cc-soon{color:#f2c063;font-weight:700}.cc-miss{color:#ef9a7a;font-weight:700}
.cc-bs{flex:none;display:flex;flex-direction:column;gap:4px}.cc-bs .btn{white-space:nowrap}
.undo-b{white-space:nowrap;font-weight:800}
</style>`);
