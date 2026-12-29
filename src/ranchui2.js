/* =========================================================
   COOKING LIFE — 牧場画面 v2（モックアップ準拠）
   ========================================================= */
const RN2_W = 822, RN2_H = 398, RN2_OX = 14, RN2_OY = 290;
const RN2_BARN = { cowshed: [20, 345, 285, 522, 182, 445], pigsty: [285, 372, 465, 522, 390, 462], henhouse: [465, 372, 650, 522, 562, 462], sheepfold: [650, 355, 836, 522, 738, 458] };
const RN2_PORT = { holstein: 'p_holstein', jersey: 'p_holstein', kuroge: 'p_wagyu', angus: 'p_wagyu', akaushi: 'p_wagyu' };
const RN2_HOUSE_IC = { cowshed: 'i_cow', pigsty: 'i_pig' };
renderRanch = function (el) {
  const R = ranchState(); const A = R.animals; const I = RN2_IMG;
  const milk = A.reduce((a, x) => a + (x.milkPend || 0), 0), egg = A.reduce((a, x) => a + (x.eggPend || 0), 0);
  const eq = ['autowater', 'autofeeder', 'milker', 'eggbelt', 'hygiene', 'feedstore', 'vetroom', 'beehive'].filter(k => R.fac[k]).map(k => RFAC[k].name.replace(/（.*）/, ''));
  const box = (b) => pctBox(b, RN2_W, RN2_H, RN2_OX, RN2_OY);
  UI.rnOpen = UI.rnOpen || {};
  const firstOwned = Object.keys(RFAC).find(h => RFAC[h].cap && R.fac[h]); if (firstOwned && UI.rnOpen[firstOwned] == null && !Object.keys(UI.rnOpen).length) UI.rnOpen[firstOwned] = true;
  el.innerHTML = `<div class="r2-wrap">
  <div class="r2-head" style="background-image:url('${I.head}')"><span class="r2-lv">牧場 Lv.${specLv('ranch')}・${season()}・${S.weather}</span></div>
  <div class="r2-top"><button class="r2-b" data-r2="feed"><img src="${I.i_cart}" alt="">飼料を買う</button><button class="r2-b" data-r2="fac"><img src="${I.i_tools}" alt="">設備</button><button class="r2-b gold" data-r2="shop"><img src="${I.i_cow}" alt="">動物を買う</button></div>
  <div class="r2-frame"><div class="r2-scene" style="background-image:url('${I.scene}')">
    <button class="r2-chip" style="${box([40, 298, 255, 342])}" data-r2="fac">💧 ${eq.length ? esc(eq.slice(0, 2).join('・')) + (eq.length > 2 ? ` 他${eq.length - 2}` : '') : '設備なし（タップで導入）'}</button>
    <button class="r2-chip" style="${box([55, 528, 190, 570])}" data-r2="${R.fac.pasture ? 'graze' : 'fac'}">🌱 放牧場${R.fac.pasture ? (A.some(a => a.grazeDay === S.day) ? '（放牧中）' : '') : '（未）'}</button>
    ${Object.entries(RN2_BARN).map(([h, b]) => { const F = R.fac[h]; return `<button class="r2-barn ${F ? '' : 'off'}" style="${box(b.slice(0, 4))}" data-r2="${F ? 'open:' + h : 'build:' + h}">${F ? '' : `<span>未建設<br>${yen(RFAC[h].price)}</span>`}</button>${F ? `<span class="r2-cnt" style="left:${(b[4] - RN2_OX) / RN2_W * 100}%;top:${(b[5] - RN2_OY) / RN2_H * 100}%">${houseCount(h)}/${houseCap(h)}${A.some(a => RSP[a.sp].house === h && (a.fedDay !== S.day || a.sick)) ? ' ❗' : ''}</span>` : ''}`; }).join('')}
  </div></div>
  <div class="r2-care"><img src="${I.i_laurL}" alt=""><button class="r2-b gold big" data-r2="care"><img src="${I.i_hand}" alt="">まとめて世話（餌・水・掃除）</button><img src="${I.i_laurR}" alt=""></div>
  <div class="r2-row3"><button class="r2-b green" data-r2="graze" ${R.fac.pasture ? '' : 'disabled'}><img src="${I.i_grass}" alt="">放牧に出す</button><button class="r2-b" data-r2="milk" ${milk ? '' : 'disabled'}><img src="${I.i_can}" alt="">搾乳${milk ? `<small>${r1(milk / 1000)}L</small>` : ''}</button><button class="r2-b" data-r2="egg" ${egg ? '' : 'disabled'}><img src="${I.i_egg}" alt="">集卵${egg ? `<small>${egg}個</small>` : ''}</button></div>
  <div class="r2-dairy"><button class="r2-b" data-r2="dairy"><img src="${I.i_cheese}" alt="">乳製品をつくる</button><img class="r2-dimg" src="${I.i_dairy}" alt=""></div>
  <div class="r2-sub"><button class="r2-b sm" data-r2="pet">🤲 なでる</button><button class="r2-b sm" data-r2="breed">💕 繁殖</button><button class="r2-b sm" data-r2="book">📖 個体図鑑</button>${R.fac.beehive ? `<button class="r2-b sm" data-r2="honey" ${(R.honey || 0) >= 1 ? '' : 'disabled'}>🍯 採蜜 ${Math.round(R.honey || 0)}g</button>` : ''}<button class="r2-b sm" data-r2="omakase">🤝 おまかせ（1時間）</button></div>
  <div class="r2-stock"><p>飼料在庫：${Object.entries(R.feed).filter(([, v]) => v > .05).map(([k, v]) => `${esc(FEEDS[k].name)} ${r1(v)}kg`).join('・') || 'なし'}（${r1(feedStockTotal(R.feed))}/${feedCap()}kg）<br>餌・水は毎日。1日を終えると成長・生産が進みます。</p><img src="${I.i_wheat}" alt=""></div>
  ${Object.keys(RFAC).filter(h => RFAC[h].cap).map(h => r2House(h)).join('')}
  ${staffPanel('ranch')}${prodHistHTML(['milk', 'egg', 'meat', 'death'])}</div>`;
  el.querySelectorAll('[data-r2]').forEach(b => b.onclick = e => { e.stopPropagation(); r2Act(b.dataset.r2); });
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = e => { e.stopPropagation(); ranchAct(b.dataset.r, b.dataset.id); });
  el.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
};
function r2House(h) {
  const R = ranchState(); const F = R.fac[h]; const I = RN2_IMG; const D0 = RFAC[h];
  const ic = RN2_HOUSE_IC[h] ? `<img class="r2-hic" src="${I[RN2_HOUSE_IC[h]]}" alt="">` : `<span class="r2-hem">${{ henhouse: '🐓', sheepfold: '🐑' }[h]}</span>`;
  const name = D0.name.replace(/（.*）/, '');
  if (!F) return `<div class="r2-house"><div class="r2-hrow">${ic}<b>${name}</b><small>未建設</small><button class="r2-b sm" data-r="build" data-id="${h}">建てる ${yen(D0.price)}</button></div></div>`;
  const L = R.animals.filter(a => RSP[a.sp].house === h); const open = !!UI.rnOpen[h];
  return `<div class="r2-house ${open ? 'open' : ''}"><div class="r2-hrow" data-r2="tog:${h}">${ic}<b>${name}</b><small>Lv${F.lv} ${L.length}/${houseCap(h)}・汚れ${Math.round(F.dirt || 0)}%</small>${open ? `<button class="r2-b sm" data-r="clean" data-id="${h}" ${F.clean === S.day ? 'disabled' : ''}><img src="${I.i_broom}" alt="">掃除</button><button class="r2-b sm" data-r="upgrade" data-id="${h}"><img src="${I.i_hammer}" alt="">増築 ${yen(D0.up * F.lv)}</button>` : ''}<i class="r2-car">${open ? '▲' : '▼'}</i></div>
  ${open ? `<div class="r2-list">${L.map(r2Animal).join('') || '<p class="muted" style="margin:8px">動物がいません（「動物を買う」から）</p>'}</div>` : ''}</div>`;
}
function r2Animal(a) {
  const I = RN2_IMG; const T = RSP[a.sp], B = T.breeds[a.breed]; const st = stageOf(a); const R = ranchState();
  const port = RN2_PORT[a.breed] ? `<img src="${I[RN2_PORT[a.breed]]}" alt="">` : `<span>${T.em}</span>`;
  const tags = [a.fedDay !== S.day ? '<i class="t warn">空腹</i>' : '', a.waterDay !== S.day && !R.fac.autowater ? '<i class="t warn">水</i>' : '', a.grazeDay === S.day ? '<i class="t ok">放牧中</i>' : '', a.sick ? `<i class="t bad">${esc(a.sick.name)}</i>` : '', a.preg ? `<i class="t ok">妊娠${a.preg.due - S.day}日</i>` : ''].join('');
  return `<div class="r2-an" data-r="detail" data-id="${a.id}"><div class="r2-port">${port}</div><div class="r2-info"><div class="r2-nm"><b>${esc(animalName(a))}</b> ${a.sex}・${STAGE_N[st]}・${a.age}日目</div>
  <div class="r2-l">⚖️ ${wFmt(a.w)} ${tags}</div><div class="r2-l">💛 健康 ${bar(a.health, 100, hCol(a.health))}${Math.round(a.health)} <span>😐 ストレス ${bar(a.stress, 100, '#f0a0b0')}</span></div><div class="r2-l">🏋 体重 ${bar(a.w, B.maxW, '#f2c063')}${Math.round(a.w / B.maxW * 100)}%</div></div>
  <div class="r2-rb"><button data-r="feed" data-id="${a.id}" ${a.fedDay === S.day ? 'disabled' : ''}><img src="${I.i_bowl}" alt="">餌</button><button data-r="water" data-id="${a.id}" ${a.waterDay === S.day || R.fac.autowater ? 'disabled' : ''}><img src="${I.i_drop}" alt="">水</button></div></div>`;
}
function r2Act(k) {
  const [a, arg] = k.split(':'); const R = ranchState();
  if (a === 'tog') { UI.rnOpen[arg] = !UI.rnOpen[arg]; return render(); }
  if (a === 'open') { UI.rnOpen[arg] = true; render(); setTimeout(() => { const n = [...document.querySelectorAll('.r2-house')].find(x => x.querySelector(`[data-r2="tog:${arg}"]`)); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); return; }
  if (a === 'build') return ranchAct('build', arg);
  const map = { feed: 'feed', fac: 'auto', shop: 'shop', graze: 'graze', milk: 'bub:milk', egg: 'bub:egg', dairy: 'dairy', pet: 'pet', breed: 'breed', book: 'book', honey: 'bub:honey', omakase: 'omakase' };
  if (a === 'care') return ranchAct('careall');
  return rnAct(map[a] || a);
}
/* 牧場：スクロール位置の保持・個体ごとの搾乳／集卵／食肉加工 */
let _scrScreen = null;
const _renderSC = render;
render = function () {
  const sc = document.querySelector('#main .scroll') || document.querySelector('#hub');
  const keep = sc && _scrScreen === UI.screen ? sc.scrollTop : null;
  const r = _renderSC.apply(this, arguments); _scrScreen = UI.screen;
  if (keep != null) { const n = document.querySelector('#main .scroll') || document.querySelector('#hub'); if (n) { const inner = n.firstElementChild; if (inner) inner.style.minHeight = (keep + n.clientHeight) + 'px'; n.scrollTop = keep; const fix = () => { if (n.isConnected && Math.abs(n.scrollTop - keep) > 2 && n.scrollTop < keep) n.scrollTop = keep; }; requestAnimationFrame(fix); setTimeout(fix, 120); setTimeout(() => { fix(); if (inner) inner.style.minHeight = ''; }, 400); } }
  return r;
};
function milkWhy(a) { const T = RSP[a.sp], B = T.breeds[a.breed]; if (!T.milk || !B.milk || a.sex !== '♀') return null; const st = stageOf(a); if (st < 3) return `搾乳は生産期から（あと${T.stages[3] - a.age}日）`; if (!(a.milkPend > 0)) return '今日の乳はもう搾りました（1日を終えると、またたまります）'; return ''; }
function eggWhy(a) { const T = RSP[a.sp]; if (!T.egg || a.sex !== '♀') return null; if (stageOf(a) < 2) return `産卵は成熟期から（あと${T.stages[2] - a.age}日）`; if (!(a.eggPend > 0)) return 'まだ卵を産んでいない（1日を終えると産む）'; return ''; }
function meatWhy(a) { const T = RSP[a.sp]; if (T.quail) return null; if (stageOf(a) < (T.meatStage || 2)) return `食肉加工は成熟期から（あと${T.stages[T.meatStage || 2] - a.age}日）`; return ''; }
function onlyOne(a, fn) { const R = ranchState(); const keep = R.animals.map(x => [x, x.milkPend, x.eggPend]); for (const [x] of keep) if (x !== a) { x.milkPend = 0; x.eggPend = 0; } fn(); for (const [x, m, e] of keep) if (x !== a) { x.milkPend = m; x.eggPend = e; } }
const _r2AnimalFX = r2Animal;
r2Animal = function (a) {
  let h = _r2AnimalFX(a); const mw = milkWhy(a), ew = eggWhy(a), tw = meatWhy(a);
  const b = (k, ic, n, why) => why === null ? '' : `<button class="r2-pa ${why ? 'off' : ''}" data-pa="${k}:${a.id}" title="${esc(why)}">${ic} ${n}${k === 'milk' && !why ? ` ${r1(a.milkPend / 1000)}L` : k === 'egg' && !why ? ` ${a.eggPend}個` : ''}</button>`;
  const acts = b('milk', '🥛', '搾乳', mw) + b('egg', '🥚', '卵をとる', ew) + b('meat', '🥩', '肉にする', tw);
  if (acts) h = h.replace(/<\/div>$/, `<div class="r2-pacts">${acts}</div></div>`);
  return h;
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pa]'); if (!t) return; e.stopPropagation(); e.preventDefault();
  const [k, id] = t.dataset.pa.split(':'); const a = ranchState().animals.find(x => x.id === +id); if (!a) return;
  if (k === 'milk') { const w = milkWhy(a); if (w) return toast(w); onlyOne(a, () => collectMilk(false)); }
  else if (k === 'egg') { const w = eggWhy(a); if (w) return toast(w); onlyOne(a, () => collectEggs(false)); }
  else if (k === 'meat') { const w = meatWhy(a); if (w) return toast(w); return meatAnimal(a); }
  save(); renderTop(); render();
}, true);
// top buttons: explain instead of being greyed out
const _r2ActFX = r2Act;
r2Act = function (k) {
  const A = ranchState().animals;
  if (k === 'milk' && !A.some(a => a.milkPend > 0)) { const c = A.map(milkWhy).filter(x => x); return toast(c[0] || '搾乳できる動物（乳牛・羊・ヤギのメス）がいません。「動物を買う」で成獣のメスを買うとすぐ搾れます', 4000); }
  if (k === 'egg' && !A.some(a => a.eggPend > 0)) { const c = A.map(eggWhy).filter(x => x); return toast(c[0] || '卵を産む鶏・うずらのメスがいません', 4000); }
  if (k === 'meat') return meatModal();
  return _r2ActFX(k);
};
const _renderRanchFX = renderRanch;
renderRanch = function (el) {
  _renderRanchFX(el);
  el.querySelectorAll('[data-r2=milk],[data-r2=egg]').forEach(b => b.disabled = false);
  const row = el.querySelector('.r2-row3'); if (row && !el.querySelector('[data-r2=meat]')) row.insertAdjacentHTML('afterend', `<div class="r2-row3" style="grid-template-columns:1fr;margin-top:8px"><button class="r2-b" data-r2="meat">🥩 家畜を食肉加工する（肉をとる）</button></div>`);
  const m = el.querySelector('[data-r2=meat]'); if (m) m.onclick = e => { e.stopPropagation(); r2Act('meat'); };
};
/* hub artwork from the user-provided mockup */
