/* =========================================================
   COOKING LIFE — キッチンの「食材を出す」を大きなポップアップに（ユーザーの希望）
   ・下の「食材」タブを押すと、大きなポップアップで食材の一覧が出る
   ・上のタブで 冷蔵庫／冷凍庫／常温棚 を切りかえ、その中で 肉・魚介・野菜… を切りかえる
   ・タップした食材は、今の機材に出して、ポップアップは閉じる（卵などは入れる先を選ぶ画面が出るため）
   ・下の欄には「食材を出す」の大きなボタンと、レシピガイドで使う食材だけを残す
   ・C-1グランプリ中は、これまでどおり下の欄に並べる
   ========================================================= */
const IP_LOCS = [['fridge', '冷蔵庫'], ['freezer', '冷凍庫'], ['room', '常温棚']];
const IP_CATS = ['肉', '魚介', '野菜', '主食', 'その他', '料理'];
function ipCat(x) {
  if (x.dish) return '料理';
  const c = (ING[x.id] || {}).cat || '';
  if (/肉|ホルモン|ジビエ|ブロック/.test(c)) return '肉';
  if (/魚|マグロ|鮭|ふぐ|カニ|イカ|ホタテ|介|海藻/.test(c)) return '魚介';
  if (/野菜|ハーブ|キノコ|果物|フルーツ|豆|種実/.test(c)) return '野菜';
  if (/米|麺|パン|粉|生地|皮/.test(c)) return '主食';
  return 'その他';
}
function ipLoc(x) { const l = x.loc || (x.dish ? 'fridge' : (ING[x.id] || {}).store) || 'fridge'; return l === 'freezer' || l === 'room' ? l : 'fridge'; }
const ipOn = () => !document.body.classList.contains('c1on');

const _updateDrawerIP = updateDrawer;
updateDrawer = function () {
  const r = _updateDrawerIP.apply(this, arguments);
  const t = document.getElementById('dTabs'), l = document.getElementById('dl'); if (!t || !l || !ipOn()) return r;
  const tb = t.querySelector('[data-dt="ing"]');
  const tl = typeof tutEggLot === 'function' && S.tut && S.tut.on ? tutEggLot() : null;   // はじめての案内で、卵を下の欄から出すところ
  // 「食材を出す」タブは、押すとポップアップが開くボタンにする。下の欄には調味料を出しておく（ユーザーの希望）
  if (tb) { tb.textContent = '食材を出す'; tb.classList.add('ip-tab'); tb.onclick = () => { UI.drawerMini = false; if (tl) { UI.dtab = 'ing'; updateDrawer(); setTimeout(sizeCanvas, 0); return; } ipOpen(true); }; }
  if (UI.dtab !== 'ing') return r;
  // 今の機材で出せる食材（ほかのファイルが外したものは出さない）を覚えておく
  UI.ipCards = {}; l.querySelectorAll('[data-take]').forEach(b => { UI.ipCards[b.dataset.take] = b.outerHTML; });
  UI.ipHid = (() => { const f = l.querySelector('.fit-note,.tg-hid'); const m = f && f.textContent.match(/(\d+)品/); return m ? +m[1] : 0; })();
  const keep = [...l.querySelectorAll('.kf-use')];
  if (tl && !keep.some(b => b.dataset.take === String(tl.uid))) { const b = l.querySelector(`[data-take="${tl.uid}"]`); if (b) keep.push(b); }
  // 「このレシピで使う」食材は、ポップアップの一番左のタブに入れる
  UI.ipKeep = keep.map(b => +b.dataset.take); keep.forEach(b => { if (!UI.ipCards[b.dataset.take]) UI.ipCards[b.dataset.take] = b.outerHTML; });
  if (UI.ipCollect) return r;   // ポップアップのために集めただけ
  if (tl) {   // 案内の途中は、卵を下の欄に出しておく
    const eb = l.querySelector(`[data-take="${tl.uid}"]`);
    l.innerHTML = `<div class="ip-hint">光っている「卵」を押そう</div>`;
    if (eb) { l.appendChild(eb); eb.onclick = () => { UI.lastTake = tl.uid; takeLot(tl.uid); }; }
    return r;
  }
  UI.dtab = 'sea'; updateDrawer();
  return r;
};

// ポップアップの中のタップは「元に戻す」が見ていないので、ここで記録する
function ipTake(uid) {
  if (typeof undoSnap === 'function') UNDO.pend = { snap: undoSnap(), sig: undoSig(), epoch: UNDO.epoch, log0: (K().log || []).filter(e => e.text).length };
  closeModal(); UI.lastTake = uid; takeLot(uid);
  if (typeof undoCommit === 'function') setTimeout(undoCommit, 60);
}
// 名前で探す：食材の名前と、料理の名前（その料理で使う食材を出す）。文字を入れたときは、どの場所の食材も探す
function ipRecipeIds(qk) {
  const kana = t => typeof kfKana === 'function' ? kfKana(t) : t;
  const rs = qk ? RECIPES.filter(r => r && r.name && kana(r.name).includes(qk)) : [];
  const ids = new Set();
  for (const r of rs) { for (const n of r.need || []) for (const i of String(n.i || '').split('|')) ids.add(i); for (const o of r.opt || []) for (const i of String(typeof o === 'string' ? o : (o && o.i) || '').split('|')) ids.add(i); }
  return { rs, ids };
}
function ipFilter(lots, inLoc, nm, q) {
  const kana = t => typeof kfKana === 'function' ? kfKana(t) : t;
  const qk = kana((q || '').trim());
  if (!qk) return { show: inLoc.filter(x => !UI.ipCat || ipCat(x) === UI.ipCat), rs: [] };
  const R = ipRecipeIds(qk);
  const hitR = x => { const I = ING[x.id] || {}; return !x.dish && (R.ids.has(x.id) || (I.alias && R.ids.has(I.alias))); };
  const show = lots.filter(x => kana(nm(x)).includes(qk) || hitR(x));
  return { show, rs: R.rs.filter(r => lots.some(x => { const I = ING[x.id] || {}; return !x.dish && [...(r.need || []).flatMap(n => String(n.i || '').split('|')), ...(r.opt || []).flatMap(o => String(typeof o === 'string' ? o : (o && o.i) || '').split('|'))].some(i => i === x.id || i === I.alias); })) };
}
function ipRecNote(rs) { if (!rs.length) return ''; const n = rs.slice(0, 3).map(r => '「' + esc(r.name) + '」').join(''); return `<div class="ip-note ip-rec">${n}${rs.length > 3 ? `など${rs.length}品` : ''}で使う食材も出しています</div>`; }
function ipOpen(fresh) {
  if (fresh || !UI.ipCards) {   // 今の機材で出せる食材を集めなおす（下の欄は調味料のまま）
    const prev = UI.dtab; UI.ipCollect = true; UI.dtab = 'ing';
    try { updateDrawer(); } finally { UI.ipCollect = false; }
    UI.dtab = prev === 'ing' ? 'sea' : prev; updateDrawer();
  }
  const cards = UI.ipCards || {};
  const lots = S.inv.filter(x => cards[x.uid]);
  const keepSet = new Set((UI.ipKeep || []).filter(u => cards[u]));
  const inTab = (x, k) => k === 'recipe' ? keepSet.has(x.uid) : ipLoc(x) === k;
  const LOCS = keepSet.size ? [['recipe', 'このレシピで<br>使う'], ...IP_LOCS] : IP_LOCS;
  if (fresh && keepSet.size) { UI.ipLoc = 'recipe'; UI.ipCat = null; }
  if (!lots.length) return toast(S.inv.length ? `${ST_NAME[UI.station] || 'この機材'}で使える食材がありません。ほかの機材を選ぶと出せます` : '食材がありません。メニューの「食材ショップ」で買いましょう');
  if (!UI.ipLoc || !lots.some(x => inTab(x, UI.ipLoc))) UI.ipLoc = (LOCS.find(([k]) => lots.some(x => inTab(x, k))) || IP_LOCS[0])[0];
  openSheet('ingpick', '食材を出す', body => {
    const inLoc = lots.filter(x => inTab(x, UI.ipLoc));
    const cats = IP_CATS.filter(c => inLoc.some(x => ipCat(x) === c));
    if (UI.ipCat && !cats.includes(UI.ipCat)) UI.ipCat = null;
    const q = (UI.ipQ || '').trim(), qk = typeof kfKana === 'function' ? kfKana(q) : q;
    const nm = x => x.dish ? x.dish.name : (ING[x.id] || {}).name || '';
    const F0 = ipFilter(lots, inLoc, nm, q), show = F0.show;
    body.innerHTML = `<div class="ip-locs${LOCS.length > 3 ? ' n4' : ''}">${LOCS.map(([k, n]) => { const c = lots.filter(x => inTab(x, k)).length; return `<button class="${UI.ipLoc === k ? 'on' : ''}" data-iploc="${k}" ${c ? '' : 'disabled'}><b>${n}</b><small>${c}品</small></button>`; }).join('')}</div>`
      + `<div class="ip-cats">${['すべて', ...cats].map(c => `<button class="${(UI.ipCat || 'すべて') === c ? 'on' : ''}" data-ipcat="${c}">${c}${c === 'すべて' ? '' : `<small>${inLoc.filter(x => ipCat(x) === c).length}</small>`}</button>`).join('')}</div>`
      + (lots.length >= 9 ? `<div class="ip-q"><input type="search" placeholder="🔍 食材や料理の名前で探す（例：トマト・牛丼）" value="${esc(q)}" aria-label="食材や料理の名前で探す"></div><div class="ip-recw">${ipRecNote(F0.rs)}</div>` : '')
      + `<div class="ip-note">タップすると <b>${ST_NAME[UI.station] || 'まな板'}</b> に出します${UI.ipHid ? `。${ST_NAME[UI.station] || 'この機材'}で使わない食材 ${UI.ipHid}品は出していません（ほかの機材を選ぶと出ます）` : ''}</div>`
      + `<div class="ip-grid">${show.map(x => cards[x.uid]).join('') || '<div class="muted ip-none">見つかりません</div>'}</div>`;
    body.querySelectorAll('[data-iploc]').forEach(b => b.onclick = () => { UI.ipLoc = b.dataset.iploc; UI.ipCat = null; ipOpen(); });
    body.querySelectorAll('[data-ipcat]').forEach(b => b.onclick = () => { UI.ipCat = b.dataset.ipcat === 'すべて' ? null : b.dataset.ipcat; ipOpen(); });
    const inp = body.querySelector('.ip-q input');
    // 入力欄は作りなおさず、一覧だけを入れかえる（作りなおすと、日本語の変換中に1文字ずつ確定されてしまう）
    const bindTake = () => body.querySelectorAll('.ip-grid [data-take]').forEach(b => b.onclick = () => ipTake(+b.dataset.take));
    const refresh = () => { UI.ipQ = inp.value; const F = ipFilter(lots, inLoc, nm, UI.ipQ), sh = F.show;
      const rw = body.querySelector('.ip-recw'); if (rw) rw.innerHTML = ipRecNote(F.rs);
      const gr = body.querySelector('.ip-grid'); if (gr) { gr.innerHTML = sh.map(x => cards[x.uid]).join('') || '<div class="muted ip-none">見つかりません</div>'; bindTake(); } };
    if (inp) { inp.oninput = e => { if (e.isComposing) return; refresh(); }; inp.addEventListener('compositionend', refresh); }
    bindTake();
  }, { icon: '🧺', cls: 'wide ip-sheet' });
}

document.head.insertAdjacentHTML('beforeend', `<style>
#dl .ip-open{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;padding:12px 10px;border-radius:14px;font-size:16px}
#dl .ip-open small{font-size:11.5px;font-weight:400;opacity:.85}
.ip-locs.n4{grid-template-columns:1.25fr 1fr 1fr 1fr}.ip-locs.n4 button[data-iploc=recipe] b{font-size:12px;line-height:1.2}
#dTabs .ip-tab{color:#f2c063;font-weight:700}
#dl .ip-hint{grid-column:1/-1;padding:14px 10px;text-align:center;font-size:13px;line-height:1.6;color:#e8d3ad;cursor:pointer}
#dl .ip-hint b{color:#f2c063}
.ip-locs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;position:sticky;top:-2px;z-index:2;background:var(--panel,#24170e);padding:2px 0 6px}
.ip-locs button{display:flex;flex-direction:column;align-items:center;padding:9px 4px;border-radius:12px;border:1.5px solid #6f5222;background:#1e150c;color:#f4e6c8;font-size:15px}
.ip-locs button small{font-size:11px;color:#d8bf8f}
.ip-locs button.on{background:linear-gradient(#f2c063,#d99a35);color:#2a1a0c;border-color:#f6d58c}
.ip-locs button.on small{color:#3a2410}
.ip-locs button:disabled{opacity:.4}
.ip-cats{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}
.ip-cats button{flex:0 0 auto;padding:7px 13px;border-radius:999px;border:1px solid #6f5222;background:#2a1d12;color:#f4e6c8;font-size:13.5px}
.ip-cats button small{margin-left:4px;font-size:11px;color:#d8bf8f}
.ip-cats button.on{background:#f2c063;color:#2a1a0c;border-color:#f6d58c}
.ip-cats button.on small{color:#3a2410}
.ip-q input{width:100%;box-sizing:border-box;font-size:15px;padding:8px 12px;border-radius:12px;border:1.5px solid #6f5222;background:#1e150c;color:#f4e6c8;margin-bottom:6px}
.ip-note{font-size:12px;color:#d8bf8f;margin:0 2px 8px}
.ip-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;min-height:40dvh;align-content:start}
.ip-none{grid-column:1/-1;padding:16px;text-align:center}
</style>`);

// 「食材を出す」のポップアップは、冷蔵庫・冷凍庫・常温棚のどれを開いても同じ大きさにする（食材が少ない棚で小さくならないように）
document.head.insertAdjacentHTML('beforeend', `<style>#modal .box.sheet.ip-sheet{height:min(88vh,100%)}#dl [data-hold]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>`);

// 調味料：スクロールしようとして指がふれただけで、入ってしまわないようにする
//  ・「長押しで注ぐ」は、指を止めて少し押していたら注ぎはじめる（動かしたら、なにも入れない）
//  ・量のボタン（少々・小さじ…）は、指を動かしてはなしたときは押したことにしない
{
  let tp = null;
  document.addEventListener('pointerdown', e => { tp = e.target.closest && e.target.closest('#dl') ? { x: e.clientX, y: e.clientY, moved: false } : null; }, true);
  document.addEventListener('pointermove', e => { if (tp && Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 10) tp.moved = true; }, true);
  document.addEventListener('pointercancel', () => { if (tp) tp.moved = true; }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#dl [data-sea]'); if (b && tp && tp.moved) { e.stopPropagation(); e.preventDefault(); } }, true);
}
// 長押しで注いでいる間は、指に隠れないように、ボタンの上に今の量を大きく出す（ユーザーの希望）
//  ・はかりがあるときは 0.1g まで。ないときは量を出さない
function holdBubble(h) {
  let d = document.getElementById('holdAmt');
  if (!h) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement('div'); d.id = 'holdAmt'; document.body.appendChild(d); }
  const I = ING[h.id] || {}, u = I.unit === 'ml' ? 'ml' : 'g';
  // はかり（デジタルスケール）がないときは、量は出さない（ユーザーの希望。はかりは「調理器具・設備」で買える）
  // 量は、もともと入っていた分との合計を大きく出す（ユーザーの希望）。いま注いだ分は小さく
  if (h.base == null) { const e = vesselSea(UI.station).find(([k]) => k === h.id); h.base = e ? e[1] : 0; }
  d.innerHTML = S.tools && S.tools.scale ? `<small>${esc(I.name || '')}を注いでいます（${ST_NAME[UI.station] || ''}の合計）</small><b>${r1(h.base + h.g)}${u}</b><em>いま注いだ分 +${r1(h.g)}${u}</em>` : `<small>${esc(I.name || '')}を注いでいます</small><em>はかりがあると量がわかります</em>`;
  // 指の少し上に出す（指の位置がわからないときは、ボタンの上）
  const r = h.px == null && h.el && h.el.isConnected ? h.el.getBoundingClientRect() : null;
  const x = h.px != null ? h.px : r ? r.left + r.width / 2 : innerWidth / 2, y = h.py != null ? h.py - 46 : r ? r.top - 14 : innerHeight / 2;
  d.style.left = Math.min(innerWidth - 90, Math.max(90, x)) + 'px'; d.style.top = Math.max(110, y) + 'px';
}
document.head.insertAdjacentHTML('beforeend', `<style>
#holdAmt{position:fixed;z-index:9999;transform:translate(-50%,-100%);pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:140px;padding:8px 16px 9px;border-radius:16px;background:rgba(26,17,9,.94);border:2px solid #f2c063;color:#f4e6c8;box-shadow:0 6px 18px rgba(0,0,0,.5)}
#holdAmt small{font-size:12px;color:#d8bf8f}
#holdAmt em{font-style:normal;white-space:nowrap;font-size:12px;color:#d8bf8f;opacity:.85}
#holdAmt b{font-size:30px;line-height:1.1;color:#f2c063;font-variant-numeric:tabular-nums}
</style>`);
// ボタンなどを長押ししても、iPhone の文字選択や拡大鏡・メニューが出ないようにする（入力欄は別。ユーザーの希望）
document.head.insertAdjacentHTML('beforeend', `<style>button,.btn,[data-hold],[data-take],[data-sea],canvas,#dl,#dTabs,.item,.chip{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}</style>`);
{
  const isField = t => t && t.closest && t.closest('input,textarea,[contenteditable="true"]');
  document.addEventListener('selectstart', e => { if (!isField(e.target)) e.preventDefault(); }, true);
  document.addEventListener('contextmenu', e => { if (!isField(e.target)) e.preventDefault(); }, true);
}
// 注ぎおわり。押している間に一覧が作りなおされてボタンが入れかわっても、指をはなしたら必ず終わるようにする
function holdFinish(cancel) {
  const h2 = UI.holding; if (!h2) return; UI.holding = null; holdBubble(null);
  if (h2.el) h2.el.classList.remove('on');
  if (h2.g > 0 && !cancel) addSeasoning(h2.id, h2.g, UI.station, true);
  updateDrawer();
}
document.addEventListener('pointerup', () => { if (UI.holding && UI.holding.px != null) holdFinish(false); });
document.addEventListener('pointercancel', () => { if (UI.holding && UI.holding.px != null) holdFinish(performance.now() - UI.holding.t0 < 400); });
const _updateDrawerHold = updateDrawer;
updateDrawer = function () {
  const r = _updateDrawerHold.apply(this, arguments);
  const l = document.getElementById('dl'); if (!l) return r;
  l.querySelectorAll('[data-hold]').forEach(old => {
    const b = old.cloneNode(true); old.replaceWith(b);   // 前のしくみ（ふれたらすぐ注ぐ）を外す
    const id = b.dataset.hold; let wait = null, p0 = null;
    const stop = () => { clearTimeout(wait); wait = null; p0 = null; };
    b.addEventListener('pointerdown', e => {
      p0 = { x: e.clientX, y: e.clientY };
      const pt = p0; wait = setTimeout(() => { wait = null; audioInit(); UI.holding = { id, t0: performance.now(), g: 0, el: b, px: pt.x, py: pt.y }; b.classList.add('on'); }, 200);
    });
    b.addEventListener('pointermove', e => { if (wait && p0 && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 10) stop(); });
    const end = cancel => {
      stop(); if (!UI.holding || UI.holding.id !== id) return;
      b.classList.remove('on'); holdFinish(cancel);
    };
    b.addEventListener('pointerup', () => end(false)); b.addEventListener('pointerleave', () => end(false));
    b.addEventListener('pointercancel', () => end(!UI.holding || performance.now() - UI.holding.t0 < 400));
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  return r;
};

// 下の欄は「食材を出す・調味料・道具」のボタンだけの細い帯にする（ユーザーの希望。一覧がずっと出ているとじゃまなので）
//  ・「調味料」「道具」も、押すと「食材を出す」と同じようにポップアップで出す（中身は今までの下の欄と同じ）
//  ・はじめての案内で卵を出すところだけは、これまでどおり下の欄に卵を出す
const _updateDrawerBar = updateDrawer;
function drTutEgg() { return typeof tutEggLot === 'function' && S.tut && S.tut.on ? tutEggLot() : null; }
updateDrawer = function () {
  if (!ipOn() || UI.ipCollect || UI._drIn) return _updateDrawerBar.apply(this, arguments);
  const sh = document.querySelector('#modal .dr-sheet .sh-body'); if (!sh) UI.drSheetTab = null;
  if (sh && UI.drSheetTab) {   // 開いているポップアップの中身を作りなおす
    const top = sh.scrollTop, mini = UI.drawerMini; UI._drIn = true;
    try { UI.drawerMini = false; UI.dtab = UI.drSheetTab; _updateDrawerBar.apply(this, arguments); } finally { UI._drIn = false; UI.drawerMini = mini; }
    const l = document.getElementById('dl'); sh.innerHTML = ''; const box = document.createElement('div'); box.className = 'dl dr-in' + (l.classList.contains('grid') ? ' grid' : '');
    while (l.firstChild) box.appendChild(l.firstChild);
    if (UI.drSheetTab === 'sea') { const info = drSeaInfo(); if (info) sh.appendChild(info); }
    sh.appendChild(box); sh.scrollTop = top;
  }
  const egg = drTutEgg(); let r;
  UI._drIn = true;
  try { if (!egg) { UI.drawerMini = true; UI.drawerBig = false; if (UI.dtab === 'ing') UI.dtab = 'sea'; } r = _updateDrawerBar.apply(this, arguments); } finally { UI._drIn = false; }
  const t = document.getElementById('dTabs'); if (!t) return r;
  t.classList.add('dr-bar');
  t.querySelectorAll('[data-dt]').forEach(b => { b.classList.remove('cur'); const k = b.dataset.dt; if (k === 'sea' || k === 'tool') b.onclick = () => drOpen(k); });
  { const sb = t.querySelector('[data-dt="sea"]'); if (sb) sb.classList.toggle('dr-off', (UI.station === 'board' || UI.station === 'sushi') && !UI.sel.size); }
  if (egg) { const b = t.querySelector('[data-dt="ing"]'); if (b && UI.dtab === 'ing') b.classList.add('cur'); }
  return r;
};
// 選んだ食材と、ついている調味料・衣（調味料のポップアップの上に出す）
// ボウル・鍋・フライパンに、いま入っている調味料（水は数えない）。[[id, g], ...] を多い順に
function vesselSea(st) {
  const X = K()[st]; if (!X || !X.pool) return [];
  const m = {};
  for (const [k, g] of Object.entries(X.pool.comp || {})) if (k !== 'water' && ING[k] && ING[k].kind === 'season' && g >= .05) m[k] = (m[k] || 0) + g;
  if (st === 'pan') for (const [k, g] of Object.entries(X.fats || {})) if (ING[k] && g >= .05) m[k] = (m[k] || 0) + g;
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}
// 量の書き方：はかりがあれば 0.1g まで、なければ「小さじ1くらい」のような目安（まな板の表示と同じ）
function seaAmt(id, g) { const I = ING[id] || {}; return S.tools && S.tools.scale ? r1(g) + (I.unit === 'ml' ? 'ml' : 'g') : approx(I, g); }
function vesselSeaText(st, max) {
  const L = vesselSea(st); if (!L.length) return '';
  const a = L.slice(0, max || 99).map(([k, g]) => `${ING[k].name} ${seaAmt(k, g)}`);
  return a.join('・') + (max && L.length > max ? ` ほか${L.length - max}つ` : '');
}
function drSeaInfo() {
  if (['bowl', 'pot', 'pan'].includes(UI.station)) {   // いまボウル・鍋・フライパンに入っている調味料（ユーザーの希望）
    const d = document.createElement('div'); d.className = 'dr-info';
    const t = vesselSeaText(UI.station);
    d.innerHTML = `<b>${ST_NAME[UI.station]}に入っている調味料</b><div class="dr-i"><span class="dr-s">${t ? esc(t) : 'まだ入っていません'}</span></div>`;
    return d;
  }
  if (UI.station !== 'board' && UI.station !== 'sushi') return null;
  const ps = selected(); if (!ps.length) return null;
  const grp = {};
  for (const p of ps) { const n = pieceName(p) + (p.cut ? '（' + cutStyle(p) + '）' : ''); const G = grp[n] || (grp[n] = { w: 0, sea: {}, coat: 0, sk: 0 }); G.w += p.w; G.coat += p.coat || 0; G.sk += (p.soak || 0) * p.w;
    for (const [k, g] of Object.entries(p.comp || {})) if (k !== p.ing && ING[k] && ING[k].kind === 'season') G.sea[k] = (G.sea[k] || 0) + g; }
  const d = document.createElement('div'); d.className = 'dr-info';
  d.innerHTML = `<b>選んだ食材（${ps.length}品）</b>` + Object.entries(grp).map(([n, G]) => {
    const se = Object.entries(G.sea).filter(([, g]) => g >= .05).map(([k, g]) => `${esc(ING[k].name)} ${S.tools.scale ? r1(g) + (ING[k].unit === 'ml' ? 'ml' : 'g') : approx(ING[k], g)}`);
    return `<div class="dr-i"><span class="dr-n">${esc(n)} ${Math.round(G.w)}g</span><span class="dr-s">${esc(soakSeaText(Object.fromEntries(Object.entries(G.sea).filter(([, g]) => g >= .05))))}${se.length ? esc(soakWord(G.sk / G.w)) + '。' : ''}${G.coat >= .5 ? `（衣 ${Math.round(G.coat)}g）` : ''}</span></div>`;
  }).join('');
  return d;
}
// 調味料のポップアップは、まな板などの絵の下から画面の下までの大きさにする（絵が隠れないように）
function drFitSheet() {
  const box = document.querySelector('#modal .box.dr-sheet'); if (!box || typeof cv === 'undefined' || !cv) return;
  const bot = cv.getBoundingClientRect().bottom, h = Math.max(240, window.innerHeight - bot - 4);
  box.style.height = h + 'px'; box.style.maxHeight = h + 'px';
}
function drOpen(k) {
  if (k === 'sea' && (UI.station === 'board' || UI.station === 'sushi') && !UI.sel.size) return toast(`先に${ST_NAME[UI.station] || 'まな板'}の食材をタップして選ぼう。選んだ食材に調味料をつけます`);
  UI.drSheetTab = k;
  openSheet('drsheet', k === 'sea' ? '調味料' : '道具', () => { }, { icon: k === 'sea' ? '🧂' : '🔪', sub: k === 'sea' ? `${ST_NAME[UI.station] || 'まな板'}${UI.station === 'board' && UI.sel.size ? 'の選んだ食材' : ''}に入れます` : '', cls: 'wide dr-sheet' + (k === 'sea' ? ' sea' : ''), onClose: () => { UI.drSheetTab = null; } });
  updateDrawer(); if (k === 'sea') { drFitSheet(); setTimeout(drFitSheet, 50); } setTimeout(() => { if (typeof sizeCanvas === 'function') sizeCanvas(); }, 0);
}
document.head.insertAdjacentHTML('beforeend', `<style>
#dTabs.dr-bar [data-dsz]{display:none!important}
body[data-scr=kitchen] .drawer.mini{flex:0 0 auto!important;min-height:0!important}
#dTabs.dr-bar>button[data-dt]{font-weight:700}
#dTabs.dr-bar>button.dr-off{opacity:.45}
#modal:has(.dr-sheet.sea){background:rgba(0,0,0,.15)}
#modal .dr-sheet .dr-info{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border:1px solid rgba(242,192,99,.45);border-radius:12px;background:rgba(242,192,99,.08);font-size:12.5px}
#modal .dr-sheet .dr-info>b{color:#f2c063;font-size:12px}
#modal .dr-sheet .dr-i{display:flex;flex-direction:column;gap:1px}
#modal .dr-sheet .dr-n{font-weight:700}
#modal .dr-sheet .dr-s{color:#e8d3ad;font-size:11.5px}
#modal .dr-sheet .dr-in{display:flex;flex-direction:column;gap:8px}
#modal .dr-sheet .dr-in.grid{display:grid;grid-template-columns:repeat(3,1fr)}
</style>`);
// 食材を選ぶ・やめるたびに、「調味料」ボタンの明るさと、ポップアップの「選んだ食材」を作りなおす
{ const _updateSelDR = updateSel; updateSel = function () { const r = _updateSelDR.apply(this, arguments);
    const sb = document.querySelector('#dTabs.dr-bar [data-dt="sea"]'); if (sb) sb.classList.toggle('dr-off', (UI.station === 'board' || UI.station === 'sushi') && !UI.sel.size);
    if (UI.drSheetTab === 'sea' && document.querySelector('#modal .dr-sheet')) updateDrawer();
    return r; }; }
// 調味料を入れたら、ポップアップの「ついている調味料」を書きかえる
{ const _addSeaDR = addSeasoning; addSeasoning = function () { const r = _addSeaDR.apply(this, arguments); if (UI.drSheetTab === 'sea' && document.querySelector('#modal .dr-sheet') && !UI.holding) updateDrawer(); return r; }; }
document.head.insertAdjacentHTML('beforeend', `<style>#modal:has(.dr-sheet.sea){backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:rgba(0,0,0,.12)!important}</style>`);

// まん中に出るポップアップも、外（暗いところ）を押したら閉じる（ユーザーの希望。下から出るポップアップは、もとから閉じる）
//  ・C-1グランプリの進行と、ログインボーナスの「受け取る」は、ボタンで進めるので閉じない
document.getElementById('modal').addEventListener('click', e => {
  if (e.target.id !== 'modal' || UX.sheet) return;
  const m = e.currentTarget; if (m.hidden || m.querySelector('.c1box, [data-x=get]')) return;
  closeModal();
});
// 調理台の上にも、ボウル・鍋・フライパンに入っている調味料を1行で出す（多いものから2つまで）
{
  const _hudChipsVS = hudChips;
  hudChips = function (st) {
    const h = _hudChipsVS.apply(this, arguments);
    if (!['bowl', 'pot', 'pan'].includes(st) || typeof vesselSeaText !== 'function') return h;
    const t = vesselSeaText(st, 2); if (!t) return h;
    return h + `<div class="chip vs-sea">調味料：${esc(t)}</div>`;
  };
}
