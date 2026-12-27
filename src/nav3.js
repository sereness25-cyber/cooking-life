/* =========================================================
   COOKING LIFE — キッチン・レストランから、カフェ・バーへすぐ行ける
   ・キッチン：機材のタブの左に「☕ カフェ」
   ・レストラン：「営業を開始…」の下に「☕ カフェ・バーへ」
   ========================================================= */
const _updateTabsNV3 = updateTabs;
updateTabs = function () {
  const r = _updateTabsNV3.apply(this, arguments);
  const t = $('#kTabs');
  if (t && !t.parentElement.classList.contains('nv3-row')) {
    const w = document.createElement('div'); w.className = 'nv3-row'; t.parentElement.insertBefore(w, t);
    const b = document.createElement('button'); b.className = 'nv3-cafe'; b.title = 'カフェ・バーへ'; b.innerHTML = '☕<small>カフェ</small>'; b.onclick = () => go('cafe');
    w.appendChild(b); w.appendChild(t);
  }
  return r;
};
const _renderRestNV3 = renderRest;
renderRest = function (el) {
  const r = _renderRestNV3.apply(this, arguments);
  const sv = el.querySelector('#svc');
  if (sv && !el.querySelector('#nv3cafe')) {
    const col = document.createElement('div'); col.className = 'nv3-col'; sv.parentElement.insertBefore(col, sv); col.appendChild(sv);
    col.insertAdjacentHTML('beforeend', '<button class="btn sm" id="nv3cafe">☕ カフェ・バーへ</button>');
    col.querySelector('#nv3cafe').onclick = () => go('cafe');
  } else if (!sv && !el.querySelector('#nv3cafe')) {
    const h2 = el.querySelector('h2'); if (h2) h2.insertAdjacentHTML('afterend', '<button class="btn sm" id="nv3cafe" style="margin:6px 0">☕ カフェ・バーへ</button>'); const b = el.querySelector('#nv3cafe'); if (b) b.onclick = () => go('cafe');
  }
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.nv3-row{display:flex;gap:6px;align-items:stretch;min-width:0}.nv3-row > #kTabs{flex:1;min-width:0}
.nv3-cafe{flex:none;width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;border-radius:14px;border:1.5px solid rgba(226,183,101,.55);background:linear-gradient(180deg,#3a2a18,#22170c);color:#f6ead6;font-size:18px;line-height:1.1;cursor:pointer;font-family:inherit;padding:2px 0}
.nv3-cafe small{font-size:10px;color:#e2b765;font-weight:700}
.nv3-col{display:flex;flex-direction:column;gap:6px;align-items:stretch}
</style>`);
