/* =========================================================
   COOKING LIFE — Phase 4/5 data: baking, pastry, drinks, world food,
   farm, fishing, foraging
   ========================================================= */
PROF.choco = { choco: 1 };
PROF.fruit = { softTime: 25, ideal: [0, .5], over: 2.5, rawOk: 1 };
PROF.shell = { meat: 1, safe: 70, ideal: [72, 85], ok: [70, 92], over: 98, moist: .2, label: '貝' };
PROF.shrimp = { meat: 1, safe: 63, ideal: [63, 75], ok: [60, 85], over: 92, moist: .25, label: 'エビ' };

// --- baking / pastry
SEA('bflour', '強力粉', '製パン材料', { buyQty: 1000, price: 320, taste: [.05, 0, 0, 0, .05, 0, .1, .1], tsp: 3, col: '#f5f1e6', form: 'coat', sol: 0, shops: ['super', 'pastry'], origin: 'カナダ・北海道' });
SEA('yeast', 'ドライイースト', '製パン材料', { buyQty: 50, price: 280, taste: [0, 0, 0, .2, 1, 0, 0, 2], tsp: 3, col: '#c9a36a', form: 'powder', sol: 0, shops: ['super', 'pastry'] });
SEA('cream', '生クリーム', '乳製品', { unit: 'ml', buyQty: 200, price: 380, taste: [.3, .02, 0, 0, .1, 0, 3, .5], tsp: 15, spoonName: '大さじ', col: '#fbf8ef', liq: '#fbf7ec', form: 'liquid', water: .55, store: 'fridge', shelf: 7, sol: 1, shops: ['super', 'pastry', 'luxury'] });
SEA('honey', 'はちみつ', '製菓材料', { buyQty: 150, price: 450, taste: [22, 0, .3, 0, 0, 0, .3, 3], tsp: 7, col: '#e2a630', liq: '#e3a52d', form: 'liquid', water: .18, shops: ['super', 'pastry'] });
SEA('vanilla', 'バニラエッセンス', '製菓材料', { unit: 'ml', buyQty: 30, price: 300, taste: [0, 0, 0, .3, 0, 0, 0, 90], tsp: .3, spoonName: '数滴', col: '#5a3a1e', form: 'liquid', water: .7, sol: 1, shops: ['pastry'] });
D('cheese', 'チーズ', '乳製品', { unit: 'g', buyQty: 150, price: 380, store: 'fridge', shelf: 30, water: .4, fat: .3, taste: [.1, 1.6, .2, 0, 2.2, 0, 3, 1.2], look: 'cheese', col: '#f3d36b', ckCol: '#f6c24a', prof: 'none', dims: [80, 60, 20], brown: 1.3, melt: 1, shops: ['super', 'luxury', 'world'], origin: 'イタリア・フランス' });
D('chocolate', '製菓用チョコレート', '製菓材料', { unit: 'g', buyQty: 200, price: 600, store: 'room', shelf: 180, water: .01, taste: [12, 0, .2, 3, 0, 0, 6, 9], look: 'choco', col: '#4a2a1a', prof: 'choco', dims: [100, 70, 8], shops: ['pastry', 'luxury'], origin: 'ベルギー・ガーナ' });
// fruits
const FR = (id, name, unitW, price, col, taste, o) => D(id, name, '果物', Object.assign({ unit: '個', unitW, buyQty: 1, price, store: 'fridge', shelf: 7, water: .88, taste, look: 'fruit', col, prof: 'fruit', dims: [Math.cbrt(unitW) * 14, Math.cbrt(unitW) * 13, Math.cbrt(unitW) * 12], shops: ['super', 'greengrocer'] }, o));
FR('strawberry', 'いちご', 15, 45, '#d8283a', [3, 0, 1.2, 0, .1, 0, 0, 2], { tier: 0, shelf: 4, origin: '栃木・福岡', seasonBest: '春' });
FR('banana', 'バナナ', 120, 40, '#f2d34f', [3.5, 0, .2, 0, .1, 0, .3, 1.2], { store: 'room', shelf: 6, origin: 'フィリピン', dims: [180, 36, 34] });
FR('orange', 'オレンジ', 200, 90, '#f08a1c', [2.2, 0, 1.4, .1, .1, 0, 0, 2.5], { shelf: 14, origin: 'アメリカ', liq: '#f39a2a' });
FR('lemon', 'レモン', 100, 80, '#f4e04a', [.3, 0, 6, .3, 0, 0, 0, 4], { shelf: 20, origin: '広島・アメリカ', liq: '#f4ea8a' });
FR('lime', 'ライム', 70, 90, '#7fb83a', [.3, 0, 6.5, .4, 0, 0, 0, 5], { shelf: 14, tier: 1, origin: 'メキシコ', liq: '#cde59a', shops: ['super', 'world', 'liquor'] });
D('mint', 'ミント', 'ハーブ', { unit: 'g', buyQty: 10, price: 150, store: 'fridge', shelf: 5, water: .9, taste: [0, 0, 0, .1, 0, .3, 0, 30], look: 'herb', col: '#3faa52', prof: 'herb', dims: [50, 40, 2], tier: 1, shops: ['spice', 'liquor', 'greengrocer'] });
D('pakuchi', 'パクチー', 'ハーブ', { unit: 'g', buyQty: 20, price: 150, store: 'fridge', shelf: 5, water: .9, taste: [0, 0, 0, .3, .1, .2, 0, 22], look: 'herb', col: '#2f8a3a', prof: 'herb', dims: [60, 45, 3], tier: 1, shops: ['world', 'spice'], origin: 'タイ' });
// world
SEA('nampla', 'ナンプラー', '調味料', { unit: 'ml', buyQty: 200, price: 300, taste: [.5, 16, 0, .2, 12, 0, .5, 5], tsp: 6, col: '#8a5a24', liq: '#9a6a30', form: 'liquid', water: .7, tier: 1, shops: ['world'], origin: 'タイ' });
SEA('coconut', 'ココナッツミルク', '調味料', { unit: 'ml', buyQty: 400, price: 260, taste: [.7, .02, 0, 0, .1, 0, 4, 2.5], tsp: 15, spoonName: '大さじ', col: '#f7f4ec', liq: '#f4efe2', form: 'liquid', water: .7, tier: 1, shops: ['world'], origin: 'タイ・インドネシア' });
SEA('gochujang', 'コチュジャン', '調味料', { buyQty: 200, price: 350, taste: [4, 6, .2, 0, 3, 4, 1, 2], tsp: 6, col: '#a8231a', liq: '#ad2a1d', form: 'paste', water: .4, tint: 1, tier: 1, shops: ['world'], origin: '韓国' });
SEA('sesameoil', 'ごま油', '油脂', { unit: 'ml', buyQty: 200, price: 380, taste: [0, 0, 0, .2, 0, 0, 9, 16], tsp: 4, col: '#b9802c', form: 'oil', sol: 0, shops: ['super', 'world'] });
D('shrimp', 'エビ', '魚介類', { unit: '尾', unitW: 22, buyQty: 6, price: 480, store: 'fridge', shelf: 2, water: .76, taste: [.6, .1, 0, 0, 1.5, 0, .5, .8], look: 'shrimp', col: '#b8a49a', ckCol: '#f07a4c', prof: 'shrimp', dims: [80, 22, 18], raw: 1, peel: .25, tier: 1, shops: ['fishmonger', 'world', 'super'] });
// drink bases
const DRK = (id, name, cat, o) => D(id, name, cat, Object.assign({ kind: 'drink', unit: 'ml', store: 'room', shelf: 720, water: .9, look: 'generic', dims: [10, 10, 10], shops: ['liquor'] }, o));
DRK('gin', 'ジン', '酒類', { buyQty: 700, price: 1800, abv: .4, taste: [0, 0, 0, .4, 0, .3, 0, 8], col: '#e8eef2', origin: 'イギリス' });
DRK('rum', 'ホワイトラム', '酒類', { buyQty: 700, price: 1600, abv: .4, taste: [.4, 0, 0, .2, 0, .3, .3, 6], col: '#f1ede4', origin: 'キューバ' });
DRK('vodka', 'ウォッカ', '酒類', { buyQty: 700, price: 1500, abv: .4, taste: [0, 0, 0, .3, 0, .4, 0, 1], col: '#eef3f6', origin: 'ロシア' });
DRK('tonic', 'トニックウォーター', '飲料材料', { buyQty: 500, price: 150, taste: [2.2, 0, .4, .8, 0, 0, 0, .5], col: '#e6f0f2', shops: ['liquor', 'super'] });
DRK('soda', '炭酸水', '飲料材料', { buyQty: 500, price: 100, taste: [0, 0, .1, 0, 0, 0, 0, 0], col: '#eaf2f6', shops: ['liquor', 'super'] });
DRK('gingerale', 'ジンジャーエール', '飲料材料', { buyQty: 500, price: 150, taste: [2.6, 0, .3, 0, 0, .3, 0, 1.5], col: '#e8cf8c', shops: ['liquor', 'super'] });
DRK('yogurt', 'ヨーグルト', '乳製品', { buyQty: 400, price: 220, store: 'fridge', shelf: 10, taste: [.3, .03, 1.1, 0, .2, 0, 1, .4], col: '#f6f3ec', shops: ['super'] });
D('coffee_green', 'コーヒー生豆', '飲料材料', { kind: 'drink', unit: 'g', buyQty: 200, price: 700, store: 'room', shelf: 365, water: .1, look: 'generic', col: '#9aa77a', dims: [10, 10, 10], shops: ['cafe'], origin: 'エチオピア・ブラジル' });
D('tea_black', '紅茶葉', '飲料材料', { kind: 'drink', unit: 'g', buyQty: 100, price: 600, store: 'room', shelf: 365, water: .05, look: 'generic', col: '#5a2e1a', dims: [10, 10, 10], shops: ['cafe', 'super'], origin: 'インド・スリランカ' });
D('tea_green', '緑茶葉', '飲料材料', { kind: 'drink', unit: 'g', buyQty: 100, price: 700, store: 'room', shelf: 365, water: .05, look: 'generic', col: '#6f8f3a', dims: [10, 10, 10], shops: ['cafe', 'super'], origin: '静岡・宇治' });
// farm/fishing/forage
const FISH = (id, name, unitW, col, o) => D(id, name, '魚介類', Object.assign({ unit: '尾', unitW, buyQty: 1, price: Math.round(unitW * 1.6), store: 'fridge', shelf: 2, water: .72, fat: .08, taste: [0, .12, 0, 0, 1.3, 0, .8, .6], look: 'fishwhole', col, ckCol: '#efe6dc', prof: 'fish', dims: [Math.cbrt(unitW) * 38, Math.cbrt(unitW) * 10, Math.cbrt(unitW) * 5.5], raw: 1, peel: .03, wholeFish: 1, tier: 1, shops: ['fishmonger'] }, o));
FISH('aji', 'アジ', 150, '#9fb3c1', { origin: '日本近海' });
FISH('saba', 'サバ', 350, '#6f8fa3', { fat: .16, taste: [0, .12, 0, 0, 1.5, 0, 1.4, .8], origin: '日本近海' });
FISH('tai', '真鯛', 700, '#e09a9a', { price: 1800, taste: [.1, .12, 0, 0, 1.7, 0, .7, .7], origin: '瀬戸内' });
FISH('ayu', '鮎', 80, '#a9b39a', { taste: [.1, .08, 0, .2, 1, 0, .6, 2.5], shops: [], origin: '日本の清流' });
D('ara', '魚のアラ', '魚介類', { unit: 'g', store: 'fridge', shelf: 1, water: .6, taste: [0, .2, 0, .2, 3.5, 0, 1, .6], look: 'generic', col: '#c9b8a8', prof: 'none', dims: [60, 40, 20], raw: 1, shops: [], buyQty: 100, price: 0 });
D('shiitake', 'しいたけ', 'キノコ', { unit: '個', unitW: 18, buyQty: 6, price: 220, store: 'fridge', shelf: 7, water: .9, taste: [.2, 0, 0, .1, 2.6, 0, .3, 2], look: 'mushroom', col: '#8a5a38', ckCol: '#6a4028', prof: 'veg', dims: [45, 45, 22], shops: ['greengrocer', 'super'], seasonBest: '秋' });
D('wakame', 'わかめ', '海藻', { unit: 'g', buyQty: 50, price: 150, store: 'fridge', shelf: 5, water: .9, taste: [0, .3, 0, 0, 1.6, 0, .1, 1.5], look: 'herb', col: '#3b5a2a', ckCol: '#2a7a3a', prof: 'veg', dims: [80, 50, 2], shops: ['fishmonger', 'super'], seasonBest: '春' });
D('asari', 'あさり', '魚介類', { unit: 'g', buyQty: 200, price: 350, store: 'fridge', shelf: 2, water: .85, taste: [.2, .5, 0, 0, 3.2, 0, .4, 1.2], look: 'clam', col: '#a49480', ckCol: '#e8c9a8', prof: 'shell', dims: [130, 100, 25], raw: 1, shops: ['fishmonger'], seasonBest: '春' });
D('fukinoto', 'ふきのとう', '野菜', { unit: '個', unitW: 12, buyQty: 4, price: 300, store: 'fridge', shelf: 4, water: .88, taste: [0, 0, 0, 1.6, .5, 0, 0, 7], look: 'herb', col: '#9fc25a', prof: 'veg', dims: [35, 35, 30], shops: [], seasonBest: '春' });

// new shops
SHOPS.pastry = { name: '製菓材料店', desc: '粉・チョコ・クリーム', mul: 1.15, q: [3, 4], fresh: [95, 100], need: 1 };
SHOPS.world = { name: '海外食材店', desc: 'アジア・欧州の調味料', mul: 1.2, q: [3, 4], fresh: [90, 100], need: 2 };
SHOPS.liquor = { name: '酒屋', desc: 'スピリッツ・割り材', mul: 1, q: [3, 3], fresh: [100, 100], need: 1 };
SHOPS.cafe = { name: 'コーヒー・紅茶専門店', desc: '生豆・茶葉', mul: 1.1, q: [3, 5], fresh: [100, 100], need: 0 };
for (const id of ['beef', 'cheese', 'butter', 'oliveoil', 'egg']) if (!ING[id].shops.includes('world') && id === 'oliveoil') ING[id].shops.push('world');
ING.butter.shops.push('pastry'); ING.egg.shops.push('pastry'); ING.sugar.shops = ['super', 'pastry']; ING.flour.shops = ['super', 'pastry']; ING.milk.shops.push('pastry'); ING.basil.shops.push('world'); ING.chili.shops.push('world'); ING.garlic.shops.push('world');

// specialist skills (第22章)
const SPEC = { bread: '製パン', pastry: '製菓', coffee: 'コーヒー', tea: '紅茶・日本茶', cocktail: 'カクテル', juice: 'ジュース・スムージー', world: '世界の料理', washoku: '和食・魚の下処理', farm: '農業', fishing: '釣り' };

// new recipes
RECIPES.push(
  { id: 'roll', name: 'バターロール', genre: '製パン', spec: 'bread', need: [{ i: 'bflour', m: 'oven', g: 80 }, { i: 'yeast', g: .8 }], opt: ['butter', 'sugar', 'salt', 'milk', 'egg', 'water'], chk: f => clamp((f.proofMax > .6 ? .5 : 0) + (f.glutenMax > .6 ? .5 : 0), 0, 1),
    steps: ['ボウルに強力粉・砂糖・塩・イースト・水（牛乳）を入れる', '混ぜて生地にまとめ、左右に往復してよくこねる（グルテン）', '「発酵を待つ」で一次発酵（1.5〜2倍）', '分割して成形し、オーブン190℃前後で焼く'] },
  { id: 'pizza', name: 'ピザ', genre: 'イタリアン', spec: 'bread', need: [{ i: 'bflour|flour', m: 'oven', g: 60 }, { i: 'cheese', m: 'oven', g: 20 }, { i: 'tomato|ketchup', g: 10 }], opt: ['yeast', 'basil', 'oliveoil', 'salt', 'onion', 'water'],
    steps: ['強力粉・イースト・水・塩・オリーブオイルで生地をこねる', '発酵させ、平たく成形する', 'トマト（またはケチャップ）とチーズをのせる', '250℃のオーブンで焼き、バジルを飾る'] },
  { id: 'cookie', name: 'クッキー', genre: '製菓', spec: 'pastry', need: [{ i: 'flour', m: 'oven', g: 40 }, { i: 'butter', g: 15 }, { i: 'sugar', g: 12 }], opt: ['egg', 'chocolate', 'vanilla', 'salt'],
    steps: ['ボウルでバター・砂糖・卵を混ぜる', '小麦粉を加えてまとめる（こねすぎない）', '分割して薄く成形', '170〜180℃のオーブンできつね色に焼く'] },
  { id: 'sponge', name: 'スポンジケーキ', genre: '製菓', spec: 'pastry', need: [{ i: 'egg', m: 'oven', g: 80 }, { i: 'flour', g: 40 }, { i: 'sugar', g: 40 }], opt: ['butter', 'milk', 'vanilla'], chk: f => f.airMax > .5 ? 1 : .4,
    steps: ['卵と砂糖をボウルで速く回して泡立てる（空気を含ませる）', '小麦粉を入れ、混ぜすぎないように少しだけ混ぜる', 'オーブンへ移し170℃で焼く', '中心まで焼けたら取り出す'] },
  { id: 'shortcake', name: 'いちごのショートケーキ', genre: '製菓', spec: 'pastry', need: [{ i: 'egg', m: 'oven', g: 60 }, { i: 'flour', g: 30 }, { i: 'cream', g: 30 }, { i: 'strawberry', g: 20 }], opt: ['sugar', 'butter', 'vanilla'],
    steps: ['スポンジケーキを焼く', '生クリームと砂糖を泡立ててホイップに', 'スポンジを皿に置き、「ソース」でホイップを絞る', 'いちごを飾る'] },
  { id: 'pudding', name: 'カスタードプリン', genre: '製菓', spec: 'pastry', need: [{ i: 'egg', m: 'oven|boil', g: 40 }, { i: 'milk', g: 60 }, { i: 'sugar', g: 10 }], opt: ['vanilla', 'cream'],
    steps: ['卵・牛乳・砂糖をよく混ぜる', 'オーブン150℃（または湯せん）で加熱', '中心が75〜85℃でなめらかに固まる', '冷まして盛る'] },
  { id: 'tempered', name: 'テンパリングチョコレート', genre: '製菓', spec: 'pastry', need: [{ i: 'chocolate', g: 40 }], opt: ['strawberry', 'cream'], chk: f => f.tempered ? 1 : .35,
    steps: ['チョコを鍋の湯で湯せんして45〜50℃で溶かす（55℃超は分離）', 'ボウルへ移し、かき混ぜて27〜29℃まで冷ます', '鍋の湯に戻して30〜32℃に温め直す', '皿で冷やし固める（ツヤとパキッと感）'] },
  { id: 'roastchicken', name: 'ローストチキン', genre: '洋食', need: [{ i: 'chicken', m: 'oven', g: 120 }, { i: 'salt', g: .8 }], opt: ['pepper', 'garlic', 'oliveoil', 'butter', 'potato', 'onion', 'carrot'],
    steps: ['鶏肉に塩こしょう・にんにくで下味', 'オーブンを220℃に予熱', '野菜と一緒に天板にのせて焼く', '中心72℃以上で取り出す'] },
  { id: 'gapao', name: 'ガパオライス', genre: 'エスニック', spec: 'world', need: [{ i: 'mince|chicken', m: 'pan', g: 60 }, { i: 'basil', g: 1 }, { i: 'nampla', g: 3 }, { i: 'rice', g: 100 }], opt: ['egg', 'chili', 'garlic', 'onion', 'sugar', 'oil'],
    steps: ['にんにく・唐辛子を油で炒める', 'ひき肉を炒め、ナンプラー・砂糖で味付け', '最後にバジルを加える', 'ご飯と目玉焼きを添えて盛る'] },
  { id: 'ebichili', name: 'エビチリ', genre: '中華', spec: 'world', need: [{ i: 'shrimp', m: 'pan', g: 60 }, { i: 'ketchup', g: 10 }, { i: 'chili|garlic|ginger', g: .2 }], opt: ['negi', 'katakuri', 'sugar', 'soy', 'oil', 'sesameoil'],
    steps: ['エビの殻をむき（「皮をむく」で）、背わたを取る', 'にんにく・生姜・唐辛子を炒める', 'エビを炒め、ケチャップ・砂糖で煮絡める', '長ねぎを散らす'] },
  { id: 'bibimbap', name: 'ビビンバ', genre: '韓国料理', spec: 'world', need: [{ i: 'rice', g: 100 }, { i: 'gochujang', g: 5 }, { i: 'mince|carrot|cabbage', g: 30 }], opt: ['sesameoil', 'egg', 'negi', 'soy', 'garlic'],
    steps: ['ひき肉と野菜をそれぞれ炒めて味付け', 'ご飯を茶碗（丼）に盛る', '具を彩りよく並べ、卵をのせる', 'コチュジャンとごま油を添える'] },
  { id: 'thaicurry', name: 'タイ風ココナッツカレー', genre: 'エスニック', spec: 'world', need: [{ i: 'coconut', g: 60 }, { i: 'chicken|shrimp', m: 'boil', g: 50 }, { i: 'nampla|curry', g: 3 }], opt: ['basil', 'chili', 'rice', 'onion', 'sugar', 'pakuchi'],
    steps: ['鶏肉（エビ）を炒める', 'ココナッツミルクと水を加えて煮る', 'カレールーやナンプラーで味を調える', 'バジル・パクチーを添える'] },
  { id: 'garlicshrimp', name: 'ガーリックシュリンプ', genre: 'ハワイアン', spec: 'world', need: [{ i: 'shrimp', m: 'pan', g: 60 }, { i: 'garlic', g: 3 }, { i: 'butter|oliveoil', g: 5 }], opt: ['rice', 'lemon', 'parsley', 'salt', 'pepper'],
    steps: ['エビに塩こしょう', 'たっぷりのバター（油）でにんにくを香りよく炒める', 'エビを焼いて絡める', 'ご飯とレモンを添える'] },
  { id: 'sashimi', name: '刺身', genre: '和食', spec: 'washoku', need: [{ i: 'aji|tai|saba|salmon', m: 'raw', g: 50 }], opt: ['soy', 'ginger', 'negi', 'pakuchi'], chk: f => f.filleted ? 1 : .4,
    steps: ['ウロコを取る（「皮をむく」にしてこする）', '内臓を取る', '包丁を横に引いて三枚におろす', '身を薄く切り、皿に美しく並べる'] },
  { id: 'shioyaki', name: '魚の塩焼き', genre: '和食', spec: 'washoku', need: [{ i: 'aji|saba|ayu|tai', m: 'pan|oven', g: 60 }, { i: 'salt', g: .5 }], opt: ['lemon', 'soy'],
    steps: ['ウロコと内臓を取る', '塩をふって少しおく', 'フライパン（またはオーブン）で両面を焼く', '皿に盛り、レモンを添える'] },
  { id: 'ajifry', name: 'アジフライ', genre: '和食', spec: 'washoku', need: [{ i: 'aji', m: 'fry', g: 50 }, { i: 'panko', g: 3 }], opt: ['flour', 'egg', 'cabbage', 'salt'],
    steps: ['アジを開く（三枚おろし）', '小麦粉・卵・パン粉をつける', '170℃の油で揚げる', '千切りキャベツと盛る'] },
  { id: 'asarisoup', name: 'あさりの味噌汁', genre: '和食', spec: 'washoku', need: [{ i: 'asari', m: 'boil', g: 50 }, { i: 'water', g: 120 }], opt: ['miso', 'negi', 'salt'],
    steps: ['あさりを水から煮る（だしが出る）', '口が開いたら火を弱める', '味噌を溶く', '深皿に注ぐ'] },
  { id: 'arajiru', name: 'アラ汁', genre: '和食', spec: 'washoku', need: [{ i: 'ara', m: 'boil', g: 40 }, { i: 'water', g: 150 }], opt: ['miso', 'negi', 'salt', 'ginger'],
    steps: ['三枚おろしで出たアラを鍋へ', '水から煮てだしを取る', '味噌や塩で味付け', '深皿に注ぐ'] },
  { id: 'mushsaute', name: 'きのこのバター醤油', genre: '和食', need: [{ i: 'shiitake', m: 'pan', g: 40 }, { i: 'butter', g: 3 }, { i: 'soy', g: 2 }], opt: ['garlic', 'parsley'],
    steps: ['しいたけの石づきを取り、切る', 'バターで焼き色をつける', '仕上げに醤油を回しかける', '皿に盛る'] }
);
for (const r of RECIPES) RECIPE[r.id] = r;

CONTESTS.push(
  { id: 'bread', name: '製パン大会', fee: 2000, prize: [40000, 15000, 5000], w: { taste: 1, texture: 1.6, aroma: 1.3, look: 1, tech: 1.2, creat: .8 }, desc: '焼き上がりの食感と香り重視', req: d => (d.ingG.bflour || 0) >= 50 && d.f.meth.bflour && d.f.meth.bflour.has('oven'), reqText: '強力粉50g以上をオーブンで焼いたもの', need: 2 },
  { id: 'sweets', name: '製菓大会', fee: 2000, prize: [40000, 15000, 5000], w: { taste: 1.2, texture: 1.2, aroma: 1, look: 1.6, tech: 1.1, creat: 1.2 }, desc: '見た目の配点が高い', req: d => d.c[0] >= 1.2, reqText: '甘いもの', need: 2 },
  { id: 'trad', name: '伝統料理大会', fee: 1500, prize: [30000, 10000, 4000], w: { taste: 1.3, texture: 1.2, aroma: 1, look: 1, tech: 1.4, creat: .2 }, desc: '定番料理の完成度を競う', req: d => d.cls === '定番料理', reqText: '定番料理のみ' },
  { id: 'world', name: '世界の料理フェス', fee: 2000, prize: [40000, 15000, 5000], w: { taste: 1.2, texture: 1, aroma: 1.4, look: 1.1, tech: 1, creat: 1.2 }, desc: '各国の料理を自由に', req: d => d.match && ['エスニック', '中華', '韓国料理', 'イタリアン', 'ハワイアン'].includes(RECIPE[d.match].genre), reqText: '海外の料理（エスニック・中華・韓国・イタリアン等）', need: 3 },
  { id: 'drink', name: 'ドリンク大会', fee: 1500, prize: [30000, 10000, 4000], w: { taste: 1.3, texture: 1, aroma: 1.3, look: 1.1, tech: 1.2, creat: 1 }, desc: 'カフェ・バーで作ったドリンクを出品', drink: 1, reqText: 'カフェ・バーのドリンク' }
);
REQS.push(
  { t: '甘いデザートが食べたい', f: d => d.c[0] >= 1.3 },
  { t: '焼きたてのパン', f: d => (d.ingG.bflour || 0) >= 40 && d.temp > 35 },
  { t: '魚料理', f: d => ['aji', 'saba', 'tai', 'ayu', 'salmon', 'shrimp', 'asari'].some(k => (d.ingG[k] || 0) >= 30) }
);
const DRINK_REQS = [
  { t: '温かいコーヒー', f: d => d.kind === 'coffee' && d.T >= 55 },
  { t: '紅茶かお茶を一杯', f: d => d.kind === 'tea' },
  { t: 'カクテルを一杯', f: d => d.kind === 'cocktail' },
  { t: '冷たいフルーツドリンク', f: d => d.kind === 'juice' && d.T <= 12 },
  { t: 'さっぱりした冷たい飲み物', f: d => d.T <= 12 && d.c[2] > .2 }
];

// farm
const CROPS = {
  tomato: { days: 7, seasons: ['春', '夏'], seed: 300, yield: [3, 6] },
  carrot: { days: 5, seasons: ['春', '秋', '冬'], seed: 200, yield: [3, 5] },
  potato: { days: 6, seasons: ['春', '秋'], seed: 250, yield: [3, 6] },
  cabbage: { days: 6, seasons: ['春', '秋', '冬'], seed: 250, yield: [600, 1000] },
  onion: { days: 7, seasons: ['秋', '冬', '春'], seed: 200, yield: [3, 5] },
  negi: { days: 5, seasons: ['秋', '冬'], seed: 200, yield: [2, 4] },
  basil: { days: 4, seasons: ['夏', '春'], seed: 150, yield: [20, 40] },
  strawberry: { days: 6, seasons: ['春', '冬'], seed: 400, yield: [8, 15] },
  shiitake: { days: 5, seasons: ['秋', '春', '冬'], seed: 450, yield: [4, 8], note: '原木栽培' }
};
// fishing
const SPOTS = {
  pier: { name: '堤防', fish: [['aji', .45], ['saba', .3], ['squid', .15], ['tai', .1]], desc: 'アジ・サバのほか、イカや真鯛も釣れます' },
  rocks: { name: '磯', fish: [['tai', .3], ['saba', .3], ['aji', .2], ['squid', .2]], desc: '大きな真鯛が釣れるかも。イカも寄ってきます。引きが強いです', need: 1 },
  river: { name: '清流', fish: [['ayu', .5], ['masu', .35], ['koi', .15]], desc: 'ニジマスや大きなコイが釣れます。夏〜秋は香りのよい鮎も' }
};
/** 釣り場で今釣れる魚（鮎は夏〜秋だけ） */
function fishList(spot) { return SPOTS[spot].fish.filter(([f]) => f !== 'ayu' || ['夏', '秋'].includes(season())); }
const FISHSTAT = { aji: { pull: .5, size: [100, 220] }, saba: { pull: .75, size: [250, 500] }, tai: { pull: 1.05, size: [500, 1400] }, ayu: { pull: .45, size: [60, 120] },
  squid: { pull: .6, size: [150, 450] }, masu: { pull: .55, size: [150, 400] }, koi: { pull: .9, size: [500, 1500] } };
// foraging
const FORAGE = {
  mountain: { name: '里山', items: { 春: ['fukinoto', 'shiitake'], 夏: ['basil', 'mint'], 秋: ['shiitake', 'shiitake', 'mint'], 冬: ['shiitake'] }, bg: ['#3e5a34', '#6b7d3e'] },
  shore: { name: '海岸', items: { 春: ['wakame', 'asari', 'asari'], 夏: ['asari', 'wakame'], 秋: ['asari'], 冬: ['wakame'] }, bg: ['#2b5a6e', '#c9b98c'] },
  forest: { name: '森', items: { 春: ['strawberry', 'mint'], 夏: ['strawberry', 'mint', 'basil'], 秋: ['shiitake', 'mint'], 冬: ['mint'] }, bg: ['#24402c', '#4d6a38'] }
};
// kitchen layout equipment
const EQUIP = {
  fridge: { name: '冷蔵庫', short: '冷', col: '#7fb1d1' }, sink: { name: 'シンク', short: '洗', col: '#9ab7c0' }, counter: { name: '調理台', short: '台', col: '#b48852' },
  stove: { name: 'コンロ', short: '火', col: '#d9643f' }, oven: { name: 'オーブン', short: '窯', col: '#c9783a' }, plate: { name: '盛り付け台', short: '盛', col: '#e8d9b8' },
  proofer: { name: '発酵器', short: '酵', col: '#d6b27a', price: 8000, note: 'パン生地を35℃で発酵' }, smoker: { name: '燻製器', short: '燻', col: '#6b5a4a', price: 12000, note: '燻製加工が可能に' },
  dishwasher: { name: '食洗機', short: '食', col: '#a9c4cc', price: 15000, note: '片付け時間短縮・衛生向上' }
};
const FLOW = ['fridge', 'sink', 'counter', 'stove', 'plate'];
for (const id of ['flour', 'bflour', 'cream', 'coconut', 'milk']) ING[id].main = 1;

SEA('sesame', 'いりごま', '種実', { buyQty: 80, price: 180, taste: [.2, 0, 0, .3, .3, 0, 2, 9], tsp: 3, col: '#e2c88f', form: 'powder', sol: 0, shops: ['super', 'world'] });
SEASON_ORDER.push('sesame');

/* ---- more vegetables (野菜素材一覧) ---- */
const VEG = (id, name, o) => D(id, name, o.cat || '野菜', Object.assign({ unit: '個', buyQty: 1, store: 'fridge', shelf: 7, water: .92, look: 'generic', prof: 'veg', shops: ['super', 'greengrocer'] }, o));
VEG('lettuce', 'レタス', { unitW: 300, price: 160, taste: [.3, 0, 0, .1, .1, 0, 0, .3], col: '#9fd36a', dims: [140, 130, 110], water: .95, seasonBest: '春' });
VEG('broccoli', 'ブロッコリー', { unitW: 250, price: 180, taste: [.3, 0, 0, .25, .5, 0, .1, .6], col: '#3f8a2e', ckCol: '#4ea03a', dims: [130, 120, 110], water: .89, seasonBest: '冬' });
VEG('cauliflower', 'カリフラワー', { unitW: 400, price: 250, taste: [.4, 0, 0, .1, .4, 0, .1, .4], col: '#f1ead2', dims: [140, 130, 110], water: .92, seasonBest: '冬', tier: 1 });
VEG('piman', 'ピーマン', { unitW: 35, price: 40, taste: [.2, 0, 0, .6, .2, 0, 0, 1.2], col: '#3e8a2a', ckCol: '#4a7a2a', dims: [70, 60, 55], water: .93, seasonBest: '夏' });
VEG('paprika', 'パプリカ（赤）', { unitW: 150, price: 150, taste: [1, 0, .05, .05, .2, 0, 0, .8], col: '#d42a1c', dims: [90, 85, 85], water: .91, seasonBest: '夏' });
VEG('paprika_y', 'パプリカ（黄）', { unitW: 150, price: 150, taste: [.9, 0, .05, .05, .2, 0, 0, .8], col: '#f2c21a', dims: [90, 85, 85], water: .91, seasonBest: '夏' });
VEG('nasu', 'なす', { unitW: 90, price: 60, taste: [.2, 0, 0, .15, .2, 0, .1, .2], col: '#4a2050', ckCol: '#5a3a4a', dims: [150, 50, 50], water: .93, seasonBest: '夏', soakOil: 1 });
VEG('zucchini', 'ズッキーニ', { unitW: 200, price: 150, taste: [.2, 0, 0, .1, .2, 0, .1, .2], col: '#3d6a2a', dims: [200, 45, 45], water: .95, seasonBest: '夏', tier: 1 });
VEG('kyuri', 'きゅうり', { unitW: 100, price: 50, taste: [.15, 0, 0, .1, .1, 0, 0, .8], col: '#3d7a2a', dims: [200, 32, 32], water: .95, seasonBest: '夏' });
// 農場で育てられる野菜（数値は仮）
VEG('edamame', '枝豆', { unit: 'g', buyQty: 200, price: 200, taste: [.3, .05, 0, .1, .5, 0, .2, .4], col: '#8cbf4a', ckCol: '#7fb043', dims: [60, 15, 10], water: .7, seasonBest: '夏' });
VEG('satsumaimo', 'さつまいも', { unitW: 250, price: 120, store: 'room', shelf: 30, water: .66, taste: [.6, 0, 0, .05, .2, 0, .4, .1], look: 'potato', col: '#f1d27a', skin: '#b0405a', ckCol: '#f5c860', prof: 'root', dims: [180, 60, 55], peel: .1, brown: 1.2, hard: 1.4, seasonBest: '秋' });
VEG('toumorokoshi', 'とうもろこし', { unitW: 300, price: 150, taste: [.6, 0, 0, .05, .3, 0, .3, .3], col: '#f2cf3a', ckCol: '#f0c030', dims: [200, 55, 55], water: .73, seasonBest: '夏' });
VEG('daikon', '大根', { unit: 'g', buyQty: 500, price: 120, taste: [.3, 0, 0, .1, .2, .3, 0, .3], col: '#f2efe4', ckCol: '#e8dcc0', prof: 'root', dims: [180, 70, 70], water: .94, seasonBest: '冬', peel: .06, cookShift: 1 });
VEG('spinach', 'ほうれん草', { cat: '野菜', unit: 'g', buyQty: 200, price: 150, taste: [.2, .05, 0, .35, .6, 0, .1, .4], col: '#2f6a2a', ckCol: '#2a5a24', dims: [180, 90, 30], water: .92, shelf: 4, seasonBest: '冬', leafy: 1 });
VEG('komatsuna', '小松菜', { unit: 'g', buyQty: 200, price: 130, taste: [.2, .05, 0, .3, .4, .1, .1, .5], col: '#3a7a2e', ckCol: '#2e6a28', dims: [200, 90, 30], water: .93, shelf: 4, leafy: 1 });
VEG('hakusai', '白菜', { unit: 'g', buyQty: 500, price: 150, taste: [.4, 0, 0, .05, .3, 0, 0, .2], col: '#e9f0cf', ckCol: '#e6e2bc', dims: [200, 120, 90], water: .95, seasonBest: '冬', leafy: 1 });
VEG('moyashi', 'もやし', { unit: 'g', buyQty: 200, price: 40, taste: [.2, 0, 0, .05, .2, 0, 0, .2], col: '#f4ecd6', dims: [120, 100, 40], water: .95, shelf: 3 });
VEG('enoki', 'えのき', { cat: 'キノコ', unit: 'g', buyQty: 100, price: 90, taste: [.2, 0, 0, .05, 1.6, 0, .1, .6], col: '#f2e8c8', dims: [130, 50, 40], water: .9 });
VEG('shimeji', 'しめじ', { cat: 'キノコ', unit: 'g', buyQty: 100, price: 110, taste: [.1, 0, 0, .1, 1.8, 0, .2, .9], col: '#c9b49a', dims: [90, 80, 60], water: .9 });
VEG('eringi', 'エリンギ', { cat: 'キノコ', unit: 'g', buyQty: 100, price: 130, taste: [.1, 0, 0, .05, 1.3, 0, .3, .5], col: '#efe4cc', ckCol: '#d9b98a', dims: [120, 50, 45], water: .9, caramel: .4 });
for (const id of ['piman', 'nasu', 'kyuri', 'moyashi', 'spinach', 'komatsuna', 'hakusai', 'enoki', 'shimeji', 'daikon']) ING[id].tier = 0;
// extend existing recipes with the new vegetables
RECIPE.yasaiitame.opt.push('moyashi', 'piman', 'paprika', 'paprika_y', 'hakusai', 'komatsuna');
RECIPE.yasaiitame.need[1].i += '|piman|moyashi';
RECIPE.misosoup.opt.push('daikon', 'hakusai', 'spinach', 'komatsuna', 'enoki', 'shimeji', 'wakame');
RECIPE.vegsoup.need[2].i += '|broccoli|cauliflower|zucchini|hakusai';
RECIPE.vegsoup.opt.push('broccoli', 'cauliflower');
RECIPE.mushsaute.need[0].i = 'shiitake|shimeji|eringi|enoki';
RECIPE.curry.opt.push('nasu', 'zucchini', 'paprika', 'broccoli');
VEG('maitake', 'まいたけ', { cat: 'キノコ', unit: 'g', buyQty: 100, price: 120, taste: [.05, 0, 0, .1, 1.7, 0, .3, 1], col: '#9a7b5c', ckCol: '#6e5236', dims: [90, 80, 60], water: .9, caramel: .4 });
VEG('nameko', 'なめこ', { cat: 'キノコ', unit: 'g', buyQty: 100, price: 100, taste: [.05, 0, 0, .05, 1.3, 0, .2, .4], col: '#c9772a', dims: [70, 70, 30], water: .93 });
VEG('mushroom', 'マッシュルーム', { cat: 'キノコ', unit: 'g', buyQty: 100, price: 200, taste: [.05, 0, 0, .05, 1.5, 0, .3, .7], col: '#efe6da', ckCol: '#c9a77c', dims: [45, 45, 40], water: .9, caramel: .4 });
RECIPE.misosoup.opt.push('nameko', 'maitake');
VEG('kabu', 'かぶ', { unitW: 100, buyQty: 3, price: 160, taste: [.25, 0, 0, .05, .3, 0, .05, .5], col: '#f4f1e8', dims: [65, 65, 60], prof: 'root', water: .94, seasonBest: '冬', peel: .06, cookShift: 1 });
VEG('nira', 'ニラ', { cat: '香味野菜', unit: 'g', buyQty: 100, price: 120, taste: [.05, 0, 0, .1, .4, .1, 0, 1.4], col: '#3f8a34', dims: [250, 30, 10], water: .92 });
VEG('shiso', '大葉（しそ）', { cat: 'ハーブ', unit: '枚', unitW: 1, buyQty: 10, price: 100, taste: [0, 0, 0, .1, .1, 0, 0, 1.8], col: '#4a8f3a', dims: [80, 70, 1], water: .88 });
RECIPE.misosoup.opt.push('kabu', 'nira');
RECIPE.tomatopasta.opt.push('nasu', 'zucchini', 'eringi');
RECIPES.push(
  { id: 'ratatouille', name: 'ラタトゥイユ', genre: '洋食', spec: 'world', need: [{ i: 'nasu|zucchini', m: 'boil', g: 50 }, { i: 'tomato', m: 'boil', g: 60 }, { i: 'paprika|paprika_y|piman|onion', g: 30 }], opt: ['oliveoil', 'garlic', 'salt', 'basil', 'consomme', 'onion'],
    steps: ['なす・ズッキーニ・パプリカ・玉ねぎを角切り', 'オリーブオイルでにんにくと野菜を炒める', '角切りトマトを加えて煮込む', '塩で味を調え、バジルを添える'] },
  { id: 'ohitashi', name: 'ほうれん草のおひたし', genre: '和食', spec: 'washoku', need: [{ i: 'spinach|komatsuna', m: 'boil', g: 60 }, { i: 'soy', g: 2 }], opt: ['sesame', 'mirin'],
    steps: ['鍋に湯を沸かして塩を入れる', 'ほうれん草をさっと茹でる（茹ですぎない）', '水気を切ってざく切り', '醤油をかけ、ごまをふる'] },
  { id: 'chinjao', name: '青椒肉絲（チンジャオロース）', genre: '中華', spec: 'world', need: [{ i: 'piman', m: 'pan', g: 50 }, { i: 'pork|beef', m: 'pan', g: 50 }, { i: 'soy', g: 4 }], opt: ['katakuri', 'sugar', 'oil', 'sesameoil', 'garlic', 'ginger'],
    steps: ['ピーマンと肉を細切りにする', '肉に醤油と片栗粉で下味', '強火で肉を炒め、ピーマンを加える', '醤油・砂糖で手早く味付け'] },
  { id: 'greensalad', name: 'グリーンサラダ', genre: '洋食', need: [{ i: 'lettuce', m: 'raw', g: 50 }, { i: 'oliveoil|vinegar|salt', g: .3 }], opt: ['tomato', 'kyuri', 'paprika', 'paprika_y', 'onion', 'broccoli'],
    steps: ['レタスを洗って手でちぎる', 'きゅうり・トマトを切る', '皿に彩りよく盛る', 'オリーブオイル・酢・塩をかける'] },
  { id: 'nasuitame', name: 'なすの味噌炒め', genre: '和食', need: [{ i: 'nasu', m: 'pan', g: 60 }, { i: 'miso', g: 5 }], opt: ['piman', 'pork', 'sugar', 'mirin', 'oil', 'sesameoil'],
    steps: ['なすを乱切りにする', '多めの油でなすを炒める（油をよく吸う）', '味噌・みりん・砂糖を合わせて加える', '照りが出たら盛る'] }
);
for (const r of RECIPES) RECIPE[r.id] = r;
