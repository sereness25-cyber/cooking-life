/* =========================================================
   COOKING LIFE — ログインボーナス（本物の日付で1日1回・7日でひと回り）
   休んでも最初に戻らず続きから。数値はすべて仮設定（LB_DAYS）
   ========================================================= */
const LB_DAYS = [
  { money: 3000 },
  { items: [['egg', 6, 3], ['milk', 1000, 3], ['butter', 200, 3]] },
  { money: 5000 },
  { items: [['wagyu', 200, 5]] },
  { items: [['soy', 500, 3], ['mirin', 500, 3], ['miso', 500, 3]] },
  { money: 10000 },
  { money: 20000, season: true }
];
const LB_SEASON = {
  春: [['fukinoto', 6, 4], ['asari', 300, 4], ['strawberry', 10, 4]],
  夏: [['ayu', 3, 4], ['tomato', 4, 4], ['basil', 30, 4]],
  秋: [['shiitake', 8, 4], ['ikura', 100, 4], ['uni', 50, 4]],
  冬: [['oyster', 6, 4], ['kani', 200, 4], ['fg_mi', 150, 4]]
};
function lbToday() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function lbState() { if (!S.login) S.login = { last: null, step: 0, total: 0 }; return S.login; }
function lbCanClaim() { return !!S && lbState().last !== lbToday(); }
function lbItems(day) { const D = LB_DAYS[day]; return [...(D.items || []), ...(D.season ? LB_SEASON[season()] || [] : [])].filter(([id]) => ING[id]); }
function lbAmtText(id, amt) { const I = ING[id]; return `${amt}${I.unit}`; }
function lbLabel(day) { const D = LB_DAYS[day]; const it = lbItems(day); return [D.money ? yen(D.money) : '', ...it.map(([id, a]) => `${ING[id].name} ${lbAmtText(id, a)}`)].filter(Boolean).join('・'); }
function lbClaim() {
  const L = lbState(); if (L.last === lbToday()) return null; const day = L.step; const D = LB_DAYS[day];
  if (D.money) S.money += D.money;
  for (const [id, amt, q] of lbItems(day)) invAdd(id, amt, q, 100);
  L.last = lbToday(); L.step = (L.step + 1) % LB_DAYS.length; L.total++; save();
  return day;
}
function lbIcon(day) {
  const it = lbItems(day)[0]; const k = it && (ING_SPR[it[0]] || ING[it[0]].spr); const u = k && sprURL(k);
  return u ? `<img src="${u}" alt="" style="width:34px;height:34px;object-fit:contain">` : `<b style="font-size:20px;color:#f2c063">¥</b>`;
}
function lbModal() {
  const L = lbState(); const cur = L.step;
  const cells = LB_DAYS.map((D, i) => { const done = i < cur, now = i === cur;
    return `<div style="border:1.5px solid ${now ? '#f2c063' : '#5a4330'};border-radius:10px;padding:6px 4px;text-align:center;background:${now ? 'rgba(242,192,99,.14)' : 'rgba(0,0,0,.2)'};opacity:${done ? .5 : 1};${i === 6 ? 'grid-column:span 2;' : ''}">
      <div style="font-size:11px;color:#b9a88f">${i + 1}日目</div><div style="height:38px;display:flex;align-items:center;justify-content:center">${done ? '<b style="font-size:22px;color:#7cc483">✓</b>' : lbIcon(i)}</div>
      <div style="font-size:10px;line-height:1.3">${esc(lbLabel(i))}</div></div>`; }).join('');
  const b = modal(`<h3 style="margin:0">今日のボーナス</h3><p class="muted" style="margin:0">1日1回もらえます（ゲームの中ではなく、本当の日付です）。7日でひと回り。休んでも続きからです。これまで${L.total}回</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${cells}</div>
    <div class="row" style="justify-content:flex-end"><button class="btn hot" data-x="get">受け取る</button></div>`);
  b.querySelector('[data-x=get]').onclick = () => { const d = lbClaim(); closeModal(); if (d != null) toast(`${d + 1}日目のボーナス：${lbLabel(d)}を受け取った！`, 4500); render(); };
}
const _renderHubLB = renderHub;
renderHub = function () { const r = _renderHubLB.apply(this, arguments); if (lbCanClaim() && $('#modal').hidden && !(typeof tutOn === 'function' && tutOn())) lbModal(); return r; };   // 案内中は出さない（案内のあとで出る）
