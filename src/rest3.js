/* =========================================================
   COOKING LIFE — レストランをわかりやすく・シミュレーションゲームのように
   ・今日の店の状況バー（来客・売上・満足度・評判の上下・待ち人数）
   ・店内の様子：席にお客さんが座り、注文の吹き出しと待てる時間のゲージ
     タップで注文・好み・常連の情報 →「この注文を作る」でキッチンへ
     料理を出したら満足の顔と払ったお金、怒って帰ったら怒った顔
   ・「次にやること」（メニュー → 開店 → 接客 → 調理 → 提供 → 閉店）
   ・閉店したときの「本日の成績」
   お金や評判の計算は変えない（見せ方と記録だけ）
   ========================================================= */
const RS3_SEAT = [[22, 56], [42, 42], [56, 74], [80, 66], [14, 82], [34, 86], [74, 88], [90, 84], [20, 36], [64, 46], [46, 92], [88, 46]];
const RS3_COL = ['#e07a5f', '#81b29a', '#f2cc8f', '#6d9dc5', '#c98bb9', '#e9a23b', '#7fb069', '#d4776b'];
let RS3_FX = [];   // 出したあと・帰ったあとの、少しのあいだだけの演出
function rs3Day() {
  const R = S.rest; if (!R.d3 || R.d3.day !== S.day) R.d3 = { day: S.day, rep0: R.rep, sat: 0, n: 0, left: 0, cost: 0, dish: {} };
  return R.d3;
}
function rs3Seat(c) {
  const R = S.rest; if (c.seat != null && c.seat < R.seats) return c.seat;
  const used = new Set(R.cust.filter(x => x !== c && x.seat != null).map(x => x.seat).concat(RS3_FX.map(f => f.seat)));
  for (let i = 0; i < Math.min(12, R.seats); i++) if (!used.has(i)) return (c.seat = i);
  return (c.seat = 0);
}
function rs3Left(c) { return clamp(1 - (performance.now() - c.arrive) / (c.patience * 1000), 0, 1); }
function rs3Cook(c) { const s = S.staff.find(x => x.busy && x.busy.cid === c); return s ? s.name : null; }
function rs3Col(c) { let h = 0; for (const ch of c.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return RS3_COL[h % RS3_COL.length]; }

// 記録：出したとき
const _serveToRS3 = serveTo;
serveTo = function (c, ev) {
  const R = S.rest; const d = rs3Day(); const before = R.daySales; const seat = rs3Seat(c);
  const r = _serveToRS3.apply(this, arguments);
  const pay = R.daySales - before; const o = c.order;
  const sat = clamp((pay / Math.max(1, o.price) - .7) / .6, 0, 1);
  const m = o.type === 'menu' ? R.menu.find(x => x.rid === o.rid) : null;
  d.sat += sat; d.n++; d.cost += m ? m.cost : (ev.cost || 0); const nm = ev.name || o.text; d.dish[nm] = (d.dish[nm] || 0) + 1;
  RS3_FX.push({ seat, name: c.name, col: rs3Col(c), face: sat > .7 ? '😊' : sat > .45 ? '😐' : '😞', txt: '+' + yen(pay), t: performance.now() });
  return r;
};
// 記録：待ちきれずに帰ったとき
const _restTickRS3 = restTick;
restTick = function (now) {
  const R = S.rest; const before = R.open ? R.cust.slice() : null;
  const r = _restTickRS3.apply(this, arguments);
  if (before) for (const c of before) if (!R.cust.includes(c) && now - c.arrive > c.patience * 1000) { rs3Day().left++; RS3_FX.push({ seat: rs3Seat(c), name: c.name, col: rs3Col(c), face: '😡', txt: '帰った…', t: now, bad: 1 }); }
  return r;
};

function rs3Step() {
  const R = S.rest; const A = restAuto(); const cust = R.cust || [];
  if (!R.menu.length && !R.open) {
    if (!S.recipes.length) return { n: 1, t: 'まず料理を作ろう', d: 'メニューにのせるには、キッチンで料理を作って「レシピとして保存」します。メニューがなくても、お客さんの「リクエスト注文」だけで営業はできます。', b: 'キッチンへ', act: 'kitchen' };
    return { n: 1, t: 'メニューを登録しよう', d: `保存したレシピ（${S.recipes.length}品）から、店で出す料理と値段を決めます。原価の3倍くらいが目安です。`, b: 'レシピから登録', act: 'menu' };
  }
  if (!R.open) {
    if (A.on && S.min >= A.open && S.min < A.close) return { n: 3, t: 'スタッフが営業中です', d: `自動営業中（${minHM(A.open)}〜${minHM(A.close)}）。売上や来客は上のバーで見られます。自分で料理を出したいときは、お店を開けます。`, b: 'お店を開ける', act: 'open' };
    if (S.min >= 1260) return { n: 6, t: '今日はもう遅い時間です', d: '1日を終えると、翌日の朝になります。明日の仕込み（食材の買い出し）もしておきましょう。', b: '1日を終える', act: 'endday' };
    return { n: 2, t: 'お店を開けよう', d: `「開店」するとお客さんが来はじめ、席に座って注文します。客席 ${R.seats}席・評判 ${r1(R.rep)}。評判が高いほどお客さんがよく来ます。`, b: '開店してキッチンへ', act: 'open' };
  }
  const plate = K().plate && K().plate.pieces && K().plate.pieces.length;
  if (cust.length && plate) return { n: 5, t: '料理を出そう', d: 'お皿に盛った料理があります。キッチンで「完成」を押すと、お客さんを選んで出せます。', b: 'キッチンへ', act: 'kitchen' };
  if (cust.length) {
    const free = cust.filter(c => !rs3Cook(c)); const c = (free.length ? free : cust).slice().sort((a, b) => rs3Left(a) - rs3Left(b))[0]; const l = rs3Left(c); const ck = rs3Cook(c);
    const hint = c.order.type === 'menu' ? 'メニューの料理です。' : c.order.type === 'req' ? '条件に合う料理なら何でもOK。' : c.order.type === 'drink' ? 'カフェ・バーで作る飲み物です。' : '';
    return { n: 4, t: ck ? `${ck}が${c.name}の料理を作っています` : `${c.name}の注文を作ろう`, d: `${c.order.text.startsWith('「') ? c.order.text : '「' + c.order.text + '」'}${hint}${l < .35 ? ' もうすぐ帰ってしまいます！' : ''}（待っている人 ${cust.length}人）`, b: c.order.type === 'drink' ? 'カフェ・バーへ' : 'キッチンへ', act: c.order.type === 'drink' ? 'cafe' : 'kitchen', warn: l < .35 };
  }
  if (S.min >= 1260) return { n: 6, t: 'そろそろ閉店しよう', d: '夜も遅くなりました。閉店すると、今日の成績が見られます。', b: '閉店する', act: 'close' };
  const d = rs3Day();
  return { n: 3, t: 'お客さんを待っています', d: `お客さんが来ると、席に座って注文の吹き出しが出ます。${d.n ? `今日はここまで ${d.n}人に料理を出しました。` : ''}その間に、料理の下ごしらえをしておくのも手です。`, b: 'キッチンへ', act: 'kitchen' };
}
function rs3Card() {
  const st = rs3Step(); const names = ['メニュー', '開店', '接客', '調理', '提供', '閉店'];
  return `<div class="r3-steps">${names.map((n, i) => `<span class="${i + 1 < st.n ? 'done' : i + 1 === st.n ? 'now' : ''}"><b>${i + 1 < st.n ? '✓' : i + 1}</b>${n}</span>`).join('')}</div>
    <div class="r3-body"><div><small>次にやること</small><h4>${st.t}</h4><p class="${st.warn ? 'rs3-warn' : ''}">${st.d}</p></div><button class="r2-b gold" data-rs3="${st.act}">${st.b}</button></div>`;
}
function rs3Bar() {
  const R = S.rest; const d = rs3Day(); const dr = R.rep - d.rep0; const sat = d.n ? Math.round(d.sat / d.n * 100) : null;
  return `<div><span>来客</span><b>${R.dayCount}人</b></div><div><span>売上</span><b>${yen(R.daySales)}</b></div><div><span>満足度</span><b>${sat == null ? '—' : sat + '%'}</b></div><div><span>評判</span><b>${r1(R.rep)}<i class="${dr > .005 ? 'up' : dr < -.005 ? 'dn' : ''}">${dr > .005 ? '▲' : dr < -.005 ? '▼' : ''}${Math.abs(dr) > .005 ? Math.abs(dr).toFixed(2) : ''}</i></b></div><div><span>待ち</span><b>${(R.cust || []).length}人</b></div>`;
}
function rs3Hall() {
  const R = S.rest; const A = restAuto(); const now = performance.now(); let h = '';
  RS3_FX = RS3_FX.filter(f => now - f.t < 3800);
  const n = Math.min(12, R.seats);
  for (let i = 0; i < n; i++) h += `<i class="rs3-chair" style="left:${RS3_SEAT[i][0]}%;top:${RS3_SEAT[i][1]}%"></i>`;
  if (R.open) {
    R.cust.forEach((c, ci) => { const s = rs3Seat(c); const [x, y] = RS3_SEAT[s] || RS3_SEAT[0]; const l = rs3Left(c); const ck = rs3Cook(c);
      const col = l > .55 ? '#6cc04a' : l > .3 ? '#f2b552' : '#e5533d'; const txt = c.order.text.replace(/[「」]/g, '');
      const al = x > 74 ? 'r' : x < 20 ? 'l' : ''; h += `<div class="rs3-c ${al} ${l < .3 ? 'hurry' : ''}" data-rc="${ci}" style="left:${x}%;top:${y}%"><div class="rs3-bub">${ck ? '🍳 ' : ''}${esc(txt.length > 9 ? txt.slice(0, 9) + '…' : txt)}</div><b style="background:${rs3Col(c)}">${esc(c.name[0])}${c.vip ? '<em>★</em>' : c.cid ? '<em>♥</em>' : ''}</b><div class="rs3-g"><i style="width:${l * 100}%;background:${col}"></i></div></div>`; });
    for (const f of RS3_FX) { const [x, y] = RS3_SEAT[f.seat] || RS3_SEAT[0]; const k = (now - f.t) / 3800;
      h += `<div class="rs3-c fx ${f.bad ? 'bad' : ''}" style="left:${x}%;top:${y}%;opacity:${(1 - Math.max(0, k - .7) / .3).toFixed(2)}"><div class="rs3-pay" style="transform:translate(-50%,${-k * 22}px)">${f.txt}</div><b style="background:${f.col}">${f.face}</b></div>`; }
    if (!R.cust.length && !RS3_FX.length) h += `<div class="rs3-msg">お客さんを待っています…</div>`;
  } else if (A.on && S.min >= A.open && S.min < A.close) {
    // 自動営業：スタッフが接客している様子（見た目だけ。数は今の時間の混み具合から）
    const peak = (S.min >= 690 && S.min < 810) || (S.min >= 1080 && S.min < 1230); const k = Math.max(1, Math.round(n * (peak ? .75 : .35)));
    const hr = Math.floor(S.min / 30); for (let i = 0; i < k; i++) { const s = (i * 5 + hr * 3) % n; const [x, y] = RS3_SEAT[s]; h += `<div class="rs3-c auto" style="left:${x}%;top:${y}%"><b style="background:${RS3_COL[(s + hr) % RS3_COL.length]}">🙂</b></div>`; }
    h += `<div class="rs3-msg">自動営業中・スタッフが接客しています</div>`;
  } else h += `<div class="rs3-msg">閉店中 — 開店するとお客さんが来ます</div>`;
  return h;
}
function rs3CustSheet(c) {
  const ch = c.cid ? CHARS.find(x => x.id === c.cid) : null; const g = c.cid ? S.rest.regulars[c.cid] : null; const p = c.pref || {}; const l = rs3Left(c); const ck = rs3Cook(c);
  const pf = [p.spicy > 0 ? '辛いのが好き' : p.spicy < 0 ? '辛いのは苦手' : '', p.salty < 0 ? 'うす味が好き' : '', p.rich > 0 ? 'こってり好き' : p.rich < 0 ? 'あっさり好き' : '', p.sweet > 0 ? '甘めが好き' : '', p.veg ? '野菜たっぷりが好き' : '', p.soft ? 'やわらかいのが好き' : '', p.portion > 330 ? '大盛りが好き' : ''].filter(Boolean);
  const o = c.order; const kind = { menu: 'メニューの料理', req: 'リクエスト（条件に合えば何でもOK）', drink: '飲み物（カフェ・バーで作る）', ing: '食材の指定（その食材を20g以上）' }[o.type];
  const b = modal(`<div class="eyebrow">${c.vip ? 'VIP のお客さん' : ch ? '常連のお客さん' : 'お客さん'}</div><h2 class="rs3-nm">${esc(c.name)}${ch ? `<small class="muted">${esc(ch.role)}・${ch.age}歳</small>` : ''}</h2>
    <div class="aqgrid"><span>注文</span><b>${esc(o.text)}</b><span>種類</span><b>${kind}</b><span>値段</span><b>${yen(o.price)}</b><span>好み</span><b>${pf.join('・') || 'とくになし'}</b>${ch ? `<span>ヒント</span><b>${esc(ch.hint || '')}</b>` : ''}${g ? `<span>来店</span><b>${g.visits}回・なじみ度 ${Math.round(g.aff * 10) / 10}</b>` : ''}<span>待てる時間</span><b>${l > .55 ? 'まだ大丈夫' : l > .3 ? 'そろそろ急いで' : 'もうすぐ帰ってしまう'}（${Math.round(l * 100)}%）</b>${ck ? `<span>調理</span><b>${esc(ck)}が作っています</b>` : ''}</div>
    <p class="muted" style="margin:6px 0 0;font-size:12px">満足度は「料理の完成度」「注文に合っているか」「好み」「温かさ」「待ち時間」で決まります。</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button><button class="btn pri" data-x="go">${o.type === 'drink' ? 'カフェ・バーで作る' : 'この注文を作る'}</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=go]').onclick = () => { closeModal(); go(o.type === 'drink' ? 'cafe' : 'kitchen'); };
}
function rs3Report() {
  const R = S.rest; const d = rs3Day(); const dr = R.rep - d.rep0; const top = Object.entries(d.dish).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const b = modal(`<div class="eyebrow">${S.day}日目</div><h2>本日の成績</h2>
    <div class="rs3-rep"><div><span>売上</span><b>${yen(R.daySales)}</b></div><div><span>原価</span><b>${yen(Math.round(d.cost))}</b></div><div><span>もうけ</span><b>${yen(Math.round(R.daySales - d.cost))}</b></div>
    <div><span>お客さん</span><b>${R.dayCount}人</b></div><div><span>満足度</span><b>${d.n ? Math.round(d.sat / d.n * 100) + '%' : '—'}</b></div><div><span>帰った人</span><b class="${d.left ? 'dn' : ''}">${d.left}人</b></div>
    <div class="big"><span>評判</span><b>${r1(d.rep0)} → ${r1(R.rep)} <i class="${dr > .005 ? 'up' : dr < -.005 ? 'dn' : ''}">${dr > .005 ? '▲' : dr < -.005 ? '▼' : ''}${Math.abs(dr).toFixed(2)}</i></b></div></div>
    ${top.length ? `<p style="margin:6px 0 0"><b>よく出た料理</b>：${top.map(([k, v]) => `${esc(k)}（${v}）`).join('・')}</p>` : ''}
    <p class="muted" style="margin:6px 0 0;font-size:12px">${d.left ? '待たせすぎて帰った人がいました。スタッフを雇うと、注文を手分けして作れます。' : d.n && d.sat / d.n < .55 ? '満足度が低めです。注文に合った料理・温かい料理を出すと上がります。' : d.n ? 'いい1日でした！' : '今日はお客さんに料理を出せませんでした。'}</p>
    <div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">OK</button></div>`);
  b.querySelector('[data-x=ok]').onclick = closeModal;
}
function rs3Bind(root) {
  root.querySelectorAll('[data-rs3]').forEach(b => b.onclick = () => { const a = b.dataset.rs3; const R = S.rest;
    if (a === 'kitchen') return go('kitchen'); if (a === 'cafe') return go('cafe');
    if (a === 'menu') { const m = document.getElementById('addMenu'); if (m) m.click(); return; }
    if (a === 'open' || a === 'close') { const s = document.getElementById('svc'); if (s) s.click(); return; }
    if (a === 'endday') return confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', () => endDay()); });
  root.querySelectorAll('[data-rc]').forEach(e => e.onclick = () => { const c = S.rest.cust[+e.dataset.rc]; if (c) rs3CustSheet(c); });
}
const _renderRestRS3 = renderRest;
renderRest = function (el) {
  const r = _renderRestRS3.apply(this, arguments); const R = S.rest; if (!R.owned) return r; rs3Day();
  const head = el.querySelector('.rs2-head'), hall = el.querySelector('.rs2-hall');
  if (head) head.insertAdjacentHTML('beforebegin', `<div class="rs3-bar" id="rs3Bar">${rs3Bar()}</div>`);
  if (hall) { hall.insertAdjacentHTML('beforeend', `<div class="rs3-layer" id="rs3Hall">${rs3Hall()}</div>`); hall.insertAdjacentHTML('afterend', `<div class="r3-next" id="rs3Next">${rs3Card()}</div>`); }
  rs3Bind(el);
  // 閉店したら本日の成績
  const sv = el.querySelector('#svc'); if (sv && R.open) { const f = sv.onclick; sv.onclick = e => { f && f(e); if (!S.rest.open) rs3Report(); }; }
  return r;
};
setInterval(() => {
  if (!S || UI.screen !== 'rest' || !S.rest.owned) return;
  for (const [id, fn] of [['rs3Hall', rs3Hall], ['rs3Bar', rs3Bar], ['rs3Next', rs3Card]]) { const e = document.getElementById(id); if (!e) continue; const h = fn(); if (e._h !== h) { e._h = h; e.innerHTML = h; rs3Bind(e); } }
}, 400);
document.head.insertAdjacentHTML('beforeend', `<style>
.rs3-bar{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:0 0 10px;background:rgba(0,0,0,.25);border:1.5px solid rgba(242,181,82,.45);border-radius:14px;padding:6px 4px}
.rs3-bar div{display:flex;flex-direction:column;align-items:center;min-width:0}.rs3-bar span{font-size:10.5px;color:#bba27a}.rs3-bar b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.rs3-bar i,.rs3-rep i{font-style:normal;font-size:10px;margin-left:2px}.up{color:#7fd65a}.dn{color:#ff7a66}
.rs3-layer{position:absolute;inset:0;pointer-events:none}
.rs3-chair{position:absolute;width:26px;height:10px;margin:14px 0 0 -13px;border-radius:50%;background:rgba(0,0,0,.28)}
.rs3-c{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer}
.rs3-c b{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;border:2px solid #fff6e0;box-shadow:0 2px 6px rgba(0,0,0,.5);position:relative}
.rs3-c b em{position:absolute;right:-6px;top:-6px;font-style:normal;font-size:11px;color:#ffd45a;text-shadow:0 0 3px #000}
.rs3-bub{background:#fffaf0;color:#3a2412;font-size:10px;font-weight:700;border-radius:8px;padding:1px 6px;margin-bottom:3px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.4);position:relative}
.rs3-bub:after{content:'';position:absolute;left:50%;bottom:-4px;margin-left:-4px;border:4px solid transparent;border-top-color:#fffaf0;border-bottom:0}
.rs3-g{width:34px;height:5px;background:rgba(0,0,0,.55);border-radius:3px;margin-top:3px;overflow:hidden}.rs3-g i{display:block;height:100%}
.rs3-c.hurry b{animation:rs3sh .5s infinite}@keyframes rs3sh{0%,100%{transform:translateX(0)}50%{transform:translateX(2px)}}
.rs3-c.fx{pointer-events:none}.rs3-c.fx b{font-size:18px}.rs3-pay{position:absolute;left:50%;top:-18px;font-weight:800;font-size:13px;color:#ffe08a;text-shadow:0 1px 3px #000;white-space:nowrap}.rs3-c.bad .rs3-pay{color:#ff9a8a}
.rs3-c.auto{pointer-events:none}.rs3-c.auto b{font-size:16px}
.rs3-msg{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);background:rgba(20,12,6,.75);color:#f2d9a8;font-size:12px;border-radius:999px;padding:3px 12px;white-space:nowrap}
.rs2-hall .rs2-badge{display:none}.rs3-c.r .rs3-bub{transform:translateX(-30%)}.rs3-c.l .rs3-bub{transform:translateX(30%)}.rs3-c.r .rs3-bub:after{left:80%}.rs3-c.l .rs3-bub:after{left:20%}
.rs3-warn{color:#ffb4a6!important}
.rs3-rep{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:6px}.rs3-rep div{background:rgba(0,0,0,.2);border:1px solid rgba(242,181,82,.35);border-radius:10px;padding:6px;display:flex;flex-direction:column;align-items:center}
.rs3-rep span{font-size:11px;opacity:.8}.rs3-rep b{font-size:15px}.rs3-rep .big{grid-column:span 3}.rs3-rep .big b{font-size:18px}
</style>`);

// 「いらっしゃいませ！」が何枚も重ならないように、続けて来たお客さんは1枚にまとめる
let RS3_WEL = null;
const _toastRS3 = toast;
toast = function (msg, ms) {
  const m = /^いらっしゃいませ！ (.+?)：/.exec(msg || '');
  if (m && RS3_WEL && RS3_WEL.el.isConnected && performance.now() < RS3_WEL.until) {
    RS3_WEL.names.push(m[1]); RS3_WEL.until = performance.now() + 2400;
    RS3_WEL.el.textContent = `いらっしゃいませ！ ${RS3_WEL.names.join('・')}（${RS3_WEL.names.length}人）`; return;
  }
  const r = _toastRS3.apply(this, arguments);
  if (m) { const t = document.getElementById('toast'); const el = t && t.lastElementChild; RS3_WEL = el && el.textContent === msg ? { el, names: [m[1]], until: performance.now() + 2400 } : null; }
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.rs3-nm small{display:block;font-size:13px;font-weight:600;margin-top:2px;font-family:inherit}
.ux-sectabs[data-scr="rest"]{display:grid!important;grid-template-columns:1fr 1fr;gap:6px;overflow:visible!important}
.ux-sectabs[data-scr="rest"] .btn{width:100%;justify-content:center}
</style>`);
