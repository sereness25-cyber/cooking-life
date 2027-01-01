/* =========================================================
   COOKING LIFE — 料理の完成のしかた
   ・フライパン・鍋・オーブン・ボウル・まな板で「完成！」を押すと、中身を盛り付けへ移して料理に仕上げる
     （盛り付けに先に置いてあったご飯なども一緒に、ひとつの料理になる）
   ・レシピの条件（材料・火の通し方・切り方）がそろえば、その料理が完成。足りなければ「失敗した料理」
     どのレシピにも近くないもの（いままでの創作料理）も失敗。アレンジ料理（レシピに55%以上近い）は完成
   ・失敗した料理は、提供すると「調理失敗」で、点数は30点まで（数値は仮）
   ・盛り付けは「提供する」場所：完成した料理だけを提供できる（いままでの完成画面＝提供画面）
   ・盛り付けで何かを足したり、ほかの料理と合わせたときは、盛り付けの「完成！」でもう一度仕上げる
   ========================================================= */
const CMP_ST = ['board', 'bowl', 'pan', 'pot', 'oven'];
// 盛り付けの料理が、完成させたときのままか
function plateDone(L) {
  L = L || K().plate; const d = L.done; if (!d) return false;
  if (L.pieces.length !== d.n || !L.pieces.every(p => p.dg === d.id)) return false;
  return Math.abs((L.pool ? L.pool.w : 0) - d.pw) < 1.5;
}
// st の中身を盛り付けへ移す
function cmpMoveToPlate(st) {
  const k = K(); const X = k[st]; const L = k.plate; if (!X) return;
  if (st === 'pan') { UI.sel.clear(); const t0 = toast; toast = () => { }; try { panToPlate(); } finally { toast = t0; } return; }
  for (const p of X.pieces.slice()) { X.pieces.splice(X.pieces.indexOf(p), 1); p.rot = 0; addPieceTo('plate', p); }
  if (X.pool && X.pool.w > .5) {
    // 鍋：パスタなどをゆでたお湯は残す（ほとんど水のときだけ）。煮物・汁物の汁は一緒に盛る
    const plainWater = st === 'pot' && (X.pool.w - (X.pool.water || 0)) < X.pool.w * .015;
    if (!(st === 'pot' && X.boilMode === 'oil') && !plainWater) { addPool(L.pool, X.pool); X.pool = newPool(); }
  }
}
function completeAt(st) {
  const k = K(); const L = k.plate; const X = k[st];
  if (typeof c1On === 'function' && c1On()) return finishDish();   // C-1グランプリは、いままでどおり審査へ
  const has = x => x && (x.pieces.length || (x.pool && x.pool.w > 2));
  if (st !== 'plate' && !has(X)) return toast(`${ST_NAME[st]}に料理がありません`);
  if (st !== 'plate' && plateDone(L)) return toast('盛り付けに、完成した料理がまだあります。先に提供するか、冷蔵庫で保存しよう');
  const mixed = st !== 'plate' && has(L);
  if (st !== 'plate') cmpMoveToPlate(st);
  if (!has(L)) return toast('お皿に料理がありません');
  UI.sel.clear();
  const ev = evaluateDish(L.pieces, L.pool, L);
  if (!ev) return toast('お皿に料理がありません');
  const unsafe = !!(ev.unsafe && ev.unsafe.length);
  const why = unsafe ? 'unsafe' : ev.cls === '調理失敗' ? 'bad' : ev.cls === '創作料理' ? 'norecipe' : null;   // 生焼け／焦げ・出来が悪い／どのレシピにも近くない
  const ok = !why;
  const rid = ok && ev.match ? ev.match : null;
  const name = ok ? ev.name : '失敗した料理';
  const id = nid();
  for (const p of L.pieces) p.dg = id;
  L.done = { id, n: L.pieces.length, pw: L.pool ? L.pool.w : 0, name, rid, failed: !ok, why, near: !ok && ev.match && RECIPE[ev.match] ? RECIPE[ev.match].name : null };
  logStep(`${name}を完成させる`);
  UI.station = 'plate'; updateKitchen(); save();
  cmpPopup(L, ev, mixed);
}
// 完成のお知らせ：料理の絵（なければお皿の様子）と、次にすること
function cmpPopup(L, ev, mixed) {
  const d = L.done; const key = d.rid && typeof dishArtKey === 'function' ? dishArtKey(d.rid) : null; const u = key && sprURL(key);
  const WHY = { unsafe: '火が通っていないものがあるので、失敗した料理になりました。', bad: '焦げたり、うまく作れていなかったりしたので、失敗した料理になりました。', norecipe: 'どのレシピにも近くないので、失敗した料理になりました。' };
  const msg = d.failed ? (WHY[d.why] || '条件がそろわないまま仕上げたので、失敗した料理になりました。') + (d.why === 'norecipe' && d.near ? `いちばん近いのは「${d.near}」です。レシピの材料と作り方を見てみよう。` : '') + '提供はできますが、点数は低くなります。'
    : `${mixed ? '盛り付けにあったものと合わせて、' : ''}料理ができあがりました。盛り付けで「提供する」を押すと、お客さんに出したり、点数を見たりできます。`;
  const b = modal(`<div class="eyebrow">${d.failed ? '仕上げ' : '料理が完成しました'}</div>
    <h3 style="margin:2px 0 8px">${esc(d.name)}</h3>
    <div id="cmpArt" style="display:flex;justify-content:center;min-height:120px">${u ? `<img src="${u}" alt="" style="max-width:220px;max-height:180px;object-fit:contain">` : ''}</div>
    <p style="margin:8px 0;line-height:1.7">${msg}</p>
    <div class="row"><button class="btn pri" data-x="serve">提供する</button><button class="btn" data-x="ok">盛り付けを整える</button></div>`);
  const host = b.querySelector('#cmpArt');
  const snap = () => { try { const c = snapshotPlate(L, 240, 150); c.style.width = '100%'; c.style.maxWidth = '260px'; c.style.height = 'auto'; host.appendChild(c); } catch (e) { } };
  if (key && !u) {   // 料理の絵は、はじめて使うときに読みこむので、少し待ってから出す
    let n = 0; const t = setInterval(() => { const v = sprURL(key); if (v || ++n > 12 || !host.isConnected) { clearInterval(t); if (!host.isConnected) return; if (v) host.innerHTML = `<img src="${v}" alt="" style="max-width:220px;max-height:180px;object-fit:contain">`; else snap(); } }, 150);
  } else if (!u) snap();
  b.querySelector('[data-x=ok]').onclick = closeModal;
  b.querySelector('[data-x=serve]').onclick = () => { closeModal(); finishDish(); };
}
// 完成させた料理は、その名前で出す（盛り付けで何か変えたら、ふつうに評価しなおす）
const _evaluateDishCMP = evaluateDish;
evaluateDish = function (pieces, pool, plate) {
  const ev = _evaluateDishCMP.apply(this, arguments);
  if (ev && plate && plate.done && plateDone(plate)) {
    ev.name = plate.done.name;
    if (plate.done.failed) { ev.cls = '調理失敗'; ev.match = null; ev.total = Math.min(30, Math.round(ev.total - (ev.sub.creat || 0))); ev.sub.creat = 0; }   // 失敗した料理は30点まで（数値は仮）
  }
  return ev;
};
// ボタン：機材には「完成！」、盛り付けは 完成前＝「完成！」／完成後＝「提供する」
const _updateActionsCMP = updateActions;
updateActions = function () {
  const r = _updateActionsCMP.apply(this, arguments);
  const el = $('#kAct'); if (!el) return r; const st = UI.station;
  if (typeof c1On === 'function' && c1On()) return r;
  if (CMP_ST.includes(st)) {
    const X = K()[st]; const has = X.pieces.length || (X.pool && X.pool.w > 2);
    const tmp = document.createElement('div'); tmp.innerHTML = actBtn('cmp', '完成！', { cls: 'pri', dis: !has, title: '中身を盛り付けへ移して、料理に仕上げます' }); const btn = tmp.firstChild; btn.onclick = () => doAction('cmp');
    const row = [...el.querySelectorAll('.kb-row')].find(x => (x.querySelector('.kb-lab') || {}).textContent === '操作');
    if (row) { const sc = row.querySelector('.kb-lab').nextElementSibling; sc.insertBefore(btn, sc.firstChild); } else el.insertBefore(btn, el.firstChild);
  } else if (st === 'plate') {
    const f = el.querySelector('[data-a="finish"]'); if (!f) return r;
    if (plateDone()) f.textContent = `提供する（${K().plate.done.name}）`;
    else { f.dataset.a = 'cmp'; f.textContent = '完成！'; f.title = 'お皿の料理を仕上げます'; }
  }
  return r;
};
const _doActionCMP = doAction;
doAction = function (a) {
  if (a === 'cmp') { completeAt(UI.station); return; }
  return _doActionCMP.apply(this, arguments);
};

/* ---------- ゆで卵の殻をむく ----------
   ・殻つきの卵をゆでて、中まで火が通ったら（70℃以上）、まな板の「皮をむく」でこすって殻をむける（皮むき機でも）
   ・生の卵はむけない（「ゆでてから殻をむこう」）
   ・むいた卵は白いゆで卵の絵（n_egg_peeled：卵の絵から作った仮の絵） */
const _heatPieceEGG = heatPiece;
heatPiece = function (p) {
  const r = _heatPieceEGG.apply(this, arguments);
  if (p.ing === 'egg' && p.form === 'egg' && p.peel == null && p.maxCore >= 70) p.peel = 0;
  return r;
};
const _pieceSpriteEGG = pieceSprite;
pieceSprite = function (p) {
  if (p && p.ing === 'egg' && p.form === 'egg' && !p.cut && (p.peel || 0) >= 1 && SPRITE_MAP.n_egg_peeled) return { key: 'n_egg_peeled' };
  return _pieceSpriteEGG.apply(this, arguments);
};
