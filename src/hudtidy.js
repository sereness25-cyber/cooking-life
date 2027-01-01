/* =========================================================
   COOKING LIFE — 調理台の上の字を減らす
   ・「なぞって動かす」などの操作の説明は、機材を切りかえてから4秒だけ出して消す
   ・上の札は小さめ・少し透ける
   ========================================================= */
const HT = { st: null, t: 0 };
const htTipRe = /なぞ|スワイプ|ドラッグ|こすって|選んで回す|タップ/;
function htApply() {
  const l = document.getElementById('hudLive'); if (!l) return;
  if (HT.st !== UI.station) { HT.st = UI.station; HT.t = performance.now(); }
  const show = performance.now() - HT.t < 4000;
  l.querySelectorAll('.chip').forEach(c => { if (!c.querySelector('br') && htTipRe.test(c.textContent)) { c.classList.add('ht-tip'); c.classList.toggle('ht-off', !show); } });
  // 手順の説明（2行め）は、新しい手順になったときだけ6秒出して、あとは1行にたたむ。札を押すと開く・閉じる（ユーザーの希望：絵に字がかかりすぎないように）
  const g = [...l.querySelectorAll('.chip.big')].find(c => c.querySelector('span') && c.querySelector('br'));
  if (g) {
    const txt = g.textContent;
    if (HT.gTxt !== txt) { HT.gTxt = txt; HT.gT = performance.now(); HT.gOpen = null; }
    const open = HT.gOpen != null ? HT.gOpen : performance.now() - HT.gT < 6000;
    g.classList.add('ht-guide'); g.classList.toggle('ht-fold', !open);
    g.onclick = e => { e.stopPropagation(); HT.gOpen = !open; htApply(); };
  }
}
setInterval(() => { try { if (HT.gTxt && HT.gOpen == null && performance.now() - HT.gT > 6000 && performance.now() - HT.gT < 7500) htApply(); } catch (e) { } }, 500);
const _updateHudHT = updateHud; updateHud = function () { const r = _updateHudHT.apply(this, arguments); htApply(); return r; };
const _refreshHudHT = refreshHud; refreshHud = function () { const r = _refreshHudHT.apply(this, arguments); htApply(); return r; };
document.head.insertAdjacentHTML('beforeend', `<style>
#hud .chip{font-size:11.5px;padding:3px 8px;background:rgba(28,18,10,.72)!important;backdrop-filter:blur(2px)}
#hud .chip.big{font-size:13px}
#hud .ht-tip{transition:opacity .5s;pointer-events:none}
#hud .ht-tip.ht-off{opacity:0;pointer-events:none;display:none}
#hud .chip.ht-guide{pointer-events:auto;cursor:pointer}
#hud .chip.ht-guide.ht-fold br,#hud .chip.ht-guide.ht-fold span{display:none}
#hud .chip.ht-guide.ht-fold{width:auto!important;min-width:0!important;max-width:60%!important;flex:0 1 auto!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hud .chip.ht-guide.ht-fold::after{content:' ▾';font-size:11px;opacity:.8}
#s2Bar{top:auto!important;bottom:46px}
#s2Bar .s2-seg button{padding:3px 9px!important;min-height:26px!important;font-size:11.5px!important}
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
