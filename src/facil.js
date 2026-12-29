/* =========================================================
   COOKING LIFE — 設備の拡張（厨房レイアウトの代わり）
   マス目に並べるのはやめて、お金で設備をレベルアップする。数値は仮。
   ・保管庫（冷蔵庫・冷凍庫・常温棚）：入る量が増える
   ・作業台：レストランでスタッフが同時に作れる数
   ・動線：スタッフの調理が速くなる
   ・食洗機：スタッフが疲れにくい
   ・発酵器・燻製器：買うと使える（今までどおり S.layoutOwned）
   ========================================================= */
const FACIL = {
  storage: { name: '保管庫を大きくする', ic: '🧊', max: 4, price: [20000, 40000, 80000, 150000], eff: lv => `冷蔵庫・冷凍庫・常温棚に入る量 ×${(1 + lv * .5).toFixed(1)}` },
  counter: { name: '作業台を広げる', ic: '🔪', max: 2, price: [30000, 80000], eff: lv => `スタッフが同時に作れる料理 ${2 + lv * 2}品` },
  flow: { name: '動線を整える', ic: '🚶', max: 2, price: [25000, 60000], eff: lv => `スタッフの調理の速さ ${100 + lv * 10}%` }
};
const FACIL_BUY = {
  dishwasher: { name: '食洗機', ic: '🫧', price: 15000, eff: 'スタッフが料理を作ったときの疲れ −40%' },
  proofer: { name: '発酵器', ic: '🍞', price: 8000, eff: 'ボウルでパン生地を35℃で発酵させられます' },
  smoker: { name: '燻製器', ic: '🔥', price: 12000, eff: '冷蔵庫の「加工」で燻製が作れます' },
  sousvide: { name: '低温調理器', ic: '🌡', price: 25000, eff: '鍋に「低温調理 63℃」ボタンがつきます。お湯を63℃に保って、お肉をしっとり仕上げます' },
  chiller: { name: 'ブラストチラー', ic: '❄', price: 30000, eff: '作り置きの料理の鮮度が、半分の速さでしか落ちなくなります' },
  icemaker: { name: '製氷機', ic: '🧊', price: 10000, eff: '透明な氷が作れます。冷たいドリンク（カクテル・ジュース）の見た目と口当たりの点が +3 になります' },
  pizzaoven: { name: 'ピザ窯', ic: '🍕', price: 40000, eff: 'オーブンを450℃まで上げられます（ふつうは250℃まで）' },
  ricecooker: { name: '業務用炊飯器', ic: '🍚', price: 18000, eff: '鍋でご飯が1.6倍の速さで炊けます' },
  vacuum: { name: '真空包装機', ic: '📦', price: 22000, eff: '冷蔵庫・冷凍庫の食材の鮮度の落ち方 −40%' }
};
const facHas = id => !!(S && S.layoutOwned && S.layoutOwned[id]);
// 低温調理器：鍋のお湯を63℃に保つ
const _doActionFC = doAction;
doAction = function (a) { if (a === 'sv') { const Q = K().pot; Q.sv = !Q.sv; logStep(Q.sv ? '低温調理（63℃）を始める' : '低温調理を止める'); updateKitchen(); return; } return _doActionFC.apply(this, arguments); };
const _potStepFC = potStep;
potStep = function (dt) { const r = _potStepFC.apply(this, arguments); const Q = K().pot; if (Q.sv && facHas('sousvide')) { if (Q.boilMode !== 'water') Q.sv = false; else { if (Q.T > 63) Q.T = Math.max(63, Q.T - 1.5 * dt); else Q.T = Math.min(63, Q.T + .06 * dt); } } return r; };
// 業務用炊飯器：ご飯が速く炊ける（riceStep を多めに進める）
const _riceStepFC = riceStep;
riceStep = function (dt) { return _riceStepFC.call(this, facHas('ricecooker') ? dt * 1.6 : dt); };
// ブラストチラー・真空包装機：一日の鮮度の落ち方
const _decayDayFC = decayDay;
decayDay = function () {
  const before = S.inv.map(l => [l, l.fresh]); const r = _decayDayFC.apply(this, arguments);
  for (const [l, f0] of before) { const d = f0 - l.fresh; if (d <= 0) continue; let k = 1; if (l.dish && facHas('chiller')) k *= .5; if (!l.dish && (l.loc === 'fridge' || l.loc === 'freezer') && facHas('vacuum')) k *= .6; if (k < 1) l.fresh = f0 - d * k; }
  return r;
};
// 製氷機：冷たいドリンクの点
const _evaluateDrinkFC = evaluateDrink;
evaluateDrink = function (d) { const e = _evaluateDrinkFC.apply(this, arguments); if (facHas('icemaker') && (d.kind === 'cocktail' || d.kind === 'juice')) { const l0 = e.sub.look, t0 = e.sub.texture; e.sub.look = Math.min(15, l0 + 2); e.sub.texture = Math.min(20, t0 + 1); e.total = Math.min(100, Math.round(e.total + (e.sub.look - l0) + (e.sub.texture - t0))); e.notes = [...(e.notes || []), '製氷機の透明な氷']; } return e; };
// ピザ窯：オーブンの設定温度の上限
const _updateKitchenFC = updateKitchen;
updateKitchen = function () { const r = _updateKitchenFC.apply(this, arguments); const hr = document.getElementById('heatR'); if (hr && UI.station === 'oven' && +hr.max === 250 && facHas('pizzaoven')) { hr.max = 450; hr.value = K().oven.set; } return r; };
const CAP_BASE = { room: 15000, fridge: 9000, freezer: 4000 };
function facil() { S.facil = S.facil || { storage: 0, counter: 0, flow: 0 }; S.layoutOwned = S.layoutOwned || {}; return S.facil; }
function facilApply() { if (typeof S === 'undefined' || !S) return; const F = facil(); for (const k in CAP_BASE) CAP[k] = Math.round((CAP_BASE[k] + (k === 'fridge' && S.tools && S.tools.bigfridge ? 12000 : 0)) * (1 + F.storage * .5)); }
applyCap = facilApply;   // 業務用冷蔵庫（parts.js）の +12kg も入れて計算
// 動線効率：レイアウトのマス目ではなく「動線」のレベルで決まる
layoutScore = function () { const F = facil(); return { dist: 0, crowd: 0, eff: 1 + F.flow * .1, missing: [] }; };
// 作業台：同時に作れる数をこえたら待ってもらう
const _staffAutoCookFC = staffAutoCook;
staffAutoCook = function (ci) {
  const F = facil(); const busy = S.staff.filter(s => s.busy).length;
  if (busy >= 2 + F.counter * 2) return toast(`作業台がいっぱいです（同時に${2 + F.counter * 2}品まで。設備の拡張で広げられます）`);
  return _staffAutoCookFC.apply(this, arguments);
};
// 食洗機：作り終えたときの疲れを減らす
const _staffCookTickFC = staffCookTick;
staffCookTick = function (now) {
  const before = S.layoutOwned && S.layoutOwned.dishwasher ? S.staff.map(s => [s, s.busy && now >= s.busy.done ? s.fatigue : null]) : null;
  const r = _staffCookTickFC.apply(this, arguments);
  if (before) for (const [s, f] of before) if (f != null && s.fatigue > f) s.fatigue = f + (s.fatigue - f) * .6;
  return r;
};
renderLayout = function (el) {
  const F = facil(); facilApply();
  const row = (id, f) => { const lv = F[id], mx = lv >= f.max;
    return `<div class="card fcl-card"><div class="fc-ic">${f.ic}</div><div class="grow"><h3>${f.name} <span class="pill">Lv${lv}/${f.max}</span></h3>
      <div class="fc-lv">${Array.from({ length: f.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>
      <div class="s">いま：${f.eff(lv)}</div>${mx ? '' : `<div class="s fc-next">次：${f.eff(lv + 1)}</div>`}</div>
      ${mx ? '<span class="pill ok">最大</span>' : `<button class="btn sm pri" data-fu="${id}">${yen(f.price[lv])}</button>`}</div>`; };
  const buy = (id, f) => { const has = S.layoutOwned[id];
    return `<div class="card fcl-card"><div class="fc-ic">${f.ic}</div><div class="grow"><h3>${f.name}</h3><div class="s">${f.eff}</div></div>${has ? '<span class="pill ok">導入済み</span>' : `<button class="btn sm pri" data-fb="${id}">${yen(f.price)}</button>`}</div>`; };
  el.innerHTML = `<div class="eyebrow">厨房・お店の設備</div><h2>設備の拡張</h2>
  <p class="muted">お金を払って設備をよくします。よくするほど、たくさんしまえるようになり、スタッフの料理も上手になります。</p>
  <div class="section"><h3>レベルアップ</h3><div class="list">${Object.entries(FACIL).map(([id, f]) => row(id, f)).join('')}</div></div>
  <div class="section"><h3>設備を買う</h3><div class="list">${Object.entries(FACIL_BUY).map(([id, f]) => buy(id, f)).join('')}</div></div>`;
  el.querySelectorAll('[data-fu]').forEach(b => b.onclick = () => { const id = b.dataset.fu, f = FACIL[id], p = f.price[F[id]]; if (S.money < p) return toast('所持金が足りません'); S.money -= p; F[id]++; facilApply(); toast(`${f.name}：Lv${F[id]}になった`); save(); renderTop(); renderLayout(el); });
  el.querySelectorAll('[data-fb]').forEach(b => b.onclick = () => { const id = b.dataset.fb, f = FACIL_BUY[id]; if (S.money < f.price) return toast('所持金が足りません'); S.money -= f.price; S.layoutOwned[id] = 1; toast(`${f.name}を導入した`); save(); renderTop(); renderLayout(el); });
};
// 読みこみ・新しいゲームのたびに保管庫の大きさを合わせる
{ const t0 = setInterval(() => { if (typeof S !== 'undefined' && S) facilApply(); }, 1000); }
document.head.insertAdjacentHTML('beforeend', `<style>
.fcl-card{display:flex!important;flex-direction:row!important;text-align:left!important;gap:12px;align-items:center!important;justify-content:flex-start!important;cursor:default}.fcl-card .grow{flex:1;min-width:0}.fcl-card>.btn,.fcl-card>.pill{flex:none}
.fc-ic{flex:none;width:48px;height:48px;border-radius:12px;background:rgba(242,181,82,.12);display:grid;place-items:center;font-size:26px}
.fcl-card h3{margin:0 0 4px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.fc-lv{display:flex;gap:4px;margin:2px 0 4px}.fc-lv i{width:22px;height:6px;border-radius:3px;background:rgba(255,255,255,.12)}.fc-lv i.on{background:#f2b552}
.fc-next{color:#7cc47c}
</style>`);

// ピザの仲間は、絵がとどくまで「ピザ」の絵を使う
for (const id of ['margherita', 'mixpizza', 'seafoodpizza', 'baconpotatopizza', 'tunacornpizza', 'mushroompizza', 'honeycheesepizza']) if (!RECIPE_SPR[id]) RECIPE_SPR[id] = RECIPE_SPR.pizza;
