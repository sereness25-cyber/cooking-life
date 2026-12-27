/* ---- スイーツ：洋菓子6品・和菓子6品と、その材料 ---- */
const SWEET_GENRES = ['製菓', '和菓子', '製パン'];   // 「スイーツ」でまとめて見せるジャンル
// 材料（数値は仮）
SEA('almondpow', 'アーモンドプードル', '製菓材料', { buyQty: 100, price: 450, taste: [.5, 0, 0, .1, .3, 0, 4, 6], tsp: 3, col: '#e8d3a8', form: 'coat', sol: 0, main: 1, shops: ['super', 'pastry'] });
D('marron', '栗の甘露煮', '製菓材料', { unit: 'g', buyQty: 150, price: 600, store: 'room', shelf: 60, water: .4, taste: [8, 0, 0, 0, .3, 0, 1, 4], look: 'generic', col: '#e3b44a', ckCol: '#d9a640', prof: 'fruit', dims: [30, 26, 24], shops: ['super', 'pastry'] });
SEA('shiratama', '白玉粉', '和菓子材料', { buyQty: 200, price: 300, taste: [.2, 0, 0, 0, 0, 0, .2, .1], tsp: 3, col: '#fbfaf6', form: 'coat', sol: 0, main: 1, shops: ['super', 'pastry'] });
SEA('warabiko', 'わらび餅粉', '和菓子材料', { buyQty: 150, price: 350, taste: [.1, 0, 0, 0, 0, 0, .1, .2], tsp: 3, col: '#efe9dc', form: 'coat', sol: 0, main: 1, shops: ['super', 'pastry'] });
SEA('anko', 'こしあん', '和菓子材料', { buyQty: 300, price: 400, taste: [14, .05, 0, 0, .2, 0, .5, 2], tsp: 15, spoonName: '大さじ', col: '#5a2a2a', liq: '#5a2a2a', form: 'paste', water: .4, store: 'fridge', shelf: 10, sol: 1, main: 1, shops: ['super', 'pastry'] });
SEA('tsubuan', 'つぶあん', '和菓子材料', { buyQty: 300, price: 400, taste: [13, .05, 0, .05, .3, 0, .5, 2.5], tsp: 15, spoonName: '大さじ', col: '#4a2222', liq: '#4a2222', form: 'paste', water: .4, store: 'fridge', shelf: 10, sol: 1, main: 1, shops: ['super', 'pastry'] });
D('azuki', '小豆', '和菓子材料', { unit: 'g', buyQty: 300, price: 450, store: 'room', shelf: 365, water: .15, taste: [.3, 0, 0, .1, .3, 0, .3, .5], look: 'generic', col: '#7a2a2a', ckCol: '#6a2626', prof: 'veg', kind: 'grain', hard: 2, dims: [60, 50, 10], shops: ['super', 'pastry'] });
SEA('kinako', 'きな粉', '和菓子材料', { buyQty: 100, price: 200, taste: [.8, 0, 0, .1, .3, 0, 1, 6], tsp: 2, col: '#d9b36a', form: 'powder', sol: 0, shops: ['super', 'pastry'] });
SEA('kuromitsu', '黒蜜', '和菓子材料', { buyQty: 150, price: 380, taste: [20, .05, 0, .3, 0, 0, .3, 4], tsp: 7, col: '#2a1608', liq: '#3a1e0a', form: 'liquid', water: .25, shops: ['super', 'pastry'] });
SEA('kanten', '粉寒天', '和菓子材料', { buyQty: 20, price: 250, taste: [0, 0, 0, 0, 0, 0, 0, 0], tsp: 1, col: '#f4f1e8', form: 'powder', sol: 1, shops: ['super', 'pastry'] });
SEASON_ORDER.push('almondpow', 'shiratama', 'warabiko', 'anko', 'tsubuan', 'kinako', 'kuromitsu', 'kanten');

// 白玉粉・わらび餅粉・アーモンドプードルも「粉」として生地になる
const _mixtureFormSW = mixtureForm;
mixtureForm = function (comp, w) {
  const extra = (comp.shiratama || 0) + (comp.warabiko || 0) + (comp.almondpow || 0);
  if (!extra) return _mixtureFormSW(comp, w);
  const flour = (comp.flour || 0) + (comp.katakuri || 0) + (comp.bflour || 0) + extra;
  const liq = (comp.milk || 0) + (comp.water || 0) + (comp.egg || 0) + (comp.cream || 0) + (comp.coconut || 0);
  return flour / w > .25 && liq / w < .42 ? 'paste' : _mixtureFormSW(comp, w);
};
const _mixtureNameSW = mixtureName;
mixtureName = function (m) {
  const c = m.comp, W = m.w;
  if ((c.shiratama || 0) / W > .22) return '白玉生地';
  if ((c.warabiko || 0) / W > .12) return 'わらび餅生地';
  return _mixtureNameSW(m);
};

// 洋菓子
NR('macaron', 'マカロン', '製菓', [N('eggwhite', 30, 'oven'), N('almondpow', 25), N('sugar', 25)], ['cocoa', 'matcha', 'strawberry', 'cream', 'butter', 'vanilla'], ['卵白を泡立ててメレンゲにする', 'アーモンドプードルと砂糖をさっくり混ぜる', '丸く絞って表面を乾かす', '150℃くらいのオーブンで焼き、クリームをはさむ'], { spec: 'pastry' });
NR('choux', 'シュークリーム', '製菓', [N('egg', 40, 'oven'), N('flour', 20), N('butter', 15), N('cream', 30)], ['milk', 'sugar', 'vanilla', 'eggyolk', 'water'], ['水とバターを温め、小麦粉を入れて練る', '卵を少しずつ混ぜてシュー生地にする', '丸く絞って200℃のオーブンでふくらませる', '冷ましてクリームを詰める'], { spec: 'pastry' });
NR('rollcake', 'ロールケーキ', '製菓', [N('egg', 60, 'oven'), N('flour', 25), N('sugar', 25), N('cream', 30)], ['strawberry', 'banana', 'mango', 'orange', 'matcha', 'cocoa', 'vanilla', 'milk', 'butter'], ['卵と砂糖をしっかり泡立てる', '小麦粉をさっくり混ぜ、薄く広げて焼く', '冷まして生クリームを塗る', 'くるっと巻いて切る'], { spec: 'pastry', chk: f => f.airMax > .5 ? 1 : .4 });
NR('muffin', 'マフィン', '製菓', [N('flour', 50, 'oven'), N('egg', 25), N('butter', 20), N('sugar', 20), N('milk', 30)], ['banana', 'chocolate', 'cocoa', 'vanilla', 'strawberry', 'honey'], ['バターと砂糖をすり混ぜる', '卵と牛乳を少しずつ混ぜる', '小麦粉をさっくり混ぜてカップに入れる', '180℃のオーブンで焼く'], { spec: 'pastry' });
NR('fruittart', 'フルーツタルト', '製菓', [N('flour', 30, 'oven'), N('butter', 15), N('cream', 20), N('strawberry|orange|mango|banana', 40)], ['sugar', 'egg', 'eggyolk', 'milk', 'vanilla', 'lemon', 'almondpow'], ['小麦粉・バター・砂糖でタルト生地を作る', '型に敷いてオーブンで焼く', '冷ましてクリームを詰める', '切った果物をきれいに並べる'], { spec: 'pastry' });
NR('montblanc', 'モンブラン', '製菓', [N('marron', 50), N('cream', 30), N('sugar', 8)], ['flour', 'butter', 'egg', 'eggwhite', 'vanilla', 'almondpow'], ['栗をつぶしてなめらかにする', '生クリームを泡立てる', '台にクリームをのせる', '栗のクリームを細く絞ってかける'], { spec: 'pastry' });
// 和菓子
NR('mitarashi', 'みたらし団子', '和菓子', [N('shiratama', 40, 'boil'), N('soy', 4), N('sugar', 8)], ['katakuri', 'mirin', 'water'], ['白玉粉に水を少しずつ入れてこねる', '丸めて、ゆでる（浮いてきたら冷水へ）', '醤油・砂糖・片栗粉でたれを作る', '団子にたれをかける'], { spec: 'pastry' });
NR('dorayaki', 'どら焼き', '和菓子', [N('flour', 35, 'pan'), N('egg', 30), N('sugar', 12), N('anko|tsubuan', 40)], ['honey', 'mirin', 'milk'], ['卵・砂糖・はちみつを混ぜる', '小麦粉を混ぜて生地にする', 'フライパンで丸く焼く', 'あんこをはさむ'], { spec: 'pastry' });
NR('ichigodaifuku', 'いちご大福', '和菓子', [N('shiratama', 35, 'boil'), N('anko|tsubuan', 30), N('strawberry', 15)], ['sugar', 'katakuri', 'water'], ['いちごをあんこで包む', '白玉粉・砂糖・水を混ぜてこねる', 'ゆでて、やわらかいおもちにする', '片栗粉をふって、おもちで包む'], { spec: 'pastry' });
NR('warabimochi', 'わらび餅', '和菓子', [N('warabiko', 30, 'pan|boil'), N('sugar', 10), N('kinako', 5)], ['kuromitsu', 'water'], ['わらび餅粉・砂糖・水を混ぜる', '鍋で混ぜながら、すき通るまで火を通す', '冷やして小さく切る', 'きな粉と黒蜜をかける'], { spec: 'pastry' });
NR('ohagi', 'おはぎ', '和菓子', [N('rice', 80), N('tsubuan|anko', 50)], ['kinako', 'sesame', 'sugar', 'salt'], ['ご飯を半分つぶす', '丸くにぎる', 'つぶあんで包む', '（きな粉やごまをまぶす）'], { spec: 'pastry' });
NR('matchayokan', '抹茶ようかん', '和菓子', [N('anko', 60, 'boil'), N('kanten', 2), N('matcha', 3)], ['sugar', 'water'], ['鍋で水と粉寒天を煮とかす', 'こしあん・抹茶・砂糖を入れて練る', '型に流す', '冷やし固めて切る'], { spec: 'pastry' });
for (const id of ['macaron', 'choux', 'rollcake', 'muffin', 'fruittart', 'montblanc', 'mitarashi', 'dorayaki', 'ichigodaifuku', 'warabimochi', 'ohagi', 'matchayokan']) RECIPE[id] = RECIPES.find(r => r.id === id);
// 似た材料のレシピと区別する（マフィン・ロールケーキが先に選ばれるように）
{
  const ck = RECIPE.cookie.chk; RECIPE.cookie.chk = f => (ck ? ck(f) : 1) * ((f.ingG.milk || 0) >= 15 && (f.ingG.egg || 0) >= 15 ? .85 : 1);
  const sp = RECIPE.sponge.chk; RECIPE.sponge.chk = f => (sp ? sp(f) : 1) * ((f.ingG.cream || 0) >= 20 ? .85 : 1);
}
