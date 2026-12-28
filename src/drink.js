/* =========================================================
   COOKING LIFE — Phase 4: café & bar (coffee, tea, cocktails, juice)
   ========================================================= */
const DRINKS = [
  { id: 'd_drip', name: 'ハンドドリップコーヒー', kind: 'coffee', chk: d => !d.comp.milk },
  { id: 'd_latte', name: 'カフェラテ', kind: 'coffee', chk: d => (d.comp.milk || 0) >= 60 },
  { id: 'd_blacktea', name: 'ストレートティー', kind: 'tea', chk: d => d.leaf === 'tea_black' && !d.comp.milk },
  { id: 'd_milktea', name: 'ミルクティー', kind: 'tea', chk: d => d.leaf === 'tea_black' && (d.comp.milk || 0) >= 30 },
  { id: 'd_greentea', name: '緑茶', kind: 'tea', chk: d => d.leaf === 'tea_green' },
  { id: 'd_gintonic', name: 'ジントニック', kind: 'cocktail', chk: d => d.comp.gin && d.comp.tonic && d.method !== 'shake' },
  { id: 'd_mojito', name: 'モヒート', kind: 'cocktail', chk: d => d.comp.rum && d.comp.mint && (d.comp.lime || d.comp.lemon) && d.comp.soda },
  { id: 'd_daiquiri', name: 'ダイキリ', kind: 'cocktail', chk: d => d.comp.rum && (d.comp.lime || d.comp.lemon) && (d.comp.sugar || d.comp.honey) && d.method === 'shake' && !d.comp.soda },
  { id: 'd_moscow', name: 'モスコミュール', kind: 'cocktail', chk: d => d.comp.vodka && d.comp.gingerale },
  { id: 'd_berrysmoothie', name: 'いちごスムージー', kind: 'juice', chk: d => (d.comp.strawberry || 0) >= 40 && (d.comp.milk || d.comp.yogurt) },
  { id: 'd_bananajuice', name: 'バナナジュース', kind: 'juice', chk: d => (d.comp.banana || 0) >= 60 && d.comp.milk },
  { id: 'd_orange', name: '搾りたてオレンジジュース', kind: 'juice', chk: d => (d.comp.orange || 0) >= 80 && Object.keys(d.comp).filter(k => k !== 'ice').length <= 2 }
];
const CAFE_MODES = [['coffee', 'コーヒー'], ['tea', '紅茶・日本茶'], ['bar', 'カクテル'], ['juice', 'ジュース・スムージー']];
function cafeState() {
  if (!S.cafe) S.cafe = {};
  const c = S.cafe;
  c.mode = c.mode || 'coffee';
  c.co = c.co || { stage: 'roast', roastG: 0, roast: 0, heat: 6, roasting: false, even: 1, beans: null, grind: 5, gprog: 0, fines: 0, ground: null, kettle: 92, poured: 0, bed: 0, t: 0, ey: 0 };
  c.te = c.te || { leaf: 'tea_black', g: 3, temp: 95, water: 0, t: 0, steeping: false, ex: 0 };
  c.bar = c.bar || { comp: {}, ice: 0, shake: 0, stir: 0, muddle: 0 };
  c.bl = c.bl || { comp: {}, prog: 0, ice: 0, fast: 0 };
  return c;
}
let ccv = null, cctx = null, CCW = 300, CCH = 300;
function renderCafe(el) {
  const c = cafeState();
  const MI = { coffee: '<circle cx="8" cy="9" r="4.5"/><circle cx="16" cy="15" r="4.5"/><path d="M6 7c2 1 3 3 2 5M14 13c2 1 3 3 2 5"/>', tea: '<path d="M4 20c0-8 6-14 16-16-1 10-7 16-16 16zM4 20l8-8"/>', bar: '<path d="M4 4h16l-8 9zM12 13v7M8 20h8"/>', juice: '<path d="M7 7h10l-1.5 14h-7zM12 7l3-5M7 11h10"/>' };
  el.innerHTML = `<div class="cafe-pg"><img class="cafe-grinder" src="${CAFE_IMG.grinder}" alt="">
  <div class="eyebrow" style="max-width:78%">専門技術：${CAFE_MODES.map(([k]) => `${SPEC[k === 'bar' ? 'cocktail' : k]} Lv${specLv(k === 'bar' ? 'cocktail' : k)}`).join('・')}</div>
  <h2 class="mk-h cafe-h">☕ カフェ・バーカウンター</h2>
  ${S.rest.open ? `<div class="tickets" id="kTickets" style="margin-top:8px">${ticketsHTML()}</div>` : ''}
  <div class="row" style="margin-top:12px;position:relative;z-index:1">${CAFE_MODES.map(([k, n]) => `<button class="btn ${c.mode === k ? 'on' : ''}" data-cm="${k}"><svg class="cm-ic" viewBox="0 0 24 24" aria-hidden="true">${MI[k]}</svg>${n}</button>`).join('')}</div>
  <div class="mk-scene cafe-scene"><canvas id="ccv"></canvas><div class="hud" id="cHud"></div></div>
  <div class="list cafe-ctl" id="cCtl"></div>
  <img class="cafe-latte" src="${CAFE_IMG.latte}" alt=""></div>`;
  el.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { c.mode = b.dataset.cm; renderCafe(el); });
  ccv = $('#ccv'); cctx = ccv.getContext('2d');
  const fit = () => { if (!ccv || !ccv.isConnected) return; const r = ccv.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); CCW = r.width; CCH = r.height; ccv.width = CCW * d; ccv.height = CCH * d; cctx.setTransform(d, 0, 0, d, 0, 0); };
  new ResizeObserver(fit).observe(ccv); fit();
  let last = null, lastAng = null, lastDir = null;
  ccv.addEventListener('pointerdown', e => { audioInit(); ccv.setPointerCapture(e.pointerId); const r = ccv.getBoundingClientRect(); last = [e.clientX - r.left, e.clientY - r.top, performance.now()]; lastAng = null; lastDir = null; if (c.mode === 'coffee' && c.co.stage === 'brew' && c.co.ground) UI.cafePour = true; });
  ccv.addEventListener('pointermove', e => {
    if (!last) return; const r = ccv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; const now = performance.now();
    const dx = x - last[0], dy = y - last[1]; const sp = Math.hypot(dx, dy) / Math.max(1, now - last[2]);
    const ang = Math.atan2(y - CCH / 2, x - CCW / 2); let drev = 0;
    if (lastAng != null) { let da = ang - lastAng; if (da > Math.PI) da -= 6.283; if (da < -Math.PI) da += 6.283; drev = Math.abs(da) / 6.283; }
    lastAng = ang; let rev = 0; if (lastDir && Math.hypot(dx, dy) > 3 && dx * lastDir[0] + dy * lastDir[1] < -4) rev = 1; if (Math.hypot(dx, dy) > 3) lastDir = [dx, dy];
    cafeGesture(drev, rev, sp); last = [x, y, now];
  });
  const up = () => { last = null; UI.cafePour = false; }; ccv.addEventListener('pointerup', up); ccv.addEventListener('pointercancel', up);
  cafeControls();
}
function cafeGesture(drev, rev, sp) {
  const c = cafeState();
  if (c.mode === 'coffee') {
    const co = c.co;
    if (co.stage === 'roast' && co.roasting) co.even = Math.min(1, co.even + drev * .25);
    if (co.stage === 'grind' && co.beans && co.gprog < 1) { co.gprog = Math.min(1, co.gprog + drev / Math.max(2, co.beans.g / 2.5)); if (sp > 1.2) co.fines = Math.min(1, co.fines + drev * .06); if (co.gprog >= 1) { co.ground = { g: co.beans.g, roast: co.beans.roast, even: co.beans.even, grind: co.grind, fines: co.fines }; toast('挽き終わった'); cafeControls(); } }
  } else if (c.mode === 'bar') {
    const b = c.bar; if (rev && sp > .9) b.shake += 1; else if (drev) b.stir += drev * 2; if (b.comp.mint && drev) b.muddle = Math.min(1, b.muddle + drev * .3);
  } else if (c.mode === 'juice') { c.bl.prog = Math.min(1.4, c.bl.prog + drev * .15); }
  else if (c.mode === 'tea' && c.te.steeping) c.te.t += drev * 4;
}
function cafeTick(dtr) {
  if (!ccv || !ccv.isConnected) return;
  const c = cafeState(); const dg = dtr * UI.speed;
  const co = c.co;
  if (co.roasting) {
    const pre = co.roast; co.roast += dg * co.heat * .00045; co.even = Math.max(0, co.even - dg * .0016);
    if (pre < .45 && co.roast >= .45) { toast('パチパチ…1ハゼ（浅煎りの目安）'); sfx('pop'); }
    if (pre < .72 && co.roast >= .72) { toast('ピチピチ…2ハゼ（深煎りの入口）'); sfx('pop'); }
    if (pre < 1 && co.roast >= 1) toast('⚠ 煙が出てきた！焦げ始めている');
  }
  if (co.stage === 'brew' && co.ground) {
    if (UI.cafePour) { const add = dtr * 22; co.poured += add; co.bed += add; }
    const drain = (2 + co.ground.grind * .8 - co.ground.fines * 1.2) * dg; const out = Math.min(co.bed, drain); co.bed -= out;
    if (co.poured > 0) { co.t += dg; const tf = clamp((co.kettle - 70) / 25, .2, 1.2); const k = (.004 + (10 - co.ground.grind) * .0011) * tf * (co.bed > 1 ? 1 : .18) * (1 + co.ground.fines * .5); co.ey += dg * k * (.28 - co.ey); }
  }
  const te = c.te; if (te.steeping && te.water > 0) { te.t += dg; const tau = (te.leaf === 'tea_green' ? 60 : 120) * clamp(95 / Math.max(50, te.temp), .7, 2); te.ex = 1 - Math.exp(-te.t / tau); }
  if (c.mode === 'juice' && UI.blending) c.bl.prog = Math.min(1.4, c.bl.prog + dtr * .25);
  drawCafe(cctx, performance.now() / 1000);
  UI._cafeAcc = (UI._cafeAcc || 0) + dtr; if (UI._cafeAcc > .3) { UI._cafeAcc = 0; cafeHud(); if (S.rest.open) refreshTickets(); }
}
function cafeHud() {
  const el = $('#cHud'); if (!el) return; const c = cafeState(); let h = '';
  if (c.mode === 'coffee') { const co = c.co; if (co.stage === 'roast') h = `<div class="chip">焙煎度 <b class="num">${roastName(co.roast)}</b>（${Math.round(co.roast * 100)}）</div><div class="chip">ムラ ${Math.round((1 - co.even) * 100)}%・ドラッグで豆を混ぜる</div>`; else if (co.stage === 'grind') h = `<div class="chip">挽き ${Math.round(co.gprog * 100)}%・円を描いてミルを回す</div>`; else h = `<div class="chip">注湯 <b class="num">${Math.round(co.poured)}ml</b>・ドリッパー内 ${Math.round(co.bed)}ml・抽出時間 ${Math.round(co.t)}秒</div><div class="chip">${co.poured ? '抽出率の目安：' + (co.ey < .17 ? '未抽出（酸っぱい）' : co.ey <= .23 ? '適正' : '過抽出（苦い）') : '画面を押している間お湯を注ぐ'}</div>`; }
  if (c.mode === 'tea') { const te = c.te; h = `<div class="chip">${ING[te.leaf].name} ${te.g}g・湯 ${te.water}ml・${te.temp}℃</div><div class="chip">蒸らし ${Math.round(te.t)}秒・濃さ ${Math.round(te.ex * 100)}%</div>`; }
  if (c.mode === 'bar') { const b = c.bar; const ml = Object.values(b.comp).reduce((a, v) => a + v, 0); h = `<div class="chip">合計 ${Math.round(ml)}ml・氷 ${b.ice}個</div><div class="chip">シェイク ${b.shake}・ステア ${r1(b.stir)}${b.comp.mint ? '・ミントを潰す ' + Math.round(b.muddle * 100) + '%' : ''}</div><div class="chip">左右に激しく振る＝シェイク／ゆっくり円＝ステア</div>`; }
  if (c.mode === 'juice') h = `<div class="chip">ブレンド ${Math.round(Math.min(1, c.bl.prog) * 100)}%</div><div class="chip">円を描くかボタン長押しで撹拌</div>`;
  el.innerHTML = h;
}
const roastName = r => r < .3 ? '生' : r < .5 ? '浅煎り' : r < .62 ? '中浅煎り' : r < .74 ? '中煎り' : r < .86 ? '深煎り' : r < 1 ? 'フレンチ' : '焦げ';
function cafeControls() {
  const el = $('#cCtl'); if (!el) return; const c = cafeState(); let h = '';
  const inv = id => Math.round(invAmt(id));
  if (c.mode === 'coffee') {
    const co = c.co;
    h += `<div class="row">${['roast', 'grind', 'brew'].map((s, i) => `<button class="btn ${co.stage === s ? 'on' : ''}" data-cs="${s}">${{ roast: '🫘', grind: '⚙️', brew: '☕' }[s]} ${i + 1}. ${{ roast: '焙煎', grind: '粉砕', brew: '抽出' }[s]}</button>`).join('')}</div>`;
    if (co.stage === 'roast') {
      h += `<div class="item"><div class="grow"><div class="t">コーヒー生豆</div><div class="s">在庫 ${inv('coffee_green')}g（専門店で購入）・焙煎中 ${Math.round(co.roastG)}g</div></div><button class="btn sm" data-c="addbean" ${inv('coffee_green') >= 20 && !co.roasting ? '' : 'disabled'}>20g入れる</button></div>
      <div class="item"><label for="rh" style="white-space:nowrap">火力</label><input type="range" id="rh" min="1" max="10" value="${co.heat}"><b class="num">${co.heat}</b></div>
      <div class="row"><button class="btn ${co.roasting ? 'hot' : 'pri'}" data-c="roast" ${co.roastG ? '' : 'disabled'}>${co.roasting ? '焙煎を止めて冷ます' : '焙煎スタート'}</button></div>`;
      if (co.beans) h += `<p class="muted" style="margin:0">焙煎済み：${Math.round(co.beans.g)}g・${roastName(co.beans.roast)}・ムラ${Math.round((1 - co.beans.even) * 100)}%</p>`;
    } else if (co.stage === 'grind') {
      h += `<div class="item"><label for="gs" style="white-space:nowrap">挽き目</label><input type="range" id="gs" min="1" max="10" value="${co.grind}" ${co.gprog > 0 ? 'disabled' : ''}><b class="num">${co.grind <= 3 ? '細挽き' : co.grind <= 6 ? '中挽き' : '粗挽き'}</b></div><p class="muted" style="margin:0">${co.beans ? `豆 ${Math.round(co.beans.g)}g。キャンバス上で円を描いてミルを回す。速く回しすぎると微粉が増える。` : '先に焙煎してください'}</p>`;
    } else {
      h += `<div class="item"><label for="kt" style="white-space:nowrap">お湯の温度</label><input type="range" id="kt" min="80" max="98" value="${co.kettle}"><b class="num">${co.kettle}℃</b></div>
      <p class="muted" style="margin:0">${co.ground ? `粉 ${Math.round(co.ground.g)}g。目安：粉の15〜16倍のお湯（約${Math.round(co.ground.g * 15.5)}ml）を、何回かに分けて注ぐ。` : '先に豆を挽いてください'}</p>
      <div class="row"><button class="btn on" data-hold="pour">🫖 長押しで注ぐ</button><button class="btn sm" data-c="milk" ${inv('milk') ? '' : 'disabled'}>牛乳 +60ml</button><button class="btn sm" data-c="sugarC" ${inv('sugar') ? '' : 'disabled'}>砂糖 +5g</button></div><div class="row"><button class="btn pri cafe-done" data-c="brewdone" ${co.poured > 30 ? '' : 'disabled'}>☕ 抽出完了</button></div>`;
    }
  } else if (c.mode === 'tea') {
    const te = c.te;
    h += `<div class="row">${['tea_black', 'tea_green'].map(l => `<button class="btn sm ${te.leaf === l ? 'on' : ''}" data-leaf="${l}">${ING[l].name}（${inv(l)}g）</button>`).join('')}</div>
    <div class="item"><label for="tg">茶葉</label><input type="range" id="tg" min="1" max="8" value="${te.g}"><b class="num">${te.g}g</b></div>
    <div class="item"><label for="tt">湯温</label><input type="range" id="tt" min="60" max="100" value="${te.temp}"><b class="num">${te.temp}℃</b></div>
    <div class="row"><button class="btn pri" data-c="steep" ${te.steeping || inv(te.leaf) < te.g ? 'disabled' : ''}>お湯200mlを注いで蒸らす</button><button class="btn" data-c="lift" ${te.steeping ? '' : 'disabled'}>茶葉を引き上げる</button><button class="btn sm" data-c="milkT" ${inv('milk') ? '' : 'disabled'}>牛乳 +40ml</button><button class="btn sm" data-c="sugarT" ${inv('sugar') ? '' : 'disabled'}>砂糖 +5g</button></div>
    <p class="muted" style="margin:0">目安：紅茶は95〜100℃で3〜4分、緑茶は70〜80℃で1〜2分（ゲーム内時間）。</p>`;
  } else if (c.mode === 'bar') {
    const b = c.bar;
    const liq = [...new Set(['gin', 'rum', 'vodka', 'whisky', 'cassis', 'peachliq', 'tonic', 'soda', 'gingerale', 'cola', ...Object.values(ING).filter(I => I.kind === 'drink' && (I.cat === '酒類' || I.cat === '飲料材料') && I.unit === 'ml' && invAmt(I.id) > 0).map(I => I.id)])].filter(id => ING[id] && (invAmt(id) > 0 || ['gin', 'rum', 'vodka', 'tonic', 'soda'].includes(id))).concat(invAmt('cream') > 0 ? ['cream'] : []);
    h += `<div class="list">${liq.map(id => `<div class="ing">${swHTML(id)}<div class="nm">${ING[id].name}<small>在庫${inv(id)}ml・投入${Math.round(b.comp[id] || 0)}ml</small></div><div class="acts"><button class="btn sm" data-bar="${id}" data-ml="15" ${inv(id) ? '' : 'disabled'}>+15</button><button class="btn sm" data-bar="${id}" data-ml="45" ${inv(id) ? '' : 'disabled'}>+45</button></div></div>`).join('')}</div>
    <div class="row"><button class="btn sm" data-c="lime" ${inv('lime') ? '' : 'disabled'}>ライムを搾る</button><button class="btn sm" data-c="lemon" ${inv('lemon') ? '' : 'disabled'}>レモンを搾る</button><button class="btn sm" data-c="orangeB" ${inv('orange') ? '' : 'disabled'}>オレンジを搾る</button><button class="btn sm" data-c="sugarB" ${inv('sugar') ? '' : 'disabled'}>砂糖 小さじ</button><button class="btn sm" data-c="mint" ${inv('mint') >= 3 ? '' : 'disabled'}>ミント 3g</button><button class="btn sm" data-c="ice">氷 +3</button><button class="btn sm hot" data-c="reset">捨てる</button></div>
    <div class="row"><button class="btn pri" data-c="pour">グラスに注いで完成</button></div>`;
  } else {
    const bl = c.bl;
    h += `<div class="row">${[...new Set(['strawberry', 'banana', 'orange', 'lemon', ...Object.values(ING).filter(I => I.cat === '果物' && invAmt(I.id) > 0).map(I => I.id)])].map(id => `<button class="btn sm" data-fr="${id}" ${inv(id) ? '' : 'disabled'}>${ING[id].name}（${inv(id)}）</button>`).join('')}</div>
    <div class="row">${[['milk', 100], ['yogurt', 80], ['honey', 7], ['sugar', 5], ['water', 50], ['soda', 100], ['matcha', 2], ['cocoa', 8]].map(([id, ml]) => `<button class="btn sm" data-ad="${id}" data-ml="${ml}" ${id === 'water' || inv(id) ? '' : 'disabled'}>${ING[id].name} +${ml}</button>`).join('')}<button class="btn sm" data-c="iceJ">氷 +3</button></div>
    <p class="muted" style="margin:0">ジャー：${Object.entries(bl.comp).map(([k, v]) => `${ING[k].name}${Math.round(v)}g`).join('・') || '空'}${bl.ice ? `・氷${bl.ice}個` : ''}</p>
    <div class="row"><button class="btn" data-hold="blend">長押しでブレンド</button><button class="btn sm hot" data-c="resetJ">捨てる</button><button class="btn pri" data-c="pourJ" ${Object.keys(bl.comp).length ? '' : 'disabled'}>グラスに注いで完成</button></div>`;
  }
  el.innerHTML = h;
  const re = () => cafeControls();
  el.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { c.co.stage = b.dataset.cs; re(); });
  el.querySelectorAll('[data-leaf]').forEach(b => b.onclick = () => { if (!c.te.steeping) c.te.leaf = b.dataset.leaf; re(); });
  const rng = (id, f) => { const r = el.querySelector('#' + id); if (r) r.oninput = () => { f(+r.value); r.nextElementSibling.textContent = id === 'gs' ? (+r.value <= 3 ? '細挽き' : +r.value <= 6 ? '中挽き' : '粗挽き') : id === 'kt' || id === 'tt' ? r.value + '℃' : id === 'tg' ? r.value + 'g' : r.value; }; };
  rng('rh', v => c.co.heat = v); rng('gs', v => c.co.grind = v); rng('kt', v => c.co.kettle = v); rng('tg', v => c.te.g = v); rng('tt', v => c.te.temp = v);
  el.querySelectorAll('[data-hold]').forEach(b => { const on = e => { e.preventDefault(); audioInit(); if (b.dataset.hold === 'pour') UI.cafePour = true; else UI.blending = true; }; const off = () => { UI.cafePour = false; UI.blending = false; }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); });
  el.querySelectorAll('[data-bar]').forEach(b => b.onclick = () => { const id = b.dataset.bar; const t = invTake(id, +b.dataset.ml); if (t) { c.bar.comp[id] = (c.bar.comp[id] || 0) + t.got; sfx('pour'); } re(); });
  el.querySelectorAll('[data-fr]').forEach(b => b.onclick = () => { const id = b.dataset.fr; const t = invTake(id, 1); if (t) c.bl.comp[id] = (c.bl.comp[id] || 0) + (ING[id].unitW || 100) * (id === 'orange' || id === 'lemon' ? .55 : .95); re(); });
  el.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => { const id = b.dataset.ad; const ml = +b.dataset.ml; if (id !== 'water') { const t = invTake(id, ml); if (!t) return; } c.bl.comp[id] = (c.bl.comp[id] || 0) + ml; re(); });
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => cafeAct(b.dataset.c));
}
function cafeAct(a) {
  const c = cafeState(); const co = c.co, te = c.te, bar = c.bar, bl = c.bl;
  const take = (id, n) => invTake(id, n);
  if (a === 'addbean') { if (take('coffee_green', 20)) { co.roastG += 20; co.roast = Math.min(co.roast, .05); co.even = 1; } }
  if (a === 'roast') { if (co.roasting) { co.roasting = false; co.beans = { g: co.roastG * (1 - .18 * Math.min(1, co.roast)), roast: co.roast, even: co.even }; co.roastG = 0; co.roast = 0; co.stage = 'grind'; co.gprog = 0; co.fines = 0; co.ground = null; addSpec('coffee', 4); toast(`${roastName(co.beans.roast)}の豆ができた`); } else co.roasting = true; }
  if (a === 'milk') { if (take('milk', 60)) co.milk = (co.milk || 0) + 60; }
  if (a === 'sugarC') { if (take('sugar', 5)) co.sugar = (co.sugar || 0) + 5; }
  if (a === 'brewdone') return finishCoffee();
  if (a === 'steep') { if (take(te.leaf, te.g)) { te.water = 200; te.t = 0; te.ex = 0; te.steeping = true; te.milk = 0; te.sugar = 0; } }
  if (a === 'milkT') { if (take('milk', 40)) te.milk = (te.milk || 0) + 40; }
  if (a === 'sugarT') { if (take('sugar', 5)) te.sugar = (te.sugar || 0) + 5; }
  if (a === 'lift') return finishTea();
  if (a === 'orangeB') { if (take('orange', 1)) bar.comp.orange = (bar.comp.orange || 0) + 90; }
  if (a === 'lime' || a === 'lemon') { if (take(a, 1)) bar.comp[a] = (bar.comp[a] || 0) + (a === 'lime' ? 25 : 35) * (.85 + Math.random() * .3); }
  if (a === 'sugarB') { if (take('sugar', 4)) bar.comp.sugar = (bar.comp.sugar || 0) + 4; }
  if (a === 'mint') { if (take('mint', 3)) bar.comp.mint = (bar.comp.mint || 0) + 3; }
  if (a === 'ice') bar.ice += 3;
  if (a === 'reset') c.bar = { comp: {}, ice: 0, shake: 0, stir: 0, muddle: 0 };
  if (a === 'pour') return finishCocktail();
  if (a === 'iceJ') bl.ice += 3;
  if (a === 'resetJ') c.bl = { comp: {}, prog: 0, ice: 0 };
  if (a === 'pourJ') return finishJuice();
  cafeControls();
}
const bell = (x, lo, hi) => { if (x >= lo && x <= hi) return 1; const tol = Math.max(hi - lo, Math.abs(lo) * .5, 1e-3) * .8; return clamp(1 - (x < lo ? lo - x : x - hi) / tol, 0, 1); };
function compTaste(comp, total) { const v = V0(); for (const k in comp) { const I = ING[k]; if (!I) continue; for (let d = 0; d < 8; d++) v[d] += comp[k] * I.taste[d]; } return v.map(x => x / Math.max(1, total)); }
function finishCoffee() {
  const c = cafeState(); const co = c.co; const gr = co.ground; if (!gr) return;
  const ml = co.poured - gr.g * 2; const tds = gr.g * co.ey / Math.max(30, ml); const ey = co.ey;
  const milk = co.milk || 0, sugar = co.sugar || 0;
  const r = gr.roast;
  const cv = V0();
  cv[2] = clamp((.7 - r) * 1.6, 0, 1) * (ey < .18 ? 1.6 : 1) * (tds / .013);
  cv[3] = (r * .9 + (ey > .22 ? (ey - .22) * 25 : 0) + (r > 1 ? (r - 1) * 6 : 0)) * (tds / .013);
  cv[6] = clamp(tds / .013, 0, 2) * .9 + milk / 100;
  cv[7] = (bell(r, .5, .82) * 1.2 + .2) * gr.even * (1 - gr.fines * .3);
  cv[0] = sugar * 25 / (ml + milk) + milk * .4 / (ml + milk) + (r > .45 && r < .7 ? .15 : 0);
  const d = { kind: 'coffee', comp: { coffee_green: gr.g, water: ml, ...(milk ? { milk } : {}), ...(sugar ? { sugar } : {}) }, ml: ml + milk, T: co.kettle - 10 - milk * .25, c: cv, method: 'drip',
    tech: (bell(ey, .18, .22) * .5 + bell(tds, .0115, .0145) * .3 + gr.even * .1 + (1 - gr.fines) * .1), info: `抽出率 ${(ey * 100).toFixed(1)}%・濃度 TDS ${(tds * 100).toFixed(2)}%・${roastName(r)}`,
    aromaQ: cv[7] * clamp(tds / .012, 0, 1), body: bell(tds, .011, .015), bal: (1 - Math.min(1, Math.abs(cv[2] - cv[3] * .5) * .6)) * bell(ey, .17, .23), spec: 'coffee' };
  c.co = null; cafeState(); c.co.stage = 'roast';
  drinkResult(d);
}
function finishTea() {
  const c = cafeState(); const te = c.te; te.steeping = false;
  const green = te.leaf === 'tea_green'; const ideal = green ? [60, 120] : [150, 240]; const itemp = green ? [70, 80] : [94, 100];
  const strength = te.g / 200 / (green ? .017 : .014) * te.ex;
  const over = Math.max(0, te.t / ideal[1] - 1) + (green && te.temp > 85 ? (te.temp - 85) / 10 : 0);
  const cv = V0();
  cv[3] = strength * .3 + over * .9; cv[7] = strength * (green ? .9 : 1.1) * bell(te.temp, itemp[0] - 8, itemp[1] + 3); cv[4] = green ? strength * .6 * (te.temp < 85 ? 1 : .6) : .1;
  const milk = te.milk || 0, sugar = te.sugar || 0; cv[6] = milk / 120 + strength * .2; cv[0] = sugar * 25 / (200 + milk) + milk * .4 / (200 + milk);
  const d = { kind: 'tea', leaf: te.leaf, comp: { [te.leaf]: te.g, water: 200, ...(milk ? { milk } : {}), ...(sugar ? { sugar } : {}) }, ml: 190 + milk, T: te.temp - 8 - milk * .3, c: cv, method: 'steep',
    tech: bell(te.t, ideal[0], ideal[1]) * .45 + bell(te.temp, itemp[0], itemp[1]) * .35 + bell(te.g, green ? 3 : 2.5, green ? 4.5 : 3.5) * .2, info: `蒸らし${Math.round(te.t)}秒・${te.temp}℃・茶葉${te.g}g`, aromaQ: cv[7], body: bell(strength, .8, 1.25), bal: 1 - clamp(over, 0, 1), spec: 'tea' };
  c.te = null; cafeState(); drinkResult(d);
}
function finishCocktail() {
  const c = cafeState(); const b = c.bar; const base = Object.values(b.comp).reduce((a, v) => a + v, 0);
  if (base < 20) return toast('量が少なすぎます');
  const method = b.shake >= 8 ? 'shake' : b.stir >= 3 ? 'stir' : 'build';
  const dil = b.ice ? (method === 'shake' ? .28 : method === 'stir' ? .18 : .1) * Math.min(1, b.ice / 4) : 0;
  const T = b.ice ? (method === 'shake' ? -2 : method === 'stir' ? 1 : 4) + (b.ice < 3 ? 8 : 0) : 20;
  const ml = base * (1 + dil); const alc = Object.keys(b.comp).reduce((a, k) => a + b.comp[k] * (ING[k].abv || 0), 0); const abv = alc / ml;
  const cv = compTaste(b.comp, ml); if (b.comp.mint) cv[7] += b.muddle * .6 - (method === 'shake' ? 0 : 0);
  cv[5] += abv * 3; // alcohol burn
  const fizz = (b.comp.tonic || 0) + (b.comp.soda || 0) + (b.comp.gingerale || 0);
  const flat = fizz && method === 'shake' ? .5 : 0;
  const d = { kind: 'cocktail', comp: { ...b.comp, ...(b.ice ? { ice: b.ice * 25 } : {}) }, ml, T, c: cv, method, abv,
    tech: (bell(abv, fizz ? .06 : .14, fizz ? .13 : .26) * .35 + bell(T, -4, 6) * .25 + bell(dil, .08, .3) * .2 + (1 - flat) * .2), info: `${{ shake: 'シェイク', stir: 'ステア', build: 'ビルド' }[method]}・アルコール度数 ${(abv * 100).toFixed(1)}%・${Math.round(T)}℃${flat ? '・炭酸が抜けた' : ''}`,
    aromaQ: cv[7], body: 1 - Math.abs(cv[0] - cv[2] * .9) / 3, bal: bell(cv[0] / Math.max(.05, cv[2]), .5, 1.6), spec: 'cocktail' };
  c.bar = { comp: {}, ice: 0, shake: 0, stir: 0, muddle: 0 }; drinkResult(d);
}
function finishJuice() {
  const c = cafeState(); const bl = c.bl; const base = Object.values(bl.comp).reduce((a, v) => a + v, 0);
  const ml = base + bl.ice * 20 * Math.min(1, bl.prog); const cv = compTaste(bl.comp, ml);
  const T = bl.ice ? 4 : 10; const smooth = Math.min(1, bl.prog);
  const d = { kind: 'juice', comp: { ...bl.comp, ...(bl.ice ? { ice: bl.ice * 20 } : {}) }, ml, T, c: cv, method: 'blend',
    tech: smooth * .5 + bell(cv[0], 1.2, 3.2) * .25 + (bl.ice ? .25 : .1), info: `なめらかさ ${Math.round(smooth * 100)}%・${Math.round(ml)}ml`, aromaQ: cv[7] / 2, body: smooth, bal: bell(cv[0] / Math.max(.1, cv[2]), 1.2, 6), spec: 'juice' };
  c.bl = { comp: {}, prog: 0, ice: 0 }; drinkResult(d);
}
function evaluateDrink(d) {
  const c = d.c;
  let taste = 30 * (.4 * d.bal + .35 * clamp(d.body, 0, 1) + .25 * clamp(1 - Math.max(0, c[3] - (d.kind === 'coffee' ? 1.4 : .5)) * .8, 0, 1));
  if (d.kind === 'coffee' && c[2] > 1.2) taste -= 6;
  const hot = d.kind === 'coffee' || d.kind === 'tea';
  const texture = 20 * (hot ? bell(d.T, 60, 85) : bell(d.T, -4, 8)) * (d.kind === 'juice' ? .5 + .5 * clamp(d.body, 0, 1) : 1);
  const aroma = 15 * clamp(d.aromaQ / (d.kind === 'cocktail' ? .9 : 1), 0, 1);
  const tech = 15 * clamp(d.tech, 0, 1) + specLv(d.spec) * .2;
  let match = null; for (const r of DRINKS) if (r.kind === d.kind && r.chk(d)) { match = r; break; }
  const look = 15 * (.6 + .2 * (d.comp.mint || d.comp.lime || d.comp.lemon ? 1 : 0) + .2 * (d.kind === 'juice' ? clamp(d.body, 0, 1) : 1));
  const cls = match ? '定番ドリンク' : 'オリジナルドリンク';
  const creat = match ? 1.5 : 3.5 + Math.min(1.5, Object.keys(d.comp).length * .25);
  const SVd = severeAdj({ taste, texture, aroma, look, tech: Math.min(15, tech) }, 3, 100, []);   // シビアな点（sim.js）
  let total = SVd.taste + SVd.texture + SVd.aroma + SVd.look + SVd.tech + creat;
  const name = match ? match.name : ({ coffee: 'オリジナルコーヒー', tea: 'オリジナルティー', cocktail: 'オリジナルカクテル', juice: 'オリジナルジュース' }[d.kind]);
  const cost = Object.keys(d.comp).reduce((a, k) => a + d.comp[k] * unitCost(k), 0);
  return { drink: 1, kind: d.kind, total: Math.round(clamp(total, 0, 100)), sub: { taste: SVd.taste, texture: SVd.texture, aroma: SVd.aroma, look: SVd.look, tech: SVd.tech, creat }, cls, match: match ? match.id : null, matchScore: 1, name, c, W: d.ml, temp: d.T, ingG: d.comp, f: { meth: {}, ingG: d.comp }, notes: [d.info], unsafe: [], meatG: 0, vegG: 0, cost, avgQ: 3, soup: false, d };
}
function drawGlassSnapshot(d, w = 360, h = 240) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(woodTex(512, 512), 0, 0, w, h); g.fillStyle = 'rgba(20,12,6,.35)'; g.fillRect(0, 0, w, h);
  drawVessel(g, w / 2, h * .55, h * .38, d);
  return c;
}
function drinkColor(d) {
  if (d.kind === 'coffee') return mixc([60, 32, 18], [196, 150, 110], clamp((d.comp.milk || 0) / (d.ml || 1) * 2.2, 0, .9));
  if (d.kind === 'tea') return d.leaf === 'tea_green' ? [168, 178, 90] : mixc([150, 60, 26], [205, 160, 120], clamp((d.comp.milk || 0) / (d.ml || 1) * 2.5, 0, .9));
  const cc = compCol(Object.fromEntries(Object.entries(d.comp).filter(([k]) => k !== 'ice')));
  return d.kind === 'cocktail' ? mixc(cc, [230, 238, 240], .35) : cc;
}
function drawVessel(g, cx, cy, sz, d) {
  const col = drinkColor(d); const hot = d.kind === 'coffee' || d.kind === 'tea';
  g.save(); g.translate(cx, cy);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(6, sz * 1.02, sz * .9, sz * .16, 0, 0, 7); g.fill();
  if (hot) {
    g.fillStyle = '#f2f0ec'; g.beginPath(); g.ellipse(0, sz * .98, sz * .95, sz * .2, 0, 0, 7); g.fill();
    g.fillStyle = '#fbfaf7'; rrect(g, -sz * .55, -sz * .2, sz * 1.1, sz * 1.05, sz * .25); g.fill();
    g.strokeStyle = '#fbfaf7'; g.lineWidth = sz * .12; g.beginPath(); g.arc(sz * .62, sz * .3, sz * .22, -1.3, 1.3); g.stroke();
    g.fillStyle = rgb(col); g.beginPath(); g.ellipse(0, -sz * .18, sz * .5, sz * .14, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-sz * .15, -sz * .2, sz * .18, sz * .04, 0, 0, 7); g.fill();
  } else {
    const gw = d.kind === 'cocktail' && d.method === 'shake' && !d.comp.soda ? sz * .9 : sz * .6;
    const top = -sz * .7, bot = sz * .9;
    g.fillStyle = 'rgba(220,235,240,.12)'; g.beginPath(); g.moveTo(-gw / 2, top); g.lineTo(gw / 2, top); g.lineTo(gw * .42, bot); g.lineTo(-gw * .42, bot); g.closePath(); g.fill();
    const lvl = top + sz * .25;
    g.fillStyle = rgb(col, d.kind === 'cocktail' ? .55 : .92); g.beginPath(); g.moveTo(-gw * .48, lvl); g.lineTo(gw * .48, lvl); g.lineTo(gw * .42, bot - 4); g.lineTo(-gw * .42, bot - 4); g.closePath(); g.fill();
    const ice = Math.round((d.comp.ice || 0) / 25); for (let i = 0; i < Math.min(ice, 6); i++) { g.fillStyle = 'rgba(240,250,255,.45)'; rrect(g, -gw * .35 + (i % 3) * gw * .24, lvl + 6 + Math.floor(i / 3) * sz * .3, sz * .22, sz * .22, 4); g.fill(); }
    if (d.comp.mint) { g.fillStyle = '#3faa52'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-gw * .2 + i * gw * .13, lvl - 4, 7, 3.5, i, 0, 7); g.fill(); } }
    if (d.comp.lime || d.comp.lemon) { g.fillStyle = d.comp.lime ? '#8cc04a' : '#f2dc4a'; g.beginPath(); g.arc(gw * .48, top + 4, sz * .16, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,230,.7)'; g.beginPath(); g.arc(gw * .48, top + 4, sz * .12, 0, 7); g.fill(); }
    if ((d.comp.soda || d.comp.tonic || d.comp.gingerale) && d.method !== 'shake') for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc((Math.random() - .5) * gw * .7, lvl + Math.random() * (bot - lvl), 1.3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-gw / 2, top); g.lineTo(-gw * .42, bot); g.lineTo(gw * .42, bot); g.lineTo(gw / 2, top); g.stroke();
  }
  g.restore();
}
function drawCafe(g, t) {
  if (!g) return; const c = cafeState(); const W = CCW, H = CCH;
  if (!CAFE_BG.complete) { g.drawImage(woodTex(512, 512), 0, 0, W, H); g.fillStyle = 'rgba(15,10,6,.45)'; g.fillRect(0, 0, W, H); }
  else { g.drawImage(CAFE_BG, 0, 0, W, H); if (!(c.mode === 'coffee' && c.co.stage === 'brew')) { g.fillStyle = 'rgba(20,12,6,.55)'; g.fillRect(0, 0, W, H); } }
  const s = Math.min(W, H) / 300;
  if (c.mode === 'coffee') {
    const co = c.co;
    if (co.stage === 'roast') {
      flameRing(g, W / 2, H * .62, 60 * s, 22 * s, co.roasting ? co.heat : 0, t);
      g.fillStyle = '#2b2e31'; g.beginPath(); g.ellipse(W / 2, H * .55, 110 * s, 52 * s, 0, 0, 7); g.fill(); g.fillStyle = '#3b3f43'; g.beginPath(); g.ellipse(W / 2, H * .53, 100 * s, 46 * s, 0, 0, 7); g.fill();
      const n = Math.round(co.roastG * 6); const R = mulberry(5);
      const bc = co.roast < .3 ? mixc([150, 168, 110], [200, 170, 90], co.roast / .3) : co.roast < .6 ? mixc([200, 170, 90], [140, 82, 40], (co.roast - .3) / .3) : co.roast < 1 ? mixc([140, 82, 40], [50, 28, 18], (co.roast - .6) / .4) : [25, 18, 15];
      for (let i = 0; i < n; i++) { const a = R() * 6.283 + (co.roasting ? t * .8 : 0) * (R() > .5 ? 1 : -1) * .2, r = Math.sqrt(R()) * 85 * s; const x = W / 2 + Math.cos(a) * r, y = H * .53 + Math.sin(a) * r * .45; const v = (R() - .5) * (1 - co.even) * .6; g.fillStyle = rgb(shade(bc, v)); g.beginPath(); g.ellipse(x, y, 5 * s, 3.6 * s, a, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 3 * s, y); g.lineTo(x + 3 * s, y); g.stroke(); }
      if (co.roasting && co.roast > .7) for (let i = 0; i < 2; i++) if (Math.random() < .5) heroParts.length < 0 || 0;
      if (co.beans) { g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `${12 * s}px sans-serif`; }
    } else if (co.stage === 'grind') {
      g.fillStyle = '#5a3a24'; rrect(g, W / 2 - 50 * s, H * .35, 100 * s, 110 * s, 8 * s); g.fill(); g.fillStyle = '#7a5234'; rrect(g, W / 2 - 40 * s, H * .35 + 70 * s, 80 * s, 30 * s, 4 * s); g.fill();
      g.fillStyle = '#9aa0a4'; g.beginPath(); g.ellipse(W / 2, H * .33, 42 * s, 12 * s, 0, 0, 7); g.fill();
      const ang = (co.gprog * Math.max(2, (co.beans ? co.beans.g : 20) / 2.5)) * 6.283;
      g.strokeStyle = '#c9ced1'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(W / 2, H * .3); g.lineTo(W / 2 + Math.cos(ang) * 60 * s, H * .3 + Math.sin(ang) * 18 * s); g.stroke();
      g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(W / 2 + Math.cos(ang) * 60 * s, H * .3 + Math.sin(ang) * 18 * s, 8 * s, 0, 7); g.fill();
      if (co.gprog > 0) { g.fillStyle = '#4a2c1a'; g.beginPath(); g.ellipse(W / 2, H * .35 + 92 * s, 30 * s * co.gprog + 4, 8 * s, 0, 0, 7); g.fill(); }
    } else {
      // scene already shows kettle, dripper and cup; animate pouring, bed and drips on top
      const dx = W * .52, dy = H * .44;
      if (UI.cafePour) { g.strokeStyle = 'rgba(225,238,245,.85)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W * .64, H * .2); g.quadraticCurveTo(W * .58, H * .24, dx, dy - H * .1); g.stroke(); for (let i = 0; i < 3; i++) addCafeSteam(dx + (Math.random() - .5) * 30, dy - H * .1); }
      if (co.ground) { const lv = clamp(co.bed / 300, 0, 1); g.fillStyle = `rgba(70,36,16,${.55 + lv * .35})`; g.beginPath(); g.ellipse(dx, dy - H * .085, W * (.1 + lv * .04), H * .022, 0, 0, 7); g.fill(); }
      if (co.bed > 1) { g.fillStyle = 'rgba(70,35,15,.9)'; g.fillRect(dx - 1.5, H * .63, 3, H * .05 + Math.sin(t * 20) * 3); }
      if (co.poured > 0) { const f = clamp(co.poured / 350, 0, 1); g.fillStyle = rgb(mixc([120, 70, 30], [40, 20, 10], f), .5 + f * .4); g.beginPath(); g.ellipse(W * .52, H * .675, W * .085, H * .016, 0, 0, 7); g.fill(); }
      drawCafeSteam(g);
    }
  } else if (c.mode === 'tea') {
    const te = c.te; const col = te.leaf === 'tea_green' ? mixc([220, 230, 200], [150, 168, 70], te.ex) : mixc([235, 225, 210], [150, 60, 26], te.ex);
    g.fillStyle = 'rgba(230,240,245,.15)'; g.beginPath(); g.ellipse(W / 2, H * .5, 90 * s, 80 * s, 0, 0, 7); g.fill();
    if (te.water) { g.fillStyle = rgb(col, .85); g.beginPath(); g.ellipse(W / 2, H * .56, 84 * s, 66 * s, 0, 0, 7); g.fill(); const R = mulberry(3); for (let i = 0; i < te.g * 10; i++) { const a = R() * 6.283 + t * (te.steeping ? .6 : 0), r = R() * 60 * s; g.fillStyle = te.leaf === 'tea_green' ? '#4a6a22' : '#3a1a0a'; g.beginPath(); g.ellipse(W / 2 + Math.cos(a) * r, H * .58 + Math.sin(a) * r * .7, 4 * s, 2 * s, a, 0, 7); g.fill(); } }
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.ellipse(W / 2, H * .5, 90 * s, 80 * s, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(W / 2 + 88 * s, H * .45); g.quadraticCurveTo(W / 2 + 130 * s, H * .4, W / 2 + 140 * s, H * .3); g.stroke();
  } else if (c.mode === 'bar') {
    const b = c.bar; const ml = Object.values(b.comp).reduce((a, v) => a + v, 0);
    const shakeOff = b._lastShake !== b.shake ? (b._lastShake = b.shake, 8) : 0;
    g.save(); g.translate(W / 2 + (Math.random() - .5) * shakeOff * s, H * .5);
    g.fillStyle = 'rgba(220,235,240,.14)'; g.beginPath(); g.moveTo(-45 * s, -95 * s); g.lineTo(45 * s, -95 * s); g.lineTo(38 * s, 95 * s); g.lineTo(-38 * s, 95 * s); g.closePath(); g.fill();
    if (ml > 0) { const lv = clamp(ml / 260, .05, 1); const col = compCol(b.comp); g.fillStyle = rgb(mixc(col, [230, 238, 240], .35), .6); g.beginPath(); g.moveTo(-(38 + 7 * lv) * s, (95 - 190 * lv) * s); g.lineTo((38 + 7 * lv) * s, (95 - 190 * lv) * s); g.lineTo(38 * s, 93 * s); g.lineTo(-38 * s, 93 * s); g.closePath(); g.fill(); }
    for (let i = 0; i < Math.min(b.ice, 9); i++) { g.fillStyle = 'rgba(240,250,255,.45)'; rrect(g, -30 * s + (i % 3) * 21 * s, 60 * s - Math.floor(i / 3) * 24 * s, 18 * s, 18 * s, 3); g.fill(); }
    if (b.comp.mint) for (let i = 0; i < 5; i++) { g.fillStyle = rgb(mixc([63, 170, 82], [40, 90, 40], b.muddle)); g.beginPath(); g.ellipse(-20 * s + i * 10 * s, 80 * s, 7 * s, 3 * s, i, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-45 * s, -95 * s); g.lineTo(-38 * s, 95 * s); g.lineTo(38 * s, 95 * s); g.lineTo(45 * s, -95 * s); g.stroke();
    g.restore();
  } else {
    const bl = c.bl; const base = Object.values(bl.comp).reduce((a, v) => a + v, 0);
    g.fillStyle = '#2b2e31'; rrect(g, W / 2 - 55 * s, H * .78, 110 * s, 40 * s, 8 * s); g.fill();
    g.fillStyle = 'rgba(220,235,240,.14)'; g.beginPath(); g.moveTo(W / 2 - 60 * s, H * .12); g.lineTo(W / 2 + 60 * s, H * .12); g.lineTo(W / 2 + 45 * s, H * .78); g.lineTo(W / 2 - 45 * s, H * .78); g.closePath(); g.fill();
    if (base > 0) {
      const lv = clamp(base / 450, .08, .95); const col = compCol(bl.comp); const top = H * .78 - lv * H * .6;
      g.fillStyle = rgb(col, .25 + Math.min(1, bl.prog) * .7); g.fillRect(W / 2 - 47 * s, top, 94 * s, H * .78 - top);
      if (bl.prog < .9) { const R = mulberry(((t * (UI.blending ? 8 : 0)) | 0) + 1); for (const k in bl.comp) { const I = ING[k]; if (I.cat !== '果物') continue; for (let i = 0; i < 6 * (1 - bl.prog); i++) { g.fillStyle = I.col; g.beginPath(); g.arc(W / 2 + (R() - .5) * 80 * s, top + R() * (H * .78 - top), (6 - bl.prog * 4) * s, 0, 7); g.fill(); } } }
    }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 60 * s, H * .12); g.lineTo(W / 2 - 45 * s, H * .78); g.lineTo(W / 2 + 45 * s, H * .78); g.lineTo(W / 2 + 60 * s, H * .12); g.stroke();
  }
}
function drinkResult(d) {
  const ev = evaluateDrink(d); UI.lastEval = ev;
  addSpec(d.spec, Math.round(ev.total / 6)); S.drinks = (S.drinks || 0) + 1;
  if (ev.match) { S.discovered[ev.match] = Math.max(S.discovered[ev.match] || 0, ev.total); }
  const snap = drawGlassSnapshot(d); let img = ''; try { img = drawGlassSnapshot(d, 240, 150).toDataURL('image/jpeg', .7); } catch (e) { } ev.img = img;
  const sub = [['味', ev.sub.taste, 30], ['温度・口当たり', ev.sub.texture, 20], ['香り', ev.sub.aroma, 15], ['見た目', ev.sub.look, 15], ['技術', ev.sub.tech, 15], ['独創性', ev.sub.creat, 5]];
  const canServe = S.rest.open && S.rest.cust.length;
  const b = modal(`<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">ドリンク完成</div><span class="pill ${ev.match ? 'ok' : 'warn'}">${ev.cls}</span></div><div class="big num">${ev.total}<span style="font-size:18px">/100</span></div></div><div id="snapHost" style="border-radius:12px;overflow:hidden"></div>
    <label class="muted" for="dname" style="font-size:12px">名前</label><input type="text" id="dname" maxlength="24" value="${esc(ev.name)}">
    <div class="score">${sub.map(([n, v, m]) => `<span>${n}</span><div class="tr"><i style="width:${v / m * 100}%"></i></div><span class="num">${r1(v)}/${m}</span>`).join('')}</div>
    <p class="muted" style="margin:0">${esc(d.info)}・${Math.round(d.ml)}ml・${Math.round(d.T)}℃・原価 ${yen(ev.cost)}</p>
    <div class="row"><button class="btn" data-x="save">レシピとして保存</button>${canServe ? S.rest.cust.map((c, i) => `<button class="btn pri" data-serve="${i}">${esc(c.name)}に提供</button>`).join('') : ''}${S.contest === 'drink' ? '<button class="btn pri" data-x="contest">出品する</button>' : ''}<button class="btn" data-x="drink">飲んで片付ける</button></div>`, 'wide');
  snap.style.width = '100%'; snap.style.display = 'block'; b.querySelector('#snapHost').appendChild(snap);
  const nm = () => b.querySelector('#dname').value.trim() || ev.name;
  b.querySelector('[data-x=save]').onclick = e => { ev.name = nm(); S.recipes.unshift({ uid: nid(), name: ev.name, cls: ev.cls, match: ev.match, score: ev.total, sub: ev.sub, ings: Object.keys(ev.ingG).map(k => ({ id: k, g: ev.ingG[k] })), steps: [d.info], cuts: {}, panMax: 0, potMax: 0, time: 0, seasonings: [], plate: { type: 'glass', layout: [] }, img: ev.img, cost: Math.round(ev.cost), W: Math.round(d.ml), day: S.day, sig: Object.keys(ev.ingG).sort(), drink: d.kind, c: ev.c, temp: d.T }); e.target.disabled = true; e.target.textContent = '保存しました'; save(); };
  b.querySelector('[data-x=drink]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-serve]').forEach(x => x.onclick = () => { const c = S.rest.cust[+x.dataset.serve]; closeModal(); ev.name = nm(); serveTo(c, ev); render(); });
  const cb = b.querySelector('[data-x=contest]'); if (cb) cb.onclick = () => { closeModal(); ev.name = nm(); contestJudge(ev); render(); };
  save();
}

const CAFE_BG = new Image(); CAFE_BG.src = CAFE_IMG.scene;
const cafeSteam = [];
function addCafeSteam(x, y) { if (cafeSteam.length < 60) cafeSteam.push({ x, y, a: 0, vx: (Math.random() - .5) * .4 }); }
function drawCafeSteam(g) { for (let i = cafeSteam.length - 1; i >= 0; i--) { const q = cafeSteam[i]; q.a += .016; q.y -= .6; q.x += q.vx; if (q.a > 1.4) { cafeSteam.splice(i, 1); continue; } const r = 6 + q.a * 14; const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, `rgba(240,240,240,${(1.4 - q.a) * .12})`); gr.addColorStop(1, 'rgba(240,240,240,0)'); g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); } }
