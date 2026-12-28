/* =========================================================
   COOKING LIFE — 献立と買い物リスト・冷蔵庫のお知らせ
   ・今日の献立：作りたい料理を何品でも入れておく（○人分も決められる）
     足りない材料はまとめて一回でカートへ。「作る」でガイドが始まり、作れたら印がつく
     できた料理は次の日に消える（できていないものは残る）
   ・ホームの「今日のメモ」に、もうすぐ傷む食材・作り置きを出す（そこから使える料理を探せる）
   ========================================================= */
function planState() {
  const P = S.plan = S.plan || {}; P.items = P.items || [];
  if (P.day !== S.day) { P.items = P.items.filter(x => !x.done); P.day = S.day; }
  return P;
}
function planAdd(rid, n) {
  const P = planState(); if (!RECIPE[rid]) return;
  const x = P.items.find(z => z.rid === rid && !z.done); if (x) { toast(`「${RECIPE[rid].name}」はもう献立にあります`); return; }
  if (P.items.length >= 12) return toast('献立は12品までです');
  P.items.push({ rid, n: n || 1, done: false }); save(); toast(`「${RECIPE[rid].name}」を今日の献立に入れた`);
}
/** 献立の料理を全部作るのに足りない材料（同じ材料はまとめる） */
function planNeed(items) {
  const tot = {};   // 材料の候補（i）ごとに、いるグラム
  for (const it of items) { if (it.done) continue; const r = RECIPE[it.rid]; if (!r) continue; for (const n of r.need || []) tot[n.i] = (tot[n.i] || 0) + (n.g || 1) * (it.n || 1); }
  const miss = [], buy = []; let ng = false;
  for (const key in tot) {
    const ids = key.split('|').filter(i => ING[i]); if (!ids.length || ids.some(sh3Free)) continue;
    const g = tot[key]; if (ids.some(i => sh3Have(i) >= g * .999)) continue;
    const opts = ids.map(i => sh3Best(i)).filter(Boolean).sort((a, b) => a.price - b.price);
    if (!opts.length) { ng = true; miss.push(ING[ids[0]].name); continue; }
    const o = opts[0]; const per = sh3G(o.I, o.I.buyQty); const n2 = Math.max(1, Math.ceil((g - sh3Have(o.I.id)) / per)); buy.push({ o, n: n2 }); miss.push(o.I.name);
  }
  return { miss, buy, ng, cost: buy.reduce((a, b) => a + b.o.price * b.n, 0) };
}
function planCook(it) { closeModal(); S.guide = { type: 'builtin', id: it.rid, n: it.n > 1 ? it.n : undefined }; UI.guideOpen = false; go('kitchen'); }
const planPic = rid => { const k = RECIPE_SPR[rid]; if (S.discovered[rid] == null || !k) return ''; const cv = sprCanvas(k); return cv ? cv.toDataURL() : ''; };

function planSheet(adding) {
  openSheet('plan', adding ? '献立に料理を足す' : '今日の献立', body => {
    const P = planState();
    if (adding) {
      UI.planQ = UI.planQ || '';
      const q = UI.planQ.trim(); const known = RECIPES.filter(r => S.discovered[r.id] != null);
      const list = (q ? RECIPES.filter(r => (S.discovered[r.id] != null ? r.name : '').includes(q) || r.genre === q) : known).slice(0, 80);
      const genres = [...new Set(known.map(r => r.genre))];
      body.innerHTML = `<div class="row"><input type="text" id="plQ" placeholder="料理の名前で探す" value="${esc(UI.planQ)}" style="flex:1;min-width:0"><button class="btn sm" data-plback>← 献立へ</button></div>
        <div class="row pl-g">${genres.map(g => `<button class="btn sm ${q === g ? 'on' : ''}" data-plg="${esc(g)}">${esc(g)}</button>`).join('')}</div>
        ${known.length ? '' : '<p class="muted">まだ作ったことのある料理がありません。料理を作ると、ここから献立に入れられます。</p>'}
        <div class="list">${list.map(r => { const inP = P.items.some(z => z.rid === r.id && !z.done); const nd = sh3Need(r); return `<div class="item pl-r"><div class="pl-im">${planPic(r.id) ? `<img src="${planPic(r.id)}" alt="">` : '🍽'}</div><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${esc(r.genre)}${S.discovered[r.id] > 0 ? `・最高 ${S.discovered[r.id]}点` : ''}・${nd.miss.length ? `足りない：${esc(nd.miss.slice(0, 2).join('・'))}` : '今ある材料で作れる'}</div></div><button class="btn sm ${inP ? '' : 'pri'}" data-pladd="${r.id}" ${inP ? 'disabled' : ''}>${inP ? '入れた' : '入れる'}</button></div>`; }).join('')}</div>`;
      const qi = body.querySelector('#plQ'); qi.onchange = () => { UI.planQ = qi.value; planSheet(true); };
      body.querySelectorAll('[data-plg]').forEach(b => b.onclick = () => { UI.planQ = UI.planQ === b.dataset.plg ? '' : b.dataset.plg; planSheet(true); });
      body.querySelector('[data-plback]').onclick = () => planSheet(false);
      body.querySelectorAll('[data-pladd]').forEach(b => b.onclick = () => { planAdd(b.dataset.pladd); planSheet(true); });
      return;
    }
    const todo = P.items.filter(x => !x.done); const nd = planNeed(P.items);
    body.innerHTML = `${P.items.length ? `<div class="list">${P.items.map((it, i) => { const r = RECIPE[it.rid]; if (!r) return ''; const one = sh3Need({ need: (r.need || []).map(n => ({ i: n.i, g: (n.g || 1) * (it.n || 1) })) }); return `<div class="item pl-r ${it.done ? 'done' : ''}"><div class="pl-im">${planPic(r.id) ? `<img src="${planPic(r.id)}" alt="">` : '🍽'}</div><div class="grow"><div class="t">${it.done ? '✅ ' : ''}${esc(r.name)}</div><div class="s">${it.done ? `できた${it.score ? `（${it.score}点）` : ''}` : one.miss.length ? `<span class="pl-miss">足りない：${esc(one.miss.slice(0, 3).join('・'))}</span>` : '<span class="pl-ok">今ある材料で作れる</span>'}</div>
          ${it.done ? '' : `<div class="row pl-n"><button class="btn xs" data-pln="${i}:-1">−</button><b>${it.n || 1}人分</b><button class="btn xs" data-pln="${i}:1">＋</button></div>`}</div>
          <div class="pl-bt">${it.done ? '' : `<button class="btn sm pri" data-plc="${i}">作る</button>`}<button class="btn sm" data-pld="${i}">✕</button></div></div>`; }).join('')}</div>` : '<p class="muted">献立はまだ空です。「＋ 料理を足す」から、今日作りたい料理を入れよう。</p>'}
      <div class="row"><button class="btn" data-pladd2 style="flex:1">＋ 料理を足す</button></div>
      ${todo.length ? `<div class="pl-buy"><b>まとめて買う</b><span>${nd.buy.length ? `${esc(nd.miss.join('・'))}（${yen(nd.cost)}）` : nd.ng ? `今は買えるお店が開いていない材料があります：${esc(nd.miss.join('・'))}` : '足りない材料はありません'}</span><button class="btn pri" data-plbuy ${nd.buy.length ? '' : 'disabled'}>カートに入れて店へ</button></div>` : ''}`;
    body.querySelector('[data-pladd2]').onclick = () => planSheet(true);
    body.querySelectorAll('[data-pln]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.pln.split(':').map(Number); const it = P.items[i]; it.n = clamp((it.n || 1) + d, 1, BATCH_MAX || 8); save(); planSheet(false); });
    body.querySelectorAll('[data-plc]').forEach(b => b.onclick = () => planCook(P.items[+b.dataset.plc]));
    body.querySelectorAll('[data-pld]').forEach(b => b.onclick = () => { P.items.splice(+b.dataset.pld, 1); save(); planSheet(false); });
    const pb = body.querySelector('[data-plbuy]'); if (pb) pb.onclick = () => { sh3AddBuy(nd.buy); closeModal(); toast(`${nd.miss.join('・')}をカートに入れた`); go('shop'); };
  }, { icon: '📋', sub: adding ? '作ったことのある料理から選べます' : '作りたい料理を入れて、材料をまとめて買う' });
}
// 献立の料理ができたら印をつける
const _finishDishPL = finishDish;
finishDish = function () {
  const first = !K().plate.awarded; const r = _finishDishPL.apply(this, arguments); const ev = UI.lastEval;
  if (first && ev && ev.match && ev.matchScore >= .7 && ev.cls !== '調理失敗') { const P = planState(); const it = P.items.find(z => z.rid === ev.match && !z.done); if (it) { it.done = true; it.score = ev.total; save(); setTimeout(() => toast(`📋 献立の「${RECIPE[it.rid].name}」ができた（残り${P.items.filter(z => !z.done).length}品）`), 600); } }
  return r;
};

/* ---------- 冷蔵庫のお知らせ（もうすぐ傷む） ---------- */
function planSoon() {
  const L = S.inv.filter(l => l.fresh >= 25 && l.loc !== 'freezer' && typeof iv3Days === 'function' && iv3Days(l) <= 2);
  const names = [...new Set(L.map(l => l.dish ? l.dish.name : (ING[l.id] || {}).name).filter(Boolean))];
  return { L, names, dishes: L.filter(l => l.dish).length };
}
const _hubNotesPL = hubNotes;
hubNotes = function () {
  const n = _hubNotesPL.apply(this, arguments); const s = planSoon();
  if (s.names.length) n.unshift(`<span style="color:#f2c063">もうすぐ傷む（あと1〜2日）：</span>${s.names.slice(0, 6).map(esc).join('、')}${s.names.length > 6 ? ` ほか${s.names.length - 6}品` : ''}<br><button class="btn sm" data-plsoon>この食材で作れる料理を探す</button>${s.dishes ? ' <button class="btn sm" data-plbento>お弁当に詰める</button>' : ''}`);
  const P = S.plan && S.plan.day === S.day ? S.plan.items.filter(x => !x.done) : []; if (P.length) n.unshift(`📋 今日の献立：あと${P.length}品（${P.slice(0, 3).map(x => esc((RECIPE[x.rid] || {}).name || '')).join('・')}）`);
  return n;
};

/* ---------- 入口 ---------- */
const _renderHubPL = renderHub;
renderHub = function () {
  const r = _renderHubPL.apply(this, arguments);
  const row = document.querySelector('#hub .dy-hub');
  if (row && !row.querySelector('[data-dyh=plan]')) {
    const P = planState(); const left = P.items.filter(x => !x.done).length;
    row.insertAdjacentHTML('afterbegin', `<button data-dyh="plan" class="pl-hub"><i>📋</i><b>今日の献立</b><small>${P.items.length ? `${P.items.length}品・あと${left}品` : '作りたい料理を決める'}</small></button>`);
    row.querySelector('[data-dyh=plan]').onclick = () => planSheet(false);
  }
  const sb = document.querySelector('#hub [data-plsoon]'); if (sb) sb.onclick = () => { UI.ccF = 'soon'; canCookSheet(); };
  const bb = document.querySelector('#hub [data-plbento]'); if (bb) bb.onclick = bentoSheet;
  return r;
};
const _updateTabsPL = updateTabs;
updateTabs = function () {
  const r = _updateTabsPL.apply(this, arguments);
  const row = document.querySelector('.nv3-row'); const bt = row && row.querySelector('.bt-go');
  if (bt && !row.querySelector('.pl-go')) { const b = document.createElement('button'); b.className = 'nv3-cafe pl-go'; b.title = '今日の献立'; b.innerHTML = '📋<small>献立</small>'; b.onclick = () => planSheet(false); bt.after(b); }
  return r;
};
// レシピ図鑑の「今ある食材で作れる料理」の横に
const _renderRecipesPL = renderRecipes;
renderRecipes = function (el) {
  const r = _renderRecipesPL.apply(this, arguments);
  const cc = el.querySelector('[data-ccopen]'); if (cc && !el.querySelector('[data-plopen]')) { cc.insertAdjacentHTML('afterend', `<button class="btn cc-open" data-plopen>📋 今日の献立（${planState().items.filter(x => !x.done).length}品）</button>`); el.querySelector('[data-plopen]').onclick = () => planSheet(false); }
  return r;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.pl-r{align-items:center;gap:8px}.pl-r.done{opacity:.6}.pl-im{flex:none;width:52px;height:40px;border-radius:8px;background:#1a110a;display:flex;align-items:center;justify-content:center;overflow:hidden}.pl-im img{width:100%;height:100%;object-fit:contain}
.pl-miss{color:#ef9a7a}.pl-ok{color:#9fe0a0}.pl-n{gap:6px;align-items:center;margin-top:4px}.pl-n b{font-size:12.5px;color:#ffd98a}.pl-n .btn{min-width:30px;padding:2px 0}
.pl-bt{display:flex;flex-direction:column;gap:4px}.pl-g{flex-wrap:wrap;gap:4px;margin:6px 0}
.pl-buy{display:flex;flex-direction:column;gap:6px;margin-top:10px;border:2px solid #f2b552;border-radius:12px;padding:10px;background:#3a2612}.pl-buy b{color:#ffd98a}.pl-buy span{font-size:12.5px;color:#f0dcc0}
.dy-hub{grid-template-columns:1fr 1fr 1fr!important}.dy-hub button{grid-template-columns:1fr!important;text-align:center!important;padding:8px 4px!important}.dy-hub i{grid-row:auto!important;font-size:22px!important}.dy-hub b{font-size:13px!important}.dy-hub small{font-size:10.5px!important}
</style>`);
