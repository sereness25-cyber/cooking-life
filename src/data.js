'use strict';
/* =========================================================
   COOKING LIFE — data definitions
   ========================================================= */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function hx(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function rgb(c, a = 1) { return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function shade(c, f) { return f >= 0 ? mixc(c, [255, 255, 255], f) : mixc(c, [0, 0, 0], -f); }
const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = n => Math.round(n * 10) / 10;

const TK = ['甘味', '塩味', '酸味', '苦味', 'うま味', '辛味', 'コク', '香り'];
const V0 = () => [0, 0, 0, 0, 0, 0, 0, 0];

/* ---- cooking profiles ---- */
const PROF = {
  beef: { meat: 1, safe: 0, ideal: [52, 63], ok: [46, 72], over: 82, moist: .22, label: '牛肉' },
  pork: { meat: 1, safe: 63, ideal: [66, 77], ok: [63, 83], over: 90, moist: .25, label: '豚肉' },
  chicken: { meat: 1, safe: 72, ideal: [73, 82], ok: [72, 88], over: 93, moist: .25, label: '鶏肉' },
  mince: { meat: 1, safe: 72, ideal: [72, 80], ok: [70, 86], over: 93, moist: .26, label: 'ひき肉' },
  fish: { meat: 1, safe: 0, ideal: [50, 62], ok: [42, 72], over: 82, moist: .2, label: '魚' },
  egg: { egg: 1 },
  root: { softTime: 70, ideal: [.9, 1.45], over: 2.3, rawOk: .2 },
  veg: { softTime: 32, ideal: [.35, 1.3], over: 2.6, rawOk: .75 },
  aromatic: { softTime: 18, ideal: [.3, 2.2], over: 5, rawOk: .6 },
  pasta: { softTime: 95, ideal: [.86, 1.06], over: 1.4, rawOk: 0 },
  rice: { rice: 1 },
  herb: { softTime: 10, ideal: [0, .4], over: 3, rawOk: 1 },
  none: {}
};

/* ---- ingredients ---- */
const ING = {};
function D(id, name, cat, o) {
  ING[id] = Object.assign({ id, name, cat, unit: 'g', kind: 'solid', store: 'fridge', shelf: 7, water: .7, taste: V0(), look: 'generic', col: '#cccccc', prof: 'none', dims: [50, 50, 50], brown: 1, tier: 0, shops: ['super'], buyQty: 100, price: 100, unitW: 1, tsp: 5 }, o);
}
// main ingredients (become pieces)
D('egg', '卵', '卵', { unit: '個', unitW: 60, buyQty: 6, price: 220, store: 'fridge', shelf: 14, water: .75, taste: [.1, .05, 0, 0, .5, 0, .8, .3], look: 'egg', col: '#f1e5cf', ckCol: '#fbfaf5', prof: 'egg', dims: [58, 44, 44], brown: 1.15, shops: ['super', 'greengrocer', 'luxury'] });
D('onion', '玉ねぎ', '野菜', { unit: '個', unitW: 200, buyQty: 1, price: 50, store: 'room', shelf: 30, water: .89, taste: [.5, 0, .05, .05, .2, .5, .1, .6], look: 'onion', col: '#f4efdc', skin: '#b98443', ckCol: '#e9d7a6', prof: 'veg', dims: [80, 80, 76], peel: .08, caramel: 1, cookShift: 1, brown: 1.1, shops: ['super', 'greengrocer'] });
D('potato', 'じゃがいも', '野菜', { unit: '個', unitW: 150, buyQty: 1, price: 45, store: 'room', shelf: 30, water: .79, taste: [.15, 0, 0, .02, .2, 0, .3, .1], look: 'potato', col: '#efdca2', skin: '#a87b4a', ckCol: '#f3dc8e', prof: 'root', dims: [90, 64, 56], peel: .1, brown: 1.2, hard: 1.3, shops: ['super', 'greengrocer'] });
D('carrot', 'にんじん', '野菜', { unit: '本', unitW: 150, buyQty: 1, price: 45, store: 'fridge', shelf: 14, water: .89, taste: [.5, 0, 0, .05, .1, 0, .1, .3], look: 'carrot', col: '#e8701f', ckCol: '#f08a3a', prof: 'root', dims: [165, 36, 36], peel: .05, caramel: .6, hard: 1.4, shops: ['super', 'greengrocer'] });
D('cabbage', 'キャベツ', '野菜', { unit: 'g', buyQty: 300, price: 90, store: 'fridge', shelf: 10, water: .92, taste: [.4, 0, 0, .05, .15, 0, .1, .2], look: 'cabbage', col: '#c6dc98', ckCol: '#d8e2a8', prof: 'veg', dims: [130, 110, 80], caramel: .4, shops: ['super', 'greengrocer'] });
D('tomato', 'トマト', '野菜', { unit: '個', unitW: 180, buyQty: 1, price: 90, store: 'fridge', shelf: 7, water: .94, taste: [.5, 0, .5, 0, .8, 0, .1, .4], look: 'tomato', col: '#d8392b', ckCol: '#c83a22', prof: 'veg', dims: [72, 72, 64], liq: '#c8402a', shops: ['super', 'greengrocer'] });
D('negi', '長ねぎ', '野菜', { unit: '本', unitW: 100, buyQty: 1, price: 90, store: 'fridge', shelf: 10, water: .9, taste: [.4, 0, 0, 0, .3, .4, 0, 1.4], look: 'negi', col: '#eef1df', green: '#5f9a3c', ckCol: '#e2deb2', prof: 'veg', dims: [300, 18, 18], cookShift: 1, caramel: .5, shops: ['super', 'greengrocer'] });
D('garlic', 'にんにく', '香味野菜', { unit: '片', unitW: 6, buyQty: 1, price: 20, store: 'room', shelf: 60, water: .6, taste: [.2, 0, 0, .1, .3, .8, .2, 6], look: 'garlic', col: '#f3ecd8', skin: '#e5d3c4', ckCol: '#e9cf8f', prof: 'aromatic', dims: [26, 16, 15], peel: .12, cookShift: 1, aromaHeat: 1, brown: 1.6, shops: ['super', 'greengrocer', 'spice'] });
D('ginger', '生姜', '香味野菜', { unit: 'g', buyQty: 30, price: 60, store: 'fridge', shelf: 21, water: .9, taste: [.1, 0, 0, .1, .1, 1.4, 0, 4], look: 'ginger', col: '#f0dea2', skin: '#c9a46b', prof: 'aromatic', dims: [45, 30, 20], peel: .08, aromaHeat: 1, shops: ['super', 'greengrocer'] });
D('beef', '牛ステーキ肉', '牛肉', { unit: 'g', buyQty: 200, price: 900, store: 'fridge', shelf: 4, water: .6, fat: .2, taste: [.05, .08, 0, 0, 1, 0, 1.2, .4], look: 'beef', col: '#b3303a', ckCol: '#8d6656', prof: 'beef', dims: [140, 92, 22], raw: 1, shops: ['super', 'butcher', 'luxury'] });
D('pork', '豚バラ薄切り', '豚肉', { unit: 'g', buyQty: 200, price: 380, store: 'fridge', shelf: 4, water: .55, fat: .35, taste: [.05, .06, 0, 0, .9, 0, 1.5, .3], look: 'pork', col: '#d98583', ckCol: '#d8c2ad', prof: 'pork', dims: [180, 40, 3], raw: 1, slice: 25, shops: ['super', 'butcher'] });
D('chicken', '鶏もも肉', '鶏肉', { unit: 'g', buyQty: 250, price: 330, store: 'fridge', shelf: 3, water: .7, fat: .14, taste: [.03, .06, 0, 0, .8, 0, .9, .3], look: 'chicken', col: '#eaaa9c', ckCol: '#efe0c8', prof: 'chicken', dims: [150, 110, 24], raw: 1, shops: ['super', 'butcher'] });
D('mince', '合いびき肉', 'その他の肉', { unit: 'g', buyQty: 200, price: 340, store: 'fridge', shelf: 2, water: .62, fat: .2, taste: [.05, .06, 0, 0, .9, 0, 1.2, .3], look: 'mince', col: '#c45c5e', ckCol: '#8a6a58', prof: 'mince', kind: 'paste', dims: [110, 80, 22], raw: 1, shops: ['super', 'butcher'] });
D('salmon', '鮭切り身', '魚介類', { unit: 'g', buyQty: 100, price: 260, store: 'fridge', shelf: 3, water: .7, fat: .12, taste: [0, .15, 0, 0, 1.1, 0, 1, .5], look: 'salmon', col: '#f08c60', ckCol: '#f7c6a8', prof: 'fish', dims: [120, 62, 20], raw: 1, tier: 1, shops: ['super', 'fishmonger'] });
D('pasta', 'スパゲッティ', '麺類', { unit: 'g', buyQty: 500, price: 240, store: 'room', shelf: 365, water: .1, taste: [.05, 0, 0, 0, .05, 0, .1, .05], look: 'pasta', col: '#e9c879', ckCol: '#f1dc9a', prof: 'pasta', dims: [250, 22, 22], shops: ['super'] });
D('rice', 'ご飯', '米', { unit: 'g', buyQty: 400, price: 150, water: .6, taste: [.4, 0, 0, 0, .1, 0, .2, .1], look: 'rice', col: '#f6f3ec', prof: 'rice', kind: 'grain', dims: [120, 100, 25], store: 'room', shelf: 2, shops: ['super'] });
D('basil', 'バジル', 'ハーブ', { unit: 'g', buyQty: 15, price: 160, store: 'fridge', shelf: 5, water: .9, taste: [.1, 0, 0, .2, .1, 0, 0, 25], look: 'herb', col: '#3f8d3b', ckCol: '#2d5a2a', prof: 'herb', dims: [60, 40, 2], tier: 1, shops: ['spice', 'greengrocer'] });
D('parsley', 'パセリ', 'ハーブ', { unit: 'g', buyQty: 20, price: 100, store: 'fridge', shelf: 6, water: .88, taste: [0, 0, 0, .3, .1, 0, 0, 12], look: 'herb', col: '#2f7d33', ckCol: '#2a5626', prof: 'herb', dims: [55, 45, 3], shops: ['super', 'greengrocer'] });
// seasonings (used from the seasoning tab)
const SEA = (id, name, cat, o) => D(id, name, cat, Object.assign({ kind: 'season', store: 'room', shelf: 365, water: 0, sol: 1 }, o));
SEA('salt', '塩', '調味料', { buyQty: 1000, price: 120, taste: [0, 100, 0, 0, 0, 0, 0, 0], tsp: 6, col: '#f4f4f4', form: 'powder' });
SEA('pepper', 'こしょう', 'スパイス', { buyQty: 50, price: 250, taste: [0, 0, 0, 1, 0, 40, 0, 50], tsp: 2.5, col: '#3b3530', form: 'powder', sol: 0, spice: 1 });
SEA('sugar', '砂糖', '調味料', { buyQty: 1000, price: 220, taste: [25, 0, 0, 0, 0, 0, 0, 0], tsp: 3, col: '#fbfbf7', form: 'powder' });
SEA('soy', '醤油', '調味料', { unit: 'ml', buyQty: 500, price: 250, taste: [1, 16, .5, .2, 8, 0, 1, 6], tsp: 6, col: '#3b1d0c', liq: '#4a2410', form: 'liquid', water: .7, tint: 1 });
SEA('mirin', 'みりん', '調味料', { unit: 'ml', buyQty: 500, price: 350, taste: [12, 0, 0, 0, 1, 0, 1, 3], tsp: 6, col: '#c99b4c', liq: '#c79a4a', form: 'liquid', water: .5 });
SEA('miso', '味噌', '調味料', { buyQty: 500, price: 350, taste: [2, 12, .5, .2, 9, 0, 3, 4], tsp: 6, col: '#a97b3f', liq: '#b08349', form: 'paste', water: .45, tint: 1, fridgeAfter: 1 });
SEA('vinegar', '酢', '調味料', { unit: 'ml', buyQty: 500, price: 200, taste: [.5, 0, 25, 0, .5, 0, 0, 2], tsp: 5, col: '#efe5c8', liq: '#efe6c9', form: 'liquid', water: .95 });
SEA('ketchup', 'ケチャップ', '調味料', { buyQty: 500, price: 250, taste: [10, 3.3, 6, 0, 4, .2, 1, 2], tsp: 6, col: '#b3261e', liq: '#b3261e', form: 'paste', water: .65, tint: 1 });
SEA('curry', 'カレールー', '調味料', { buyQty: 200, price: 280, taste: [3, 10, .5, .8, 6, 3, 10, 12], tsp: 20, spoonName: '1かけ', col: '#7e4f1a', liq: '#8a5a1d', form: 'solid', water: .05, tint: 1, thick: 1, tier: 1, shops: ['super', 'spice'] });
SEA('consomme', 'コンソメ', '調味料', { buyQty: 50, price: 200, taste: [2, 40, 0, 0, 25, 0, 3, 8], tsp: 5, spoonName: '1個', col: '#c9a24a', liq: '#d1ac5a', form: 'solid', tier: 1, shops: ['super', 'spice'] });
SEA('chili', '唐辛子', 'スパイス', { buyQty: 20, price: 200, taste: [0, 0, 0, .5, 0, 150, 0, 10], tsp: 1, col: '#b8231a', form: 'powder', sol: 0, spice: 1, tier: 1, shops: ['spice'] });
SEA('oliveoil', 'オリーブオイル', '油脂', { unit: 'ml', buyQty: 500, price: 700, taste: [0, 0, 0, .3, 0, .2, 10, 6], tsp: 4, col: '#b7a838', form: 'oil', sol: 0, shops: ['super', 'spice', 'luxury'] });
SEA('oil', 'サラダ油', '油脂', { unit: 'ml', buyQty: 1000, price: 350, taste: [0, 0, 0, 0, 0, 0, 8, .5], tsp: 4, col: '#e8d48a', form: 'oil', sol: 0 });
SEA('butter', 'バター', '乳製品', { buyQty: 200, price: 450, taste: [.1, .15, 0, 0, .2, 0, 8, 3], tsp: 10, spoonName: '1かけ', col: '#f3df8f', form: 'fat', sol: 0, store: 'fridge', shelf: 60, shops: ['super', 'luxury'] });
SEA('milk', '牛乳', '乳製品', { unit: 'ml', buyQty: 1000, price: 240, taste: [.4, .03, 0, 0, .1, 0, .6, .2], tsp: 15, spoonName: '大さじ', col: '#f6f3ea', liq: '#f3efe4', form: 'liquid', water: .88, store: 'fridge', shelf: 7, sol: 1 });
SEA('flour', '小麦粉', '製菓材料', { buyQty: 1000, price: 200, taste: [0, 0, 0, 0, 0, 0, .1, .05], tsp: 3, col: '#f7f4ee', form: 'coat', sol: 0 });
SEA('katakuri', '片栗粉', '製菓材料', { buyQty: 300, price: 180, taste: [0, 0, 0, 0, 0, 0, 0, 0], tsp: 3, col: '#fbfbfa', form: 'coat', sol: 0 });
SEA('panko', 'パン粉', '製パン材料', { buyQty: 200, price: 150, taste: [.1, .02, 0, 0, .1, 0, .2, .3], tsp: 1.5, col: '#eccf8e', form: 'coat', sol: 0 });
SEA('water', '水', '飲料材料', { unit: 'ml', buyQty: 0, price: 0, tsp: 15, col: '#bcd7e6', liq: '#9cc3d8', form: 'liquid', water: 1, free: 1, sol: 0 });

const SEASON_ORDER = ['salt', 'pepper', 'sugar', 'soy', 'mirin', 'miso', 'vinegar', 'ketchup', 'curry', 'consomme', 'chili', 'oil', 'oliveoil', 'butter', 'milk', 'flour', 'katakuri', 'panko', 'water'];
const isSeason = id => ING[id] && ING[id].kind === 'season';
const MEATY = p => !!PROF[(ING[p] || {}).prof]?.meat;

/* ---- shops ---- */
const SHOPS = {
  super: { name: 'スーパー', desc: 'ひととおりの食材がそろいます。品質はふつうです', mul: 1, q: [2, 2], fresh: [82, 100] },
  butcher: { name: '精肉店', desc: 'お肉の品質が高いお店です', mul: 1.3, q: [3, 4], fresh: [92, 100] },
  fishmonger: { name: '鮮魚店', desc: 'とれたての新鮮な魚介が買えます', mul: 1.2, q: [3, 4], fresh: [95, 100], need: 2 },
  greengrocer: { name: '八百屋', desc: '野菜が安くて新鮮です', mul: .85, q: [3, 3], fresh: [92, 100] },
  spice: { name: 'スパイス専門店', desc: 'スパイス・ハーブ・カレールウなどが買えます', mul: 1.3, q: [4, 4], fresh: [95, 100], need: 1 },
  luxury: { name: '高級食材店', desc: '最高品質の食材がそろいます', mul: 2.4, q: [5, 5], fresh: [98, 100], need: 5 }
};

/* ---- tools ---- */
const PANS = {
  nonstick: { name: 'フッ素加工フライパン', resp: .035, cap: .9, stick: 0, col: '#26282b', rim: '#3a3d41', price: 3000, note: '食材がくっつきにくいフライパン。強火は少し苦手です' },
  iron: { name: '鉄フライパン', resp: .022, cap: 2.2, stick: 1, col: '#3b3f44', rim: '#50565c', price: 6500, note: '熱をためこむので、おいしそうな焼き色がつきます。油をひいて使いましょう' },
  copper: { name: '銅フライパン', resp: .065, cap: 1.4, stick: .6, col: '#7a4a2c', rim: '#b8774a', price: 18000, note: '熱がすぐに伝わるので、火加減を変えるとすぐ反応します' }
};
const KNIVES = {
  santoku: { name: '三徳包丁', wear: 1, peel: 1, price: 4000, note: '万能' },
  gyuto: { name: '牛刀', wear: .6, peel: 1, price: 12000, note: '切れ味が長く続きます' },
  petty: { name: 'ペティナイフ', wear: 1.1, peel: 1.6, price: 3500, note: '皮むきがすばやくできます' }
};
const GEAR = {
  thermo: { name: '芯温計', price: 2500, note: '食材の中まで何℃か、正確に測れます' },
  scale: { name: 'デジタルスケール', price: 2000, note: '入れた量が 0.1g 単位でわかります' },
  whetstone: { name: '砥石', price: 3000, note: '包丁を研いで、切れ味をもどせます' },
  analyzer: { name: '味覚分析機', price: 30000, note: '味見のとき、味のグラフが正確に出ます' }
};

/* ---- start environments ---- */
const ENVS = {
  home: { name: '自宅キッチン', tag: 'A', desc: '基本の道具で、のんびり料理を楽しめます。お金はかかりません。', money: 30000, upkeep: 0,
    tools: { pans: ['nonstick'], pan: 'nonstick', knives: ['santoku'], knife: 'santoku', sharp: 80, scale: true },
    pantry: [['salt', 1000], ['pepper', 50], ['sugar', 1000], ['soy', 500], ['oil', 1000], ['egg', 6], ['onion', 2], ['potato', 2], ['rice', 400]] },
  rest: { name: '小さなレストラン', tag: 'B', desc: '客席4席・コンロ1台のお店。最初から営業できます。1日 ¥2,500 かかります。', money: 20000, upkeep: 2500, rest: true,
    tools: { pans: ['iron', 'nonstick'], pan: 'iron', knives: ['santoku'], knife: 'santoku', sharp: 90, scale: true },
    pantry: [['salt', 1000], ['pepper', 50], ['sugar', 1000], ['soy', 500], ['mirin', 500], ['oil', 1000], ['butter', 200], ['egg', 6], ['onion', 3], ['potato', 3], ['carrot', 2], ['cabbage', 300], ['rice', 800], ['pork', 200]] },
  rental: { name: 'レンタルキッチン', tag: 'C', desc: 'いい設備を借りて料理できます。使った日だけ ¥1,500 かかります。', money: 42000, upkeep: 0, rentFee: 1500,
    tools: { pans: ['copper', 'iron'], pan: 'copper', knives: ['gyuto'], knife: 'gyuto', sharp: 100, scale: true, thermo: true },
    pantry: [['salt', 1000], ['pepper', 50], ['oil', 1000]] },
  lab: { name: '料理研究室', tag: 'D', desc: 'いい道具と味を調べる機械がそろっています。料理の研究にぴったり。1日 ¥1,000 かかります。', money: 15000, upkeep: 1000,
    tools: { pans: ['copper', 'iron', 'nonstick'], pan: 'copper', knives: ['gyuto', 'petty'], knife: 'gyuto', sharp: 100, scale: true, thermo: true, whetstone: true, analyzer: true },
    pantry: [['salt', 1000], ['pepper', 50], ['sugar', 1000], ['soy', 500], ['oliveoil', 500], ['oil', 1000], ['egg', 6], ['onion', 1], ['garlic', 2]] }
};

/* ---- skills ---- */
const SKILLS = {
  knife: { name: '包丁技術', unlocks: { 2: '切る位置の線が出る', 3: '同じ大きさに自動で切れる（自動カット）', 5: '切ったものの大きさがそろいやすくなる' } },
  heat: { name: '火加減', unlocks: { 2: '焼き色と、中の温度の目安が出る', 4: '焦げ警告', 6: '温度の目安がより正確になる' } },
  taste: { name: '味覚', unlocks: { 2: '味のグラフが出る（まだおおまか）', 3: '調味料が多いか少ないかがわかる', 5: '味のグラフがより正確になる', 7: '食材どうしの相性がわかる' } },
  plate: { name: '盛り付け', unlocks: { 2: '盛り付けのお手本が出る', 3: '盛り付けをお手本として保存できる' } }
};
const XP_T = [0, 60, 180, 400, 800, 1500, 2500, 4000, 6000, 9000];
const lvl = xp => { let l = 1; for (let i = 1; i < XP_T.length; i++) if (xp >= XP_T[i]) l = i + 1; return l; };

/* ---- recipes (定番料理) ---- */
// need: {i: ingredient id(s, | separated), m: method (pan/boil/fry/raw/mix), g: min grams}
const RECIPES = [
  { id: 'medamayaki', name: '目玉焼き', genre: '洋食', need: [{ i: 'egg', m: 'pan', g: 40 }], opt: ['salt', 'pepper', 'soy'], chk: f => f.eggStir < .6 && !f.eggMixed ? 1 : .3,
    steps: ['フライパンに油を入れ中火で予熱', '卵をフライパンの上でスワイプして割る', '白身が固まるまで焼く（フタをすると黄身が固まる）', '皿に盛り、塩こしょう'] },
  { id: 'scrambled', name: 'スクランブルエッグ', genre: '洋食', need: [{ i: 'egg', m: 'pan', g: 40 }], opt: ['milk', 'butter', 'salt', 'pepper'], chk: f => f.eggStir >= 1.2 ? 1 : .35,
    steps: ['ボウルで卵を割り、牛乳・塩を加えてよく混ぜる', 'バターを入れたフライパンに卵液を移す', '弱〜中火で円を描くように大きくかき混ぜる', '半熟のうちに皿へ'] },
  { id: 'tamagoyaki', name: '卵焼き', genre: '和食', need: [{ i: 'egg', m: 'pan', g: 80 }, { i: 'sugar|mirin', g: 2 }], opt: ['soy', 'salt'], chk: f => f.eggMixed && f.eggStir < 1.2 ? 1 : .4,
    steps: ['卵2〜3個を割り、砂糖・醤油を加えて混ぜる', '油をひいたフライパンを中火で熱し卵液を流す', 'かき混ぜずに焼き固め、裏返す', '切り分けて盛る'] },
  { id: 'yudetamago', name: 'ゆで卵', genre: '和食', need: [{ i: 'egg', m: 'boil', g: 40 }], opt: ['salt'], chk: f => f.eggWhole ? 1 : .3,
    steps: ['鍋に水を入れて沸騰させる', '殻付きの卵をそのまま鍋へ', '半熟は約6分、固ゆでは10分以上', '皿に盛る（包丁で切ると断面が見える）'] },
  { id: 'steak', name: 'ビーフステーキ', genre: '洋食', need: [{ i: 'beef', m: 'pan', g: 100 }, { i: 'salt', g: .5 }], opt: ['pepper', 'garlic', 'butter', 'soy'], chk: f => f.beefThick >= 10 ? 1 : .6,
    steps: ['牛肉に塩こしょうで下味', 'フライパンを強火でしっかり予熱（200℃前後）', '肉を入れ焼き色が付いたら裏返す', '好みの焼き加減で取り出し、皿へ'] },
  { id: 'yasaiitame', name: '野菜炒め', genre: '中華', need: [{ i: 'cabbage', m: 'pan', g: 60 }, { i: 'carrot|onion|negi', m: 'pan', g: 20 }], opt: ['pork', 'salt', 'pepper', 'soy', 'oil'],
    steps: ['キャベツはざく切り、にんじんは細切り', '強火のフライパンに油、（豚肉→）硬い野菜から炒める', '全体をあおって均一に火を通す', '塩こしょう・醤油で味を調える'] },
  { id: 'shogayaki', name: '豚の生姜焼き', genre: '和食', need: [{ i: 'pork', m: 'pan', g: 80 }, { i: 'ginger', g: 3 }, { i: 'soy', g: 4 }], opt: ['mirin', 'sugar', 'onion', 'cabbage'],
    steps: ['生姜をすりおろす（みじん切り）', 'ボウルで醤油・みりん・生姜を合わせ豚肉を漬ける', 'フライパンで豚肉を焼き、タレを絡める', '千切りキャベツと盛り付け'] },
  { id: 'fries', name: 'フライドポテト', genre: '洋食', need: [{ i: 'potato', m: 'fry', g: 80 }], opt: ['salt'], chk: f => f.cutOf.potato === '細切り' || f.cutOf.potato === 'ぶつ切り' || f.cutOf.potato === '角切り' ? 1 : .7,
    steps: ['じゃがいもを皮付きのまま or 皮をむいて棒状に切る', '鍋に油を入れ170℃前後に熱する', 'きつね色になるまで揚げる', '油を切って塩をふる'] },
  { id: 'nikujaga', name: '肉じゃが', genre: '和食', need: [{ i: 'potato', m: 'boil', g: 80 }, { i: 'onion', m: 'boil', g: 30 }, { i: 'beef|pork', m: 'boil', g: 40 }, { i: 'soy', g: 6 }, { i: 'sugar|mirin', g: 3 }], opt: ['carrot', 'mirin', 'oil'],
    steps: ['じゃがいも・にんじんは乱切り、玉ねぎはくし切り', '鍋に具材と水（ひたひた）を入れる', '醤油・砂糖・みりんで味付けし、中火で煮込む', '竹串が通るまで煮たら盛る（煮崩れ注意）'] },
  { id: 'curry', name: 'カレーライス', genre: '洋食', need: [{ i: 'curry', g: 15 }, { i: 'potato|carrot|onion', m: 'boil', g: 50 }, { i: 'rice', g: 100 }], opt: ['pork', 'beef', 'chicken', 'oil'],
    steps: ['肉・野菜を角切りにし、鍋で軽く炒める', '水を加えて具が柔らかくなるまで煮る', '火を弱めてカレールーを溶かし、時々かき混ぜる', '深皿にご飯を盛り、カレーをかける'] },
  { id: 'misosoup', name: '味噌汁', genre: '和食', need: [{ i: 'miso', g: 8 }, { i: 'water', g: 120 }], opt: ['negi', 'cabbage', 'onion', 'potato', 'egg'], chk: f => f.soup ? 1 : .3,
    steps: ['鍋に水を入れ、具材を煮る', '具が柔らかくなったら火を弱める', '味噌を溶き入れる（煮立てすぎない）', '深皿に注ぐ'] },
  { id: 'tomatopasta', name: 'トマトパスタ', genre: '洋食', need: [{ i: 'pasta', m: 'boil', g: 60 }, { i: 'tomato', g: 60 }, { i: 'garlic', g: 2 }], opt: ['oliveoil', 'basil', 'salt', 'onion'],
    steps: ['湯に塩を入れパスタを茹でる（約8〜9分でアルデンテ）', 'にんにくをみじん切りにし、オリーブオイルで香りを出す', '角切りトマトを加えて煮詰める', 'パスタを絡めて盛り、バジルを飾る'] },
  { id: 'peperoncino', name: 'ペペロンチーノ', genre: '洋食', need: [{ i: 'pasta', m: 'boil', g: 60 }, { i: 'garlic', g: 2 }, { i: 'chili', g: .1 }, { i: 'oliveoil', g: 4 }], opt: ['salt', 'parsley'],
    steps: ['塩を入れた湯でパスタを茹でる', 'オリーブオイル・にんにく・唐辛子を弱火で熱する', 'パスタと茹で汁少々を加えて和える', '盛り付けてパセリを散らす'] },
  { id: 'chahan', name: 'チャーハン', genre: '中華', need: [{ i: 'rice', m: 'pan', g: 100 }, { i: 'egg', m: 'pan', g: 30 }], opt: ['negi', 'soy', 'pork', 'salt', 'pepper', 'oil'],
    steps: ['長ねぎをみじん切り', 'フライパンを強火で熱し油、溶き卵を入れる', 'すぐにご飯を加え、あおりながらほぐす', 'ねぎ・塩・こしょう・醤油で仕上げる'] },
  { id: 'meuniere', name: '鮭のムニエル', genre: '洋食', need: [{ i: 'salmon', m: 'pan', g: 60 }, { i: 'flour', g: 1 }, { i: 'butter', g: 3 }], opt: ['salt', 'pepper', 'parsley'],
    steps: ['鮭に塩こしょうをして小麦粉をまぶす', 'フライパンにバターを溶かす（焦がしすぎない）', '皮目から中火で焼き、裏返す', '皿に盛り、焦がしバターをかける'] },
  { id: 'hamburg', name: 'ハンバーグ', genre: '洋食', need: [{ i: 'mince', m: 'pan', g: 80 }, { i: 'onion', g: 15 }, { i: 'egg|panko', g: 5 }], opt: ['salt', 'pepper', 'ketchup', 'milk', 'panko', 'egg'], chk: f => f.kneaded ? 1 : .6,
    steps: ['玉ねぎをみじん切り', 'ボウルでひき肉・玉ねぎ・卵・パン粉・塩をこねる（左右に動かす）', '分割して成形し、フライパンで両面を焼く', 'フタをして中まで火を通す（中心72℃以上）'] },
  { id: 'karaage', name: '鶏の唐揚げ', genre: '和食', need: [{ i: 'chicken', m: 'fry', g: 80 }, { i: 'katakuri|flour', g: 2 }, { i: 'soy', g: 3 }], opt: ['garlic', 'ginger', 'salt'],
    steps: ['鶏肉を一口大に切る', 'ボウルで醤油・にんにく・生姜と揉み込む', '片栗粉をまぶす', '170℃の油で中心まで揚げる（72℃以上）'] },
  { id: 'teriyaki', name: '照り焼きチキン', genre: '和食', need: [{ i: 'chicken', m: 'pan', g: 100 }, { i: 'soy', g: 5 }, { i: 'mirin|sugar', g: 4 }], opt: ['salt', 'cabbage'],
    steps: ['鶏肉の皮目から中火で焼く', '裏返して中まで火を通す', '醤油・みりん・砂糖を加えて煮詰め、照りを出す', '切り分けて盛る'] },
  { id: 'vegsoup', name: '野菜のコンソメスープ', genre: '洋食', need: [{ i: 'consomme', g: 3 }, { i: 'water', g: 150 }, { i: 'onion|carrot|cabbage|potato|tomato', g: 30 }], opt: ['salt', 'pepper', 'parsley'], chk: f => f.soup ? 1 : .4,
    steps: ['野菜を角切りにする', '鍋で水とコンソメを沸かす', '野菜を柔らかくなるまで煮る', '深皿に注ぐ'] },
  { id: 'tomatosalad', name: 'トマトサラダ', genre: '洋食', need: [{ i: 'tomato', m: 'raw', g: 60 }, { i: 'oliveoil|vinegar|salt', g: .3 }], opt: ['onion', 'basil', 'pepper'],
    steps: ['トマトを洗って輪切りにする', '皿に並べる', '塩・オリーブオイル・酢をかける', 'バジルを添える'] },
  { id: 'cabbagesalad', name: 'キャベツの千切り', genre: '和食', need: [{ i: 'cabbage', m: 'raw', g: 40 }], opt: ['salt', 'vinegar', 'oliveoil', 'carrot'], chk: f => f.cutOf.cabbage === '千切り' ? 1 : .5,
    steps: ['キャベツを洗う', 'できるだけ細く千切りにする', 'ふんわり盛る'] },
  { id: 'omurice', name: 'オムライス', genre: '洋食', need: [{ i: 'rice', m: 'pan', g: 100 }, { i: 'ketchup', g: 10 }, { i: 'egg', m: 'pan', g: 50 }], opt: ['chicken', 'onion', 'butter', 'salt'],
    steps: ['玉ねぎ・鶏肉を切って炒め、ご飯とケチャップを加える', 'ケチャップライスを皿に盛る', '溶き卵を薄く焼いて上にのせる', 'ケチャップをかける'] },
  { id: 'potatosaute', name: 'ジャーマンポテト', genre: '洋食', need: [{ i: 'potato', m: 'pan', g: 80 }, { i: 'onion|pork', m: 'pan', g: 20 }], opt: ['salt', 'pepper', 'butter', 'oil', 'garlic'],
    steps: ['じゃがいもを茹でるか小さめに切る', 'フライパンで玉ねぎ・豚肉と炒める', 'じゃがいもに焼き色を付ける', '塩こしょうで味を調える'] }
];
const RECIPE = Object.fromEntries(RECIPES.map(r => [r.id, r]));

/* ---- customers ---- */
const CHARS = [
  { id: 'tanaka', name: '田中さん', role: '近所の主婦', age: 46, likes: ['和食'], pref: { salty: -.3, spicy: -.5, sweet: .2 }, hint: '優しい味付けの和食が好き', days: [1, 2, 3] },
  { id: 'yamamoto', name: '山本さん', role: '会社員', age: 34, likes: ['肉'], pref: { rich: .5, portion: 380 }, hint: 'がっつり肉料理を大盛りで', days: [0, 1, 2, 3, 4] },
  { id: 'kenta', name: 'ケンタ', role: '大学生', age: 20, likes: ['中華'], pref: { spicy: .8, portion: 350 }, hint: '辛いものに目がない', days: [4, 5, 6] },
  { id: 'hana', name: 'ハナばあちゃん', role: '常連候補', age: 81, likes: ['和食', '卵'], pref: { spicy: -1, soft: 1, salty: -.4 }, hint: '辛いものが苦手で、やわらかい料理が好き', days: [0, 2, 4, 6] },
  { id: 'kurokawa', name: '黒川', role: 'グルメ評論家', age: 52, likes: ['洋食'], pref: { strict: 1 }, hint: '料理の出来にきびしい人。お店の評判を大きく左右します', days: [5, 6], vip: 1 },
  { id: 'mio', name: 'ミオ', role: 'カフェ店員', age: 27, likes: ['野菜', '洋食'], pref: { veg: 1, rich: -.3 }, hint: '野菜たっぷりのさっぱり系', days: [1, 3, 5] }
];
const SURN = ['佐藤', '鈴木', '高橋', '田村', '伊藤', '渡辺', '中村', '小林', '加藤', '吉田', '山田', '松本', '井上', '木村', '林', '清水'];
const REQS = [
  { t: '温かいスープが飲みたい', f: d => d.soup && d.temp >= 58 },
  { t: '辛くない料理で', f: d => d.c[5] < .12 },
  { t: 'がっつり肉料理', f: d => d.meatG >= 110 },
  { t: '野菜たっぷりで', f: d => d.vegG >= 120 },
  { t: '卵を使った料理', f: d => (d.ingG.egg || 0) >= 30 },
  { t: 'さっぱりした味', f: d => d.c[6] < 1.1 && d.c[1] < 1.15 },
  { t: 'ご飯もの', f: d => (d.ingG.rice || 0) >= 100 },
  { t: '麺料理', f: d => (d.ingG.pasta || 0) >= 50 },
  { t: 'ピリ辛で', f: d => d.c[5] >= .18 }
];
const CONTESTS = [
  { id: 'home', name: '家庭料理大会', fee: 1000, prize: [20000, 8000, 3000], w: { taste: 1.4, texture: 1.1, aroma: 1, look: .8, tech: .9, creat: .6 }, desc: '毎日食べたくなる味が大事。「味」の点が重く見られます' },
  { id: 'creative', name: '創作料理大会', fee: 2000, prize: [40000, 15000, 5000], w: { taste: 1, texture: .9, aroma: 1, look: 1.1, tech: .8, creat: 4 }, desc: '「独創性」の点がふだんの4倍になります', req: d => d.cls === '創作料理' || d.cls === 'アレンジ料理', reqText: '創作料理かアレンジ料理だけで出場できます' },
  { id: 'egg', name: 'たまご料理グランプリ', fee: 1500, prize: [25000, 10000, 4000], w: { taste: 1.1, texture: 1.3, aroma: .9, look: 1.1, tech: 1, creat: 1 }, desc: '卵が主役の料理で勝負。「食感」が大事です', req: d => (d.ingG.egg || 0) >= 50, reqText: '卵50g以上' },
  { id: 'luxury', name: '高級料理大会', fee: 5000, prize: [100000, 30000, 10000], w: { taste: 1.2, texture: 1.2, aroma: 1.1, look: 1.4, tech: 1.3, creat: 1 }, desc: '食材の品質と盛り付けも見られます', qual: 1, need: 6 }
];
const JUDGES = [
  { name: '審査員長 大森', bias: { taste: 1.2, tech: 1.1 }, note: '基本に忠実' },
  { name: 'パティシエ 七瀬', bias: { look: 1.4, creat: 1.2 }, note: '見た目重視' },
  { name: '料理研究家 斎藤', bias: { texture: 1.3, aroma: 1.2 }, note: '食感と香りにうるさい' }
];
const STAFF_NAMES = ['ユウキ', 'サクラ', 'ハルト', 'アオイ', 'リク', 'ミナト', 'コハル', 'ソウタ', 'メイ', 'カイ'];
const STAFF_TRAITS = ['手先が器用', '味覚が鋭い', '体力がある', 'のんびり屋', '几帳面', '研究熱心'];
const WEEK = ['月', '火', '水', '木', '金', '土', '日'];
const SEASONS = ['春', '夏', '秋', '冬'];
