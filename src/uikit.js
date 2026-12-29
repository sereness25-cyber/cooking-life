/* =========================================================
   COOKING LIFE — UIキット：ポップアップシート・タブ化・説明ボタン
   縦に長い画面を「概要＋タップで詳細ポップアップ」に整理する共通層
   ========================================================= */
const UX = { stack: [], sheet: null, inSheet: false };


/* ---------- popup sheet (stackable) ---------- */
const _modalUX = modal, _closeModalUX = closeModal;
modal = function (html, cls = '') {
  if (UX.sheet && !UX.inSheet) { UX.stack.push(UX.sheet); UX.sheet = null; }
  return _modalUX(html, cls);
};
closeModal = function () {
  const was = UX.sheet; _closeModalUX(); UX.sheet = null;
  if (was && was.opt.onClose) was.opt.onClose();
  const prev = UX.stack.pop(); if (prev) openSheet(prev.key, prev.title, prev.build, prev.opt);
};
function sheetShown(key) { const m = $('#modal'); return UX.sheet && UX.sheet.key === key && !m.hidden && m.querySelector('.box.sheet'); }
/* openSheet is idempotent: same key → rebuild body in place, keeping scroll */
function openSheet(key, title, build, opt = {}) {
  const st = UX.stack.find(s => s.key === key); if (st) { Object.assign(st, { title, build, opt }); return null; }
  let box = sheetShown(key), top = 0;
  if (box) { top = box.querySelector('.sh-body').scrollTop; box.querySelector('.sh-t b').textContent = title; }
  else {
    UX.inSheet = true;
    box = modal(`<div class="sh-head"><div class="sh-t">${opt.icon ? `<span class="sh-ic">${opt.icon}</span>` : ''}<div><b></b>${opt.sub ? `<small>${esc(opt.sub)}</small>` : ''}</div></div><button class="sh-x" aria-label="閉じる">✕</button></div><div class="sh-body"></div>`, 'sheet ' + (opt.cls || ''));
    UX.inSheet = false; box.querySelector('.sh-t b').textContent = title;
    box.querySelector('.sh-x').onclick = () => closeModal();
  }
  UX.sheet = { key, title, build, opt, screen: UI.screen };
  const body = box.querySelector('.sh-body'); body.innerHTML = ''; body.onclick = null;
  build(body); body.scrollTop = top; return body;
}
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && UX.sheet) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && UX.sheet) closeModal(); });
/* detail popup from a copy of a node; taps on its buttons are forwarded to the original */
function cloneSheet(title, node, opt = {}) {
  openSheet('clone:' + title, title, body => {
    const c = node.cloneNode(true); c.classList.add('ux-full'); body.appendChild(c);
    body.onclick = e => {
      const t = e.target.closest('button,[data-ct]'); if (!t || !c.contains(t)) return;
      const i = [...c.querySelectorAll('*')].indexOf(t); const o = [...node.querySelectorAll('*')][i];
      if (o && !o.disabled) { closeModal(); o.click(); }
    };
  }, opt);
}
const _goUX = go;
go = function (sc) {
  if (sc !== UI.screen) {
    for (const s of UX.stack) if (s.opt.onClose) s.opt.onClose(); UX.stack = [];
    if (UX.sheet) { const s = UX.sheet; UX.sheet = null; _closeModalUX(); if (s.opt.onClose) s.opt.onClose(); }
  }
  return _goUX(sc);
};

/* ---------- dashboard tile helper ---------- */
const uxTile = (attr, ic, name, sub, badge = '') => `<button class="ux-tile" ${attr}><span class="ux-ti">${ic}</span><span class="ux-tt"><b>${name}</b><small>${sub}</small></span>${badge ? `<span class="ux-badge">${badge}</span>` : ''}<span class="ux-chev">›</span></button>`;
const uxKpi = list => `<div class="ux-kpi">${list.map(([n, v, c]) => `<div><small>${n}</small><b ${c ? `style="color:${c}"` : ''}>${v}</b></div>`).join('')}</div>`;

/* ---------- automatic tidy-up after each screen render ---------- */
const SECTAB = {
  inv: { count: 1 }, tools: {}, status: { def: ['技術'] }, contest: { def: ['大会'] }, staff: { count: 1 }, rest: {}
};
function uxHelp(scr) {
  const kids = [...scr.children].slice(0, 4); const p = kids.find(c => c.matches('p.muted')); if (!p) return;
  const prev = p.previousElementSibling; if (!prev) return;
  const h2 = prev.matches('h2') ? prev : prev.querySelector('h2'); if (!h2 || h2.querySelector('.ux-help')) return;
  p.remove(); const title = (h2.firstChild && h2.firstChild.textContent || h2.textContent).trim();
  h2.insertAdjacentHTML('beforeend', '<button class="ux-help" aria-label="この画面の説明">?</button>');
  h2.querySelector('.ux-help').onclick = () => openSheet('help', title + 'について', b => b.innerHTML = `<p class="ux-helptx">${p.innerHTML}</p>`, { icon: '💡' });
}
function uxSegbars(scr) {
  scr.querySelectorAll('.row').forEach(r => {
    const k = [...r.children]; if (k.length < 4 || !k.every(c => c.tagName === 'BUTTON') || !k.some(c => c.classList.contains('on'))) return;
    r.classList.add('segbar'); const on = r.querySelector('.on'); if (on) r.scrollLeft = Math.max(0, on.offsetLeft - r.offsetLeft - r.clientWidth / 2 + on.offsetWidth / 2);
  });
}
function uxSecTabs(scr, scrn, cfg) {
  const blocks = []; let cur = null;
  for (const c of [...scr.children]) {
    if (c.matches('.ux-mark')) continue;
    if (c.matches('.section:not(.no-tab), .grid')) { cur = { els: [c] }; blocks.push(cur); } else if (cur) cur.els.push(c);
  }
  if (blocks.length < 2) return;
  blocks.forEach((b, i) => {
    const h = b.els[0].querySelector(':scope > h3, :scope > .row > h3, :scope > .row > div > h3');
    b.label = h ? (h.firstChild && h.firstChild.textContent || h.textContent).trim() : (cfg.def && cfg.def[i]) || '一覧';
    if (cfg.count) { const n = b.els.reduce((a, e) => a + e.querySelectorAll('.list > :not(.muted)').length, 0); b.label += ` <span class="ux-n">${n}</span>`; }
  });
  UI.secTab = UI.secTab || {}; let ix = Math.min(UI.secTab[scrn] || 0, blocks.length - 1);
  const bar = document.createElement('div'); bar.className = 'segbar ux-sectabs'; bar.dataset.scr = scrn;
  bar.innerHTML = blocks.map((b, i) => `<button class="btn sm ${i === ix ? 'on' : ''}" data-sx="${i}">${b.label}</button>`).join('');
  blocks[0].els[0].before(bar);
  const show = i => { blocks.forEach((b, j) => b.els.forEach(e => e.classList.toggle('ux-off', j !== i))); bar.querySelectorAll('button').forEach((x, j) => x.classList.toggle('on', j === i)); };
  show(ix);
  bar.querySelectorAll('[data-sx]').forEach(x => x.onclick = () => {
    UI.secTab[scrn] = +x.dataset.sx; show(+x.dataset.sx);
    const sc = scr.closest('.scroll'); if (sc && bar.getBoundingClientRect().top < sc.getBoundingClientRect().top) bar.scrollIntoView({ block: 'start' });
  });
  for (const b of blocks) for (const e of b.els) { const h = e.querySelector(':scope > h3, :scope > .row > h3'); if (h && blocks.length > 1 && e === b.els[0]) h.classList.add('ux-dup'); }
}
/* inventory: actions behind a “⋯” popup */
function uxInv(scr) {
  scr.querySelectorAll('.item').forEach(it => {
    const bs = [...it.querySelectorAll(':scope > button, :scope > .row > button')]; if (bs.length < 2) return;
    const hold = bs[0].parentElement === it ? null : bs[0].parentElement;
    bs.forEach(b => b.classList.add('ux-hid')); if (hold) hold.classList.add('ux-hidrow');
    const t = it.querySelector('.t'); const name = t ? t.textContent.trim() : '食材';
    const m = document.createElement('button'); m.className = 'btn sm ux-dots'; m.textContent = '操作 ⋯'; m.onclick = () => cloneSheet(name, it, { icon: '🧊', sub: '移動・加工・廃棄' });
    it.appendChild(m);
  });
}
function uxDex(scr) {
  const g = scr.querySelector(':scope > .grid'); if (!g) return; g.classList.add('ux-tiles');
  [...g.children].forEach(c => { c.style.cursor = 'pointer'; c.onclick = () => { const h = c.querySelector('h3'); cloneSheet(h ? h.textContent : '食材', c, { icon: '📖' }); }; });
}
function uxContest(scr) {
  scr.querySelectorAll('.section .grid > .card').forEach(c => {
    c.classList.add('ux-clamp'); [...c.querySelectorAll('.k')].forEach(k => { if (/参加費/.test(k.textContent)) k.classList.add('ux-keep'); });
    const h = c.querySelector('h3'); const b = document.createElement('button'); b.className = 'btn sm ux-more'; b.textContent = 'くわしく見る（点のつけ方）';
    b.onclick = () => cloneSheet(h ? h.textContent : '大会', c, { icon: '🏆' }); c.appendChild(b);
  });
}
function uxFarm(scr) {
  scr.querySelectorAll('.grid > .card').forEach((c, i) => {
    const btn = c.querySelector('[data-f=plant]'); if (!btn) return; const row = btn.parentElement; row.classList.add('ux-hidrow');
    const b = document.createElement('button'); b.className = 'btn pri ux-plant'; b.textContent = `🌱 種をまく（${row.children.length}種から選ぶ）`;
    b.onclick = () => cloneSheet(`区画${i + 1}に植える`, row, { icon: '🌱', sub: '旬の作物はよく育ちます' }); c.appendChild(b);
  });
}
function uxStaff(scr) {
  const sec = scr.querySelector('.section'); if (!sec) return;
  sec.querySelectorAll('.list > .card').forEach(c => {
    const ex = c.children[1]; if (!ex) return; const r = ex.querySelector('[data-role]'); if (!r) return; const id = r.dataset.role.split(':')[0];
    const s = S.staff.find(x => x.id === +id); if (!s) return; ex.remove();
    const t = (HR().today || {})[s.id] || {};
    c.insertAdjacentHTML('beforeend', `<div class="ux-staffsum"><span class="pill">${esc(s.title || 'スタッフ')}</span><span class="pill ${t.absent ? 'bad' : t.off ? '' : 'ok'}">${t.off ? '休日' : t.absent ? '欠勤' : '出勤'}</span><span class="pill">疲労${Math.round(s.fatigue || 0)}</span><span class="pill">やる気${Math.round(s.motiv || 0)}</span><button class="btn sm pri" data-uxs="${s.id}">👤 育成・人事・シフト</button></div>`);
    const open = () => openSheet('staff:' + s.id, s.name, b => b.appendChild(ex), { icon: '👤', sub: '役割・研修・レシピ指導・給与・シフト', cls: 'wide' });
    c.querySelector('[data-uxs]').onclick = open;
    if (UX.sheet && UX.sheet.key === 'staff:' + s.id) open();
    else { const st = UX.stack.find(x => x.key === 'staff:' + s.id); if (st) st.build = b => b.appendChild(ex); }
  });
}
function uxPost() {
  const scr = document.querySelector('#main #scr'); if (!scr || scr.querySelector(':scope > .ux-mark')) return;
  uxObs.disconnect();
  try {
    const sc = UI.screen;
    uxHelp(scr);
    if (sc === 'inv') uxInv(scr);
    if (sc === 'dex') uxDex(scr);
    if (sc === 'contest') uxContest(scr);
    if (sc === 'farm') uxFarm(scr);
    if (sc === 'staff') uxStaff(scr);
    if (SECTAB[sc]) uxSecTabs(scr, sc, SECTAB[sc]);
    uxSegbars(scr);
    if (UX.sheet && UX.sheet.opt.live && UX.sheet.screen === sc && sheetShown(UX.sheet.key)) { const s = UX.sheet; openSheet(s.key, s.title, s.build, s.opt); }
  } catch (e) { console.error(e); }
  scr.insertAdjacentHTML('beforeend', '<i class="ux-mark" hidden></i>');
  uxObs.observe($('#main'), { childList: true, subtree: true });
}
const uxObs = new MutationObserver(() => { if (UI.screen !== 'kitchen') uxPost(); });
uxObs.observe($('#main'), { childList: true, subtree: true });

/* =================== 市場：概要＋ポップアップ =================== */
const _renderMarketUX = renderMarket;
function mkTabInto(body, tab) {
  const tmp = document.createElement('div'); tmp.hidden = true; document.body.appendChild(tmp);
  const old = UI.mkTab; UI.mkTab = tab;
  try { _renderMarketUX(tmp); } finally { UI.mkTab = old; }
  const b = tmp.querySelector('#mkBody'); b.removeAttribute('id'); body.appendChild(b); tmp.remove(); return b;
}
const MK_TABS = [['info', '📊', '市場情報', '客層・需要・競合・相場'], ['sales', '💴', '販売実績', '日別の売上と粗利'], ['rev', '💬', '口コミ', 'お客さんの評価'], ['ads', '📣', '広告', 'チラシ・SNS・TV'], ['promo', '🏷', '販促', 'セール・セット販売'], ['brand', '⭐', 'ブランド', '認知度・信頼・人気']];
renderMarket = function (el) {
  const M = MK(); marketTick(false); const visited = M.visited[S.day] || {};
  const live = M.list.filter(l => l.qty > 0); const today = Object.values(M.stats[S.day] || {}).reduce((a, s) => a + s.rev, 0);
  el.innerHTML = `<div class="ux-head"><div><div class="eyebrow">市場にあずけて売ってもらいます。お客さんが買うと売上になります</div><h2 class="mk-h">🏪 市場</h2></div><button class="btn pri" id="mkNew2">＋ 出品する</button></div>
  ${uxKpi([['本日の売上', yen(today), today ? '#7cc47c' : ''], ['出品中', live.length + '点'], ['契約', Object.keys(M.contracts).length + '/' + Object.keys(MCFG.markets).length + '市場']])}
  <h3 class="ux-sh">市場 <small>タップで契約・訪問</small></h3>
  <div class="ux-mkts">${Object.entries(MCFG.markets).map(([k, R]) => { const c = M.contracts[k]; const open = R.days.includes(weekday()) && S.min >= R.open && S.min < R.close; return `<button class="ux-mkt ${c ? 'ct' : ''}" data-um="${k}"><b>${R.name}</b><small>${R.days.length < 7 ? '土日 ' : ''}${minHM(R.open)}〜${minHM(R.close)}</small><span class="row" style="gap:4px">${open ? '<span class="pill ok">営業中</span>' : ''}${c ? `<span class="pill">${MCFG.ranks[c.rank].name}</span>` : '<span class="pill bad">未契約</span>'}${visited[k] ? '<span class="pill ok">訪問済</span>' : ''}</span></button>`; }).join('')}</div>
  <h3 class="ux-sh">出品中の商品 <small>タップで価格・設定</small></h3>
  <div class="list">${live.map(L => { const f = forecast(L); return `<button class="ux-li" data-ul="${L.id}"><span class="grow"><b>${esc(L.name)}</b><small>${MCFG.markets[L.mk].name}・残り${L.qty}・販売済${L.sold || 0}</small></span><span class="ux-r"><b class="num">${yen(effPrice(L))}</b><small>予測 ${f.lo}〜${f.hi}個</small></span><span class="ux-chev">›</span></button>`; }).join('') || '<p class="muted ux-empty">まだ出品していません。「＋ 出品する」から料理・製品・収穫物を預けよう。</p>'}</div>
  <h3 class="ux-sh">分析・宣伝</h3>
  <div class="ux-tiles3">${MK_TABS.map(([k, ic, n, d]) => uxTile(`data-ut="${k}"`, ic, n, d)).join('')}</div>`;
  $('#mkNew2').onclick = listModal;
  el.querySelectorAll('[data-um]').forEach(b => b.onclick = () => { UI.mkSheet = 'm:' + b.dataset.um; render(); });
  el.querySelectorAll('[data-ul]').forEach(b => b.onclick = () => { UI.mkSheet = 'l:' + b.dataset.ul; render(); });
  el.querySelectorAll('[data-ut]').forEach(b => b.onclick = () => { UI.mkSheet = 't:' + b.dataset.ut; render(); });
  mkSheet();
};
function mkSheet() {
  const v = UI.mkSheet; if (!v) return; const M = MK(); const [ty, id] = [v.slice(0, 1), v.slice(2)]; const onClose = () => { UI.mkSheet = null; };
  if (ty === 't') { const t = MK_TABS.find(x => x[0] === id); return openSheet('mk', t[2], b => mkTabInto(b, id), { icon: t[1], sub: t[3], onClose, cls: 'wide' }); }
  if (ty === 'l') {
    const L = M.list.find(x => x.id === +id && x.qty > 0); if (!L) { UI.mkSheet = null; if (UX.sheet && UX.sheet.key === 'mk') closeModal(); return; }
    return openSheet('mk', L.name, b => { const body = mkTabInto(b, 'list'); const card = body.querySelector(`[data-lp="${L.id}"]`).closest('.fc-card'); body.innerHTML = ''; body.appendChild(card); card.querySelector('.row .btn').closest('.row').classList.add('ux-acts'); }, { icon: '🛒', sub: MCFG.markets[L.mk].name + 'に出品中', onClose });
  }
  const k = id, R = MCFG.markets[k], c = M.contracts[k], rk = c ? MCFG.ranks[c.rank] : null; const visited = (M.visited[S.day] || {})[k];
  openSheet('mk', R.name, b => {
    b.innerHTML = `<p style="margin:0">${R.desc}</p><div class="aqgrid"><span>営業</span><b>${R.days.length < 7 ? '土日のみ ' : '毎日 '}${minHM(R.open)}〜${minHM(R.close)}</b><span>契約</span><b>${c ? `${rk.name}ランク・出品枠${M.list.filter(l => l.mk === k && l.qty > 0).length}/${rk.slots}・手数料${Math.round(rk.comm * 100)}%・月額${yen(rk.monthly)}` : 'まだ契約していません（出品するには契約が必要です）'}</b><span>今日</span><b>${visited ? '訪問済み（最新情報が見られます）' : '未訪問'}</b></div>
    <div class="ux-acts">${visited ? `<button class="btn" data-x="info">📊 最新の売れ筋を見る</button>` : `<button class="btn" data-x="go">🚶 行く（30分）</button>`}${c ? (c.rank < 3 ? `<button class="btn" data-x="up">ランクアップ ${yen(MCFG.ranks[c.rank + 1].fee)}</button>` : '') : `<button class="btn pri" data-x="ct">出品契約 ${yen(MCFG.ranks[1].fee)}</button>`}</div>`;
    const q = s => b.querySelector(`[data-x=${s}]`);
    if (q('info')) q('info').onclick = () => { UI.mkInfo = k; UI.mkSheet = 't:info'; render(); };
    if (q('go')) q('go').onclick = () => { M.visited[S.day] = M.visited[S.day] || {}; M.visited[S.day][k] = 1; S.min += 30; UI.mkInfo = k; UI.mkSheet = 't:info'; done2(`${R.name}を見に来た。最新の売れ筋が分かります`); };
    if (q('ct')) q('ct').onclick = () => { const f = MCFG.ranks[1].fee; if (S.money < f) return toast('所持金が足りません'); S.money -= f; bizBook('小売・販売', -f, '市場契約費', 'cost'); M.contracts[k] = { rank: 1, since: S.day }; done2(`${R.name}と出品契約を結んだ`); };
    if (q('up')) q('up').onclick = () => { const f = MCFG.ranks[c.rank + 1].fee; if (S.money < f) return toast('所持金が足りません'); S.money -= f; bizBook('小売・販売', -f, '市場ランクアップ', 'cost'); c.rank++; done2(`${MCFG.ranks[c.rank].name}ランクになった（出品枠${MCFG.ranks[c.rank].slots}）`); };
  }, { icon: '🏪', sub: c ? '契約中' : '未契約', onClose });
}

/* =================== 本社・経営：ダッシュボード＋ポップアップ =================== */
const HQ_TABS = [['co', '🏢', '会社情報', null], ['fin', '📒', '財務・会計', null], ['bank', '🏦', '銀行・融資', null], ['hr', '👥', '人事・給与', null], ['div', '🧩', '事業部門', null], ['store', '🏬', '店舗・施設', null], ['sub', '📈', '子会社・株式', null]];
renderHQ = function (el) {
  const B = BZ(); const C = S.corp;
  const cur = { rev: 0, cogs: 0, labor: 0, sell: 0, cost: 0 }; for (const d in B.month) for (const k in cur) cur[k] += B.month[d][k] || 0; const pl = plOf(cur);
  const debt = B.loans.reduce((a, l) => a + l.bal, 0); const ar = B.ar.filter(x => !x.paid).reduce((a, x) => a + x.amt, 0);
  const sub = { co: isCorp() ? `資本金 ${yen(C.cap)}` : '会社の設立はここから', fin: `今月の営業利益 ${yen(Math.round(pl.op))}`, bank: debt ? `借入残高 ${yen(debt)}` : '借入なし', hr: `${S.staff.length}人在籍`, div: '部門ごとの損益', store: `本店＋支店${HR().stores.length}`, sub: '出資・持株' };
  el.innerHTML = `<div class="ux-head"><div><div class="eyebrow">${isCorp() ? `${esc(C.form)}・代表 ${esc(C.rep)}` : '個人事業'}</div><h2 class="mk-h">${isCorp() ? esc(C.logo + ' ' + C.name) : '🏢 本社・経営'}</h2></div></div>
  ${uxKpi([[isCorp() ? '会社の資金' : '所持金', yen(S.money)], ...(isCorp() ? [['個人資産', yen(S.personal.money)]] : []), ['今月の売上', yen(Math.round(pl.rev))], ['信用度', Math.round(B.credit)]])}
  ${isCorp() ? '' : `<button class="ux-cta" data-uh="co"><span>🏢</span><span><b>会社を作る（作らなくても遊べます）</b><small>個人と会社のお金を分け、法人融資・企業取引ができます</small></span><span class="ux-chev">›</span></button>`}
  ${ar || debt ? `<div class="ux-note">${ar ? `💡 まだ受け取っていない売上 ${yen(ar)}（14日後に入ります）` : ''}${ar && debt ? '<br>' : ''}${debt ? `🏦 月末に借入の返済があります` : ''}</div>` : ''}
  <h3 class="ux-sh">経営メニュー <small>タップで開く</small></h3>
  <div class="ux-tiles2">${HQ_TABS.map(([k, ic, n]) => uxTile(`data-uh="${k}"`, ic, n, sub[k])).join('')}</div>`;
  el.querySelectorAll('[data-uh]').forEach(b => b.onclick = () => { UI.hqSheet = b.dataset.uh; render(); });
  if (UI.hqSheet) { const t = HQ_TABS.find(x => x[0] === UI.hqSheet); openSheet('hq', t[2], b => ({ co: hqCo, fin: hqFin, bank: hqBank, hr: hqHr, div: hqDiv, store: hqStore, sub: hqSub })[t[0]](b), { icon: t[1], onClose: () => { UI.hqSheet = null; }, cls: 'wide' }); }
};

/* =================== 食品工場：タブの中身はポップアップで =================== */
const _renderFactoryUX = renderFactory;
renderFactory = function (el) {
  _renderFactoryUX(el);
  const body = el.querySelector('#fcBody'); if (!body) return;
  const sec = el.querySelector('.fc2-sec'); if (sec) sec.remove(); body.remove();
  el.querySelectorAll('[data-ft]').forEach(b => { b.classList.remove('on'); b.onclick = () => { UI.ftab = b.dataset.ft; UI.ftabOpen = true; render(); }; });
  const tabs = el.querySelector('.fc2-tabs, .fc-tabs'); if (tabs && !el.querySelector('.ux-fhint')) tabs.insertAdjacentHTML('beforebegin', '<h3 class="ux-sh ux-fhint">工場の管理 <small>アイコンをタップで開く</small></h3>');
  if (UI.ftabOpen) { const t = FTABS.find(x => x[0] === UI.ftab) || ['', UI.ftab, '🏭']; openSheet('ftab', t[1], b => { b.classList.add('fc'); b.appendChild(body); }, { icon: t[2], sub: (typeof FTAB_LB !== 'undefined' && FTAB_LB[UI.ftab]) || '', onClose: () => { UI.ftabOpen = false; }, cls: 'wide' }); }
};
