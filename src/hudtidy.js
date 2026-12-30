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
#hud .ht-tip{transition:opacity .5s;pointer-events:none}
#hud .ht-tip.ht-off{opacity:0;pointer-events:none;display:none}
</style>`);
// 養殖場「種苗を入れる」：説明が細く縦に並ばないよう、説明の下にボタンを並べる
document.head.insertAdjacentHTML('beforeend', `<style>
.aq-seed .item{flex-direction:column;align-items:stretch;gap:8px}
.aq-seed .item>.grow{min-width:0;width:100%}
.aq-seed .item .t{font-size:15px;line-height:1.4}.aq-seed .item .t .muted{display:block;font-size:12px;margin-top:2px}
.aq-seed .item .s{font-size:12.5px;line-height:1.5}
.aq-seed .item>.row{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%}
.aq-seed .item>.row .btn{width:100%;padding:6px 4px;font-size:12.5px;white-space:normal;line-height:1.3}
</style>`);
