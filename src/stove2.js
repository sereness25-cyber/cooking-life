/* =========================================================
   COOKING LIFE — コンロ2台目（設備の拡張で買う。数値は仮）
   ・買うと、フライパンと鍋をもう1つずつ使えます
   ・フライパン・鍋の画面の右上「コンロ1｜コンロ2」で切りかえる（見ていない方も火は進む）
   ・しくみ：K().pan / K().pot が「今見ているコンロ」。もう一方は K().pan2 / K().pot2 にしまっておき、
     切りかえるときに入れかえる。毎フレーム、しまってある方も入れかえて同じように火を通す
   ========================================================= */
FACIL_BUY.stove2 = { name: 'コンロを増やす（2台目）', ic: '🔥', price: 45000, eff: 'フライパンと鍋をもう1つずつ使えます（フライパン・鍋の画面の「コンロ1｜コンロ2」で切りかえます。見ていない方も、火は通り続けます）' };
const S2_KINDS = ['pan', 'pot'];
function s2On() { return typeof facHas === 'function' && facHas('stove2'); }
function s2Alt(kind) { const k = K(); k.s2 = k.s2 || { pan: 1, pot: 1 }; if (!k[kind + '2']) k[kind + '2'] = freshKitchen()[kind]; return k[kind + '2']; }
function s2Cur(kind) { const k = K(); return (k.s2 && k.s2[kind]) || 1; }
function s2Swap(kind) { const k = K(); s2Alt(kind); const t = k[kind]; k[kind] = k[kind + '2']; k[kind + '2'] = t; k.s2[kind] = k.s2[kind] === 1 ? 2 : 1; }
function s2Busy(X) { return !!X && (X.pieces.length > 0 || X.heat > 0 || (X.pool && X.pool.w > 1) || X.T > 30); }
// しまってある方のコンロも火を通す（フライパンは panStep、鍋は potStep と炊飯）
const _simulateS2 = simulate;
simulate = function (dt) {
  const r = _simulateS2.apply(this, arguments);
  if (!s2On()) return r;
  const k = K();
  for (const kind of S2_KINDS) {
    const X = k[kind + '2']; if (!s2Busy(X)) continue;
    s2Swap(kind);
    try { if (kind === 'pan') panStep(dt); else { potStep(dt); if (typeof riceStep === 'function') riceStep(dt); } }
    finally { s2Swap(kind); }
  }
  return r;
};
// 「片付ける」で新しいキッチンになると、2台目（K().pan2 など）もなくなる（使うときに空のものを作る）
// 右上の「コンロ1｜コンロ2」
function s2Bar() {
  const wrap = document.getElementById('cvwrap'); let el = document.getElementById('s2Bar');
  const kind = UI.station;
  if (!wrap || !s2On() || !S2_KINDS.includes(kind)) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 's2Bar'; wrap.appendChild(el); }
  const cur = s2Cur(kind), X = s2Alt(kind);
  const other = X.pieces.length || X.heat > 0 ? `${Math.round(X.T)}℃・${X.pieces.length}品${X.heat > 0 ? '・火' : ''}` : '空';
  const html = `<div class="s2-seg">${[1, 2].map(n => `<button class="${n === cur ? 'on' : ''}" data-s2="${n}">コンロ${n}</button>`).join('')}</div>${other === '空' ? '' : `<div class="s2-o">コンロ${cur === 1 ? 2 : 1}：${other}</div>`}`;   // もう一方が空のときは書かない（絵に字がかかりすぎないように）
  if (el.dataset.h !== html) {
    el.dataset.h = html; el.innerHTML = html;
    el.querySelectorAll('[data-s2]').forEach(b => b.onclick = e => { e.stopPropagation(); if (+b.dataset.s2 === s2Cur(kind)) return; s2Swap(kind); UI.sel.clear(); sfx && sfx('tap'); toast(`${ST_NAME[kind]}：コンロ${s2Cur(kind)}にした`); updateKitchen(); });
  }
  el.classList.toggle('warn', X.pieces.some(p => (p.brB || 0) > .85 || (p.brT || 0) > .85) || (X.burnt || 0) > .3);
}
const _updateKitchenS2 = updateKitchen;
updateKitchen = function () { const r = _updateKitchenS2.apply(this, arguments); try { s2Bar(); } catch (e) { console.error(e); } return r; };
setInterval(() => { try { if (document.getElementById('s2Bar') || (typeof UI !== 'undefined' && S2_KINDS.includes(UI.station))) s2Bar(); } catch (e) { } }, 700);
// タブの「フライパン」「鍋」に、もう一方のコンロで何か作っていると印
const _stationTabInfoS2 = stationTabInfo;
stationTabInfo = function (st) {
  const i = _stationTabInfoS2.apply(this, arguments);
  if (s2On() && S2_KINDS.includes(st)) { const X = K()[st + '2']; if (X && X.pieces.length) i.t = `${i.t}＋${s2Cur(st) === 1 ? '②' : '①'}${X.pieces.length}品`; }
  return i;
};
document.head.insertAdjacentHTML('beforeend', `<style>
#s2Bar{position:absolute;right:8px;top:84px;z-index:6;display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:auto}
#s2Bar .s2-seg{display:inline-flex;border:1.5px solid #c99a4c;border-radius:999px;overflow:hidden;background:rgba(30,18,8,.85)}
#s2Bar .s2-seg button{border:0;background:transparent;color:#fbe3b0;font-size:12px;font-weight:700;padding:5px 10px;min-height:30px}
#s2Bar .s2-seg button.on{background:linear-gradient(180deg,#f3c26b,#d99a3a);color:#2a1a0c}
#s2Bar .s2-seg button+button{border-left:1px solid #6b4e2a}
#s2Bar .s2-o{font-size:10.5px;color:#e3d1b0;background:rgba(30,18,8,.8);border-radius:8px;padding:2px 7px}
#s2Bar.warn .s2-o{color:#ffb09e;background:rgba(90,25,15,.85)}
</style>`);
