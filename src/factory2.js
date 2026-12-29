/* =========================================================
   食品工場：製造分野の追加（食肉加工・水産加工・製菓・製麺・冷凍食品・調味料・酒類）
   ========================================================= */
D('daizu', '大豆（乾燥）', '豆類', { buyQty: 1000, price: 600, store: 'room', shelf: 365, water: .12, taste: [.2, 0, 0, .05, .6, 0, .5, .2], col: '#e3c98e', prof: 'none', dims: [8, 7, 7], tier: 1, shops: ['super', 'world'] });
D('kouji', '米麹', '発酵材料', { buyQty: 500, price: 700, store: 'fridge', shelf: 30, water: .3, taste: [1.2, 0, 0, 0, .4, 0, .3, .8], col: '#f3efe0', prof: 'none', dims: [6, 4, 4], tier: 1, shops: ['spice', 'world'] });
D('bakuga', '麦芽（モルト）', '醸造材料', { buyQty: 1000, price: 900, store: 'room', shelf: 365, water: .05, taste: [.6, 0, 0, .3, .3, 0, .4, 1], col: '#c99a50', prof: 'none', dims: [6, 4, 4], tier: 1, shops: ['liquor', 'world'] });
D('hop', 'ホップ', '醸造材料', { buyQty: 100, price: 1500, store: 'fridge', shelf: 120, water: .1, taste: [0, 0, 0, 3, 0, 0, 0, 6], col: '#8fb84a', prof: 'none', dims: [20, 15, 15], tier: 1, shops: ['liquor', 'world'] });
Object.assign(FEQ, {
  smoker: { name: '燻製設備', zone: '保存・加工', price: 1800000, speed: 140, power: 1500, upkeep: 3000, em: '🌫️' },
  dryer: { name: '乾燥設備', zone: '保存・加工', price: 1400000, speed: 180, power: 2500, upkeep: 2500, em: '🌬️' },
  steamer: { name: '蒸し器（スチーマー）', zone: '製造', price: 1500000, speed: 200, power: 3000, upkeep: 2500, em: '♨' },
  noodler: { name: '製麺機', zone: '製造', price: 2000000, speed: 300, power: 1800, upkeep: 3000, em: '🍜' },
  brewtank: { name: '醸造・発酵タンク', zone: '製造', price: 4000000, speed: 120, power: 1500, upkeep: 4000, em: '🛢️', license: 'alcohol', note: '味噌・醤油の長期発酵、ビール・リキュールの醸造（お酒を作るには免許が必要です）' }
});
const FLIC = { alcohol: { name: '酒類製造免許', price: 3000000, note: 'ビールやリキュールを作るのに必要です。とるには、工場に衛生管理設備がいります' } };
const ST = (n, eq, p, extra) => Object.assign({ n, eq }, p ? { p } : {}, extra || {});
const PRM = (key, label, unit, min, max, def, ideal, ax, safe) => ({ key, label, unit, min, max, def, ideal, ax, ...(safe != null ? { safe } : {}) });
const RAW = ST('原材料受け入れ', null, null, { qc: 'raw' }), PACK = ST('包装', 'packer', null, { qc: 'pack' }), FILL = ST('充填・密封', 'filler', null, { qc: 'pack' });
Object.assign(FTPL, {
  sausage: { name: 'あらびきウインナー', cat: '食肉加工', unit: '袋', content: 200, store: 'fridge', spr: 'sausage', base: 'sausage', em: '🌭', basePrice: 420, fatIdeal: [.15, .45], staff: 2, packs: ['bag', 'tray'],
    ings: [{ k: 'meat', ids: ['p_momo', 'p_bara', 'p_ude', 'pork', 'mince', 'b_momo'], def: 150, ideal: [140, 165], ax: ['taste', 'volume'], meat: 1 }, { k: 'fat', ids: ['w_porkfat', 'p_bara'], def: 35, ideal: [25, 45], ax: ['texture', 'taste'] }, { k: 'salt', ids: ['salt'], def: 3, ideal: [2.6, 3.6], ax: ['taste'] }, { k: 'sugar', ids: ['sugar'], def: 2, ideal: [1, 3], ax: ['taste'] }, { k: 'spice', ids: ['pepper'], def: .6, ideal: [.3, .9], ax: ['aroma'] }],
    steps: [RAW, ST('挽く', 'mincer'), ST('練り', 'mixer', PRM('knead', '練り時間', '分', 1, 20, 6, [4, 8], ['texture'])), ST('腸詰め・成形', 'former'), ST('燻製', 'smoker', PRM('smoke', '燻製温度', '℃', 40, 90, 65, [60, 72], ['aroma', 'look'])), ST('ボイル（加熱）', 'kettle', PRM('boil', '加熱温度', '℃', 55, 95, 75, [72, 80], ['texture'], 70)), ST('冷却', 'cooler'), PACK] },
  ham: { name: 'ロースハム', cat: '食肉加工', unit: 'パック', content: 120, store: 'fridge', spr: 'ic_ham', base: 'ham', em: '🥓', basePrice: 520, staff: 2, packs: ['tray', 'bag'],
    ings: [{ k: 'meat', ids: ['p_loin', 'p_chuckloin', 'p_momo'], def: 160, ideal: [150, 170], ax: ['taste', 'volume', 'texture'], meat: 1 }, { k: 'salt', ids: ['salt'], def: 4, ideal: [3.4, 4.6], ax: ['taste'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 2.5, ideal: [1.5, 3.5], ax: ['taste'] }, { k: 'spice', ids: ['pepper'], def: .3, ideal: [.15, .5], ax: ['aroma'] }],
    steps: [RAW, ST('整形', 'cutter'), ST('塩漬け', 'ager', PRM('cure', '塩漬け日数', '日', 1, 14, 5, [4, 7], ['taste', 'texture'])), ST('成形', 'former'), ST('燻製', 'smoker', PRM('smoke', '燻製温度', '℃', 40, 90, 60, [55, 68], ['aroma', 'look'])), ST('加熱', 'kettle', PRM('heat', '加熱温度', '℃', 55, 90, 72, [70, 78], ['texture'], 68)), ST('冷却', 'cooler'), ST('スライス・包装', 'packer', null, { qc: 'pack' })] },
  bacon: { name: 'ベーコン', cat: '食肉加工', unit: 'パック', content: 150, store: 'fridge', spr: 'bacon', base: 'bacon', em: '🥓', basePrice: 520, fatIdeal: [.28, .5], staff: 2, packs: ['tray', 'bag'],
    ings: [{ k: 'meat', ids: ['p_bara', 'g_boar_bara', 'pork'], def: 200, ideal: [185, 215], ax: ['taste', 'volume'], meat: 1 }, { k: 'salt', ids: ['salt'], def: 5, ideal: [4, 6], ax: ['taste'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 3, ideal: [2, 4], ax: ['taste'] }, { k: 'spice', ids: ['pepper'], def: .6, ideal: [.4, .9], ax: ['aroma'] }],
    steps: [RAW, ST('整形', 'cutter'), ST('塩漬け', 'ager', PRM('cure', '塩漬け日数', '日', 1, 14, 7, [5, 9], ['taste'])), ST('燻製', 'smoker', PRM('smoke', '燻製温度', '℃', 40, 100, 70, [60, 75], ['aroma', 'look'])), ST('加熱', 'oven', PRM('heat', '加熱温度', '℃', 50, 120, 70, [65, 80], ['texture'], 63)), ST('冷却', 'cooler'), PACK] },
  himono: { name: 'アジの干物', cat: '水産加工', unit: '枚', content: 120, store: 'freezer', spr: 'f_gutted', base: 'aji', em: '🐟', basePrice: 260, staff: 2, packs: ['tray', 'bag'],
    ings: [{ k: 'fish', ids: ['aji', 'saba', 'n_hokke', 'n_iwashi', 'masu'], def: 160, ideal: [145, 175], ax: ['taste', 'volume'] }, { k: 'salt', ids: ['salt'], def: 6, ideal: [4.5, 7.5], ax: ['taste'] }],
    steps: [RAW, ST('洗浄', 'washer'), ST('開き', 'cutter'), ST('塩水漬け', 'ager', PRM('brine', '漬け時間', '分', 5, 120, 30, [20, 45], ['taste'])), ST('乾燥', 'dryer', PRM('dry', '乾燥時間', '時間', 1, 24, 6, [4, 8], ['texture', 'taste'])), ST('急速冷凍', 'blastfreezer'), PACK] },
  kamaboko: { name: 'かまぼこ', cat: '水産加工', unit: '本', content: 150, store: 'fridge', spr: null, base: 'surimi', em: '🍥', basePrice: 300, staff: 2, packs: ['tray', 'bag'],
    ings: [{ k: 'surimi', ids: ['surimi', 'n_tara', 'tai_se'], def: 140, ideal: [130, 150], ax: ['taste', 'texture', 'volume'] }, { k: 'salt', ids: ['salt'], def: 3, ideal: [2.5, 3.6], ax: ['taste', 'texture'] }, { k: 'starch', ids: ['katakuri'], def: 6, ideal: [3, 9], ax: ['texture'] }, { k: 'sweet', ids: ['mirin', 'sugar'], def: 5, ideal: [3, 7], ax: ['taste'] }],
    steps: [RAW, ST('擂潰（練り）', 'mixer', PRM('knead', '練り時間', '分', 5, 60, 25, [20, 35], ['texture'])), ST('成形（板付け）', 'former'), ST('蒸し', 'steamer', PRM('steam', '蒸し温度', '℃', 60, 100, 88, [85, 92], ['texture'], 75)), ST('冷却', 'cooler'), PACK] },
  sabacan: { name: 'サバの水煮缶', cat: '水産加工', unit: '缶', content: 190, store: 'room', spr: 'saba', base: 'saba', em: '🥫', basePrice: 450, staff: 2, packs: ['can', 'pouch'], needSeal: ['retort'],
    ings: [{ k: 'fish', ids: ['saba', 'aji', 'n_buri', 'salmon'], def: 220, ideal: [200, 240], ax: ['taste', 'volume'] }, { k: 'salt', ids: ['salt'], def: 2, ideal: [1.5, 2.6], ax: ['taste'] }, { k: 'water', ids: ['water'], def: 30, ideal: [20, 40], ax: ['texture'] }],
    steps: [RAW, ST('洗浄', 'washer'), ST('切り身', 'cutter'), FILL, ST('レトルト殺菌', 'sterilizer', PRM('retort', '殺菌温度', '℃', 100, 130, 118, [115, 121], ['texture'], 115)), ST('冷却', 'cooler')] },
  cookie: { name: 'バタークッキー', cat: '製菓', unit: '箱', content: 160, store: 'room', spr: null, base: 'flour', em: '🍪', basePrice: 450, staff: 2, packs: ['box', 'bag', 'can'],
    ings: [{ k: 'flour', ids: ['flour', 'bflour'], def: 100, ideal: [92, 108], ax: ['texture', 'volume'] }, { k: 'fat', ids: ['butter'], def: 55, ideal: [45, 62], ax: ['taste', 'aroma', 'texture'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 40, ideal: [32, 48], ax: ['taste'] }, { k: 'egg', ids: ['egg'], def: 15, ideal: [10, 20], ax: ['texture', 'look'] }],
    steps: [RAW, ST('生地づくり', 'mixer', PRM('mix', 'ミキシング時間', '分', 1, 20, 5, [3, 7], ['texture'])), ST('型抜き・成形', 'former'), ST('焼成', 'oven', PRM('bake', '焼成温度', '℃', 140, 230, 175, [168, 185], ['look', 'aroma', 'texture'], 150)), ST('冷却', 'cooler'), PACK] },
  choco: { name: '生チョコレート', cat: '製菓', unit: '箱', content: 120, store: 'fridge', spr: null, base: 'chocolate', em: '🍫', basePrice: 900, staff: 2, packs: ['box', 'can'],
    ings: [{ k: 'choco', ids: ['chocolate'], def: 90, ideal: [80, 100], ax: ['taste', 'volume'] }, { k: 'cream', ids: ['cream', 'milk'], def: 40, ideal: [32, 50], ax: ['texture', 'taste'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 4, ideal: [0, 8], ax: ['taste'] }, { k: 'dust', ids: ['cocoa', 'matcha'], def: 3, ideal: [2, 5], ax: ['look', 'aroma'] }],
    steps: [RAW, ST('ガナッシュ（乳化）', 'mixer', PRM('mix', '乳化温度', '℃', 30, 80, 50, [45, 55], ['texture'])), ST('冷却・固め', 'cooler', PRM('temper', '冷却温度', '℃', 0, 20, 6, [4, 10], ['texture', 'look'])), ST('カット・成形', 'former'), PACK] },
  gyoza: { name: '冷凍餃子', cat: '冷凍食品', unit: '袋', content: 300, store: 'freezer', spr: 'dd_gyoza', base: 'gyozakawa', em: '🥟', basePrice: 380, staff: 3, packs: ['tray', 'bag'],
    ings: [{ k: 'wrap', ids: ['gyozakawa'], def: 72, ideal: [66, 78], ax: ['texture', 'look'] }, { k: 'meat', ids: ['mince', 'p_momo', 'p_bara', 'p_ude'], def: 110, ideal: [95, 125], ax: ['taste', 'volume'], meat: 1 }, { k: 'veg', ids: ['cabbage', 'hakusai'], def: 90, ideal: [75, 105], ax: ['texture', 'taste'] }, { k: 'aroma', ids: ['negi', 'garlic', 'ginger'], def: 8, ideal: [5, 12], ax: ['aroma'] }, { k: 'season', ids: ['soy', 'salt'], def: 5, ideal: [3.5, 6.5], ax: ['taste'] }],
    steps: [RAW, ST('野菜カット', 'cutter'), ST('あん混合', 'mixer', PRM('knead', '混合時間', '分', 1, 15, 5, [4, 8], ['texture'])), ST('包み', 'former'), ST('蒸し（加熱）', 'steamer', PRM('steam', '蒸し温度', '℃', 60, 105, 95, [90, 100], ['texture'], 75)), ST('急速冷凍', 'blastfreezer'), PACK] },
  udon: { name: '生うどん', cat: '製麺', unit: '袋', content: 200, store: 'fridge', spr: 'udon', base: 'udon', em: '🍜', basePrice: 160, staff: 1, packs: ['bag', 'tray'],
    ings: [{ k: 'flour', ids: ['flour', 'bflour'], def: 140, ideal: [132, 148], ax: ['texture', 'volume'] }, { k: 'water', ids: ['water'], def: 62, ideal: [56, 68], ax: ['texture'] }, { k: 'salt', ids: ['salt'], def: 5, ideal: [4, 6.5], ax: ['taste', 'texture'] }],
    steps: [RAW, ST('混ねつ', 'mixer', PRM('knead', '混ねつ時間', '分', 3, 40, 15, [12, 20], ['texture'])), ST('熟成（寝かせ）', 'fermenter', PRM('rest', '熟成時間', '分', 0, 240, 90, [60, 120], ['texture'])), ST('製麺', 'noodler', PRM('thick', '麺の太さ', 'mm', 1, 6, 3.5, [3, 4], ['texture', 'look'])), PACK] },
  ramen: { name: '生ラーメン', cat: '製麺', unit: '袋', content: 130, store: 'fridge', spr: 'dd_ramen', base: 'noodle', em: '🍜', basePrice: 150, staff: 1, packs: ['bag', 'tray'],
    ings: [{ k: 'flour', ids: ['bflour', 'flour'], def: 95, ideal: [90, 100], ax: ['texture', 'volume'] }, { k: 'water', ids: ['water'], def: 33, ideal: [30, 37], ax: ['texture'] }, { k: 'salt', ids: ['salt'], def: 1, ideal: [.7, 1.4], ax: ['taste'] }, { k: 'egg', ids: ['egg'], def: 5, ideal: [0, 10], ax: ['look', 'texture'] }],
    steps: [RAW, ST('混合', 'mixer', PRM('knead', '混合時間', '分', 3, 30, 12, [10, 15], ['texture'])), ST('製麺', 'noodler', PRM('thick', '麺の太さ', 'mm', .8, 3, 1.4, [1.2, 1.7], ['texture'])), ST('熟成', 'ager', PRM('rest', '熟成時間', '時間', 0, 48, 12, [8, 24], ['texture'])), PACK] },
  pasta: { name: '乾燥パスタ', cat: '製麺', unit: '袋', content: 500, store: 'room', spr: 'noodle_raw', base: 'pasta', em: '🍝', basePrice: 280, staff: 1, packs: ['bag', 'box'],
    ings: [{ k: 'flour', ids: ['bflour', 'flour'], def: 400, ideal: [385, 415], ax: ['texture', 'volume'] }, { k: 'water', ids: ['water', 'egg'], def: 125, ideal: [115, 135], ax: ['texture'] }, { k: 'salt', ids: ['salt'], def: 0, ideal: [0, 3], ax: ['taste'] }],
    steps: [RAW, ST('混合', 'mixer', PRM('knead', '混合時間', '分', 3, 30, 15, [12, 18], ['texture'])), ST('押し出し製麺', 'noodler', PRM('thick', '麺の太さ', 'mm', 1, 3, 1.8, [1.6, 2], ['texture'])), ST('乾燥', 'dryer', PRM('dry', '乾燥温度', '℃', 30, 100, 60, [50, 75], ['texture', 'look'])), PACK] },
  miso: { name: '米味噌', cat: '調味料', unit: '個', content: 750, store: 'room', spr: null, base: 'miso', em: '🟫', basePrice: 600, staff: 2, packs: ['cup', 'pouch', 'bag'],
    ings: [{ k: 'soy', ids: ['daizu'], def: 300, ideal: [280, 320], ax: ['taste', 'volume'] }, { k: 'kouji', ids: ['kouji'], def: 300, ideal: [250, 360], ax: ['taste', 'aroma'] }, { k: 'salt', ids: ['salt'], def: 95, ideal: [85, 105], ax: ['taste'] }],
    steps: [RAW, ST('洗浄・浸漬', 'washer'), ST('煮る', 'kettle', PRM('boil', '煮る時間', '分', 60, 360, 200, [180, 240], ['texture'])), ST('潰す', 'mincer'), ST('仕込み（混合）', 'mixer'), ST('発酵・熟成', 'brewtank', PRM('ferment', '熟成日数', '日', 30, 365, 180, [150, 240], ['taste', 'aroma'])), PACK] },
  shoyu: { name: '本醸造しょうゆ', cat: '調味料', unit: '本', content: 500, store: 'room', spr: null, base: 'soy', em: '🫙', basePrice: 450, staff: 2, packs: ['pet', 'bottle'],
    ings: [{ k: 'soy', ids: ['daizu'], def: 140, ideal: [125, 155], ax: ['taste', 'volume'] }, { k: 'wheat', ids: ['bflour', 'flour'], def: 140, ideal: [125, 155], ax: ['aroma'] }, { k: 'salt', ids: ['salt'], def: 100, ideal: [90, 110], ax: ['taste'] }, { k: 'water', ids: ['water'], def: 300, ideal: [280, 320], ax: ['volume'] }],
    steps: [RAW, ST('蒸煮', 'kettle'), ST('製麹・仕込み', 'mixer'), ST('諸味の発酵・熟成', 'brewtank', PRM('ferment', '熟成日数', '日', 60, 540, 300, [240, 400], ['taste', 'aroma'])), ST('圧搾', 'former'), ST('火入れ', 'kettle', PRM('heat', '火入れ温度', '℃', 60, 95, 85, [80, 88], ['aroma'], 75)), FILL] },
  ketchup: { name: 'トマトケチャップ', cat: '調味料', unit: '本', content: 300, store: 'room', spr: null, base: 'ketchup', em: '🍅', basePrice: 420, staff: 1, packs: ['pet', 'bottle', 'pouch'],
    ings: [{ k: 'tomato', ids: ['tomato'], def: 720, ideal: [650, 800], ax: ['taste', 'volume'] }, { k: 'onion', ids: ['onion'], def: 30, ideal: [20, 40], ax: ['taste'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 45, ideal: [35, 55], ax: ['taste'] }, { k: 'vin', ids: ['vinegar'], def: 35, ideal: [28, 42], ax: ['taste', 'aroma'] }, { k: 'salt', ids: ['salt'], def: 9, ideal: [7, 11], ax: ['taste'] }, { k: 'spice', ids: ['pepper'], def: .5, ideal: [.3, .8], ax: ['aroma'] }],
    steps: [RAW, ST('洗浄', 'washer'), ST('破砕・裏ごし', 'crusher'), ST('煮詰め', 'kettle', PRM('reduce', '煮詰め時間', '分', 20, 240, 90, [75, 120], ['taste', 'texture'])), FILL, ST('殺菌', 'sterilizer', PRM('past', '殺菌温度', '℃', 70, 125, 90, [85, 95], ['taste'], 85))] },
  beer: { name: 'クラフトビール', cat: '酒類', unit: '本', content: 350, store: 'fridge', spr: null, base: null, em: '🍺', basePrice: 450, staff: 2, packs: ['can', 'bottle'], license: 'alcohol',
    ings: [{ k: 'malt', ids: ['bakuga'], def: 70, ideal: [60, 80], ax: ['taste', 'volume', 'look'] }, { k: 'hop', ids: ['hop'], def: .7, ideal: [.5, 1], ax: ['aroma', 'taste'] }, { k: 'water', ids: ['water'], def: 380, ideal: [350, 410], ax: ['volume'] }, { k: 'yeast', ids: ['yeast'], def: .5, ideal: [.3, .8], ax: ['aroma'] }],
    steps: [RAW, ST('麦芽粉砕', 'crusher'), ST('糖化・煮沸', 'kettle', PRM('mash', '糖化温度', '℃', 50, 80, 65, [62, 68], ['taste', 'texture'])), ST('発酵・熟成', 'brewtank', PRM('ferment', '発酵日数', '日', 3, 40, 14, [10, 21], ['taste', 'aroma'])), ST('冷却', 'cooler'), FILL, ST('殺菌', 'kettle', PRM('past', '殺菌温度', '℃', 50, 80, 63, [60, 66], ['aroma'], 60))] },
  liqueur: { name: 'フルーツリキュール', cat: '酒類', unit: '本', content: 500, store: 'room', spr: null, base: null, em: '🍾', basePrice: 1600, staff: 1, packs: ['bottle'], license: 'alcohol',
    ings: [{ k: 'fruit', ids: ['strawberry', 'lemon', 'orange', 'mango', 'kiwi', 'banana'], def: 250, ideal: [220, 290], ax: ['taste', 'aroma', 'look'] }, { k: 'spirit', ids: ['vodka', 'gin', 'rum', 'whisky'], def: 450, ideal: [420, 480], ax: ['volume', 'taste'] }, { k: 'sugar', ids: ['sugar', 'honey'], def: 80, ideal: [60, 110], ax: ['taste'] }],
    steps: [RAW, ST('洗浄', 'washer'), ST('カット', 'cutter'), ST('漬け込み・熟成', 'brewtank', PRM('steep', '漬け込み日数', '日', 7, 180, 60, [45, 90], ['taste', 'aroma'])), ST('ろ過', 'crusher'), FILL] }
});
FTPL_LOCKED.length = 0;
FTPL.liqueur.ings[0].ids = FTPL.liqueur.ings[0].ids.filter(id => ING[id]);
// licences
function hasLic(k) { return !!(FS2().lic || {})[k]; }
const _newProductF2 = newProduct;
newProduct = function (tpl, name, brandId) { const T = FTPL[tpl]; if (T.license && !hasLic(T.license)) { toast(`${FLIC[T.license].name}が必要です（「設備管理」でとれます）`); return null; } return _newProductF2(tpl, name, brandId); };
const _missingEqF2 = missingEq;
missingEq = function (p) { return _missingEqF2(p); };
const _fEqF2 = fEq;
fEq = function (el) {
  _fEqF2(el); const F = FS2(); F.lic = F.lic || {};
  el.insertAdjacentHTML('afterbegin', `<h3>許可・免許</h3><div class="list">${Object.entries(FLIC).map(([k, L]) => `<div class="item"><span style="font-size:24px">📜</span><div class="grow"><div class="t">${L.name}</div><div class="s">${L.note}</div></div>${F.lic[k] ? '<span class="pill ok">取得済み</span>' : `<button class="btn sm pri" data-lic="${k}">申請 ${yen(L.price)}</button>`}</div>`).join('')}</div>`);
  el.querySelectorAll('[data-lic]').forEach(b => b.onclick = () => { const k = b.dataset.lic; if (!feqLv('hygiene')) return toast('衛生管理設備が必要です'); if (S.money < FLIC[k].price) return toast('資金不足'); fspend('capex', FLIC[k].price); F.lic[k] = S.day; flog(`${FLIC[k].name}を取得`); finish(`${FLIC[k].name}を取得した`); });
};
// seasonal demand for new categories
const _factoryDayF2 = factoryDay;
factoryDay = function () { return _factoryDayF2.apply(this, arguments); };
/* food factory artwork from the user-provided mockup */
