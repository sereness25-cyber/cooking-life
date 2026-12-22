/* 食品工場：メイン画面をモックアップ準拠に */
const FZ2 = [['原材料加工', 'z_raw'], ['製造', 'z_mfg'], ['保存・加工', 'z_keep'], ['管理', 'z_mng'], ['倉庫', 'z_wh']];
const FTAB_LB = { prod: '製造ライン', dev: '商品開発', eq: '設備管理', qc: '品質管理', pack: 'パッケージ', brand: 'ブランド', stock: '在庫管理', logi: '物流管理', orders: '受注管理', sales: '営業', taste: '試食会', staff: 'スタッフ', fin: '経営分析' };
renderFactory = function (el) {
  const F = FS2(); factoryTick(false);
  if (!F.size) return renderFactoryGate(el);
  ensureLines(); UI.ftab = UI.ftab || 'prod'; const I = FC_IMG;
  const run = F.lines.filter(L => L.batch); const p0 = run[0] && F.products.find(p => p.id === run[0].batch.pid);
  const offers = F.orders.filter(o => o.status === 'offer').length + (F.oem || []).filter(o => o.status === 'offer').length, alerts = F.lines.filter(L => ['原材料不足', '設備異常', '品質異常', '一時停止'].includes(L.status)).length;
  const busyEq = new Set(run.flatMap(L => prodEqs(F.products.find(p => p.id === L.batch.pid))));
  const zone = ([z, ic]) => { if (z === '倉庫') { const n = F.wh.reduce((a, l) => a + l.qty, 0); return `<button class="fz" data-ft="stock"><img src="${I[ic]}" alt=""><b>${z}</b><small>容量無制限・在庫${n}</small></button>`; }
    const L = Object.keys(F.eq).filter(k => FEQ[k] && FEQ[k].zone === z); return `<button class="fz ${L.some(k => busyEq.has(k)) ? 'run' : ''}" data-ft="eq"><img src="${I[ic]}" alt=""><b>${z}</b><small>${L.length ? L.map(k => `<span class="${busyEq.has(k) ? 'on' : ''}">${FEQ[k].em}</span>`).join('') : '（設備なし）'}</small></button>`; };
  const prog = run.length ? run.reduce((a, L) => a + L.batch.prog, 0) / run.length : 0;
  const shipping = F.deliveries.filter(d => d.status === 'shipping').length; const lg = F.log[0];
  el.innerHTML = `<div class="fc fc2">
  <header class="fc2-head" style="background-image:url('${I.head}')"><div class="eyebrow">${FCFG.sizes[F.size].name}・ライン${F.lines.length}本・作業員${F.workers}人</div>
    <div class="fc2-title"><img src="${I.fac}" alt=""><div><h2>${esc(F.name)}</h2><div class="fc2-sub">✕ <span>My Food Factory</span> ✕</div></div></div>
    <div class="fc2-chips"><span class="${run.length ? 'ok' : 'stop'}">${run.length ? `▶ 稼働中 ${run.length}/${F.lines.length}` : '❚❚ 停止中'}</span><span>⚙ ${p0 ? `${esc(p0.name)} ${Math.round(run[0].batch.prog * 100)}%` : '製造なし'}</span>${offers ? `<span class="warn" data-ft="orders">📋 打診 ${offers}</span>` : ''}${alerts ? `<span class="hot" data-ft="prod">⚠ 警告 ${alerts}</span>` : ''}</div></header>
  <section class="fc2-panel"><div class="fz-grid">${FZ2.map(zone).join('')}<img class="fz-gear" src="${I.gear}" alt=""></div>
    <div class="fz-bar"><i style="width:${Math.round(prog * 100)}%"></i></div><div class="fz-truck"><img src="${I.truck}" alt=""> ${F.vehicles.length}台・配送中${shipping}</div></section>
  <div class="fc2-log">🚩 ${lg ? `<small>${lg.day}日目</small> ${esc(lg.t)}` : '通知はありません'}</div>
  <nav class="fc2-tabs">${FTABS.map(([k, n]) => `<button class="${UI.ftab === k ? 'on' : ''}" data-ft="${k}">${I['t_' + k] ? `<img src="${I['t_' + k]}" alt="">` : ''}<b>${n}</b></button>`).join('')}</nav>
  <img class="fc2-bread" src="${I.bread}" alt="">
  <h3 class="fc2-sec">${FTAB_LB[UI.ftab] || ''}</h3>
  <div id="fcBody" class="fc-body"></div></div>`;
  el.querySelectorAll('[data-ft]').forEach(b => b.onclick = () => { UI.ftab = b.dataset.ft; render(); setTimeout(() => { const s = document.querySelector('.fc2-sec'); if (s && b.closest('.fc2-tabs')) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); });
  ({ dev: fDev, prod: fProd, eq: fEq, qc: fQc, pack: fPack, brand: fBrand, stock: fStock, logi: fLogi, orders: fOrders, sales: fSales, taste: fTaste, staff: fStaff, fin: fFin })[UI.ftab]($('#fcBody'));
};
