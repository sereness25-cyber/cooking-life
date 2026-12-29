/* =========================================================
   COOKING LIFE — カフェ（焙煎・紅茶）と釣り場の画面（モックアップ準拠）
   ========================================================= */
const CF2 = {}; for (const k of ['roast', 'tea', 'pier', 'juice', 'bar']) { CF2[k] = new Image(); CF2[k].src = CF2_IMG[k]; }
function coverMap(im, W, H) { const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight); const ox = (W - im.naturalWidth * sc) / 2, oy = (H - im.naturalHeight * sc) / 2; return { sc, P: (x, y) => [ox + x * sc, oy + y * sc], draw: g => g.drawImage(im, ox, oy, im.naturalWidth * sc, im.naturalHeight * sc) }; }
const _drawCafeCF = drawCafe;
drawCafe = function (g, t) {
  if (!g) return; const c = cafeState(); const W = CCW, H = CCH;
  if (c.mode === 'coffee' && c.co.stage === 'roast' && CF2.roast.complete && CF2.roast.naturalWidth) {
    const co = c.co; const M = coverMap(CF2.roast, W, H); M.draw(g);
    const [cx, cy] = M.P(473, 352); const rx = 228 * M.sc, ry = 48 * M.sc;
    // burner: dim when off, flicker with heat when roasting
    const [fx0, fy0] = M.P(280, 470), [fx1, fy1] = M.P(690, 520);
    if (!co.roasting) { g.fillStyle = 'rgba(12,6,2,.78)'; g.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0); }
    else { const a = .15 + co.heat / 10 * .35 + Math.sin(t * 9) * .05; const gr = g.createRadialGradient((fx0 + fx1) / 2, fy1, 4, (fx0 + fx1) / 2, fy1, (fx1 - fx0) * .6); gr.addColorStop(0, `rgba(255,150,40,${a})`); gr.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = gr; g.fillRect(fx0 - 40, fy0 - 60, fx1 - fx0 + 80, fy1 - fy0 + 60); }
    // drum contents: empty metal when no beans, otherwise beans coloured by roast degree
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
    if (co.roastG <= 0) { const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, '#5a5148'); gr.addColorStop(1, '#2c2620'); g.fillStyle = gr; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2); }
    else {
      const bc = co.roast < .3 ? mixc([150, 168, 110], [200, 170, 90], co.roast / .3) : co.roast < .6 ? mixc([200, 170, 90], [140, 82, 40], (co.roast - .3) / .3) : co.roast < 1 ? mixc([140, 82, 40], [50, 28, 18], (co.roast - .6) / .4) : [25, 18, 15];
      const X0 = cx - rx, Y0 = cy - ry, W0 = rx * 2, H0 = ry * 2;
      if (co.roast < .4) { const f = 1 - co.roast / .4; g.globalCompositeOperation = 'color'; g.fillStyle = `rgba(150,160,95,${.85 * f})`; g.fillRect(X0, Y0, W0, H0); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(90,95,55,${.55 * f})`; g.fillRect(X0, Y0, W0, H0); }
      else if (co.roast > .62) { const k = Math.round(255 * clamp(1 - (co.roast - .62) * 1.3, .25, 1)); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${k},${Math.round(k * .92)},${Math.round(k * .88)})`; g.fillRect(X0, Y0, W0, H0); }
      g.globalCompositeOperation = 'source-over';
      if (co.roastG < 60) { const f = 1 - co.roastG / 60; const gr = g.createRadialGradient(cx, cy, rx * (1 - f) * .9, cx, cy, rx); gr.addColorStop(0, 'rgba(60,54,48,0)'); gr.addColorStop(.2, `rgba(60,54,48,${f})`); gr.addColorStop(1, `rgba(40,36,32,${f})`); g.fillStyle = gr; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2); }
      if (co.even < .5) { const R = mulberry(9); for (let i = 0; i < 120; i++) { const a = R() * 6.283, r = Math.sqrt(R()); g.fillStyle = `rgba(${R() > .5 ? '230,200,120' : '30,15,8'},${(1 - co.even) * .18})`; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * rx, cy + Math.sin(a) * r * ry, 5 * M.sc, 3.4 * M.sc, a, 0, 7); g.fill(); } }
    }
    g.restore();
    if (co.roasting && co.roast > .35 && Math.random() < .35) addCafeSteam(cx + (Math.random() - .5) * rx, cy - ry);
    drawCafeSteam(g); return;
  }
  if (c.mode === 'tea' && CF2.tea.complete && CF2.tea.naturalWidth) {
    const te = c.te; const M = coverMap(CF2.tea, W, H); M.draw(g);
    const col = te.leaf === 'tea_green' ? mixc([228, 232, 205], [140, 165, 60], te.ex) : mixc([240, 230, 214], [150, 58, 22], te.ex);
    const tint = (x, y, rx, ry, full) => { const [px, py] = M.P(x, y); g.save(); g.translate(px, py); g.scale(1, ry / rx); const R2 = rx * M.sc; const mk = (c0) => { const gr = g.createRadialGradient(0, 0, R2 * .55, 0, 0, R2); gr.addColorStop(0, c0); gr.addColorStop(1, c0.replace(/[\d.]+\)$/, '0)')); return gr; };
      if (full) { g.globalCompositeOperation = 'color'; g.fillStyle = mk(`rgba(${col[0]},${col[1]},${col[2]},.8)`); g.fillRect(-R2, -R2, R2 * 2, R2 * 2); }
      else { g.globalCompositeOperation = 'color'; g.fillStyle = mk('rgba(242,226,200,.8)'); g.fillRect(-R2, -R2, R2 * 2, R2 * 2); g.globalCompositeOperation = 'screen'; g.fillStyle = mk('rgba(120,96,70,.6)'); g.fillRect(-R2, -R2, R2 * 2, R2 * 2); }
      g.restore(); };
    tint(607, 300, 150, 58, te.water > 0); tint(397, 402, 118, 44, te.water > 0 && te.ex > .02);
    if (te.water > 0) for (let i = 0; i < 2; i++) if (Math.random() < .25) { const [px, py] = M.P(397 + (Math.random() - .5) * 140, 345); addCafeSteam(px, py); }
    if (UI.ptr && UI.ptr.cafePour) { const [px, py] = M.P(560, 120); g.strokeStyle = 'rgba(220,235,245,.8)'; g.lineWidth = 4 * M.sc; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 6, py + 140 * M.sc); g.stroke(); }
    drawCafeSteam(g); return;
  }
  if (c.mode === 'juice' && CF2.juice.complete && CF2.juice.naturalWidth) { drawJuiceScene(g, t, c); drawCafeSteam(g); return; }
  if (c.mode === 'bar' && CF2.bar.complete && CF2.bar.naturalWidth) { drawBarScene(g, t, c); return; }
  return _drawCafeCF(g, t);
};
function polyPath(g, M, pts) { g.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = M.P(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); }
function emptyGlass(g, M, pts, yTop, yBot) { g.save(); polyPath(g, M, pts); g.clip(); if (yTop != null) { g.beginPath(); g.rect(0, yTop, CCW, yBot - yTop); g.clip(); } const ys = pts.map(p => M.P(0, p[1])[1]); const y0 = Math.min(...ys), y1 = Math.max(...ys); const gr0 = g.createLinearGradient(0, y0, 0, y1); gr0.addColorStop(0, 'rgba(58,40,26,.9)'); gr0.addColorStop(.6, 'rgba(84,58,36,.9)'); gr0.addColorStop(1, 'rgba(110,78,46,.9)'); g.fillStyle = gr0; g.fillRect(0, 0, CCW, CCH); const R = mulberry(4); for (let i = 0; i < 6; i++) { const [bx, by] = M.P(pts[0][0] + R() * 150, pts[0][1] + R() * 150); const r = (8 + R() * 14) * M.sc; const gb = g.createRadialGradient(bx, by, 0, bx, by, r); gb.addColorStop(0, 'rgba(255,190,110,.35)'); gb.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gb; g.fillRect(bx - r, by - r, r * 2, r * 2); } const [ax] = M.P(pts[0][0], 0); const gr = g.createLinearGradient(ax + 8 * M.sc, 0, ax + 40 * M.sc, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, CCW, CCH); g.restore(); }
function drawJuiceScene(g, t, c) {
  const bl = c.bl; const M = coverMap(CF2.juice, CCW, CCH); M.draw(g);
  const jar = [[277, 92], [460, 92], [446, 310], [292, 310]]; const cup = [[585, 260], [716, 260], [706, 458], [594, 458]];
  const base = Object.values(bl.comp).reduce((a, v) => a + v, 0);
  if (base <= 0 && !bl.ice) emptyGlass(g, M, jar);
  else {
    const col = compCol(bl.comp); const lv = clamp(base / 450, .15, 1); const p = Math.min(1, bl.prog);
    g.save(); polyPath(g, M, jar); g.clip(); const [, top] = M.P(0, 310 - 218 * lv), [, bot] = M.P(0, 310);
    g.globalCompositeOperation = 'color'; g.fillStyle = rgb(col, .55 + p * .35); g.fillRect(0, top, CCW, bot - top);
    g.globalCompositeOperation = 'source-over'; if (p > .05) { g.fillStyle = rgb(col, p * .85); g.fillRect(0, top, CCW, bot - top); }
    if (UI.blending || (p > 0 && p < 1)) { const [cx] = M.P(368, 0); g.strokeStyle = `rgba(255,255,255,${UI.blending ? .35 : .12})`; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const yy = top + (bot - top) * (i + 1) / 5; g.beginPath(); g.ellipse(cx + Math.sin(t * 12 + i) * 6, yy, 70 * M.sc, 8 * M.sc, 0, t * 6 + i, t * 6 + i + 2.5); g.stroke(); } }
    for (let i = 0; i < Math.min(bl.ice || 0, 9); i++) { const [ix, iy] = M.P(300 + (i % 3) * 45 + Math.sin(t * 9 + i) * (UI.blending ? 6 : 0), 120 + Math.floor(i / 3) * 40); g.fillStyle = `rgba(235,248,255,${.55 * (1 - p)})`; rrect(g, ix, iy, 28 * M.sc, 26 * M.sc, 4); g.fill(); }
    g.restore(); emptyGlass(g, M, jar, 0, top);
  }
  if (UI.blending) { g.save(); g.translate((Math.random() - .5) * 2, (Math.random() - .5) * 2); g.restore(); }
  if (bl.prog >= .9 && base > 0) { g.save(); polyPath(g, M, cup); g.clip(); g.globalCompositeOperation = 'color'; g.fillStyle = rgb(compCol(bl.comp), .9); g.fillRect(0, 0, CCW, CCH); g.restore(); }
  else emptyGlass(g, M, cup);
}
function drawBarScene(g, t, c) {
  const b = c.bar; const M = coverMap(CF2.bar, CCW, CCH);
  const ml = Object.values(b.comp).reduce((a, v) => a + v, 0);
  const shaking = b._lastShakeD !== b.shake; if (shaking) { b._lastShakeD = b.shake; b._jit = 1; } b._jit = Math.max(0, (b._jit || 0) - .06);
  M.draw(g);
  if (b._jit > 0) { // redraw the shaker jiggling
    const im = CF2.bar, sx = 150, sy = 140, sw = 145, sh = 300; const [px, py] = M.P(sx, sy); const j = Math.sin(t * 60) * 9 * b._jit * M.sc;
    g.save(); g.fillStyle = 'rgba(30,18,10,.55)'; g.fillRect(px, py, sw * M.sc, sh * M.sc); g.drawImage(im, sx, sy, sw, sh, px + j, py - Math.abs(j) * .4, sw * M.sc, sh * M.sc); g.restore();
  }
  const glass = [[448, 156], [682, 156], [564, 278]];
  if (ml <= 0) emptyGlass(g, M, glass);
  else { const col = compCol(b.comp); g.save(); polyPath(g, M, glass); g.clip(); g.globalCompositeOperation = 'color'; g.fillStyle = rgb(col, .9); g.fillRect(0, 0, CCW, CCH); g.globalCompositeOperation = 'source-over'; const lv = clamp(ml / 200, .2, 1); const [, top] = M.P(0, 262 - 95 * lv); g.restore(); emptyGlass(g, M, glass, 0, top); }
  if (b.ice > 0) { const [ix, iy] = M.P(610, 175); g.fillStyle = 'rgba(0,0,0,.55)'; rrect(g, ix, iy - 16, 64, 22, 8); g.fill(); g.fillStyle = '#e8f6ff'; g.font = '700 12px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`🧊×${b.ice}`, ix + 6, iy - 5); }
}

/* ---------- juice & cocktail controls (mockup layout) ---------- */
const _renderCafeCF = renderCafe;
renderCafe = function (el) { _renderCafeCF(el); const sc = el.querySelector('.cafe-scene'); if (sc && !el.querySelector('#cfSteps')) sc.insertAdjacentHTML('beforebegin', '<div class="cf-steps" id="cfSteps"></div>'); cfSteps(); };
function cfSteps() {
  const el = $('#cfSteps'); if (!el) return; const c = cafeState();
  if (c.mode !== 'juice' && c.mode !== 'bar') { el.hidden = true; return; } el.hidden = false;
  let st = 0, L;
  if (c.mode === 'juice') { const base = Object.keys(c.bl.comp).length; st = !base ? 0 : c.bl.prog < .9 ? 1 : 2; L = [['🥤', 'ドリンク作成'], ['🫘', 'ブレンド'], ['☕', '仕上げ']]; }
  else { const b = c.bar; const ml = Object.values(b.comp).reduce((a, v) => a + v, 0); st = !ml ? 0 : (b.shake < 8 && b.stir < 1.5) ? 1 : 2; L = [['🍸', 'カクテル作成'], ['🍶', 'シェイク'], ['🍸', '仕上げ']]; }
  el.innerHTML = L.map(([ic, n], i) => `<span class="${i === st ? 'on' : i < st ? 'done' : ''}"><i>${ic}</i>${n}</span>`).join('<b>›</b>');
}
const _cafeControlsCF = cafeControls;
cafeControls = function () {
  _cafeControlsCF(); cfSteps(); const c = cafeState(); const el = $('#cCtl'); if (!el) return;
  el.classList.toggle('cf2', c.mode === 'juice' || c.mode === 'bar');
  if (c.mode === 'juice') {
    el.querySelectorAll('[data-fr],[data-ad],[data-c=iceJ]').forEach(b => { const id = b.dataset.fr || b.dataset.ad || 'ice'; const k = ING_SPR[id] || (id === 'ice' ? 'c_mint' : null); const u = k && sprURL(k); b.classList.add('cf-chip'); if (id === 'ice') b.innerHTML = `<span class="cf-ic">🧊</span>${b.textContent}`; else if (u) b.innerHTML = `<img src="${u}" alt="">${b.textContent}`; else b.innerHTML = `<span class="cf-ic">${{ water: '💧', soda: '🫧', matcha: '🍵', cocoa: '🟤', sugar: '🧂' }[id] || '•'}</span>${b.textContent}`; });
    const pour = el.querySelector('[data-c=pourJ]'); if (pour) { pour.className = 'cf-big'; pour.innerHTML = '🥤 ジュース・スムージーを作る'; el.appendChild(pour); }
    const hold = el.querySelector('[data-hold=blend]'); if (hold) hold.innerHTML = '🌀 長押しでブレンド';
  } else if (c.mode === 'bar') {
    el.querySelectorAll('.ing').forEach(r => { r.classList.add('cf-row'); const sw = r.querySelector('div.sw'); if (sw) { sw.style.background = 'transparent'; sw.style.display = 'grid'; sw.style.placeItems = 'center'; sw.style.fontSize = '28px'; sw.textContent = '🍾'; } });
    const pour = el.querySelector('[data-c=pour]'); if (pour) { pour.className = 'cf-big'; pour.innerHTML = '🍸 カクテルを作る'; el.appendChild(pour); }
  }
};

/* ---------- fishing ---------- */
const FS_SPOT_IC = { pier: '〰', rocks: '⛰', river: '🏞' };
renderFishing = function (el) {
  FS.spot = FS.spot || 'pier'; const bait = S.bait || 0; const H2 = HUB2_IMG;
  const nav = [['kitchen', 'キッチン'], ['cafe', 'カフェ・バー'], ['rest', 'レストラン'], ['shop', '食材ショップ'], ['ranch', '牧場'], ['aqua', '養殖場']];
  el.innerHTML = `<div class="fs2">
  <nav class="fs-nav">${nav.map(([id, n]) => `<button data-go3="${id}"><img src="${H2['i_' + id]}" alt="">${n}</button>`).join('')}</nav>
  <div class="fs-crumb"><span>生産・調達</span> › 釣り場 Lv${specLv('fishing')}</div>
  <div class="fs-title"><img src="${H2.i_fish}" alt=""><h2>釣り場</h2><span class="fs-lv">Lv${specLv('fishing')}</span><span class="fs-gap"></span><span class="fs-bait">エサ ${bait}回分</span><button class="fs-buy" id="buyBait"><img src="${H2.i_shop}" alt="">エサを買う（10回 ¥400）</button></div>
  <div class="fs-spots">${Object.entries(SPOTS).map(([id, s]) => `<button class="${FS.spot === id ? 'on' : ''}" data-spot="${id}" ${s.need && S.dishes < s.need ? 'disabled' : ''}><span>${FS_SPOT_IC[id] || '🎣'}</span>${s.name}</button>`).join('')}</div>
  <div class="fs-body"><div class="fs-desc"><p>${esc(SPOTS[FS.spot].desc)}。</p><p>仕掛けを投げて、ウキが沈んだらすぐタップ。押している間、リールを巻きます。糸を引っぱりすぎると切れるので気をつけましょう。</p><p class="fs-msg" id="fishMsg"></p></div>
  <div class="fs-view"><canvas id="fishCv"></canvas></div></div>
  <button class="fs-cast" id="fishBtn"><img src="${CF2_IMG.rod}" alt=""><span id="fishLbl">仕掛けを投げる</span></button></div>`;
  el.querySelectorAll('[data-go3]').forEach(b => b.onclick = () => go(b.dataset.go3));
  el.querySelectorAll('[data-spot]').forEach(b => b.onclick = () => { if (FS.state !== 'idle' && FS.state !== 'done') return; FS.spot = b.dataset.spot; FS.state = 'idle'; renderFishing(el); });
  $('#buyBait').onclick = () => { if (S.money < 400) return toast('所持金が足りません'); S.money -= 400; S.bait = (S.bait || 0) + 10; renderTop(); renderFishing(el); };
  const btn = $('#fishBtn'); const cvs = $('#fishCv');
  const press = e => { e.preventDefault(); audioInit(); fishPress(true); }; const rel = () => fishPress(false);
  for (const x of [btn, cvs]) { x.addEventListener('pointerdown', press); x.addEventListener('pointerup', rel); x.addEventListener('pointerleave', rel); x.addEventListener('pointercancel', rel); }
  FS.state = 'idle'; fishUI();
};
fishUI = function () { const b = $('#fishLbl'), m = $('#fishMsg'); if (!b) return; b.textContent = { idle: '仕掛けを投げる', wait: '待つ…（早すぎると逃げられます）', bite: '今だ！アワセる', reel: '押してリールを巻く', done: 'もう一度投げる' }[FS.state]; $('#fishBtn').classList.toggle('hot', FS.state === 'bite'); m.textContent = FS.state === 'reel' ? `巻き上げ ${Math.round(FS.prog * 100)}%・糸の張り ${Math.round(FS.tension * 100)}%` : FS.state === 'wait' ? 'ウキを見て待つ…' : ''; };
const _drawFishingCF = drawFishing;
drawFishing = function (c) {
  if (FS.spot !== 'pier' || !CF2.pier.complete || !CF2.pier.naturalWidth) return _drawFishingCF(c);
  const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(r.width * d)) { c.width = r.width * d; c.height = r.height * d; }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const W = r.width, H = r.height; const t = performance.now() / 1000;
  const M = coverMap(CF2.pier, W, H); M.draw(g);
  if (S.weather === '雨' || S.weather === 'くもり') { g.fillStyle = S.weather === '雨' ? 'rgba(40,50,60,.42)' : 'rgba(60,70,80,.22)'; g.fillRect(0, 0, W, H); }
  if (S.weather === '雨') { g.strokeStyle = 'rgba(220,230,240,.35)'; g.lineWidth = 1; for (let i = 0; i < 60; i++) { const x = (i * 53 + t * 300) % W, y = (i * 97 + t * 500) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 10); g.stroke(); } }
  const [tx, ty] = M.P(366, 30);
  if (FS.state !== 'idle') {
    const bx = W * .72, by = H * .5 + (FS.state === 'bite' ? 10 + Math.sin(t * 30) * 4 : FS.state === 'reel' ? 6 : Math.sin(t * 2) * 2);
    const pullX = FS.state === 'reel' ? lerp(bx, tx + 30, FS.prog) : bx;
    g.strokeStyle = FS.state === 'reel' ? `rgba(255,${Math.round(255 - FS.tension * 200)},${Math.round(255 - FS.tension * 200)},.95)` : 'rgba(255,255,255,.85)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + pullX) / 2, ty + (FS.state === 'reel' ? FS.tension * 40 : 50), pullX, by); g.stroke();
    if (FS.state !== 'reel' && FS.state !== 'done') { g.fillStyle = '#e8432f'; g.beginPath(); g.arc(bx, by - 4, 6, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by - 4, 6, 0, Math.PI); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(bx, by + 2, 12 + Math.sin(t * 3) * 3, 3, 0, 0, 7); g.stroke(); }
    if (FS.state === 'bite') { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.font = `900 ${Math.round(H * .14)}px sans-serif`; g.strokeText('！', bx + 10, by - 20); g.fillText('！', bx + 10, by - 20); }
    if (FS.state === 'reel') {
      g.fillStyle = 'rgba(200,220,230,.45)'; g.beginPath(); g.ellipse(pullX, by + 6, 18 + FS.w / 60, 6, 0, 0, 7); g.fill();
      const bw = W * .46, bx2 = W * .5, by2 = H * .06;
      g.fillStyle = 'rgba(0,0,0,.55)'; rrect(g, bx2 - 8, by2 - 6, bw + 16, 48, 8); g.fill();
      g.fillStyle = '#333'; g.fillRect(bx2, by2, bw, 12); g.fillStyle = FS.tension > .8 ? '#e45a3d' : FS.tension > .55 ? '#eba43b' : '#7cc483'; g.fillRect(bx2, by2, bw * clamp(FS.tension, 0, 1), 12);
      g.fillStyle = '#333'; g.fillRect(bx2, by2 + 22, bw, 12); g.fillStyle = '#73b4d8'; g.fillRect(bx2, by2 + 22, bw * FS.prog, 12);
    }
  }
  if (FS.state === 'done' && FS.result === 'catch') { const p = makePieces(FS.fish, FS.w, 4, 100)[0]; g.save(); g.translate(W * .55, H * .35); const s = Math.min(W / (p.fw * 2.5), 2); g.rotate(-.2); drawPiece(g, p, s, 'best'); g.restore(); }
};
