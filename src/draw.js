/* =========================================================
   COOKING LIFE — procedural "realistic 2D" rendering
   ========================================================= */
let cv, ctx, CW = 300, CH = 300, DPR = 1;
const particles = [];
const texCache = {};

function brownCol(c, br, p) {
  if (br <= .02) return c;
  const light = p && ['egg', 'potato', 'rice', 'pasta', 'onion', 'cabbage', 'chicken', 'salmon', 'pork', 'negi', 'garlic'].includes((ING[p.ing] || {}).look);
  const gold = light ? [214, 156, 66] : [150, 88, 42];
  const t1 = clamp(br / .6, 0, 1), t2 = clamp((br - .6) / .5, 0, 1), t3 = clamp((br - 1.1) / .45, 0, 1);
  let o = mixc(c, gold, t1 * .92);
  o = mixc(o, [98, 54, 24], t2 * .85);
  o = mixc(o, [34, 25, 20], t3 * .95);
  return o;
}
function pieceCol(p, view) {
  const I = ING[p.ing] || {};
  let c = p.mixCol ? p.mixCol.slice() : hx(I.col || '#cccccc');
  const pr = PROF[I.prof] || {};
  const mx = view === 'top' ? p.mxT : view === 'bottom' ? p.mxB : Math.max(p.mxT, p.mxB);
  if (p.look === 'mix') {
    const cook = clamp((Math.max(mx, p.maxCore) - 55) / 30, 0, 1);
    if (p.form === 'paste') c = mixc(c, [138, 100, 80], cook);
    else if (p.comp.egg) c = mixc(c, [246, 214, 110], cook * .7);
  } else if (pr.meat && I.ckCol) {
    const th = thick(p);
    const lv = clamp((Math.max(mx * (th < 6 ? .9 : .55) + p.maxCore * (th < 6 ? .1 : .45), p.maxCore) - 42) / 30, 0, 1);
    c = mixc(c, hx(I.ckCol), lv);
  } else if (I.ckCol && p.ing !== 'egg') {
    c = mixc(c, hx(I.ckCol), clamp(p.soft, 0, 1) * .85);
  }
  if (p.peel != null && p.peel < 1 && I.skin && p.form !== 'liquid') c = mixc(hx(I.skin), c, clamp(p.peel, 0, 1));
  // seasoning tint
  let tint = 0, tc = [0, 0, 0];
  for (const k of ['soy', 'ketchup', 'curry', 'miso']) {
    const g = p.comp[k]; if (!g) continue;
    const a = clamp(g / p.w * (k === 'soy' ? 7 : 4), 0, .55);
    tc = tint ? mixc(tc, hx(ING[k].liq), a / (tint + a)) : hx(ING[k].liq); tint += a;
  }
  if (tint > 0) c = mixc(c, tc, clamp(tint, 0, .6));
  return c;
}
function visBrown(p, view) { return view === 'top' ? p.brT : view === 'bottom' ? p.brB : Math.max(p.brT, p.brB); }

/* ---------- shape helpers ---------- */
function blobPath(g, w, h, R, wob = .06, pts = 18) {
  g.beginPath();
  const off = []; for (let i = 0; i < pts; i++) off.push(1 + (R() - .5) * wob * 2);
  for (let i = 0; i <= pts; i++) {
    const a = i / pts * Math.PI * 2; const o = off[i % pts];
    const x = Math.cos(a) * w / 2 * o, y = Math.sin(a) * h / 2 * o;
    if (i === 0) g.moveTo(x, y); else { const pa = (i - .5) / pts * Math.PI * 2; const po = (off[(i - 1) % pts] + o) / 2; g.quadraticCurveTo(Math.cos(pa) * w / 2 * po * 1.02, Math.sin(pa) * h / 2 * po * 1.02, x, y); }
  }
  g.closePath();
}
function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function radial(g, w, h, c, hi = .25, lo = -.35) {
  const gr = g.createRadialGradient(-w * .18, -h * .22, Math.min(w, h) * .05, 0, 0, Math.max(w, h) * .62);
  gr.addColorStop(0, rgb(shade(c, hi))); gr.addColorStop(.55, rgb(c)); gr.addColorStop(1, rgb(shade(c, lo)));
  return gr;
}
function speckle(g, w, h, R, n, col, size, clipEllipse = true) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    let x = (R() - .5) * w, y = (R() - .5) * h;
    if (clipEllipse && (x * x) / (w * w / 4) + (y * y) / (h * h / 4) > .85) continue;
    const s = size * (.5 + R());
    g.beginPath(); g.ellipse(x, y, s, s * (.6 + R() * .6), R() * 3, 0, 7); g.fill();
  }
}

/* ---------- main piece renderer (centered, rotation already applied) ---------- */
function drawPiece(g, p, s, view = 'best', opt = {}) {
  const w = Math.max(3, p.fw * s), h = Math.max(3, p.fh * s);
  const R = mulberry(p.seed);
  const I = ING[p.ing] || {};
  const lk = p.look || I.look || 'generic';
  const br = visBrown(p, view);
  let base = pieceCol(p, view);
  g.save();
  // drop shadow
  const _sp = pieceSprite(p);
  if (!opt.noShadow && !_sp) { g.save(); g.translate(s * 1.5, s * 2.2); g.fillStyle = 'rgba(0,0,0,.28)'; blobPath(g, w * .98, h * .98, mulberry(p.seed), .04); g.filter = 'none'; g.fill(); g.restore(); }
  if (spriteDraw(g, p, s, w, h, view, br)) { g.restore(); return; }
  if (p.pile && p.n > 1) { drawPile(g, p, s, w, h, R, base, br, lk); g.restore(); return; }
  if (specialDraw(g, p, s, w, h, R, base, br, lk)) { g.restore(); return; }
  switch (lk) {
    case 'beef': case 'chicken': case 'salmon': case 'pork': drawMeat(g, p, s, w, h, R, base, br, lk); break;
    case 'mince': drawPaste(g, p, w, h, R, base, br); break;
    case 'mix': if (p.form === 'paste') drawPaste(g, p, w, h, R, base, br); else drawLiquid(g, p, w, h, R, base, br); break;
    case 'egg': drawEgg(g, p, s, w, h, R, base, br); break;
    case 'onion': drawOnion(g, p, w, h, R, base, br); break;
    case 'potato': drawPotato(g, p, w, h, R, base, br); break;
    case 'carrot': drawCarrot(g, p, w, h, R, base, br); break;
    case 'tomato': drawTomato(g, p, w, h, R, base, br); break;
    case 'cabbage': drawCabbage(g, p, w, h, R, base, br); break;
    case 'negi': drawNegi(g, p, w, h, R, base, br); break;
    case 'garlic': case 'ginger': drawClove(g, p, w, h, R, base, br, lk); break;
    case 'pasta': drawPasta(g, p, w, h, R, base, br); break;
    case 'herb': drawHerb(g, p, w, h, R, base); break;
    default: { const c = brownCol(base, br, p); g.fillStyle = radial(g, w, h, c); rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .25); g.fill(); }
  }
  if (p.glaze > .15) { g.globalAlpha = clamp(p.glaze, 0, .8) * .6; g.fillStyle = 'rgba(255,240,220,.6)'; g.beginPath(); g.ellipse(-w * .15, -h * .18, w * .22, h * .1, -.4, 0, 7); g.fill(); g.globalAlpha = 1; }
  if (p.coat > 0 && (p.hist.fry || 0) < 10 && br < .3) { speckle(g, w, h, R, Math.min(60, 10 + p.coat * 4), 'rgba(250,248,240,.55)', Math.max(.8, s * .9)); }
  if (p.crisp > .4 && br > .3) speckle(g, w, h, R, 30, 'rgba(255,215,140,.35)', Math.max(.7, s * .8));
  g.restore();
}
function drawMeat(g, p, s, w, h, R, base, br, lk) {
  const top = brownCol(base, br, p);
  if (p.section) {
    // cross-section: crust edge -> grey band -> core color by max core temp
    const mc = p.maxCore; const th = Math.min(w, h);
    const coreC = lk === 'beef' ? (mc < 50 ? [178, 38, 52] : mc < 56 ? [196, 72, 82] : mc < 62 ? [214, 120, 118] : mc < 68 ? [196, 150, 135] : [150, 118, 100]) : pieceCol(p, 'best');
    rrect(g, -w / 2, -h / 2, w, h, th * .18); g.fillStyle = rgb(brownCol(hx(ING[p.ing].ckCol), Math.max(p.brB, p.brT), p)); g.fill();
    const band = clamp(1 - (mc - 40) / 50, .2, .85);
    rrect(g, -w / 2 + th * .07, -h / 2 + th * .07, w - th * .14, h - th * .14, th * .14); g.fillStyle = rgb(mixc(hx(ING[p.ing].ckCol), [160, 128, 112], .4)); g.fill();
    const iw = (w - th * .14) * band, ih = (h - th * .14) * band;
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, Math.max(iw, ih) * .6); gr.addColorStop(0, rgb(coreC)); gr.addColorStop(1, rgb(mixc(coreC, [160, 128, 112], .45)));
    rrect(g, -iw / 2, -ih / 2, iw, ih, Math.min(iw, ih) * .4); g.fillStyle = gr; g.fill();
    if (lk === 'beef') { g.strokeStyle = 'rgba(255,235,225,.35)'; g.lineWidth = Math.max(.5, s * .5); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo((R() - .5) * iw, (R() - .5) * ih); g.lineTo((R() - .5) * iw, (R() - .5) * ih); g.stroke(); } }
    return;
  }
  if (lk === 'pork') {
    rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .3); g.save(); g.clip();
    g.fillStyle = rgb(top); g.fillRect(-w / 2, -h / 2, w, h);
    const fat = brownCol(mixc([246, 228, 214], [236, 214, 160], clamp((p.maxCore - 50) / 30, 0, 1)), br * .9, p);
    const n = 4; for (let i = 0; i < n; i++) { const y = -h / 2 + (i + .3 + R() * .3) * h / n; g.fillStyle = rgb(fat, .85); g.beginPath(); g.moveTo(-w / 2, y); for (let x = -w / 2; x <= w / 2; x += Math.max(4, w / 12)) g.lineTo(x, y + Math.sin(x * .08 + i) * h * .04 + (R() - .5) * h * .03); g.lineTo(w / 2, y + h * .09); g.lineTo(-w / 2, y + h * .09); g.fill(); }
    g.restore(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .3); g.stroke();
    return;
  }
  blobPath(g, w, h, R, lk === 'chicken' ? .1 : .07);
  g.fillStyle = radial(g, w, h, top, .18, -.3); g.fill();
  g.save(); blobPath(g, w, h, mulberry(p.seed), lk === 'chicken' ? .1 : .07); g.clip();
  const raw = clamp(1 - (p.mxT - 45) / 25, 0, 1) * clamp(1 - br * 2, 0, 1);
  if (lk === 'beef') {
    g.strokeStyle = `rgba(255,236,226,${.45 * raw + .12})`; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { g.lineWidth = Math.max(.5, s * (0.4 + R() * 1.2)); g.beginPath(); let x = (R() - .5) * w, y = (R() - .5) * h; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - .5) * w * .18; y += (R() - .5) * h * .12; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = `rgba(250,235,225,${.65 * raw + .2})`; g.beginPath(); g.ellipse(w * .36, -h * .1, w * .12, h * .42, .2, 0, 7); g.fill();
  } else if (lk === 'chicken') {
    speckle(g, w, h, R, 40, `rgba(255,240,230,${.25 + .2 * raw})`, s * 1.4);
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = s; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((R() - .5) * w, (R() - .5) * h, w * .2 * R(), 0, 2); g.stroke(); }
  } else if (lk === 'salmon') {
    g.strokeStyle = `rgba(255,245,235,${.55})`; g.lineWidth = Math.max(1, s * 1.6);
    for (let i = -6; i < 8; i++) { g.beginPath(); g.moveTo(-w / 2 + i * w / 7, -h / 2); g.quadraticCurveTo(-w / 2 + i * w / 7 + w * .1, 0, -w / 2 + i * w / 7 - w * .02, h / 2); g.stroke(); }
    g.fillStyle = brownCol([150, 156, 160], br, p).map ? rgb(brownCol([140, 148, 152], br, p)) : '#999'; g.fillRect(-w / 2, h / 2 - h * .14, w, h * .2);
  }
  if (br > .25) speckle(g, w, h, R, 60, `rgba(60,30,12,${clamp((br - .25) * .6, 0, .5)})`, s * 1.1);
  if (br > 1.1) speckle(g, w, h, R, 40, `rgba(15,10,8,${clamp((br - 1.1), 0, .8)})`, s * 2.5);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; blobPath(g, w, h, mulberry(p.seed), .07); g.stroke();
}
function drawPaste(g, p, w, h, R, base, br) {
  const c = brownCol(base, br, p);
  blobPath(g, w, h, R, p.shaped ? .05 : .14, 22);
  g.fillStyle = radial(g, w, h, c, .15, -.35); g.fill();
  g.save(); blobPath(g, w, h, mulberry(p.seed), p.shaped ? .05 : .14, 22); g.clip();
  speckle(g, w, h, R, 120, `rgba(255,225,215,${.35 * clamp(1 - br, 0, 1)})`, Math.max(.6, w * .012));
  speckle(g, w, h, R, 70, 'rgba(60,20,20,.25)', Math.max(.6, w * .01));
  if (p.comp.onion) speckle(g, w, h, R, 40, 'rgba(250,245,225,.55)', Math.max(.6, w * .014));
  if (br > .4) speckle(g, w, h, R, 50, `rgba(70,35,15,${clamp(br * .4, 0, .5)})`, Math.max(.8, w * .02));
  g.restore();
}
function drawLiquid(g, p, w, h, R, base, br) {
  const cooked = clamp((Math.max(p.mxB, p.maxCore) - 60) / 25, 0, 1);
  const c = brownCol(base, br * .7, p);
  if (p.stir > .9 && cooked > .3) { // scrambled curds
    for (let i = 0; i < 26; i++) { const x = (R() - .5) * w * .8, y = (R() - .5) * h * .8; const r = Math.max(2, Math.min(w, h) * (.08 + R() * .1)); g.fillStyle = radial(g, r * 2, r * 2, shade(c, (R() - .5) * .2)); g.save(); g.translate(x, y); blobPath(g, r * 2, r * 1.7, R, .25, 9); g.fill(); g.restore(); }
    return;
  }
  const wob = p.look === 'mix' ? .03 : .1;
  blobPath(g, w, h, R, wob, 20);
  g.fillStyle = rgb(c, p.comp.egg ? .92 : .5 + cooked * .5); g.fill();
  g.save(); blobPath(g, w, h, mulberry(p.seed), wob, 20); g.clip();
  if (p.uni < .85) { // streaks of unmixed components
    const keys = Object.keys(p.comp).filter(k => p.comp[k] > p.w * .05);
    for (let i = 0; i < 9; i++) { const k = keys[i % keys.length]; const cc = hx(ING[k].liq || ING[k].col); g.strokeStyle = rgb(cc, (1 - p.uni) * .8); g.lineWidth = w * .05; g.beginPath(); g.arc((R() - .5) * w * .4, (R() - .5) * h * .4, w * (.1 + R() * .3), R() * 6, R() * 6 + 2); g.stroke(); }
  }
  if (p.air > .2) speckle(g, w, h, R, 60 * p.air, 'rgba(255,255,255,.4)', Math.max(.6, w * .01));
  const hl = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); hl.addColorStop(0, 'rgba(255,255,255,.22)'); hl.addColorStop(.5, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(-w / 2, -h / 2, w, h);
  if (br > .3) { g.strokeStyle = `rgba(150,90,40,${clamp(br * .6, 0, .8)})`; g.lineWidth = Math.max(2, w * .05); blobPath(g, w, h, mulberry(p.seed), .1, 20); g.stroke(); }
  g.restore();
}
function drawEgg(g, p, s, w, h, R, base, br) {
  if (p.form === 'egg') {
    const boiled = clamp((p.maxCore - 60) / 25, 0, 1);
    if (p.cut) { // halved boiled egg
      blobPath(g, w, h, R, .03); g.fillStyle = rgb([250, 250, 246]); g.fill();
      const yc = p.maxCore < 64 ? [245, 160, 30] : p.maxCore < 72 ? [246, 180, 50] : [240, 205, 95];
      g.fillStyle = radial(g, w * .5, h * .5, yc, .15, -.1); g.beginPath(); g.ellipse(0, 0, Math.min(w, h) * .27, Math.min(w, h) * .25, 0, 0, 7); g.fill();
      return;
    }
    const c = mixc([241, 229, 207], [236, 226, 210], boiled);
    g.fillStyle = radial(g, w, h, c, .35, -.3); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
    speckle(g, w, h, R, 14, 'rgba(160,120,90,.18)', s * .7);
    return;
  }
  // cracked egg (white + yolk), cooks from bottom
  const set = clamp((p.mxB - 62) / 18, 0, 1) * .6 + clamp((p.maxCore - 60) / 20, 0, 1) * .4;
  const white = [252, 252, 248];
  if (p.stir > .9) { drawLiquid(g, p, w, h, R, [246, 210, 90], br); return; }
  if (br > .25) { g.fillStyle = rgb(brownCol(white, br, p), set); blobPath(g, w * 1.04, h * 1.04, R, .16, 22); g.fill(); }
  blobPath(g, w, h, mulberry(p.seed), .14, 22);
  g.fillStyle = set < .1 ? 'rgba(235,238,225,.38)' : rgb(white, .35 + set * .65); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.stroke();
  const yr = Math.min(w, h) * .2; const yset = clamp((p.maxCore - 64) / 14, 0, 1);
  const yc = mixc([246, 168, 22], [246, 206, 96], yset);
  g.fillStyle = radial(g, yr * 2, yr * 2, yc, .3, -.15); g.beginPath(); g.ellipse(w * .05, -h * .04, yr, yr * .95, 0, 0, 7); g.fill();
  if (yset < .5) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(w * .05 - yr * .35, -h * .04 - yr * .35, yr * .25, yr * .15, -.6, 0, 7); g.fill(); }
  if (p.shell > 0) { g.fillStyle = 'rgba(235,220,200,.95)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo((R() - .5) * w * .5, (R() - .5) * h * .5); g.lineTo((R() - .5) * w * .5, (R() - .5) * h * .5); g.lineTo((R() - .5) * w * .5, (R() - .5) * h * .5); g.fill(); } }
}
function drawOnion(g, p, w, h, R, base, br) {
  const I = ING.onion; const cooked = clamp(p.soft, 0, 1.2);
  let c = brownCol(mixc(base, [236, 214, 160], clamp(cooked * .8, 0, 1)), br, p);
  if (!p.cut) {
    const peeled = p.peel || 0;
    const skin = hx(I.skin);
    g.fillStyle = radial(g, w, h, mixc(skin, c, peeled), .3, -.35); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
    g.strokeStyle = rgb(shade(mixc(skin, c, peeled), -.25), .6); g.lineWidth = 1;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(0, 0, Math.abs(i) * w / 8 + 2, h / 2 * .98, 0, -1.4, 1.4); g.stroke(); }
    if (peeled < .9) { g.fillStyle = 'rgba(120,80,40,.8)'; g.beginPath(); g.ellipse(-w * .47, 0, w * .05, h * .08, 0, 0, 7); g.fill(); }
    return;
  }
  if (p.ringish && Math.min(p.dims[0], p.dims[1]) < 14) {
    g.fillStyle = rgb(c, .9); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
    g.strokeStyle = rgb(shade(c, -.18)); g.lineWidth = Math.max(1, Math.min(w, h) * .04);
    for (let i = 1; i <= 4; i++) { g.beginPath(); g.ellipse(0, 0, w / 2 * i / 4.6, h / 2 * i / 4.6, 0, 0, 7); g.stroke(); }
    return;
  }
  rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .2); g.fillStyle = radial(g, w, h, c, .25, -.2); g.fill();
  g.strokeStyle = rgb(shade(c, -.2), .7); g.lineWidth = Math.max(.6, Math.min(w, h) * .05);
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-w / 2, -h / 2 + i * h / 4); g.quadraticCurveTo(0, -h / 2 + i * h / 4 + h * .05, w / 2, -h / 2 + i * h / 4); g.stroke(); }
}
function drawPotato(g, p, w, h, R, base, br) {
  const c = brownCol(mixc(base, hx(ING.potato.ckCol), clamp(p.soft, 0, 1) * .5), br, p);
  if (!p.cut) {
    blobPath(g, w, h, R, .08); g.fillStyle = radial(g, w, h, c, .22, -.35); g.fill();
    if ((p.peel || 0) < .95) speckle(g, w, h, R, 9, `rgba(90,60,35,${.6 * (1 - (p.peel || 0))})`, Math.min(w, h) * .025);
    return;
  }
  const soft = clamp((p.soft - 1.2) * .3, 0, .35);
  rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * (.18 + soft)); g.fillStyle = radial(g, w, h, c, .28, -.18); g.fill();
  if ((p.peel || 0) < .9 && p.peel != null) { g.strokeStyle = rgb(hx(ING.potato.skin), .8); g.lineWidth = Math.max(1, Math.min(w, h) * .07); rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .18); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-w * .15, -h * .18, w * .2, h * .1, 0, 0, 7); g.fill();
}
function drawCarrot(g, p, w, h, R, base, br) {
  const c = brownCol(base, br, p);
  if (!p.cut) {
    g.beginPath(); g.moveTo(-w / 2, -h * .45); g.quadraticCurveTo(w * .1, -h * .5, w / 2, -h * .05); g.lineTo(w / 2, h * .05); g.quadraticCurveTo(w * .1, h * .5, -w / 2, h * .45); g.closePath();
    const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, rgb(shade(c, .25))); gr.addColorStop(.5, rgb(c)); gr.addColorStop(1, rgb(shade(c, -.35))); g.fillStyle = gr; g.fill();
    g.strokeStyle = rgb(shade(c, -.3), .5); g.lineWidth = 1; for (let i = 0; i < 12; i++) { const x = -w / 2 + R() * w * .9; g.beginPath(); g.moveTo(x, -h * .25); g.lineTo(x + 2, -h * .1); g.stroke(); }
    if ((p.peel || 0) < .5) { g.fillStyle = '#4f7d2c'; g.fillRect(-w / 2 - h * .25, -h * .2, h * .3, h * .4); }
    return;
  }
  if (p.ringish && Math.min(p.dims[0], p.dims[1]) < 14) {
    g.fillStyle = radial(g, w, h, c, .2, -.25); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
    g.fillStyle = rgb(shade(c, .25), .8); g.beginPath(); g.ellipse(0, 0, w * .22, h * .22, 0, 0, 7); g.fill();
    return;
  }
  rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .2); g.fillStyle = radial(g, w, h, c, .25, -.25); g.fill();
}
function drawTomato(g, p, w, h, R, base, br) {
  const c = brownCol(mixc(base, [190, 50, 30], clamp(p.soft * .5, 0, .5)), br, p);
  if (!p.cut) {
    g.fillStyle = radial(g, w, h, c, .35, -.35); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-w * .18, -h * .2, w * .1, h * .06, -.6, 0, 7); g.fill();
    g.fillStyle = '#3f7a2e'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + .3) * w * .08, Math.sin(a + .3) * h * .08, Math.cos(a) * w * .16, Math.sin(a) * h * .16); } g.fill();
    return;
  }
  const soft = p.soft > 1 ? clamp((p.soft - 1) * .5, 0, .5) : 0;
  if (!p.ringish) { rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * (.2 + soft * .4)); g.fillStyle = radial(g, w, h, c, .2, -.25); g.fill(); g.fillStyle = rgb(mixc(c, [240, 130, 90], .4), .8); rrect(g, -w * .3, -h * .3, w * .6, h * .6, Math.min(w, h) * .2); g.fill(); speckle(g, w * .5, h * .5, R, 4, 'rgba(240,220,140,.85)', Math.min(w, h) * .04); return; }
  blobPath(g, w, h, R, .04 + soft * .2); g.fillStyle = rgb(c); g.fill();
  g.fillStyle = rgb(mixc(c, [240, 120, 90], .45)); blobPath(g, w * .78, h * .78, R, .06 + soft); g.fill();
  if (Math.min(w, h) > 8) { speckle(g, w * .6, h * .6, R, 14, 'rgba(240,220,140,.85)', Math.min(w, h) * .025); }
}
function drawCabbage(g, p, w, h, R, base, br) {
  const c = brownCol(base, br, p);
  blobPath(g, w, h, R, .14, 26); g.fillStyle = radial(g, w, h, c, .3, -.25); g.fill();
  g.strokeStyle = rgb(shade(c, .45), .8); g.lineWidth = Math.max(1, Math.min(w, h) * .05);
  g.beginPath(); g.moveTo(-w * .45, h * .3); g.quadraticCurveTo(0, 0, w * .4, -h * .35); g.stroke();
  g.lineWidth = Math.max(.6, Math.min(w, h) * .02);
  for (let i = 0; i < 5; i++) { const t = .15 + i * .17; const x = lerp(-w * .45, w * .4, t), y = lerp(h * .3, -h * .35, t); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * .1, y + h * .15, x + w * .05, y + h * .3); g.stroke(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - w * .1, y - h * .1, x - w * .15, y - h * .25); g.stroke(); }
}
function drawNegi(g, p, w, h, R, base, br) {
  const c = brownCol(base, br, p);
  if (p.ringish && Math.min(p.dims[0], p.dims[1]) < 14) {
    g.fillStyle = rgb(c); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
    g.strokeStyle = rgb(shade(c, -.2)); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, w * .3, h * .3, 0, 0, 7); g.stroke(); return;
  }
  const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, rgb(c)); gr.addColorStop(.62, rgb(c)); gr.addColorStop(1, rgb(brownCol(hx(ING.negi.green), br, p)));
  rrect(g, -w / 2, -h / 2, w, h, h * .45); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w / 2 + 3, -h * .2); g.lineTo(w / 2 - 3, -h * .2); g.stroke();
}
function drawClove(g, p, w, h, R, base, br, lk) {
  const c = brownCol(base, br, p);
  blobPath(g, w, h, R, lk === 'ginger' ? .2 : .06, lk === 'ginger' ? 14 : 18);
  g.fillStyle = radial(g, w, h, c, .3, -.25); g.fill();
  if (lk === 'garlic' && (p.peel || 0) < .9) { g.strokeStyle = 'rgba(200,160,160,.5)'; g.lineWidth = 1; g.stroke(); }
}
function drawPasta(g, p, w, h, R, base, br) {
  const soft = clamp(p.soft, 0, 1.3);
  const c = brownCol(mixc(base, hx(ING.pasta.ckCol), clamp(soft, 0, 1)), br, p);
  g.lineCap = 'round';
  const n = 40; g.lineWidth = Math.max(1, Math.min(w, h) * (soft > .2 ? .07 : .045));
  for (let i = 0; i < n; i++) {
    g.strokeStyle = rgb(shade(c, (R() - .5) * .25));
    g.beginPath();
    if (soft < .2) { const y = (R() - .5) * h * .9; g.moveTo(-w / 2, y); g.lineTo(w / 2, y + (R() - .5) * 2); }
    else { let x = (R() - .5) * w * .7, y = (R() - .5) * h * .7; g.moveTo(x, y); for (let j = 0; j < 5; j++) { const nx = (R() - .5) * w * .8, ny = (R() - .5) * h * .8; g.quadraticCurveTo((x + nx) / 2 + (R() - .5) * w * .3, (y + ny) / 2 + (R() - .5) * h * .3, nx, ny); x = nx; y = ny; } }
    g.stroke();
  }
}
function drawHerb(g, p, w, h, R, base) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = R() * 6.3, x = (R() - .5) * w * .5, y = (R() - .5) * h * .5, lw = Math.min(w, h) * (.3 + R() * .2);
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = radial(g, lw, lw * .6, shade(base, (R() - .5) * .3), .3, -.3);
    g.beginPath(); g.moveTo(-lw / 2, 0); g.quadraticCurveTo(0, -lw * .35, lw / 2, 0); g.quadraticCurveTo(0, lw * .35, -lw / 2, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = .7; g.beginPath(); g.moveTo(-lw / 2, 0); g.lineTo(lw / 2, 0); g.stroke(); g.restore();
  }
}
function drawPile(g, p, s, w, h, R, base, br, lk) {
  const n = Math.min(p.n, lk === 'rice' ? 260 : 120);
  const sd = p.dims.slice().sort((a, b) => a - b); const bw = Math.max(1.4, sd[2] * s), bh = Math.max(1.1, sd[1] * s);
  const disc = p.ringish && ['carrot', 'onion', 'negi', 'tomato'].includes(lk) && sd[1] / sd[2] > .6;
  const isRice = lk === 'rice';
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, rr = Math.sqrt(R()) * .5;
    const x = Math.cos(a) * rr * w, y = Math.sin(a) * rr * h;
    const sv = 1 + (R() - .5) * (p.var || .1) * 2;
    const vb = br * (.6 + R() * .8);
    let c = brownCol(shade(base, (R() - .5) * .15), vb, p);
    g.save(); g.translate(x, y); g.rotate(R() * 6.283);
    if (lk === 'clam') { drawClamBit(g, bw * sv, bh * sv, c, R, p.maxCore > 68); }
    else if (isRice) { g.fillStyle = rgb(c); g.beginPath(); g.ellipse(0, 0, Math.max(1.2, 2.6 * s), Math.max(.8, 1.4 * s), 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-.3 * s, -.4 * s, 1.2 * s, .4 * s, 0, 0, 7); g.fill(); }
    else if (lk === 'pork' || lk === 'beef' || lk === 'chicken' || lk === 'mince' || lk === 'salmon') { g.fillStyle = rgb(c); blobPath(g, bw * sv, bh * sv, R, .2, 8); g.fill(); }
    else if (disc) { g.fillStyle = rgb(c); g.beginPath(); g.ellipse(0, 0, bw * sv / 2, bh * sv / 2, 0, 0, 7); g.fill(); g.strokeStyle = rgb(shade(c, lk === 'carrot' ? .3 : -.18), .8); g.lineWidth = Math.max(.6, bw * .06); g.beginPath(); g.ellipse(0, 0, bw * sv * .25, bh * sv * .25, 0, 0, 7); g.stroke(); }
    else { g.fillStyle = rgb(c); rrect(g, -bw * sv / 2, -bh * sv / 2, bw * sv, bh * sv, Math.min(bw, bh) * .3); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-bw * sv / 2, -bh * sv / 2, bw * sv, bh * sv * .3); }
    g.restore();
  }
}

/* ---------- textures ---------- */
function woodTex(w, h) {
  const k = 'wood' + w + 'x' + h; if (texCache[k]) return texCache[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const R = mulberry(77);
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#c99a62'); gr.addColorStop(1, '#b58450'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(${90 + R() * 40},${55 + R() * 25},${25 + R() * 15},${.08 + R() * .12})`; g.lineWidth = .5 + R() * 2.2; g.beginPath(); let y = R() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x * .01 + i) * 3 + (R() - .5) * 1.5); g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(80,45,20,${R() * .1})`; g.fillRect(R() * w, R() * h, R() * 30, 1); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.lineTo(x + (R() - .5) * 80, y + (R() - .5) * 30); g.stroke(); }
  texCache[k] = c; return c;
}
function stoneTex(w, h, base = [52, 56, 54]) {
  const k = 'stone' + w + 'x' + h + base.join(); if (texCache[k]) return texCache[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const R = mulberry(9);
  g.fillStyle = rgb(base); g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 60; i++) { const v = (R() - .5) * 40; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},.5)`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  texCache[k] = c; return c;
}

/* ---------- station geometry ---------- */
function geo(st) {
  const W = CW, H = CH;
  switch (st) {
    case 'board': { const s = Math.min((W - 14) / 440, (H - 14) / 290); return { cx: W / 2, cy: H / 2, s, ky: 1 }; }
    case 'bowl': { const s = Math.min(W, H) / 2 / 142; return { cx: W / 2, cy: H / 2, s, ky: 1 }; }
    case 'pan': { const s = Math.min((W - 16) / 420, (H - 60) / (270 * .62 + 40)); return { cx: W / 2 + s * 60, cy: H / 2 - 18, s, ky: .62 }; }
    case 'pot': { const s = Math.min((W - 16) / 290, (H - 64) / (230 * .6 + 140)); return { cx: W / 2, cy: H / 2 - s * 60 - 10, s, ky: .6 }; }
    case 'oven': { const s = Math.min((W - 16) / 500, (H - 40) / (330 * .55 + 190)); return { cx: W / 2, cy: H / 2, s, ky: .55 }; }
    case 'plate': { const s = Math.min(W, H) / 2 / 148; return { cx: W / 2, cy: H / 2, s, ky: 1 }; }
  }
}
function toMM(st, px, py) { const G = geo(st); return [(px - G.cx) / G.s, (py - G.cy) / (G.s * G.ky)]; }
function potLY(s) { const Q = K().pot; const liq = Q.boilMode === 'oil' ? Q.oil : Q.pool.w; const level = clamp(liq / 2600, 0, 1); return (140 - 12 - level * (140 - 24)) * s * .35 + 4 * s; }
function pieceAt(st, px, py) {
  let [x, y] = toMM(st, px, py);
  if (st === 'pot') { const G = geo('pot'); x = (px - G.cx) / (G.s * .9); y = (py - G.cy - potLY(G.s)) / (G.s * .9 * G.ky); }
  const L = K()[st].pieces;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i]; const dx = x - p.x, dy = y - p.y;
    const c = Math.cos(-p.rot), s = Math.sin(-p.rot);
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    const pad = Math.max(4, 14 / geo(st).s);
    if (Math.abs(lx) <= p.fw / 2 + pad && Math.abs(ly) <= p.fh / 2 + pad) return p;
  }
  return null;
}
function stationRadius(st) { return st === 'oven' ? 190 : st === 'bowl' ? 98 : st === 'pan' ? 118 : st === 'pot' ? 92 : st === 'plate' ? plateInner(K().plate.type) * .85 : 0; }
function placePiece(st, p) {
  const L = K()[st].pieces;
  if (st === 'board' || st === 'oven' || st === 'sushi') {
    let best = [0, 0], bd = -1e9;
    for (let t = 0; t < 40; t++) {
      const x = (Math.random() - .5) * (420 - p.fw), y = (Math.random() - .5) * (270 - p.fh);
      let d = 1e9; for (const q of L) d = Math.min(d, Math.hypot(q.x - x, q.y - y) - (Math.max(q.fw, q.fh) + Math.max(p.fw, p.fh)) / 2);
      if (d > bd) { bd = d; best = [x, y]; }
    }
    p.x = best[0]; p.y = best[1]; p.rot = 0; return;
  }
  const R = stationRadius(st);
  let best = [0, 0], bd = -1e9;
  for (let t = 0; t < 40; t++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * Math.max(0, R - Math.max(p.fw, p.fh) / 2);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    let d = 1e9; for (const q of L) d = Math.min(d, Math.hypot(q.x - x, q.y - y) - (Math.max(q.fw, q.fh) + Math.max(p.fw, p.fh)) / 2.2);
    if (!L.length) d = -Math.hypot(x, y);
    if (d > bd) { bd = d; best = [x, y]; }
  }
  p.x = best[0]; p.y = best[1];
  if (st !== 'plate') p.rot = (Math.random() - .5) * .6;
}

/* ---------- station renderers ---------- */
function drawBoard(g) {
  const G = geo('board'); const s = G.s; const B = K().board;
  g.drawImage(stoneTex(256, 256, [46, 50, 48]), 0, 0, CW, CH);
  g.save(); g.translate(G.cx, G.cy);
  g.fillStyle = 'rgba(0,0,0,.4)'; rrect(g, -220 * s + 6, -145 * s + 9, 440 * s, 290 * s, 16 * s); g.fill();
  rrect(g, -220 * s, -145 * s, 440 * s, 290 * s, 16 * s); g.save(); g.clip(); g.drawImage(woodTex(660, 440), -220 * s, -145 * s, 440 * s, 290 * s);
  if (B.dirty) { const R = mulberry(5); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(160,40,50,.12)'; g.beginPath(); g.ellipse((R() - .5) * 360 * s, (R() - .5) * 220 * s, 30 * s * R() + 8, 18 * s * R() + 6, R() * 3, 0, 7); g.fill(); } }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1.5; rrect(g, -220 * s, -145 * s, 440 * s, 290 * s, 16 * s); g.stroke();
  // guides
  if (UI.guide && lvl(S.skills.knife) >= 2) {
    for (const p of B.pieces) if (UI.sel.has(p.id) && !p.pile && p.form !== 'liquid') {
      const step = UI.guideStep; g.strokeStyle = 'rgba(255,255,255,.55)'; g.setLineDash([4, 4]); g.lineWidth = 1;
      for (let x = p.x - p.fw / 2 + step; x < p.x + p.fw / 2 - 1; x += step) { g.beginPath(); g.moveTo(x * s, (p.y - p.fh / 2 - 8) * s); g.lineTo(x * s, (p.y + p.fh / 2 + 8) * s); g.stroke(); }
      g.setLineDash([]);
    }
  }
  for (const d of (B.debris || [])) { g.save(); g.translate(d.x * s, d.y * s); drawSpriteTinted(g, d.key, d.w * s, d.w * s * .6, []); g.restore(); }
  drawPiecesTop(g, B.pieces, s, 1, 'best');
  g.restore();
  drawKnifeTrail(g);
}
function drawPiecesTop(g, list, s, ky, view) {
  for (const p of list) {
    g.save(); g.translate(p.x * s, p.y * s * ky); g.scale(1, ky); g.rotate(p.rot);
    if (ky < 1 && !p.pile && !pieceSprite(p)) { // pseudo-thickness side face
      const t = Math.min(thick(p), 40) * s * .55;
      g.save(); g.translate(0, t / ky); const pc = brownCol(pieceCol(p, 'bottom'), p.brB, p); g.fillStyle = rgb(shade(pc, -.35)); blobPath(g, p.fw * s, p.fh * s, mulberry(p.seed), .07); g.fill(); g.restore();
    }
    drawPiece(g, p, s, view, { noShadow: ky < 1 });
    if (UI.sel.has(p.id)) { g.strokeStyle = '#eba43b'; g.lineWidth = 2 / Math.max(.6, ky); g.setLineDash([6, 4]); rrect(g, -p.fw * s / 2 - 5, -p.fh * s / 2 - 5, p.fw * s + 10, p.fh * s + 10, 8); g.stroke(); g.setLineDash([]); }
    g.restore();
  }
}
function drawKnifeTrail(g) {
  const pt = UI.ptr; if (!pt || pt.kind !== 'knife' || pt.path.length < 2) return;
  const a = pt.path[0], b = pt.path[pt.path.length - 1];
  g.save(); g.strokeStyle = 'rgba(230,240,245,.85)'; g.lineWidth = 2.5; g.shadowColor = 'rgba(200,230,255,.9)'; g.shadowBlur = 10;
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore();
  // knife icon
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  g.save(); g.translate(b[0], b[1]); g.rotate(ang);
  const gr = g.createLinearGradient(0, -8, 0, 8); gr.addColorStop(0, '#f4f7f9'); gr.addColorStop(1, '#8b949a');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -12); g.lineTo(-74, 0); g.closePath(); g.fill();
  g.fillStyle = '#2a211b'; rrect(g, -116, -9, 44, 12, 4); g.fill();
  g.restore();
}
function drawBowl(g) {
  const G = geo('bowl'); const s = G.s; const B = K().bowl;
  g.drawImage(stoneTex(256, 256, [58, 60, 58]), 0, 0, CW, CH);
  g.save(); g.translate(G.cx, G.cy);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(6, 10, 136 * s, 136 * s, 0, 0, 7); g.fill();
  let gr = g.createRadialGradient(-30 * s, -40 * s, 10, 0, 0, 136 * s); gr.addColorStop(0, '#f1f4f5'); gr.addColorStop(.6, '#aeb6ba'); gr.addColorStop(.86, '#6f777b'); gr.addColorStop(.93, '#dfe5e7'); gr.addColorStop(1, '#7c8488');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 136 * s, 0, 7); g.fill();
  gr = g.createRadialGradient(25 * s, 30 * s, 5, 0, 0, 112 * s); gr.addColorStop(0, '#c6ccd0'); gr.addColorStop(.7, '#949ca1'); gr.addColorStop(1, '#5d6569');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 112 * s, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; for (let r = 30; r < 110; r += 16) { g.beginPath(); g.arc(0, 0, r * s, 0, 7); g.stroke(); }
  // pool (seasonings before mixing)
  if (B.pool.w > .5) { const c = compCol(B.pool.comp); const r = clamp(Math.sqrt(B.pool.w) * 6, 10, 90); if (!drawLiquidTex(g, poolTexKey(B.pool.comp), 0, 0, r * s, r * s * .9, c, .4)) { g.fillStyle = rgb(c, .65); g.beginPath(); g.ellipse(0, 0, r * s, r * s * .9, 0, 0, 7); g.fill(); } }
  // liquids fill bowl bottom
  for (const p of B.pieces) if (p.form === 'liquid' && p.look === 'mix') { const r = clamp(30 + Math.sqrt(p.w) * 6, 30, 104); p.fw = p.fh = r * 2; p.x = 0; p.y = 0; }
  drawPiecesTop(g, B.pieces, s, 1, 'best');
  if (UI.stirFx > 0) { g.strokeStyle = `rgba(255,255,255,${UI.stirFx * .4})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 60 * s, UI.stirAng, UI.stirAng + 2.2); g.stroke(); }
  g.restore();
}
function flameRing(g, cx, cy, rx, ry, heat, t) {
  if (heat <= 0) return;
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const fl = (6 + heat * 2.4) * (0.75 + .25 * Math.sin(t * 13 + i * 2.1));
    const gr = g.createLinearGradient(x, y, x, y - fl);
    gr.addColorStop(0, 'rgba(70,120,255,.95)'); gr.addColorStop(.6, `rgba(90,170,255,${.4 + heat * .04})`); gr.addColorStop(1, 'rgba(160,220,255,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y - fl / 2, 2.2 + heat * .25, fl / 2, 0, 0, 7); g.fill();
  }
}
function stoveBack(g) {
  const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#1d2023'); gr.addColorStop(1, '#0d0f10'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
  g.fillStyle = 'rgba(255,255,255,.03)'; for (let x = 0; x < CW; x += 6) g.fillRect(x, 0, 1, CH);
}
function drawPan(g, t) {
  const G = geo('pan'); const s = G.s, ky = G.ky; const P = K().pan; const tool = PANS[S.tools.pan] || PANS.nonstick;
  stoveBack(g);
  g.save(); g.translate(G.cx, G.cy + (P.shake > 0 ? -Math.sin(P.shake * 12) * 8 * P.shake : 0));
  // grate & flames
  g.strokeStyle = '#2b2f33'; g.lineWidth = 6 * s; g.beginPath(); g.ellipse(0, 28 * s, 140 * s, 140 * s * ky, 0, 0, 7); g.stroke();
  flameRing(g, 0, 34 * s, 70 * s, 70 * s * ky, P.heat, t);
  // handle
  g.save(); g.rotate(.06); const hg = g.createLinearGradient(0, -12 * s, 0, 12 * s); hg.addColorStop(0, '#3a3633'); hg.addColorStop(1, '#151413');
  g.fillStyle = hg; rrect(g, -310 * s, -12 * s, 190 * s, 24 * s, 10 * s); g.fill(); g.fillStyle = rgb(hx(tool.rim)); g.fillRect(-140 * s, -8 * s, 30 * s, 16 * s); g.restore();
  // body
  g.fillStyle = rgb(shade(hx(tool.rim), -.3)); g.beginPath(); g.ellipse(0, 14 * s, 132 * s, 132 * s * ky, 0, 0, 7); g.fill();
  g.fillStyle = rgb(hx(tool.rim)); g.beginPath(); g.ellipse(0, 0, 132 * s, 132 * s * ky, 0, 0, 7); g.fill();
  const heatGlow = clamp((P.T - 150) / 150, 0, 1);
  const surf = mixc(hx(tool.col), [70, 50, 40], heatGlow * .3);
  const sg = g.createRadialGradient(-30 * s, -30 * s * ky, 10, 0, 0, 122 * s); sg.addColorStop(0, rgb(shade(surf, .12))); sg.addColorStop(1, rgb(shade(surf, -.25)));
  g.fillStyle = sg; g.beginPath(); g.ellipse(0, 0, 122 * s, 122 * s * ky, 0, 0, 7); g.fill();
  // oil sheen
  const oil = panOil(P);
  if (oil > .3) { g.fillStyle = `rgba(230,200,110,${clamp(oil / 25, .08, .3)})`; g.beginPath(); g.ellipse(-10 * s, 0, clamp(40 + oil * 4, 40, 118) * s, clamp(40 + oil * 4, 40, 118) * s * ky, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(-40 * s, -30 * s * ky, 30 * s, 8 * s, -.3, 0, 7); g.fill(); }
  // sauce pool
  if (P.pool.w > .5) { const c = compCol(P.pool.comp); const r = clamp(Math.sqrt(P.pool.w) * 9, 14, 118); g.fillStyle = rgb(c, clamp(.35 + (1 - P.pool.water / Math.max(1, P.pool.w)) * .5, .35, .85)); g.beginPath(); g.ellipse(0, 0, r * s, r * s * ky, 0, 0, 7); g.fill(); if (P.T > 99 && P.pool.water > 1) speckle(g, r * 2 * s, r * 2 * s * ky, mulberry((t * 20) | 0), 20, 'rgba(255,255,255,.5)', 2); }
  drawPiecesTop(g, [...P.pieces].sort((a, b) => a.y - b.y), s, ky, 'top');
  if (P.lid) { g.fillStyle = 'rgba(200,220,230,.18)'; g.beginPath(); g.ellipse(0, -10 * s, 128 * s, 128 * s * ky, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(220,235,240,.6)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(0, -40 * s, 14 * s, 8 * s, 0, 0, 7); g.fill(); }
  g.restore();
  // particles: steam / sizzle / smoke
  for (const p of P.pieces) {
    const hot = P.T > 120 && p.moist > .5; const steam = p.core > 70 || (P.T > 100 && p.moist > .4);
    if (steam && Math.random() < .25) addParticle('steam', G.cx + p.x * s + (Math.random() - .5) * p.fw * s * .6, G.cy + p.y * s * ky - 10, s);
    if (hot && oil > 1 && Math.random() < .3) addParticle('spit', G.cx + p.x * s + (Math.random() - .5) * p.fw * s, G.cy + p.y * s * ky, s);
    if (Math.max(p.brB, p.brT) > 1.1 && Math.random() < .3) addParticle('smoke', G.cx + p.x * s, G.cy + p.y * s * ky - 10, s);
  }
  if (P.T > 235 && oil > 0 && Math.random() < .4) addParticle('smoke', G.cx + (Math.random() - .5) * 150 * s, G.cy, s);
}
function drawPot(g, t) {
  const G = geo('pot'); const s = G.s, ky = G.ky; const Q = K().pot;
  stoveBack(g);
  g.save(); g.translate(G.cx, G.cy);
  const R = 115, Hh = 140;
  flameRing(g, 0, Hh * s + 10 * s, 70 * s, 70 * s * ky, Q.heat, t);
  // body
  const bg = g.createLinearGradient(-R * s, 0, R * s, 0); bg.addColorStop(0, '#5c6266'); bg.addColorStop(.25, '#c7cdd0'); bg.addColorStop(.5, '#8d9498'); bg.addColorStop(.8, '#d9dee0'); bg.addColorStop(1, '#565c60');
  g.fillStyle = bg; g.beginPath(); g.moveTo(-R * s, 0); g.lineTo(-R * s, Hh * s); g.ellipse(0, Hh * s, R * s, R * s * ky, 0, Math.PI, 0, true); g.lineTo(R * s, 0); g.closePath(); g.fill();
  // handles
  g.fillStyle = '#25282a'; rrect(g, -R * s - 34 * s, 12 * s, 36 * s, 14 * s, 6 * s); g.fill(); rrect(g, R * s - 2 * s, 12 * s, 36 * s, 14 * s, 6 * s); g.fill();
  // rim & inside
  g.fillStyle = '#e5e9eb'; g.beginPath(); g.ellipse(0, 0, R * s, R * s * ky, 0, 0, 7); g.fill();
  g.fillStyle = '#3d4346'; g.beginPath(); g.ellipse(0, 0, (R - 5) * s, (R - 5) * s * ky, 0, 0, 7); g.fill();
  const water = Q.pool.water, liq = Q.boilMode === 'oil' ? Q.oil : Q.pool.w;
  g.save(); g.beginPath(); g.ellipse(0, 0, (R - 5) * s, (R - 5) * s * ky, 0, 0, 7); g.clip();
  const ly = potLY(s);
  g.fillStyle = '#2b3033'; g.beginPath(); g.ellipse(0, (Hh * .35) * s, (R - 8) * s, (R - 8) * s * ky, 0, 0, 7); g.fill();
  if (liq > 5) {
    let c = Q.boilMode === 'oil' ? [214, 172, 72] : compCol(Q.pool.comp);
    const a = Q.boilMode === 'oil' ? .75 : clamp(.25 + (1 - water / Math.max(1, Q.pool.w)) * 3, .25, .92);
    g.fillStyle = rgb(c, a); g.beginPath(); g.ellipse(0, ly, (R - 6) * s, (R - 6) * s * ky, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(-30 * s, ly - 20 * s * ky, 50 * s, 10 * s, -.2, 0, 7); g.fill();
  }
  g.translate(0, ly);
  drawPiecesTop(g, [...Q.pieces].sort((a, b) => a.y - b.y), s * .9, ky, 'best');
  // bubbles
  if (liq > 5) {
    const boil = Q.boilMode === 'oil' ? Q.pieces.reduce((a, p) => a + (p.moist > .3 && Q.T > 120 ? p.w : 0), 0) / 60 : clamp((Q.T - 80) / 20, 0, 1) * (Q.heat / 10) * 3;
    const n = Math.round(clamp(boil, 0, 4) * 22);
    const Rr = mulberry(((t * 6) | 0) + 3);
    for (let i = 0; i < n; i++) { const a = Rr() * 6.283, rr = Math.sqrt(Rr()) * (R - 14); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.arc(Math.cos(a) * rr * s, Math.sin(a) * rr * s * ky, (1 + Rr() * 3) * s, 0, 7); g.stroke(); }
  }
  g.restore();
  if (Q.lid) { const lg = g.createRadialGradient(-30 * s, -40 * s, 10, 0, -10 * s, R * s); lg.addColorStop(0, '#f2f5f6'); lg.addColorStop(1, '#8c9498'); g.fillStyle = lg; g.beginPath(); g.ellipse(0, -8 * s, (R + 3) * s, (R + 3) * s * ky, 0, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(0, -18 * s, 16 * s, 9 * s, 0, 0, 7); g.fill(); }
  g.restore();
  if ((Q.T > 85 && liq > 5) || (Q.boilMode === 'oil' && Q.pieces.length && Q.T > 120)) for (let i = 0; i < 2; i++) if (Math.random() < .5) addParticle('steam', G.cx + (Math.random() - .5) * 160 * s, G.cy - 10, s);
  if (Q.boilMode === 'oil' && Q.T > 240 && Math.random() < .4) addParticle('smoke', G.cx + (Math.random() - .5) * 150 * s, G.cy, s);
}
function drawPlateScene(g, L, G, opt = {}) {
  const s = G.s, ky = G.ky || 1;
  g.save(); g.translate(G.cx, G.cy); g.scale(1, ky);
  const type = L.type; const outer = type === 'deep' ? 128 : type === 'bowl' ? 72 : 140; const inner = plateInner(type);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(5, 9, outer * s, 0, 7); g.fill();
  if (type === 'bowl') { // rice bowl (chawan) – deep, dark glaze
    let gr = g.createRadialGradient(-20 * s, -20 * s, 5, 0, 0, outer * s); gr.addColorStop(0, '#5a4a3e'); gr.addColorStop(.85, '#2c241f'); gr.addColorStop(1, '#4a3d33'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, outer * s, 0, 7); g.fill();
    gr = g.createRadialGradient(10 * s, 15 * s, 5, 0, 0, inner * s); gr.addColorStop(0, '#efe8dc'); gr.addColorStop(1, '#bcb3a5'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, inner * s, 0, 7); g.fill();
  } else {
    let gr = g.createRadialGradient(-40 * s, -50 * s, 10, 0, 0, outer * s); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.75, '#e7e8e4'); gr.addColorStop(.92, '#f7f7f4'); gr.addColorStop(1, '#bdbfba'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, outer * s, 0, 7); g.fill();
    gr = g.createRadialGradient(15 * s, 20 * s, 5, 0, 0, inner * s); gr.addColorStop(0, '#fbfbf9'); gr.addColorStop(.85, type === 'deep' ? '#d4d6d1' : '#f1f1ee'); gr.addColorStop(1, '#d9dad6'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, inner * s, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, inner * s, 0, 7); g.stroke();
  }
  // pool (soup / sauce puddle)
  if (L.pool.w > 1) {
    const c = compCol(L.pool.comp); const thickish = (L.pool.w - L.pool.water) / L.pool.w;
    const r = Math.min(inner * .96, Math.sqrt(L.pool.w * 1000 / (type === 'flat' ? 6 : 14) / Math.PI));
    const [px, py] = type === 'flat' ? L.poolPos : [0, 0];
    if (!drawLiquidTex(g, poolTexKey(L.pool.comp), px * s, py * s, r * s, r * s * .96, c, .45)) { g.fillStyle = rgb(c, clamp(.35 + thickish * 3, .35, .95)); g.beginPath(); g.ellipse(px * s, py * s, r * s, r * s * .96, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse((px - r * .3) * s, (py - r * .35) * s, r * .35 * s, r * .1 * s, -.3, 0, 7); g.fill();
    if (L.pool.comp.oil || L.pool.comp.oliveoil || L.pool.comp.butter) speckle(g, r * 1.6 * s, r * 1.6 * s, mulberry(3), 18, 'rgba(255,220,120,.35)', 2.5 * s);
  }
  // sauces
  for (const sc of L.sauces) { g.strokeStyle = rgb(sc.c, .92); g.lineWidth = sc.w * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); sc.pts.forEach((q, i) => i ? g.lineTo(q[0] * s, q[1] * s) : g.moveTo(q[0] * s, q[1] * s)); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = sc.w * s * .25; g.stroke(); }
  if (opt.guide) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.setLineDash([3, 5]); g.beginPath(); g.arc(0, 0, inner * .55 * s, 0, 7); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.moveTo(0, -6); g.lineTo(0, 6); g.stroke(); }
  g.restore();
  g.save(); g.translate(G.cx, G.cy);
  drawPiecesTop(g, L.pieces, s, ky, 'best');
  // specks (pepper etc)
  g.scale(1, ky);
  for (const sp of L.specks) { g.fillStyle = sp.c; g.beginPath(); g.arc(sp.x * s, sp.y * s, Math.max(.7, sp.r * s), 0, 7); g.fill(); }
  g.restore();
  if (opt.steam && dishTemp(L) > 55) for (let i = 0; i < 2; i++) if (Math.random() < .4) addParticle('steam', G.cx + (Math.random() - .5) * 120 * s, G.cy - 20, s);
}
function dishTemp(L) { let a = 0, w = 0; for (const p of L.pieces) { a += p.core * p.w; w += p.w; } if (L.pool.w > 1) { a += L.pool.T * L.pool.w; w += L.pool.w; } return w ? a / w : 22; }
function drawPlate(g) {
  const tb = woodTex(512, 512);
  g.drawImage(tb, 0, 0, CW, CH); g.fillStyle = 'rgba(30,20,10,.35)'; g.fillRect(0, 0, CW, CH);
  drawPlateScene(g, K().plate, geo('plate'), { guide: lvl(S.skills.plate) >= 2 && UI.plateGuide, steam: true });
}

/* ---------- particles ---------- */
function addParticle(type, x, y, s) {
  if (particles.length > 220) return;
  if (type === 'steam') particles.push({ type, x, y, vx: (Math.random() - .5) * 8, vy: -20 - Math.random() * 20, life: 1.6 + Math.random(), age: 0, r: 8 + Math.random() * 14 });
  else if (type === 'smoke') particles.push({ type, x, y, vx: (Math.random() - .5) * 10, vy: -26 - Math.random() * 20, life: 2.4, age: 0, r: 10 + Math.random() * 16 });
  else if (type === 'spit') particles.push({ type, x, y, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 120, life: .45, age: 0, r: 1.2 + Math.random() * 1.2 });
  else if (type === 'chip') particles.push({ type, x, y, vx: (Math.random() - .5) * 140, vy: -40 - Math.random() * 80, life: .5, age: 0, r: 2, c: s });
}
function drawParticles(g, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i]; q.age += dt; if (q.age > q.life) { particles.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; if (q.type === 'spit' || q.type === 'chip') q.vy += 400 * dt;
    const a = 1 - q.age / q.life;
    if (q.type === 'steam') { const r = q.r * (1 + q.age * 1.4); const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, `rgba(240,245,250,${a * a * .12})`); gr.addColorStop(1, 'rgba(240,245,250,0)'); g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); }
    else if (q.type === 'smoke') { const r = q.r * (1 + q.age * .9); const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, `rgba(80,80,85,${a * .3})`); gr.addColorStop(1, 'rgba(80,80,85,0)'); g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); }
    else if (q.type === 'spit') { g.fillStyle = `rgba(255,236,170,${a})`; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); }
    else if (q.type === 'chip') { g.fillStyle = q.c || 'rgba(200,150,90,.9)'; g.fillRect(q.x, q.y, 3, 2); }
  }
}

/* ---------- title hero canvas: a sizzling steak ---------- */
function drawHero(c, t) {
  const g = c.getContext('2d'); const W = c.width, H = c.height;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1d2124'); gr.addColorStop(1, '#0b0c0d'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const s = W / 520;
  g.save(); g.translate(W * .55, H * .42);
  flameRing(g, 0, 26 * s, 70 * s, 40 * s, 7, t);
  g.fillStyle = '#4b5056'; g.beginPath(); g.ellipse(0, 10 * s, 150 * s, 82 * s, 0, 0, 7); g.fill();
  g.fillStyle = '#2e3236'; g.beginPath(); g.ellipse(0, 0, 150 * s, 82 * s, 0, 0, 7); g.fill();
  g.fillStyle = '#1f2225'; g.beginPath(); g.ellipse(0, 0, 138 * s, 75 * s, 0, 0, 7); g.fill();
  g.save(); g.rotate(.05); const hg = g.createLinearGradient(0, -10, 0, 10); hg.addColorStop(0, '#3a3633'); hg.addColorStop(1, '#151413'); g.fillStyle = hg; rrect(g, -350 * s, -12 * s, 210 * s, 24 * s, 10 * s); g.fill(); g.restore();
  const hp = HERO_PIECE; hp.brT = .1 + .25 * (Math.sin(t * .5) + 1); hp.brB = .8;
  g.save(); g.scale(1, .58); g.translate(0, 18 * s); g.fillStyle = rgb([110, 50, 30]); blobPath(g, hp.fw * s * 1.6, hp.fh * s * 1.6, mulberry(hp.seed), .07); g.fill(); g.restore();
  g.save(); g.scale(1, .58); drawPiece(g, hp, s * 1.6, 'top', { noShadow: 1 }); g.restore();
  g.restore();
  drawDishParade(g, W, H, t);
  for (let i = 0; i < 2; i++) if (Math.random() < .5) heroParts.push({ x: W * .55 + (Math.random() - .5) * 140 * s, y: H * .5, vx: (Math.random() - .5) * 8, vy: -24 - Math.random() * 18, age: 0, life: 2, r: 10 + Math.random() * 16 });
  for (let i = heroParts.length - 1; i >= 0; i--) { const q = heroParts[i]; q.age += 1 / 60; if (q.age > q.life) { heroParts.splice(i, 1); continue; } q.x += q.vx / 60; q.y += q.vy / 60; g.fillStyle = `rgba(240,245,250,${(1 - q.age / q.life) * .14})`; g.beginPath(); g.arc(q.x, q.y, q.r * (1 + q.age), 0, 7); g.fill(); }
}
const heroParts = [];
const HERO_PIECE = { id: 0, ing: 'beef', seed: 1234, w: 220, comp: { beef: 220 }, ext: V0(), n: 1, form: 'solid', dims: [140, 92, 22], ax: 0, ay: 1, fw: 140, fh: 92, rot: 0, core: 40, mxB: 200, mxT: 60, maxCore: 50, brB: .8, brT: .2, soft: 0, peel: null, hist: {}, coat: 0, glaze: 0, crisp: 0 };
