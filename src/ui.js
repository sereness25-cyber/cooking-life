/* =========================================================
   COOKING LIFE — kitchen UI, input, cooking actions
   ========================================================= */
const UI = { screen: 'title', station: 'board', sel: new Set(), boardMode: 'knife', plateMode: 'move', speed: 4, paused: false, dtab: 'ing', guide: false, guideStep: 10, plateGuide: true, ptr: null, stirFx: 0, stirAng: 0, muted: false, sauceSrc: 'pan', guideOpen: false, drawerMini: false, lastTick: 0, holding: null };

function toast(msg, ms = 2600) {
  const t = $('#toast'); const d = document.createElement('div'); d.textContent = msg; t.appendChild(d);
  while (t.children.length > 3) t.firstChild.remove();
  setTimeout(() => d.remove(), ms);
}
function modal(html, cls = '') {
  const m = $('#modal'); m.innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  return m.firstChild;
}
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }
function confirmBox(text, okLabel, onOk) {
  const b = modal(`<h3>${esc(text)}</h3><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn hot" data-x="ok">${esc(okLabel)}</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); onOk(); };
}
/** 完成画面の「気になった点」：短いメモを、プレイヤーに向けた文にする（good＝よかった点） */
const NOTE_SAY = {
  "味が薄い": ["味が薄く感じます。塩やしょうゆを少し足してみましょう。", 0],
  "塩辛い": ["しょっぱすぎます。塩を減らすか、具や水を足して薄めましょう。", 0],
  "焦げの苦味": ["焦げて苦みが出ています。火を弱めるか、早めに裏返しましょう。", 0],
  "汁物を平皿に盛っている": ["汁物が平らなお皿に盛られています。深皿やお椀に盛りましょう。", 0],
  "卵の殻が混入": ["卵の殻が入っています。割るときに気をつけましょう。", 0],
  "魚の内臓が残っている": ["魚の内臓が残っています。まな板で内臓を取ってから使いましょう。", 0],
  "エビの背わたが残っている": ["エビの背わたが残っています。下ごしらえで取りましょう。", 0],
  "過発酵": ["生地を発酵させすぎて、風味と食感が落ちています。発酵の時間を短くしましょう。", 0],
  "発酵不足で生地が詰まっている": ["発酵が足りず、生地が詰まって固くなっています。もう少し長く発酵させましょう。", 0],
  "チョコの表面が白くなった（温度の調整に失敗）": ["チョコの表面が白くなっています（テンパリングの失敗）。温度を上げ下げして整えましょう。", 0],
  "握りがゆるく、おにぎりが崩れる": ["握りがゆるく、おにぎりが崩れてしまいます。もう少ししっかり握りましょう。", 0],
  "握りすぎて固いおにぎり": ["強く握りすぎて固くなっています。ふんわり握りましょう。", 0],
  "形が整っていない": ["形が整っていません。何回か握って形をととのえましょう。", 0],
  "シャリを握りすぎて潰れている": ["シャリを強く握りすぎて、つぶれています。やさしく握りましょう。", 0],
  "握りが弱くシャリが崩れる": ["握りが弱く、シャリが崩れてしまいます。もう少ししっかり握りましょう。", 0],
  "米に芯が残っている": ["お米に芯が残っています。炊く時間や水の量を見直しましょう。", 0],
  "点心が破れている": ["皮が破れています。包むときはやさしく扱いましょう。", 0],
  "豆腐が崩れている": ["豆腐が崩れています。混ぜすぎないようにしましょう。", 0],
  "花椒のしびれ": ["花椒のしびれがよく効いています。", 1],
  "製氷機の透明な氷": ["製氷機の透明な氷で、見た目と口当たりが良くなっています。", 1]
};
function noteSay(notes) {
  const good = [], bad = [];
  for (const n of notes || []) {
    let m;
    if (NOTE_SAY[n]) { (NOTE_SAY[n][1] ? good : bad).push(NOTE_SAY[n][0]); continue; }
    if ((m = n.match(/^素材が良い（★(.+)）$/))) { good.push(`良い素材（★${m[1]}）を使ったので、味が引き立っています。`); continue; }
    if (/^[・\s]|[。！]$/.test(n) || n.startsWith('まだ') || n.startsWith('食材の')) { bad.push(n); continue; }
    bad.push(n + '。');
  }
  return { good, bad };
}
/** よかった点・気になった点を HTML に（箇条書き） */
function noteSayHTML(notes) {
  const { good, bad } = noteSay(notes); const li = a => a.map(t => `<li>${esc(t)}</li>`).join('');
  return (good.length ? `<div class="ev-note good"><b>よかった点</b><ul>${li(good)}</ul></div>` : '') + (bad.length ? `<div class="ev-note"><b>気になった点</b><ul>${li(bad)}</ul></div>` : '');
}
function addXP(sk, n) {
  const before = lvl(S.skills[sk]); S.skills[sk] += n; const after = lvl(S.skills[sk]);
  if (after > before) { const u = SKILLS[sk].unlocks[after]; toast(`${SKILLS[sk].name}が Lv${after} に上がった！${u ? '　使えるようになった：' + u : ''}`, 4200); }
}
const heatName = h => h === 0 ? '消火' : h <= 2 ? 'とろ火' : h <= 4 ? '弱火' : h <= 6 ? '中火' : h <= 8 ? '中強火' : '強火';

/* ---------- audio ---------- */
const AU = { ctx: null, siz: null, sizG: null };
// サウンドの ON/OFF はこの端末に覚えておく（Unity 版と同じ）
try { UI.muted = localStorage.getItem('cookinglife.muted') === '1'; } catch (e) { }
function setMuted(m) { UI.muted = m; try { localStorage.setItem('cookinglife.muted', m ? '1' : '0'); } catch (e) { } }
function audioInit() {
  if (AU.ctx || UI.muted) return;
  try {
    const C = new (window.AudioContext || window.webkitAudioContext)(); AU.ctx = C;
    const buf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .02 ? 1 : .35);
    const src = C.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = C.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 2200;
    const g = C.createGain(); g.gain.value = 0; src.connect(bp); bp.connect(g); g.connect(C.destination); src.start();
    AU.sizG = g; AU.noise = buf;
  } catch (e) { AU.ctx = null; }
}
function sfx(type) {
  const C = AU.ctx; if (!C || UI.muted) return;
  const t = C.currentTime; const g = C.createGain(); g.connect(C.destination);
  if (type === 'chop') { const s = C.createBufferSource(); s.buffer = AU.noise; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; s.connect(f); f.connect(g); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .07); s.start(t, Math.random()); s.stop(t + .08); }
  else if (type === 'ding') { const o = C.createOscillator(); o.frequency.value = 1320; o.connect(g); g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .8); o.start(t); o.stop(t + .8); }
  else if (type === 'crack') { const s = C.createBufferSource(); s.buffer = AU.noise; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3000; s.connect(f); f.connect(g); g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); s.start(t); s.stop(t + .06); }
  else if (type === 'pop') { const o = C.createOscillator(); o.frequency.setValueAtTime(300 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(120, t + .06); o.connect(g); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .07); o.start(t); o.stop(t + .08); }
  else if (type === 'pour') { const s = C.createBufferSource(); s.buffer = AU.noise; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; s.connect(f); f.connect(g); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); s.start(t, Math.random()); s.stop(t + .26); }
}
function audioTick() {
  if (!AU.ctx || !AU.sizG) return;
  let siz = 0;
  if (UI.screen === 'kitchen' && !UI.paused) {
    const P = K().pan; const oil = panOil(P);
    for (const p of P.pieces) if (P.T > 110 && p.moist > .3) siz += p.w / 150 * clamp((P.T - 110) / 100, 0, 1) * (oil > 1 ? 1.4 : .8);
    const Q = K().pot; if (Q.boilMode === 'oil') for (const p of Q.pieces) if (Q.T > 120 && p.moist > .3) siz += p.w / 120;
    if (Q.boilMode === 'water' && Q.T > 97 && Math.random() < .25 * Q.heat / 10) sfx('pop');
  }
  const vol = UI.muted ? 0 : clamp(siz, 0, 1) * (UI.station === 'pan' || UI.station === 'pot' ? .22 : .08);
  AU.sizG.gain.setTargetAtTime(vol, AU.ctx.currentTime, .15);
}

/* ---------- kitchen screen ---------- */
function renderKitchen() {
  const M = $('#main');
  M.innerHTML = `<div class="kitchen">
    <div class="stage">
      <div id="kTop" class="row" style="flex-wrap:nowrap;flex-direction:column;align-items:stretch;gap:6px"></div>
      <div class="tabs" id="kTabs" role="tablist"></div>
      <div class="cvwrap" id="cvwrap"><canvas id="cv" aria-label="調理台"></canvas><div class="hud" id="hud"></div><div id="heat"></div></div>
      <div class="bar" id="kAct"></div>
      <div class="selbar" id="kSel" hidden></div>
    </div>
    <aside class="drawer"><div class="dt" id="dTabs"></div><div class="dl" id="dl"></div></aside>
  </div>`;
  cv = $('#cv'); ctx = cv.getContext('2d');
  const ro = new ResizeObserver(sizeCanvas); ro.observe($('#cvwrap')); sizeCanvas();
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
  K().used = true;
  updateKitchen();
}
function sizeCanvas() {
  const wrap = $('#cvwrap'); if (!cv || !wrap) return; const r = wrap.getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1);
  CW = Math.max(100, r.width); CH = Math.max(100, r.height); cv.width = CW * DPR; cv.height = CH * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
function stationTabInfo(st) {
  const k = K(); const x = k[st];
  if (st === 'pan') { const burn = x.pieces.some(p => Math.max(p.brB, p.brT) > 1.05) || x.T > 235; return { t: x.heat || x.T > 40 ? `${Math.round(x.T)}℃` : `${x.pieces.length}品`, warn: burn }; }
  if (st === 'pot') { const m = x.pool.water > 15 ? '湯' : x.oil > 120 ? '油' : ''; return { t: x.heat || x.T > 40 ? `${m}${Math.round(x.T)}℃` : (m ? m + ' ' : '') + `${x.pieces.length}品`, warn: x.scorch > 5 && x.heat > 4 || x.T > 240 }; }
  if (st === 'oven') return { t: x.on || x.T > 40 ? `${Math.round(x.T)}℃` : (x.pieces.length ? `${x.pieces.length}品` : '空'), warn: x.pieces.some(p => Math.max(p.brB, p.brT) > 1.05) };
  if (st === 'plate') { const n = x.pieces.length + (x.pool.w > 1 ? 1 : 0); return { t: n ? `${n}品 ${Math.round(dishTemp(x))}℃` : '空' }; }
  return { t: x.pieces.length ? `${x.pieces.length}品` : '空' };
}
function updateTabs() {
  const el = $('#kTabs'); if (!el) return;
  if (el.children.length === STATIONS.length) {
    STATIONS.forEach((st, i) => { const b = el.children[i]; const inf = stationTabInfo(st); b.classList.toggle('cur', UI.station === st); b.classList.toggle('warn', !!inf.warn); b.setAttribute('aria-selected', UI.station === st); const sp = b.querySelector('span'); if (sp.textContent !== inf.t) sp.textContent = inf.t; });
    return;
  }
  el.innerHTML = STATIONS.map(st => { const i = stationTabInfo(st); return `<button class="tab ${UI.station === st ? 'cur' : ''} ${i.warn ? 'warn' : ''}" role="tab" aria-selected="${UI.station === st}" data-st="${st}">${(KIT_IMG[TAB_ICON[st]] || (st === "sushi" && sprURL("dd_s_maguro"))) ? `<img src="${KIT_IMG[TAB_ICON[st]] || sprURL("dd_s_maguro")}" alt="" class="tab-ic">` : ""}<b>${ST_NAME[st]}</b><span>${esc(i.t)}</span></button>`; }).join('');
  el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { UI.station = b.dataset.st; UI.sel.clear(); particles.length = 0; updateKitchen(); });
}
function updateKitchen() {
  if (UI.screen !== 'kitchen') return;
  updateTabs(); updateTop(); updateHud(); updateActions(); updateSel(); updateDrawer();
}
function updateTop() {
  const el = $('#kTop'); if (!el) return;
  let h = '';
  if (S.contest) { const c = CONTESTS.find(x => x.id === S.contest); h += `<div class="chip" style="background:#2b2416;border-color:#6f5222">🏆 ${esc(c.name)} 出場中 — 完成したら「出品する」${c.reqText ? '　条件：' + esc(c.reqText) : ''}</div>`; }
  if (S.rest.open) {
    const now = performance.now();
    h += `<div class="tickets" id="kTickets">${ticketsHTML()}</div>`;
  }
  if (S.guide) {
    const gd = guideData();
    h += `<div class="guide"><div class="row" style="justify-content:space-between"><b>レシピガイド：${esc(gd.name)}</b><span class="row"><button class="btn sm" data-g="buy">不足食材を購入</button><button class="btn sm" data-g="tog">${UI.guideOpen ? '閉じる' : '開く'}</button><button class="btn sm" data-g="end">終了</button></span></div>${UI.guideOpen ? `<div class="muted" style="margin-top:4px">${gd.ings.map(i => `<span class="pill ${i.ok ? 'ok' : 'warn'}" style="margin:2px">${esc(i.label)}${i.cut ? `（${esc(i.cut)}）` : ''}</span>`).join('')}</div><ol>${gd.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}</div>`;
  }
  el.innerHTML = h; el.hidden = !h;
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const a = b.dataset.g; if (a === 'tog') UI.guideOpen = !UI.guideOpen; if (a === 'end') S.guide = null; if (a === 'buy') buyMissing(); updateTop(); });
}
function ticketsHTML() {
  const now = performance.now();
  return S.rest.cust.length ? S.rest.cust.map((c, ci) => { const left = clamp(1 - (now - c.arrive) / (c.patience * 1000), 0, 1); return `<div class="ticket"><b>${esc(c.name)}${c.vip ? ' ★VIP' : ''}</b>${esc(c.order.text)}<div style="font-size:11px;color:#6b5a44">${yen(c.order.price)}</div>${c.staffCooking ? `<div style="font-size:11px;color:#3c6b41">${esc(c.staffCooking)}が調理中</div>` : (c.order.type === 'menu' && S.staff.length ? `<button class="btn sm" data-auto="${ci}" style="margin-top:3px;min-height:26px;background:#2b2416;color:#f0e9dd">スタッフに任せる</button>` : '')}<i style="width:${left * 100}%"></i></div>`; }).join('') : '<div class="chip">営業中：お客さんを待っています…</div>';
}
function refreshTickets() { const t = $('#kTickets'); if (t) t.innerHTML = ticketsHTML(); else if (S.rest.open) updateTop(); }
function clockStr() { return `${String(Math.floor(S.min / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.min % 60)).padStart(2, '0')}`; }
function hudChips(st) {
  const k = K(); let h = '';
  if (st === 'board') h += `<div class="chip">${UI.boardMode === 'knife' ? '食材をタップして選ぶと、下に切り方が出ます' : UI.boardMode === 'peel' ? '食材の上をこすって皮をむく' : 'ドラッグで移動'}</div><div class="chip">${esc(KNIVES[S.tools.knife].name)} 切れ味 <span class="num">${Math.round(S.tools.sharp)}%</span>${k.board.dirty ? '　<span style="color:var(--hot)">まな板に生肉汚れ</span>' : ''}</div>`;
  if (st === 'oven') h += ovenChips();
  h += extraChips(st);
  if (st === 'bowl' && K().bowl.pieces.some(p => p.comp.yeast && isDough(p))) { const d = K().bowl.pieces.find(p => p.comp.yeast && isDough(p)); h += `<div class="chip">発酵 ${Math.round((d.proof || 0) * 100)}%・グルテン ${Math.round(Math.min(2, d.elastic) * 50)}%${K().bowl.proofer ? '・発酵器35℃' : ''}</div>`; }
  if (st === 'pan') { const P = k.pan; h += `<div class="chip big" style="color:${P.T > 230 ? 'var(--hot)' : 'inherit'}">${Math.round(P.T)}℃</div><div class="chip">油 <span class="num">${r1(panOil(P))}g</span>${P.pool.w > .5 ? `・煮汁 <span class="num">${r1(P.pool.w)}g</span>` : ''}${P.lid ? '・フタ' : ''}</div>`; }
  if (st === 'pot') { const Q = k.pot; const m = Q.pool.water > 15 ? `水 ${Math.round(Q.pool.water)}ml` : Q.oil > 120 ? `揚げ油 ${Math.round(Q.oil)}g` : Q.oil > 0 ? `油 ${Math.round(Q.oil)}g` : '空'; h += `<div class="chip big" style="color:${Q.T > 230 ? 'var(--hot)' : 'inherit'}">${Math.round(Q.T)}℃</div><div class="chip">${m}${Q.pool.w - Q.pool.water > 2 ? `・溶け込んだ具材 ${Math.round(Q.pool.w - Q.pool.water)}g` : ''}${Q.lid ? '・フタ' : ''}${Q.scorch > 5 ? '・<span style="color:var(--hot)">焦げ付き</span>' : ''}</div>`; }
  if (st === 'plate') { const L = k.plate; const W = L.pieces.reduce((a, p) => a + p.w, 0) + L.pool.w + (L.sauceP ? L.sauceP.w : 0); h += `<div class="chip">${{ flat: '平皿', deep: '深皿', bowl: '茶碗', don: 'どんぶり' }[L.type]}・<span class="num">${Math.round(W)}g・${Math.round(dishTemp(L))}℃</span></div><div class="chip">${UI.plateMode === 'sauce' ? 'なぞってソースを描く' : 'なぞって動かす・選んで回す（⟲⟳）'}</div>`; }
  return h;
}
function refreshHud() {
  const l = $('#hudLive'); if (l) l.innerHTML = hudChips(UI.station);
  const c = $('#hudClock'); if (c) c.textContent = clockStr();
  const hb = $('#heat'); const b = hb && hb.querySelector('b'); const x = K()[UI.station];
  if (b && x && UI.station === 'oven') { const t = `${x.set}℃`; if (b.textContent !== t) b.textContent = t; }
  else if (b && x && x.heat != null) { const t = `${x.heat} ${heatName(x.heat)}`; if (b.textContent !== t) b.textContent = t; }
}
function updateHud() {
  const el = $('#hud'), hb = $('#heat'); if (!el) return;
  const st = UI.station; const k = K();
  let h = `<div id="hudLive" style="display:contents">${hudChips(st)}</div>`;
  h += `<div class="chip hud-clk" style="margin-left:auto;display:flex;gap:6px;align-items:center"><span class="num" id="hudClock">${clockStr()}</span><button class="btn sm" data-sp="pause" aria-label="一時停止">${UI.paused ? '▶' : '⏸'}</button><button class="btn sm" data-sp="speed" aria-label="時間の速さ">×${UI.speed}</button></div>`;
  el.innerHTML = h;
  el.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { if (b.dataset.sp === 'pause') UI.paused = !UI.paused; else UI.speed = UI.speed === 1 ? 2 : UI.speed === 2 ? 4 : UI.speed === 4 ? 8 : 1; updateHud(); });
  if (st === 'pan' || st === 'pot') {
    const x = k[st];
    hb.className = 'heat'; hb.innerHTML = `<label for="heatR">火力</label><input type="range" id="heatR" min="0" max="10" step="1" value="${x.heat}"><b>${x.heat} ${heatName(x.heat)}</b>`;
    hb.querySelector('input').oninput = e => { x.heat = +e.target.value; hb.querySelector('b').textContent = `${x.heat} ${heatName(x.heat)}`; if (x.heat > 0) logStep(`${ST_NAME[st]}の火力を${heatName(x.heat)}に`); updateTabs(); };
  } else if (st === 'oven') {
    const O = k.oven;
    hb.className = 'heat'; hb.innerHTML = `<label for="heatR">設定温度</label><input type="range" id="heatR" min="100" max="250" step="10" value="${O.set}"><b>${O.set}℃</b>`;
    hb.querySelector('input').oninput = e => { O.set = +e.target.value; hb.querySelector('b').textContent = `${O.set}℃`; logStep(`オーブンを${O.set}℃に設定`); };
  } else { hb.className = ''; hb.innerHTML = ''; }
}
function actBtn(id, label, opt = {}) { return `<button class="btn sm ${opt.cls || ''}" data-a="${id}" ${opt.dis ? 'disabled' : ''} ${opt.title ? `title="${esc(opt.title)}"` : ''}>${label}</button>`; }
function updateActions() {
  const el = $('#kAct'); if (!el) return; const st = UI.station; const k = K(); let h = '';
  if (st === 'board') {
    h += actBtn('m_knife', '🔪 包丁', { cls: UI.boardMode === 'knife' ? 'on' : '' }) + actBtn('m_peel', '皮むき', { cls: UI.boardMode === 'peel' ? 'on' : '' }) + actBtn('m_move', '移動', { cls: UI.boardMode === 'move' ? 'on' : '' });
    if (lvl(S.skills.knife) >= 2) h += actBtn('guide', `ガイド ${UI.guide ? UI.guideStep + 'mm' : 'OFF'}`, { cls: UI.guide ? 'on' : '' });
    h += actBtn('selall', '全選択') + actBtn('washboard', 'まな板を洗う', { cls: k.board.dirty ? 'hot' : '' });
  } else if (st === 'sushi') { h += sushiActions();
  } else if (st === 'oven') { h += ovenActions();
  } else if (st === 'bowl') {
    const mix = k.bowl.pieces.find(p => p.look === 'mix');
    h += actBtn('selall', '全選択') + actBtn('taste', '味見') + bowlExtraActions();
    if (mix && mix.form === 'paste') h += actBtn('shape', '分割して成形');
    if (mix && Object.keys(mix.comp).every(c => isSeason(c) || ING[c].kind === 'season') && k.bowl.pieces.length === 1) h += actBtn('savesauce', 'オリジナル調味料として保存');
  } else if (st === 'pan') {
    const P = k.pan;
    h += actBtn('lid', P.lid ? 'フタを取る' : 'フタをする', { cls: P.lid ? 'on' : '' }) + actBtn('taste', '味見') + actBtn('toplate', '皿に盛る', { cls: 'pri' }) + actBtn('flipall', '全部裏返す') + actBtn('selall', '全選択') + actBtn('cleanpan', 'フライパンを洗う');
  } else if (st === 'pot') {
    const Q = k.pot;
    h += actBtn('lid', Q.lid ? 'フタを取る' : 'フタをする', { cls: Q.lid ? 'on' : '' }) + actBtn('stir', 'かき混ぜる') + actBtn('ladle', '量って盛る', { cls: 'pri' });
    if (S.layoutOwned && S.layoutOwned.sousvide && Q.pool.water > 15) h += actBtn('sv', Q.sv ? '低温調理を止める' : '低温調理 63℃', { cls: Q.sv ? 'on' : '' });
    if (Q.pool.water > 15) h += actBtn('drain', '湯を切る');
    h += actBtn('steamer', Q.steamer ? 'せいろを外す' : 'せいろをのせる', { cls: Q.steamer ? 'on' : '' }) + actBtn('taste', '味見') + actBtn('selall', '全選択');
    if (Q.oil > 0) h += actBtn('dropoil', '油をあける');
    h += actBtn('cleanpot', '鍋を洗う');
  } else if (st === 'plate') {
    const L = k.plate;
    h += actBtn('pm_move', '配置', { cls: UI.plateMode === 'move' ? 'on' : '' }) + actBtn('pm_sauce', 'ソース', { cls: UI.plateMode === 'sauce' ? 'on' : '' });
    h += actBtn('dish_flat', '平皿', { cls: L.type === 'flat' ? 'on' : '' }) + actBtn('dish_deep', '深皿', { cls: L.type === 'deep' ? 'on' : '' }) + actBtn('dish_bowl', '茶碗', { cls: L.type === 'bowl' ? 'on' : '' }) + actBtn('dish_don', 'どんぶり', { cls: L.type === 'don' ? 'on' : '' });
    h += actBtn('finish', '完成！', { cls: 'pri' }) + actBtn('taste', '味見');
    if (lvl(S.skills.plate) >= 3) h += actBtn('tpl', 'お手本');
    h += actBtn('cleanplate', '皿を空にする');
  }
  const X2 = k[st]; const hasStuff = X2.pieces.length || (X2.pool && X2.pool.w > .5);
  h += actBtn('trash', UI.sel.size ? `🗑 選択した${UI.sel.size}品を廃棄` : `🗑 ${ST_NAME[st]}を全部廃棄`, { cls: 'hot', dis: !hasStuff });
  el.innerHTML = h;
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => doAction(b.dataset.a));
}
function selected() { const L = K()[UI.station].pieces; return L.filter(p => UI.sel.has(p.id)); }
function selInfo(sel) {
  const p = sel[0]; let info = '';
  if (sel.length === 1) {
    const cs = cutStyle(p);
    const I = ING[p.ing] || {};
    info += `<b>${esc(pieceName(p))}</b><span class="num">${r1(p.w)}g</span>${p.pile ? `<span class="pill">${p.n.toLocaleString()}個</span>` : ''}${cs ? `<span class="pill">${cs}</span>` : ''}`;
    if (p.peel != null) info += `<span class="pill ${p.peel >= 1 ? 'ok' : 'warn'}">${p.peel >= 1 ? '皮むき済' : '皮 ' + Math.round((1 - p.peel) * 100) + '%残'}</span>`;
    if (I.cat === '野菜' || I.cat === '香味野菜' || I.cat === 'ハーブ') info += `<span class="pill ${p.washed ? 'ok' : ''}">${p.washed ? '洗浄済' : '未洗浄'}</span>`;
    if (p.contam) info += '<span class="pill bad">交差汚染</span>';
    if (p.shell) info += '<span class="pill bad">殻混入</span>';
    info += `<span class="pill">${doneText(p)}</span>`;
    if (S.tools.thermo) info += `<span class="pill">中心 <span class="num">${Math.round(p.core)}℃</span>（最高${Math.round(p.maxCore)}℃）</span>`;
    else if (lvl(S.skills.heat) >= 2) { const err = lvl(S.skills.heat) >= 6 ? 4 : 10; info += `<span class="pill">中心 約${Math.round(p.core / err) * err}℃</span>`; }
    if (Math.max(p.brB, p.brT) > .05) info += `<span class="pill">焼き色 表${brText(p.brT)}／裏${brText(p.brB)}</span>`;
  } else info += `<b>${sel.length}品を選択</b><span class="num">${r1(sel.reduce((a, q) => a + q.w, 0))}g</span>`;
  return info;
}
function refreshSel() { const el = $('#kSel'); if (!el || el.hidden) return; const sel = selected(); if (!sel.length) return updateSel(); const i = el.querySelector('.info'); if (i) i.innerHTML = selInfo(sel); }
function updateSel() {
  const el = $('#kSel'); if (!el) return;
  const sel = selected(); if (!sel.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false; const st = UI.station; const p = sel[0];
  const info = selInfo(sel);
  let b = '';
  for (const d of STATIONS) if (d !== st) b += actBtn('to_' + d, '→' + ST_NAME[d]);
  // 自動の切り方ボタンは出さない（食材を選んで「切り方」を押せば切れる）
  // if (st === 'board' && sel.length === 1 && lvl(S.skills.knife) >= 3 && !p.pile && p.form === 'solid') b += actBtn('auto_slice', '自動:薄切り') + actBtn('auto_cube', '自動:角切り') + actBtn('auto_jul', '自動:千切り') + actBtn('auto_mince', '自動:みじん');
  if (sel.some(q => !q.washed && ['野菜', '香味野菜', 'ハーブ'].includes((ING[q.ing] || {}).cat))) b += actBtn('wash', '洗う');
  if (sel.length >= 2 && (st === 'board' || st === 'plate' || st === 'bowl') && sel.every(q => q.ing === sel[0].ing && q.look !== 'mix')) b += actBtn('gather', 'まとめる');
  if (sel.length === 1 && (p.pile || p.form === 'paste' || p.look === 'mix' || p.form === 'grain' || p.form === 'liquid')) b += actBtn('split', '分ける');
  if (st === 'pan') b += actBtn('flip', '選んだのを裏返す');
  if (st === 'plate') b += actBtn('rotl', '⟲') + actBtn('rotr', '⟳');
  if (sel.length === 1 && p.form === 'egg' && st !== 'pot') b += `<span class="pill">下にスワイプして割る</span>`;
  if (st === 'pot' || st === 'pan') b += actBtn('remove', '取り出す');
  b += specialActs(sel, st);
  b += actBtn('store', '保存') + actBtn('discard', '捨てる', { cls: 'hot' });
  el.innerHTML = `<div class="info">${info}</div><div class="bar">${b}</div>`;
  el.querySelectorAll('[data-a]').forEach(x => x.onclick = () => doAction(x.dataset.a));
}
function brText(b) { return b < .1 ? 'なし' : b < .35 ? '薄い' : b < .7 ? 'きつね色' : b < 1 ? '濃い' : b < 1.3 ? '焦げ気味' : '焦げ'; }
function doneText(p) {
  const pr = PROF[(ING[p.ing] || {}).prof] || {}; const lv = lvl(S.skills.heat); const mc = p.maxCore;
  if (p.look === 'mix' && p.form === 'paste') return mc < 45 ? '生' : mc < 72 ? '中が生っぽい' : '中まで火が通った';
  if (pr.meat) { if (mc < 40) return '生'; if (lv < 2 && !S.tools.thermo) return mc < 60 ? '表面が焼けている' : '火が通っていそう'; return mc < 50 ? 'レア' : mc < 58 ? 'ミディアムレア' : mc < 65 ? 'ミディアム' : mc < 75 ? 'ミディアムウェル' : 'ウェルダン'; }
  if (pr.egg) return p.form === 'egg' ? (mc < 55 ? '生' : mc < 66 ? '半熟' : mc < 75 ? '半熟〜固め' : '固ゆで') : (p.mxB < 74 ? '生' : mc < 66 ? '半熟' : '固まった');
  if (pr.softTime) return p.soft < .12 ? '生' : p.soft < .6 ? '歯ごたえあり' : p.soft < 1.4 ? '柔らかい' : p.soft < 2 ? 'とても柔らかい' : '煮崩れ';
  return mc > 60 ? '温かい' : '常温';
}

/* ---------- drawer ---------- */
function updateDrawer() {
  const t = $('#dTabs'), l = $('#dl'); if (!t) return;
  t.innerHTML = [['ing', '食材'], ['sea', '調味料'], ['tool', '道具']].map(([k, n]) => `<button class="${UI.dtab === k ? 'cur' : ''}" data-dt="${k}">${n}</button>`).join('');
  // 大きさは1つのボタンで「標準 → 大きく → たたむ → 標準」と順に切り替える
  const dsz = UI.drawerMini ? ['開く', '▲', '食材パネルを開く'] : UI.drawerBig ? ['たたむ', '▼', '食材パネルをたたむ'] : ['大きく', '⇧', '食材パネルを大きくする'];
  t.insertAdjacentHTML('beforeend', `<button class="dmin dsz" data-dsz aria-label="${dsz[2]}"><i>${dsz[1]}</i>${dsz[0]}</button>`);
  t.closest('.drawer').classList.toggle('mini', UI.drawerMini); t.closest('.drawer').classList.toggle('dbig', !!UI.drawerBig && !UI.drawerMini);
  t.querySelector('[data-dsz]').onclick = () => { if (UI.drawerMini) { UI.drawerMini = false; UI.drawerBig = false; } else if (UI.drawerBig) { UI.drawerMini = true; UI.drawerBig = false; } else UI.drawerBig = true; updateDrawer(); setTimeout(sizeCanvas, 0); };
  t.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { if (UI.drawerMini) UI.drawerMini = false; else if (UI.dtab === b.dataset.dt) UI.drawerMini = true; UI.dtab = b.dataset.dt; updateDrawer(); setTimeout(sizeCanvas, 0); });
  let h = '';
  const target = UI.station;
  if (UI.dtab === 'ing') {
    const grp = x => { if (x.dish) return '料理'; const c = (ING[x.id] || {}).cat || ''; if (/肉|ホルモン|ジビエ|ブロック/.test(c)) return '肉'; if (/魚|マグロ|鮭|ふぐ|カニ|イカ|ホタテ|介|海藻/.test(c)) return '魚介'; if (/野菜|ハーブ|キノコ|果物|フルーツ|豆|種実/.test(c)) return '野菜'; if (/米|麺|パン|粉|生地|皮/.test(c)) return '主食'; return 'その他'; };
    const all = S.inv.filter(x => x.dish || (!isSeason(x.id) && (ING[x.id] || {}).kind !== 'drink')).sort((a, b) => (a.dish ? 1 : 0) - (b.dish ? 1 : 0) || (ING[a.id]?.cat || '').localeCompare(ING[b.id]?.cat || ''));
    const groups = ['肉', '魚介', '野菜', '主食', 'その他', '料理'].filter(g => all.some(x => grp(x) === g));
    if (UI.ingGrp && !groups.includes(UI.ingGrp)) UI.ingGrp = null;
    const lots = UI.ingGrp ? all.filter(x => grp(x) === UI.ingGrp) : all;
    if (all.length) h += `<div class="ihint">タップで <b>${ST_NAME[target] || 'まな板'}</b> へ入れる</div>`;
    if (groups.length > 1) h += `<div class="ifil">${['すべて', ...groups].map(g => `<button class="${(UI.ingGrp || 'すべて') === g ? 'on' : ''}" data-ig="${g}">${g}</button>`).join('')}</div>`;
    if (!all.length) h += `<div class="muted" style="padding:10px;grid-column:1/-1">食材がありません。メニューの「食材ショップ」で買いましょう。</div>`;
    for (const x of lots) {
      if (x.dish) { h += `<button class="ingt" data-take="${x.uid}" title="${esc(x.dish.name)}">${dishThumb(x, 44) || `<div class="sw" style="background:${rgb(x.dish.col || [180, 140, 90])}"></div>`}<b>${esc(x.dish.name)}</b><small>調理済み ${Math.round(x.dish.w)}g</small></button>`; continue; }
      const I = ING[x.id]; if (!I) continue;
      const amt = `${Math.round(x.amt)}${I.unit}`;
      const fc = x.fresh < 25 ? 'var(--hot)' : x.fresh < 55 ? '#e8b04a' : 'var(--muted)';
      h += `<button class="ingt" data-take="${x.uid}" title="${esc(I.name)}を${ST_NAME[target]}へ出す">${swHTML(x.id)}<b>${esc(I.name)}</b><small>${amt}・<span style="color:${fc}">鮮${Math.round(x.fresh)}</span>${x.loc === 'freezer' ? '・冷凍' : ''}</small><small class="stars">${'★'.repeat(x.q)}</small></button>`;
    }
  } else if (UI.dtab === 'sea') {
    h += `<div class="muted" style="font-size:12px">投入先：<b style="color:var(--fg)">${ST_NAME[target]}${target === 'board' && UI.sel.size ? '（選択中の食材）' : ''}</b>${S.tools.scale ? '・スケールで計量' : ''}</div>`;
    const ids = [...new Set([...SEASON_ORDER, ...Object.keys(S.custom).filter(id => ING[id] && ING[id].kind === 'season'), ...S.inv.filter(l => !l.dish && ING[l.id] && ING[l.id].kind === 'season').map(l => l.id)])];   // 持っている調味料は、決まった並びになくても出す（コチュジャン・ごま油など）
    for (const id of ids) {
      const I = ING[id]; if (!I) continue;
      const have = I.free ? Infinity : invAmt(id); if (!I.free && have <= 0) continue;
      const tsp = I.tsp; const sp = I.spoonName || '小さじ';
      h += `<div class="ing sea2">${swHTML(id)}<div class="nm">${esc(I.name)}<small>${I.free ? '使い放題' : Math.round(have) + (I.unit === 'ml' ? 'ml' : 'g')}</small></div><div class="acts">`;
      if (I.form === 'powder' || I.form === 'coat') h += `<button class="btn sm" data-sea="${id}" data-g="${r1(Math.min(.4, tsp * .1))}">少々</button>`;
      h += `<button class="btn sm" data-sea="${id}" data-g="${tsp}">${sp}</button>`;
      if (!I.spoonName) h += `<button class="btn sm" data-sea="${id}" data-g="${tsp * 3}">大さじ</button>`;
      if (id === 'water') h += `<button class="btn sm" data-sea="water" data-g="500">500ml</button>`;
      if ((id === 'oil' || id === 'oliveoil') && target === 'pot') h += `<button class="btn sm" data-sea="${id}" data-g="500">揚げ油500</button>`;
      h += `<button class="btn sm" data-hold="${id}">長押しで注ぐ</button></div></div>`;
    }
  } else {
    const kn = KNIVES[S.tools.knife];
    h += `<div class="ing"><div class="nm">${esc(kn.name)}<small>切れ味 ${Math.round(S.tools.sharp)}%</small></div><div class="acts"><button class="btn sm" data-tool="sharpen" ${S.tools.whetstone ? '' : 'disabled'}>研ぐ</button></div></div>`;
    h += `<div class="ing"><div class="nm">使うフライパン<small>${esc(PANS[S.tools.pan].note)}</small></div><div class="acts">${S.tools.pans.map(p => `<button class="btn sm ${S.tools.pan === p ? 'on' : ''}" data-pan="${p}">${PANS[p].name.replace('フライパン', '')}</button>`).join('')}</div></div>`;
    h += `<div class="ing"><div class="nm">使う包丁</div><div class="acts">${S.tools.knives.map(p => `<button class="btn sm ${S.tools.knife === p ? 'on' : ''}" data-knife="${p}">${KNIVES[p].name}</button>`).join('')}</div></div>`;
    h += `<div class="ing"><div class="nm">キッチンタイマー<small>${UI.timer ? '残り ' + Math.max(0, Math.ceil((UI.timer - K().t) / 60)) + '分（ゲーム内）' : '未設定'}</small></div><div class="acts">${[1, 3, 5, 8, 10].map(m => `<button class="btn sm" data-timer="${m}">${m}分</button>`).join('')}</div></div>`;
    if (S.staff.length) {
      h += `<div class="muted" style="font-size:12px;margin-top:4px">スタッフに頼む</div>`;
      for (const s of S.staff) h += `<div class="ing"><div class="nm">${esc(s.name)}<small>包丁${s.sk.knife} 火${s.sk.heat} 味${s.sk.taste} 盛${s.sk.plate}・疲労${Math.round(s.fatigue)}</small></div><div class="acts"><button class="btn sm" data-staff="${s.id}" data-job="prep">下処理</button><button class="btn sm" data-staff="${s.id}" data-job="taste">味見</button><button class="btn sm" data-staff="${s.id}" data-job="clean">洗い物</button></div></div>`;
    }
    h += `<div class="ing"><div class="nm">サウンド</div><div class="acts"><button class="btn sm" data-tool="mute">${UI.muted ? 'OFF' : 'ON'}</button></div></div>`;
    h += `<div class="ing"><div class="nm">キッチンを全部片付ける<small>調理中の食材をすべて捨てる</small></div><div class="acts"><button class="btn sm hot" data-tool="wipe">片付ける</button></div></div>`;
  }
  l.innerHTML = h; l.classList.toggle('grid', UI.dtab === 'ing');
  l.querySelectorAll('[data-ig]').forEach(b => b.onclick = () => { UI.ingGrp = b.dataset.ig === 'すべて' ? null : b.dataset.ig; updateDrawer(); });
  l.querySelectorAll('[data-take]').forEach(b => b.onclick = () => { UI.lastTake = +b.dataset.take; takeLot(+b.dataset.take); });
  l.querySelectorAll('[data-sea]').forEach(b => b.onclick = () => addSeasoning(b.dataset.sea, +b.dataset.g, UI.station, true));
  l.querySelectorAll('[data-hold]').forEach(b => {
    const id = b.dataset.hold;
    const start = e => { e.preventDefault(); audioInit(); UI.holding = { id, t0: performance.now(), g: 0, el: b }; b.classList.add('on'); };
    const end = () => { if (!UI.holding) return; const h2 = UI.holding; UI.holding = null; b.classList.remove('on'); if (typeof holdBubble === 'function') holdBubble(null); if (h2.g > 0) addSeasoning(h2.id, h2.g, UI.station, true); updateDrawer(); };
    b.addEventListener('pointerdown', start); b.addEventListener('pointerup', end); b.addEventListener('pointerleave', end); b.addEventListener('pointercancel', end);
  });
  l.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => {
    const a = b.dataset.tool;
    if (a === 'sharpen') { S.tools.sharp = Math.min(100, S.tools.sharp + 35); toast('包丁を研いだ（切れ味 ' + Math.round(S.tools.sharp) + '%）'); addXP('knife', 4); }
    if (a === 'mute') { setMuted(!UI.muted); if (!UI.muted) audioInit(); }
    if (a === 'wipe') return confirmBox('調理中の食材をすべて捨てますか？', '片付ける', () => { const t = K().plate.type; S.kitchen = freshKitchen(); K().plate.type = t; K().used = true; UI.sel.clear(); updateKitchen(); });
    updateDrawer();
  });
  l.querySelectorAll('[data-pan]').forEach(b => b.onclick = () => { if (K().pan.pieces.length && K().pan.T > 40) return toast('加熱中はフライパンを替えられません'); S.tools.pan = b.dataset.pan; updateDrawer(); updateHud(); });
  l.querySelectorAll('[data-knife]').forEach(b => b.onclick = () => { S.tools.knife = b.dataset.knife; updateDrawer(); });
  l.querySelectorAll('[data-timer]').forEach(b => b.onclick = () => { UI.timer = K().t + (+b.dataset.timer) * 60; toast(`タイマー ${b.dataset.timer}分（ゲーム内時間）`); updateDrawer(); });
  l.querySelectorAll('[data-staff]').forEach(b => b.onclick = () => staffJob(b.dataset.staff, b.dataset.job));
}
function takeLot(uid) {
  const x = S.inv.find(l => l.uid === uid); if (!x) return;
  if (x.dish) {
    const p = x.dish.piece; p.id = nid(); p.fresh = x.fresh;
    S.inv.splice(S.inv.indexOf(x), 1);
    if (p.w > 1) addPieceTo(UI.station, p);
    if (x.dish.pool) { const st = ['pot', 'pan', 'plate'].includes(UI.station) ? UI.station : 'pot'; addPool(K()[st].pool, x.dish.pool); }
    toast(`${x.dish.name}を取り出した`); updateKitchen(); return;
  }
  const I = ING[x.id];
  if (I.unit === 'g' || I.unit === 'ml') {
    const max = Math.round(x.amt);
    const def = Math.min(max, I.buyQty <= 100 ? I.buyQty : I.id === 'pasta' ? 100 : I.id === 'rice' ? 200 : I.buyQty);
    const b = modal(`<h3>${esc(I.name)}を取り出す</h3><p class="muted" style="margin:0">在庫 ${max}${I.unit}　→ ${ST_NAME[UI.station]}へ</p>
      <input type="range" id="amtR" min="1" max="${max}" value="${def}"><div class="row"><b class="num big" id="amtV" style="font-size:28px">${def}${I.unit}</b></div>
      <div class="row">${[10, 50, 100, 150, 200, 300].filter(v => v <= max).map(v => `<button class="btn sm" data-v="${v}">${v}</button>`).join('')}<button class="btn sm" data-v="${max}">全部</button></div>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">取り出す</button></div>`);
    const r = b.querySelector('#amtR'), v = b.querySelector('#amtV');
    r.oninput = () => v.textContent = r.value + I.unit;
    b.querySelectorAll('[data-v]').forEach(q => q.onclick = () => { r.value = q.dataset.v; r.oninput(); });
    b.querySelector('[data-x=no]').onclick = closeModal;
    b.querySelector('[data-x=ok]').onclick = () => { closeModal(); takeIng(x.id, +r.value); };
  } else takeIng(x.id, 1);
}
// 食材を入れたとき、パネルの上に少し大きめに出す
function ingFlash(msg) {
  const d = $('.drawer'); if (!d) return;
  let f = d.querySelector('.iflash'); if (!f) { f = document.createElement('div'); f.className = 'iflash'; d.appendChild(f); }
  f.textContent = '✓ ' + msg; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
}
function takeIng(id, amt) {
  const t = invTake(id, amt); if (!t) return;
  const I = ING[id];
  const g = I.unit === 'g' || I.unit === 'ml' ? t.got : 0;
  let pieces = [];
  if (g) pieces = makePieces(id, g, Math.round(t.q), t.fresh);
  else for (let i = 0; i < t.got; i++) pieces.push(...makePieces(id, I.unitW * (.9 + Math.random() * .2), Math.round(t.q), t.fresh));
  if (S.inv.some(l => l.id === id && l.frozen) || t.frozen) for (const p of pieces) { p.core = -5; p.moist *= .96; }
  let st = UI.station;
  for (const p of pieces) addPieceTo(st, p);
  logStep(`${I.name}${g ? ' ' + Math.round(g) + I.unit : ' ' + t.got + I.unit}を用意`);
  if (!$('.drawer')) toast(`${I.name}を${ST_NAME[st]}へ`);
  ingFlash(`${I.name}を${ST_NAME[st] || ''}へ入れた`);
  updateKitchen();
}
function addPieceTo(st, p) {
  const X = K()[st];
  if ((st === 'pan' || st === 'pot') && p.form === 'liquid' && !(p.comp.egg > p.w * .2) && p.look === 'mix') { // sauce → pool
    addPool(X.pool, pieceToPool(p)); logStep(`${pieceName(p)}を${ST_NAME[st]}へ`); return;
  }
  if (st === 'pan') {
    const P = X; const T0 = P.T;
    const tool = PANS[S.tools.pan];
    P.T -= p.w * Math.max(0, P.T - p.core) / (tool.cap * 1000) * 1.2;
    if (p.form === 'liquid') { const th = p.comp.egg ? (p.look === 'mix' ? 7 : 9) : 6; const d = clamp(Math.sqrt(4 * p.w * 1000 / th / Math.PI), 60, 225); p.fw = p.fh = d; p.dims = [d, d, th]; }
    const pr = PROF[(ING[p.ing] || {}).prof] || {};
    K().log.push({ k: 'addHot', T: T0, protein: !!(pr.meat || pr.egg), t: Math.round(K().t), text: `${pieceName(p)}をフライパンへ（${Math.round(T0)}℃）` });
    if (T0 < 60 && pr.meat) toastOnce('cold' + p.id, 'フライパンがまだ冷たいです。先に温めておくと、焼き色がつきやすくなります');
  }
  if (st === 'pot') {
    const Q = X;
    if (Q.pool.water > 15) { const m = Q.pool.w + 400; Q.T = (Q.T * m + p.core * p.w * .8) / (m + p.w * .8); }
    else if (Q.oil > 120) { Q.T -= p.w * Math.max(0, Q.T - p.core) / (Q.oil * 2.2); }
    logStep(`${pieceName(p)}を鍋へ（${Math.round(Q.T)}℃以上まで焼きましょう）`);
  }
  if (st === 'oven') {
    const O = X; K().log.push({ k: 'addHot', T: O.T, protein: !!(PROF[(ING[p.ing] || {}).prof] || {}).meat, t: Math.round(K().t), text: `${pieceName(p)}をオーブンへ（${Math.round(O.T)}℃）` });
    if (p.form === 'liquid' && !isChoco(p)) { p.dims = [90, 90, 32]; p.fw = p.fh = 90; p.ramekin = true; }
    if (!O.on || O.T < O.set - 30) toastOnce('preheat' + Math.floor(K().t / 300), 'オーブンがまだ温まっていません。先に温めておくと、ふっくら焼けます');
  }
  if (st === 'board' && p.form === 'liquid') { toast('液体はまな板に置けません。ボウルへ移しました'); st = 'bowl'; }
  if (st === 'bowl' && p.form === 'liquid' && !p.cracked && p.look !== 'mix') { p.fw = Math.min(180, p.fw); p.fh = Math.min(170, p.fh); }
  if (st === 'board') { const B = K().board; if (B.dirty && !(ING[p.ing] || {}).raw && p.maxCore < 60) p.contam = p.contam || false; }
  placePiece(st, p); K()[st].pieces.push(p);
}
function pieceToPool(p) { const pl = newPool(); pl.comp = Object.assign({}, p.comp); pl.ext = p.ext.slice(); pl.w = p.w; pl.water = p.water0 * p.moist; pl.T = p.core; return pl; }
function addPool(dst, src) {
  for (const k in src.comp) dst.comp[k] = (dst.comp[k] || 0) + src.comp[k];
  for (let d = 0; d < 8; d++) dst.ext[d] += src.ext[d];
  dst.T = (dst.T * dst.w + src.T * src.w) / Math.max(1, dst.w + src.w); dst.w += src.w; dst.water += src.water; dst.boil = Math.max(dst.boil || 0, src.boil || 0);
}
function splitPool(pl, f) {
  const o = newPool(); for (const k in pl.comp) { o.comp[k] = pl.comp[k] * f; pl.comp[k] *= (1 - f); }
  for (let d = 0; d < 8; d++) { o.ext[d] = pl.ext[d] * f; pl.ext[d] *= (1 - f); }
  o.w = pl.w * f; o.water = pl.water * f; pl.w -= o.w; pl.water -= o.water; o.T = pl.T; o.boil = pl.boil; return o;
}

/* ---------- seasoning ---------- */
function addSeasoning(id, g, st, announce) {
  const I = ING[id]; if (!I) return;
  if (!I.free) { const have = invAmt(id); if (have <= 0) return toast(`${I.name}がありません`); g = Math.min(g, have); invTake(id, g); }
  audioInit(); sfx('pour');
  const k = K(); const X = k[st];
  const T = st === 'pan' ? k.pan.T : st === 'pot' ? k.pot.T : 22;
  const when = st === 'plate' ? 'plate' : (st === 'board' || st === 'bowl') ? 'pre' : 'during';
  k.seasonEv.push({ id, g, st, T, when, t: k.t });
  const wpart = g * (I.water || 0);
  const isFat = I.form === 'oil' || I.form === 'fat';
  const amtTxt = S.tools.scale ? `${r1(g)}${I.unit === 'ml' ? 'ml' : 'g'}` : approx(I, g);
  if (st === 'pan') {
    if (isFat) { k.pan.fats[id] = (k.pan.fats[id] || 0) + g; if (k.pan.T > 150 && id === 'butter') toastOnce('butter', 'バターが泡立って香ばしい香り'); }
    else if (I.form === 'liquid' || I.form === 'paste' || I.form === 'solid') { addPool(k.pan.pool, { comp: { [id]: g }, ext: V0(), w: g, water: wpart, T: 22 }); if (k.pan.T > 150 && (id === 'soy' || id === 'miso')) { k.pan.pool.ext[7] += g * 3; toastOnce('kogashi' + Math.floor(k.t / 60), 'ジュワッ！焦がし醤油の香り'); } }
    else distributeTo(k.pan.pieces, id, g, k.pan.pool);
  } else if (st === 'pot') {
    if (isFat && k.pot.pool.water < 15) { k.pot.oil += g; k.pot.oilType = id === 'butter' ? 'oil' : id; if (id === 'butter') { k.pot.oil -= g; addPool(k.pot.pool, { comp: { butter: g }, ext: V0(), w: g, water: 0, T: 22 }); } }
    else if (I.form === 'coat' && k.pot.pool.water < 15 && k.pot.pieces.length) distributeTo(k.pot.pieces, id, g, k.pot.pool);
    else { if (id === 'water' && k.pot.oil > 50) { toast('熱い油に水を入れると危ないので、やめておきました'); return; } addPool(k.pot.pool, { comp: { [id]: g }, ext: V0(), w: g, water: wpart, T: 22 }); if (id === 'water') { const m = k.pot.pool.w; k.pot.T = (k.pot.T * (m - g) + 18 * g) / m; } }
  } else if (st === 'bowl') {
    addPool(k.bowl.pool, { comp: { [id]: g }, ext: V0(), w: g, water: wpart, T: 22 });
  } else if (st === 'oven') { toast('オーブンの中には調味料を入れられません'); return;
  } else if (st === 'board' || st === 'sushi') {
    const tg = UI.sel.size ? selected() : k[st].pieces;
    if (!tg.length) return toast('まな板に食材がありません');
    if (I.form === 'liquid' && id === 'water') return toast('水はボウルか鍋に入れましょう');
    distributeTo(tg, id, g, null);
  } else if (st === 'plate') {
    const L = k.plate;
    if (!L.pieces.length && L.pool.w < 1) return toast('皿が空です');
    if (L.pool.w > 1 && (I.form === 'liquid' || I.form === 'paste')) addPool(L.pool, { comp: { [id]: g }, ext: V0(), w: g, water: wpart, T: 22 });
    else if (L.pieces.length) distributeTo(L.pieces, id, g, L.pool.w > 1 ? L.pool : null);
    else addPool(L.pool, { comp: { [id]: g }, ext: V0(), w: g, water: wpart, T: 22 });
    if (id === 'pepper' || id === 'chili' || id === 'parsley') { const R = mulberry((Math.random() * 1e9) | 0); for (let i = 0; i < Math.min(60, g * 25); i++) L.specks.push({ x: (R() - .5) * 140, y: (R() - .5) * 140, r: .5 + R() * .6, c: id === 'chili' ? '#b8231a' : '#2f2a25' }); }
  }
  logStep(`${I.name} ${amtTxt}（${ST_NAME[st]}${st === 'pan' || st === 'pot' ? ' ' + Math.round(T) + '℃' : ''}）`);
  if (announce) toast(`${I.name} ${amtTxt} → ${ST_NAME[st]}`);
  updateHud(); updateTabs();
}
function approx(I, g) { const t = I.tsp; if (g < t * .25) return '少々'; const n = g / t; if (I.spoonName) return `${I.spoonName}×${r1(n)}`; if (n >= 2.6) return `大さじ${r1(n / 3)}`; return `小さじ${r1(n)}`; }
function distributeTo(list, id, g, fallbackPool) {
  const I = ING[id];
  if (!list.length) { if (fallbackPool) addPool(fallbackPool, { comp: { [id]: g }, ext: V0(), w: g, water: g * (I.water || 0), T: 22 }); return; }
  const tot = list.reduce((a, p) => a + p.fw * p.fh, 0) || 1;
  for (const p of list) { const s = p.fw * p.fh / tot; p.comp[id] = (p.comp[id] || 0) + g * s; p.w += g * s; if (I.form === 'coat') p.coat += g * s; if (I.water) p.water0 += g * s * I.water; }
}

/* ---------- actions ---------- */
function doAction(a) {
  audioInit();
  if (specialAction(a)) { updateKitchen(); return; }
  const k = K(); const st = UI.station; const X = k[st]; const sel = selected();
  if (a === 'toplate_o') { const list = UI.sel.size ? selected() : X.pieces.slice(); if (!list.length) toast('オーブンが空です'); for (const p of list) { X.pieces.splice(X.pieces.indexOf(p), 1); p.rot = 0; addPieceTo('plate', p); } UI.sel.clear(); particles.length = 0; if (list.length) { UI.station = 'plate'; logStep('オーブンから取り出して皿へ'); } updateKitchen(); return; }
  if (a.startsWith('m_')) { UI.boardMode = a.slice(2); UI.sel.clear(); }
  else if (a.startsWith('pm_')) UI.plateMode = a.slice(3);
  else if (a.startsWith('dish_')) { k.plate.type = a.slice(5); }
  else if (a === 'guide') { if (!UI.guide) { UI.guide = true; UI.guideStep = 3; } else if (UI.guideStep === 3) UI.guideStep = 5; else if (UI.guideStep === 5) UI.guideStep = 10; else if (UI.guideStep === 10) UI.guideStep = 20; else UI.guide = false; }
  else if (a === 'selall') { if (UI.sel.size === X.pieces.length) UI.sel.clear(); else X.pieces.forEach(p => UI.sel.add(p.id)); }
  else if (a === 'washboard') { k.board.dirty = 0; k.board.debris = []; toast('まな板を洗って、皮などのくずを捨てた'); }
  else if (a === 'wash') { for (const p of sel) { p.washed = true; p.contam = false; } toast('食材を洗った'); logStep(sel.map(p => ING[p.ing].name).join('・') + 'を洗う'); }
  else if (a.startsWith('to_')) { moveSel(a.slice(3)); }
  else if (a === 'remove') { moveSel('board'); }
  else if (a === 'discard') { discardPieces(st, sel); }
  else if (a === 'trash') {
    if (sel.length) discardPieces(st, sel);
    else { confirmBox(`${ST_NAME[st]}にある食材をすべて廃棄しますか？`, '廃棄する', () => { discardPieces(st, X.pieces.slice(), true); updateKitchen(); }); return; }
  }
  else if (a === 'store') storeSel();
  else if (a === 'gather') { const g = gatherPieces(st, sel); UI.sel.clear(); if (g) UI.sel.add(g.id); }
  else if (a === 'split') splitModal(sel[0]);
  else if (a === 'flip') { for (const p of sel) flipPiece(p); }
  else if (a === 'flipall') { for (const p of k.pan.pieces) flipPiece(p); logStep('全部裏返す'); }
  else if (a === 'toss') { toss(); }
  else if (a === 'lid') { X.lid = !X.lid; logStep(`${ST_NAME[st]}のフタを${X.lid ? 'する' : '取る'}`); }
  else if (a === 'stir') { potStir(.6); }
  else if (a === 'taste') doTaste(st);
  else if (a === 'toplate') panToPlate();
  else if (a === 'ladle') ladleModal();
  else if (a === 'drain') { const Q = k.pot; const wpool = Q.pool; Q.pool = newPool(); toast(`湯を切った（${Math.round(wpool.w)}ml）`); logStep('ザルにあげて湯を切る'); }
  else if (a === 'dropoil') { k.pot.oil = 0; toast('油をあけた'); }
  else if (a === 'cleanpan') { if (k.pan.pieces.length) return toast('フライパンに食材が残っています'); k.pan.fats = {}; k.pan.pool = newPool(); k.pan.burnt = 0; toast('フライパンを洗った'); }
  else if (a === 'cleanpot') { if (k.pot.pieces.length) return toast('鍋に食材が残っています'); k.pot.pool = newPool(); k.pot.oil = 0; k.pot.scorch = 0; toast('鍋を洗った'); }
  else if (a === 'cleanplate') { confirmBox('皿の料理を捨てますか？', '捨てる', () => { const t = k.plate.type; k.plate = freshKitchen().plate; k.plate.type = t; updateKitchen(); }); return; }
  else if (a === 'rotl' || a === 'rotr') { for (const p of sel) p.rot += a === 'rotl' ? -Math.PI / 12 : Math.PI / 12; }
  else if (a === 'shape') shapeModal();
  else if (a === 'savesauce') saveSauceModal();
  else if (a === 'finish') finishDish();
  else if (a === 'tpl') templateModal();
  else if (a.startsWith('auto_')) autoCut(sel[0], a.slice(5));
  updateKitchen();
}
function moveSel(dst) {
  const st = UI.station; const X = K()[st]; const sel = selected();
  if (!sel.length) return;
  for (const p of sel) {
    if (dst === 'board' && p.form === 'liquid') { toast('液体はまな板に置けません'); continue; }
    X.pieces.splice(X.pieces.indexOf(p), 1);
    p.rot = 0;
    if (dst === 'plate' && st === 'pan') { p.mxT = Math.max(p.mxT, p.mxB); }
    addPieceTo(dst, p);
  }
  // when moving everything out of a pan into plate, take sauce too
  if (st === 'pan' && dst === 'plate' && !X.pieces.length && X.pool.w > .5) { addPool(K().plate.pool, X.pool); X.pool = newPool(); }
  logStep(`${sel.map(p => pieceName(p)).join('・')}を${ST_NAME[dst]}へ`);
  UI.sel.clear(); toast(`${ST_NAME[dst]}へ移した`);
}
function storeSel() {
  const st = UI.station; const X = K()[st]; const sel = selected();
  for (const p of sel) {
    const I = ING[p.ing];
    const pristine = !p.cut && p.maxCore < 30 && Object.keys(p.comp).length === 1 && p.look !== 'mix' && !p.cracked && (p.peel == null || p.peel === 0);
    if (pristine && I) { const amt = I.unit === 'g' || I.unit === 'ml' ? p.w : 1; invAdd(p.ing, amt, Math.round(p.q), p.fresh); }
    else S.inv.push({ uid: nid(), id: p.ing, amt: 1, q: Math.round(p.q), fresh: Math.min(p.fresh, 100), loc: 'fridge', day: S.day, dish: { name: pieceName(p) + (p.cut ? '（' + cutStyle(p) + '）' : ''), w: p.w, piece: JSON.parse(JSON.stringify(p)), col: pieceCol(p, 'best') } });
    X.pieces.splice(X.pieces.indexOf(p), 1);
  }
  UI.sel.clear(); toast('冷蔵庫・食材棚へ保存した');
}
function splitModal(p) {
  if (!p) return;
  const max = Math.floor(p.w);
  const b = modal(`<h3>${esc(pieceName(p))}を分ける</h3><p class="muted" style="margin:0">全体 ${r1(p.w)}g。取り分ける量を決めてください。</p><input type="range" id="sp" min="1" max="${Math.max(1, max - 1)}" value="${Math.round(max / 2)}"><b class="num" id="spv" style="font-size:22px">${Math.round(max / 2)}g</b><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">分ける</button></div>`);
  const r = b.querySelector('#sp'); r.oninput = () => b.querySelector('#spv').textContent = r.value + 'g';
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    closeModal(); const g = +r.value; const f = g / p.w;
    const L = K()[UI.station].pieces; const q = clonePiece(p); scalePiece(q, f); scalePiece(p, 1 - f);
    if (p.pile) { q.n = Math.max(1, Math.round(p.n * f)); p.n = Math.max(1, p.n - q.n); q.fw *= Math.sqrt(f); q.fh *= Math.sqrt(f); p.fw *= Math.sqrt(1 - f); p.fh *= Math.sqrt(1 - f); }
    else { const k1 = Math.sqrt(f), k2 = Math.sqrt(1 - f); q.fw *= k1; q.fh *= k1; p.fw *= k2; p.fh *= k2; q.dims = q.dims.map((d, i) => i === 2 ? d : d * k1); p.dims = p.dims.map((d, i) => i === 2 ? d : d * k2); }
    placePiece(UI.station, q); L.push(q); UI.sel.clear(); UI.sel.add(q.id); logStep(`${pieceName(p)}を${g}g取り分ける`); updateKitchen();
  };
}
function shapeModal() {
  const B = K().bowl; const m = B.pieces.find(p => p.look === 'mix' && p.form === 'paste'); if (!m) return;
  const b = modal(`<h3>${esc(pieceName(m))}を成形</h3><p class="muted" style="margin:0">${r1(m.w)}g を何個に分けますか？</p><input type="range" id="nn" min="1" max="8" value="2"><b class="num" id="nv">2個（各${Math.round(m.w / 2)}g）</b><label class="row muted"><input type="checkbox" id="flat" checked> 真ん中をくぼませる（中まで均一に火が通ります）</label><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">成形する</button></div>`);
  const r = b.querySelector('#nn'); r.oninput = () => b.querySelector('#nv').textContent = `${r.value}個（各${Math.round(m.w / r.value)}g）`;
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    closeModal(); const n = +r.value; const dent = b.querySelector('#flat').checked;
    B.pieces.splice(B.pieces.indexOf(m), 1);
    for (let i = 0; i < n; i++) {
      const q = clonePiece(m); scalePiece(q, 1 / n); const th = dent ? 17 : 22; const d = Math.sqrt(4 * q.w * 1000 / (Math.PI * th));
      q.dims = [d * 1.15, d * .87, th]; q.fw = q.dims[0]; q.fh = q.dims[1]; q.shaped = true; q.name = '成形した' + pieceName(m).replace('だね', '');
      placePiece('bowl', q); B.pieces.push(q);
    }
    logStep(`${pieceName(m)}を${n}個に成形`); addXP('knife', 2); updateKitchen();
  };
}
function saveSauceModal() {
  const B = K().bowl; const m = B.pieces[0]; if (!m) return;
  const b = modal(`<h3>オリジナル調味料として保存</h3><p class="muted" style="margin:0">${r1(m.w)}g。保存すると調味料タブから使えます。</p><input type="text" id="snm" maxlength="20" value="特製だれ"><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">保存</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    const nm = b.querySelector('#snm').value.trim() || '特製だれ'; closeModal();
    const id = 'c_' + hashStr(nm + S.day + Math.random()).toString(36);
    const v = tasteVec(m).map(x => x / m.w);
    const col = compCol(m.comp); const hex = '#' + col.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
    S.custom[id] = { id, name: nm, cat: 'オリジナル調味料', kind: 'season', unit: 'g', taste: v, col: hex, liq: hex, form: 'liquid', water: m.w ? m.water0 * m.moist / m.w : .5, sol: 1, tsp: 6, store: 'fridge', shelf: 21, buyQty: 0, price: 0, dims: [10, 10, 10] };
    registerCustom(); invAdd(id, m.w, 3, 100, 'fridge'); B.pieces = []; toast(`「${nm}」を保存した`); updateKitchen();
  };
}
function registerCustom() { for (const id in S.custom) { const c = S.custom[id]; ING[id] = Object.assign({ shops: [], tier: 9, prof: 'none', look: 'generic', brown: 1, unitW: 1 }, c); } }

/* ---------- auto cut ---------- */
function autoCut(p, style) {
  if (!p) return; const B = K().board;
  const step = { slice: 4, cube: 15, jul: 2.5, mince: 3 }[style];
  // 角切りは、厚みのある食材でもさいころの形になるよう、厚みに合わせて大きさを決める
  const stepC = style === 'cube' ? Math.max(15, (p.dims[2] || 0) / 1.6) : step;
  let list = [p];
  const cutAxis = (arr, axis, st) => { const out = []; for (let q of arr) { let cur = q; let guard = 0; while (cur && (axis === 'x' ? cur.fw : cur.fh) > st * 1.6 && guard++ < 80) { const f = st / (axis === 'x' ? cur.fw : cur.fh); const r = splitPiece('board', cur, axis, f + (Math.random() - .5) * .03 * (1 - lvl(S.skills.knife) / 10)); if (!r) break; out.push(r[0]); cur = r[1]; } if (cur) out.push(cur); } return out; };
  const major = p.fw >= p.fh ? 'x' : 'y', minor = major === 'x' ? 'y' : 'x';
  if (ING[p.ing].leafy || p.ing === 'cabbage') p.dims[2] = Math.min(p.dims[2], 3);
  list = cutAxis(list, major, stepC);
  if (style === 'cube' || style === 'jul' || style === 'mince') list = cutAxis(list, minor, stepC);
  S.tools.sharp = Math.max(5, S.tools.sharp - list.length * .05 * KNIVES[S.tools.knife].wear);
  addXP('knife', 1 + list.length * .2);
  if (style === 'mince' || list.length > 30) {
    const g = gatherPieces('board', list.filter(q => B.pieces.includes(q)));
    if (g && style === 'mince') { let guard = 0; while (Math.max(...g.dims) > 5 && guard++ < 30) chopPile(g); }
  }
  afterCutHygiene(list);
  logStep(`${ING[p.ing].name}を${{ slice: '薄切り', cube: '角切り', jul: '千切り', mince: 'みじん切り' }[style]}（自動）`);
  UI.sel.clear(); sfx('chop');
}
function afterCutHygiene(parts) {
  const B = K().board;
  for (const q of parts) { const I = ING[q.ing] || {}; if (I.raw && q.maxCore < 60) B.dirty = 1; }
  for (const q of parts) { const I = ING[q.ing] || {}; if (!I.raw && B.dirty) q.contam = true; }
}

/* ---------- pan / pot ---------- */
function flipPiece(p) {
  if (p.form === 'liquid' && p.mxB < 76) { p.stir += .7; toast('まだ固まっていない…崩れた'); return; }
  if (p.pile) { const a = (p.brB + p.brT) / 2; p.brB = p.brT = a; const m = Math.max(p.mxB, p.mxT); p.mxB = p.mxT = m; return; }
  if (p.stick > .5) { scalePiece(p, .95); p.var += .1; toastOnce('stick' + p.id, 'フライパンにくっついて、表面がはがれました。油を多めにひきましょう'); }
  [p.brB, p.brT] = [p.brT, p.brB]; [p.dryB, p.dryT] = [p.dryT, p.dryB]; [p.mxB, p.mxT] = [p.mxT, p.mxB]; p.stick = 0;
  p.flips = (p.flips || 0) + 1;
}
function toss() {
  const P = K().pan; P.shake = 1; P.T -= 6;
  for (const p of P.pieces) { if (Math.random() < .55) flipPiece(p); p.x += (Math.random() - .5) * 30; p.y += (Math.random() - .5) * 30; const r = Math.hypot(p.x, p.y), R = 110 - Math.max(p.fw, p.fh) / 2; if (r > R && r > 0) { p.x *= R / r; p.y *= R / r; } if (p.form === 'liquid') p.stir += .25; }
  logStep('フライパンをあおる');
}
function panStir(drev) {
  const P = K().pan;
  for (const p of P.pieces) {
    if (p.form === 'liquid') p.stir += drev * 1.4;
    if (p.form === 'paste' && !p.shaped) { p.crumbleProg = (p.crumbleProg || 0) + drev; if (p.crumbleProg > .6) { p.pile = true; p.n = Math.round(p.w / .4); p.dims = [7, 6, 6]; p.form = 'solid'; toast('ひき肉がそぼろ状にほぐれた'); } }
    if (p.pile) { const a = (p.brB + p.brT) / 2; p.brB = lerp(p.brB, a, .3); p.brT = lerp(p.brT, a, .3); }
    else if (Math.random() < drev * 1.6) flipPiece(p);
    p.x += (Math.random() - .5) * 6; p.y += (Math.random() - .5) * 6;
  }
}
function potStir(drev) { const Q = K().pot; Q.lastStir = K().t; for (const p of Q.pieces) { p.x += (Math.random() - .5) * 20 * drev; p.y += (Math.random() - .5) * 20 * drev; const r = Math.hypot(p.x, p.y); if (r > 85) { p.x *= 85 / r; p.y *= 85 / r; } if (p.soft > 1.6) { p.w *= 1 - drev * .01; } } }
function panToPlate() {
  const P = K().pan; const L = K().plate;
  if (!P.pieces.length && P.pool.w < .5) return toast('フライパンが空です');
  const list = UI.sel.size ? selected() : P.pieces.slice();
  for (const p of list) { P.pieces.splice(P.pieces.indexOf(p), 1); p.rot = 0; addPieceTo('plate', p); }
  if (!P.pieces.length) { if (P.pool.w > .5) { addPool(L.pool, P.pool); P.pool = newPool(); } const oil = panOil(P); if (oil > .5) { const take = oil * .3; for (const k in P.fats) { const s = P.fats[k] / oil * take; P.fats[k] -= s; L.pool.comp[k] = (L.pool.comp[k] || 0) + s; L.pool.w += s; } } }
  logStep('フライパンから皿に盛る'); UI.sel.clear(); particles.length = 0; UI.station = 'plate'; toast('皿に盛った');
}
function ladleModal() {
  const Q = K().pot; const tot = Q.pool.w + Q.pieces.reduce((a, p) => a + p.w, 0);
  if (tot < 2) return toast('鍋が空です');
  if (Q.boilMode === 'oil') { // fried: lift pieces out, leave oil
    const list = UI.sel.size ? selected() : Q.pieces.slice();
    for (const p of list) { Q.pieces.splice(Q.pieces.indexOf(p), 1); p.rot = 0; addPieceTo('plate', p); }
    logStep('揚げ物を油から引き上げる'); UI.station = 'plate'; UI.sel.clear(); updateKitchen(); return;
  }
  const b = modal(`<h3>鍋から盛り付ける</h3><p class="muted" style="margin:0">鍋の中身 ${Math.round(tot)}g（汁 ${Math.round(Q.pool.w)}g・具 ${Math.round(tot - Q.pool.w)}g）</p>
    <input type="range" id="ld" min="10" max="${Math.round(tot)}" value="${Math.round(Math.min(tot, 320))}"><b class="num" id="ldv" style="font-size:22px">${Math.round(Math.min(tot, 320))}g</b>
    <label class="row muted"><input type="checkbox" id="ldp" ${Q.pool.water / Math.max(1, Q.pool.w) > .5 && Q.pool.w > tot * .5 && Q.pieces.some(p => p.ing === 'pasta') ? '' : 'checked'}> 汁も一緒に盛る</label>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">盛る</button></div>`);
  const r = b.querySelector('#ld'); r.oninput = () => b.querySelector('#ldv').textContent = r.value + 'g';
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    const g = +r.value; const withPool = b.querySelector('#ldp').checked; closeModal();
    const base = withPool ? tot : tot - Q.pool.w; const f = clamp(g / Math.max(1, base), 0, 1);
    const L = K().plate;
    if (withPool && Q.pool.w > 0) addPool(L.pool, splitPool(Q.pool, f));
    let need = (base - (withPool ? Q.pool.w / (1 - f + 1e-9) * f : 0));
    for (const p of [...Q.pieces].sort((a, b2) => b2.w - a.w)) {
      if (f >= .999) { Q.pieces.splice(Q.pieces.indexOf(p), 1); addPieceTo('plate', p); continue; }
      if (p.pile || p.w > 40) { const q = clonePiece(p); scalePiece(q, f); scalePiece(p, 1 - f); if (p.pile) { q.n = Math.max(1, Math.round(p.n * f)); p.n = Math.max(1, p.n - q.n); } const k1 = Math.sqrt(f); q.fw *= p.pile ? k1 : 1; q.fh *= p.pile ? k1 : 1; if (!p.pile) { q.dims = p.dims.slice(); } addPieceTo('plate', q); if (p.w < .5) Q.pieces.splice(Q.pieces.indexOf(p), 1); }
      else if (Math.random() < f) { Q.pieces.splice(Q.pieces.indexOf(p), 1); addPieceTo('plate', p); }
    }
    logStep(`鍋から${g}g盛る`); UI.station = 'plate'; UI.sel.clear(); updateKitchen();
  };
}

/* ---------- tasting ---------- */
function stationContents(st) {
  const X = K()[st];
  return { pieces: X.pieces, pools: [X.pool, st === 'plate' ? X.sauceP : null] };
}
function doTaste(st) {
  const { pieces, pools } = stationContents(st);
  const all = pieces.filter(p => p.w > .3);
  if (!all.length && !pools.some(p => p && p.w > 1)) return toast('味見するものがありません');
  const raw = all.filter(p => { for (const k in p.comp) { const pr = PROF[(ING[k] || {}).prof]; if (pr && pr.meat && pr.safe > 0 && p.maxCore < pr.safe) return true; } return false; });
  const edible = all.filter(p => !raw.includes(p));
  if (raw.length && !edible.length && !pools.some(p => p && p.w > 1)) return toast('生の肉は味見できません（おなかをこわします）');
  const tv = tasteOf(edible, pools.map(p => p && p.w > 1 ? p : null).filter(Boolean));
  K().tastes++; addXP('taste', 4);
  const n = tasteNoise(); const R = mulberry((Math.random() * 1e9) | 0);
  const per = tv.c.map(x => Math.max(0, x * (1 + (R() - .5) * 2 * n)));
  const cm = tasteComments(per);
  const L = lvl(S.skills.taste); const graph = L >= 2 || S.tools.analyzer;
  const ideal = [.6, 1, .35, .1, 1, .2, .9, .6];
  let h = `<h3>味見 — ${ST_NAME[st]}</h3>${raw.length ? '<p class="muted" style="margin:0">※生の肉は避けて味見した</p>' : ''}<p style="margin:0;font-size:16px;line-height:1.7">「${cm.map(esc).join('。')}。」</p>`;
  if (graph) { h += `<div class="tgraph">${TK.map((t, i) => `<span>${t}</span><div class="tr"><i style="width:${clamp(per[i] / 2.4, 0, 1) * 100}%"></i><u style="left:${ideal[i] / 2.4 * 100}%"></u></div>`).join('')}</div><p class="muted" style="margin:0;font-size:12px">青は見立ての値（ずれ ±${Math.round(n * 100)}%${S.tools.analyzer ? '・分析機' : ''}）　緑の線はふつうの目安</p>`; }
  if (L >= 3 || S.tools.analyzer) { const hn = tasteHints(per, tv.W); if (hn.length) h += `<ul style="margin:0;padding-left:20px;line-height:1.7">${hn.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; }
  if (L >= 7) h += `<p class="muted" style="margin:0">相性分析：${pairNote(edible, pools)}</p>`;
  h += `<div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">閉じる</button></div>`;
  const b = modal(h); b.querySelector('[data-x=ok]').onclick = closeModal;
  logStep(`${ST_NAME[st]}で味見`);
  // tasting removes a small amount
  for (const p of edible.slice(0, 1)) if (p.w > 30) scalePiece(p, (p.w - 3) / p.w);
}
function pairNote(pieces, pools) {
  const ing = new Set(); for (const p of pieces) for (const k in p.comp) ing.add(k); for (const pl of pools) if (pl) for (const k in pl.comp) ing.add(k);
  const pairs = [['tomato', 'basil'], ['tomato', 'oliveoil'], ['soy', 'butter'], ['garlic', 'oliveoil'], ['ginger', 'pork'], ['egg', 'negi'], ['salmon', 'butter'], ['beef', 'pepper'], ['onion', 'mince'], ['miso', 'negi'], ['curry', 'onion']];
  const hit = pairs.filter(([a, b]) => ing.has(a) && ing.has(b)).map(([a, b]) => `${ING[a].name}×${ING[b].name}`);
  return hit.length ? hit.join('、') + ' は好相性' : '特に相性のいい組み合わせはありません';
}

/* ---------- pointer input ---------- */
function ptrPos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function onDown(e) {
  audioInit(); cv.setPointerCapture(e.pointerId);
  const [x, y] = ptrPos(e); const st = UI.station; const hit = pieceAt(st, x, y);
  const pt = { x, y, t0: performance.now(), path: [[x, y, performance.now()]], hit, moved: false, kind: 'tap', rev: 0, lastAng: null, lastDir: null, knead: 0 };
  if (st === 'board') pt.kind = UI.boardMode === 'knife' ? 'knife' : UI.boardMode === 'peel' ? (hit ? 'peel' : 'none') : (hit ? 'drag' : 'none');
  if (st === 'board' && pt.kind === 'knife' && hit && !((ING[hit.ing] || {}).wholeFish && !hit.filleted)) { pt.kind = 'drag'; pt.knDrag = true; }   // 「切る」のときも、食材の上からなら動かせる（ユーザーの希望）
  else if (st === 'bowl') pt.kind = hit && hit.form === 'egg' ? 'egg' : 'stir';
  else if (st === 'pan') pt.kind = hit ? (hit.form === 'egg' ? 'egg' : 'panpiece') : 'stir';
  else if (st === 'pot') pt.kind = 'stir';
  else if (st === 'oven') pt.kind = hit ? 'drag' : 'none';
  else if (st === 'sushi') pt.kind = sushiPtrKind(hit);
  if (st === 'board' && hit && hit.dump && UI.boardMode !== 'move') pt.kind = 'pleat';
  else if (st === 'plate') pt.kind = UI.plateMode === 'sauce' || UI.plateMode === 'pipe' ? 'sauce' : hit ? 'drag' : (K().plate.pool.w > 1 && K().plate.type === 'flat' ? 'pooldrag' : 'none');
  if (pt.kind === 'drag' || pt.kind === 'panpiece') { const [mx, my] = toMM(st, x, y); pt.off = [hit.x - mx, hit.y - my]; }
  if (pt.kind === 'sauce') startSauce(pt);
  UI.ptr = pt;
}
function onMove(e) {
  const pt = UI.ptr; if (!pt) return;
  const [x, y] = ptrPos(e); const now = performance.now();
  const last = pt.path[pt.path.length - 1];
  const dx = x - last[0], dy = y - last[1];
  if (Math.hypot(x - pt.x, y - pt.y) > (pt.kind === 'knife' || pt.knDrag ? 16 : 8)) pt.moved = true;   // 包丁のときは、指が少し動いても「選ぶ」にする（ユーザーの希望）
  pt.path.push([x, y, now]); if (pt.path.length > 400) pt.path.splice(1, 1);
  const st = UI.station;
  if ((pt.kind === 'drag' || pt.kind === 'panpiece') && pt.moved) { const z = trashZone(); UI.overTrash = Math.hypot(x - z.x, y - z.y) < z.r + 14; }
  if (pt.kind === 'drag' && pt.moved) {
    const [mx, my] = toMM(st, x, y); const p = pt.hit; p.x = mx + pt.off[0]; p.y = my + pt.off[1];
    if (st === 'board' || st === 'sushi') { p.x = clamp(p.x, -220 + p.fw / 2, 220 - p.fw / 2); p.y = clamp(p.y, -145 + p.fh / 2, 145 - p.fh / 2); }
    else { const R = st === 'plate' ? 150 : stationRadius(st); const r = Math.hypot(p.x, p.y); if (r > R) { p.x *= R / r; p.y *= R / r; } }
  } else if (pt.kind === 'pooldrag' && pt.moved) {
    const [mx, my] = toMM(st, x, y); const L = K().plate; const r = Math.hypot(mx, my); const R = 70; L.poolPos = r > R ? [mx * R / r, my * R / r] : [mx, my];
  } else if (pt.kind === 'panpiece' && pt.moved) {
    const dt = now - pt.t0; const tdy = y - pt.y;
    if (!(dt < 350 && tdy < -20)) { const [mx, my] = toMM(st, x, y); const p = pt.hit; p.x = mx + pt.off[0]; p.y = my + pt.off[1]; const r = Math.hypot(p.x, p.y), R = 118 - Math.min(p.fw, p.fh) / 3; if (r > R) { p.x *= R / r; p.y *= R / r; } }
  } else if (pt.kind === 'peel' && pt.hit) {
    const p = pt.hit; const I = ING[p.ing];
    if (p.peel == null) { if (p.ing === 'egg' && p.form === 'egg') toastOnce('nopeelegg', '卵は、ゆでてから殻をむこう'); else toastOnce('nopeel' + p.ing, `${I.name}は皮をむかなくても大丈夫です`); pt.kind = 'none'; return; }
    const G = geo(st); const d = Math.hypot(dx, dy) / G.s;
    const perim = Math.PI * (p.fw + p.fh) / 2;
    const before = p.peel; p.peel = clamp(p.peel + d / (perim * 1.6) * KNIVES[S.tools.knife].peel, 0, 1);
    const dp = p.peel - before;
    if (dp > 0) { const loss = (I.peel || .05) * dp * (1.35 - lvl(S.skills.knife) * .04); scalePiece(p, 1 - loss); if (Math.random() < .5) addParticle('chip', x, y, I.skin || I.col); addXP('knife', dp * 3); }
    if (before < 1 && p.peel >= 1) { const sk = { onion: 'p_onion_skin', potato: 'p_potato_skin', garlic: 'p_onion_skin' }[p.ing]; if (sk) { const B = K().board; B.debris = B.debris || []; B.debris.push({ key: sk, x: clamp(p.x + p.fw * .9, -190, 190), y: clamp(p.y + 20, -120, 120), w: 90 }); } const sk2 = p.ing === 'egg' ? '殻' : '皮'; toast(`${I.name}の${sk2}をむいた`); logStep(`${I.name}の${sk2}をむく`); }
  } else if (pt.kind === 'stir') {
    const G = geo(st); const cx = G.cx, cy = G.cy;
    const ang = Math.atan2((y - cy) / G.ky, x - cx);
    if (pt.lastAng != null) {
      let da = ang - pt.lastAng; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
      const drev = Math.abs(da) / (2 * Math.PI) * clamp(Math.hypot(x - cx, y - cy) / 30, 0, 1);
      const sp = Math.hypot(dx, dy) / Math.max(1, now - last[2]) / G.s; // mm/ms
      const dir = [dx, dy]; let kn = 0;
      if (pt.lastDir && Math.hypot(...dir) > 2) { const dot = dir[0] * pt.lastDir[0] + dir[1] * pt.lastDir[1]; if (dot < -2) kn = 1; }
      if (Math.hypot(...dir) > 2) pt.lastDir = dir;
      UI.stirFx = 1; UI.stirAng = ang;
      if (st === 'bowl') { bowlMix(drev, sp, kn, Math.hypot(dx, dy) / G.s); chocoStir(drev); }
      else if (st === 'pan') panStir(drev);
      else if (st === 'pot') potStir(drev);
    }
    pt.lastAng = ang;
  } else if (pt.kind === 'sauce') { moveSauce(pt, x, y); }
}
function onUp(e) {
  const pt = UI.ptr; UI.ptr = null; if (!pt) return;
  const st = UI.station; const now = performance.now(); const dt = now - pt.t0;
  const last = pt.path[pt.path.length - 1];
  if (sushiPtrUp(pt, dt, last)) { updateKitchen(); return; }
  if (!pt.moved && dt < (pt.kind === 'knife' || pt.knDrag ? 800 : 450)) { // tap = select
    if (pt.hit) { if (UI.sel.has(pt.hit.id)) UI.sel.delete(pt.hit.id); else UI.sel.add(pt.hit.id); }
    else UI.sel.clear();
    updateSel(); updateActions(); return;
  }
  if ((pt.kind === 'drag' || pt.kind === 'panpiece') && UI.overTrash && pt.hit) { UI.overTrash = false; discardPieces(st, [pt.hit]); updateKitchen(); return; }
  UI.overTrash = false;
  if (pt.kind === 'knife') boardCut(pt);
  else if (pt.kind === 'egg') {
    const G = geo(st); const dy = (last[1] - pt.y) / G.s; const sp = dy / Math.max(1, dt);
    if (dy > 15) {
      const r = crackEgg(pt.hit, sp);
      if (r === 'weak') toast('力が弱くて、ひびが入りませんでした。もう少し速くなぞりましょう');
      else { sfx('crack'); toast(r === 'shell' ? '強すぎて、殻が入ってしまいました！' : 'きれいに割れた'); logStep(`卵を割る（${ST_NAME[st]}）`); if (st === 'pan') { const p = pt.hit; const d = 100; p.fw = d; p.fh = d * .92; p.dims = [d, d * .92, 9]; } addXP('knife', 1); }
    }
  } else if (pt.kind === 'panpiece') {
    const dy = last[1] - pt.y;
    if (dt < 350 && dy < -20) { flipPiece(pt.hit); logStep(`${pieceName(pt.hit)}を裏返す`); }
  } else if (pt.kind === 'stir') { if (st === 'bowl') logStep('ボウルで混ぜる'); else if (st === 'pan') logStep('フライパンで炒める'); else logStep('鍋をかき混ぜる'); }
  else if (pt.kind === 'sauce') endSauce(pt);
  updateKitchen();
}
function boardCut(pt) {
  const a = pt.path[0], b = pt.path[pt.path.length - 1];
  const [x0, y0] = toMM('board', a[0], a[1]), [x1, y1] = toMM('board', b[0], b[1]);
  const len = Math.hypot(x1 - x0, y1 - y0); if (len < 15) return;
  const speed = len / Math.max(1, b[2] - a[2]);
  const vertical = Math.abs(x1 - x0) < Math.abs(y1 - y0);
  const B = K().board; let n = 0; const parts = [];
  const shaky = (1 - lvl(S.skills.knife) / 10) * (speed > 1.6 ? 1.6 : 1) * (UI.guide ? .2 : 1);
  for (const p of [...B.pieces]) {
    if (p.form === 'liquid' || p.form === 'paste' && !p.shaped || p.dump || p.sushi || p.wrap) continue;
    if ((ING[p.ing] || {}).wholeFish && !p.filleted && !p.pile) {
      const inX = Math.max(x0, x1) > p.x - p.fw / 2 && Math.min(x0, x1) < p.x + p.fw / 2 && Math.max(y0, y1) > p.y - p.fh / 2 && Math.min(y0, y1) < p.y + p.fh / 2;
      if (!inX) continue;
      if (!p.gutted) { toast('先に内臓を取りましょう（食材をタップして「内臓を取る」を押します）'); continue; }
      if (!vertical) { filletFish(p); n++; continue; }
    }
    const L = p.x - p.fw / 2, R = p.x + p.fw / 2, T = p.y - p.fh / 2, Bo = p.y + p.fh / 2;
    if (p.pile || p.form === 'grain') {
      let hitp = false; for (let i = 0; i <= 24; i++) { const t = i / 24; const xx = lerp(x0, x1, t), yy = lerp(y0, y1, t); if (xx > L && xx < R && yy > T && yy < Bo) { hitp = true; break; } }
      if (hitp && p.form !== 'grain' && chopPile(p)) n++;
      continue;
    }
    if (vertical) {
      if (Math.min(y0, y1) > T + p.fh * .2 || Math.max(y0, y1) < Bo - p.fh * .2) continue;
      const t = (p.y - y0) / ((y1 - y0) || 1e-6); let cx = x0 + (x1 - x0) * clamp(t, 0, 1);
      if (cx <= L + .8 || cx >= R - .8) continue;
      if (UI.guide && lvl(S.skills.knife) >= 2) cx = L + Math.max(1, Math.round((cx - L) / UI.guideStep)) * UI.guideStep;
      else cx += (Math.random() - .5) * 3 * shaky;
      if (p.ing === 'cabbage' && !p.cut) p.dims[2] = 3;
      const r = splitPiece('board', p, 'x', (cx - L) / p.fw); if (r) { n++; parts.push(...r); }
    } else {
      if (Math.min(x0, x1) > L + p.fw * .2 || Math.max(x0, x1) < R - p.fw * .2) continue;
      const t = (p.x - x0) / ((x1 - x0) || 1e-6); let cy = y0 + (y1 - y0) * clamp(t, 0, 1);
      if (cy <= T + .8 || cy >= Bo - .8) continue;
      if (UI.guide && lvl(S.skills.knife) >= 2) cy = T + Math.max(1, Math.round((cy - T) / UI.guideStep)) * UI.guideStep;
      else cy += (Math.random() - .5) * 3 * shaky;
      if (p.ing === 'cabbage' && !p.cut) p.dims[2] = 3;
      const r = splitPiece('board', p, 'y', (cy - T) / p.fh); if (r) { n++; parts.push(...r); }
    }
  }
  if (!n) return;
  sfx('chop');
  const kn = KNIVES[S.tools.knife];
  S.tools.sharp = Math.max(5, S.tools.sharp - .12 * n * kn.wear * (parts[0] ? (ING[parts[0].ing].hard || 1) : 1));
  if (S.tools.sharp < 35) { for (const q of parts) { q.var = clamp(q.var + .08, 0, 1); if ((ING[q.ing] || {}).water > .85) { q.moist = Math.max(.6, q.moist - .02); } } toastOnce('dull' + Math.floor(S.tools.sharp / 10), '包丁の切れ味が落ちて、切り口がつぶれています。包丁を研ぎましょう'); }
  if (speed > 2.2 && lvl(S.skills.knife) < 4 && Math.random() < .15) toast('勢いがよすぎて危ないです！');
  afterCutHygiene(parts);
  addXP('knife', n);
  if (parts[0]) logStep(`${ING[parts[0].ing].name}を切る`, { k: 'cut' });
  if (B.pieces.length > 30) {
    const byIng = {}; for (const q of B.pieces) if (!q.pile && q.w < 14 && q.form === 'solid') (byIng[q.ing] = byIng[q.ing] || []).push(q);
    for (const k in byIng) if (byIng[k].length > 4) gatherPieces('board', byIng[k]);
  }
  UI.sel.clear();
}
function bowlMix(drev, speed, kn, dist) {
  const B = K().bowl;
  let mix = B.pieces.find(p => p.look === 'mix' && !p.shaped);
  // 細かく切った具（みじん切りなど）は、液やペーストが十分あるときだけ溶けこむ。少ないときは具のまま混ざる（変な液にしない）。ごはん（粒）は混ぜても粒のまま
  const binds = p => p !== mix && !p.shaped && p.form !== 'egg' && !isChoco(p) && !p.ramekin && (p.form === 'liquid' || p.form === 'paste');
  const fine = p => p !== mix && !p.shaped && p.form !== 'egg' && p.form !== 'grain' && !isChoco(p) && !p.ramekin && p.pile && Math.max(...p.dims) < 8 && p.form !== 'liquid' && p.form !== 'paste';
  const bindW = B.pieces.filter(binds).reduce((a, p) => a + p.w, 0) + B.pool.w + (mix ? mix.w : 0), fineW = B.pieces.filter(fine).reduce((a, p) => a + p.w, 0);
  const fineOk = fineW > 0 && bindW >= (bindW + fineW) * .45;
  const mergeable = p => binds(p) || (fineOk && fine(p));
  const merg = B.pieces.filter(mergeable);
  const chunksExist = B.pieces.some(p => p !== mix && !mergeable(p) && p.form !== 'egg');
  if (merg.length || (B.pool.w > 0 && (mix || !chunksExist))) {
    const parts = [...(mix ? [mix] : []), ...merg];
    if (B.pool.w > 0) { const pp = basePiece('water', 0); Object.assign(pp, { comp: Object.assign({}, B.pool.comp), ext: B.pool.ext.slice(), w: B.pool.w, water0: B.pool.water, moist: 1, form: 'liquid', core: 20, mxB: 20, mxT: 20, maxCore: 999, uni: 0 }); parts.push(pp); B.pool = newPool(); }
    if (parts.length > 1 || !mix) {
      const prevU = mix ? mix.uni * mix.w : 0;
      const m = mergeInto(parts);
      if (m.maxCore === 999) m.maxCore = 20;
      m.maxCore = Math.min(...parts.filter(p => p.maxCore < 900).map(p => p.maxCore), 100);
      m.form = mixtureForm(m.comp, m.w);
      { const liqW = parts.filter(p => p.form === 'liquid').reduce((a, p) => a + p.w, 0); if (m.form === 'liquid' && liqW < m.w * .45) m.form = 'paste'; }   // 液が少ないのに液にしない
      m.uni = prevU / m.w; m.elastic = mix ? mix.elastic * (mix.w / m.w) : 0; m.air = mix ? mix.air : 0;
      m.name = mixtureName(m); m.hist.mix = 1;
      for (const p of parts) { const i = B.pieces.indexOf(p); if (i >= 0) B.pieces.splice(i, 1); }
      if (m.form === 'paste') { const d = Math.sqrt(m.w * 1000 / 30) ; m.fw = d * 1.1; m.fh = d * .9; m.dims = [m.fw, m.fh, 30]; } else { m.dims = [150, 150, 10]; }
      m.x = 0; m.y = 0; B.pieces.unshift(m); mix = m;
    }
  }
  const chunks = B.pieces.filter(p => p !== mix && p.form !== 'egg');
  if (mix) {
    const k = mix.form === 'paste' ? .45 : 1.1;
    mix.uni = 1 - (1 - mix.uni) * Math.exp(-drev * k * 2);
    if (speed > .35 && mix.form === 'liquid') { mix.air = clamp(mix.air + drev * .08, 0, 1); }
    if (mix.form === 'paste' && kn) { mix.elastic += .06; mix.core += .15; if (mix.elastic > 2.2) toastOnce('overknead', 'こねすぎて、お肉が温まってきました'); }
    if (((mix.comp.flour || 0) + (mix.comp.bflour || 0)) > 0 && mix.air > 0 && !mix.comp.yeast) mix.air = Math.max(0, mix.air - drev * (speed > .35 ? .12 : .045));
    if (mix.form === 'liquid' && (mix.comp.cream || 0) > mix.w * .5 && speed > .35) mix.air = clamp(mix.air + drev * .06, 0, 1);
    if (isDough(mix) && kn) addSpec(mix.comp.yeast ? 'bread' : 'pastry', .3);
    mix.mixCol = compCol(mix.comp); mix.name = mixtureName(mix);
  }
  if (chunks.length && (mix && mix.form === 'liquid' || B.pool.w > 0)) {
    const src = mix && mix.form === 'liquid' ? mix : null;
    const fr = clamp(drev * (src ? .35 : .9), 0, 1);
    const tot = chunks.reduce((a, p) => a + p.w / Math.sqrt(thick(p)), 0) || 1;
    if (src) {
      for (const kk in src.comp) { if (kk === 'water') continue; const I = ING[kk]; if (!I || I.kind !== 'season') continue; const mv = src.comp[kk] * fr * .5; src.comp[kk] -= mv; const wv = mv; src.w -= wv; for (const p of chunks) { const s = (p.w / Math.sqrt(thick(p))) / tot; p.comp[kk] = (p.comp[kk] || 0) + mv * s; p.w += wv * s; if (I.form === 'coat') p.coat += mv * s; } }
      if (src.w < 1) B.pieces.splice(B.pieces.indexOf(src), 1);
    } else {
      const pl = B.pool; for (const kk in pl.comp) { const I = ING[kk]; const mv = pl.comp[kk] * fr; pl.comp[kk] -= mv; for (const p of chunks) { const s = (p.w / Math.sqrt(thick(p))) / tot; p.comp[kk] = (p.comp[kk] || 0) + mv * s; p.w += mv * s; if (I && I.form === 'coat') p.coat += mv * s; } }
      for (let d = 0; d < 8; d++) { const mv = pl.ext[d] * fr; pl.ext[d] -= mv; for (const p of chunks) p.ext[d] += mv * (p.w / Math.sqrt(thick(p))) / tot; }
      pl.w *= 1 - fr; pl.water *= 1 - fr; if (pl.w < .3) B.pool = newPool();
    }
    for (const p of chunks) p.hist.mix = (p.hist.mix || 0) + drev;
  }
  else if (chunks.length > 1) {   // 液がないときは、具どうしを形のまま混ぜ合わせる（少し動かす）
    for (const p of chunks) { p.hist.mix = (p.hist.mix || 0) + drev; p.x = clamp((p.x || 0) + (Math.random() - .5) * drev * 40, -50, 50); p.y = clamp((p.y || 0) + (Math.random() - .5) * drev * 40, -40, 40); }
  }
  if (Math.random() < drev * 2) addXP('knife', .3);
}

/* ---------- plate sauce ---------- */
function sauceSources() {
  const k = K(); const out = [];
  if (k.pan.pool.w > 1) out.push({ id: 'pan', name: `フライパンのソース（${Math.round(k.pan.pool.w)}g）`, pool: () => k.pan.pool });
  if (k.pot.pool.w > 1 && k.pot.pool.water / k.pot.pool.w < .97) out.push({ id: 'pot', name: `鍋の汁（${Math.round(k.pot.pool.w)}g）`, pool: () => k.pot.pool });
  const bm = k.bowl.pieces.find(p => p.look === 'mix' && p.form === 'liquid'); if (bm) out.push({ id: 'bowl', name: `ボウルの${pieceName(bm)}（${Math.round(bm.w)}g）`, piece: bm });
  for (const id of ['ketchup', 'soy', 'oliveoil', 'mirin', ...Object.keys(S.custom)]) if (ING[id] && invAmt(id) > 0) out.push({ id: 'inv:' + id, name: `${ING[id].name}（在庫${Math.round(invAmt(id))}g）`, inv: id });
  return out;
}
function startSauce(pt) {
  const srcs = sauceSources(); const src = srcs.find(s => s.id === UI.sauceSrc) || srcs[0];
  if (!src) { toast('ソースにできるもの（煮汁やケチャップなど）がありません'); pt.kind = 'none'; return; }
  UI.sauceSrc = src.id; pt.src = src;
  const col = src.inv ? hx(ING[src.inv].liq || ING[src.inv].col) : src.piece ? compCol(src.piece.comp) : compCol(src.pool().comp);
  const [mx, my] = toMM('plate', pt.x, pt.y);
  pt.stroke = { c: col, w: src.inv === 'oliveoil' ? 3 : 5, pts: [[mx, my]] }; K().plate.sauces.push(pt.stroke); pt.used = 0;
}
function moveSauce(pt, x, y) {
  if (!pt.stroke) return; const [mx, my] = toMM('plate', x, y); const lp = pt.stroke.pts[pt.stroke.pts.length - 1];
  const d = Math.hypot(mx - lp[0], my - lp[1]); if (d < 2) return;
  const g = d * .055; const src = pt.src; const L = K().plate;
  let take = null;
  if (src.inv) { if (invAmt(src.inv) < g) return; invTake(src.inv, g); take = { comp: { [src.inv]: g }, ext: V0(), w: g, water: g * (ING[src.inv].water || 0), T: 22 }; }
  else if (src.piece) { if (src.piece.w < g) return; const f = g / src.piece.w; const q = clonePiece(src.piece); scalePiece(q, f); scalePiece(src.piece, 1 - f); take = pieceToPool(q); }
  else { const pl = src.pool(); if (pl.w < g) return; take = splitPool(pl, g / pl.w); }
  L.sauceP = L.sauceP || newPool(); addPool(L.sauceP, take); pt.stroke.pts.push([mx, my]); pt.used += g;
}
function endSauce(pt) { if (pt.stroke && pt.stroke.pts.length < 2) { const L = K().plate; L.sauces.splice(L.sauces.indexOf(pt.stroke), 1); } else if (pt.used) logStep(`ソースをかける（${r1(pt.used)}g）`); }
function templateModal() {
  const L = K().plate;
  const b = modal(`<h3>盛り付けのお手本</h3><p class="muted" style="margin:0">今の盛り付けをお手本として保存できます。保存したお手本を使うと、同じ食材を同じ場所に並べなおします。</p><div class="list">${S.templates.map((t, i) => `<div class="item"><div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${t.items.length}品・${{ flat: '平皿', deep: '深皿', bowl: '茶碗' }[t.type]}</div></div><button class="btn sm" data-ap="${i}">使う</button></div>`).join('') || '<div class="muted">まだありません</div>'}</div><div class="row"><input type="text" id="tn" maxlength="16" value="お手本${S.templates.length + 1}" style="flex:1"><button class="btn pri" data-x="save">今の並べ方を保存</button></div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=save]').onclick = () => { S.templates.push({ name: b.querySelector('#tn').value || '配置', type: L.type, items: L.pieces.map(p => ({ ing: p.ing, x: p.x, y: p.y, rot: p.rot })), sauces: L.sauces.map(s => ({ w: s.w, pts: s.pts })) }); closeModal(); toast('お手本を保存した'); };
  b.querySelectorAll('[data-ap]').forEach(x => x.onclick = () => { const t = S.templates[+x.dataset.ap]; L.type = t.type; const used = new Set(); for (const it of t.items) { const p = L.pieces.find(q => q.ing === it.ing && !used.has(q.id)); if (p) { used.add(p.id); p.x = it.x; p.y = it.y; p.rot = it.rot; } } closeModal(); toast('お手本どおりに並べなおしました'); updateKitchen(); });
}

/* ---------- staff in kitchen ---------- */
function staffJob(sid, job) {
  const s = S.staff.find(x => x.id === +sid); if (!s) return;
  if (s.fatigue > 90) return toast(`${s.name}は疲れている…今日は休ませよう`);
  const k = K();
  if (job === 'prep') {
    let n = 0;
    for (const p of k.board.pieces) { const I = ING[p.ing]; if (['野菜', '香味野菜', 'ハーブ'].includes(I.cat) && !p.washed) { p.washed = true; n++; } if (p.peel != null && p.peel < 1) { const loss = (I.peel || .05) * (1 - p.peel) * (1.4 - s.sk.knife * .06); scalePiece(p, 1 - loss); p.peel = 1; n++; } }
    if (!n) return toast('まな板に、洗ったり皮をむいたりする食材がありません');
    toast(`${s.name}が下処理をした（洗う・皮むき ${n}件）`); s.xp.knife += n * 4; logStep(`${s.name}が下処理`);
  } else if (job === 'clean') { k.board.dirty = 0; if (!k.pan.pieces.length) { k.pan.fats = {}; k.pan.pool = newPool(); } toast(`${s.name}がまな板・器具を洗った`); }
  else if (job === 'taste') {
    const st = UI.station; const { pieces, pools } = stationContents(st);
    const edible = pieces.filter(p => pieceSafe(p).length === 0 || p.maxCore > 60);
    if (!edible.length && !pools.some(p => p && p.w > 1)) return toast('味見できるものがありません');
    const tv = tasteOf(edible, pools.filter(p => p && p.w > 1)); const n = clamp(.36 - s.sk.taste * .033, .03, .4);
    const per = tv.c.map(x => x * (1 + (Math.random() - .5) * 2 * n));
    toast(`${s.name}「${tasteComments(per).slice(0, 3).join('。')}」`, 5000); s.xp.taste += 5;
  }
  s.fatigue = clamp(s.fatigue + 6, 0, 100); staffLevelUp(s);
}
function staffLevelUp(s) { for (const k of ['knife', 'heat', 'taste', 'plate']) { const need = 40 + s.sk[k] * 30 / (s.growth || 1); if (s.xp[k] >= need && s.sk[k] < 10) { s.xp[k] -= need; s.sk[k]++; toast(`${s.name}の${{ knife: '包丁', heat: '火加減', taste: '味覚', plate: '盛り付け' }[k]}が${s.sk[k]}に上がった`); } } }

/* ---------- recipe guide ---------- */
function guideData() {
  const g = S.guide;
  if (g.type === 'builtin') {
    const r = RECIPE[g.id];
    const ings = r.need.map(n => { const ids = n.i.split('|'); const ok = ids.some(id => ING[id].free || invAmt(id) > 0 || K().board.pieces.concat(K().bowl.pieces, K().pan.pieces, K().pot.pieces).some(p => p.comp[id])); return { label: ids.map(id => ING[id].name).join('か') + (n.g >= 5 ? ` ${n.g}g〜` : ''), ok, ids }; });
    return { name: S.discovered[r.id] == null ? '？？？（まだ作っていない料理）' : r.name, steps: typeof recipeOpen === 'function' && !recipeOpen(r.id) && !(typeof c1On === 'function' && c1On()) ? [] : r.steps, ings };   // レシピがないと手順は見られない
  }
  const r = S.recipes.find(x => x.uid === g.id); if (!r) { S.guide = null; return { name: '', steps: [], ings: [] }; }
  return { name: r.name, steps: r.steps.slice(0, 14), ings: r.ings.filter(i => !(ING[i.id] || {}).free).map(i => ({ label: `${ING[i.id] ? ING[i.id].name : i.id} ${r1(i.g)}g`, ok: invAmt(i.id) > 0 || (ING[i.id] || {}).free, ids: [i.id] })) };
}
function buyMissing() {
  const gd = guideData(); let cost = 0, items = [];
  for (const i of gd.ings) if (!i.ok) { const id = i.ids[0]; const I = ING[id]; if (!I || I.free || I.tier > 5 || (typeof ingOpen === 'function' && !ingOpen(id))) continue; const pr = Math.round(I.price * priceMul(id, 'super')); cost += pr; items.push([id, pr]); }
  if (!items.length) return toast('不足している食材はありません');
  if (S.money < cost) return toast('所持金が足りません');
  for (const [id, pr] of items) { S.money -= pr; const I = ING[id]; invAdd(id, I.buyQty, 2, 95); }
  toast(`${items.map(([id]) => ING[id].name).join('・')}を購入（${yen(cost)}）`); S.min += 20; renderTop(); updateKitchen();
}

/* ---------- finishing a dish ---------- */
function snapshotPlate(L, w = 480, h = 300) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(woodTex(512, 512), 0, 0, w, h); g.fillStyle = 'rgba(20,12,6,.3)'; g.fillRect(0, 0, w, h);
  const vg = g.createRadialGradient(w / 2, h * .2, 10, w / 2, h / 2, w * .7); vg.addColorStop(0, 'rgba(255,240,210,.18)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  const sv = [CW, CH]; CW = w; CH = h;
  const s = Math.min(w / 330, h / (300 * .62)); drawPlateScene(g, L, { cx: w / 2, cy: h / 2 + 6, s, ky: .62 }, {});
  CW = sv[0]; CH = sv[1];
  return c;
}
function finishDish() {
  UI.sel.clear(); const L = K().plate;
  const ev = evaluateDish(L.pieces, L.pool, L);
  if (!ev) return toast('皿に料理がありません');
  const snap = snapshotPlate(L);
  let img = ''; try { img = snapshotPlate(L, 240, 150).toDataURL('image/jpeg', .72); } catch (e) { }
  ev.img = img;
  if (!L.awarded) {
    L.awarded = true; S.dishes++;
    addXP('heat', Math.round(ev.sub.texture * 1.5 + ev.sub.tech));
    addXP('plate', Math.round(ev.sub.look * 2.5));
    addXP('taste', Math.round(ev.sub.taste));
    if (ev.match && ev.cls !== '調理失敗' && RECIPE[ev.match].spec && ev.cls !== '創作料理') addSpec(RECIPE[ev.match].spec, Math.round(ev.total / 5));
    if (ev.match && ev.cls !== '調理失敗' && ev.cls !== '創作料理') { if (S.discovered[ev.match] == null) setTimeout(() => toast(`📖 新しい料理を発見！「${RECIPE[ev.match].name}」が料理図鑑に登録された`, 4500), 400); S.discovered[ev.match] = Math.max(S.discovered[ev.match] || 0, ev.total); }
  }
  UI.lastEval = ev;
  const sub = [['味', ev.sub.taste, 30], ['食感', ev.sub.texture, 20], ['香り', ev.sub.aroma, 15], ['見た目', ev.sub.look, 15], ['調理技術', ev.sub.tech, 15], ['独創性', ev.sub.creat, 5]];
  const clsPill = ev.cls === '調理失敗' ? 'bad' : ev.cls === '定番料理' ? 'ok' : 'warn';
  const cm = tasteComments(ev.c).slice(0, 4);
  const canServe = S.rest.open && S.rest.cust.length;
  const b = modal(`<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">提供する料理</div><span class="pill ${clsPill}">${ev.cls}</span>${ev.match && ev.cls !== '創作料理' ? ` <span class="pill">一致：${esc(RECIPE[ev.match].name)} ${Math.round(ev.matchScore * 100)}%</span>` : ''}</div><div style="text-align:right"><div class="big num">${ev.total}<span style="font-size:18px">/100</span></div></div></div>
    <div id="snapHost" style="border-radius:12px;overflow:hidden"></div>
    <label class="muted" for="dname" style="font-size:12px">料理名（自由に命名できます）</label><input type="text" id="dname" maxlength="24" value="${esc(ev.name)}">
    <div class="score">${sub.map(([n, v, m]) => `<span>${n}</span><div class="tr"><i style="width:${v / m * 100}%"></i></div><span class="num">${r1(v)}/${m}</span>`).join('')}</div>
    <p style="margin:0;line-height:1.7">「${cm.map(esc).join('。')}」　<span class="muted">${Math.round(ev.W)}g・提供温度 ${Math.round(ev.temp)}℃・原価 ${yen(ev.cost)}</span></p>
    ${noteSayHTML(ev.notes)}
    ${ev.unsafe.length ? `<p style="margin:0;color:var(--hot)">⚠ 安全基準：${ev.unsafe.map(esc).join('／')}（提供・出品できません）</p>` : '<p class="muted" style="margin:0">安全性：問題ありません</p>'}
    <div class="row">
      <button class="btn" data-x="save">レシピとして保存</button>
      ${canServe ? S.rest.cust.map((c, i) => `<button class="btn pri" data-serve="${i}" ${ev.unsafe.length ? 'disabled' : ''}>${esc(c.name)}に提供</button>`).join('') : ''}
      ${S.contest && S.contest !== 'drink' ? `<button class="btn pri" data-x="contest" ${ev.unsafe.length ? 'disabled' : ''}>出品する</button>` : ''}
      <button class="btn" data-x="keep">冷蔵庫で保存</button>
      <button class="btn" data-x="eat">試食して片付ける</button>
      <button class="btn" data-x="back">盛り付けに戻る</button>
    </div>`, 'wide');
  snap.style.width = '100%'; snap.style.height = 'auto'; snap.style.display = 'block'; b.querySelector('#snapHost').appendChild(snap);
  const nameOf = () => b.querySelector('#dname').value.trim() || ev.name;
  b.querySelector('[data-x=save]').onclick = e => { saveRecipe(ev, nameOf()); e.target.disabled = true; e.target.textContent = '保存しました'; };
  b.querySelector('[data-x=back]').onclick = closeModal;
  b.querySelector('[data-x=eat]').onclick = () => { closeModal(); clearPlate(); toast(`${nameOf()}を味わった`); };
  b.querySelector('[data-x=keep]').onclick = () => { closeModal(); keepDish(nameOf()); };
  b.querySelectorAll('[data-serve]').forEach(x => x.onclick = () => { const c = S.rest.cust[+x.dataset.serve]; closeModal(); ev.name = nameOf(); serveTo(c, ev); clearPlate(); });
  const cb = b.querySelector('[data-x=contest]'); if (cb) cb.onclick = () => { closeModal(); ev.name = nameOf(); contestJudge(ev); clearPlate(); };
}
function clearPlate() { const t = K().plate.type; K().plate = freshKitchen().plate; K().plate.type = t; K().seasonEv = []; K().log = K().log.slice(-40); UI.sel.clear(); updateKitchen(); save(); }
function keepDish(name) {
  const L = K().plate; const all = L.pieces.slice();
  const W = all.reduce((a, p) => a + p.w, 0) + L.pool.w;
  const piece = all.length ? (all.length === 1 ? all[0] : mergeInto(all)) : null;
  if (piece && all.length > 1) { piece.name = name; piece.pile = true; piece.n = all.length * 6; piece.fw = 120; piece.fh = 100; piece.look = 'mix'; piece.form = 'solid'; }
  const pool = L.pool.w > 1 ? JSON.parse(JSON.stringify(L.pool)) : null;
  const holder = piece || (() => { const p = basePiece('water', 0); Object.assign(p, { comp: {}, w: 0, form: 'liquid', look: 'mix', name }); return p; })();
  S.inv.push({ uid: nid(), id: holder.ing, amt: 1, q: Math.round(holder.q || 2), fresh: 100, loc: 'fridge', day: S.day, dish: { name, w: W, piece: JSON.parse(JSON.stringify(holder)), pool, col: pool ? compCol(pool.comp) : pieceCol(holder, 'best') } });
  clearPlate(); toast(`${name}を冷蔵庫に保存した`);
}
function saveRecipe(ev, name) {
  const L = K().plate;
  const ings = Object.keys(ev.ingG).filter(k => ev.ingG[k] > .05).map(k => ({ id: k, g: ev.ingG[k] })).sort((a, b) => b.g - a.g);
  const steps = K().log.filter(e => e.text).map(e => e.text + (e.n > 1 ? `（×${e.n}）` : '')).slice(-40);
  const cuts = {}; for (const p of L.pieces) { const c = cutStyle(p); if (c) cuts[ING[p.ing] ? ING[p.ing].name : p.ing] = c; }
  const r = { uid: nid(), name, cls: ev.cls, match: ev.match, ms: ev.matchScore, score: ev.total, sub: ev.sub, ings, steps, cuts, panMax: Math.round(K().pan.maxT), potMax: Math.round(K().pot.maxT), time: Math.round(K().t / 60), seasonings: K().seasonEv.map(s => ({ id: s.id, g: r1(s.g), st: s.st, T: Math.round(s.T), when: s.when })), plate: { type: L.type, layout: L.pieces.map(p => ({ ing: p.ing, x: Math.round(p.x), y: Math.round(p.y), rot: r1(p.rot) })) }, img: ev.img, cost: Math.round(ev.cost), W: Math.round(ev.W), day: S.day, sig: Object.keys(ev.ingG).filter(k => !isSeason(k) && k !== 'water').sort() };
  S.recipes.unshift(r); if (S.recipes.length > 60) S.recipes.pop();
  toast(`レシピ「${name}」を保存した`); save();
}

/* ---------- discarding food ---------- */
function discardPieces(st, list, withPool) {
  const X = K()[st]; let cost = 0, n = 0;
  for (const p of list) { const i = X.pieces.indexOf(p); if (i < 0) continue; X.pieces.splice(i, 1); n++; for (const k in p.comp) cost += p.comp[k] * unitCost(k); }
  if (withPool && X.pool && X.pool.w > .5) { for (const k in X.pool.comp) cost += X.pool.comp[k] * unitCost(k); X.pool = newPool(); n++; if (st === 'pan') X.fats = {}; if (st === 'pot') X.oil = 0; }
  if (withPool && st === 'plate') { X.sauces = []; X.specks = []; X.sauceP = null; X.deco = null; }
  if (!n) return;
  S.waste = (S.waste || 0) + n; S.wasteCost = (S.wasteCost || 0) + cost; S.wasteDay = (S.wasteDay || 0) + cost;
  UI.sel.clear(); logStep(`${n}品を廃棄`);
  toast(`🗑 ${n}品を廃棄した（食品ロス ${yen(cost)}）`);
}
function trashZone() { const low = UI.station === 'pan' || UI.station === 'pot' || UI.station === 'oven'; return { x: CW - 40, y: CH - (low ? 92 : 40), r: 26 }; }
function drawTrash(g) {
  const pt = UI.ptr; if (!pt || !pt.moved || !(pt.kind === 'drag' || pt.kind === 'panpiece')) return;
  const z = trashZone(); const on = UI.overTrash;
  g.save(); g.translate(z.x, z.y); g.fillStyle = on ? 'rgba(228,90,61,.9)' : 'rgba(10,12,11,.75)'; g.beginPath(); g.arc(0, 0, z.r + (on ? 6 : 0), 0, 7); g.fill();
  g.strokeStyle = on ? '#fff' : '#e45a3d'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-10, -8); g.lineTo(10, -8); g.moveTo(-4, -12); g.lineTo(4, -12); g.moveTo(-8, -8); g.lineTo(-6, 12); g.lineTo(6, 12); g.lineTo(8, -8); g.moveTo(-2, -3); g.lineTo(-2, 8); g.moveTo(2, -3); g.lineTo(2, 8); g.stroke();
  g.fillStyle = '#fff'; g.font = '600 11px sans-serif'; g.textAlign = 'center'; g.fillText(on ? '離すと廃棄' : 'ここで廃棄', 0, z.r + 18); g.textAlign = 'start';
  g.restore();
}
