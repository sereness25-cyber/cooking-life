/* =========================================================
   COOKING LIFE — まとめて作る
   A. 何人分かを選んで作る：レシピガイドで「1人分／2人分／3人分／4人分」を選ぶと、材料の量がその倍になる
      （ガイドの材料の表示・そろっているかの判定・「不足食材を購入」がその人数分）
   B. 完成したら人数分に分ける：多めにできた料理（1人分 300g の目安で 2皿以上）は、完成画面の「○人分に分ける」で
      同じ点数の料理を何皿かにして、お客さんに1皿ずつ出す・冷蔵庫に作り置き・ショーケースに並べる・試食できる
   ========================================================= */
const BATCH_G = 300;          // 1人分の目安（g）
const BATCH_MAX = 8;          // 分けられる最大の皿数
const BATCH_NS = [1, 2, 3, 4];

/* ---------- A. 何人分で作る ---------- */
const guideN = () => (S.guide && S.guide.n) || 1;
/** 今ある量（g）：在庫（傷んだもの以外）＋キッチンの機材にあるもの */
function batchHaveG(id) {
  const I = ING[id]; if (!I) return 0; const k = K();
  const inK = k.board.pieces.concat(k.bowl.pieces, k.pan.pieces, k.pot.pieces, k.plate.pieces).reduce((a, p) => a + (p.comp[id] || 0), 0);
  return ccHave(id) + inK;
}
const _guideDataB = guideData;
guideData = function () {
  const gd = _guideDataB.apply(this, arguments); const n = guideN(), g = S.guide;
  if (!g) return gd;
  if (g.type === 'builtin') {
    const r = RECIPE[g.id];
    gd.ings = r.need.map(nd => { const ids = nd.i.split('|'); const need = (nd.g || 1) * n; const free = ids.some(id => ING[id] && ING[id].free);
      const ok = free || ids.some(id => batchHaveG(id) >= need * .999);
      return { label: ids.map(id => ING[id].name).join('か') + (nd.g >= 5 ? ` ${Math.round(nd.g * n)}g〜` : n > 1 ? ` ×${n}` : ''), ok, ids, need }; });
  } else {
    const r = S.recipes.find(x => x.uid === g.id);
    if (r) gd.ings = r.ings.filter(i => !(ING[i.id] || {}).free).map(i => ({ label: `${ING[i.id] ? ING[i.id].name : i.id} ${r1(i.g * n)}g`, ok: (ING[i.id] || {}).free || batchHaveG(i.id) >= i.g * n * .999, ids: [i.id], need: i.g * n }));
  }
  gd.n = n; return gd;
};
// 不足食材を購入：人数分の足りない量を、スーパーの値段でまとめて買う
buyMissing = function () {
  const gd = guideData(); let cost = 0; const items = [];
  for (const i of gd.ings) {
    if (i.ok) continue; const id = i.ids.find(x => ING[x] && !ING[x].free && ING[x].tier <= 5 && ING[x].buyQty > 0); if (!id) continue; const I = ING[id];
    const short = Math.max(1, (i.need || 1) - batchHaveG(id)); const per = ccUnitG(I, I.buyQty); const packs = Math.max(1, Math.ceil(short / Math.max(1, per)));
    const pr = Math.round(I.price * priceMul(id, 'super')) * packs; cost += pr; items.push([id, pr, packs]);
  }
  if (!items.length) return toast('不足している食材はありません');
  if (S.money < cost) return toast(`所持金が足りません（${yen(cost)}）`);
  for (const [id, pr, packs] of items) { S.money -= pr; const I = ING[id]; invAdd(id, I.buyQty * packs, 2, 95); }
  toast(`${items.map(([id, , p]) => ING[id].name + (p > 1 ? `×${p}` : '')).join('・')}を購入（${yen(cost)}）`); S.min += 20; renderTop(); updateKitchen();
};
// ガイドの欄に「何人分」の切りかえ
const _updateTopB = updateTop;
updateTop = function () {
  const r = _updateTopB.apply(this, arguments);
  const gb = document.querySelector('#kTop .guide'); if (!gb || !S.guide || gb.querySelector('.bt-n')) return r;
  const n = guideN();
  (gb.querySelector(':scope > .row') || gb).insertAdjacentHTML(gb.querySelector(':scope > .row') ? 'afterend' : 'beforeend', `<div class="bt-n"><span>何人分</span>${BATCH_NS.map(k => `<button class="btn sm ${k === n ? 'on' : ''}" data-btn="${k}">${k}人分</button>`).join('')}${n > 1 ? `<small>材料は${n}倍。できたら完成画面で「${n}人分に分ける」</small>` : ''}</div>`);
  gb.querySelectorAll('[data-btn]').forEach(b => b.onclick = () => { S.guide.n = +b.dataset.btn; save(); updateTop(); });
  return r;
};

/* ---------- B. 人数分に分ける ---------- */
const batchMaxN = W => Math.min(BATCH_MAX, Math.floor(W / (BATCH_G * .8)));
function batchScalePool(pl, f) { if (!pl) return pl; pl.w *= f; if (pl.water != null) pl.water *= f; for (const k in pl.comp || {}) pl.comp[k] *= f; if (pl.ext) for (let i = 0; i < pl.ext.length; i++) pl.ext[i] *= f; return pl; }
/** 皿に残っている料理のうち1皿分（残り k 皿の 1/k）を、作り置きの在庫にする（keepDish と同じ形） */
function batchKeepOne(name, k) {
  const L = K().plate; const all = L.pieces.map(p => JSON.parse(JSON.stringify(p)));
  const W = (L.pieces.reduce((a, p) => a + p.w, 0) + L.pool.w) / k;
  for (const p of all) scalePiece(p, 1 / k);
  let piece = all.length ? (all.length === 1 ? all[0] : mergeInto(all)) : null;
  if (piece && all.length > 1) { piece.name = name; piece.pile = true; piece.n = all.length * 6; piece.fw = 120; piece.fh = 100; piece.look = 'mix'; piece.form = 'solid'; }
  const pool = L.pool.w > 1 ? batchScalePool(JSON.parse(JSON.stringify(L.pool)), 1 / k) : null;
  const holder = piece || (() => { const p = basePiece('water', 0); Object.assign(p, { comp: {}, w: 0, form: 'liquid', look: 'mix', name }); return p; })();
  S.inv.push({ uid: nid(), id: holder.ing, amt: 1, q: Math.round(holder.q || 2), fresh: 100, loc: 'fridge', day: S.day, dish: { name, w: W, piece: JSON.parse(JSON.stringify(holder)), pool, col: pool ? compCol(pool.comp) : pieceCol(holder, 'best') } });
}
/** 1皿出したら、皿の料理をその分へらす（途中で閉じても、残りの皿の分だけが盛り付けに残る） */
function batchTake(k) {
  const L = K().plate; if (k <= 1) return; const f = (k - 1) / k;
  for (const p of L.pieces) scalePiece(p, f); batchScalePool(L.pool, f); if (L.sauceP) batchScalePool(L.sauceP, f);
}
/** 1皿の絵（レシピ一致70%以上なら料理の絵、そうでなければ完成写真） */
function batchPicURL(ev) { const k = ev && ev.cls !== '調理失敗' && ev.matchScore >= .7 && typeof dishArtKey === 'function' ? dishArtKey(ev.match) : null; return (k && sprURL(k)) || ev.img || ''; }
function batchPanel(box, ev, name, N) {
  const B = UI.batch;
  const left = B.left, used = N - left; const url = batchPicURL(ev);
  const canServe = S.rest.open && S.rest.cust.length && !(ev.unsafe && ev.unsafe.length);
  box.innerHTML = `<div class="bt-h"><b>${N}人分に分けた</b><small>1皿 ${Math.round(B.W)}g・どれも ${ev.total}点。残り <b>${left}</b>皿</small></div>
    <div class="bt-pl">${Array.from({ length: N }, (_, i) => `<div class="bt-d ${i < used ? 'done' : ''}">${url ? `<img src="${url}" alt="">` : '🍽'}${i < used ? `<span>${esc(B.log[i] || '')}</span>` : ''}</div>`).join('')}</div>
    <div class="row bt-acts">
      ${canServe ? S.rest.cust.filter(c => !B.served.includes(c)).map(c => `<button class="btn pri" data-bts="${S.rest.cust.indexOf(c)}">${esc(c.name)}に1皿</button>`).join('') : ''}
      ${typeof caseCanAdd === 'function' && caseCanAdd(ev) ? `<button class="btn" data-bt="case">🍰 1皿ショーケースへ</button>` : ''}
      <button class="btn" data-bt="keep1">1皿 冷蔵庫へ</button>
      <button class="btn" data-bt="keepall">残り${left}皿を冷蔵庫へ</button>
      <button class="btn" data-bt="eat">残りを試食して片付ける</button>
    </div>`;
  const done = (label, n = 1) => { for (let i = 0; i < n; i++) { B.log.push(label); batchTake(B.left); B.left--; } if (B.left <= 0) { UI.batch = null; closeModal(); clearPlate(); toast(`${name}を${N}皿、全部出し終えた`); return; } batchPanel(box, ev, name, N); save(); };
  box.querySelectorAll('[data-bts]').forEach(x => x.onclick = () => {
    const c = S.rest.cust[+x.dataset.bts]; if (!c) return; B.served.push(c);
    const e1 = Object.assign({}, ev, { W: B.W, name }); serveTo(c, e1);
    B.log.push(c.name); batchTake(B.left); B.left--; save();
    // 提供の結果が出るので、OK のあとに残りの皿の欄を出しなおす
    if (B.left <= 0) { UI.batch = null; clearPlate(); return; }
    const okb = [...document.querySelectorAll('#modal button')].find(x => x.textContent.trim() === 'OK');
    if (okb) okb.addEventListener('click', () => setTimeout(() => batchReopen(ev, name, N), 0)); else batchReopen(ev, name, N);
  });
  const on = (k, f) => { const el = box.querySelector(`[data-bt=${k}]`); if (el) el.onclick = f; };
  on('case', () => { const L = caseList(); if (L.length >= CASE_MAX) return toast(`ショーケースがいっぱいです（${CASE_MAX}個まで）`); L.push({ uid: nid(), name, match: ev.match, score: ev.total, price: casePrice(ev.total), day: S.day }); toast(`「${name}」を1皿ショーケースに並べた`); done('ショーケース'); });
  on('keep1', () => { batchKeepOne(name, B.left); toast(`${name}を1皿 冷蔵庫に保存した`); done('冷蔵庫'); });
  on('keepall', () => { const n = B.left; for (let i = 0; i < n; i++) { batchKeepOne(name, B.left); B.log.push('冷蔵庫'); batchTake(B.left); B.left--; } UI.batch = null; closeModal(); clearPlate(); toast(`${name}を${n}皿 冷蔵庫に保存した`); });
  on('eat', () => { UI.batch = null; closeModal(); clearPlate(); toast(`残りの${name}を味わった`); });
}
function batchReopen(ev, name, N) {
  if (!UI.batch) return;
  const m = modal(`<div class="eyebrow">まとめて作った料理</div><h3 style="margin:2px 0 6px">${esc(name)}</h3><div class="bt-box"></div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="later">あとで（お皿は盛り付けに残ります）</button></div>`, 'wide');
  batchPanel(m.querySelector('.bt-box'), ev, name, N);
  m.querySelector('[data-x=later]').onclick = () => { closeModal(); UI.batch = null; updateKitchen(); toast('残りは盛り付けに残っています。「完成」でもう一度分けられます'); };
}
const _finishDishB = finishDish;
finishDish = function () {
  UI.batch = null;
  const r = _finishDishB.apply(this, arguments);
  const ev = UI.lastEval; const m = document.querySelector('#modal'); const save1 = m && m.querySelector('[data-x=save]');
  if (!ev || !save1 || m.querySelector('.bt-box')) return r;
  const maxN = batchMaxN(ev.W); if (maxN < 2) return r;
  const n0 = Math.min(maxN, Math.max(2, guideN() > 1 ? guideN() : Math.round(ev.W / BATCH_G)));
  const row = save1.closest('.row');
  row.insertAdjacentHTML('beforebegin', `<div class="bt-box"><div class="bt-h"><b>🍽 多めにできました（${Math.round(ev.W)}g）</b><small>何皿かに分けると、1皿ずつお客さんに出したり、作り置きできます（1人分 ${BATCH_G}g が目安）</small></div>
    <div class="row bt-ns">${Array.from({ length: maxN - 1 }, (_, i) => i + 2).map(k => `<button class="btn ${k === n0 ? 'pri' : ''}" data-btsplit="${k}">${k}人分に分ける<small>1皿 ${Math.round(ev.W / k)}g</small></button>`).join('')}</div></div>`);
  const box = m.querySelector('.bt-box');
  box.querySelectorAll('[data-btsplit]').forEach(b => b.onclick = () => {
    const N = +b.dataset.btsplit; const name = ((m.querySelector('#dname') || {}).value || '').trim() || ev.name;
    UI.batch = { N, left: N, W: ev.W / N, served: [], log: [] };
    row.style.display = 'none';   // 1皿まるごとの提供・保存のボタンは隠す（「レシピとして保存」は残す）
    row.insertAdjacentHTML('afterend', `<div class="row"><button class="btn" data-x="save2">レシピとして保存</button></div>`);
    const sv = m.querySelector('[data-x=save2]'); sv.onclick = e => { saveRecipe(ev, name); e.target.disabled = true; e.target.textContent = '保存しました'; };
    const dn = m.querySelector('#dname'); if (dn) dn.disabled = true;
    batchPanel(box, ev, name, N);
  });
  return r;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.bt-n{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:6px}.bt-n>span{font-size:12px;color:#e8cf9a;margin-right:2px}.bt-n small{flex-basis:100%;color:#d8bf8f;font-size:11px}
.bt-box{margin:4px 0 2px;border:2px solid #e2b765;border-radius:14px;padding:8px 10px;background:linear-gradient(180deg,#3a2a18,#22170c)}
.bt-h{display:flex;flex-direction:column;gap:2px;margin-bottom:6px}.bt-h b{color:#ffd98a}.bt-h small{color:#d8bf8f;font-size:12px;line-height:1.5}
.bt-ns .btn{display:flex;flex-direction:column;line-height:1.2;padding:6px 10px}.bt-ns .btn small{font-size:10px;opacity:.85}
.bt-pl{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 8px}
.bt-d{position:relative;aspect-ratio:4/3;border-radius:10px;background:#1d140c;border:1px solid #6f5222;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:22px}
.bt-d img{width:100%;height:100%;object-fit:contain}.bt-d.done img{opacity:.25;filter:grayscale(1)}
.bt-d span{position:absolute;left:0;right:0;bottom:0;font-size:10px;text-align:center;background:rgba(0,0,0,.6);color:#ffe2a0;padding:1px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bt-acts .btn{font-size:13px}
</style>`);
