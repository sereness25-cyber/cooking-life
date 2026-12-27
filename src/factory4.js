/* =========================================================
   COOKING LIFE — 食品工場をわかりやすく（「次にやること」・止まっている理由・管理アイコンに印）
   factoryui2.js / uikit.js の renderFactory の外側にかぶせる
   ========================================================= */
function fc4Open(tab) { UI.ftab = tab; UI.ftabOpen = true; render(); }
function fc4Step() {
  const F = FS2(); const fin = F.products.filter(p => p.versions.some(v => v.final));
  const alert = F.lines.find(L => ['原材料不足', '設備異常', '品質異常', '一時停止'].includes(L.status));
  if (!F.products.length) return { n: 1, t: '商品を開発しよう', d: '工場で作る商品（パン・ソース・冷凍食品など）を決めます。「商品開発」でジャンルを選び、材料と分量を決めます。', b: '商品開発を開く', tab: 'dev' };
  if (!fin.length) return { n: 2, t: 'レシピを確定しよう', d: `「${F.products[0].name}」のレシピがまだ試作です。安全基準OKになったら「製品版として確定」を押すと、製造できるようになります。`, b: '商品開発を開く', tab: 'dev' };
  const lack = [...new Set(fin.flatMap(p => prodEqs(p)).filter(k => !F.eq[k]))];
  if (lack.length) return { n: 3, t: '設備をそろえよう', d: `製造に必要な設備がありません：${lack.slice(0, 3).map(k => FEQ[k].name).join('・')}${lack.length > 3 ? ' ほか' : ''}。「設備管理」で買えます。`, b: '設備管理を開く', tab: 'eq' };
  const p = fin[0]; const ver = p.versions.filter(v => v.final).pop(); const sh = shortages(p, ver, 100);
  const jobs = F.jobs.filter(j => ['waiting', 'running'].includes(j.status) || (j.status !== 'done' && j.status !== 'stopped' && j.done < j.qty));
  if (alert) return { n: alert.status === '原材料不足' ? 4 : 5, t: `ラインが止まっています（${alert.status}）`, d: alert.status === '原材料不足' ? '原材料が足りません。「在庫管理」で発注するか、冷蔵庫・農場などから搬入しましょう。' : '「製造管理」でラインの様子を確かめましょう。', b: alert.status === '原材料不足' ? '在庫管理を開く' : '製造管理を開く', tab: alert.status === '原材料不足' ? 'stock' : 'prod' };
  if (sh.length && !F.lines.some(L => L.batch)) return { n: 4, t: '原材料を用意しよう', d: `「${p.name}」100個分には、${sh.slice(0, 3).map(([id, a]) => `${ING[id].name} ${r1(a)}${ING[id].unit}`).join('・')} が足りません。「在庫管理」で発注できます。`, b: '在庫管理を開く', tab: 'stock' };
  if (!jobs.length && !F.lines.some(L => L.batch)) return { n: 5, t: '製造を指示しよう', d: `「製造管理」で、作る商品と数を指示します。原材料と設備がそろっていれば、ラインが動き出します。`, b: '製造管理を開く', tab: 'prod' };
  const offers = F.orders.filter(o => o.status === 'offer').length; const acc = F.orders.filter(o => o.status === 'accepted').length;
  const stock = F.wh.reduce((a, l) => a + l.qty, 0);
  if (offers) return { n: 6, t: '注文が来ています', d: `取引先から注文の打診が ${offers}件。受けるかどうか決めましょう。`, b: '受注管理を開く', tab: 'orders' };
  if (acc && stock) return { n: 6, t: '注文の品を出荷しよう', d: `受けた注文が ${acc}件。倉庫の在庫から出荷できます（配送車が必要）。`, b: '受注管理を開く', tab: 'orders' };
  if (stock && !F.customers.some(c => c.status === 'active') && !F.contracts.length) return { n: 6, t: '売り先を見つけよう', d: `倉庫に製品が ${stock}個 あります。「営業」で取引先をまわると、注文が来るようになります。`, b: '営業を開く', tab: 'sales' };
  const run = F.lines.filter(L => L.batch);
  return { n: 6, t: run.length ? '製造中です' : '順調です', d: run.length ? '時間がたつと製造が進みます。できた製品は倉庫に入り、注文に合わせて出荷します。1日を終えると、注文や配送も進みます。' : '新しい商品の開発や、営業で売り先を広げましょう。', b: '1日を終える', tab: 'endday' };
}
const _renderFactoryF4 = renderFactory;
renderFactory = function (el) {
  _renderFactoryF4(el);
  const F = FS2(); if (!F.size) return;
  const st = fc4Step(); const names = ['開発', '確定', '設備', '原材料', '製造', '販売'];
  const log = el.querySelector('.fc2-log');
  const card = `<div class="r3-next"><div class="r3-steps">${names.map((n, i) => `<span class="${i + 1 < st.n ? 'done' : i + 1 === st.n ? 'now' : ''}"><b>${i + 1 < st.n ? '✓' : i + 1}</b>${n}</span>`).join('')}</div>
    <div class="r3-body"><div><small>次にやること</small><h4>${st.t}</h4><p>${st.d}</p></div><button class="btn pri" data-f4="${st.tab}">${st.b}</button></div></div>`;
  const hd = el.querySelector('.fc2-head'); if (hd) hd.insertAdjacentHTML('afterend', card); else if (log) log.insertAdjacentHTML('afterend', card);
  el.querySelectorAll('[data-f4]').forEach(b => b.onclick = e => { e.stopPropagation(); const t = b.dataset.f4; if (t === 'endday') return confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', endDay); fc4Open(t); });
  // 管理アイコン：次に開くものを光らせる・注文や問題の数
  const offers = F.orders.filter(o => o.status === 'offer').length; const alerts = F.lines.filter(L => ['原材料不足', '設備異常', '品質異常', '一時停止'].includes(L.status)).length;
  el.querySelectorAll('.fc2-tabs [data-ft]').forEach(b => {
    const k = b.dataset.ft; if (k === st.tab) b.classList.add('fc4-now');
    const n = k === 'orders' ? offers : k === 'prod' ? alerts : 0; if (n) b.insertAdjacentHTML('beforeend', `<i class="fc4-badge">${n}</i>`);
  });
  // よく使う4つを先に
  const tabs = el.querySelector('.fc2-tabs');
  if (tabs) { const order = ['prod', 'stock', 'orders', 'sales', 'dev', 'eq']; [...order].reverse().forEach(k => { const b = tabs.querySelector(`[data-ft="${k}"]`); if (b) tabs.prepend(b); }); }
  const hint = el.querySelector('.ux-fhint small'); if (hint) hint.textContent = '光っているのが次に使うもの';
};
(() => { const s = document.createElement('style'); s.textContent = `
.fc2-tabs [data-ft]{position:relative}
.fc2-tabs .fc4-now{box-shadow:0 0 0 2px #f2b552,0 0 12px rgba(242,181,82,.7)!important;animation:fc4p 1.6s infinite}
@keyframes fc4p{50%{box-shadow:0 0 0 2px #f2b552,0 0 4px rgba(242,181,82,.3)}}
.fc4-badge{position:absolute;top:2px;right:4px;min-width:18px;height:18px;border-radius:9px;background:#e45a3d;color:#fff;font-style:normal;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}
`; document.head.appendChild(s); })();
