/* =========================================================
   COOKING LIFE — スイーツの続き
   ① カフェのショーケース：完成したスイーツを並べると、レストランのお客さんが一緒に買っていく
   ② 今日の依頼・実績にスイーツを足す
   ③ 製菓大会を「洋菓子大会」と「和菓子大会」に分け、デザート台の飾りを点数に入れる
   数値はすべて仮（CASE_MAX・casePrice・買う確率・ごほうび）
   ========================================================= */
const CASE_MAX = 8;
const isSweetRecipe = id => !!(id && RECIPE[id] && SWEET_GENRES.includes(RECIPE[id].genre));
const isWagashi = id => !!(id && RECIPE[id] && RECIPE[id].genre === '和菓子');
const casePrice = score => Math.max(300, Math.round((300 + score * 8) / 50) * 50);
function caseList() { const c = cafeState(); if (!c.case) c.case = []; return c.case; }
/** 飾りの種類の数（絞る・のせる・ふる） */
const decoKinds = d => d ? (d.pipe ? 1 : 0) + (d.top ? 1 : 0) + (d.dust ? 1 : 0) : 0;

// 評価に「飾り」をのせておく（大会で使う）
const _evaluateDishSW2 = evaluateDish;
evaluateDish = function (pieces, pool, plate) { const r = _evaluateDishSW2.apply(this, arguments); if (r) r.deco = decoKinds(plate && plate.deco); return r; };

/* ---------- ① ショーケース ---------- */
function caseCanAdd(ev) { return ev && isSweetRecipe(ev.match) && ev.cls !== '調理失敗' && ev.cls !== '創作料理' && !(ev.unsafe && ev.unsafe.length); }
function caseAdd(ev, name) {
  const L = caseList(); if (L.length >= CASE_MAX) { toast(`ショーケースがいっぱいです（${CASE_MAX}個まで）`); return false; }
  L.push({ uid: nid(), name, match: ev.match, score: ev.total, price: casePrice(ev.total), day: S.day });
  clearPlate(); toast(`「${name}」をカフェのショーケースに並べた（${yen(casePrice(ev.total))}）`); save(); return true;
}
/** お客さんが一緒に買う（いちばん古いものから）。売れたら金額を返す */
function caseSell(c) {
  const L = caseList(); if (!L.length) return 0;
  const it = L.shift(); const pay = Math.round(it.price * (.7 + .6 * it.score / 100) / 10) * 10;
  const R = S.rest; S.money += pay; R.daySales += pay; R.total += pay;
  achState().caseSold = (achState().caseSold || 0) + 1; questEv('casesell');
  setTimeout(() => toast(`${c ? c.name : 'お客さん'}がショーケースの「${it.name}」も買った（+${yen(pay)}）`, 3200), 600);
  return pay;
}
const _serveToSW2 = serveTo;
serveTo = function (c, ev) {
  const drink = c && c.order && c.order.type === 'drink';
  const r = _serveToSW2.apply(this, arguments);
  if (caseList().length && Math.random() < (drink ? .7 : .35)) caseSell(c);
  return r;
};
// 完成画面に「ショーケースに並べる」
const _finishDishSW2 = finishDish;
finishDish = function () {
  const r = _finishDishSW2.apply(this, arguments);
  const ev = UI.lastEval; const keep = document.querySelector('#modal [data-x=keep]');
  if (keep && caseCanAdd(ev) && !document.querySelector('#modal [data-x=case]')) {
    keep.insertAdjacentHTML('beforebegin', `<button class="btn pri" data-x="case">🍰 ショーケースに並べる</button>`);
    document.querySelector('#modal [data-x=case]').onclick = () => { const nm = (document.querySelector('#modal #dname') || {}).value; const name = (nm || '').trim() || ev.name; if (caseList().length >= CASE_MAX) return toast(`ショーケースがいっぱいです（${CASE_MAX}個まで）`); closeModal(); caseAdd(ev, name); };
  }
  return r;
};
// カフェの画面にショーケース
function caseHTML() {
  const L = caseList();
  const items = L.length ? L.map((it, i) => {
    return `<div class="cs-it"><div class="cs-im" data-csi="${i}"></div><b>${esc(it.name)}</b><span>${yen(it.price)}・${it.score}点</span></div>`; }).join('') : '<p class="cs-none">まだ何もありません。キッチンでスイーツを作り、完成画面の「ショーケースに並べる」で置けます。</p>';
  return `<div class="cs-h"><b>🍰 ショーケース</b><small>${L.length}/${CASE_MAX}個・レストランのお客さんが料理や飲み物と一緒に買っていきます</small>${L.length ? '<button class="btn sm" data-cs="list">下げる</button>' : ''}</div><div class="cs-row">${items}</div>`;
}
function caseFill(box) {
  const L = caseList();
  box.querySelectorAll('[data-csi]').forEach(d => { const it = L[+d.dataset.csi]; const k = it && RECIPE_SPR[it.match]; const cv = k && typeof sprCanvas === 'function' ? sprCanvas(k) : null;
    if (cv) { const im = document.createElement('img'); im.src = cv.toDataURL ? cv.toDataURL() : ''; d.appendChild(im); } else d.textContent = '🍰'; });
  const b = box.querySelector('[data-cs=list]'); if (b) b.onclick = caseSheet;
}
function caseSheet() {
  openSheet('case', 'ショーケース', body => {
    const L = caseList();
    body.innerHTML = L.length ? `<div class="list">${L.map((it, i) => `<div class="item"><div class="grow"><div class="t">${esc(it.name)}</div><div class="s">${yen(it.price)}・${it.score}点・${it.day}日目に並べた</div></div><button class="btn sm" data-cd="${i}">下げる</button></div>`).join('')}</div>` : '<p class="muted">ショーケースは空です</p>';
    body.querySelectorAll('[data-cd]').forEach(b => b.onclick = () => { const it = L.splice(+b.dataset.cd, 1)[0]; save(); toast(`「${it.name}」を下げた`); caseSheet(); if (UI.screen === 'cafe') render(); });
  }, { sub: '下げたスイーツは片付けます' });
}
const _renderCafeSW2 = renderCafe;
renderCafe = function (el) {
  const r = _renderCafeSW2.apply(this, arguments);
  const ctl = el.querySelector('#cCtl'); if (ctl && !el.querySelector('#cCase')) { ctl.insertAdjacentHTML('afterend', `<div class="cs-box" id="cCase">${caseHTML()}</div>`); caseFill(el.querySelector('#cCase')); }
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.cs-box{position:relative;z-index:2;margin-top:10px;border:1.5px solid #c99a4c;border-radius:14px;padding:8px 10px;background:linear-gradient(180deg,rgba(58,39,22,.95),rgba(34,22,14,.95))}
.cs-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cs-h b{color:#ffd98a;font-size:14px}.cs-h small{flex:1;min-width:150px;color:#cfb68c;font-size:11px;line-height:1.35}
.cs-row{display:flex;gap:6px;overflow-x:auto;padding-top:6px}.cs-none{margin:2px 0 0;font-size:12px;color:#d8c4a0;line-height:1.5}
.cs-it{flex:0 0 76px;display:flex;flex-direction:column;align-items:center;text-align:center;border:1px solid #6b5030;border-radius:10px;padding:4px 2px;background:#2a1b0e}
.cs-im{width:56px;height:44px;display:flex;align-items:center;justify-content:center;font-size:26px}.cs-im img{max-width:100%;max-height:100%;object-fit:contain}
.cs-it b{font-size:11px;color:#fbe3b0;line-height:1.2;max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cs-it span{font-size:10px;color:#cfb68c}
</style>`);

/* ---------- ② 今日の依頼・実績 ---------- */
QUESTS.push(
  { id: 'sweet1', t: 'スイーツを1品作る', ev: 'sweet', n: 1, r: 3000, c: () => (S.dishes || 0) >= 2 },
  { id: 'mk_daifuku', t: 'いちご大福を作る', ev: 'dish:ichigodaifuku', n: 1, r: 5000, c: () => (S.dishes || 0) >= 3 },
  { id: 'mk_dorayaki', t: 'どら焼きを作る', ev: 'dish:dorayaki', n: 1, r: 5000, c: () => (S.dishes || 0) >= 3 },
  { id: 'mk_shortcake', t: 'ショートケーキを作る', ev: 'dish:shortcake', n: 1, r: 6000, c: () => (S.dishes || 0) >= 5 },
  { id: 'case2', t: 'ショーケースのスイーツを2個売る', ev: 'casesell', n: 2, r: 4000, c: () => !!S.rest.owned }
);
const sweetKinds = () => Object.keys(S.discovered || {}).filter(isSweetRecipe).length;
const wagashiKinds = () => Object.keys(S.discovered || {}).filter(isWagashi).length;
ACHS.push(
  { id: 'sw1', t: '初めてのスイーツ', d: 'スイーツを1種作る', ti: '甘党', r: 2000, ok: A => sweetKinds() >= 1 },
  { id: 'sw10', t: 'スイーツ10種', d: 'スイーツを10種作る（レシピ図鑑に登録）', ti: 'パティシエ', r: 10000, ok: A => sweetKinds() >= 10 },
  { id: 'wg6', t: '和菓子6種', d: '和菓子を6種作る（レシピ図鑑に登録）', ti: '和菓子職人', r: 8000, ok: A => wagashiKinds() >= 6 },
  { id: 'case20', t: 'ショーケースで20個', d: 'カフェのショーケースでスイーツを20個売る', ti: 'カフェの看板', r: 5000, ok: A => (A.caseSold || 0) >= 20 }
);
// 依頼のきっかけ：スイーツ・決まった料理
const _finishDishSW2Q = finishDish;
finishDish = function () {
  const d0 = S.dishes; const r = _finishDishSW2Q.apply(this, arguments); const ev = UI.lastEval;
  if (S.dishes > d0 && ev && ev.match && ev.cls !== '調理失敗' && ev.cls !== '創作料理') { if (isSweetRecipe(ev.match)) questEv('sweet'); questEv('dish:' + ev.match); }
  return r;
};

/* ---------- ③ 大会 ---------- */
(() => {
  const sw = CONTESTS.find(c => c.id === 'sweets');
  if (sw) Object.assign(sw, { name: '洋菓子大会', desc: '見た目が重く見られます。デザート台で飾ると点が上がります', req: d => d.c[0] >= 1.2 && !isWagashi(d.match), reqText: '甘いもの（和菓子以外）' });
  const i = CONTESTS.indexOf(sw);
  CONTESTS.splice(i + 1, 0, { id: 'wagashi', name: '和菓子大会', fee: 2000, prize: [40000, 15000, 5000], w: { taste: 1.3, texture: 1.5, aroma: 1, look: 1.3, tech: 1.2, creat: .8 }, desc: '食感と味の出来が大事です。デザート台で飾ると点が上がります', req: d => isWagashi(d.match) && d.cls !== '調理失敗', reqText: '和菓子（みたらし団子・どら焼きなど）', need: 2 });
})();
const CT_DECO = ['sweets', 'wagashi'];
/** デザート台の飾り：種類ごとに見た目 +1（最大 15） */
const decoBonus = ev => Math.min(3, ev.deco || 0);
const _contestJudgeSW2 = contestJudge;
contestJudge = function (ev) {
  const id = S.contest; const n = CT_DECO.includes(id) ? decoBonus(ev) : 0;
  if (!n) return _contestJudgeSW2.apply(this, arguments);
  const ev2 = Object.assign({}, ev, { sub: Object.assign({}, ev.sub, { look: Math.min(15, ev.sub.look + n) }) });
  const r = _contestJudgeSW2.call(this, ev2);
  const p = document.querySelector('#modal .box p.muted') || document.querySelector('#modal p.muted');
  if (p) p.insertAdjacentHTML('afterend', `<p style="margin:2px 0 0;color:#f2c063;font-size:13px">🍰 デザート台の飾り（${n}種類）で見た目 +${n}</p>`);
  return r;
};
