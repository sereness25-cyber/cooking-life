/* =========================================================
   COOKING LIFE — menu expansion (料理メニュー イラスト一覧)
   ========================================================= */
PROF.noodle = { softTime: 40, ideal: [.8, 1.35], over: 2.2, rawOk: 0 };
// ---- new ingredients
D('bacon', 'ベーコン', '肉の加工品', { unit: 'g', buyQty: 100, price: 250, shelf: 14, water: .4, fat: .4, taste: [.1, 2.2, 0, 0, 1.6, 0, 2.2, 1.5], col: '#c96a5a', ckCol: '#a8553e', prof: 'none', dims: [180, 30, 3], brown: 1.3, shops: ['super', 'butcher'] });
D('ham', 'ハム', '肉の加工品', { unit: 'g', buyQty: 100, price: 220, shelf: 10, water: .65, taste: [.2, 2, 0, 0, 1.4, 0, 1, .6], col: '#e8a0a0', prof: 'none', dims: [90, 90, 2], shops: ['super', 'butcher'] });
D('pepperoni', 'ペパロニ', '肉の加工品', { unit: 'g', buyQty: 100, price: 320, shelf: 20, water: .35, taste: [.2, 2.3, 0, 0, 1.6, .5, 1, .8], col: '#c0392b', prof: 'none', dims: [40, 40, 2], shops: ['super', 'butcher'] });   // ピザ用（数値は仮）
D('sausage', 'ソーセージ', '肉の加工品', { unit: '本', unitW: 25, buyQty: 6, price: 300, shelf: 14, water: .55, fat: .3, taste: [.2, 1.8, 0, 0, 1.4, .1, 1.6, 1], col: '#c47a4a', ckCol: '#a65a30', prof: 'none', dims: [100, 22, 22], brown: 1.3, shops: ['super', 'butcher'] });
D('squid', 'イカ', '魚介類', { unit: 'g', buyQty: 200, price: 350, shelf: 2, water: .8, taste: [.3, .2, 0, 0, 1.6, 0, .3, .6], col: '#efe3dc', ckCol: '#f8f0ea', prof: 'fish', dims: [200, 80, 10], raw: 1, tier: 1, shops: ['fishmonger', 'super'] });
D('octopus', 'ゆでダコ', '魚介類', { unit: 'g', buyQty: 150, price: 450, shelf: 3, water: .78, taste: [.2, .3, 0, 0, 1.5, 0, .3, .5], col: '#b8424a', prof: 'none', dims: [140, 40, 30], tier: 1, shops: ['fishmonger'] });
D('scallop', 'ホタテ', '魚介類', { unit: '個', unitW: 30, buyQty: 4, price: 400, shelf: 2, water: .78, taste: [.8, .2, 0, 0, 2, 0, .5, .8], col: '#f3e6d4', ckCol: '#f0d9b8', prof: 'fish', dims: [45, 45, 22], raw: 1, brown: 1.2, tier: 1, shops: ['fishmonger'] });
D('oyster', '牡蠣', '魚介類', { unit: '個', unitW: 20, buyQty: 6, price: 600, shelf: 2, water: .85, taste: [.3, .6, 0, .2, 2.4, 0, 1.2, 1], col: '#cfc6b5', prof: 'shell', dims: [70, 50, 20], raw: 1, tier: 1, shops: ['fishmonger'] });
D('udon', 'うどん（ゆで）', '麺類', { unit: 'g', buyQty: 200, price: 60, store: 'fridge', shelf: 5, water: .7, taste: [.1, .1, 0, 0, .1, 0, .1, .05], col: '#f4ecd8', prof: 'noodle', dims: [200, 30, 30], shops: ['super'] });
D('ramen', '中華麺', '麺類', { unit: 'g', buyQty: 150, price: 80, store: 'fridge', shelf: 5, water: .3, taste: [.05, .1, 0, 0, .1, 0, .2, .1], col: '#f0d86a', ckCol: '#f3e08a', prof: 'noodle', dims: [200, 30, 30], shops: ['super'] });
D('bread', '食パン', 'パン', { unit: 'g', buyQty: 360, price: 220, store: 'room', shelf: 4, water: .38, taste: [.6, .25, 0, 0, .2, 0, .5, .6], col: '#f0dcb0', ckCol: '#e9c27a', prof: 'none', dims: [120, 110, 100], brown: 1.3, shops: ['super', 'pastry'] });
D('baguette', 'バゲット', 'パン', { unit: 'g', buyQty: 250, price: 300, store: 'room', shelf: 2, water: .3, taste: [.2, .3, 0, 0, .2, 0, .3, .8], col: '#d9a35a', prof: 'none', dims: [500, 60, 55], brown: 1.2, shops: ['super', 'pastry'] });
D('corn', 'コーン（缶）', '野菜', { unit: 'g', buyQty: 200, price: 120, store: 'room', shelf: 365, water: .8, taste: [1.6, .1, 0, 0, .5, 0, .3, .6], col: '#f6d24a', prof: 'veg', dims: [80, 80, 30], shops: ['super'] });
D('kabocha', 'かぼちゃ', '野菜', { unit: 'g', buyQty: 500, price: 200, store: 'room', shelf: 30, water: .76, taste: [1.6, 0, 0, 0, .4, 0, .6, .5], col: '#3c6a2a', ckCol: '#f2a23a', prof: 'root', dims: [150, 130, 100], peel: .1, seasonBest: '秋', shops: ['super', 'greengrocer'] });
D('tuna', 'マグロ（刺身用）', '魚介類', { unit: 'g', buyQty: 100, price: 600, shelf: 2, water: .7, taste: [0, .1, 0, 0, 2, 0, .8, .4], col: '#b32033', ckCol: '#a07a70', prof: 'fish', dims: [100, 50, 20], raw: 1, tier: 1, shops: ['fishmonger', 'luxury'] });
D('tunacan', 'ツナ缶', '魚介類', { unit: 'g', buyQty: 70, price: 130, store: 'room', shelf: 365, water: .6, taste: [0, .8, 0, 0, 1.5, 0, 1.2, .4], col: '#d9c8a8', prof: 'none', dims: [60, 60, 20], shops: ['super'] });
D('mentaiko', '明太子', '魚介類', { unit: 'g', buyQty: 80, price: 400, shelf: 7, water: .7, taste: [0, 3, 0, 0, 2, .8, .5, .5], col: '#e8705a', prof: 'none', dims: [90, 30, 20], shops: ['fishmonger', 'super'] });
FR('mango', 'マンゴー', 300, 300, '#f2a22a', [4, 0, .6, 0, .1, 0, .4, 3], { tier: 1, origin: '宮崎・タイ', liq: '#f3b23a' });
SEA('mayo', 'マヨネーズ', '調味料', { buyQty: 400, price: 300, taste: [.5, 1.8, 1.5, 0, 1, 0, 7, 1], tsp: 6, col: '#f4ead0', liq: '#f3e8c8', form: 'paste', water: .15, store: 'fridge', shelf: 60 });
SEA('sauce', '中濃ソース', '調味料', { unit: 'ml', buyQty: 500, price: 250, taste: [8, 6, 4, .3, 3, .5, 1, 5], tsp: 6, col: '#3a1e10', liq: '#4a2614', form: 'liquid', water: .6, tint: 1 });
SEA('matcha', '抹茶', '製菓材料', { buyQty: 30, price: 600, taste: [0, 0, 0, 6, 3, 0, 0, 25], tsp: 2, col: '#6a9a3a', liq: '#7aa84a', form: 'powder', sol: 1, shops: ['cafe', 'pastry'] });
SEA('cocoa', 'ココアパウダー', '製菓材料', { buyQty: 100, price: 400, taste: [0, 0, 0, 5, 0, 0, 4, 18], tsp: 2, col: '#5a3220', liq: '#6a3a24', form: 'powder', sol: 1, shops: ['pastry', 'cafe'] });
SEASON_ORDER.push('mayo', 'sauce', 'matcha', 'cocoa');
DRK('whisky', 'ウイスキー', '酒類', { buyQty: 700, price: 2200, abv: .4, taste: [.3, 0, 0, .6, 0, .3, .6, 10], col: '#b8742a', origin: 'スコットランド' });
DRK('cassis', 'カシスリキュール', '酒類', { buyQty: 500, price: 1400, abv: .2, taste: [9, 0, 1.5, .2, 0, .1, .3, 6], col: '#5a1030' });
DRK('peachliq', 'ピーチリキュール', '酒類', { buyQty: 500, price: 1400, abv: .2, taste: [9, 0, .6, 0, 0, 0, .2, 7], col: '#f2b0a0' });
DRK('cola', 'コーラ', '飲料材料', { buyQty: 500, price: 150, taste: [2.8, 0, .5, .2, 0, 0, 0, 1.2], col: '#3a1a0e', shops: ['liquor', 'super'] });
for (const id of ['oliveoil', 'cheese', 'cream']) if (ING[id]) ING[id].main = ING[id].main || (id !== 'oliveoil' ? 1 : 0);

// ---- new recipes
const NR = (id, name, genre, need, opt, steps, o = {}) => RECIPES.push(Object.assign({ id, name, genre, need, opt, steps }, o));
const N = (i, g, m) => m ? { i, g, m } : { i, g };
// 肉料理
NR('roastbeef', 'ローストビーフ', '洋食', [N('beef', 100, 'oven|pan'), N('salt', .5)], ['pepper', 'garlic', 'oliveoil', 'soy'], ['牛肉に塩こしょうをすり込む', 'フライパンで表面に焼き色を付ける', '低めのオーブン（140℃前後）で中心55℃前後まで', '休ませてから薄く切る'], { chk: f => f.beefThick >= 15 ? 1 : .6 });
NR('chickensteak', 'チキンステーキ', '洋食', [N('chicken', 100, 'pan'), N('salt', .5)], ['pepper', 'garlic', 'oil', 'butter', 'lemon'], ['鶏もも肉の筋を切り、塩こしょう', '皮目から中火でじっくり焼く', '皮がパリッとしたら裏返す', '中心72℃以上で盛る']);
NR('spareribs', 'スペアリブ', '洋食', [N('pork', 100, 'oven|pan'), N('soy|ketchup|sauce', 5), N('honey|sugar', 3)], ['garlic', 'pepper', 'mirin'], ['豚肉をタレ（醤油・はちみつ・にんにく）に漬ける', 'オーブン200℃で焼く', '途中でタレを塗り照りを出す', '盛り付ける']);
NR('beefstew', 'ビーフシチュー', '洋食', [N('beef', 60, 'boil'), N('potato|carrot|onion', 50, 'boil'), N('ketchup|tomato|sauce', 10)], ['butter', 'flour', 'consomme', 'salt'], ['牛肉に焼き色を付ける', '野菜と水を加えて煮込む', 'ケチャップ・ソースで味を付け、とろみを付ける', '深皿に盛る']);
NR('roastpork', 'ローストポーク', '洋食', [N('pork', 100, 'oven'), N('salt', .5)], ['pepper', 'garlic', 'oliveoil'], ['豚肉に塩こしょう・にんにく', 'オーブン180℃で焼く', '中心63℃以上を確認', '切り分けて盛る']);
NR('meatball', 'ミートボールのトマト煮', '洋食', [N('mince', 60, 'pan|boil'), N('tomato|ketchup', 30)], ['onion', 'egg', 'panko', 'salt', 'oliveoil'], ['ひき肉だねを丸める', 'フライパンで転がしながら焼く', 'トマトを加えて煮込む', '深皿に盛る']);
NR('nikomihamburg', '煮込みハンバーグ', '洋食', [N('mince', 80, 'boil'), N('onion', 15), N('ketchup|tomato|sauce', 15)], ['egg', 'panko', 'salt', 'shimeji', 'butter'], ['ハンバーグだねを成形し、両面を焼く', 'ケチャップ・ソースと水を加える', 'フタをして煮込む', 'ソースごと盛る'], { chk: f => f.kneaded ? 1 : .6 });
NR('locomoco', 'ロコモコ', 'ハワイアン', [N('mince', 60, 'pan'), N('egg', 30, 'pan'), N('rice', 100)], ['lettuce', 'tomato', 'sauce', 'ketchup', 'onion'], ['ハンバーグを焼く', '目玉焼きを作る', 'ご飯にハンバーグと目玉焼きをのせる', 'ソースをかけ、レタスを添える']);
// 魚料理
NR('sabamiso', 'サバの味噌煮', '和食', [N('saba', 60, 'boil'), N('miso', 5)], ['sugar', 'mirin', 'ginger', 'soy'], ['サバをおろして切り身にする', '鍋に水・味噌・砂糖・生姜を煮立てる', 'サバを入れて煮汁をかけながら煮る', '煮汁ごと盛る'], { spec: 'washoku' });
NR('acquapazza', 'アクアパッツァ', 'イタリアン', [N('tai|aji|saba', 60, 'boil|pan'), N('asari|tomato', 30), N('oliveoil', 3)], ['garlic', 'salt', 'parsley', 'basil'], ['魚に塩をふり、オリーブオイルで焼く', 'あさり・トマト・水を加える', 'フタをして蒸し煮にする', '汁ごと盛ってパセリを散らす'], { spec: 'world' });
NR('whitemeuniere', '白身魚のムニエル', '洋食', [N('tai|aji', 60, 'pan'), N('flour', 1), N('butter', 3)], ['salt', 'pepper', 'lemon', 'parsley'], ['白身魚に塩こしょう、小麦粉をまぶす', 'バターで両面を焼く', '焦がしバターをかける', 'レモンを添える']);
NR('oysterbutter', 'カキのバター焼き', '洋食', [N('oyster', 40, 'pan'), N('butter', 3)], ['soy', 'garlic', 'lemon', 'parsley'], ['牡蠣を洗って水気を拭く', 'バターで両面を焼く', '醤油を少し回しかける', '殻や皿に盛る']);
NR('scallopgrill', 'ホタテのグリル', '洋食', [N('scallop', 40, 'pan|oven')], ['butter', 'salt', 'pepper', 'soy', 'lemon'], ['ホタテの水気を拭き塩をふる', '強火で表面に焼き色を付ける', '中は半生で止める', '盛り付ける']);
NR('squidsaute', 'イカのソテー', '洋食', [N('squid', 50, 'pan')], ['garlic', 'butter', 'oliveoil', 'soy', 'parsley'], ['イカを輪切りにする', 'にんにくを油で炒める', 'イカを強火で手早く炒める（加熱しすぎると硬い）', '盛る']);
NR('bouilla', '魚介のブイヤベース', 'フランス料理', [N('shrimp|asari|squid|scallop', 50, 'boil'), N('tomato', 40, 'boil'), N('water', 100)], ['garlic', 'onion', 'oliveoil', 'salt', 'saba', 'tai'], ['にんにくと玉ねぎを炒める', 'トマトと水を加える', '魚介を入れて煮込む', '深皿に注ぐ'], { spec: 'world' });
NR('gratin', '海鮮グラタン', '洋食', [N('shrimp|squid|scallop', 30, 'oven'), N('milk', 60), N('cheese', 15), N('flour', 5)], ['butter', 'onion', 'pasta', 'salt'], ['バター・小麦粉・牛乳でホワイトソース', '炒めた魚介を合わせる', '耐熱皿でチーズをのせる', 'オーブンで焼き色を付ける']);
NR('ebifry', 'エビフライ', '洋食', [N('shrimp', 40, 'fry'), N('panko', 3)], ['flour', 'egg', 'salt', 'cabbage', 'mayo'], ['エビの殻と背わたを取る', '小麦粉・卵・パン粉をつける', '170℃の油で揚げる', '千切りキャベツと盛る']);
NR('takomarine', 'タコのマリネ', 'イタリアン', [N('octopus', 40, 'raw'), N('vinegar|lemon', 3), N('oliveoil', 3)], ['onion', 'tomato', 'paprika', 'salt', 'parsley'], ['ゆでダコを薄切りにする', '玉ねぎ・パプリカを切る', '酢・オリーブオイル・塩で和える', '冷やして盛る']);
// ご飯もの
NR('garlicrice', 'ガーリックライス', '洋食', [N('rice', 100, 'pan'), N('garlic', 3), N('butter|oil', 3)], ['soy', 'salt', 'pepper', 'parsley'], ['にんにくをみじん切りにして炒める', 'ご飯を加えて炒める', '醤油・塩こしょうで味付け', '盛り付ける']);
NR('pilaf', '海鮮ピラフ', '洋食', [N('rice', 100, 'pan|boil'), N('shrimp|squid|scallop', 30), N('butter|consomme', 2)], ['onion', 'carrot', 'piman', 'salt'], ['魚介と玉ねぎを炒める', 'ご飯を加える', 'コンソメ・バターで味付け', '盛り付ける']);
NR('tacorice', 'タコライス', 'エスニック', [N('mince', 50, 'pan'), N('rice', 100), N('lettuce|tomato', 20)], ['cheese', 'ketchup', 'chili', 'salt', 'sauce'], ['ひき肉を炒め、ケチャップ・スパイスで味付け', 'ご飯を盛る', 'ひき肉・レタス・トマト・チーズをのせる', '完成']);
NR('risotto', 'きのこのリゾット', 'イタリアン', [N('rice', 100, 'boil|pan'), N('shiitake|shimeji|eringi|enoki|maitake|mushroom', 20), N('cheese|milk|butter', 10)], ['onion', 'consomme', 'salt', 'oliveoil'], ['きのこと玉ねぎを炒める', 'ご飯とスープを加えて煮る', 'チーズでとろみを付ける', '深皿に盛る']);
NR('oyakodon', '親子丼', '和食', [N('chicken', 50, 'boil|pan'), N('egg', 40), N('rice', 100), N('soy', 4)], ['onion', 'mirin', 'sugar', 'negi'], ['鶏肉と玉ねぎを醤油・みりんで煮る', '溶き卵を回し入れる（半熟で止める）', 'ご飯にのせる', 'ねぎを散らす']);
NR('gyudon', '牛丼', '和食', [N('beef|pork', 50, 'boil'), N('onion', 30, 'boil'), N('rice', 100), N('soy', 4)], ['sugar', 'mirin', 'ginger'], ['牛肉を薄切りにする', '醤油・砂糖・みりんで玉ねぎを煮る', '牛肉を加えて煮る', 'ご飯にのせる']);
NR('zosui', 'たまご雑炊', '和食', [N('rice', 80, 'boil'), N('egg', 30, 'boil'), N('water', 100)], ['negi', 'soy', 'salt', 'miso'], ['鍋に水とご飯を入れて煮る', '塩・醤油で味付け', '溶き卵を回し入れる', 'ねぎを散らす']);
NR('chazuke', '鮭茶漬け', '和食', [N('rice', 100), N('salmon', 20, 'pan|oven'), N('water|tea_green', 60)], ['salt', 'negi'], ['鮭を焼いてほぐす', 'ご飯に鮭をのせる', '熱いお茶（だし）をかける', '完成']);
NR('chirashi', 'ちらし寿司', '和食', [N('rice', 100), N('vinegar', 5), N('salmon|tuna|shrimp', 30, 'raw|boil')], ['sugar', 'salt', 'egg', 'kyuri'], ['ご飯に酢・砂糖・塩を混ぜて酢飯にする', '刺身を切る', '酢飯に彩りよく散らす', '完成'], { spec: 'washoku' });
// 麺料理
NR('carbonara', 'カルボナーラ', 'イタリアン', [N('pasta', 60, 'boil'), N('egg', 30), N('bacon', 15)], ['cheese', 'pepper', 'cream', 'salt'], ['パスタを茹でる', 'ベーコンを炒める', '火を止めて卵・チーズを絡める（固まりすぎないように）', '黒こしょうをふる']);
NR('bolognese', 'ボロネーゼ', 'イタリアン', [N('pasta', 60, 'boil'), N('mince', 50, 'pan|boil'), N('tomato|ketchup', 20)], ['onion', 'carrot', 'garlic', 'oliveoil', 'cheese'], ['香味野菜とひき肉を炒める', 'トマトを加えて煮込む', '茹でたパスタにかける', 'チーズをふる']);
NR('ramen', 'ラーメン', '中華', [N('ramen', 80, 'boil'), N('water', 150), N('soy|miso|consomme', 5)], ['negi', 'egg', 'pork', 'wakame', 'moyashi'], ['鍋でスープを作る（醤油・だし）', '中華麺を茹でる', '丼にスープと麺を入れる', '具をのせる'], { chk: f => f.soup ? 1 : .4 });
NR('tsukemen', 'つけ麺', '中華', [N('ramen', 80, 'boil'), N('soy|miso', 6)], ['negi', 'egg', 'pork', 'vinegar'], ['濃いつけ汁を作る', '麺を茹でて冷水でしめる', '麺とつけ汁を別に盛る', '完成'], { chk: f => f.soup ? .5 : 1 });
NR('yakisoba', '焼きそば', '和食', [N('ramen', 80, 'pan'), N('cabbage|moyashi', 30, 'pan'), N('sauce', 5)], ['pork', 'carrot', 'onion', 'piman'], ['豚肉と野菜を炒める', '麺を加えてほぐす', 'ソースで味付け', '盛り付ける']);
NR('shioyakisoba', '海鮮塩焼きそば', '中華', [N('ramen', 80, 'pan'), N('shrimp|squid|scallop', 20, 'pan'), N('salt', .5)], ['cabbage', 'moyashi', 'negi', 'sesameoil', 'pepper'], ['魚介と野菜を炒める', '麺を加える', '塩・こしょう・ごま油で味付け', '盛り付ける']);
NR('creampasta', 'クリームパスタ', 'イタリアン', [N('pasta', 60, 'boil'), N('cream|milk', 40)], ['bacon', 'shimeji', 'shiitake', 'cheese', 'butter', 'salt'], ['パスタを茹でる', 'ベーコン・きのこを炒める', '生クリームを加えて軽く煮詰める', 'パスタを絡める']);
NR('kinokopasta', '和風きのこパスタ', 'イタリアン', [N('pasta', 60, 'boil'), N('shiitake|shimeji|eringi|enoki|maitake|mushroom', 30, 'pan'), N('soy', 3)], ['butter', 'garlic', 'bacon', 'negi'], ['パスタを茹でる', 'きのこをバターで炒める', '醤油で味付けしてパスタを絡める', '盛り付ける']);
NR('hiyashi', '冷やし中華', '中華', [N('ramen', 80, 'boil'), N('kyuri', 20, 'raw'), N('egg|ham', 20), N('vinegar', 3)], ['tomato', 'soy', 'sugar', 'sesameoil'], ['麺を茹でて冷水でしめる', 'きゅうり・ハムを千切り、薄焼き卵を作る', '麺に具を並べる', '酢醤油だれをかける']);
NR('mentaiko', '明太クリームパスタ', 'イタリアン', [N('pasta', 60, 'boil'), N('mentaiko', 15), N('cream|butter|milk', 10)], ['soy', 'negi'], ['パスタを茹でる', '明太子をほぐしてクリームと合わせる', 'パスタと和える', '盛り付ける']);
NR('genovese', 'ジェノベーゼ', 'イタリアン', [N('pasta', 60, 'boil'), N('basil', 5), N('oliveoil', 5)], ['garlic', 'cheese', 'salt', 'potato'], ['バジル・にんにく・オリーブオイルでソースを作る', 'パスタを茹でる', 'ソースと和える', 'チーズをふる']);
NR('udon', 'うどん', '和食', [N('udon', 100, 'boil'), N('water', 150), N('soy|mirin', 4)], ['negi', 'egg', 'wakame', 'shrimp'], ['鍋でだし（醤油・みりん）を作る', 'うどんを温める', '丼につゆと麺を入れる', 'ねぎをのせる'], { chk: f => f.soup ? 1 : .4 });
// スープ・シチュー
NR('cornpotage', 'コーンポタージュ', '洋食', [N('corn', 50, 'boil'), N('milk', 80)], ['butter', 'onion', 'consomme', 'salt', 'cream'], ['コーンと玉ねぎをバターで炒める', '牛乳を加えて温める', '塩で味を調える', 'スープ皿に注ぐ'], { chk: f => f.soup ? 1 : .4 });
NR('clamchowder', 'クラムチャウダー', '洋食', [N('asari', 40, 'boil'), N('milk', 80), N('potato|onion|bacon', 20)], ['butter', 'flour', 'carrot', 'salt'], ['あさりを蒸して身を取る', 'ベーコン・野菜を炒める', '牛乳とあさりの汁で煮る', '深皿に注ぐ'], { chk: f => f.soup ? 1 : .4 });
NR('onionsoup', 'オニオングラタンスープ', 'フランス料理', [N('onion', 60, 'pan|boil'), N('consomme', 3), N('cheese', 10)], ['bread', 'baguette', 'butter', 'salt'], ['玉ねぎを飴色になるまで炒める', 'コンソメスープで煮る', 'パンとチーズをのせる', 'オーブンで焼き色を付ける']);
NR('tomatosoup', 'トマトスープ', '洋食', [N('tomato', 80, 'boil'), N('water', 100)], ['onion', 'consomme', 'basil', 'salt', 'oliveoil'], ['トマトを角切りにする', '玉ねぎを炒めてトマトと水を加える', 'コンソメで味付けして煮る', '深皿に注ぐ'], { chk: f => f.soup ? 1 : .4 });
NR('pumpkin', 'かぼちゃのポタージュ', '洋食', [N('kabocha', 60, 'boil'), N('milk', 60)], ['onion', 'butter', 'consomme', 'cream', 'salt'], ['かぼちゃの皮をむいて柔らかく煮る', 'よく潰して牛乳でのばす', '塩で味を調える', 'スープ皿に注ぐ']);
NR('potaufeu', 'ポトフ', 'フランス料理', [N('sausage|bacon', 30, 'boil'), N('potato|carrot|cabbage', 60, 'boil'), N('consomme', 3)], ['onion', 'salt', 'pepper'], ['野菜を大きめに切る', '水とコンソメで煮る', 'ソーセージを加えて煮込む', '深皿に盛る']);
NR('bisque', 'トマトビスク', 'フランス料理', [N('shrimp', 30, 'boil'), N('tomato', 40, 'boil'), N('cream|milk', 20)], ['butter', 'onion', 'salt'], ['エビの殻ごと炒めて香りを出す', 'トマトと水で煮る', '生クリームでのばす', 'スープ皿に注ぐ']);
NR('creamstew', 'クリームシチュー', '洋食', [N('chicken', 50, 'boil'), N('potato|carrot|onion', 50, 'boil'), N('milk', 80)], ['butter', 'flour', 'broccoli', 'salt', 'consomme'], ['鶏肉と野菜を炒める', '水で煮込む', '牛乳と小麦粉でとろみを付ける', '深皿に盛る']);
// サラダ・前菜
NR('hamsalad', '生ハムサラダ', '洋食', [N('ham', 20, 'raw'), N('lettuce', 40, 'raw')], ['tomato', 'oliveoil', 'vinegar', 'cheese', 'onion'], ['レタスを洗ってちぎる', 'ハムを並べる', 'ドレッシングをかける', '完成']);
NR('snackplate', 'おつまみプレート', '洋食', [N('ham|sausage|bacon', 20), N('cheese', 20)], ['tomato', 'kyuri', 'baguette', 'oliveoil'], ['チーズを角切りにする', 'ハム・ソーセージを並べる', 'オリーブや野菜を添える', '完成']);
NR('potatosalad', 'ポテトサラダ', '洋食', [N('potato', 80, 'boil'), N('mayo', 8)], ['kyuri', 'carrot', 'ham', 'onion', 'salt', 'pepper'], ['じゃがいもを茹でて潰す', 'きゅうり・ハムを切る', 'マヨネーズで和える', '冷やして盛る']);
NR('pickles', 'ピクルス盛り', '洋食', [N('kyuri|carrot|paprika|paprika_y|daikon', 40, 'raw'), N('vinegar', 10), N('sugar', 3)], ['salt', 'pepper'], ['野菜をスティック状に切る', '酢・砂糖・塩でピクルス液を作る', '漬け込む', '盛り付ける']);
NR('salmonsalad', 'スモークサーモンサラダ', '洋食', [N('salmon', 30, 'raw'), N('lettuce|onion', 30, 'raw')], ['oliveoil', 'lemon', 'salt', 'pepper', 'kyuri'], ['サーモンを薄切りにする', 'レタスと玉ねぎを盛る', 'サーモンをのせる', 'オイルとレモンをかける']);
NR('seafoodsalad', 'シーフードサラダ', '洋食', [N('shrimp|squid|octopus|scallop', 30, 'boil|raw'), N('lettuce|kyuri|tomato', 30, 'raw')], ['oliveoil', 'vinegar', 'lemon', 'salt'], ['魚介を茹でる', '野菜を切る', 'ドレッシングで和える', '盛り付ける']);
NR('chickensalad', 'チキンサラダ', '洋食', [N('chicken', 40, 'boil|pan'), N('lettuce|kyuri|tomato', 30, 'raw')], ['mayo', 'oliveoil', 'salt', 'pepper'], ['鶏肉を茹でて裂く', '野菜を切る', 'ドレッシングで和える', '盛り付ける']);
NR('cheesesalad', '豆とチーズのサラダ', '洋食', [N('cheese', 20), N('broccoli|kyuri|tomato|corn', 40)], ['oliveoil', 'vinegar', 'salt'], ['チーズを角切りにする', '野菜を茹でるか切る', '和える', '盛り付ける']);
// パン・軽食
NR('honeytoast', 'ハニーチーズトースト', '軽食', [N('bread', 50, 'oven|pan'), N('honey', 5), N('cheese', 10)], ['butter'], ['食パンにチーズをのせる', 'オーブンで焼く', 'はちみつをかける', '完成']);
NR('baguettedip', 'バゲット＆ディップ', '軽食', [N('baguette', 50), N('oliveoil|garlic|cheese', 3)], ['salt', 'tomato'], ['バゲットを切る', 'オーブンで軽く焼く', 'オリーブオイルやディップを添える', '完成']);
NR('currypan', 'カレーパン', '製パン', [N('bflour|flour', 60, 'fry'), N('curry', 10)], ['mince', 'onion', 'panko', 'yeast'], ['カレーを作って冷ます', 'パン生地で包む', 'パン粉をつける', '170℃の油で揚げる'], { spec: 'bread' });
NR('sabapan', 'サバ味噌パン', '軽食', [N('saba', 40, 'pan|oven'), N('bread|baguette', 50), N('miso', 3)], ['lettuce', 'onion', 'mayo'], ['サバを焼く', '味噌だれを塗る', 'パンに挟む', '完成']);
NR('hotdog', 'ホットドッグ', '軽食', [N('sausage', 40, 'pan|boil'), N('bread|baguette', 40)], ['ketchup', 'cabbage', 'onion'], ['ソーセージを焼く', 'パンに切り込みを入れる', 'ソーセージを挟む', 'ケチャップをかける']);
NR('croque', 'クロックムッシュ', 'フランス料理', [N('bread', 60, 'oven|pan'), N('ham', 20), N('cheese', 15)], ['butter', 'milk'], ['パンにハムとチーズを挟む', 'バターで両面を焼く', 'オーブンでチーズを溶かす', '切って盛る']);
NR('garlictoast', 'ガーリックトースト', '軽食', [N('bread|baguette', 40, 'oven|pan'), N('garlic', 2), N('butter', 4)], ['parsley', 'salt'], ['にんにくバターを作る', 'パンに塗る', 'こんがり焼く', 'パセリを散らす']);
NR('tunamelt', 'ツナメルトサンド', '軽食', [N('bread', 50), N('tunacan', 30), N('cheese', 10)], ['mayo', 'onion', 'pepper'], ['ツナとマヨネーズを混ぜる', 'パンにのせてチーズを重ねる', '焼いてチーズを溶かす', '切って盛る']);
// スイーツ
NR('crepe', 'クレープ', '製菓', [N('flour', 30, 'pan'), N('egg', 20), N('milk', 50), N('sugar', 5)], ['butter', 'cream', 'strawberry', 'banana', 'chocolate'], ['生地を混ぜて休ませる', '薄く焼く（裏返す）', 'クリームと果物をのせる', '巻いて盛る'], { spec: 'pastry' });
NR('pancake', 'パンケーキ', '製菓', [N('flour', 60, 'pan'), N('egg', 30), N('milk', 50), N('sugar', 8)], ['butter', 'honey', 'strawberry', 'cream'], ['生地を混ぜる', 'フライパンで両面を焼く', '重ねて盛る', 'バターとはちみつをかける'], { spec: 'pastry' });
NR('fruitsand', 'フルーツサンド', '製菓', [N('bread', 50), N('cream', 30), N('strawberry|banana|orange|mango', 30)], ['sugar'], ['生クリームを泡立てる', '果物を切る', 'パンに挟んで冷やす', '断面が見えるように切る'], { spec: 'pastry' });
NR('cheesecake', 'レアチーズケーキ', '製菓', [N('cheese', 50, 'raw|mix'), N('cream', 30), N('sugar', 10)], ['lemon', 'butter', 'flour'], ['チーズを柔らかく練る', '砂糖・生クリーム・レモンを混ぜる', '型に入れて冷やし固める', '切り分ける'], { spec: 'pastry' });
NR('tiramisu', 'ティラミス', '製菓', [N('cheese', 40), N('cream', 20), N('sugar', 8), N('cocoa', 1)], ['egg', 'coffee_green'], ['チーズ・卵・砂糖・クリームを混ぜる', 'コーヒーを染みこませた生地と重ねる', '冷やす', 'ココアをふる'], { spec: 'pastry' });
NR('gateau', 'ガトーショコラ', '製菓', [N('chocolate', 50, 'oven'), N('egg', 30), N('sugar', 10)], ['butter', 'flour', 'cream', 'cocoa'], ['チョコとバターを溶かす', '卵と砂糖を泡立てて合わせる', '型に入れて170℃で焼く', '冷まして切る'], { spec: 'pastry' });
NR('cheesetart', 'チーズタルト', '製菓', [N('cheese', 40, 'oven'), N('flour', 20), N('butter', 10), N('sugar', 8)], ['egg', 'cream'], ['小麦粉・バターでタルト生地を作る', 'チーズフィリングを流す', 'オーブンで焼く', '冷まして盛る'], { spec: 'pastry' });
NR('icecream', 'アイスクリーム', '製菓', [N('cream', 50, 'mix'), N('sugar', 10)], ['milk', 'egg', 'matcha', 'strawberry', 'vanilla', 'cocoa'], ['生クリームと砂糖をよく泡立てる', '卵黄や牛乳を合わせる', '冷凍庫で冷やし固める（途中でかき混ぜる）', '器に盛る'], { spec: 'pastry' });
for (const r of RECIPES) RECIPE[r.id] = r;

// ---- new drinks (inserted before generic matches)
DRINKS.unshift(
  { id: 'd_highball', name: 'ハイボール', kind: 'cocktail', chk: d => d.comp.whisky && d.comp.soda && !d.comp.cream },
  { id: 'd_irish', name: 'アイリッシュクリーム', kind: 'cocktail', chk: d => d.comp.whisky && d.comp.cream },
  { id: 'd_lemonsour', name: 'レモンサワー', kind: 'cocktail', chk: d => d.comp.vodka && d.comp.lemon && d.comp.soda },
  { id: 'd_gincocktail', name: 'ジンリッキー', kind: 'cocktail', chk: d => d.comp.gin && (d.comp.lime || d.comp.lemon) && d.comp.soda && !d.comp.tonic },
  { id: 'd_darkrum', name: 'ダークラム・オンザロック', kind: 'cocktail', chk: d => d.comp.rum && Object.keys(d.comp).filter(k => k !== 'ice').length === 1 },
  { id: 'd_cassis', name: 'カシスオレンジ', kind: 'cocktail', chk: d => d.comp.cassis && d.comp.orange },
  { id: 'd_peachfizz', name: 'ピーチフィズ', kind: 'cocktail', chk: d => d.comp.peachliq && d.comp.soda },
  { id: 'd_rumcoke', name: 'ラムコーク', kind: 'cocktail', chk: d => d.comp.rum && d.comp.cola },
  { id: 'd_strawmilk', name: 'ストロベリーミルク', kind: 'juice', chk: d => (d.comp.strawberry || 0) >= 30 && d.comp.milk && !d.comp.yogurt && !d.comp.ice },
  { id: 'd_mango', name: 'マンゴースムージー', kind: 'juice', chk: d => (d.comp.mango || 0) >= 60 && (d.comp.milk || d.comp.yogurt) },
  { id: 'd_lemonade', name: 'レモネード', kind: 'juice', chk: d => d.comp.lemon && (d.comp.sugar || d.comp.honey) && (d.comp.water || d.comp.soda) },
  { id: 'd_soda', name: 'ソーダ', kind: 'juice', chk: d => d.comp.soda && (d.comp.sugar || d.comp.honey) && !d.comp.lemon },
  { id: 'd_matchalatte', name: '抹茶ラテ', kind: 'juice', chk: d => d.comp.matcha && d.comp.milk },
  { id: 'd_cocoa', name: 'ココア', kind: 'juice', chk: d => d.comp.cocoa && d.comp.milk }
);

Object.assign(ING_SPR, { bacon: 'bacon', ham: 'ham_cubes', sausage: 'sausage', squid: 'squid', octopus: 'tako_leg', scallop: 'scallop', oyster: 'oyster', udon: 'udon', ramen: 'noodle_y', bread: 'bread', baguette: 'baguette', corn: 'corn', tuna: 'tuna', tunacan: 'tuna_can', mayo: 'mayo', sauce: 'worcester', mango: 'mango', whisky: 'c_whisky', cassis: 'c_wine', peachliq: 'c_wine' });
Object.assign(RECIPE_SPR, { ebichili: 'shrimp', potatosaute: 'n_potato_cube', thaicurry: 'nd_curry', d_latte: 'dd_coffee', d_greentea: 'c_greentea', d_orange: 'orange', d_bananajuice: 'banana' });
for (const id of ['roastbeef', 'chickensteak', 'spareribs', 'beefstew', 'roastpork', 'meatball', 'nikomihamburg', 'locomoco', 'sabamiso', 'acquapazza', 'whitemeuniere', 'bouilla', 'gratin', 'ebifry', 'takomarine', 'garlicrice', 'pilaf', 'tacorice', 'risotto', 'oyakodon', 'gyudon', 'zosui', 'chazuke', 'chirashi', 'carbonara', 'bolognese', 'ramen', 'tsukemen', 'yakisoba', 'shioyakisoba', 'creampasta', 'kinokopasta', 'hiyashi', 'mentaiko', 'genovese', 'udon', 'cornpotage', 'clamchowder', 'onionsoup', 'tomatosoup', 'pumpkin', 'potaufeu', 'bisque', 'creamstew', 'hamsalad', 'snackplate', 'potatosalad', 'pickles', 'salmonsalad', 'seafoodsalad', 'chickensalad', 'honeytoast', 'currypan', 'sabapan', 'hotdog', 'croque', 'garlictoast', 'tunamelt', 'crepe', 'pancake', 'fruitsand', 'cheesecake', 'tiramisu', 'gateau', 'cheesetart', 'icecream']) RECIPE_SPR[id] = 'dd_' + id;
Object.assign(RECIPE_SPR, { oysterbutter: 'dd_oyster', scallopgrill: 'dd_scallop', squidsaute: 'dd_squid', cheesesalad: 'dd_beansalad', baguettedip: 'dd_baguette',
  d_highball: 'dd_highball', d_irish: 'dd_irish', d_lemonsour: 'dd_lemonsour', d_gincocktail: 'dd_gincocktail', d_darkrum: 'dd_darkrum', d_cassis: 'dd_cassis', d_peachfizz: 'dd_peachfizz', d_rumcoke: 'dd_rumcoke', d_strawmilk: 'dd_strawmilk', d_mango: 'dd_mangosmoothie', d_lemonade: 'dd_lemonade', d_soda: 'dd_soda', d_matchalatte: 'dd_matchalatte', d_cocoa: 'dd_cocoa' });

/* ---- おにぎり・サンドウィッチ ---- */
D('nori', 'のり', '海藻', { unit: '枚', unitW: 3, buyQty: 10, price: 300, store: 'room', shelf: 180, water: .1, taste: [0, .5, 0, .1, 3, 0, 0, 8], col: '#1e2a1a', prof: 'none', dims: [90, 60, 1], shops: ['super', 'fishmonger'] });
D('umeboshi', '梅干し', '漬物', { unit: '個', unitW: 10, buyQty: 10, price: 400, store: 'room', shelf: 365, water: .7, taste: [.3, 8, 6, 0, .5, 0, 0, 3], col: '#c8283a', prof: 'none', dims: [25, 25, 18], shops: ['super'] });
SEA('shiokonbu', '塩昆布', '海藻', { buyQty: 50, price: 250, taste: [1, 10, 0, 0, 12, 0, 0, 3], tsp: 3, col: '#2a1e14', form: 'powder', sol: 1 });
SEASON_ORDER.push('shiokonbu');
NR('shionigiri', '塩むすび', '和食', [N('rice', 80), N('salt', .3)], ['nori'], ['手を水で濡らして塩をつける', 'ご飯をのせて三角に握る', 'のりを巻く', '皿に盛る']);
NR('shakenigiri', '鮭むすび', '和食', [N('rice', 80), N('salmon', 10, 'pan|oven')], ['nori', 'salt'], ['鮭を焼いてほぐす', 'ご飯の中に鮭を入れる', '三角に握ってのりを巻く', '皿に盛る']);
NR('tunamayonigiri', 'ツナマヨむすび', '和食', [N('rice', 80), N('tunacan', 10), N('mayo', 3)], ['nori', 'negi', 'salt'], ['ツナとマヨネーズを混ぜる', 'ご飯で包んで握る', 'のりを巻く', '皿に盛る']);
NR('umenigiri', '梅むすび', '和食', [N('rice', 80), N('umeboshi', 5)], ['nori', 'salt'], ['梅干しの種を取る', 'ご飯の中に梅干しを入れる', '三角に握ってのりを巻く', '皿に盛る']);
NR('konbunigiri', '昆布むすび', '和食', [N('rice', 80), N('shiokonbu', 3)], ['nori', 'salt'], ['ご飯に塩昆布を混ぜる（または中に入れる）', '三角に握る', 'のりを巻く', '皿に盛る']);
NR('eggsand', 'たまごサンド', '軽食', [N('bread', 50), N('egg', 30, 'boil'), N('mayo', 3)], ['salt', 'pepper', 'butter'], ['ゆで卵を作って刻む', 'マヨネーズ・塩こしょうで和える', 'パンに挟む', '切って盛る']);
NR('hamcheesesand', 'ハムチーズサンド', '軽食', [N('bread', 50), N('ham', 15), N('cheese', 10)], ['lettuce', 'tomato', 'butter', 'mayo'], ['パンにバターを塗る', 'ハム・チーズ・レタスを挟む', '少しおいてなじませる', '切って盛る']);
NR('tunasand', 'ツナサンド', '軽食', [N('bread', 50), N('tunacan', 20), N('mayo', 3)], ['lettuce', 'kyuri', 'onion', 'pepper'], ['ツナとマヨネーズを混ぜる', 'レタスと一緒にパンに挟む', '少しおいてなじませる', '切って盛る']);
NR('teriyakisand', '照り焼きチキンサンド', '軽食', [N('bread', 50), N('chicken', 30, 'pan'), N('soy', 2)], ['mirin', 'sugar', 'lettuce', 'mayo'], ['鶏肉を照り焼きにする', '冷まして切る', 'レタス・マヨネーズと一緒にパンに挟む', '切って盛る']);
NR('blt', 'BLTサンド', '軽食', [N('bread', 50), N('bacon', 10, 'pan'), N('lettuce', 10, 'raw'), N('tomato', 15)], ['mayo', 'pepper'], ['ベーコンをカリカリに焼く', 'トマトを輪切りにする', 'パンにベーコン・レタス・トマトを挟む', '切って盛る']);
// ピザ（数値は仮）。生地は強力粉・イースト・水・塩をこねて発酵、平たくしてオーブンで焼く
NR('margherita', 'マルゲリータ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('tomato', 20), N('cheese', 20, 'oven'), N('basil', 2)], ['yeast', 'oliveoil', 'salt', 'water'], ['生地をこねて発酵させ、平たく伸ばす', 'トマトをつぶしてぬり、チーズをのせる', '高温のオーブンで焼く（ピザ窯なら450℃）', 'バジルを飾り、オリーブオイルをかける'], { spec: 'bread' });
NR('mixpizza', 'ミックスピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('sausage|ham|bacon', 20), N('piman|onion', 15)], ['tomato', 'ketchup', 'yeast', 'oliveoil', 'salt', 'water', 'shimeji', 'corn', 'toumorokoshi'], ['生地をこねて発酵させ、平たく伸ばす', 'ケチャップかトマトをぬる', 'ソーセージ・ピーマン・玉ねぎ・チーズをのせる', 'オーブンで焼く'], { spec: 'bread' });
NR('seafoodpizza', 'シーフードピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('shrimp|squid|scallop', 25)], ['tomato', 'garlic', 'yeast', 'oliveoil', 'salt', 'water', 'basil', 'onion', 'piman'], ['生地をこねて発酵させ、平たく伸ばす', 'トマトとにんにくをぬる', 'エビ・イカ・チーズをのせる', 'オーブンで焼く'], { spec: 'bread' });
NR('baconpotatopizza', 'ベーコンポテトピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('bacon', 15), N('potato', 30)], ['onion', 'yeast', 'oliveoil', 'salt', 'water', 'pepper', 'cream'], ['生地をこねて発酵させ、平たく伸ばす', 'じゃがいもを薄切りにして下ゆでする', 'じゃがいも・ベーコン・チーズをのせる', 'オーブンで焼く'], { spec: 'bread' });
NR('tunacornpizza', 'ツナマヨコーンピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('tuna', 20), N('corn|toumorokoshi', 15)], ['mayo', 'onion', 'ketchup', 'tomato', 'yeast', 'oliveoil', 'salt', 'water', 'piman'], ['生地をこねて発酵させ、平たく伸ばす', 'ツナとマヨネーズを混ぜる', 'ツナマヨ・コーン・チーズをのせる', 'オーブンで焼く'], { spec: 'bread' });
NR('mushroompizza', 'きのこベーコンピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('shimeji|shiitake|eringi|maitake|mushroom', 25), N('bacon', 10)], ['garlic', 'yeast', 'oliveoil', 'salt', 'water', 'onion', 'pepper', 'cream'], ['生地をこねて発酵させ、平たく伸ばす', 'きのこをにんにくとオリーブオイルで炒める', 'きのこ・ベーコン・チーズをのせる', 'オーブンで焼く'], { spec: 'bread' });
NR('pepperonipizza', 'ペパロニピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('pepperoni', 20), N('tomato|ketchup', 10)], ['yeast', 'oliveoil', 'salt', 'water', 'basil', 'chili'], ['生地をこねて発酵させ、平たく伸ばす', 'トマトソースをぬる', 'チーズとペパロニを並べる', 'オーブンで焼く'], { spec: 'bread' });
NR('teriyakipizza', 'てりやきチキンピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 15, 'oven'), N('chicken', 30), N('soy', 5)], ['sugar', 'mirin', 'mayo', 'nori', 'onion', 'yeast', 'oliveoil', 'salt', 'water', 'ketchup', 'tomato'], ['生地をこねて発酵させ、平たく伸ばす', '鶏肉をしょうゆ・砂糖・みりんで照り焼きにする', '鶏肉・チーズをのせて焼く', 'マヨネーズとのりをかける'], { spec: 'bread' });
NR('quattropizza', 'クワトロチーズピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 40, 'oven')], ['yeast', 'oliveoil', 'salt', 'water', 'pepper', 'honey'], ['生地をこねて発酵させ、平たく伸ばす', '何種類ものチーズをたっぷりのせる（トマトはなし）', 'オーブンで焼く', 'お好みではちみつをかける'], { spec: 'bread' });
NR('baconeggpizza', 'ベーコンエッグピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 15, 'oven'), N('bacon', 15), N('egg', 40, 'oven')], ['tomato', 'ketchup', 'pepper', 'yeast', 'oliveoil', 'salt', 'water', 'onion'], ['生地をこねて発酵させ、平たく伸ばす', 'ベーコン・チーズをのせる', 'まん中に卵を割り落とす', 'オーブンで焼く'], { spec: 'bread' });
NR('jagamayopizza', 'じゃがマヨピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 15, 'oven'), N('potato', 30), N('mayo', 8)], ['bacon', 'ham', 'sausage', 'onion', 'pepper', 'yeast', 'oliveoil', 'salt', 'water', 'corn'], ['生地をこねて発酵させ、平たく伸ばす', 'じゃがいもを輪切りにして下ゆでする', 'じゃがいも・ベーコン・チーズをのせ、マヨネーズをかける', 'オーブンで焼く'], { spec: 'bread' });
NR('mentaipizza', '明太チーズピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('mentaiko', 20)], ['mayo', 'nori', 'potato', 'yeast', 'oliveoil', 'salt', 'water', 'butter'], ['生地をこねて発酵させ、平たく伸ばす', '明太子をほぐしてマヨネーズと混ぜ、ぬる', 'チーズをのせて焼く', 'きざみのりをのせる'], { spec: 'bread' });
NR('veggiepizza', '彩り野菜ピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 20, 'oven'), N('paprika|piman', 15), N('zucchini|nasu|tomato', 15)], ['tomato', 'zucchini', 'nasu', 'shimeji', 'shiitake', 'eringi', 'onion', 'basil', 'garlic', 'yeast', 'oliveoil', 'salt', 'water', 'pepper'], ['生地をこねて発酵させ、平たく伸ばす', 'トマトソースをぬる', 'パプリカ・ズッキーニ・トマト・きのこ・チーズをのせる', 'オーブンで焼く'], { spec: 'bread' });
NR('honeycheesepizza', 'はちみつチーズピザ', 'イタリアン', [N('bflour|flour', 60, 'oven'), N('cheese', 30, 'oven'), N('honey', 8)], ['yeast', 'oliveoil', 'salt', 'water', 'pepper'], ['生地をこねて発酵させ、平たく伸ばす', 'チーズをたっぷりのせる（トマトはなし）', 'オーブンで焼く', '焼きたてにはちみつをかける'], { spec: 'bread' });
for (const r of RECIPES) RECIPE[r.id] = r;
// 具がのったピザは、ふつうの「ピザ」より具の名前のピザを優先する
RECIPE.pizza.chk = f => (f.ingG.basil || 0) >= 1 || (f.ingG.honey || 0) >= 4 ? .9 : 1;
RECIPE.baconpotatopizza.chk = f => (f.ingG.mayo || 0) >= 4 ? .9 : 1;
RECIPE.quattropizza.chk = f => (f.ingG.honey || 0) >= 4 || (f.ingG.tomato || 0) + (f.ingG.ketchup || 0) >= 6 ? .9 : 1;
for (const id of ['shionigiri', 'shakenigiri', 'tunamayonigiri', 'umenigiri', 'konbunigiri', 'eggsand', 'hamcheesesand', 'tunasand', 'teriyakisand', 'blt']) RECIPE_SPR[id] = 'dd_' + id;
Object.assign(ING_SPR, { nori: 'nori', umeboshi: 'chilisauce' });
