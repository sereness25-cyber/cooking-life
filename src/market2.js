/* =========================================================
   COOKING LIFE — 市場を使いやすく
   ・出品の画面（絵のカード・＋−・もうけがいちばん大きい値段・どの市場がよいか）
   ・おまかせ出品（冷蔵庫の料理をまとめて出す）
   ・売れたらお知らせ／一日の締めに市場の売上
   ・売り切れの表示ともう一度出品
   ・次にすることの案内と「？」の説明
   ========================================================= */

/* ---------- 出品できるもの（同じ料理・同じ食材はひとまとめ） ---------- */
function mkLotIcon(l) {
  let k = null;
  if (l.dish) { const r = RECIPES.find(x => x.name === l.dish.name) || RECIPES.find(x => l.dish.name.startsWith(x.name)); k = r ? recipeSpr(r.id) : null; }
  if (!k) k = ING_SPR[l.id];
  return k ? sprURL(k) : null;
}
function mkGroups() {
  const out = []; const by = {};
  for (const l of S.inv) {
    if (l.rem) continue;
    if (l.dish) { const g = by['d:' + l.dish.name] || (by['d:' + l.dish.name] = { k: 'd:' + l.dish.name, dish: true, name: l.dish.name, lots: [], n: 0 }); g.lots.push(l); g.n++; continue; }
    if (isSeason(l.id) || !ING[l.id] || ING[l.id].anat) continue;
    const g = by['i:' + l.id] || (by['i:' + l.id] = { k: 'i:' + l.id, dish: false, name: ING[l.id].name, lots: [], amt: 0 }); g.lots.push(l); g.amt += l.amt;
  }
  for (const g of Object.values(by)) {
    g.l = g.lots.slice().sort((a, b) => b.fresh - a.fresh)[0];
    if (!g.dish) { const u = lotUnit(Object.assign({}, g.l, { amt: g.amt })); g.n = u.n; g.u = u; if (g.n < 1) continue; }
    else g.u = lotUnit(g.l);
    g.genre = lotGenre(g.l); g.q = lotQuality(g.l); g.cost = lotCost(g.l); g.ref = refPrice(g.genre, g.q, g.cost, g.u.g);
    g.unitLabel = g.dish ? '皿' : g.u.pack ? g.u.label : g.u.label;
    out.push(g);
  }
  return out.sort((a, b) => (b.dish - a.dish) || a.name.localeCompare(b.name, 'ja'));
}
function mkPreview(g, mk, price, qty) {
  return { mk, genre: g.genre, q: g.q, cost: g.cost, ref: g.ref, price, fresh: g.l.fresh, qty, key: mk + ':' + (g.dish ? g.name : g.l.id), brand: (brands()[0] || {}).id, name: g.name };
}
// もうけがいちばん大きくなる値段（売れそうにないときは null）
function mkBestPrice(g, mk, qty) {
  const lo = Math.max(10, Math.ceil(g.cost * 1.02 / 10) * 10), hi = Math.max(lo + 10, Math.round(g.ref * 1.8 / 10) * 10);
  const step = Math.max(10, Math.round((hi - lo) / 24 / 10) * 10);
  let best = null;
  for (let p = lo; p <= hi; p += step) { const f = forecast(mkPreview(g, mk, p, qty)); if (f.n >= .5 && (!best || f.profit > best.profit)) best = { price: p, n: f.n, lo: f.lo, hi: f.hi, profit: f.profit }; }
  return best;
}
function mkSlotsLeft(mk) { const M = MK(); const c = M.contracts[mk]; if (!c) return 0; return MCFG.ranks[c.rank].slots - M.list.filter(l => l.mk === mk && l.qty > 0).length; }
// じっさいに出品する（listModal の決定と同じ）
function mkDoList(g, mk, qty, price, opt = {}) {
  const M = MK(); ensureBrand();
  if (mkSlotsLeft(mk) <= 0) return '出品できる数がいっぱいです（ランクが上がると増えます）';
  let src; qty = Math.max(1, Math.min(qty, g.n));
  if (g.dish) { const same = S.inv.filter(y => y.dish && y.dish.name === g.name).sort((a, b) => b.fresh - a.fresh).slice(0, qty); qty = same.length; if (!qty) return 'もうありません'; src = JSON.parse(JSON.stringify(same[0])); S.inv = S.inv.filter(y => !same.includes(y)); }
  else { const pack = g.u.pack || 1; invTake(g.l.id, qty * pack); src = { id: g.l.id, q: g.l.q, pack }; }
  if ((opt.deliv || 'carry') === 'carry') { if (!opt.noTime) S.min += MCFG.carryMin; M.visited[S.day] = M.visited[S.day] || {}; M.visited[S.day][mk] = 1; }
  else { S.money -= MCFG.ship; bizBook('小売・販売', -MCFG.ship, '市場への配送費', 'sell'); }
  const I = ING[g.l.id] || {}; const decay = g.dish ? 30 : /^fp_/.test(g.l.id) ? 4 : Math.max(2, 100 / ((I.shelf || 7) * 1.1));
  M.list.push({ id: nid(), mk, key: mk + ':' + (g.dish ? g.name : g.l.id), name: g.dish ? g.name : I.name + (g.u.pack ? `（${g.u.label}）` : ''), genre: g.genre, q: g.q, cost: g.cost, ref: g.ref, price: Math.max(10, price), fresh: g.l.fresh, decay, qty, sold: 0, policy: opt.policy || 'keep', brand: opt.brand || brands()[0].id, src, day: S.day, lot: g.l.lot || null });
  return null;
}
function mkAmountText(g, n) { return g.dish ? `${n}皿` : g.u.pack ? `${g.u.label}×${n}` : `${n}${g.u.label}`; }

/* ---------- 出品の画面 ---------- */
function mkListSheet(pre) {
  const M = MK(); const mks = Object.keys(M.contracts);
  if (!mks.length) return toast('まず市場と契約してください（市場をタップ）');
  if (!mkGroups().length) return toast('出品できるものがありません。料理を作って「冷蔵庫で保存」しよう');
  ensureBrand();
  const st = { g: pre || null, mk: null, qty: 1, price: 0, deliv: 'carry', policy: 'keep', brand: brands()[0].id, more: false };
  const pick = g => { st.g = g.k; const gs = mkGroups(); const G = gs.find(x => x.k === g.k); st.qty = G.dish ? G.n : Math.min(G.n, 5);
    let bm = null; for (const mk of mks) { if (mkSlotsLeft(mk) <= 0) continue; const b = mkBestPrice(G, mk, st.qty); if (!bm || (b && (!bm.b || b.profit > bm.b.profit))) bm = { mk, b }; }
    st.mk = bm ? bm.mk : mks[0]; st.price = bm && bm.b ? bm.b.price : G.ref; };
  const draw = b => {
    const gs = mkGroups(); const G = gs.find(x => x.k === st.g);
    let h = `<div class="mk2-step">① 売るものをえらぶ</div><div class="mk2-grid">${gs.map(g => { const u = mkLotIcon(g.l); return `<button class="mk2-card ${st.g === g.k ? 'on' : ''}" data-g="${esc(g.k)}">${u ? `<img src="${u}" alt="">` : `<span class="mk2-noimg">${g.dish ? '🍽' : '🥬'}</span>`}<b>${esc(g.name)}</b><small>${mkAmountText(g, g.n)}・品質${g.q}</small></button>`; }).join('')}</div>`;
    if (G) {
      const rows = mks.map(mk => ({ mk, left: mkSlotsLeft(mk), b: mkBestPrice(G, mk, st.qty) }));
      const top = rows.filter(r => r.left > 0 && r.b).sort((a, b) => b.b.profit - a.b.profit)[0];
      h += `<div class="mk2-step">② どの市場で売る？</div><div class="mk2-mks">${rows.map(r => `<button class="mk2-mk ${st.mk === r.mk ? 'on' : ''}" data-m="${r.mk}" ${r.left <= 0 ? 'disabled' : ''}><b>${MCFG.markets[r.mk].name}${top && top.mk === r.mk ? ' <span class="pill ok">おすすめ</span>' : ''}</b><small>${r.left <= 0 ? '出品枠がいっぱい' : r.b ? `1日 ${r.b.lo}〜${r.b.hi}個・もうけ ${yen(r.b.profit)}` : 'ほとんど売れない'}</small></button>`).join('')}</div>`;
      const P = mkPreview(G, st.mk, st.price, st.qty); const f = forecast(P); const best = mkBestPrice(G, st.mk, st.qty); const rk = MCFG.ranks[M.contracts[st.mk].rank];
      const per = Math.round(st.price * (1 - rk.comm) - G.cost);
      h += `<div class="mk2-step">③ いくつ・いくらで？</div>
      <div class="mk2-row"><span>数</span><div class="mk2-stp"><button data-q="-1">−</button><b>${mkAmountText(G, st.qty)}</b><button data-q="1">＋</button><button class="mk2-all" data-q="all">全部（${G.n}）</button></div></div>
      <div class="mk2-row"><span>値段</span><div class="mk2-stp"><button data-p="-50">−50</button><button data-p="-10">−10</button><b>${yen(st.price)}</b><button data-p="10">＋10</button><button data-p="50">＋50</button></div></div>
      <div class="mk2-row"><span></span><div class="mk2-stp">${best ? `<button class="mk2-best ${best.price === st.price ? 'on' : ''}" data-bp="${best.price}">💰 もうけ最大 ${yen(best.price)}</button>` : ''}<button data-bp="${G.ref}">相場 ${yen(G.ref)}</button></div></div>
      <div class="mk2-fc ${f.hi <= 0 ? 'bad' : ''}">${f.hi <= 0
        ? (best ? `この値段だと、ほとんど売れません。<b>${yen(best.price)}</b> くらいなら 1日 ${best.lo}〜${best.hi}個 売れそうです。` : `品質が低いので、この市場ではほとんど売れません。もっと上手に作るか、ほかの市場を試してみよう。`)
        : `1日に だいたい <b>${f.lo}〜${f.hi}個</b> 売れそう<br>売れた分の売上 ${yen(f.rev)}・もうけ <b style="color:${f.profit >= 0 ? 'var(--ok)' : 'var(--hot)'}">${yen(f.profit)}</b>`}
        <small>1つ売れると ${yen(Math.round(st.price * (1 - rk.comm)))} が入る（手数料${Math.round(rk.comm * 100)}%）・材料代 ${yen(G.cost)} → 1つの<b>${per >= 0 ? 'もうけ' : '赤字'} ${yen(Math.abs(per))}</b>${G.dish ? '・料理は3日ほどで鮮度が切れます' : ''}</small></div>
      <button class="mk2-more" data-more="1">${st.more ? '▲' : '▼'} くわしい設定（持ちこみ・売れ残り・ブランド）</button>
      ${st.more ? `<div class="mk2-opts"><div class="mk2-row"><span>届け方</span><div class="mk2-seg">${[['carry', `持ちこむ（${MCFG.carryMin}分・無料）`], ['ship', `配送（${yen(MCFG.ship)}・時間はかかりません）`]].map(([k, n]) => `<button class="${st.deliv === k ? 'on' : ''}" data-dv="${k}">${n}</button>`).join('')}</div></div>
        <div class="mk2-row"><span>売れ残り</span><div class="mk2-seg">${[['keep', '次の日も売る'], ['return', '冷蔵庫へもどす'], ['discard', '捨てる']].map(([k, n]) => `<button class="${st.policy === k ? 'on' : ''}" data-pl="${k}">${n}</button>`).join('')}</div></div>
        ${brands().length > 1 ? `<div class="mk2-row"><span>ブランド</span><div class="mk2-seg">${brands().map(x => `<button class="${st.brand === x.id ? 'on' : ''}" data-br="${x.id}">${esc(x.name)}</button>`).join('')}</div></div>` : ''}</div>` : `<p class="muted mk2-note">いまは「${st.deliv === 'carry' ? `持ちこむ（${MCFG.carryMin}分）` : '配送'}」「${{ keep: '売れ残りは次の日も売る', return: '売れ残りは冷蔵庫へ', discard: '売れ残りは捨てる' }[st.policy]}」</p>`}
      <button class="btn pri mk2-go" data-go="1">${MCFG.markets[st.mk].name}に ${mkAmountText(G, st.qty)} 出品する</button>`;
    } else h += `<p class="muted mk2-note">上から売るものをタップしてください。</p>`;
    b.innerHTML = h;
    const re = () => draw(b);
    b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { pick({ k: x.dataset.g }); re(); });
    b.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { st.mk = x.dataset.m; const bb = mkBestPrice(G, st.mk, st.qty); if (bb) st.price = bb.price; re(); });
    b.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { const v = x.dataset.q; st.qty = v === 'all' ? G.n : clamp(st.qty + +v, 1, G.n); re(); });
    b.querySelectorAll('[data-p]').forEach(x => x.onclick = () => { st.price = Math.max(10, st.price + +x.dataset.p); re(); });
    b.querySelectorAll('[data-bp]').forEach(x => x.onclick = () => { st.price = +x.dataset.bp; re(); });
    b.querySelectorAll('[data-dv]').forEach(x => x.onclick = () => { st.deliv = x.dataset.dv; re(); });
    b.querySelectorAll('[data-pl]').forEach(x => x.onclick = () => { st.policy = x.dataset.pl; re(); });
    b.querySelectorAll('[data-br]').forEach(x => x.onclick = () => { st.brand = x.dataset.br; re(); });
    const mo = b.querySelector('[data-more]'); if (mo) mo.onclick = () => { st.more = !st.more; re(); };
    const go = b.querySelector('[data-go]'); if (go) go.onclick = () => {
      if (st.deliv === 'ship' && S.money < MCFG.ship) return toast('所持金が足りません');
      const e = mkDoList(G, st.mk, st.qty, st.price, st); if (e) return toast(e);
      closeModal(); UI.mkSheet = null; done2(`${MCFG.markets[st.mk].name}に${G.name}を${mkAmountText(G, st.qty)}出品した`);
    };
  };
  if (pre) { const G = mkGroups().find(x => x.k === pre); if (G) pick(G); else st.g = null; }
  UI.mkSheet = null;
  openSheet('mklist', '市場に出品する', draw, { icon: '🛒', sub: '絵をタップして、市場と値段をえらぶだけ', cls: 'wide' });
}
listModal = function () { mkListSheet(); };

/* ---------- おまかせ出品：冷蔵庫の料理を、いちばんもうかる市場と値段で ---------- */
function mkAutoPlan() {
  const M = MK(); const mks = Object.keys(M.contracts); const left = {}; for (const mk of mks) left[mk] = mkSlotsLeft(mk);
  const plan = [], skip = [];
  for (const g of mkGroups().filter(g => g.dish)) {
    let best = null; for (const mk of mks) { if (left[mk] <= 0) continue; const b = mkBestPrice(g, mk, g.n); if (b && b.profit > 0 && (!best || b.profit > best.b.profit)) best = { mk, b }; }
    if (!best) { skip.push(g.name); continue; }
    left[best.mk]--; plan.push({ g, mk: best.mk, price: best.b.price, qty: g.n, lo: best.b.lo, hi: best.b.hi, profit: best.b.profit });
  }
  return { plan, skip };
}
function mkAutoSheet() {
  const M = MK(); if (!Object.keys(M.contracts).length) return toast('まず市場と契約してください（市場をタップ）');
  const { plan, skip } = mkAutoPlan();
  if (!plan.length) return toast(skip.length ? `売れそうな料理がありません（${skip.slice(0, 3).join('・')}）` : '冷蔵庫に料理がありません。料理を作って「冷蔵庫で保存」しよう');
  const mkset = [...new Set(plan.map(p => p.mk))]; const mins = mkset.length * MCFG.carryMin;
  openSheet('mkauto', 'おまかせ出品', b => {
    b.innerHTML = `<p style="margin:0 0 8px">冷蔵庫の料理を、<b>いちばんもうかる市場と値段</b>で出品します。</p>
      <div class="list">${plan.map(p => { const u = mkLotIcon(p.g.l); return `<div class="item mk2-plan">${u ? `<img src="${u}" alt="">` : ''}<div class="grow"><div class="t">${esc(p.g.name)} ×${p.qty}</div><div class="s">${MCFG.markets[p.mk].name}・${yen(p.price)}・1日 ${p.lo}〜${p.hi}個・もうけ ${yen(p.profit)}</div></div></div>`; }).join('')}</div>
      ${skip.length ? `<p class="muted" style="margin:6px 0">売れそうにないので出さない：${skip.map(esc).join('・')}</p>` : ''}
      <p class="muted" style="margin:6px 0">${mkset.map(k => MCFG.markets[k].name).join('・')}へ持ちこみます（${mins}分）。売れ残りは次の日も売ります。</p>
      <div class="ux-acts"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">${plan.length}品を出品する</button></div>`;
    b.querySelector('[data-x=no]').onclick = () => closeModal();
    b.querySelector('[data-x=ok]').onclick = () => {
      let n = 0; for (const p of plan) { const g = mkGroups().find(x => x.k === p.g.k); if (g && !mkDoList(g, p.mk, p.qty, p.price, { noTime: true })) n++; }
      S.min += mins; closeModal(); UI.mkSheet = null; done2(`${n}品をおまかせで出品した`);
    };
  }, { icon: '✨', sub: '料理をまとめて出品', cls: 'wide' });
}

/* ---------- 説明 ---------- */
function mkHelpSheet() {
  openSheet('mkhelp', '市場のしくみ', b => {
    b.innerHTML = `<ol class="mk2-help"><li><b>市場と契約する</b><br>市場をタップして「出品契約」。契約料と、30日ごとに月額がかかります。</li>
      <li><b>出品する</b><br>冷蔵庫の料理・食材・自社製品をあずけます。「おまかせ出品」なら、料理をまとめて出せます。</li>
      <li><b>営業時間に売れていく</b><br>市場ごとに営業時間とお客さんがちがいます（朝市は野菜、夜市は肉料理など）。売れると手数料を引いたお金が入ります。</li>
      <li><b>売れ残り・鮮度</b><br>料理は3日ほどで鮮度が切れて捨てられます。売れ残りは「次の日も売る／冷蔵庫へもどす／捨てる」をえらべます。</li></ol>
      <p class="muted">💡 値段は「もうけ最大」ボタンがかんたん。品質が高いほど、高くても売れます。<br>💡 市場に「行く」と、その日の売れ筋や競合の値段が見られます。<br>💡 広告で客数と知名度、販促で売れやすさが上がります。</p>`;
  }, { icon: '❓', sub: '3ステップで売れます' });
}

/* ---------- 市場の画面に足す ---------- */
const _renderMarketM2 = renderMarket;
renderMarket = function (el) {
  _renderMarketM2(el);
  const M = MK(); const mks = Object.keys(M.contracts); const live = M.list.filter(l => l.qty > 0);
  const h2 = el.querySelector('.mk-h'); if (h2 && !h2.querySelector('.mk2-q')) h2.insertAdjacentHTML('beforeend', ' <button class="ux-help mk2-q" aria-label="市場のしくみ">?</button>');
  const nb = el.querySelector('#mkNew2'); if (nb) nb.insertAdjacentHTML('beforebegin', '<button class="btn mk2-auto" id="mkAuto">✨ おまかせ</button>');
  const head = el.querySelector('.ux-head'); if (head) head.classList.add('mk2-head'); if (head && nb) { const w = document.createElement('div'); w.className = 'mk2-hb'; nb.parentNode.insertBefore(w, nb); w.appendChild(el.querySelector('#mkAuto')); w.appendChild(nb); }
  // 次にすること
  const dishes = mkGroups().filter(g => g.dish).length; const openNow = mks.filter(k => { const R = MCFG.markets[k]; return R.days.includes(weekday()) && S.min >= R.open && S.min < R.close; });
  let step;
  if (!mks.length) step = ['1', 'まず市場と契約しよう', '下の市場をタップ →「出品契約」。まずは客の多い「通常市場」がおすすめ。'];
  else if (!live.length) step = ['2', dishes ? `冷蔵庫の料理 ${dishes}品を出品しよう` : '売るものを用意しよう', dishes ? '「✨ おまかせ」で、もうかる市場と値段にまとめて出せます。' : 'キッチンで料理を作って「冷蔵庫で保存」すると出品できます。'];
  else if (openNow.length) step = ['3', `${openNow.map(k => MCFG.markets[k].name).join('・')}が営業中`, '時間がたつと売れていきます。売れたらお知らせします。'];
  else { const nx = mks.map(k => { const R = MCFG.markets[k]; return R.days.includes(weekday()) && S.min < R.open ? [k, R.open] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1])[0]; step = ['3', nx ? `${MCFG.markets[nx[0]].name}が ${minHM(nx[1])} に開きます` : '今日の営業は終わりました', nx ? '開いたら売れはじめます。' : '売れ残りは、次の日も売られます（設定による）。']; }
  const kpi = el.querySelector('.ux-kpi, .ux-kpis') || (head && head.nextElementSibling);
  const guide = `<div class="mk2-guide"><span class="mk2-num">${step[0]}</span><div><b>${esc(step[1])}</b><small>${esc(step[2])}</small></div></div>`;
  if (kpi) kpi.insertAdjacentHTML('afterend', guide);
  // 売り切れ
  const out = M.list.filter(l => l.qty <= 0 && l.outDay === S.day && !l.pulled);
  if (out.length) {
    const lst = [...el.querySelectorAll('.ux-sh')].find(x => x.textContent.includes('出品中の商品')); const box = lst && lst.nextElementSibling;
    if (box) { const em = box.querySelector('.ux-empty'); if (em) em.remove();
      box.insertAdjacentHTML('beforeend', out.map(L => { const g = mkGroups().find(x => x.k === (L.src && L.src.dish ? 'd:' + L.name : 'i:' + (L.src && L.src.id))); return `<div class="ux-li mk2-out"><span class="grow"><b>${esc(L.name)} <span class="pill ok">売り切れ！</span></b><small>${MCFG.markets[L.mk].name}・${L.sold}個売れた</small></span>${g ? `<button class="btn sm pri" data-again="${esc(g.k)}">もう一度出品</button>` : '<small class="muted">在庫なし</small>'}</div>`; }).join('')); }
  }
  el.querySelectorAll('[data-again]').forEach(b => b.onclick = () => mkListSheet(b.dataset.again));
  const q = el.querySelector('.mk2-q'); if (q) q.onclick = mkHelpSheet;
  const a = el.querySelector('#mkAuto'); if (a) a.onclick = mkAutoSheet;
};

/* ---------- 売れたらお知らせ ---------- */
const _marketTickM2 = marketTick;
marketTick = function (final) {
  if (!S || !S.mkt) return _marketTickM2.apply(this, arguments);
  const M = S.mkt; const before = {}; const d0 = M.stats[S.day] || {}; for (const k in d0) before[k] = d0[k].n;
  const r = _marketTickM2.apply(this, arguments);
  if (final) return r;
  const d1 = M.stats[S.day] || {}; const sold = []; let net = 0;
  for (const k in d1) { const dn = d1[k].n - (before[k] || 0); if (dn > 0) { sold.push(`${d1[k].name}×${dn}`); const st = d1[k]; net += Math.round((st.rev - st.fee) / st.n * dn); } }
  if (sold.length) toast(`🏪 市場で売れた：${sold.slice(0, 2).join('・')}${sold.length > 2 ? ` ほか${sold.length - 2}品` : ''}　＋${yen(net)}`, 3200);
  return r;
};

/* ---------- 一日の締めに市場の売上 ---------- */
const _endDayM2 = endDay;
endDay = function () {
  const day = S.day; const had = !!S.mkt;
  const r = _endDayM2.apply(this, arguments);
  if (!had) return r;
  const M = MK(); const st = Object.values(M.stats[day] || {}); const n = st.reduce((a, s) => a + s.n, 0), net = st.reduce((a, s) => a + s.rev - s.fee, 0);
  const lost = M.hist.filter(h => h.day === day && /鮮度切れ/.test(h.t)).map(h => h.t.replace(/が鮮度切れ.*/, ''));
  if (!n && !lost.length) return r;
  const eb = [...document.querySelectorAll('.eyebrow')].reverse().find(x => x.textContent.includes(`${day}日目の締め`));
  const tb = eb && eb.parentElement && eb.parentElement.querySelector('table.t tbody');
  if (tb) {
    for (const tr of [...tb.querySelectorAll('tr')]) if (tr.textContent.trim() === '収支なし') tr.remove();
    if (n) tb.insertAdjacentHTML('afterbegin', `<tr><td>市場の売上（${n}個・手数料を引いた分）</td><td class="num" style="text-align:right;color:var(--ok)">＋${yen(net)}</td></tr>`);
    if (lost.length) tb.insertAdjacentHTML('beforeend', `<tr><td colspan="2" class="muted">市場で鮮度切れ：${lost.map(esc).join('・')}</td></tr>`);
  }
  return r;
};

/* ---------- 見た目 ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.mk2-head{flex-wrap:wrap;gap:8px}.mk2-head .mk-h{white-space:nowrap}
.mk2-hb{display:flex;gap:6px;align-items:center;margin-left:auto}
.mk2-auto{white-space:nowrap}
.mk2-q{margin-left:4px;vertical-align:middle}
.mk2-guide{display:flex;gap:10px;align-items:center;margin:10px 0 4px;padding:10px 12px;border-radius:14px;background:linear-gradient(180deg,rgba(242,181,82,.16),rgba(242,181,82,.06));border:1px solid rgba(242,181,82,.45)}
.mk2-guide b{display:block;font-size:15px}.mk2-guide small{display:block;opacity:.8;font-size:12px;margin-top:2px}
.mk2-num{flex:none;width:30px;height:30px;border-radius:50%;background:#f2b552;color:#2a1a0c;font-weight:900;display:flex;align-items:center;justify-content:center}
.mk2-out{display:flex;align-items:center;gap:8px;cursor:default}.mk2-out>small,.mk2-out>.btn{flex:none;white-space:nowrap}.mk2-out>.grow{min-width:0;flex:1 1 auto}.mk2-out{overflow:visible;width:100%;box-sizing:border-box}
.mk2-step{margin:12px 0 6px;font-weight:800;color:#ffd98a}
.mk2-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;max-height:260px;overflow:auto;padding:2px}
.mk2-card{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border-radius:12px;border:1.5px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:inherit;font:inherit}
.mk2-card.on{border-color:#f2b552;background:rgba(242,181,82,.18)}
.mk2-card img{width:64px;height:44px;object-fit:contain}.mk2-noimg{font-size:30px;line-height:44px}
.mk2-card b{font-size:12px;line-height:1.2;text-align:center}.mk2-card small{font-size:10.5px;opacity:.75}
.mk2-mks{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.mk2-mk{text-align:left;padding:8px 10px;border-radius:12px;border:1.5px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:inherit;font:inherit}
.mk2-mk.on{border-color:#f2b552;background:rgba(242,181,82,.18)}.mk2-mk[disabled]{opacity:.45}
.mk2-mk b{display:block;font-size:13px}.mk2-mk small{display:block;font-size:11px;opacity:.8;margin-top:2px}
.mk2-row{display:flex;align-items:center;gap:8px;margin:6px 0}.mk2-row>span{flex:none;width:52px;font-size:13px;opacity:.85}
.mk2-stp{display:flex;flex-wrap:wrap;align-items:center;gap:5px}
.mk2-stp button,.mk2-seg button{min-width:40px;min-height:38px;padding:4px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-weight:700}
.mk2-stp b{min-width:84px;text-align:center;font-size:16px}
.mk2-best{border-color:#7cc47c!important}.mk2-best.on{background:rgba(124,196,124,.25)!important}
.mk2-seg{display:flex;flex-wrap:wrap;gap:5px}.mk2-seg button.on{border-color:#f2b552;background:rgba(242,181,82,.22)}
.mk2-fc{margin:8px 0;padding:10px 12px;border-radius:12px;background:rgba(124,196,124,.1);border:1px solid rgba(124,196,124,.4);line-height:1.6}
.mk2-fc.bad{background:rgba(255,122,106,.1);border-color:rgba(255,122,106,.5)}
.mk2-fc small{display:block;opacity:.85;margin-top:4px;line-height:1.5}
.mk2-more{display:block;margin:6px 0;background:none;border:none;color:#ffd98a;font:inherit;font-size:13px;padding:6px 0}
.mk2-note{margin:4px 0 8px;font-size:12px}
.mk2-go{width:100%;min-height:48px;font-size:16px;margin-top:6px}
.mk2-plan img{width:56px;height:40px;object-fit:contain;margin-right:6px}
.mk2-help{padding-left:20px;line-height:1.6}.mk2-help li{margin-bottom:8px}
</style>`);
