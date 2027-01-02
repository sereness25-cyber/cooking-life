/* =========================================================
   COOKING LIFE — facility screens, restaurant, contests, staff, loop
   ========================================================= */
const SAVE_KEY = 'cookinglife.save.v1';
// セーブスロット（3つ）。スロット1は前からのセーブと同じ場所
const SLOT_N = 3; let SLOT = 1; try { SLOT = Math.min(SLOT_N, Math.max(1, +localStorage.getItem('cookinglife.slot') || 1)); } catch (e) { }
const slotKey = (n = SLOT) => n === 1 ? SAVE_KEY : SAVE_KEY + '.s' + n;
function setSlot(n) { SLOT = n; try { localStorage.setItem('cookinglife.slot', String(n)); } catch (e) { } }
function save() { if (!S) return; try { S.savedAt = Date.now(); localStorage.setItem(slotKey(), JSON.stringify(S)); } catch (e) { } }
function loadSave(n) { try { const t = localStorage.getItem(slotKey(n)); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
function migrate(s) {
  const d = { day: 1, min: 540, money: 0, uidc: 1, skills: { knife: 0, heat: 0, taste: 0, plate: 0 }, inv: [], recipes: [], discovered: {}, seen: {}, dishes: 0, rest: { owned: false, seats: 4, open: false, rep: 2.5, cust: [], regulars: {}, menu: [], daySales: 0, dayCount: 0, total: 0, nextSpawn: 0 }, staff: [], applicants: [], custom: {}, contest: null, weather: '晴れ', guide: null, templates: [], processing: [], history: [], wins: 0 };
  for (const k in d) if (s[k] == null) s[k] = d[k];
  if (s.spec == null) s.spec = {};
  if (s.kitchen && !s.kitchen.oven) s.kitchen.oven = { pieces: [], T: 22, set: 180, on: false, maxT: 22 };
  for (const k in d.rest) if (s.rest[k] == null) s.rest[k] = d.rest[k];
  if (!s.kitchen) { S = s; s.kitchen = freshKitchen(); }
  return s;
}
function newGame(envId) {
  const E = ENVS[envId];
  S = migrate({ env: envId, money: E.money, tools: JSON.parse(JSON.stringify(E.tools)) });
  S.tools.pans = S.tools.pans || ['nonstick']; S.tools.knives = S.tools.knives || ['santoku'];
  S.kitchen = freshKitchen();
  S.rest.owned = !!E.rest;
  for (const [id, amt] of E.pantry) invAdd(id, amt, 2, 100);
  if (envId === 'lab') S.skills.taste = 180;
  S.weather = weatherFor(1);
  refreshApplicants();
  save();
}
const weatherFor = d => ['晴れ', '晴れ', 'くもり', '雨', '晴れ', 'くもり'][hashStr('w' + d) % 6];
const weekday = () => (S.day - 1) % 7;
const season = () => SEASONS[Math.floor((S.day - 1) / 30) % 4];
function priceMul(id, shop) {
  const r = (hashStr(id + ':' + S.day) % 1000) / 1000;
  let m = 1 + (r - .5) * .3;
  const I = ING[id]; const sea = season();
  if (I && I.cat === '野菜' && (sea === '夏' || sea === '秋')) m *= .9;
  if (I && I.cat === '野菜' && sea === '冬') m *= 1.1;
  return m * (SHOPS[shop] ? SHOPS[shop].mul : 1);
}

/* ---------- top bar ---------- */
function renderTop() {
  const t = $('#top');
  if (UI.screen === 'title' || UI.screen === 'hub' || !S) { t.innerHTML = ''; t.hidden = true; return; }
  t.hidden = false;
  const clock = `${String(Math.floor(S.min / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.min % 60)).padStart(2, '0')}`;
  const lr = TITLE_IMG.laurel;
  t.innerHTML = `<button class="t-menu" id="menuBtn" aria-label="メニュー">≡<span> メニュー</span></button>
    <div class="t-title"><img src="${lr}" alt=""><span>${esc(SCREEN_NAME[UI.screen] || '')}</span><img src="${lr}" alt="" class="r"></div>
    <div class="stats">
      <div class="stat"><b>${S.day}日目 ${WEEK[weekday()]}</b><span>${season()}・${S.weather}</span></div>
      <div class="stat"><b><svg class="si" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg>${clock}</b><span>時刻</span></div>
      <div class="stat"><b><svg class="si" viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="10" cy="6" rx="7" ry="3"/><path d="M3 6v4c0 1.7 3.1 3 7 3s7-1.3 7-3V6M3 10v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/></svg>${yen(S.money)}</b><span>所持金</span></div>
      ${S.rest.owned ? `<div class="stat"><b class="stars">${'★'.repeat(Math.round(S.rest.rep))}${'☆'.repeat(5 - Math.round(S.rest.rep))}</b><span>評判</span></div>` : ''}
    </div>`;
  const mb = $('#menuBtn'); if (mb) mb.onclick = () => go('hub');
}
const SCREEN_NAME = { cafe: 'カフェ・バー', farm: '農場', fish: '釣り場', forage: '食材採集', layout: '設備の拡張', kitchen: 'キッチン', shop: '食材ショップ', inv: '冷蔵庫・在庫', recipes: 'レシピ図鑑', dex: '食材図鑑', rest: 'レストラン', contest: '料理コンテスト', staff: 'スタッフ', tools: '調理器具・設備', status: '料理人ステータス' };
function go(sc) {
  if (UI.screen === 'kitchen' && sc !== 'kitchen') { UI.sel.clear(); if (S.rest.open) toast('営業中：キッチンを離れている間もお客さんは待っています'); }
  const changed = UI.screen !== sc;
  UI.screen = sc; save(); render();
  // 画面が変わったときだけ、ふわっと出す（アプリっぽい切りかえ）
  const M = $('#main'); if (changed && M) { M.classList.remove('app-in'); void M.offsetWidth; M.classList.add('app-in'); clearTimeout(go._t); go._t = setTimeout(() => M.classList.remove('app-in'), 260); }
}
function render() {
  renderTop();
  const M = $('#main');
  cv = null;
  if (UI.screen === 'title') return renderTitle();
  if (UI.screen === 'kitchen') return renderKitchen();
  if (UI.screen === 'hub') return renderHub();
  const f = { cafe: renderCafe, farm: renderFarm, fish: renderFishing, forage: renderForage, layout: renderLayout, hub: renderHub, shop: renderShop, inv: renderInv, recipes: el => { renderRecipes(el); if (UI.rtab === 'book') { const rb = $('#rb'); const g0 = rb.querySelector('.grid');
    const genres = ['すべて', 'スイーツ', ...new Set(RECIPES.map(r => r.genre))];
    g0.insertAdjacentHTML('beforebegin', `<div class="row" id="gf">${genres.map(g => `<button class="btn sm ${(UI.bookGenre || 'すべて') === g ? 'on' : ''}" data-gf="${g}">${g}</button>`).join('')}</div>`);
    const apply = () => { for (const c of g0.children) { const e = c.querySelector('.eyebrow'); c.hidden = !!(UI.bookGenre && UI.bookGenre !== 'すべて' && e && (UI.bookGenre === 'スイーツ' ? !SWEET_GENRES.includes(e.textContent) : e.textContent !== UI.bookGenre)); } };
    rb.querySelectorAll('[data-gf]').forEach(b => b.onclick = () => { UI.bookGenre = b.dataset.gf; rb.querySelectorAll('[data-gf]').forEach(x => x.classList.toggle('on', x === b)); apply(); }); apply();
    rb.insertAdjacentHTML('beforeend', drinkBookHTML()); } }, dex: renderDex2, rest: renderRest, contest: renderContest, staff: renderStaff, tools: renderTools, status: el => { renderStatus(el); el.insertAdjacentHTML('beforeend', specHTML()); } }[UI.screen];
  M.innerHTML = `<div class="scroll"><div class="wrap" id="scr"></div></div>`;
  f($('#scr'));
}

/* ---------- title ---------- */
function renderTitle() {
  const has = slotsUsed().length > 0;
  const hat = `<svg viewBox="0 0 48 40" aria-hidden="true" class="hat"><path d="M12 30v-6.5C6.5 22 3 17.8 3 13.2 3 7.6 7.6 3.2 13.2 3.2c1.6 0 3.1.4 4.4 1A10.5 10.5 0 0 1 24 2c2.4 0 4.6.8 6.4 2.2a10 10 0 0 1 4.4-1C40.4 3.2 45 7.6 45 13.2c0 4.6-3.5 8.8-9 10.3V30" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M12 30h24v6H12z" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/></svg>`;
  $('#main').innerHTML = `<div id="title"><div class="t-col">
    <h1 class="t-hero"><img src="${TITLE_IMG.hero}" alt="COOKING LIFE 本格料理シミュレーション"></h1>
    <p class="t-lead"><span>食材を買い、洗い、皮をむき、</span><span>切り、混ぜ、焼き、煮込み、</span><br><span>味を調えて盛り付ける。</span><br><span>あなたの操作で食材の状態が変わり、</span><span>料理が変わる。</span><br><span>本物の料理を作るように、</span><span>自由に調理するゲーム。</span></p>
    ${has ? `<div class="t-controw"><img class="t-laurel" src="${TITLE_IMG.laurel}" alt=""><button class="t-cont" id="cont">${hat}<span>続きから</span></button><img class="t-laurel r" src="${TITLE_IMG.laurel}" alt=""><img class="t-spark" src="${TITLE_IMG.spark}" alt=""></div>` : ''}
    <div class="t-div"><span>${has ? '新しく始める（セーブする枠を選べます）' : 'スタート環境を選ぶ'}</span></div>
    <div class="t-envs">${Object.entries(ENVS).map(([id, e]) => `<button class="t-env" data-env="${id}" style="--photo:url('${TITLE_IMG[e.tag]}')"><span class="t-badge"><i>${e.tag}</i></span><span class="t-txt"><b>${e.name}</b><small>${esc(e.desc).replace('。', '。<br>').replace(/<br>$/, '')}</small><em>${yen(e.money)}</em></span></button>`).join('')}</div>
    <p class="t-foot"><img class="t-laurel sm" src="${TITLE_IMG.laurel}" alt="">どこから始めても、あとからすべての遊び方ができます。<br>セーブはこのブラウザに自動保存されます。<img class="t-laurel sm r" src="${TITLE_IMG.laurel}" alt=""></p>
  </div></div>`;
  const c = $('#cont'); if (c) c.onclick = () => slotPicker('load');
  document.querySelectorAll('[data-env]').forEach(b => b.onclick = () => {
    slotPicker('new', b.dataset.env);
  });
}
/* ---------- hub ---------- */
const HUB_SVG = {
  cafe: '<path d="M8 14h22v9a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9z"/><path d="M30 17h3a4 4 0 0 1 0 8h-3"/><path d="M13 5c-2 2 2 4 0 6M19 5c-2 2 2 4 0 6M25 5c-2 2 2 4 0 6"/><path d="M6 36h28"/>',
  farm: '<path d="M20 36V16"/><path d="M20 22c-6 0-10-4-10-10 6 0 10 4 10 10zM20 18c0-6 4-10 10-10 0 6-4 10-10 10z"/><path d="M6 36h28"/>',
  fish: '<path d="M4 20c6-8 16-10 24-4l6-5v18l-6-5c-8 6-18 4-24-4z"/><circle cx="12" cy="18" r="1.4"/>',
  forage: '<path d="M8 20a12 9 0 0 1 24 0z"/><path d="M17 20v12a3 3 0 0 0 6 0V20"/>',
  layout: '<rect x="5" y="5" width="30" height="30" rx="3"/><path d="M5 17h30M17 17v18M26 5v12"/>',
  status: '<path d="M20 4l4.5 9.5L35 15l-7.5 7 2 10.5L20 27.5 10.5 32.5l2-10.5L5 15l10.5-1.5z"/>'
};
const HUB_SPR = { cafe: 'd_parfait', farm: 'v_strawberry', fish: 'mackerel', forage: 'n_shiitake', layout: 'stockpot', status: 'knife' };
function renderHub(el) {
  const k = K(); const cooking = k.pan.heat > 0 || k.pot.heat > 0 || k.pan.pieces.length || k.pot.pieces.length || k.board.pieces.length || k.plate.pieces.length;
  const cards = [
    ['kitchen', 'キッチン', cooking ? '調理途中の食材があります' : '自由に料理を作る・研究する'],
    ['rest', 'レストラン', S.rest.owned ? (S.rest.open ? '営業中' : `客席${S.rest.seats}席・メニュー${S.rest.menu.length}品`) : 'お店を開くと営業できます'],
    ['shop', '食材ショップ', `${Object.keys(SHOPS).filter(s => shopOpen(s)).length}店で買い物できます`],
    ['inv', '冷蔵庫・在庫', `保存・冷凍・加工${S.processing.length ? `（加工中${S.processing.length}）` : ''}`],
    ['recipes', 'レシピ図鑑', `マイレシピ${S.recipes.length}・定番${Object.keys(S.discovered).filter(x => RECIPE[x]).length}/${RECIPES.length}`],
    ['dex', '食材図鑑', `${Object.keys(S.seen).length}種を発見`],
    ['contest', '料理コンテスト', S.contest ? '出場中' : '出るのは自由・賞金がもらえる'],
    ['staff', 'スタッフ', S.staff.length ? `${S.staff.length}人在籍` : '採用・育成'],
    ['tools', '調理器具・設備', '包丁・フライパン・計測器'],
    ['cafe', 'カフェ・バー', 'コーヒー焙煎・紅茶・カクテル'],
    ['farm', '農場', `${farmState().plots.filter(p => p.crop).length}/${farmState().plots.length}区画で栽培中`],
    ['fish', '釣り場', `エサ${S.bait || 0}回分・堤防/磯/清流`],
    ['forage', '食材採集', `${season()}の山・海・森`],
    ['layout', '設備の拡張', `保管庫Lv${facil().storage}・作業台Lv${facil().counter}・動線Lv${facil().flow}`],
    ['status', '料理人ステータス', `包丁Lv${lvl(S.skills.knife)}・火Lv${lvl(S.skills.heat)}・味Lv${lvl(S.skills.taste)}`]
  ];
  const clock = `${String(Math.floor(S.min / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.min % 60)).padStart(2, '0')}`;
  const icon = id => HUB_IMG['i_' + id] ? `<img class="h-ico" src="${HUB_IMG['i_' + id]}" alt="">` : `<svg class="h-ico svg" viewBox="0 0 40 40" aria-hidden="true">${HUB_SVG[id]}</svg>`;
  const photo = id => HUB_IMG['p_' + id] ? `style="--photo:url('${HUB_IMG['p_' + id]}')"` : '';
  const spr = id => !HUB_IMG['p_' + id] && HUB_SPR[id] && sprURL(HUB_SPR[id]) ? `<img class="h-spr" src="${sprURL(HUB_SPR[id])}" alt="">` : '';
  $('#main').innerHTML = `<div id="hub"><div class="h-col">
    <header class="h-head"><button class="h-menu" id="hubMenu">≡ メニュー</button><img class="h-logo" src="${HUB_IMG.logo}" alt="COOKING LIFE 本格料理シミュレーション"></header>
    <div class="h-title"><div><div class="h-env">${esc(ENVS[S.env].name)}</div><h2>どこへ行く？<img src="${HUB_IMG.fork}" alt=""></h2></div>
      <div class="h-btns"><button class="h-pill" id="endDay"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2"/></svg>一日を終える</button><button class="h-pill" id="settings"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>設定</button></div></div>
    <div class="h-stats"><span><b>${S.day}日目 ${WEEK[weekday()]}</b>${season()}・${S.weather}</span><span><b class="num">${clock}</b>時刻</span><span><b class="num">${yen(S.money)}</b>所持金</span>${S.rest.owned ? `<span><b class="stars">${'★'.repeat(Math.round(S.rest.rep))}${'☆'.repeat(5 - Math.round(S.rest.rep))}</b>評判</span>` : ''}</div>
    <nav class="h-cards">${cards.map(([id, n, d]) => `<button class="h-card" data-go="${id}" ${photo(id)}>${icon(id)}<span class="h-txt"><b>${n}</b><small>${esc(d)}</small></span>${spr(id)}</button>`).join('')}</nav>
    <section class="h-notes"><h3>今日のメモ</h3>${hubNotes().map(n => `<p>${n}</p>`).join('')}</section>
    <img class="h-orn" src="${HUB_IMG.orn}" alt="">
  </div></div>`;
  document.querySelectorAll('#hub [data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  $('#endDay').onclick = () => confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', endDay);
  $('#settings').onclick = settingsModal; $('#hubMenu').onclick = settingsModal;
}
function hubNotes() {
  const n = [];
  const bad = S.inv.filter(l => l.fresh < 25); if (bad.length) n.push(`<span style="color:var(--hot)">傷みかけの食材：</span>${bad.map(l => esc(l.dish ? l.dish.name : ING[l.id]?.name)).join('、')}`);
  const ready = S.processing.filter(p => p.ready <= S.day); if (ready.length) n.push('加工品が完成しています（冷蔵庫・在庫）');
  if (S.wasteDay > 0) n.push(`今日の食品ロス：${yen(S.wasteDay)}（累計 ${S.waste || 0}品・${yen(S.wasteCost || 0)}）`);
  if (!S.recipes.length) n.push('まずはキッチンで何か作ってみよう。卵1個と塩だけでも料理になります。');
  if (S.rest.owned && !S.rest.menu.length) n.push('レストランのメニューが空です。レシピを保存してメニューに登録しよう。');
  const today = CHARS.filter(c => c.days.includes(weekday())); if (S.rest.owned && today.length) n.push(`今日来店しやすいお客さん：${today.map(c => esc(c.name)).join('、')}`);
  n.push(`${season()}・${S.weather}。${S.weather === '雨' ? '雨の日は客足が鈍い。' : WEEK[weekday()] === '土' || WEEK[weekday()] === '日' ? '週末は客足が多い。' : ''}食材の値段は日によって変わります。`);
  return n;
}
function settingsModal() {
  const b = modal(`<h3>設定</h3><div class="list"><div class="item"><div class="grow">サウンド</div><button class="btn sm" data-x="snd">${UI.muted ? 'OFF' : 'ON'}</button></div><div class="item"><div class="grow">今すぐセーブ<div class="s">このブラウザに保存されます（自動でも保存されます）</div></div><button class="btn sm" data-x="save">セーブ</button></div><div class="item"><div class="grow">タイトルへ戻る</div><button class="btn sm" data-x="title">戻る</button></div><div class="item"><div class="grow">データを消して最初から</div><button class="btn sm hot" data-x="reset">リセット</button></div></div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="close">閉じる</button></div>`);
  b.querySelector('[data-x=snd]').onclick = () => { setMuted(!UI.muted); closeModal(); settingsModal(); };
  b.querySelector('[data-x=save]').onclick = () => { save(); toast('セーブした'); };
  b.querySelector('[data-x=title]').onclick = () => { save(); closeModal(); UI.screen = 'title'; render(); };
  b.querySelector('[data-x=reset]').onclick = () => { closeModal(); confirmBox('セーブデータを削除して最初から始めますか？', '削除する', () => { try { localStorage.removeItem(slotKey()); } catch (e) { } S = null; UI.screen = 'title'; render(); }); };
  b.querySelector('[data-x=close]').onclick = closeModal;
}

/* ---------- day end ---------- */
function endDay() {
  farmDay();
  const E = ENVS[S.env]; const lines = [];
  let cost = 0;
  if (E.upkeep) { cost += E.upkeep; lines.push(['施設維持費', -E.upkeep]); }
  if (E.rentFee && S.kitchen.used) { cost += E.rentFee; lines.push(['レンタルキッチン利用料', -E.rentFee]); }
  if (S.rest.owned && S.env !== 'rest') { cost += 1500; lines.push(['レストラン維持費', -1500]); }
  for (const s of S.staff) { cost += s.wage; lines.push([`${s.name}の給与`, -s.wage]); s.fatigue = Math.max(0, s.fatigue - 60); s.days = (s.days || 0) + 1; s.sat = clamp((s.sat || 70) + (s.fatigue > 70 ? -6 : 2), 0, 100); }
  if (S.rest.daySales) lines.unshift(['レストラン売上', S.rest.daySales]);
  S.money -= cost;
  // kitchen leftovers spoil a bit
  for (const st of STATIONS) for (const p of S.kitchen[st].pieces) p.fresh = Math.max(0, p.fresh - 35);
  S.kitchen.pan.heat = 0; S.kitchen.pot.heat = 0;
  decayDay();
  const done = [];
  for (const pr of S.processing.slice()) if (pr.ready <= S.day + 1) { invAdd(pr.out, pr.amt, pr.q, 100, ING[pr.out]?.store || 'fridge'); done.push(ING[pr.out]?.name || pr.out); S.processing.splice(S.processing.indexOf(pr), 1); }
  S.history.push({ day: S.day, sales: S.rest.daySales, cust: S.rest.dayCount, money: S.money }); if (S.history.length > 60) S.history.shift();
  S.day++; S.min = 540; S.weather = weatherFor(S.day); S.kitchen.used = false;
  S.wasteDay = 0;
  S.rest.open = false; S.rest.cust = []; S.rest.daySales = 0; S.rest.dayCount = 0;
  if (S.day % 2 === 0) refreshApplicants();
  staffRecipeEvent(); for (const s of S.staff) s.busy = null;
  save();
  const b = modal(`<div class="eyebrow">${S.day - 1}日目の締め</div><h2>おつかれさまでした</h2><div class="tw"><table class="t"><tbody>${lines.map(([n, v]) => `<tr><td>${esc(n)}</td><td class="num" style="text-align:right;color:${v < 0 ? 'var(--hot)' : 'var(--ok)'}">${v < 0 ? '−' : '+'}${yen(Math.abs(v))}</td></tr>`).join('') || '<tr><td class="muted">収支なし</td><td></td></tr>'}</tbody></table></div>${done.length ? `<p style="margin:0">加工品が完成：${done.map(esc).join('、')}</p>` : ''}<p class="muted" style="margin:0">${S.day}日目 ${WEEK[weekday()]}曜日・${S.weather}。所持金 ${yen(S.money)}${S.money < 0 ? '（赤字です。食材を工夫しよう）' : ''}</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">翌日へ</button></div>`);
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); render(); };
}

/* ---------- shop ---------- */
function shopOpen(id) { const s = SHOPS[id]; return !s.need || S.dishes >= s.need || (id === 'luxury' && S.money > 150000); }
function ingAvail(id) { const I = ING[id]; return !(I.tier >= 1 && S.dishes < 1) && I.tier < 9; }
function renderShop(el) {
  UI.shop = UI.shop || 'super'; UI.cart = UI.cart || {};
  const shops = Object.keys(SHOPS);
  el.innerHTML = `<div class="row" style="justify-content:space-between"><h2>食材ショップ</h2><button class="btn ${UI.catalog ? 'on' : ''}" id="cat">カタログ・価格比較</button></div>
  <div class="row" style="margin-top:12px">${shops.map(s => `<button class="btn sm ${UI.shop === s && !UI.catalog ? 'on' : ''}" data-shop="${s}" ${shopOpen(s) ? '' : 'disabled'}>${SHOPS[s].name}${shopOpen(s) ? '' : '🔒'}</button>`).join('')}</div>
  <div class="row sgrp" id="sgrp"></div>
  <div class="row sf-bar" style="margin-top:8px"><input type="search" id="sq" placeholder="食材名・カテゴリで検索" value="${esc(UI.sq || '')}"><select id="ss">${[['def', 'おすすめ順'], ['name', '名前順'], ['cheap', '価格が安い順'], ['exp', '価格が高い順'], ['q', '品質が高い順'], ['fresh', '鮮度が高い順'], ['cat', 'カテゴリ順'], ['have', '在庫が少ない順']].map(([k, n]) => `<option value="${k}" ${(UI.ss || 'def') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div id="shopBody" class="section"></div>
  <div class="item cartbar" style="position:sticky;bottom:0;margin-top:14px;background:var(--panel2)"><div class="grow"><div class="t">カート <span class="num" id="cartSum"></span> <span class="num cleft" id="cartLeft"></span></div><div class="s" id="cartList"></div></div><button class="btn" id="clr">空にする</button><button class="btn pri" id="buy">購入する</button></div>`;
  el.querySelectorAll('[data-shop]').forEach(b => b.onclick = () => { UI.shop = b.dataset.shop; UI.catalog = false; renderShop(el); });
  $('#cat').onclick = () => { UI.catalog = !UI.catalog; renderShop(el); };
  const body = $('#shopBody');
  const offers = (shop) => Object.values(ING).filter(I => I.shops && I.shops.includes(shop) && ingAvail(I.id) && !I.free).map(I => { const sh = SHOPS[shop]; const q = sh.q[0] + (hashStr(I.id + shop + S.day) % (sh.q[1] - sh.q[0] + 1)); const fresh = Math.round(lerp(sh.fresh[0], sh.fresh[1], (hashStr(I.id + S.day + shop) % 100) / 100)); return { I, shop, q: I.kind === 'season' ? Math.max(2, q - 1) : q, fresh, price: Math.round(I.price * priceMul(I.id, shop)) }; });
  const row = o => { const key = o.shop + ':' + o.I.id; const n = UI.cart[key]?.n || 0; const unit = o.I.unit === 'g' || o.I.unit === 'ml' ? `${o.I.buyQty}${o.I.unit}` : `${o.I.buyQty}${o.I.unit}`; return `<div class="item"><div class="ing" style="border:0;padding:0;background:none;flex:1;min-width:0">${swHTML(o.I.id)}<div class="nm">${esc(o.I.name)}${UI.catalog ? ` <span class="pill">${SHOPS[o.shop].name}</span>` : ''}<small>${unit} <span class="stars">${'★'.repeat(o.q)}</span> 鮮${o.fresh}</small></div></div><div class="spr"><b class="num">${yen(o.price)}</b><small>在庫${Math.round(invAmt(o.I.id))}</small></div><div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-dec="${key}">−</button><span class="num" style="min-width:1.5em;text-align:center">${n}</span><button class="btn sm" data-inc="${key}">＋</button></div></div>`; };
  let all = [];
  { const src = UI.catalog ? shops.filter(shopOpen).flatMap(offers) : offers(UI.shop); const gs = SHOP_GRPS.filter(g => src.some(o => shopGrp(o.I) === g));
    if (UI.shopGrp && !gs.includes(UI.shopGrp)) UI.shopGrp = null;
    $('#sgrp').innerHTML = gs.length > 1 ? ['すべて', ...gs].map(g => `<button class="btn sm ${(UI.shopGrp || 'すべて') === g ? 'on' : ''}" data-sg="${g}">${g}</button>`).join('') : '';
    el.querySelectorAll('[data-sg]').forEach(b => b.onclick = () => { UI.shopGrp = b.dataset.sg === 'すべて' ? null : b.dataset.sg; renderShop(el); }); }
  if (UI.catalog) { for (const s of shops) if (shopOpen(s)) all.push(...offers(s)); all.sort((a, b) => a.I.name.localeCompare(b.I.name, 'ja') || a.price - b.price); body.innerHTML = `<p class="muted" style="margin:0">同じ食材でも店によって価格・品質・鮮度が違います。</p><div class="list">${shopFS(all).map(row).join('') || '<div class="muted">該当する食材がありません</div>'}</div>`; }
  else { all = offers(UI.shop); body.innerHTML = `<p class="muted" style="margin:0">${SHOPS[UI.shop].desc}${S.dishes < 1 ? '（料理を1品作ると、スパイスや魚なども買えるようになります）' : ''}</p><div class="list">${shopFS(all).map(row).join('') || '<div class="muted">該当する食材がありません</div>'}</div>`; }
  const byKey = {}; for (const o of all) byKey[o.shop + ':' + o.I.id] = o;
  { const q = $('#sq'), so = $('#ss'); bindSearch(q, v => UI.sq = v, () => renderShop(el), '#sq'); so.onchange = () => { UI.ss = so.value; renderShop(el); }; }
  const upd = () => { const items = Object.values(UI.cart).filter(c => c.n > 0); const sum = items.reduce((a, c) => a + c.o.price * c.n, 0); const left = S.money - sum; $('#cartSum').textContent = yen(sum); const cl = $('#cartLeft'); cl.textContent = items.length ? (left >= 0 ? `→ 残り ${yen(left)}` : `→ ${yen(-left)} 足りない`) : ''; cl.classList.toggle('bad', left < 0); $('#buy').disabled = !items.length || left < 0; $('#cartList').textContent = items.map(c => `${c.o.I.name}×${c.n}`).join('、') || '空'; };
  body.querySelectorAll('[data-inc],[data-dec]').forEach(b => b.onclick = () => { const key = b.dataset.inc || b.dataset.dec; const o = byKey[key]; const c = UI.cart[key] = UI.cart[key] || { o, n: 0 }; c.o = o; c.n = Math.max(0, c.n + (b.dataset.inc ? 1 : -1)); b.parentNode.querySelector('span').textContent = c.n; upd(); });
  $('#clr').onclick = () => { UI.cart = {}; renderShop(el); };
  $('#buy').onclick = () => {
    const items = Object.values(UI.cart).filter(c => c.n > 0); const sum = items.reduce((a, c) => a + c.o.price * c.n, 0);
    if (!items.length) return toast('カートが空です');
    if (sum > S.money) return toast('所持金が足りません');
    for (const c of items) { invAdd(c.o.I.id, c.o.I.buyQty * c.n, c.o.q, c.o.fresh); }
    const over = ['room', 'fridge', 'freezer'].filter(l => storageUse(l) > CAP[l]);
    S.money -= sum; UI.cart = {}; S.min += 20; save(); renderTop(); renderShop(el);
    toast(`${yen(sum)}分を買いました。合う場所に自動でしまいました${over.length ? '（' + over.map(l => ({ room: '常温棚', fridge: '冷蔵庫', freezer: '冷凍庫' })[l]).join('・') + 'が容量オーバー）' : ''}`);
  };
  upd();
}

/* ---------- inventory ---------- */
// ショップの切りかえボタン（野菜・肉…）の分け方
const SHOP_GRPS = ['野菜', '肉', '魚介', '主食', '調味料', 'その他'];
function shopGrp(I) { if (I.kind === 'season' || isSeason(I.id)) return '調味料'; const c = I.cat || ''; if (/肉|ホルモン|ジビエ|ブロック/.test(c)) return '肉'; if (/魚|マグロ|鮭|ふぐ|カニ|イカ|ホタテ|介|海藻/.test(c)) return '魚介'; if (/野菜|ハーブ|キノコ|果物|フルーツ|豆|種実/.test(c)) return '野菜'; if (/米|麺|パン|粉|生地|皮/.test(c)) return '主食'; return 'その他'; }
function shopFS(L) { const q = UI.sq || ''; const o = L.filter(x => qHit(q, x.I.name, x.I.cat, x.I.id) && (!UI.shopGrp || shopGrp(x.I) === UI.shopGrp)); const so = UI.ss || 'def'; const cmp = { name: (a, b) => a.I.name.localeCompare(b.I.name, 'ja'), cheap: (a, b) => a.price - b.price, exp: (a, b) => b.price - a.price, q: (a, b) => b.q - a.q || a.price - b.price, fresh: (a, b) => b.fresh - a.fresh, cat: (a, b) => (a.I.cat || '').localeCompare(b.I.cat || '', 'ja') || a.I.name.localeCompare(b.I.name, 'ja'), have: (a, b) => invAmt(a.I.id) - invAmt(b.I.id) }[so]; if (cmp) o.sort(cmp); return o; }
const PROC = {
  salt: { name: '塩漬け', days: 2, cats: ['野菜'], need: ['salt', .03], f: (I, v) => { v[1] += 2.2; v[2] += .5; v[4] += .3; }, water: .85, shelf: 30, suffix: 'の塩漬け' },
  pickle: { name: '酢漬け（ピクルス）', days: 3, cats: ['野菜'], need: ['vinegar', .2], f: (I, v) => { v[2] += 4.5; v[0] += .8; v[1] += .4; }, water: .88, shelf: 45, suffix: 'のピクルス' },
  dry: { name: '乾燥', days: 3, cats: ['野菜', 'ハーブ', '香味野菜'], ratio: .2, f: (I, v) => { for (let i = 0; i < 8; i++) v[i] *= 4; v[4] += 1.5; }, water: .15, shelf: 180, suffix: 'の干物' },
  smoke: { name: '塩漬け＋燻製', days: 2, cats: ['豚肉', '鶏肉', '魚介類', '牛肉'], need: ['salt', .025], ratio: .8, f: (I, v) => { v[1] += 2.5; v[7] += 3; v[4] += .6; }, water: .5, shelf: 21, suffix: 'の燻製', cooked: 1 }
};
function renderInv(el) {
  const locs = [['fridge', '冷蔵庫'], ['freezer', '冷凍庫'], ['room', '常温棚']];
  el.innerHTML = `<h2>冷蔵庫・在庫</h2><p class="muted">買った食材は、冷蔵・冷凍・常温の合う場所に自動でしまわれます。鮮度は日ごとに下がりますが、冷凍するとほとんど落ちません。</p>
  ${S.processing.length ? `<div class="section"><h3>加工中</h3><div class="list">${S.processing.map(p => `<div class="item"><div class="grow"><div class="t">${esc(ING[p.out]?.name || '')}</div><div class="s">${p.ready <= S.day ? '完成（翌日に受け取り）' : `あと${p.ready - S.day}日`}</div></div></div>`).join('')}</div></div>` : ''}
  ${locs.map(([l, n]) => { const lots = S.inv.filter(x => x.loc === l); const use = storageUse(l); return `<div class="section"><div class="row" style="justify-content:space-between"><h3>${n}</h3><span class="num muted">${(use / 1000).toFixed(1)} / ${(CAP[l] / 1000).toFixed(0)}kg</span></div><div class="tr" style="height:6px;background:var(--panel2);border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${clamp(use / CAP[l], 0, 1) * 100}%;background:${use > CAP[l] ? 'var(--hot)' : 'var(--cool)'}"></i></div><div class="list">${lots.map(x => invRow(x)).join('') || '<div class="muted">空</div>'}</div></div>`; }).join('')}`;
  el.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const [uid, loc] = b.dataset.mv.split(':'); const x = S.inv.find(l => l.uid === +uid); if (x) { x.loc = loc; if (loc !== 'freezer' && x.frozen) toast('解凍しました（食感が少し落ちます）'); } renderInv(el); });
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const x = S.inv.find(l => l.uid === +b.dataset.del); confirmBox(`${x.dish ? x.dish.name : ING[x.id].name}を廃棄しますか？`, '廃棄', () => { S.inv.splice(S.inv.indexOf(x), 1); S.waste = (S.waste || 0) + 1; renderInv(el); }); });
  el.querySelectorAll('[data-proc]').forEach(b => b.onclick = () => procModal(+b.dataset.proc, el));
}
function invRow(x) {
  const I = ING[x.id] || {}; const name = x.dish ? x.dish.name : I.name; const amt = x.dish ? `調理済み ${Math.round(x.dish.w)}g` : `${Math.round(x.amt)}${I.unit}`;
  const fp = x.fresh < 25 ? 'bad' : x.fresh < 55 ? 'warn' : 'ok';
  const mv = ['fridge', 'freezer', 'room'].filter(l => l !== x.loc).map(l => `<button class="btn sm" data-mv="${x.uid}:${l}">${{ fridge: '冷蔵', freezer: '冷凍', room: '常温' }[l]}へ</button>`).join('');
  const canProc = !x.dish && Object.entries(PROC).some(([k, p]) => p.cats.includes(I.cat) && (k !== 'smoke' || (S.layoutOwned && S.layoutOwned.smoker)));
  return `<div class="item">${x.dish ? (dishThumb(x, 40) || `<div class="sw" style="width:26px;height:26px;border-radius:7px;background:${rgb(x.dish.col || [180, 140, 90])}"></div>`) : swHTML(x.id, "width:34px;height:34px;border-radius:7px")}<div class="grow"><div class="t">${esc(name)}</div><div class="s">${amt}・<span class="stars">${'★'.repeat(x.q || 2)}</span>・<span class="pill ${fp}">鮮度${Math.round(x.fresh)}</span>${x.frozen ? ' <span class="pill">冷凍</span>' : ''}</div></div><div class="row">${mv}${canProc ? `<button class="btn sm" data-proc="${x.uid}">加工</button>` : ''}<button class="btn sm hot" data-del="${x.uid}">廃棄</button></div></div>`;
}
function procModal(uid, el) {
  const x = S.inv.find(l => l.uid === uid); const I = ING[x.id];
  const opts = Object.entries(PROC).filter(([k, p]) => p.cats.includes(I.cat) && (k !== 'smoke' || (S.layoutOwned && S.layoutOwned.smoker)));
  if (!opts.length) return toast('燻製を作るには燻製器がいります（「設備の拡張」で買えます）');
  const g = I.unit === 'g' || I.unit === 'ml' ? x.amt : x.amt * I.unitW;
  const b = modal(`<h3>${esc(I.name)}を加工</h3><p class="muted" style="margin:0">${Math.round(g)}g を全部加工します。できあがるまで何日かかかりますが、その間もほかの料理ができます。</p><div class="list">${opts.map(([k, p]) => { const need = p.need ? `${ING[p.need[0]].name} ${r1(g * p.need[1])}g` : '材料不要'; const ok = !p.need || invAmt(p.need[0]) >= g * p.need[1]; return `<div class="item"><div class="grow"><div class="t">${p.name}</div><div class="s">${p.days}日・${need}</div></div><button class="btn sm pri" data-pk="${k}" ${ok ? '' : 'disabled'}>開始</button></div>`; }).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-pk]').forEach(btn => btn.onclick = () => {
    const p = PROC[btn.dataset.pk];
    if (p.need) invTake(p.need[0], g * p.need[1]);
    const v = I.taste.slice(); p.f(I, v);
    const id = 'c_' + x.id + '_' + btn.dataset.pk;
    S.custom[id] = { id, name: I.name.replace('薄切り', '').replace('切り身', '') + p.suffix, cat: '加工食品', kind: I.kind === 'season' ? 'season' : 'solid', unit: 'g', taste: v, col: rgb(shade(hx(I.col), btn.dataset.pk === 'smoke' ? -.35 : btn.dataset.pk === 'dry' ? -.2 : -.08)).replace(/rgba\((\d+),(\d+),(\d+),1\)/, (m, r, g2, b2) => '#' + [r, g2, b2].map(n => (+n).toString(16).padStart(2, '0')).join('')), look: I.look, prof: p.cooked ? 'none' : I.prof, water: p.water, store: 'fridge', shelf: p.shelf, dims: I.dims, buyQty: I.unit === 'g' ? I.buyQty : I.unitW, price: 0, unitW: 1, ckCol: I.ckCol, shops: [], skin: null, peel: null };
    registerCustom();
    S.processing.push({ out: id, amt: g * (p.ratio || 1), q: x.q, ready: S.day + p.days });
    S.inv.splice(S.inv.indexOf(x), 1);
    closeModal(); toast(`${p.name}を開始（${p.days}日後に完成）`); renderInv(el);
  });
}

/* ---------- recipes ---------- */
function renderRecipes(el) {
  UI.rtab = UI.rtab || 'mine';
  el.innerHTML = `<h2>レシピ図鑑</h2><div class="row" style="margin-top:10px"><button class="btn ${UI.rtab === 'mine' ? 'on' : ''}" data-rt="mine">マイレシピ（${S.recipes.length}）</button><button class="btn ${UI.rtab === 'book' ? 'on' : ''}" data-rt="book">料理図鑑（${Object.keys(S.discovered).length}/${RECIPES.length}）</button></div><div class="row sf-bar"><input type="search" id="rq" placeholder="${UI.rtab === 'mine' ? '名前・材料で検索' : '名前・ジャンル・材料で検索'}" value="${esc(UI.rq || '')}">${UI.rtab === 'mine' ? `<select id="rs">${[['new', '新しい順'], ['score', '点数が高い順'], ['name', '名前順'], ['cost', '原価が安い順']].map(([k, n]) => `<option value="${k}" ${(UI.rsMine || 'new') === k ? 'selected' : ''}>${n}</option>`).join('')}</select>` : `<select id="rs">${[['def', '標準'], ['found', '発見済みを先に'], ['name', '名前順'], ['genre', 'ジャンル順']].map(([k, n]) => `<option value="${k}" ${(UI.rsBook || 'def') === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`}</div><div class="section" id="rb"></div>`;
  { const q = $('#rq'), so = $('#rs'); bindSearch(q, v => UI.rq = v, () => renderRecipes(el), '#rq'); so.onchange = () => { if (UI.rtab === 'mine') UI.rsMine = so.value; else UI.rsBook = so.value; renderRecipes(el); }; }
  el.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { UI.rtab = b.dataset.rt; renderRecipes(el); });
  const rb = $('#rb');
  if (UI.rtab === 'mine') {
    rb.innerHTML = S.recipes.length ? `<div class="list rcp-mine">${(rcpMine(S.recipes).length ? '' : '<div class="muted">該当するレシピがありません</div>')}${rcpMine(S.recipes).map(r => `<div class="item">${rcpThumb(r)}<div class="grow"><div class="t">${esc(r.name)}</div><div class="s"><span class="pill ${r.cls === '定番料理' ? 'ok' : r.cls === '調理失敗' ? 'bad' : 'warn'}">${r.cls}</span> ${r.score}点・原価${yen(r.cost)}・${r.W}g・${r.day}日目</div></div><div class="row"><button class="btn sm" data-rd="${r.uid}">詳細</button><button class="btn sm" data-rc="${r.uid}">ガイドで作る</button>${S.rest.owned ? `<button class="btn sm" data-rm="${r.uid}">メニューに登録</button>` : ''}</div></div>`).join('')}</div>` : '<p class="muted">まだありません。料理を完成させて「レシピとして保存」すると、食材・分量・切り方・火加減・調味料・盛り付けが記録されます。</p>';
  } else {
    rb.innerHTML = `<p class="muted" style="margin:0">定番料理を作ると図鑑に登録されます。自由に作った料理は、作り方によって「定番」「アレンジ」「創作」に分かれます。</p><div class="grid">${rcpBook(RECIPES).map(r => { const d = S.discovered[r.id], op = typeof recipeOpen !== 'function' || recipeOpen(r.id); return `<div class="card" style="cursor:default"><span class="eyebrow">${r.genre}</span>${dishImgHTML(r.id, 120, !op)}<h3>${op ? esc(r.name) : '？？？'}</h3><span class="k">${op ? (d != null ? '作ったことがあります' : 'まだ作っていません') : 'ヒント：' + r.need.slice(0, 2).map(n => n.i.split('|').map(i => ING[i].name).join('/')).join('＋')}</span><div class="row"><button class="btn sm" data-bk="${r.id}">作り方</button><button class="btn sm" data-bg="${r.id}">ガイドで作る</button></div></div>`; }).join('')}</div>`;
  }
  rb.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => recipeDetail(S.recipes.find(r => r.uid === +b.dataset.rd)));
  rb.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => { S.guide = { type: 'mine', id: +b.dataset.rc }; UI.guideOpen = false; go('kitchen'); });
  rb.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => menuAddModal(S.recipes.find(r => r.uid === +b.dataset.rm)));
  rb.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { S.guide = { type: 'builtin', id: b.dataset.bg }; UI.guideOpen = false; go('kitchen'); });
  rb.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => { const r = RECIPE[b.dataset.bk]; const lk = typeof recipeOpen === 'function' && !recipeOpen(r.id); const m = modal(`<div class="eyebrow">${r.genre}</div><h2>${lk ? '？？？' : esc(r.name)}</h2>${dishImgHTML(r.id, 220) ? `<div>${dishImgHTML(r.id, 220, lk)}<div class="muted" style="font-size:11px">${lk ? `店のレベル Lv${recipeLv(r.id)} でレシピが手に入ると、名前とできあがりの見本が見られます` : '完成見本'}</div></div>` : ""}<p class="muted" style="margin:0">必要：${r.need.map(n => n.i.split('|').map(i => ING[i].name).join('か') + (n.c ? `（${rcutLabel(n.c)}）` : '') + (n.m ? `（${{ pan: '焼く・炒める', boil: '煮る・茹でる', fry: '揚げる', raw: '生', mix: '混ぜる' }[n.m]}）` : '')).join('、')}${r.opt ? `<br>あると良い：${r.opt.map(i => ING[i].name).join('、')}` : ''}</p>${typeof recipeOpen === 'function' && !recipeOpen(r.id) ? `<p class="muted" style="margin:0">🔒 手順は、このレシピが手に入ると見られます（店のレベル Lv${recipeLv(r.id)} で解放）</p>` : `<ol style="line-height:1.8;margin:0;padding-left:20px">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p class="muted" style="margin:0;font-size:12px">手順は目安です。分量や順番、火加減は自由に変えてかまいません。</p>`}<div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`); m.querySelector('[data-x=no]').onclick = closeModal; });
}
const kana = t => String(t || '').toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
// IME-safe search box: never re-render while composing, and keep the same <input> element across re-renders
function bindSearch(q, set, rerender, sel) {
  if (q._bound) return; q._bound = true; let composing = false, t = null;
  const run = () => { clearTimeout(t); t = setTimeout(() => { if (composing) return; set(q.value); const had = document.activeElement === q; const st = q.selectionStart, en = q.selectionEnd; rerender(); const n = document.querySelector(sel); if (n && n !== q) { n.replaceWith(q); } if (had) { q.focus(); try { q.setSelectionRange(st, en); } catch (e) { } } }, 300); };
  q.addEventListener('compositionstart', () => { composing = true; clearTimeout(t); });
  q.addEventListener('compositionend', () => { composing = false; run(); });
  q.addEventListener('input', e => { if (composing || e.isComposing) return; run(); });
}
const YOMI = [['玉ねぎ', 'たまねぎ'], ['長ねぎ', 'ながねぎ'], ['生姜', 'しょうが'], ['大根', 'だいこん'], ['白菜', 'はくさい'], ['小松菜', 'こまつな'], ['人参', 'にんじん'], ['南瓜', 'かぼちゃ'], ['茄子', 'なす'], ['胡瓜', 'きゅうり'], ['小麦粉', 'こむぎこ'], ['強力粉', 'きょうりきこ'], ['薄力粉', 'はくりきこ'], ['片栗粉', 'かたくりこ'], ['砂糖', 'さとう'], ['醤油', 'しょうゆ'], ['味噌', 'みそ'], ['牛乳', 'ぎゅうにゅう'], ['生クリーム', 'なまくりーむ'], ['卵黄', 'らんおう きみ'], ['卵白', 'らんぱく しろみ'], ['卵', 'たまご'], ['豆腐', 'とうふ'], ['大豆', 'だいず'], ['米麹', 'こめこうじ'], ['米', 'こめ'], ['ご飯', 'ごはん'], ['鮭', 'さけ しゃけ'], ['真鯛', 'まだい'], ['鯛', 'たい'], ['鮎', 'あゆ'], ['鰻', 'うなぎ'], ['鴨', 'かも'], ['鹿', 'しか'], ['猪', 'いのしし'], ['羊', 'ひつじ'], ['馬', 'うま'], ['牛', 'ぎゅう うし'], ['豚', 'ぶた'], ['鶏', 'とり にわとり'], ['肉', 'にく'], ['魚', 'さかな'], ['貝', 'かい'], ['海老', 'えび'], ['蟹', 'かに'], ['烏賊', 'いか'], ['蛸', 'たこ'], ['塩', 'しお'], ['酢', 'す'], ['油', 'あぶら'], ['酒', 'さけ'], ['茶', 'ちゃ'], ['紅茶', 'こうちゃ'], ['麺', 'めん'], ['小麦', 'こむぎ'], ['蜂蜜', 'はちみつ'], ['胡椒', 'こしょう'], ['唐辛子', 'とうがらし'], ['大葉', 'おおば'], ['海苔', 'のり'], ['昆布', 'こんぶ'], ['若布', 'わかめ'], ['苺', 'いちご'], ['林檎', 'りんご'], ['焼', 'やき'], ['煮', 'に'], ['揚', 'あげ'], ['汁', 'しる じる'], ['丼', 'どん'], ['寿司', 'すし'], ['刺身', 'さしみ'], ['炒め', 'いため'], ['和牛', 'わぎゅう']];
const yomi = t => { t = String(t || ''); let r = ''; for (const [k, v] of YOMI) if (t.includes(k)) r += ' ' + v; return r; };
const qHit = (q, ...fields) => { q = kana(q.trim()); if (!q) return true; const F = fields.map(f => kana(f + yomi(f))); return q.split(/\s+/).every(w => F.some(f => f.includes(w))); };
function rcpMine(L) { const q = UI.rq || ''; const o = L.filter(r => qHit(q, r.name, r.cls, (r.ings || []).map(i => (ING[i.id] || {}).name || '').join(' '))); const so = UI.rsMine || 'new'; if (so === 'score') o.sort((a, b) => b.score - a.score); else if (so === 'name') o.sort((a, b) => a.name.localeCompare(b.name, 'ja')); else if (so === 'cost') o.sort((a, b) => a.cost - b.cost); return o; }
function rcpBook(L) { const q = UI.rq || ''; const D = S.discovered; const o = L.filter(r => qHit(q, D[r.id] != null ? r.name : '', r.genre, r.need.flatMap(n => n.i.split('|').map(i => (ING[i] || {}).name || '')).join(' '))); const so = UI.rsBook || 'def'; const f = r => D[r.id] != null ? 0 : 1; if (so === 'found') o.sort((a, b) => f(a) - f(b)); else if (so === 'name') o.sort((a, b) => f(a) - f(b) || (f(a) ? 0 : a.name.localeCompare(b.name, 'ja'))); else if (so === 'genre') o.sort((a, b) => a.genre.localeCompare(b.genre, 'ja')); else if (so === 'score') o.sort((a, b) => (D[b.id] ?? -1) - (D[a.id] ?? -1)); return o; }
// マイレシピの絵：完成画面で料理のイラストが出たものはイラスト、ほかは実際の盛り付け
function rcpArtRid(r) {
  if (!r || !r.match || r.cls === '調理失敗') return null;
  if (r.ms != null) return r.ms >= .7 ? r.match : null;
  return r.cls === '創作料理' ? null : r.match;   // 前に保存したレシピ（一致度を覚えていない）
}
function rcpThumb(r) {
  const k = typeof dishArtKey === 'function' ? dishArtKey(rcpArtRid(r)) : null; const u = k && sprURL(k);
  if (u) return `<img class="thumb" src="${u}" alt="" style="object-fit:contain;background:transparent">`;
  return r.img ? `<img class="thumb" src="${r.img}" alt="">` : '<div class="thumb"></div>';
}
function recipeDetail(r) {
  const b = modal(`<div class="row" style="align-items:flex-start;flex-wrap:nowrap">${r.img ? `<figure style="margin:0;flex:0 0 auto;width:160px"><img src="${r.img}" alt="" style="width:160px;border-radius:10px;display:block"><figcaption class="muted" style="font-size:12px;text-align:center;margin-top:4px">実際の盛り付け</figcaption></figure>` : ''}<div><div class="eyebrow">${r.cls}・${r.score}点</div><h2>${esc(r.name)}</h2><p class="muted" style="margin:0">${r.W}g・原価${yen(r.cost)}・調理${r.time}分・フライパン最高${r.panMax}℃・鍋最高${r.potMax}℃</p></div></div>
  <h3>材料</h3><div class="tw"><table class="t"><tbody>${r.ings.map(i => `<tr><td>${esc(ING[i.id] ? ING[i.id].name : i.id)}</td><td class="num">${r1(i.g)}${ING[i.id] && ING[i.id].unit === 'ml' ? 'ml' : 'g'}</td></tr>`).join('')}</tbody></table></div>
  ${Object.keys(r.cuts).length ? `<p style="margin:0">切り方：${Object.entries(r.cuts).map(([k, v]) => `${esc(k)}（${v}）`).join('、')}</p>` : ''}
  ${r.seasonings.length ? `<p style="margin:0">味付け：${r.seasonings.map(s => `${esc(ING[s.id] ? ING[s.id].name : s.id)} ${s.g}g（${ST_NAME[s.st]}${s.st === 'pan' || s.st === 'pot' ? ' ' + s.T + '℃' : ''}）`).join('、')}</p>` : ''}
  <h3>工程</h3><ol style="line-height:1.7;margin:0;padding-left:20px;font-size:13px">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  <div class="row" style="justify-content:flex-end"><button class="btn hot" data-x="del">削除</button><button class="btn" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=del]').onclick = () => { S.recipes.splice(S.recipes.indexOf(r), 1); S.rest.menu = S.rest.menu.filter(m => m.rid !== r.uid); closeModal(); render(); };
}

/* ---------- ingredient dex ---------- */
function renderDex(el) {
  const all = Object.values(ING).filter(I => I.id !== 'water');
  el.innerHTML = `<h2>食材図鑑</h2><p class="muted">買ったり手に入れたりした食材がここに並びます（${Object.keys(S.seen).length}/${all.length}）。グラフは100gあたりの味の特ちょうです。</p><div class="grid">${all.map(I => { const s = S.seen[I.id]; const mx = Math.max(...I.taste, .01); return `<div class="card" style="cursor:default"><div class="row"><div style="width:22px;height:22px;border-radius:6px;background:${s ? I.col : 'var(--panel2)'}"></div><h3>${s ? esc(I.name) : '？？？'}</h3></div><span class="k">${esc(I.cat)}${s ? `・${{ room: '常温', fridge: '冷蔵', freezer: '冷凍' }[I.store]}保存・目安${I.shelf >= 365 ? '長期' : I.shelf + '日'}` : ''}</span>${s ? `<div class="tgraph">${TK.map((t, i) => `<span>${t}</span><div class="tr"><i style="width:${I.taste[i] / mx * 100}%"></i></div>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
}

/* ---------- status ---------- */
function renderStatus(el) {
  el.innerHTML = `<h2>料理人ステータス</h2><div class="grid" style="margin-top:12px">${Object.entries(SKILLS).map(([k, s]) => { const x = S.skills[k]; const l = lvl(x); const nx = XP_T[l] ?? XP_T[XP_T.length - 1]; const pv = XP_T[l - 1]; return `<div class="card" style="cursor:default"><div class="row" style="justify-content:space-between"><h3>${s.name}</h3><b class="num">Lv${l}</b></div><div class="tr" style="height:6px;background:var(--panel2);border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${l >= 10 ? 100 : clamp((x - pv) / (nx - pv), 0, 1) * 100}%;background:var(--accent)"></i></div><span class="k">${Object.entries(s.unlocks).map(([lv, u]) => `<span style="color:${l >= lv ? 'var(--ok)' : 'var(--muted)'}">Lv${lv} ${u}</span>`).join('<br>')}</span></div>`; }).join('')}</div>
  <div class="section"><h3>記録</h3><div class="tw"><table class="t"><tbody><tr><td>作った料理</td><td class="num">${S.dishes}品</td></tr><tr><td>保存レシピ</td><td class="num">${S.recipes.length}</td></tr><tr><td>発見した定番料理</td><td class="num">${Object.keys(S.discovered).length}/${RECIPES.length}</td></tr><tr><td>コンテスト優勝</td><td class="num">${S.wins}回</td></tr><tr><td>レストラン累計売上</td><td class="num">${yen(S.rest.total)}</td></tr></tbody></table></div></div>
  <p class="muted">腕前が上がると、料理を助けてくれる機能が使えるようになります。使わずに、自分の手だけで料理してもかまいません。</p>`;
}

/* ---------- tools ---------- */
function renderTools(el) {
  const buy = (name, price, fn) => { if (S.money < price) return toast('所持金が足りません'); S.money -= price; fn(); toast(`${name}を購入`); save(); renderTop(); renderTools(el); };
  el.innerHTML = `<h2>調理器具・設備</h2>
  <div class="section"><h3>フライパン</h3><div class="list">${Object.entries(PANS).map(([id, p]) => `<div class="item"><div class="grow"><div class="t">${p.name}</div><div class="s">${p.note}・。火加減の伝わり方：${p.resp > .05 ? '速い' : p.resp > .03 ? 'ふつう' : 'ゆっくり'}・熱のたまりやすさ：${p.cap > 2 ? '高い' : p.cap > 1.2 ? 'ふつう' : '低い'}</div></div>${S.tools.pans.includes(id) ? `<button class="btn sm ${S.tools.pan === id ? 'on' : ''}" data-use="${id}">${S.tools.pan === id ? '使用中' : '使う'}</button>` : `<button class="btn sm" data-bp="${id}">${yen(p.price)}で購入</button>`}</div>`).join('')}</div></div>
  <div class="section"><h3>包丁</h3><div class="list">${Object.entries(KNIVES).map(([id, p]) => `<div class="item"><div class="grow"><div class="t">${p.name}</div><div class="s">${p.note}</div></div>${S.tools.knives.includes(id) ? `<button class="btn sm ${S.tools.knife === id ? 'on' : ''}" data-uk="${id}">${S.tools.knife === id ? '使用中' : '使う'}</button>` : `<button class="btn sm" data-bk="${id}">${yen(p.price)}で購入</button>`}</div>`).join('')}<div class="item"><div class="grow"><div class="t">切れ味 ${Math.round(S.tools.sharp)}%</div><div class="s">使うほど切れ味が落ちます。砥石で自分で研ぐか、研ぎ屋さんに頼むとすぐもどります（${yen(1200)}）</div></div><button class="btn sm" id="sharpen" ${S.tools.whetstone ? '' : 'disabled'}>研ぐ</button><button class="btn sm" id="sharpShop">研ぎ屋</button></div></div></div>
  <div class="section"><h3>計測器・設備</h3><div class="list">${Object.entries(GEAR).map(([id, g]) => `<div class="item"><div class="grow"><div class="t">${g.name}</div><div class="s">${g.note}</div></div>${S.tools[id] ? '<span class="pill ok">所有</span>' : `<button class="btn sm" data-bg="${id}">${yen(g.price)}で購入</button>`}</div>`).join('')}</div></div>`;
  el.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { S.tools.pan = b.dataset.use; renderTools(el); });
  el.querySelectorAll('[data-uk]').forEach(b => b.onclick = () => { S.tools.knife = b.dataset.uk; renderTools(el); });
  el.querySelectorAll('[data-bp]').forEach(b => b.onclick = () => buy(PANS[b.dataset.bp].name, PANS[b.dataset.bp].price, () => S.tools.pans.push(b.dataset.bp)));
  el.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => buy(KNIVES[b.dataset.bk].name, KNIVES[b.dataset.bk].price, () => { S.tools.knives.push(b.dataset.bk); S.tools.knife = b.dataset.bk; S.tools.sharp = 100; }));
  el.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => buy(GEAR[b.dataset.bg].name, GEAR[b.dataset.bg].price, () => S.tools[b.dataset.bg] = true));
  $('#sharpen').onclick = () => { S.tools.sharp = Math.min(100, S.tools.sharp + 35); addXP('knife', 4); renderTools(el); };
  $('#sharpShop').onclick = () => buy('研ぎ直し', 1200, () => S.tools.sharp = 100);
}

/* ---------- restaurant ---------- */
function renderRest(el) {
  const R = S.rest;
  if (!R.owned) {
    el.innerHTML = `<h2>レストラン</h2><p class="muted">まだ店舗を持っていません。小さなレストラン（客席4席・コンロ1台）を開業できます。お店を開かずに、料理だけを楽しんでもかまいません。</p><button class="btn pri" id="open">${yen(120000)}で開業する</button>`;
    $('#open').onclick = () => { if (S.money < 120000) return toast('所持金が足りません（料理コンテストの賞金を狙おう）'); S.money -= 120000; R.owned = true; toast('レストランを開業した！'); save(); render(); };
    return;
  }
  const regs = CHARS.filter(c => R.regulars[c.id]);
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">客席${R.seats}席・評判 ${r1(R.rep)}</div><h2>レストラン</h2></div><button class="btn pri" id="svc">${R.open ? '営業を終了する' : '営業を開始してキッチンへ'}</button></div>
  <div class="section"><h3>メニュー</h3><p class="muted" style="margin:0">保存したレシピに値段をつけて、メニューに入れます。お客さんは、メニューから選んだり、「辛くない料理」のようなお願いや、使ってほしい食材を言ったりして注文します。料理の出来と、お客さんの好みに合うかは、別々に見られます。</p>
  <div class="tw"><table class="t"><thead><tr><th>料理</th><th>価格</th><th>原価</th><th>原価率</th><th></th></tr></thead><tbody>${R.menu.map((m, i) => `<tr><td>${esc(m.name)}</td><td class="num">${yen(m.price)}</td><td class="num">${yen(m.cost)}</td><td class="num">${Math.round(m.cost / m.price * 100)}%</td><td><button class="btn sm" data-mp="${i}">価格</button> <button class="btn sm hot" data-md="${i}">外す</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">まだメニューにありません（レシピ図鑑から入れられます）</td></tr>'}</tbody></table></div>
  <div class="row"><button class="btn" id="addMenu">レシピから登録</button></div></div>
  <div class="section"><h3>本日</h3><p style="margin:0">売上 <b class="num">${yen(R.daySales)}</b>・来客 ${R.dayCount}人・累計売上 ${yen(R.total)}</p></div>
  <div class="section"><h3>常連・お客さん</h3><div class="list">${CHARS.map(c => { const g = R.regulars[c.id]; return `<div class="item"><div class="grow"><div class="t">${g ? esc(c.name) : '？？？'} <span class="muted" style="font-weight:400">${g ? esc(c.role) + '・' + c.age + '歳' : ''}</span></div><div class="s">${g ? `来店${g.visits}回・親密度${'♥'.repeat(Math.min(5, Math.max(0, Math.round(g.aff))))}・${g.aff >= 2 ? '好み：' + esc(c.hint) : '好み：？？？（親密度2で判明）'}${g.aff >= 5 ? '・友人を紹介してくれる' : ''}` : 'まだ来店していない'}</div></div></div>`; }).join('')}</div></div>
  <div class="section"><h3>店舗の拡張</h3><div class="item"><div class="grow"><div class="t">客席を2席増やす</div><div class="s">現在${R.seats}席です。大きなお店に移らなくても、ずっと遊べます。</div></div><button class="btn sm" id="seats" ${R.seats >= 12 ? 'disabled' : ''}>${yen(R.seats * 12000)}</button></div></div>`;
  $('#svc').onclick = () => { if (!R.open && !R.menu.length) toast('メニューが空なので、リクエスト注文だけ来ます'); R.open = !R.open; if (R.open) { R.nextSpawn = performance.now() + 5000; go('kitchen'); } else { R.cust = []; toast('営業を終了した'); render(); } };
  $('#addMenu').onclick = () => { if (!S.recipes.length) return toast('保存したレシピがありません'); const b = modal(`<h3>メニューに登録</h3><div class="list">${S.recipes.map(r => `<div class="item"><div class="grow"><div class="t">${esc(r.name)}</div><div class="s">${r.score}点・原価${yen(r.cost)}</div></div><button class="btn sm" data-r="${r.uid}">選ぶ</button></div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`); b.querySelector('[data-x=no]').onclick = closeModal; b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { closeModal(); menuAddModal(S.recipes.find(r => r.uid === +x.dataset.r)); }); };
  el.querySelectorAll('[data-md]').forEach(b => b.onclick = () => { R.menu.splice(+b.dataset.md, 1); render(); });
  el.querySelectorAll('[data-mp]').forEach(b => b.onclick = () => { const m = R.menu[+b.dataset.mp]; priceModal(m.name, m.price, m.cost, p => { m.price = p; render(); }); });
  $('#seats').onclick = () => { const c = R.seats * 12000; if (S.money < c) return toast('所持金が足りません'); S.money -= c; R.seats += 2; toast(`客席が${R.seats}席になった`); save(); render(); };
}
function menuAddModal(r) {
  if (!S.rest.owned) return toast('レストランを持っていません');
  if (S.rest.menu.some(m => m.rid === r.uid)) return toast('すでにメニューにあります');
  priceModal(r.name, Math.max(300, Math.round(r.cost * 3.2 / 50) * 50), r.cost, p => { S.rest.menu.push({ rid: r.uid, name: r.name, price: p, cost: r.cost, match: r.match, sig: r.sig }); toast(`「${r.name}」を${yen(p)}でメニューに登録`); save(); if (UI.screen === 'rest') render(); });
}
function priceModal(name, def, cost, cb) {
  const b = modal(`<h3>${esc(name)}の価格</h3><p class="muted" style="margin:0">原価 ${yen(cost)}。高すぎると満足度が下がります。</p><input type="number" id="pr" min="100" step="50" value="${def}"><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">決定</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => { const p = Math.max(100, Math.round(+b.querySelector('#pr').value || def)); closeModal(); cb(p); };
}
function restTick(now) {
  const R = S.rest; if (!R.open) return;
  for (const c of R.cust.slice()) if (now - c.arrive > c.patience * 1000) { R.cust.splice(R.cust.indexOf(c), 1); R.rep = clamp(R.rep - .08, 0, 5); toast(`${c.name}は待ちきれずに帰ってしまった…`); updateTop(); }
  if (now >= R.nextSpawn && R.cust.length < R.seats) {
    spawnCustomer(now);
    const wk = weekday(); const mul = (wk >= 5 ? 1.3 : 1) * (S.weather === '雨' ? .7 : 1) * (.6 + R.rep * .2);
    R.nextSpawn = now + (38000 + Math.random() * 40000) / mul;
  }
}
function spawnCustomer(now) {
  const R = S.rest; const wk = weekday();
  let ch = null;
  const cands = CHARS.filter(c => c.days.includes(wk) && !R.cust.some(x => x.cid === c.id) && (!c.vip || R.rep >= 2.5));
  if (cands.length && Math.random() < .4) ch = cands[(Math.random() * cands.length) | 0];
  const name = ch ? ch.name : SURN[(Math.random() * SURN.length) | 0] + 'さん';
  let order;
  const r = Math.random();
  if (r > .82 && !(ch && ch.vip)) { const q = (Math.random() * DRINK_REQS.length) | 0; order = { type: 'drink', text: '「' + DRINK_REQS[q].t + '」', q, price: 600 }; }
  else if (R.menu.length && r < .6) { const m = R.menu[(Math.random() * R.menu.length) | 0]; order = { type: 'menu', text: m.name, price: m.price, rid: m.rid, match: m.match, sig: m.sig, name: m.name }; }
  else if (r < .85 || !S.inv.length) { const q = (Math.random() * REQS.length) | 0; order = { type: 'req', text: '「' + REQS[q].t + '」', q, price: ch && ch.vip ? 2400 : 1100 }; }
  else { const ids = [...new Set(S.inv.filter(l => !l.dish && !isSeason(l.id)).map(l => l.id))]; const id = ids[(Math.random() * ids.length) | 0] || 'egg'; order = { type: 'ing', text: `${ING[id].name}を使った料理`, id, price: 1000 }; }
  R.cust.push({ name, cid: ch ? ch.id : null, vip: !!(ch && ch.vip), pref: ch ? ch.pref : randPref(), arrive: now, patience: ch && ch.id === 'hana' ? 360 : ch && ch.vip ? 220 : 260, order });
  sfx('ding'); toast(`いらっしゃいませ！ ${name}：${order.text}`); updateTop();
}
function randPref() { const p = {}; const r = Math.random(); if (r < .25) p.spicy = .7; else if (r < .45) p.spicy = -.7; if (Math.random() < .3) p.salty = -.3; if (Math.random() < .3) p.rich = .4; if (Math.random() < .2) p.sweet = .4; return p; }
function serveTo(c, ev) {
  const R = S.rest;
  let fit = 1; const o = c.order;
  if (o.type === 'menu') { const r = S.recipes.find(x => x.uid === o.rid); const sig = Object.keys(ev.ingG).filter(k => !isSeason(k) && k !== 'water').sort(); const jac = r ? sig.filter(x => r.sig.includes(x)).length / new Set([...sig, ...r.sig]).size : 0; fit = (o.match && ev.match === o.match && ev.cls !== '創作料理') || ev.name === o.name || jac >= .6 ? 1 : jac >= .35 ? .5 : .15; }
  else if (o.type === 'req') fit = REQS[o.q].f(ev) ? 1 : .15;
  else if (o.type === 'drink') fit = ev.drink && DRINK_REQS[o.q].f(ev) ? 1 : ev.drink ? .35 : .05;
  else fit = (ev.ingG[o.id] || 0) >= 20 ? 1 : .1;
  if (ev.drink && o.type !== 'drink' && o.type !== 'menu') fit = .05;
  const p = c.pref || {}; let pf = .65;
  if (p.spicy) pf += p.spicy > 0 ? (ev.c[5] > .25 ? .3 : -.1) : (ev.c[5] > .2 ? -.5 : .15);
  if (p.salty) pf += p.salty < 0 ? (ev.c[1] > 1.15 ? -.25 : .1) : 0;
  if (p.rich) pf += p.rich > 0 ? (ev.c[6] > 1 ? .2 : -.05) : (ev.c[6] > 1.4 ? -.25 : .1);
  if (p.sweet) pf += ev.c[0] > .6 ? .15 : 0;
  if (p.veg) pf += ev.vegG > 100 ? .2 : -.1;
  if (p.soft) pf += ev.sub.texture > 15 ? .1 : -.1;
  const portion = p.portion || 300; if (ev.W < portion * .5) pf -= .2; else if (ev.W > portion * .8) pf += .05;
  pf = clamp(pf, 0, 1);
  const expectHot = !(ev.f.meth && Object.values(ev.f.meth).every(s => s.has('raw') && s.size === 1));
  const tf = !expectHot ? 1 : ev.temp >= 55 ? 1 : ev.temp >= 42 ? .6 : .25;
  const wf = clamp(1 - (performance.now() - c.arrive) / (c.patience * 1000) * .7, 0, 1);
  let sat = .55 * ev.total / 100 + .2 * fit + .12 * pf + .08 * tf + .05 * wf;
  sat -= Math.max(0, 40 + R.rep * 9 - ev.total) / 100 * .6;   // 評判が上がるほど期待も上がる（評判0で40点、5で85点を期待）
  if (c.vip) sat = clamp(ev.total / 100 * 1.05 - .1 + .2 * fit - (1 - tf) * .2, 0, 1);
  sat = clamp(sat, 0, 1);
  const pay = Math.round(o.price * (.7 + .6 * sat) / 10) * 10;
  S.money += pay; R.daySales += pay; R.total += pay; R.dayCount++;
  R.rep = clamp(R.rep + (sat - .62) * (c.vip ? 1.4 : .3), 0, 5);
  R.cust.splice(R.cust.indexOf(c), 1);
  if (c.cid) { const g = R.regulars[c.cid] = R.regulars[c.cid] || { aff: 0, visits: 0, hist: [] }; g.visits++; g.aff = clamp(g.aff + (sat > .72 ? 1 : sat < .45 ? -.6 : .3), -3, 8); g.hist.push({ day: S.day, dish: ev.name, sat: Math.round(sat * 100) }); if (g.aff >= 5 && !g.ref) { g.ref = 1; R.rep = clamp(R.rep + .3, 0, 5); toast(`${c.name}が友人に店を紹介してくれた！（評判アップ）`, 4000); } }
  const words = sat > .85 ? 'すごくおいしい！また来ます！' : sat > .7 ? 'おいしかった、ごちそうさま' : sat > .5 ? 'まあまあかな' : sat > .3 ? '注文と違う気がする…' : '残念…';
  const why = fit < .5 ? '（注文に合っていない）' : pf < .45 ? '（好みに合わない）' : tf < .7 ? '（冷めていた）' : '';
  const b = modal(`<div class="eyebrow">提供</div><h2>${esc(c.name)}「${words}」</h2><p class="muted" style="margin:0">${esc(why)}</p><div class="score"><span>料理の完成度</span><div class="tr"><i style="width:${ev.total}%"></i></div><span class="num">${ev.total}</span><span>注文に合っているか</span><div class="tr"><i style="width:${fit * 100}%"></i></div><span class="num">${Math.round(fit * 100)}</span><span>好み</span><div class="tr"><i style="width:${pf * 100}%"></i></div><span class="num">${Math.round(pf * 100)}</span><span>温度</span><div class="tr"><i style="width:${tf * 100}%"></i></div><span class="num">${Math.round(ev.temp)}℃</span><span>満足度</span><div class="tr"><i style="width:${sat * 100}%;background:var(--ok)"></i></div><span class="num">${Math.round(sat * 100)}</span></div><p style="margin:0">お会計 <b class="num">${yen(pay)}</b>${pay > o.price ? '（チップ込み）' : ''}</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">OK</button></div>`);
  b.querySelector('[data-x=ok]').onclick = closeModal;
  renderTop(); save();
}

/* ---------- contest ---------- */
function renderContest(el) {
  el.innerHTML = `<h2>料理コンテスト</h2><p class="muted">出るかどうかは自由です。エントリーしたらキッチンで料理を作り、完成したら「出品する」で審査を受けます。大会によって、重く見られる点がちがいます。</p>
  ${S.contest ? `<div class="item" style="border-color:#6f5222"><div class="grow"><div class="t">出場中：${esc(CONTESTS.find(c => c.id === S.contest).name)}</div><div class="s">キッチンで料理を完成させて出品してください</div></div><button class="btn pri" id="toK">キッチンへ</button><button class="btn" id="quit">棄権</button></div>` : ''}
  <div class="section"><div class="grid">${CONTESTS.map(c => { const ok = !c.need || S.dishes >= c.need; return `<div class="card" style="cursor:default"><h3>${c.name}</h3><span class="k">${c.desc}${c.reqText ? '・条件：' + c.reqText : ''}${c.qual ? '・食材の品質も見られます' : ''}</span><span class="k">参加費 ${yen(c.fee)}・優勝 ${yen(c.prize[0])}</span><span class="k">配点：${Object.entries(c.w).map(([k, v]) => `${{ taste: '味', texture: '食感', aroma: '香り', look: '見た目', tech: '技術', creat: '独創性' }[k]}×${v}`).join(' ')}</span><button class="btn sm ${ok ? 'pri' : ''}" data-ct="${c.id}" ${ok && !S.contest ? '' : 'disabled'}>${ok ? 'エントリー' : `料理${c.need}品作ると出られます`}</button></div>`; }).join('')}</div></div>
  <div class="section"><h3>審査員</h3><div class="list">${JUDGES.map(j => `<div class="item"><div class="grow"><div class="t">${j.name}</div><div class="s">${j.note}</div></div></div>`).join('')}</div></div>`;
  el.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { const c = CONTESTS.find(x => x.id === b.dataset.ct); if (S.money < c.fee) return toast('参加費が足りません'); S.money -= c.fee; S.contest = c.id; toast(`${c.name}にエントリー！`); go(c.drink ? 'cafe' : 'kitchen'); });
  const tk = $('#toK'); if (tk) tk.onclick = () => go(S.contest === 'drink' ? 'cafe' : 'kitchen');
  const q = $('#quit'); if (q) q.onclick = () => { S.contest = null; render(); };
}
function contestJudge(ev) {
  const c = CONTESTS.find(x => x.id === S.contest); S.contest = null;
  const max = { taste: 30, texture: 20, aroma: 15, look: 15, tech: 15, creat: 5 };
  const req = c.req ? c.req(ev) : true;
  const scores = JUDGES.map(j => {
    let num = 0, den = 0;
    for (const k in max) { const w = c.w[k] * (j.bias[k] || 1); num += ev.sub[k] * w; den += max[k] * w; }
    let s = num / den * 100;
    if (c.qual) s = s * .85 + (ev.avgQ / 5) * 15;
    s += (Math.random() - .5) * 6; if (!req) s *= .6;
    return { j, s: Math.round(clamp(s, 0, 100)) };
  });
  const avg = Math.round(scores.reduce((a, x) => a + x.s, 0) / scores.length);
  const base = { home: 63, creative: 65, egg: 65, luxury: 76 }[c.id] ?? 67;   // ほかの大会は 62（値がないと必ず1位になっていた）
  const rivals = Array.from({ length: 7 }, () => Math.round(clamp(base + (Math.random() - .5) * 26, 20, 96)));
  const rank = 1 + rivals.filter(x => x > avg).length;
  const prize = c.prize[rank - 1] || 0;
  S.money += prize; if (rank === 1) S.wins++;
  if (S.rest.owned && rank <= 3) S.rest.rep = clamp(S.rest.rep + (4 - rank) * .2, 0, 5);
  const b = modal(`<div class="eyebrow">${esc(c.name)}</div><h2>${rank}位${rank === 1 ? ' 優勝！' : ''}</h2><p class="muted" style="margin:0">出品：${esc(ev.name)}（${ev.cls}）${req ? '' : '・<span style="color:var(--hot)">出場条件を満たしていない（減点）</span>'}</p><div class="list">${scores.map(x => `<div class="item"><div class="grow"><div class="t">${x.j.name}</div><div class="s">${x.j.note}</div></div><b class="num big" style="font-size:26px">${x.s}</b></div>`).join('')}</div><p style="margin:0">平均 <b class="num">${avg}</b>点・出場者8名${prize ? `・賞金 <b class="num">${yen(prize)}</b>` : ''}</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">OK</button></div>`);
  b.querySelector('[data-x=ok]').onclick = closeModal;
  renderTop(); save(); updateKitchen();
}

/* ---------- staff ---------- */
function makeApplicant(kind) {
  const R = Math.random; const base = kind === 'scout' ? 5 : kind === 'school' ? 1 : 2;
  const sk = {}; for (const k of ['knife', 'heat', 'taste', 'plate']) sk[k] = clamp(base + Math.floor(R() * 3) - (kind === 'school' ? 0 : 1), 1, 10);
  const tot = Object.values(sk).reduce((a, b) => a + b, 0);
  return { id: nid(), name: STAFF_NAMES[(R() * STAFF_NAMES.length) | 0], age: 18 + ((R() * 30) | 0), sk, xp: { knife: 0, heat: 0, taste: 0, plate: 0 }, growth: kind === 'school' ? 1.8 : .9 + R() * .6, trait: STAFF_TRAITS[(R() * STAFF_TRAITS.length) | 0], wage: Math.round((2500 + tot * 450) / 100) * 100, fatigue: 0, sat: 70, hope: ['昼に働きたい', '週5日働きたい', '和食を学びたい', '調理全般を経験したい'][(R() * 4) | 0], kind };
}
function refreshApplicants() { S.applicants = [makeApplicant('ad')]; if (Math.random() < .5) S.applicants.push(makeApplicant('ad')); }
function renderStaff(el) {
  el.innerHTML = `<h2>スタッフ</h2><p class="muted">雇ったスタッフに、下ごしらえ・洗い物・味見をまかせられます（キッチンの「道具」タブ）。仕事をするほど上手になります。お給料は一日の終わりに払います。</p>
  <div class="section"><h3>在籍スタッフ</h3><div class="list">${S.staff.map(s => `<div class="card" style="cursor:default;padding:0;gap:0">${staffRow(s, true)}<div style="padding:0 12px 10px">${staffExtras(s)}</div></div>`).join('') || '<div class="muted">まだいません</div>'}</div></div>
  <div class="section"><div class="row" style="justify-content:space-between"><h3>応募者</h3><div class="row"><button class="btn sm" data-rc="ad">求人広告 ${yen(3000)}</button><button class="btn sm" data-rc="school">料理学校に依頼 ${yen(0)}</button><button class="btn sm" data-rc="scout">スカウト ${yen(15000)}</button></div></div><div class="list">${S.applicants.map(s => staffRow(s, false)).join('') || '<div class="muted">応募者なし</div>'}</div></div>`;
  el.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => { const k = b.dataset.rc; const cost = { ad: 3000, school: 0, scout: 15000 }[k]; if (k === 'school' && S.schoolDay === S.day) return toast('料理学校への依頼は1日1回'); if (S.money < cost) return toast('所持金が足りません'); S.money -= cost; if (k === 'school') S.schoolDay = S.day; const n = k === 'ad' ? 3 : 1; for (let i = 0; i < n; i++) S.applicants.push(makeApplicant(k)); renderTop(); renderStaff(el); });
  el.querySelectorAll('[data-hire]').forEach(b => b.onclick = () => { const a = S.applicants.find(x => x.id === +b.dataset.hire); S.applicants.splice(S.applicants.indexOf(a), 1); S.staff.push(a); toast(`${a.name}を採用した（時給${yen(hrInit(a).pay.rate)}）`); renderStaff(el); });
  el.querySelectorAll('[data-test]').forEach(b => b.onclick = () => { const a = S.applicants.find(x => x.id === +b.dataset.test); const sc = Math.round(clamp(30 + (a.sk.knife + a.sk.heat + a.sk.taste + a.sk.plate) * 1.6 + (Math.random() - .5) * 14, 5, 98)); const tm = Math.round(30 - (a.sk.knife + a.sk.heat) + Math.random() * 6); const m = modal(`<h3>${esc(a.name)}の実技試験</h3><p style="margin:0">課題：野菜炒め</p><p style="margin:0">完成度 <b class="num">${sc}</b>点・調理時間 ${tm}分</p><p class="muted" style="margin:0">${sc > 70 ? '手際がよく、味付けも安定している。' : sc > 50 ? '基本はできているが、火加減にムラがある。' : '包丁さばきがまだぎこちない。伸びしろはありそう。'}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`); m.querySelector('[data-x=no]').onclick = closeModal; });
  bindStaffExtras(el);
  el.querySelectorAll('[data-fire]').forEach(b => b.onclick = () => { const s = S.staff.find(x => x.id === +b.dataset.fire); confirmBox(`${s.name}との契約を終了しますか？`, '終了', () => { S.staff.splice(S.staff.indexOf(s), 1); renderStaff(el); }); });
}
function staffRow(s, hired) {
  return `<div class="item"><div class="grow"><div class="t">${esc(s.name)} <span class="muted" style="font-weight:400">${s.age}歳・${esc(s.trait)}${s.kind === 'school' ? '・料理学校卒（成長◎）' : s.kind === 'scout' ? '・スカウト' : ''}</span></div><div class="s">包丁${s.sk.knife} 火加減${s.sk.heat} 味覚${s.sk.taste} 盛り付け${s.sk.plate}・日給${yen(s.wage)}${hired ? `・疲労${Math.round(s.fatigue)}・満足${Math.round(s.sat)}` : '・' + esc(s.hope)}</div></div>${hired ? `<button class="btn sm hot" data-fire="${s.id}">契約終了</button>` : `<button class="btn sm" data-test="${s.id}">実技試験</button><button class="btn sm pri" data-hire="${s.id}">採用</button>`}</div>`;
}

/* ---------- main loop ---------- */
let lastFrame = performance.now(), uiAcc = 0, saveAcc = 0;
function frame(now) {
  const dtr = Math.min(.1, (now - lastFrame) / 1000); lastFrame = now;
  if (S && UI.screen === 'kitchen' && cv) {
    if (!UI.paused) {
      const g = dtr * UI.speed; const n = Math.max(1, Math.ceil(g / .25));
      for (let i = 0; i < n; i++) simulate(g / n);
      if (UI.holding) { const h = UI.holding; const el = (now - h.t0) / 1000; const rate = (ING[h.id].tsp || 5) * (.6 + el * 1.4); h.g += rate * dtr; h.el.textContent = S.tools.scale ? `${r1(h.g)}g` : '注いでいる…'; if (typeof holdBubble === 'function') holdBubble(h); }
      if (UI.timer && K().t >= UI.timer) { UI.timer = null; sfx('ding'); toast('⏰ タイマーが鳴った！', 4000); }
    }
    const P = K().pan; if (P.shake > 0) P.shake = Math.max(0, P.shake - dtr * 3);
    UI.stirFx = Math.max(0, UI.stirFx - dtr * 2);
    ctx.clearRect(0, 0, CW, CH);
    const st = UI.station;
    if (st === 'board') drawBoard(ctx); else if (st === 'bowl') drawBowl(ctx); else if (st === 'pan') drawPan(ctx, now / 1000); else if (st === 'pot') drawPot(ctx, now / 1000); else if (st === 'oven') drawOven(ctx, now / 1000); else if (st === 'sushi') drawSushiStation(ctx, now / 1000); else drawPlate(ctx);
    drawParticles(ctx, dtr); drawTrash(ctx);
    if (UI.paused) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, CW, CH); ctx.fillStyle = '#fff'; ctx.font = '600 16px ' + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'center'; ctx.fillText('一時停止中', CW / 2, CH / 2); ctx.textAlign = 'start'; }
    restTick(now);
    uiAcc += dtr; if (uiAcc > .35) { uiAcc = 0; updateTabs(); refreshHud(); refreshSel(); if (S.rest.open) refreshTickets(); if (lvl(S.skills.heat) >= 4) burnWarn(); }
    saveAcc += dtr; if (saveAcc > 20) { saveAcc = 0; save(); }
  } else if (S && UI.screen === 'cafe') cafeTick(dtr);
  else if (S && UI.screen === 'fish') fishTick(dtr);
  else if (S && UI.screen === 'forage' && Math.random() < .1) { const c = $('#fgCv'); if (c) drawForage(c); }
  else if (UI.screen === 'title') { const h = $('#hero'); if (h) drawHero(h, now / 1000); }
  if (S && UI.screen !== 'kitchen' && S.rest.open) restTick(now);
  if (S && S.rest.open) staffCookTick(now);
  audioTick();
  requestAnimationFrame(frame);
}
function burnWarn() { for (const st of ['pan', 'pot']) for (const p of K()[st].pieces) if (Math.max(p.brB, p.brT) > .95 && Math.max(p.brB, p.brT) < 1.05) toastOnce('bw' + p.id, `⚠ ${ST_NAME[st]}の${pieceName(p)}が焦げそう！`); }

/* ---------- boot ---------- */
function start(data) {
  if (data && data.S) { S = migrate(data.S); registerCustom(); UI.screen = data.screen || 'hub'; if (data.station) UI.station = data.station; }
  else { const s = loadSave(); if (s) { S = migrate(s); registerCustom(); S.rest.open = false; S.rest.cust = []; } UI.screen = 'title'; }
  render();
  requestAnimationFrame(frame);
}
window.addEventListener('beforeunload', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.claude?.hot?.snapshot?.(() => ({ S, screen: UI.screen, station: UI.station }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
