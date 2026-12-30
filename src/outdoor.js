/* =========================================================
   COOKING LIFE — Phase 5: farm, fishing, foraging, kitchen layout,
   advanced staff training
   ========================================================= */
/* ---------- farm ---------- */
function farmState() {
  if (!S.farm) S.farm = { plots: Array.from({ length: 4 }, () => ({ crop: null })), log: [] };
  return S.farm;
}
function renderFarm(el) {
  const F = farmState(); const sea = season();
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">${sea}・${S.weather}・農業 Lv${specLv('farm')}</div><h2 class="mk-h">農場 <span aria-hidden="true">🌱</span></h2></div><div class="row"><button class="btn pri" data-f="waterall">💧 全部に水やり</button><button class="btn" data-f="expand" ${F.plots.length >= 12 ? 'disabled' : ''}>畑を広げる ${yen(F.plots.length * 2000)}</button></div></div>
  <p class="muted">種を植え、毎日水をやると育ちます。旬の作物はよく育ち、手入れするほど品質（★）が上がります。${S.weather === '雨' ? '今日は雨なので水やり不要。' : ''}</p>
  <div style="position:relative;border-radius:16px;overflow:hidden;border:3px solid #6f9a34;box-shadow:0 8px 22px rgba(0,0,0,.45);aspect-ratio:${Math.min(4, F.plots.length) * 1.2}/${Math.ceil(F.plots.length / 4) * 1.15};max-width:100%"><canvas id="farmCv" style="width:100%;height:100%;display:block"></canvas></div>
  <div class="grid" style="margin-top:12px">${F.plots.map((p, i) => plotCard(p, i)).join('')}</div>`;
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => farmAct(b.dataset.f, +b.dataset.i, b.dataset.c, el));
  drawFarm();
}
function plotCard(p, i) {
  if (!p.crop) return `<div class="card" style="cursor:default"><h3>🌱 区画${i + 1}：空き</h3><div class="row">${Object.entries(CROPS).map(([id, c]) => `<button class="btn sm" data-f="plant" data-i="${i}" data-c="${id}" title="${c.days}日・旬${c.seasons.join('/')}">${ING_SPR[id] && sprURL(ING_SPR[id]) ? `<img src="${sprURL(ING_SPR[id])}" alt="" style="height:22px">` : ''}${ING[id].name} ${yen(c.seed)}</button>`).join('')}</div></div>`;
  const c = CROPS[p.crop]; const ready = p.grow >= c.days;
  return `<div class="card" style="cursor:default"><h3>区画${i + 1}：${ING[p.crop].name}</h3><span class="k">成長 ${Math.min(100, Math.round(p.grow / c.days * 100))}%・手入れ ${Math.round(p.care)}・${p.watered === S.day || S.weather === '雨' ? '水やり済' : '<span style="color:var(--accent)">水やりが必要</span>'}${p.pest ? '・<span style="color:var(--hot)">害虫</span>' : ''}${c.seasons.includes(season()) ? '・旬' : '・季節外れ'}</span><div class="row">${ready ? `<button class="btn sm pri" data-f="harvest" data-i="${i}">収穫</button>` : `<button class="btn sm" data-f="water" data-i="${i}">水やり</button><button class="btn sm" data-f="fert" data-i="${i}">肥料 ${yen(200)}</button>`}${p.pest ? `<button class="btn sm hot" data-f="pest" data-i="${i}">害虫駆除</button>` : ''}</div></div>`;
}
function farmAct(a, i, crop, el) {
  const F = farmState(); const p = F.plots[i];
  if (a === 'plant') { const c = CROPS[crop]; if (S.money < c.seed) return toast('所持金が足りません'); S.money -= c.seed; F.plots[i] = { crop, grow: 0, care: 50, planted: S.day, watered: 0, pest: 0 }; toast(`${ING[crop].name}を植えた`); S.min += 10; }
  if (a === 'water') { p.watered = S.day; p.care = Math.min(100, p.care + 4); S.min += 3; }
  if (a === 'waterall') { for (const q of F.plots) if (q.crop && q.watered !== S.day) { q.watered = S.day; q.care = Math.min(100, q.care + 4); } S.min += 10; toast('水やりをした'); addSpec('farm', 1); }
  if (a === 'fert') { if (S.money < 200) return toast('所持金が足りません'); if (p.fert === S.day) return toast('今日はもう肥料をまきました'); S.money -= 200; p.fert = S.day; p.care = Math.min(100, p.care + 10); toast('肥料をまいた'); }
  if (a === 'pest') { p.pest = 0; p.care = Math.max(0, p.care - 3); toast('害虫を取り除いた'); S.min += 10; }
  if (a === 'expand') { const cost = F.plots.length * 2000; if (S.money < cost) return toast('所持金が足りません'); S.money -= cost; F.plots.push({ crop: null }); }
  if (a === 'harvest') {
    const c = CROPS[p.crop]; const I = ING[p.crop]; const R = Math.random;
    const q = clamp(Math.round(1 + p.care / 25 + specLv('farm') * .1 + (c.seasons.includes(season()) ? .5 : -.5)), 1, 5);
    const amt = Math.round(lerp(c.yield[0], c.yield[1], R()) * (.7 + p.care / 200));
    invAdd(p.crop, Math.max(1, amt), q, 100); S.seen[p.crop] = 1;
    toast(`${I.name}を収穫！ ${amt}${I.unit}・品質★${q}`, 3500); addSpec('farm', 8 + q * 2);
    F.plots[i] = { crop: null }; S.min += 15;
  }
  save(); renderTop(); renderFarm(el);
}
function farmDay() {
  const F = farmState(); const sea = season(); const rain = S.weather === '雨';
  for (const p of F.plots) {
    if (!p.crop) continue; const c = CROPS[p.crop];
    const wet = rain || p.watered === S.day;
    p.grow += (wet ? 1 : .3) * (c.seasons.includes(sea) ? 1.15 : .6) * (p.pest ? .7 : 1);
    if (!wet) p.care = Math.max(0, p.care - 12);
    if (p.pest) p.care = Math.max(0, p.care - 8);
    if (!p.pest && Math.random() < .1) p.pest = 1;
  }
}
function drawFarm() {
  const c = $('#farmCv'); if (!c) return; const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
  c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); const W = r.width, H = r.height;
  const F = farmState(); const cols = Math.min(4, F.plots.length), rows = Math.ceil(F.plots.length / 4);
  const gg = g.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, '#7fae3e'); gg.addColorStop(1, '#5b8a2c'); g.fillStyle = gg; g.fillRect(0, 0, W, H);
  const R0 = mulberry(4); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${90 + R0() * 40},${120 + R0() * 40},50,.4)`; g.fillRect(R0() * W, R0() * H, 1, 3); }
  const cw = W / cols, ch = H / rows;
  F.plots.forEach((p, i) => {
    const x = (i % 4) * cw, y = Math.floor(i / 4) * ch; const pad = 8;
    const wet = p.crop && (p.watered === S.day || S.weather === '雨');
    if (kOK('f_plot')) { g.save(); rrect(g, x + pad, y + pad, cw - pad * 2, ch - pad * 2, 8); g.clip(); g.drawImage(KI.f_plot, x + pad, y + pad, cw - pad * 2, ch - pad * 2); if (wet) { g.fillStyle = 'rgba(30,15,5,.28)'; g.fillRect(x, y, cw, ch); } g.restore(); } else { g.fillStyle = wet ? '#4a3220' : '#6e4c30'; rrect(g, x + pad, y + pad, cw - pad * 2, ch - pad * 2, 6); g.fill(); }
    if (!kOK('f_plot')) { g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + pad + 4, y + pad + k * (ch - pad * 2) / 4); g.lineTo(x + cw - pad - 4, y + pad + k * (ch - pad * 2) / 4); g.stroke(); } }
    if (!p.crop) return;
    const C = CROPS[p.crop]; const gr = clamp(p.grow / C.days, 0, 1); const I = ING[p.crop]; const R = mulberry(i * 7 + 1);
    for (let k = 0; k < 6; k++) {
      const px = x + pad + (k % 3 + .5) * (cw - pad * 2) / 3, py = y + pad + (Math.floor(k / 3) + .7) * (ch - pad * 2) / 2;
      const hgt = (6 + gr * 26) * Math.min(1, cw / 120);
      g.strokeStyle = '#3f7a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - hgt); g.stroke();
      g.fillStyle = gr > .2 ? '#5aa03a' : '#7cc050'; for (let l = 0; l < 2 + gr * 3; l++) { g.beginPath(); g.ellipse(px + (l % 2 ? 6 : -6) * (.5 + gr), py - hgt * (l + 1) / (3 + gr * 3), 5 + gr * 5, 2.5 + gr * 2, l % 2 ? .5 : -.5, 0, 7); g.fill(); }
      if (gr >= 1) { const fc = hx(I.col); if (['tomato', 'strawberry'].includes(p.crop)) { g.fillStyle = rgb(fc); g.beginPath(); g.arc(px + 5, py - hgt * .5, 4 + R() * 2, 0, 7); g.fill(); } else if (p.crop === 'shiitake') { g.fillStyle = rgb(fc); g.beginPath(); g.ellipse(px, py - 4, 7, 4, 0, 0, 7); g.fill(); } else { g.fillStyle = rgb(fc, .9); g.beginPath(); g.ellipse(px, py - 2, 5, 3, 0, 0, 7); g.fill(); } }
    }
    if (p.pest) { g.fillStyle = '#222'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + pad + R() * (cw - pad * 2), y + pad + R() * (ch - pad * 2), 1.6, 0, 7); g.fill(); } }
  });
}

/* ---------- fishing ---------- */
const FS = { state: 'idle', t: 0, spot: 'pier' };
function renderFishing(el) {
  FS.spot = FS.spot || 'pier';
  const bait = S.bait || 0;
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">釣り Lv${specLv('fishing')}・${S.weather}</div><h2>釣り場</h2></div><div class="row"><span class="pill">エサ ${bait}回分</span><button class="btn" id="buyBait">エサを買う（10回 ${yen(400)}）</button></div></div>
  <div class="row" style="margin-top:10px">${Object.entries(SPOTS).map(([id, s]) => `<button class="btn ${FS.spot === id ? 'on' : ''}" data-spot="${id}" ${s.need && S.dishes < s.need ? 'disabled' : ''}>${s.name}</button>`).join('')}</div>
  <p class="muted">${SPOTS[FS.spot].desc}。仕掛けを投げて、ウキが沈んだらすぐタップ。押している間、リールを巻きます。糸を引っぱりすぎると切れるので気をつけましょう。</p>
  <div style="position:relative;border-radius:12px;overflow:hidden;aspect-ratio:16/10;max-width:100%;background:#0b1a22"><canvas id="fishCv" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas></div>
  <div class="row" style="margin-top:10px"><button class="btn pri" id="fishBtn" style="min-width:180px;min-height:52px;font-size:16px">キャスト</button><span class="muted" id="fishMsg"></span></div>`;
  el.querySelectorAll('[data-spot]').forEach(b => b.onclick = () => { if (FS.state !== 'idle') return; FS.spot = b.dataset.spot; renderFishing(el); });
  $('#buyBait').onclick = () => { if (S.money < 400) return toast('所持金が足りません'); S.money -= 400; S.bait = (S.bait || 0) + 10; renderTop(); renderFishing(el); };
  const btn = $('#fishBtn'); const cvs = $('#fishCv');
  const press = e => { e.preventDefault(); audioInit(); fishPress(true); }; const rel = () => fishPress(false);
  for (const x of [btn, cvs]) { x.addEventListener('pointerdown', press); x.addEventListener('pointerup', rel); x.addEventListener('pointerleave', rel); x.addEventListener('pointercancel', rel); }
  FS.state = 'idle'; fishUI();
}
function fishPress(down) {
  if (down) {
    if (FS.state === 'idle') {
      if ((S.bait || 0) <= 0) return toast('エサがありません');
      S.bait--; FS.state = 'wait'; FS.t = 0; FS.biteAt = 1.5 + Math.random() * (S.weather === 'くもり' ? 3 : S.weather === '雨' ? 2.5 : 4.5); S.min += 10;
      const FL = fishList(FS.spot), tot = FL.reduce((a, b) => a + b[1], 0); FS.fish = FL[0][0];
      const r = Math.random() * tot; let acc = 0; for (const [f, p] of FL) { acc += p; if (r <= acc) { FS.fish = f; break; } }
      const st = FISHSTAT[FS.fish]; FS.w = Math.round(lerp(st.size[0], st.size[1], Math.pow(Math.random(), 1.6)));
      FS.prog = 0; FS.tension = 0; FS.reel = false; FS.pull = st.pull * (FS.w / st.size[1] * .6 + .6);
    } else if (FS.state === 'bite') { FS.state = 'reel'; sfx('crack'); }
    else if (FS.state === 'wait') { FS.state = 'idle'; toast('早すぎた！エサを取られた'); }
    else if (FS.state === 'reel') FS.reel = true;
    else if (FS.state === 'done') FS.state = 'idle';
  } else FS.reel = false;
  fishUI();
}
function fishUI() { const b = $('#fishBtn'), m = $('#fishMsg'); if (!b) return; b.textContent = { idle: 'キャスト', wait: '待つ…', bite: '今だ！アワセる', reel: '押してリールを巻く', done: 'もう一度' }[FS.state]; m.textContent = FS.state === 'reel' ? `${Math.round(FS.prog * 100)}%` : ''; }
function fishTick(dt) {
  const c = $('#fishCv'); if (!c || !c.isConnected) return;
  FS.t += dt;
  if (FS.state === 'wait' && FS.t > FS.biteAt) { FS.state = 'bite'; FS.biteT = 0; sfx('ding'); fishUI(); }
  if (FS.state === 'bite') { FS.biteT += dt; if (FS.biteT > .9 + specLv('fishing') * .05) { FS.state = 'idle'; toast('逃げられた…'); fishUI(); } }
  if (FS.state === 'reel') {
    const lv = specLv('fishing'); const surge = Math.max(0, Math.sin(FS.t * 2.3) * Math.sin(FS.t * .9 + 1)) * FS.pull;
    if (FS.reel) { FS.prog += dt * (.14 + lv * .006) * (1 - surge * .6); FS.tension += dt * (.35 + surge * 1.1); }
    else { FS.tension -= dt * .55; FS.prog -= dt * surge * .05; }
    FS.tension = clamp(FS.tension, 0, 1.2); FS.prog = clamp(FS.prog, 0, 1);
    if (FS.tension >= 1) { FS.state = 'done'; FS.result = 'break'; toast('糸が切れた！引っぱりすぎに気をつけよう'); fishUI(); }
    if (FS.prog >= 1) {
      FS.state = 'done'; FS.result = 'catch'; const I = ING[FS.fish];
      const q = clamp(Math.round(3 + (FS.w / FISHSTAT[FS.fish].size[1]) * 1.5 + (1 - FS.tension) * .5), 3, 5);
      const l = invAdd(FS.fish, I.unit === 'g' ? FS.w : 1, q, 100); S.seen[FS.fish] = 1; l.wt = FS.w;   // イカなど g の食材は重さの分
      toast(`${I.name}（${FS.w}g・★${q}）を釣り上げた！`, 3600); addSpec('fishing', 6 + q * 2); sfx('ding'); save(); fishUI();
    }
    if (Math.random() < .3) fishUI();
  }
  drawFishing(c);
}
function drawFishing(c) {
  const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(r.width * d)) { c.width = r.width * d; c.height = r.height * d; }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const W = r.width, H = r.height; const t = performance.now() / 1000;
  const sky = g.createLinearGradient(0, 0, 0, H * .4); const rain = S.weather === '雨';
  sky.addColorStop(0, rain ? '#4a5560' : FS.spot === 'river' ? '#8fbbd6' : '#7fb3d9'); sky.addColorStop(1, rain ? '#7a858c' : '#cfe4ef'); g.fillStyle = sky; g.fillRect(0, 0, W, H * .4);
  const sea = g.createLinearGradient(0, H * .4, 0, H); sea.addColorStop(0, FS.spot === 'river' ? '#4f8a7a' : '#2f6f93'); sea.addColorStop(1, FS.spot === 'river' ? '#2a5448' : '#123a52'); g.fillStyle = sea; g.fillRect(0, H * .4, W, H * .6);
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const y = H * .45 + i * H * .04; g.beginPath(); for (let x = 0; x <= W; x += 10) g.lineTo(x, y + Math.sin(x * .03 + t * 1.5 + i) * 2); g.stroke(); }
  if (FS.spot === 'rocks') { g.fillStyle = '#3a3a3a'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * .7); g.lineTo(W * .2, H * .62); g.lineTo(W * .32, H * .78); g.lineTo(W * .3, H); g.fill(); }
  else if (FS.spot === 'pier') { g.fillStyle = '#8a8a86'; g.fillRect(0, H * .78, W * .35, H * .22); }
  else { g.fillStyle = '#4c6a32'; g.fillRect(0, H * .82, W, H * .18); }
  if (rain) { g.strokeStyle = 'rgba(220,230,240,.35)'; for (let i = 0; i < 60; i++) { const x = (i * 53 + t * 300) % W, y = (i * 97 + t * 500) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 10); g.stroke(); } }
  const rx = W * .22, ry = H * .76; g.strokeStyle = '#2a211b'; g.lineWidth = 4; g.beginPath(); g.moveTo(rx - 40, ry + 40); g.lineTo(rx + 60, ry - 120); g.stroke();
  if (FS.state !== 'idle') {
    const bx = W * .66, by = H * .55 + (FS.state === 'bite' ? 10 + Math.sin(t * 30) * 4 : FS.state === 'reel' ? 6 : Math.sin(t * 2) * 2);
    const pullX = FS.state === 'reel' ? lerp(bx, rx + 80, FS.prog) : bx;
    g.strokeStyle = FS.state === 'reel' ? `rgba(255,${Math.round(255 - FS.tension * 200)},${Math.round(255 - FS.tension * 200)},.9)` : 'rgba(255,255,255,.7)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(rx + 60, ry - 120); g.quadraticCurveTo((rx + pullX) / 2, ry - 140 + (FS.state === 'reel' ? FS.tension * 60 : 40), pullX, by); g.stroke();
    if (FS.state !== 'reel' && FS.state !== 'done') { g.fillStyle = '#e8432f'; g.beginPath(); g.arc(bx, by - 4, 5, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by - 4, 5, 0, Math.PI); g.fill(); }
    if (FS.state === 'bite') { g.fillStyle = '#fff'; g.font = `700 ${Math.round(H * .1)}px sans-serif`; g.fillText('！', bx + 10, by - 20); }
    if (FS.state === 'reel') {
      g.fillStyle = 'rgba(200,220,230,.4)'; g.beginPath(); g.ellipse(pullX, by + 6, 18 + FS.w / 60, 6, 0, 0, 7); g.fill();
      const bw = W * .5, bx2 = W * .45, by2 = H * .08;
      g.fillStyle = 'rgba(0,0,0,.5)'; rrect(g, bx2 - 6, by2 - 6, bw + 12, 46, 8); g.fill();
      g.fillStyle = '#333'; g.fillRect(bx2, by2, bw, 12); g.fillStyle = FS.tension > .8 ? '#e45a3d' : FS.tension > .55 ? '#eba43b' : '#7cc483'; g.fillRect(bx2, by2, bw * clamp(FS.tension, 0, 1), 12);
      g.fillStyle = '#333'; g.fillRect(bx2, by2 + 22, bw, 12); g.fillStyle = '#73b4d8'; g.fillRect(bx2, by2 + 22, bw * FS.prog, 12);
      g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.fillText('糸の張り', bx2 - 2, by2 - 9 < 0 ? by2 + 60 : by2 - 9);
    }
  }
  if (FS.state === 'done' && FS.result === 'catch') { const I = ING[FS.fish]; const p = makePieces(FS.fish, FS.w, 4, 100)[0]; g.save(); g.translate(W * .5, H * .3); const s = Math.min(W / (p.fw * 2.5), 2); g.rotate(-.2); drawPiece(g, p, s, 'best'); g.restore(); g.fillStyle = '#fff'; g.font = `700 ${Math.round(H * .06)}px sans-serif`; g.textAlign = 'center'; g.fillText(`${I.name} ${FS.w}g`, W * .5, H * .5); g.textAlign = 'start'; }
}

/* ---------- foraging ---------- */
const FG = { loc: 'mountain' };
function forageState() { if (!S.forage || S.forage.day !== S.day) S.forage = { day: S.day, stamina: 12, spots: {} }; return S.forage; }
function renderForage(el) {
  const st = forageState(); const L = FORAGE[FG.loc];
  if (!st.spots[FG.loc]) { const R = mulberry(hashStr(FG.loc + S.day)); const items = L.items[season()] || []; st.spots[FG.loc] = Array.from({ length: 7 }, () => ({ x: .08 + R() * .84, y: .35 + R() * .58, item: R() < .65 && items.length ? items[(R() * items.length) | 0] : null, found: false })); }
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">${season()}の採集・体力 ${st.stamina}</div><h2>食材採集</h2></div></div>
  <div class="row" style="margin-top:10px">${Object.entries(FORAGE).map(([id, f]) => `<button class="btn ${FG.loc === id ? 'on' : ''}" data-loc="${id}">${f.name}</button>`).join('')}</div>
  <p class="muted">景色の中で気になる場所をタップして探します（1回で体力1）。季節によって見つかるものが変わり、毎日入れ替わります。今の季節の${L.name}：${[...new Set(L.items[season()] || [])].map(i => ING[i].name).join('・') || 'なし'}</p>
  <div style="position:relative;border-radius:12px;overflow:hidden;aspect-ratio:16/10;max-width:100%"><canvas id="fgCv" style="position:absolute;inset:0;width:100%;height:100%;cursor:pointer"></canvas></div>`;
  el.querySelectorAll('[data-loc]').forEach(b => b.onclick = () => { FG.loc = b.dataset.loc; renderForage(el); });
  const c = $('#fgCv');
  c.onclick = e => {
    const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (st.stamina <= 0) return toast('今日はもう疲れた。また明日');
    st.stamina--; S.min += 15;
    const sp = st.spots[FG.loc].find(s => !s.found && Math.hypot((s.x - x) * 1.6, s.y - y) < .09);
    if (sp) { sp.found = true; if (sp.item) { const I = ING[sp.item]; const amt = I.unit === 'g' ? (sp.item === 'asari' ? 150 : sp.item === 'wakame' ? 60 : 15) : 1 + ((Math.random() * 3) | 0); invAdd(sp.item, amt, 3 + (Math.random() < .3 ? 1 : 0), 100); S.seen[sp.item] = 1; toast(`${I.name}を見つけた！（${amt}${I.unit}）`); addSpec('farm', 2); } else toast('何もなかった…'); }
    else toast('このあたりには何もなさそうだ');
    save(); renderTop(); renderForage(el);
  };
  drawForage(c);
}
function drawForage(c) {
  const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); const W = r.width, H = r.height;
  const L = FORAGE[FG.loc]; const R = mulberry(hashStr(FG.loc));
  const sky = g.createLinearGradient(0, 0, 0, H * .4); sky.addColorStop(0, '#8fb9d8'); sky.addColorStop(1, '#dce9ee'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (FG.loc === 'shore') { g.fillStyle = hx(L.bg[0]) && L.bg[0]; g.fillRect(0, H * .3, W, H * .25); g.fillStyle = L.bg[1]; g.beginPath(); g.moveTo(0, H * .5); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * .5 + Math.sin(x * .02) * 6); g.lineTo(W, H); g.lineTo(0, H); g.fill(); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,110,90,.5)'; g.beginPath(); g.ellipse(R() * W, H * .55 + R() * H * .45, 6 + R() * 10, 3 + R() * 4, 0, 0, 7); g.fill(); } }
  else { g.fillStyle = L.bg[1]; g.beginPath(); g.moveTo(0, H * .35); for (let x = 0; x <= W; x += 30) g.lineTo(x, H * .3 - Math.sin(x * .01 + 1) * 30 - R() * 10); g.lineTo(W, H); g.lineTo(0, H); g.fill(); g.fillStyle = L.bg[0]; g.fillRect(0, H * .45, W, H * .55); for (let i = 0; i < 26; i++) { const x = R() * W, y = H * .3 + R() * H * .3; g.fillStyle = `rgba(${30 + R() * 30},${60 + R() * 40},${30 + R() * 20},.95)`; g.beginPath(); g.moveTo(x, y - 40 - R() * 40); g.lineTo(x - 20, y + 10); g.lineTo(x + 20, y + 10); g.fill(); } for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${60 + R() * 60},${110 + R() * 60},40,.6)`; g.fillRect(R() * W, H * .45 + R() * H * .55, 1.5, 5); } }
  const st = forageState(); for (const sp of st.spots[FG.loc] || []) {
    const x = sp.x * W, y = sp.y * H;
    if (sp.found) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 10, 0, 7); g.stroke(); continue; }
    g.fillStyle = FG.loc === 'shore' ? 'rgba(90,80,60,.35)' : 'rgba(30,50,20,.45)'; g.beginPath(); g.ellipse(x, y, 16, 8, 0, 0, 7); g.fill();
    if (sp.item && Math.sin(performance.now() / 300 + sp.x * 20) > .85) { g.fillStyle = 'rgba(255,255,220,.7)'; g.beginPath(); g.arc(x + 4, y - 4, 2, 0, 7); g.fill(); }
  }
}

/* ---------- kitchen layout ---------- */
function layoutState() {
  if (!S.layout) S.layout = { w: 8, h: 5, cells: {} , };
  if (!Object.keys(S.layout.cells).length) { const L = S.layout.cells; L['0,0'] = 'fridge'; L['1,0'] = 'sink'; L['3,0'] = 'counter'; L['5,0'] = 'stove'; L['6,0'] = 'oven'; L['7,3'] = 'plate'; }
  S.layoutOwned = S.layoutOwned || {};
  return S.layout;
}
function layoutScore() {
  const L = layoutState(); const pos = {}; for (const k in L.cells) (pos[L.cells[k]] = pos[L.cells[k]] || []).push(k.split(',').map(Number));
  let dist = 0, missing = [];
  for (let i = 0; i < FLOW.length - 1; i++) {
    const a = pos[FLOW[i]], b = pos[FLOW[i + 1]]; if (!a || !b) { missing.push(EQUIP[!a ? FLOW[i] : FLOW[i + 1]].name); continue; }
    let best = 1e9; for (const p of a) for (const q of b) best = Math.min(best, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])); dist += best;
  }
  let crowd = 0; const occ = new Set(Object.keys(L.cells)); for (const k of occ) { const [x, y] = k.split(',').map(Number); let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (occ.has(`${x + dx},${y + dy}`)) n++; if (n >= 3) crowd++; }
  const eff = missing.length ? .6 : clamp(1.25 - dist * .04 - crowd * .05, .55, 1.2);
  return { dist, crowd, eff, missing: [...new Set(missing)] };
}
function renderLayout(el) {
  const L = layoutState(); const sc = layoutScore(); UI.layTool = UI.layTool || 'counter';
  const owned = t => ['fridge', 'sink', 'counter', 'stove', 'oven', 'plate'].includes(t) || S.layoutOwned[t];
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">動きやすさ ${Math.round(sc.eff * 100)}%</div><h2>厨房レイアウト</h2></div></div>
  <p class="muted">大きな設備をマス目に置きます。冷蔵庫→シンク→調理台→コンロ→盛り付け台が近いほど、スタッフが早く料理できます。設備を置きすぎると通り道がせまくなり、かえって遅くなります。${sc.missing.length ? `<span style="color:var(--hot)">不足：${sc.missing.join('、')}</span>` : `動線距離 ${sc.dist}マス・混雑 ${sc.crowd}`}</p>
  <div class="row">${Object.entries(EQUIP).map(([id, e]) => `<button class="btn sm ${UI.layTool === id ? 'on' : ''}" data-tool="${id}" ${owned(id) ? '' : 'disabled'}>${e.name}</button>`).join('')}<button class="btn sm ${UI.layTool === 'erase' ? 'on' : ''}" data-tool="erase">撤去</button></div>
  <div class="tw" style="margin-top:10px"><div style="display:grid;grid-template-columns:repeat(${L.w},minmax(40px,1fr));gap:4px;min-width:${L.w * 44}px;max-width:${L.w * 70}px">${Array.from({ length: L.w * L.h }, (_, i) => { const x = i % L.w, y = Math.floor(i / L.w); const t = L.cells[`${x},${y}`]; const e = t && EQUIP[t]; return `<button class="btn" data-cell="${x},${y}" style="aspect-ratio:1;padding:2px;${e ? `background:${e.col};color:#1a1410;border-color:transparent;font-weight:700` : ''}" title="${e ? e.name : '空き'}">${e ? e.short : ''}</button>`; }).join('')}</div></div>
  <div class="section"><h3>設備の購入</h3><div class="list">${Object.entries(EQUIP).filter(([, e]) => e.price).map(([id, e]) => `<div class="item"><div class="grow"><div class="t">${e.name}</div><div class="s">${e.note}</div></div>${S.layoutOwned[id] ? '<span class="pill ok">所有</span>' : `<button class="btn sm" data-buyeq="${id}">${yen(e.price)}</button>`}</div>`).join('')}</div></div>
  <div class="section"><h3>厨房の拡張</h3><div class="item"><div class="grow"><div class="t">厨房を広げる（${L.w}×${L.h} → ${Math.min(12, L.w + 2)}×${Math.min(8, L.h + 1)}）</div><div class="s">専門の調理コーナーを作れる広さになります</div></div><button class="btn sm" id="grow" ${L.w >= 12 ? 'disabled' : ''}>${yen(L.w * 6000)}</button></div></div>`;
  el.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { UI.layTool = b.dataset.tool; renderLayout(el); });
  el.querySelectorAll('[data-cell]').forEach(b => b.onclick = () => { const k = b.dataset.cell; if (UI.layTool === 'erase') delete L.cells[k]; else L.cells[k] = UI.layTool; save(); renderLayout(el); });
  el.querySelectorAll('[data-buyeq]').forEach(b => b.onclick = () => { const id = b.dataset.buyeq; const e = EQUIP[id]; if (S.money < e.price) return toast('所持金が足りません'); S.money -= e.price; S.layoutOwned[id] = 1; toast(`${e.name}を導入した`); save(); renderTop(); renderLayout(el); });
  const gb = $('#grow'); if (gb) gb.onclick = () => { const c = L.w * 6000; if (S.money < c) return toast('所持金が足りません'); S.money -= c; L.w = Math.min(12, L.w + 2); L.h = Math.min(8, L.h + 1); save(); renderTop(); renderLayout(el); };
}

/* ---------- advanced staff ---------- */
function staffExtras(s) {
  s.mastery = s.mastery || {}; s.role = s.role || 'all';
  const ROLES = { all: 'なんでも', prep: '下処理', heat: '加熱', plate: '盛り付け', hall: 'ホール' };
  const teach = S.recipes.filter(r => !r.drink).slice(0, 12);
  return `<div class="row" style="margin-top:6px">役割：${Object.entries(ROLES).map(([k, n]) => `<button class="btn sm ${s.role === k ? 'on' : ''}" data-role="${s.id}:${k}">${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:6px">研修（${yen(2000)}）：${['knife', 'heat', 'taste', 'plate'].map(k => `<button class="btn sm" data-train="${s.id}:${k}">${{ knife: '包丁', heat: '火加減', taste: '味覚', plate: '盛り付け' }[k]}</button>`).join('')}</div>
  ${teach.length ? `<div class="row" style="margin-top:6px">レシピ指導：${teach.map(r => `<button class="btn sm" data-teach="${s.id}:${r.uid}">${esc(r.name)} ${Math.round((s.mastery[r.uid] || 0) * 100)}%</button>`).join('')}</div>` : ''}
  <div class="s" style="margin-top:4px">相性：${S.staff.filter(o => o.id !== s.id).map(o => `${esc(o.name)} ${compat(s, o) > .6 ? '◎' : compat(s, o) > .35 ? '○' : '△'}`).join('・') || '—'}</div>`;
}
const compat = (a, b) => (hashStr(String(Math.min(a.id, b.id)) + ':' + Math.max(a.id, b.id)) % 100) / 100;
function bindStaffExtras(el) {
  el.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { const [id, r] = b.dataset.role.split(':'); S.staff.find(s => s.id === +id).role = r; renderStaff(el); });
  el.querySelectorAll('[data-train]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.train.split(':'); const s = S.staff.find(x => x.id === +id); if (S.money < 2000) return toast('所持金が足りません'); if (s.fatigue > 80) return toast(`${s.name}は疲れています`); S.money -= 2000; s.xp[k] += 30 * (s.growth || 1); s.fatigue += 20; staffLevelUp(s); toast(`${s.name}が研修を受けた`); renderTop(); renderStaff(el); });
  el.querySelectorAll('[data-teach]').forEach(b => b.onclick = () => { const [id, rid] = b.dataset.teach.split(':'); const s = S.staff.find(x => x.id === +id); s.mastery = s.mastery || {}; if (s.fatigue > 85) return toast(`${s.name}は疲れています`); s.mastery[rid] = Math.min(1, (s.mastery[rid] || 0) + .2 * (s.growth || 1) * (1 + s.sk.knife * .03)); s.fatigue += 10; s.xp.heat += 6; s.xp.plate += 4; staffLevelUp(s); toast(`${s.name}に実演で指導した（習熟度 ${Math.round(s.mastery[rid] * 100)}%）`); S.min += 30; renderStaff(el); });
}
function staffAutoCook(ci) {
  const c = S.rest.cust[ci]; if (!c || c.order.type !== 'menu') return;
  const r = S.recipes.find(x => x.uid === c.order.rid); if (!r) return toast('レシピが見つかりません');
  const free = S.staff.filter(s => s.role !== 'hall' && s.fatigue < 90 && !s.busy);
  if (!free.length) return toast('手の空いているスタッフがいません');
  const s = free.sort((a, b) => (b.mastery?.[r.uid] || 0) - (a.mastery?.[r.uid] || 0))[0];
  const need = r.ings.filter(i => ING[i.id] && !ING[i.id].free && ING[i.id].kind !== 'season' && i.g > 5);
  for (const i of need) { const I = ING[i.id]; const amt = I.unit === 'g' || I.unit === 'ml' ? i.g : Math.max(1, Math.round(i.g / (I.unitW || 1))); if (invAmt(i.id) < amt * .9) return toast(`材料不足：${I.name}`); }
  for (const i of need) { const I = ING[i.id]; const amt = I.unit === 'g' || I.unit === 'ml' ? i.g : Math.max(1, Math.round(i.g / (I.unitW || 1))); invTake(i.id, Math.min(amt, invAmt(i.id))); }
  const avg = (s.sk.knife + s.sk.heat + s.sk.taste + s.sk.plate) / 4; const eff = layoutScore().eff;
  s.busy = { cid: c, rid: r.uid, done: performance.now() + 45000 * (1.5 - avg * .07) / eff };
  c.staffCooking = s.name; toast(`${s.name}が「${r.name}」を作り始めた`); updateTop();
}
function staffCookTick(now) {
  for (const s of S.staff) {
    if (!s.busy || now < s.busy.done) continue;
    const c = s.busy.cid; const r = S.recipes.find(x => x.uid === s.busy.rid); const m = (s.mastery || {})[s.busy.rid] || 0; s.busy = null;
    if (!r || !S.rest.cust.includes(c)) continue;
    const avg = (s.sk.knife + s.sk.heat + s.sk.taste + s.sk.plate) / 4;
    const total = Math.round(clamp(r.score * (.55 + .35 * m + avg * .02) + (Math.random() - .5) * 10, 10, 98));
    const k = total / Math.max(1, r.score);
    const ev = { total, sub: Object.fromEntries(Object.entries(r.sub).map(([a, v]) => [a, v * k])), cls: r.cls, match: r.match, name: r.name, c: r.c || [0.3, 1, .2, .1, 1, .1, 1, .5], W: r.W, temp: r.temp || 65, ingG: Object.fromEntries(r.ings.map(i => [i.id, i.g])), f: { meth: {} }, unsafe: [], meatG: 0, vegG: 0, cost: r.cost, avgQ: 2, soup: false };
    if (r.drink) ev.kind = r.drink;
    s.mastery = s.mastery || {}; s.mastery[r.uid] = Math.min(1, m + .05); s.xp.heat += 8; s.xp.plate += 5; s.fatigue += 12; staffLevelUp(s);
    toast(`${s.name}の「${r.name}」が完成（${total}点）→ ${c.name}へ`);
    serveTo(c, ev);
  }
}
function staffRecipeEvent() {
  for (const s of S.staff) {
    if (Math.random() > .12 + s.sk.taste * .01) continue;
    const pool = [...new Set(S.inv.filter(l => !l.dish && ING[l.id] && !isSeason(l.id) && ING[l.id].kind !== 'drink').map(l => l.id))];
    if (pool.length < 2) continue;
    const a = pool[(Math.random() * pool.length) | 0], b = pool.filter(x => x !== a)[(Math.random() * (pool.length - 1)) | 0];
    const name = `${s.name}風 ${ING[a].name.replace('薄切り', '')}と${ING[b].name.replace('薄切り', '')}の${['ソテー', '煮込み', 'グリル', '和え物'][(Math.random() * 4) | 0]}`;
    const score = Math.round(50 + s.sk.taste * 3 + Math.random() * 10);
    S.recipes.unshift({ uid: nid(), name, cls: '創作料理', match: null, score, sub: { taste: score * .3, texture: score * .2, aroma: score * .15, look: score * .15, tech: score * .15, creat: 4 }, ings: [{ id: a, g: 120 }, { id: b, g: 80 }, { id: 'salt', g: 1.5 }], steps: [`${s.name}が考案したまかない料理`, `${ING[a].name}と${ING[b].name}を組み合わせる`], cuts: {}, panMax: 0, potMax: 0, time: 15, seasonings: [], plate: { type: 'flat', layout: [] }, img: '', cost: Math.round(120 * unitCost(a) + 80 * unitCost(b)), W: 200, day: S.day, sig: [a, b].sort(), byStaff: s.name });
    toast(`${s.name}が新しいレシピ「${name}」を考案した！（マイレシピに追加）`, 4500);
  }
}

/* ---------- encyclopedia helpers ---------- */
function obtainText(I) {
  const w = [];
  const shops = (I.shops || []).map(s => SHOPS[s] && SHOPS[s].name).filter(Boolean); if (shops.length) w.push(shops.join('・'));
  if (CROPS[I.id]) w.push('農場');
  if (Object.values(SPOTS).some(s => s.fish.some(f => f[0] === I.id))) w.push('釣り');
  if (Object.values(FORAGE).some(f => Object.values(f.items).some(a => a.includes(I.id)))) w.push('採集');
  if (I.id === 'ara') w.push('魚を三枚におろす');
  if (I.id.startsWith('c_')) w.push('加工・自作');
  return w.join('／') || '—';
}

document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-auto]'); if (b) { e.preventDefault(); staffAutoCook(+b.dataset.auto); } });
function specHTML() {
  return `<div class="section"><h3>専門技術</h3><p class="muted" style="margin:0">料理のジャンルごとの腕前です。上がるほど、仕上がりがよくなります。どの分野も覚えられます。</p><div class="grid">${Object.entries(SPEC).map(([k, n]) => { const x = (S.spec || {})[k] || 0; const l = lvl(x); const nx = XP_T[l] ?? XP_T[XP_T.length - 1], pv = XP_T[l - 1]; return `<div class="card" style="cursor:default"><div class="row" style="justify-content:space-between"><h3>${n}</h3><b class="num">Lv${l}</b></div><div style="height:6px;background:var(--panel2);border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${l >= 10 ? 100 : clamp((x - pv) / (nx - pv), 0, 1) * 100}%;background:var(--cool)"></i></div></div>`; }).join('')}</div></div>`;
}
function drinkBookHTML() {
  return `<div class="section"><h3>ドリンク図鑑（${DRINKS.filter(d => S.discovered[d.id] != null).length}/${DRINKS.length}）</h3><div class="grid">${DRINKS.map(d => { const v = S.discovered[d.id]; return `<div class="card" style="cursor:default"><span class="eyebrow">${{ coffee: 'コーヒー', tea: 'お茶', cocktail: 'カクテル', juice: 'ジュース' }[d.kind]}</span>${dishImgHTML(d.id, 110, v == null)}<h3>${v != null ? esc(d.name) : '？？？'}</h3><span class="k">${v != null ? `最高 ${v}点` : 'まだ作っていません（カフェ・バーで作れます）'}</span></div>`; }).join('')}</div></div>`;
}
function renderDex2(el) {
  UI.dexCat = UI.dexCat || 'all';
  const all = Object.values(ING).filter(I => I.id !== 'water' && I.id !== 'ara' || S.seen[I.id]);
  const cats = [...new Set(all.map(I => I.cat))];
  const list = all.filter(I => UI.dexCat === 'all' || I.cat === UI.dexCat);
  const seenN = all.filter(I => S.seen[I.id]).length;
  el.innerHTML = `<h2>食材図鑑</h2><p class="muted">買ったり手に入れたりした食材がここに並びます（${seenN}/${all.length}）。グラフは味の特ちょうです。下に、産地・旬・手に入れ方・しまい方が出ます。</p>
  <div class="row"><button class="btn sm ${UI.dexCat === 'all' ? 'on' : ''}" data-dc="all">すべて</button>${cats.map(c => `<button class="btn sm ${UI.dexCat === c ? 'on' : ''}" data-dc="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <div class="grid" style="margin-top:12px">${list.map(I => { const s = S.seen[I.id]; const mx = Math.max(...I.taste, .01); return `<div class="card" style="cursor:default"><div class="row">${s ? swHTML(I.id, "width:34px;height:34px;border-radius:7px") : '<div style="width:34px;height:34px;border-radius:7px;background:var(--panel2)"></div>'}<h3>${s ? esc(I.name) : '？？？'}</h3></div><span class="k">${esc(I.cat)}${s ? `・${{ room: '常温', fridge: '冷蔵', freezer: '冷凍' }[I.store] || '常温'}保存・目安${I.shelf >= 365 ? '長期' : I.shelf + '日'}` : ''}</span>${s ? `<div class="tgraph">${TK.map((t, i) => `<span>${t}</span><div class="tr"><i style="width:${I.taste[i] / mx * 100}%"></i></div>`).join('')}</div><span class="k">原産地：${esc(I.origin || '国産')}${I.seasonBest ? '・旬：' + I.seasonBest : CROPS[I.id] ? '・旬：' + CROPS[I.id].seasons.join('/') : ''}${I.abv ? `・度数${Math.round(I.abv * 100)}%` : ''}</span><span class="k">入手：${esc(obtainText(I))}</span>` : `<span class="k">入手：${esc(obtainText(I))}</span>`}</div>`; }).join('')}</div>`;
  el.querySelectorAll('[data-dc]').forEach(b => b.onclick = () => { UI.dexCat = b.dataset.dc; renderDex2(el); });
}
/* kitchen/farm/forage artwork from the user-provided mockups */
