/* =========================================================
   COOKING LIFE — ご飯にのせる（丼）
   ・皿のご飯は、ご飯だけの山の絵（ub_rice）で描く（茶碗の絵を皿にのせない）
   ・盛り付けの「ご飯にのせる」：選んだ具（選んでいなければ全部の具）を、ご飯の上に並べる
   ========================================================= */
const rtIsRice = p => p && p.ing === 'rice' && p.form !== 'liquid' && !p.sushi && !p.oni;
// ご飯の山の半径（皿の座標。量で大きくなり、皿の内側におさまる）
function rtRiceR(p, type) { return clamp(26 + Math.sqrt(p.w) * 3.2, 36, plateInner(type) * .8); }
function rtCan() { const L = K().plate; return L.pieces.some(rtIsRice) && L.pieces.some(q => !rtIsRice(q) && q.form !== 'liquid'); }
function rtOnRice() {
  const L = K().plate; const rice = L.pieces.filter(rtIsRice).sort((a, b) => b.w - a.w)[0];
  if (!rice) return toast('先にご飯を皿に盛ろう');
  let ts = L.pieces.filter(q => UI.sel.has(q.id) && !rtIsRice(q) && q.form !== 'liquid');
  if (!ts.length) ts = L.pieces.filter(q => !rtIsRice(q) && q.form !== 'liquid');
  if (!ts.length) return toast('ご飯にのせる具がありません。フライパンや鍋から盛ろう');
  const R = rtRiceR(rice, L.type) * .55, n = ts.length;
  ts.forEach((q, i) => { const a = i * 2.4, d = n === 1 ? 0 : R * Math.sqrt((i + .5) / n); q.x = rice.x + Math.cos(a) * d; q.y = rice.y + Math.sin(a) * d; L.pieces.splice(L.pieces.indexOf(q), 1); L.pieces.push(q); });
  const i0 = L.pieces.indexOf(rice); L.pieces.splice(i0, 1); L.pieces.unshift(rice);   // ご飯をいちばん下に
  logStep('ご飯に具をのせる'); toast('ご飯に具をのせました'); sfx('chop'); updateKitchen();
}
// 皿を描くときだけ、ご飯を山の絵で描く
let RT_PLATE = null;
const _drawPlateSceneRT = drawPlateScene;
drawPlateScene = function (g, L) { RT_PLATE = L; try { return _drawPlateSceneRT.apply(this, arguments); } finally { RT_PLATE = null; } };
const _drawPiecesTopRT = drawPiecesTop;
drawPiecesTop = function (g, list, s, ky) {
  const L = RT_PLATE; const cv = L && list === L.pieces && sprCanvas('ub_rice');
  if (!cv || !list.some(rtIsRice)) return _drawPiecesTopRT.apply(this, arguments);
  const rice = list.filter(rtIsRice), rest = list.filter(q => !rtIsRice(q));
  for (const p of rice) {
    const r = rtRiceR(p, L.type); p.fw = p.fh = r * 2; const w = r * 2 * s, h = w * cv.height / cv.width * (ky || 1);
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.drawImage(cv, p.x * s - w / 2, p.y * s * (ky || 1) - h / 2, w, h); g.restore();
    if (UI.sel && UI.sel.has(p.id)) { g.strokeStyle = 'rgba(255,214,120,.9)'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(p.x * s, p.y * s * (ky || 1), w / 2 + 4, h / 2 + 4, 0, 0, 7); g.stroke(); g.setLineDash([]); }
  }
  return _drawPiecesTopRT.call(this, g, rest, s, ky, arguments[4]);
};
const _updateActionsRT = updateActions;
updateActions = function () {
  const r = _updateActionsRT.apply(this, arguments);
  const el = $('#kAct'); if (!el || UI.station !== 'plate' || !rtCan()) return r;
  const fin = el.querySelector('[data-a=finish]'); const b = document.createElement('div'); b.innerHTML = actBtn('onrice', 'ご飯にのせる'); const bt = b.firstChild; bt.onclick = () => doAction('onrice');
  if (fin) fin.parentNode.insertBefore(bt, fin); else el.appendChild(bt);
  if (typeof kbArrange === 'function') kbArrange();
  return r;
};
const _doActionRT = doAction;
doAction = function (a) { if (a === 'onrice') return rtOnRice(); return _doActionRT.apply(this, arguments); };
