/* =========================================================
   COOKING LIFE — 農場をユーザーの絵で
   ・育った区画はユーザーの絵（fv_作物、sprites_extra.js）
   ・育つまでは芽（だんだん大きくなる）
   ・区画のカードに作物の絵・旬・水やり／肥料のアイコン
   ・植えるものを絵で選ぶ
   作物を増やした（数値は仮）：白菜・なす・きゅうり・ピーマン・唐辛子・かぼちゃ・レタス・ほうれん草・大根・ブロッコリー
   ========================================================= */
Object.assign(CROPS, {
  hakusai: { days: 7, seasons: ['秋', '冬'], seed: 250, yield: [1000, 2000] },
  nasu: { days: 6, seasons: ['夏', '秋'], seed: 250, yield: [4, 8] },
  kyuri: { days: 5, seasons: ['夏'], seed: 200, yield: [4, 8] },
  piman: { days: 6, seasons: ['夏', '秋'], seed: 200, yield: [5, 10] },
  chili: { days: 6, seasons: ['夏', '秋'], seed: 250, yield: [20, 40] },
  kabocha: { days: 8, seasons: ['夏', '秋'], seed: 300, yield: [800, 1600] },
  lettuce: { days: 5, seasons: ['春', '秋'], seed: 250, yield: [2, 4] },
  spinach: { days: 4, seasons: ['秋', '冬', '春'], seed: 200, yield: [200, 400] },
  daikon: { days: 7, seasons: ['秋', '冬'], seed: 250, yield: [1000, 2000] },
  broccoli: { days: 7, seasons: ['秋', '冬'], seed: 300, yield: [2, 4] },
  edamame: { days: 6, seasons: ['夏'], seed: 250, yield: [200, 400] },
  satsumaimo: { days: 8, seasons: ['夏', '秋'], seed: 250, yield: [3, 6] },
  toumorokoshi: { days: 7, seasons: ['夏'], seed: 250, yield: [2, 4] }
});
const FARM_TILE = {}; for (const id of ['negi', 'hakusai', 'nasu', 'kyuri', 'piman', 'chili', 'kabocha', 'shiitake', 'tomato', 'carrot', 'potato', 'onion', 'cabbage', 'lettuce', 'spinach', 'daikon', 'broccoli', 'edamame', 'satsumaimo', 'toumorokoshi', 'basil', 'strawberry']) FARM_TILE[id] = 'fv_' + id;
// 枝豆・さつまいも・とうもろこしの食材の絵（畑の絵から切りぬいたもの）
Object.assign(ING_SPR, { edamame: 'fi_edamame', satsumaimo: 'fi_satsumaimo', toumorokoshi: 'fi_toumorokoshi' });
for (const k of ['fi_edamame', 'fi_satsumaimo', 'fi_toumorokoshi']) if (!SPRITE_MAP[k]) SPRITE_MAP[k] = [0, 0, 1, 1];
for (const k of [...Object.values(FARM_TILE), 'fv_empty']) if (!SPRITE_MAP[k]) SPRITE_MAP[k] = [0, 0, 1, 1];
const _sprCanvasF2 = sprCanvas;
sprCanvas = function (key) { if (/^f[vi]_/.test(key) && !SPR.extra[key]) return null; return _sprCanvasF2.apply(this, arguments); };
function farmTileURL(id) { const k = FARM_TILE[id]; return k && SPR.extra[k] ? sprURL(k) : null; }
function farmIconURL(id) { const k = ING_SPR[id]; return k && sprURL(k) ? sprURL(k) : null; }

/* ---------- 畑の絵 ---------- */
function drawSprout(g, cx, cy, s) {
  g.save(); g.translate(cx, cy);
  g.strokeStyle = '#4e8f2c'; g.lineWidth = Math.max(1.5, s * .09); g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-s * .04, -s * .3, 0, -s * .55); g.stroke();
  const leaf = (dir) => { g.save(); g.translate(0, -s * .52); g.rotate(dir * -.35); const lg = g.createLinearGradient(0, -s * .2, dir * s * .5, 0); lg.addColorStop(0, '#a8e05a'); lg.addColorStop(1, '#5fae34'); g.fillStyle = lg;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(dir * s * .12, -s * .26, dir * s * .5, -s * .24, dir * s * .52, -s * .02); g.bezierCurveTo(dir * s * .36, s * .08, dir * s * .1, s * .06, 0, 0); g.fill();
    g.strokeStyle = 'rgba(40,90,20,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(dir * s * .25, -s * .1, dir * s * .46, -s * .04); g.stroke(); g.restore(); };
  leaf(-1); leaf(1);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, 2, s * .16, s * .05, 0, 0, 7); g.fill();
  g.restore();
}
drawFarm = function () {
  const c = $('#farmCv'); if (!c) return; const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1);
  c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); const W = r.width, H = r.height;
  const F = farmState(); const cols = Math.min(4, F.plots.length), rows = Math.ceil(F.plots.length / 4);
  const gg = g.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, '#7fae3e'); gg.addColorStop(1, '#5b8a2c'); g.fillStyle = gg; g.fillRect(0, 0, W, H);
  const R0 = mulberry(4); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${90 + R0() * 50},${130 + R0() * 50},50,.45)`; g.fillRect(R0() * W, R0() * H, 1, 3); }
  const cw = W / cols, ch = H / rows;
  F.plots.forEach((p, i) => {
    const x = (i % 4) * cw, y = Math.floor(i / 4) * ch; const pad = Math.max(5, cw * .06); const pw = cw - pad * 2, ph = ch - pad * 2;
    const wet = p.crop && (p.watered === S.day || S.weather === '雨');
    const C = p.crop && CROPS[p.crop]; const gr = C ? clamp(p.grow / C.days, 0, 1) : 0;
    const tile = p.crop && FARM_TILE[p.crop] && sprCanvas(FARM_TILE[p.crop]);
    if (tile && gr >= .5) {   // 半分より育ったら、ユーザーの絵
      const s = Math.min(pw / tile.width, ph / tile.height) * 1.08; const tw = tile.width * s, th = tile.height * s;
      if (gr >= 1) { g.save(); g.shadowColor = 'rgba(255,220,120,.95)'; g.shadowBlur = 14; g.drawImage(tile, x + cw / 2 - tw / 2, y + ch / 2 - th / 2, tw, th); g.restore(); }
      else g.drawImage(tile, x + cw / 2 - tw / 2, y + ch / 2 - th / 2, tw, th);
      if (wet) { g.fillStyle = 'rgba(40,80,140,.12)'; rrect(g, x + pad, y + pad, pw, ph, 8); g.fill(); }
      if (gr >= 1) { const t = '収穫OK'; g.font = `800 ${Math.max(10, cw * .11)}px sans-serif`; const tw2 = g.measureText(t).width + 12, bh = Math.max(16, cw * .15);
        g.fillStyle = '#f2b552'; rrect(g, x + cw / 2 - tw2 / 2, y + pad + 2, tw2, bh, bh / 2); g.fill(); g.fillStyle = '#2a1a0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + cw / 2, y + pad + 2 + bh / 2); }
    } else {
      const et = sprCanvas('fv_empty');
      if (et) {   // 何も植えていない土・芽：ほかの区画と同じ枠の土
        const s2 = Math.min(pw / et.width, ph / et.height) * 1.08; const tw = et.width * s2, th = et.height * s2;
        g.drawImage(et, x + cw / 2 - tw / 2, y + ch / 2 - th / 2, tw, th);
        if (wet) { g.fillStyle = 'rgba(30,15,5,.25)'; rrect(g, x + cw / 2 - tw / 2 + tw * .1, y + ch / 2 - th / 2 + th * .1, tw * .8, th * .8, 8); g.fill(); }
      } else if (kOK('f_plot')) { g.save(); rrect(g, x + pad, y + pad, pw, ph, 8); g.clip(); g.drawImage(KI.f_plot, x + pad, y + pad, pw, ph); if (wet) { g.fillStyle = 'rgba(30,15,5,.28)'; g.fillRect(x, y, cw, ch); } g.restore(); }
      else { g.fillStyle = wet ? '#4a3220' : '#6e4c30'; rrect(g, x + pad, y + pad, pw, ph, 6); g.fill(); }
      if (p.crop && tile) drawSprout(g, x + cw / 2, y + ch * .62, Math.min(pw, ph) * (.45 + gr * .7));
      else if (p.crop) {   // 絵のない作物（バジル・いちご）は今までの描き方
        const I = ING[p.crop]; const R = mulberry(i * 7 + 1);
        for (let k = 0; k < 6; k++) {
          const px = x + pad + (k % 3 + .5) * pw / 3, py = y + pad + (Math.floor(k / 3) + .7) * ph / 2; const hgt = (6 + gr * 26) * Math.min(1, cw / 120);
          g.strokeStyle = '#3f7a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - hgt); g.stroke();
          g.fillStyle = gr > .2 ? '#5aa03a' : '#7cc050'; for (let l = 0; l < 2 + gr * 3; l++) { g.beginPath(); g.ellipse(px + (l % 2 ? 6 : -6) * (.5 + gr), py - hgt * (l + 1) / (3 + gr * 3), 5 + gr * 5, 2.5 + gr * 2, l % 2 ? .5 : -.5, 0, 7); g.fill(); }
          if (gr >= 1) { g.fillStyle = rgb(hx(I.col)); g.beginPath(); g.arc(px + 5, py - hgt * .5, 4 + R() * 2, 0, 7); g.fill(); }
        }
      }
    }
    if (p.pest) { const R = mulberry(i * 13 + 5); g.fillStyle = '#222'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + pad + R() * pw, y + pad + R() * ph, 1.8, 0, 7); g.fill(); } }
  });
};

/* ---------- 区画のカード ---------- */
plotCard = function (p, i) {
  const sea = season();
  if (!p.crop) {
    const list = Object.entries(CROPS).sort((a, b) => (b[1].seasons.includes(sea) - a[1].seasons.includes(sea)));
    return `<div class="card fm2-card" style="cursor:default"><h3>区画${i + 1}：空き</h3><div class="fm2-pick">${list.map(([id, c]) => { const u = farmTileURL(id) || farmIconURL(id); const now = c.seasons.includes(sea);
      return `<button class="fm2-seed ${now ? 'now' : ''}" data-f="plant" data-i="${i}" data-c="${id}">${u ? `<img src="${u}" alt="">` : ''}<b>${esc(ING[id].name)}</b><small>${yen(c.seed)}・${c.days}日</small>${now ? '<span class="fm2-shun">旬</span>' : ''}</button>`; }).join('')}</div></div>`;
  }
  const c = CROPS[p.crop]; const ready = p.grow >= c.days; const pct = Math.min(100, Math.round(p.grow / c.days * 100)); const wet = p.watered === S.day || S.weather === '雨'; const now = c.seasons.includes(sea);
  const u = farmIconURL(p.crop);
  return `<div class="card fm2-card" style="cursor:default"><div class="fm2-row">${u ? `<img class="fm2-ic" src="${u}" alt="">` : ''}<div class="grow"><h3>区画${i + 1}：${esc(ING[p.crop].name)}</h3>
    <div class="fm2-bar"><i style="width:${pct}%"></i></div>
    <span class="k">成長 ${pct}%・手入れ ${Math.round(p.care)}・${wet ? '水やり済' : '<span style="color:var(--accent)">水やりが必要</span>'}${p.pest ? '・<span style="color:var(--hot)">害虫</span>' : ''}・<span style="color:${now ? 'var(--ok)' : 'inherit'}">旬：${c.seasons.join('・')}</span>${now ? '' : '（季節外れ）'}</span>
    <div class="row">${ready ? `<button class="btn sm pri" data-f="harvest" data-i="${i}">🧺 収穫</button>` : `<button class="btn sm" data-f="water" data-i="${i}" ${p.watered === S.day ? 'disabled' : ''}>💧 水やり</button><button class="btn sm" data-f="fert" data-i="${i}" ${p.fert === S.day ? 'disabled' : ''}>🌾 肥料 ${yen(200)}</button>`}${p.pest ? `<button class="btn sm hot" data-f="pest" data-i="${i}">🐛 害虫駆除</button>` : ''}</div></div></div></div>`;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.fm2-row{display:flex;gap:12px;align-items:center}
.fm2-ic{flex:none;width:72px;height:72px;object-fit:contain}
.fm2-card h3{margin:0 0 4px}.fm2-card h3 small{font-size:12px;font-weight:400}
.fm2-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden;margin:2px 0 6px}.fm2-bar i{display:block;height:100%;background:linear-gradient(90deg,#7cc050,#f2c063)}
.fm2-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px;margin-top:6px}
.fm2-seed{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 3px;border-radius:12px;border:1.5px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:inherit;font:inherit}
.fm2-seed.now{border-color:rgba(124,196,124,.6)}
.fm2-seed img{width:60px;height:60px;object-fit:contain}.fm2-seed b{font-size:12px}.fm2-seed small{font-size:10.5px;opacity:.75}
.fm2-shun{position:absolute;top:3px;right:3px;font-size:10px;font-weight:800;background:#7cc47c;color:#10240f;border-radius:6px;padding:0 4px}
</style>`);
// 絵が読みこめたら描きなおす
{ const ks = [...Object.values(FARM_TILE), 'fv_empty', 'fi_edamame', 'fi_satsumaimo', 'fi_toumorokoshi']; const t0 = Date.now(); const iv = setInterval(() => { if (ks.every(k => SPR.extra[k]) || Date.now() - t0 > 15000) { clearInterval(iv); if (SPR.ready && typeof onSpritesReady === 'function') onSpritesReady(); } }, 200); }
