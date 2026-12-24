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
    return out;
  });
  fs.writeFileSync(path.join(__dirname, 'expected.json'), JSON.stringify(r)); await b.close();
  console.log('ブラウザ版の値を書き出しました：店の組み合わせ ' + Object.keys(r.offers).length);
})();
