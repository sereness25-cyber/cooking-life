/* =========================================================
   COOKING LIFE — 市場・本社経営・人事・工場追加UI
   ========================================================= */
const sel2 = (id, opts, cur) => `<select id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const done2 = msg => { save(); renderTop(); if (msg) toast(msg); render(); };
const minHM = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/* =================== 市場 =================== */
function renderMarket(el) {
  const M = MK(); marketTick(false); UI.mkTab = UI.mkTab || 'list';
  const visited = M.visited[S.day] || {};
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">市場にあずけて売ってもらいます。お客さんが買うと売上になります</div><h2 class="mk-h" style="margin:0">🏪 市場</h2></div><button class="btn pri" id="mkNew">＋ 出品する</button></div>
  <div class="list" style="margin-top:8px">${Object.entries(MCFG.markets).map(([k, R]) => { const c = M.contracts[k]; const rk = c ? MCFG.ranks[c.rank] : null; const open = R.days.includes(weekday()) && S.min >= R.open && S.min < R.close; return `<div class="item invr"><div class="grow"><div class="t">${R.name} <span class="pill ${open ? 'ok' : ''}">${R.days.length < 7 ? '土日のみ ' : ''}${minHM(R.open)}〜${minHM(R.close)}${open ? ' 営業中' : ''}</span> ${c ? `<span class="pill">${rk.name}・出品枠${M.list.filter(l => l.mk === k && l.qty > 0).length}/${rk.slots}</span>` : '<span class="pill bad">未契約</span>'}</div><div class="s">${R.desc}${c ? `・手数料${Math.round(rk.comm * 100)}%・月額${yen(rk.monthly)}` : ''}</div></div><div class="row">${visited[k] ? '<span class="pill ok">今日はもう行った</span>' : `<button class="btn sm" data-mv="${k}">行く（30分）</button>`}${c ? (c.rank < 3 ? `<button class="btn sm" data-mr="${k}">ランクアップ ${yen(MCFG.ranks[c.rank + 1].fee)}</button>` : '') : `<button class="btn sm pri" data-mc="${k}">出品契約 ${yen(MCFG.ranks[1].fee)}</button>`}</div></div>`; }).join('')}</div>
  <div class="row" style="margin:10px 0">${[['list', '出品中'], ['info', '市場情報'], ['sales', '販売実績'], ['rev', '口コミ'], ['ads', '広告'], ['promo', '販促'], ['brand', 'ブランド']].map(([k, n]) => `<button class="btn sm ${UI.mkTab === k ? 'on' : ''}" data-mt="${k}">${n}</button>`).join('')}</div><div id="mkBody"></div>`;
  el.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { UI.mkTab = b.dataset.mt; render(); });
  el.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { M.visited[S.day] = M.visited[S.day] || {}; M.visited[S.day][b.dataset.mv] = 1; S.min += 30; UI.mkTab = 'info'; UI.mkInfo = b.dataset.mv; done2(`${MCFG.markets[b.dataset.mv].name}を見に来た。最新の売れ筋が分かります`); });
  el.querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { const k = b.dataset.mc, f = MCFG.ranks[1].fee; if (S.money < f) return toast('所持金が足りません'); S.money -= f; bizBook('小売・販売', -f, '市場契約費', 'cost'); M.contracts[k] = { rank: 1, since: S.day }; done2(`${MCFG.markets[k].name}と出品契約を結んだ`); });
  el.querySelectorAll('[data-mr]').forEach(b => b.onclick = () => { const c = M.contracts[b.dataset.mr]; const f = MCFG.ranks[c.rank + 1].fee; if (S.money < f) return toast('所持金が足りません'); S.money -= f; bizBook('小売・販売', -f, '市場ランクアップ', 'cost'); c.rank++; done2(`${MCFG.ranks[c.rank].name}ランクになった（出品枠${MCFG.ranks[c.rank].slots}）`); });
  $('#mkNew').onclick = listModal;
  const body = $('#mkBody'); const T = UI.mkTab;
  if (T === 'list') {
    body.innerHTML = M.list.filter(l => l.qty > 0).map(L => { const f = forecast(L); const pr = effPrice(L); return `<div class="fc-card"><div class="row" style="justify-content:space-between"><b>${esc(L.name)}</b><span class="muted">${MCFG.markets[L.mk].name}・${L.genre}・品質${L.q}・鮮度${Math.round(L.fresh)}</span></div>
      <div class="aqgrid"><span>残り</span><b>${L.qty}・販売済${L.sold || 0}</b><span>価格</span><b>${yen(L.price)}${pr !== L.price ? ` → 販促 ${yen(pr)}` : ''}（相場${yen(L.ref)}・原価${yen(L.cost)}）</b><span>今日の予測</span><b>${f.lo}〜${f.hi}個（予想売上${yen(f.rev)}・利益${yen(f.profit)}・売れ残り${f.left}）<small class="muted">精度${f.acc}%</small></b><span>売れ残り</span><b>${{ keep: '継続出品', return: '返品', discard: '廃棄' }[L.policy]}</b>${revOf(L.key).n ? `<span>口コミ</span><b>★${r1(revAvg(L.key))}（${revOf(L.key).n}件）</b>` : ''}</div>
      <div class="row"><button class="btn sm" data-lp="${L.id}">価格</button><button class="btn sm" data-lpol="${L.id}">売れ残り設定</button><button class="btn sm" data-lr="${L.id}">引き上げる</button></div></div>`; }).join('') || '<p class="muted">出品している商品はありません。「出品する」から、作った料理・自社製品・収穫物を市場に預けよう。お客さんが買うと売上になります。</p>';
    body.querySelectorAll('[data-lp]').forEach(b => b.onclick = () => { const L = M.list.find(x => x.id === +b.dataset.lp); priceHelp(L, v => { L.price = v; done2('価格を変更した'); }); });
    body.querySelectorAll('[data-lpol]').forEach(b => b.onclick = () => { const L = M.list.find(x => x.id === +b.dataset.lpol); L.policy = { keep: 'return', return: 'discard', discard: 'keep' }[L.policy]; done2('売れ残りの扱いを変更'); });
    body.querySelectorAll('[data-lr]').forEach(b => b.onclick = () => { const L = M.list.find(x => x.id === +b.dataset.lr); returnLot(L); done2('引き上げて冷蔵庫に戻した'); });
  } else if (T === 'info') {
    const mk = UI.mkInfo || Object.keys(MCFG.markets)[0]; const R = MCFG.markets[mk]; const live = !!visited[mk]; const comp = genComp(mk);
    const days = Object.entries(M.stats).sort((a, b) => b[0] - a[0]).slice(0, 14); const pastByG = {}; for (const [, d] of days) for (const st of Object.values(d)) if (st.mk === mk) { const L = M.list.find(x => x.key === Object.keys(d).find(k => d[k] === st)); const g = L ? L.genre : '?'; pastByG[g] = (pastByG[g] || 0) + st.n; }
    body.innerHTML = `<div class="row">${Object.entries(MCFG.markets).map(([k, r]) => `<button class="btn sm ${mk === k ? 'on' : ''}" data-mi="${k}">${r.name}${visited[k] ? ' ✓' : ''}</button>`).join('')}</div>
      ${live ? `<p class="muted" style="margin:6px 0">${S.day}日目に訪問した最新情報（無料）</p>
      <h4>客層</h4><div class="aqgrid">${AGES.map(a => `<span>${a}</span><b>${fbar(R.mix[a], .5)} ${Math.round(R.mix[a] * 100)}%</b>`).join('')}</div>
      <h4>ジャンル別の需要</h4><div class="aqgrid">${GENRES.map(g => `<span>${g}</span><b>${fbar(R.likes[g], 1.6, R.likes[g] > 1.15 ? '#7cc47c' : '#f2c063')} ${R.likes[g] > 1.2 ? '人気' : R.likes[g] < .8 ? '弱い' : '普通'}</b>`).join('')}</div>
      <h4>競合商品と相場</h4><div class="tw"><table class="t"><thead><tr><th>商品</th><th>出品者</th><th>ジャンル</th><th>価格</th><th>品質</th></tr></thead><tbody>${comp.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.seller)}</td><td>${c.genre}</td><td class="num">${yen(c.price)}</td><td class="num">${c.q}</td></tr>`).join('')}</tbody></table></div>
      <h4>本日の客数予測</h4><p style="margin:0">約${Math.round(Array.from({ length: Math.ceil((R.close - R.open) / 60) }, (_, i) => trafficOf(mk, R.open + i * 60)).reduce((a, b) => a + b, 0))}人（${S.weather}・${WEEK[weekday()]}曜日・${season()}）</p>`
      : `<p class="muted">今日は${R.name}に行っていないため、最新の売れ筋・競合・相場は見られません（配送のみの出品）。「行く」で確認できます。</p>`}
      <h4>過去の販売データ（自分の商品）</h4><div class="aqgrid">${Object.entries(pastByG).map(([g, n]) => `<span>${g}</span><b>${n}個</b>`).join('') || '<span class="muted">まだありません</span>'}</div>`;
    body.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { UI.mkInfo = b.dataset.mi; render(); });
  } else if (T === 'sales') {
    const days = Object.entries(M.stats).sort((a, b) => b[0] - a[0]).slice(0, 14);
    body.innerHTML = days.length ? days.map(([d, x]) => { const v = Object.values(x); const rev = v.reduce((a, s) => a + s.rev, 0), fee = v.reduce((a, s) => a + s.fee, 0), cost = v.reduce((a, s) => a + s.cost, 0); return `<div class="fc-card"><b>${d}日目</b> 売上${yen(rev)}・手数料${yen(fee)}・原価${yen(cost)}・<b style="color:${rev - fee - cost >= 0 ? '#7cc47c' : '#ff7a6a'}">粗利${yen(rev - fee - cost)}</b><div class="s muted">${v.map(s => `${esc(s.name)}（${MCFG.markets[s.mk].name}）${s.n}個`).join('・')}</div></div>`; }).join('') + `<h4>記録</h4>${M.hist.slice(0, 10).map(h => `<p class="muted" style="margin:2px 0">${h.day}日目 ${esc(h.t)}</p>`).join('')}` : '<p class="muted">まだ売れていません</p>';
  } else if (T === 'rev') {
    const keys = Object.keys(M.rev).filter(k => M.rev[k].n);
    body.innerHTML = keys.map(k => { const r = M.rev[k]; const L = M.list.find(x => x.key === k); return `<div class="fc-card"><b>${esc(L ? L.name : k.replace(/^[^:]*:/, ''))}</b> ★${r1(r.sum / r.n)}（${r.n}件）${r.buzz > 2 ? ' <span class="pill ok">話題になっている</span>' : r.buzz < -1 ? ' <span class="pill bad">悪い評判が広がり中</span>' : ''}${r.recent.slice(0, 4).map(x => `<div class="s">${'★'.repeat(x.star)}${'☆'.repeat(5 - x.star)} ${x.age}・${MCFG.markets[x.mk].name}「${esc(x.text)}」</div>`).join('')}</div>`; }).join('') || '<p class="muted">口コミはまだありません。買ったお客さんの何人かが感想を書いてくれます。</p>';
  } else if (T === 'ads') adsUI(body); else if (T === 'promo') promoUI(body); else brandUI(body);
}
function priceHelp(L, cb) {
  const rk = MCFG.ranks[(MK().contracts[L.mk] || {}).rank || 1]; const comp = genComp(L.mk).filter(c => c.genre === L.genre);
  const b = modal(`<h3>価格設定：${esc(L.name)}</h3><div class="aqgrid"><span>原価</span><b>${yen(L.cost)}</b><span>推奨価格</span><b>${yen(L.ref)}</b><span>競合価格</span><b>${comp.length ? `${yen(Math.min(...comp.map(c => c.price)))}〜${yen(Math.max(...comp.map(c => c.price)))}` : '—'}</b><span>販売手数料</span><b>${Math.round(rk.comm * 100)}%</b></div>
    <label>価格 <input type="number" id="lpv" value="${L.price}" step="10" min="10"></label><div id="lph" class="fc-eval"></div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">決定</button></div>`);
  const upd = () => { const v = +b.querySelector('#lpv').value || 0; const T = Object.assign({}, L, { price: v }); const f = forecast(T); const margin = v * (1 - rk.comm) - L.cost; b.querySelector('#lph').innerHTML = `利益 ${yen(Math.round(margin))}/個（利益率${v ? Math.round(margin / v * 100) : 0}%）<br>予想販売 ${f.lo}〜${f.hi}個/日・予想利益 ${yen(f.profit)}<br><small>10%値引きなら利益 ${yen(Math.round(v * .9 * (1 - rk.comm) - L.cost))}/個</small>`; };
  b.querySelector('#lpv').oninput = upd; upd(); b.querySelector('[data-x=no]').onclick = closeModal; b.querySelector('[data-x=ok]').onclick = () => { closeModal(); cb(Math.max(10, +b.querySelector('#lpv').value || L.price)); };
}
function listModal() {
  const M = MK(); const mks = Object.keys(M.contracts); if (!mks.length) return toast('まず市場と出品契約を結んでください');
  const lots = S.inv.filter(l => !l.rem && (l.dish || (!isSeason(l.id) && ING[l.id] && !ING[l.id].anat && lotUnit(l).n >= 1)));
  if (!lots.length) return toast('出品できるものがありません（作った料理を「冷蔵庫で保存」するか、工場の製品・とれた作物を用意しましょう）');
  ensureBrand();
  const b = modal(`<h3>市場に出品する</h3><div class="fc-grid2"><label>市場 ${sel2('lm', mks.map(k => [k, MCFG.markets[k].name]), mks[0])}</label><label>商品 ${sel2('ll', lots.map(l => [l.uid, l.dish ? `${l.dish.name}（料理）` : `${ING[l.id].name}（${lotUnit(l).n}${lotUnit(l).label}）`]), lots[0].uid)}</label><label>数量 <input type="number" id="lq" value="1" min="1"></label><label>ブランド ${sel2('lb', brands().map(x => [x.id, x.name]), brands()[0].id)}</label><label>売れ残り ${sel2('lpo', [['keep', '継続出品'], ['return', '返品（冷蔵庫へ）'], ['discard', '廃棄']], 'keep')}</label><label>納品方法 ${sel2('ld', [['carry', `直接持ち込み（${MCFG.carryMin}分・最新情報も見られる）`], ['ship', `配送サービス（${yen(MCFG.ship)}）`]], 'carry')}</label><label>価格 <input type="number" id="lp" step="10"></label></div><div id="lh" class="fc-eval"></div><p class="muted" style="font-size:12px;margin:0">品物はいつでもあずけられます。売れるのは、市場が開いている時間だけです。</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">出品</button></div>`, 'wide');
  const mkL = () => { const l = S.inv.find(x => x.uid === +b.querySelector('#ll').value); const genre = lotGenre(l), q = lotQuality(l), cost = lotCost(l), u = lotUnit(l); return { l, genre, q, cost, ref: refPrice(genre, q, cost, u.g), u }; };
  const upd = (reset) => { const x = mkL(); const mk = b.querySelector('#lm').value; if (reset || !b.querySelector('#lp').value) b.querySelector('#lp').value = x.ref; const qty = Math.min(+b.querySelector('#lq').value || 1, x.l.dish ? S.inv.filter(y => y.dish && y.dish.name === x.l.dish.name).length : x.u.n); const L = { mk, genre: x.genre, q: x.q, cost: x.cost, ref: x.ref, price: +b.querySelector('#lp').value, fresh: x.l.fresh, qty, key: mk + ':' + (x.l.dish ? x.l.dish.name : x.l.id), brand: b.querySelector('#lb').value }; const f = forecast(L); const rk = MCFG.ranks[M.contracts[mk].rank]; b.querySelector('#lh').innerHTML = `${x.genre}・品質${x.q}・原価${yen(x.cost)}/個・推奨${yen(x.ref)}・在庫${qty}<br>予想販売 ${f.lo}〜${f.hi}個/日・予想売上${yen(f.rev)}・予想利益${yen(f.profit)}・売れ残り${f.left}<br><small>手数料${Math.round(rk.comm * 100)}%・枠${M.list.filter(l => l.mk === mk && l.qty > 0).length}/${rk.slots}</small>`; };
  b.querySelectorAll('select,input').forEach(e => e.oninput = e.onchange = () => upd(e.id === 'll')); upd(true);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    const x = mkL(); const mk = b.querySelector('#lm').value; const rk = MCFG.ranks[M.contracts[mk].rank]; if (M.list.filter(l => l.mk === mk && l.qty > 0).length >= rk.slots) return toast('出品できる数がいっぱいです（ランクが上がると増えます）');
    let qty = Math.max(1, +b.querySelector('#lq').value || 1); let src;
    if (x.l.dish) { const same = S.inv.filter(y => y.dish && y.dish.name === x.l.dish.name).slice(0, qty); qty = same.length; src = JSON.parse(JSON.stringify(same[0])); S.inv = S.inv.filter(y => !same.includes(y)); }
    else { qty = Math.min(qty, x.u.n); const pack = x.u.pack || 1; invTake(x.l.id, qty * pack); src = { id: x.l.id, q: x.l.q, pack }; }
    if (b.querySelector('#ld').value === 'carry') { S.min += MCFG.carryMin; M.visited[S.day] = M.visited[S.day] || {}; M.visited[S.day][mk] = 1; } else { S.money -= MCFG.ship; bizBook('小売・販売', -MCFG.ship, '市場への配送費', 'sell'); }
    const I = ING[x.l.id] || {}; const decay = x.l.dish ? 30 : /^fp_/.test(x.l.id) ? 4 : Math.max(2, 100 / ((I.shelf || 7) * 1.1));
    M.list.push({ id: nid(), mk, key: mk + ':' + (x.l.dish ? x.l.dish.name : x.l.id), name: x.l.dish ? x.l.dish.name : I.name + (x.u.pack ? `（${x.u.label}）` : ''), genre: x.genre, q: x.q, cost: x.cost, ref: x.ref, price: Math.max(10, +b.querySelector('#lp').value || x.ref), fresh: x.l.fresh, decay, qty, sold: 0, policy: b.querySelector('#lpo').value, brand: b.querySelector('#lb').value, src, day: S.day, lot: x.l.lot || null });
    closeModal(); UI.mkTab = 'list'; done2(`${MCFG.markets[mk].name}に${qty}個出品した`);
  };
}
const MEDIA = { flyer: ['チラシ', 5000, .15, '高齢'], radio: ['ラジオ', 20000, .3, '会社員'], tv: ['テレビ', 150000, 1.1, null], sns: ['SNS', 3000, .12, '若者'], web: ['インターネット広告', 10000, .25, null], infl: ['インフルエンサー', 50000, .6, '若者'] };
function adsUI(body) {
  const M = MK(); ensureBrand();
  body.innerHTML = `<div class="fc-card"><h4 style="margin-top:0">広告を出す</h4><div class="fc-grid2"><label>媒体 ${sel2('am', Object.entries(MEDIA).map(([k, v]) => [k, `${v[0]}（${yen(v[1])}/日）`]), 'sns')}</label><label>ブランド ${sel2('ab', brands().map(x => [x.id, x.name]), brands()[0].id)}</label><label>期間（日） <input type="number" id="ad" value="7" min="1" max="60"></label><label>地域 ${sel2('ar', [['', '全市場'], ...Object.entries(MCFG.markets).map(([k, r]) => [k, r.name])], '')}</label><label>年齢層 ${sel2('aa', [['', '指定なし'], ...AGES.map(a => [a, a])], '')}</label><label>好み ${sel2('ap', [['', '指定なし'], ...GENRES.map(g => [g, g + '好き'])], '')}</label></div><div id="ah" class="fc-eval"></div><button class="btn pri" id="ago">出稿する</button></div>
  <h4>出稿中・実績</h4>${M.ads.map(a => `<div class="item"><div class="grow"><div class="t">${MEDIA[a.media][0]}・${esc((brands().find(x => x.id === a.brand) || {}).name || '')}</div><div class="s">${a.from}〜${a.until}日目・${a.mk ? MCFG.markets[a.mk].name : '全市場'}・${a.age || '全年齢'}・費用${yen(a.cost)}・期間中の売上 ${yen(adSales(a))}（費用対効果 ${a.cost ? r1(adSales(a) / a.cost) : 0}倍）</div></div></div>`).join('') || '<p class="muted">出稿中の広告はありません</p>'}`;
  const upd = () => { const v = MEDIA[$('#am').value]; const d = +$('#ad').value || 1; $('#ah').innerHTML = `費用 ${yen(v[1] * d)}・知名度 +${r1(v[2] * 8 * Math.sqrt(d))}・客数 +${Math.round(v[2] * 100)}%（期間中）${v[3] ? `・${v[3]}によく届く` : ''}`; };
  body.querySelectorAll('select,input').forEach(e => e.onchange = e.oninput = upd); upd();
  $('#ago').onclick = () => { const k = $('#am').value, v = MEDIA[k], d = +$('#ad').value || 1, c = v[1] * d; if (S.money < c) return toast('所持金が足りません'); S.money -= c; bizBook('ブランド', -c, `広告：${v[0]}`, 'sell'); const B = brands().find(x => x.id === $('#ab').value); B.aware = clamp(B.aware + v[2] * 8 * Math.sqrt(d), 0, 100); M.ads.push({ id: nid(), media: k, brand: B.id, from: S.day, until: S.day + d - 1, mk: $('#ar').value || null, age: $('#aa').value || v[3], pref: $('#ap').value || null, power: v[2], cost: c }); done2(`${v[0]}に広告を出した`); };
}
function adSales(a) { let s = 0; for (const [d, x] of Object.entries(MK().stats)) if (+d >= a.from && +d <= a.until) for (const st of Object.values(x)) { const L = MK().list.find(l => l.key === Object.keys(x).find(k => x[k] === st)); if (!a.brand || !L || L.brand === a.brand) s += st.rev; } return s; }
const PROMO = { sale: ['期間限定セール', '%引き'], set: ['セット販売', '2点で10%引き'], bulk: ['まとめ買い割引', '2点で10%引き'], coupon: ['クーポン', '5%引き'], point: ['ポイント制度', 'また買ってもらいやすくなります'], newcust: ['新規顧客特典', 'はじめての人が買いやすくなります'], repeat: ['リピーター特典', '常連さんが買いやすくなります'], season: ['季節限定', '話題になりやすくなります'], event: ['イベント商品', 'イベント市場で人気が出ます'], sample: ['試食・サンプル配布', '1日1個配って、買ってもらいやすくします'], clear: ['在庫処分セール', '鮮度が60より低いものを値引きします'] };
function promoUI(body) {
  const M = MK(); ensureBrand();
  body.innerHTML = `<div class="fc-card"><h4 style="margin-top:0">販促を実施</h4><div class="fc-grid2"><label>施策 ${sel2('pt', Object.entries(PROMO).map(([k, v]) => [k, v[0]]), 'sale')}</label><label>ブランド ${sel2('pb', brands().map(x => [x.id, x.name]), brands()[0].id)}</label><label>市場 ${sel2('pm', [['', '全市場'], ...Object.entries(MCFG.markets).map(([k, r]) => [k, r.name])], '')}</label><label>割引率など <input type="number" id="pv" value="15" min="0" max="70"></label><label>期間（日） <input type="number" id="pd" value="3" min="1" max="30"></label></div><button class="btn pri" id="pgo">実施する</button></div>
  <h4>実施中・結果</h4>${M.promos.map(p => `<div class="item"><div class="grow"><div class="t">${PROMO[p.type][0]}${p.type === 'sale' || p.type === 'clear' ? ` ${p.v}%` : ''}・${esc((brands().find(x => x.id === p.brand) || {}).name || '全商品')}</div><div class="s">${p.from}〜${p.until}日目・${p.mk ? MCFG.markets[p.mk].name : '全市場'}・期間中の売上${yen(adSales({ from: p.from, until: p.until, brand: p.brand }))}（実施前${p.base != null ? yen(p.base) : '—'}/日）</div></div></div>`).join('') || '<p class="muted">実施中の販促はありません</p>'}`;
  $('#pgo').onclick = () => { const t = $('#pt').value; const d = +$('#pd').value || 1; if (t === 'sample') { const c = 300 * d; if (S.money < c) return toast('所持金が足りません'); S.money -= c; bizBook('ブランド', -c, '試食・サンプル配布', 'sell'); } const prev = Object.entries(M.stats).filter(([k]) => +k >= S.day - 7 && +k < S.day).reduce((a, [, x]) => a + Object.values(x).reduce((s, v) => s + v.rev, 0), 0) / 7; M.promos.push({ id: nid(), type: t, brand: $('#pb').value, mk: $('#pm').value || null, v: +$('#pv').value || 0, from: S.day, until: S.day + d - 1, base: Math.round(prev) }); done2(`${PROMO[t][0]}を始めた`); };
}
function brandUI(body) {
  const B = ensureBrand();
  body.innerHTML = `<div class="row" style="justify-content:space-between"><h4 style="margin:0">ブランド</h4><button class="btn sm pri" id="bn2">＋ ブランドを作る</button></div>${B.map(b => `<div class="fc-card"><div class="row" style="align-items:center"><span class="br-logo" style="background:${b.color}">${esc(b.logo || '★')}</span><div class="grow"><b>${esc(b.name)}</b><div class="s muted">${esc(b.concept)}・${esc(b.target)}</div></div></div><div class="aqgrid"><span>知名度</span><b>${fbar(b.aware, 100)} ${Math.round(b.aware)}</b><span>信頼度</span><b>${fbar(b.trust, 100, '#7cc47c')} ${Math.round(b.trust)}</b><span>ブランド価値</span><b>${yen(brandValue(b))}</b><span>地域別知名度</span><b>${Object.entries(b.region || {}).map(([k, v]) => `${MCFG.markets[k] ? MCFG.markets[k].name : k} ${Math.round(v)}`).join('・') || '—'}</b><span>ジャンル別評価</span><b>${Object.entries(b.genre || {}).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${Math.round(v)}`).join('・') || '—'}</b></div></div>`).join('')}`;
  $('#bn2').onclick = () => { const n = prompt('ブランド名', ''); if (!n) return; const c = prompt('コンセプト（高級・手軽・健康・家庭的・本格・こだわり）', '高級'); B.push({ id: fNewId('BR'), name: n.slice(0, 20), color: c === '高級' ? '#1c2a44' : '#2c6e49', concept: c || '家庭的', target: c === '高級' ? '富裕層' : 'ファミリー', logo: c === '高級' ? '👑' : '🍀', aware: 2, trust: 30, pop: 3, repeat: 10 }); done2('ブランドを作った'); };
}

/* =================== 本社・経営 =================== */
function renderHQ(el) {
  const B = BZ(); UI.hqTab = UI.hqTab || 'co'; const C = S.corp;
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">${isCorp() ? `${esc(C.form)}・本社 ${esc(C.hq)}・代表 ${esc(C.rep)}` : '個人事業'}</div><h2 class="mk-h" style="margin:0">🏢 ${isCorp() ? esc(C.logo + ' ' + C.name) : '本社・経営'}</h2></div><div class="fc-stat"><span>${isCorp() ? '会社の資金' : '所持金'} <b>${yen(S.money)}</b></span>${isCorp() ? `<span>個人資産 <b>${yen(S.personal.money)}</b></span>` : ''}<span>信用度 <b>${Math.round(B.credit)}</b></span></div></div>
  <div class="row" style="margin:10px 0">${[['co', '会社情報'], ['fin', '財務・会計'], ['bank', '銀行・融資'], ['hr', '人事・給与'], ['div', '事業部門'], ['store', '店舗・施設'], ['sub', '子会社・株式']].map(([k, n]) => `<button class="btn sm ${UI.hqTab === k ? 'on' : ''}" data-ht="${k}">${n}</button>`).join('')}</div><div id="hqBody"></div>`;
  el.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => { UI.hqTab = b.dataset.ht; render(); });
  ({ co: hqCo, fin: hqFin, bank: hqBank, hr: hqHr, div: hqDiv, store: hqStore, sub: hqSub })[UI.hqTab]($('#hqBody'));
}
function hqCo(el) {
  if (!isCorp()) { const f = foundCheck(); el.innerHTML = `<div class="fc-card"><h4 style="margin-top:0">会社を作る（作らなくても遊べます）</h4><p class="muted" style="margin:0">会社を作らなくても遊べます。会社にすると、自分のお金と会社のお金が分かれ、会社向けの借り入れや、会社どうしの取引、事業部の経営ができるようになります。会社にしたあとも、自分で料理できます。</p><div class="aqgrid">${f.c.map(([n, v, need, fm]) => `<span>${n}</span><b>${fm(v)} / ${fm(need)} ${v >= need ? '✅' : ''}</b>`).join('')}<span>設立費用</span><b>${yen(CCFG.found.fee)}</b></div>
    <div class="fc-grid2"><label>会社名 <input id="cn" value="株式会社クッキングライフ"></label><label>ロゴ（絵文字） <input id="cl" value="🍳" maxlength="4"></label><label>会社形態 ${sel2('cf', [['株式会社', '株式会社'], ['合同会社', '合同会社']], '株式会社')}</label><label>本社所在地 <input id="ch" value="自宅"></label><label>代表者 <input id="cr" value="あなた"></label><label>役員（「、」で区切って入力） <input id="co" value=""></label><label>資本金 <input type="number" id="cc" value="${Math.max(CCFG.found.minCap, Math.round(S.money * .5 / 10000) * 10000)}" step="10000"></label><label>役員報酬（月） <input type="number" id="cs" value="200000" step="10000"></label></div>
    <button class="btn pri" id="cgo" ${f.ok ? '' : 'disabled'}>会社を設立する</button></div>`;
    $('#cgo').onclick = () => { const e = foundCompany({ name: $('#cn').value, logo: $('#cl').value, form: $('#cf').value, hq: $('#ch').value, rep: $('#cr').value, officers: $('#co').value.split(/[、,]/).filter(Boolean), cap: +$('#cc').value, salary: +$('#cs').value }); if (e) return toast(e); done2(`🏢 ${S.corp.name}を設立した！`); }; return; }
  const C = S.corp;
  el.innerHTML = `<div class="aqgrid"><span>会社名</span><b>${esc(C.logo)} ${esc(C.name)}（${esc(C.form)}）</b><span>設立</span><b>${C.founded}日目</b><span>本社</span><b>${esc(C.hq)}</b><span>代表者</span><b>${esc(C.rep)}</b><span>役員</span><b>${esc(C.officers.join('・') || 'なし')}</b><span>資本金</span><b>${yen(C.cap)}</b><span>利益剰余金</span><b>${yen(Math.round(C.retained || 0))}</b><span>役員報酬</span><b>${yen(C.salary)}/月</b><span>会社への貸付</span><b>${yen(C.ownerLoan || 0)}</b><span>会社からの借入</span><b>${yen(C.loanToOwner || 0)}</b></div>
  <div class="fc-card"><h4 style="margin-top:0">個人 ↔ 会社のお金</h4><p class="muted" style="margin:0;font-size:12px">会社のお金を、自分のお金として自由には使えません。下のボタンで移します。</p><div class="row"><input type="number" id="tm" value="100000" step="10000" style="width:120px">${[['invest', '出資（個人→会社）'], ['lendToCorp', '会社に貸す'], ['repayOwner', '貸付を返してもらう'], ['lendToOwner', '会社から借りる'], ['dividend', '配当を受け取る'], ['sellAsset', '個人設備を会社に売る']].map(([k, n]) => `<button class="btn sm" data-tr="${k}">${n}</button>`).join('')}</div><div class="row"><label>役員報酬（月） <input type="number" id="sal" value="${C.salary}" step="10000" style="width:120px"></label><button class="btn sm" id="salgo">変更</button></div></div>`;
  el.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { const e = corpTransfer(b.dataset.tr, +$('#tm').value); if (e) return toast(e); done2('取引を記録した'); });
  $('#salgo').onclick = () => { C.salary = Math.max(0, +$('#sal').value || 0); done2('役員報酬を変更（月末に支払い）'); };
}
function hqFin(el) {
  const B = BZ(); const cur = { rev: 0, cogs: 0, labor: 0, sell: 0, cost: 0 }; for (const d in B.month) for (const k in cur) cur[k] += B.month[d][k] || 0; const pl = plOf(cur);
  const ar = B.ar.filter(x => !x.paid).reduce((a, x) => a + x.amt, 0), ap = B.ap.filter(x => !x.paid).reduce((a, x) => a + x.amt, 0); const debt = B.loans.reduce((a, l) => a + l.bal, 0);
  el.innerHTML = `<h4>今月（${B.mdays || 0}/${CCFG.month}日）の損益</h4><div class="aqgrid"><span>売上高</span><b>${yen(pl.rev)}</b><span>売上原価</span><b>${yen(cur.cogs)}</b><span>売上総利益</span><b>${yen(pl.gross)}</b><span>人件費</span><b>${yen(cur.labor)}</b><span>販売費</span><b>${yen(cur.sell)}</b><span>その他経費</span><b>${yen(cur.cost)}</b><span>営業利益</span><b style="color:${pl.op >= 0 ? '#7cc47c' : '#ff7a6a'}">${yen(pl.op)}</b></div>
  <h4>資産・負債</h4><div class="aqgrid"><span>現金（${isCorp() ? '会社' : '個人'}）</span><b>${yen(S.money)}</b><span>まだ受け取っていないお金</span><b>${yen(ar)}</b><span>まだ払っていないお金</span><b>${yen(ap)}</b><span>借入金</span><b>${yen(debt)}</b><span>累計の税金</span><b>${yen(B.taxPaid)}${isCorp() ? `（個人 ${yen(S.personal.taxPaid)}）` : ''}</b><span>税率</span><b>${isCorp() ? `法人${CCFG.tax.corp * 100}%・役員報酬${CCFG.tax.salary * 100}%` : `事業所得${CCFG.tax.personal * 100}%`}</b></div>
  <p class="muted" style="font-size:12px">売れた日と、お金が入る日はちがいます。工場の納品などは、14日後にお金が入ります。30日ごとに月末のしめがあり、税金・借りたお金の返済・役員のお給料が払われます。</p>
  <h4>月次決算の履歴</h4><div class="tw"><table class="t"><thead><tr><th>締め日</th><th>売上</th><th>営業利益</th><th>利息</th><th>税金</th><th>純利益</th></tr></thead><tbody>${B.months.map(m => `<tr><td>${m.day}日目</td><td class="num">${yen(m.rev)}</td><td class="num">${yen(m.op)}</td><td class="num">${yen(m.interest)}</td><td class="num">${yen(m.tax)}</td><td class="num">${yen(m.net)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">まだありません</td></tr>'}</tbody></table></div>
  <h4>取引の記録</h4><div class="tw"><table class="t"><tbody>${B.ledger.slice(0, 30).map(l => `<tr><td>${l.day}</td><td style="font-size:11px">${esc(l.div)}</td><td>${esc(l.note)}</td><td class="num" style="text-align:right;color:${l.amt >= 0 ? '#7cc47c' : '#ff9a8a'}">${yen(l.amt)}</td></tr>`).join('')}</tbody></table></div>`;
}
function hqBank(el) {
  const B = BZ(); const all = [...B.loans.map(l => [l, false]), ...((S.personal || {}).loans || []).map(l => [l, true])];
  el.innerHTML = `<div class="list">${Object.entries(CCFG.banks).map(([k, b]) => `<div class="item"><div class="grow"><div class="t">🏦 ${b.name}</div><div class="s">${b.desc}・基準金利${(b.base * 100).toFixed(1)}%〜・上限${yen(b.max)}</div></div><button class="btn sm pri" data-bk="${k}">融資を相談</button></div>`).join('')}</div>
  <h4>借入中</h4>${all.filter(([l]) => l.bal > 0).map(([l, p]) => `<div class="fc-card"><b>${CCFG.banks[l.bank].name}</b>・${p ? '個人' : isCorp() ? '法人' : '事業'}・${l.purpose === 'equip' ? '設備資金' : '運転資金'} ${l.late ? `<span class="pill bad">延滞${l.late}</span>` : ''}<div class="s">残高${yen(l.bal)}／借入${yen(l.amt)}・金利${(l.rate * 100).toFixed(2)}%（${l.type === 'var' ? '変動' : '固定'}）・毎月${yen(l.monthly)}・${l.paid}/${l.months}回${l.collateral ? '・担保あり' : ''}${l.guarantee ? '・個人保証' : ''}</div><div class="row"><button class="btn sm" data-pp="${l.id}">繰上返済</button><button class="btn sm" data-rf="${l.id}">借り換え</button></div></div>`).join('') || '<p class="muted">借入はありません</p>'}`;
  el.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => loanModal(b.dataset.bk));
  el.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => { const [l, p] = all.find(([x]) => x.id === +b.dataset.pp); const v = +prompt(`繰上返済額（残高${yen(l.bal)}）`, Math.min(l.bal, 100000)); if (!v) return; const e = prepay(l, v, p); if (e) return toast(e); done2('繰上返済した'); });
  el.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { const [l] = all.find(([x]) => x.id === +b.dataset.rf); const k = prompt(`借り換え先（${Object.entries(CCFG.banks).map(([k, b]) => `${k}=${b.name}`).join(' ')}）`, 'megumi'); if (!CCFG.banks[k]) return; const e = refinance(l, k); if (e) return toast(e); done2('借り換えた'); });
}
function loanModal(bk) {
  const K = CCFG.banks[bk];
  const b = modal(`<h3>🏦 ${K.name}に融資を相談</h3><div class="fc-grid2"><label>借り手 ${sel2('lw', isCorp() ? [['corp', '法人（会社）'], ['personal', '個人']] : [['personal', '個人事業']], isCorp() ? 'corp' : 'personal')}</label><label>資金の用途 ${sel2('lpu', [['equip', '設備資金'], ['op', '運転資金']], 'equip')}</label><label>借入金額 <input type="number" id="la" value="1000000" step="100000"></label><label>返済期間（月） ${sel2('lm2', [[12, '12か月'], [36, '36か月'], [60, '60か月'], [120, '120か月']], 36)}</label><label>金利 ${sel2('lt', [['fixed', '固定金利'], ['var', '変動金利（低め・毎月変動）']], 'fixed')}</label><label>事業計画 ${sel2('lpl', [['good', 'しっかりした計画書を出す'], ['ok', '簡単な計画書'], ['none', 'なし']], 'ok')}</label><label class="row"><input type="checkbox" id="lc"> 担保を入れる</label><label class="row"><input type="checkbox" id="lg"> 個人保証をつける</label></div><div id="lres" class="fc-eval"></div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn" data-x="chk">審査を受ける</button><button class="btn pri" data-x="ok" disabled>借りる</button></div>`);
  const o = () => ({ who: b.querySelector('#lw').value, purpose: b.querySelector('#lpu').value, amt: +b.querySelector('#la').value, months: +b.querySelector('#lm2').value, type: b.querySelector('#lt').value, plan: b.querySelector('#lpl').value, collateral: b.querySelector('#lc').checked, guarantee: b.querySelector('#lg').checked });
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=chk]').onclick = () => { const s = screen(bk, o()); b.querySelector('#lres').innerHTML = s.ok ? `✅ 審査通過（評価${s.score}/基準${s.need}）<br>金利 ${(s.rate * 100).toFixed(2)}%・毎月の返済 ${yen(s.monthly)}` : `❌ 審査不通過（評価${s.score}/基準${s.need}）<br>${esc(s.why)}`; b.querySelector('[data-x=ok]').disabled = !s.ok; S.min += 30; };
  b.querySelector('[data-x=ok]').onclick = () => { const s = borrow(bk, o()); closeModal(); if (!s.ok) return toast(s.why); done2(`${yen(o().amt)}を借りた（毎月${yen(s.monthly)}を返済）`); };
}
function hqHr(el) {
  const H = HR(); S.staff.forEach(hrInit); const c = H.cost[0];
  const by = { store: {}, div: {} }; for (const s of S.staff) { const p = (c && c.pays[s.id]) || dayPay(s, hrs(s.shift[weekday()])); const st = s.assign ? ({ ranch: '農業・畜産', farm: '農業・畜産', forage: '農業・畜産', aqua: '水産・養殖', fish: '水産・養殖', factory: '食品製造', acct: '本社', hr: '本社', train: '研修' }[s.assign] || '本社') : storeName(s.store); by.store[st] = (by.store[st] || 0) + p; const dv = s.assign ? st : 'レストラン'; by.div[dv] = (by.div[dv] || 0) + p; }
  el.innerHTML = `<div class="aqgrid"><span>スタッフ</span><b>${S.staff.length}人</b><span>昨日の人件費</span><b>${yen(c ? c.total : 0)}</b><span>直近30日</span><b>${yen(H.cost.reduce((a, x) => a + x.total, 0))}</b><span>福利厚生</span><b>${H.welfare ? '導入しています（人件費 +15%・やる気が上がります）' : 'なし'} <button class="btn sm" id="wf">${H.welfare ? 'やめる' : '導入する'}</button></b></div>
  <h4>店舗・事業部別の人件費（1日）</h4><div class="aqgrid">${Object.entries(by.store).map(([k, v]) => `<span>${esc(k)}</span><b>${yen(v)}</b>`).join('')}</div>
  <p class="muted" style="font-size:12px">お給料の決め方・シフト・昇進・ボーナスは、「スタッフ」画面で、それぞれのスタッフの「人事」から決めます。</p><button class="btn" id="tostaff">スタッフ画面へ</button>`;
  $('#wf').onclick = () => { H.welfare = !H.welfare; done2(H.welfare ? '福利厚生（社会保険・有給休暇）を導入' : '福利厚生をやめた'); };
  $('#tostaff').onclick = () => go('staff');
}
function hqDiv(el) {
  const B = BZ(); const last = B.months[0] ? B.months[0].divs : {};
  el.innerHTML = CCFG.divs.map(d => { const D = B.divs[d]; const m = B.month[d] || {}; const pl = plOf(m); const pm = last[d] ? plOf(last[d]) : null; const exp = (m.cogs || 0) + (m.labor || 0) + (m.sell || 0) + (m.cost || 0);
    return `<div class="fc-card ${D.closed ? 'muted' : ''}"><div class="row" style="justify-content:space-between"><b>${d}</b><span class="pill ${D.closed ? 'bad' : D.policy === '拡大' ? 'ok' : ''}">${D.closed ? '撤退' : D.policy}</span></div><div class="aqgrid"><span>責任者</span><b>${esc((S.staff.find(s => s.id === D.head) || {}).name || '未設定')}</b><span>今月の売上</span><b>${yen(pl.rev)}</b><span>経費</span><b>${yen(exp)}${D.budget ? `（予算${yen(D.budget)}${exp > D.budget ? ' <span style="color:#ff7a6a">超過</span>' : ''}）` : ''}</b><span>営業利益</span><b>${yen(pl.op)}</b><span>先月</span><b>${pm ? `売上${yen(pm.rev)}・利益${yen(pm.op)}` : '—'}</b><span>研究開発・投資</span><b>${yen(D.rd || 0)}</b></div>
    <div class="row">${sel2('dh' + CCFG.divs.indexOf(d), [['', '責任者なし'], ...S.staff.map(s => [s.id, s.name])], D.head || '')}${['拡大', '維持', '縮小'].map(p => `<button class="btn sm ${D.policy === p ? 'on' : ''}" data-dp="${d}:${p}">${p}</button>`).join('')}<button class="btn sm" data-db="${d}">予算</button><button class="btn sm" data-dr="${d}">研究開発・設備投資</button><button class="btn sm ${D.closed ? '' : 'hot'}" data-dx="${d}">${D.closed ? '再開' : '撤退'}</button></div></div>`; }).join('') + '<p class="muted" style="font-size:12px">自分の農場・牧場・養殖場でとれた食材は、冷蔵庫からレストランや工場（工場の「在庫管理」→「冷蔵庫から搬入」）に回せます。工場の製品は「レストランへ回す」でお店に出したり、市場に出品したりできます。</p>';
  CCFG.divs.forEach((d, i) => { const s = $('#dh' + i); s.onchange = () => { B.divs[d].head = s.value ? +s.value : null; save(); }; });
  el.querySelectorAll('[data-dp]').forEach(b => b.onclick = () => { const [d, p] = b.dataset.dp.split(':'); B.divs[d].policy = p; done2(`${d}の方針：${p}`); });
  el.querySelectorAll('[data-db]').forEach(b => b.onclick = () => { const v = +prompt('今月の経費予算（円）', B.divs[b.dataset.db].budget || 300000); if (v >= 0) { B.divs[b.dataset.db].budget = v; done2('予算を設定'); } });
  el.querySelectorAll('[data-dr]').forEach(b => b.onclick = () => { const d = b.dataset.dr; const v = +prompt('研究開発・設備投資の額（円）', 200000); if (!v) return; if (S.money < v) return toast('資金が足りません'); S.money -= v; B.divs[d].rd = (B.divs[d].rd || 0) + v; bizBook(d.replace('事業部', ''), -v, '研究開発・設備投資', 'cost'); if (/レストラン/.test(d)) S.rest.rep = clamp(S.rest.rep + v / 2e6, 0, 5); if (/ブランド/.test(d)) brands().forEach(x => x.aware = clamp(x.aware + v / 1e5, 0, 100)); done2('投資した'); });
  el.querySelectorAll('[data-dx]').forEach(b => b.onclick = () => { const D = B.divs[b.dataset.dx]; D.closed = !D.closed; done2(D.closed ? 'この部門をやめる（記録は残ります）' : '部門を再開'); });
}
function hqStore(el) {
  const H = HR(); const A = restAuto();
  el.innerHTML = `<div class="fc-card"><b>本店（レストラン）</b> ${S.rest.owned ? `評判${r1(S.rest.rep)}・客席${S.rest.seats}・${A.on ? `自動営業 ${minHM(A.open)}〜${minHM(A.close)}` : '自動営業オフ'}` : '未開業'} <button class="btn sm" id="torest">設定</button></div>
  ${H.stores.map(st => `<div class="fc-card"><b>${esc(st.name)}</b>・客席${st.seats}・評判${r1(st.rep)}・${minHM(st.open)}〜${minHM(st.close)}・スタッフ${S.staff.filter(s => s.store === st.id).length}人・メニュー${st.menu.length}品<div class="s">本日 ${yen(st.daySales || 0)}（${st.dayCount || 0}人）・累計${yen(st.total || 0)}${st.issues ? `・問題：${[st.issues.staff ? 'スタッフ不足' : '', st.issues.busy ? `満席で${st.issues.busy}人を断った` : ''].filter(Boolean).join('・')}` : ''}</div><div class="row"><button class="btn sm" data-sm="${st.id}">メニューを本店と同じに</button><button class="btn sm" data-sh="${st.id}">営業時間</button><button class="btn sm" data-ss="${st.id}">シフト自動作成</button></div></div>`).join('')}
  <button class="btn pri" id="nb">支店を出す（${yen(HCFG.branchPrice)}）</button><p class="muted" style="font-size:12px">支店は、スタッフだけで営業します。スタッフ画面で「勤務店舗」を支店にすると、そこで働いてもらえます。家賃・光熱費 ${yen(HCFG.branchUpkeep)}/日。</p>`;
  $('#torest').onclick = () => go('rest');
  $('#nb').onclick = () => { if (!S.rest.owned) return toast('まず本店（レストラン）を開業してください'); if (S.money < HCFG.branchPrice) return toast('資金が足りません'); const n = prompt('支店の名前', `${H.stores.length + 2}号店`); if (!n) return; S.money -= HCFG.branchPrice; bizBook('レストラン', -HCFG.branchPrice, '支店の出店', 'cost'); H.stores.push({ id: 'st' + nid(), name: n, seats: 8, rep: 2.5, open: 660, close: 1260, menu: JSON.parse(JSON.stringify(S.rest.menu)), total: 0 }); done2(`${n}を開店！スタッフを配置しよう`); };
  el.querySelectorAll('[data-sm]').forEach(b => b.onclick = () => { H.stores.find(x => x.id === b.dataset.sm).menu = JSON.parse(JSON.stringify(S.rest.menu)); done2('メニューを更新'); });
  el.querySelectorAll('[data-sh]').forEach(b => b.onclick = () => { const st = H.stores.find(x => x.id === b.dataset.sh); const v = prompt('営業時間（例 11-22）', `${st.open / 60}-${st.close / 60}`); if (!v) return; const [a, z] = v.split('-').map(Number); if (a >= 0 && z > a && z <= 24) { st.open = a * 60; st.close = z * 60; done2('営業時間を変更'); } });
  el.querySelectorAll('[data-ss]').forEach(b => b.onclick = () => { autoShift(b.dataset.ss); H.autoShift[b.dataset.ss] = true; done2('シフトを自動作成（以後毎日）'); });
}
function hqSub(el) {
  if (!isCorp()) { el.innerHTML = '<p class="muted">会社を設立すると、持株比率と子会社を管理できます。</p>'; return; }
  const C = S.corp; C.subs = C.subs || [];
  el.innerHTML = `<h4>株式（持株比率）</h4><div class="aqgrid">${C.shares.map(s => `<span>${esc(s.name)}${s.you ? '（あなた）' : ''}</span><b>${fbar(s.pct, 100)} ${s.pct}%</b>`).join('')}</div><div class="row"><button class="btn sm" id="inv">外部から出資を受ける</button></div><p class="muted" style="font-size:12px">株は「会社のどれだけを持っているか」を表します（株価や上場はありません）。</p>
  <h4>子会社</h4>${C.subs.map(x => `<div class="item"><div class="grow"><div class="t">${esc(x.name)}</div><div class="s">資本金${yen(x.cap)}・持株${x.pct}%・資金${yen(x.cash)}・事業：${esc(x.div)}</div></div><button class="btn sm" data-sx="${x.id}">資金を移す</button></div>`).join('') || '<p class="muted">子会社はありません</p>'}<button class="btn" id="ns">子会社を設立</button>`;
  $('#inv').onclick = () => { const pct = +prompt('何%を外部に渡しますか（1〜49）', 10); if (!pct) return; const amt = Math.round(Math.max(1e6, (BZ().months[0] ? BZ().months[0].net * 12 : C.cap) * 3) * pct / 100); confirmBox(`${pct}%と引き換えに${yen(amt)}の出資を受けますか？`, '受ける', () => { const e = outsideInvest(pct, amt); if (e) return toast(e); done2('出資を受けた'); }); };
  $('#ns').onclick = () => { const n = prompt('子会社名', `${C.name}フーズ`); if (!n) return; const cap = +prompt('資本金（親会社から出資）', 1000000); if (!cap || S.money < cap) return toast('資金が足りません'); const div = prompt(`担当事業（${CCFG.divs.join('・')}）`, '食品製造事業部'); S.money -= cap; C.subs.push({ id: nid(), name: n, cap, pct: 100, cash: cap, div: div || '' }); done2(`子会社「${n}」を設立`); };
  el.querySelectorAll('[data-sx]').forEach(b => b.onclick = () => { const x = C.subs.find(s => s.id === +b.dataset.sx); const v = +prompt('親→子に移す金額（マイナスで子→親）', 100000); if (!v) return; if (v > 0 && S.money < v) return toast('親会社の資金不足'); if (v < 0 && x.cash < -v) return toast('子会社の資金不足'); S.money -= v; x.cash += v; done2('資金を移した'); });
}

/* =================== スタッフ：人事 =================== */
const _staffExtrasHR = staffExtras;
staffExtras = function (s) {
  hrInit(s); const H = HR(); const t = H.today[s.id] || {}; const stores = [['main', '本店'], ...H.stores.map(x => [x.id, x.name])];
  return _staffExtrasHR(s) + `<div class="hr-box"><div class="row" style="justify-content:space-between"><b>人事</b><span class="pill">${esc(s.title)}・${HCFG.tracks[s.track]}</span></div>
  <div class="aqgrid"><span>給与</span><b>${s.pay.type === 'hour' ? '時給' : '月給'} ${yen(s.pay.rate)}（希望 ${yen(wantPay(s))}・満足度${Math.round(paySat(s) * 100)}%）</b><span>今日</span><b>${t.off ? '休日' : t.absent ? '<span style="color:#ff7a6a">欠勤</span>' : t.late ? `${t.late}分遅刻` : '出勤'}・勤務店舗 ${esc(storeName(s.store))}</b>
  <span>疲労</span><b>${fbar(s.fatigue, 100, '#f0a0b0')} ${Math.round(s.fatigue)}</b><span>体調</span><b>${fbar(s.health, 100, hCol(s.health))} ${Math.round(s.health)}</b><span>やる気</span><b>${fbar(s.motiv, 100, '#f2c063')} ${Math.round(s.motiv)}</b><span>人間関係</span><b>${fbar(s.rel, 100, '#8bf')} ${Math.round(s.rel)}</b><span>職場への慣れ</span><b>${Math.round(s.adapt)}</b><span>評価・実績</span><b>${Math.round(s.eval)}点・勤務${s.days}日・提供${s.served}皿・希望：${esc(s.want)}</b></div>
  <div class="hr-shift">${WEEK.map((w, d) => `<button class="${s.shift[d] ? 'on' : ''}" data-sf="${s.id}:${d}">${w}<small>${s.shift[d] ? `${minHM(s.shift[d][0])}-${minHM(s.shift[d][1])}` : '休'}</small></button>`).join('')}</div>
  <div class="row">${sel2('ps' + s.id, [['hour', '時給制'], ['month', '月給制']], s.pay.type)}<button class="btn sm" data-ra="${s.id}">昇給＋5%</button><button class="btn sm" data-bo="${s.id}">賞与</button>${sel2('ti' + s.id, HCFG.titles.map(t => [t[0], `${t[0]}${t[1] ? `（+${yen(t[1])}/日）` : ''}`]), s.title)}${sel2('tr' + s.id, Object.entries(HCFG.tracks), s.track)}${sel2('so' + s.id, stores, s.store)}</div>
  ${s.log.length ? `<div class="s muted">${s.log.slice(0, 3).map(esc).join('・')}</div>` : ''}</div>`;
};
const _bindStaffExtrasHR = bindStaffExtras;
bindStaffExtras = function (el) {
  _bindStaffExtrasHR(el);
  for (const s of S.staff) {
    const g = id => el.querySelector('#' + id + s.id);
    if (g('ps')) g('ps').onchange = e => { const v = e.target.value; if (v === s.pay.type) return; s.pay = v === 'month' ? { type: 'month', rate: Math.round(s.pay.rate * 170 / 1000) * 1000 } : { type: 'hour', rate: Math.round(s.pay.rate / 170 / 10) * 10 }; done2('給与形態を変更'); };
    if (g('ti')) g('ti').onchange = e => { const old = HCFG.titles.findIndex(t => t[0] === s.title), nw = HCFG.titles.findIndex(t => t[0] === e.target.value); s.title = e.target.value; s.motiv = clamp(s.motiv + (nw > old ? 12 : -18) + (s.title === s.want ? 8 : 0), 0, 100); s.log.unshift(`${S.day}日目 ${nw > old ? '昇進' : '降格'}：${s.title}`); if (s.title === '店長') HR().autoShift[s.store] = true; done2(`${s.name}を${s.title}に${nw > old ? '昇進' : '変更'}`); };
    if (g('tr')) g('tr').onchange = e => { s.track = e.target.value; done2('キャリアを変更'); };
    if (g('so')) g('so').onchange = e => { s.store = e.target.value; s.adapt = Math.max(0, s.adapt - 20); done2(`${s.name}を${storeName(s.store)}に配置（応援）`); };
  }
  el.querySelectorAll('[data-ra]').forEach(b => b.onclick = () => { const s = S.staff.find(x => x.id === +b.dataset.ra); s.pay.rate = Math.round(s.pay.rate * 1.05 / 10) * 10; s.motiv = clamp(s.motiv + 8, 0, 100); done2('昇給した'); });
  el.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { const s = S.staff.find(x => x.id === +b.dataset.bo); const v = +prompt('賞与の額', 30000); if (!v || S.money < v) return; S.money -= v; bizBook(staffDiv(), -v, `${s.name}の賞与`, 'labor'); s.motiv = clamp(s.motiv + v / 3000, 0, 100); done2('賞与を支給した'); });
  el.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.sf.split(':').map(Number); const s = S.staff.find(x => x.id === id); if (s.shift[d]) { const v = prompt(`${WEEK[d]}曜日の勤務（例 10-19、空欄で休み）`, `${s.shift[d][0] / 60}-${s.shift[d][1] / 60}`); if (v == null) return; if (!v.trim()) s.shift[d] = null; else { const [a, z] = v.split('-').map(Number); if (a >= 0 && z > a && z <= 24) s.shift[d] = [a * 60, z * 60]; } } else s.shift[d] = [600, 1080]; done2('シフトを変更'); });
};

/* =================== レストラン：自動営業 =================== */
const _renderRestBZ = renderRest;
renderRest = function (el) {
  _renderRestBZ(el); if (!S.rest.owned) return; const A = restAuto(); const R = S.rest;
  const crew = S.staff.filter(s => s.store === 'main' && !s.assign); const now = crew.filter(s => onShiftNow(hrInit(s), S.min)); const iss = R.issues || {};
  const prob = iss.ing || iss.staff || iss.busy;
  el.querySelector('.section').insertAdjacentHTML('beforebegin', `<div class="section no-tab ux-auto ${A.on ? 'on' : ''}"><div class="ux-auto-h"><span class="ux-ti">🤖</span><div class="grow"><b>自動営業 ${A.on ? '<span class="pill ok">ON</span>' : '<span class="pill">OFF</span>'}${prob ? ' <span class="pill warn">⚠ 問題あり</span>' : ''}</b><small>${minHM(A.open)}〜${minHM(A.close)}・勤務中${now.length}人・本日${yen(R.daySales)}／${R.dayCount}人</small></div><button class="btn sm ${A.on ? 'on' : 'pri'}" id="rauto">${A.on ? '止める' : 'ONにする'}</button><button class="btn sm" id="rset">設定 ›</button></div></div>`);
  $('#rauto').onclick = () => { A.on = !A.on; if (A.on && !crew.length) toast('本店で働くスタッフがいません（スタッフ画面で雇って、本店に入れましょう）'); if (A.on && !R.menu.length) toast('メニューを登録してください'); S.rest.autoClock = nowT(); done2(A.on ? '自動営業をONにした' : '自動営業をOFFにした'); };
  $('#rset').onclick = () => openSheet('rauto', '自動営業の設定', restAutoSheet, { icon: '🤖', sub: 'あなたがいなくてもスタッフが営業', live: true });
};
function restAutoSheet(b) {
  const A = restAuto(); const R = S.rest; const iss = R.issues || {};
  const crew = S.staff.filter(s => s.store === 'main' && !s.assign); const now = crew.filter(s => onShiftNow(hrInit(s), S.min));
  b.innerHTML = `<p class="muted" style="margin:0;font-size:12px">スタッフが注文をとって、料理を作って、出して、お会計までしてくれます。店長がいると評判が上がりやすく、料理長がいると味が安定します。あなたもいつでも「営業を開始してキッチンへ」から一緒に働けます。</p>
  <div class="aqgrid"><span>状態</span><b>${A.on ? 'ON（自動営業中）' : 'OFF'} <button class="btn sm ${A.on ? 'on' : 'pri'}" data-x="on">${A.on ? '止める' : 'ONにする'}</button></b><span>営業時間</span><b>${minHM(A.open)}〜${minHM(A.close)} <button class="btn sm" data-x="hours">変更</button></b><span>勤務中</span><b>${now.map(s => esc(s.name)).join('・') || 'なし'}（本店配属${crew.length}人）</b><span>食材の自動仕入れ</span><b>${A.autoBuy ? 'ON（在庫不足はスーパー価格×1.15）' : 'OFF'} <button class="btn sm" data-x="buy">切替</button></b><span>本日</span><b>${yen(R.daySales)}・${R.dayCount}人${R.qn ? `・平均品質${Math.round(R.qsum / R.qn)}` : ''}</b>${iss.ing || iss.staff || iss.busy ? `<span>問題</span><b style="color:#e8b04a">${[iss.ing ? `食材不足で${iss.ing}皿出せず` : '', iss.staff ? 'スタッフ不足の時間帯あり' : '', iss.busy ? `手が回らず${iss.busy}人を逃した` : ''].filter(Boolean).join('・')}</b>` : ''}</div>
  <div class="ux-acts"><button class="btn" data-x="shift">📅 シフト自動作成</button><button class="btn" data-x="staff">👥 スタッフ配置へ</button></div>`;
  const q = s => b.querySelector(`[data-x=${s}]`);
  q('on').onclick = () => $('#rauto').click();
  q('hours').onclick = () => { const v = prompt('営業時間（例 11-22）', `${A.open / 60}-${A.close / 60}`); if (!v) return; const [a, z] = v.split('-').map(Number); if (a >= 0 && z > a && z <= 24) { A.open = a * 60; A.close = z * 60; done2('営業時間を変更'); } };
  q('buy').onclick = () => { A.autoBuy = !A.autoBuy; done2(); };
  q('shift').onclick = () => { autoShift('main'); HR().autoShift.main = true; done2('シフトを自動作成した（以後毎日）'); };
  q('staff').onclick = () => go('staff');
}
/* reset per-day counters for main store */
const _endDayBZ = endDay;
endDay = function () { const r = _endDayBZ.apply(this, arguments); S.rest.issues = {}; S.rest.qsum = 0; S.rest.qn = 0; for (const st of HR().stores) { st.issues = {}; } return r; };

/* =================== 工場UIへの追加 =================== */
const _fProdBZ = fProd;
fProd = function (el) {
  _fProdBZ(el); const F = FS2();
  el.querySelectorAll('[data-js]').forEach(b => { const j = F.jobs.find(x => x.id === b.dataset.js); if (!j) return; b.insertAdjacentHTML('beforebegin', `<select data-jp="${j.id}">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}" ${(j.prio || 'mid') === k ? 'selected' : ''}>優先度 ${v[0]}</option>`).join('')}</select>`); });
  el.querySelectorAll('[data-jp]').forEach(s => s.onchange = () => { F.jobs.find(x => x.id === s.dataset.jp).prio = s.value; done2('優先度を変更'); });
  const go2 = $('#fjGo'); if (go2) { go2.insertAdjacentHTML('beforebegin', `<select id="fjPr">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}" ${k === 'mid' ? 'selected' : ''}>優先度 ${v[0]}</option>`).join('')}</select><label class="pill"><input type="checkbox" id="fjRes"> 予約</label>`);
    const orig = go2.onclick; go2.onclick = () => { const pr = $('#fjPr').value; const res = $('#fjRes').checked; const h = res ? +prompt('何時間後に開始しますか？（ゲーム内時間）', 12) : 0; const n0 = F.jobs.length; orig(); const j = F.jobs[n0]; if (!j) return; j.prio = pr; if (h > 0) { j.startAt = nowT() + h * 60; j.status = 'reserved'; } save(); render(); }; }
  const sel = el.querySelector('select#fjM'); if (sel) { const o = sel.querySelector('option[value=continuous]'); if (o) o.textContent = '連続生産'; }
  el.querySelector('.fc-card p.muted') && (el.querySelector('.fc-card p.muted').textContent = '工場は24時間、自動で動きます。材料と設備がそろうと、作りはじめます。いっぺんに作れる数が足りないときは、優先度の高いものから作ります。');
  el.insertAdjacentHTML('beforeend', `<h3>在庫連動の自動生産</h3><div class="list">${F.products.filter(p => p.versions.some(v => v.final)).map(p => { const a = p.auto || {}; const stock = F.wh.filter(l => l.pid === p.id).reduce((x, l) => x + l.qty, 0); return `<div class="item"><div class="grow"><div class="t">${esc(p.name)} <span class="muted">在庫${stock}</span></div><div class="s">最低在庫 <input type="number" data-am="${p.id}" value="${a.min || 50}" style="width:70px"> を下回ったら <input type="number" data-aq="${p.id}" value="${a.qty || 100}" style="width:70px"> 個を自動で作ります</div></div><button class="btn sm ${a.on ? 'on' : ''}" data-ao="${p.id}">${a.on ? '自動補充ON' : 'OFF'}</button></div>`; }).join('') || '<div class="muted">確定した商品がありません</div>'}</div>`);
  el.querySelectorAll('[data-ao]').forEach(b => b.onclick = () => { const p = F.products.find(x => x.id === b.dataset.ao); p.auto = Object.assign(p.auto || {}, { on: !(p.auto && p.auto.on), min: +el.querySelector(`[data-am="${p.id}"]`).value || 50, qty: +el.querySelector(`[data-aq="${p.id}"]`).value || 100 }); factoryTick(false); done2(p.auto.on ? '自動補充をONにした' : '自動補充をOFF'); });
  el.querySelectorAll('[data-am],[data-aq]').forEach(i => i.onchange = () => { const p = F.products.find(x => x.id === (i.dataset.am || i.dataset.aq)); p.auto = p.auto || {}; p.auto[i.dataset.am ? 'min' : 'qty'] = +i.value; save(); });
};
const _fStockBZ = fStock;
fStock = function (el) {
  _fStockBZ(el); const F = FS2(); F.procure = F.procure || {};
  el.querySelectorAll('h3').forEach(h => { if (h.textContent === '完成品倉庫') h.insertAdjacentHTML('afterend', '<p class="muted" style="margin:0;font-size:12px">倉庫にはいくらでも入ります。賞味期限が切れたものは、自動で分けておかれます。</p>'); });
  el.querySelectorAll('[data-ro]').forEach(b => { const id = b.dataset.ro; const c = F.procure[id] || {}; b.insertAdjacentHTML('beforebegin', `<button class="btn sm ${c.on ? 'on' : ''}" data-ap="${id}">${c.on ? `自動仕入れ（${c.min}未満で${c.qty}）` : '自動仕入れ'}</button>`); });
  el.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => { const id = b.dataset.ap; const I = ING[id]; const c = F.procure[id] || { on: false, min: I.unit === 'g' || I.unit === 'ml' ? 5000 : 50, qty: I.unit === 'g' || I.unit === 'ml' ? 20000 : 200, sup: 'general' };
    const m = modal(`<h3>自動仕入れ：${esc(I.name)}</h3><div class="fc-grid2"><label>最低在庫（${I.unit}） <input type="number" id="pmn" value="${c.min}"></label><label>発注数量（${I.unit}） <input type="number" id="pqt" value="${c.qty}"></label><label>仕入れ先 ${sel2('psu', Object.entries(FSUP).map(([k, v]) => [k, `${v.name}（${v.mul === 1 ? '標準価格' : '価格×' + v.mul}・品質★${v.q}・${v.lead}日で納品）`]), c.sup)}</label></div><p class="muted" style="margin:0">現在在庫 ${r1(rawAmt(id))}${I.unit}・発注中 ${(F.po || []).filter(o => o.id === id && !o.done).reduce((a, o) => a + o.amt, 0)}${I.unit}。お金が足りないときは注文しません。</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="off">OFFにする</button><button class="btn pri" data-x="on">ONで保存</button></div>`);
    const sv = on => { F.procure[id] = { on, min: +m.querySelector('#pmn').value, qty: +m.querySelector('#pqt').value, sup: m.querySelector('#psu').value }; closeModal(); factoryTick(false); done2(on ? '自動仕入れを設定した' : '自動仕入れOFF'); };
    m.querySelector('[data-x=on]').onclick = () => sv(true); m.querySelector('[data-x=off]').onclick = () => sv(false); });
  if ((F.po || []).some(o => !o.done)) el.insertAdjacentHTML('afterbegin', `<div class="fc-card"><b>発注中</b>${F.po.filter(o => !o.done).map(o => `<div class="s">${ING[o.id].name} ${o.amt}${ING[o.id].unit}・${FSUP[o.sup].name}・${Math.max(0, Math.ceil((o.arrive - nowT()) / 60))}時間後に納品</div>`).join('')}</div>`);
};
const _fQcBZ = fQc;
fQc = function (el) {
  _fQcBZ(el); const F = FS2();
  el.querySelectorAll('[data-lot]').forEach(d => { const b = F.batches.find(x => x.id === d.dataset.lot); if (!b) return; d.querySelector('.t').insertAdjacentHTML('beforeend', `${b.recalled ? ' <span class="pill bad">リコール済</span>' : b.alert ? ' <span class="pill warn">苦情あり</span>' : ''}${b.exp ? ` <span class="pill">賞味期限 ${b.exp}日目</span>` : ''}${b.recalled ? '' : ` <button class="btn sm hot" data-rc="${b.id}">リコール</button>`}`); });
  el.querySelectorAll('[data-rc]').forEach(b => b.onclick = e => { e.stopPropagation(); confirmBox(`ロット${b.dataset.rc}をリコールしますか？（売るのをやめて回収します。お金がかかり、ブランドの信頼が下がります）`, 'リコールする', () => { const e2 = recallLot(b.dataset.rc); if (e2) return toast(e2); done2('リコールを実施した'); }); });
};
const _fOrdersBZ = fOrders;
fOrders = function (el) {
  _fOrdersBZ(el); const F = FS2(); F.oem = F.oem || [];
  el.querySelectorAll('[data-os]').forEach(b => b.insertAdjacentHTML('afterend', `<button class="btn sm" data-oext="${b.dataset.os}">外部配送</button><button class="btn sm" data-ores="${b.dataset.os}">出荷予約</button>`));
  el.querySelectorAll('[data-oext]').forEach(b => b.onclick = () => { const o = F.orders.find(x => x.id === b.dataset.oext); const e = extShip(o); if (e) return toast(e); done2('外部配送で出荷した'); });
  el.querySelectorAll('[data-ores]').forEach(b => b.onclick = () => { const o = F.orders.find(x => x.id === b.dataset.ores); const h = +prompt('何時間後に出荷しますか？（ゲーム内時間）', 6); if (!(h > 0)) return; const by = confirm('外部配送業者に委託しますか？（キャンセルで自社配送）') ? 'ext' : 'own'; o.shipAt = nowT() + h * 60; o.shipBy = by; done2(`${h}時間後に${by === 'ext' ? '外部配送' : '自社配送'}で出荷予約`); });
  el.querySelectorAll('.item .s').forEach(s => { const o = F.orders.find(x => s.closest('.item').querySelector(`[data-os="${x.id}"]`)); if (o && o.shipAt) s.insertAdjacentHTML('beforeend', `・<b>出荷予約 ${Math.max(0, Math.ceil((o.shipAt - nowT()) / 60))}時間後（${o.shipBy === 'ext' ? '外部' : '自社'}）</b>`); });
  el.insertAdjacentHTML('afterbegin', `<h3>OEM受託製造</h3><div class="list">${F.oem.filter(o => ['offer', 'accepted'].includes(o.status) || o.doneDay > S.day - 5).map(o => { const T = FTPL[o.tpl]; const stock = o.pid ? F.wh.filter(l => l.pid === o.pid).reduce((a, l) => a + l.qty, 0) : 0; return `<div class="item"><div class="grow"><div class="t">${esc(o.co)}：${T.em} ${T.name} ${o.qty}個 <span class="pill ${o.status === 'done' ? 'ok' : ''}">${{ offer: '依頼', accepted: '受注済', done: '納品済', failed: '不履行', expired: '期限切れ' }[o.status]}</span></div><div class="s">報酬${yen(o.reward)}・納期${o.due}日目${o.status === 'accepted' ? `・完成在庫${stock}/${o.qty}` : ''}・必要設備：${[...new Set(T.steps.filter(s => s.eq).map(s => FEQ[s.eq] ? FEQ[s.eq].name : s.eq))].join('・')}</div></div>${o.status === 'offer' ? `<button class="btn sm pri" data-oa2="${o.id}">受注</button><button class="btn sm" data-od2="${o.id}">辞退</button>` : o.status === 'accepted' ? `<button class="btn sm pri" data-odl="${o.id}" ${stock >= o.qty ? '' : 'disabled'}>納品</button>` : ''}</div>`; }).join('') || '<div class="muted">ほかの会社からの製造の依頼（OEM）はありません（ときどき届きます）</div>'}</div>`);
  el.querySelectorAll('[data-oa2]').forEach(b => b.onclick = () => { acceptOem(F.oem.find(o => o.id === b.dataset.oa2)); factoryTick(false); done2('OEMを受注（自動生産を開始）'); });
  el.querySelectorAll('[data-od2]').forEach(b => b.onclick = () => { F.oem.find(o => o.id === b.dataset.od2).status = 'expired'; done2('辞退した'); });
  el.querySelectorAll('[data-odl]').forEach(b => b.onclick = () => { const e = deliverOem(F.oem.find(o => o.id === b.dataset.odl)); if (e) return toast(e); done2('OEM商品を納品した'); });
};
const _fDevBZ = fDev;
fDev = function (el) {
  _fDevBZ(el); const F = FS2(); const nb = $('#fNew'); if (!nb) return;
  nb.insertAdjacentHTML('afterend', '<button class="btn" id="fOrig">🍳 オリジナル料理を商品化</button>');
  $('#fOrig').onclick = () => { const L = S.recipes.filter(r => !r.drink && (r.ings || []).length); if (!L.length) return toast('保存したレシピがありません（料理を完成させて「レシピとして保存」しましょう）'); const b = modal(`<h3>オリジナル料理を商品化</h3><div class="fc-grid2"><label>料理 ${sel2('or', L.map(r => [r.uid, `${r.name}（${r.score}点）`]), L[0].uid)}</label><label>商品形態 ${sel2('of', Object.entries(FORMS).map(([k, v]) => [k, `${v.name}（${STORE_N[v.store]}・目安${v.shelf}日）`]), 'frozen')}</label></div><p class="muted" style="margin:0">料理の材料と分量をもとに、試作品のレシピを作ります。「商品開発」で分量・作り方・パッケージを整えて、試食会で感想を聞いてから、製品として決めましょう（開発費 ¥50,000）。</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">試作を始める</button></div>`);
    b.querySelector('[data-x=no]').onclick = closeModal; b.querySelector('[data-x=ok]').onclick = () => { if (S.money < 50000) return toast('資金不足'); const r = S.recipes.find(x => x.uid === +b.querySelector('#or').value); const p = productFromRecipe(r, b.querySelector('#of').value); closeModal(); if (!p) return toast('材料がわからないため、商品にできません'); UI.fp = p.id; done2(`「${p.name}」の試作を始めた`); }; };
  const p = F.products.find(x => x.id === UI.fp) || F.products[0]; if (!p) return; const ev = evalVer(p, curVer(p));
  const ce = el.querySelector('.fc-eval'); if (ce) ce.insertAdjacentHTML('beforeend', `<br><small>🗓 賞味期限の目安：製造から${ev.shelf}日（材料・作り方・包装で自動で決まります）</small>`);
};
const _foodLabelBZ = foodLabel;
foodLabel = function (p, ver) { return _foodLabelBZ(p, ver).replace('<br><b>包装</b>', `<br><b>賞味期限</b> 製造日から${shelfDays(p, ver)}日<br><b>包装</b>`); };

/* =================== 行き先画面のカード・画面切り替え =================== */
const _renderBZ = render;
render = function () {
  Object.assign(SCREEN_NAME, { market: '市場', hq: '本社・経営' });
  if (UI.screen === 'market' || UI.screen === 'hq') { renderTop(); cv = null; $('#main').innerHTML = `<div class="scroll"><div class="wrap" id="scr"></div></div>`; (UI.screen === 'market' ? renderMarket : renderHQ)($('#scr')); return; }
  return _renderBZ();
};
const _renderHubBZ = renderHub;
renderHub = function (el) {
  _renderHubBZ(el); const fac = document.querySelector('#hub .hb-fac'); if (!fac) return; const M = MK();
  const nList = M.list.filter(l => l.qty > 0).length; const today = Object.values(M.stats[S.day] || {}).reduce((a, s) => a + s.rev, 0);
  fac.insertAdjacentHTML('beforebegin', `<button class="hb-s m w hb-fac hb-biz" data-go="market"><span class="hb-hd"><span style="font-size:clamp(16px,4.4vw,26px)">🏪</span><b>市場</b></span><small>${Object.keys(M.contracts).length ? `出品${nList}点・本日の売上${yen(today)}` : '料理を出品して、市場のお客さんに売る'}</small><span class="hb-fac-em">🥖🍱🥕</span></button><button class="hb-s m w hb-fac hb-biz" data-go="hq"><span class="hb-hd"><span style="font-size:clamp(16px,4.4vw,26px)">🏢</span><b>本社・経営</b></span><small>${isCorp() ? esc(S.corp.name) : '個人事業'}・財務・融資・人事・事業部</small><span class="hb-fac-em">📊💴</span></button>`);
  document.querySelectorAll('#hub .hb-biz').forEach(b => b.onclick = () => go(b.dataset.go));
};
