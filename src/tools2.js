/* =========================================================
   COOKING LIFE — 「調理器具・設備」と「設備の拡張」を一つの画面に
   上のタブで「調理器具」「設備の拡張」を切りかえる（ホームの入口も一つに）
   ========================================================= */
const _renderToolsT2 = renderTools, _renderLayoutT2 = renderLayout;
function t2Render(el) {
  const tab = UI.toolTab || 'tools';
  el.innerHTML = `<div class="eyebrow">包丁・フライパン・計測器・厨房とお店の設備</div><h2>調理器具・設備</h2>
  <div class="t2-tabs"><button class="${tab === 'tools' ? 'on' : ''}" data-t2="tools">🔪 調理器具<small>包丁・フライパン・計測器</small></button><button class="${tab === 'facil' ? 'on' : ''}" data-t2="facil">🏗️ 設備の拡張<small>保管庫・作業台・オーブン など</small></button></div>
  <div id="t2Body"></div>`;
  el.querySelectorAll('[data-t2]').forEach(b => b.onclick = () => { UI.toolTab = b.dataset.t2; t2Render(el); const s = el.closest('.scroll') || document.querySelector('#main .scroll'); if (s) s.scrollTop = 0; });
  const body = el.querySelector('#t2Body');
  if (tab === 'facil') { _renderLayoutT2(body); const h = body.querySelector('h2'); if (h) h.remove(); const e = body.querySelector('.eyebrow'); if (e) e.remove(); }
  else { renderTools(body); }
}
renderTools = function (el) {
  if (el && el.id === 't2Body') { _renderToolsT2(el); const h = el.querySelector('h2'); if (h) h.remove(); return; }
  return t2Render(el);
};
renderLayout = function (el) {
  if (el && el.id === 't2Body') return _renderLayoutT2(el);
  UI.toolTab = 'facil'; return t2Render(el);
};
SCREEN_NAME.layout = '調理器具・設備';
document.head.insertAdjacentHTML('beforeend', `<style>
.t2-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0 4px}
.t2-tabs button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;border-radius:14px;border:1.5px solid rgba(242,181,82,.45);background:rgba(0,0,0,.2);color:#f3e2c2;font-weight:800;font-size:15px;font-family:inherit;cursor:pointer}
.t2-tabs button small{font-size:10.5px;font-weight:500;opacity:.75}
.t2-tabs button.on{background:linear-gradient(#f7cd78,#e9a640);color:#2a1a0c;border-color:#ffe2a0;box-shadow:0 0 12px rgba(242,181,82,.35)}
</style>`);
