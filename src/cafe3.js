/* =========================================================
   COOKING LIFE — カフェをわかりやすく（モードごとの「次にやること」・モードのボタンを2×2に）
   drink.js の cafeControls / renderCafe の外側にかぶせる
   ========================================================= */
function cf3Step() {
  const c = cafeState(); const inv = id => invAmt(id);
  const shop = (id, nm) => ({ t: `${nm}を買おう`, d: `${nm}がありません。${ING[id] && ING[id].shops.includes('cafe') ? 'カフェ用品店' : ING[id] && ING[id].shops.includes('liquor') ? '酒屋' : 'スーパー'}で買えます。`, b: 'お店へ', act: 'shop:' + ((ING[id] && ING[id].shops[0]) || 'super') });
  if (c.mode === 'coffee') {
    const co = c.co;
    if (co.stage === 'roast') {
      if (co.roasting) return { t: '豆を焙煎中', d: `今は「${roastName(co.roast)}」。絵をドラッグして豆を混ぜるとムラが減ります。好きな焙煎度（中煎りがおすすめ）になったら止めます。`, b: '焙煎を止めて冷ます', act: 'c:roast', live: 1 };
      if (co.roastG > 0) return { t: '焙煎を始めよう', d: `生豆 ${Math.round(co.roastG)}g が入っています。火力を決めて焙煎を始めます。`, b: '焙煎スタート', act: 'c:roast' };
      if (co.beans) return { t: '豆を挽こう', d: `焙煎した豆が ${Math.round(co.beans.g)}g あります。次は粉砕です。`, b: '2. 粉砕へ', act: 'cs:grind' };
      if (co.ground) return { t: 'コーヒーを淹れよう', d: '挽いた粉があります。次は抽出です。', b: '3. 抽出へ', act: 'cs:brew' };
      if (inv('coffee_green') < 20) return shop('coffee_green', 'コーヒー生豆');
      return { t: '生豆を入れよう', d: 'まず生豆を焙煎機に入れます（20gずつ）。1杯なら20gでOK。', b: '20g入れる', act: 'c:addbean' };
    }
    if (co.stage === 'grind') {
      if (co.ground) return { t: 'コーヒーを淹れよう', d: `粉 ${Math.round(co.ground.g)}g ができました。次は抽出です。`, b: '3. 抽出へ', act: 'cs:brew' };
      if (co.beans) return { t: '豆を挽こう', d: `挽き目を選んでから、絵の上を指でぐるぐる回してミルを回します（${Math.round(co.gprog * 100)}%）。速く回しすぎると微粉が増えます。`, live: 1 };
      return { t: '先に焙煎しよう', d: '挽く豆がありません。焙煎から始めます。', b: '1. 焙煎へ', act: 'cs:roast' };
    }
    if (!co.ground) return { t: '先に豆を挽こう', d: '淹れる粉がありません。', b: co.beans ? '2. 粉砕へ' : '1. 焙煎へ', act: co.beans ? 'cs:grind' : 'cs:roast' };
    const target = Math.round(co.ground.g * 15.5), poured = Math.round(co.poured || 0);
    if (poured < target * .9) return { t: 'お湯を注ごう', d: `「長押しで注ぐ」を押している間、お湯が出ます。目安 ${target}ml（今 ${poured}ml）。何回かに分けて注ぐのがコツ。`, live: 1 };
    return { t: '完成させよう', d: `${poured}ml 注ぎました。お好みで牛乳・砂糖を入れて、完成ボタンを押します。`, b: '完成', act: 'c:brewdone', live: 1 };
  }
  if (c.mode === 'tea') {
    const te = c.te; const nm = ING[te.leaf].name;
    if (te.steeping) { const s = Math.round(te.t), tgt = te.leaf === 'tea_green' ? '1〜2分' : '3〜4分'; return { t: '蒸らし中', d: `${Math.floor(s / 60)}分${s % 60}秒。${nm}は${tgt}が目安。ちょうどよくなったら茶葉を引き上げて完成です。`, b: '茶葉を引き上げる', act: 'c:lift', live: 1 }; }
    if (invAmt(te.leaf) < te.g) return shop(te.leaf, nm);
    return { t: 'お茶を淹れよう', d: `${nm}を選んで、茶葉の量と湯温を決めます（紅茶95〜100℃・緑茶70〜80℃）。決まったらお湯を注ぎます。`, b: 'お湯を注いで蒸らす', act: 'c:steep' };
  }
  if (c.mode === 'bar') {
    const b = c.bar; const n = Object.keys(b.comp).length;
    const base = ['gin', 'rum', 'vodka', 'whisky'].filter(id => invAmt(id) > 0);
    if (!n && !base.length) return shop('gin', 'お酒（ジン・ラム・ウォッカなど）');
    if (!n) return { t: 'お酒を入れよう', d: 'ベースのお酒を15〜45ml、割り材（トニック・ソーダなど）を入れます。例：ジン45ml＋トニック90ml＋ライム。', live: 1 };
    if (!b.ice) return { t: '氷を入れよう', d: '冷たいカクテルには氷を入れます。シェイクやステアも絵の上でできます。', b: '氷を入れる', act: 'c:ice', live: 1 };
    return { t: 'グラスに注ごう', d: '味が決まったら、グラスに注いで完成です。', b: 'グラスに注いで完成', act: 'c:pour', live: 1 };
  }
  const bl = c.bl; const n = Object.keys(bl.comp).length;
  const fr = ['strawberry', 'banana', 'orange', 'lemon'].filter(id => invAmt(id) > 0);
  if (!n && !fr.length && !Object.values(ING).some(I => I.cat === '果物' && invAmt(I.id) > 0)) return shop('strawberry', '果物');
  if (!n) return { t: '果物を入れよう', d: '果物を選んでジャーに入れます。牛乳・ヨーグルト・はちみつを足すとスムージーになります。', live: 1 };
  if ((bl.prog || 0) < 1) return { t: 'ブレンドしよう', d: `「長押しでブレンド」を押している間、ミキサーが回ります（${Math.round((bl.prog || 0) * 100)}%）。`, live: 1 };
  return { t: 'グラスに注ごう', d: 'なめらかになりました。グラスに注いで完成です。', b: 'グラスに注いで完成', act: 'c:pourJ', live: 1 };
}
function cf3HTML() { const st = cf3Step(); return `<div><small>次にやること</small><h4>${st.t}</h4><p>${st.d}</p></div>${st.b ? `<button class="btn pri" data-cf3="${st.act}">${st.b}</button>` : ''}`; }
function cf3Bind(box) {
  box.querySelectorAll('[data-cf3]').forEach(b => b.onclick = e => { e.stopPropagation(); const [k, v] = b.dataset.cf3.split(':'); const c = cafeState();
    if (k === 'shop') { UI.shop = v; return go('shop'); }
    if (k === 'cs') { c.co.stage = v; return cafeControls(); }
    if (k === 'c') return cafeAct(v); });
}
const _cafeControlsCF3 = cafeControls;
cafeControls = function () {
  const r = _cafeControlsCF3.apply(this, arguments);
  const el = $('#cCtl'); if (el && !el.querySelector('#cf3Next')) { el.insertAdjacentHTML('afterbegin', `<div class="cf3-next" id="cf3Next">${cf3HTML()}</div>`); cf3Bind(el.querySelector('#cf3Next')); }
  return r;
};
const _renderCafeCF3 = renderCafe;
renderCafe = function (el) {
  const r = _renderCafeCF3.apply(this, arguments);
  const m = el.querySelector('[data-cm]'); if (m && m.parentElement) m.parentElement.classList.add('cf3-modes');
  return r;
};
// 焙煎の進み具合・注いだ量・蒸らし時間などを、カードに出し続ける
setInterval(() => { if (UI.screen !== 'cafe') return; const box = document.getElementById('cf3Next'); if (!box) return; const h = cf3HTML(); if (box._h !== h) { box._h = h; box.innerHTML = h; cf3Bind(box); } }, 400);
(() => { const s = document.createElement('style'); s.textContent = `
.cf3-modes{display:grid!important;grid-template-columns:1fr 1fr;gap:8px}.cf3-modes .btn{justify-content:center;white-space:nowrap;min-width:0}
.cf3-next{display:flex;gap:10px;align-items:center;background:linear-gradient(180deg,#3a2a18,#22170c);border:2px solid #e2b765;border-radius:14px;padding:10px 12px;box-shadow:0 0 12px rgba(242,181,82,.22);margin-bottom:4px}
.cf3-next>div{flex:1;min-width:0}.cf3-next small{color:#e2b765;font-weight:800;font-size:11px}.cf3-next h4{margin:1px 0 2px;font-size:16px;color:#fff2d6}.cf3-next p{margin:0;font-size:12px;color:#d8c4a0;line-height:1.45}
.cf3-next .btn{flex:none;max-width:40%;white-space:normal;line-height:1.25}
`; document.head.appendChild(s); })();
