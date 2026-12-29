/* =========================================================
   COOKING LIFE — 牧場・総合養殖システム Ver.1.0
   牧場（個体管理・飼料・放牧・健康・繁殖・搾乳/集卵・食肉加工）
   養殖場（自動配置設備・ロット管理・水温/水質/酸素・成長シミュレーション・部分収穫）
   共通：ゲーム内日数・資金・スタッフ・飼料在庫・生産履歴・原価・在庫/部位/研究連携
   ========================================================= */
Object.assign(SPEC, { ranch: '牧場・畜産', aqua: '養殖' });
PROF.eel = { meat: 1, safe: 70, ideal: [72, 86], ok: [68, 92], over: 97, moist: .18, label: 'うなぎ' };

/* ---------- new ingredients produced here ---------- */
const MILKB = (id, name, fat, o = {}) => { SEA(id, name, '乳製品', Object.assign({ unit: 'ml', buyQty: 1000, price: 0, taste: [.4, .03, 0, 0, .1 + fat * .01, 0, .25 + fat * .1, .2 + (o.aroma || 0)], tsp: 15, spoonName: '大さじ', col: '#f6f3ea', liq: '#f3efe4', form: 'liquid', water: .89 - fat * .01, store: 'fridge', shelf: 6, sol: 1, shops: [], alias: 'milk', milkFat: fat, tier: 9 }, o)); SEASON_ORDER.push(id); };
MILKB('rm_milk_holstein', '自家製牛乳（ホルスタイン）', 3.8);
MILKB('rm_milk_jersey', '自家製ジャージー牛乳', 5.2, { col: '#f7efd8', liq: '#f5ecd2' });
MILKB('rm_milk_wagyu', '自家製牛乳（和牛）', 4.2);
MILKB('rm_sheepmilk', '自家製羊乳', 7, { aroma: .4 });
MILKB('rm_goatmilk', '自家製ヤギ乳', 4.1, { aroma: .8 });
SEA('konbu', '昆布（乾燥）', '海藻', { buyQty: 50, price: 400, taste: [.6, 2, 0, 0, 14, 0, .5, 2], tsp: 5, spoonName: '1切れ', col: '#2c3a24', liq: '#7a6a3a', form: 'solid', sol: 1, shops: ['super', 'fishmonger'] }); SEASON_ORDER.push('konbu');
D('uzura_egg', 'うずらの卵', '卵', { unit: '個', unitW: 10, buyQty: 10, price: 200, store: 'fridge', shelf: 14, water: .74, taste: [.1, .05, 0, 0, .55, 0, .9, .3], col: '#e8dcc0', ckCol: '#fbfaf5', prof: 'egg', dims: [30, 24, 24], shops: ['super'] });
FISH('masu', 'ニジマス', 300, '#9aa48a', { taste: [.1, .1, 0, .05, 1.1, 0, .7, 1.2], shops: ['fishmonger'], origin: '養殖', alias: 'ayu' });
FISH('koi', 'コイ', 800, '#8a8a6a', { taste: [.1, .08, 0, .15, 1, 0, .8, 1.4], shops: [], origin: '養殖' });
PSP.eel = { cat: 'うなぎ', alias: null, prof: 'fish', look: 'salmon', col: '#d8c4ac', ckCol: '#c89060', base: [.1, .1, 0, 0, 1.3, 0, 1.8, .6], shops: ['fishmonger'], dims: [180, 40, 12], shelf: 2, label: 'うなぎ' };
PT('unagi_mi', 'うなぎ（開き）', '身', 'eel', { fat: .3, tender: .85, coll: .3, umami: 1.25, grain: .2, price: 1200, sashimi: 0, prof: 'eel' });
PT('unagi_kimo', 'うなぎの肝', '肝', 'eel', { fat: .1, tender: .6, coll: .1, umami: 1.3, grain: 0, price: 600, taste: [0, 0, 0, .4, 0, 0, 0, .4] });
PT('unagi_hone', 'うなぎの骨・頭', '骨・頭', 'eel', { fat: .05, tender: 0, coll: .7, umami: 1.1, grain: 0, price: 100, byp: 1, alias: 'ara' });
PT('n_buri_hara', 'ブリ腹身（ハラモ）', '腹身', 'fish', { fat: .38, tender: .85, coll: .06, umami: 1.2, grain: .3, price: 400, col: '#e8a8a2', sashimi: 1 });
PT('n_buri_kama', 'ブリカマ', 'カマ', 'fish', { fat: .3, tender: .6, coll: .4, umami: 1.2, grain: .3, price: 250 });
PT('tai_se', '真鯛 背身（さく）', '背身', 'fish', { fat: .05, tender: .75, coll: .1, umami: 1.2, grain: .3, price: 700, alias: 'tai', sashimi: 1, col: '#f3dcd6' });
PT('tai_hara', '真鯛 腹身', '腹身', 'fish', { fat: .12, tender: .8, coll: .1, umami: 1.2, grain: .3, price: 650, alias: 'tai', sashimi: 1, col: '#f5e2dc' });
PT('tai_kama', '鯛カマ', 'カマ', 'fish', { fat: .15, tender: .6, coll: .4, umami: 1.25, grain: .3, price: 300 });
PT('tai_kabuto', '鯛のかぶと（頭）', '頭', 'fish', { fat: .1, tender: .4, coll: .7, umami: 1.3, grain: 0, price: 200, byp: 1, alias: 'ara' });
PT('n_engawa', 'ヒラメのえんがわ', 'えんがわ', 'fish', { fat: .25, tender: .5, coll: .5, umami: 1.15, grain: .2, price: 900, sashimi: 1, crunchy: 1 });
PT('g_goat', 'ヤギ肉', 'ヤギ肉', 'game', { fat: .1, tender: .5, coll: .35, umami: 1.1, grain: .5, price: 700, prof: 'game', taste: [0, 0, 0, 0, 0, 0, 0, 1] });
Object.assign(ING_SPR, { rm_milk_holstein: 'milk', rm_milk_jersey: 'milk', rm_milk_wagyu: 'milk', rm_sheepmilk: 'milk', rm_goatmilk: 'milk', konbu: 'ic_konbu', uzura_egg: 'egg', masu: 'mackerel', koi: 'mackerel', unagi_mi: 'pt_f_sawara', unagi_kimo: 'pt_fp_kimo', unagi_hone: 'pt_fp_bone', n_buri_hara: 'pt_fp_kirimi', n_buri_kama: 'pt_fp_kama', tai_se: 'pt_f_tai', tai_hara: 'pt_fp_sashimi', tai_kama: 'pt_fp_kama', tai_kabuto: 'pt_fp_head', n_engawa: 'pt_f_karei', g_goat: 'pt_g_lamb' });
SP_JA.eel = 'うなぎ'; SP_JA.fish = '魚';
AN('unagi_whole', 'うなぎ（活・一尾）', 'eel', { w: 220, price: 1800, shops: [], icon: 'pt_f_sawara', tier: 0,
  map: ['HHMMMMMMMMMMMMMMMMMMMMMMMMMMMMMM', 'HHBBBBBBBBBBBBBBBBBBBBBBBBBBBBMM', 'HHMMMKKWWMMMMMMMMMMMMMMMMMMMMMMM'], key: { H: 'unagi_hone', M: 'unagi_mi', B: 'unagi_hone', K: 'unagi_kimo', W: 'WASTE' }, th: { B: .6, W: .6 } });
const FISHMAP = [' HHHHKKSSSSSSSSSSSSSSSSSSSTTT ', 'HHHHHKKSSSSSSSSSSSSSSSSSSSTTTT', 'HHHHHKKBBBBBBBBBBBBBBBBBBBTTTT', 'HHHHHKKRRRRWWWWWWRRRRRRRRRTTT ', ' HHHHKKRRRRRRRRRRRRRRRRRRTT   '];
AN('buri_whole', '養殖ブリ（一尾）', 'fish', { w: 4000, price: 6000, shops: [], icon: 'pt_f_buri', tier: 0, map: FISHMAP, key: { H: 'ara', K: 'n_buri_kama', S: 'n_buri', R: 'n_buri_hara', B: 'ara', T: 'ara', W: 'WASTE' }, th: { T: .5, W: .6 } });
AN('tai_whole', 'マダイ（一尾・解体用）', 'fish', { w: 900, price: 2200, shops: [], icon: 'pt_f_tai', tier: 0, map: FISHMAP, key: { H: 'tai_kabuto', K: 'tai_kama', S: 'tai_se', R: 'tai_hara', B: 'ara', T: 'ara', W: 'WASTE' }, th: { T: .5, W: .6 } });
AN('hirame_whole', 'ヒラメ（一尾）', 'fish', { w: 1000, price: 3500, shops: [], icon: 'pt_f_hirame', tier: 0,
  map: ['  EEEEEEEEEEEEEEEEEE   ', ' EMMMMMMMMMMMMMMMMMME  ', 'HHMMMMMMMMMMMMMMMMMMMTT', 'HHBBBBBBBBBBBBBBBBBBBTT', 'HHMMMMMMMMMMMMMMMMMMMTT', ' EMMMMWWWMMMMMMMMMMME  ', '  EEEEEEEEEEEEEEEEEE   '], key: { H: 'ara', E: 'n_engawa', M: 'n_hirame', B: 'ara', T: 'ara', W: 'WASTE' }, th: { E: .5, B: .7 } });
// buildAnat: farm-raised items use their real harvested weight
const _buildAnatRA = buildAnat;
buildAnat = function (id, ind) { const bt = _buildAnatRA(id, ind); if (ind && ind.wMul) { const f = ING[id].unitW * ind.wMul / bt.total; for (let i = 0; i < bt.W.length; i++) bt.W[i] *= f; bt.total *= f; } return bt; };
// eel blood is toxic raw
const _pieceSafeRA = pieceSafe;
pieceSafe = function (p) { const iss = _pieceSafeRA(p); const src = p.origin || p.comp; if ((src.unagi_mi || src.unagi_kimo) && p.maxCore < 70) iss.push('うなぎは生では食べられません。中まで70℃以上に火を通しましょう'); if (src.koi && p.maxCore < 63) iss.push('川魚（コイ）に火が通りきっていません'); return iss; };
// eel & farm dishes
PR('kabayaki', 'うなぎの蒲焼き', '和食', [N('unagi_mi', 80, 'pan|oven'), N('soy', 6), N('mirin|sugar', 6)], ['sake', 'pepper', 'sansho'], ['うなぎを開いて串を打つ', '白焼きにしてから蒸す（関東風）', 'タレをつけて焼くのを3回繰り返す'], { spec: 'washoku' });
PR('shirayaki', 'うなぎの白焼き', '和食', [N('unagi_mi', 80, 'pan|oven')], ['salt', 'wasabi', 'soy'], ['うなぎを開いて串を打つ', 'タレをつけずに香ばしく焼く', 'わさび醤油で'], { chk: f => (f.ingG.soy || 0) > 4 ? .6 : 1 });
PR('unaju', 'うな重', '和食', [N('unagi_mi', 80, 'pan|oven'), N('rice', 150), N('soy', 6), N('mirin|sugar', 6)], ['sansho', 'nori'], ['蒲焼きを作る', '重箱にご飯を盛りタレをかける', '蒲焼きをのせ、山椒を添える']);
PR('hitsumabushi', 'ひつまぶし', '和食', [N('unagi_mi', 80, 'pan|oven'), N('rice', 150), N('soy', 5), N('negi|nori|wasabi', 2)], ['mirin', 'sugar', 'dashi'], ['蒲焼きを細かく刻む', 'ご飯にのせる', '一膳目はそのまま、二膳目は薬味、三膳目はだしをかけて'], { chk: f => (f.ingG.negi || 0) + (f.ingG.wasabi || 0) > 2 ? 1 : .6 });
PR('umaki', 'う巻き', '和食', [N('unagi_mi', 30, 'pan'), N('egg', 100, 'pan')], ['soy', 'mirin', 'sugar', 'dashi'], ['卵液を作る', '卵焼き器で焼きながら蒲焼きを芯に巻く', '切り分ける']);
PR('uzaku', 'うざく', '和食', [N('unagi_mi', 30, 'pan|oven'), N('kyuri', 40), N('vinegar', 6)], ['sugar', 'soy', 'ginger'], ['きゅうりを薄切りにして塩もみ', '蒲焼きを細切り', '甘酢で和える']);
PR('kimosui', '肝吸い', '和食', [N('unagi_kimo', 15, 'boil'), N('soy|salt', 2)], ['konbu', 'negi', 'mitsuba'], ['肝を下茹でする', 'だしに入れて塩・醤油で味を調える']);
PR('koikoku', '鯉こく', '和食', [N('koi', 100, 'boil'), N('miso', 10)], ['ginger', 'negi', 'sugar'], ['鯉を輪切りにする', '味噌仕立てでじっくり煮込む']);
PR('buridaikon', 'ぶり大根', '和食', [N('n_buri|n_buri_hara|n_buri_kama|ara', 80, 'boil'), N('daikon', 80, 'boil'), N('soy', 6)], ['sugar', 'mirin', 'ginger'], ['ぶりのアラに熱湯をかけて霜降り', '大根と一緒に煮る', '醤油・砂糖で味を含ませる']);
PR('taimeshi', '鯛めし', '和食', [N('tai_se|tai_hara|tai|tai_kama', 60, 'boil|steam|pan'), N('rice|kome', 150), N('soy|salt', 3)], ['konbu', 'ginger', 'negi', 'mirin'], ['鯛の切り身を焼く', '米と昆布だしで炊き込む', '身をほぐして混ぜる']);
PR('kabutoni', '鯛のかぶと煮', '和食', [N('tai_kabuto|tai_kama', 80, 'boil'), N('soy', 8), N('sugar|mirin', 6)], ['ginger', 'sake'], ['かぶとを梨割りにして霜降り', '甘辛く煮汁をかけながら煮る']);
PR('engawa', 'えんがわの炙り', '和食', [N('n_engawa', 30, 'raw|pan')], ['soy', 'salt', 'lemon', 'negi'], ['えんがわをさっと炙る', '薄く切って塩・レモンで']);
PR('homecheese', '自家製チーズの盛り合わせ', '洋食', [N('cheese', 60)], ['bread', 'baguette', 'honey', 'apple', 'grape'], ['チーズを食べやすく切る', 'パン・はちみつ・果物と盛る'], { chk: f => Object.keys(f.raw ? f.raw.ingG : f.ingG).some(k => /^ch_/.test(k)) ? 1 : .55 });
RECIPE.shioyaki && (RECIPE.shioyaki.need[0].i += '|masu|koi');
RECIPE.whitemeuniere && (RECIPE.whitemeuniere.need[0].i += '|masu');
for (const r of RECIPES) RECIPE[r.id] = r;
for (const r of RECIPES) if (r.partLevel) { for (const n of r.need) n.i = n.i.split('|').filter(i => ING[i]).join('|'); r.opt = (r.opt || []).filter(i => ING[i]); }
RECIPE.buriteri.need[0].i = 'n_buri|n_buri_hara';
RECIPE.kamayaki.need[0].i += '|n_buri_kama|tai_kama';
Object.assign(RECIPE_SPR, { kabayaki: 'dd_teriyaki', shirayaki: 'pt_f_sawara', unaju: 'dd_gyudon', hitsumabushi: 'dd_chazuke', umaki: 'n_tamagoyaki', uzaku: 'dd_pickles', kimosui: 'dd_onionsoup', koikoku: 'dd_beefstew', buridaikon: 'dd_sabamiso', taimeshi: 'dd_pilaf', kabutoni: 'dd_sabamiso', engawa: 'pt_f_karei', homecheese: 'cheese' });

/* ---------- feeds ---------- */
// nutrients: [エネルギー, タンパク質, 脂質, 繊維, ミネラル, 水分]
const FEEDS = {
  grass: { name: '牧草（生）', price: 20, n: [.45, .3, .1, 1, .5, .8], for: ['cattle', 'sheep', 'goat'], note: '牛やヤギの基本のエサ。さっぱりした味になります' },
  hay: { name: '乾草', price: 30, n: [.5, .25, .08, .95, .45, .1], for: ['cattle', 'sheep', 'goat'], note: '長持ちするエサ。おなかの調子を整えます' },
  mix: { name: '配合飼料', price: 70, n: [.9, .7, .45, .3, .6, .1], for: ['cattle', 'pig', 'chicken', 'sheep', 'goat', 'duck', 'quail'], note: 'バランスのいいエサ。安定して育ちます' },
  grain: { name: '穀物飼料（トウモロコシ・麦）', price: 55, n: [1, .4, .5, .2, .3, .1], for: ['cattle', 'pig', 'chicken', 'duck', 'quail'], note: '栄養たっぷりで、脂がのりやすくなります' },
  premium: { name: '特選肥育飼料（大麦・ビール粕）', price: 150, n: [1, .75, .85, .45, .7, .15], for: ['cattle', 'pig'], note: '霜降り（サシ）が入りやすくなります。値段は高めです' },
  layer: { name: '採卵用飼料（カルシウム強化）', price: 80, n: [.75, .85, .35, .25, 1.2, .1], for: ['chicken', 'duck', 'quail'], note: '卵をよく産むようになり、殻が丈夫で黄身の色もこくなります' },
  fishpellet: { name: '養魚用ペレット', price: 120, n: [.7, 1, .5, .1, .5, .1], for: ['fish', 'crust'], note: '魚やエビの基本のエサです' },
  fishfat: { name: '高脂肪ペレット（イワシ油配合）', price: 170, n: [.9, .9, 1, .1, .5, .1], for: ['fish'], note: '脂がのりやすくなりますが、水がよごれやすくなります' },
  krill: { name: 'オキアミ・生餌', price: 160, n: [.6, .95, .4, .1, .7, .7], for: ['fish', 'crust'], note: '身の色・甘み・香りがよくなります' },
  eelpaste: { name: 'うなぎ用練り餌', price: 220, n: [.8, 1, .7, .05, .6, .4], for: ['eel'], note: 'うなぎ専用。成長と脂のり' },
  kelpfeed: { name: '海藻（餌用）', price: 50, n: [.4, .3, .05, .9, 1, .8], for: ['awabi'], note: 'アワビ・ウニの餌' }
};
const RF_NEED = { cattle: [.6, .5, .3, .9, .5], pig: [.9, .7, .45, .25, .5], chicken: [.8, .8, .35, .25, .9], sheep: [.5, .4, .2, .95, .5], goat: [.5, .45, .2, .9, .5], duck: [.85, .7, .4, .3, .7], quail: [.8, .85, .35, .2, .9], fish: [.7, .95, .5, .1, .5], crust: [.6, .9, .4, .15, .7], eel: [.8, 1, .65, .05, .6], awabi: [.4, .3, .05, .9, 1] };
function feedMatch(feedId, need) { const F = FEEDS[feedId]; if (!F) return .5; let d = 0; for (let i = 0; i < 5; i++) d += Math.abs(F.n[i] - need[i]); return clamp(1.15 - d * .32, .45, 1.12); }

/* ---------- ranch master data ---------- */
const RSP = {
  cattle: { name: '牛', em: '🐄', house: 'cowshed', stages: [0, 6, 14, 22, 50], ration: 6, gest: 8, litter: 1, w0: 45, feed: 'hay', milk: 1, meatStage: 2, life: 60,
    breeds: { kuroge: { name: '黒毛和種', price: 180000, gr: .9, maxW: 700, milk: .25, milkId: 'rm_milk_wagyu', fat: 1.4, tender: 1.08 }, holstein: { name: 'ホルスタイン', price: 90000, gr: 1.1, maxW: 750, milk: 1, milkId: 'rm_milk_holstein', fat: .78, tender: .93 }, jersey: { name: 'ジャージー', price: 110000, gr: .95, maxW: 450, milk: .7, milkId: 'rm_milk_jersey', fat: .85, tender: .95 }, angus: { name: 'アンガス', price: 120000, gr: 1.05, maxW: 650, milk: .3, milkId: 'rm_milk_holstein', fat: 1.0, tender: 1 }, akaushi: { name: '褐毛和種（あか牛）', price: 140000, gr: 1, maxW: 650, milk: .3, milkId: 'rm_milk_wagyu', fat: 1.1, tender: 1.03 } } },
  pig: { name: '豚', em: '🐖', house: 'pigsty', stages: [0, 4, 10, 16, 40], ration: 2.5, gest: 5, litter: 3, w0: 1.5, feed: 'mix', meatStage: 2, life: 45,
    breeds: { landrace: { name: 'ランドレース', price: 25000, gr: 1.1, maxW: 115, fat: .95, tender: 1 }, duroc: { name: 'デュロック', price: 30000, gr: 1, maxW: 110, fat: 1.15, tender: 1.03 }, berkshire: { name: 'バークシャー（黒豚）', price: 38000, gr: .88, maxW: 105, fat: 1.2, tender: 1.06 }, yorkshire: { name: '大ヨークシャー', price: 26000, gr: 1.05, maxW: 120, fat: 1, tender: 1 } } },
  chicken: { name: '鶏', em: '🐓', house: 'henhouse', stages: [0, 3, 6, 9, 30], ration: .12, gest: 3, litter: 3, w0: .05, feed: 'mix', egg: 1, meatStage: 2, life: 35,
    breeds: { leghorn: { name: '白色レグホーン', price: 1200, gr: 1, maxW: 1.8, egg: .92, yolk: 1, fat: .8, tender: .9 }, boris: { name: 'ボリスブラウン', price: 1400, gr: 1, maxW: 2.2, egg: .85, yolk: 1.08, fat: .9, tender: .95 }, cochin: { name: '名古屋コーチン', price: 3500, gr: .85, maxW: 3, egg: .55, yolk: 1.25, fat: 1.05, tender: 1.08 }, hinai: { name: '比内地鶏', price: 4500, gr: .8, maxW: 3.2, egg: .35, yolk: 1.15, fat: 1.1, tender: 1.1 } } },
  duck: { name: 'アヒル・合鴨', em: '🦆', house: 'henhouse', stages: [0, 3, 7, 10, 30], ration: .18, gest: 4, litter: 3, w0: .06, feed: 'grain', meatStage: 2, life: 35,
    breeds: { aigamo: { name: '合鴨', price: 3000, gr: 1, maxW: 2.5, fat: 1.1, tender: 1 }, pekin: { name: 'ペキンダック', price: 4000, gr: 1.1, maxW: 3.5, fat: 1.3, tender: 1.02 } } },
  quail: { name: 'うずら', em: '🐦', house: 'henhouse', stages: [0, 2, 4, 5, 25], ration: .03, gest: 3, litter: 4, w0: .01, feed: 'layer', egg: 1, quail: 1, life: 25,
    breeds: { uzura: { name: '日本うずら', price: 400, gr: 1, maxW: .15, egg: .85, yolk: 1.1, fat: 1, tender: 1 } } },
  sheep: { name: '羊', em: '🐑', house: 'sheepfold', stages: [0, 5, 11, 16, 45], ration: 2, gest: 6, litter: 1, w0: 4, feed: 'grass', milk: 1, wool: 1, meatStage: 2, life: 50,
    breeds: { suffolk: { name: 'サフォーク', price: 60000, gr: 1.05, maxW: 100, milk: .3, milkId: 'rm_sheepmilk', fat: 1, tender: 1.05 }, corriedale: { name: 'コリデール', price: 55000, gr: .95, maxW: 80, milk: .5, milkId: 'rm_sheepmilk', fat: .9, tender: 1, wool: 1.4 } } },
  goat: { name: 'ヤギ', em: '🐐', house: 'sheepfold', stages: [0, 4, 10, 14, 40], ration: 1.5, gest: 6, litter: 2, w0: 3, feed: 'grass', milk: 1, meatStage: 2, life: 45,
    breeds: { saanen: { name: 'ザーネン', price: 50000, gr: .95, maxW: 70, milk: .8, milkId: 'rm_goatmilk', fat: .85, tender: .95 }, boer: { name: 'ボア', price: 55000, gr: 1.1, maxW: 90, milk: .2, milkId: 'rm_goatmilk', fat: 1.05, tender: 1.02 } } }
};
const STAGE_N = ['幼齢期', '育成期', '成熟期', '生産期', '高齢期'];
const RFAC = {
  cowshed: { name: '牛舎', price: 120000, cap: 2, up: 80000, for: ['cattle'] },
  pigsty: { name: '豚舎', price: 60000, cap: 4, up: 40000, for: ['pig'] },
  henhouse: { name: '家禽舎（鶏・アヒル・うずら）', price: 30000, cap: 10, up: 20000, for: ['chicken', 'duck', 'quail'] },
  sheepfold: { name: '羊・ヤギ舎', price: 70000, cap: 3, up: 45000, for: ['sheep', 'goat'] },
  pasture: { name: '放牧場', price: 50000, opt: 1, note: '放牧でストレス減・健康アップ。牧草を自給（牧草の餌代0）' },
  feedstore: { name: '飼料倉庫', price: 30000, opt: 1, note: '飼料の保管量 200kg → 1,000kg' },
  autowater: { name: '自動給水設備', price: 40000, opt: 1, note: '毎日の水やりが自動に' },
  autofeeder: { name: '自動給餌機', price: 80000, opt: 1, note: '在庫の飼料で毎日自動給餌' },
  milker: { name: '搾乳設備（ミルキングパーラー）', price: 90000, opt: 1, note: '搾乳を自動化・乳量+10%・衛生状態アップ' },
  eggbelt: { name: '集卵設備', price: 35000, opt: 1, note: '卵を自動で集めて冷蔵庫へ' },
  hygiene: { name: '衛生管理設備（洗浄・消毒）', price: 60000, opt: 1, note: '畜舎の汚れが溜まりにくく病気が減る' },
  vetroom: { name: '獣医往診契約', price: 20000, opt: 1, note: '治療費が半額・病気を早期発見' }
};

/* ---------- aquaculture master data ---------- */
const AQS = {
  eel: { name: 'うなぎ', em: '〰', type: 'fish', water: 'fresh', fac: ['pond', 'ras'], temp: [24, 30], days: 26, w0: 10, tw: 220, seed: 700, feed: 'eelpaste', need: 'eel', out: 'unagi_whole', unit: '尾', breed: 0, price: 2600, note: 'うなぎの赤ちゃん（シラスウナギ）から育てます。あたたかい水が好き。卵からは育てられないので、稚魚を買いましょう' },
  trout: { name: 'ニジマス', em: '🐟', type: 'fish', water: 'fresh', fac: ['pond', 'ras'], temp: [10, 18], days: 16, w0: 5, tw: 300, seed: 40, feed: 'fishpellet', need: 'fish', out: 'masu', unit: '尾', breed: 1, price: 420, note: '冷たい水を好む。育てやすい' },
  carp: { name: 'コイ', em: '🐟', type: 'fish', water: 'fresh', fac: ['pond'], temp: [15, 27], days: 22, w0: 10, tw: 800, seed: 50, feed: 'fishpellet', need: 'fish', out: 'koi', unit: '尾', breed: 1, price: 900, note: '丈夫で水質悪化に強い' },
  ayu: { name: '鮎', em: '🐟', type: 'fish', water: 'fresh', fac: ['pond', 'ras'], temp: [15, 23], days: 12, w0: 3, tw: 90, seed: 30, feed: 'fishpellet', need: 'fish', out: 'ayu', unit: '尾', breed: 1, price: 260, note: '清流の香り。酸素を多く必要とする', o2need: 1.2 },
  madai: { name: 'マダイ', em: '🐠', type: 'fish', water: 'sea', fac: ['cage', 'ras'], temp: [17, 26], days: 24, w0: 10, tw: 900, seed: 90, feed: 'fishpellet', need: 'fish', out: 'tai_whole', unit: '尾', breed: 1, price: 1900, note: 'オキアミで色と甘みが良くなる' },
  buri: { name: 'ブリ', em: '🐟', type: 'fish', water: 'sea', fac: ['cage'], temp: [17, 27], days: 28, w0: 30, tw: 4000, seed: 160, feed: 'fishpellet', need: 'fish', out: 'buri_whole', unit: '尾', breed: 0, price: 5200, note: 'モジャコ（稚魚）から育てる。生け簀専用' },
  hirame: { name: 'ヒラメ', em: '🐟', type: 'fish', water: 'sea', fac: ['ras'], temp: [15, 24], days: 22, w0: 5, tw: 1000, seed: 120, feed: 'fishpellet', need: 'fish', out: 'hirame_whole', unit: '尾', breed: 1, price: 3000, note: '陸上水槽で底に沈んで育つ' },
  salmon: { name: 'サーモン', em: '🐟', type: 'fish', water: 'sea', fac: ['cage', 'ras'], temp: [8, 16], days: 24, w0: 50, tw: 3000, seed: 220, feed: 'fishpellet', need: 'fish', out: 'salmon_whole', unit: '尾', breed: 0, price: 4200, note: '冷たい海水。夏は高水温に注意', o2need: 1.15 },
  shrimp: { name: 'エビ（クルマエビ）', em: '🦐', type: 'crust', water: 'sea', fac: ['shrimppond', 'ras'], temp: [23, 30], days: 13, w0: .1, tw: 22, seed: 4, feed: 'krill', need: 'crust', out: 'shrimp', unit: '尾', breed: 1, price: 70, note: '脱皮して成長。密度が高いと共食い', molt: 1 },
  crab: { name: 'カニ（ガザミ）', em: '🦀', type: 'crust', water: 'sea', fac: ['shrimppond', 'ras'], temp: [18, 27], days: 22, w0: 5, tw: 800, seed: 250, feed: 'krill', need: 'crust', out: 'crab_whole', unit: '杯', breed: 0, price: 3600, note: '隠れ場所が必要。密度に弱い', molt: 1, dens: .5 },
  oyster: { name: 'カキ', em: '🦪', type: 'shell', water: 'sea', fac: ['raft'], temp: [10, 24], days: 18, w0: 2, tw: 20, seed: 8, out: 'oyster', unit: '個', breed: 1, price: 110, note: '垂下式。プランクトンを食べるので給餌不要' },
  scallop: { name: 'ホタテ', em: '🐚', type: 'shell', water: 'sea', fac: ['raft'], temp: [5, 18], days: 20, w0: 5, tw: 250, seed: 20, out: 'scallop_shell', unit: '枚', per: 3, breed: 1, price: 110, note: '垂下式。冷たい海を好む' },
  asari: { name: 'アサリ', em: '🐚', type: 'shell', water: 'sea', fac: ['tidal'], temp: [12, 26], days: 14, w0: .5, tw: 9, seed: 1, out: 'asari', unit: 'g', breed: 1, price: 2, note: '干潟の底面で育つ' },
  awabi: { name: 'アワビ', em: '🐚', type: 'shell', water: 'sea', fac: ['ras'], temp: [14, 22], days: 30, w0: 5, tw: 80, seed: 300, feed: 'kelpfeed', need: 'awabi', out: 'awabi', unit: '個', breed: 1, price: 1800, note: '海藻を食べる。成長はとてもゆっくり' },
  wakame: { name: 'ワカメ', em: '🌿', type: 'weed', water: 'sea', fac: ['rope'], temp: [6, 18], days: 10, w0: 50, tw: 2000, seed: 500, out: 'wakame', unit: 'g', breed: 1, price: .6, note: 'ロート1本あたり。秋〜冬に植えると良く育つ', seasons: ['秋', '冬', '春'] },
  konbu: { name: '昆布', em: '🌿', type: 'weed', water: 'sea', fac: ['rope'], temp: [3, 14], days: 18, w0: 50, tw: 3000, seed: 700, out: 'konbu', unit: 'g', dry: .15, breed: 1, price: 1.5, note: '冷たい海。収穫後に天日干しで乾燥昆布に', seasons: ['冬', '春'] },
  nori: { name: '海苔', em: '🌿', type: 'weed', water: 'sea', fac: ['net'], temp: [6, 18], days: 9, w0: 5, tw: 300, seed: 400, out: 'nori', unit: '枚', perW: 1, breed: 1, price: 12, note: '網1枚あたり約300枚。冬の味覚', seasons: ['秋', '冬'] }
};
const AQF = {
  pond: { name: '淡水池', price: 60000, cap: 300, water: 'fresh', land: 1, note: 'コイ・ニジマス・鮎・うなぎ' },
  ras: { name: '陸上循環式水槽', price: 180000, cap: 250, water: 'any', land: 1, filter: 1, note: '淡水・海水どちらも可。水温・水質が安定（ろ過Lv1付き）' },
  cage: { name: '海面生け簀', price: 150000, cap: 300, water: 'sea', note: 'マダイ・ブリ・サーモン' },
  shrimppond: { name: 'エビ・カニ養殖池', price: 90000, cap: 3000, water: 'sea', land: 1, note: 'クルマエビ・ガザミ（隠れ場所の砂床つき）' },
  raft: { name: '垂下式いかだ', price: 70000, cap: 3000, water: 'sea', note: 'カキ・ホタテを吊るして育てる' },
  tidal: { name: '干潟区画（底面養殖）', price: 40000, cap: 30000, water: 'sea', note: 'アサリ' },
  rope: { name: '海藻ロープ棚', price: 30000, cap: 20, water: 'sea', note: 'ワカメ・昆布（ロープ本数）' },
  net: { name: '海苔網（支柱式）', price: 30000, cap: 20, water: 'sea', note: '海苔（網の枚数）' }
};
const AQ_UP = { heater: { name: '水温調整装置', price: 35000, note: '適温に近づける' }, filter: { name: 'ろ過装置', price: 30000, note: '水質悪化を防ぐ' }, aerator: { name: '酸素供給装置', price: 18000, note: '溶存酸素を保つ' }, autofeed: { name: '自動給餌機', price: 45000, note: '在庫の餌で毎日自動給餌' }, monitor: { name: '水質監視センサー', price: 25000, note: '異常を早期に通知・水換えの効果アップ' }, expand: { name: '容量拡張', price: 50000, note: '飼育可能数 +50%' } };
const AQ_EXTRA = { hatchery: { name: '種苗生産施設（ふ化場）', price: 250000, note: '魚介を自分のところで卵から増やせます（うなぎ・ブリ・サーモン・ガザミはできません）' } };

/* ---------- state ---------- */
function ranchState() { if (!S.ranch) S.ranch = { fac: {}, animals: [], feed: {}, log: [], day: 0, pend: { milk: {}, egg: {} } }; return S.ranch; }
function aquaState() { if (!S.aqua) S.aqua = { facs: [], feed: {}, extra: {}, seedStock: {}, log: [], hist: [] }; return S.aqua; }
function prodState() { if (!S.prod) S.prod = { hist: [] }; return S.prod; }
function prodLog(o) { const P = prodState(); P.hist.unshift(Object.assign({ day: S.day }, o)); P.hist.length = Math.min(P.hist.length, 120); }
function feedCap() { return ranchState().fac.feedstore ? 1000 : 200; }
function feedStockTotal(store) { return Object.entries(store).reduce((a, [k, b]) => a + (k === 'grass' ? 0 : b), 0); }
function houseCap(h) { const F = ranchState().fac[h]; if (!F) return 0; return RFAC[h].cap * (1 + (F.lv - 1) * .5) | 0; }
function houseCount(h) { return ranchState().animals.filter(a => RSP[a.sp].house === h).length; }
function stageOf(a) { const st = RSP[a.sp].stages; let s = 0; for (let i = 0; i < st.length; i++) if (a.age >= st[i] * (a.sp === 'cattle' || a.sp === 'pig' ? 1 : 1)) s = i; return s; }
function animalName(a) { return a.nick || `${RSP[a.sp].breeds[a.breed].name}#${String(a.id).slice(-3)}`; }
function wFmt(kg) { return kg >= 10 ? `${Math.round(kg)}kg` : kg >= 1 ? `${r1(kg)}kg` : `${Math.round(kg * 1000)}g`; }

/* ---------- ranch daily simulation ---------- */
function ranchDay() {
  const R = ranchState(); if (!R.animals.length) return [];
  const notes = []; const rain = S.weather === '雨';
  const staff = S.staff.filter(s => s.assign === 'ranch' && s.fatigue < 90);
  const skill = staff.length ? Math.max(...staff.map(s => s.husb || 4)) : 0;
  // staff routine work
  if (staff.length) { for (const a of R.animals) { if (Math.random() < .55 + skill * .045) { if (a.fedDay !== S.day) feedAnimal(a, true); if (a.waterDay !== S.day) a.waterDay = S.day; } } for (const h in R.fac) if (RFAC[h].cap && Math.random() < .5 + skill * .05) R.fac[h].clean = S.day; for (const s of staff) { s.fatigue += 18; s.husb = Math.min(10, (s.husb || 4) + .08); } }
  if (R.fac.autofeeder) for (const a of R.animals) if (a.fedDay !== S.day) feedAnimal(a, true);
  for (const h in R.fac) { const F = R.fac[h]; if (!RFAC[h].cap) continue; if (F.clean === S.day || R.fac.hygiene) F.dirt = Math.max(0, (F.dirt || 0) - (R.fac.hygiene ? 25 : 40)); else F.dirt = Math.min(100, (F.dirt || 0) + 12 + houseCount(h) / Math.max(1, houseCap(h)) * 8); }
  const born = [];
  for (const a of R.animals.slice()) {
    const T = RSP[a.sp], B = T.breeds[a.breed], F = R.fac[T.house] || { dirt: 50 };
    let fed = a.fedDay === S.day;
    const water = a.waterDay === S.day || !!R.fac.autowater || rain && a.grazeDay === S.day;
    const graze = a.grazeDay === S.day && R.fac.pasture && !rain && ['cattle', 'sheep', 'goat', 'pig', 'chicken', 'duck'].includes(a.sp);
    const dens = houseCount(T.house) / Math.max(1, houseCap(T.house));
    const grassFed = !fed && graze && ['cattle', 'sheep', 'goat'].includes(a.sp); if (grassFed) fed = true;
    const nut = fed ? feedMatch(grassFed ? 'grass' : (a.lastFeed || T.feed), RF_NEED[a.sp]) : .25;
    a.stress = clamp((a.stress || 10) * .8 + 2 + (dens > 1 ? 15 : dens > .85 ? 4 : 0) + (fed ? 0 : 10) + (water ? 0 : 12) + (F.dirt > 60 ? 8 : 0) - (graze ? 14 : 0) + (S.weather === '晴れ' && season() === '夏' && !graze ? 3 : 0), 0, 100);
    let dh = (fed ? 1.5 : -4) + (water ? 1 : -5) + (F.dirt > 60 ? -4 : 1) + (a.stress > 55 ? -4 : 0) + (graze ? 2 : 0) + (nut > .95 ? 1 : nut < .7 ? -2 : 0);
    if (a.sick) dh -= 3;
    a.health = clamp(a.health + dh, a.sick ? 0 : 15, 100);
    if (!a.sick && Math.random() < (a.health < 40 ? .06 : a.health < 60 ? .02 : .004) * (F.dirt > 60 ? 2 : 1) * (dens > 1 ? 1.6 : 1) * (R.fac.vetroom ? .6 : 1)) { a.sick = { name: ['下痢', '風邪（呼吸器）', '皮膚炎', '食欲不振'][(Math.random() * 4) | 0], day: S.day }; notes.push(`${T.em}${animalName(a)}が病気（${a.sick.name}）`); }
    if (a.health <= 0) { R.animals.splice(R.animals.indexOf(a), 1); notes.push(`${T.em}${animalName(a)}が死んでしまった…`); prodLog({ kind: 'death', name: animalName(a), info: '健康0' }); continue; }
    a.age++;
    // growth = base × nutrition × health × environment × individual
    const st = stageOf(a); const k = 4.2 / (T.stages[3] || 20);
    const env = clamp(1 - a.stress / 220 - (F.dirt > 60 ? .08 : 0) - (dens > 1 ? (dens - 1) * .5 : 0), .4, 1.05);
    const g = k * (B.maxW - a.w) * nut * lerp(.35, 1.05, a.health / 100) * env * B.gr * a.gm * (st >= 4 ? .2 : 1);
    a.w = Math.max(a.w, a.w + g);
    a.fatAcc = (a.fatAcc || 0) + (fed ? FEEDS[a.lastFeed || T.feed].n[2] : 0); a.days = (a.days || 0) + 1;
    a.cost = (a.cost || 0) + (fed ? FEEDS[a.lastFeed || T.feed].price * T.ration : 0);
    // production
    const prodF = (st === 3 ? 1 : st === 4 ? .55 : 0) * lerp(.3, 1.05, a.health / 100) * nut * env;
    if (T.milk && a.sex === '♀' && B.milk && st >= 3) { const ml = Math.round(B.milk * (a.sp === 'cattle' ? 2200 : 700) * prodF * (R.fac.milker ? 1.1 : 1) * a.pm); a.milkPend = Math.min((a.milkPend || 0) + ml, ml * 3); }
    if (T.egg && a.sex === '♀' && st >= 2 && Math.random() < B.egg * prodF * (a.lastFeed === 'layer' ? 1.12 : 1) * a.pm) a.eggPend = Math.min((a.eggPend || 0) + 1, 6);
    if (T.wool && st >= 2) a.wool = Math.min(10, (a.wool || 0) + .5 * (B.wool || 1));
    // pregnancy
    if (a.preg && a.preg.due <= S.day) {
      const n = Math.max(1, Math.round(T.litter * (.6 + Math.random() * .7)));
      const room = houseCap(T.house) - houseCount(T.house) - born.filter(b => RSP[b.sp].house === T.house).length;
      for (let i = 0; i < Math.min(n, Math.max(0, room)); i++) born.push(makeAnimal(a.sp, a.preg.breed || a.breed, { age: 0, w: T.w0, gm: clamp((a.gm + (a.preg.gm || 1)) / 2 * (1 + (Math.random() - .5) * .12), .8, 1.25), parents: [a.id, a.preg.sire], gen: (a.gen || 0) + 1 }));
      notes.push(`${T.em}${animalName(a)}に子が${Math.min(n, Math.max(0, room))}頭（羽）生まれた${room < n ? '（舎が満員で一部は里親へ）' : ''}`); a.preg = null;
    }
    a.hist.push([S.day, r1(a.w), Math.round(a.health), (a.lastFeed || '-').slice(0, 4), fed ? 1 : 0, graze ? 1 : 0]); if (a.hist.length > 40) a.hist.shift();
    if (st === 4 && Math.random() < .03 && a.age > T.life) { notes.push(`${T.em}${animalName(a)}が老衰で亡くなった`); R.animals.splice(R.animals.indexOf(a), 1); }
  }
  R.animals.push(...born);
  // automatic collection
  if (R.fac.milker || staff.length) collectMilk(true);
  if (R.fac.eggbelt || staff.length) collectEggs(true);
  if (R.fac.pasture) R.feed.grass = Math.min(120, (R.feed.grass || 0) + 20);
  return notes;
}
function makeAnimal(sp, breed, o = {}) {
  const T = RSP[sp];
  return Object.assign({ id: nid(), sp, breed, sex: Math.random() < .5 ? '♀' : '♂', age: T.stages[1], w: T.w0 * 4, health: 85, stress: 15, gm: clamp(1 + (Math.random() - .5) * .2, .85, 1.15), pm: clamp(1 + (Math.random() - .5) * .25, .8, 1.2), mq: clamp(1 + (Math.random() - .5) * .2, .85, 1.15), lastFeed: T.feed, hist: [], cost: 0, born: S.day, gen: 0 }, o);
}
function feedAnimal(a, auto) {
  const R = ranchState(); const T = RSP[a.sp]; const f = a.lastFeed || T.feed;
  const need = T.ration; if (f === 'grass' && R.fac.pasture && a.grazeDay === S.day) { a.fedDay = S.day; return true; }
  if ((R.feed[f] || 0) < need) { if (!auto) toast(`${FEEDS[f].name}の在庫が足りません（飼料を買う）`); return false; }
  R.feed[f] -= need; a.fedDay = S.day; return true;
}
function collectMilk(auto) {
  const R = ranchState(); let tot = {}, cnt = 0;
  for (const a of R.animals) if (a.milkPend > 0) {
    const B = RSP[a.sp].breeds[a.breed]; const id = B.milkId; const q = clamp(Math.round(1 + a.health / 28 + (a.stress < 30 ? .5 : 0) + (R.fac.milker ? .3 : 0)), 1, 5);
    const fatPct = r1(ING[id].milkFat * (1 + ((a.lastFeed && FEEDS[a.lastFeed].n[2]) - .3) * .2) * a.mq);
    PTX.nextInd = { no: `M-${a.id}`, breed: B.name, grade: `乳脂肪${fatPct}%`, origin: '自家牧場', fatMul: fatPct / ING[id].milkFat, tenderMul: 1, sex: '♀', day: S.day, farm: 1, feed: FEEDS[a.lastFeed || 'hay'].name };
    invAdd(id, Math.round(a.milkPend), q, 100, 'fridge'); PTX.nextInd = null;
    tot[id] = (tot[id] || 0) + a.milkPend; cnt++; a.milkPend = 0;
  }
  if (!cnt) { if (!auto) toast('搾乳できる乳がありません'); return; }
  for (const [id, ml] of Object.entries(tot)) prodLog({ kind: 'milk', name: ING[id].name, qty: `${Math.round(ml)}ml` });
  if (!auto) { S.min += 15 + cnt * 5; addSpec('ranch', 3 + cnt); toast(`搾乳：${Object.entries(tot).map(([id, ml]) => `${ING[id].name} ${Math.round(ml)}ml`).join('、')}`, 3800); }
}
function collectEggs(auto) {
  const R = ranchState(); let n = 0, nq = 0;
  for (const a of R.animals) if (a.eggPend > 0) {
    const T = RSP[a.sp], B = T.breeds[a.breed]; const q = clamp(Math.round(1 + a.health / 30 + (a.lastFeed === 'layer' ? .6 : 0) + (B.yolk > 1.1 ? .6 : 0)), 1, 5);
    PTX.nextInd = { no: `E-${a.id}-${S.day}`, breed: B.name, grade: `卵黄${Math.round(B.yolk * 100)}`, origin: '自家牧場', fatMul: B.yolk, tenderMul: 1, yolk: B.yolk * (a.lastFeed === 'layer' ? 1.05 : 1), sex: '♀', day: S.day, farm: 1, feed: FEEDS[a.lastFeed || 'mix'].name };
    invAdd(T.quail ? 'uzura_egg' : 'egg', a.eggPend, q, 100, 'fridge'); PTX.nextInd = null;
    if (T.quail) nq += a.eggPend; else n += a.eggPend; a.eggPend = 0;
  }
  if (!n && !nq) { if (!auto) toast('集める卵がありません'); return; }
  prodLog({ kind: 'egg', name: '卵', qty: `${n}個${nq ? `・うずら${nq}個` : ''}` });
  if (!auto) { S.min += 10; addSpec('ranch', 2); toast(`集卵：卵 ${n}個${nq ? `・うずらの卵 ${nq}個` : ''}`); }
}
// egg yolk richness carries into dishes
const _makePiecesRA = makePieces;
makePieces = function (id, g, q, fresh) { const out = _makePiecesRA(id, g, q, fresh); const ind = PTX.pendingInd; if (ind && ind.yolk && (id === 'egg' || id === 'uzura_egg')) for (const p of out) { p.ind = ind; p.ext[6] += (ING[id].taste[6] || 0) * p.w * (ind.yolk - 1) * 1.2; p.ext[4] += (ING[id].taste[4] || 0) * p.w * (ind.yolk - 1) * .6; } return out; };
const _takeIngRA = takeIng;
takeIng = function (id, amt) { const I = ING[id]; if (I && !I.anat && !I.part && !I.mixComp) { const lot = S.inv.filter(l => l.id === id && !l.dish).sort((a, b) => a.fresh - b.fresh)[0]; if (lot && lot.ind && lot.ind.yolk) { PTX.pendingInd = lot.ind; try { return _takeIngRA(id, amt); } finally { PTX.pendingInd = null; } } } return _takeIngRA(id, amt); };

function slaughter(a) {
  const R = ranchState(); const T = RSP[a.sp], B = T.breeds[a.breed];
  const fatAvg = (a.fatAcc || 0) / Math.max(1, a.days || 1);
  const fatMul = clamp(B.fat * (.75 + fatAvg * .6) * (a.w / B.maxW > .8 ? 1.05 : .9), .6, 1.6);
  const tenderMul = clamp(B.tender * (1 - (a.stress || 10) / 300) * (stageOf(a) >= 4 ? .88 : 1) * lerp(.9, 1.04, a.health / 100), .75, 1.15);
  const bms = clamp(Math.round(fatMul * 6 - 3), 1, 12);
  const grade = a.sp === 'cattle' ? (fatMul > 1.35 ? 'A5' : fatMul > 1.2 ? 'A4' : fatMul > 1.02 ? 'A3' : fatMul > .9 ? 'B2' : 'C2') + ` BMS${bms}` : a.sp === 'pig' ? (fatMul > 1.1 ? '極上' : fatMul > .95 ? '上' : '中') : '—';
  const q = clamp(Math.round(1 + a.health / 30 + (fatMul > 1.2 ? 1 : 0) + ((a.stress || 0) < 25 ? .5 : 0)), 1, 5);
  const ind = { no: `R${String(a.id).padStart(4, '0')}`, breed: B.name, grade, origin: '自家牧場', fatMul: r1(fatMul * 100) / 100, tenderMul: Math.round(tenderMul * 100) / 100, sex: a.sex, day: S.day, farm: 1, days: a.age, feed: FEEDS[a.lastFeed || T.feed].name, cost: Math.round((a.cost || 0) + (a.buyCost || 0)) };
  const out = []; const add = (id, amt) => { if (!ING[id]) return; PTX.nextInd = ind; invAdd(id, amt, q, 100, 'fridge'); PTX.nextInd = null; out.push(`${ING[id].name}${ING[id].unit === 'g' ? ' ' + Math.round(amt) + 'g' : ' ×' + amt}`); };
  let sale = 0; const kgPrice = { cattle: 950 * fatMul, pig: 420 * fatMul, sheep: 1100, goat: 900 };
  if (a.sp === 'cattle') { for (const k of ['beef_loin', 'beef_chuck', 'beef_round', 'beef_plate']) add(k, 1); add('b_tongue', 900); add('b_tail', 1200); add('b_liver', 600); add('b_harami', 700); add('gara_beef', 3000); sale = Math.max(0, a.w * .6 - 16) * kgPrice.cattle; }
  else if (a.sp === 'pig') { add('pork_half', 1); add('p_liver', 400); add('p_heart', 200); add('gara_pork', 1500); sale = Math.max(0, a.w * .65 - 7) * kgPrice.pig; }
  else if (a.sp === 'chicken') { add('chicken_full', 1); }
  else if (a.sp === 'duck') { add('g_duck', Math.round(a.w * 1000 * .35)); add('gara_chicken', Math.round(a.w * 1000 * .2)); }
  else if (a.sp === 'sheep') { add('g_lamb', 2500); sale = Math.max(0, a.w * .5 - 2.5) * kgPrice.sheep; }
  else if (a.sp === 'goat') { add('g_goat', 2000); sale = Math.max(0, a.w * .5 - 2) * kgPrice.goat; }
  else if (a.sp === 'quail') { out.push('（うずらは採卵用）'); }
  sale = Math.round(sale); const fee = { cattle: 15000, pig: 4000, sheep: 4000, goat: 4000 }[a.sp] || 300;
  S.money += sale - fee; R.animals.splice(R.animals.indexOf(a), 1);
  prodLog({ kind: 'meat', name: `${B.name}（${animalName(a)}）`, qty: `${wFmt(a.w)}`, q, cost: ind.cost, feed: ind.feed, info: `${grade}・脂${ind.fatMul}・柔${ind.tenderMul}・飼育${a.age}日` });
  addSpec('ranch', 15);
  return { out, sale, fee, ind, q };
}

/* ---------- aquaculture daily simulation ---------- */
const SEA_T = { 春: 15, 夏: 25, 秋: 20, 冬: 11 }, POND_T = { 春: 16, 夏: 27, 秋: 18, 冬: 7 };
function aqTempF(sp, T) { const r = AQS[sp].temp; const opt = (r[0] + r[1]) / 2, wid = (r[1] - r[0]) / 1.6 + 2; return Math.exp(-Math.pow((T - opt) / wid, 2)); }
function aqCap(f) { return Math.round(AQF[f.type].cap * (1 + (f.up.expand || 0) * .5)); }
function harvestable(l) { const sd = .2; const z = Math.log(Math.max(1e-6, l.w) / AQS[l.sp].tw) / sd; const ph = .5 * (1 + erf(z / Math.SQRT2)); return Math.floor(l.count * ph); }
function erf(x) { const t = 1 / (1 + .3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
function aqStage(l) { const T = AQS[l.sp]; const f = l.w / T.tw; if (T.type === 'weed') return f < .15 ? '種付け' : f < .5 ? '幼葉' : f < .9 ? '生長期' : '収穫期'; if (T.type === 'shell') return f < .2 ? '稚貝' : f < .6 ? '成長期' : f < .95 ? '成貝' : '出荷可能'; if (T.type === 'crust') return f < .1 ? '稚エビ・稚ガニ' : f < .5 ? '脱皮成長期' : f < .95 ? '成体' : '出荷可能'; return f < .05 ? '稚魚' : f < .25 ? '幼魚' : f < .7 ? '成長期' : f < .95 ? '成魚' : '出荷可能'; }
function aquaDay() {
  const A = aquaState(); if (!A.facs.length) return [];
  const notes = []; const sea = season();
  const staff = S.staff.filter(s => s.assign === 'aqua' && s.fatigue < 90); const skill = staff.length ? Math.max(...staff.map(s => s.husb || 4)) : 0;
  for (const s of staff) { s.fatigue += 18; s.husb = Math.min(10, (s.husb || 4) + .08); }
  for (const f of A.facs) {
    const l = f.lot; const base = (AQF[f.type].water === 'fresh' || (AQF[f.type].land && f.type !== 'shrimppond')) ? POND_T[sea] : SEA_T[sea];
    let T = base + (Math.random() - .5) * 2.5;
    if (l && f.up.heater) { const r = AQS[l.sp].temp; const opt = (r[0] + r[1]) / 2; T = T + (opt - T) * (.55 + f.up.heater * .2); }
    if (f.type === 'ras') T = f.T != null ? f.T + (T - f.T) * .35 : T;
    f.T = r1(T);
    if (!l) { f.wq = Math.min(100, (f.wq || 90) + 5); f.o2 = 95; continue; }
    const S0 = AQS[l.sp];
    // 1. feeding
    let fed = l.fedDay === S.day; const feedOK = S0.feed;
    if (feedOK && !fed && (f.up.autofeed || (staff.length && Math.random() < .6 + skill * .04))) fed = aqFeed(f, true);
    // 2. water quality / oxygen
    const biomass = l.count * l.w, capBio = aqCap(f) * S0.tw; const load = biomass / capBio;
    if (staff.length && Math.random() < .4 + skill * .05 && f.wq < 70) { f.wq += 15; }
    f.wq = clamp((f.wq || 90) - load * (S0.type === 'fish' || S0.type === 'crust' ? 9 : 3) - (fed ? (l.lastFeed === 'fishfat' ? 4 : 2) : 0) + (f.up.filter || 0) * 5 + (AQF[f.type].filter || 0) * 4 + (['cage', 'raft', 'tidal', 'rope', 'net'].includes(f.type) ? 6 : 0) - (f.T > 26 ? 2 : 0), 5, 100);
    f.o2 = clamp(100 - load * 35 - Math.max(0, f.T - 20) * 2.2 + (f.up.aerator || 0) * 22 + (['cage', 'raft', 'rope', 'net', 'tidal'].includes(f.type) ? 10 : 0), 15, 100);
    // 3. health
    const tf = aqTempF(l.sp, f.T); const dens = l.count / aqCap(f) / (S0.dens || 1);
    const o2need = S0.o2need || 1; const o2F = clamp(f.o2 / (75 * o2need), .3, 1); const wqF = clamp(f.wq / 75, .3, 1);
    let dh = (tf > .7 ? 1 : tf > .4 ? -1 : -5) + (wqF < .7 ? -6 : 1) + (o2F < .7 ? -7 : 0) + (dens > 1 ? -5 * (dens - 1) * 3 : 0) + (feedOK ? (fed ? 1 : -3) : 0);
    l.health = clamp(l.health + dh, 0, 100);
    if (l.health < 50) { const die = Math.max(l.health < 20 ? 1 : 0, Math.round(l.count * (50 - l.health) / 50 * .08)); if (die > 0) { l.count -= die; l.dead = (l.dead || 0) + die; notes.push(`${AQF[f.type].name}の${S0.name}が${die}${S0.unit === 'g' ? '個体' : S0.unit}死亡（健康${Math.round(l.health)}）`); } }
    if (S0.molt && dens > .8 && Math.random() < .3) { const d = Math.round(l.count * .02); l.count -= d; l.dead = (l.dead || 0) + d; }
    // 4-5. growth (simulation type) = base × feed × temp × quality × oxygen × health × density × individual
    const Wmax = S0.tw / .87; const k = -Math.log((Wmax - S0.tw) / (Wmax - S0.w0)) / S0.days;
    let foodF = 1;
    if (S0.type === 'fish' || S0.type === 'crust' || l.sp === 'awabi') foodF = fed ? feedMatch(l.lastFeed || S0.feed, RF_NEED[S0.need]) : .15;
    else if (S0.type === 'shell') foodF = { 春: 1.1, 夏: .95, 秋: 1.05, 冬: .75 }[sea] * clamp(1.15 - dens * .3, .5, 1);
    else foodF = (S0.seasons || []).includes(sea) ? 1.1 : .35;
    const densF = dens > 1 ? 1 / Math.pow(dens, 1.4) : 1;
    const gk = k * foodF * tf * lerp(.5, 1, wqF) * o2F * lerp(.35, 1.05, l.health / 100) * densF * l.gm;
    l.w = Math.max(l.w, Wmax - (Wmax - l.w) * Math.exp(-gk));
    l.age++;
    l.qAcc = (l.qAcc || 0) + (l.health / 100 * .45 + wqF * .2 + tf * .15 + (feedOK ? (fed ? feedMatch(l.lastFeed || S0.feed, RF_NEED[S0.need]) : .3) : foodF) * .2);
    l.fatAcc = (l.fatAcc || 0) + (fed && FEEDS[l.lastFeed] ? FEEDS[l.lastFeed].n[2] : .3);
    l.cost += (fed && S0.feed ? FEEDS[l.lastFeed || S0.feed].price * aqRation(l) : 0) + 60 + Object.values(f.up).reduce((a, b) => a + b, 0) * 30;
    // 6. harvest check & 7. history
    const hv = harvestable(l); if (hv > 0 && !l.notifiedDay) { l.notifiedDay = S.day; notes.push(`${S0.em}${S0.name}が出荷可能（${hv}${S0.unit === 'g' ? '個体' : S0.unit}）`); }
    l.hist.push([S.day, r1(l.w), Math.round(l.health), Math.round(f.T), Math.round(f.wq), Math.round(f.o2), fed ? 1 : 0, l.count]); if (l.hist.length > 40) l.hist.shift();
    if (l.count <= 0) { notes.push(`${AQF[f.type].name}の${S0.name}が全滅した`); prodLog({ kind: 'aqua', name: S0.name, qty: '全滅', cost: Math.round(l.cost) }); f.lot = null; }
  }
  return notes;
}
function aqRation(l) { return Math.max(.05, l.count * l.w * .02 / 1000); } // kg/day ≈ 2% body weight
function aqFeed(f, auto) {
  const A = aquaState(); const l = f.lot; if (!l) return false; const S0 = AQS[l.sp]; if (!S0.feed) { if (!auto) toast(`${S0.name}は給餌不要（${S0.type === 'weed' ? '光と栄養塩' : 'プランクトン'}で育つ）`); return false; }
  const fid = l.lastFeed || S0.feed; const need = aqRation(l);
  if ((A.feed[fid] || 0) < need) { if (!auto) toast(`${FEEDS[fid].name}が足りません（必要 ${r1(need)}kg）`); return false; }
  A.feed[fid] -= need; l.fedDay = S.day; if (!auto) { S.min += 5; addSpec('aqua', 1); } return true;
}
function aqLevel() { const A = aquaState(); const n = A.facs.length + Object.keys(A.extra).length; const up = A.facs.reduce((a, f) => a + Object.values(f.up).reduce((x, y) => x + y, 0), 0); const sc = n + up * .35; return sc >= 9 ? 4 : sc >= 5 ? 3 : sc >= 2.5 ? 2 : 1; }
function aqHarvest(f, n, mode) {
  const l = f.lot; const S0 = AQS[l.sp]; n = Math.min(n, harvestable(l)); if (n <= 0) return null;
  const avgQ = (l.qAcc || 0) / Math.max(1, l.age - l.age0); const q = clamp(Math.round(avgQ * 5.4 - .3), 1, 5);
  const fatAvg = (l.fatAcc || 0) / Math.max(1, l.age - l.age0); const fatMul = r1(clamp(.75 + fatAvg * .55 + (l.w / S0.tw - 1) * .2, .6, 1.5) * 100) / 100;
  const hw = Math.max(S0.tw, l.w * 1.04); // harvested ones are the bigger part of the distribution
  const unitCost = Math.round(l.cost / Math.max(1, l.count + (l.sold || 0)));
  const ind = { no: l.no, breed: `養殖${S0.name}`, grade: `飼育${l.age - l.age0}日`, origin: '自家養殖場', fatMul, tenderMul: clamp(.95 + (l.health - 70) / 400, .85, 1.05), sex: '—', day: S.day, farm: 1, days: l.age - l.age0, feed: FEEDS[l.lastFeed] ? FEEDS[l.lastFeed].name : '自然餌', cost: unitCost, wMul: hw / S0.tw };
  let res = '', amt = 0;
  if (mode === 'sell') { const v = Math.round(n * (S0.price || 50) * (S0.unit === 'g' || S0.perW ? hw : hw / S0.tw) * lerp(.7, 1.25, (q - 1) / 4)); S.money += v; res = `市場に出荷：${n}${S0.unit === 'g' ? '個体' : S0.unit} → ${yen(v)}`; }
  else {
    const out = S0.out; PTX.nextInd = ind;
    if (S0.unit === 'g') { amt = Math.round(n * hw * (S0.dry || 1)); invAdd(out, amt, q, 100, 'fridge'); res = `${ING[out].name} ${amt}g`; }
    else if (out === 'nori') { amt = Math.round(n * hw); invAdd('nori', amt, q, 100, 'room'); res = `海苔 ${amt}枚`; }
    else if (out === 'scallop_shell') { amt = Math.max(1, Math.round(n / 3)); invAdd(out, amt, q, 100, 'fridge'); res = `${ING[out].name} ×${amt}（${n}枚）`; }
    else { amt = n; invAdd(out, n, q, 100, 'fridge'); res = `${ING[out].name} ×${n}`; }
    PTX.nextInd = null; S.seen[out] = 1;
  }
  l.count -= n; l.sold = (l.sold || 0) + n;
  prodLog({ kind: 'aqua', name: S0.name, qty: `${n}${S0.unit === 'g' ? '個体' : S0.unit}`, q, cost: unitCost, feed: ind.feed, info: `平均${wFmt(hw / 1000)}・脂${fatMul}・飼育${ind.days}日・健康${Math.round(l.health)}`, lot: l.no });
  addSpec('aqua', 6 + Math.min(20, Math.round(n / 10))); S.min += 20;
  if (l.count <= 0) f.lot = null;
  return res;
}

/* ---------- hooks: day end, hub, render, migrate, staff ---------- */
const _farmDayRA = farmDay;
farmDay = function () {
  _farmDayRA();
  const n1 = ranchDay(), n2 = aquaDay(); const n = [...n1, ...n2];
  S.prodNotes = n.slice(0, 8);
  // staff assigned to ranch/aqua earn a little expertise and cost nothing extra (salary already paid)
};
const _hubNotesRA = hubNotes;
hubNotes = function () {
  const n = _hubNotesRA();
  if (S.prodNotes && S.prodNotes.length) n.unshift(`<b style="color:#f2c063">牧場・養殖場：</b>${S.prodNotes.map(esc).join('／')}`);
  const R = ranchState(); const hungry = R.animals.filter(a => a.fedDay !== S.day).length; const sick = R.animals.filter(a => a.sick).length;
  if (R.animals.length && (hungry || sick)) n.push(`牧場：${hungry ? `餌待ち${hungry}頭` : ''}${sick ? `${hungry ? '・' : ''}<span style="color:var(--hot)">病気${sick}頭</span>` : ''}`);
  return n;
};
const _renderHubRA = renderHub;
renderHub = function (el) {
  _renderHubRA(el);
  const nav = document.querySelector('#hub .h-cards'); if (!nav) return;
  const R = ranchState(), A = aquaState();
  const ready = A.facs.reduce((a, f) => a + (f.lot ? harvestable(f.lot) : 0), 0);
  const cards = [['ranch', '牧場', R.animals.length ? `${R.animals.length}頭羽を飼育中` : '牛・豚・鶏・羊・ヤギを育てる', '🐄', 'pt_b_sirloin'], ['aqua', '養殖場', A.facs.length ? `Lv${aqLevel()}・設備${A.facs.length}${ready ? `・出荷可${ready}` : ''}` : '魚・エビ・貝・海藻を育てる', '🐟', 'pt_f_tai']];
  for (const [id, n, d, em, spr] of cards) {
    const u = sprURL(spr);
    nav.insertAdjacentHTML('beforeend', `<button class="h-card" data-go="${id}"><span class="h-ico svg" style="display:grid;place-items:center;font-size:26px">${em}</span><span class="h-txt"><b>${n}</b><small>${esc(d)}</small></span>${u ? `<img class="h-spr" src="${u}" alt="">` : ''}</button>`);
    nav.lastElementChild.onclick = () => go(id);
  }
};
const _renderRA = render;
render = function () {
  if (typeof SCREEN_NAME !== 'undefined') Object.assign(SCREEN_NAME, { ranch: '牧場', aqua: '養殖場' });
  if (UI.screen === 'ranch' || UI.screen === 'aqua') { renderTop(); cv = null; $('#main').innerHTML = `<div class="scroll"><div class="wrap" id="scr"></div></div>`; (UI.screen === 'ranch' ? renderRanch : renderAqua)($('#scr')); return; }
  return _renderRA();
};
const _migrateRA = migrate;
migrate = function (s) { const r = _migrateRA(s); return r; };
const _staffExtrasRA = staffExtras;
staffExtras = function (s) {
  s.husb = s.husb || Math.round(2 + Math.random() * 5);
  return _staffExtrasRA(s) + `<div class="row" style="margin-top:6px;align-items:center"><span class="muted" style="font-size:12px">担当：</span>${[['', 'キッチン'], ['ranch', '牧場'], ['aqua', '養殖場']].map(([k, n]) => `<button class="btn sm ${(s.assign || '') === k ? 'on' : ''}" data-asg="${s.id}:${k}">${n}</button>`).join('')}<span class="muted" style="font-size:12px">飼育技術 ${r1(s.husb)}</span></div>`;
};
const _bindStaffExtrasRA = bindStaffExtras;
bindStaffExtras = function (el) { _bindStaffExtrasRA(el); el.querySelectorAll('[data-asg]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.asg.split(':'); const s = S.staff.find(x => x.id === +id); s.assign = k || null; toast(`${s.name}を${k === 'ranch' ? '牧場' : k === 'aqua' ? '養殖場' : 'キッチン'}担当にした`); render(); }); };

/* ---------- shared UI helpers ---------- */
const bar = (v, mx, col) => `<span class="rbar"><i style="width:${clamp(v / mx, 0, 1) * 100}%;background:${col}"></i></span>`;
const hCol = h => h > 70 ? '#7cc47c' : h > 45 ? '#e8b04a' : '#e2584a';
function staffPanel(kind) {
  const L = S.staff.filter(s => s.assign === kind);
  return `<div class="section"><h3>スタッフ</h3><p class="muted" style="margin:0;font-size:12px">${kind === 'ranch' ? '餌やり・給水・清掃・搾乳・集卵・健康確認' : '給餌・水質確認・水換え・設備点検・健康管理'}を一日の終わりに自動で行います（スタッフ画面で担当を設定）。</p><div class="list">${L.map(s => `<div class="item"><div class="grow"><div class="t">${esc(s.name)}</div><div class="s">飼育技術 ${r1(s.husb || 4)}・疲労 ${Math.round(s.fatigue)}</div></div></div>`).join('') || '<div class="muted">担当スタッフなし</div>'}</div><button class="btn sm" data-go2="staff">スタッフ画面へ</button></div>`;
}
function prodHistHTML(kinds) {
  const H = prodState().hist.filter(h => kinds.includes(h.kind)).slice(0, 15);
  return `<div class="section"><h3>生産記録</h3>${H.length ? `<div class="tw"><table class="t"><thead><tr style="white-space:nowrap"><th>日</th><th>生産物</th><th>数量</th><th>品質</th><th>原価/単位</th><th>餌・条件</th></tr></thead><tbody>${H.map(h => `<tr><td>${h.day}</td><td>${esc(h.name)}</td><td class="num">${esc(h.qty || '')}</td><td class="stars">${h.q ? '★'.repeat(h.q) : ''}</td><td class="num">${h.cost != null ? yen(h.cost) : '—'}</td><td style="font-size:11px">${esc([h.feed, h.info].filter(Boolean).join('・'))}</td></tr>`).join('')}</tbody></table></div><p class="muted" style="font-size:12px;margin:4px 0 0">エサや育て方を変えたグループどうしを比べて、料理の結果（研究ノートの「料理×部位」）と見くらべてみよう。</p>` : '<div class="muted">まだ記録がありません</div>'}</div>`;
}
function buyFeedModal(kind) {
  const store = kind === 'ranch' ? ranchState().feed : aquaState().feed; const cap = kind === 'ranch' ? feedCap() : 600;
  const list = Object.entries(FEEDS).filter(([k, F]) => kind === 'ranch' ? F.for.some(x => RSP[x]) : F.for.some(x => !RSP[x]));
  const b = modal(`<h3>${kind === 'ranch' ? '飼料' : '養魚用の餌'}を買う</h3><p class="muted" style="margin:0">在庫 ${r1(feedStockTotal(store))} / ${cap}kg</p><div class="list">${list.map(([k, F]) => `<div class="item"><div class="grow"><div class="t">${F.name} <span class="muted num">${yen(F.price)}/kg</span></div><div class="s">${F.note}・在庫 ${r1(store[k] || 0)}kg</div><div class="s" style="font-size:11px">エネルギー${bar(F.n[0], 1.2, '#f2c063')} タンパク${bar(F.n[1], 1.2, '#e88')} 脂質${bar(F.n[2], 1.2, '#fd8')} 繊維${bar(F.n[3], 1.2, '#8c8')} ミネラル${bar(F.n[4], 1.2, '#8bf')}</div></div><div class="row">${[10, 50, 100].map(n => `<button class="btn sm" data-fb="${k}:${n}">${n}kg</button>`).join('')}</div></div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-fb]').forEach(x => x.onclick = () => { const [k, n] = x.dataset.fb.split(':'); const c = FEEDS[k].price * n; if (feedStockTotal(store) + +n > cap) return toast('保管量の上限です（飼料倉庫で増やせる）'); if (S.money < c) return toast('所持金が足りません'); S.money -= c; store[k] = (store[k] || 0) + +n; renderTop(); toast(`${FEEDS[k].name} ${n}kg を購入`); buyFeedModal(kind); });
}

/* ---------- ranch screen ---------- */
function renderRanch(el) {
  const R = ranchState(); const store = R.feed;
  const pendMilk = R.animals.reduce((a, x) => a + (x.milkPend || 0), 0), pendEgg = R.animals.reduce((a, x) => a + (x.eggPend || 0), 0);
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">${season()}・${S.weather}・牧場Lv${specLv('ranch')}</div><h2 class="mk-h" style="margin:0">牧場</h2></div><div class="row"><button class="btn sm" data-r="feedbuy">飼料を買う</button><button class="btn sm" data-r="fac">設備</button><button class="btn sm pri" data-r="buy">動物を買う</button></div></div>
  <div class="rscene"><canvas id="rCv"></canvas></div>
  <div class="row" style="margin-top:8px"><button class="btn pri" data-r="careall">🧺 まとめて世話（餌・水・掃除）</button>${R.fac.pasture ? '<button class="btn" data-r="grazeall">🌾 放牧に出す</button>' : ''}<button class="btn" data-r="milk" ${pendMilk ? '' : 'disabled'}>🥛 搾乳 ${pendMilk ? Math.round(pendMilk) + 'ml' : ''}</button><button class="btn" data-r="egg" ${pendEgg ? '' : 'disabled'}>🥚 集卵 ${pendEgg || ''}</button><button class="btn" data-r="dairy">🧀 乳製品をつくる</button></div>
  <p class="muted" style="font-size:12px;margin:6px 0">飼料在庫：${Object.entries(store).filter(([, v]) => v > .05).map(([k, v]) => `${FEEDS[k].name} ${r1(v)}kg`).join('・') || 'なし'}（${r1(feedStockTotal(store))}/${feedCap()}kg）。餌・水は毎日。一日を終えると成長・生産が進みます。</p>
  ${Object.keys(RFAC).filter(h => RFAC[h].cap).map(h => houseSection(h)).join('')}
  ${staffPanel('ranch')}${prodHistHTML(['milk', 'egg', 'meat', 'death'])}`;
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => ranchAct(b.dataset.r, b.dataset.id));
  el.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
  drawRanch();
}
function houseSection(h) {
  const R = ranchState(); const F = R.fac[h]; const D0 = RFAC[h];
  if (!F) return `<div class="section"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${D0.name} <span class="pill">未建設</span></h3><button class="btn sm" data-r="build" data-id="${h}">建てる ${yen(D0.price)}</button></div></div>`;
  const L = R.animals.filter(a => RSP[a.sp].house === h);
  return `<div class="section"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${D0.name} Lv${F.lv} <span class="muted num" style="font-weight:400;font-size:13px">${L.length}/${houseCap(h)}・汚れ${Math.round(F.dirt || 0)}%</span></h3><div class="row"><button class="btn sm" data-r="clean" data-id="${h}" ${F.clean === S.day ? 'disabled' : ''}>🧹 掃除</button><button class="btn sm" data-r="upgrade" data-id="${h}">増築 ${yen(D0.up * F.lv)}</button></div></div>
  <div class="list">${L.map(a => animalRow(a)).join('') || '<div class="muted">動物がいません（「動物を買う」から）</div>'}</div></div>`;
}
function animalRow(a) {
  const T = RSP[a.sp], B = T.breeds[a.breed]; const st = stageOf(a);
  const flags = [a.fedDay !== S.day ? '<span class="pill warn">空腹</span>' : '', a.waterDay !== S.day && !ranchState().fac.autowater ? '<span class="pill warn">水</span>' : '', a.sick ? `<span class="pill bad">${esc(a.sick.name)}</span>` : '', a.preg ? `<span class="pill ok">妊娠中（${a.preg.due - S.day}日）</span>` : '', a.grazeDay === S.day ? '<span class="pill">放牧中</span>' : ''].join('');
  return `<div class="item ranimal" data-r="detail" data-id="${a.id}" style="cursor:pointer"><span class="rem">${T.em}</span><div class="grow"><div class="t">${esc(animalName(a))} <span class="muted" style="font-weight:400;font-size:12px">${a.sex}・${STAGE_N[st]}・${a.age}日・${wFmt(a.w)}</span> ${flags}</div><div class="s">健康${bar(a.health, 100, hCol(a.health))}${Math.round(a.health)} ストレス${bar(a.stress, 100, '#c98')}${Math.round(a.stress)} 体重${bar(a.w, B.maxW, '#f2c063')}</div></div><div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-r="feed" data-id="${a.id}" ${a.fedDay === S.day ? 'disabled' : ''}>餌</button><button class="btn sm" data-r="water" data-id="${a.id}" ${a.waterDay === S.day || ranchState().fac.autowater ? 'disabled' : ''}>水</button></div></div>`;
}
function ranchAct(a, id) {
  const R = ranchState(); const an = id ? R.animals.find(x => x.id === +id) : null;
  if (a === 'detail') return animalModal(an);
  if (a === 'feed') { if (feedAnimal(an)) { S.min += 3; addSpec('ranch', 1); } }
  if (a === 'water') { an.waterDay = S.day; S.min += 2; }
  if (a === 'clean') { R.fac[id].clean = S.day; R.fac[id].dirt = Math.max(0, (R.fac[id].dirt || 0) - 40); S.min += 20; addSpec('ranch', 2); toast('畜舎を掃除した'); }
  if (a === 'careall') { let f = 0, miss = 0; for (const x of R.animals) { if (x.fedDay !== S.day) { if (feedAnimal(x, true)) f++; else miss++; } x.waterDay = S.day; } for (const h in R.fac) if (RFAC[h].cap) { R.fac[h].clean = S.day; R.fac[h].dirt = Math.max(0, (R.fac[h].dirt || 0) - 40); } S.min += 20 + R.animals.length * 2; addSpec('ranch', 2 + Math.min(8, f)); toast(`まとめて世話をした（エサやり${f}${miss ? `・飼料不足${miss}` : ''}）`); }
  if (a === 'grazeall') { if (S.weather === '雨') toast('雨なので放牧は控えめに（効果が薄い）'); for (const x of R.animals) if (['cattle', 'sheep', 'goat', 'pig', 'chicken', 'duck'].includes(x.sp)) x.grazeDay = S.day; for (const x of R.animals) if (x.lastFeed === 'grass' && x.grazeDay === S.day) x.fedDay = S.day; S.min += 15; toast('放牧に出した（牧草を食べる動物はそのまま給餌完了）'); }
  if (a === 'milk') collectMilk(false);
  if (a === 'egg') collectEggs(false);
  if (a === 'dairy') return dairyModal();
  if (a === 'feedbuy') return buyFeedModal('ranch');
  if (a === 'buy') return buyAnimalModal();
  if (a === 'fac') return ranchFacModal();
  if (a === 'build') { const D0 = RFAC[id]; if (S.money < D0.price) return toast('所持金が足りません'); S.money -= D0.price; R.fac[id] = { lv: 1, dirt: 0 }; toast(`${D0.name}を建てた`); }
  if (a === 'upgrade') { const c = RFAC[id].up * R.fac[id].lv; if (R.fac[id].lv >= 4) return toast('これ以上増築できません'); if (S.money < c) return toast('所持金が足りません'); S.money -= c; R.fac[id].lv++; toast(`${RFAC[id].name}を増築（定員${houseCap(id)}）`); }
  save(); renderTop(); render();
}
function buyAnimalModal() {
  const R = ranchState();
  const b = modal(`<h3>動物を買う</h3><p class="muted" style="margin:0">「若」は育成期（安いが育つまで待つ）、「成」は生産期の成獣（すぐ搾乳・集卵・食肉加工ができる）。品種ごとに成長速度・体格・乳量・肉質が違い、同じ品種でも個体差があります。</p><div class="list">${Object.entries(RSP).map(([sp, T]) => { const ok = R.fac[T.house]; const room = ok ? houseCap(T.house) - houseCount(T.house) : 0; return `<div class="section" style="margin:6px 0"><h3 style="margin:0">${T.em} ${T.name} <span class="muted" style="font-size:12px;font-weight:400">${ok ? `空き${room}` : `要：${RFAC[T.house].name}`}</span></h3>${Object.entries(T.breeds).map(([bk, B]) => `<div class="item"><div class="grow"><div class="t">${B.name}</div><div class="s">成長${'★'.repeat(Math.round(B.gr * 3))}・最大${wFmt(B.maxW)}${B.milk ? `・乳量${Math.round(B.milk * 100)}%` : ''}${B.egg ? `・産卵率${Math.round(B.egg * 100)}%・卵黄${Math.round(B.yolk * 100)}` : ''}・肉の脂${Math.round(B.fat * 100)}</div></div><div class="row" style="flex-direction:column;align-items:flex-end;gap:4px"><div class="row">${['♀', '♂'].map(sx => `<button class="btn sm" data-ba="${sp}:${bk}:${sx}" ${room > 0 ? '' : 'disabled'}>若${sx} ${yen(B.price)}</button>`).join('')}</div><div class="row">${['♀', '♂'].map(sx => `<button class="btn sm pri" data-ba="${sp}:${bk}:${sx}:adult" ${room > 0 ? '' : 'disabled'} title="すぐ${T.milk ? '搾乳' : T.egg ? '集卵' : '出荷'}できる">成${sx} ${yen(Math.round(B.price * 1.6))}</button>`).join('')}</div></div></div>`).join('')}</div>`; }).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-ba]').forEach(x => x.onclick = () => { const [sp, bk, sx, ad] = x.dataset.ba.split(':'); const B = RSP[sp].breeds[bk]; const price = ad ? Math.round(B.price * 1.6) : B.price; if (S.money < price) return toast('所持金が足りません'); S.money -= price; const T = RSP[sp]; const a = makeAnimal(sp, bk, ad ? { sex: sx, age: T.stages[3], w: B.maxW * .88, buyCost: price } : { sex: sx, w: lerp(T.w0, B.maxW, .12), buyCost: price }); if (ad && sx === '♀') { if (T.milk && B.milk) a.milkPend = Math.round(B.milk * (sp === 'cattle' ? 2200 : 700)); if (T.egg) a.eggPend = 1; } R.animals.push(a); prodLog({ kind: 'buy', name: `${B.name}${sx}`, cost: B.price }); toast(`${T.em}${B.name}（${ad ? '成獣' : '若'}${sx}）を迎えた`); save(); renderTop(); buyAnimalModal(); });
}
function ranchFacModal() {
  const R = ranchState();
  const b = modal(`<h3>牧場の設備</h3><div class="list">${Object.entries(RFAC).filter(([, D0]) => D0.opt).map(([k, D0]) => `<div class="item"><div class="grow"><div class="t">${D0.name}</div><div class="s">${D0.note}</div></div>${R.fac[k] ? '<span class="pill ok">導入済み</span>' : `<button class="btn sm" data-rf="${k}">${yen(D0.price)}</button>`}</div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`);
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-rf]').forEach(x => x.onclick = () => { const k = x.dataset.rf; if (S.money < RFAC[k].price) return toast('所持金が足りません'); S.money -= RFAC[k].price; R.fac[k] = { lv: 1 }; toast(`${RFAC[k].name}を導入した`); save(); renderTop(); ranchFacModal(); });
}
function animalModal(a) {
  const R = ranchState(); const T = RSP[a.sp], B = T.breeds[a.breed]; const st = stageOf(a);
  const mates = R.animals.filter(x => x.sp === a.sp && x.sex !== a.sex && stageOf(x) >= 2 && x.health > 55 && x !== a);
  const canBreed = stageOf(a) >= 2 && stageOf(a) <= 3 && a.health > 60 && !a.preg && mates.length && a.sex === '♀';
  const feeds = Object.entries(FEEDS).filter(([, F]) => F.for.includes(a.sp));
  const fm = feedMatch(a.lastFeed || T.feed, RF_NEED[a.sp]);
  const chart = a.hist.length > 1 ? (() => { const W = 260, H = 60; const mx = Math.max(...a.hist.map(h => h[1])), mn = Math.min(...a.hist.map(h => h[1])); const pts = a.hist.map((h, i) => `${i / (a.hist.length - 1) * W},${H - (h[1] - mn) / Math.max(1e-6, mx - mn) * (H - 8) - 4}`).join(' '); const hp = a.hist.map((h, i) => `${i / (a.hist.length - 1) * W},${H - h[2] / 100 * (H - 8) - 4}`).join(' '); return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:70px;background:#0002;border-radius:8px"><polyline points="${pts}" fill="none" stroke="#f2c063" stroke-width="2"/><polyline points="${hp}" fill="none" stroke="#7cc47c" stroke-width="1.5" stroke-dasharray="3 3"/></svg><div class="muted" style="font-size:11px">— 体重　‥ 健康（直近${a.hist.length}日）</div>`; })() : '';
  const bx = modal(`<div class="eyebrow">個体情報</div><h3 style="margin:0">${T.em} ${esc(animalName(a))} <span class="muted" style="font-size:13px;font-weight:400">ID R${String(a.id).padStart(4, '0')}・第${a.gen || 0}世代</span></h3>
  <div class="tw"><table class="t"><tbody>
  <tr><td>種類・品種</td><td>${T.name}・${B.name}・${a.sex}</td></tr><tr><td>成長段階</td><td>${STAGE_N[st]}（${a.age}日齢）</td></tr><tr><td>体重</td><td>${wFmt(a.w)} / 品種平均最大 ${wFmt(B.maxW)}</td></tr>
  <tr><td>健康</td><td>${bar(a.health, 100, hCol(a.health))} ${Math.round(a.health)}${a.sick ? `・<b style="color:var(--hot)">${esc(a.sick.name)}</b>` : ''}</td></tr><tr><td>ストレス</td><td>${bar(a.stress, 100, '#c98')} ${Math.round(a.stress)}</td></tr>
  <tr><td>個体差</td><td>成長${Math.round(a.gm * 100)}%・生産${Math.round(a.pm * 100)}%${T.milk ? `・乳質${Math.round(a.mq * 100)}%` : ''}</td></tr>
  <tr><td>飼料</td><td>${FEEDS[a.lastFeed || T.feed].name}（栄養の合い方 ${Math.round(fm * 100)}%）</td></tr><tr><td>累計飼料費</td><td>${yen(a.cost || 0)}${a.buyCost ? `＋購入 ${yen(a.buyCost)}` : ''}</td></tr>
  </tbody></table></div>${chart}
  <div class="row"><span class="muted" style="font-size:12px">飼料を変える：</span>${feeds.map(([k, F]) => `<button class="btn sm ${(a.lastFeed || T.feed) === k ? 'on' : ''}" data-af="${k}">${F.name.replace(/（.*）/, '')}</button>`).join('')}</div>
  <div class="row">${a.sick ? `<button class="btn sm hot" data-ax="vet">獣医に診せる ${yen(R.fac.vetroom ? 2500 : 5000)}</button>` : ''}${canBreed ? `<button class="btn sm" data-ax="breed">繁殖させる</button>` : ''}${T.wool && a.wool >= 3 ? '<button class="btn sm" data-ax="shear">毛を刈る</button>' : ''}${st >= (T.meatStage || 2) && !T.quail ? '<button class="btn sm hot" data-ax="meat">食肉加工に出す</button>' : ''}<button class="btn sm" data-ax="rename">名前をつける</button></div>
  <div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="no">閉じる</button></div>`, 'wide');
  bx.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  bx.querySelectorAll('[data-af]').forEach(x => x.onclick = () => { a.lastFeed = x.dataset.af; save(); animalModal(a); });
  const act = k => bx.querySelector(`[data-ax=${k}]`);
  if (act('vet')) act('vet').onclick = () => { const c = R.fac.vetroom ? 2500 : 5000; if (S.money < c) return toast('所持金が足りません'); S.money -= c; a.cost += c; a.sick = null; a.health = Math.min(100, a.health + 20); prodLog({ kind: 'vet', name: animalName(a), cost: c }); toast('治療してもらった'); renderTop(); save(); animalModal(a); };
  if (act('breed')) act('breed').onclick = () => { const m = mates.sort((x, y) => y.health - x.health)[0]; const room = houseCap(T.house) - houseCount(T.house); if (room <= 0) return toast('舎に空きがありません（増築を）'); a.preg = { due: S.day + T.gest, sire: m.id, breed: m.breed === a.breed ? a.breed : a.breed, gm: m.gm }; toast(`${animalName(m)}と繁殖（${T.gest}日後に誕生予定）`); addSpec('ranch', 5); save(); animalModal(a); };
  if (act('shear')) act('shear').onclick = () => { const v = Math.round(a.wool * 800); S.money += v; a.wool = 0; prodLog({ kind: 'meat', name: `羊毛（${animalName(a)}）`, qty: '1頭分', info: `販売 ${yen(v)}` }); toast(`羊毛を刈って販売 ${yen(v)}`); renderTop(); save(); animalModal(a); };
  if (act('rename')) act('rename').onclick = () => { const n = prompt('名前', a.nick || ''); if (n != null) { a.nick = n.slice(0, 12) || null; save(); animalModal(a); } };
  if (act('meat')) act('meat').onclick = () => meatAnimal(a);
}
function meatAnimal(a) {
  confirmBox(`${animalName(a)}を食肉加工場へ送りますか？（衛生処理・枝肉加工は専門施設が行います）`, '加工に出す', () => {
    const r = slaughter(a); save(); renderTop();
    const m = modal(`<div class="eyebrow">食肉加工 完了</div><h3>${esc(r.ind.breed)} ${esc(r.ind.grade)}</h3><p class="muted" style="margin:0">個体番号 ${r.ind.no}・飼育${r.ind.days}日・${esc(r.ind.feed)}・脂${r.ind.fatMul}・柔らかさ${r.ind.tenderMul}・品質${'★'.repeat(r.q)}</p><p style="margin:0">冷蔵庫へ：${r.out.map(esc).join('、')}</p>${r.sale ? `<p style="margin:0">残りの枝肉を卸売り：<b>${yen(r.sale)}</b>（加工料 ${yen(r.fee)}）</p>` : `<p class="muted" style="margin:0">加工料 ${yen(r.fee)}</p>`}<p class="muted" style="margin:0">ブロックは在庫の「解体する」で部位に分けられます。個体情報は部位まで引き継がれます。</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">OK</button></div>`);
    m.querySelector('[data-x=ok]').onclick = () => { closeModal(); render(); };
  });
}
function dairyModal() {
  const lots = S.inv.filter(l => ING[l.id] && ING[l.id].milkFat && l.amt >= 100);
  const prods = [['cream', '生クリーム', 1, l => l.amt * ING[l.id].milkFat / 100 * 2.6, '遠心分離で乳脂肪を集める'], ['butter', 'バター', 1, l => l.amt * ING[l.id].milkFat / 100 * 1.05, 'クリームを撹拌して脂肪を固める'], ['yogurt', 'ヨーグルト', 1, l => l.amt * .95, '乳酸菌で発酵（1日）'], ['ch_fresh', 'フレッシュチーズ', 1, l => l.amt * (.1 + ING[l.id].milkFat / 100), '凝固させて水切り（1日）'], ['ch_7', 'セミハードチーズ（7日熟成）', 7, l => l.amt * (.09 + ING[l.id].milkFat / 120), '圧搾して熟成。コクが出る'], ['ch_21', 'ハードチーズ（21日熟成）', 21, l => l.amt * (.08 + ING[l.id].milkFat / 140), '長期熟成。うま味が凝縮']];
  const b = modal(`<h3>乳製品をつくる</h3><p class="muted" style="margin:0">自家製の乳から加工。乳脂肪や品種の個性が完成品に引き継がれます。熟成チーズはあなただけの名前の食材になります。</p>${lots.length ? lots.map(l => `<div class="section" style="margin:6px 0"><div class="t"><b>${esc(ING[l.id].name)}</b> ${Math.round(l.amt)}ml・${'★'.repeat(l.q)}${l.ind ? `・${esc(l.ind.grade)}` : ''}</div><div class="row">${prods.map(([k, n, d, f]) => `<button class="btn sm" data-dp="${l.uid}:${k}" title="${Math.round(f(l))}g">${n}<br><small>${Math.round(f(l))}g・${d}日</small></button>`).join('')}</div></div>`).join('') : '<p>自家製の乳（100ml以上）がありません。搾乳すると冷蔵庫に入ります。</p>'}<div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-dp]').forEach(x => x.onclick = () => {
    const [uid, k] = x.dataset.dp.split(':'); const l = S.inv.find(y => y.uid === +uid); const P = prods.find(p => p[0] === k); const I = ING[l.id]; const g = Math.round(P[3](l));
    let out = k, days = P[2];
    if (k.startsWith('ch_')) {
      const base = ING.cheese; const fat = I.milkFat; const age = k === 'ch_fresh' ? 0 : +k.slice(3);
      const id = `ch_${l.id.replace('rm_', '')}_${age}`;
      if (!ING[id]) { const t = base.taste.slice(); t[4] *= .6 + age * .05; t[6] *= .7 + fat / 8; t[7] *= .6 + age * .04 + (I.taste[7] || 0); t[1] *= age ? 1 : .6; S.custom[id] = Object.assign(JSON.parse(JSON.stringify(base)), { id, name: `自家製${age ? `熟成${age}日` : 'フレッシュ'}チーズ（${I.name.replace(/自家製|（|）/g, '')}）`, taste: t, shops: [], price: 0, tier: 9, alias: 'cheese', water: age ? .38 : .58, shelf: age ? 40 : 7 }); registerCustom(); ING_SPR[id] = 'cheese'; }
      out = id;
    }
    const q = clamp(l.q + (k === 'ch_21' ? 1 : 0), 1, 5);
    S.processing.push({ out, amt: g, q, ready: S.day + days - 1 });
    S.inv.splice(S.inv.indexOf(l), 1); S.min += 30; addSpec('ranch', 4);
    prodLog({ kind: 'milk', name: `${ING[out].name}（仕込み）`, qty: `${g}g`, q, info: `原料 ${I.name} ${Math.round(l.amt)}ml` });
    toast(`${ING[out].name} ${g}g を仕込んだ（${days}日後に完成・冷蔵庫へ）`, 3800); save(); dairyModal();
  });
}
// processed dairy finishes through S.processing (existing end-of-day pickup)

/* ---------- ranch scene ---------- */
const RLAY = { cowshed: [.03, .30, .3, .3], pigsty: [.36, .34, .2, .25], henhouse: [.6, .33, .18, .24], sheepfold: [.8, .34, .18, .25] };
function drawRanch() {
  const c = $('#rCv'); if (!c) return; const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); const W = r.width, H = r.height;
  const R = ranchState();
  let gr = g.createLinearGradient(0, 0, 0, H * .35); gr.addColorStop(0, S.weather === '雨' ? '#7f8a96' : '#7fb6e6'); gr.addColorStop(1, S.weather === '雨' ? '#aab3bb' : '#d8ecf6'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .4);
  g.fillStyle = '#86b25a'; g.beginPath(); g.moveTo(0, H * .3); g.quadraticCurveTo(W * .25, H * .18, W * .5, H * .28); g.quadraticCurveTo(W * .75, H * .16, W, H * .27); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  gr = g.createLinearGradient(0, H * .3, 0, H); gr.addColorStop(0, '#79a849'); gr.addColorStop(1, '#4f7f2c'); g.fillStyle = gr; g.fillRect(0, H * .3, W, H);
  const R0 = mulberry(7); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${60 + R0() * 50},${110 + R0() * 50},40,.45)`; g.fillRect(R0() * W, H * .3 + R0() * H * .7, 1, 3); }
  // pasture
  const pz = [.04 * W, .66 * H, .92 * W, .3 * H];
  if (R.fac.pasture) { g.fillStyle = 'rgba(160,210,90,.35)'; g.fillRect(...pz); g.strokeStyle = '#d9c7a0'; g.lineWidth = 2; g.strokeRect(...pz); for (let x = pz[0]; x <= pz[0] + pz[2]; x += 18) { g.beginPath(); g.moveTo(x, pz[1] - 5); g.lineTo(x, pz[1] + 5); g.stroke(); } g.fillStyle = '#fff'; g.font = `700 ${Math.max(10, W / 50)}px sans-serif`; g.fillText('放牧場', pz[0] + 6, pz[1] + 16); }
  g.font = `${Math.max(12, W / 45)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const hit = [];
  for (const [h, [x, y, w, hh]] of Object.entries(RLAY)) {
    const X = x * W, Y = y * H, Wd = w * W, Hd = hh * H; const own = R.fac[h];
    if (own) {
      g.fillStyle = h === 'cowshed' ? '#b5523a' : h === 'pigsty' ? '#c0844a' : h === 'henhouse' ? '#d6a050' : '#a87850';
      g.fillRect(X, Y + Hd * .32, Wd, Hd * .68); g.fillStyle = '#6a3a24'; g.beginPath(); g.moveTo(X - 4, Y + Hd * .34); g.lineTo(X + Wd / 2, Y); g.lineTo(X + Wd + 4, Y + Hd * .34); g.fill();
      g.fillStyle = '#f3e3c4'; g.fillRect(X + Wd * .4, Y + Hd * .55, Wd * .2, Hd * .45);
      g.fillStyle = '#fff'; g.font = `700 ${Math.max(10, W / 52)}px sans-serif`; g.fillText(RFAC[h].name.replace(/（.*）/, ''), X + Wd / 2, Y + Hd * .44);
    } else { g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeRect(X, Y + Hd * .2, Wd, Hd * .8); g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `${Math.max(10, W / 55)}px sans-serif`; g.fillText(`${RFAC[h].name.replace(/（.*）/, '')}（未建設）`, X + Wd / 2, Y + Hd * .6); }
    hit.push([h, X, Y, Wd, Hd]);
    const L = R.animals.filter(a => RSP[a.sp].house === h && a.grazeDay !== S.day);
    g.font = `${Math.max(14, W / 30)}px sans-serif`;
    L.slice(0, 8).forEach((a, i) => { const ax = X + Wd * (.15 + (i % 4) * .23), ay = Y + Hd + 10 + Math.floor(i / 4) * 18; g.fillText(RSP[a.sp].em, ax, ay); if (a.sick) { g.fillStyle = '#e2584a'; g.beginPath(); g.arc(ax + 9, ay - 9, 4, 0, 7); g.fill(); } });
  }
  const gz = R.animals.filter(a => a.grazeDay === S.day); g.font = `${Math.max(14, W / 30)}px sans-serif`;
  gz.slice(0, 24).forEach((a, i) => { const R1 = mulberry(a.id); g.fillText(RSP[a.sp].em, pz[0] + 20 + R1() * (pz[2] - 40), pz[1] + 22 + R1() * (pz[3] - 30)); });
  // equipment badges
  const eq = ['feedstore', 'autowater', 'autofeeder', 'milker', 'eggbelt', 'hygiene', 'vetroom'].filter(k => R.fac[k]);
  g.textAlign = 'left'; g.font = `${Math.max(10, W / 60)}px sans-serif`; eq.forEach((k, i) => { const t = RFAC[k].name.replace(/（.*）/, ''); const tw = g.measureText(t).width + 12; const x = 6 + (i % 3) * (W / 3), y = 8 + Math.floor(i / 3) * 18; g.fillStyle = 'rgba(30,20,10,.6)'; g.fillRect(x, y, tw, 15); g.fillStyle = '#ffe2a6'; g.fillText(t, x + 6, y + 8); });
  c.onclick = e => { const b = c.getBoundingClientRect(); const x = e.clientX - b.left, y = e.clientY - b.top; for (const [h, X, Y, Wd, Hd] of hit) if (x >= X && x <= X + Wd && y >= Y && y <= Y + Hd + 30) { const sec = [...document.querySelectorAll('#scr .section h3')].find(n => n.textContent.includes(RFAC[h].name)); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } };
}

/* ---------- aquaculture screen ---------- */
function renderAqua(el) {
  const A = aquaState(); const lv = aqLevel();
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">${season()}・海水温${SEA_T[season()]}℃・淡水${POND_T[season()]}℃・養殖Lv${specLv('aqua')}</div><h2 class="mk-h" style="margin:0">養殖場 <span class="pill">施設レベル${lv}：${['', '小規模養殖場', '中規模養殖場', '大規模養殖場', '総合養殖施設'][lv]}</span></h2></div><div class="row"><button class="btn sm" data-q="feedbuy">餌を買う</button><button class="btn sm pri" data-q="shop">設備ショップ</button></div></div>
  <div class="rscene aq"><canvas id="aCv"></canvas></div>
  <div class="row" style="margin-top:8px"><button class="btn pri" data-q="feedall">🐟 まとめて給餌</button><button class="btn" data-q="waterall">💧 まとめて水換え・点検</button></div>
  <p class="muted" style="font-size:12px;margin:6px 0">餌在庫：${Object.entries(A.feed).filter(([, v]) => v > .05).map(([k, v]) => `${FEEDS[k].name} ${r1(v)}kg`).join('・') || 'なし'}。設備は買うと自動で置かれます。日がたつと育ちます。エサ・水温・水のきれいさ・酸素・入れる数で、育ち方が変わります。</p>
  ${A.facs.length ? A.facs.map((f, i) => facCard(f, i)).join('') : '<div class="section"><p>まだ設備がありません。「設備ショップ」で淡水池や生け簀を購入すると養殖を始められます。</p></div>'}
  ${staffPanel('aqua')}${prodHistHTML(['aqua'])}`;
  el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => aquaAct(b.dataset.q, b.dataset.i != null ? +b.dataset.i : null, b.dataset.v));
  el.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
  drawAqua();
}
function facCard(f, i) {
  const D0 = AQF[f.type]; const l = f.lot; const cap = aqCap(f);
  const ups = Object.entries(f.up).filter(([, v]) => v).map(([k, v]) => AQ_UP[k].name.replace('装置', '') + (v > 1 ? v : '')).join('・');
  if (!l) return `<div class="section" id="fac${i}"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${D0.name} #${i + 1} <span class="pill">空き</span></h3><div class="row"><button class="btn sm" data-q="up" data-i="${i}">設備強化</button><button class="btn sm pri" data-q="stock" data-i="${i}">種苗を入れる</button></div></div><div class="s muted">${D0.note}・容量${cap}・水温${f.T ?? '—'}℃${ups ? '・' + ups : ''}</div></div>`;
  const S0 = AQS[l.sp]; const hv = harvestable(l); const tf = aqTempF(l.sp, f.T ?? 20); const dens = l.count / cap;
  const u = S0.unit === 'g' ? '個体' : S0.unit;
  return `<div class="section" id="fac${i}"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${S0.em} ${S0.name} <span class="muted" style="font-size:12px;font-weight:400">${D0.name} #${i + 1}・ロット${l.no}</span></h3><span class="pill ${hv ? 'ok' : ''}">${aqStage(l)}${hv ? `・出荷可${hv}${u}` : ''}</span></div>
  <div class="aqgrid"><span>飼育数</span><b>${l.count.toLocaleString()}${u} / ${cap.toLocaleString()} ${dens > 1 ? '<span style="color:var(--hot)">過密</span>' : ''}</b>
  <span>平均サイズ</span><b>${wFmt(l.w / 1000)} ${bar(l.w, S0.tw, '#f2c063')} 目標${wFmt(S0.tw / 1000)}</b>
  <span>健康</span><b>${bar(l.health, 100, hCol(l.health))} ${Math.round(l.health)}${l.dead ? `<span class="muted">（死亡累計${l.dead}）</span>` : ''}</b>
  <span>水温</span><b style="color:${f.T == null || tf > .7 ? 'inherit' : tf > .4 ? '#e8b04a' : 'var(--hot)'}">${f.T ?? '—'}℃ <span class="muted">適温${S0.temp[0]}〜${S0.temp[1]}℃</span></b>
  <span>水質</span><b>${bar(f.wq, 100, hCol(f.wq))} ${Math.round(f.wq)}</b><span>酸素</span><b>${bar(f.o2, 100, '#8bf')} ${Math.round(f.o2)}</b>
  <span>餌</span><b>${S0.feed ? `${FEEDS[l.lastFeed || S0.feed].name}${l.fedDay === S.day ? '（今日済）' : '<span style="color:#e8b04a">（未給餌）</span>'}` : S0.type === 'weed' ? 'エサはいりません（光と海の栄養で育ちます）' : 'エサはいりません（海の小さな生き物を食べて育ちます）'}</b>
  <span>原価</span><b>${yen(Math.round(l.cost))}（1${u}あたり ${yen(Math.round(l.cost / Math.max(1, l.count + (l.sold || 0))))}）</b></div>
  <div class="row" style="margin-top:6px">${S0.feed ? `<button class="btn sm" data-q="feed" data-i="${i}" ${l.fedDay === S.day ? 'disabled' : ''}>給餌</button><button class="btn sm" data-q="feedsel" data-i="${i}">餌を変える</button>` : ''}<button class="btn sm" data-q="water" data-i="${i}" ${f.wqDay === S.day ? 'disabled' : ''}>水換え・点検</button><button class="btn sm" data-q="up" data-i="${i}">設備強化</button><button class="btn sm" data-q="detail" data-i="${i}">履歴</button>${aquaState().extra.hatchery && S0.breed && hv >= 10 ? `<button class="btn sm" data-q="breed" data-i="${i}">採卵・種苗生産</button>` : ''}<button class="btn sm pri" data-q="harvest" data-i="${i}" ${hv ? '' : 'disabled'}>収穫 ${hv ? hv + u : ''}</button></div></div>`;
}
function aquaAct(a, i, v) {
  const A = aquaState(); const f = i != null ? A.facs[i] : null;
  if (a === 'feedbuy') return buyFeedModal('aqua');
  if (a === 'shop') return aquaShopModal();
  if (a === 'stock') return stockModal(f);
  if (a === 'up') return facUpModal(f);
  if (a === 'harvest') return harvestModal(f);
  if (a === 'detail') return lotHistModal(f);
  if (a === 'feedsel') { const S0 = AQS[f.lot.sp]; const opts = Object.entries(FEEDS).filter(([, F]) => F.for.includes(S0.type) || F.for.includes(f.lot.sp) || F.for.includes(S0.need)); const b = modal(`<h3>${S0.name}の餌</h3><div class="list">${opts.map(([k, F]) => `<div class="item"><div class="grow"><div class="t">${F.name}</div><div class="s">${F.note}・合い方 ${Math.round(feedMatch(k, RF_NEED[S0.need]) * 100)}%・在庫${r1(A.feed[k] || 0)}kg</div></div><button class="btn sm ${(f.lot.lastFeed || S0.feed) === k ? 'on' : ''}" data-fs="${k}">これにする</button></div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`); b.querySelector('[data-x=no]').onclick = closeModal; b.querySelectorAll('[data-fs]').forEach(x => x.onclick = () => { f.lot.lastFeed = x.dataset.fs; closeModal(); save(); render(); }); return; }
  if (a === 'feed') { if (aqFeed(f, false)) toast(`${AQS[f.lot.sp].name}に給餌した`); }
  if (a === 'water') { aqWater(f); toast('水換え・設備点検をした'); }
  if (a === 'feedall') { let n = 0; for (const x of A.facs) if (x.lot && AQS[x.lot.sp].feed && x.lot.fedDay !== S.day && aqFeed(x, true)) n++; S.min += 5 + n * 3; addSpec('aqua', n); toast(`まとめて給餌（${n}設備）`); }
  if (a === 'waterall') { for (const x of A.facs) if (x.wqDay !== S.day) aqWater(x); toast('すべての設備で水換え・点検をした'); }
  if (a === 'breed') { const l = f.lot; const n = Math.round(Math.min(harvestable(l), 20) * (AQS[l.sp].type === 'shell' ? 60 : AQS[l.sp].type === 'crust' ? 80 : 25)); A.seedStock[l.sp] = (A.seedStock[l.sp] || 0) + n; S.min += 60; addSpec('aqua', 10); toast(`親から採卵し、${AQS[l.sp].name}の種苗 ${n} を確保（次の種苗投入で無料で使える）`, 4000); }
  save(); renderTop(); render();
}
function aqWater(f) { f.wqDay = S.day; f.wq = Math.min(100, (f.wq || 80) + (f.up.monitor ? 30 : 22)); f.o2 = Math.min(100, (f.o2 || 80) + 8); S.money -= 300; S.min += 10; if (f.lot) f.lot.cost += 300; }
function aquaShopModal() {
  const A = aquaState();
  const b = modal(`<h3>養殖設備ショップ</h3><p class="muted" style="margin:0">購入した設備は養殖場に自動で配置されます。設備が増えると養殖場の規模（背景）が大きくなります。</p><div class="list">${Object.entries(AQF).map(([k, D0]) => `<div class="item"><div class="grow"><div class="t">${D0.name} <span class="muted" style="font-weight:400">容量${D0.cap.toLocaleString()}・${D0.water === 'fresh' ? '淡水' : D0.water === 'sea' ? '海水' : '淡水/海水'}</span></div><div class="s">${D0.note}・所有${A.facs.filter(f => f.type === k).length}</div></div><button class="btn sm" data-af="${k}">${yen(D0.price)}</button></div>`).join('')}${Object.entries(AQ_EXTRA).map(([k, D0]) => `<div class="item"><div class="grow"><div class="t">${D0.name}</div><div class="s">${D0.note}</div></div>${A.extra[k] ? '<span class="pill ok">導入済み</span>' : `<button class="btn sm" data-ae="${k}">${yen(D0.price)}</button>`}</div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-af]').forEach(x => x.onclick = () => { const k = x.dataset.af; const D0 = AQF[k]; if (S.money < D0.price) return toast('所持金が足りません'); if (A.facs.length >= 16) return toast('敷地がいっぱいです'); S.money -= D0.price; A.facs.push({ id: nid(), type: k, up: {}, T: (D0.water === 'fresh' || (D0.land && k !== 'shrimppond')) ? POND_T[season()] : SEA_T[season()], wq: 92, o2: 95, lot: null, bought: S.day }); const lv = aqLevel(); toast(`${D0.name}を購入（自動配置しました${lv > (A.lvShown || 1) ? `・養殖場がレベル${lv}に拡張！` : ''}）`, 3500); A.lvShown = lv; save(); renderTop(); aquaShopModal(); });
  b.querySelectorAll('[data-ae]').forEach(x => x.onclick = () => { const k = x.dataset.ae; if (S.money < AQ_EXTRA[k].price) return toast('所持金が足りません'); S.money -= AQ_EXTRA[k].price; A.extra[k] = 1; toast(`${AQ_EXTRA[k].name}を導入`); save(); renderTop(); aquaShopModal(); });
}
function facUpModal(f) {
  const b = modal(`<h3>${AQF[f.type].name}を強化</h3><div class="list">${Object.entries(AQ_UP).filter(([k]) => !(k === 'autofeed' && ['raft', 'tidal', 'rope', 'net'].includes(f.type))).map(([k, U]) => { const lv = f.up[k] || 0; const max = k === 'expand' ? 3 : k === 'autofeed' || k === 'monitor' ? 1 : 3; const c = U.price * (lv + 1); return `<div class="item"><div class="grow"><div class="t">${U.name} ${lv ? `Lv${lv}` : ''}</div><div class="s">${U.note}</div></div>${lv >= max ? '<span class="pill ok">最大</span>' : `<button class="btn sm" data-up="${k}">${yen(c)}</button>`}</div>`; }).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`);
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-up]').forEach(x => x.onclick = () => { const k = x.dataset.up; const c = AQ_UP[k].price * ((f.up[k] || 0) + 1); if (S.money < c) return toast('所持金が足りません'); S.money -= c; f.up[k] = (f.up[k] || 0) + 1; toast(`${AQ_UP[k].name}を導入`); save(); renderTop(); facUpModal(f); });
}
function stockModal(f) {
  const A = aquaState(); const D0 = AQF[f.type]; const cap = aqCap(f);
  const sps = Object.entries(AQS).filter(([, S0]) => S0.fac.includes(f.type));
  const b = modal(`<h3>${D0.name}に種苗を入れる</h3><p class="muted" style="margin:0">容量 ${cap.toLocaleString()}。適正密度を超えると成長低下・病気が増えます。</p><div class="list aq-seed">${sps.map(([k, S0]) => { const n0 = Math.round(cap * .8); const own = A.seedStock[k] || 0; const inS = S0.seasons && !S0.seasons.includes(season()); return `<div class="item"><div class="grow"><div class="t">${S0.em} ${S0.name} <span class="muted" style="font-weight:400">${S0.days}日前後・適温${S0.temp[0]}〜${S0.temp[1]}℃</span></div><div class="s">${S0.note}${inS ? '・<b style="color:#e8b04a">今は時期外れ</b>' : ''}${own ? `・自家種苗${own}` : ''}</div></div><div class="row">${[.3, .6, .8].map(r => { const n = Math.max(1, Math.round(cap * r)); const c = Math.max(0, n - own) * S0.seed; return `<button class="btn sm" data-st="${k}:${n}"><b>${n.toLocaleString()}</b><br><small>${yen(c)}</small></button>`; }).join('')}</div></div>`; }).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-st]').forEach(x => x.onclick = () => {
    const [k, n] = x.dataset.st.split(':'); const S0 = AQS[k]; const own = Math.min(A.seedStock[k] || 0, +n); const c = (+n - own) * S0.seed; if (S.money < c) return toast('所持金が足りません');
    S.money -= c; A.seedStock[k] = (A.seedStock[k] || 0) - own;
    f.lot = { no: `${k.toUpperCase().slice(0, 3)}-${String(S.day).padStart(3, '0')}-${String(nid()).slice(-3)}`, sp: k, count: +n, w: S0.w0, health: 90, age: 0, age0: 0, gm: clamp(1 + (Math.random() - .5) * .16, .88, 1.12), lastFeed: S0.feed || null, cost: c, hist: [], qAcc: 0, fatAcc: 0, start: S.day, seedOwn: own };
    f.wq = Math.max(f.wq || 90, 85); prodLog({ kind: 'aqua', name: `${S0.name}（種苗投入）`, qty: `${(+n).toLocaleString()}`, cost: c, info: own ? `自家種苗${own}` : '購入' });
    closeModal(); toast(`${S0.name}の種苗を${(+n).toLocaleString()}入れた`); addSpec('aqua', 3); save(); renderTop(); render();
  });
}
function harvestModal(f) {
  const l = f.lot; const S0 = AQS[l.sp]; const hv = harvestable(l); const u = S0.unit === 'g' ? '個体' : S0.unit;
  const opts = [...new Set([10, 30, 50, hv].filter(n => n <= hv && n > 0))];
  const b = modal(`<h3>${S0.name}を収穫</h3><p class="muted" style="margin:0">出荷可能 ${hv}${u}（全${l.count}）。残りはそのまま育て続けられます。</p><p style="margin:0">収穫すると処理して食材在庫へ（丸ごと・ブロックは在庫の「解体する」で部位へ）。市場に出荷して売ることもできます。</p><div class="row"><span class="muted">在庫へ：</span>${opts.map(n => `<button class="btn sm pri" data-hv="${n}:inv">${n === hv ? '全数 ' : ''}${n}${u}</button>`).join('')}</div><div class="row"><span class="muted">市場に出荷：</span>${opts.map(n => `<button class="btn sm" data-hv="${n}:sell">${n === hv ? '全数 ' : ''}${n}${u}</button>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-hv]').forEach(x => x.onclick = () => { const [n, m] = x.dataset.hv.split(':'); const r = aqHarvest(f, +n, m); closeModal(); if (r) toast(`収穫：${r}`, 4000); const over = ['room', 'fridge', 'freezer'].filter(k => storageUse(k) > CAP[k]); if (over.length && m === 'inv') toast('冷蔵庫が容量オーバー気味です（冷凍・業務用冷蔵庫・出荷を検討）', 4000); save(); renderTop(); render(); });
}
function lotHistModal(f) {
  const l = f.lot; const S0 = AQS[l.sp];
  const b = modal(`<h3>${S0.name} ロット${l.no} の飼育履歴</h3><div class="tw"><table class="t"><thead><tr style="white-space:nowrap"><th>日</th><th>平均</th><th>健康</th><th>水温</th><th>水質</th><th>酸素</th><th>給餌</th><th>数</th></tr></thead><tbody>${l.hist.slice().reverse().map(h => `<tr><td>${h[0]}</td><td class="num">${wFmt(h[1] / 1000)}</td><td class="num">${h[2]}</td><td class="num">${h[3]}℃</td><td class="num">${h[4]}</td><td class="num">${h[5]}</td><td>${h[6] ? '○' : '—'}</td><td class="num">${h[7]}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">一日を終えると記録されます</td></tr>'}</tbody></table></div><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = closeModal;
}
/* ---------- aquaculture scene (auto layout, grows with level) ---------- */
function aqSlots(W, H) {
  const A = aquaState(); const lv = aqLevel(); const shore = W * (lv >= 3 ? .46 : .52);
  const land = A.facs.map((f, i) => [f, i]).filter(([f]) => AQF[f.type].land), sea = A.facs.map((f, i) => [f, i]).filter(([f]) => !AQF[f.type].land);
  const out = [];
  const place = (L, x0, x1) => { const n = L.length; if (!n) return; const cols = clamp(Math.round(Math.sqrt(n * (x1 - x0) / (H * .78) / 1.1)), 1, n); const rows = Math.ceil(n / cols); const cw = (x1 - x0) / cols, ch = (H * .78) / rows; L.forEach(([f, i], k) => out.push([f, i, x0 + (k % cols) * cw + cw * .08, H * .18 + Math.floor(k / cols) * ch + ch * .08, cw * .84, ch * .78])); };
  place(land, W * .02, shore - W * .03); place(sea, shore + W * .05, W * .98);
  return { out, shore };
}
function drawAqua() {
  const c = $('#aCv'); if (!c) return; const r = c.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; const g = c.getContext('2d'); g.scale(d, d); const W = r.width, H = r.height;
  const A = aquaState(); const lv = aqLevel(); const { out, shore } = aqSlots(W, H);
  let gr = g.createLinearGradient(0, 0, 0, H * .2); gr.addColorStop(0, '#8cc3ea'); gr.addColorStop(1, '#d6ecf5'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .2);
  g.fillStyle = '#7da35a'; g.fillRect(0, H * .15, shore, H); g.fillStyle = '#e3d29c'; g.beginPath(); g.moveTo(shore - 10, H * .15); g.quadraticCurveTo(shore + 22, H * .55, shore - 4, H); g.lineTo(shore + 30, H); g.quadraticCurveTo(shore + 48, H * .55, shore + 20, H * .15); g.fill();
  gr = g.createLinearGradient(shore, 0, W, H); gr.addColorStop(0, '#3b9cc0'); gr.addColorStop(1, '#1d5f88'); g.fillStyle = gr; g.beginPath(); g.moveTo(shore + 20, H * .15); g.quadraticCurveTo(shore + 48, H * .55, shore + 30, H); g.lineTo(W, H); g.lineTo(W, H * .15); g.fill();
  const R0 = mulberry(3); g.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 40; i++) { const x = shore + 40 + R0() * (W - shore - 40), y = H * .2 + R0() * H * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 12, y); g.stroke(); }
  // buildings by level
  g.fillStyle = '#e9e1d0'; g.fillRect(6, H * .03, 30 + lv * 14, H * .12); g.fillStyle = '#4a6a8a'; g.fillRect(6, H * .03, 30 + lv * 14, H * .03); g.fillStyle = '#333'; g.font = `700 ${Math.max(9, W / 60)}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(['', '管理小屋', '管理棟', '管理センター', '総合研究棟'][lv], 10, H * .11);
  if (A.extra.hatchery) { g.fillStyle = '#d8e6ef'; g.fillRect(50 + lv * 14, H * .05, 40, H * .1); g.fillStyle = '#333'; g.fillText('ふ化場', 54 + lv * 14, H * .1); }
  const t = performance.now() / 1000;
  for (const [f, i, x, y, w, h] of out) {
    const T = f.type;
    if (T === 'pond' || T === 'shrimppond') { g.fillStyle = T === 'pond' ? '#4f9a8a' : '#6aa4a8'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2.2, 0, 0, 7); g.fill(); g.strokeStyle = '#c9b88a'; g.lineWidth = 3; g.stroke(); }
    else if (T === 'ras') { g.fillStyle = '#cfd8dc'; g.fillRect(x, y, w, h); g.fillStyle = '#3d86b5'; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.strokeStyle = '#90a4ae'; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
    else if (T === 'cage') { g.strokeStyle = '#f0e0b0'; g.lineWidth = 3; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2.2, h / 2.4, 0, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; for (let k = 1; k < 6; k++) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2.2 * k / 6, h / 2.4 * k / 6, 0, 0, 7); g.stroke(); } }
    else if (T === 'raft' || T === 'rope' || T === 'net') { g.strokeStyle = '#d9c08a'; g.lineWidth = 2; g.strokeRect(x, y, w, h); for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x, y + h * k / 5); g.lineTo(x + w, y + h * k / 5); g.stroke(); } if (T === 'net') for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + w * k / 6, y); g.lineTo(x + w * k / 6, y + h); g.stroke(); } g.fillStyle = '#f08030'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + w * (k + .5) / 4, y, 3, 0, 7); g.fill(); } }
    else if (T === 'tidal') { g.fillStyle = '#d8c690'; g.fillRect(x, y, w, h); g.strokeStyle = '#a89058'; g.setLineDash([4, 3]); g.strokeRect(x, y, w, h); g.setLineDash([]); }
    const l = f.lot;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y + h - 14, w, 14); g.fillStyle = '#fff'; g.font = `${Math.max(9, Math.min(12, w / 9))}px sans-serif`; g.textAlign = 'center'; g.fillText(l ? `${AQS[l.sp].name}${w > 90 ? ' ' + aqStage(l) : ''}` : `${AQF[T].name.slice(0, 6)}（空）`, x + w / 2, y + h - 7, w - 4);
    if (l) { const S0 = AQS[l.sp]; const n = clamp(Math.round(Math.log10(l.count + 1) * 2.4), 1, 8); g.font = `${Math.max(12, Math.min(20, w / 6))}px sans-serif`; for (let k = 0; k < n; k++) { const R1 = mulberry(f.id * 13 + k); const px = x + w * (.15 + R1() * .7) + Math.sin(t + k) * 3, py = y + h * (.18 + R1() * .5); g.fillText(S0.em, px, py); } if (harvestable(l)) { g.fillStyle = '#f2c063'; g.beginPath(); g.arc(x + w - 8, y + 8, 7, 0, 7); g.fill(); g.fillStyle = '#2a1606'; g.font = '700 10px sans-serif'; g.fillText('収', x + w - 8, y + 8); } if (l.health < 50) { g.fillStyle = '#e2584a'; g.beginPath(); g.arc(x + 8, y + 8, 6, 0, 7); g.fill(); } }
  }
  if (!out.length) { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `700 ${Math.max(12, W / 36)}px sans-serif`; g.textAlign = 'center'; g.fillText('設備ショップで設備を買うと自動で配置されます', W / 2, H * .6); }
  c.onclick = e => { const b = c.getBoundingClientRect(); const px = e.clientX - b.left, py = e.clientY - b.top; for (const [f, i, x, y, w, h] of out) if (px >= x && px <= x + w && py >= y && py <= y + h) { const el = $('#fac' + i); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } };
}
