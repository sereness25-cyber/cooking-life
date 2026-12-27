/* =========================================================
   COOKING LIFE — 冷蔵庫・在庫をわかりやすく
   ・上に「冷蔵庫のようす」：食材の数・早めに使うもの・傷んだもの・加工中と、
     「次にやること」（まとめて捨てる／まとめて冷凍／入れる場所を直す／広げる／買い出し）
   ・食材さがし（名前で絞りこむ）
   ・各棚は、早く使うべきものから順に並べ、「あと約N日」と置き場所の注意を出す
   ・タブに、早めに使うものの数の印
   ========================================================= */
const IV3_LOC = { fridge: '冷蔵庫', freezer: '冷凍庫', room: '常温棚' };
function iv3Rate(l) { const I = ING[l.id] || {}; const shelf = l.dish ? 3 : (I.shelf || 30); let m = 1; if (l.loc === 'freezer') m = .06; else if (l.loc === 'room' && I.store === 'fridge') m = 3.5; else if (l.loc === 'fridge' && I.store === 'room') m = .8; return 100 / shelf * m * (l.dish ? 1 : .9); }
function iv3Days(l) { if (l.fresh < 25) return 0; return Math.max(1, Math.ceil((l.fresh - 25) / Math.max(.01, iv3Rate(l)))); }
function iv3Name(l) { return l.dish ? l.dish.name : (ING[l.id] || {}).name || l.id; }
function iv3Wrong(l) { const I = ING[l.id] || {}; return !l.dish && l.loc === 'room' && I.store === 'fridge'; }
function iv3Info() {
  const L = S.inv.filter(l => !(ING[l.id] || {}).free);
  const bad = L.filter(l => l.fresh < 25), soon = L.filter(l => l.fresh >= 25 && l.loc !== 'freezer' && iv3Days(l) <= 2), wrong = L.filter(iv3Wrong);
  const full = Object.keys(IV3_LOC).filter(k => CAP[k] && storageUse(k) / CAP[k] > .9);
  return { L, bad, soon, wrong, full };
}
function iv3Step() {
  const f = iv3Info(); const names = a => a.slice(0, 2).map(iv3Name).join('・') + (a.length > 2 ? ` ほか${a.length - 2}品` : '');
  if (f.bad.length) return { t: `傷んだ食材が ${f.bad.length}品あります`, d: `${names(f.bad)}。料理に使うと味が落ち、おなかをこわすこともあります。`, b: 'まとめて捨てる', act: 'delbad', warn: 1 };
  if (f.wrong.length) return { t: '常温に置くと傷みやすい食材があります', d: `${names(f.wrong)}は冷蔵の食材です。常温棚だと3倍以上の速さで傷みます。`, b: '冷蔵庫へ移す', act: 'fixloc', warn: 1 };
  if (f.soon.length) return { t: `早めに使いたい食材が ${f.soon.length}品`, d: `${names(f.soon)}は、あと1〜2日で傷みます。今日使うか、冷凍庫へ移すと長持ちします（解凍すると食感が少し落ちます）。`, b: 'まとめて冷凍', act: 'freeze', b2: 'キッチンで使う', act2: 'kitchen' };
  if (f.full.length) return { t: `${f.full.map(k => IV3_LOC[k]).join('・')}がいっぱいに近いです`, d: '入りきらない食材は買えません。「設備の拡張」で保管庫を大きくできます。', b: '設備の拡張へ', act: 'layout' };
  if (f.L.filter(l => !l.dish && (ING[l.id] || {}).kind !== 'season').length < 3) return { t: '食材を買いに行こう', d: '料理に使う食材が少なくなっています。食材ショップや市場で買えます。', b: '食材ショップへ', act: 'shop' };
  return { t: '冷蔵庫は順調です', d: '傷みそうな食材はありません。食材をタップすると、移動・加工・廃棄ができます。', b: 'キッチンへ', act: 'kitchen' };
}
function iv3Card() {
  const f = iv3Info(); const st = iv3Step(); const proc = S.processing.length;
  return `<div class="iv3-kpi"><div><small>食材</small><b>${f.L.length}品</b></div><div class="${f.soon.length ? 'w' : ''}"><small>早めに使う</small><b>${f.soon.length}品</b></div><div class="${f.bad.length ? 'b' : ''}"><small>傷んだ</small><b>${f.bad.length}品</b></div><div><small>加工中</small><b>${proc}件</b></div></div>
  <div class="iv3-next"><div class="iv3-tx"><small>次にやること</small><h4 class="${st.warn ? 'warn' : ''}">${esc(st.t)}</h4><p>${esc(st.d)}</p></div><div class="iv3-bs"><button class="btn sm pri" data-iv3="${st.act}">${esc(st.b)}</button>${st.b2 ? `<button class="btn sm" data-iv3="${st.act2}">${esc(st.b2)}</button>` : ''}</div></div>
  <input class="iv3-q" id="iv3q" type="search" placeholder="🔍 食材をさがす（名前）" value="${esc(UI.iv3q || '')}">`;
}
function iv3Act(a, el) {
  const f = iv3Info();
  if (a === 'kitchen') return go('kitchen'); if (a === 'shop') return go('shop'); if (a === 'layout') { UI.toolTab = 'facil'; return go('layout'); }
  if (a === 'delbad') return confirmBox(`傷んだ食材 ${f.bad.length}品を捨てますか？`, '捨てる', () => { for (const l of f.bad) S.inv.splice(S.inv.indexOf(l), 1); S.waste = (S.waste || 0) + f.bad.length; toast(`${f.bad.length}品を捨てた`); save(); renderInv(el); });
  if (a === 'fixloc') { for (const l of f.wrong) l.loc = 'fridge'; toast(`${f.wrong.length}品を冷蔵庫へ移した`); save(); return renderInv(el); }
  if (a === 'freeze') { let n = 0, skip = 0; for (const l of f.soon) { const w = l.dish ? l.dish.w : (ING[l.id].unit === 'g' || ING[l.id].unit === 'ml' ? l.amt : l.amt * (ING[l.id].unitW || 100)); if (CAP.freezer && storageUse('freezer') + w > CAP.freezer) { skip++; continue; } l.loc = 'freezer'; n++; } toast(n ? `${n}品を冷凍庫へ移した${skip ? `（${skip}品は入りきらない）` : ''}` : '冷凍庫に入りきりません'); save(); return renderInv(el); }
}
const _renderInvIV3 = renderInv;
renderInv = function (el) {
  const r = _renderInvIV3.apply(this, arguments);
  // 各棚：早く使うものから並べ、あと何日・置き場所の注意
  const byUid = {}; for (const l of S.inv) byUid[l.uid] = l;
  el.querySelectorAll('.section').forEach(sec => {
    const list = sec.querySelector('.list'); if (!list) return; const items = [...list.querySelectorAll(':scope > .item')]; let any = false;
    const rows = items.map(it => { const b = it.querySelector('[data-mv],[data-del]'); const uid = b ? +(b.dataset.mv || b.dataset.del).split(':')[0] : null; const l = uid != null ? byUid[uid] : null; return { it, l }; }).filter(x => x.l);
    if (!rows.length) return;
    rows.sort((a, b) => a.l.fresh - b.l.fresh || iv3Days(a.l) - iv3Days(b.l));
    for (const { it, l } of rows) {
      any = true; list.appendChild(it); it.dataset.iv3n = iv3Name(l);
      const s = it.querySelector('.s'); if (!s) continue; const d = iv3Days(l);
      const tag = l.fresh < 25 ? '<span class="iv3-t b">傷んでいます</span>' : l.loc === 'freezer' ? '<span class="iv3-t c">冷凍中</span>' : d <= 2 ? `<span class="iv3-t w">あと約${d}日</span>` : `<span class="iv3-t">あと約${d}日</span>`;
      s.insertAdjacentHTML('beforeend', ' ' + tag + (iv3Wrong(l) ? ' <span class="iv3-t w">冷蔵がおすすめ</span>' : ''));
      if (l.fresh < 25) it.classList.add('iv3-bad'); else if (l.loc !== 'freezer' && d <= 2) it.classList.add('iv3-soon');
    }
  });
  // 上の「冷蔵庫のようす」（説明の段落のあとに置く）
  const scr = el.querySelector('#scr') || el; const h2 = scr.querySelector('h2'); const p = h2 && h2.nextElementSibling && h2.nextElementSibling.matches('p.muted') ? h2.nextElementSibling : h2;
  if (p) p.insertAdjacentHTML('afterend', `<div class="iv3" id="iv3">${iv3Card()}</div>`);
  const box = el.querySelector('#iv3');
  if (box) {
    box.querySelectorAll('[data-iv3]').forEach(b => b.onclick = () => iv3Act(b.dataset.iv3, el));
    const q = box.querySelector('#iv3q'); const apply = () => { const v = (UI.iv3q || '').trim(); el.querySelectorAll('[data-iv3n]').forEach(it => it.style.display = !v || it.dataset.iv3n.includes(v) ? '' : 'none'); };
    q.oninput = () => { UI.iv3q = q.value; apply(); }; apply();
  }
  // タブに「早めに使う」の数の印（タブは描いたあとに作られる）
  requestAnimationFrame(() => { const f = iv3Info(); const keys = ['fridge', 'freezer', 'room'];
    el.querySelectorAll('.ux-sectabs [data-sx]').forEach(b => { const k = keys[+b.dataset.sx]; const n = S.inv.filter(l => l.loc === k && (l.fresh < 25 || (k !== 'freezer' && iv3Days(l) <= 2))).length; b.querySelector('.iv3-dot')?.remove(); if (n) b.insertAdjacentHTML('beforeend', `<span class="iv3-dot">${n}</span>`); }); });
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.iv3{margin:10px 0 12px;background:linear-gradient(180deg,#3a2a18,#22170c);border:2px solid #e2b765;border-radius:16px;padding:10px 12px;box-shadow:0 0 14px rgba(242,181,82,.2)}
.iv3-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-bottom:8px}
.iv3-kpi div{display:flex;flex-direction:column;align-items:center;background:rgba(0,0,0,.22);border-radius:10px;padding:4px 2px}.iv3-kpi small{font-size:10.5px;color:#bba27a}.iv3-kpi b{font-size:15px}
.iv3-kpi .w b{color:#f2b552}.iv3-kpi .b b{color:#ff7a66}
.iv3-next{display:flex;gap:10px;align-items:center}.iv3-tx{flex:1;min-width:0}.iv3-tx small{color:#e2b765;font-weight:800;font-size:11px}
.iv3-tx h4{margin:1px 0 2px;font-size:15px;color:#fff2d6}.iv3-tx h4.warn{color:#ffb09e}.iv3-tx p{margin:0;font-size:12px;color:#d8c4a0;line-height:1.45}
.iv3-bs{display:flex;flex-direction:column;gap:6px;flex:none;max-width:42%}.iv3-bs .btn{white-space:normal;line-height:1.25}
.iv3-q{width:100%;box-sizing:border-box;margin-top:10px;padding:9px 12px;border-radius:12px;border:1.5px solid rgba(242,181,82,.45);background:rgba(0,0,0,.3);color:#f6ead6;font-size:14px;font-family:inherit}
.iv3-t{display:inline-block;font-size:10.5px;border-radius:999px;padding:0 7px;border:1px solid rgba(255,255,255,.2);color:#d8c4a0;margin-left:2px;white-space:nowrap}
.iv3-t.w{border-color:#f2b552;color:#f2b552}.iv3-t.b{border-color:#ff7a66;color:#ff7a66}.iv3-t.c{border-color:#7cc0e8;color:#9fd3f2}
.item.iv3-soon{border-color:rgba(242,181,82,.75)!important}.item.iv3-bad{border-color:rgba(255,122,102,.8)!important;background:rgba(120,30,20,.18)}
.iv3-dot{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;border-radius:8px;background:#e5533d;color:#fff;font-size:10px;font-weight:800;margin-left:4px;padding:0 3px}
</style>`);
