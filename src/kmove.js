/* =========================================================
   COOKING LIFE — 「移す」を見やすく・押しやすく
   食材を選ぶと、調理台のすぐ下に「移す」「する」の欄が出る（調理台には重ねない。食材が隠れないように）
   下の「選んだ食材」欄の「移す」列は消す（下に隠れて見えなくなることがあったため）
   ========================================================= */
const KM_NAME = { board: 'まな板', sushi: '寿司台', bowl: 'ボウル', pan: 'フライパン', pot: '鍋', oven: 'オーブン', plate: '皿' };
function kmBuild() {
  const wrap = document.getElementById('cvwrap'); const old = document.getElementById('kMove');
  const sel = document.getElementById('kSel');
  const bs = sel && !sel.hidden ? [...sel.querySelectorAll('[data-a^="to_"]')] : [];
  if (!wrap || !bs.length || !UI.sel || !UI.sel.size) { if (old) old.remove(); if (sel) sel.classList.remove('km-hide'); return; }
  const n = UI.sel.size;
  const tiles = bs.map(b => {
    const st = b.dataset.a.slice(3); const tab = document.querySelector(`#kTabs [data-st="${st}"]`); const img = tab && tab.querySelector('img');
    const nm = KM_NAME[st] || b.textContent.trim();
    return `<button class="km-t" data-km="${b.dataset.a}" ${b.disabled ? 'disabled' : ''}>${img ? `<img src="${img.src}" alt="">` : ''}<span>${nm}</span></button>`;
  }).join('');
  // 「する」（洗う・分ける・保存・捨てる…）も、ここに出す（下の欄は隠れることがあるので）
  const acts = [...sel.querySelectorAll('.bar button')].filter(b => !/^to_/.test(b.dataset.a || '') && !b.closest('.km-off'));
  const actH = acts.map((b, i) => `<button class="km-a ${b.className.includes('hot') || b.dataset.a === 'discard' ? 'hot' : ''}" data-kmi="${i}" ${b.disabled ? 'disabled' : ''}>${esc(b.textContent.trim())}</button>`).join('');
  const info = sel.querySelector('.info');
  const html = `<div class="km-h"><b>選んだ ${n}品</b><span class="km-info">${info ? info.innerHTML : ''}</span><button class="km-x" data-kmx aria-label="選ぶのをやめる">×</button></div>
    <div class="km-row"><span class="km-lab">移す</span><div class="km-g">${tiles}</div></div>${actH ? `<div class="km-row"><span class="km-lab">する</span><div class="km-acts">${actH}</div></div>` : ''}`;
  const el = old || Object.assign(document.createElement('div'), { id: 'kMove' });
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html;
    el.querySelectorAll('[data-km]').forEach(t => t.onclick = e => { e.stopPropagation(); const b = document.querySelector(`#kSel [data-a="${t.dataset.km}"]`); if (b) b.click(); });
    el.querySelectorAll('[data-kmi]').forEach(t => t.onclick = e => { e.stopPropagation(); const b = acts[+t.dataset.kmi]; if (b) b.click(); });
    el.querySelector('[data-kmx]').onclick = e => { e.stopPropagation(); UI.sel.clear(); updateKitchen(); }; }
  else el.querySelectorAll('[data-kmi]').forEach(t => t.onclick = e => { e.stopPropagation(); const b = acts[+t.dataset.kmi]; if (b) b.click(); });
  sel.classList.add('km-hide');
  el.style.setProperty('--kmn', Math.min(bs.length, 7));
  if (!old || el.previousElementSibling !== wrap) wrap.after(el);   // 調理台の上には重ねず、すぐ下に出す（食材が隠れないように）
  // 下の欄の「移す」列は隠す
  bs.forEach(b => { const row = b.closest('.kb-row'); if (row) row.classList.add('km-off'); });
}
const _updateSelKM = updateSel;
updateSel = function () { const r = _updateSelKM.apply(this, arguments); try { kmBuild(); } catch (e) { console.error(e); } return r; };
const _refreshSelKM = refreshSel;
refreshSel = function () { const r = _refreshSelKM.apply(this, arguments); const i = document.querySelector('#kSel .info'), k = document.querySelector('#kMove .km-info'); if (i && k) k.innerHTML = i.innerHTML; return r; };
const _updateKitchenKM = updateKitchen;
updateKitchen = function () { const r = _updateKitchenKM.apply(this, arguments); try { kmBuild(); } catch (e) { console.error(e); } return r; };
document.head.insertAdjacentHTML('beforeend', `<style>
#kMove{position:relative;flex:0 0 auto;margin:6px 0 2px;background:rgba(30,18,8,.92);border:1.5px solid #e2b765;border-radius:12px;padding:3px 5px 4px;box-shadow:0 3px 10px rgba(0,0,0,.35)}
#kMove .km-row{display:flex;align-items:center;gap:4px;margin-top:3px}#kMove .km-row>.km-lab{flex:0 0 auto;width:30px;text-align:center;padding:0}#kMove .km-row>.km-g,#kMove .km-row>.km-acts{flex:1;min-width:0}
#kMove .km-h{display:flex;align-items:center;gap:6px;padding:0 2px 3px;min-width:0}#kMove .km-h b{color:#ffd98a;font-size:12px;flex:none}
#kMove .km-info{flex:1;min-width:0;font-size:10.5px;color:#e3d1b0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#kMove .km-info *{font-size:10.5px!important;padding:0 4px!important;margin:0 2px 0 0!important;min-height:0!important;line-height:1.5}
#kMove .km-x{flex:none;width:26px;height:26px;border-radius:50%;border:1px solid #8a6a3a;background:#2e1c0d;color:#fbe3b0;font-size:14px;line-height:1;padding:0}
#kMove .km-lab{font-size:10.5px;color:#cfae7a;padding:2px 3px}#kMove .km-lab small{font-size:9.5px}
#kMove .km-acts{display:flex;flex-wrap:wrap;gap:4px}#kMove .km-a{flex:1 1 auto;min-width:52px;padding:4px 8px;border-radius:999px;border:1.5px solid #c99a4c;background:#3a2412;color:#fbe3b0;font-size:12px;font-weight:700}
#kMove .km-a.hot{border-color:#c0574a;background:#4a1d16}#kMove .km-a:disabled{opacity:.4}
#kSel.km-hide{display:none!important}
#kMove .km-g{display:grid;grid-template-columns:repeat(var(--kmn,6),1fr);gap:4px}
#kMove .km-t{display:flex;flex-direction:column;align-items:center;gap:0;padding:3px 0 2px;min-width:0;border-radius:9px;border:1.5px solid #8a6a3a;background:linear-gradient(#4a2f17,#2e1c0d);color:#fbe3b0;font-size:10px;white-space:nowrap;letter-spacing:-.02em;font-weight:800;cursor:pointer}
#kMove .km-t img{width:30px;height:18px;object-fit:contain}
#kMove .km-t:active{transform:scale(.96);background:linear-gradient(#f3c26b,#d99a3a);color:#2a1a0c}
#kMove .km-t:disabled{opacity:.4}
.kb-row.km-off{display:none!important}
.stage:has(#kMove) .cvwrap{min-height:150px!important}
</style>`);
