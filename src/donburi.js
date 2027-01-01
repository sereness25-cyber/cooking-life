/* =========================================================
   COOKING LIFE — 丼の料理を増やす（ユーザーの希望）
   ・ご飯は150g（丼は茶碗より多め）。具は、それぞれの料理でいちばん大事なものだけを「必要」にした
   ・切り方は、ふつうの作り方から決めた（RECIPE_CUT に足す。recipecut.js が材料に反映する）
   ・絵は専用の絵がまだないので、近い料理の絵を使う
   ========================================================= */
NR('katsudon', 'カツ丼', '和食', [N('p_loin|pork', 100, 'fry'), N('panko', 8), N('egg', 40), N('rice', 150), N('soy', 4)], ['onion', 'mirin', 'sugar', 'flour', 'negi'], ['豚肉に小麦粉・卵・パン粉をつけて揚げる', '玉ねぎを醤油・みりん・砂糖で煮る', 'カツを切って入れ、溶き卵でとじる', 'ご飯にのせる']);
NR('tendon', '天丼', '和食', [N('shrimp|squid|nasu|kabocha', 60, 'fry'), N('flour', 6), N('rice', 150), N('soy', 4)], ['mirin', 'sugar', 'egg'], ['エビや野菜に衣をつけて揚げる', '醤油・みりん・砂糖でタレを作る', '天ぷらをタレにくぐらせる', 'ご飯にのせる']);
NR('butadon', '豚丼', '和食', [N('p_loin|p_bara|pork', 70, 'pan'), N('rice', 150), N('soy', 5), N('sugar|mirin', 4)], ['negi', 'garlic', 'ginger'], ['豚肉を薄切りにする', 'フライパンで香ばしく焼く', '醤油・砂糖のタレをからめる', 'ご飯にのせ、ねぎを散らす']);
NR('tekkadon', '鉄火丼', '和食', [N('tuna|t_akami', 60, 'raw'), N('rice', 150), N('soy', 3)], ['wasabi', 'nori', 'shiso'], ['マグロの赤身を薄く切る', 'ご飯に刻みのりを散らす', 'マグロを花のように並べる', 'わさび醤油でいただく']);
NR('ikuradon', '鮭といくらの親子丼', '和食', [N('salmon|s_mi', 40, 'raw'), N('ikura', 20), N('rice', 150)], ['soy', 'wasabi', 'nori', 'shiso'], ['鮭を角切りにする', 'ご飯に刻みのりを散らす', '鮭といくらをのせる', 'わさび醤油を添える']);
NR('burizuke', 'ぶりの漬け丼', '和食', [N('n_buri|buri_whole', 60, 'raw'), N('rice', 150), N('soy', 5)], ['mirin', 'sesame', 'negi', 'wasabi', 'nori'], ['ぶりを薄く切る', '醤油・みりんに10分ほど漬ける', 'ご飯にのせる', 'ごま・ねぎを散らす']);
NR('kaisendon', '海鮮丼', '和食', [N('tuna|t_akami|salmon|s_mi|tai|tai_se|n_hirame|squid|scallop', 60, 'raw'), N('rice', 150)], ['soy', 'wasabi', 'nori', 'ikura', 'shiso', 'tobiko'], ['刺身用の魚を薄く切る', 'ご飯を丼に盛る', '魚を彩りよく並べる', 'わさび醤油を添える']);
NR('chukadon', '中華丼', '中華', [N('hakusai|cabbage|carrot', 50, 'pan'), N('shrimp|squid|pork', 30, 'pan'), N('rice', 150), N('katakuri', 3)], ['oystersauce', 'soy', 'ginger', 'garlic', 'sesameoil', 'garasoup'], ['野菜と具を食べやすく切る', '強火でさっと炒める', 'スープと調味料を入れ、片栗粉でとろみをつける', 'ご飯にかける'], { spec: 'world' });
NR('mabodon', '麻婆丼', '中華', [N('tofu', 80, 'boil|pan'), N('mince', 30, 'pan'), N('rice', 150), N('doubanjiang|chili|miso', 3)], ['garlic', 'ginger', 'negi', 'katakuri', 'sesameoil', 'huajiao'], ['豆腐を角切りにする', 'ひき肉を炒め、豆板醤で味をつける', '豆腐を入れて煮て、片栗粉でとろみをつける', 'ご飯にかける'], { spec: 'world' });
for (const r of RECIPES) RECIPE[r.id] = r;

// 材料の切り方（recipecut.js がこの表を材料に反映する）
const DON_CUT = {
  katsudon: { 'p_loin|pork': '丸ごと|ぶつ切り', 'onion': '薄切り' },
  tendon: { 'shrimp|squid|nasu|kabocha': '丸ごと|ぶつ切り|薄切り' },
  butadon: { 'p_loin|p_bara|pork': '薄切り' },
  kaisendon: { 'tuna|t_akami|salmon|s_mi|tai|tai_se|n_hirame|squid|scallop': '薄切り|角切り' },
  tekkadon: { 'tuna|t_akami': '薄切り' },
  ikuradon: { 'salmon|s_mi': '角切り|薄切り' },
  burizuke: { 'n_buri|buri_whole': '薄切り' },
  chukadon: { 'hakusai|cabbage|carrot': 'ぶつ切り|薄切り|角切り', 'shrimp|squid|pork': 'ぶつ切り|薄切り' },
  mabodon: { 'tofu': '角切り' }
};

// 絵（近い料理の絵。専用の絵が届いたら差しかえる）
{ const A = { katsudon: 'dd_oyakodon', tendon: 'dd_ebifry', butadon: 'dd_gyudon', kaisendon: 'dd_chirashi', tekkadon: 'dd_s_maguro', ikuradon: 'dd_s_ikura', burizuke: 'dd_chirashi', chukadon: 'dd_kaisenankake', mabodon: 'dd_mapo' };
  for (const id in A) if (SPRITE_MAP[A[id]]) RECIPE_SPR[id] = A[id]; }

// ユーザーの料理の絵：SPRITE_EXTRA の「ue_料理のid」は、その料理の絵にする（前の絵や借りた絵から差しかえる）
//  チーズインハンバーグの絵（ue_cheesehamburg）は、合う料理がまだないので入れるだけ
for (const k in SPRITE_MAP) if (k.startsWith('ue_')) { const id = k.slice(3); if (RECIPE[id]) RECIPE_SPR[id] = k; }
