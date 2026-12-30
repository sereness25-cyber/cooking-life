/* =========================================================
   ホームを縦に長くしない（A）＋ 下にいつも出ているメニュー（C）
   A：ホームの行き先を「メイン｜生産・調達｜育成・管理」のタブで切りかえ、1画面に収める
   C：画面の下に「ホーム｜キッチン｜ショップ｜冷蔵庫｜ほか」。ほか は全部の行き先をポップアップで
      ・キッチン（作業の画面）とタイトルでは出さない
   ========================================================= */
Object.assign(CP_SVG, {
  home: '<path d="M5 19L20 6l15 13"/><path d="M9 16v18h22V16"/><path d="M17 34v-9h6v9"/>',
  hat: '<path d="M11 24a7 7 0 0 1-1-13.9A8 8 0 0 1 20 5a8 8 0 0 1 10 5.1A7 7 0 0 1 29 24z"/><path d="M11 24v9h18v-9M11 29h18"/>',
  basket: '<path d="M4 16h32l-4 18H8z"/><path d="M12 16l6-10M28 16l-6-10M13 22v7M20 22v7M27 22v7"/>',
  fridge: '<rect x="9" y="4" width="22" height="32" rx="3"/><path d="M9 15h22M14 9v3M14 20v5"/>',
  grid: '<rect x="6" y="6" width="11" height="11" rx="2"/><rect x="23" y="6" width="11" height="11" rx="2"/><rect x="6" y="23" width="11" height="11" rx="2"/><rect x="23" y="23" width="11" height="11" rx="2"/>'
});
const HN_TABS = [['main', 'メイン'], ['prod', '生産・調達'], ['mgmt', '育成・管理']];
/* ---------- A：ホームのタブ ---------- */
function hnHub() {
  const H = document.querySelector('#hub .hb-col') || document.querySelector('#hub'); if (!H || H.querySelector('.hn-tabs')) return;
  const secs = [...H.querySelectorAll(':scope > .hb-sec')]; if (secs.length < 2) return;
  // 見出しごとに、どのタブに入るかを決める
  let cur = null; const groups = { main: [], prod: [], mgmt: [] };
  [...H.children].forEach(el => {
    if (el.classList.contains('hb-sec')) { cur = HN_TABS[secs.indexOf(el)] ? HN_TABS[secs.indexOf(el)][0] : 'mgmt'; el.classList.add('hn-hide'); return; }
    if (!cur) return;
    if (el.classList.contains('hb-orn')) { el.classList.add('hn-hide'); return; }
    groups[cur].push(el);
  });
  // 育成・管理は、バラバラの大きさのボタンをそろった3列のタイルに
  const mg = document.createElement('div'); mg.className = 'hn-mg';
  groups.mgmt.forEach(el => { const bs = el.tagName === 'BUTTON' ? [el] : [...el.querySelectorAll('button')]; bs.forEach(b => { b.classList.add('hn-tile'); mg.appendChild(b); }); if (el.tagName !== 'BUTTON') el.remove(); });
  const firstSec = secs[0]; firstSec.before(mg);   // 位置はあとで並べかえる
  groups.mgmt = [mg];
  // タブ
  const tabs = document.createElement('div'); tabs.className = 'hn-tabs'; tabs.setAttribute('role', 'tablist');
  tabs.innerHTML = HN_TABS.map(([k, n]) => `<button role="tab" data-hn="${k}">${n}</button>`).join('');
  firstSec.before(tabs);
  const pane = document.createElement('div'); pane.className = 'hn-pane'; tabs.after(pane);
  Object.entries(groups).forEach(([k, els]) => els.forEach(el => { el.dataset.hnt = k; pane.appendChild(el); }));
  const set = k => { requestAnimationFrame(hnFit); UI.hnTab = k; tabs.querySelectorAll('[data-hn]').forEach(b => { const on = b.dataset.hn === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); pane.querySelectorAll(':scope > [data-hnt]').forEach(el => el.classList.toggle('hn-off', el.dataset.hnt !== k)); };
  tabs.querySelectorAll('[data-hn]').forEach(b => b.onclick = () => set(b.dataset.hn));
  // 左右になぞってもタブが変わる
  let sx = null, sy = 0;
  pane.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  pane.addEventListener('touchend', e => { if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (Math.abs(dx) < 60 || Math.abs(dy) > 40 || t.clientX < 30) return; const i = HN_TABS.findIndex(x => x[0] === (UI.hnTab || 'main')); const j = Math.max(0, Math.min(HN_TABS.length - 1, i + (dx < 0 ? 1 : -1))); set(HN_TABS[j][0]); }, { passive: true });
  if (S.tut && S.tut.on) UI.hnTab = 'main';   // 案内中はメインを出す
  set(UI.hnTab || 'main');
  H.classList.add('hn-on');
}
/* ---------- C：下のメニュー ---------- */
const HN_NAV = [['hub', 'home', 'ホーム'], ['kitchen', 'hat', 'キッチン'], ['shop', 'basket', 'ショップ'], ['inv', 'fridge', '冷蔵庫'], ['more', 'grid', 'ほか']];
const HN_ALL = [
  ['メイン', [['kitchen', 'キッチン'], ['cafe', 'カフェ・バー'], ['rest', 'レストラン'], ['shop', '食材ショップ'], ['inv', '冷蔵庫・在庫'], ['recipes', 'レシピ図鑑']]],
  ['料理のまわり', [['@plan', '今日の献立'], ['@cancook', '作れる料理'], ['@bento', 'お弁当'], ['@diary', '料理日記']]],
  ['生産・調達', [['farm', '農場'], ['ranch', '牧場'], ['aqua', '養殖場'], ['fish', '釣り場'], ['forage', '食材採集']]],
  ['育成・管理', [['staff', 'スタッフ'], ['tools', '調理器具・設備'], ['status', '料理人ステータス'], ['market', '市場'], ['hq', '本社・経営'], ['factory', '食品工場'], ['research', '部位研究・解体'], ['dex', '食材図鑑'], ['contest', '料理コンテスト']]]
];
function hnGo(k) {
  closeModal();
  if (k === '@plan') return planSheet(false); if (k === '@cancook') return canCookSheet(); if (k === '@bento') return bentoSheet(); if (k === '@diary') return diarySheet();
  // ホームのボタンと同じ動き（鍵のかかった所の案内など）をそのまま使う
  if (UI.screen === 'hub') { const b = document.querySelector(`#hub [data-go="${k}"]`); if (b) return b.click(); }
  go(k);
}
function hnAllSheet() {
  openSheet('hnall', 'ほかの場所へ', body => {
    body.innerHTML = HN_ALL.map(([g, L]) => `<div class="hn-g"><h4>${g}</h4><div class="hn-gg">${L.map(([k, n]) => `<button class="hn-gi${UI.screen === k ? ' on' : ''}" data-hng="${k}">${esc(n)}</button>`).join('')}</div></div>`).join('');
    body.insertAdjacentHTML('beforeend', `<button class="hn-gi hn-title" data-hntitle="1">タイトルに戻る</button>`);
    body.querySelectorAll('[data-hng]').forEach(b => b.onclick = () => hnGo(b.dataset.hng));
    body.querySelector('[data-hntitle]').onclick = () => { try { save(); } catch (e) { } closeModal(); UI.screen = 'title'; render(); };
  }, { sub: 'どの画面からでも行けます' });
}
/** ホームを押したら、いつもホームの「メイン」のいちばん上に戻る */
function hnHome() {
  UI.hnTab = 'main'; try { closeModal(); } catch (e) { }
  if (UI.screen === 'hub') render(); else go('hub');
  requestAnimationFrame(() => { const sc = document.querySelector('#main > *'); if (sc) sc.scrollTop = 0; const m = document.querySelector('#main'); if (m) m.scrollTop = 0; });
}
function hnNav() {
  const app = document.getElementById('app'); if (!app) return;
  let nav = document.getElementById('hnNav');
  document.body.dataset.scr = UI.screen || '';
  const show = !!S && UI.screen !== 'title' && UI.screen !== 'kitchen';
  document.body.classList.toggle('hn-hasnav', show);
  if (!show) { if (nav) nav.hidden = true; return; }
  if (!nav) {
    nav = document.createElement('nav'); nav.id = 'hnNav'; nav.setAttribute('aria-label', 'メニュー');
    nav.innerHTML = HN_NAV.map(([k, ic, n]) => `<button data-hnn="${k}">${cpIcon(ic)}<span>${n}</span></button>`).join('');
    nav.querySelectorAll('[data-hnn]').forEach(b => b.onclick = () => { const k = b.dataset.hnn; if (k === 'more') return hnAllSheet(); if (k === 'hub') return hnHome(); if (k !== UI.screen) hnGo(k); });
    app.appendChild(nav);
  }
  nav.hidden = false;
  const inMain = HN_NAV.some(x => x[0] === UI.screen);
  nav.querySelectorAll('[data-hnn]').forEach(b => b.classList.toggle('on', b.dataset.hnn === UI.screen || (!inMain && b.dataset.hnn === 'more')));
}
/** ホームが画面に収まらないときは、ロゴを消し、カードを少し低くして収める */
function hnFit() {
  const H = document.querySelector('#hub .hn-on'); const sc = document.querySelector('#main > *'); if (!H || !sc) return;
  H.classList.remove('hn-t1', 'hn-t2');
  if (sc.scrollHeight > sc.clientHeight + 2) H.classList.add('hn-t1');
  if (sc.scrollHeight > sc.clientHeight + 2) H.classList.add('hn-t2');
}
window.addEventListener('resize', () => { if (S && UI.screen === 'hub') hnFit(); });
const _renderHN = render;
render = function () { const r = _renderHN.apply(this, arguments); try { if (UI.screen === 'hub') hnHub(); hnNav(); } catch (e) { console.warn(e); } return r; };
const _goHN = go;
go = function () { const r = _goHN.apply(this, arguments); try { hnNav(); } catch (e) { } return r; };
new MutationObserver(() => { if (!S || UI.screen !== 'hub') return; try { hnHub(); } catch (e) { } }).observe(document.getElementById('main') || document.body, { childList: true });

document.head.insertAdjacentHTML('beforeend', `<style>
/* A：ホームのタブ */
#hub .hn-on .hn-hide,#hub .hn-on .hn-off{display:none!important}
#hub .hn-on .hb-logo{max-height:40px!important}
#hub .hn-on .hb-head{min-height:0;padding:0;margin:0}
.hn-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:10px 0 8px;padding:4px;border-radius:14px;background:#170e07;
  box-shadow:inset 0 2px 6px rgba(0,0,0,.65),0 1px 0 rgba(255,220,160,.12)}
.hn-tabs button{border:none;border-radius:10px;padding:8px 2px;font-size:14px;font-weight:700;color:#c9b08a;background:transparent;cursor:pointer;letter-spacing:.04em}
.hn-tabs button.on{color:#3a1d05;background:linear-gradient(180deg,#ffe2a0,#f2b552 55%,#de9330);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 3px 0 #a8621a,0 4px 0 #0c0603,0 6px 10px rgba(0,0,0,.5)}
.hn-pane{animation:hnIn .18s ease}
@keyframes hnIn{from{opacity:.4;transform:translateY(4px)}to{opacity:1;transform:none}}
.hn-pane>.hb-main,.hn-pane>.hb-g5{margin-top:0}
.hn-mg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.hn-mg .hn-tile{grid-column:auto!important;width:auto!important;min-height:96px!important;height:96px!important;margin:0!important;padding:8px 6px!important;
  display:flex!important;flex-direction:column!important;justify-content:flex-start!important;align-items:flex-start!important;text-align:left!important;overflow:hidden}
.hn-mg .hn-tile *{max-width:100%}
.hn-mg .hn-tile b,.hn-mg .hn-tile strong,.hn-mg .hn-tile .t{font-size:13px!important;line-height:1.2!important;white-space:normal}
.hn-mg .hn-tile small,.hn-mg .hn-tile span:not(:first-child){font-size:10px!important;line-height:1.25!important}
/* 画面いっぱいに：ホーム画面に追加したアプリ（iPhone）で高さが短くなり、下にすき間ができるのを防ぐ */
#app{position:fixed!important;top:0;left:0;right:0;bottom:0;height:auto!important}
body.hn-hasnav #app{padding-bottom:0!important}
/* 収まらないとき */
#hub .hn-t1 .hb-head{display:none}
#hub .hn-t1 .hn-tabs{margin:6px 0 6px}
#hub .hn-t2 .hb-main{gap:6px!important}#hub .hn-t2 .hb-m{min-height:0!important;height:74px!important}
#hub .hn-t2 .dy-hub button{min-height:0!important;height:66px!important;padding:4px!important}
#hub .hn-t2 .cp-today{margin:4px 0}
/* タイトル：1画面に収める（絵・文はそのまま、大きさと並びだけ） */
#title .t-col{gap:0!important;padding-bottom:10px}
#title .t-hero{margin:0!important;height:clamp(140px,24dvh,200px);overflow:hidden;border-radius:0 0 18px 18px}
#title .t-hero img{width:100%;height:100%;object-fit:cover;object-position:50% 0%}
#title .t-lead{font-size:12px!important;line-height:1.6!important;margin:8px 4px 10px!important;letter-spacing:.02em}
#title .t-lead span{display:inline!important}
#title .t-controw{margin:0 0 4px!important;min-height:0!important}
#title .t-cont{min-height:0!important;height:56px!important;font-size:24px!important;padding:0 26px!important}
#title .t-cont svg{width:34px!important;height:28px!important}
#title .t-laurel:not(.sm){height:30px!important}#title .t-spark{display:none}
#title .t-div{margin:8px 0 8px!important;font-size:12px!important}
#title .t-envs{display:grid!important;grid-template-columns:1fr 1fr;gap:10px!important}
#title .t-env{min-height:0!important;height:clamp(118px,19dvh,150px);padding:10px!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-end!important;gap:4px!important;position:relative;
  background-size:cover!important;background-position:center!important}
#title .t-env .t-badge{position:absolute;top:10px;left:12px;width:28px!important;height:28px!important;font-size:14px!important;border-radius:8px!important;border-width:1.5px!important}
#title .t-env .t-txt{max-width:100%!important;gap:2px!important;width:100%}
#title .t-env .t-txt b{font-size:17px!important;letter-spacing:.02em}
#title .t-env .t-txt small{font-size:10.5px!important;line-height:1.35!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#title .t-env .t-txt small br{display:none}
#title .t-env .t-txt em{font-size:14px!important;padding:2px 12px!important;margin-top:3px}
#title .t-foot{font-size:10.5px!important;margin:10px 0 0!important;line-height:1.5}#title .t-foot .t-laurel{display:none}
/* キッチン：上の段・機材・操作・食材を詰めて、まな板やフライパンの絵を大きく */
body[data-scr=kitchen] #kTop{min-height:0!important;margin:2px 0 3px!important}
body[data-scr=kitchen] .kt3{padding:3px 8px 4px!important}
body[data-scr=kitchen] .kt3-body{gap:6px!important}
body[data-scr=kitchen] .kt3 .btn.sm{min-height:32px!important;padding:2px 12px!important;font-size:13px!important}
body[data-scr=kitchen] .kt3 .cp-more{height:32px!important;width:44px!important;margin-top:0!important}
body[data-scr=kitchen] .nv3-row{margin:0 0 3px!important;min-height:0!important}
body[data-scr=kitchen] .cp-ktabs .tab{min-height:40px!important;padding:2px 1px!important}
body[data-scr=kitchen] .cp-ktabs .tab-ic{width:26px!important;height:18px!important}
body[data-scr=kitchen] .cp-ktabs .tab b{font-size:9.5px!important}
body[data-scr=kitchen] .cp-ktabs .tab span{font-size:8.5px!important}
body[data-scr=kitchen] #kAct{padding:3px 0!important;gap:3px!important;min-height:0!important}
body[data-scr=kitchen] .kb-row{gap:3px!important}
body[data-scr=kitchen] .kb-row .btn.sm,body[data-scr=kitchen] .kb-seg .btn.sm{min-height:28px!important;padding:2px 9px!important;font-size:12px!important}
body[data-scr=kitchen] .kb-row>small,body[data-scr=kitchen] .kb-row>.kb-lab,body[data-scr=kitchen] .kb-row>span:first-child:not(.kb-seg){font-size:10px!important;min-width:0!important;margin-right:1px!important}
body[data-scr=kitchen] .drawer{flex:0 0 27%!important;min-height:170px!important}
body[data-scr=kitchen] #dTabs button{min-height:0!important;height:30px!important;font-size:13px!important}
body[data-scr=kitchen] .ihint{font-size:10.5px!important;margin:0 0 2px!important}
body[data-scr=kitchen] #dl{gap:6px!important;padding:5px 8px!important}
body[data-scr=kitchen] .ingt{min-height:84px!important;padding:5px 3px 4px!important;gap:1px!important;border-radius:12px!important}
body[data-scr=kitchen] .ingt .sw{width:40px!important;height:40px!important}
body[data-scr=kitchen] .ingt b{font-size:12px!important;margin-top:1px!important}
body[data-scr=kitchen] .ingt small{font-size:10px!important}
/* キッチンのお知らせは、上の案内や機材のボタンにかぶせず、絵の下のほうに */
body[data-scr=kitchen] #toast{top:auto!important;bottom:calc(27% + 92px)!important}
body[data-scr=kitchen] #toast>div{font-size:12px!important;padding:6px 12px!important;max-width:86%}
/* C：下のメニュー */
#hnNav{flex:none;margin:0 -10px;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding:6px 6px calc(6px + env(safe-area-inset-bottom));
  background:linear-gradient(180deg,#2e1e11,#1a1008);border-top:1.5px solid #8a6435;box-shadow:0 -6px 16px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,220,160,.2);z-index:40}
#hnNav[hidden]{display:none}
#hnNav button{display:flex;flex-direction:column;align-items:center;gap:2px;border:none;background:none;color:#c9b08a;font-size:10.5px;padding:4px 0;border-radius:10px;cursor:pointer;transition:transform .07s}
#hnNav button .cp-ic{width:24px;height:24px;stroke:#c9a35a}
#hnNav button:active{transform:translateY(2px)}
#hnNav button.on{color:#3a1d05;font-weight:700;background:linear-gradient(180deg,#ffe2a0,#f2b552 55%,#de9330);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 3px 0 #a8621a,0 4px 0 #0c0603}
#hnNav button.on .cp-ic{stroke:#3a2410}
body.hn-hasnav .cartbar{bottom:62px!important}
/* ほかの場所 */
.hn-g h4{margin:6px 0 6px;color:#f2c46a;font-size:13px}
.hn-gi.hn-title{display:block;width:100%;margin:14px 0 4px;padding:12px 4px;font-size:14px}
.hn-gg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px}
.hn-gi{border:1.5px solid #8a6435;border-radius:10px;padding:10px 4px;background:linear-gradient(180deg,#3a2716,#22160e);color:#f6ead6;font-size:12.5px;cursor:pointer;
  box-shadow:inset 0 1px 0 rgba(255,225,170,.25),0 3px 0 #5a3818,0 4px 0 #0c0603}
.hn-gi:active{transform:translateY(3px);box-shadow:0 1px 0 #0c0603}
.hn-gi.on{border-color:#f2b552;color:#ffe2a0}
</style>`);
