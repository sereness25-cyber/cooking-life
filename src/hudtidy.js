/* =========================================================
   COOKING LIFE — 調理台の上の字を減らす
   ・「なぞって動かす」などの操作の説明は、機材を切りかえてから4秒だけ出して消す
   ・上の札は小さめ・少し透ける
   ========================================================= */
const HT = { st: null, t: 0 };
const htTipRe = /なぞ|スワイプ|ドラッグ|こすって|選んで回す|タップで/;
function htApply() {
  const l = document.getElementById('hudLive'); if (!l) return;
  if (HT.st !== UI.station) { HT.st = UI.station; HT.t = performance.now(); }
  const show = performance.now() - HT.t < 4000;
  l.querySelectorAll('.chip').forEach(c => { if (htTipRe.test(c.textContent)) { c.classList.add('ht-tip'); c.classList.toggle('ht-off', !show); } });
}
const _updateHudHT = updateHud; updateHud = function () { const r = _updateHudHT.apply(this, arguments); htApply(); return r; };
const _refreshHudHT = refreshHud; refreshHud = function () { const r = _refreshHudHT.apply(this, arguments); htApply(); return r; };
document.head.insertAdjacentHTML('beforeend', `<style>
#hud .chip{font-size:11.5px;padding:3px 8px;background:rgba(28,18,10,.72)!important;backdrop-filter:blur(2px)}
#hud .chip.big{font-size:13px}
#hud .ht-tip{transition:opacity .5s}
#hud .ht-tip.ht-off{opacity:0;pointer-events:none;display:none}
</style>`);
