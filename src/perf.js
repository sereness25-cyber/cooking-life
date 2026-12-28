/* =========================================================
   COOKING LIFE — 動きを軽くする
   ・コンロの火（flameRing）：毎フレーム28個のグラデーションを作っていたのが重かったので、
     火の形を一度だけ絵にしておき、それを伸び縮みさせて描く（見た目は同じ）
   ========================================================= */
const FLAME_SPR = {};
function flameSprite(heat) {
  const k = Math.round(heat * 4) / 4; if (FLAME_SPR[k]) return FLAME_SPR[k];
  const W = 24, H = 96, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, H, 0, 0);
  gr.addColorStop(0, 'rgba(70,120,255,.95)'); gr.addColorStop(.6, `rgba(90,170,255,${.4 + k * .04})`); gr.addColorStop(1, 'rgba(160,220,255,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 7); g.fill();
  return FLAME_SPR[k] = c;
}
flameRing = function (g, cx, cy, rx, ry, heat, t) {
  if (heat <= 0) return;
  const n = 28, spr = flameSprite(heat), hw = 2.2 + heat * .25;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const fl = (6 + heat * 2.4) * (0.75 + .25 * Math.sin(t * 13 + i * 2.1));
    g.drawImage(spr, x - hw, y - fl, hw * 2, fl);
  }
};

/* ・影つきの絵（フライパン・鍋・オーブンなど）：影のぼかしを毎フレーム計算すると重いので、
     影ごと一度だけ絵にしておき、それを置くだけにする（大きさ・影が同じ間は使い回す） */
(() => {
  const P = CanvasRenderingContext2D.prototype, _di = P.drawImage, cache = new WeakMap();
  const noShadow = c => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c) || c === 'rgba(0, 0, 0, 0)';
  P.drawImage = function (img, a1, a2, a3, a4) {
    const n = arguments.length;
    if (!(this.shadowBlur > 0) || (n !== 3 && n !== 5) || !(img instanceof HTMLImageElement) || noShadow(this.shadowColor) || !img.naturalWidth) return _di.apply(this, arguments);
    const m = this.getTransform(); if (Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6 || m.a <= 0 || m.d <= 0) return _di.apply(this, arguments);
    const w = n === 5 ? a3 : img.naturalWidth, h = n === 5 ? a4 : img.naturalHeight;
    const dw = Math.round(w * m.a), dh = Math.round(h * m.d); if (dw < 2 || dh < 2 || dw * dh > 4e6) return _di.apply(this, arguments);
    const bl = this.shadowBlur, ox = this.shadowOffsetX, oy = this.shadowOffsetY, col = this.shadowColor;
    const key = `${dw}x${dh}|${bl}|${ox}|${oy}|${col}`;
    let map = cache.get(img); if (!map) cache.set(img, map = new Map());
    let e = map.get(key);
    if (!e) {
      const pad = Math.ceil(bl * 1.5 + Math.max(Math.abs(ox), Math.abs(oy))) + 2;
      const c = document.createElement('canvas'); c.width = dw + pad * 2; c.height = dh + pad * 2; const g = c.getContext('2d');
      g.shadowColor = col; g.shadowBlur = bl; g.shadowOffsetX = ox; g.shadowOffsetY = oy; _di.call(g, img, pad, pad, dw, dh);
      e = { c, pad }; if (map.size > 6) map.delete(map.keys().next().value); map.set(key, e);
    }
    const x = n === 5 ? a1 : a1, y = a2;
    const px = m.a * x + m.e, py = m.d * y + m.f;
    this.save(); this.setTransform(1, 0, 0, 1, 0, 0); this.shadowColor = 'transparent'; this.shadowBlur = 0;
    _di.call(this, e.c, px - e.pad, py - e.pad);
    this.restore();
  };
})();

/* ・台の背景（木の板・まわりの暗さ・小物）：毎フレーム描き直さず、大きさが同じ間は1枚の絵を使い回す */
(() => {
  const _tb = tableBg; let cv = null, ck = '';
  tableBg = function (g, decor) {
    const m = g.getTransform(); const d = typeof DPR === 'number' ? DPR : 1;
    if (Math.abs(m.a - d) > 1e-6 || Math.abs(m.d - d) > 1e-6 || m.b || m.c || m.e || m.f) return _tb.apply(this, arguments);
    const ready = kOK('k_wood') && (decor || []).every(x => kOK(x[0]));
    const key = `${CW}x${CH}@${d}|${JSON.stringify(decor || [])}|${ready}`;
    if (!cv || ck !== key) {
      cv = cv || document.createElement('canvas'); cv.width = Math.round(CW * d); cv.height = Math.round(CH * d);
      const c2 = cv.getContext('2d'); c2.setTransform(d, 0, 0, d, 0, 0); _tb.call(this, c2, decor); ck = ready ? key : '';
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0); g.restore();
  };
})();

/* ・食材の絵（drawSpriteTinted）：色づけ（焼き色など）と影を毎フレーム作り直していたので、
     できあがった絵を覚えておき、色・大きさ・向きが変わったときだけ作り直す */
const SPR_TC = new Map(); let _tmpP = null;
drawSpriteTinted = function (g, key, w, h, tints, fitMul = 1.08, opt = {}) {
  let c = sprCanvas(key); if (!c) return false; let rot90 = false;
  if (opt.straight) { const st = sprStraight(key); if (st) { c = st; if (h > w && !opt.src) { rot90 = true; const t0 = w; w = h; h = t0; } } else opt.straight = false; }
  const bx = opt.straight ? [0, 0, c.width, c.height] : opt.half != null ? [0, 0, c.width, c.height] : (sprBox(key) || [0, 0, c.width, c.height]);
  let [sx, sy, sw, sh] = bx;
  if (opt.src) { sx = bx[0] + bx[2] * opt.src[0]; sy = bx[1] + bx[3] * opt.src[1]; sw = Math.max(1, bx[2] * (opt.src[2] - opt.src[0])); sh = Math.max(1, bx[3] * (opt.src[3] - opt.src[1])); }
  if (opt.half != null) { sw = c.width / 2; sx = opt.half ? c.width / 2 : 0; }
  let dw, dh;
  if (opt.straight) { const arF = c.width / c.height;
    if (opt.src) { const fx = Math.max(.02, opt.src[2] - opt.src[0]), fy = opt.src[3] - opt.src[1]; dw = w; dh = (w / fx) / arF * fy; }
    else { dw = w * fitMul; dh = dw / arF; } }
  else if (opt.src || opt.stretch) { dw = w; dh = h; }
  else { const ar = sw / sh; dw = w * fitMul; dh = dw / ar; if (dh > h * fitMul) { dh = h * fitMul; dw = dh * ar; }
    if (opt.long && !opt.straight) { const L = Math.max(w, h) * fitMul * .88; const m = Math.max(dw, dh); if (m < L) { const k = L / m; dw *= k; dh *= k; } } }
  // ここから：覚えておいた絵を使う
  const m = g.getTransform(); const kq = Math.max(.5, Math.round(Math.hypot(m.a, m.b) * 10) / 10);
  const ang = Math.atan2(m.b, m.a) + (rot90 ? Math.PI / 2 : 0); const aq = Math.round(ang / (Math.PI / 12));
  const bl = Math.min(10, 3 + dw * .03), oy = Math.min(5, 1 + dw * .015);
  const tw = Math.max(2, Math.ceil(dw * kq)), th = Math.max(2, Math.ceil(dh * kq));
  const ck = `${key}|${opt.straight ? 1 : 0}|${sx | 0},${sy | 0},${sw | 0},${sh | 0}|${tw}x${th}|${opt.flip ? 1 : 0}|${opt.over ? opt.over + Math.round(opt.overA * 20) : ''}|${tints.filter(t => t[1] > .01).map(t => t[0].map(v => Math.round(v / 4)).join(',') + ':' + Math.round(t[1] * 40) + (t[2] || '')).join(';')}|${kq}|${aq}`;
  let e = SPR_TC.get(ck);
  if (e) { SPR_TC.delete(ck); SPR_TC.set(ck, e); }
  else {
    _tmpP = _tmpP || document.createElement('canvas'); if (_tmpP.width < tw || _tmpP.height < th) { _tmpP.width = Math.max(_tmpP.width, tw); _tmpP.height = Math.max(_tmpP.height, th); }
    const t = _tmpP.getContext('2d'); t.clearRect(0, 0, _tmpP.width, _tmpP.height); t.globalCompositeOperation = 'source-over';
    t.save(); if (opt.flip) { t.translate(tw, 0); t.scale(-1, 1); } t.drawImage(c, sx, sy, sw, sh, 0, 0, tw, th); t.restore();
    if (opt.over) { const o = sprCanvas(opt.over); if (o) { t.globalAlpha = opt.overA; t.globalCompositeOperation = 'source-atop'; { const ob = sprBox(opt.over) || [0, 0, o.width, o.height]; t.drawImage(o, ob[0], ob[1], ob[2], ob[3], 0, 0, tw, th); } t.globalAlpha = 1; } }
    for (const [col, a, mode] of tints) { if (a <= .01) continue; t.globalCompositeOperation = mode || 'source-atop'; t.fillStyle = rgb(col, a); t.fillRect(0, 0, tw, th); }
    if (tints.some(x => x[2] && x[1] > .01)) { t.globalCompositeOperation = 'destination-in'; t.save(); if (opt.flip) { t.translate(tw, 0); t.scale(-1, 1); } t.drawImage(c, sx, sy, sw, sh, 0, 0, tw, th); t.restore(); }
    t.globalCompositeOperation = 'source-over';
    // 影ごと1枚に（影はいつも画面の下向き。回っている分だけ逆に回しておく）
    const a2 = aq * Math.PI / 12, pad = Math.ceil(bl * 1.5 + oy) + 2;
    const cv = document.createElement('canvas'); cv.width = tw + pad * 2; cv.height = th + pad * 2; const x = cv.getContext('2d');
    x.shadowColor = 'rgba(0,0,0,.38)'; x.shadowBlur = bl; x.shadowOffsetX = oy * Math.sin(a2); x.shadowOffsetY = oy * Math.cos(a2);
    x.drawImage(_tmpP, 0, 0, tw, th, pad, pad, tw, th);
    e = { cv, pad }; SPR_TC.set(ck, e); if (SPR_TC.size > 90) SPR_TC.delete(SPR_TC.keys().next().value);
  }
  g.save(); g.shadowColor = 'transparent'; g.shadowBlur = 0;
  if (rot90) g.rotate(Math.PI / 2);
  const s = (dw / (tw / kq)); // 端数を合わせる
  g.drawImage(e.cv, -dw / 2 - e.pad / kq * s, -dh / 2 - e.pad / kq * (dh / (th / kq)), e.cv.width / kq * s, e.cv.height / kq * (dh / (th / kq)));
  g.restore();
  return true;
};
