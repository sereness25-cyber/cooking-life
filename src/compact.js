/* =========================================================
   COOKING LIFE — 全体をコンパクトに（見やすく・使いやすく）
   ・上のバー：画面名を省略しない（日付・時刻・お金は小さく2つにまとめる）。画面の中の同じ見出しは出さない
   ・「次にやること」などの案内は1行にたたむ（押すと開く）。はじめたばかり（料理5品まで）は開いておく
   ・お知らせは上に小さく出して、ボタンにかぶらない
   ・キッチン：機材7つを1列に全部見せる。カフェ・お弁当・献立などは「その他」に1つにまとめる
   ・ホーム：称号・実績は上のボタンへ。献立・日記・お弁当はメインのすぐ下へ
   ・絵文字のアイコンを、ホームと同じ金色の線のアイコンにそろえる
   ========================================================= */
/* ---------- 金色の線のアイコン（ホームのアイコンと同じ太さ・色） ---------- */
const CP_SVG = {
  bento: '<rect x="4" y="9" width="32" height="24" rx="3"/><path d="M20 9v24M20 21h16"/><path d="M8 6h24"/>',
  plan: '<rect x="8" y="7" width="24" height="29" rx="3"/><path d="M15 7V4h10v3M13 16h14M13 22h14M13 28h9"/>',
  diary: '<path d="M8 6h20a4 4 0 0 1 4 4v26H12a4 4 0 0 1-4-4z"/><path d="M8 32a4 4 0 0 1 4-4h20M15 13h10M15 18h7"/>',
  cafe: '<path d="M7 15h22v9a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z"/><path d="M29 18h3a4 4 0 0 1 0 8h-3M13 5c-2 3 2 4 0 7M19 5c-2 3 2 4 0 7"/>',
  pot: '<path d="M6 16h28v12a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z"/><path d="M3 16h34M15 11h10M20 11V8"/>',
  more: '<circle cx="10" cy="20" r="2.5"/><circle cx="20" cy="20" r="2.5"/><circle cx="30" cy="20" r="2.5"/>',
  memo: '<path d="M9 5h16l6 6v24H9z"/><path d="M25 5v6h6M14 18h12M14 24h12M14 30h7"/>',
  search: '<circle cx="17" cy="17" r="10"/><path d="M25 25l9 9"/>',
  cart: '<path d="M4 7h5l4 18h18l4-12H11"/><circle cx="15" cy="32" r="2.5"/><circle cx="28" cy="32" r="2.5"/>'
};
const cpIcon = (k, cls = '') => `<svg class="cp-ic ${cls}" viewBox="0 0 40 40" aria-hidden="true">${CP_SVG[k] || ''}</svg>`;
const cpNew = () => !S || (S.dishes || 0) < 5;   // はじめたばかり

/* ---------- 上のバー ---------- */
const _renderTopCP = renderTop;
renderTop = function () {
  const r = _renderTopCP.apply(this, arguments);
  const t = $('#top'); if (!t || t.hidden || !S) return r;
  const st = t.querySelector('.stats'); if (!st) return r;
  const clock = `${String(Math.floor(S.min / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.min % 60)).padStart(2, '0')}`;
  const rep = S.rest.owned ? `<span class="cp-rep">${'★'.repeat(Math.round(S.rest.rep))}${'☆'.repeat(5 - Math.round(S.rest.rep))}</span>` : `${season()}・${S.weather}`;
  st.className = 'stats cp-stats';
  st.innerHTML = `<div class="cp-s"><b>${S.day}日目(${WEEK[weekday()]}) <span class="num">${clock}</span></b><small>${S.rest.owned ? `${season()}・${S.weather}` : '時刻'}</small></div><div class="cp-s r"><b class="num">${yen(S.money)}</b><small>${S.rest.owned ? rep : '所持金'}</small></div>`;
  return r;
};
/** 画面の中の、上のバーと同じ見出しは出さない（「？」などのボタンは上のバーへ移す） */
function cpDedupTitle() {
  const name = SCREEN_NAME[UI.screen]; const M = $('#main'); if (!name || !M) return;
  const h = [...M.querySelectorAll('h2')].slice(0, 2).find(e => e.textContent.replace(/[^\p{L}\p{N}・]/gu, '') === name.replace(/[^\p{L}\p{N}・]/gu, ''));
  if (!h || h.dataset.cp) return; h.dataset.cp = 1;
  const tt = document.querySelector('#top .t-title'); h.querySelectorAll('button').forEach(b => { b.classList.add('cp-tbtn'); if (tt) tt.appendChild(b); });
  h.classList.add('cp-hide');
  const row = h.parentElement; if (row && row.classList.contains('row') && row.children.length === 2) row.classList.add('cp-hrow');
}

/* ---------- 案内カードを1行にたたむ ---------- */
const CP_FOLD = '.sh3,.iv3,.r3-next,.cf3-next,.fm3-next,.ct3,.hb-goal';
UI.cpOpen = UI.cpOpen || {};
function cpFold() {
  document.querySelectorAll('#main ' + CP_FOLD.split(',').join(',#main ')).forEach(c => {
    if (c.dataset.cpf) return; c.dataset.cpf = 1;
    const key = UI.screen + ':' + (c.className.split(' ')[0]);
    const open = UI.cpOpen[key] != null ? UI.cpOpen[key] : cpNew();
    c.classList.add('cp-fold'); c.classList.toggle('cp-open', open);
    const h = c.querySelector('h4') || c.querySelector('b'); if (!h) return;
    h.classList.add('cp-ft'); h.title = 'くわしく';
    h.addEventListener('click', e => { e.stopPropagation(); const o = !c.classList.contains('cp-open'); c.classList.toggle('cp-open', o); UI.cpOpen[key] = o; });
  });
}

/* ---------- キッチン：機材を1列に・その他にまとめる ---------- */
function cpKitchen() {
  const row = document.querySelector('.nv3-row'); if (!row || row.dataset.cp) return; row.dataset.cp = 1;
  row.querySelectorAll('.nv3-cafe').forEach(b => b.classList.add('cp-hide'));
  const tabs = row.querySelector('#kTabs'); if (tabs) tabs.classList.add('cp-ktabs');
  const kt = document.querySelector('#kt3 .kt3-body');
  if (kt && !kt.querySelector('.cp-more')) {
    const b = document.createElement('button'); b.className = 'btn sm cp-more'; b.title = 'カフェ・お弁当・献立など'; b.innerHTML = `${cpIcon('more')}<small>その他</small>`; b.onclick = e => { e.stopPropagation(); cpMoreSheet(); }; kt.appendChild(b);
  }
}
function cpMoreSheet() {
  const P = typeof planState === 'function' ? planState() : { items: [] }; const B = typeof btState === 'function' ? btState() : { shelf: [] };
  const left = P.items.filter(x => !x.done).length;
  const it = [
    ['plan', '今日の献立', P.items.length ? `${P.items.length}品・あと${left}品` : '作りたい料理を決める', () => planSheet(false)],
    ['search', '今ある食材で作れる料理', '冷蔵庫の食材から探す', canCookSheet],
    ['bento', 'お弁当', `棚 ${B.shelf.length}/${BT_SHELF}${B.order ? '・注文あり' : ''}`, bentoSheet],
    ['diary', '料理日記', `${diaryState().list.length}品`, diarySheet],
    ['cafe', 'カフェ・バーへ', 'コーヒー・紅茶・カクテル', () => { closeModal(); go('cafe'); }]
  ];
  openSheet('cpmore', 'その他', body => {
    body.innerHTML = `<div class="cp-grid">${it.map((x, i) => `<button class="cp-gi" data-cpm="${i}">${cpIcon(x[0])}<b>${x[1]}</b><small>${esc(x[2])}</small></button>`).join('')}</div>`;
    body.querySelectorAll('[data-cpm]').forEach(b => b.onclick = () => it[+b.dataset.cpm][3]());
  }, { sub: '料理のまわりの便利な機能' });
}

/* ---------- ホーム ---------- */
function cpHub() {
  const H = document.querySelector('#hub'); if (!H || H.dataset.cp) return; H.dataset.cp = 1;
  // 称号・実績は上のボタンの列へ
  const ach = H.querySelector('.hb-ach'), btns = H.querySelector('.hb-btns');
  if (ach && btns) { const ab = ach.querySelector('#achOpen'); if (ab) { const tl = ach.querySelector('b'); ab.innerHTML = `実績 ${ab.textContent.replace(/[^0-9/]/g, '')}${tl && tl.textContent !== 'なし' ? `<small>${esc(tl.textContent)}</small>` : ''}`; ab.className = 'cp-achb'; const end = btns.querySelector('#endDay'); btns.insertBefore(ab, end ? end.nextSibling : null); } ach.remove(); btns.classList.add('cp-btns3'); }
  // 献立・日記・お弁当はメインのすぐ下
  const dy = H.querySelector('.dy-hub'), main = H.querySelector('.hb-main'); if (dy && main) main.after(dy);
  // 今日のメモはメインの上（目標・依頼のあと）
  const notes = H.querySelector('.hb-notes'), sec = H.querySelector('.hb-sec'); if (notes && sec) sec.before(notes);
  // 絵文字を金色の線のアイコンへ
  H.querySelectorAll('.dy-hub [data-dyh]').forEach(b => { const i = b.querySelector('i'); if (i) i.outerHTML = cpIcon(b.dataset.dyh); });
  const sm = H.querySelector('.hb-notes summary'); if (sm) sm.innerHTML = sm.innerHTML.replace('📝', cpIcon('memo', 'in'));
}

/* ---------- 冷蔵庫・図鑑：ボタンを1行に ---------- */
function cpRows() {
  const M = $('#main'); if (!M) return;
  const cc = M.querySelector('[data-ccopen]'); if (!cc || cc.parentElement.classList.contains('cp-2')) return;
  let pl = M.querySelector('[data-plopen]');
  if (!pl && UI.screen === 'inv' && typeof planSheet === 'function') { cc.insertAdjacentHTML('afterend', `<button class="btn cc-open" data-plopen>今日の献立（${planState().items.filter(x => !x.done).length}品）</button>`); pl = M.querySelector('[data-plopen]'); pl.onclick = () => planSheet(false); }
  const w = document.createElement('div'); w.className = 'cp-2'; cc.before(w); w.appendChild(cc); if (pl) w.appendChild(pl);
  cc.innerHTML = `${cpIcon('search')}今ある食材で作れる料理`; if (pl) pl.innerHTML = `${cpIcon('plan')}${pl.textContent.replace(/^[^今]*/, '')}`;
}
/* ---------- 絵文字のボタンをそろえる ---------- */
function cpEmoji() {
  const M = $('#main'); if (!M) return;
  const cat = M.querySelector('#cat'), sb = M.querySelector('.sh3-bs'); if (cat && sb && !cat.dataset.cp) { cat.dataset.cp = 1; const row = cat.parentElement; cat.className = 'btn sm'; cat.textContent = 'カタログ・価格比較'; sb.appendChild(cat); if (row && row.classList.contains('cp-hrow')) row.classList.add('cp-hide'); }
  const b = M.querySelector('[data-sh3="rec"]'); if (b && !b.dataset.cp) { b.dataset.cp = 1; b.innerHTML = `${cpIcon('cart')}料理から買う`; }
}

const _renderCP = render;
render = function () {
  const r = _renderCP.apply(this, arguments);
  const tt = document.getElementById('toast'); if (tt) tt.classList.toggle('cp-hub', UI.screen === 'hub' || UI.screen === 'title');
  try { cpDedupTitle(); cpFold(); if (UI.screen === 'kitchen') cpKitchen(); if (UI.screen === 'hub') cpHub(); cpRows(); cpEmoji(); } catch (e) { console.warn(e); }
  return r;
};
// 部分だけ描きなおす画面にも
['updateTabs', 'updateTop'].forEach(fn => { if (typeof window[fn] !== 'function') return; const _f = window[fn]; window[fn] = function () { const r = _f.apply(this, arguments); try { if (UI.screen === 'kitchen') { cpKitchen(); const kt = document.querySelector('#kt3 .kt3-body'); if (kt && !kt.querySelector('.cp-more')) { const row = document.querySelector('.nv3-row'); if (row) delete row.dataset.cp; cpKitchen(); } } } catch (e) { } return r; }; });
new MutationObserver(() => { if (!S || UI.screen === 'title') return; try { cpFold(); cpRows(); cpEmoji(); if (UI.screen === 'kitchen') cpKitchen(); } catch (e) { } }).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });

document.head.insertAdjacentHTML('beforeend', `<style>
.cp-hide{display:none!important}
.cp-ic{width:22px;height:22px;flex:none;fill:none;stroke:#e9c37a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
.cp-ic.in{width:18px;height:18px;margin-right:4px}
/* 上のバー */
#app{padding-left:10px!important;padding-right:10px!important}
#top .t-title{flex:1;min-width:0;gap:4px}#top .t-title img{display:none}#top .t-title span{white-space:nowrap;overflow:visible;text-overflow:clip;font-size:17px}
#top .cp-tbtn{transform:scale(.85);flex:none}
.cp-stats{display:flex;gap:6px;flex:none}.cp-s{display:flex;flex-direction:column;align-items:flex-end;line-height:1.15;padding-left:8px;border-left:1px solid rgba(233,195,122,.35)}
.cp-s b{font-size:12.5px;color:#fff1d6;white-space:nowrap;font-weight:700}.cp-s small{font-size:10px;color:#c9b08a;white-space:nowrap}.cp-s.r b{color:#f2c063}.cp-rep{color:#f2c063;letter-spacing:-1px}
.cp-hrow{justify-content:flex-end!important;margin:6px 0 0!important}
/* お知らせは上に小さく */
#toast{top:56px!important;bottom:auto!important;pointer-events:none}#toast.cp-hub{top:6px!important}#toast>div{font-size:12.5px!important;padding:7px 12px!important;max-width:340px;opacity:.97}
/* 案内カード（たたむ） */
.cp-fold:not(.cp-open) p,.cp-fold:not(.cp-open) .r3-steps,.cp-fold:not(.cp-open) .fm3-steps,.cp-fold:not(.cp-open) .iv3-tx>small,.cp-fold:not(.cp-open) .sh3-tx>small,.cp-fold:not(.cp-open) .ct3-tx>small,.cp-fold:not(.cp-open) .r3-body small,.cp-fold:not(.cp-open) .fm3-body small,.cp-fold.cf3-next:not(.cp-open)>div>small{display:none!important}
.cp-fold:not(.cp-open) .sh3-top,.cp-fold:not(.cp-open) .iv3-next{display:block!important}.cp-fold:not(.cp-open) .sh3-bs,.cp-fold:not(.cp-open) .iv3-bs{display:flex!important;flex-direction:row!important;flex-wrap:wrap;gap:4px;margin-top:6px;width:auto!important;max-width:none!important;min-width:0!important;flex:none!important}.cp-fold:not(.cp-open) .sh3-bs .btn,.cp-fold:not(.cp-open) .iv3-bs .btn{flex:1 1 auto;width:auto!important}.cp-fold:not(.cp-open) .iv3-kpi small{font-size:10px}
.cp-fold:not(.cp-open){padding-top:8px!important;padding-bottom:8px!important}
.cp-fold:not(.cp-open) h4,.cp-fold:not(.cp-open) .cp-ft{font-size:14px!important;margin:0!important}
.cp-ft{cursor:pointer}.cp-ft::after{content:' ▾';font-size:11px;color:#c9b08a}.cp-open .cp-ft::after{content:' ▴'}
.hb-goal.cp-fold:not(.cp-open)>div>div:not(:first-child):not(:last-child){display:none}
.hb-goal.cp-fold:not(.cp-open)>div>div:first-child{display:inline;margin-right:6px}
.cp-fold:not(.cp-open) .iv3-kpi,.cp-fold:not(.cp-open) .sh3-sps{margin-top:6px}
/* キッチン：機材を1列に全部 */
.cp-ktabs{display:grid!important;grid-template-columns:repeat(7,1fr);gap:3px!important;overflow:visible!important;width:100%}
.cp-ktabs .tab{min-width:0!important;width:auto!important;flex-direction:column!important;padding:3px 1px!important;gap:1px!important;height:auto!important;min-height:46px}
.cp-ktabs .tab-ic{width:30px!important;height:22px!important;object-fit:contain;margin:0!important}
.cp-ktabs .tab b{font-size:10px!important;white-space:nowrap;letter-spacing:-.5px;line-height:1.2}
.cp-ktabs .tab span{font-size:9px!important;line-height:1;opacity:.8;position:static!important}
.nv3-row{gap:0!important}
.cp-more{display:flex;flex-direction:column;align-items:center;gap:0;padding:2px 8px!important;min-width:46px;line-height:1}.cp-more small{font-size:9.5px;color:#e8d3ad}.cp-more .cp-ic{width:20px;height:16px}
.cp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cp-gi{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;border:1.5px solid #8a6a3c;border-radius:14px;padding:10px 12px;background:linear-gradient(180deg,#3a2a18,#22170c);color:#fff1d6;cursor:pointer}
.cp-gi .cp-ic{width:28px;height:28px}.cp-gi b{font-size:14px}.cp-gi small{font-size:11px;color:#d8bf8f}
/* ホーム */
.hb-head{padding:2px 0 0!important}.hb-logo{max-height:52px!important;width:auto!important}
.cp-btns3{display:grid!important;grid-template-columns:1.3fr 1fr .8fr;gap:8px}
.cp-achb{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;border:1.5px solid #c99a4a;border-radius:999px;background:transparent;color:#f6e3bf;font-weight:700;font-size:13px;cursor:pointer;padding:4px 6px}.cp-achb small{font-size:9.5px;color:#f2c063;font-weight:400}
.hb-quest{margin:8px 0!important}.hb-goal{margin-top:8px!important}
.dy-hub{margin:8px 0 4px!important}.dy-hub .cp-ic{width:26px;height:26px;margin:0 auto}
.hb-notes{margin:6px 0!important}
/* 冷蔵庫・図鑑 */
.cp-2{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}.cp-2 .btn{margin:0!important;font-size:12.5px!important;padding:8px 6px!important;display:flex;align-items:center;justify-content:center;gap:4px;line-height:1.2;white-space:normal}.cp-2 .cp-ic{width:18px;height:18px}
.btn.pri .cp-ic{stroke:#3a2410}.sh3 .cp-ic,.btn .cp-ic{width:16px;height:16px;margin-right:2px}
</style>`);

/* =========================================================
   ポップアップを使ってまとめる
   ・一覧は「名前＋いちばん使うボタン」だけの1行にして、くわしい中身は行を押すと下から出る
     （コンテストの大会・調理器具・設備）
   ・ホームの「次の目標」「今日の依頼」「今日のメモ」は、小さな3つのボタンにして押すと開く
   ========================================================= */
function cpPop(el, title, sub) {
  const sc = document.querySelector('#main .scroll'); UI._cpScroll = sc ? sc.scrollTop : 0; UI._cpRestore = true;
  openSheet('cppop', title, body => {
    el.classList.remove('cp-row'); el.classList.add('cp-inpop'); body.appendChild(el);
    if (el.tagName === 'DETAILS') el.open = true;
    // 中のボタンを押したら（別の画面・確認が出なければ）閉じて一覧を新しくする
    el.addEventListener('click', e => { if (!e.target.closest('button')) return; setTimeout(() => { const m = $('#modal'); if (!m.hidden && m.contains(el)) closeModal(); }, 80); }, true);
  }, { sub: sub || '' });
}
const _closeModalCP = closeModal;
closeModal = function () {
  const r = _closeModalCP.apply(this, arguments);
  if (UI._cpRestore) { UI._cpRestore = false; setTimeout(() => { if (!$('#modal').hidden || !S) return; render(); const sc = document.querySelector('#main .scroll'); if (sc) sc.scrollTop = UI._cpScroll || 0; }, 0); }
  return r;
};
/** 一覧の行：押すと中身をポップアップで */
function cpRowify(sel, titleOf, subOf) {
  document.querySelectorAll('#main ' + sel).forEach(c => {
    if (c.dataset.cpr || c.closest('#modal')) return; c.dataset.cpr = 1; c.classList.add('cp-row');
    c.addEventListener('click', e => { if (!c.classList.contains('cp-row') || e.target.closest('button,input,select,a')) return; cpPop(c, titleOf(c), subOf ? subOf(c) : ''); });
  });
}
function cpLists() {
  if (UI.screen === 'contest') cpRowify('.card:has([data-ct])', c => (c.querySelector('h3') || {}).textContent || '大会', c => (c.querySelector('.k') || {}).textContent || '');
  if (UI.screen === 'tools') cpRowify('.fa5-item', c => (c.querySelector('.t') || {}).textContent || '', () => '調理器具・設備');
  if (UI.screen === 'farm') document.querySelectorAll('#main .fm2-card').forEach(c => { const pb = c.querySelector('.ux-plant'); if (pb) { c.classList.add('cp-fmrow'); if (!pb.dataset.cp) { pb.dataset.cp = 1; pb.textContent = '種をまく'; } } });
}
/* ---------- ホーム：今日の3つ ---------- */
function cpToday() {
  const H = document.querySelector('#hub'); if (!H || H.querySelector('.cp-today')) return;
  const goal = H.querySelector('.hb-goal'), quest = H.querySelector('.hb-quest'), notes = H.querySelector('.hb-notes');
  if (!goal && !quest && !notes) return;
  const row = document.createElement('div'); row.className = 'cp-today';
  const first = goal || quest || notes; first.before(row);
  const chip = (el, ic, label, val, hot, title) => { if (!el) return; el.classList.add('cp-hide'); const b = document.createElement('button'); b.className = 'cp-tc' + (hot ? ' hot' : ''); b.innerHTML = `${cpIcon(ic)}<span><small>${label}</small><b>${val}</b></span>`; b.onclick = () => { el.classList.remove('cp-hide', 'cp-fold'); el.classList.add('cp-open'); cpPop(el, title); }; row.appendChild(b); };
  if (goal) { const t = (goal.querySelector('b') || {}).textContent || ''; const n = (goal.querySelector('div > div') || {}).textContent || '次の目標'; chip(goal, 'goal', n.replace('次の目標', '目標'), esc(t), true, '次の目標'); }
  if (quest) { const sm = quest.querySelector('summary'); const t = sm ? sm.textContent : ''; const m = t.match(/(\d+)\s*\/\s*(\d+)/); const ready = /受け取れる/.test(t); chip(quest, 'quest', '今日の依頼', m ? `${m[1]}/${m[2]}${ready ? ' 受取可' : ''}` : '見る', ready, '今日の依頼'); }
  if (notes) { const t = (notes.querySelector('summary') || {}).textContent || ''; const m = t.match(/（(\d+)）/); const soon = /もうすぐ傷む|傷みかけ/.test(notes.textContent); chip(notes, 'memo', '今日のメモ', `${m ? m[1] : ''}件${soon ? '・傷みそう' : ''}`, soon, '今日のメモ'); }
}
CP_SVG.goal = '<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="8"/><circle cx="20" cy="20" r="2.5"/>';
CP_SVG.quest = '<path d="M10 6h20v28l-10-6-10 6z"/><path d="M15 14h10M15 19h7"/>';
const _renderCP2 = render;
render = function () { const r = _renderCP2.apply(this, arguments); try { cpLists(); if (UI.screen === 'hub') cpToday(); } catch (e) { console.warn(e); } return r; };
new MutationObserver(() => { if (!S || UI.screen === 'title') return; try { cpLists(); } catch (e) { } }).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });

document.head.insertAdjacentHTML('beforeend', `<style>
/* 一覧の行 */
.cp-row{cursor:pointer;position:relative}
.card.cp-row{display:grid!important;grid-template-columns:1fr auto;align-items:center;column-gap:8px;row-gap:0;padding:10px 12px!important}
.card.cp-row>*{display:none!important}.card.cp-row>h3{display:block!important;margin:0!important;font-size:15px!important;grid-column:1}
.card.cp-row>.ux-keep:not(.ct3-sum):not(.ct3-pz){display:block!important;grid-column:1;font-size:11.5px!important;margin:0!important}
.card.cp-row>[data-ct]{display:block!important;grid-column:2;grid-row:1/3;width:auto!important;min-width:96px;margin:0!important}
.card.cp-row::after,.fa5-item.cp-row .t::after{content:'›';position:absolute;right:4px;top:50%;transform:translateY(-50%);color:#8a6a3c;font-size:16px}
.card.cp-row::after{right:6px;display:none}
.fa5-item.cp-row{padding:8px 12px!important}.fa5-item.cp-row .s{display:none!important}.fa5-item.cp-row .t{font-size:14px}.fa5-item.cp-row .t::after{content:' ›';position:static;transform:none}
.cp-inpop{border:none!important;background:none!important;box-shadow:none!important;padding:0!important;margin:0!important}
.cp-inpop.card>*{display:block}.cp-inpop .ux-more{display:none!important}.cp-inpop .k{display:block!important;margin:4px 0}.cp-inpop h3{display:none}
.cp-inpop.fa5-item{display:flex;flex-direction:column;align-items:stretch;gap:10px}.cp-inpop.fa5-item .t{display:none}.cp-inpop.fa5-item .s{font-size:14px;line-height:1.6}.cp-inpop.fa5-item .btn{align-self:flex-end;min-width:140px}
/* 農場：空いた区画は1行 */
.cp-inpop .cp-ft::after{content:''!important}.cp-inpop.card>.k:first-of-type{display:none!important}
.fm2-card.cp-fmrow{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;text-align:left!important;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px!important;min-height:0!important}
.fm2-card.cp-fmrow>h3{margin:0!important;font-size:14px}.fm2-card.cp-fmrow .fm3-rec,.fm2-card.cp-fmrow .fm2-pick{display:none!important}.fm2-card.cp-fmrow .ux-plant{width:auto!important;margin:0!important;padding:6px 14px!important;font-size:13px}
/* ホーム：今日の3つ */
.cp-today{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:6px;margin:8px 0}
.cp-tc{display:flex;align-items:center;gap:6px;text-align:left;min-width:0;border:1.5px solid #8a6a3c;border-radius:12px;padding:7px 8px;background:linear-gradient(180deg,#3a2a18,#22170c);color:#fff1d6;cursor:pointer}
.cp-tc.hot{border-color:#f2b552;box-shadow:0 0 0 1px rgba(242,181,82,.25) inset}
.cp-tc span{display:flex;flex-direction:column;min-width:0;line-height:1.2}.cp-tc small{font-size:10px;color:#c9b08a;white-space:nowrap}.cp-tc b{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp-tc .cp-ic{width:22px;height:22px}
.cp-inpop.hb-goal,.cp-inpop.hb-quest,.cp-inpop.hb-notes{display:block!important}
.cp-inpop.hb-quest>summary,.cp-inpop.hb-notes>summary{display:none}
</style>`);
