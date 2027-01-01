/* =========================================================
   COOKING LIFE — はじめての人向けの案内（目玉焼きで1日の流れ）
   新しく始めたときだけ出る。とばせる。設定からもう一度始められる。ごほうびは仮
   各手順の hi() は「次に押すところ」（光らせて矢印を出す）
   ========================================================= */
const TUT_REWARD = 5000;
const tutEgg = st => K()[st].pieces.find(p => p.ing === 'egg');
const tutEggLot = () => S.inv.find(l => l.id === 'egg' && l.amt > 0);
const TUT_STEPS = [
  { t: 'キッチンへ行く', h: '光っている「キッチン」を押そう', ok: () => UI.screen === 'kitchen', hi: () => UI.screen === 'hub' ? ['#hub [data-go="kitchen"]'] : ['#menuBtn'] },
  { t: 'フライパンを選ぶ', h: '上に並んだ道具から「フライパン」を押そう', ok: () => UI.station === 'pan' || !!tutEgg('pan'), hi: () => ['[data-st="pan"]'] },
  { t: '卵をフライパンに出す', h: '下の「食材」から「卵」を押すと、フライパンに出せるよ', ok: () => !!tutEgg('pan'),
    hi: () => tutEgg('board') ? ['[data-a="to_pan"]', '[data-st="board"]'] : UI.station !== 'pan' ? ['[data-st="pan"]'] : UI.dtab !== 'ing' ? ['[data-dt="ing"]'] : (tutEggLot() ? [`[data-take="${tutEggLot().uid}"]`] : []) },
  { t: '卵を割る', h: 'フライパンの上の卵を、指で下にスワイプすると割れるよ', ok: () => { const e = tutEgg('pan'); return !!e && (e.cracked || e.form !== 'egg'); }, hi: () => UI.station !== 'pan' ? ['[data-st="pan"]'] : ['#cvwrap'], arrow: '卵を下にスワイプ' },
  { t: '火をつける', h: '「火力」のつまみを右に動かそう（4〜5くらいが中火）', ok: () => K().pan.heat > 0 || K().plate.pieces.length > 0, hi: () => UI.station !== 'pan' ? ['[data-st="pan"]'] : ['#heatR'] },
  { t: '焼けたら皿に盛る', h: '白身が白くなったら「皿に盛る」を押そう', ok: () => { const L = K().plate; return L.pieces.length > 0 || (L.pool && L.pool.w > 0); }, hi: () => UI.station !== 'pan' ? ['[data-st="pan"]'] : ['[data-a="toplate"]'] },
  { t: '「完成！」→「提供する」で点数を見る', h: '「完成！」で料理に仕上げてから、「提供する」を押すと点数が出るよ', ok: () => S.dishes > S.tut.d0, hi: () => UI.station !== 'plate' ? ['[data-st="plate"]'] : ['[data-a="finish"],[data-a="cmp"]'] },
  { t: '食材ショップで買う', h: 'ホームに戻って「食材ショップ」で何か買ってみよう', ok: () => !!S.tut.bought, hi: () => UI.screen === 'hub' ? ['#hub [data-go="shop"]'] : UI.screen === 'shop' ? [] : ['#modal [data-go="shop"]', '#modal [data-go="hub"]', '#menuBtn'] },
  { t: '次の日へ', h: 'ホームの「一日を終える」を押すと、次の日になるよ', ok: () => S.day > S.tut.day0, hi: () => UI.screen === 'hub' ? ['#endDay'] : ['#modal [data-go="hub"]', '#menuBtn'] },
  { t: 'レストランを開店する', h: '「レストラン」を開いて、開店しよう（メニューはあとで登録できる）', ok: () => !!S.rest.open, rest: true, hi: () => UI.screen === 'hub' ? ['#hub [data-go="rest"]'] : UI.screen === 'rest' ? ['#svc'] : ['#modal [data-go="rest"]', '#menuBtn'] }
];
function tutSteps() { return TUT_STEPS.filter(s => !s.rest || S.rest.owned); }
function tutOn() { return !!(S && S.tut && S.tut.on); }
function tutStart(welcome) { S.tut = { on: true, step: 0, d0: S.dishes || 0, day0: S.day, bought: false }; save(); if (welcome !== false) tutWelcome(); tutBar(); }
function tutWelcome() {
  const b = modal(`<div style="text-align:center"><div class="eyebrow">ようこそ</div><h2 style="margin:4px 0 10px">COOKING LIFE へ</h2></div>
    <p style="margin:0 0 8px">食材を買って、切って、焼いて、盛り付けて、<b>料理の点数</b>を上げていくゲームです。慣れてきたら、レストランを開いたり、スタッフを雇ったりして、お店を大きくしていきます。</p>
    <p style="margin:0 0 8px">まずは<b>目玉焼き</b>を作ってみましょう。画面の上に「次にやること」が出て、押すところが<b style="color:#ffd27a">光ります</b>。</p>
    <p class="muted" style="font-size:12px;margin:0 0 12px">案内はいつでも「とばす」でやめられます（設定からもう一度始められます）。</p>
    <div class="row" style="justify-content:center"><button class="btn pri" data-x="ok" style="min-width:180px">はじめる</button></div>`);
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); tutBar(); };
}
function tutCheck() {
  const T = S && S.tut; if (!T || !T.on) return;
  const L = tutSteps(); let moved = false;
  while (T.step < L.length && L[T.step].ok()) { T.step++; moved = true; }
  if (T.step >= L.length) { T.on = false; T.done = true; S.money += TUT_REWARD; tutHi([]); toast(`案内はここまで！ ごほうび ${yen(TUT_REWARD)}。ホームの「次の目標」も見てみよう`, 5000); save(); if (typeof renderTop === 'function') renderTop(); if (UI.screen === 'hub') render(); }
  else if (moved) { toast(`できた！ 次は「${L[T.step].t}」`, 2400); save(); }
}
/** 次に押すところを光らせて、矢印を出す */
function tutHi(sels, arrow) {
  document.querySelectorAll('.tut-hi').forEach(e => e.classList.remove('tut-hi'));
  let ar = document.getElementById('tutArrow');
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  let el = null; for (const s of sels || []) { el = [...document.querySelectorAll(s)].find(vis); if (el) break; }
  if (!el) { if (ar) ar.hidden = true; return; }
  el.classList.add('tut-hi');
  if (!ar) { ar = document.createElement('div'); ar.id = 'tutArrow'; document.body.appendChild(ar); }
  const r = el.getBoundingClientRect(); ar.textContent = (arrow || 'ここ') + ' ▼'; ar.hidden = false;
  const big = r.height > 200; const y = big ? r.top + r.height * .35 : r.top - 30;
  ar.style.left = Math.max(8, Math.min(innerWidth - 160, r.left + r.width / 2 - 50)) + 'px'; ar.style.top = Math.max(4, y) + 'px';
  if (!big && r.top < 40) { ar.textContent = '▲ ' + (arrow || 'ここ'); ar.style.top = (r.bottom + 4) + 'px'; }
}
function tutBar() {
  let el = document.getElementById('tutBar');
  const T = S && S.tut; const show = T && T.on && UI.screen !== 'title';
  if (!show) { if (el) el.hidden = true; tutHi([]); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'tutBar';
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);z-index:45;width:min(560px,calc(100% - 16px));background:linear-gradient(180deg,#5a3a18,#2a190c);border:2px solid #ffd27a;border-radius:14px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.6);color:#f3e6cf;pointer-events:none';
    document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = '.tut-hi{outline:3px solid #ffd27a!important;outline-offset:2px;animation:tutPulse 1s ease-in-out infinite;position:relative;z-index:5}@keyframes tutPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,210,122,.9)}50%{box-shadow:0 0 0 8px rgba(255,210,122,0)}}#tutArrow{position:fixed;z-index:46;background:#ffd27a;color:#3a1d05;font-weight:700;font-size:13px;padding:4px 10px;border-radius:10px;pointer-events:none;white-space:nowrap;animation:tutBob .8s ease-in-out infinite alternate;box-shadow:0 2px 8px rgba(0,0,0,.5)}@keyframes tutBob{from{transform:translateY(0)}to{transform:translateY(-5px)}}';
    document.head.appendChild(st);
  }
  // 上のバーのすぐ下に出す（キッチンでは道具の列の下）
  const kit = UI.screen === 'kitchen'; el.style.top = kit ? 'calc(env(safe-area-inset-top,0px) + 108px)' : 'calc(env(safe-area-inset-top,0px) + 8px)'; el.style.bottom = 'auto'; el.style.opacity = kit ? '.95' : '1';
  const L = tutSteps(); const s = L[Math.min(T.step, L.length - 1)];
  const html = `<div style="flex:1;min-width:0"><div style="font-size:11px;color:#ffd27a">はじめての案内 ${T.step + 1}/${L.length}</div><b style="font-size:16px">${esc(s.t)}</b><div style="font-size:13px;color:#f0dcc0;margin-top:2px">${esc(s.h)}</div></div><button class="btn sm" id="tutSkip" style="pointer-events:auto">とばす</button>`;
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; el.querySelector('#tutSkip').onclick = () => confirmBox('案内をやめますか？（設定からもう一度始められます）', 'やめる', () => { S.tut.on = false; save(); tutBar(); if (UI.screen === 'hub') render(); }); }
  el.hidden = false;
  const modalOpen = !$('#modal').hidden;
  const hs = s.hi ? s.hi() : []; tutHi(modalOpen ? hs.filter(x => x.startsWith('#modal')) : hs.filter(x => !x.startsWith('#modal')), s.arrow);
}
// 新しく始めたときに案内を出す
const _newGameTut = newGame;
newGame = function () { const r = _newGameTut.apply(this, arguments); tutStart(); return r; };
// 食材ショップで買ったことを覚える
const _invAddTut = invAdd;
invAdd = function () { if (S && S.tut && S.tut.on && UI.screen === 'shop') S.tut.bought = true; return _invAddTut.apply(this, arguments); };
// 設定に「はじめての案内」
const _settingsTut = settingsModal;
settingsModal = function () {
  const r = _settingsTut.apply(this, arguments); const list = document.querySelector('#modal .list');
  if (list && S) { const d = document.createElement('div'); d.className = 'item'; d.innerHTML = `<div class="grow">はじめての案内<div class="s">目玉焼きで1日の流れを教えます</div></div><button class="btn sm" id="tutAgain">${S.tut && S.tut.on ? '案内中' : '始める'}</button>`; list.prepend(d);
    d.querySelector('#tutAgain').onclick = () => { closeModal(); if (UI.screen !== 'hub') go('hub'); tutStart(); if (UI.screen === 'hub') render(); }; }
  return r;
};
setInterval(() => { try { if (S && UI.screen !== 'title') { tutCheck(); tutBar(); } else tutBar(); } catch (e) { } }, 300);
