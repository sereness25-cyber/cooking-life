/* =========================================================
   COOKING LIFE — 左はしから右へなぞると、ひとつ前の画面に戻る
   ・ポップアップが開いていれば、まずそれを閉じる
   ・調理台（キッチンの canvas）の上から始めたときは戻らない（切る・動かすを優先）
   ========================================================= */
UI.hist = UI.hist || [];
let _swBack = false;
const _goSW = go;
go = function (sc) {
  if (!_swBack && UI.screen && sc !== UI.screen && UI.screen !== 'title') { UI.hist.push(UI.screen); if (UI.hist.length > 30) UI.hist.shift(); }
  if (sc === 'title') UI.hist = [];
  return _goSW.apply(this, arguments);
};
function goBack() {
  const m = $('#modal');
  if (m && !m.hidden) { closeModal(); return true; }
  if (!UI.screen || UI.screen === 'title') return false;
  let to = UI.hist.pop(); while (to && to === UI.screen) to = UI.hist.pop();
  if (!to) { if (UI.screen === 'hub') return false; to = 'hub'; }
  _swBack = true; try { go(to); } finally { _swBack = false; }
  return true;
}
(function () {
  const EDGE = 24, NEED = 70;
  let st = null, ind = null;
  const show = dx => {
    if (!ind) { ind = document.createElement('div'); ind.id = 'swBack'; ind.textContent = '‹'; document.body.appendChild(ind); }
    const t = Math.min(1, dx / NEED); ind.style.opacity = String(.25 + t * .75); ind.style.transform = `translate(${Math.min(dx, NEED) * .6 - 30}px,-50%) scale(${.7 + t * .3})`; ind.classList.toggle('ok', t >= 1);
  };
  const hide = () => { if (ind) { ind.remove(); ind = null; } };
  document.addEventListener('touchstart', e => {
    st = null; if (e.touches.length !== 1) return; const t = e.touches[0];
    if (t.clientX > EDGE || !UI.screen || UI.screen === 'title') return;
    if (e.target.closest && e.target.closest('canvas, input, textarea, select, [type=range]')) return;   // 調理台などの上では戻らない
    const cv = UI.screen === 'kitchen' && document.querySelector('#cv'); if (cv) { const r = cv.getBoundingClientRect(); if (t.clientY >= r.top && t.clientY <= r.bottom) return; }   // キッチンは、台の高さのところでは戻らない
    st = { x: t.clientX, y: t.clientY, dx: 0, ok: true };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!st) return; const t = e.touches[0]; const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dy) > 30 && Math.abs(dy) > dx) { st = null; hide(); return; }   // たてになぞったら、スクロールにまかせる
    st.dx = dx; st.dy = dy; if (dx > 8) { show(dx); if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (!st) return; const s = st; st = null; hide();
    if (s.dx >= NEED && Math.abs(s.dy || 0) < s.dx * .6) { goBack(); }
  });
  document.addEventListener('touchcancel', () => { st = null; hide(); });
})();
// どの画面も、画面ぜんたいが横にずれないようにする（タブの横スクロールはそのまま）
addEventListener('scroll', e => { const t = e.target; if (t === document || t === document.documentElement || t === document.body) { if (scrollX) scrollTo(0, scrollY); return; } if (t.classList && t.classList.contains('scroll') && t.scrollLeft) t.scrollLeft = 0; }, true);
// ひとつ前の画面に戻ったとき、前にいたスクロール位置に戻す
UI.scrollMem = UI.scrollMem || {};
function _scroller() { for (const q of ['#hub', '#main .scroll', '.scroll']) for (const e of document.querySelectorAll(q)) if (e.getClientRects().length && !e.hidden) return e; return document.scrollingElement || document.body; }
const _goSM = go;
go = function (sc) {
  const from = UI.screen; const el = _scroller();
  if (from && sc !== from && el) UI.scrollMem[from] = el.scrollTop;
  const back = _swBack, r = _goSM.apply(this, arguments);
  if ((back || sc === 'hub') && sc !== from && UI.scrollMem[sc] != null) { const y = UI.scrollMem[sc]; const put = () => { const e = _scroller(); if (e) e.scrollTop = y; }; put(); requestAnimationFrame(put); setTimeout(put, 120); setTimeout(put, 400); }
  return r;
};
