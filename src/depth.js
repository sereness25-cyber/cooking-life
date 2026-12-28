/* =========================================================
   立体的な UI（ボタン・カード・タブに厚みと光を、押すと沈む）
   ・上から光が当たっている前提：上の縁は明るく、下の縁は暗く、下に影
   ・ボタンは「厚み」（下の縁）があり、押すとその分だけ沈む
   ・入力欄・スライダー・上のバーの数字は、へこんだ「くぼみ」に
   ・ポップアップは一番手前に浮いて見えるように
   ・絵・計算・数値は変えない
   ========================================================= */
document.head.insertAdjacentHTML('beforeend', `<style id="depth3d">
:root{--d-hi:rgba(255,232,190,.38);--d-lo:rgba(0,0,0,.42);--d-edge:#5a3818;--d-edge2:#0c0603;--d-gold-edge:#a8621a;--d-slab:#4e3216}
/* ---- ボタン：厚みのある金の縁、押すと沈む ---- */
body .btn,body .cp-tc,body .dy-hub button,body .pl-hub,body .hb-btns button,body .cp-more,body .ingt{
  position:relative;transition:transform .07s ease,box-shadow .07s ease,filter .1s;
  box-shadow:inset 0 1px 0 var(--d-hi),inset 0 -2px 0 rgba(0,0,0,.35),0 4px 0 var(--d-edge),0 5px 0 var(--d-edge2),0 8px 12px rgba(0,0,0,.55)!important;border-top-color:#ffdc96!important;border-bottom-color:#7a5524!important}
body .btn:not(:disabled):active,body .cp-tc:active,body .dy-hub button:active,body .pl-hub:active,body .hb-btns button:active,body .cp-more:active,body .ingt:active{
  transform:translateY(4px);box-shadow:inset 0 2px 4px rgba(0,0,0,.35),0 0 0 var(--d-edge),0 1px 0 var(--d-edge2),0 2px 4px rgba(0,0,0,.4)!important}
body .btn:disabled{box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 1px 0 var(--d-edge)!important}
/* 金のボタンは、金の厚み */
body .btn.pri,body .btn.hot{
  box-shadow:inset 0 2px 0 rgba(255,255,255,.65),inset 0 -3px 0 rgba(150,80,10,.45),0 5px 0 var(--d-gold-edge),0 6px 0 var(--d-edge2),0 10px 16px rgba(0,0,0,.5),0 0 16px rgba(240,160,60,.25)!important;
  text-shadow:0 1px 0 rgba(255,240,200,.6)}
body .btn.pri:not(:disabled):active,body .btn.hot:not(:disabled):active{
  transform:translateY(5px);box-shadow:inset 0 2px 4px rgba(120,60,0,.35),0 0 0 var(--d-gold-edge),0 1px 0 var(--d-edge2),0 3px 6px rgba(0,0,0,.45)!important}
body .btn.sm.pri{box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 0 rgba(150,80,10,.4),0 4px 0 var(--d-gold-edge),0 5px 0 var(--d-edge2),0 8px 10px rgba(0,0,0,.45)!important}
/* 選ばれているもの（タブ・切りかえ）は押しこまれた形 */
body .btn.on,body #kTabs>*.on,body #kTabs>*.active,body #kTabs>*.sel,body .tab.on{
  transform:translateY(4px);box-shadow:inset 0 3px 7px rgba(0,0,0,.6),inset 0 -1px 0 rgba(255,220,160,.15),0 1px 0 rgba(255,220,160,.12)!important}
/* ---- カード：浮いた板。上の縁に光、下に影 ---- */
body .card,body .item,body .sh3,body .iv3,body .hb-goal,body .hb-quest,body .hb-notes,body .kt3,body .fm2-card,body .r3-next,body .cf3-next,body .fm3-next,body .ct3{
  box-shadow:inset 0 1px 0 rgba(255,225,170,.22),inset 0 -3px 8px rgba(0,0,0,.3),0 5px 0 var(--d-slab),0 6px 0 var(--d-edge2),0 12px 20px rgba(0,0,0,.55)!important;border-top-color:#e9bf72!important;border-bottom-color:#5e401c!important;margin-bottom:6px}
body .card,body .item{background-image:linear-gradient(180deg,rgba(255,220,160,.13),rgba(255,220,160,0) 45%,rgba(0,0,0,.18))!important;background-color:#2b1c11!important}
/* 押せる板：押すと少し沈む */
body .cp-row,body .card[data-go],body .hb-m,body .hb-s,body .hb-fac,body #kTabs>*{transition:transform .08s ease,box-shadow .08s ease}
body .hb-m,body .hb-s,body .hb-fac,body #kTabs>*{
  box-shadow:inset 0 1px 0 rgba(255,225,170,.3),inset 0 -3px 0 rgba(0,0,0,.35),0 5px 0 var(--d-slab),0 6px 0 var(--d-edge2),0 12px 18px rgba(0,0,0,.6)!important;border-top-color:#f0c878!important;border-bottom-color:#5e401c!important}
body .cp-row:active,body .hb-m:active,body .hb-s:active,body .hb-fac:active,body #kTabs>*:active{
  transform:translateY(5px);box-shadow:inset 0 2px 6px rgba(0,0,0,.4),0 0 0 var(--d-slab),0 1px 0 var(--d-edge2),0 3px 6px rgba(0,0,0,.45)!important}
/* ホームの大きなカードは、絵の上に光の反射 */
body .hb-m::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:1;
  background:linear-gradient(160deg,rgba(255,240,210,.16),rgba(255,240,210,0) 38%),linear-gradient(0deg,rgba(0,0,0,.22),rgba(0,0,0,0) 30%)}
body .hb-m{position:relative}
/* ---- くぼみ：入力欄・スライダー・上のバーの数字 ---- */
body input[type=text],body input[type=search],body input[type=number],body select,body textarea{
  box-shadow:inset 0 2px 5px rgba(0,0,0,.6),inset 0 -1px 0 rgba(255,220,160,.12),0 1px 0 rgba(255,220,160,.1)!important;background-color:#170e07!important}
body input[type=range]{filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}
body .cp-s{box-shadow:inset 0 2px 4px rgba(0,0,0,.6),0 1px 0 rgba(255,220,160,.14);border-radius:8px;padding:1px 4px}
body .chip,body .hud-clk{box-shadow:inset 0 1px 0 rgba(255,225,170,.18),0 3px 0 var(--d-edge),0 4px 8px rgba(0,0,0,.45)!important}
/* ---- ポップアップ：いちばん手前に浮く ---- */
body #modal{backdrop-filter:blur(2px) brightness(.8)}
body #modal>div{box-shadow:inset 0 1px 0 rgba(255,230,180,.35),inset 0 2px 0 rgba(255,230,180,.08),0 -10px 30px rgba(0,0,0,.6),0 -2px 0 rgba(0,0,0,.6)!important}
body .sh-x{box-shadow:inset 0 1px 0 var(--d-hi),0 3px 0 var(--d-edge),0 4px 8px rgba(0,0,0,.45)!important}
body .sh-x:active{transform:translateY(2px);box-shadow:0 1px 0 var(--d-edge)!important}
/* ---- 文字：見出しは金の浮き彫り ---- */
body h2,body h3,body h4,body .t-title,body .hb-sec{text-shadow:0 1px 0 rgba(0,0,0,.85),0 2px 3px rgba(0,0,0,.5),0 -1px 0 rgba(255,225,160,.12)}
/* ---- 上のバー：板の下に影 ---- */
body #top,body .topbar{box-shadow:0 4px 12px rgba(0,0,0,.55),inset 0 -1px 0 rgba(255,220,160,.1)}
/* アイコン：少し浮かせる */
body .cp-ic{filter:drop-shadow(0 1px 0 rgba(0,0,0,.8))}
body .cp-inpop{box-shadow:none!important;margin:0!important;background-image:none!important;background-color:transparent!important}
body .cp-inpop .fa5-buy{background:linear-gradient(180deg,#ffe2a0,#f2b552 55%,#de9330)!important;color:#3a1d05!important;border-color:#ffe2a3!important;font-weight:700;box-shadow:inset 0 2px 0 rgba(255,255,255,.65),0 5px 0 var(--d-gold-edge),0 6px 0 var(--d-edge2),0 10px 16px rgba(0,0,0,.5)!important}
body .cp-inpop .fa5-buy img{max-height:26px}
@media (prefers-reduced-motion:reduce){body .btn,body .cp-row,body .hb-m{transition:none}}
</style>`);
