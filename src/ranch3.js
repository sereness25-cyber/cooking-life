/* =========================================================
   COOKING LIFE — 牧場をわかりやすく（「次にやること」・できない理由・小屋の様子・その他にまとめる）
   ranchui2.js の renderRanch の外側にかぶせる
   ========================================================= */
const RN3_PROD = { cowshed: '牛乳・牛肉', pigsty: '豚肉', henhouse: '卵・鶏肉・鴨肉', sheepfold: '羊乳・ヤギ乳・羊毛・肉' };
const RN3_HOUSES = ['henhouse', 'pigsty', 'sheepfold', 'cowshed'];
// 今の牧場の段階：1 小屋 → 2 飼料 → 3 動物 → 4 世話 → 5 とる → 6 1日を終える
function rn3Step() {
  const R = ranchState(); const A = R.animals;
  const built = RN3_HOUSES.some(h => R.fac[h]);
  if (!built) { const h = RN3_HOUSES[0]; return { n: 1, t: '小屋を建てよう', d: `動物を飼うには小屋が必要です。いちばん安いのは家禽舎（鶏・うずら）${yen(RFAC[h].price)}。`, b: `家禽舎を建てる ${yen(RFAC[h].price)}`, act: 'build:' + h }; }
  if (feedStockTotal(R.feed) < 1) return { n: 2, t: '飼料を買おう', d: '動物は毎日エサを食べます。先に飼料を買っておきましょう。', b: '飼料を買う', act: 'feed' };
  if (!A.length) return { n: 3, t: '動物を買おう', d: '建てた小屋に入る動物を買います。成獣のメスを買うと、すぐ卵や乳がとれます。', b: '動物を買う', act: 'shop' };
  const hungry = A.filter(x => x.fedDay !== S.day).length, thirsty = R.fac.autowater ? 0 : A.filter(x => x.waterDay !== S.day).length;
  const dirty = RN3_HOUSES.filter(h => R.fac[h] && R.fac[h].clean !== S.day && (R.fac[h].dirt || 0) > 20).length;
  if (hungry || thirsty || dirty) return { n: 4, t: '今日の世話をしよう', d: [hungry ? `おなかがすいている ${hungry}匹` : '', thirsty ? `水がほしい ${thirsty}匹` : '', dirty ? `汚れた小屋 ${dirty}` : ''].filter(Boolean).join('・') + '。ボタン1つで、餌・水・掃除をまとめてします。', b: 'まとめて世話する', act: 'care' };
  const milk = A.reduce((a, x) => a + (x.milkPend || 0), 0), egg = A.reduce((a, x) => a + (x.eggPend || 0), 0);
  if (milk > 0) return { n: 5, t: '乳を搾ろう', d: `搾れる乳が ${r1(milk / 1000)}L あります。`, b: '搾乳する', act: 'milk' };
  if (egg > 0) return { n: 5, t: '卵を集めよう', d: `卵が ${egg}個 あります。`, b: '卵を集める', act: 'egg' };
  return { n: 6, t: '今日の世話は完了！', d: '1日を終えると、動物が育ち、卵や乳がたまります。明日また世話をしましょう。', b: '1日を終える', act: 'endday' };
}
function rn3Why(k) {
  const R = ranchState(); const A = R.animals;
  if (k === 'care') return A.length ? '' : '動物がいません';
  if (k === 'graze') return !R.fac.pasture ? '放牧場がありません（設備）' : !A.length ? '動物がいません' : '';
  if (k === 'milk') { if (A.some(a => a.milkPend > 0)) return ''; const c = A.map(milkWhy).filter(x => x); return c.length ? '今は搾れません' : '乳の出る動物がいません'; }
  if (k === 'egg') { if (A.some(a => a.eggPend > 0)) return ''; const c = A.map(eggWhy).filter(x => x); return c.length ? 'まだ卵がありません' : '卵を産む動物がいません'; }
  if (k === 'meat') return A.some(a => meatWhy(a) === '') ? '' : A.length ? 'まだ育っていません' : '動物がいません';
  if (k === 'dairy') return S.inv.some(l => ING[l.id] && ING[l.id].milkFat && l.amt >= 100) ? '' : '乳がありません（搾乳してから）';
  return '';
}
function rn3HouseStat(h) {
  const R = ranchState(); const F = R.fac[h]; const L = R.animals.filter(a => RSP[a.sp].house === h);
  const prod = `<div class="r3-prod">とれるもの：${RN3_PROD[h]}</div>`;
  if (!F) return prod;
  if (!L.length) return `<div class="r3-hs"><span class="r3-tag warn">動物がいません</span><button class="r3-mini" data-r3="shop">動物を買う</button></div>${prod}`;
  const fed = L.filter(a => a.fedDay === S.day).length, wat = R.fac.autowater ? L.length : L.filter(a => a.waterDay === S.day).length, cl = 100 - Math.round(F.dirt || 0);
  const bar = (n, v, max, col) => `<div class="r3-bar"><span>${n}</span><i><b style="width:${Math.round(v / max * 100)}%;background:${col}"></b></i><em>${v}/${max}</em></div>`;
  const done = fed === L.length && wat === L.length && (F.clean === S.day || cl >= 80);
  return `<div class="r3-hs">${bar('おなか', fed, L.length, '#e8a64a')}${bar('水', wat, L.length, '#5aa8e0')}<div class="r3-bar"><span>きれいさ</span><i><b style="width:${cl}%;background:${cl < 50 ? '#d06a4a' : '#7cc050'}"></b></i><em>${cl}%</em></div>
    <span class="r3-tag ${done ? 'ok' : 'warn'}">${done ? '今日の世話 済み' : '今日の世話 まだ'}</span></div>${prod}`;
}
function rn3Act(k) {
  const [a, arg] = k.split(':');
  if (a === 'endday') return confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', endDay);
  if (a === 'build') return ranchAct('build', arg);
  return r2Act(a);
}
const _renderRanchR3 = renderRanch;
renderRanch = function (el) {
  _renderRanchR3(el);
  const w = el.querySelector('.r2-wrap'); if (!w) return;
  const st = rn3Step(); const names = ['小屋', '飼料', '動物', '世話', 'とる', '1日'];
  // 1. 次にやること
  const top = w.querySelector('.r2-top');
  const card = `<div class="r3-next" id="r3Next"><div class="r3-steps">${names.map((n, i) => `<span class="${i + 1 < st.n ? 'done' : i + 1 === st.n ? 'now' : ''}"><b>${i + 1 < st.n ? '✓' : i + 1}</b>${n}</span>`).join('')}</div>
    <div class="r3-body"><div><small>次にやること</small><h4>${st.t}</h4><p>${st.d}</p></div><button class="r2-b gold" data-r3="${st.act}">${st.b}</button></div></div>`;
  if (top) top.insertAdjacentHTML('afterend', card);
  // 2. できないボタンは薄く＋理由
  w.querySelectorAll('[data-r2=care],[data-r2=graze],[data-r2=milk],[data-r2=egg],[data-r2=meat],[data-r2=dairy]').forEach(b => {
    const why = rn3Why(b.dataset.r2); b.disabled = false; b.classList.toggle('r3-off', !!why);
    if (why) b.insertAdjacentHTML('beforeend', `<small class="r3-why">${why}</small>`);
  });
  // 3. 小屋のカード：様子ととれるもの。景色のすぐ下へ
  const houses = [...w.querySelectorAll('.r2-house')];
  houses.forEach((hc, i) => { const h = Object.keys(RFAC).filter(k => RFAC[k].cap)[i]; if (h && RN3_PROD[h]) { const row = hc.querySelector('.r2-hrow'); (row || hc).insertAdjacentHTML(row ? 'afterend' : 'beforeend', rn3HouseStat(h)); } });
  const frame = w.querySelector('.r2-frame');
  if (frame && houses.length) { const sec = document.createElement('div'); sec.className = 'r3-houses'; sec.innerHTML = '<h3 class="r3-h">小屋</h3>'; [...houses.filter(hc => !/未建設/.test(hc.querySelector('.r2-hrow').textContent)), ...houses.filter(hc => /未建設/.test(hc.querySelector('.r2-hrow').textContent))].forEach(hc => sec.appendChild(hc)); frame.after(sec); }
  // 4. なでる・繁殖・図鑑・おまかせ は「その他」へ
  const sub = w.querySelector('.r2-sub');
  if (sub) { const d = document.createElement('details'); d.className = 'r3-more'; d.open = !!UI.rn3More; d.innerHTML = '<summary>その他（なでる・繁殖・個体図鑑・おまかせ）</summary>'; sub.before(d); d.appendChild(sub); d.ontoggle = () => { UI.rn3More = d.open; }; }
  // 5. 景色の上の文字が切れないように
  w.querySelectorAll('.r2-chip').forEach(c => { c.textContent = c.textContent.replace('設備なし（タップで導入）', '設備を入れる').replace('（未）', '（未建設）'); });
  w.querySelectorAll('[data-r3]').forEach(b => b.onclick = e => { e.stopPropagation(); rn3Act(b.dataset.r3); });
};
(() => { const s = document.createElement('style'); s.textContent = `
.r3-next{margin:10px 0;background:linear-gradient(180deg,#3a2a18,#22170c);border:2px solid #e2b765;border-radius:16px;padding:10px 12px;box-shadow:0 0 14px rgba(242,181,82,.25)}
.r3-steps{display:flex;justify-content:space-between;gap:2px;margin-bottom:8px}
.r3-steps span{flex:1;display:flex;flex-direction:column;align-items:center;font-size:10px;color:#9a8466;font-weight:700;white-space:nowrap}
.r3-steps b{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#3a2c1c;border:1.5px solid #6a5232;color:#bba27a;font-size:11px;margin-bottom:2px}
.r3-steps .done{color:#9fd07a}.r3-steps .done b{background:#4c7a2c;border-color:#9fd07a;color:#fff}
.r3-steps .now{color:#ffd88a}.r3-steps .now b{background:#f2b552;border-color:#ffe2a0;color:#2a1a0c;box-shadow:0 0 8px #f2b552}
.r3-body{display:flex;gap:10px;align-items:center}.r3-body>div{flex:1;min-width:0}
.r3-body small{color:#e2b765;font-weight:800;font-size:11px}.r3-body h4{margin:1px 0 2px;font-size:17px;color:#fff2d6}.r3-body p{margin:0;font-size:12px;color:#d8c4a0;line-height:1.45}
.r3-body .r2-b{flex:none;max-width:44%;white-space:normal;line-height:1.25;padding:10px 12px}
.r2-b.r3-off{opacity:.55;filter:saturate(.4)}
.r2-b .r3-why{display:block;width:100%;font-size:10px;font-weight:600;color:#e8cfa0;margin-top:1px}
.r2-row3 .r2-b,.r2-care .r2-b,.r2-dairy .r2-b{flex-wrap:wrap;justify-content:center}
.r3-h{margin:12px 2px 6px;font-size:15px;color:#f2d9a8}
.r3-hs{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:2px 10px 4px}
.r3-bar{display:flex;align-items:center;gap:5px;font-size:11px;color:#d8c4a0;min-width:0;flex:1 1 30%}
.r3-bar span{white-space:nowrap}.r3-bar i{flex:1;height:7px;border-radius:9px;background:#3a2c1c;overflow:hidden;min-width:24px}.r3-bar i b{display:block;height:100%}
.r3-bar em{font-style:normal;font-size:10px;color:#bba27a;white-space:nowrap}
.r3-tag{font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px}.r3-tag.ok{background:#2f4a1e;color:#b8e890}.r3-tag.warn{background:#4a2e1a;color:#ffc88a}
.r3-mini{font:inherit;font-size:11px;font-weight:800;padding:3px 10px;border-radius:99px;border:1.5px solid #e2b765;background:#3a2a18;color:#ffe2a0}
.r3-prod{font-size:11px;color:#bba27a;padding:0 10px 8px}
.r3-more{margin:8px 0}.r3-more summary{cursor:pointer;font-size:13px;font-weight:800;color:#e2c48e;padding:8px 10px;border:1.5px solid #5a4428;border-radius:12px;background:#2a1d10;list-style:none}
.r3-more summary::before{content:'▸ '}.r3-more[open] summary::before{content:'▾ '}.r3-more .r2-sub{margin-top:8px}
.r2-row3{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.r2-row3 .r2-b{min-width:0;padding:8px 4px;font-size:13px}.r2-row3 .r2-b img{width:20px;height:20px}.r2-row3 .r3-why{font-size:9px;line-height:1.2;white-space:normal}
.r3-hs{margin-top:4px}
.r2-chip{white-space:nowrap;width:auto!important;padding:0 10px}
`; document.head.appendChild(s); })();
