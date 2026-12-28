// ブラウザ版で、店の品（値段・品質・鮮度）といくつかの値を計算して expected.json に書く
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, '../../cooking-life.html')); await p.waitForFunction(() => typeof newGame === 'function', null, { timeout: 60000, polling: 300 });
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
    // フライパン：決まった手順で焼いて、数値をくらべる
    const snap = (p) => [R(p.core), R(p.maxCore), R(p.brB), R(p.brT), R(p.mxB), R(p.mxT), R(p.w), R(p.moist), R(p.dryB), R(p.dryT), R(p.soft), R(p.glaze), R(p.stick), p.ext.map(R), Object.keys(p.comp).sort().map(k => k + ':' + R(p.comp[k])).join(' ')];
    const panSnap = () => { const P = K().pan; return [R(P.T), R(P.pool.w), R(P.pool.water), Object.keys(P.fats).sort().map(k => k + ':' + R(P.fats[k])).join(' '), P.pool.ext.map(R), R(P.burnt)]; };
    out.pan = {};
    const scen = { steak: ['beef', 200, 'oil', 8, 7], egg: ['egg', 60, 'butter', 10, 5], salmon: ['salmon', 100, 'nonstick', 0, 6], onion: ['onion', 200, 'oil', 12, 8] };
    for (const [name, [id, g, fat, fg, heat]] of Object.entries(scen)) {
      S.kitchen = freshKitchen(); S.tools.pan = 'nonstick'; const P = K().pan; P.heat = heat;
      const log = [];
      for (let i = 0; i < 240; i++) panStep(.25);
      if (fg) P.fats[fat] = fg;
      for (let i = 0; i < 40; i++) panStep(.25);
      let ps = makePieces(id, g, 3, 90);
      if (id === 'egg') crackEgg(ps[0], .3);
      if (id === 'onion') { K().board.pieces = ps; ps[0].x = 0; ps[0].y = 0; let cur = ps[0]; for (let k = 0; k < 8; k++) { const r = splitPiece('board', cur, 'x', 1 / (9 - k)); cur = r[1]; } ps = K().board.pieces.slice(); K().board.pieces = []; }
      for (const p of ps) addPieceTo('pan', p);
      log.push(panSnap());
      for (let i = 0; i < 360; i++) panStep(.25);
      log.push(P.pieces.map(snap), panSnap());
      for (const p of P.pieces) if (id !== 'egg') flipPiece(p);
      if (name === 'onion') { P.lid = true; }
      for (let i = 0; i < 360; i++) panStep(.25);
      log.push(P.pieces.map(snap), panSnap());
      if (name === 'steak') { invAdd('soy', 500, 2, 100); invAdd('sugar', 1000, 2, 100); addSeasoning('soy', 6, 'pan', false); addSeasoning('sugar', 3, 'pan', false); }
      for (let i = 0; i < 200; i++) panStep(.25);
      log.push(P.pieces.map(snap), panSnap(), P.pieces.map(p => doneText(p)));
      out.pan[name] = log;
    }
    // ボウル：決まった手順で混ぜて、数値をくらべる
    const bsnap = () => { const B = K().bowl; return [B.pieces.map(p => [p.form, pieceName(p), R(p.w), R(p.uni || 0), R(p.air || 0), R(p.elastic || 0), R(p.core), R(p.maxCore), R(p.coat || 0), R(p.hist.mix || 0), Object.keys(p.comp).sort().map(k => k + ':' + R(p.comp[k])).join(' ')].join('/')), R(B.pool.w), R(B.pool.water)]; };
    out.bowl = {};
    const bscen = {
      egg: [[['egg', 2, 'crack'], ['milk', 100]], [['sugar', 10]], 20, .1, .5, 0],
      hamburg: [[['mince', 200]], [['salt', 2], ['pepper', .5]], 40, .05, .2, 1],
      marinade: [[['beef', 150]], [['soy', 15], ['mirin', 10]], 10, .1, .2, 0],
      cream: [[['cream', 200]], [['sugar', 15]], 60, .08, .6, 0],
    };
    for (const [name, [ings, seas, n, drev, sp, kn]] of Object.entries(bscen)) {
      S.kitchen = freshKitchen();
      const log = [];
      for (const [id, g, how] of ings) { const ps = makePieces(id, g, 3, 90); for (const p of ps) { if (how === 'crack') crackEgg(p, .3); addPieceTo('bowl', p); } }
      for (const [id, g] of seas) { invAdd(id, 1000, 2, 100); addSeasoning(id, g, 'bowl', false); }
      log.push(bsnap());
      for (let i = 0; i < n; i++) { bowlMix(drev, sp, kn, 10); if (i === 4) log.push(bsnap()); }
      log.push(bsnap());
      out.bowl[name] = log;
    }
    // 鍋
    const qp = p => [p.ing, p.form, R(p.w), R(p.core), R(p.maxCore), R(p.soft), R(p.moist), R(p.brB), R(p.brT), R(p.coat || 0), R(p.crisp || 0), R(p.ex || 0), R(p.absorb || 0), R(p.cookR || 0), p.riceQ == null ? 'null' : R(p.riceQ), R(p.rinsed || 0), p.ext.map(R).join(','), Object.keys(p.comp).sort().map(k => k + ':' + R(p.comp[k])).join(' ')].join('/');
    const qsnap = () => { const Q = K().pot; return [Q.pieces.map(qp).join('|'), [R(Q.T), R(Q.pool.w), R(Q.pool.water), R(Q.oil), Q.boilMode, R(Q.scorch), Q.pool.ext.map(R).join(','), Object.keys(Q.pool.comp).sort().map(k => k + ':' + R(Q.pool.comp[k])).join(' ')].join('/')].join('#'); };
    const run = n => { for (let i = 0; i < n; i++) { potStep(.25); riceStep(.25); K().t += .25; } };
    out.pot = {};
    const seas = (id, g) => { invAdd(id, 2000, 2, 100); addSeasoning(id, g, 'pot', false); };
    // じゃがいも
    S.kitchen = freshKitchen(); K().t = 0; let Q = K().pot; Q.heat = 10; seas('water', 1000); seas('salt', 10); run(1200);
    for (const p of makePieces('potato', 150, 3, 90)) addPieceTo('pot', p);
    let L = [qsnap()]; run(1200); L.push(qsnap()); run(1200); L.push(qsnap()); out.pot.potato = L;
    // パスタ
    S.kitchen = freshKitchen(); K().t = 0; Q = K().pot; Q.heat = 10; seas('water', 1000); seas('salt', 10); run(1200);
    for (const p of makePieces('pasta', 100, 3, 90)) addPieceTo('pot', p);
    L = [qsnap()]; run(800); L.push(qsnap()); run(800); L.push(qsnap()); out.pot.pasta = L;
    // 揚げる
    S.kitchen = freshKitchen(); K().t = 0; Q = K().pot; Q.heat = 7; seas('oil', 500); run(1600);
    for (const p of makePieces('chicken', 100, 3, 90)) addPieceTo('pot', p);
    seas('katakuri', 10);
    L = [qsnap()]; run(300); L.push(qsnap()); run(300); L.push(qsnap()); out.pot.fry = L;
    // ご飯（ボウルで研いでから炊く）
    S.kitchen = freshKitchen(); K().t = 0;
    for (const p of makePieces('kome', 150, 3, 90)) addPieceTo('bowl', p);
    invAdd('water', 2000, 2, 100); addSeasoning('water', 300, 'bowl', false);
    for (let i = 0; i < 30; i++) bowlMix(.1, .2, 0, 10);
    const kp = K().bowl.pieces.find(p => p.ing === 'kome'); K().bowl.pool = newPool(); K().bowl.pieces = [];
    addPieceTo('pot', kp); Q = K().pot; seas('water', 200); Q.lid = true; Q.heat = 7;
    L = [qsnap()]; run(2000); L.push(qsnap()); run(2000); L.push(qsnap()); Q.heat = 0; run(2000); L.push(qsnap()); out.pot.rice = L;
    // 皿：フライパン → 皿、鍋 → 皿（全部）、さめる
    const lsnap = () => { const L = K().plate; return [L.pieces.map(p => [p.ing, R(p.w), R(p.core), R(p.mxT), R(p.mxB)].join('/')).join('|'), R(L.pool.w), R(L.pool.water), R(L.pool.T), Object.keys(L.pool.comp).sort().map(k => k + ':' + R(L.pool.comp[k])).join(' '), R(dishTemp(L))].join('#'); };
    out.plate = [];
    S.kitchen = freshKitchen(); K().t = 0; S.tools.pan = 'nonstick';
    { const P = K().pan; P.heat = 7; for (let i = 0; i < 240; i++) panStep(.25); P.fats.oil = 8; for (const p of makePieces('beef', 200, 3, 90)) addPieceTo('pan', p); for (let i = 0; i < 400; i++) panStep(.25); invAdd('soy', 500, 2, 100); addSeasoning('soy', 6, 'pan', false); for (let i = 0; i < 40; i++) panStep(.25); }
    panToPlate(); out.plate.push(lsnap()); for (let i = 0; i < 480; i++) plateStep(.25); out.plate.push(lsnap());
    S.kitchen = freshKitchen(); K().t = 0;
    { const Q = K().pot; Q.heat = 10; invAdd('water', 2000, 2, 100); addSeasoning('water', 600, 'pot', false); invAdd('consomme', 100, 2, 100); addSeasoning('consomme', 5, 'pot', false); for (let i = 0; i < 1200; i++) potStep(.25); for (const p of makePieces('potato', 150, 3, 90)) addPieceTo('pot', p); for (let i = 0; i < 1600; i++) potStep(.25);
      const tot = Q.pool.w + Q.pieces.reduce((a, p) => a + p.w, 0); const g = tot; const L = K().plate; L.type = 'deep';
      const f = 1; addPool(L.pool, splitPool(Q.pool, f)); for (const p of [...Q.pieces].sort((a, b2) => b2.w - a.w)) { Q.pieces.splice(Q.pieces.indexOf(p), 1); addPieceTo('plate', p); } }
    out.plate.push(lsnap()); for (let i = 0; i < 480; i++) plateStep(.25); out.plate.push(lsnap());
    // 評価：決まった手順で作って皿に盛り、evaluateDish の答えをくらべる（置き場所は同じ位置にそろえる）
    const evsnap = () => { const L = K().plate; L.pieces.forEach((p, i) => { p.x = (i % 3 - 1) * 40; p.y = Math.floor(i / 3) * 30 - 20; p.rot = 0; }); const e = evaluateDish(L.pieces, L.pool, L);
      return [e.total, R(e.sub.taste), R(e.sub.texture), R(e.sub.aroma), R(e.sub.look), R(e.sub.tech), R(e.sub.creat), e.cls, e.match, R(e.matchScore), e.name, e.notes.join('、'), e.unsafe.map(x => x.replace('☠ ', '')).join('／'), R(e.temp), R(e.cost), e.c.map(R).join(',')].join('#'); };
    const ev0 = () => { S.kitchen = freshKitchen(); K().t = 0; S.tools.pan = 'nonstick'; };
    const pans = n => { for (let i = 0; i < n; i++) panStep(.25); };
    const sea = (id, g, st) => { invAdd(id, 2000, 2, 100); addSeasoning(id, g, st, false); };
    out.eval = {}; for (const k in S.skills) S.skills[k] = 0;   // 評価は腕前Lv1でそろえる（シビアな点は腕前で上限が変わる）
    ev0(); { const P = K().pan; P.heat = 7; pans(240); P.fats.oil = 8; for (const p of makePieces('beef', 200, 3, 90)) addPieceTo('pan', p); sea('salt', 1.5, 'pan'); pans(400); for (const p of P.pieces) flipPiece(p); pans(300); sea('soy', 6, 'pan'); pans(40); } panToPlate(); out.eval.steak = evsnap();
    ev0(); { const P = K().pan; P.heat = 5; pans(240); P.fats.butter = 10; pans(40); const ps = makePieces('egg', 60, 3, 90); crackEgg(ps[0], .3); for (const p of ps) addPieceTo('pan', p); pans(300); } panToPlate(); sea('salt', .5, 'plate'); out.eval.egg = evsnap();
    ev0(); { const Q = K().pot; Q.heat = 10; sea('water', 600, 'pot'); sea('consomme', 5, 'pot'); for (let i = 0; i < 1200; i++) potStep(.25); for (const p of makePieces('potato', 150, 3, 90)) addPieceTo('pot', p); for (let i = 0; i < 1600; i++) potStep(.25); sea('salt', 2, 'pot'); for (let i = 0; i < 40; i++) potStep(.25);
      const L = K().plate; L.type = 'deep'; addPool(L.pool, splitPool(Q.pool, 1)); for (const p of [...Q.pieces].sort((a, b2) => b2.w - a.w)) { Q.pieces.splice(Q.pieces.indexOf(p), 1); addPieceTo('plate', p); } } out.eval.soup = evsnap();
    ev0(); { for (const id of ['cabbage', 'tomato']) for (const p of makePieces(id, id === 'cabbage' ? 200 : 1, 3, 90)) { p.washed = true; addPieceTo('plate', p); } sea('oliveoil', 10, 'plate'); sea('salt', 1, 'plate'); } out.eval.salad = evsnap();
    ev0(); { const P = K().pan; P.heat = 8; pans(240); P.fats.oil = 5; pans(40); for (const p of makePieces('b_tongue', 150, 3, 90)) addPieceTo('pan', p); sea('salt', .8, 'pan'); pans(240); for (const p of P.pieces) flipPiece(p); pans(200); } panToPlate(); out.eval.tongue = evsnap();
    ev0(); { for (const p of makePieces('mince', 200, 3, 90)) addPieceTo('bowl', p); sea('salt', 2, 'bowl'); sea('pepper', .5, 'bowl'); for (let i = 0; i < 40; i++) bowlMix(.05, .2, 1, 10);
      const m = K().bowl.pieces[0]; K().bowl.pieces = []; const P = K().pan; P.heat = 6; pans(240); P.fats.oil = 6; pans(40); addPieceTo('pan', m); pans(800); for (const p of P.pieces) flipPiece(p); pans(800); } panToPlate(); out.eval.hamburg = evsnap();
    ev0(); { for (const p of makePieces('salmon', 100, 3, 90)) addPieceTo('plate', p); } out.eval.rawsalmon = evsnap();
    ev0(); { const P = K().pan; P.heat = 7; pans(240); P.fats.oil = 6; pans(40); for (const p of makePieces('mince', 60, 3, 90)) addPieceTo('pan', p); pans(300); sea('doubanjiang', 5, 'pan'); for (const p of makePieces('tofu', 150, 3, 90)) addPieceTo('pan', p); pans(400); } K().plate.type = 'deep'; panToPlate(); out.eval.mapo = evsnap();
    // スイーツ：みたらし団子（白玉生地をゆでる）＋デザート台の飾り（sweets.js）
    ev0(); { sea('shiratama', 60, 'bowl'); sea('water', 15, 'bowl'); for (let i = 0; i < 60; i++) bowlMix(.3, .2, true, 0); const m = K().bowl.pieces[0]; K().bowl.pieces = []; const Q = K().pot; Q.heat = 8; sea('water', 500, 'pot'); addPieceTo('pot', m); for (let i = 0; i < 1200; i++) potStep(.25);
      for (const p of [...Q.pieces]) { Q.pieces.splice(Q.pieces.indexOf(p), 1); addPieceTo('plate', p); } sea('soy', 6, 'plate'); sea('sugar', 10, 'plate'); } out.eval.mitarashi = evsnap(); K().plate.deco = { pipe: 1, top: 1, dust: 1 }; out.eval.mitarashiDeco = evsnap();
    // クレープ（うすい生地）とパンケーキ（あつい生地）
    for (const [nm, fl, mk] of [['crepe', 30, 50], ['pancake', 60, 50]]) { ev0(); { const ps = makePieces('egg', 60, 3, 90); crackEgg(ps[0], .3); for (const p of ps) addPieceTo('bowl', p); sea('flour', fl, 'bowl'); sea('milk', mk, 'bowl'); sea('sugar', 8, 'bowl'); for (let i = 0; i < 60; i++) bowlMix(.3, .5, false, 0);
      const m = K().bowl.pieces.find(q => q.look === 'mix'); K().bowl.pieces = []; const P = K().pan; P.heat = 5; pans(240); P.fats.butter = 5; pans(40); addPieceTo('pan', m); pans(500); for (const p of P.pieces) flipPiece(p); pans(400); } panToPlate(); out.eval[nm] = evsnap(); }
    // スイーツ：材料をそろえたときのレシピ判定（matchRecipe）と、まな板に置けない食材（ingfit.js）
    { const ids = ['macaron', 'choux', 'rollcake', 'muffin', 'fruittart', 'montblanc', 'mitarashi', 'dorayaki', 'ichigodaifuku', 'warabimochi', 'ohagi', 'matchayokan', 'cookie', 'sponge', 'shortcake', 'meringue', 'pancake', 'crepe', 'pudding', 'cheesetart', 'roll', 'anpan', 'melonpan', 'croissant', 'shokupan', 'sausagebread', 'chocobread', 'currypan'];
      out.sweetMatch = ids.map(id => { const r = RECIPE[id]; const f = features([], null); f.ingG = {}; f.meth = {}; for (const n of r.need) { const i = n.i.split('|')[0]; f.ingG[i] = n.g; if (n.m) f.meth[i] = new Set([n.m.split('|')[0]]); } f.airMax = .8; f.tempered = true; f.proofMax = .8; f.glutenMax = .8; const m = matchRecipe(f); return id + '>' + m.r.id + ':' + R(m.s); }).join(' ');
      out.noBoard = Object.keys(ING).filter(fitNoBoard).sort().join(','); }
    // オーブン
    const osnap = () => { const O = K().oven; return [R(O.T), O.pieces.map(p => [p.ing, R(p.w), R(p.core), R(p.maxCore), R(p.brB), R(p.brT), R(p.moist), R(p.proof || 0), R(p.spring || 0), !!p.baked, !!p.melted].join('/')).join('|')].join('#'); };
    const sim = n => { for (let i = 0; i < n; i++) simulate(.25); };
    out.oven = {};
    ev0(); { const O = K().oven; O.set = 200; O.on = true; sim(1200); for (const p of makePieces('beef', 300, 3, 90)) addPieceTo('oven', p); const L = [osnap()]; sim(1200); L.push(osnap()); sim(1200); L.push(osnap()); out.oven.beef = L;
      for (const p of [...O.pieces]) { O.pieces.splice(O.pieces.indexOf(p), 1); addPieceTo('plate', p); } out.oven.beefEval = evsnap(); }
    ev0(); { for (const p of makePieces('bflour', 200, 3, 90)) addPieceTo('bowl', p); sea('water', 130, 'bowl'); sea('yeast', 3, 'bowl'); sea('salt', 3, 'bowl'); for (let i = 0; i < 60; i++) bowlMix(.05, .2, 1, 10);
      const m = K().bowl.pieces[0]; K().bowl.pieces = []; m.core = 28; K().board.pieces.push(m); m.x = 0; m.y = 0; sim(4800); const L = ['proof ' + R(m.proof) + ' ' + R(m.core) + ' ' + R(m.elastic)];
      K().board.pieces = []; const O = K().oven; O.set = 190; O.on = true; sim(1200); addPieceTo('oven', m); sim(2000); L.push(osnap()); out.oven.bread = L;
      O.pieces = []; addPieceTo('plate', m); out.oven.breadEval = evsnap(); }
    ev0(); { const O = K().oven; O.set = 220; O.on = true; sim(1000); for (const id of ['potato', 'cheese']) for (const p of makePieces(id, id === 'potato' ? 1 : 30, 3, 90)) addPieceTo('oven', p); sim(1600); out.oven.cheese = [osnap()]; }
    // 寿司
    out.sushi = {};
    const shari0 = g => { const sh = makePieces('rice', g, 3, 90)[0]; sh.comp.vinegar = g * .08; sh.w += g * .08; sh.riceQ = .85; sh.core = 30; sh.x = 0; sh.y = 0; K().sushi.pieces.push(sh); return sh; };
    const take = (src, g, n) => { const X = K().sushi; const made = []; for (let i = 0; i < n && src.w >= g + .5; i++) { const q = clonePiece(src); scalePiece(q, g / src.w); scalePiece(src, (src.w - g) / src.w); src.n = Math.max(1, Math.round(src.n * src.w / (src.w + g))); Object.assign(q, { pile: false, n: 1, form: 'solid', dims: [42, 22, 20], fw: 42, fh: 24, look: 'sushi', name: null }); q.sushi = { stage: 'ball', shariG: g, dens: 0, taps: 0, riceQ: src.riceQ != null ? src.riceQ : .8, shariT: src.core, tops: [], topInfo: [] }; X.pieces.push(q); made.push(q); } if (src.w < 2) removePieces('sushi', [src]); return made; };
    const neta = (id, g, th) => { const p = makePieces(id, g, 3, 95)[0]; p.dims = [40, 20, th]; p.fw = 40; p.fh = 20; K().sushi.pieces.push(p); return p; };
    const selS = list => { UI.sel.clear(); UI.station = 'sushi'; for (const p of list) UI.sel.add(p.id); };
    const toPlate = () => { const X = K().sushi; for (const p of X.pieces.filter(q => q.sushi && q.sushi.stage !== 'ball' && q.sushi.stage !== 'rolling' && q.sushi.stage !== 'log')) { X.pieces.splice(X.pieces.indexOf(p), 1); addPieceTo('plate', p); } };
    const susnap = () => K().plate.pieces.map(p => [pieceName(p), R(p.w), p.sushi.stage, R(p.sushi.dens || 0), p.sushi.taps || 0, R(p.sushi.topG || 0), R(p.sushi.aburi || 0), R(p.sushi.tight || 0), R(p.sushi.cutQ != null ? p.sushi.cutQ : -1), R(p.brT)].join('/')).join('|');
    ev0(); S.spec = {}; S.skills.knife = 0; S.tools.sharp = 80;
    { const sh = shari0(150); const [b1, b2] = take(sh, 18, 2); b1.sushi.dens = .6; b1.sushi.taps = 5; b2.sushi.dens = .3; b2.sushi.taps = 2;
      const t = neta('tuna', 15, 7); selS([b1, t]); makeSushi('nigiri'); const sa = neta('salmon', 16, 6); selS([b2, sa]); makeSushi('nigiri'); selS([b2]); specialAction('su_aburi'); specialAction('su_aburi');
      out.sushi.leftover = R(sh.w) + '/' + sh.n; toPlate(); out.sushi.nigiri = susnap(); out.sushi.nigiriEval = evsnap(); }
    ev0(); S.spec = {}; S.skills.knife = 0; S.tools.sharp = 80;
    { const sh = shari0(120); const nori = makePieces('nori', 3, 3, 95)[0]; K().sushi.pieces.push(nori); const ky = neta('kyuri', 20, 8); selS([sh, nori, ky]); startRoll();
      const roll = K().sushi.pieces.find(p => p.sushi && p.sushi.stage === 'rolling');
      for (let i = 0; i < 3; i++) { const s = roll.sushi; const sp = 40 / 1000; const tq = sp < .25 ? .3 : sp < 1.3 ? .65 : .95; s.tight = s.roll ? (s.tight * s.roll + tq * .34) / (s.roll + .34) : tq; s.roll = Math.min(1, (s.roll || 0) + .34); addSpec('maki', 2); if (s.roll >= 1) { s.stage = 'log'; s.futo = (s.fillN || 0) >= 3 || (s.shariG || 0) >= 150; roll.fw = s.futo ? 200 : 180; roll.fh = s.futo ? 55 : 32; } }
      const log = roll; const s = log.sushi; const n = 6; const cutQ = clamp(S.tools.sharp / 85, .3, 1) * (s.tight < .35 ? .7 : 1) * (.85 + lvl(S.skills.knife) * .015); removePieces('sushi', [log]);
      for (let i = 0; i < n; i++) { const q = clonePiece(log); scalePiece(q, 1 / n); q.sushi = JSON.parse(JSON.stringify(s)); Object.assign(q.sushi, { stage: 'maki', cutQ, shariG: s.shariG / n, topG: s.topG / n }); const d = s.futo ? 52 : 30; q.dims = [d, d, 20]; q.fw = d; q.fh = d; q.x = 0; q.y = 0; q.rot = 0; K().sushi.pieces.push(q); }
      toPlate(); out.sushi.maki = susnap(); out.sushi.makiEval = evsnap(); }
    ev0(); S.spec = {}; S.skills.knife = 0; S.tools.sharp = 80;
    { const sh = shari0(80); const sa = neta('salmon', 30, 5); selS([sh, sa]); makeOshi(); toPlate(); out.sushi.oshi = susnap(); out.sushi.oshiEval = evsnap(); }
    // 点心・手打ち麺
    out.dough = {};
    const dsnap = L => L.map(p => [pieceName(p), R(p.w), R(p.core), R(p.maxCore), R(p.soft), R(p.brB), R(p.brT), R(p.koshi || 0), R(p.even != null ? p.even : -1), p.n, p.dump ? [p.dump.type, R(p.dump.fill), R(p.dump.wrap), p.dump.pleats, R(p.dump.seal), !!p.dump.burst].join(':') : ''].join('/')).join('|');
    ev0(); S.spec = {};
    { for (const p of makePieces('flour', 100, 3, 90)) addPieceTo('bowl', p); sea('water', 45, 'bowl'); sea('salt', 1, 'bowl'); for (let i = 0; i < 60; i++) bowlMix(.05, .2, 1, 10);
      const m = K().bowl.pieces[0]; K().bowl.pieces = []; m.x = 0; m.y = 0; K().board.pieces.push(m); for (let i = 0; i < 500; i++) simulate(2);
      out.dough.rest = R(m.restT) + ' ' + R(m.elastic) + ' ' + isDough(m);
      rollDough(m); m.even = .7; out.dough.sheet = [pieceName(m), R(m.fw), R(m.w), R(m.dims[2])].join('/');
      const p = m, w = 4, L = K().board.pieces;
      const q = clonePiece(p); q.ing = 'teuchi'; { const salt = q.comp.salt || 0; q.comp = { teuchi: q.w - salt }; if (salt) q.comp.salt = salt; } q.look = null; q.mixCol = null; q.sheet = false; q.pile = true; q.form = 'solid'; q.shaped = false; q.cut = true;
      q.dims = [p.fw, w, 2]; q.n = Math.max(2, Math.round(p.fw / w)); q.koshi = p.elastic + ((p.restT || 0) > 900 ? .3 : 0); q.even = (p.even || .6) * (w < 2 ? .9 : 1); q.var = 1 - q.even; q.name = null;
      L.splice(L.indexOf(p), 1, q); addSpec('seimen', 4);
      out.dough.noodle = dsnap([q]);
      K().board.pieces = []; sea('water', 1200, 'pot'); K().pot.heat = 9; for (let i = 0; i < 1200; i++) simulate(.5); addPieceTo('pot', q); for (let i = 0; i < 400; i++) simulate(.5);
      out.dough.boiled = dsnap(K().pot.pieces); const Q = K().pot; for (const x of [...Q.pieces]) { Q.pieces.splice(Q.pieces.indexOf(x), 1); addPieceTo('plate', x); } out.dough.noodleEval = evsnap(); }
    ev0(); S.spec = {};
    { const wraps = []; for (let i = 0; i < 4; i++) { const w = makePieces('gyozakawa', 6, 3, 95)[0]; w.x = i * 30; w.y = 0; K().board.pieces.push(w); wraps.push(w); }
      const mince = makePieces('mince', 60, 3, 95)[0]; mince.x = 0; mince.y = 50; K().board.pieces.push(mince);
      const st = 'board', fills = [mince], type = 'gyoza', fg = 12; const fillW = 60; const n = Math.min(wraps.length, Math.floor(fillW / fg)); const filling = fills[0]; const T = DUMP_T[type]; const made = [];
      for (let i = 0; i < n; i++) { const w = wraps[i]; const f = clonePiece(filling); scalePiece(f, fg / filling.w); const q = clonePiece(w); absorbInto(q, f); q.maxCore = Math.min(w.maxCore, f.maxCore); q.mxB = q.mxT = q.core;
        Object.assign(q, { wrap: false, look: 'dump', form: 'dumpling', dims: T.dims.slice(), fw: T.dims[0], fh: T.dims[1], ing: f.ing && ING[f.ing] && ING[f.ing].kind !== 'season' ? f.ing : 'mince', name: null }); q.dump = { type, fill: f.w, wrap: w.w, pleats: 0, seal: 0, burst: false }; q.hist = {}; made.push(q); }
      removePieces(st, [...wraps.slice(0, n)]); const used = fg * n; if (filling.w - used < 1) removePieces(st, [filling]); else scalePiece(filling, (filling.w - used) / filling.w);
      for (const q of made) K().board.pieces.push(q); addSpec('dimsum', 2);
      for (const q of made) for (let k = 0; k < (q === made[0] ? 3 : 6); k++) { const d = q.dump; d.pleats++; const ideal = DUMP_T[d.type].pleat; d.seal = clamp(bell(d.pleats, ideal[0], ideal[1]) + specLv('dimsum') * .02, 0, 1); addSpec('dimsum', .6); }
      out.dough.wrapped = dsnap(K().board.pieces);
      K().board.pieces = []; const P = K().pan; P.heat = 6; pans(200); P.fats.oil = 6; for (const q of made.slice(1)) addPieceTo('pan', q); for (let i = 0; i < 2400; i++) simulate(.25);
      out.dough.fried = dsnap(P.pieces); for (const x of [...P.pieces]) { P.pieces.splice(P.pieces.indexOf(x), 1); addPieceTo('plate', x); } out.dough.gyozaEval = evsnap(); }
    // 中華鍋・発酵器・豆腐
    out.wok = {};
    ev0(); S.spec = {}; S.layoutOwned = { proofer: 1 };
    { for (const p of makePieces('bflour', 200, 3, 90)) addPieceTo('bowl', p); sea('water', 130, 'bowl'); sea('yeast', 3, 'bowl'); for (let i = 0; i < 30; i++) bowlMix(.05, .2, 1, 10);
      K().bowl.proofer = true; for (let i = 0; i < 600; i++) simulate(2); const m = K().bowl.pieces[0]; out.wok.proofer = R(m.core) + ' ' + R(m.proof); }
    ev0(); S.spec = {};
    { for (const p of makePieces('tofu', 150, 3, 90)) addPieceTo('pot', p); for (let i = 0; i < 3; i++) potStir(1); out.wok.tofu = K().pot.pieces.map(p => R(p.broken || 0)).join(',');
      const Q = K().pot; for (const x of [...Q.pieces]) { Q.pieces.splice(Q.pieces.indexOf(x), 1); addPieceTo('plate', x); } out.wok.tofuEval = evsnap(); }
    ev0(); S.spec = {}; S.tools.pan = 'wok';
    { const P = K().pan; P.heat = 9; pans(600); P.fats.oil = 10; for (const p of makePieces('cabbage', 100, 3, 90)) addPieceTo('pan', p); for (let i = 0; i < 400; i++) simulate(.25); out.wok.heat = R(P.T) + ' ' + R(S.spec.wokheat || 0) + ' ' + P.pieces.map(p => R(p.core) + '/' + R(p.brB)).join(','); }
    // レストランで提供
    { const P = K().pan; for (const x of [...P.pieces]) { P.pieces.splice(P.pieces.indexOf(x), 1); addPieceTo('plate', x); } }
    S.rest = { owned: true, seats: 4, open: true, rep: 2.5, cust: [], regulars: {}, menu: [], daySales: 0, dayCount: 0, total: 0, nextSpawn: 0 }; S.money = 0;
    S.recipes.unshift({ uid: 999, name: 'テスト炒め', sig: ['cabbage', 'tofu'], cost: 100 });
    { const L = K().plate; const res = []; const now = performance.now(); L.pieces.forEach((p, i) => { p.x = (i % 3 - 1) * 40; p.y = Math.floor(i / 3) * 30 - 20; p.rot = 0; });
      const cs = [{ name: 'A', pref: {}, order: { type: 'req', q: 1, price: 1100 } }, { name: 'B', pref: { spicy: .7 }, order: { type: 'ing', id: 'cabbage', price: 1000 } },
        { name: 'ミオ', cid: 'mio', pref: { veg: 1, rich: -.3 }, order: { type: 'menu', rid: 999, match: null, name: 'テスト炒め', price: 900 } }, { name: '黒川', cid: 'kurokawa', vip: true, pref: { strict: 1 }, order: { type: 'req', q: 2, price: 2400 } },
        { name: 'C', pref: { portion: 380, soft: 1, salty: -.4 }, order: { type: 'req', q: 9, price: 1100 } }];
      for (const c of cs) { c.arrive = now; c.patience = 1e9; S.rest.cust.push(c); const ev = evaluateDish(L.pieces, L.pool, L); serveTo(c, ev); closeModal(); res.push(S.money + '/' + R(S.rest.rep)); }
      out.rest = { serve: res.join(','), reg: Object.entries(S.rest.regulars).map(([k, g]) => k + ':' + g.visits + ':' + R(g.aff) + ':' + g.hist.map(h => h.sat).join('|')).join(','), day: S.rest.daySales + '/' + S.rest.dayCount + '/' + S.rest.total }; }
    S.recipes.shift(); S.rest.open = false;
    // スタッフ（同じ乱数で）
    { let seed = 12345; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      S.staff = []; S.applicants = [];   // 名前のかぶりよけが同じになるように
      const st = ['ad', 'school', 'scout'].map((k, i) => { const a = makeApplicant(k); a.id = 11 + i; return a; });
      const app = st.map(a => [a.name, a.age, Object.values(a.sk).join(':'), R(a.growth), a.trait, a.wage, a.hope].join('/')).join(',');
      st.forEach(hrInit);
      const hr = st.map(a => [a.pay.rate, a.track, a.want, a.shift.map(x => x ? x.join('-') : '休').join(' '), dayPay(a, 9.5), wantPay(a), R(paySat(a))].join('/')).join(',');
      const cp = R(compat(st[0], st[1])) + '/' + R(compat(st[2], st[1]));
      S.staff = st; S.inv = []; S.money = 100000; S.rest.rep = 3; S.rest.menu = [{ rid: 777, name: 'テスト', price: 900, cost: 200 }]; S.rest.daySales = 0; S.rest.dayCount = 0; S.rest.total = 0; S.rest.issues = {};
      S.recipes.unshift({ uid: 777, name: 'テスト', score: 70, cost: 200, ings: [{ id: 'cabbage', g: 150 }, { id: 'salt', g: 1 }] });
      const H = HR(); H.today = {}; for (const a of st) H.today[a.id] = { late: 0 }; restAuto().autoBuy = true;
      st[1].title = '料理長'; st[2].track = 'hall';
      const day0 = S.day; const w0 = S.weather; S.day = 3; S.weather = weatherFor(3); for (const a of st) a.role = a.role || 'all'; const wd = weekday(); const wthr = S.weather;
      simStoreHour('main', 720); simStoreHour('main', 900);
      const sim = [Math.round(S.money), S.rest.daySales, S.rest.dayCount, R(S.rest.rep), JSON.stringify(S.rest.issues), st.map(a => a.served + ':' + R(a.eval) + ':' + R((a.mastery || {})[777] || 0)).join(';')].join('/');
      autoShift('main'); const ash = st.map(a => a.shift.map(x => x ? x.join('-') : '休').join(' ')).join(',');
      out.staff = { app, hr, cp, sim, ash, wd, wthr, day: S.day };
      { const B0 = HR().stores; HR().stores = [{ id: 'st9', name: '2号店', seats: 8, rep: 2.5, open: 660, close: 1260, menu: JSON.parse(JSON.stringify(S.rest.menu)), total: 0 }];
        st[0].store = 'st9'; st[1].store = 'st9'; st[1].title = '店長'; const m1 = S.money; simStoreHour('st9', 720); simStoreHour('st9', 1140); simStoreHour('st9', 1000);
        const b = HR().stores[0]; autoShift('st9');
        out.staff.branch = [Math.round(S.money - m1), b.daySales, b.dayCount, R(b.rep), (b.issues || {}).busy || 0, (b.issues || {}).staff || 0, R(b.qsum), b.qn, b.total, st.map(a => a.served + ':' + R(a.eval)).join(';'), st.map(a => a.shift.map(x => x ? x.join('-') : '休').join(' ')).join(',')].join('/');
        HR().stores = B0; for (const a of st) a.store = 'main'; }
      S.day = day0; S.weather = w0; S.staff = []; S.recipes.shift(); S.rest.menu = []; Math.random = _mr; }
    // カフェ・バー
    { ccv = document.createElement('canvas'); document.body.appendChild(ccv); cctx = ccv.getContext('2d'); UI.speed = 1; S.spec = {}; S.cafe = null; const c = cafeState();
      let got = null; const _dr = drinkResult; drinkResult = d => { const e = evaluateDrink(d); got = [e.total, R(e.sub.taste), R(e.sub.texture), R(e.sub.aroma), R(e.sub.look), R(e.sub.tech), R(e.sub.creat), e.cls, e.match, e.name, R(d.ml), R(d.T), d.info, R(e.cost), e.c.map(R).join(',')].join('#'); };
      const res = {};
      c.mode = 'coffee'; const co = c.co; co.roastG = 20; co.heat = 7; co.roasting = true;
      for (let i = 0; i < 1400; i++) { cafeTick(.1); if (i % 30 === 0) cafeGesture(.05, 0, .5); }
      cafeAct('roast'); res.beans = [R(c.co.beans.g), R(c.co.beans.roast), R(c.co.beans.even)].join('/');
      c.co.grind = 4; for (let i = 0; i < 200 && !c.co.ground; i++) cafeGesture(.1, 0, i % 3 ? 1 : 1.5);
      res.ground = [R(c.co.ground.g), R(c.co.ground.fines)].join('/');
      c.co.stage = 'brew'; c.co.kettle = 92; UI.cafePour = true; for (let i = 0; i < 140; i++) cafeTick(.1); UI.cafePour = false; for (let i = 0; i < 1200; i++) cafeTick(.1);
      UI.cafePour = true; for (let i = 0; i < 20; i++) cafeTick(.1); UI.cafePour = false; for (let i = 0; i < 600; i++) cafeTick(.1);
      finishCoffee(); res.coffee = got;
      c.mode = 'tea'; c.te.leaf = 'tea_black'; c.te.g = 3; c.te.temp = 96; c.te.water = 200; c.te.t = 0; c.te.ex = 0; c.te.steeping = true; c.te.milk = 40;
      for (let i = 0; i < 1900; i++) { cafeTick(.1); if (i % 100 === 0) cafeGesture(.1, 0, .3); } finishTea(); res.tea = got;
      c.mode = 'bar'; c.bar = { comp: { gin: 45, tonic: 90, lime: 25 }, ice: 4, shake: 0, stir: 0, muddle: 0 }; for (let i = 0; i < 20; i++) cafeGesture(.2, 0, .3); finishCocktail(); res.gt = got;
      c.bar = { comp: { rum: 45, lime: 20, sugar: 8, mint: 3 }, ice: 4, shake: 0, stir: 0, muddle: 0 }; for (let i = 0; i < 10; i++) cafeGesture(.05, 1, 1.5); finishCocktail(); res.daiq = got;
      c.mode = 'juice'; c.bl = { comp: { strawberry: 95, milk: 100 }, prog: 0, ice: 3 }; for (let i = 0; i < 12; i++) cafeGesture(.5, 0, 1); finishJuice(); res.juice = got;
      res.spec = JSON.stringify(S.spec);
      drinkResult = _dr; ccv.remove(); ccv = null; S.cafe = null; out.cafe = res; }
    // 料理コンテスト
    { let seed = 777; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const m0 = S.money, w0 = S.wins, rep0 = S.rest.rep, own0 = S.rest.owned; S.rest.owned = true; S.rest.rep = 2; const res = [];
      const mk = (sub, cls, ingG, c0, avgQ) => ({ name: 'テスト', cls, sub, ingG, c: [c0, 0, 0, 0, 0, 0, 0, 0], match: null, avgQ, f: { meth: {} }, unsafe: [] });
      const cases = [['home', mk({ taste: 25, texture: 15, aroma: 11, look: 12, tech: 10, creat: 2 }, '定番料理', { egg: 0 }, .5, 3)],
        ['creative', mk({ taste: 22, texture: 14, aroma: 10, look: 13, tech: 11, creat: 4.5 }, '定番料理', {}, .5, 3)],
        ['egg', mk({ taste: 27, texture: 18, aroma: 12, look: 13, tech: 13, creat: 3 }, 'アレンジ料理', { egg: 120 }, .3, 3)],
        ['luxury', mk({ taste: 28, texture: 17, aroma: 13, look: 14, tech: 14, creat: 3 }, '定番料理', {}, .3, 4.6)]];
      for (const [id, ev] of cases) { S.contest = id; contestJudge(ev); closeModal(); res.push([S.money - m0, S.wins - w0, R(S.rest.rep)].join('/')); }
      out.contest = res.join('|'); S.money = m0; S.wins = w0; S.rest.rep = rep0; S.rest.owned = own0; Math.random = _mr; }
    // 農場・食材採集
    { let seed = 4242; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const day0 = S.day, w0 = S.weather, m0 = S.money, min0 = S.min, inv0 = JSON.parse(JSON.stringify(S.inv)), spec0 = JSON.parse(JSON.stringify(S.spec || {}));
      S.money = 50000; S.farm = null; const F = farmState(); const el = document.createElement('div'); document.body.appendChild(el); const log = [];
      const _rf = renderFarm; renderFarm = () => {}; const _rfg = renderForage;
      const snap = () => F.plots.map(p => p.crop ? [p.crop, R(p.grow), R(p.care), p.pest].join(':') : '-').join(',');
      S.day = 40; S.weather = weatherFor(40); S.min = 540;
      farmAct('plant', 0, 'tomato', el); farmAct('plant', 1, 'basil', el); farmAct('plant', 2, 'carrot', el); farmAct('expand', 0, null, el); farmAct('plant', 4, 'strawberry', el);
      for (let d = 0; d < 9; d++) { if (d % 3 !== 2) farmAct('waterall', 0, null, el); if (d === 1) farmAct('fert', 0, null, el); for (const [i, p] of F.plots.entries()) if (p.pest && d % 2) farmAct('pest', i, null, el);
        _farmDayRA(); S.day++; S.weather = weatherFor(S.day); log.push(snap());
        for (const [i, p] of F.plots.entries()) if (p.crop && p.grow >= CROPS[p.crop].days) { farmAct('harvest', i, null, el); log.push('H' + i + ':' + S.inv.filter(l => CROPS[l.id]).map(l => l.id + R(l.amt) + 'q' + l.q).join('/')); } }
      log.push(S.money, S.min, JSON.stringify(S.spec.farm || 0));
      S.forage = null; renderForage = () => {}; const fs = forageState(); const fl = [];
      for (const loc of ['mountain', 'shore', 'forest']) { FG.loc = loc; _rfg(el); fl.push(fs.spots[loc].map(q => (q.item || '-')).join(','));
        const c = el.querySelector('#fgCv'); c.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
        for (const q of [...fs.spots[loc], fs.spots[loc][0]]) { c.onclick({ clientX: q.x * 100 + 1, clientY: q.y * 100 - 1 }); }
        c.onclick({ clientX: 2, clientY: 2 }); }
      fl.push(fs.stamina, S.inv.filter(l => ['fukinoto', 'shiitake', 'basil', 'mint', 'wakame', 'asari', 'strawberry'].includes(l.id) && l.day === S.day).map(l => l.id + R(l.amt) + 'q' + l.q).join('/'));
      out.farm = log.join('|'); out.forage = fl.join('|');
      el.remove(); renderFarm = _rf; renderForage = _rfg; S.farm = null; S.forage = null; S.day = day0; S.weather = w0; S.money = m0; S.min = min0; S.inv = inv0; S.spec = spec0; Math.random = _mr; }
    // 釣り場
    { let seed = 99; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const day0 = S.day, w0 = S.weather, min0 = S.min, inv0 = JSON.parse(JSON.stringify(S.inv)), spec0 = JSON.parse(JSON.stringify(S.spec || {})), d0 = S.dishes;
      S.day = 100; S.weather = weatherFor(100); S.min = 540; S.bait = 6; S.dishes = 5; PTX.nextInd = { test: 1 }; const _dfz = drawFishing; drawFishing = () => {}; const el = document.createElement('div'); document.body.appendChild(el); renderFishing(el);
      const log = []; const fishes = ['aji', 'saba', 'tai', 'ayu'];
      for (const [spot, early] of [['pier', false], ['rocks', false], ['rocks', true], ['pier', false], ['river', false]]) {
        FS.spot = spot; FS.state = 'idle'; fishPress(true); fishPress(false); if (FS.state !== 'wait') { log.push('x'); continue; }
        if (early) { fishTick(.05); fishPress(true); fishPress(false); log.push('E' + FS.state); continue; }
        let n = 0; while (FS.state === 'wait' && n++ < 400) fishTick(.05);
        fishTick(.05); fishPress(true); fishPress(false);
        n = 0; while (FS.state === 'reel' && n++ < 3000) { if (FS.tension < .7) { if (!FS.reel) fishPress(true); } else if (FS.reel) fishPress(false); fishTick(.05); }
        fishPress(false); log.push([FS.fish, FS.w, FS.state, FS.result, R(FS.prog), R(FS.tension)].join(':')); }
      log.push(S.bait, S.min, S.inv.filter(l => fishes.includes(l.id) && l.day === S.day).map(l => l.id + 'q' + l.q).join('/'), R((S.spec || {}).fishing || 0));
      out.fish = log.join('|'); el.remove(); FS.state = 'idle'; PTX.nextInd = null; drawFishing = _dfz;
      S.day = day0; S.weather = w0; S.min = min0; S.inv = inv0; S.spec = spec0; S.bait = 0; S.dishes = d0; Math.random = _mr; }
    // 部位研究・解体
    { let seed = 2024; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const sv = JSON.stringify({ inv: S.inv, spec: S.spec || {}, skills: S.skills, money: S.money, min: S.min, day: S.day, tools: S.tools, research: S.research, custom: S.custom || {} });
      S.inv = []; S.spec = {}; S.skills = { knife: 0, heat: 0, taste: 0, plate: 0 }; S.money = 100000; S.min = 540; S.day = 50; S.tools.agingfridge = true; S.tools.analyzer = true;
      S.research = { parts: {}, butchery: [], dishes: [], aging: [], minces: [], labs: [] }; UI.btPrev = null;
      const log = []; const lot = id => S.inv.filter(l => l.id === id).sort((a, b) => b.uid - a.uid)[0];
      const invs = () => S.inv.map(l => [l.id, R(l.amt), l.q, R(l.fresh), l.ind ? l.ind.no + '/' + l.ind.breed + '/' + l.ind.fatMul + '/' + l.ind.tenderMul + '/' + l.ind.sex : '-', l.rem ? R(remWeight(l.rem)) + ':' + Object.keys(l.rem.parts).length : '', l.age ? l.age.days + ':' + R(l.age.lost) + ':' + !!l.age.spoiled : ''].join(',')).sort().join(';');
      const rec = r => r.err ? 'E:' + r.err : [r.total, r.meat, r.target, r.yield, r.waste, r.toxic, r.remain, r.mins, r.out.map(o => o.join(':')).join('/')].join(',');
      try {
      invAdd('beef_loin', 2, 4, 95); let b = lot('beef_loin');
      log.push(rec(autoButcher(b.uid, ['b_sirloin', 'b_fillet'], null)));
      b = S.inv.find(l => l.rem); log.push(rec(autoButcher(b.uid, Object.keys(b.rem.parts).filter(k => !isWasteKey(k)), null)));
      log.push(rec(autoButcher(lot('beef_loin').uid, ['WASTE'], null)));
      subSplit(lot('b_fillet').uid, 'b_chateau'); subSplit(lot('b_fillet').uid, 'b_chateau');
      invAdd('salmon_whole', 1, 3, 90); b = lot('salmon_whole'); log.push(rec(autoButcher(b.uid, Object.keys(lotState(b).parts).filter(k => !isWasteKey(k)), null)));
      invAdd('tuna_belly', 1, 5, 98); b = lot('tuna_belly'); log.push(rec(autoButcher(b.uid, Object.keys(lotState(b).parts).filter(k => !isWasteKey(k)), '店長', { knife: 5, kaitai: 3 })));
      log.push(invs());
      const sir = lot('b_sirloin'); sir.age = { type: 'dry', plan: 14, days: 0, startAmt: sir.amt, lost: 0 }; sir.loc = 'fridge';
      const ak = lot('t_akami'); ak.age = { type: 'fish', plan: 3, days: 0, startAmt: ak.amt, lost: 0 }; ak.loc = 'fridge';
      const ch = lot('t_chutoro'); ch.age = { type: 'fish', plan: 2, days: 0, startAmt: ch.amt, lost: 0 }; ch.loc = 'fridge';
      for (let d = 0; d < 5; d++) { decayDay(); S.day++; } let fa = finishAge(ak); log.push([fa.name, fa.out, fa.lost, fa.trim, fa.spoiled].join(','));
      for (let d = 0; d < 20; d++) { decayDay(); S.day++; } fa = finishAge(sir); log.push([fa.name, fa.out, fa.lost, fa.trim, fa.spoiled].join(',')); fa = finishAge(ch); log.push([fa.name, fa.out, fa.lost, fa.trim, fa.spoiled].join(','));
      for (const id in S.custom) log.push(id + ':' + ING[id].name + ':' + ING[id].taste.map(R).join('/') + ':' + R(ING[id].agedTender) + ':' + JSON.stringify(ING[id].mixComp));
      log.push(invs());
      const ot = lot('t_otoro'); const ap = apprText(ot, .2); log.push([ap.look, ap.smell, ap.touch, ap.use, R(ap.est.fat), R(ap.est.ten), R(ap.est.col), R(ap.est.fr)].join(','));
      const tp = trueProps(lot('b_ribloin')); log.push([R(tp.fat), R(tp.water), R(tp.protein), R(tp.coll), R(tp.tender), R(tp.umami), tp.sp].join(','));
      const agId = Object.keys(S.custom).find(k => k.includes('sirloin')); if (agId && lot(agId)) { const tp2 = trueProps(lot(agId)); log.push([R(tp2.fat), R(tp2.tender), R(tp2.umami)].join(',')); }
      log.push(S.min, JSON.stringify(S.spec), R(S.skills.knife), S.research.butchery.length);
      out.parts = log.join('|');
      } catch (e) { out.parts = 'ERR ' + e.stack + ' LOG ' + log.join('|'); }
      const cust = S.custom; const o = JSON.parse(sv); for (const id in cust) if (!o.custom[id]) delete ING[id];
      Object.assign(S, { inv: o.inv, spec: o.spec, skills: o.skills, money: o.money, min: o.min, day: o.day, tools: o.tools, research: o.research, custom: o.custom }); UI.btPrev = null; Math.random = _mr; }
    // 牧場・養殖場
    { let seed = 777; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const sv = { inv: S.inv, spec: S.spec || {}, money: S.money, min: S.min, day: S.day, uidc: S.uidc, staff: S.staff, ranch: S.ranch, aqua: S.aqua, prod: S.prod, processing: S.processing, custom: S.custom, weather: S.weather };
      const _r = render, _rt = renderTop, _sv = save, _t = toast; render = () => {}; renderTop = () => {}; save = () => {}; toast = () => {};
      S.inv = []; S.spec = {}; S.money = 10000000; S.min = 540; S.day = 40; S.uidc = 1000; S.staff = []; S.ranch = null; S.aqua = null; S.prod = null; S.processing = []; S.custom = {}; S.weather = weatherFor(S.day);
      const log = [];
      try {
      const R0 = ranchState(); for (const h of ['cowshed', 'henhouse', 'sheepfold', 'pigsty']) R0.fac[h] = { lv: 1, dirt: 0 }; for (const k of ['pasture', 'autowater', 'milker', 'beehive']) R0.fac[k] = { lv: 1 };
      R0.feed = { hay: 150, mix: 150, layer: 60 };
      const buyA = (sp, bk, sx, ad) => { const B = RSP[sp].breeds[bk]; const price = ad ? Math.round(B.price * 1.6) : B.price; S.money -= price; const T = RSP[sp]; const a = makeAnimal(sp, bk, ad ? { sex: sx, age: T.stages[3], w: B.maxW * .88, buyCost: price } : { sex: sx, w: lerp(T.w0, B.maxW, .12), buyCost: price }); if (ad && sx === '♀') { if (T.milk && B.milk) a.milkPend = Math.round(B.milk * (sp === 'cattle' ? 2200 : 700)); if (T.egg) a.eggPend = 1; } R0.animals.push(a); prodLog({ kind: 'buy', name: `${B.name}${sx}`, cost: B.price }); return a; };
      const cow = buyA('cattle', 'holstein', '♀', 1), wag = buyA('cattle', 'kuroge', '♂', 1), h1 = buyA('chicken', 'boris', '♀', 1), h2 = buyA('chicken', 'cochin', '♀', 1), rooster = buyA('chicken', 'boris', '♂', 1), sheep = buyA('sheep', 'suffolk', '♀', 1), pigF = buyA('pig', 'duroc', '♀', 0), pigM = buyA('pig', 'duroc', '♂', 1);
      pigM.lastFeed = 'grain'; R0.feed.grain = 80; wag.lastFeed = 'mix';
      const A0 = aquaState(); const buyF = k => { const D0 = AQF[k]; S.money -= D0.price; A0.facs.push({ id: nid(), type: k, up: {}, T: (D0.water === 'fresh' || (D0.land && k !== 'shrimppond')) ? POND_T[season()] : SEA_T[season()], wq: 92, o2: 95, lot: null, bought: S.day }); return A0.facs[A0.facs.length - 1]; };
      const pond = buyF('pond'), cage = buyF('cage'), raft = buyF('raft'); pond.up.heater = 1; A0.feed = { fishpellet: 400 };
      const stock = (f, k, n) => { const S0 = AQS[k]; const own = Math.min(A0.seedStock[k] || 0, n); const c = (n - own) * S0.seed; S.money -= c; A0.seedStock[k] = (A0.seedStock[k] || 0) - own; f.lot = { no: `${k.toUpperCase().slice(0, 3)}-${String(S.day).padStart(3, '0')}-${String(nid()).slice(-3)}`, sp: k, count: n, w: S0.w0, health: 90, age: 0, age0: 0, gm: clamp(1 + (Math.random() - .5) * .16, .88, 1.12), lastFeed: S0.feed || null, cost: c, hist: [], qAcc: 0, fatAcc: 0, start: S.day, seedOwn: own }; f.wq = Math.max(f.wq || 90, 85); prodLog({ kind: 'aqua', name: `${S0.name}（種苗投入）`, qty: `${n.toLocaleString()}`, cost: c, info: own ? `自家種苗${own}` : '購入' }); addSpec('aqua', 3); };
      stock(pond, 'trout', 180); stock(cage, 'madai', 240); stock(raft, 'oyster', 2400);
      // ニワトリを繁殖
      h1.preg = { due: S.day + RSP.chicken.gest, sire: rooster.id, breed: h1.breed, gm: rooster.gm };
      const aSum = () => R0.animals.map(a => [a.id, a.sp, a.sex, a.age, Math.round(a.w * 1000), R(a.health), R(a.stress), Math.round(a.milkPend || 0), a.eggPend || 0, a.sick ? a.sick.name : '', a.preg ? a.preg.due : '', R(a.wool || 0), R(a.cost || 0), a.hist.length ? a.hist[a.hist.length - 1].join('/') : ''].join(',')).join(';');
      const fSum = () => A0.facs.map(f => [f.type, f.T, R(f.wq), R(f.o2), f.lot ? [f.lot.no, f.lot.count, R(f.lot.w), R(f.lot.health), R(f.lot.cost), R(f.lot.qAcc), harvestable(f.lot), aqStage(f.lot), f.lot.hist.length ? f.lot.hist[f.lot.hist.length - 1].join('/') : ''].join(':') : '-'].join(',')).join(';');
      for (let d = 0; d < 20; d++) {
        S.weather = weatherFor(S.day);
        if (d % 3 !== 2) ranchAct('careall'); if (d === 2) ranchAct('grazeall'); if (d === 1) collectMilk(false); if (d === 3) collectEggs(false); if (d === 5) rnAct('pet'); if (d === 6) rnAct('omakase'); if (d === 8) rnAct('collect');
        if (d % 2 === 0) for (const f of A0.facs) if (f.lot && AQS[f.lot.sp].feed && f.lot.fedDay !== S.day) aqFeed(f, true); if (d % 4 === 1) for (const f of A0.facs) aqWater(f);
        const n1 = ranchDay(), n2 = aquaDay(); log.push(n1.length + n2.length);
        if (d === 9 || d === 19) { log.push(aSum()); log.push(fSum()); }
        S.day++;
      }
      log.push(Math.round(R0.honey)); collectHoney(false);
      const mr = slaughter(pigM); log.push([mr.out.join('/'), mr.sale, mr.fee, mr.q, mr.ind.grade, mr.ind.fatMul, mr.ind.tenderMul, mr.ind.cost].join(','));
      const mr2 = slaughter(wag); log.push([mr2.out.join('/'), mr2.sale, mr2.fee, mr2.q, mr2.ind.grade, mr2.ind.fatMul, mr2.ind.tenderMul].join(','));
      shearAll();
      for (const f of A0.facs) if (f.lot) { const hv = harvestable(f.lot); log.push(f.type + ':' + hv); if (hv > 0) log.push(aqHarvest(f, Math.min(hv, 30), f.type === 'cage' ? 'sell' : 'inv')); }
      const ml = S.inv.find(l => ING[l.id] && ING[l.id].milkFat && l.amt >= 100);
      if (ml) { const l = ml, k = 'ch_7'; const I = ING[l.id]; const g = Math.round(l.amt * (.09 + I.milkFat / 120)); const base = ING.cheese; const fat = I.milkFat; const age = 7; const id = `ch_${l.id.replace('rm_', '')}_${age}`;
        if (!ING[id]) { const t = base.taste.slice(); t[4] *= .6 + age * .05; t[6] *= .7 + fat / 8; t[7] *= .6 + age * .04 + (I.taste[7] || 0); t[1] *= age ? 1 : .6; S.custom[id] = Object.assign(JSON.parse(JSON.stringify(base)), { id, name: `自家製${age ? `熟成${age}日` : 'フレッシュ'}チーズ（${I.name.replace(/自家製|（|）/g, '')}）`, taste: t, shops: [], price: 0, tier: 9, alias: 'cheese', water: age ? .38 : .58, shelf: age ? 40 : 7 }); registerCustom(); ING_SPR[id] = 'cheese'; }
        const q = clamp(l.q, 1, 5); S.processing.push({ out: id, amt: g, q, ready: S.day + 7 - 1 }); S.inv.splice(S.inv.indexOf(l), 1); S.min += 30; addSpec('ranch', 4); prodLog({ kind: 'milk', name: `${ING[id].name}（仕込み）`, qty: `${g}g`, q, info: `原料 ${I.name} ${Math.round(l.amt)}ml` });
        log.push(id + ':' + ING[id].name + ':' + ING[id].taste.map(R).join('/') + ':' + g);
        S.day += 6; for (const pr of S.processing.slice()) if (pr.ready <= S.day + 1) { invAdd(pr.out, pr.amt, pr.q, 100, ING[pr.out]?.store || 'fridge'); S.processing.splice(S.processing.indexOf(pr), 1); } }
      log.push(S.inv.map(l => [l.id, R(l.amt), l.q, R(l.fresh), l.loc, l.ind ? [l.ind.no, l.ind.grade, R(l.ind.fatMul), R(l.ind.tenderMul), R(l.ind.yolk || 0), R(l.ind.wMul || 0)].join('/') : '-'].join(',')).sort().join(';'));
      log.push(S.money, S.min, JSON.stringify(S.spec), S.uidc);
      log.push(S.prod.hist.map(h => [h.day, h.kind, h.name, h.qty || '', h.q || 0, h.cost != null ? h.cost : '', h.feed || '', h.info || ''].join(',')).join(';'));
      } catch (e) { log.push('ERR ' + e.stack); }
      out.ranch = log.join('|');
      for (const id in S.custom) if (!sv.custom || !sv.custom[id]) delete ING[id];
      Object.assign(S, sv); render = _r; renderTop = _rt; save = _sv; toast = _t; Math.random = _mr; }
    // 食品工場
    { let seed = 4242; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const sv = { inv: S.inv, money: S.money, min: S.min, day: S.day, uidc: S.uidc, staff: S.staff, factory: S.factory, biz: S.biz, recipes: S.recipes, prodNotes: S.prodNotes, custom: S.custom };
      const _r = render, _rt = renderTop, _sv = save, _t = toast; render = () => {}; renderTop = () => {}; save = () => {}; toast = () => {};
      S.inv = []; S.money = 100000000; S.min = 540; S.day = 40; S.uidc = 3000; S.staff = []; S.factory = null; S.biz = { sales: 0, profit: 0, ar: [] }; S.prodNotes = []; S.custom = {};
      const log = []; const Rr = v => Math.round(v * 1000) / 1000;
      try {
        const F = FS2(); F.unlocked = true; const sz = FCFG.sizes.m; fspend('capex', sz.price); F.size = 'm'; F.clock = nowT();
        F.customers = FCUST0.map(([n, t, d], i) => ({ id: 'C' + (i + 1), name: n, type: t, dist: d, trust: 30, status: i < 1 ? 'active' : 'none' }));
        F.brands.push({ id: fNewId('BR'), name: F.name.replace('工場', '') + 'フーズ', color: '#c0392b', concept: '家庭的', target: 'ファミリー', logo: '★', aware: 5, trust: 30, pop: 10, repeat: 10 }); F.workers = 4; flog(`${sz.name}「${F.name}」を建設`);
        F.customers[1].status = 'active'; F.customers[4].status = 'active';
        for (const k of ['mixer', 'fermenter', 'former', 'oven', 'cooler', 'packer', 'qc', 'mincer', 'blastfreezer', 'shipping']) { fspend('capex', FEQ[k].price); F.eq[k] = { lv: 1, cond: 1, broken: false }; }
        F.eq.oven.lv = 2; F.eq.mixer.lv = 3; F.eq.packer.lv = 2;
        const p1 = newProduct('bread'); const p2 = newProduct('hamburg'); curVer(p2).params.heat = 170;
        const e0 = evalVer(p2, curVer(p2)); log.push([e0.score, e0.safe, e0.cost, e0.shelf, Object.values(e0.ax).map(Rr).join('/')].join(','));
        cloneVer(p2, '加熱を上げた'); curVer(p2).params.heat = 205; curVer(p2).ings[0].g = 115; curVer(p2).final = true; curVer(p1).final = true; p1.design.logo = '国産小麦';
        p1.versions[0].pack.type = 'box';
        for (const p of [p1, p2]) for (const v of p.versions) { const e = evalVer(p, v); log.push([p.id, v.v, e.score, e.safe, e.cost, e.shelf, Object.values(e.ax).map(Rr).join('/')].join(',')); }
        const r = { uid: 77, name: 'テスト煮込み', score: 80, cost: 300, ings: [{ id: 'beef', g: 120 }, { id: 'onion', g: 80 }, { id: 'salt', g: 2 }, { id: 'water', g: 100 }], match: null };
        const p3 = productFromRecipe(r, 'retort'); { const e = evalVer(p3, curVer(p3)); log.push([p3.id, p3.tpl, FTPL[p3.tpl].content, FTPL[p3.tpl].basePrice, e.score, e.safe, e.cost, e.shelf, FTPL[p3.tpl].steps.map(s => s.n + (s.p ? ':' + s.p.key + s.p.def : '')).join('/')].join(',')); }
        for (const [id, a] of [['bflour', 100000], ['water', 0], ['milk', 10000], ['yeast', 1500], ['sugar', 5000], ['salt', 800], ['butter', 5000], ['mince', 30000], ['onion', 8000], ['egg', 300], ['pepper', 200]]) if (a) rawAdd(id, a, id === 'butter' ? 4 : 3, null);
        F.procure = F.procure || {}; F.po = F.po || []; F.oem = F.oem || []; F.procure.salt = { on: true, min: 1500, qty: 5000, sup: 'premium' };
        F.jobs.push({ id: fNewId('J'), pid: p1.id, ver: 1, mode: 'reserve', qty: 120, done: 0, day: S.day, status: 'waiting' });
        F.jobs.push({ id: fNewId('J'), pid: p2.id, ver: 2, mode: 'reserve', qty: 300, done: 0, day: S.day, status: 'waiting', prio: 'high', due: S.day + 3 });
        p1.auto = { on: true, min: 40, qty: 50 };
        fspend('capex', FVEH.small.price); F.vehicles.push({ id: fNewId('V'), type: 'small', cond: 1 }); fspend('capex', FVEH.freezer.price); F.vehicles.push({ id: fNewId('V'), type: 'freezer', cond: .9 });
        F.sched[weekday() === 6 ? 0 : weekday() + 1].push({ pid: 'maint', qty: 0 });
        for (let d = 0; d < 7; d++) {
          S.min = 900; factoryTick(false); S.min = 1200; factoryTick(false);
          const offers = F.orders.filter(o => o.status === 'offer'); if (offers[0]) offers[0].status = 'accepted';
          for (const o of F.orders.filter(o => o.status === 'accepted')) { const e = d % 2 ? extShip(o) : shipOrder(o, autoVeh(o)); log.push(d + ':' + o.id + ':' + (e || 'ok')); }
          if (d === 3 && F.batches.length) log.push('recall:' + (recallLot(F.batches[F.batches.length - 1].id) || 'ok'));
          if (d === 2) { const of = F.oem.find(o => o.status === 'offer'); if (of) { acceptOem(of); log.push('oem:' + of.id + ':' + of.tpl); } }
          // 一日の締め（Unity の Factory.BeforeEndDay / AfterEndDay と同じ順）
          const B = S.biz; const m0 = B.m0 != null ? B.m0 : S.money; factoryTick(true); S.day++; S.min = 540;
          B.profit += S.money - m0; factoryDay(); B.m0 = S.money;
          for (const x of B.ar.filter(x => !x.paid && x.due <= S.day)) { S.money += x.amt; x.paid = S.day; } B.ar = B.ar.filter(x => !x.paid || x.paid > S.day - 30);
          log.push(S.money);
        }
        const W = s => s.replace(/⚠ /g, '注意：');
        log.push(F.batches.map(b => [b.id, b.pid, b.ver, b.made, b.produced, b.accepted, b.rejected, b.rework, b.rank, b.score, b.safe, b.q, b.cost, b.exp, b.alert || '', b.recalled || '', b.recs.map(x => x.ok).join('/'), b.lots.map(l => l.lot + ':' + Rr(l.amt)).join('/')].join(',')).join(';'));
        log.push(F.wh.map(l => [l.lot, l.pid, l.qty, l.rank, l.made, Rr(l.fresh), l.exp].join(',')).join(';'));
        log.push(F.quarantine.map(q => [q.lot, q.rej, q.rework, q.unsafe, q.rank, q.why || ''].join(',')).join(';'));
        log.push(F.orders.map(o => [o.id, o.cust, o.pid, o.qty, o.price, o.due, o.status, o.delivered || 0, o.revenue || 0].join(',')).join(';'));
        log.push(F.deliveries.map(d => [d.id, d.order, d.qty, d.cost, d.status, d.arrive, d.events.join('/')].join(',')).join(';'));
        log.push(F.jobs.map(j => [j.id, j.pid, j.mode, j.qty, j.done, j.status, j.block || '', j.auto ? 1 : 0].join(',')).join(';'));
        log.push(F.lines.map(L => [L.id, L.status, L.msg, L.batch ? L.batch.id + ':' + Rr(L.batch.prog) + ':' + Rr(L.batch.mins) : '-'].join(',')).join(';'));
        log.push(Object.keys(F.raw).map(id => id + ':' + Rr(rawAmt(id))).join(';'));
        log.push(F.customers.map(c => [c.id, Rr(c.trust), c.sales || 0].join(',')).join(';'));
        log.push(F.brands.map(b => [b.id, Rr(b.aware), Rr(b.trust), Rr(b.pop), b.sales || 0].join(',')).join(';'));
        log.push(F.oem.map(o => [o.id, o.co, o.tpl, o.qty, o.due, o.reward, o.status].join(',')).join(';'));
        log.push(Object.entries(F.fin).map(([k, v]) => k + ':' + Rr(v)).join(';'));
        log.push(F.daily.map(d => [d.day, d.sales, d.cost].join(',')).join(';'));
        log.push(S.biz.ar.map(a => [a.amt, a.due, a.paid || ''].join(',')).join(';'), Rr(S.biz.profit), F.seq, S.uidc, S.money);
        log.push(F.log.map(l => l.day + ' ' + W(l.t)).join(';'));
        log.push(S.prodNotes.map(n => n.replace('🏭', '工場：')).join(';'));
        log.push(F.products.map(p => [p.id, p.made, p.sold, Rr(p.pop)].join(',')).join(';'));
      } catch (e) { log.push('ERR ' + e.stack); }
      out.factory = log.join('|');
      for (const k in FTPL) if (/^orig_/.test(k)) delete FTPL[k];
      Object.assign(S, sv); render = _r; renderTop = _rt; save = _sv; toast = _t; Math.random = _mr; }
    // 市場・会社経営
    { let seed = 5151; const _mr = Math.random; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      const sv = { inv: S.inv, money: S.money, min: S.min, day: S.day, weather: S.weather, uidc: S.uidc, staff: S.staff, factory: S.factory, biz: S.biz, recipes: S.recipes, mkt: S.mkt, corp: S.corp, personal: S.personal };
      const rt0 = S.rest.total, ro0 = S.rest.owned;
      const _r = render, _rt = renderTop, _sv = save, _t = toast, _st = window.setTimeout; render = () => {}; renderTop = () => {}; save = () => {}; toast = () => {}; window.setTimeout = () => 0;
      S.inv = []; S.money = 5000000; S.min = 540; S.day = 41; S.weather = weatherFor(41); S.uidc = 5000; S.staff = []; S.factory = null; S.biz = null; S.mkt = null; S.corp = null; S.personal = null;
      S.recipes = [{ uid: 1, name: 'テスト唐揚げ', score: 82, cost: 150, ings: [] }]; S.rest.total = 3000000; S.rest.owned = false;
      const log = []; const Rr = v => Math.round(v * 1000) / 1000;
      const dish = n => { for (let i = 0; i < n; i++) S.inv.push({ uid: nid(), id: 'chicken', amt: 1, q: 3, fresh: 100 - i, loc: 'fridge', day: S.day, dish: { name: 'テスト唐揚げ', w: 180 } }); };
      const listIt = (l, mk, qty, price, policy, carry) => { const M = MK(); const genre = lotGenre(l), q = lotQuality(l), cost = lotCost(l), u = lotUnit(l); const ref = refPrice(genre, q, cost, u.g); const rk = MCFG.ranks[M.contracts[mk].rank]; if (M.list.filter(x => x.mk === mk && x.qty > 0).length >= rk.slots) return 'full';
        qty = Math.max(1, qty); let src; if (l.dish) { const same = S.inv.filter(y => y.dish && y.dish.name === l.dish.name).slice(0, qty); qty = same.length; src = JSON.parse(JSON.stringify(same[0])); S.inv = S.inv.filter(y => !same.includes(y)); } else { qty = Math.min(qty, u.n); const pack = u.pack || 1; invTake(l.id, qty * pack); src = { id: l.id, q: l.q, pack }; }
        if (carry) { S.min += MCFG.carryMin; M.visited[S.day] = M.visited[S.day] || {}; M.visited[S.day][mk] = 1; } else { S.money -= MCFG.ship; bizBook('小売・販売', -MCFG.ship, '市場への配送費', 'sell'); }
        const I = ING[l.id] || {}; const decay = l.dish ? 30 : /^fp_/.test(l.id) ? 4 : Math.max(2, 100 / ((I.shelf || 7) * 1.1));
        M.list.push({ id: nid(), mk, key: mk + ':' + (l.dish ? l.dish.name : l.id), name: l.dish ? l.dish.name : I.name + (u.pack ? `（${u.label}）` : ''), genre, q, cost, ref, price: Math.max(10, price || ref), fresh: l.fresh, decay, qty, sold: 0, policy, brand: brands()[0].id, src, day: S.day, lot: l.lot || null }); return 'ok'; };
      const contract = mk => { const M = MK(); const f = MCFG.ranks[1].fee; S.money -= f; bizBook('小売・販売', -f, '市場契約費', 'cost'); M.contracts[mk] = { rank: 1, since: S.day }; };
      const ad = (k, d, mk) => { const M = MK(); const v = MEDIA[k], c = v[1] * d; S.money -= c; bizBook('ブランド', -c, `広告：${v[0]}`, 'sell'); const B = brands()[0]; B.aware = clamp(B.aware + v[2] * 8 * Math.sqrt(d), 0, 100); M.ads.push({ id: nid(), media: k, brand: B.id, from: S.day, until: S.day + d - 1, mk: mk || null, age: v[3], pref: null, power: v[2], cost: c }); };
      const promo = (t, mk, v, d) => { const M = MK(); if (t === 'sample') { const c = 300 * d; S.money -= c; bizBook('ブランド', -c, '試食・サンプル配布', 'sell'); } const prev = Object.entries(M.stats).filter(([k]) => +k >= S.day - 7 && +k < S.day).reduce((a, [, x]) => a + Object.values(x).reduce((s2, v2) => s2 + v2.rev, 0), 0) / 7; M.promos.push({ id: nid(), type: t, brand: brands()[0].id, mk: mk || null, v, from: S.day, until: S.day + d - 1, base: Math.round(prev) }); };
      try {
        const M = MK(); ensureBrand(); BZ();
        invAdd('tomato', 2000, 3, 95); invAdd('egg', 30, 3, 90); dish(6);
        contract('std'); contract('event'); { const c = M.contracts.std; const f = MCFG.ranks[c.rank + 1].fee; S.money -= f; bizBook('小売・販売', -f, '市場ランクアップ', 'cost'); c.rank++; }
        log.push(listIt(S.inv.find(l => l.dish), 'std', 4, 0, 'keep', true));
        log.push(listIt(S.inv.find(l => l.id === 'tomato'), 'event', 3, 300, 'return', false));
        log.push(listIt(S.inv.find(l => l.id === 'egg'), 'std', 10, 0, 'discard', true));
        ad('sns', 5, null); promo('sale', 'std', 15, 3);
        for (const L of M.list) { const f = forecast(L); log.push([L.id, f.n, f.lo, f.hi, f.rev, f.profit, f.left, f.acc].join(',')); }
        for (let d = 0; d < 34; d++) {
          if (d % 3 === 1) { dish(5); log.push('list' + d + ':' + listIt(S.inv.find(l => l.dish), d % 2 ? 'std' : 'event', 5, 0, d % 2 ? 'keep' : 'return', d % 3 === 0)); invAdd('tomato', 600, 3, 95); log.push(listIt(S.inv.find(l => l.id === 'tomato'), 'std', 3, 0, 'keep', true)); }
          for (const m of [700, 1000, 1300]) { S.min = m; marketTick(false); }
          if (d === 2) log.push('found:' + foundCompany({ name: '株式会社テスト', logo: 'T', form: '株式会社', hq: '自宅', rep: 'あなた', officers: [], cap: 2000000, salary: 200000 }));
          if (d === 3) for (const [k, v] of [['invest', 100000], ['lendToCorp', 50000], ['repayOwner', 20000], ['dividend', 10], ['lendToOwner', 30000], ['sellAsset', 5000]]) log.push(k + ':' + (corpTransfer(k, v) || 'ok'));
          if (d === 4) { for (const [b, o] of [['megumi', { who: 'corp', purpose: 'equip', amt: 1000000, months: 36, type: 'fixed', plan: 'good', collateral: false, guarantee: false }], ['cho', { who: 'corp', purpose: 'op', amt: 500000, months: 12, type: 'var', plan: 'ok', collateral: true, guarantee: true }], ['sakura', { who: 'personal', purpose: 'op', amt: 300000, months: 12, type: 'fixed', plan: 'good', collateral: true, guarantee: true }], ['megumi', { who: 'corp', purpose: 'op', amt: 50000000, months: 60, type: 'fixed', plan: 'none', collateral: false, guarantee: false }]]) { const s = borrow(b, o); log.push(['loan', b, s.ok, s.rate, s.monthly, s.score, s.need, s.why].join(',')); } }
          if (d === 5) log.push('inv:' + (outsideInvest(10, 1500000) || 'ok'));
          if (d === 8) { const L = M.list.find(l => l.qty > 0); if (L) { returnLot(L); log.push('ret:' + L.id); } }
          if (d === 12) { promo('coupon', null, 0, 4); promo('sample', 'std', 0, 2); ad('tv', 2, 'std'); }
          if (d === 20) { const B = BZ(); log.push('pre:' + (prepay(B.loans[0], 100000, false) || 'ok')); log.push('ref:' + (refinance(B.loans[B.loans.length - 1], 'sakura') || 'ok')); }
          marketDay(); S.day++; S.min = 540; S.weather = weatherFor(S.day); monthlyClose();
          log.push(S.money);
        }
        const B = BZ(); const C = S.corp; const P = S.personal;
        log.push(M.list.map(L => [L.id, L.mk, L.key, L.name, L.genre, L.q, Rr(L.cost), Rr(L.ref), L.price, Rr(L.fresh), Rr(L.decay), L.qty, L.sold, L.policy].join(',')).join(';'));
        log.push(Object.keys(M.stats).sort((a, b) => a - b).map(d => d + '=' + Object.entries(M.stats[d]).map(([k, x]) => [k, x.n, x.rev, x.fee, Rr(x.cost), x.price, x.q].join(',')).join('/')).join(';'));
        log.push(Object.entries(M.rev).map(([k, r]) => [k, r.n, r.sum, Rr(r.buzz), r.recent.map(x => x.day + x.mk + x.age + x.star + x.text).join('/')].join(',')).join(';'));
        log.push(M.hist.map(h => h.day + h.t).join(';'));
        log.push(brands().map(b => [b.id, b.name, Rr(b.aware), Rr(b.trust), Rr(b.pop), b.sales || 0, Object.entries(b.region || {}).map(([k, v]) => k + Rr(v)).join('/'), Object.entries(b.genre || {}).map(([k, v]) => k + Rr(v)).join('/')].join(',')).join(';'));
        log.push(M.npcs.reduce((a, n) => a + n.bought, 0), M.npcs.slice(0, 6).map(n => [n.age, n.budget, n.like, n.dislike, n.taste, Rr(n.ps), Rr(n.qc), n.purpose, n.bought, Object.entries(n.trust).map(([k, v]) => k + Rr(v)).join('/'), Object.entries(n.last).map(([k, v]) => k + v).join('/')].join(',')).join(';'));
        log.push(M.ads.map(a => [a.id, a.media, a.from, a.until, a.mk || '', a.age || '', a.cost].join(',')).join(';'), M.promos.map(p => [p.id, p.type, p.mk || '', p.v, p.from, p.until, p.base].join(',')).join(';'));
        log.push(genComp('std').map(c => [c.name, c.price, c.q, Rr(c.ref), c.seller].join(',')).join(';'));
        log.push([B.sales, B.taxPaid, Rr(B.credit), B.mdays].join(','), B.ledger.slice(0, 80).map(l => [l.day, l.div, l.amt, l.note, l.kind].join(',')).join(';'));
        log.push(B.months.map(m => [m.day, m.rev, m.cogs, m.labor, m.sell, m.cost, m.interest, m.tax, m.op, m.net, Object.keys(m.divs).join('/')].join(',')).join(';'), Object.entries(B.month).map(([k, m]) => k + ':' + ['rev', 'cogs', 'labor', 'sell', 'cost'].map(x => m[x] || 0).join('/')).join(';'));
        log.push([...B.loans, ...(P ? P.loans : [])].map(l => [l.id, l.bank, l.who, l.amt, Rr(l.bal), Rr(l.rate), l.type, l.months, l.monthly, l.paid, l.late].join(',')).join(';'));
        log.push(C ? [C.name, C.cap, Rr(C.retained || 0), C.ownerLoan || 0, C.loanToOwner || 0, C.salary, C.shares.map(s => s.name + s.pct).join('/')].join(',') : '', P ? [Rr(P.money), P.taxPaid].join(',') : '');
        log.push(S.money, S.uidc, S.inv.map(l => [l.id, Rr(l.amt), l.q, Rr(l.fresh), l.dish ? l.dish.name : ''].join(',')).join(';'));
      } catch (e) { log.push('ERR ' + e.stack); }
      out.market = log.join('|');
      Object.assign(S, sv); S.rest.total = rt0; S.rest.owned = ro0; render = _r; renderTop = _rt; save = _sv; toast = _t; window.setTimeout = _st; Math.random = _mr; }
    { const sv = { money: S.money, inv: S.inv, login: S.login, day: S.day }; const _sv = save; save = () => { };
      S.inv = []; S.money = 0; S.login = null; const log = [];
      for (const dd of [1, 61]) { S.day = dd; for (let i = 0; i < 7; i++) { lbState().last = 'x'; const d = lbClaim(); log.push(d + ':' + S.money + ':' + lbLabel(d)); } }
      log.push(S.inv.map(l => [l.id, l.amt, l.q, l.fresh].join(',')).join(';'), JSON.stringify([S.login.step, S.login.total]));
      out.login = log.join('|'); Object.assign(S, sv); save = _sv; }
    { const sv = { dishes: S.dishes, ro: S.rest.owned, money: S.money, q: S.quest, day: S.day }; const qs = [];
      for (const [dd, ro, ds] of [[1, false, 0], [2, true, 10], [7, true, 3], [30, false, 6], [123, true, 9]]) { S.rest.owned = ro; S.dishes = ds; qs.push(dd + ':' + questPick(dd).join(',')); }
      S.day = 5; S.quest = null; S.money = 0; S.rest.owned = true; S.dishes = 10; questState(); for (const it of S.quest.list) { const d = questDef(it.id); if (d.ev !== 'list') questEv(d.ev, d.n); }
      qs.push(S.quest.list.map(x => x.id + '=' + questProg(x)).join(','), S.quest.list.map((x, i) => questClaim(i) ? 1 : 0).join(''), S.money);
      { const c = cafeState(); const sv2 = c.case, m1 = S.money, d1 = S.rest.daySales; c.case = [{ name: 'a', match: 'mitarashi', score: 64, price: 800 }, { name: 'b', match: 'dorayaki', score: 91, price: 1050 }]; const pays = [caseSell(null), caseSell(null), caseSell(null)];
        out.showcase = [0, 40, 64, 99].map(casePrice).join(',') + '|' + pays.join(',') + '|' + (S.money - m1) + '|' + ['mitarashi', 'dorayaki', 'shortcake', 'crepe', 'karaage'].map(id => (isSweetRecipe(id) ? 1 : 0) + '' + (isWagashi(id) ? 1 : 0)).join(','); c.case = sv2; S.money = m1; S.rest.daySales = d1; }
      { const si = S.inv, sd = S.discovered, sf = ccSoonIds; S.inv = [['egg', 6, 100], ['rice', 400, 100], ['onion', 2, 100], ['chicken', 300, 100], ['soy', 500, 100], ['sugar', 500, 100], ['salt', 500, 100], ['oil', 500, 100], ['flour', 200, 100], ['milk', 500, 100], ['butter', 100, 20], ['pork', 300, 100]].map(([id, amt, fresh], i) => ({ uid: 9000 + i, id, amt, fresh, loc: 'fridge', q: 2, day: 1 }));
        S.discovered = { oyakodon: 70, tamagoyaki: 55 }; ccSoonIds = () => new Set(); const L = ccList();
        out.cancook = L.now.map(x => x.r.id).join(',') + '|' + L.one.map(x => x.r.id + ':' + x.miss[0]).join(','); S.inv = si; S.discovered = sd; ccSoonIds = sf; }
      { const C = [{ chicken: 160, soy: 10, oil: 5 }, { broccoli: 90, salt: 1 }, { rice: 150 }, { egg: 100, sugar: 5 }, { tomato: 80 }, { salmon: 70 }, { nori: 3, rice: 120 }, { umeboshi: 10 }];
        const it = (c, sc) => ({ comp: c, score: sc, w: Object.values(c).reduce((a, b) => a + b, 0) });
        const sets = [[[0, 72], [1, 68], [2, 60]], [[3, 55], [4, 80]], [[5, 90], [6, 61], [7, 60], [1, 40]], [[2, 60], [7, 60]]];
        const rs = sets.map((st, i) => { const r = btScore(st.map(([k, sc]) => it(C[k], sc)), ['m', 's', 'l', 'm'][i]); return [r.total, r.combo, r.color, r.amount, r.types.join('/'), btPrice(r.total, r.W)].join(':'); });
        const sr = S.rest.rep; S.rest.rep = 3; const os = []; for (let d = 1; d <= 12; d++) { const o = btMakeOrder(d); os.push(o ? o.n + '@' + o.due + o.who + o.kind : '-'); } for (let d = 60; d <= 75; d++) { const o = btMakeOrder(d); os.push(o ? o.n + o.kind : '-'); } S.rest.rep = sr;
        const sh = { shelf: [{ box: 'm', price: 1000, W: 520, hues: [0, 2, 6], types: ['main'] }, { box: 's', price: 800, W: 300, hues: [0, 0], types: ['staple'] }, { box: 'l', price: 1500, W: 720, hues: [1, 2, 3], types: [] }] };
        const dp = ['office', 'school', 'hanami', 'undokai'].map(k => { const P = btDeliverPlan(sh, { n: 2, kind: k }); return P.idx.join('') + ':' + P.pay + ':' + P.fit; }).join(',');
        out.bento = C.map(c => btTypes(c).join('/') + '#' + btHue(c)).join(',') + '|' + rs.join(',') + '|' + os.join(',') + '|' + dp; }
      out.quest = qs.join('|'); Object.assign(S, { dishes: sv.dishes, money: sv.money, quest: sv.q, day: sv.day }); S.rest.owned = sv.ro; }
    { const sv = { ro: S.rest.owned, dishes: S.dishes, money: S.money, ach: S.ach, day: S.day, wins: S.wins }; const as = [];
      for (const [ds, mo, dy, wi, best, fish, farm, qf, ms] of [[0, 0, 1, 0, 0, 0, 0, 0, 0], [12, 50000, 5, 0, 82, 10, 3, 0, 0], [120, 1200000, 31, 1, 96, 2, 10, 10, 60000]]) {
        S.rest.owned = ds >= 100; S.dishes = ds; S.money = mo; S.day = dy; S.wins = wi; S.ach = { got: {}, best, fish, farm, qfull: qf, maxSales: ms, title: '' }; const m0 = S.money; const nw = achCheck(true); as.push(nw.map(a => a.id).join(',') + '=' + (S.money - m0)); }
      out.ach = as.join('|'); S.rest.owned = sv.ro; Object.assign(S, sv); }
    { const sv = { day: S.day, money: S.money, evt: S.evt }; const es = [];
      for (let d = 1; d <= 125; d++) { const e = evtOn(d); if (e) es.push(d + e.id + evtLeft(d)); const s = evtSoon(d); if (s && d % 7 === 0) es.push('s' + d + s[0].id + s[1]); }
      S.day = 39; S.evt = null; S.money = 0; es.push(['cabbage', 'egg', 'pork'].map(i => R(priceMul(i, 'super'))).join(','));
      es.push(!!evtDish({ match: 'yakisoba', total: 59, cls: '中華' }), !!evtDish({ match: 'yakisoba', total: 60, cls: '中華' }), !!evtDish({ match: 'yakisoba', total: 90, cls: '中華' }), S.money);
      out.evt = es.join('|'); S.day = sv.day; S.money = sv.money; S.evt = sv.evt; }
    { const sv = { dishes: S.dishes, recipes: S.recipes, ach: S.ach, goalI: S.goalI, goalStat: S.goalStat, staff: S.staff, ro: S.rest.owned, menu: S.rest.menu }; const gs = [];
      for (const [ds, rc, best, ro, mn, sv2, st] of [[0, 0, 0, false, 0, 0, 0], [5, 0, 0, false, 0, 0, 0], [7, 1, 72, false, 0, 0, 0], [9, 2, 80, true, 1, 4, 0], [9, 2, 80, true, 1, 10, 2]]) {
        S.dishes = ds; S.recipes = Array(rc).fill({}); S.ach = { best }; S.rest.owned = ro; S.rest.menu = Array(mn).fill({}); S.goalStat = { serve: sv2 }; S.staff = Array(st).fill({}); S.goalI = 0; gs.push(goalIdx()); }
      out.goal = gs.join(','); Object.assign(S, { dishes: sv.dishes, recipes: sv.recipes, ach: sv.ach, goalI: sv.goalI, goalStat: sv.goalStat, staff: sv.staff }); S.rest.owned = sv.ro; S.rest.menu = sv.menu; }
    { const B0 = K().board.pieces.slice(); const seq = [];
      for (const [id, g, sq] of [['onion', 0, 'vv'], ['carrot', 0, 'vv'], ['beef', 250, 'vvv'], ['tofu', 0, 'vvv'], ['salmon', 100, 'vvv'], ['strawberry', 0, 'vvv'], ['onion', 0, 'hh'], ['carrot', 0, 'hhv'], ['beef', 250, 'hhv'], ['cabbage', 300, 'hh'], ['salmon', 100, 'hh']]) {
        K().board.pieces = []; const I = ING[id]; const ps = makePieces(id, g || I.unitW, 2, 100); for (const q of ps) { q.x = 0; q.y = 0; K().board.pieces.push(q); }
        const st = [];
        for (const d of sq) { const q = K().board.pieces.find(x => x.ing === id); ezStep(q, d); const L = K().board.pieces.filter(x => x.ing === id); st.push(L.length > 6 || L.some(x => x.pile) ? 'grp:' + cutStyle(L.find(x => x.pile) || L[0]) + ':' + Math.round(L.reduce((a, x) => a + x.w, 0)) : L.map(x => cutStyle(x) + ':' + Math.round(x.w)).sort().join('+')); }
        seq.push(id + ':' + sq + '=' + st.join('>')); }
      out.ezcut = seq.join(' | '); K().board.pieces = B0; }
    { const B0 = K().board.pieces.slice(); const lo = Object.assign({}, S.layoutOwned); const sh0 = S.tools.sharp; const st0 = (S.facil || {}).stove; const seq = [];
      S.layoutOwned.fproc = 1; S.layoutOwned.peeler = 1; const ust0 = UI.station, pt0 = S.tools.pan; UI.station = 'board'; S.tools.pan = 'nonstick';
      for (const [id, g, act] of [['onion', 0, 'v'], ['carrot', 0, 'h'], ['beef', 250, 'v'], ['tofu', 0, 'v'], ['potato', 0, 'p'], ['carrot', 0, 'pv']]) {
        K().board.pieces = []; const I = ING[id]; for (const q of makePieces(id, g || I.unitW, 2, 100)) { q.x = 0; q.y = 0; K().board.pieces.push(q); }
        for (const c of act) { UI.sel = new Set(K().board.pieces.map(q => q.id)); if (c === 'p') e2Peel(); else e2Proc(c); }
        const L = K().board.pieces.filter(x => x.ing === id);
        seq.push(id + ':' + act + '=' + (L.length > 6 || L.some(x => x.pile) ? 'grp' : L.length) + ':' + cutStyle(L.find(x => x.pile) || L[0]) + ':' + Math.round(L.reduce((a, x) => a + x.w, 0)) + ':' + (L[0].peel == null ? '-' : R(L[0].peel))); }
      facil().stove = 2; const P = K().pan, P0 = JSON.stringify({ h: P.heat, T: P.T }); P.heat = 6; P.T = 22; for (let i = 0; i < 10; i++) panStep(1); seq.push('pan:' + R(P.T)); const pp = JSON.parse(P0); P.heat = pp.h; P.T = pp.T;
      { const k = K(); const sv = JSON.stringify({ pan: k.pan, pot: k.pot, pan2: k.pan2 || null, pot2: k.pot2 || null, s2: k.s2 || null, min: S.min, t: k.t }); facil().stove = 0; S.layoutOwned.stove2 = 1;
        k.pan = freshKitchen().pan; k.pot = freshKitchen().pot; delete k.pan2; delete k.pot2; delete k.s2;
        k.pan.heat = 7; s2Swap('pan'); k.pan.heat = 4; k.pot.pool.water = 500; k.pot.pool.w = 500; k.pot.heat = 9; s2Swap('pot'); k.pot.pool.water = 300; k.pot.pool.w = 300; k.pot.heat = 3;
        for (let i = 0; i < 40; i++) simulate(1);
        seq.push('s2:' + [k.pan.T, k.pan2.T, k.pot.T, k.pot2.T].map(R).join(',') + ':' + s2Cur('pan') + s2Cur('pot'));
        const o = JSON.parse(sv); k.pan = o.pan; k.pot = o.pot; if (o.pan2) k.pan2 = o.pan2; else delete k.pan2; if (o.pot2) k.pot2 = o.pot2; else delete k.pot2; if (o.s2) k.s2 = o.s2; else delete k.s2; S.min = o.min; k.t = o.t; delete S.layoutOwned.stove2; }
      facil().stove = st0 || 0; UI.station = ust0; S.tools.pan = pt0; S.tools.sharp = sh0; out.equip2 = seq.join(' | '); K().board.pieces = B0; S.layoutOwned = lo; UI.sel = new Set(); }
    { const L0 = S.layout; const sc = []; const f = s => [s.dist, s.crowd, R(s.eff), s.missing.join('/')].join(',');
      S.layout = null; sc.push(f(layoutScore()));
      S.layout = { w: 8, h: 5, cells: { '0,0': 'fridge', '1,0': 'sink', '2,0': 'counter', '3,0': 'stove', '4,0': 'plate', '1,1': 'oven', '0,1': 'proofer', '2,1': 'smoker' } }; sc.push(f(layoutScore()));
      S.layout = { w: 10, h: 6, cells: { '0,0': 'fridge', '9,5': 'sink', '5,2': 'counter', '5,3': 'stove', '4,3': 'stove', '6,3': 'oven', '5,4': 'oven' } }; sc.push(f(layoutScore()));
      out.layout = sc.join('|'); S.layout = L0; }
    { const B = K().board; const bp = B.pieces; const _t = toast, _u = updateKitchen; toast = () => { }; updateKitchen = () => { }; const sk = S.skills.knife; const mz = S.research.minces.slice();
      const pid = Object.keys(ING).find(k => ING[k].part && !ING[k].part.byp && (PROF[ING[k].prof] || {}).meat && ING[k].prof !== 'fish' && ING[k].unit === 'g' && ING[k].part.umami);
      const fid = Object.keys(ING).find(k => ING[k].part && !ING[k].part.byp && ING[k].prof === 'fish' && ING[k].unit === 'g');
      const res = [];
      for (const [ids, kn] of [[[pid, 'pork'], 0], [[fid], 900]]) { B.pieces = []; S.skills.knife = kn; const ps = ids.map((id, i) => { const p = makePieces(id, 180 - i * 60, 4 - i, 96 - i * 6)[0]; p.x = 10 - i * 40; p.y = i * 20; p.ext[4] = 1.5 * i; return p; }); B.pieces.push(...ps); UI.sel = new Set(ps.map(p => p.id)); grindSelected();
        const o = B.pieces[B.pieces.length - 1]; const m = S.research.minces[0];
        res.push([ids.join('+'), o.ing, o.name, R(o.w), o.q, R(o.fresh), Object.entries(o.origin).map(([k, v]) => k + ':' + R(v)).join(';'), o.ext.map(R).join(';'), o.ground, m.g, m.fat, m.loss, B.pieces.length].join(',')); }
      out.grind = res.join('|'); B.pieces = bp; S.skills.knife = sk; S.research.minces = mz; toast = _t; updateKitchen = _u; UI.sel.clear(); }
    S.tools.pan = 'nonstick'; S.layoutOwned = {};
    return out;
  });
  fs.writeFileSync(path.join(__dirname, 'expected.json'), JSON.stringify(r)); await b.close();
  console.log('ブラウザ版の値を書き出しました：店の組み合わせ ' + Object.keys(r.offers).length);
})();
