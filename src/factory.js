/* =========================================================
   COOKING LIFE — 食品工場モード Ver.1.0
   解放・建設 / 設備（自動配置）/ 商品開発（バージョン管理）/ 試食会 /
   製造ライン（予約・連続・スケジュール）/ 工程別品質管理・ロット /
   パッケージ・ブランド / 倉庫 / 物流 / 受注・契約・営業 / スタッフ / 経営分析
   ※ 数値はすべて仮設定（FCFG で調整）
   ========================================================= */
const FCFG = {
  unlock: { sales: 30000000, profit: 10000000, money: 5000000, rep: 4 }, // 仮
  sizes: { s: { name: '小規模工場', price: 5000000, lines: 1, slots: 12, wh: 1 }, m: { name: '中規模工場', price: 20000000, lines: 2, slots: 20, wh: 2 }, l: { name: '大規模工場', price: 50000000, lines: 3, slots: 30, wh: 3 }, xl: { name: '超大型工場', price: 100000000, lines: 4, slots: 44, wh: 4 } },
  open: 540, close: 1260, workerWage: 9000, workersPerLine: 2, wholesale: .72, rawMul: .7, batch: 50,
  rank: [['S', 88], ['A', 75], ['B', 60], ['C', 45]]
};
/* ---------- equipment master ---------- */
const FEQ = {
  washer: { name: '洗浄設備', zone: '原材料加工', price: 400000, speed: 400, power: 800, upkeep: 1500, em: '🚿' },
  cutter: { name: 'カット設備', zone: '原材料加工', price: 600000, speed: 300, power: 1000, upkeep: 2000, em: '🔪' },
  mincer: { name: 'ミンサー', zone: '原材料加工', price: 800000, speed: 250, power: 1200, upkeep: 2000, em: '⚙️' },
  crusher: { name: '粉砕機・搾汁機', zone: '原材料加工', price: 700000, speed: 300, power: 1200, upkeep: 2000, em: '🌀' },
  mixer: { name: '混合機・ミキサー', zone: '原材料加工', price: 900000, speed: 220, power: 1500, upkeep: 2500, em: '🥣' },
  former: { name: '成形機', zone: '製造', price: 1200000, speed: 200, power: 1500, upkeep: 3000, em: '🧱' },
  fermenter: { name: '発酵設備', zone: '製造', price: 1500000, speed: 160, power: 1200, upkeep: 3000, em: '🫧' },
  oven: { name: '業務用オーブン', zone: '製造', price: 2500000, speed: 150, power: 4000, upkeep: 4000, em: '🔥' },
  kettle: { name: '加熱釜', zone: '製造', price: 1800000, speed: 200, power: 3500, upkeep: 3500, em: '🍲' },
  filler: { name: '充填機', zone: '製造', price: 2000000, speed: 300, power: 1500, upkeep: 3000, em: '🧴' },
  sterilizer: { name: 'レトルト殺菌釜', zone: '製造', price: 3000000, speed: 180, power: 4500, upkeep: 4500, em: '♨️' },
  cooler: { name: '冷却設備', zone: '保存・加工', price: 1200000, speed: 300, power: 2000, upkeep: 2500, em: '🧊' },
  blastfreezer: { name: '急速冷凍設備', zone: '保存・加工', price: 2500000, speed: 250, power: 5000, upkeep: 4000, em: '❄️' },
  ager: { name: '熟成設備', zone: '保存・加工', price: 1500000, speed: 120, power: 1000, upkeep: 2500, em: '🧀' },
  packer: { name: '包装設備', zone: '保存・加工', price: 1500000, speed: 350, power: 1200, upkeep: 2500, em: '📦' },
  qc: { name: '品質管理設備（検査室）', zone: '管理', price: 2000000, speed: 999, power: 800, upkeep: 3000, em: '🔬', note: '不良品の見逃しと品質のばらつきを減らす' },
  hygiene: { name: '衛生管理設備', zone: '管理', price: 1500000, speed: 999, power: 600, upkeep: 2500, em: '🧼', note: 'ゴミが混ざったり、菌がついたりしにくくなります' },
  wh_room: { name: '常温倉庫', zone: '倉庫', price: 1000000, cap: 3000, upkeep: 2000, em: '🏬', wh: 'room' },
  wh_fridge: { name: '冷蔵倉庫', zone: '倉庫', price: 2500000, cap: 2000, upkeep: 5000, em: '🧊', wh: 'fridge' },
  wh_freezer: { name: '冷凍倉庫', zone: '倉庫', price: 3500000, cap: 2000, upkeep: 7000, em: '❄️', wh: 'freezer' },
  shipping: { name: '出荷設備', zone: '管理', price: 800000, speed: 999, power: 300, upkeep: 1500, em: '🚚', note: '出荷作業が速くなり配送遅延が減る' }
};
const FZONES = ['原材料加工', '製造', '保存・加工', '管理', '倉庫'];
/* ---------- product templates (initial 5) ---------- */
const FTPL = {
  bread: { name: '食パン', cat: '製パン', unit: '斤', content: 400, store: 'room', spr: 'bread', em: '🍞', basePrice: 380, staff: 2, packs: ['bag', 'box'],
    ings: [{ k: 'flour', ids: ['bflour'], def: 250, ideal: [235, 265], ax: ['texture', 'volume'] }, { k: 'water', ids: ['water', 'milk'], def: 170, ideal: [160, 185], ax: ['texture'] }, { k: 'yeast', ids: ['yeast'], def: 3, ideal: [2.5, 4], ax: ['texture', 'aroma'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 15, ideal: [10, 22], ax: ['taste', 'look'] }, { k: 'salt', ids: ['salt'], def: 5, ideal: [4, 5.5], ax: ['taste'] }, { k: 'fat', ids: ['butter', 'oil'], def: 12, ideal: [8, 18], ax: ['taste', 'aroma', 'texture'] }],
    steps: [{ n: '原材料受け入れ', eq: null, qc: 'raw' }, { n: '混合・混ねつ', eq: 'mixer', p: { key: 'mix', label: 'ミキシング時間', unit: '分', min: 3, max: 30, def: 12, ideal: [10, 16], ax: ['texture'] } }, { n: '発酵', eq: 'fermenter', p: { key: 'proof', label: '発酵時間', unit: '分', min: 20, max: 180, def: 70, ideal: [60, 90], ax: ['texture', 'aroma', 'volume'] } }, { n: '成形', eq: 'former' }, { n: '焼成', eq: 'oven', p: { key: 'bake', label: '焼成温度', unit: '℃', min: 150, max: 260, def: 210, ideal: [200, 220], ax: ['look', 'aroma', 'texture'], safe: 180 } }, { n: '冷却', eq: 'cooler' }, { n: '包装', eq: 'packer', qc: 'pack' }] },
  hamburg: { name: '冷凍ハンバーグ', cat: '冷凍食品', unit: '個', content: 150, store: 'freezer', spr: 'n_hamburg', em: '🍖', basePrice: 320, staff: 2, packs: ['tray', 'bag', 'box'],
    ings: [{ k: 'meat', ids: ['mince', 'b_momo', 'b_chuckloin', 'b_bara', 'p_momo', 'p_bara', 'p_ude', 'b_shintama'], def: 110, ideal: [100, 120], ax: ['taste', 'volume', 'texture'], meat: 1 }, { k: 'onion', ids: ['onion'], def: 25, ideal: [18, 32], ax: ['taste', 'texture'] }, { k: 'binder', ids: ['egg', 'panko'], def: 10, ideal: [7, 14], ax: ['texture'] }, { k: 'milk', ids: ['milk', 'water'], def: 8, ideal: [5, 12], ax: ['texture'] }, { k: 'salt', ids: ['salt'], def: 1.2, ideal: [1, 1.6], ax: ['taste'] }, { k: 'spice', ids: ['pepper'], def: .2, ideal: [.1, .35], ax: ['aroma'] }],
    steps: [{ n: '原材料受け入れ', eq: null, qc: 'raw' }, { n: '肉の加工（挽く）', eq: 'mincer' }, { n: '材料の混合', eq: 'mixer', p: { key: 'knead', label: '混合時間', unit: '分', min: 1, max: 20, def: 6, ideal: [5, 9], ax: ['texture'] } }, { n: '成形', eq: 'former' }, { n: '加熱', eq: 'oven', p: { key: 'heat', label: '加熱温度', unit: '℃', min: 120, max: 260, def: 200, ideal: [190, 220], ax: ['look', 'aroma', 'taste'], safe: 180 } }, { n: '冷却', eq: 'cooler' }, { n: '急速冷凍', eq: 'blastfreezer', p: { key: 'freeze', label: '冷凍温度', unit: '℃', min: -45, max: -15, def: -35, ideal: [-40, -30], ax: ['texture'] } }, { n: '包装', eq: 'packer', qc: 'pack' }] },
  cheese: { name: 'ナチュラルチーズ', cat: '乳製品', unit: '個', content: 120, store: 'fridge', spr: 'cheese', em: '🧀', basePrice: 650, staff: 2, packs: ['bag', 'box', 'cup'],
    ings: [{ k: 'milk', ids: ['milk', 'rm_milk_holstein', 'rm_milk_jersey', 'rm_milk_wagyu', 'rm_goatmilk', 'rm_sheepmilk'], def: 1200, ideal: [1100, 1300], ax: ['taste', 'volume', 'texture'], milk: 1 }, { k: 'salt', ids: ['salt'], def: 2.5, ideal: [2, 3.2], ax: ['taste'] }],
    steps: [{ n: '原材料受け入れ', eq: null, qc: 'raw' }, { n: '加熱殺菌', eq: 'kettle', p: { key: 'past', label: '殺菌温度', unit: '℃', min: 50, max: 95, def: 65, ideal: [63, 72], ax: ['taste', 'aroma'], safe: 63 } }, { n: '凝固・カード', eq: 'fermenter' }, { n: '圧搾・成形', eq: 'former' }, { n: '熟成', eq: 'ager', p: { key: 'age', label: '熟成日数', unit: '日', min: 0, max: 60, def: 14, ideal: [14, 30], ax: ['taste', 'aroma'] } }, { n: '包装', eq: 'packer', qc: 'pack' }] },
  curry: { name: 'レトルトカレー', cat: '加工食品', unit: '袋', content: 200, store: 'room', spr: 'nd_curry', em: '🍛', basePrice: 300, staff: 2, packs: ['pouch', 'box', 'can'], needSeal: ['retort'],
    ings: [{ k: 'meat', ids: ['beef', 'pork', 'chicken', 'b_bara', 'b_shank', 'p_bara', 'c_momo', 'b_momo'], def: 40, ideal: [30, 55], ax: ['taste', 'volume'], meat: 1 }, { k: 'onion', ids: ['onion'], def: 45, ideal: [35, 60], ax: ['taste'] }, { k: 'carrot', ids: ['carrot'], def: 15, ideal: [10, 25], ax: ['look', 'volume'] }, { k: 'potato', ids: ['potato'], def: 25, ideal: [15, 35], ax: ['volume', 'texture'] }, { k: 'roux', ids: ['curry'], def: 22, ideal: [18, 26], ax: ['taste', 'aroma'] }, { k: 'water', ids: ['water'], def: 60, ideal: [50, 75], ax: ['texture'] }],
    steps: [{ n: '原材料受け入れ', eq: null, qc: 'raw' }, { n: '洗浄', eq: 'washer' }, { n: 'カット', eq: 'cutter' }, { n: '加熱調理', eq: 'kettle', p: { key: 'stew', label: '煮込み時間', unit: '分', min: 10, max: 180, def: 60, ideal: [45, 90], ax: ['taste', 'texture'] } }, { n: '充填・密封', eq: 'filler', qc: 'pack' }, { n: 'レトルト殺菌', eq: 'sterilizer', p: { key: 'retort', label: '殺菌温度', unit: '℃', min: 100, max: 130, def: 121, ideal: [120, 124], ax: ['texture'], safe: 120 } }, { n: '冷却', eq: 'cooler' }] },
  juice: { name: 'フルーツジュース', cat: '飲料', unit: '本', content: 350, store: 'fridge', spr: 'orange', em: '🧃', basePrice: 220, staff: 1, packs: ['pet', 'bottle', 'can'],
    ings: [{ k: 'fruit', ids: ['orange', 'strawberry', 'banana', 'lemon', 'kiwi', 'mango'], def: 450, ideal: [400, 520], ax: ['taste', 'aroma', 'volume'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 8, ideal: [0, 15], ax: ['taste'] }, { k: 'water', ids: ['water'], def: 30, ideal: [0, 60], ax: ['volume'] }],
    steps: [{ n: '原材料受け入れ', eq: null, qc: 'raw' }, { n: '洗浄', eq: 'washer' }, { n: '搾汁', eq: 'crusher' }, { n: '加熱殺菌', eq: 'kettle', p: { key: 'past', label: '殺菌温度', unit: '℃', min: 60, max: 100, def: 90, ideal: [85, 93], ax: ['aroma', 'taste'], safe: 85 } }, { n: '充填・密封', eq: 'filler', qc: 'pack' }, { n: '冷却', eq: 'cooler' }] }
};
const FTPL_LOCKED = ['食肉加工（ハム・ソーセージ）', '水産加工（干物・練り物・缶詰）', '製菓（クッキー・チョコ）', '製麺（ラーメン・うどん）', '調味料（味噌・醤油）', 'お酒（お酒を作る免許が必要）'];
/* ---------- packaging master ---------- */
const FPACK = {
  bag: { name: '袋', cost: 8, vol: 1, break: .002, keep: .9 }, box: { name: '箱', cost: 25, vol: 1.4, break: .001, keep: 1 }, can: { name: '缶', cost: 35, vol: 1.1, break: .0005, keep: 1.5, filler: 1 },
  bottle: { name: '瓶', cost: 45, vol: 1.3, break: .01, keep: 1.4, filler: 1 }, pet: { name: 'ペットボトル', cost: 18, vol: 1.1, break: .001, keep: 1.1, filler: 1 }, cup: { name: 'カップ', cost: 15, vol: 1.1, break: .002, keep: 1 },
  tray: { name: 'トレー', cost: 12, vol: 1.2, break: .002, keep: .9 }, pouch: { name: 'パウチ', cost: 20, vol: .9, break: .002, keep: 1.4, filler: 1 }
};
const FMAT = { paper: ['紙', 0, .9], plastic: ['樹脂', 4, 1], glass: ['ガラス', 15, 1.2], metal: ['金属', 12, 1.2], laminate: ['ラミネート', 8, 1.3] };
const FSEAL = { normal: ['通常密封', 0, 1], vacuum: ['真空', 6, 1.4], nitrogen: ['窒素充填', 8, 1.3], retort: ['レトルト密封', 10, 1.6] };
const FVEH = { kei: { name: '軽トラック', cap: 300, temp: 'room', speed: 40, fuel: 25, upkeep: 1500, price: 900000 }, small: { name: '小型トラック', cap: 1200, temp: 'room', speed: 45, fuel: 45, upkeep: 3000, price: 3000000 }, large: { name: '大型トラック', cap: 5000, temp: 'room', speed: 50, fuel: 90, upkeep: 6000, price: 12000000 }, reefer: { name: '冷蔵トラック', cap: 1500, temp: 'fridge', speed: 45, fuel: 60, upkeep: 4500, price: 6000000 }, freezer: { name: '冷凍トラック', cap: 1500, temp: 'freezer', speed: 45, fuel: 70, upkeep: 5500, price: 8000000 } };
const TEMP_OK = { room: ['room'], fridge: ['fridge', 'freezer'], freezer: ['freezer'] };
const STORE_N = { room: '常温', fridge: '冷蔵', freezer: '冷凍' };
const FCUST0 = [['まるやまスーパー', 'スーパー', 12], ['グリーンマート', 'スーパー', 25], ['サンライズストア', 'スーパー', 40], ['デイリー24', 'コンビニ', 18], ['ホテル・ベルビュー', 'ホテル', 30], ['百貨店 銀華堂', '百貨店', 55], ['食品専門店 こだわり屋', '食品専門店', 20], ['洋食レストラン ぽると', '飲食店', 8], ['卸売 東和フーズ', '卸売業者', 70], ['通販 おいしい便', '通販', 90]];
const FCTYPE = { スーパー: { size: 1, price: .95, rank: 'C' }, コンビニ: { size: 1.3, price: .9, rank: 'B' }, ホテル: { size: .5, price: 1.2, rank: 'A' }, 百貨店: { size: .4, price: 1.35, rank: 'A' }, 食品専門店: { size: .3, price: 1.25, rank: 'A' }, 飲食店: { size: .3, price: 1.05, rank: 'B' }, 卸売業者: { size: 2.5, price: .8, rank: 'C' }, 通販: { size: .6, price: 1.1, rank: 'B' } };
const rankVal = r => ({ S: 4, A: 3, B: 2, C: 1 })[r] || 0;

/* ---------- state ---------- */
function FS2() {
  if (!S.factory) S.factory = { unlocked: false, size: null, name: 'マイ食品工場', eq: {}, products: [], brands: [], jobs: [], lines: [], batches: [], wh: [], quarantine: [], raw: {}, vehicles: [], deliveries: [], orders: [], contracts: [], customers: [], tastings: [], workers: 0, fin: { sales: 0, cogs: 0, logistics: 0, labor: 0, utilities: 0, upkeep: 0, tasting: 0, dev: 0, ads: 0, capex: 0, pack: 0 }, daily: [], clock: null, sched: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }, schedDone: {}, log: [], seq: 1 };
  return S.factory;
}
function fNewId(p) { const F = FS2(); return `${p}${String(F.seq++).padStart(4, '0')}`; }
function flog(t) { const F = FS2(); F.log.unshift({ day: S.day, min: Math.round(S.min), t }); F.log.length = Math.min(F.log.length, 80); }
function fspend(cat, v) { const F = FS2(); S.money -= v; F.fin[cat] = (F.fin[cat] || 0) + v; F.today = F.today || {}; F.today[cat] = (F.today[cat] || 0) + v; }
function fearn(v) { const F = FS2(); S.money += v; F.fin.sales += v; F.today = F.today || {}; F.today.sales = (F.today.sales || 0) + v; S.biz = S.biz || { sales: 0, profit: 0 }; }
const nowT = () => S.day * 1440 + S.min;

/* ---------- unlock ---------- */
function bizStats() { S.biz = S.biz || { sales: 0, profit: 0 }; const F = S.factory; return { sales: (S.rest.total || 0) + (F ? F.fin.sales : 0) + (S.biz.otherSales || 0), profit: S.biz.profit, money: S.money, rep: S.rest.owned ? S.rest.rep : 0 }; }
function unlockState() { const b = bizStats(), U = FCFG.unlock; const c = [['累計売上', b.sales, U.sales, yen], ['累計営業利益', b.profit, U.profit, yen], ['現在の所持金', b.money, U.money, yen], ['レストランの評判', b.rep, U.rep, v => '★' + r1(v)]]; return { conds: c, ok: c.every(([, v, need]) => v >= need) }; }
const _endDayFC = endDay;
endDay = function () {
  const F = FS2(); const m0 = S.biz && S.biz.m0 != null ? S.biz.m0 : S.money;
  if (F.size) factoryTick(true);
  _endDayFC.apply(this, arguments);
  S.biz = S.biz || { sales: 0, profit: 0 }; S.biz.profit += S.money - m0;
  if (F.size) factoryDay();
  S.biz.m0 = S.money;
  if (!F.unlocked && unlockState().ok) { F.unlocked = true; setTimeout(() => toast('🏭 食品工場を建てられるようになりました！ ホームの「食品工場」から建てられます', 5000), 600); }
  save();
};

/* ---------- equipment helpers ---------- */
function feqLv(k) { const e = FS2().eq[k]; return e ? e.lv : 0; }
function whCap(t) { const F = FS2(); return Object.entries(F.eq).filter(([k]) => FEQ[k] && FEQ[k].wh === t).reduce((a, [k, e]) => a + FEQ[k].cap * e.lv, 0) + (t === 'room' ? 500 : 0); }
function whUse(t) { const F = FS2(); return F.wh.filter(l => l.store === t).reduce((a, l) => a + l.qty * (FPACK[l.pack] || FPACK.box).vol, 0); }
function prodEqs(p) { return [...new Set(FTPL[p.tpl].steps.filter(s => s.eq).map(s => s.eq))]; }
function missingEq(p) { return prodEqs(p).filter(k => !feqLv(k)).concat((FPACK[curVer(p).pack.type] || {}).filler && !feqLv('filler') ? ['filler'] : []).filter((v, i, a) => a.indexOf(v) === i); }

/* ---------- products & versions ---------- */
function curVer(p, v) { return p.versions.find(x => x.v === (v || p.cur)) || p.versions[p.versions.length - 1]; }
function newProduct(tpl, name, brandId) {
  const T = FTPL[tpl]; const F = FS2();
  const ver = { v: 1, ings: T.ings.map(s => ({ k: s.k, id: s.ids.find(i => ING[i]) || s.ids[0], g: s.def })), params: Object.fromEntries(T.steps.filter(s => s.p).map(s => [s.p.key, s.p.def])), content: T.content, pack: { type: T.packs[0], mat: 'plastic', seal: T.needSeal ? T.needSeal[0] : 'normal', n: 1 }, final: false, day: S.day, note: '基本レシピ' };
  const p = { id: fNewId('P'), tpl, name: name || T.name, brand: brandId || (F.brands[0] && F.brands[0].id) || null, price: T.basePrice, versions: [ver], cur: 1, design: { bg: '#f6e7c8', fg: '#5a2c10', font: 'serif', size: 1, logo: '', img: T.spr, illust: '', layout: 'top', accent: '#c0392b' }, sold: 0, made: 0, pop: 30 };
  F.products.push(p); fspend('dev', 50000); flog(`新商品「${p.name}」の開発を開始`); return p;
}
function cloneVer(p, note) { const v0 = curVer(p); const v = JSON.parse(JSON.stringify(v0)); v.v = Math.max(...p.versions.map(x => x.v)) + 1; v.final = false; v.day = S.day; v.note = note || ''; p.versions.push(v); p.cur = v.v; fspend('dev', 20000); return v; }
function scoreRange(x, [a, b]) { if (x >= a && x <= b) return 1; const w = Math.max(1e-6, (b - a) || Math.abs(a) * .5 || 1); return clamp(1 - (x < a ? a - x : x - b) / (w * 1.4), 0, 1); }
function evalVer(p, ver, ctx = {}) {
  const T = FTPL[p.tpl]; const k = ver.content / T.content; const ax = { taste: [], aroma: [], texture: [], look: [], volume: [] }; const notes = []; let safe = true;
  T.ings.forEach((s, i) => { const vi = ver.ings[i]; const sc = scoreRange(vi.g / k, s.ideal); for (const a of s.ax) ax[a].push(sc); if (sc < .6) notes.push(`${ING[vi.id] ? ING[vi.id].name : vi.id}の量が${vi.g / k < s.ideal[0] ? '少ない' : '多い'}`);
    if (s.meat) { const pd = PARTS[vi.id]; const fat = pd ? pd.fat : (ING[vi.id] || {}).fat || .2; const fs = scoreRange(fat, T.fatIdeal || (p.tpl === 'curry' ? [.15, .45] : [.15, .3])); ax.taste.push(fs); ax.texture.push(fs); if (fs < .6) notes.push(fat < .15 ? '肉の脂が少なくパサつく' : '肉の脂が多すぎる'); }
    if (s.milk) { const mf = (ING[vi.id] || {}).milkFat || 3.6; ax.taste.push(clamp(.7 + (mf - 3.5) * .12, .5, 1.1)); }
  });
  for (const s of T.steps) if (s.p) { const v = ver.params[s.p.key]; const sc = scoreRange(v, s.p.ideal); for (const a of s.p.ax) ax[a].push(sc); if (sc < .6) notes.push(`${s.p.label}が${v < s.p.ideal[0] ? '低い・短い' : '高い・長い'}`); if (s.p.safe != null && (s.p.key === 'freeze' ? v > s.p.safe : v < s.p.safe)) { safe = false; notes.push(`⚠ ${s.n}が安全の基準に届いていません（${s.p.safe}${s.p.unit}以上）`); } }
  if (T.needSeal && !T.needSeal.includes(ver.pack.seal)) { safe = false; notes.push(`⚠ ${FSEAL[T.needSeal[0]][0]}が必要`); }
  if (!T.packs.includes(ver.pack.type)) notes.push(`${FPACK[ver.pack.type].name}は${T.name}にあまり向かない`);
  const q = ctx.q || 3, eq = ctx.eq != null ? ctx.eq : 1, sk = ctx.skill || 0;
  const mul = (.66 + q * .07) * (.86 + eq * .06) * (1 + sk * .02);   // シビア：原材料・設備・スタッフの腕で大きく変わる
  const A = {}; for (const a in ax) A[a] = clamp((ax[a].length ? ax[a].reduce((x, y) => x + y, 0) / ax[a].length : .75) * mul, 0, 1.05);
  A.look = clamp(A.look * (.9 + (T.packs.includes(ver.pack.type) ? .08 : 0) + (p.design.logo ? .03 : 0)), 0, 1.05);
  const score = Math.round((A.taste * .35 + A.aroma * .15 + A.texture * .25 + A.look * .15 + A.volume * .1) * 100);
  return { ax: A, score, safe, notes, cost: fUnitCost(p, ver) };
}
function rawPrice(id) { const I = ING[id]; if (!I || I.free) return 0; const per = I.price / Math.max(1e-6, I.buyQty || 1); return per * FCFG.rawMul; }
function needAmt(id, g) { const I = ING[id]; return I && I.unit !== 'g' && I.unit !== 'ml' ? g / (I.unitW || 100) : g; }
function packCost(ver) { return (FPACK[ver.pack.type].cost + FMAT[ver.pack.mat][1] + FSEAL[ver.pack.seal][1]) * (1 + (ver.pack.n - 1) * .3); }
function fUnitCost(p, ver) { let c = 0; for (const vi of ver.ings) c += rawPrice(vi.id) * needAmt(vi.id, vi.g); return Math.round(c + packCost(ver) + 12); }
function rankOf(sc) { for (const [r, t] of FCFG.rank) if (sc >= t) return r; return '不合格'; }

/* ---------- raw materials (factory stock) ---------- */
function rawAmt(id) { return (FS2().raw[id] || []).reduce((a, l) => a + l.amt, 0); }
function rawAdd(id, amt, q, src, fresh = 100) { const F = FS2(); (F.raw[id] = F.raw[id] || []).push({ lot: fNewId('R'), amt, q, src: src || null, day: S.day, fresh }); }
function rawTake(id, amt) { const F = FS2(); const L = (F.raw[id] || []).sort((a, b) => a.day - b.day); let need = amt, qs = 0, got = 0; const lots = []; for (const l of L) { if (need <= 1e-6) break; const t = Math.min(l.amt, need); l.amt -= t; need -= t; got += t; qs += l.q * t; lots.push({ lot: l.lot, id, amt: t, src: l.src }); } F.raw[id] = L.filter(l => l.amt > 1e-6); return { got, q: got ? qs / got : 3, lots }; }
function batchNeeds(p, ver, qty) { const out = {}; for (const vi of ver.ings) { if (ING[vi.id] && ING[vi.id].free) continue; out[vi.id] = (out[vi.id] || 0) + needAmt(vi.id, vi.g) * qty; } return out; }
function shortages(p, ver, qty) { return Object.entries(batchNeeds(p, ver, qty)).filter(([id, a]) => rawAmt(id) < a - 1e-6).map(([id, a]) => [id, a - rawAmt(id)]); }
function supplyHint(id) { const h = []; const inv = invAmt(id); if (inv > 0) h.push(`冷蔵庫・在庫に${r1(inv)}${ING[id].unit}（工場に運べます）`); if (CROPS[id]) h.push('農場で栽培できる'); if (/^rm_/.test(id) || id === 'milk') h.push('牧場で搾乳できる'); if (Object.values(AQS || {}).some(a => a.out === id)) h.push('養殖場で育てられる'); if (PARTS[id]) h.push('丸ごと・ブロックを自動解体で取得できる'); return h.join('・') || 'ショップから発注'; }

/* ---------- production engine ---------- */
function lineCount() { return FS2().size ? FCFG.sizes[FS2().size].lines : 0; }
function ensureLines() { const F = FS2(); while (F.lines.length < lineCount()) F.lines.push({ id: 'L' + (F.lines.length + 1), job: null, batch: null, status: '待機中', msg: '' }); }
function jobPriority(j) { return j.mode === 'reserve' ? (j.due ? 1000 - (j.due - S.day) : 500) : j.mode === 'schedule' ? 300 : 100; }
function eqBusy(F, exceptLine) { const u = {}; for (const L of F.lines) if (L !== exceptLine && L.batch) for (const k of prodEqs(F.products.find(p => p.id === L.batch.pid))) u[k] = (u[k] || 0) + 1; return u; }
function staffSkill() { const L = S.staff.filter(s => s.assign === 'factory'); if (!L.length) return 0; return Math.max(...L.map(s => (s.fsk || 3))); }
function tryStartBatch(F, L) {
  const cands = F.jobs.filter(j => j.status !== 'done' && j.status !== 'stopped' && !F.lines.some(x => x !== L && x.job === j.id)).sort((a, b) => jobPriority(b) - jobPriority(a));
  for (const j of cands) {
    if (j.mode === 'schedule' && j.day !== S.day) continue;
    const p = F.products.find(x => x.id === j.pid); if (!p) { j.status = 'done'; continue; } const ver = curVer(p, j.ver);
    const remain = j.mode === 'continuous' ? FCFG.batch : j.qty - j.done; if (remain <= 0) { j.status = 'done'; continue; }
    const qty = Math.min(FCFG.batch, remain);
    const why = (() => {
      const me = missingEq(p); if (me.length) return ['設備異常', `設備がない：${me.map(k => FEQ[k].name).join('・')}`];
      const busy = eqBusy(F, L); const conflict = prodEqs(p).find(k => (busy[k] || 0) >= feqLv(k)); if (conflict) return ['待機中', `${FEQ[conflict].name}を他のラインが使用中`];
      const broken = prodEqs(p).find(k => F.eq[k].broken); if (broken) return ['設備異常', `${FEQ[broken].name}がこわれています（「設備管理」で直せます）`];
      const need = F.lines.filter(x => x.batch).reduce((a2, x) => a2 + FTPL[F.products.find(q => q.id === x.batch.pid).tpl].staff, 0) + FTPL[p.tpl].staff; if (F.workers < need) return ['一時停止', `工場で働く人が足りません（${need}人必要・在籍${F.workers}人）`];
      const sh = shortages(p, ver, qty); if (sh.length) return ['原材料不足', `原材料不足：${sh.map(([id, a]) => `${ING[id].name} ${r1(a)}${ING[id].unit}`).join('、')}`];
      const st = FTPL[p.tpl].store; if (whUse(st) + qty * FPACK[ver.pack.type].vol > whCap(st)) return ['一時停止', `${STORE_N[st]}倉庫の容量不足`];
      const pc = packCost(ver) * qty; if (S.money < pc) return ['一時停止', '包装資材を買う資金が不足'];
      const ev = evalVer(p, ver); if (!ev.safe) return ['品質異常', '安全の基準に届いていないレシピです（「商品開発」で直しましょう）'];
      return null;
    })();
    if (why) { j.block = why[1]; if (j === cands[0]) { L.status = why[0]; L.msg = why[1]; } continue; }
    // reserve materials & start
    const used = []; let qsum = 0, gsum = 0;
    for (const [id, a] of Object.entries(batchNeeds(p, ver, qty))) { const r = rawTake(id, a); used.push(...r.lots); qsum += r.q * a; gsum += a; }
    fspend('pack', Math.round(packCost(ver) * qty));
    const rate = Math.min(...prodEqs(p).map(k => FEQ[k].speed * (1 + (F.eq[k].lv - 1) * .35) * (.6 + F.eq[k].cond * .4))) * (1 + staffSkill() * .02);
    L.job = j.id; L.batch = { id: fNewId('B'), pid: p.id, ver: ver.v, qty, prog: 0, mins: Math.max(20, qty / rate * 60), q: gsum ? qsum / gsum : 3, lots: used, start: nowT(), job: j.id };
    L.status = '製造中'; L.msg = ''; j.status = 'running'; j.block = ''; return true;
  }
  if (!L.batch) { if (!cands.length) { L.status = '待機中'; L.msg = ''; } } return false;
}
function finishBatch(F, L) {
  const b = L.batch; const p = F.products.find(x => x.id === b.pid); const ver = curVer(p, b.ver); const T = FTPL[p.tpl];
  const sk = staffSkill(); const eqAvg = prodEqs(p).reduce((a, k) => a + F.eq[k].lv * F.eq[k].cond, 0) / Math.max(1, prodEqs(p).length);
  const ev = evalVer(p, ver, { q: b.q, eq: eqAvg, skill: sk }); const qc = feqLv('qc'), hy = feqLv('hygiene');
  const recs = []; let defect = .01 + (qc ? 0 : .02) + Math.max(0, 3 - sk) * .004; let safe = ev.safe, rework = 0;
  for (const s of T.steps) {
    let ok = '良好', bad = false;
    if (s.qc === 'raw' && b.q < 2.2) { ok = '原材料の品質が低い'; defect += .04; bad = true; }
    if (s.eq) { const e = F.eq[s.eq]; e.cond = Math.max(.05, e.cond - .006 * b.qty / FCFG.batch); if (Math.random() < Math.max(0, .55 - e.cond) * .25 + .004) { e.broken = true; ok = '設備がこわれています（製造に影響します）'; bad = true; flog(`${FEQ[s.eq].name}が故障`); } }
    if (s.p && s.p.safe != null && s.eq && F.eq[s.eq].cond < .35 && Math.random() < .3) { ok = `温度が安定せず${s.n}が不十分`; safe = false; bad = true; }
    if (s.n.includes('混合') && sk < 2 && Math.random() < .08) { ok = '配合ミス'; defect += .08; bad = true; }
    if (s.n.includes('冷却') && F.eq[s.eq] && F.eq[s.eq].cond < .4 && Math.random() < .2) { ok = '冷却不良'; defect += .05; bad = true; }
    if (s.qc === 'pack' && Math.random() < .12) { const r = Math.round(b.qty * (.02 + Math.random() * .04)); rework += r; ok = `包装不良 ${r}${T.unit}（作りなおせます）`; bad = true; }
    recs.push({ step: s.n, eq: s.eq ? FEQ[s.eq].name : '—', ok, bad, temp: s.p ? `${ver.params[s.p.key]}${s.p.unit}` : '' });
  }
  if (!hy && Math.random() < .06) { recs.push({ step: '異物検査', eq: '—', ok: 'ゴミが混ざるおそれがあります（衛生設備がないため）→ 売らずに分けておきます', bad: true }); safe = false; }
  const rejected = Math.min(b.qty - rework, Math.round(b.qty * defect * (qc ? .7 : 1.2)));
  const accepted = safe ? b.qty - rejected - rework : 0; const rank = safe ? rankOf(ev.score * (1 - defect * .5)) : '不合格';
  const lot = { id: b.id, pid: p.id, ver: b.ver, made: S.day, produced: b.qty, accepted, rejected: safe ? rejected : b.qty - rework, rework: safe ? rework : 0, rank, score: ev.score, safe, recs, lots: b.lots, line: L.id, staff: S.staff.filter(s => s.assign === 'factory').map(s => s.name).join('・') || '作業員', q: r1(b.q), cost: Math.round(fUnitCost(p, ver) * b.qty) };
  F.batches.unshift(lot); F.batches.length = Math.min(F.batches.length, 120);
  if (accepted > 0 && rank !== '不合格') F.wh.push({ lot: b.id, pid: p.id, ver: b.ver, qty: accepted, rank, made: S.day, store: T.store, pack: ver.pack.type, fresh: 100 });
  const bad = (safe ? rejected : b.qty - rework) + (safe ? rework : 0); if (bad > 0) F.quarantine.push({ lot: b.id, pid: p.id, ver: b.ver, rej: safe ? rejected : b.qty - rework, rework: safe ? rework : 0, unsafe: !safe, rank: safe ? rankOf(ev.score - 10) : '不合格' });
  if (accepted && rank === '不合格') F.quarantine.push({ lot: b.id + 'x', pid: p.id, ver: b.ver, rej: accepted, rework: 0, unsafe: false, rank });
  F.fin.cogs += lot.cost; p.made += b.qty;
  const j = F.jobs.find(x => x.id === b.job); if (j) { j.done += accepted && rank !== '不合格' ? accepted : 0; j.made = (j.made || 0) + b.qty; if (j.mode !== 'continuous' && j.done >= j.qty) { j.status = 'done'; flog(`製造完了：${p.name} ${j.done}${T.unit}`); } }
  for (const s of S.staff.filter(x => x.assign === 'factory')) { s.fsk = Math.min(10, (s.fsk || 3) + .05); s.fatigue = Math.min(100, s.fatigue + 2); }
  if (!safe) flog(`⚠ ロット${b.id}は安全の基準に届かなかったので、売らずに分けておきます（${p.name}）`);
  L.batch = null; L.job = null;
}
function advanceLines(mins) {
  const F = FS2(); ensureLines(); let left = mins;
  while (left > 0.01) {
    for (const L of F.lines) if (!L.batch) tryStartBatch(F, L);
    const running = F.lines.filter(L => L.batch); if (!running.length) break;
    const step = Math.min(left, ...running.map(L => L.batch.mins * (1 - L.batch.prog)));
    for (const L of running) { L.batch.prog += step / L.batch.mins; fspend('utilities', Math.round(step / 60 * prodEqs(F.products.find(p => p.id === L.batch.pid)).reduce((a, k) => a + (FEQ[k].power || 0), 0) / 10)); if (L.batch.prog >= .9999) finishBatch(F, L); }
    left -= step;
  }
}
let _ftAcc = 0;
function factoryTick(endOfDay) {
  const F = S && S.factory; if (!F || !F.size) return;
  const T = nowT(); if (!F.clock) F.clock = T;
  const dayStart = S.day * 1440 + FCFG.open, dayEnd = S.day * 1440 + FCFG.close;
  const from = Math.max(F.clock, dayStart), to = Math.min(endOfDay ? dayEnd : T, dayEnd);
  if (to > from) { schedJobs(); advanceLines(to - from); advanceDeliveries(endOfDay ? (S.day + 1) * 1440 + FCFG.open : T); }
  F.clock = Math.max(F.clock, endOfDay ? dayEnd : T);
}
function schedJobs() { const F = FS2(); if (F.schedDone[S.day]) return; F.schedDone[S.day] = 1; const wd = weekday(); for (const it of F.sched[wd] || []) { if (it.pid === 'maint') { for (const k in F.eq) { F.eq[k].cond = 1; F.eq[k].broken = false; } flog('定期メンテナンスを実施'); continue; } F.jobs.push({ id: fNewId('J'), pid: it.pid, mode: 'schedule', qty: it.qty, done: 0, day: S.day, status: 'waiting' }); } for (const d in F.schedDone) if (+d < S.day - 14) delete F.schedDone[d]; }
const _frameFC = frame;
frame = function (now) { if (S && S.factory && S.factory.size && (_ftAcc += 1) % 20 === 0) factoryTick(false); return _frameFC(now); };

/* ---------- logistics ---------- */
function vehFree(v) { return !FS2().deliveries.some(d => d.veh === v.id && d.status !== 'done'); }
function shipOrder(o, vehIds) {
  const F = FS2(); const p = F.products.find(x => x.id === o.pid); const c = F.customers.find(x => x.id === o.cust); const T = FTPL[p.tpl];
  const minR = rankVal(FCTYPE[c.type].rank); const lots = F.wh.filter(l => l.pid === p.id && rankVal(l.rank) >= minR).sort((a, b) => a.made - b.made);
  const avail = lots.reduce((a, l) => a + l.qty, 0); if (avail < o.qty) return `出荷できる在庫が足りません（${avail}/${o.qty}・${FCTYPE[c.type].rank}ランク以上）`;
  const vs = vehIds.map(id => F.vehicles.find(v => v.id === id)).filter(Boolean); if (!vs.length) return '車両を選んでください';
  for (const v of vs) { if (!vehFree(v)) return `${FVEH[v.type].name}は配送中`; if (!TEMP_OK[T.store].includes(FVEH[v.type].temp)) return `${FVEH[v.type].name}は${STORE_N[T.store]}の温度管理ができません`; }
  const cap = vs.reduce((a, v) => a + FVEH[v.type].cap, 0); const vol = o.qty * FPACK[curVer(p).pack.type].vol; if (cap < vol) return `車に積みきれません（${Math.round(vol)}/${cap}）`;
  let need = o.qty; const taken = []; for (const l of lots) { if (!need) break; const t = Math.min(l.qty, need); l.qty -= t; need -= t; taken.push({ lot: l.lot, qty: t, rank: l.rank, fresh: l.fresh }); } F.wh = F.wh.filter(l => l.qty > 0);
  const spd = Math.min(...vs.map(v => FVEH[v.type].speed)) * (feqLv('shipping') ? 1.15 : 1); const mins = Math.round(c.dist / spd * 60 + 60);
  let cost = vs.reduce((a, v) => a + FVEH[v.type].fuel * c.dist * 2 + (FVEH[v.type].temp !== 'room' ? 2000 : 0), 0); fspend('logistics', Math.round(cost));
  const d = { id: fNewId('D'), order: o.id, veh: vs.map(v => v.id), ids: vs.map(v => v.id), qty: o.qty, lots: taken, depart: nowT(), arrive: nowT() + mins, back: nowT() + mins * 2, status: 'shipping', cost: Math.round(cost), events: [] };
  for (const v of vs) v.cond = Math.max(.2, (v.cond || 1) - .01);
  F.deliveries.push(d); o.status = 'shipping'; o.delivery = d.id; flog(`出荷：${p.name} ${o.qty}${T.unit} → ${c.name}（到着予定 ${Math.round(mins / 60 * 10) / 10}時間後）`); return null;
}
function advanceDeliveries(T) {
  const F = FS2();
  for (const d of F.deliveries) {
    if (d.status === 'shipping' && T >= d.arrive) {
      const o = F.orders.find(x => x.id === d.order); const c = F.customers.find(x => x.id === o.cust); const p = F.products.find(x => x.id === o.pid);
      const vs = d.ids.map(id => F.vehicles.find(v => v.id === id)).filter(Boolean);
      if (!d.rolled) { d.rolled = 1; const br = vs.find(v => Math.random() < (1 - (v.cond || 1)) * .15 + .005); if (br) { d.arrive += 180; d.back += 180; d.events.push(`${FVEH[br.type].name}が故障し3時間遅延`); continue; } if (Math.random() < .05) { d.arrive += 90; d.back += 90; d.events.push('渋滞で配送遅延'); continue; } }
      const dmg = Math.round(d.qty * FPACK[curVer(p).pack.type].break * (1 + Math.random())); if (dmg) d.events.push(`輸送中に${dmg}個破損`);
      const delivered = d.qty - dmg; const late = S.day > o.due;
      const rev = Math.round(delivered * o.price); fearn(rev); p.sold += delivered; o.status = late ? 'late' : 'done'; o.delivered = delivered; o.revenue = rev; d.status = 'returning'; d.done = S.day;
      c.trust = clamp(c.trust + (late ? -8 : 3) - (dmg > 0 ? 2 : 0) + (rankVal(d.lots[0] && d.lots[0].rank) >= 3 ? 1 : 0), 0, 100); c.sales = (c.sales || 0) + rev;
      const B = F.brands.find(b => b.id === p.brand); if (B) { B.aware = clamp(B.aware + .4 + delivered / 2000, 0, 100); B.trust = clamp(B.trust + (late ? -2 : .6), 0, 100); B.pop = clamp(B.pop + .2, 0, 100); B.sales = (B.sales || 0) + rev; }
      p.pop = clamp(p.pop + .5, 0, 100);
      flog(`納品完了：${c.name}へ${p.name} ${delivered}${FTPL[p.tpl].unit}・${yen(rev)}${late ? '（納期遅れ）' : ''}`);
    }
    if (d.status === 'returning' && T >= d.back) d.status = 'done';
  }
  F.deliveries = F.deliveries.filter(d => d.status !== 'done' || d.done > S.day - 7);
}

/* ---------- daily ---------- */
function factoryDay() {
  const F = FS2(); const notes = [];
  const wage = F.workers * FCFG.workerWage; if (wage) fspend('labor', wage);
  const up = Object.entries(F.eq).reduce((a, [k, e]) => a + (FEQ[k].upkeep || 0) * e.lv, 0) + F.vehicles.reduce((a, v) => a + FVEH[v.type].upkeep, 0); if (up) fspend('upkeep', up);
  for (const l of F.wh) l.fresh = Math.max(0, l.fresh - (l.store === 'freezer' ? .3 : l.store === 'fridge' ? 2 : 1) / FPACK[l.pack].keep);
  for (const id in F.raw) for (const l of F.raw[id]) l.fresh = Math.max(0, (l.fresh || 100) - 3);
  // warehouse temperature trouble (未確定：賞味期限の詳細計算はしない。鮮度低下のみ)
  if (Object.keys(F.eq).some(k => FEQ[k].wh && FEQ[k].wh !== 'room' && F.eq[k].cond < .3) && Math.random() < .2) { const l = F.wh.find(x => x.store !== 'room'); if (l) { l.fresh -= 25; notes.push('保管温度の異常で一部商品の鮮度が低下'); } }
  for (const l of F.wh) if (l.fresh < 40 && l.rank !== '不合格') { F.quarantine.push({ lot: l.lot, pid: l.pid, ver: l.ver, rej: l.qty, rework: 0, unsafe: true, rank: '不合格', why: '鮮度低下' }); l.qty = 0; notes.push('鮮度の落ちたものを、売らずに分けました'); } F.wh = F.wh.filter(l => l.qty > 0);
  // contracts → orders
  for (const k of F.contracts.filter(k => k.status === 'active')) {
    if (S.day > k.end) { k.status = 'ended'; notes.push(`契約満了：${custName(k.cust)}`); continue; }
    if ((S.day - k.start) % k.every === 0) { F.orders.push({ id: fNewId('O'), cust: k.cust, pid: k.pid, qty: k.qty, price: k.price, due: S.day + 3, status: 'accepted', contract: k.id, day: S.day }); notes.push(`定期注文：${custName(k.cust)} ${k.qty}個`); }
  }
  // spot orders from active customers
  for (const c of F.customers.filter(c => c.status === 'active')) {
    const cands = F.products.filter(p => p.versions.some(v => v.final)); if (!cands.length) continue;
    const p = cands[(Math.random() * cands.length) | 0]; const B = F.brands.find(b => b.id === p.brand) || { aware: 10, trust: 30 };
    const season = { juice: { 夏: 1.5, 冬: .7 }, curry: { 冬: 1.3, 夏: .8 }, beer: { 夏: 1.7, 冬: .6 }, choco: { 冬: 1.5, 夏: .5 }, gyoza: { 冬: 1.2 }, himono: { 秋: 1.2 }, udon: { 冬: 1.3 }, ramen: { 冬: 1.3, 夏: .8 } }[p.tpl] || {}; const dem = (.12 + B.aware / 300 + p.pop / 400 + c.trust / 500) * (season[season2()] || 1);
    if (Math.random() < dem) { const qty = Math.max(10, Math.round((40 + Math.random() * 160) * FCTYPE[c.type].size * (1 + B.aware / 100) / 10) * 10); F.orders.push({ id: fNewId('O'), cust: c.id, pid: p.id, qty, price: Math.round(p.price * FCFG.wholesale * FCTYPE[c.type].price * (.92 + Math.random() * .12)), due: S.day + 2 + ((Math.random() * 5) | 0), status: 'offer', day: S.day }); notes.push(`注文の打診：${c.name}（${p.name} ${qty}）`); }
  }
  for (const o of F.orders) { if (o.status === 'offer' && S.day > o.day + 2) o.status = 'expired'; if (o.status === 'accepted' && S.day > o.due + 3) { o.status = 'cancel'; const c = F.customers.find(x => x.id === o.cust); c.trust = clamp(c.trust - 15, 0, 100); const k = F.contracts.find(x => x.id === o.contract); if (k) { k.violations = (k.violations || 0) + 1; if (k.violations >= 3) { k.status = 'terminated'; notes.push(`契約違反が続き、${c.name}との契約が解除された`); } } notes.push(`在庫がなくて注文がキャンセルされました：${c.name}（信頼が下がりました）`); } }
  F.orders = F.orders.filter(o => !['expired', 'cancel'].includes(o.status) || o.day > S.day - 10);
  for (const s of S.staff.filter(x => x.assign === 'factory')) s.fatigue = Math.max(0, s.fatigue - 10);
  const t = F.today || {}; F.daily.push({ day: S.day - 1, sales: t.sales || 0, cost: Object.entries(t).filter(([k]) => k !== 'sales').reduce((a, [, v]) => a + v, 0) }); if (F.daily.length > 60) F.daily.shift(); F.today = {};
  S.prodNotes = (S.prodNotes || []).concat(notes.slice(0, 4).map(n => '🏭' + n));
}
const season2 = () => season();
const custName = id => (FS2().customers.find(c => c.id === id) || {}).name || '?';
