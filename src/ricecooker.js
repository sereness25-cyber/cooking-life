/* =========================================================
   COOKING LIFE — 炊飯器（キッチンの機材。数値は仮）
   ・まな板・ボウルの米を「炊飯器へ」→ 水加減を選んで「炊く」。炊いている間もほかの料理ができる
   ・炊けたら保温。盛り付け・寿司台・ボウルの「炊飯器から盛る」で、量を決めて取り出す
   ・研いだ米（3回）だとおいしく炊ける。業務用炊飯器（設備）があると1.6倍の速さ
   ========================================================= */
const RC_DUR = 2400;   // 炊ける時間（秒）
const RC_WATER = [['かため', 1.15], ['ふつう', 1.3], ['やわらかめ', 1.45]];
function rcState() { if (!S.rcook) S.rcook = { on: false, done: false, g: 0, water: 0, rinse: 0, q: 3, t: 0, w: 0, qual: 1, ratio: 1.3 }; return S.rcook; }
const rcBusy = () => { const R = rcState(); return R.on || (R.done && R.w > 1); };
function rcLeft() { const R = rcState(); const sp = typeof facHas === 'function' && facHas('ricecooker') ? 1.6 : 1; return Math.max(0, (RC_DUR - R.t) / sp); }
function rcKome(st) { const X = K()[st]; return X && X.pieces ? X.pieces.filter(p => p.ing === 'kome') : []; }
function rcPutSheet(st) {
  const ks = rcKome(st); if (!ks.length) return toast('米がありません。米を出してから炊飯器に入れよう');
  if (rcBusy()) return toast('炊飯器にご飯が入っています。先に「炊飯器から盛る」で取り出そう');
  const g = ks.reduce((a, p) => a + (p.dry || p.w), 0), rin = Math.min(...ks.map(p => p.rinsed || 0));
  let sel = 1;
  const b = modal(`<h3>炊飯器で炊く</h3><p class="muted" style="margin:0 0 8px">米 ${Math.round(g)}g。${rinseWord(rin)}（炊き上がりのおいしさ ${Math.round(rinseQ(rin) * 100)}%）。${rin < 2.5 ? 'ボウルで水を入れて、円を描いて3回研ぐと、おいしく炊けます。' : rin > 4.5 ? '研ぎすぎると米が割れるので、3回くらいがちょうどいいです。' : ''}</p>
    <div class="muted" style="font-size:12px;margin-bottom:4px">水加減</div><div class="row" id="rcW">${RC_WATER.map(([n, r], i) => `<button class="btn ${i === sel ? 'pri' : ''}" data-w="${i}">${n}<br><small>水 ${Math.round(g * r)}ml</small></button>`).join('')}</div>
    <p class="muted" style="font-size:12px">炊けるまで約${Math.round(rcLeft0() / 60)}分。炊いている間も、ほかの料理ができます。</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">炊く</button></div>`);
  b.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { sel = +x.dataset.w; b.querySelectorAll('[data-w]').forEach(y => y.classList.toggle('pri', +y.dataset.w === sel)); });
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    closeModal(); const X = K()[st]; const R = rcState(); const ratio = RC_WATER[sel][1];
    const qs = ks.reduce((a, p) => a + (p.q || 3) * (p.dry || p.w), 0) / Math.max(1, g);
    for (const p of ks) { X.pieces.splice(X.pieces.indexOf(p), 1); UI.sel.delete(p.id); }
    if (st === 'bowl' && X.pool && X.pool.w > 0 && Object.keys(X.pool.comp).every(k => k === 'water')) X.pool = newPool();   // 研ぎ汁は捨てる
    Object.assign(R, { on: true, done: false, g, water: g * ratio, rinse: rin, q: Math.round(qs), t: 0, w: 0, ratio, qual: 1 });
    logStep(`米${Math.round(g)}gを炊飯器で炊く（水加減 ${RC_WATER[sel][0]}）`); toast(`炊飯器のスイッチを入れました。約${Math.round(rcLeft() / 60)}分で炊けます`); updateKitchen();
  };
}
function rcLeft0() { const sp = typeof facHas === 'function' && facHas('ricecooker') ? 1.6 : 1; return RC_DUR / sp; }
function rcTick(dt) {
  const R = rcState(); if (!R.on) return;
  R.t += dt * (typeof facHas === 'function' && facHas('ricecooker') ? 1.6 : 1);
  if (R.t >= RC_DUR) {
    R.on = false; R.done = true; R.w = R.g + R.water;
    R.qual = rinseQ(R.rinse);
    addSpec('shari', 4); toast(`炊飯器のご飯が炊けました（${RC_WATER.find(x => x[1] === R.ratio)?.[0] || 'ふつう'}）。「炊飯器から盛る」で取り出せます`, 4000);
  }
}
function rcTakeSheet(st) {
  const R = rcState(); if (!R.done || R.w < 1) return toast('炊飯器にご飯がありません');
  const tot = Math.round(R.w), def = Math.min(tot, 200);
  const b = modal(`<h3>炊飯器から盛る</h3><p class="muted" style="margin:0">炊飯器のご飯 ${tot}g（保温中）</p>
    <input type="range" id="rcg" min="10" max="${tot}" value="${def}"><b class="num" id="rcgv" style="font-size:22px">${def}g</b>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">${ST_NAME[st] || '皿'}に盛る</button></div>`);
  const r = b.querySelector('#rcg'); r.oninput = () => b.querySelector('#rcgv').textContent = r.value + 'g';
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    const g = Math.min(R.w, +r.value); closeModal();
    for (const p of makePieces('rice', g, R.q || 3, 100)) { p.core = p.mxB = p.mxT = 72; p.maxCore = 95; p.cooked = 1; p.moist = 1; p.riceQ = R.qual; addPieceTo(st, p); }
    R.w -= g; if (R.w < 1) Object.assign(R, { done: false, w: 0 });
    logStep(`炊飯器からご飯を${Math.round(g)}g盛る`); toast(`ご飯${Math.round(g)}gを${ST_NAME[st] || '皿'}に盛りました`); updateKitchen();
  };
}
if (typeof ST_NAME === 'object' && !ST_NAME.sushi) ST_NAME.sushi = '寿司台';
// 炊いている時間を進める
const _bakeHooksRC = bakeHooks;
bakeHooks = function (dt) { _bakeHooksRC.apply(this, arguments); if (S) rcTick(dt); };
// ボタン：まな板・ボウルに米があれば「炊飯器へ」。盛り付け・寿司台・ボウルでは「炊飯器から盛る」
const _updateActionsRC = updateActions;
updateActions = function () {
  const r = _updateActionsRC.apply(this, arguments);
  const el = $('#kAct'); const st = UI.station; if (!el || !S) return r;
  const R = rcState(); let add = '';
  if ((st === 'board' || st === 'bowl') && rcKome(st).length) add += actBtn('rc_put', '炊飯器へ');
  if (st === 'plate' || st === 'sushi' || st === 'bowl') {
    if (R.done && R.w >= 1) add += actBtn('rc_take', `炊飯器から盛る（${Math.round(R.w)}g）`);
    else if (R.on) add += actBtn('rc_wait', `炊飯器：米${Math.round(R.g)}g・あと${Math.max(1, Math.ceil(rcLeft() / 60))}分`, { dis: true });
  }
  if (!add) return r;
  const d = document.createElement('div'); d.innerHTML = add;
  const fin = el.querySelector('[data-a=finish]');
  for (const bt of [...d.children]) { const a = bt.dataset.a; bt.onclick = () => doAction(a); if (fin) fin.parentNode.insertBefore(bt, fin); else el.appendChild(bt); }
  if (typeof kbArrange === 'function') kbArrange();
  return r;
};
const _doActionRC = doAction;
doAction = function (a) {
  if (a === 'rc_put') return rcPutSheet(UI.station);
  if (a === 'rc_take') return rcTakeSheet(UI.station);
  if (a === 'rc_wait') return;
  return _doActionRC.apply(this, arguments);
};
// 「できること」と設備の説明
{ const P = typeof STG === 'object' && STG.pot; if (P) { const d = P.defs.find(x => x.name === 'ご飯を炊く'); if (d) d.next += '。炊飯器でも炊けます（まな板やボウルの「炊飯器へ」）'; } }
if (typeof FACIL_BUY === 'object' && FACIL_BUY.ricecooker) FACIL_BUY.ricecooker.eff = '鍋や炊飯器で、ご飯が1.6倍の速さで炊けます';

// どの調理台でも、炊飯器に入っている米が見えるように（炊いている間／炊けて保温中）
{
  const _hudChipsRC = hudChips;
  hudChips = function (st) {
    const h = _hudChipsRC.apply(this, arguments); const R = rcState();
    if (R.on) return h + `<div class="chip rc-st">炊飯器：米${Math.round(R.g)}gを炊いています・あと${Math.max(1, Math.ceil(rcLeft() / 60))}分</div>`;
    if (R.done && R.w >= 1) return h + `<div class="chip rc-st">炊飯器：ご飯${Math.round(R.w)}g（保温中）・盛り付けか寿司台で盛れます</div>`;
    return h;
  };
}
{ const st = document.createElement('style'); st.textContent = '#hud .chip.rc-st,#hud .chip.vs-sea{font-size:11px!important;padding:3px 8px!important;opacity:.88}'; document.head.appendChild(st); }
