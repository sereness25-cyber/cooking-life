/* =========================================================
   COOKING LIFE — 市場販売（委託販売）・NPC購入・需要予測・口コミ・ブランド・広告・販促
   数値はすべて仮設定（MCFG）
   ========================================================= */
const MCFG = {
  markets: {
    asa: { name: '朝市', open: 360, close: 600, traffic: 14, days: [0, 1, 2, 3, 4, 5, 6], mix: { 高齢: .4, 主婦: .4, 会社員: .1, 若者: .1 }, likes: { 野菜: 1.4, パン・菓子: 1.2, 料理: 1, 惣菜: 1.1, 加工食品: .9, 肉: 1, 魚: 1.2, 飲料: .7 }, desc: '新鮮な野菜・パン・魚が人気。高齢者と主婦が多い' },
    std: { name: '通常市場', open: 600, close: 1080, traffic: 20, days: [0, 1, 2, 3, 4, 5, 6], mix: { 高齢: .2, 主婦: .3, 会社員: .3, 若者: .2 }, likes: { 野菜: 1, パン・菓子: 1, 料理: 1.2, 惣菜: 1.3, 加工食品: 1.1, 肉: 1.1, 魚: 1, 飲料: 1 }, desc: 'いちばん客数が多い。お弁当・惣菜が売れる' },
    yoru: { name: '夜市', open: 1080, close: 1380, traffic: 16, days: [0, 1, 2, 3, 4, 5, 6], mix: { 高齢: .05, 主婦: .15, 会社員: .4, 若者: .4 }, likes: { 野菜: .5, パン・菓子: .9, 料理: 1.4, 惣菜: 1.2, 加工食品: 1, 肉: 1.3, 魚: .9, 飲料: 1.5 }, desc: '仕事帰りと若者。揚げ物・肉料理・お酒に合うものが人気' },
    event: { name: 'イベント市場', open: 600, close: 1200, traffic: 30, days: [5, 6], mix: { 高齢: .1, 主婦: .25, 会社員: .2, 若者: .45 }, likes: { 野菜: .7, パン・菓子: 1.4, 料理: 1.3, 惣菜: 1, 加工食品: 1, 肉: 1.2, 魚: 1, 飲料: 1.3 }, desc: '土日のみ。観光客が多く、多少高くても買ってくれる', priceTol: 1.25 }
  },
  ranks: [null, { name: 'ブロンズ', slots: 5, fee: 5000, monthly: 3000, comm: .15 }, { name: 'シルバー', slots: 12, fee: 30000, monthly: 10000, comm: .12 }, { name: 'ゴールド', slots: 30, fee: 120000, monthly: 30000, comm: .10 }],
  ship: 500, carryMin: 30
};
const GENRES = ['料理', '惣菜', 'パン・菓子', '加工食品', '野菜', '肉', '魚', '飲料'];
const AGES = ['高齢', '主婦', '会社員', '若者'];
function MK() {
  if (!S.mkt) S.mkt = { contracts: {}, list: [], comp: {}, npcs: [], rev: {}, hist: [], clock: null, visited: {}, ads: [], promos: [], stats: {} };
  if (!S.mkt.npcs.length) S.mkt.npcs = Array.from({ length: 90 }, (_, i) => mkNpc(i));
  return S.mkt;
}
function mkNpc(i) {
  const R = Math.random; const age = AGES[(R() * 4) | 0];
  return { id: i, age, budget: Math.round((age === '会社員' ? 1500 : age === '若者' ? 900 : age === '高齢' ? 1200 : 1100) * (.6 + R() * .9)), like: GENRES[(R() * GENRES.length) | 0], dislike: ['玉ねぎ', 'にんじん', '魚', '辛い', 'ピーマン', 'なし', 'なし'][(R() * 7) | 0], taste: ['濃い味', 'あっさり', '甘め', '辛め', '普通'][(R() * 5) | 0], ps: .5 + R(), qc: .5 + R(), purpose: ['自宅用', 'お弁当', 'おやつ', '贈り物', '晩ごはん'][(R() * 5) | 0], trust: {}, bought: 0, last: {} };
}

/* ---------- brands (shared with factory) ---------- */
function brands() { return FS2().brands; }
function ensureBrand() { const B = brands(); if (!B.length) B.push({ id: fNewId('BR'), name: (S.corp && S.corp.name) || 'わたしのキッチン', color: '#c0392b', concept: '家庭的', target: 'ファミリー', logo: '🍳', aware: 3, trust: 30, pop: 5, repeat: 10 }); return B; }
function brandValue(b) { return Math.round(Math.max(0, b.aware - 3) * 10000 + Math.max(0, b.trust - 30) * 8000 + Math.max(0, b.pop - 5) * 6000 + (b.sales || 0) * .05); }

/* ---------- listing helpers ---------- */
function lotGenre(l) {
  if (l.dish) { const n = l.dish.name; return /パン|ケーキ|クッキー|プリン|タルト|チョコ|マフィン|パフェ/.test(n) ? 'パン・菓子' : /サラダ|和え|おひたし|煮|炒め|唐揚げ|コロッケ|天ぷら|揚げ/.test(n) ? '惣菜' : '料理'; }
  const I = ING[l.id] || {}; if (/^fp_/.test(l.id)) return /ジュース|ビール|リキュール/.test(I.name) ? '飲料' : /パン|クッキー|チョコ/.test(I.name) ? 'パン・菓子' : '加工食品';
  if (/肉|ホルモン|ジビエ/.test(I.cat)) return '肉'; if (/魚|マグロ|鮭|介|貝|イカ|カニ|ホタテ|うなぎ/.test(I.cat)) return '魚'; if (/野菜|果物|キノコ|ハーブ|豆|卵|米/.test(I.cat)) return '野菜'; if (I.kind === 'drink' || /飲料|乳/.test(I.cat)) return '飲料'; return '加工食品';
}
function lotQuality(l) {
  if (l.dish) { const r = S.recipes.find(x => x.name === l.dish.name); const base = r ? r.score : (l.dish.score || (30 + (l.q || 2) * 10)); return clamp(Math.round(base * (.55 + l.fresh / 220)), 5, 100); }
  return clamp(Math.round((25 + (l.q || 2) * 13) * (.5 + l.fresh / 200)), 5, 100);
}
function lotUnit(l) { const I = ING[l.id] || {}; if (l.dish) return { n: 1, label: '皿', g: l.dish.w }; if (I.unit === 'g' || I.unit === 'ml') { const pack = Math.max(50, Math.min(500, I.buyQty || 100)); return { n: Math.floor(l.amt / pack), label: `${pack}${I.unit}パック`, g: pack, pack }; } return { n: Math.floor(l.amt), label: I.unit, g: I.unitW || 100 }; }
function lotCost(l) { if (l.dish) { const r = S.recipes.find(x => x.name === l.dish.name); return r ? r.cost : Math.round(l.dish.w * 1.2); } const I = ING[l.id] || {}; const u = lotUnit(l); if (/^fp_/.test(l.id)) { const p = FS2().products.find(x => 'fp_' + x.id === l.id); return p ? fUnitCost(p, curVer(p)) : 200; } return Math.round((I.price || 100) / Math.max(1e-6, I.unit === 'g' || I.unit === 'ml' ? I.buyQty : (I.buyQty || 1)) * (I.unit === 'g' || I.unit === 'ml' ? u.g : 1)); }
function refPrice(genre, q, cost, g) { const base = { 料理: 2.6, 惣菜: 2.2, 'パン・菓子': 2.8, 加工食品: 2, 野菜: 1.5, 肉: 1.45, 魚: 1.5, 飲料: 2.2 }[genre] || 2; return Math.max(80, Math.round(cost * base * (.7 + q / 160) / 10) * 10); }
function revOf(key) { return MK().rev[key] || { n: 0, sum: 0, buzz: 0, recent: [] }; }
function revAvg(key) { const r = revOf(key); return r.n ? r.sum / r.n : 0; }

/* ---------- NPC decision ---------- */
function promoFor(L) { return MK().promos.filter(p => p.until >= S.day && (!p.brand || p.brand === L.brand) && (!p.mk || p.mk === L.mk)); }
function effPrice(L) { let pr = L.price; for (const p of promoFor(L)) { if (p.type === 'sale') pr *= 1 - p.v / 100; if (p.type === 'clear' && L.fresh < 60) pr *= 1 - p.v / 100; if (p.type === 'season' && p.until >= S.day) pr *= 1; } return Math.round(pr); }
function adTraffic(mk) { let m = 1; for (const a of MK().ads) if (a.until >= S.day && (!a.mk || a.mk === mk)) m += a.power; return m; }
function adMul(mk, brand, age) { let m = 1; for (const a of MK().ads) if (a.until >= S.day && (!a.mk || a.mk === mk)) { if (!a.brand || a.brand === brand) m += a.power * (a.age && a.age !== age ? .3 : 1); } return m; }
function npcUtil(n, L, mk, comp) {
  const M = MCFG.markets[mk]; const pr = comp ? L.price : effPrice(L); const ref = L.ref || pr;
  if (pr > n.budget) return -9;
  let u = (L.q / 70) * n.qc + (M.likes[L.genre] || 1) * .35 + (n.like === L.genre ? .35 : 0) - (pr / ref - (M.priceTol || 1)) * n.ps * 1.6 + (L.fresh - 70) / 200;
  if (!comp) { const B = brands().find(b => b.id === L.brand); if (B) u += (B.aware / 100) * .3 + ((n.trust[B.id] || 0) * .4) + (B.trust - 30) / 300; const r = revOf(L.key); if (r.n) u += (r.sum / r.n - 3) * .18 * Math.min(1, r.n / 4) + Math.min(.3, r.buzz * .03); u += (adMul(mk, L.brand, n.age) - 1) * .5;
    for (const p of promoFor(L)) { if (p.type === 'sample') u += .25; if (p.type === 'newcust' && !n.last[L.key]) u += .2; if (p.type === 'repeat' && n.last[L.key]) u += .25; if (p.type === 'point' || p.type === 'coupon') u += .12; if (p.type === 'event' && mk === 'event') u += .25; if (p.type === 'season') u += .15; }
    if (n.last[L.key] > 0) u += n.last[L.key] * .15; }
  if (n.dislike !== 'なし' && (L.name || '').includes(n.dislike)) u -= .8;
  return u;
}
function genComp(mk) {
  const C = MK().comp; if (C[mk] && C[mk].day === S.day) return C[mk].list;
  const names = { 料理: ['手作り弁当', 'カレーライス', 'ハンバーグ弁当', '焼きそば'], 惣菜: ['唐揚げ', 'ポテトサラダ', '肉じゃが', 'きんぴら'], 'パン・菓子': ['食パン', 'クッキー', 'メロンパン', 'マフィン'], 加工食品: ['ベーコン', 'ジャム', 'ピクルス'], 野菜: ['トマト', 'キャベツ', '玉ねぎ'], 肉: ['豚こま', '鶏もも'], 魚: ['鮭切り身', 'アジの開き'], 飲料: ['フルーツジュース', 'コーヒー'] };
  const cost = { 料理: 220, 惣菜: 120, 'パン・菓子': 110, 加工食品: 180, 野菜: 70, 肉: 220, 魚: 200, 飲料: 90 };
  const list = []; for (const g of GENRES) for (const nm of names[g].slice(0, 2 + ((Math.random() * 2) | 0))) { const q = 40 + Math.random() * 35; const ref = refPrice(g, q, cost[g]); list.push({ comp: 1, key: 'c_' + nm, name: nm, genre: g, q: Math.round(q), price: Math.round(ref * (.85 + Math.random() * .3) / 10) * 10, ref, fresh: 85, qty: 999, seller: ['山田商店', '佐藤ファーム', 'まるみ屋', 'ベーカリー光', '田中惣菜'][(Math.random() * 5) | 0] }); }
  C[mk] = { day: S.day, list }; return list;
}
function trafficOf(mk, hourMin) {
  const M = MCFG.markets[mk]; const wk = weekday(); if (!M.days.includes(wk)) return 0;
  const peak = 1 + .5 * Math.exp(-Math.pow((hourMin - (M.open + M.close) / 2) / 120, 2));
  return M.traffic * (wk >= 5 ? 1.35 : 1) * ({ 晴れ: 1, くもり: .9, 雨: .65 }[S.weather] || 1) * ({ 春: 1.05, 夏: 1, 秋: 1.1, 冬: .9 }[season()] || 1) * peak * adTraffic(mk);
}
function simMarketHour(mk, minute) {
  const M = MK(); const L = M.list.filter(x => x.mk === mk && x.qty > 0 && x.fresh >= 15); const comp = genComp(mk);
  const n = Math.round(trafficOf(mk, minute) * (.7 + Math.random() * .6) * (1 + L.reduce((a, x) => a + Math.min(1, revOf(x.key).buzz * .02), 0)));
  const R = MCFG.markets[mk];
  for (let i = 0; i < n; i++) {
    const age = (() => { let r = Math.random(), a = 0; for (const k of AGES) { a += R.mix[k]; if (r <= a) return k; } return '主婦'; })();
    const pool = M.npcs.filter(x => x.age === age); const npc = pool[(Math.random() * pool.length) | 0];
    let best = null, bu = .95 + Math.random() * .2;
    for (const x of L) { const u = npcUtil(npc, x, mk, false) + (Math.random() - .5) * .25; if (u > bu) { bu = u; best = x; } }
    for (const x of comp) { const u = npcUtil(npc, x, mk, true) + (Math.random() - .5) * .25; if (u > bu) { bu = u; best = x; } }
    if (!best || best.comp) continue;
    let k = 1; if (promoFor(best).some(p => p.type === 'bulk' || p.type === 'set') && best.qty > 1 && Math.random() < .4) k = 2;
    sellOne(best, npc, mk, Math.min(k, best.qty), minute);
  }
}
function sellOne(L, npc, mk, k, minute) {
  const M = MK(); const pr = effPrice(L); const disc = promoFor(L).some(p => p.type === 'bulk' || p.type === 'set') && k > 1 ? .9 : 1; const coupon = promoFor(L).some(p => p.type === 'coupon') ? .95 : 1;
  const gross = Math.round(pr * k * disc * coupon); const rank = MCFG.ranks[(M.contracts[mk] || {}).rank || 1]; const fee = Math.round(gross * rank.comm);
  L.qty -= k; L.sold = (L.sold || 0) + k; if (L.qty <= 0) L.outDay = S.day;
  S.money += gross - fee; bizBook('小売・販売', gross, `市場販売：${L.name}`); bizBook('小売・販売', -fee, '販売手数料', 'cost'); bizBook('小売・販売', -L.cost * k, '売上原価', 'cogs');
  const day = M.stats[S.day] = M.stats[S.day] || {}; const st = day[L.key] = day[L.key] || { name: L.name, mk, n: 0, rev: 0, fee: 0, cost: 0, price: pr, q: L.q }; st.n += k; st.rev += gross; st.fee += fee; st.cost += L.cost * k;
  npc.bought++; npc.last[L.key] = (npc.last[L.key] || 0) + 1;
  const B = brands().find(b => b.id === L.brand);
  const sat = L.q / 100 + ((L.ref || pr) / pr - 1) * .6 + (L.fresh - 70) / 300 + (npc.like === L.genre ? .08 : 0);
  if (B) { npc.trust[B.id] = clamp((npc.trust[B.id] || 0) + (sat - .6) * .4, -1, 1); B.aware = clamp(B.aware + .08, 0, 100); B.trust = clamp(B.trust + (sat - .6) * .3, 0, 100); B.pop = clamp(B.pop + .05, 0, 100); B.sales = (B.sales || 0) + gross; B.region = B.region || {}; B.region[mk] = clamp((B.region[mk] || 0) + .3, 0, 100); B.genre = B.genre || {}; B.genre[L.genre] = clamp((B.genre[L.genre] || 0) + (sat - .5), -50, 100); }
  if (Math.random() < .35) { const star = clamp(Math.round(sat * 5 + (Math.random() - .5) * 1.2), 1, 5); const r = M.rev[L.key] = M.rev[L.key] || { n: 0, sum: 0, buzz: 0, recent: [] }; r.n++; r.sum += star; r.buzz += star >= 4 ? 1 : star <= 2 ? -1 : 0;
    const ax = ['味', '香り', '食感', '見た目', '価格', '量', '鮮度']; const good = L.q > 70 ? ax[(Math.random() * 4) | 0] : pr < (L.ref || pr) ? '価格' : '量'; const bad = L.fresh < 60 ? '鮮度' : pr > (L.ref || pr) * 1.15 ? '価格' : L.q < 50 ? '味' : '量';
    r.recent.unshift({ day: S.day, star, mk, age: npc.age, text: star >= 4 ? `${good}が良い！また買いたい` : star === 3 ? `${good}はいいけど${bad}がもう少し` : `${bad}がいまいち…` }); r.recent.length = Math.min(r.recent.length, 20); }
}
function marketTick(final) {
  const M = MK(); const T = nowT(); if (M.clock == null) M.clock = T;
  let t = Math.ceil(M.clock / 60) * 60; const end = final ? S.day * 1440 + 1440 : T; let guard = 0;
  while (t < end && guard++ < 48) { const minute = t % 1440; const dday = Math.floor(t / 1440); if (dday === S.day) for (const mk in MCFG.markets) { const R = MCFG.markets[mk]; if (M.contracts[mk] && minute >= R.open && minute < R.close) simMarketHour(mk, minute); } t += 60; }
  M.clock = Math.max(M.clock, end);
}
// daily: freshness, unsold policy, monthly fees, word of mouth decay
function marketDay() {
  const M = MK(); marketTick(true);
  for (const L of M.list) { L.fresh = Math.max(0, L.fresh - L.decay); }
  const keep = [];
  for (const L of M.list) {
    if (L.qty <= 0) continue;
    if (L.fresh < 15) { flogM(`${L.name}が鮮度切れになったので、売るのをやめて捨てました`); bizBook('小売・販売', -L.cost * L.qty, '売れ残り廃棄', 'cost'); continue; }
    if (L.policy === 'return') { returnLot(L); continue; }
    if (L.policy === 'discard') { bizBook('小売・販売', -L.cost * L.qty, '売れ残り廃棄', 'cost'); continue; }
    keep.push(L);
  }
  M.list = keep;
  for (const k in M.rev) M.rev[k].buzz *= .85;
  M.ads = M.ads.filter(a => a.until >= S.day); M.promos = M.promos.filter(p => p.until >= S.day - 1);
  for (const mk in M.contracts) { const c = M.contracts[mk]; const last = c.paid || c.since || 1; if (S.day - last < 30) continue; c.paid = last + 30; const r = MCFG.ranks[c.rank]; S.money -= r.monthly; bizBook('小売・販売', -r.monthly, `${MCFG.markets[mk].name} 月額維持費`, 'cost'); }
  for (const d in M.stats) if (+d < S.day - 60) delete M.stats[d];
  delete M.visited[S.day - 2];
}
function returnLot(L) { L.pulled = true; const src = L.src; if (src.dish) { for (let i = 0; i < L.qty; i++) S.inv.push(Object.assign(JSON.parse(JSON.stringify(src)), { uid: nid(), amt: 1, fresh: L.fresh })); } else invAdd(src.id, L.qty * (src.pack || 1), src.q, L.fresh); L.qty = 0; }
function flogM(t) { const M = MK(); M.hist.unshift({ day: S.day, t }); M.hist.length = Math.min(M.hist.length, 60); }

/* ---------- forecast ---------- */
function forecast(L) {
  const M = MK(); const R = MCFG.markets[L.mk]; let exp = 0;
  for (let m = R.open; m < R.close; m += 60) { const tr = trafficOf(L.mk, m); let p = 0; const smp = 40; const comp = genComp(L.mk); for (let i = 0; i < smp; i++) { const n = M.npcs[(i * 7) % M.npcs.length]; const u = npcUtil(n, L, L.mk, false); const cb = Math.max(1.05, ...comp.map(c => npcUtil(n, c, L.mk, true))); p += clamp(.5 + (u - cb) * 2.2, 0, 1) / Math.max(1, L.mk && MK().list.filter(x => x.mk === L.mk && x.genre === L.genre && x.qty > 0 && x.key !== L.key).length * .5 + 1); } exp += tr * p / smp; }
  const hist = Object.values(M.stats).map(d => d[L.key]).filter(Boolean).length; const err = .6 / Math.sqrt(1 + hist / 3);
  const n = Math.min(L.qty, exp); const rank = MCFG.ranks[(M.contracts[L.mk] || {}).rank || 1]; const pr = effPrice(L);
  return { n: r1(n), lo: Math.max(0, Math.floor(n * (1 - err))), hi: Math.ceil(n * (1 + err)), rev: Math.round(n * pr), profit: Math.round(n * (pr * (1 - rank.comm) - L.cost)), left: Math.max(0, Math.round(L.qty - n)), acc: Math.round((1 - err) * 100) };
}

/* ---------- daily hooks ---------- */
const _endDayMK = endDay;
endDay = function () { if (S.mkt) marketDay(); return _endDayMK.apply(this, arguments); };
const _frameMK = frame; let _mkAcc = 0;
frame = function (now) { if (S && S.mkt && (++_mkAcc % 30 === 0)) marketTick(false); return _frameMK(now); };
