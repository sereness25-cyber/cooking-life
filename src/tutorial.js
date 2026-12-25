/* =========================================================
   COOKING LIFE — はじめての人向けの案内（目玉焼きで1日の流れ）
   新しく始めたときだけ出る。とばせる。設定からもう一度始められる。ごほうびは仮
   ========================================================= */
const TUT_REWARD = 5000;
const TUT_STEPS = [
  { t: 'キッチンへ行く', h: 'ホームの「キッチン」を開こう', ok: () => UI.screen === 'kitchen' },
  { t: '冷蔵庫から卵を出す', h: '下の「食材」から卵を選んで、まな板に出そう', ok: () => { const k = K(); return k.board.pieces.length + k.pan.pieces.length > 0; } },
  { t: 'フライパンで卵を焼く', h: '上の「フライパン」で火をつけて、卵を割り入れよう', ok: () => { const P = K().pan; return P.pieces.length > 0 && P.heat > 0; } },
  { t: '皿に盛る', h: '焼けたら「皿に盛る」で盛り付けよう', ok: () => { const L = K().plate; return L.pieces.length > 0 || (L.pool && L.pool.w > 0); } },
  { t: '完成！で評価を見る', h: '上の「盛り付け」で「完成！」を押そう', ok: () => S.dishes > S.tut.d0 },
  { t: '食材ショップで買う', h: 'ホームに戻って「食材ショップ」で何か買おう', ok: () => !!S.tut.bought },
  { t: '次の日へ', h: 'ホームの「一日を終える」で次の日へ進もう', ok: () => S.day > S.tut.day0 },
  { t: 'レストランを開店する', h: '「レストラン」でメニューに登録して、開店しよう', ok: () => !!S.rest.open, rest: true }
];
function tutSteps() { return TUT_STEPS.filter(s => !s.rest || S.rest.owned); }
function tutStart() { S.tut = { on: true, step: 0, d0: S.dishes || 0, day0: S.day, bought: false }; save(); tutBar(); }
function tutCheck() {
  const T = S && S.tut; if (!T || !T.on) return;
  const L = tutSteps(); let moved = false;
  while (T.step < L.length && L[T.step].ok()) { T.step++; moved = true; }
  if (T.step >= L.length) { T.on = false; T.done = true; S.money += TUT_REWARD; toast(`案内はここまで！ ごほうび ${yen(TUT_REWARD)}。あとは自由に遊ぼう`, 5000); save(); if (typeof renderTop === 'function') renderTop(); }
  else if (moved) { toast(`できた！ 次は「${L[T.step].t}」`, 2600); save(); }
}
function tutBar() {
  let el = document.getElementById('tutBar');
  const T = S && S.tut; const show = T && T.on && UI.screen !== 'title';
  if (!show) { if (el) el.hidden = true; return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'tutBar';
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom,0px));z-index:40;width:min(560px,calc(100% - 20px));background:linear-gradient(180deg,#3a2716,#22160e);border:1.5px solid #c9a15a;border-radius:14px;padding:8px 10px;display:flex;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(0,0,0,.5);color:#f3e6cf';
    document.body.appendChild(el);
  }
  // キッチンでは下の引き出しを隠さないよう、まな板の上に出す
  const kit = UI.screen === 'kitchen'; el.style.top = kit ? 'calc(env(safe-area-inset-top,0px) + 168px)' : 'auto'; el.style.bottom = kit ? 'auto' : 'max(10px,env(safe-area-inset-bottom,0px))'; el.style.opacity = kit ? '.94' : '1'; el.style.pointerEvents = kit ? 'none' : 'auto';
  const L = tutSteps(); const s = L[Math.min(T.step, L.length - 1)];
  const html = `<div style="flex:1;min-width:0"><div style="font-size:11px;color:#c9a15a">はじめての案内 ${T.step + 1}/${L.length}</div><b style="font-size:14px">${esc(s.t)}</b><div style="font-size:12px;color:#d8c8ac">${esc(s.h)}</div></div><button class="btn sm" id="tutSkip" style="pointer-events:auto">とばす</button>`;
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; el.querySelector('#tutSkip').onclick = () => confirmBox('案内をやめますか？（設定からもう一度始められます）', 'やめる', () => { S.tut.on = false; save(); tutBar(); }); }
  el.hidden = false;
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
    d.querySelector('#tutAgain').onclick = () => { closeModal(); tutStart(); if (UI.screen !== 'hub') go('hub'); else render(); }; }
  return r;
};
setInterval(() => { try { if (S && UI.screen !== 'title') { tutCheck(); tutBar(); } else tutBar(); } catch (e) { } }, 400);
