/* =========================================================
   COOKING LIFE — キッチンをわかりやすく
   ・上に「次にやること」（食材 → 下ごしらえ → 加熱 → 盛り付け → 完成）
     どの機材に何があるかを見て、次に行く機材をボタン1つで開く
   ・次に使う機材のタブを光らせる
   ・まな板などの上の「今の様子」の文字が重なって読めないのを直す
   ========================================================= */
function kt3Step() {
  const k = K(); const has = st => k[st] && ((k[st].pieces || []).length > 0 || (st === 'plate' && k.plate.pool && k.plate.pool.w > 1));
  const nm = st => ST_NAME[st];
  // 1. 焦げそう・できあがり（いちばん急ぐ）
  for (const st of ['pan', 'pot', 'oven']) { if (!k[st]) continue; const inf = stationTabInfo(st); if (inf.warn && has(st)) return { n: 3, t: `${nm(st)}が焦げそうです！`, d: '火を弱めるか、取り出しましょう。', b: `${nm(st)}を見る`, act: 'st:' + st, st, warn: 1 }; }
  for (const st of ['pan', 'pot', 'oven']) { if (!k[st] || !has(st) || typeof stgStatus !== 'function') continue; const r = stgStatus(st); if (r && r[2]) return { n: 4, t: `${nm(st)}：${r[2]}`, d: '「皿に盛る」で盛り付けへ移しましょう。', b: `${nm(st)}を見る`, act: 'st:' + st, st }; }
  // 2. 盛り付け中
  if (has('plate')) { const n = k.plate.pieces.length; const cooking = ['pan', 'pot', 'oven'].filter(has); return { n: cooking.length ? 4 : 5, t: cooking.length ? '盛り付けを続けよう' : '完成させよう', d: cooking.length ? `お皿に ${n}品。${cooking.map(nm).join('・')}にも料理が残っています。` : `お皿に ${n}品のっています。盛り付けたら「完成」を押すと、点数が出ます。`, b: '盛り付けを見る', act: 'st:plate', st: 'plate' }; }
  // 3. 加熱中
  for (const st of ['pan', 'pot', 'oven']) {
    if (!k[st] || !has(st)) continue; const X = k[st]; const on = st === 'oven' ? X.on : X.heat > 0; const T = Math.round(X.T || 0);
    const d = on ? '火が通ったら「皿に盛る」で盛り付けへ移します。焼き具合は機材の上に出ています。' : st === 'oven' ? '温度を決めて、オーブンのスイッチを入れます。' : '下の「火力」を上げて加熱します。';
    return { n: 3, t: on ? `${nm(st)}で加熱中（${T}℃）` : st === 'oven' ? 'オーブンを入れよう' : `${nm(st)}に火をつけよう`, d, b: `${nm(st)}を見る`, act: 'st:' + st, st };
  }
  // 4. 下ごしらえ
  if (has('bowl')) return { n: 2, t: 'ボウルで混ぜよう', d: `ボウルに ${k.bowl.pieces.length}品。混ぜたり、こねたり、衣をつけたりできます。終わったら加熱する機材へ移します。`, b: 'ボウルを見る', act: 'st:bowl', st: 'bowl' };
  if (k.sushi && has('sushi')) return { n: 2, t: '寿司を握ろう', d: '寿司台で、酢飯とネタを合わせて握ります。', b: '寿司台を見る', act: 'st:sushi', st: 'sushi' };
  if (has('board')) {
    const ps = k.board.pieces; const whole = ps.filter(p => !p.cut && p.form === 'solid' && !p.pile);
    { const np = typeof scNeedPeel === 'function' && whole.find(scNeedPeel); if (np) return { n: 2, t: `${pieceName(np)}の皮をむこう`, d: '「皮をむく」を選んで、まな板の食材の上を指でこすります。皮をむくと、切れるようになります。', b: 'まな板を見る', act: 'st:board', st: 'board' }; }
    if (whole.length) return { n: 2, t: `${pieceName(whole[0])}を切ろう`, d: '「切る」を選んで、まな板の食材をタップ。下に出る「切り方」を押すと、その切り方に切れます。', b: 'まな板を見る', act: 'st:board', st: 'board' };
    return { n: 2, t: '加熱する機材へ移そう', d: '切った食材をタップして選ぶと、まな板の下に「移す」が出ます。フライパン・鍋などの絵を押して移します。生のまま出すなら「皿」へ。', b: 'まな板を見る', act: 'st:board', st: 'board' };
  }
  // 5. なにもない
  if (S.rest.open && S.rest.cust.length) { const c = S.rest.cust[0]; return { n: 1, t: `${c.name}の注文：${c.order.text.replace(/[「」]/g, '')}`, d: '下の「食材」から、使う食材をタップしてまな板に出しましょう。', b: S.guide ? '' : 'レシピを選ぶ', act: 'recipes', st: 'board' }; }
  if (S.guide) return { n: 1, t: '食材を出そう', d: 'レシピガイドの材料を、下の「食材」からタップして出します。足りないものは「不足食材を購入」で買えます。', b: '', act: '', st: 'board' };
  return { n: 1, t: '何を作るか決めよう', d: '下の「食材」をタップするとまな板に出ます。作りたい料理があれば、レシピを選ぶと手順を案内します。', b: 'レシピを選ぶ', act: 'recipes', st: 'board' };
}
function kt3HTML() {
  const st = kt3Step(); const names = ['食材', '下ごしらえ', '加熱', '盛り付け', '完成']; const open = !!UI.kt3Open;
  return `${open ? `<div class="kt3-steps">${names.map((n, i) => `<span class="${i + 1 < st.n ? 'done' : i + 1 === st.n ? 'now' : ''}"><b>${i + 1 < st.n ? '✓' : i + 1}</b>${n}</span>`).join('<i></i>')}</div>` : ''}
  <div class="kt3-body"><span class="kt3-n">${st.n}/5<small>${names[st.n - 1]}</small></span><div class="kt3-tx"><h4 class="${st.warn ? 'warn' : ''}">${esc(st.t)}<em>${open ? '▲' : '▼'}</em></h4>${open ? `<p>${esc(st.d)}</p>` : ''}</div>${st.b && !(st.act.startsWith('st:') && UI.station === st.act.slice(3)) ? `<button class="btn sm pri" data-kt3="${st.act}">${esc(st.b)}</button>` : ''}</div>`;
}
function kt3Bind(box) {
  box.querySelectorAll('[data-kt3]').forEach(b => b.onclick = () => { const a = b.dataset.kt3;
    if (a.startsWith('st:')) { UI.station = a.slice(3); UI.sel.clear(); particles.length = 0; updateKitchen(); return; }
    if (a === 'recipes') return go('recipes'); });
}
function kt3Fill() {
  const top = $('#kTop'); if (!top) return; let box = top.querySelector('#kt3');
  if (!box) { box = document.createElement('div'); box.id = 'kt3'; box.className = 'kt3'; box.onclick = e => { if (e.target.closest('[data-kt3]')) return; UI.kt3Open = !UI.kt3Open; box._h = null; kt3Fill(); setTimeout(sizeCanvas, 50); }; top.prepend(box); }
  box.classList.toggle('open', !!UI.kt3Open); const h = kt3HTML(); if (box._h !== h) { box._h = h; box.innerHTML = h; kt3Bind(box); }
  top.hidden = false;
  const now = kt3Step().st; const tabs = $('#kTabs'); if (tabs) tabs.querySelectorAll('[data-st]').forEach(t => t.classList.toggle('kt3-now', t.dataset.st === now && UI.station !== now));
}
const _updateTopKT3 = updateTop;
updateTop = function () { const r = _updateTopKT3.apply(this, arguments); kt3Fill(); return r; };
const _updateTabsKT3 = updateTabs;
updateTabs = function () { const r = _updateTabsKT3.apply(this, arguments); const now = UI._kt3st; const tabs = $('#kTabs'); if (tabs && now) tabs.querySelectorAll('[data-st]').forEach(t => t.classList.toggle('kt3-now', t.dataset.st === now && UI.station !== now)); return r; };
setInterval(() => { try { if (!S || UI.screen !== 'kitchen') return; UI._kt3st = kt3Step().st; kt3Fill(); } catch (e) { } }, 500);
document.head.insertAdjacentHTML('beforeend', `<style>
.kt3{background:linear-gradient(180deg,#3a2a18,#22170c);border:1.5px solid #e2b765;border-radius:12px;padding:6px 10px 7px;box-shadow:0 0 10px rgba(242,181,82,.18)}
.kt3-steps{display:flex;align-items:center;gap:3px;margin-bottom:4px;cursor:pointer}
.kt3-steps span{display:flex;align-items:center;gap:3px;font-size:10px;color:#9a8466;font-weight:700;white-space:nowrap}
.kt3-steps b{width:16px;height:16px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#3a2c1c;border:1px solid #6a5232;font-size:9.5px;color:#bba27a}
.kt3-steps span.done{color:#9fd07a}.kt3-steps span.done b{background:#4c7a2c;border-color:#7fb35a;color:#fff}
.kt3-steps span.now{color:#ffd88a}.kt3-steps span.now b{background:#f2b552;border-color:#ffe2a0;color:#2a1a0c;box-shadow:0 0 6px rgba(242,181,82,.7)}
.kt3-steps i{flex:1;height:1px;background:rgba(242,181,82,.25);min-width:4px}
.kt3-body{display:flex;align-items:center;gap:8px}.kt3-body>div{flex:1;min-width:0}
.kt3 h4{margin:0;font-size:14px;color:#fff2d6;line-height:1.3}.kt3 h4.warn{color:#ff9a86}.kt3 p{margin:1px 0 0;font-size:11.5px;color:#d8c4a0;line-height:1.4}
.kt3 .btn{flex:none;white-space:nowrap}
.kt3{padding:5px 8px;cursor:pointer}.kt3-n{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:44px;height:34px;border-radius:9px;background:#f2b552;color:#2a1a0c;font-weight:800;font-size:13px;line-height:1.05}.kt3-n small{font-size:8.5px;font-weight:700;white-space:nowrap}
.kt3 h4{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kt3 h4 em{font-style:normal;font-size:9px;color:#bba27a;margin-left:5px}.kt3-tx p{white-space:normal}.kt3.open h4{white-space:normal}
.tab.kt3-now{box-shadow:0 0 0 2px #f2b552,0 0 12px rgba(242,181,82,.75)!important;animation:kt3g 1.4s ease-in-out infinite}
@keyframes kt3g{50%{box-shadow:0 0 0 2px #f2b552,0 0 4px rgba(242,181,82,.3)}}
#hud .chip.big{line-height:1.4;font-family:inherit;font-weight:700;border-radius:10px}
#hud .chip.big span{line-height:1.45;display:inline-block;margin-top:2px}
#hud .chip{height:auto!important;line-height:1.4}
</style>`);
// 機材の上の文字を少なく：
//  ・空のときの「○○は空です」は出さない（上の「次にやること」が案内する）
//  ・「今の様子」のヒントは1つだけ
//  ・切り方・皮むき・移動の説明チップは出さない（下の「切る／皮をむく／動かす」で分かる）
//  ・包丁の切れ味は、60%より下がったときだけ
const _hudChipsKT3 = hudChips;
hudChips = function (st) {
  const h = _hudChipsKT3.apply(this, arguments); const t = document.createElement('template'); t.innerHTML = h;
  for (const c of [...t.content.children]) {
    const tx = c.textContent;
    if (/^(縦：|切り方を選んで|スワイプで切る|食材の上をこすって|ドラッグで移動)/.test(tx)) { c.remove(); continue; }
    if (/切れ味/.test(tx) && S.tools.sharp >= 60) { c.remove(); continue; }
    if (c.classList.contains('big') && c.querySelector('br')) {
      const title = c.firstChild ? c.firstChild.textContent : '';
      if (/は空です$/.test(title)) { c.remove(); continue; }
      const sp = c.querySelector('span'); if (sp) sp.textContent = sp.textContent.split('／')[0];
    }
  }
  return t.innerHTML;
};
