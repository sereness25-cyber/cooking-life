// tools/unity-view が書き出した描画の記録（JSON）を PNG にする
// 使い方: node tools/unity-view/render.js 記録.json 出力.png [縦の切り取り(px)]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [inp, outp, cropH] = process.argv.slice(2);
  const data = JSON.parse(fs.readFileSync(inp, 'utf8'));
  const res = path.resolve(__dirname, '../../unity/Assets/Resources');
  const font = 'file://' + path.join(res, 'CookingLife/font/ZenKakuGothicNew-Bold.ttf');
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: data.w, height: data.h } });
  await p.goto('file://' + path.join(res, 'CookingLife/version.txt'));
  const errs = await p.evaluate(async ({ data, font, base }) => {
    document.documentElement.innerHTML = '<body style="margin:0;background:#000"><canvas id=c></canvas></body>';
    const cv = document.getElementById('c'); cv.width = data.w; cv.height = data.h; const g = cv.getContext('2d');
    const ff = new FontFace('U', `url(${font})`); await ff.load(); document.fonts.add(ff);
    const imgs = {}, gens = {}, errs = [];
    const load = src => imgs[src] || (imgs[src] = new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => { errs.push('no ' + src); r(null); }; im.src = src; }));
    for (const o of data.ops) {
      if (o.k === 'gen') { const [wh, hex] = o.d.split(':'); const [w, h] = wh.split('x').map(Number); const c = document.createElement('canvas'); c.width = w; c.height = h; const id = c.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h * 4; i++) id.data[i] = parseInt(hex.substr(i * 2, 2), 16); c.getContext('2d').putImageData(id, 0, 0); gens[o.id] = c; }
      else if (o.k === 'tex' && o.t.startsWith('img:')) load(base + '/' + o.t.slice(4));
    }
    for (const k in imgs) imgs[k] = await imgs[k];
    const col = c => `rgba(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0},${c[3]})`;
    const tint = document.createElement('canvas'), tg = tint.getContext('2d');
    const charW = (ch, z) => { g.font = `${z}px U`; return g.measureText(ch).width; };
    for (const o of data.ops) {
      if (o.k === 'gen') continue;
      g.save(); g.setTransform(o.m[0], o.m[1], o.m[2], o.m[3], o.m[4], o.m[5]);
      const [x, y, w, h] = o.r; const cl = o.cl;
      g.beginPath(); g.rect(cl[0], cl[1], cl[2], cl[3]); g.clip();
      if (o.k === 'tex') {
        const src = o.t === 'white' ? null : o.t.startsWith('gen:') ? gens[o.t.slice(4)] : imgs[base + '/' + o.t.slice(4)];
        const c = o.c; const isWhite = o.t === 'white' || (src && src.width === 1 && src.height === 1);
        if (isWhite || !src) { if (isWhite) { g.fillStyle = col(c); g.fillRect(x, y, w, h); } g.restore(); continue; }
        const W = src.width, H = src.height, uv = o.uv;
        const sx = uv[0] * W, sy = (1 - uv[1] - uv[3]) * H, sw = uv[2] * W, sh = uv[3] * H;
        g.globalAlpha = Math.max(0, Math.min(1, c[3]));
        if (c[0] > .99 && c[1] > .99 && c[2] > .99) g.drawImage(src, sx, sy, sw, sh, x, y, w, h);
        else {
          const tw = Math.max(1, Math.ceil(Math.abs(w * o.m[0]))), th = Math.max(1, Math.ceil(Math.abs(h * o.m[3])));
          tint.width = tw; tint.height = th; tg.globalCompositeOperation = 'source-over'; tg.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th);
          tg.globalCompositeOperation = 'multiply'; tg.fillStyle = col([c[0], c[1], c[2], 1]); tg.fillRect(0, 0, tw, th);
          tg.globalCompositeOperation = 'destination-in'; tg.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th);
          g.drawImage(tint, x, y, w, h);
        }
      } else if (o.k === 'text') {
        g.beginPath(); g.rect(x, y, w, h); g.clip();
        const z = o.z, lh = z * 1.42;
        // 色の指定（<color=#...>）を分けて、1文字ずつ並べる
        const runs = []; let stack = [col(o.c)]; const re = /<color=([^>]+)>|<\/color>|<\/?b>|<\/?i>|<size=[^>]*>|<\/size>/g; let last = 0, m;
        const s = o.rt ? o.s : o.s;
        while (o.rt && (m = re.exec(s))) { if (m.index > last) runs.push([s.slice(last, m.index), stack[stack.length - 1]]); if (m[0].startsWith('<color=')) { let v = m[1].replace(/"/g, ''); if (/^#[0-9a-f]{8}$/i.test(v)) { const a = parseInt(v.slice(7, 9), 16) / 255; v = v.slice(0, 7); stack.push(v + Math.round(a * o.c[3] * 255).toString(16).padStart(2, '0')); } else stack.push(v); } else if (m[0] === '</color>') stack.length > 1 && stack.pop(); last = m.index + m[0].length; }
        if (last < s.length) runs.push([s.slice(last), stack[stack.length - 1]]);
        const lines = [[]]; let lx = 0;
        for (const [t, c] of runs) for (const ch of t) {
          if (ch === '\n') { lines.push([]); lx = 0; continue; }
          const cw = charW(ch, z);
          if (o.w && lx + cw > w + .5 && lx > 0) { lines.push([]); lx = 0; }
          lines[lines.length - 1].push([ch, c, cw]); lx += cw;
        }
        const totH = lines.length * lh, va = Math.floor(o.a / 3), ha = o.a % 3;
        let ty = va === 0 ? y : va === 1 ? y + (h - totH) / 2 : y + h - totH;
        g.font = `${z}px U`; g.textBaseline = 'middle';
        for (const L of lines) {
          const lw = L.reduce((s, q) => s + q[2], 0); let tx = ha === 0 ? x : ha === 1 ? x + (w - lw) / 2 : x + w - lw;
          for (const [ch, c, cw] of L) { g.fillStyle = c; g.fillText(ch, tx, ty + lh / 2); tx += cw; }
          ty += lh;
        }
      }
      g.restore();
    }
    return errs.slice(0, 10);
  }, { data, font, base: 'file://' + res });
  if (errs.length) console.log(errs);
  const ch = cropH ? Math.min(+cropH, data.h) : data.h;
  await p.screenshot({ path: outp, clip: { x: 0, y: 0, width: data.w, height: ch } });
  console.log('PNG', outp);
  await b.close();
})();
