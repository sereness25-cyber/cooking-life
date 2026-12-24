// ブラウザ版で、店の品（値段・品質・鮮度）といくつかの値を計算して expected.json に書く
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, '../../cooking-life.html')); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => {
    newGame('home'); const out = { offers: {}, weather: {}, pantry: S.inv.map(l => [l.id, l.amt, l.q, l.fresh, l.loc]) };
    for (const day of [1, 2, 37, 75, 100]) for (const dishes of [0, 5]) {
      S.day = day; S.dishes = dishes;
      out.weather[day] = weatherFor(day);
      for (const shop of Object.keys(SHOPS)) {
        if (!shopOpen(shop)) continue;
        const sh = SHOPS[shop];
        out.offers[`${day}:${dishes}:${shop}`] = Object.values(ING).filter(I => I.shops && I.shops.includes(shop) && ingAvail(I.id) && !I.free).map(I => {
          const q = sh.q[0] + (hashStr(I.id + shop + S.day) % (sh.q[1] - sh.q[0] + 1)); const fresh = Math.round(lerp(sh.fresh[0], sh.fresh[1], (hashStr(I.id + S.day + shop) % 100) / 100));
          return [I.id, I.kind === 'season' ? Math.max(2, q - 1) : q, fresh, Math.round(I.price * priceMul(I.id, shop))]; });
      }
    }
    // 鮮度の下がり方
    S.day = 1; S.inv = []; invAdd('beef', 200, 3, 100); invAdd('onion', 2, 2, 100, 'room'); invAdd('carrot', 1, 2, 100, 'room'); invAdd('salmon', 100, 3, 100, 'freezer');
    for (let i = 0; i < 3; i++) decayDay();
    out.decay = S.inv.map(l => [l.id, Math.round(l.fresh * 1000) / 1000, l.loc]);
    out.storage = { room: storageUse('room'), fridge: storageUse('fridge'), freezer: storageUse('freezer') };
    // 切る（まな板）：決まった位置で切って、できたピースをくらべる
    const R = v => Math.round(v * 1000) / 1000;
    out.cuts = {};
    for (const id of ['onion', 'carrot', 'negi', 'potato', 'cabbage', 'beef', 'chicken', 'kyuri', 'tomato', 'garlic', 'mince', 'pork', 'rice', 'egg', 'salmon']) {
      if (!ING[id]) continue;
      K().board.pieces = [];
      const g = ING[id].unit === 'g' ? (ING[id].buyQty || 100) : ING[id].unitW;
      const ps = makePieces(id, g, 3, 90); for (const p of ps) { p.x = 0; p.y = 0; K().board.pieces.push(p); }
      const p = K().board.pieces[0];
      const sp0 = pieceSprite(p);
      if (!p.pile && p.form === 'solid') {
        const r1 = splitPiece('board', p, 'x', .5);
        if (r1) { splitPiece('board', r1[0], 'y', .3); const r3 = splitPiece('board', r1[1], 'x', .2); if (r3) splitPiece('board', r3[1], 'x', .1); }
        const L = K().board.pieces; const small = L.filter(q => q.w < g * .3);
        if (small.length >= 2) { const gg = gatherPieces('board', small.slice(0, 2)); }
      }
      out.cuts[id] = { first: sp0 ? sp0.key : null, pieces: K().board.pieces.map(q => { const sp = pieceSprite(q); return [q.ing, R(q.w), q.dims.map(R), R(q.fw), R(q.fh), R(q.x), R(q.y), cutStyle(q), !!q.ringish, q.src ? q.src.map(R) : null, q.pile, q.n, sp && !(CHUNK_ING[q.ing] && sp.key.startsWith(CHUNK_ING[q.ing] + '_')) ? sp.key + (sp.src ? '@src' : '') : '*']; }) };
    }
    return out;
  });
  fs.writeFileSync(path.join(__dirname, 'expected.json'), JSON.stringify(r)); await b.close();
  console.log('ブラウザ版の値を書き出しました：店の組み合わせ ' + Object.keys(r.offers).length);
})();
