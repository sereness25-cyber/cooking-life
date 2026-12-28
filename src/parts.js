/* =========================================================
   COOKING LIFE — 肉・魚・魚介類 部位システム Ver.1.0
   部位マスター / 個体 / 解体（A:部位選択 B:ガイド C:自由）/
   ひき肉・すり身 / 繊維方向 / 熟成 / 鑑定・分析 / 研究ノート
   ========================================================= */
PROF.offal = { meat: 1, safe: 75, ideal: [76, 86], ok: [75, 92], over: 97, moist: .2, label: 'ホルモン' };
PROF.game = { meat: 1, safe: 75, ideal: [75, 82], ok: [75, 88], over: 94, moist: .24, label: 'ジビエ' };
PROF.surimi = { meat: 1, safe: 0, ideal: [72, 86], ok: [64, 92], over: 97, moist: .2, label: 'すり身' };
Object.assign(SPEC, { kaitai: '解体・部位', kantei: '目利き・鑑定' });
Object.assign(GEAR, {
  agingfridge: { name: '熟成庫（ドライエイジング）', price: 45000, note: '温度1〜3℃・湿度管理つき。肉のドライエイジングができる' },
  bigfridge: { name: '業務用冷蔵庫', price: 38000, note: '冷蔵の容量が +12kg。丸ごと・ブロックの保管に' },
  license_fugu: { name: 'ふぐ処理師免許（講習・試験）', price: 50000, note: '和食Lv2以上で受験可。ふぐの仕入れ・解体・提供が可能に' }
});

/* ---------- species templates ---------- */
const PSP = {
  beef: { cat: '牛肉', alias: 'beef', prof: 'beef', look: 'beef', col: '#b3303a', ckCol: '#8d6656', base: [.05, .08, 0, 0, 1, 0, 1.2, .4], shops: ['butcher', 'luxury'], dims: [120, 80, 25], shelf: 5, label: '牛' },
  beefO: { cat: '牛ホルモン', alias: null, prof: 'offal', look: 'beef', col: '#7a2028', ckCol: '#6a4a40', base: [.05, .08, 0, .1, 1, 0, .9, .5], shops: ['butcher'], dims: [100, 70, 18], shelf: 2, label: '牛' },
  pork: { cat: '豚肉', alias: 'pork', prof: 'pork', look: 'beef', col: '#d98583', ckCol: '#d8c2ad', base: [.05, .06, 0, 0, .9, 0, 1.5, .3], shops: ['butcher', 'luxury'], dims: [120, 70, 30], shelf: 4, label: '豚' },
  porkO: { cat: '豚ホルモン', alias: null, prof: 'offal', look: 'beef', col: '#9a3a40', ckCol: '#8a6a58', base: [.05, .06, 0, .1, .9, 0, 1, .5], shops: ['butcher'], dims: [100, 70, 15], shelf: 2, label: '豚' },
  chicken: { cat: '鶏肉', alias: 'chicken', prof: 'chicken', look: 'chicken', col: '#eaaa9c', ckCol: '#efe0c8', base: [.03, .06, 0, 0, .8, 0, .9, .3], shops: ['butcher', 'super'], dims: [110, 70, 22], shelf: 3, label: '鶏' },
  chickenO: { cat: '鶏ホルモン', alias: null, prof: 'offal', look: 'chicken', col: '#8a2a30', ckCol: '#7a5a48', base: [.03, .06, 0, .1, .9, 0, .8, .4], shops: ['butcher'], dims: [60, 45, 15], shelf: 2, label: '鶏' },
  game: { cat: 'ジビエ・その他の肉', alias: 'beef', prof: 'game', look: 'beef', col: '#8e2430', ckCol: '#6e4a40', base: [.04, .08, 0, .05, 1.1, 0, 1, .7], shops: ['butcher', 'luxury'], dims: [120, 75, 25], shelf: 4, label: 'ジビエ' },
  tuna: { cat: 'マグロ', alias: 'tuna', prof: 'fish', look: 'salmon', col: '#b51e34', ckCol: '#c8a090', base: [0, .12, 0, 0, 1.2, 0, .9, .4], shops: ['fishmonger', 'luxury'], dims: [110, 60, 25], shelf: 3, label: 'マグロ', sashimi: 1 },
  salmon: { cat: '鮭', alias: 'salmon', prof: 'fish', look: 'salmon', col: '#f08c60', ckCol: '#f7c6a8', base: [0, .15, 0, 0, 1.1, 0, 1, .5], shops: ['fishmonger'], dims: [120, 62, 22], shelf: 3, label: '鮭' },
  fish: { cat: '魚（切り身）', alias: null, prof: 'fish', look: 'salmon', col: '#f2ddd2', ckCol: '#f6ebe0', base: [0, .12, 0, 0, 1, 0, .8, .4], shops: ['fishmonger'], dims: [110, 60, 20], shelf: 3, label: '魚' },
  fugu: { cat: 'ふぐ', alias: null, prof: 'fish', look: 'salmon', col: '#f4ece6', ckCol: '#f8f2ea', base: [0, .1, 0, 0, 1.3, 0, .5, .3], shops: ['luxury'], dims: [100, 60, 15], shelf: 2, label: 'ふぐ', sashimi: 1, license: 'license_fugu' },
  crab: { cat: 'カニ', alias: 'kani', prof: 'none', look: 'generic', col: '#f3d8c8', ckCol: '#f3d8c8', base: [.4, .2, 0, 0, 1.4, 0, .6, .6], shops: ['fishmonger', 'luxury'], dims: [90, 30, 20], shelf: 2, label: 'カニ' },
  squid: { cat: 'イカ', alias: 'squid', prof: 'fish', look: 'generic', col: '#f3eee6', ckCol: '#f6efe2', base: [.2, .1, 0, 0, .9, 0, .4, .3], shops: ['fishmonger'], dims: [140, 70, 6], shelf: 2, label: 'イカ', sashimi: 1 },
  scallop: { cat: 'ホタテ', alias: 'scallop', prof: 'fish', look: 'generic', col: '#f4ead8', ckCol: '#f2dfc0', base: [.6, .1, 0, 0, 1.1, 0, .4, .3], shops: ['fishmonger'], dims: [40, 40, 25], shelf: 2, label: 'ホタテ', sashimi: 1 },
  byp: { cat: 'だし素材・副産物', alias: null, prof: 'none', look: 'ara', col: '#e8dcc8', ckCol: '#d8c8a8', base: [0, .05, 0, 0, 1.2, 0, 1.5, .4], shops: ['butcher'], dims: [100, 70, 40], shelf: 3, label: '' }
};
const PARTS = {}; // id -> {id,sp,lb,fat,tender,coll,umami,grain,...}
function PT(id, name, lb, sp, o) {
  const T = PSP[sp];
  const p = Object.assign({ id, sp, lb, fat: .15, tender: .6, coll: .2, umami: 1, grain: .4 }, o);
  PARTS[id] = p;
  if (o.noIng) return;
  const tv = T.base.slice(); tv[4] *= p.umami; tv[6] = T.base[6] * (.55 + p.fat * 2.4); tv[7] *= (.8 + p.fat);
  if (o.taste) for (let i = 0; i < 8; i++) tv[i] += o.taste[i] || 0;
  const col = o.col || mixHex(T.col, '#f6ece4', clamp(p.fat * 1.1, 0, .6));
  D(id, name, T.cat, {
    unit: 'g', buyQty: o.buy || 100, price: o.price || 500, store: 'fridge', shelf: o.shelf || T.shelf, water: clamp(.76 - p.fat * .55, .3, .82), fat: p.fat,
    taste: tv, look: o.look || T.look, col, ckCol: T.ckCol, prof: o.prof || T.prof, dims: (o.dims || T.dims).slice(), raw: T.prof === 'none' ? 0 : 1,
    tier: o.tier == null ? 1 : o.tier, shops: o.shops || T.shops, alias: o.alias !== undefined ? o.alias : T.alias, part: p,
    sashimi: o.sashimi != null ? o.sashimi : T.sashimi, license: T.license, byp: o.byp, toxic: o.toxic
  });
}
function mixHex(a, b, t) { const A = hx(a), B = hx(b); return '#' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join(''); }
// 牛
PT('b_sirloin', '牛サーロイン', 'サーロイン', 'beef', { fat: .32, tender: .85, coll: .1, umami: 1.1, grain: .3, price: 1300 });
PT('b_ribloin', '牛リブロース', 'リブロース', 'beef', { fat: .36, tender: .8, coll: .12, umami: 1.1, grain: .3, price: 1200 });
PT('b_fillet', '牛ヒレ', 'ヒレ', 'beef', { fat: .1, tender: 1, coll: .05, umami: .95, grain: .2, price: 1600 });
PT('b_chuckloin', '牛肩ロース', '肩ロース', 'beef', { fat: .28, tender: .62, coll: .3, umami: 1.15, grain: .4, price: 900 });
PT('b_rump', '牛ランプ', 'ランプ', 'beef', { fat: .12, tender: .72, coll: .15, umami: 1.05, grain: .4, price: 900 });
PT('b_ichibo', '牛イチボ', 'イチボ', 'beef', { fat: .22, tender: .66, coll: .2, umami: 1.1, grain: .5, price: 950 });
PT('b_kainomi', '牛カイノミ', 'カイノミ', 'beef', { fat: .26, tender: .74, coll: .15, umami: 1.15, grain: .5, price: 1000 });
PT('b_flank', '牛フランク', 'フランク', 'beef', { fat: .18, tender: .5, coll: .25, umami: 1.1, grain: .9, price: 700 });
PT('b_misuji', '牛ミスジ', 'ミスジ', 'beef', { fat: .22, tender: .78, coll: .35, umami: 1.1, grain: .4, price: 1100 });
PT('b_zabuton', '牛ザブトン', 'ザブトン', 'beef', { fat: .38, tender: .76, coll: .2, umami: 1.15, grain: .4, price: 1200 });
PT('b_tomosankaku', '牛トモサンカク', 'トモサンカク', 'beef', { fat: .26, tender: .72, coll: .15, umami: 1.1, grain: .4, price: 1000 });
PT('b_shintama', '牛シンタマ', 'シンタマ', 'beef', { fat: .08, tender: .62, coll: .2, umami: 1, grain: .5, price: 700 });
PT('b_bara', '牛バラ', 'バラ', 'beef', { fat: .42, tender: .45, coll: .5, umami: 1.1, grain: .6, price: 600 });
PT('b_shank', '牛スネ', 'スネ', 'beef', { fat: .05, tender: .1, coll: .95, umami: 1.2, grain: .8, price: 380 });
PT('b_momo', '牛モモ', 'モモ', 'beef', { fat: .08, tender: .5, coll: .25, umami: 1, grain: .6, price: 600 });
PT('b_neck', '牛ネック', 'ネック', 'beef', { fat: .1, tender: .25, coll: .7, umami: 1.15, grain: .7, price: 400 });
PT('b_tail', '牛テール', 'テール', 'beef', { fat: .3, tender: .1, coll: 1, umami: 1.2, grain: .5, price: 450 });
PT('b_tongue', '牛タン', 'タン', 'beef', { fat: .26, tender: .55, coll: .4, umami: 1.05, grain: .3, price: 1100 });
PT('b_harami', '牛ハラミ', 'ハラミ', 'beef', { fat: .26, tender: .7, coll: .2, umami: 1.15, grain: .9, price: 800 });
PT('b_ude', '牛ウデ（クリ）', 'ウデ', 'beef', { fat: .12, tender: .35, coll: .55, umami: 1.1, grain: .6, price: 500 });
PT('b_liver', '牛レバー', 'レバー', 'beefO', { fat: .04, tender: .7, coll: .05, umami: 1.3, grain: 0, price: 300, taste: [0, 0, 0, .4, 0, 0, 0, .6] });
PT('b_heart', '牛ハツ', 'ハツ', 'beefO', { fat: .05, tender: .55, coll: .1, umami: 1, grain: .3, price: 300 });
PT('b_senmai', '牛センマイ', 'センマイ', 'beefO', { fat: .02, tender: .3, coll: .4, umami: .6, grain: 0, price: 250, crunchy: 1 });
PT('b_giara', '牛ギアラ', 'ギアラ', 'beefO', { fat: .2, tender: .3, coll: .5, umami: .9, grain: 0, price: 250 });
PT('b_mino', '牛ミノ', 'ミノ', 'beefO', { fat: .1, tender: .2, coll: .4, umami: .8, grain: 0, price: 300, crunchy: 1 });
PT('b_karubi', '牛カルビ（焼き肉用）', 'カルビ', 'beef', { fat: .4, tender: .6, coll: .3, umami: 1.1, grain: .5, price: 700, buy: 200 });
PT('b_nakaochi', '牛中落ちカルビ', '中落ち', 'beef', { fat: .35, tender: .55, coll: .4, umami: 1.15, grain: .5, price: 560, buy: 200 });
PT('b_suji', '牛スジ', 'スジ', 'beef', { fat: .1, tender: .05, coll: 1, umami: 1, grain: .2, price: 200, buy: 300 });
PT('b_horumon', '牛ホルモン（小腸）', 'ホルモン', 'beefO', { fat: .45, tender: .3, coll: .4, umami: .9, grain: 0, price: 320, buy: 200 });
// 豚
PT('p_loin', '豚ロース', 'ロース', 'pork', { fat: .2, tender: .65, coll: .15, umami: 1, grain: .4, price: 300 });
PT('p_chuckloin', '豚肩ロース', '肩ロース', 'pork', { fat: .24, tender: .6, coll: .3, umami: 1.05, grain: .5, price: 260 });
PT('p_fillet', '豚ヒレ', 'ヒレ', 'pork', { fat: .04, tender: .9, coll: .05, umami: .95, grain: .3, price: 380 });
PT('p_bara', '豚バラブロック', 'バラ', 'pork', { fat: .4, tender: .5, coll: .4, umami: 1, grain: .5, price: 250 });
PT('p_spare', 'スペアリブ', 'スペアリブ', 'pork', { fat: .3, tender: .45, coll: .5, umami: 1.05, grain: .5, price: 200 });
PT('p_momo', '豚モモ', 'モモ', 'pork', { fat: .08, tender: .5, coll: .2, umami: .95, grain: .6, price: 200 });
PT('p_ude', '豚ウデ', 'ウデ', 'pork', { fat: .12, tender: .4, coll: .5, umami: 1, grain: .6, price: 180 });
PT('p_neck', '豚ネック', 'ネック', 'pork', { fat: .2, tender: .5, coll: .35, umami: 1.05, grain: .5, price: 220 });
PT('p_tontoro', '豚トントロ', 'トントロ', 'pork', { fat: .35, tender: .7, coll: .2, umami: 1.05, grain: .4, price: 350 });
PT('p_liver', '豚レバー', 'レバー', 'porkO', { fat: .04, tender: .7, coll: .05, umami: 1.25, grain: 0, price: 150, taste: [0, 0, 0, .5, 0, 0, 0, .7] });
PT('p_heart', '豚ハツ', 'ハツ', 'porkO', { fat: .05, tender: .55, coll: .1, umami: 1, grain: .3, price: 160 });
PT('p_gatsu', '豚ガツ', 'ガツ', 'porkO', { fat: .05, tender: .3, coll: .4, umami: .8, grain: 0, price: 150, crunchy: 1 });
PT('p_kobukuro', '豚コブクロ', 'コブクロ', 'porkO', { fat: .02, tender: .35, coll: .4, umami: .7, grain: 0, price: 160, crunchy: 1 });
// 切ってある豚肉（preCut：[長さ, 幅, 厚さ, 1枚のg]。買ったときから切れた肉が重なって出る）・豚足・シロ
PT('p_koma', '豚こま切れ', 'こま切れ', 'pork', { fat: .2, tender: .5, coll: .25, umami: .95, grain: .4, price: 320, buy: 200, tier: 0 });
PT('p_shoga', '豚ロース しょうが焼き用', 'しょうが焼き用', 'pork', { fat: .2, tender: .65, coll: .15, umami: 1, grain: .4, price: 600, buy: 200 });
PT('p_tonkatsu', '豚ロース とんかつ用', 'とんかつ用', 'pork', { fat: .2, tender: .65, coll: .15, umami: 1, grain: .4, price: 720, buy: 240 });
PT('p_tonsoku', '豚足', '豚足', 'porkO', { fat: .15, tender: .15, coll: .9, umami: 1, grain: 0, price: 300, buy: 300, dims: [140, 70, 60] });
PT('p_shiro', '豚シロ（ホルモン）', 'シロ', 'porkO', { fat: .2, tender: .3, coll: .45, umami: .8, grain: 0, price: 260, buy: 200 });
PT('p_tan', '豚タン', 'タン', 'porkO', { fat: .2, tender: .5, coll: .3, umami: 1.1, grain: .2, price: 280, buy: 200 });
PT('p_mimi', '豚ミミ', 'ミミ', 'porkO', { fat: .1, tender: .1, coll: .95, umami: .7, grain: 0, price: 180, buy: 200, crunchy: 1 });
ING.b_karubi.preCut = [90, 50, 6, 30];   // 焼き肉用に切って売っている
ING.p_tan.preCut = [70, 50, 4, 14]; ING.p_mimi.preCut = [60, 12, 5, 5];   // スライス・細切りで売っている
ING.p_koma.preCut = [70, 45, 3, 12]; ING.p_shoga.preCut = [140, 75, 4, 25]; ING.p_tonkatsu.preCut = [130, 85, 15, 120];
// 鶏
PT('c_mune', '鶏むね', 'むね', 'chicken', { fat: .05, tender: .7, coll: .05, umami: .9, grain: .6, price: 120, tier: 0 });
PT('c_momo', '鶏もも（部位）', 'もも', 'chicken', { fat: .14, tender: .7, coll: .15, umami: 1, grain: .5, price: 160, tier: 0 });
PT('c_sasami', 'ささみ', 'ささみ', 'chicken', { fat: .02, tender: .8, coll: .03, umami: .85, grain: .7, price: 150, tier: 0 });
PT('c_tebasaki', '手羽先', '手羽先', 'chicken', { fat: .25, tender: .45, coll: .6, umami: 1.05, grain: .3, price: 110 });
PT('c_tebamoto', '手羽元', '手羽元', 'chicken', { fat: .15, tender: .5, coll: .4, umami: 1, grain: .4, price: 100 });
PT('c_tebanaka', '手羽中', '手羽中', 'chicken', { fat: .2, tender: .5, coll: .5, umami: 1.05, grain: .3, price: 140 });
PT('c_seseri', 'セセリ', 'セセリ', 'chicken', { fat: .18, tender: .55, coll: .3, umami: 1.1, grain: .5, price: 250 });
PT('c_yagen', 'ヤゲン軟骨', 'ヤゲン', 'chicken', { fat: .02, tender: .1, coll: .9, umami: .7, grain: 0, price: 200, crunchy: 1 });
PT('c_bonjiri', 'ぼんじり', 'ぼんじり', 'chicken', { fat: .45, tender: .6, coll: .15, umami: 1.05, grain: .2, price: 200 });
PT('c_liver', '鶏レバー', 'レバー', 'chickenO', { fat: .04, tender: .75, coll: .05, umami: 1.2, grain: 0, price: 100, taste: [0, 0, 0, .3, 0, 0, 0, .5] });
PT('c_heart', '鶏ハツ', 'ハツ', 'chickenO', { fat: .1, tender: .55, coll: .1, umami: 1, grain: .2, price: 120 });
PT('c_sunagimo', '砂肝', '砂肝', 'chickenO', { fat: .02, tender: .25, coll: .3, umami: .9, grain: 0, price: 100, crunchy: 1 });
PT('c_shiroliver', '白レバー', '白レバー', 'chickenO', { fat: .3, tender: .95, coll: .03, umami: 1.3, grain: 0, price: 300 });
PT('c_kawa', '鶏皮', '皮', 'chicken', { fat: .45, tender: .3, coll: .5, umami: .9, grain: 0, price: 80 });
PT('c_senaka', '鶏背肉', '背肉', 'chicken', { fat: .2, tender: .45, coll: .3, umami: 1, grain: .4, price: 90 });
PT('c_mix', '鶏ミックス（内臓）', 'ミックス', 'chickenO', { fat: .1, tender: .5, coll: .2, umami: 1.1, grain: 0, price: 90 });
// ジビエ・その他
PT('g_deer_momo', '鹿モモ', '鹿モモ', 'game', { fat: .03, tender: .5, coll: .2, umami: 1.1, grain: .6, price: 900 });
PT('g_deer_loin', '鹿ロース', '鹿ロース', 'game', { fat: .04, tender: .8, coll: .1, umami: 1.15, grain: .4, price: 1400 });
PT('g_deer_bara', '鹿バラ', '鹿バラ', 'game', { fat: .15, tender: .35, coll: .5, umami: 1.1, grain: .5, price: 500 });
PT('g_boar_momo', '猪モモ', '猪モモ', 'game', { fat: .1, tender: .45, coll: .3, umami: 1.15, grain: .6, price: 800, alias: 'pork' });
PT('g_boar_bara', '猪バラ', '猪バラ', 'game', { fat: .4, tender: .4, coll: .45, umami: 1.2, grain: .5, price: 900, alias: 'pork' });
PT('g_kangaroo', 'カンガルー', 'カンガルー', 'game', { fat: .02, tender: .55, coll: .15, umami: 1.05, grain: .6, price: 700 });
PT('g_ostrich', 'ダチョウ', 'ダチョウ', 'game', { fat: .02, tender: .7, coll: .1, umami: 1, grain: .5, price: 900 });
PT('g_croc', 'ワニ', 'ワニ', 'game', { fat: .05, tender: .55, coll: .2, umami: .9, grain: .5, price: 1200, alias: 'chicken', col: '#efe6dc' });
PT('g_horse', '馬肉（刺身用）', '馬肉', 'game', { fat: .1, tender: .75, coll: .1, umami: 1.1, grain: .4, price: 900, prof: 'beef', sashimi: 1, col: '#b0283a' });
PT('g_lamb', 'ラム肩ロース', 'ラム', 'game', { fat: .25, tender: .65, coll: .25, umami: 1.05, grain: .4, price: 600, prof: 'beef', taste: [0, 0, 0, 0, 0, 0, 0, .8] });
PT('g_duck', '鴨ロース', '鴨ロース', 'game', { fat: .3, tender: .7, coll: .15, umami: 1.2, grain: .3, price: 1100, prof: 'beef', alias: 'duck' });
// マグロ
PT('t_akami', 'マグロ赤身（さく）', '赤身', 'tuna', { fat: .03, tender: .8, coll: .02, umami: 1.2, grain: .3, price: 600 });
PT('t_chutoro', '中トロ（さく）', '中トロ', 'tuna', { fat: .2, tender: .9, coll: .03, umami: 1.25, grain: .2, price: 1500, alias: 'chutoro', col: '#df6f80' });
PT('t_otoro', '大トロ（さく）', '大トロ', 'tuna', { fat: .4, tender: .95, coll: .05, umami: 1.3, grain: .2, price: 2500, alias: 'otoro', col: '#f2b0b4' });
PT('t_nakaochi', 'マグロ中落ち', '中落ち', 'tuna', { fat: .15, tender: .9, coll: .02, umami: 1.2, grain: 0, price: 400 });
PT('t_chiai', 'マグロ血合い', '血合い', 'tuna', { fat: .05, tender: .6, coll: .03, umami: .9, grain: .2, price: 200, alias: null, sashimi: 0, col: '#6a1420', taste: [0, 0, 0, .4, 0, 0, 0, .6] });
PT('t_kama', 'マグロのカマ', 'カマ', 'tuna', { fat: .3, tender: .6, coll: .4, umami: 1.2, grain: .3, price: 500, alias: null, sashimi: 0 });
// 鮭
PT('s_mi', '鮭の身（背）', '背身', 'salmon', { fat: .12, tender: .8, coll: .05, umami: 1, grain: .3, price: 280 });
PT('s_harasu', '鮭ハラス', 'ハラス', 'salmon', { fat: .32, tender: .85, coll: .08, umami: 1.05, grain: .3, price: 300, col: '#f6b090' });
PT('s_kama', '鮭カマ', 'カマ', 'salmon', { fat: .25, tender: .6, coll: .3, umami: 1.05, grain: .3, price: 200, alias: null });
PT('s_head', '鮭の頭（氷頭）', '頭', 'salmon', { fat: .15, tender: .3, coll: .8, umami: 1.1, grain: 0, price: 100, alias: 'ara', byp: 1 });
PT('s_shirako', '鮭の白子', '白子', 'salmon', { fat: .05, tender: .95, coll: .02, umami: 1.1, grain: 0, price: 300, alias: null, col: '#f3ece4' });
// 魚（切り身）
PT('n_buri', 'ブリ（切り身）', 'ブリ', 'fish', { fat: .25, tender: .8, coll: .05, umami: 1.15, grain: .3, price: 300, col: '#dc8a86', sashimi: 1 });
PT('n_katsuo', 'カツオ（さく）', 'カツオ', 'fish', { fat: .05, tender: .75, coll: .03, umami: 1.3, grain: .3, price: 350, col: '#a8283a', sashimi: 1 });
PT('n_hirame', 'ヒラメ（さく）', 'ヒラメ', 'fish', { fat: .03, tender: .8, coll: .1, umami: 1.05, grain: .3, price: 700, alias: 'tai', sashimi: 1 });
PT('n_suzuki', 'スズキ（切り身）', 'スズキ', 'fish', { fat: .05, tender: .75, coll: .05, umami: 1, grain: .3, price: 350, alias: 'tai' });
PT('n_iwashi', 'イワシ（開き）', 'イワシ', 'fish', { fat: .15, tender: .8, coll: .05, umami: 1.15, grain: .2, price: 150, alias: 'aji', col: '#c8a8a0' });
PT('n_tara', 'タラ（切り身）', 'タラ', 'fish', { fat: .01, tender: .85, coll: .05, umami: .95, grain: .4, price: 250, alias: 'tai' });
PT('n_hokke', 'ホッケ（開き）', 'ホッケ', 'fish', { fat: .12, tender: .75, coll: .05, umami: 1.05, grain: .3, price: 300, col: '#e0c4a8' });
PT('n_karei', 'カレイ（切り身）', 'カレイ', 'fish', { fat: .03, tender: .85, coll: .15, umami: 1, grain: .3, price: 350, alias: 'tai' });
PT('n_sawara', 'サワラ（切り身）', 'サワラ', 'fish', { fat: .1, tender: .85, coll: .05, umami: 1.05, grain: .3, price: 380, alias: 'tai' });
PT('n_mekajiki', 'メカジキ（切り身）', 'メカジキ', 'fish', { fat: .08, tender: .65, coll: .05, umami: 1, grain: .4, price: 300, col: '#f0d8cc' });
// ふぐ
PT('fg_mi', 'ふぐの身', '身', 'fugu', { fat: .01, tender: .45, coll: .15, umami: 1.35, grain: .3, price: 2500 });
PT('fg_skin', 'ふぐ皮', '皮', 'fugu', { fat: .01, tender: .3, coll: .9, umami: 1, grain: 0, price: 1200, crunchy: 1, col: '#9a948a' });
PT('fg_shirako', 'ふぐ白子', '白子', 'fugu', { fat: .05, tender: .98, coll: .02, umami: 1.4, grain: 0, price: 4000, col: '#f6f2ec' });
PT('fg_hire', 'ふぐひれ', 'ひれ', 'fugu', { fat: 0, tender: .1, coll: .6, umami: .8, grain: 0, price: 800, byp: 1, sashimi: 0, taste: [0, 0, 0, 0, 0, 0, 0, 2] });
PT('fg_ara', 'ふぐのアラ', 'アラ', 'fugu', { fat: .02, tender: .3, coll: .7, umami: 1.4, grain: 0, price: 800, byp: 1, alias: 'ara', sashimi: 0 });
PT('fg_kimo', 'ふぐの肝（猛毒）', '肝☠', 'fugu', { toxic: 1, noIng: 1 });
PT('fg_ransou', 'ふぐの卵巣（猛毒）', '卵巣☠', 'fugu', { toxic: 1, noIng: 1 });
// カニ・イカ・ホタテ
PT('k_leg', 'カニ脚', '脚', 'crab', { fat: .02, tender: .85, coll: .05, umami: 1.2, grain: .6, price: 1300 });
PT('k_tsume', 'カニ爪', '爪', 'crab', { fat: .02, tender: .8, coll: .05, umami: 1.2, grain: .5, price: 1100 });
PT('k_kata', 'カニ肩肉', '肩肉', 'crab', { fat: .02, tender: .9, coll: .05, umami: 1.15, grain: .3, price: 900 });
PT('k_miso', 'カニ味噌', 'カニ味噌', 'crab', { fat: .3, tender: 1, coll: 0, umami: 1.5, grain: 0, price: 1500, alias: null, col: '#a88a3a', taste: [0, .2, 0, .4, 0, 0, 2, .8] });
PT('i_dou', 'イカの胴', '胴', 'squid', { fat: .01, tender: .55, coll: .2, umami: 1, grain: .5, price: 200 });
PT('i_geso', 'ゲソ', 'ゲソ', 'squid', { fat: .01, tender: .4, coll: .3, umami: 1.05, grain: .3, price: 150, sashimi: 0 });
PT('i_engawa', 'エンペラ', 'エンペラ', 'squid', { fat: .01, tender: .45, coll: .25, umami: 1, grain: .4, price: 150 });
PT('i_wata', 'イカワタ', 'ワタ', 'squid', { fat: .35, tender: 1, coll: 0, umami: 1.6, grain: 0, price: 150, alias: null, sashimi: 0, col: '#a87a50', taste: [0, .3, 0, .3, 0, 0, 2.5, 1] });
PT('h_kai', 'ホタテ貝柱', '貝柱', 'scallop', { fat: .01, tender: .9, coll: .02, umami: 1.2, grain: .5, price: 350 });
PT('h_himo', 'ホタテのヒモ', 'ヒモ', 'scallop', { fat: .01, tender: .3, coll: .4, umami: 1.05, grain: 0, price: 120, alias: null, crunchy: 1 });
PT('h_gonad', 'ホタテの生殖巣', '生殖巣', 'scallop', { fat: .05, tender: .9, coll: 0, umami: 1.15, grain: 0, price: 120, alias: null, col: '#f0a070', sashimi: 0 });
// 副産物
PT('gara_beef', '牛骨（ゲンコツ）', '骨', 'byp', { fat: .1, tender: 0, coll: .9, umami: 1.1, grain: 0, price: 150, byp: 1, buy: 500, tier: 0 });
PT('gara_pork', '豚骨（ゲンコツ）', '骨', 'byp', { fat: .12, tender: 0, coll: .95, umami: 1.05, grain: 0, price: 120, byp: 1, buy: 500, tier: 0 });
PT('gara_chicken', '鶏ガラ', 'ガラ', 'byp', { fat: .08, tender: 0, coll: .7, umami: 1, grain: 0, price: 80, byp: 1, buy: 300, tier: 0 });
PT('w_beeffat', '牛脂（ヘット）', '脂', 'byp', { fat: .85, tender: 0, coll: .1, umami: .3, grain: 0, price: 50, byp: 1, col: '#f5ecd6', tier: 0 });
PT('w_porkfat', '豚の背脂', '背脂', 'byp', { fat: .85, tender: 0, coll: .1, umami: .3, grain: 0, price: 50, byp: 1, col: '#f8f0e0', tier: 0 });
D('surimi', '魚のすり身', '魚介類', { unit: 'g', buyQty: 150, price: 280, store: 'fridge', shelf: 2, water: .74, fat: .05, taste: [.1, .3, 0, 0, 1.1, 0, .6, .3], look: 'mince', col: '#eee2da', ckCol: '#f3ece2', prof: 'surimi', kind: 'paste', dims: [100, 70, 20], raw: 1, tier: 1, shops: ['fishmonger'] });
PARTS.WASTE = { id: 'WASTE', lb: '廃棄（皮・筋・内臓）' }; PARTS.TOXIC = { id: 'TOXIC', lb: '有毒部位', toxic: 1 };
PARTS.ikura = { id: 'ikura', sp: 'salmon', lb: 'いくら（筋子）', fat: .15, tender: .9, coll: 0, umami: 1.4, grain: 0 };
PARTS.ara = { id: 'ara', sp: 'fish', lb: '中骨・アラ', fat: .05, tender: 0, coll: .6, umami: 1.1, grain: 0 };

/* ---------- sprites ---------- */
Object.assign(ING_SPR, {
  b_sirloin: 'pt_b_sirloin', b_ribloin: 'pt_b_ribloin', b_fillet: 'pt_b_fillet', b_chuckloin: 'pt_b_chuckloin', b_rump: 'pt_b_rump', b_ichibo: 'pt_b_ichibo', b_kainomi: 'pt_b_kainomi', b_flank: 'pt_b_flank', b_misuji: 'pt_b_misuji', b_zabuton: 'pt_b_zabuton', b_tomosankaku: 'pt_b_tomosankaku', b_shintama: 'pt_b_shintama', b_bara: 'pt_b_bara', b_shank: 'pt_b_shank', b_momo: 'pt_b_momo', b_neck: 'pt_b_neck', b_tail: 'pt_b_tail', b_tongue: 'pt_b_tongue', b_harami: 'pt_b_harami', b_ude: 'pt_b_momo', b_liver: 'pt_b_liver', b_heart: 'pt_b_heart', b_senmai: 'pt_b_senmai', b_giara: 'pt_b_giara', b_mino: 'pt_b_mino',
  p_loin: 'pt_p_loin', p_chuckloin: 'pt_p_chuckloin', p_fillet: 'pt_p_fillet', p_bara: 'pt_p_bara', p_spare: 'pt_p_spare', p_momo: 'pt_p_momo', p_ude: 'pt_p_ude', p_neck: 'pt_p_neck', p_tontoro: 'pt_p_tontoro', p_liver: 'pt_p_liver', p_heart: 'pt_p_heart', p_gatsu: 'pt_p_gatsu', p_kobukuro: 'pt_p_kobukuro',
  c_mune: 'pt_c_mune', c_momo: 'pt_c_momo', c_sasami: 'pt_c_sasami', c_tebasaki: 'pt_c_tebasaki', c_tebamoto: 'pt_c_tebamoto', c_tebanaka: 'pt_c_tebanaka', c_seseri: 'pt_c_seseri', c_yagen: 'pt_c_yagen', c_bonjiri: 'pt_c_bonjiri', c_liver: 'pt_c_liver', c_heart: 'pt_c_heart', c_sunagimo: 'pt_c_sunagimo', c_shiroliver: 'pt_c_shiroliver',
  g_deer_momo: 'pt_g_deer_momo', g_deer_loin: 'pt_g_deer_loin', g_deer_bara: 'pt_g_deer_bara', g_boar_momo: 'pt_g_boar_momo', g_boar_bara: 'pt_g_boar_bara', g_kangaroo: 'pt_g_kangaroo', g_ostrich: 'pt_g_ostrich', g_croc: 'pt_g_croc', g_horse: 'pt_g_horse', g_lamb: 'pt_g_lamb', g_duck: 'pt_g_duck',
  t_akami: 'pt_f_akami', t_chutoro: 'pt_f_chutoro', t_otoro: 'pt_f_otoro', t_nakaochi: 'pt_fp_sashimi', t_chiai: 'pt_f_katsuo', t_kama: 'pt_fp_kama',
  s_mi: 'pt_f_salmon', s_harasu: 'pt_fp_kirimi', s_kama: 'pt_fp_kama', s_head: 'pt_fp_head', s_shirako: 'pt_fp_shirako',
  n_buri: 'pt_f_buri', n_katsuo: 'pt_f_katsuo', n_hirame: 'pt_f_hirame', n_suzuki: 'pt_f_suzuki', n_iwashi: 'pt_f_iwashi', n_tara: 'pt_f_tara', n_hokke: 'pt_f_hokke', n_karei: 'pt_f_karei', n_sawara: 'pt_f_sawara', n_mekajiki: 'pt_f_mekajiki',
  fg_mi: 'pt_f_hirame', fg_skin: 'pt_fp_skin', fg_shirako: 'pt_fp_shirako', fg_hire: 'pt_fp_bladder', fg_ara: 'pt_fp_ara',
  k_leg: 'pt_s_kani', k_tsume: 'pt_s_kani', k_kata: 'pt_s_kani', k_miso: 'pt_s_kani', i_dou: 'pt_s_ika', i_geso: 'pt_s_ika', i_engawa: 'pt_s_ika', i_wata: 'pt_s_shiokara', h_kai: 'pt_s_hotate', h_himo: 'pt_s_hokki', h_gonad: 'pt_s_hotate',
  gara_beef: 'pt_fp_bone', gara_pork: 'pt_fp_bone', gara_chicken: 'pt_fp_bone', w_beeffat: 'pt_c_yagen', w_porkfat: 'pt_c_yagen', surimi: 'pt_fp_shirako',
  tuna: 'pt_f_akami', chutoro: 'pt_f_chutoro', otoro: 'pt_f_otoro', squid: 'pt_s_ika', ikura: 'pt_s_ikura', uni: 'pt_s_uni', kani: 'pt_s_kani', awabi: 'pt_s_awabi', octopus: 'pt_s_tako', kinmedai: 'pt_f_kinme', duck: 'pt_g_duck', wagyu: 'pt_b_sirloin', ara: 'pt_fp_ara'
});
// 鶏むね・鶏ももを切ったら、鶏肉の切った絵（角切り＝一口大・そぎ切り・みじん切り）
// 鶏の部位を切ったあと（シート）：どの切り方でもその部位の絵
for (const k of ["momo", "mune", "sasami", "tebasaki", "tebanaka", "tebamoto", "kawa", "sunagimo", "liver", "heart", "seseri", "yagen", "bonjiri", "senaka", "mix"]) CUT_SPR['c_' + k] = { '*': 'ucc_' + k };
Object.assign(ING_SPR, { c_momo: 'uc_momo', c_mune: 'uc_mune', c_sasami: 'uc_sasami', c_tebasaki: 'uc_tebasaki', c_tebanaka: 'uc_tebanaka', c_tebamoto: 'uc_tebamoto', c_kawa: 'uc_kawa', c_sunagimo: 'uc_sunagimo', c_liver: 'uc_liver', c_heart: 'uc_heart', c_seseri: 'uc_seseri', c_yagen: 'uc_yagen', c_bonjiri: 'uc_bonjiri', c_senaka: 'uc_senaka', c_mix: 'uc_mix' });   // 鶏の部位（シート）
Object.assign(ING_SPR, { b_sirloin: 'ubw_sirloin', b_ribloin: 'ubw_ribloin', b_chuckloin: 'ubw_chuckloin', b_fillet: 'ubw_fillet', b_rump: 'ubw_rump', b_ichibo: 'ubw_ichibo', b_shintama: 'ubw_shintama', b_momo: 'ubw_momo', b_ude: 'ubw_ude', b_bara: 'ubw_bara', b_karubi: 'ubw_karubi', b_nakaochi: 'ubw_nakaochi', b_shank: 'ubw_shank', b_neck: 'ubw_neck', b_suji: 'ubw_suji', b_tongue: 'ubw_tongue', b_harami: 'ubw_harami', b_liver: 'ubw_liver', b_heart: 'ubw_heart', b_mino: 'ubw_mino', b_horumon: 'ubw_horumon', b_chateau: 'ubw_fillet', b_ribcap: 'ubw_ribloin' });   // 牛の部位（シート）
for (const k of ["sirloin", "ribloin", "chuckloin", "fillet", "rump", "ichibo", "shintama", "momo", "ude", "bara", "karubi", "nakaochi", "shank", "neck", "suji", "tongue", "harami", "liver", "heart", "mino", "horumon"]) CUT_SPR['b_' + k] = { '*': 'ubc_' + k };   // 牛の部位を切ったあと
CUT_SPR.b_chateau = { '*': 'ubc_fillet' }; CUT_SPR.b_ribcap = { '*': 'ubc_ribloin' };
// きのこ（シート）
Object.assign(ING_SPR, { mushroom: 'um_k_mushroom', shiitake: 'um_k_shiitake', shimeji: 'um_k_shimeji', enoki: 'um_k_enoki', eringi: 'um_k_eringi', maitake: 'um_k_maitake', nameko: 'um_k_nameko' });
CUT_SPR.mushroom = { '*': 'um_c_atsugiri', '薄切り': 'um_c_usugiri', '輪切り': 'um_c_usugiri' };
CUT_SPR.shiitake = Object.assign({}, CUT_SPR.shiitake || {}, { '*': 'um_c_kushi', '薄切り': 'um_c_atsugiri', '輪切り': 'um_c_atsugiri', '細切り': 'um_c_hosogiri', '千切り': 'um_c_hosogiri', 'ぶつ切り': 'um_c_kushi', '大きめの角切り': 'um_c_kushi' });
CUT_SPR.eringi = { '*': 'um_c_rangiri', '細切り': 'um_c_hosogiri', '千切り': 'um_c_hosogiri', '薄切り': 'um_c_atsugiri', '輪切り': 'um_c_atsugiri' };
CUT_SPR.maitake = { '*': 'um_c_hogusu' }; CUT_SPR.shimeji = { '*': 'um_c_kofusa' }; CUT_SPR.enoki = { '*': 'um_c_ishizuki' }; CUT_SPR.nameko = { '*': 'um_k_nameko' };
// 野菜の切り方（シート）
{ const V = (id, m) => { CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); };
  V('carrot', { '輪切り': 'uv_atsugiri', '薄切り': 'uv_ichou', '千切り': 'uv_sengiri', '細切り': 'uv_hyoshigi', '角切り': 'uv_aramijin', '大きめの角切り': 'uv_rangiri', 'ぶつ切り': 'uv_rangiri' });
  V('daikon', { '千切り': 'uv_hosogiri', '細切り': 'uv_hosogiri', '輪切り': 'uv_hangetsu', '薄切り': 'uv_hangetsu', '角切り': 'uv_tanzaku', '大きめの角切り': 'uv_tanzaku', 'ぶつ切り': 'uv_tanzaku' });
  V('potato', { '角切り': 'uv_kaku', '大きめの角切り': 'uv_kaku' });
  V('kyuri', { '輪切り': 'uv_wagiri', '薄切り': 'uv_wagiri', 'ぶつ切り': 'uv_stick' });
  V('negi', { '輪切り': 'uv_koguchi', '薄切り': 'uv_koguchi', 'ぶつ切り': 'uv_naname', '細切り': 'uv_hosonaname', '千切り': 'uv_hosonaname' });
  V('cabbage', { '角切り': 'uv_zaku', '大きめの角切り': 'uv_zakuL', 'ぶつ切り': 'uv_zakuL' }); }
// 玉ねぎの切り方（シート）
CUT_SPR.onion = Object.assign({}, CUT_SPR.onion || {}, { '薄切り': 'uo_usugiri', '細切り': 'uo_hosogiri', '千切り': 'uo_hosogiri', '輪切り': 'uo_wagiri', 'みじん切り': 'uo_mijin', '角切り': 'uo_kaku', '大きめの角切り': 'uo_ookaku', 'ぶつ切り': 'uo_kushi' });
Object.assign(ING_SPR, { p_heart: 'up_heart', p_gatsu: 'up_gatsu', p_tan: 'up_tan', p_mimi: 'up_mimi' });
Object.assign(ING_SPR, { p_koma: 'up_koma', p_shoga: 'up_shogayaki', p_tonkatsu: 'up_tonkatsu', p_tonsoku: 'up_tonsoku', p_shiro: 'up_horumon' });
CUT_SPR.p_tan = { '*': 'up_tan' }; CUT_SPR.p_mimi = { '*': 'up_mimi' }; CUT_SPR.p_heart = { '*': 'up_heart' }; CUT_SPR.p_gatsu = { '*': 'up_gatsu' };
CUT_SPR.p_koma = { '*': 'up_koma', '角切り': 'up_kakugiri', 'みじん切り': 'up_hikiniku' };
CUT_SPR.p_shoga = { '*': 'up_shogayaki', '角切り': 'up_kakugiri', 'みじん切り': 'up_hikiniku' };
CUT_SPR.p_tonkatsu = { '*': 'up_tonkatsu', '角切り': 'up_kakugiri', '薄切り': 'up_usugiri', 'みじん切り': 'up_hikiniku' };
// 豚肉（ユーザーの絵）：部位の絵と、豚肉を切ったときの絵（角切り・薄切り・みじん切り）
Object.assign(ING_SPR, { p_loin: 'up_loin', p_fillet: 'up_fillet', p_bara: 'up_bara', p_chuckloin: 'up_chuckloin', p_ude: 'up_ude', p_momo: 'up_momo', p_spare: 'up_spare', p_liver: 'up_liver' });
{ const PK = { '角切り': 'up_kakugiri', '大きめの角切り': 'up_kakugiri', 'ぶつ切り': 'up_kakugiri', '薄切り': 'up_usugiri', 'みじん切り': 'up_hikiniku' };
  for (const k of ['pork', 'p_loin', 'p_chuckloin', 'p_fillet', 'p_bara', 'p_spare', 'p_momo', 'p_ude', 'p_neck', 'p_tontoro']) CUT_SPR[k] = Object.assign({}, CUT_SPR[k] || {}, PK); }
for (const k of ['scallop', 'oyster', 'shrimp']) if (!ING_SPR[k]) ING_SPR[k] = { scallop: 'pt_s_hotate', oyster: 'pt_s_kaki', shrimp: 'pt_s_ebi' }[k];

/* ---------- whole / primal items & anatomies ---------- */
const ANAT = {};
function AN(id, name, sp, o) {
  ANAT[id] = Object.assign({ id, name, sp }, o);
  D(id, name, '丸ごと・ブロック', { unit: '個', unitW: o.w, buyQty: 1, price: o.price, store: 'fridge', shelf: o.shelf || 4, water: .6, taste: V0(), look: 'generic', col: o.col || PSP[sp].col, prof: 'none', dims: [160, 100, 60], tier: o.tier == null ? 1 : o.tier, shops: o.shops, anat: id, license: o.license });
  ING_SPR[id] = o.icon;
}
AN('beef_loin', '牛ロース 一本（リブ〜サーロイン・ヒレ付き）', 'beef', { w: 3200, price: 26000, shops: ['butcher', 'luxury'], icon: 'pt_b_ribloin',
  map: [' FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF ', 'FRRRRRRRRRRRRRSSSSSSSSSSSSSSSSSF', 'FRRRRRRRRRRRRRSSSSSSSSSSSSSSSSSF', 'FRRRRRRRRRRRRRSSSSSSSSSSSSSSSSSF', 'FRRRRRRRRRRRRRSSSSSSSSSSSSSSSSSF', 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', '             HHHHHHHHHHHHHHHHH  ', '             HHHHHHHHHHHHHHHHHH ', '              HHHHHHHHHHHHHHHH  '],
  key: { R: 'b_ribloin', S: 'b_sirloin', H: 'b_fillet', F: 'w_beeffat', B: 'gara_beef' }, th: { F: .45, B: .9, H: 1.25 } });
AN('beef_chuck', '牛肩 ブロック（ネック・肩ロース・ミスジ）', 'beef', { w: 2600, price: 15000, shops: ['butcher'], icon: 'pt_b_chuckloin',
  map: ['NNNNNKKKKKKKKKKKKKKKKKFF', 'NNNNNKKKKKKKKKKKKKKKKKKF', 'NNNNNZZZZZZZZZZZZZZZZZZF', 'NNNNNZZZZZZZZZZZZZZZZZZF', 'NNNNNBBBBBBBBBBBBBBBBBF ', ' NNNNMMMMMMMMMMMMMMMMMF ', '  NNNMMMMMMMMMMMMMMMMF  ', '     UUUUUUUUUUUUUUUU   ', '      UUUUUUUUUUUUUU    '],
  key: { N: 'b_neck', K: 'b_chuckloin', Z: 'b_zabuton', M: 'b_misuji', U: 'b_ude', F: 'w_beeffat', B: 'gara_beef' }, th: { F: .45, B: 1, M: .7 } });
AN('beef_round', '牛モモ ブロック（ランプ・イチボ・シンタマ・スネ）', 'beef', { w: 3000, price: 15500, shops: ['butcher'], icon: 'pt_b_rump',
  map: ['  IIIIIIIRRRRRRRRRRFF   ', ' IIIIIIIIRRRRRRRRRRRF   ', ' TTTTTTTTTCCCCCCCCCCCF  ', ' TTTTTTTTTCCCCCCCCCCCCF ', ' OOOOOOOOOOOOOCCCCCCCCF ', ' OOOOOOOOOOOOOOOOOOOOF  ', '  OOOOOOOOOOOOOOOOOOBB  ', '      SSSSSSSSSSSSSBBB  ', '       SSSSSSSSSSSBBB   '],
  key: { I: 'b_ichibo', R: 'b_rump', T: 'b_tomosankaku', C: 'b_shintama', O: 'b_momo', S: 'b_shank', F: 'w_beeffat', B: 'gara_beef' }, th: { F: .45, B: 1.1 } });
AN('beef_plate', '牛バラ ブロック（カイノミ・フランク・ハラミ）', 'beef', { w: 2400, price: 11000, shops: ['butcher'], icon: 'pt_b_bara',
  map: ['FFFFFFFFFFFFFFFFFFFFFFFFFF', 'AAAAAAAAAAAAAAAAAAKKKKKKKF', 'AAAAAAAAAAAAAAAAAAKKKKKKKF', 'BBBBBBBBBBBBBBBBBBAAAAAAAF', 'AAAAAAAAAAAAAAAAAALLLLLLLF', 'AAAAAAAAAAAAAAAAAALLLLLLLF', 'HHHHHHHHHHHHHHHHHH        '],
  key: { A: 'b_bara', K: 'b_kainomi', L: 'b_flank', H: 'b_harami', F: 'w_beeffat', B: 'gara_beef' }, th: { F: .4, B: .8, H: .8 } });
AN('pork_half', '豚 半丸（ミニ枝肉）', 'pork', { w: 5200, price: 9800, shops: ['butcher'], icon: 'pt_p_loin',
  map: [' TTNNKKKKKKKLLLLLLLLLLLLLLLMMMMMM ', 'TTTNNKKKKKKKLLLLLLLLLLLLLLLMMMMMMM', 'TTTNNKKKKKKKLLLLLLLLLLLLLLLMMMMMMM', ' UUUUUUUUUBBBBBBBBBBBBBBBBBMMMMMMM', ' UUUUUUUUUPPPPPPPPPPPPPHHHHMMMMMMM', ' UUUUUUUUUPPPPPPPPPPPPPHHHHMMMMMM ', '  UUUUUUUAAAAAAAAAAAAAAAAAAMMMMM  ', '   UUUU  AAAAAAAAAAAAAAAAAA FFFF  '],
  key: { T: 'p_tontoro', N: 'p_neck', K: 'p_chuckloin', L: 'p_loin', M: 'p_momo', U: 'p_ude', B: 'gara_pork', P: 'p_spare', H: 'p_fillet', A: 'p_bara', F: 'w_porkfat' }, th: { B: .9, F: .5, T: .7 } });
AN('chicken_full', '丸鶏（内臓付き）', 'chicken', { w: 1900, price: 1500, shops: ['butcher', 'super'], icon: 'chicken_whole', tier: 0,
  map: ['      EEEE      ', '   11 EEEE 11   ', '  122YMMMMY221  ', '  233MMMMMM332  ', '   3MMSMMSMM3   ', '    MMSMMSMM    ', '   OOOGGGGOOO   ', '  OOOOGVVGOOOO  ', '  OOOOGRZGOOOO  ', '   OOOGGGGOOO   ', '    OO JJ OO    '],
  key: { E: 'c_seseri', 1: 'c_tebasaki', 2: 'c_tebanaka', 3: 'c_tebamoto', Y: 'c_yagen', M: 'c_mune', S: 'c_sasami', O: 'c_momo', G: 'gara_chicken', V: 'c_liver', R: 'c_heart', Z: 'c_sunagimo', J: 'c_bonjiri' }, th: { E: .6, 1: .7, 2: .9, G: 1.3, Y: .6, V: .8, R: .5, Z: .7, J: .6 } });
AN('tuna_belly', '本マグロ 腹かみブロック', 'tuna', { w: 3000, price: 36000, shops: ['fishmonger', 'luxury'], icon: 'pt_f_chutoro', proc: 'tuna',
  key: { A: 't_akami', C: 't_chutoro', O: 't_otoro', X: 't_chiai', N: 't_nakaochi', B: 'ara', K: 'WASTE' }, th: { K: .3, B: .9 } });
AN('salmon_whole', '鮭 一尾（生）', 'salmon', { w: 3000, price: 4800, shops: ['fishmonger'], icon: 'pt_f_salmon', proc: 'salmon',
  map: [' HHHHKKSSSSSSSSSSSSSSSSSSSSTTT  ', 'HHHHHKKSSSSSSSSSSSSSSSSSSSSSTTTT', 'HHHHHKKBBBBBBBBBBBBBBBBBBBBBTTTT', 'HHHHHKKRRRRWWWWWWWWRRRRRRRRRTTT ', ' HHHHKKRRRRRRRRRRRRRRRRRRRRTT   '],
  key: { H: 's_head', K: 's_kama', S: 's_mi', R: 's_harasu', B: 'ara', T: 'ara', W: 'WASTE', I: 'ikura', Q: 's_shirako' }, th: { T: .5, W: .7, B: .8 } });
AN('fugu_whole', 'とらふぐ 一尾', 'fugu', { w: 1300, price: 9000, shops: ['luxury', 'fishmonger'], icon: 'pt_fp_head', license: 'license_fugu', proc: 'fugu',
  map: [' HHHHMMMMMMMMMMMMMMM  ', 'HHHHHMMMMMMMMMMMMMMMFF', 'HHHHHBBBBBBBBBBBBBBBFF', 'HHHHHLLLLSSSSOOOWWWMFF', ' HHHHMMMMMMMMMMMMMMM  ', ' KKKKKKKKKKKKKKKKKKK  '],
  key: { H: 'fg_ara', M: 'fg_mi', B: 'fg_ara', F: 'fg_hire', L: 'fg_kimo', O: 'fg_ransou', S: 'fg_shirako', W: 'WASTE', K: 'fg_skin' }, th: { K: .4, F: .3 } });
AN('crab_whole', 'ズワイガニ 一杯（ボイル）', 'crab', { w: 800, price: 6500, shops: ['fishmonger', 'luxury'], icon: 'pt_s_kani',
  map: ['LL  TTT    TTT  LL', ' LL  TT    TT  LL ', '  LLAAWWWWWWAALL  ', ' LLLAAWMMMMWAALLL ', ' LLLAAWMMMMWAALLL ', '  LLAAWWWWWWAALL  ', ' LL            LL ', 'LL              LL'],
  key: { L: 'k_leg', T: 'k_tsume', A: 'k_kata', M: 'k_miso', W: 'WASTE' }, th: { W: 1.4, L: .7 } });
AN('squid_whole', 'スルメイカ 一杯', 'squid', { w: 320, price: 380, shops: ['fishmonger'], icon: 'pt_s_ika', tier: 0,
  map: ['EEEEEDDDDDDDDDDDDDDDDD          ', 'EEEEEDDDDDDDDDDDDDDDDDXGGGGGGGGG', 'EEEEEDDDDWWWWWWWWWWDDDXGGGGGGGGG', 'EEEEEDDDDDDDDDDDDDDDDDXGGGGGGGGG', 'EEEEEDDDDDDDDDDDDDDDDD          '],
  key: { E: 'i_engawa', D: 'i_dou', W: 'i_wata', X: 'WASTE', G: 'i_geso' }, th: { G: .7, E: .6 } });
AN('scallop_shell', '殻付きホタテ（3枚）', 'scallop', { w: 750, price: 900, shops: ['fishmonger'], icon: 'pt_s_hotate', tier: 0,
  map: ['  XXXXXXXXXXXX  ', ' XHHHHHHHHHHHHX ', 'XHHGGGKKKKKHHHHX', 'XHHGGGKKKKKKUHHX', 'XHHGGGKKKKKKUHHX', ' XHHHHHHHHHHHHX ', '  XXXXXXXXXXXX  '],
  key: { X: 'WASTE', H: 'h_himo', G: 'h_gonad', K: 'h_kai', U: 'WASTE' }, th: { X: 1.6, K: 1.6, H: .5 } });
const SP_JA = { beef: '牛', pork: '豚', chicken: '鶏', tuna: 'マグロ', salmon: '鮭', fugu: 'ふぐ', crab: 'カニ', squid: 'イカ', scallop: 'ホタテ' };

/* ---------- individuals (個体) ---------- */
const BREEDS = {
  beef: [['ホルスタイン（国産牛）', 'C2', .75, .92], ['アンガス牛（輸入）', '—', .85, .97], ['交雑牛', 'B3', 1, 1], ['黒毛和牛', 'A4', 1.25, 1.06], ['黒毛和牛', 'A5', 1.42, 1.1]],
  pork: [['輸入豚', '—', .9, .95], ['三元豚', '上', 1, 1], ['三元豚', '極上', 1.05, 1.03], ['鹿児島黒豚', '特選', 1.12, 1.06], ['イベリコ豚', 'ベジョータ', 1.3, 1.05]],
  chicken: [['ブロイラー', '—', 1, 1], ['ブロイラー', '—', 1, 1], ['銘柄鶏', '—', .95, 1.02], ['地鶏（比内地鶏）', '—', .9, .9], ['地鶏（名古屋コーチン）', '—', .92, .92]],
  fish: [['養殖', '—', 1.15, 1], ['養殖', '—', 1.1, 1], ['天然', '—', .95, 1.02], ['天然', '活け締め', 1, 1.05], ['天然', '神経締め', 1, 1.08]]
};
const ORIGINS = { beef: ['北海道', '宮崎', '鹿児島', '岩手', '豪州', '米国'], pork: ['鹿児島', '千葉', '茨城', '群馬', 'スペイン', 'カナダ'], chicken: ['宮崎', '鹿児島', '秋田', '愛知', '岩手'], fish: ['大間', '銚子', '三陸', '石巻', '下関', '長崎', '北海道'] };
function makeInd(id, q) {
  const I = ING[id]; const sp = (ANAT[I.anat] || {}).sp || (PARTS[id] || {}).sp || 'beef';
  const grp = ['beef', 'beefO', 'game'].includes(sp) ? 'beef' : ['pork', 'porkO'].includes(sp) ? 'pork' : ['chicken', 'chickenO'].includes(sp) ? 'chicken' : 'fish';
  const L = BREEDS[grp]; const bi = clamp(Math.round((q || 2) - 1 + (Math.random() - .5) * 1.2), 0, L.length - 1); const b = L[bi];
  const O = ORIGINS[grp];
  return { no: `${grp === 'fish' ? 'F' : grp === 'beef' ? 'B' : grp === 'pork' ? 'P' : 'C'}${String(S.day).padStart(3, '0')}-${String((Math.random() * 9000 + 1000) | 0)}`, breed: b[0], grade: b[1], origin: O[(Math.random() * O.length) | 0],
    fatMul: r1(b[2] * (.9 + Math.random() * .2) * 100) / 100, tenderMul: Math.round(b[3] * (.95 + Math.random() * .1) * 100) / 100, sex: Math.random() < .5 ? '♀' : '♂', day: S.day };
}
const _invAddPT = invAdd;
invAdd = function (id, amt, q, fresh, loc) {
  const l = _invAddPT(id, amt, q, fresh, loc); const I = ING[id];
  if (l && !l.ind && I && (PTX.nextInd || ((I.anat || I.part) && !I.part?.byp && I.cat !== 'だし素材・副産物'))) l.ind = PTX.nextInd || makeInd(id, q);
  return l;
};
const PTX = { nextInd: null, pendingInd: null };

/* ---------- part data helpers ---------- */
function partOf(id) { const I = ING[id]; if (!I) return null; return I.part || null; }
function piecePart(p) {
  let w = 0; const a = { fat: 0, tender: 0, coll: 0, grain: 0, crunchy: 0, umami: 0 };
  const src = p.origin || p.comp;
  for (const k in src) { const pd = partOf(k); if (!pd || pd.byp) continue; const g = src[k]; w += g; for (const f in a) a[f] += (pd[f] || 0) * g; }
  if (w < 1) return null; for (const f in a) a[f] /= w;
  const ind = p.ind; if (ind) { a.fat *= ind.fatMul; a.tender = clamp(a.tender * ind.tenderMul, 0, 1.1); }
  a.tender = clamp(a.tender + (p.agedTender || 0), 0, 1.15);
  return a;
}
function aliasOf(id) { const I = ING[id]; if (!I) return id; if (I.alias !== undefined && I.alias !== null) return I.alias; return id; }

/* ---------- piece creation: mixed comps & individuals ---------- */
const _makePiecesPT = makePieces;
makePieces = function (id, g, q, fresh) {
  const out = _makePiecesPT(id, g, q, fresh); const I = ING[id] || {};
  for (const p of out) {
    if (I.mixComp) { p.comp = {}; for (const k in I.mixComp) p.comp[k] = I.mixComp[k] * p.w; }
    if (I.agedTender) p.agedTender = I.agedTender;
    if (PTX.pendingInd && (I.part || I.mixComp)) {
      p.ind = PTX.pendingInd;
      if (I.fat && p.ind.fatMul !== 1) p.ext[6] += (I.taste[6] || 0) * p.w * (p.ind.fatMul - 1) * .8;
    }
  }
  return out;
};
const _takeIngPT = takeIng;
takeIng = function (id, amt) {
  const I = ING[id];
  if (I && I.anat) { UI.btUid = null; UI.btId = id; UI.btFrom = 'kitchen'; go('butcher'); return; }
  const lot = S.inv.filter(l => l.id === id && !l.dish).sort((a, b) => a.fresh - b.fresh)[0];
  PTX.pendingInd = lot && lot.ind || null;
  try { return _takeIngPT(id, amt); } finally { PTX.pendingInd = null; }
};

/* ---------- grain direction on cuts ---------- */
const _splitPiecePT = splitPiece;
splitPiece = function (st, p, axis, f) {
  const r = _splitPiecePT(st, p, axis, f); if (!r) return r;
  const pd = partOf(p.ing) || (p.origin ? null : piecePart(p));
  if (pd || piecePart(p)) {
    const di = axis === 'x' ? p.ax : p.ay;
    const g = p.grainDim == null ? 0 : p.grainDim;
    for (const q of r) { q.grainDim = g; q.againstGrain = p.againstGrain || di === g; }
  }
  return r;
};

/* ---------- features: parent aliasing + part tracking ---------- */
const _featuresPT = features;
features = function (pieces, pool, extraPool) {
  const raw = _featuresPT(pieces, pool, extraPool);
  let need = false; for (const p of pieces) { for (const k in p.comp) if (aliasOf(k) !== k) { need = true; break; } if (need) break; }
  if (pool && !need) for (const k in pool.comp) if (aliasOf(k) !== k) need = true;
  const parts = {}; let braise = 0;
  for (const p of pieces) { const src = p.origin || p.comp; for (const k in src) if (PARTS[k]) parts[k] = (parts[k] || 0) + src[k]; const pp = piecePart(p); if (pp && pp.coll > .45) braise = Math.max(braise, (p.hist.boil || 0) + (p.hist.steam || 0) + (p.hist.oven || 0) * .4); }
  if (!need) { raw.parts = parts; raw.braise = braise; raw.raw = raw; return raw; }
  const remap = c => { const o = {}; for (const k in c) { const a = aliasOf(k); o[a] = (o[a] || 0) + c[k]; } return o; };
  const ps = pieces.map(p => Object.assign({}, p, { comp: remap(p.comp), ing: aliasOf(p.ing) }));
  const pl = pool ? Object.assign({}, pool, { comp: remap(pool.comp || {}) }) : pool;
  const f = _featuresPT(ps, pl, extraPool);
  f.parts = parts; f.braise = braise; f.raw = raw; raw.parts = parts; raw.braise = braise;
  return f;
};
function scoreRecipeOn(r, f) {
  const main = Object.keys(f.ingG).filter(k => ING[k] && (ING[k].kind !== 'season' || ING[k].main) && f.ingG[k] >= 6);
  const mainW = main.reduce((a, k) => a + f.ingG[k], 0) || 1;
  let tot = 0, got = 0;
  for (const n of r.need) {
    const ids = n.i.split('|'); const w = ids.every(isSeason) ? .6 : 1; tot += w;
    const g = ids.reduce((a, id) => a + (f.ingG[id] || 0), 0); if (g < n.g * .6) continue;
    if (n.m) { if (ids.some(id => f.meth[id] && n.m.split('|').some(mm => f.meth[id].has(mm)))) got += w; else got += w * .35; } else got += w;
  }
  let sc = got / tot; if (r.chk) sc *= lerp(.55, 1, r.chk(f));
  const allowed = new Set([...r.need.flatMap(n => n.i.split('|')), ...(r.opt || [])]);
  let extra = 0; for (const i of main) if (!allowed.has(i)) { const sh = f.ingG[i] / mainW; if (sh > .08) extra += sh > .3 ? .28 : .13; }
  return sc - Math.min(.5, extra);
}
const _matchRecipePT = matchRecipe;
matchRecipe = function (f) {
  const res = _matchRecipePT(f);
  if (!f.raw || f.raw === f) { // no aliasing happened: part-level recipes already scored normally
    return res;
  }
  for (const r of RECIPES) if (r.partLevel) { const s = scoreRecipeOn(r, f.raw) + .02; if (s > res.s) { res.s = s; res.r = r; } }
  return res;
};

/* ---------- texture: tenderness, collagen, grain, fat ---------- */
const _texScorePT = texScore;
texScore = function (p) {
  let s = _texScorePT(p);
  if (p.ground && p.origin) {
    let fw = 0, w = 0; for (const k in p.origin) { const pd = partOf(k); if (!pd) continue; fw += (pd.fat || 0) * p.origin[k]; w += p.origin[k]; }
    if (w > 0) { const fat = fw / w; s += fat < .08 ? -.1 : fat <= .3 ? .05 : fat > .42 ? -.05 : 0; }
    return clamp(s, 0, 1.1);
  }
  const a = piecePart(p); if (!a) return s;
  const raw = p.maxCore < 40;
  if (raw) { const sash = Object.keys(p.origin || p.comp).some(k => ING[k] && ING[k].sashimi); if (sash && !p.ground) s = Math.max(s, .68 + clamp(a.tender, 0, 1) * .28 - (p.fresh < 70 ? .25 : 0)); s += (a.tender - .7) * .15 + (a.fat - .1) * .1; if (a.crunchy) s += .02; return clamp(s, 0, 1.1); }
  const longT = (p.hist.boil || 0) + (p.hist.steam || 0) + (p.hist.oven || 0) * .4;
  const gel = clamp(longT / 5400, 0, 1);
  if (a.crunchy) { s += .04; }
  else if (a.coll > .45) {
    if (gel > .45) s = Math.max(s, lerp(.72, 1.05, gel) - (a.coll < .6 ? .05 : 0));
    else s -= a.coll * .45 * (1 - gel / .45);
  } else if (gel > .6 && a.tender > .7 && a.coll < .25) s -= .1; // tender cuts dry out in long braises
  if (gel < .3) s *= lerp(.84, 1.04, clamp(a.tender, 0, 1));
  if (p.cut && a.grain > .4) s += p.againstGrain ? .04 * a.grain : -.08 * a.grain;
  s += clamp((a.fat - .15) * .14, -.03, .05);
  return clamp(s, 0, 1.12);
};
const _specialNotesPT = typeof specialNotes === 'function' ? specialNotes : null;

/* ---------- safety: ground meat, toxic parts, licence ---------- */
const _pieceSafePT = pieceSafe;
pieceSafe = function (p) {
  const iss = _pieceSafePT(p);
  const src = p.origin || p.comp;
  for (const k in src) {
    const pd = PARTS[k]; if (!pd) continue;
    if (pd.toxic) iss.push('☠ ふぐの有毒部位（テトロドトキシン）が含まれている');
    if (pd.sp === 'fugu' && !S.tools.license_fugu) iss.push('ふぐの調理・提供には免許が必要');
    if (pd.sp && /O$/.test(pd.sp) && p.maxCore < 75 && !iss.some(x => x.includes(ING[k].name))) iss.push(`${ING[k].name}（内臓）の生食・加熱不足`);
  }
  return [...new Set(iss)];
};

/* ---------- mince / surimi ---------- */
const isMeatPart = q => { if (q.ground || q.form !== 'solid' && q.form !== 'paste') return false; const src = q.comp; let m = 0; for (const k in src) { const I = ING[k]; if (I && (PROF[I.prof] || {}).meat && I.kind !== 'paste') m += src[k]; } return m > q.w * .8 && q.maxCore < 40; };
const _specialActsPT = specialActs;
specialActs = function (sel, st) {
  let b = _specialActsPT(sel, st);
  if (st === 'board' && sel.length && sel.every(isMeatPart)) {
    const fish = sel.every(q => Object.keys(q.comp).every(k => (ING[k] || {}).prof === 'fish'));
    b += actBtn('pt_grind', fish ? 'すり身にする' : (sel.length > 1 ? '合わせてひき肉にする' : 'ひき肉にする'), { title: '部位の配合を記録したまま挽く' });
  }
  return b;
};
const _specialActionPT = specialAction;
specialAction = function (a) {
  if (a === 'pt_grind') { grindSelected(); return true; }
  if (a === 'pt_braise') { fastForward(1800); return true; }
  return _specialActionPT(a);
};
function grindSelected() {
  const B = K().board; const sel = B.pieces.filter(p => UI.sel.has(p.id) && isMeatPart(p)); if (!sel.length) return;
  const fish = sel.every(q => Object.keys(q.comp).every(k => (ING[k] || {}).prof === 'fish'));
  const origin = {}; let w = 0, qs = 0, fr = 100, x = 0, y = 0, ext = V0();
  for (const p of sel) { for (const k in p.comp) origin[k] = (origin[k] || 0) + p.comp[k]; w += p.w; qs += p.q * p.w; fr = Math.min(fr, p.fresh); x += p.x; y += p.y; for (let i = 0; i < 8; i++) ext[i] += p.ext[i]; }
  const loss = fish ? .08 : .03 + Math.max(0, .03 - lvl(S.skills.knife) * .003);
  const g = w * (1 - loss); for (const k in origin) origin[k] *= (1 - loss);
  const out = makePieces(fish ? 'surimi' : 'mince', g, Math.round(qs / w), fr)[0];
  out.comp = { [fish ? 'surimi' : 'mince']: g }; out.origin = origin; out.ground = true; out.x = x / sel.length; out.y = y / sel.length;
  for (let i = 0; i < 8; i++) out.ext[i] = ext[i] * (1 - loss);
  // taste follows the actual cuts (fat → コク, umami)
  let fat = 0, um = 0; for (const k in origin) { const pd = partOf(k); if (pd) { fat += (pd.fat || 0) * origin[k]; um += (pd.umami || 1) * origin[k]; } }
  fat /= g; um /= g; const base = ING[out.ing].taste; out.ext[6] += base[6] * g * (fat / .2 - 1) * .6; out.ext[4] += base[4] * g * (um - 1);
  const top = Object.entries(origin).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${(PARTS[k] || {}).lb || ING[k].name}${Math.round(v / g * 100)}%`).join('・');
  out.name = `${fish ? 'すり身' : 'ひき肉'}（${top}）`;
  for (const p of sel) B.pieces.splice(B.pieces.indexOf(p), 1);
  addPieceTo('board', out); UI.sel.clear(); UI.sel.add(out.id); B.dirty = 1;
  S.research.minces.unshift({ day: S.day, name: out.name, g: Math.round(g), fat: Math.round(fat * 100), loss: Math.round(w * loss) }); S.research.minces.length = Math.min(S.research.minces.length, 40);
  toast(`${out.name} ${Math.round(g)}g（脂肪 約${Math.round(fat * 100)}%・ロス ${Math.round(w * loss)}g）`, 3800);
  addXP('knife', 4); addSpec('kaitai', 3); logStep(`${fish ? 'すり身' : 'ひき肉'}にする（${top}）`, { k: 'cut' });
  updateKitchen();
}
const _mergeIntoPT = mergeInto;
mergeInto = function (a, b, ...rest) {
  const oa = a && a.origin ? Object.assign({}, a.origin) : null, ob = b && b.origin ? Object.assign({}, b.origin) : null;
  const r = _mergeIntoPT(a, b, ...rest);
  const tgt = r && r.comp ? r : a;
  if (tgt && (oa || ob)) { const o = {}; for (const s of [oa, ob]) if (s) for (const k in s) o[k] = (o[k] || 0) + s[k]; tgt.origin = o; if (oa && ob) tgt.ground = true; }
  return r;
};

/* ---------- butchery (解体) Ver.2.0：部位選択式・完全自動解体 ---------- */
// anatomy → part weights (master data: ANAT maps × per-part thickness; individual ind changes fat split & weight)
function buildAnat(id, ind) {
  const A = ANAT[id]; let map = A.map, key = Object.assign({}, A.key);
  if (A.proc === 'tuna') {
    const W = 34, H = 12, fm = ind ? ind.fatMul : 1; map = [];
    for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) {
      if (y === H - 1) { s += x < 2 || x > W - 3 ? ' ' : 'K'; continue; }
      if (x === 0) { s += 'B'; continue; } if (x === 1) { s += 'N'; continue; }
      if (y <= 1 && x > 4 && x < 20) { s += 'X'; continue; }
      const fat = (.03 + Math.pow(y / (H - 1), 2.2) * .5 + (x / W) * .06) * fm;
      s += fat > .34 ? 'O' : fat > .16 ? 'C' : 'A'; }
      map.push(s); }
  }
  if (A.proc === 'salmon' && ind) { map = map.map(r => r.replace(/W{8}/, ind.sex === '♀' ? 'IIIIIIII' : 'QQQQWWWW')); }
  if (A.proc === 'fugu' && ind && ind.sex === '♂') map = map.map(r => r.replace('OOO', 'SSS'));
  const cols = map[0].length, rows = map.length; const cells = [], W = [];
  let tot = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const ch = map[y][x] || ' '; const k = key[ch]; if (ch === ' ' || !k) continue; cells.push(k); const w = (A.th || {})[ch] || 1; W.push(w); tot += w; }
  const total = ING[id].unitW * (ind ? clamp(.94 + Math.random() * .12, .88, 1.12) : 1);
  for (let i = 0; i < W.length; i++) W[i] *= total / tot;
  return { id, cells, W, total, ind };
}
const isMeatKey = k => k && k !== 'WASTE' && k !== 'TOXIC' && !(PARTS[k] || {}).toxic && !(PARTS[k] || {}).byp && k !== 'ara' && !/^(gara_|w_)/.test(k);
const isWasteKey = k => k === 'WASTE' || k === 'TOXIC' || !!(PARTS[k] || {}).toxic;
function anatState(id, ind) { const bt = buildAnat(id, ind); const parts = {}; bt.cells.forEach((k, i) => parts[k] = (parts[k] || 0) + bt.W[i]); return { parts, start: bt.total, clean: false, taken: [] }; }
// sub-parts (parent → child) obtainable later from an already-butchered parent lot
const SUBP = { b_fillet: [['b_chateau', .22]], b_ribloin: [['b_ribcap', .25]], t_otoro: [['t_jabara', .4]] };
function partLabel(k) { return k === 'WASTE' ? '廃棄（皮・筋・内臓）' : (PARTS[k] || {}).toxic ? `${PARTS[k].lb}（有毒・廃棄）` : k === 'ara' ? '中骨・アラ' : (ING[k] ? ING[k].name : (PARTS[k] || {}).lb || k); }
function btSkill(sk) { return sk || { knife: lvl(S.skills.knife), kaitai: specLv('kaitai') }; }
function btLossRate(sk) { sk = btSkill(sk); return clamp(.05 - sk.knife * .003 - sk.kaitai * .005, .008, .05); }
function btMinutes(st, keys, sk) { sk = btSkill(sk); const g = keys.reduce((a, k) => a + (st.parts[k] || 0), 0); return Math.max(3, Math.round((4 + keys.length * 2.5 + g / 1000 * 5 + (st.clean ? 0 : st.start / 1000 * 3)) * clamp(1.35 - sk.knife * .04 - sk.kaitai * .05, .5, 1.35))); }
// keep partial lots (未解体) separate from whole stock
function _holdRem(fn) { const held = S.inv.filter(l => l.rem || l.subTaken); const ids = held.map(l => l.id); for (const l of held) l.id = '__hold'; try { return fn(); } finally { held.forEach((l, i) => l.id = ids[i]); } }
const _invAddBT = invAdd; invAdd = function () { return _holdRem(() => _invAddBT.apply(this, arguments)); };
const _invTakeBT = invTake; invTake = function () { return _holdRem(() => _invTakeBT.apply(this, arguments)); };
const _invAmtBT = invAmt; invAmt = function (id) { return _holdRem(() => _invAmtBT(id)) + S.inv.filter(l => l.subTaken && l.id === id).reduce((a, l) => a + l.amt, 0); };
const _storageUseBT = storageUse; storageUse = function (loc) { let u = _storageUseBT(loc); for (const l of S.inv) if (l.rem && l.loc === loc) u -= (ING[l.id].unitW || 0) - remWeight(l.rem); return u; };
function remWeight(st) { return Object.values(st.parts).reduce((a, b) => a + b, 0); }
function lotState(l) { if (l.rem) return l.rem; UI.btPrev = UI.btPrev && UI.btPrev.uid === l.uid ? UI.btPrev : { uid: l.uid, st: anatState(l.id, l.ind) }; return UI.btPrev.st; }
// the automatic butchering processor (validates first, then commits everything at once)
function autoButcher(uid, keys, who, sk) {
  const l = S.inv.find(x => x.uid === uid); if (!l || !ING[l.id] || !ING[l.id].anat) return { err: '元の食材が見つかりません' };
  const I = ING[l.id]; if (I.license && !S.tools[I.license]) return { err: '免許が必要です' };
  const st = JSON.parse(JSON.stringify(lotState(l)));
  keys = [...new Set(keys)]; if (!keys.length) return { err: '部位が選択されていません' };
  for (const k of keys) { if (isWasteKey(k)) return { err: '廃棄部位は選べません' }; if (!(st.parts[k] > 0)) return { err: `${partLabel(k)}はすでに取得済みです` }; }
  const before = remWeight(st); const loss = btLossRate(sk); const out = []; let waste = 0, toxic = 0, meat = 0, target = 0;
  if (!st.clean) { for (const k of Object.keys(st.parts)) if (isWasteKey(k)) { if (k === 'WASTE') waste += st.parts[k]; else toxic += st.parts[k]; delete st.parts[k]; } st.clean = true; }
  const q = clamp(l.q + (btSkill(sk).kaitai >= 6 ? 1 : 0), 1, 5);
  for (const k of keys) { const g = st.parts[k]; delete st.parts[k]; target += g; const isMeat = isMeatKey(k); const lost = isMeat ? g * loss : 0; const gi = Math.round(g - lost); waste += g - gi; out.push([k, gi, isMeat ? 'part' : 'byp']); if (isMeat) meat += gi; st.taken.push(k); }
  const remain = remWeight(st);
  // commit
  let remUid = null;
  PTX.nextInd = l.ind; for (const [k, g] of out) if (g > 0 && ING[k]) { invAdd(k, g, q, l.fresh, 'fridge'); S.seen[k] = 1; } PTX.nextInd = null;
  if (!l.rem) { // take one whole unit off the stack
    if (l.amt > 1) { l.amt -= 1; if (remain > .5) { remUid = nid(); S.inv.push({ uid: remUid, id: l.id, amt: 1, q: l.q, fresh: l.fresh, loc: l.loc, day: l.day, ind: l.ind, rem: st }); } }
    else if (remain > .5) { l.rem = st; remUid = l.uid; } else S.inv.splice(S.inv.indexOf(l), 1);
  } else if (remain > .5) { l.rem = st; remUid = l.uid; } else S.inv.splice(S.inv.indexOf(l), 1);
  UI.btPrev = null;
  const mins = btMinutes(st, keys, sk); S.min += mins;
  const rec = { day: S.day, item: I.name, id: l.id, total: Math.round(before), meat: Math.round(meat), target: Math.round(target), yield: target ? Math.round(meat / target * 1000) / 10 : 0, waste: Math.round(waste), toxic: Math.round(toxic), remain: Math.round(remain), remUid, mins, who: who || 'あなた', ind: l.ind, out: out.map(([k, g, t]) => [ING[k] ? ING[k].name : k, g, t]) };
  S.research.butchery.unshift(rec); S.research.butchery.length = Math.min(S.research.butchery.length, 40);
  if (!who) { addXP('knife', 6 + keys.length * 2); addSpec('kaitai', 6 + keys.length * 2); for (const s of S.staff) s.kaitai = (s.kaitai || 0) + 1; }
  S.wasteDay = (S.wasteDay || 0) + waste / 1000;
  return rec;
}
// child parts (e.g. ヒレ → シャトーブリアン), once per parent lot
function subSplit(uid, child) {
  const l = S.inv.find(x => x.uid === uid); if (!l) return; const def = (SUBP[l.id] || []).find(d => d[0] === child); if (!def) return;
  if ((l.subTaken || []).includes(child)) return toast('この部位はすでに取り出しています');
  const g = l.amt * def[1]; const lost = g * btLossRate() * .5; l.amt -= g; l.subTaken = [...(l.subTaken || []), child];
  PTX.nextInd = l.ind; invAdd(child, Math.round(g - lost), l.q, l.fresh, 'fridge'); PTX.nextInd = null; S.seen[child] = 1; S.min += 5; addSpec('kaitai', 3);
  toast(`${ING[l.id].name}から${ING[child].name} ${Math.round(g - lost)}g を取り出した`, 3500);
}

/* ---------- butchery screen (part selection) ---------- */
function renderButcher(el) {
  let l = UI.btUid ? S.inv.find(x => x.uid === UI.btUid) : null;
  if (!l && UI.btId) l = S.inv.filter(x => x.id === UI.btId && !x.dish).sort((a, b) => (b.rem ? 1 : 0) - (a.rem ? 1 : 0))[0];
  if (!l || !ING[l.id] || !ING[l.id].anat) { el.innerHTML = `<h2>解体</h2><p class="muted">解体できる丸ごと・ブロック食材がありません。精肉店・鮮魚店で購入するか、牧場・養殖場で収穫しましょう。</p><button class="btn" id="btBack">戻る</button>`; $('#btBack').onclick = () => go(UI.btFrom || 'inv'); return; }
  UI.btUid = l.uid; const I = ING[l.id];
  if (I.license && !S.tools[I.license]) { el.innerHTML = `<h2>${esc(I.name)}</h2><p style="color:var(--hot)">ふぐの解体には「ふぐ処理師免許」が必要です（調理器具・設備で取得）。</p><button class="btn" id="btBack">戻る</button>`; $('#btBack').onclick = () => go(UI.btFrom || 'inv'); return; }
  const st = lotState(l); const ind = l.ind; UI.btSel = UI.btSel && UI.btSel.uid === l.uid ? UI.btSel : { uid: l.uid, keys: new Set() };
  const sel = UI.btSel.keys; for (const k of [...sel]) if (!(st.parts[k] > 0)) sel.delete(k);
  const loss = btLossRate(); const w = remWeight(st);
  const keys = Object.keys(st.parts).filter(k => st.parts[k] > .5);
  const meatK = keys.filter(isMeatKey).sort((a, b) => st.parts[b] - st.parts[a]), bypK = keys.filter(k => !isMeatKey(k) && !isWasteKey(k)), wasteK = keys.filter(isWasteKey);
  const est = k => Math.round(st.parts[k] * (isMeatKey(k) ? 1 - loss : 1));
  const selG = [...sel].reduce((a, k) => a + est(k), 0); const mins = sel.size ? btMinutes(st, [...sel]) : 0;
  const row = k => { const pd = PARTS[k] || {}; const on = sel.has(k); return `<label class="bt-row ${on ? 'on' : ''}"><input type="checkbox" data-bk="${k}" ${on ? 'checked' : ''}>${ING[k] ? swHTML(k, 'width:42px;height:42px;border-radius:9px') : '<span class="bt-ic">🦴</span>'}<span class="bt-nm"><b>${esc(pd.lb || partLabel(k))}</b><small>${esc(partLabel(k))}${pd.fat != null && isMeatKey(k) ? `・脂${Math.round(pd.fat * 100 * (ind ? ind.fatMul : 1))}%・${suitOf(pd)}` : ''}${SUBP[k] ? `・後で${SUBP[k].map(d => ING[d[0]].name.replace(/^牛|^大トロ/, '')).join('・')}に分けられる` : ''}</small></span><b class="bt-g">${est(k).toLocaleString()}g</b></label>`; };
  const taken = (st.taken || []).map(k => partLabel(k));
  el.innerHTML = `<div class="bt2">
  <div class="row" style="justify-content:space-between;align-items:center"><div class="eyebrow">解体（部位を選ぶだけで自動解体）</div><button class="btn sm" id="btBack">戻る</button></div>
  <div class="bt-head">${swHTML(l.id, 'width:84px;height:84px;border-radius:14px')}<div><h2 style="margin:0">${esc(I.name)}${l.rem ? ' <span class="pill warn">未解体の残り</span>' : ''}</h2>
    <div class="muted" style="font-size:12.5px">${ind ? `${esc(ind.breed)}${ind.grade && ind.grade !== '—' ? ' ' + esc(ind.grade) : ''}・${esc(ind.origin)}・個体${esc(ind.no)}<br>` : ''}重量 <b class="num" style="color:var(--fg)">${Math.round(w).toLocaleString()}g</b>${l.rem ? `（元 ${Math.round(st.start).toLocaleString()}g）` : ''}・品質<span class="stars">${'★'.repeat(l.q)}</span>・鮮度${Math.round(l.fresh)}${!l.rem && l.amt > 1 ? `・在庫${l.amt}${I.unit}（1つずつ解体）` : ''}</div>
    ${taken.length ? `<div class="muted" style="font-size:12px">取得済み：${taken.map(esc).join('・')}</div>` : ''}</div></div>
  <div class="row" style="margin:8px 0"><button class="btn sm" data-ba="meat">肉・身を全部選ぶ</button><button class="btn sm" data-ba="all">副産物も全部</button><button class="btn sm" data-ba="none">選択を外す</button></div>
  <h3 class="bt-h">取得する部位</h3><div class="bt-list">${meatK.map(row).join('') || '<p class="muted">取れる部位は残っていません</p>'}</div>
  ${bypK.length ? `<h3 class="bt-h">副産物（だし・脂など）</h3><div class="bt-list">${bypK.map(row).join('')}</div>` : ''}
  ${wasteK.length ? `<p class="muted" style="font-size:12px;margin:6px 0">最初の解体で自動的に取り除くもの：${wasteK.map(k => `${partLabel(k)} 約${Math.round(st.parts[k])}g`).map(esc).join('・')}</p>` : ''}
  <div class="bt-foot"><div><small>選択 ${sel.size}部位・予想時間 約${mins}分・端材ロス約${Math.round(loss * 100)}%</small><b>取得予定 <span class="num">${selG.toLocaleString()}g</span></b></div>
    ${S.staff.length ? '<button class="btn" id="btStaff">スタッフに任せる</button>' : ''}<button class="btn pri" id="btGo" ${sel.size ? '' : 'disabled'}>解体する</button></div></div>`;
  $('#btBack').onclick = () => { UI.btUid = null; UI.btPrev = null; go(UI.btFrom || 'inv'); };
  el.querySelectorAll('[data-bk]').forEach(c => c.onchange = () => { c.checked ? sel.add(c.dataset.bk) : sel.delete(c.dataset.bk); renderButcher(el); });
  el.querySelectorAll('[data-ba]').forEach(b => b.onclick = () => { const a = b.dataset.ba; sel.clear(); if (a !== 'none') (a === 'meat' ? meatK : [...meatK, ...bypK]).forEach(k => sel.add(k)); renderButcher(el); });
  $('#btGo').onclick = () => { const rec = autoButcher(l.uid, [...sel], null); if (rec.err) return toast(rec.err); sel.clear(); save(); renderTop(); butcherResult(rec, () => { if (rec.remUid) { UI.btUid = rec.remUid; render(); } else { UI.btUid = null; go(UI.btFrom || 'inv'); } }); };
  if ($('#btStaff')) $('#btStaff').onclick = () => staffButcher(l, sel.size ? [...sel] : [...meatK, ...bypK]);
}
function butcherResult(rec, after) {
  const b = modal(`<div class="eyebrow">解体完了</div><h2>${esc(rec.item)}</h2><p class="muted" style="margin:0">${esc(rec.who)}・作業 ${rec.mins}分</p>
    <div class="score"><span>解体した量</span><div class="tr"><i style="width:100%"></i></div><span class="num">${rec.target + (rec.total - rec.target - rec.remain)}g</span><span>取得</span><div class="tr"><i style="width:${rec.yield}%"></i></div><span class="num">${rec.out.reduce((a, o) => a + o[1], 0)}g</span><span>廃棄・端材</span><div class="tr"><i style="width:${Math.min(100, rec.waste / Math.max(1, rec.total) * 100)}%;background:var(--hot)"></i></div><span class="num">${rec.waste}g</span><span>未解体の残り</span><div class="tr"><i style="width:${rec.remain / Math.max(1, rec.total) * 100}%;background:#8bf"></i></div><span class="num">${rec.remain}g</span></div>
    <p style="margin:0">歩留まり <b class="num" style="font-size:22px">${rec.yield}%</b>${rec.toxic ? `　<span style="color:var(--hot)">有毒部位 ${rec.toxic}g は施錠容器で廃棄</span>` : ''}</p>
    <div class="tw"><table class="t"><tbody>${rec.out.map(([n, g, t]) => `<tr><td>${esc(n)}</td><td class="muted">${t === 'byp' ? '副産物' : '部位'}</td><td class="num" style="text-align:right">${g}g</td></tr>`).join('')}</tbody></table></div>
    <p class="muted" style="margin:0">冷蔵庫へ自動で収納しました（個体番号・部位情報つき）。${rec.remain ? '残りは「未解体の残り」として保存しています。' : ''}</p>
    <div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">${rec.remain ? '続けて解体' : 'OK'}</button></div>`, 'wide');
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); after && after(); };
}
function staffButcher(l, keys) {
  const b = modal(`<h3>スタッフに解体を任せる</h3><p class="muted" style="margin:0">${keys.length}部位を自動解体します。腕前で作業時間と端材ロスが変わり、疲労がたまります。</p><div class="list">${S.staff.map(s => `<div class="item"><div class="grow"><div class="t">${esc(s.name)}</div><div class="s">包丁${s.sk.knife}・解体経験${Math.round(s.kaitai || 0)}・疲労${Math.round(s.fatigue)}</div></div><button class="btn sm pri" data-sb="${s.id}" ${s.fatigue > 80 ? 'disabled' : ''}>任せる</button></div>`).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-sb]').forEach(x => x.onclick = () => {
    const s = S.staff.find(q => q.id === +x.dataset.sb); const sk = { knife: s.sk.knife, kaitai: clamp(Math.floor((s.kaitai || 0) / 10) + 1, 1, 10) };
    const rec = autoButcher(l.uid, keys, s.name, sk); closeModal(); if (rec.err) return toast(rec.err);
    s.fatigue += 10 + keys.length * 3; s.kaitai = (s.kaitai || 0) + 2 + keys.length; save(); renderTop();
    butcherResult(rec, () => { if (rec.remUid) { UI.btUid = rec.remUid; render(); } else go(UI.btFrom || 'inv'); });
  });
}

/* ---------- ageing (熟成) ---------- */
const AGE_T = {
  dry: { name: 'ドライエイジング', days: [14, 21, 28, 40], need: 'agingfridge', sp: ['beef', 'pork', 'game'], loss: .007, trim: .15, umami: .028, aroma: .05, tender: .009, note: '乾燥で水分が抜け、うま味と熟成香が凝縮。表面はトリミングが必要' },
  wet: { name: 'ウェットエイジング', days: [7, 14, 21], sp: ['beef', 'pork', 'game'], loss: .001, trim: .02, umami: .016, aroma: .01, tender: .008, note: '真空パックで冷蔵。目減りが少なく柔らかくなる' },
  fish: { name: '魚の熟成（寝かせ）', days: [2, 3, 5], sp: ['tuna', 'fish', 'salmon'], loss: .01, trim: .03, umami: .09, aroma: 0, tender: .02, note: 'イノシン酸が増えてうま味が出る。寝かせすぎると劣化', peak: 3 }
};
function ageable(l) { const pd = PARTS[l.id] || (ING[l.id] && ING[l.id].mixComp ? PARTS[Object.keys(ING[l.id].mixComp)[0]] : null); if (!pd || pd.byp || pd.toxic) return []; return Object.entries(AGE_T).filter(([k, t]) => t.sp.includes(pd.sp)).map(([k]) => k); }
const _decayDayPT = decayDay;
decayDay = function () {
  const before = new Map(); for (const l of S.inv) if (l.age) before.set(l, l.fresh);
  _decayDayPT();
  for (const [l, f0] of before) {
    const T = AGE_T[l.age.type]; l.age.days++;
    const inFr = l.loc === 'fridge';
    l.fresh = inFr ? Math.max(0, f0 - (l.age.type === 'fish' ? 4 : .4)) : l.fresh;
    l.amt *= (1 - T.loss); l.age.lost = (l.age.lost || 0) + l.amt * T.loss;
    const over = l.age.days - l.age.plan * 1.5; if (over > 0 && Math.random() < .08 * over) { l.fresh = Math.min(l.fresh, 8); l.age.spoiled = true; }
    if (!inFr) l.age.spoiled = true;
  }
};
function finishAge(l) {
  const T = AGE_T[l.age.type]; const I = ING[l.id]; const d = l.age.days;
  const eff = l.age.type === 'fish' ? Math.max(0, d <= T.peak ? d : T.peak - (d - T.peak) * .8) : d;
  const id = `ag_${l.id}_${l.age.type}${d}`;
  if (!ING[id]) {
    const taste = I.taste.slice(); taste[4] *= 1 + T.umami * eff; taste[7] *= 1 + T.aroma * eff; taste[6] *= 1 + .006 * eff;
    const tail = l.age.type === 'fish' ? `寝かせ${d}日` : `${T.name.replace('エイジング', '')}${d}日`;
    S.custom[id] = Object.assign({}, JSON.parse(JSON.stringify(Object.assign({}, I, { part: undefined }))), { id, name: `${I.name}（${tail}）`, taste, shops: [], price: 0, tier: 9, agedOf: l.id, agedTender: Math.min(.3, T.tender * eff), alias: aliasOf(l.id) === l.id && !I.alias ? null : (I.alias || null), mixComp: I.mixComp || { [l.id]: 1 } });
    registerCustom(); ING_SPR[id] = ING_SPR[l.id];
  }
  const trim = l.amt * T.trim * (l.age.type === 'dry' ? clamp(d / 28, .5, 1.3) : 1);
  const out = l.amt - trim;
  const rec = { day: S.day, name: ING[id].name, type: T.name, days: d, start: Math.round(l.age.startAmt), out: Math.round(out), lost: Math.round(l.age.lost || 0), trim: Math.round(trim), spoiled: !!l.age.spoiled };
  S.research.aging.unshift(rec); S.research.aging.length = Math.min(S.research.aging.length, 40);
  S.inv.splice(S.inv.indexOf(l), 1);
  if (l.age.spoiled) { toast(`熟成失敗：カビ・腐敗が進んでいた（${rec.name}を廃棄）`, 4200); return rec; }
  PTX.nextInd = l.ind; invAdd(id, Math.round(out), l.q, Math.max(40, l.fresh), 'fridge'); PTX.nextInd = null;
  addSpec('kaitai', 4 + Math.round(d / 4)); S.seen[id] = 1;
  return rec;
}
function ageModal(uid, el) {
  const l = S.inv.find(x => x.uid === uid); if (!l) return; const I = ING[l.id];
  if (l.age) {
    const T = AGE_T[l.age.type];
    const b = modal(`<h3>${esc(I.name)}：${T.name} ${l.age.days}日目</h3><p class="muted" style="margin:0">予定 ${l.age.plan}日・目減り ${Math.round(l.age.lost || 0)}g・鮮度 ${Math.round(l.fresh)}${l.age.spoiled ? '・<b style="color:var(--hot)">異臭・カビあり</b>' : ''}</p><p style="margin:0">${T.note}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button><button class="btn pri" data-x="ok">熟成を終えてトリミング</button></div>`);
    b.querySelector('[data-x=no]').onclick = closeModal;
    b.querySelector('[data-x=ok]').onclick = () => { closeModal(); const r = finishAge(l); if (!r.spoiled) toast(`${r.name} ${r.out}g（トリミング ${r.trim}g）`, 3800); save(); el ? renderInv(el) : render(); };
    return;
  }
  const opts = ageable(l);
  const b = modal(`<h3>${esc(I.name)}を熟成させる</h3><p class="muted" style="margin:0">${Math.round(l.amt)}g を冷蔵で熟成。一日を終えるごとに進みます。予定日数の1.5倍を超えると傷むリスク。</p><div class="list">${opts.map(k => { const T = AGE_T[k]; const ok = !T.need || S.tools[T.need]; return `<div class="item"><div class="grow"><div class="t">${T.name}</div><div class="s">${T.note}${ok ? '' : '（要：' + GEAR[T.need].name + '）'}</div><div class="row" style="margin-top:4px">${T.days.map(d => `<button class="btn sm" data-ag="${k}:${d}" ${ok ? '' : 'disabled'}>${d}日</button>`).join('')}</div></div></div>`; }).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelectorAll('[data-ag]').forEach(x => x.onclick = () => { const [k, d] = x.dataset.ag.split(':'); l.age = { type: k, plan: +d, days: 0, startAmt: l.amt, lost: 0 }; l.loc = 'fridge'; closeModal(); toast(`${AGE_T[k].name}を開始（${d}日予定）`); save(); el ? renderInv(el) : render(); });
}

/* ---------- appraisal (目利き) & scientific analysis ---------- */
function lotPart(l) { const I = ING[l.id]; if (!I) return null; if (I.part) return I.part; const mc = I.mixComp; if (mc) { const k = Object.keys(mc).sort((a, b) => mc[b] - mc[a])[0]; return PARTS[k]; } return null; }
function trueProps(l) {
  const I = ING[l.id]; const pd = lotPart(l); const ind = l.ind || { fatMul: 1, tenderMul: 1 };
  const fat = clamp((pd.fat || 0) * ind.fatMul, 0, .9); const water = clamp(.76 - fat * .62, .2, .82); const coll = pd.coll || 0;
  const aged = I.agedTender || 0; const tender = clamp((pd.tender || 0) * ind.tenderMul + aged, 0, 1.15);
  const um = (I.taste[4] || 1) / ((PSP[pd.sp] || PSP.beef).base[4] || 1);
  return { fat, water, protein: clamp(1 - fat - water - .01, .02, .4), coll, tender, umami: um, grain: pd.grain || 0, fresh: l.fresh, sp: pd.sp };
}
function apprText(l, err) {
  const t = trueProps(l); const j = v => clamp(v + (Math.random() - .5) * err, 0, 1.2);
  const fat = j(t.fat), ten = j(t.tender), col = j(t.coll), fr = clamp(t.fresh + (Math.random() - .5) * err * 60, 0, 100);
  const fish = ['tuna', 'salmon', 'fish', 'fugu'].includes(t.sp);
  const look = fish ? (fr > 80 ? '身に透明感とツヤがあり、血合いが鮮やか' : fr > 55 ? 'ややツヤが落ちている' : '身がくすみ、血合いが黒ずんでいる') : (fat > .32 ? '細かいサシが全体に入っている（霜降り）' : fat > .18 ? '適度なサシ' : '赤身が中心でサシは少ない') + (fr > 70 ? '・色が鮮やか' : fr > 45 ? '・色がやや暗い' : '・ドリップが出て変色');
  const smell = fr > 75 ? '臭みはなく、ほのかに甘い香り' : fr > 50 ? 'わずかに酸味のある匂い' : '酸っぱい匂い・アンモニア臭';
  const touch = (ten > .8 ? '指が沈むほど柔らかい' : ten > .55 ? 'ほどよい弾力' : '筋が多く硬い') + (col > .5 ? '・コラーゲン（筋・膜）が多い' : '') + (fish && fr > 80 ? '・身が締まっている' : '');
  const use = col > .55 ? '煮込み・スープ向き（長時間加熱で柔らかくなる）' : ten > .8 && fat > .2 ? 'ステーキ・焼肉・すき焼き向き' : ten > .75 ? (fish ? '刺身・寿司向き' : 'ロースト・低温調理向き') : '薄切り・炒め物・ひき肉向き';
  return { look, smell, touch, use, est: { fat, ten, col, fr } };
}
function appraiseModal(uid, el) {
  const l = S.inv.find(x => x.uid === uid); if (!l || !lotPart(l)) return; const I = ING[l.id];
  const lv = specLv('kantei') + lvl(S.skills.taste) * .5; const err = clamp(.42 - lv * .05, .04, .42);
  const a = apprText(l, err); S.min += 5;
  const R = S.research.parts[l.id] = S.research.parts[l.id] || { n: 0 }; R.n++; R.est = a.est; R.day = S.day;
  addSpec('kantei', 5);
  const b = modal(`<div class="eyebrow">目利き・鑑定（Lv${specLv('kantei')}）</div><h3>${esc(I.name)}</h3>${l.ind ? `<p class="muted" style="margin:0">個体 ${esc(l.ind.no)}・${esc(l.ind.breed)} ${esc(l.ind.grade)}・${esc(l.ind.origin)}産</p>` : ''}
    <div class="list"><div class="item"><div class="grow"><div class="t">👁 見た目</div><div class="s">${esc(a.look)}</div></div></div><div class="item"><div class="grow"><div class="t">👃 匂い</div><div class="s">${esc(a.smell)}</div></div></div><div class="item"><div class="grow"><div class="t">✋ 触感</div><div class="s">${esc(a.touch)}</div></div></div><div class="item"><div class="grow"><div class="t">🍳 見立て</div><div class="s">${esc(a.use)}</div></div></div></div>
    <p class="muted" style="margin:0">推定：脂肪 約${Math.round(a.est.fat * 100)}%・柔らかさ ${'★'.repeat(clamp(Math.round(a.est.ten * 5), 1, 5))}・鮮度 約${Math.round(a.est.fr)}（誤差 ±${Math.round(err * 50)}%）</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="lab" ${S.tools.analyzer ? '' : 'disabled'}>科学分析へ（¥500）</button><button class="btn pri" data-x="ok">閉じる</button></div>`);
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); save(); el && renderInv(el); };
  b.querySelector('[data-x=lab]').onclick = () => analyzeModal(uid, el);
}
function analyzeModal(uid, el) {
  const l = S.inv.find(x => x.uid === uid); if (!l || !lotPart(l)) return;
  if (!S.tools.analyzer) return toast('味覚分析機が必要です（調理器具・設備）');
  if (S.money < 500) return toast('所持金が足りません');
  S.money -= 500; S.min += 15;
  const I = ING[l.id]; const t = trueProps(l); const fish = ['tuna', 'salmon', 'fish', 'fugu', 'squid', 'scallop', 'crab'].includes(t.sp);
  const res = { fat: r1(t.fat * 100), water: r1(t.water * 100), protein: r1(t.protein * 100), coll: r1(t.coll * 2.4 * 10) / 10, shear: r1(lerp(70, 8, clamp(t.tender, 0, 1.1))), glu: Math.round(8 + t.umami * 14), imp: Math.round((fish ? 180 : 110) * t.umami * (fish ? clamp(1.2 - (100 - t.fresh) / 60, .3, 1.2) : 1)), ph: r1((fish ? 6.2 : 5.6) + (100 - t.fresh) / 120), kval: fish ? Math.round(clamp(100 - t.fresh, 2, 90) * .6) : null, grain: t.grain };
  const R = S.research.parts[l.id] = S.research.parts[l.id] || { n: 0 }; R.lab = res; R.labDay = S.day; R.ind = l.ind || null;
  S.research.labs.unshift({ day: S.day, id: l.id, name: I.name, res, ind: l.ind ? `${l.ind.breed} ${l.ind.grade}` : '' }); S.research.labs.length = Math.min(S.research.labs.length, 60);
  addSpec('kantei', 8); renderTop();
  const rows = [['脂肪', res.fat + '%'], ['水分', res.water + '%'], ['たんぱく質', res.protein + '%'], ['コラーゲン', res.coll + '%'], ['せん断力（硬さ）', res.shear + ' N'], ['グルタミン酸', res.glu + ' mg/100g'], ['イノシン酸', res.imp + ' mg/100g'], ['pH', res.ph], ...(res.kval != null ? [['K値（鮮度・低いほど新鮮）', res.kval + '%']] : []), ['繊維の強さ', Math.round(res.grain * 100) + '%']];
  const b = modal(`<div class="eyebrow">科学分析レポート</div><h3>${esc(I.name)}</h3><div class="tw"><table class="t"><tbody>${rows.map(([n, v]) => `<tr><td>${n}</td><td class="num" style="text-align:right">${v}</td></tr>`).join('')}</tbody></table></div><p class="muted" style="margin:0">研究ノートの「部位比較」に記録しました。</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="ok">閉じる</button></div>`);
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); save(); el && renderInv(el); };
}

/* ---------- inventory integration ---------- */
const _invRowPT = invRow;
invRow = function (x) {
  let h = _invRowPT(x).replace('<div class="item">', '<div class="item invr">'); if (x.dish) return h; const I = ING[x.id] || {};
  let add = '';
  if (I.anat) add += `<button class="btn sm pri" data-ptb="${x.uid}">${x.rem ? '続きを解体' : '解体する'}</button>`;
  if (SUBP[x.id]) for (const [c] of SUBP[x.id]) if (!(x.subTaken || []).includes(c)) add += `<button class="btn sm" data-sub="${x.uid}:${c}">${esc(ING[c].name.replace(/^牛|^大トロ/, ''))}を取る</button>`;
  if (lotPart(x)) add += `<button class="btn sm" data-ptk="${x.uid}">鑑定</button>`;
  if (x.age) add += `<button class="btn sm on" data-pta="${x.uid}">熟成${x.age.days}/${x.age.plan}日</button>`;
  else if (ageable(x).length) add += `<button class="btn sm" data-pta="${x.uid}">熟成</button>`;
  const info = [x.rem ? `未解体の残り ${Math.round(remWeight(x.rem))}g（取得済み：${(x.rem.taken || []).map(partLabel).join('・') || 'なし'}）` : '', x.ind ? `${x.ind.breed}${x.ind.grade && x.ind.grade !== '—' ? ' ' + x.ind.grade : ''}・${x.ind.origin}・${x.ind.no}` : '', I.mixOf ? '混在：' + I.mixOf : ''].filter(Boolean).join('　');
  if (info) h = h.replace('</div></div><div class="row">', `</div><div class="s" style="font-size:11px;opacity:.8">${esc(info)}</div></div><div class="row">`);
  const i = h.lastIndexOf('<button class="btn sm hot" data-del'); if (i >= 0 && add) h = h.slice(0, i) + add + h.slice(i);
  return h;
};
const _renderInvPT = renderInv;
renderInv = function (el) {
  _renderInvPT(el);
  el.querySelectorAll('[data-ptb]').forEach(b => b.onclick = () => { UI.btUid = +b.dataset.ptb; UI.btId = null; UI.btFrom = 'inv'; go('butcher'); });
  el.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { const [u, c] = b.dataset.sub.split(':'); subSplit(+u, c); save(); renderInv(el); });
  el.querySelectorAll('[data-ptk]').forEach(b => b.onclick = () => appraiseModal(+b.dataset.ptk, el));
  el.querySelectorAll('[data-pta]').forEach(b => b.onclick = () => ageModal(+b.dataset.pta, el));
};
const _ingAvailPT = ingAvail;
ingAvail = function (id) { const I = ING[id]; if (I && I.license && !S.tools[I.license]) return false; return _ingAvailPT(id); };

/* ---------- research notes (研究ノート) ---------- */
const RS_SP = [['beef', '牛'], ['beefO', '牛ホルモン'], ['pork', '豚'], ['porkO', '豚ホルモン'], ['chicken', '鶏'], ['chickenO', '鶏ホルモン'], ['game', 'ジビエ'], ['tuna', 'マグロ'], ['salmon', '鮭'], ['fish', '魚'], ['fugu', 'ふぐ'], ['crab', 'カニ'], ['squid', 'イカ'], ['scallop', 'ホタテ'], ['byp', '副産物']];
function suitOf(pd) { if (pd.toxic) return '食用不可（猛毒）'; if (pd.byp) return 'だし・スープ・脂'; if (pd.crunchy) return '炒め・焼き・和え物（コリコリ）'; if (pd.coll > .55) return '煮込み・スープ'; if (['tuna', 'fish', 'salmon', 'fugu', 'squid', 'scallop'].includes(pd.sp) && pd.tender > .7) return '刺身・寿司・焼き'; if (pd.tender > .78 && pd.fat > .2) return 'ステーキ・焼肉'; if (pd.tender > .75) return 'ロースト・カツ・低温調理'; if (pd.fat > .35) return '角煮・焼肉・炒め'; return '薄切り・炒め・ひき肉'; }
function renderResearch(el) {
  UI.rsTab = UI.rsTab || 'parts'; UI.rsSp = UI.rsSp || 'beef';
  const tabs = [['parts', '部位比較'], ['butcher', '解体する'], ['blog', '解体記録'], ['dish', '料理×部位'], ['aging', '熟成・挽き肉']];
  el.innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="eyebrow">研究ノート</div><h2 style="margin:0">部位研究・解体</h2></div><span class="muted" style="font-size:12px">解体Lv${specLv('kaitai')}・目利きLv${specLv('kantei')}${S.tools.license_fugu ? '・ふぐ免許' : ''}</span></div>
  <div class="row" style="margin-top:10px">${tabs.map(([k, n]) => `<button class="btn sm ${UI.rsTab === k ? 'on' : ''}" data-rt="${k}">${n}</button>`).join('')}</div><div id="rsBody" class="section"></div>`;
  el.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { UI.rsTab = b.dataset.rt; renderResearch(el); });
  const body = $('#rsBody'); const R = S.research;
  if (UI.rsTab === 'parts') {
    const list = Object.values(PARTS).filter(p => p.sp === UI.rsSp);
    const cell = (p, f, fmt) => { const r = R.parts[p.id]; if (r && r.lab) return fmt(p, r.lab, true); if (r && r.est) return fmt(p, null, false, r.est); return '<span class="muted">?</span>'; };
    const bar = (v, mx, c) => `<span style="display:inline-block;width:56px;height:7px;border-radius:9px;background:#0003;vertical-align:middle;overflow:hidden"><i style="display:block;height:100%;width:${clamp(v / mx, 0, 1) * 100}%;background:${c}"></i></span>`;
    body.innerHTML = `<div class="row">${RS_SP.map(([k, n]) => `<button class="btn sm ${UI.rsSp === k ? 'on' : ''}" data-rs="${k}">${n}</button>`).join('')}</div>
      <p class="muted" style="margin:6px 0">在庫の部位を「鑑定」すると推定値、「科学分析」すると実測値がここに記録されます。部位ごとの違いを比べて料理に活かそう。</p>
      <div class="tw"><table class="t"><thead><tr style="white-space:nowrap"><th></th><th>部位</th><th>脂肪</th><th>柔らかさ</th><th>コラーゲン</th><th>うま味</th><th>向く調理</th><th>相場/100g</th></tr></thead><tbody>${list.map(p => { const I = ING[p.id];
        const r = R.parts[p.id]; const lab = r && r.lab, est = r && r.est;
        const fat = lab ? `${bar(lab.fat, 50, '#f2c063')} ${lab.fat}%` : est ? `${bar(est.fat * 100, 50, '#c9a050')} 約${Math.round(est.fat * 100)}%` : '<span class="muted">?</span>';
        const ten = lab ? `${bar(80 - lab.shear, 72, '#8fd18f')} ${lab.shear}N` : est ? '★'.repeat(clamp(Math.round(est.ten * 5), 1, 5)) : '<span class="muted">?</span>';
        const col = lab ? `${bar(lab.coll, 2.4, '#b9a7ff')} ${lab.coll}%` : est ? (est.col > .5 ? '多い' : est.col > .25 ? '中' : '少') : '<span class="muted">?</span>';
        const um = lab ? `${lab.glu + lab.imp}mg` : '<span class="muted">' + (est ? '—' : '?') + '</span>';
        return `<tr><td>${I ? swHTML(p.id, 'width:30px;height:30px;border-radius:6px') : '☠'}</td><td style="white-space:nowrap"><b>${esc(p.lb)}</b>${R.parts[p.id] ? '' : ' <span class="pill">未鑑定</span>'}</td><td>${fat}</td><td>${ten}</td><td>${col}</td><td>${um}</td><td style="font-size:12px;min-width:8em">${suitOf(p)}</td><td class="num">${I && I.price ? yen(I.price * 100 / (I.buyQty || 100)) : '—'}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="section"><h3>2部位を比べる</h3><div class="row"><select id="cmpA">${list.filter(p => ING[p.id]).map(p => `<option value="${p.id}">${esc(p.lb)}</option>`).join('')}</select><span>vs</span><select id="cmpB">${list.filter(p => ING[p.id]).map((p, i) => `<option value="${p.id}" ${i === 1 ? 'selected' : ''}>${esc(p.lb)}</option>`).join('')}</select></div><div id="cmpOut"></div></div>`;
    body.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { UI.rsSp = b.dataset.rs; renderResearch(el); });
    const cmp = () => { const a = PARTS[$('#cmpA').value], b = PARTS[$('#cmpB').value]; if (!a || !b) return; const known = p => R.parts[p.id] && (R.parts[p.id].lab || R.parts[p.id].est);
      const rows = [['脂肪', 'fat', 50], ['柔らかさ', 'tender', 1], ['コラーゲン', 'coll', 1], ['うま味', 'umami', 1.6], ['繊維の強さ', 'grain', 1]];
      $('#cmpOut').innerHTML = (!known(a) || !known(b)) ? '<p class="muted">比較するには両方の部位を一度鑑定してください（在庫→鑑定）。</p>' : `<div class="score">${rows.map(([n, k, mx]) => { const va = k === 'fat' ? a.fat * 100 : a[k], vb = k === 'fat' ? b.fat * 100 : b[k]; return `<span>${n}</span><div class="tr" style="display:flex;gap:2px"><i style="width:${clamp(va / mx, 0, 1) * 50}%;background:#f2c063"></i><i style="width:${clamp(vb / mx, 0, 1) * 50}%;background:#8fb8ff"></i></div><span class="num">${k === 'fat' ? Math.round(va) + '/' + Math.round(vb) + '%' : r1(va) + '/' + r1(vb)}</span>`; }).join('')}</div><p class="muted" style="margin:0"><b style="color:#f2c063">■</b> ${esc(a.lb)}（${suitOf(a)}）　<b style="color:#8fb8ff">■</b> ${esc(b.lb)}（${suitOf(b)}）</p>`; };
    if ($('#cmpA')) { $('#cmpA').onchange = cmp; $('#cmpB').onchange = cmp; cmp(); }
  } else if (UI.rsTab === 'butcher') {
    const lots = S.inv.filter(l => ING[l.id] && ING[l.id].anat);
    body.innerHTML = `<p class="muted" style="margin:0">丸ごと・ブロックで仕入れて自分で解体すると、部位単品で買うより安く、骨や脂も手に入ります。精肉店・鮮魚店で購入できます。</p><div class="list">${lots.map(l => `<div class="item">${swHTML(l.id, 'width:40px;height:40px;border-radius:8px')}<div class="grow"><div class="t">${esc(ING[l.id].name)} ${l.rem ? `（残り${Math.round(remWeight(l.rem))}g）` : '×' + Math.round(l.amt)}</div><div class="s">${l.ind ? esc(`${l.ind.breed} ${l.ind.grade}・${l.ind.origin}・${l.ind.no}`) : ''}・約${ING[l.id].unitW}g・鮮度${Math.round(l.fresh)}</div></div><button class="btn sm pri" data-btg="${l.uid}">${l.rem ? '続きを解体' : '解体する'}</button></div>`).join('') || '<div class="muted">解体できる食材がありません</div>'}</div>
      <div class="section"><h3>仕入れ候補</h3><div class="list">${Object.values(ANAT).map(A => `<div class="item">${swHTML(A.id, 'width:34px;height:34px;border-radius:7px')}<div class="grow"><div class="t">${esc(ING[A.id].name)}</div><div class="s">${A.w}g・${(ING[A.id].shops || []).map(s => SHOPS[s] ? SHOPS[s].name : s).join('/')}・${Object.values(A.key).filter(k => PARTS[k] && !PARTS[k].byp && !PARTS[k].toxic).map(k => PARTS[k].lb).filter((v, i, a) => a.indexOf(v) === i).join('・')}${A.license && !S.tools[A.license] ? '・<b style="color:var(--hot)">要免許</b>' : ''}</div></div><b class="num">${yen(ING[A.id].price)}</b></div>`).join('')}</div></div>`;
    body.querySelectorAll('[data-btg]').forEach(b => b.onclick = () => { UI.btUid = +b.dataset.btg; UI.btFrom = 'research'; go('butcher'); });
  } else if (UI.rsTab === 'blog') {
    body.innerHTML = R.butchery.length ? `<div class="list">${R.butchery.map(r => `<div class="item"><div class="grow"><div class="t">${r.day}日目　${esc(r.item)} <span class="pill ${r.yield > 70 ? 'ok' : r.yield > 55 ? 'warn' : 'bad'}">歩留まり ${r.yield}%</span></div><div class="s">${esc(r.who)}・${r.mins || '—'}分・${r.total}g → 取得${r.meat}g${r.remain ? `／残り${r.remain}g` : ''}／廃棄${r.waste}g${r.toxic ? `／有毒${r.toxic}g` : ''}${r.ind ? `・${esc(r.ind.breed)} ${esc(r.ind.grade)}` : ''}</div><div class="s">${r.out.map(([n, g]) => `${esc(n)} ${g}g`).join('、')}</div></div></div>`).join('')}</div>` : '<p class="muted">まだ解体していません。</p>';
  } else if (UI.rsTab === 'dish') {
    const by = {}; for (const d of R.dishes) { (by[d.name] = by[d.name] || []).push(d); }
    body.innerHTML = Object.keys(by).length ? `<p class="muted" style="margin:0">同じ料理を部位を変えて作ると、どの部位が向いているか比べられます。</p>${Object.entries(by).map(([n, L]) => { const best = L.reduce((a, b) => b.total > a.total ? b : a); return `<div class="section"><h3>${esc(n)} <span class="muted" style="font-weight:400;font-size:12px">${L.length}回・最高${best.total}点</span></h3><div class="tw"><table class="t"><thead><tr><th>日</th><th>使った部位</th><th>総合</th><th>食感</th><th>味</th></tr></thead><tbody>${L.slice(0, 8).map(d => `<tr ${d === best ? 'style="background:rgba(242,192,99,.12)"' : ''}><td>${d.day}</td><td style="font-size:12px">${esc(d.parts || '—')}</td><td class="num">${d.total}</td><td class="num">${d.tex}</td><td class="num">${d.taste}</td></tr>`).join('')}</tbody></table></div></div>`; }).join('')}` : '<p class="muted">部位を使った料理を完成させると、ここに記録されます。</p>';
  } else {
    const lots = S.inv.filter(l => l.age);
    body.innerHTML = `<h3>熟成中</h3><div class="list">${lots.map(l => `<div class="item"><div class="grow"><div class="t">${esc(ING[l.id].name)} — ${AGE_T[l.age.type].name}</div><div class="s">${l.age.days}/${l.age.plan}日・${Math.round(l.amt)}g（目減り${Math.round(l.age.lost || 0)}g）${l.age.spoiled ? '・<b style="color:var(--hot)">異常あり</b>' : ''}</div></div><button class="btn sm" data-agm="${l.uid}">確認</button></div>`).join('') || '<div class="muted">熟成中の食材はありません（在庫の「熟成」から開始）</div>'}</div>
      <div class="section"><h3>熟成記録</h3><div class="list">${R.aging.map(a => `<div class="item"><div class="grow"><div class="t">${a.day}日目　${esc(a.name)}${a.spoiled ? ' <span class="pill bad">失敗</span>' : ''}</div><div class="s">${a.type}${a.days}日・${a.start}g → ${a.out}g（目減り${a.lost}g・トリミング${a.trim}g）</div></div></div>`).join('') || '<div class="muted">まだ記録がありません</div>'}</div></div>
      <div class="section"><h3>ひき肉・すり身の配合記録</h3><div class="list">${R.minces.map(m => `<div class="item"><div class="grow"><div class="t">${m.day}日目　${esc(m.name)}</div><div class="s">${m.g}g・脂肪約${m.fat}%・ロス${m.loss}g</div></div></div>`).join('') || '<div class="muted">キッチンのまな板で肉を選んで「ひき肉にする」と記録されます</div>'}</div></div>`;
    body.querySelectorAll('[data-agm]').forEach(b => b.onclick = () => ageModal(+b.dataset.agm, null));
  }
}

/* ---------- screens, hub, tools, endDay, migrate ---------- */
const _renderPT = render;
render = function () {
  if (typeof SCREEN_NAME !== 'undefined') Object.assign(SCREEN_NAME, { butcher: '解体', research: '部位研究・解体' });
  if (UI.screen === 'butcher' || UI.screen === 'research') {
    renderTop(); cv = null; $('#main').innerHTML = `<div class="scroll"><div class="wrap" id="scr"></div></div>`;
    (UI.screen === 'butcher' ? renderButcher : renderResearch)($('#scr')); return;
  }
  return _renderPT();
};
const _renderHubPT = renderHub;
renderHub = function (el) {
  _renderHubPT(el);
  const nav = document.querySelector('#hub .h-cards'); if (!nav) return;
  const n = S.inv.filter(l => ING[l.id] && ING[l.id].anat).length;
  const u = sprURL('pt_b_sirloin');
  nav.insertAdjacentHTML('beforeend', `<button class="h-card" data-go="research"><svg class="h-ico svg" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 30c2-12 12-20 24-20 3 0 5 3 4 6-2 9-12 16-24 16-3 0-5-1-4-2z"/><path d="M14 22c3 1 7 1 10-2"/><circle cx="27" cy="16" r="2"/></svg><span class="h-txt"><b>部位研究・解体</b><small>${n ? `解体待ち${n}件・` : ''}部位比較・熟成・目利き</small></span>${u ? `<img class="h-spr" src="${u}" alt="">` : ''}</button>`);
  nav.lastElementChild.onclick = () => go('research');
};
const _renderToolsPT = renderTools;
renderTools = function (el) {
  _renderToolsPT(el);
  const b = el.querySelector('[data-bg="license_fugu"]');
  if (b) b.onclick = () => { if (specLv('washoku') < 2) return toast('受験資格：和食・魚の下処理 Lv2 以上'); if (S.money < GEAR.license_fugu.price) return toast('所持金が足りません'); S.money -= GEAR.license_fugu.price; S.tools.license_fugu = true; toast('ふぐ処理師免許を取得した！ふぐの仕入れ・解体・提供が可能に'); save(); renderTop(); renderTools(el); };
  applyCap();
};
function applyCap() { if (typeof S !== 'undefined' && S) CAP.fridge = 9000 + (S.tools && S.tools.bigfridge ? 12000 : 0); }
const _migratePT = migrate;
migrate = function (s) {
  const r = _migratePT(s);
  r.research = r.research || {}; for (const k of ['parts']) r.research[k] = r.research[k] || {};
  for (const k of ['butchery', 'dishes', 'aging', 'minces', 'labs']) r.research[k] = r.research[k] || [];
  CAP.fridge = 9000 + (r.tools && r.tools.bigfridge ? 12000 : 0);
  return r;
};
const _finishDishPT = finishDish;
finishDish = function () {
  const r = _finishDishPT.apply(this, arguments);
  const ev = UI.lastEval; if (!ev || ev._ptLogged) return r; ev._ptLogged = true;
  const parts = ev.f && ev.f.parts || {}; const ents = Object.entries(parts).filter(([k]) => PARTS[k] && !PARTS[k].byp).sort((a, b) => b[1] - a[1]);
  const src0 = K().plate.pieces.some(p => p.ind && p.ind.farm);
  if (ents.length || src0) {
    const txt = ents.slice(0, 3).map(([k, g]) => `${(ING[k] || {}).name || PARTS[k].lb} ${Math.round(g)}g`).join('・');
    const src = [...new Set(K().plate.pieces.filter(p => p.ind && p.ind.farm).map(p => `自家産:${p.ind.breed}${p.ind.feed ? '/' + p.ind.feed.replace(/（.*）/, '') : ''}`))].slice(0, 2).join('・');
    S.research.dishes.unshift({ day: S.day, name: ev.match && ev.cls !== '創作料理' ? RECIPE[ev.match].name : ev.name, total: ev.total, tex: r1(ev.sub.texture), taste: r1(ev.sub.taste), parts: txt + (src ? `（${src}）` : '') });
    S.research.dishes.length = Math.min(S.research.dishes.length, 120);
    const host = document.querySelector('#modal .box p'); if (host) host.insertAdjacentHTML('beforebegin', `<p class="muted" style="margin:0;font-size:12px">使用部位：${esc(txt)}</p>`);
  }
  return r;
};
// pot: offer a braise wait when tough collagen-rich parts are simmering
const _potActsPT = typeof potExtraActions === 'function' ? potExtraActions : null;

/* ---------- part-centric recipes ---------- */
const PR = (id, name, genre, need, opt, steps, o = {}) => RECIPES.push(Object.assign({ id, name, genre, need, opt, steps, partLevel: true }, o));
PR('gyutan', '牛タン焼き', '焼肉・ホルモン', [N('b_tongue', 60, 'pan'), N('salt', .4)], ['pepper', 'lemon', 'negi', 'sesame'], ['牛タンの皮をむき、薄く切る', '塩こしょうをふる', '強火で両面をさっと焼く', 'レモン・ねぎ塩を添える'], { spec: 'kaitai', chk: f => (f.ingG.b_tongue ? 1 : .5) });
PR('yakiniku', '焼肉盛り合わせ', '焼肉・ホルモン', [N('b_harami|b_kainomi|b_zabuton|b_misuji|b_ichibo|b_tomosankaku|b_bara|b_sirloin|b_ribloin|b_chuckloin|b_rump|b_karubi|b_nakaochi', 80, 'pan'), N('soy|salt', 3)], ['sugar', 'garlic', 'sesame', 'negi', 'mirin', 'pepper', 'b_tongue', 'b_liver', 'b_mino', 'b_heart'], ['部位ごとに焼き方を変えて切る（繊維を断つ）', 'タレ（醤油・砂糖・にんにく・ごま）を用意', '熱した鉄板で部位ごとに焼く', 'タレまたは塩で'], { spec: 'kaitai', chk: f => clamp(Object.keys(f.parts || {}).filter(k => /^b_/.test(k)).length / 3, .4, 1) });
PR('motsuni', 'もつ煮込み', '焼肉・ホルモン', [N('b_mino|b_giara|b_senmai|p_shiro|p_gatsu|p_kobukuro|b_heart|p_heart|b_horumon', 80, 'boil'), N('miso|soy', 6)], ['negi', 'daikon', 'carrot', 'ginger', 'sugar', 'mirin', 'chili'], ['もつを下茹でして臭みを抜く', '大根・にんじんと一緒に煮る', '味噌・砂糖で味付けしてじっくり煮込む', 'ねぎ・七味を添える'], { spec: 'kaitai', chk: f => clamp(f.braise / 2400, .3, 1) });
PR('tailsoup', 'テールスープ', '焼肉・ホルモン', [N('b_tail|b_shank|b_neck', 100, 'boil'), N('salt', .6)], ['negi', 'ginger', 'garlic', 'pepper', 'sesame', 'gara_beef'], ['テールを下茹でしてアクを抜く', '香味野菜と弱火で長時間煮込む', '塩で味を調える', 'ねぎを散らす'], { chk: f => clamp(f.braise / 5400, .2, 1) });
PR('gyusujini', '牛すじ・スネ肉の煮込み', '和食', [N('b_shank|b_neck|b_ude|b_tail|b_suji', 100, 'boil'), N('soy|miso', 6), N('sugar|mirin', 4)], ['daikon', 'ginger', 'negi'], ['スネ肉を下茹でする', '大根と煮汁で1時間以上煮込む', '柔らかくなったら味を含ませる'], { chk: f => clamp(f.braise / 5400, .2, 1) });
PR('tebichi', 'てびち（豚足の煮付け）', '和食', [N('p_tonsoku', 150, 'boil'), N('soy', 6), N('sugar|mirin', 5)], ['konbu', 'daikon', 'ginger', 'negi'], ['豚足を下茹でして臭みとアクを抜く', '昆布・大根と一緒に、ことこと1時間半ほど煮る', '醤油・砂糖で味をつけ、とろとろになるまで煮含める', '生姜・ねぎを添える'], { spec: 'kaitai', chk: f => clamp(f.braise / 5400, .2, 1) });
PR('ashitebichi', '足てびち汁（豚足の汁）', '和食', [N('p_tonsoku', 120, 'boil'), N('salt|soy', 3)], ['konbu', 'daikon', 'ginger', 'negi', 'katsuobushi'], ['豚足を下茹でしてアクを抜く', '昆布と水で弱火のまま長く煮る', '大根を入れてやわらかくなるまで煮る', '塩・醤油で味を調え、ねぎ・生姜を添える'], { spec: 'kaitai', chk: f => clamp(f.braise / 5400, .2, 1) });
PR('yakitori', '焼き鳥', '和食', [N('c_momo|c_mune|c_seseri|c_bonjiri|c_sunagimo|c_heart|c_liver|c_tebanaka|c_sasami|c_kawa|c_senaka|c_mix', 80, 'pan|oven'), N('soy|salt', 3)], ['negi', 'mirin', 'sugar', 'pepper', 'chili'], ['部位ごとに一口大に切る', 'ねぎと交互に串を打つ', '焼きながらタレ（または塩）', '中心まで火を通す'], { chk: f => clamp(Object.keys(f.parts || {}).filter(k => /^c_/.test(k)).length / 2, .5, 1) });
PR('tebasakikara', '手羽先の唐揚げ', '和食', [N('c_tebasaki|c_tebamoto|c_tebanaka', 100, 'fry'), N('soy|salt', 3)], ['pepper', 'sugar', 'mirin', 'katakuri', 'flour', 'sesame', 'garlic'], ['手羽先に下味をつける', '粉をまぶして二度揚げ', '甘辛ダレをからめ、こしょう・ごま'], {});
PR('sunagimo', '砂肝のにんにく炒め', '和食', [N('c_sunagimo', 60, 'pan'), N('garlic', 3)], ['salt', 'pepper', 'oil', 'negi', 'butter'], ['砂肝の銀皮を取り、切り込みを入れる', 'にんにくを油で香りを出す', '砂肝を強火で炒め、塩こしょう'], {});
PR('rebaitame', 'レバー炒め', '中華', [N('p_liver|c_liver|b_liver', 60, 'pan'), N('soy|oystersauce', 4)], ['negi', 'moyashi', 'garlic', 'ginger', 'sugar', 'katakuri'], ['レバーを牛乳か水にさらして臭みを抜く', '下味をつけて片栗粉をまぶす', '強火で炒めて野菜を加える', '中心まで火を通す'], {});
PR('hirekatsu', 'ヒレカツ', '洋食', [N('p_fillet|b_fillet', 100, 'fry'), N('panko', 8), N('egg|flour', 6)], ['salt', 'pepper', 'cabbage', 'sauce'], ['ヒレを厚めに切り、たたいて形を整える', '小麦粉・卵・パン粉をつける', '170℃でじっくり揚げる', 'キャベツを添えて'], {});
PR('harasuyaki', 'ハラス焼き', '和食', [N('s_harasu', 80, 'pan|oven'), N('salt', .4)], ['lemon', 'daikon', 'soy'], ['ハラスに塩をふり、水気を拭く', '皮目からこんがり焼く', '大根おろしを添える'], {});
PR('kamayaki', 'カマの塩焼き', '和食', [N('t_kama|s_kama', 100, 'oven|pan'), N('salt', .5)], ['lemon', 'daikon', 'soy'], ['カマに塩をふって置く', '皮目から焼き、脂を落とす', 'レモン・大根おろしを添える'], {});
PR('negitoro2', '中落ちのネギトロ丼', '和食', [N('t_nakaochi|t_chutoro|t_otoro', 60, 'raw'), N('rice', 100)], ['negi', 'soy', 'nori', 'wasabi'], ['中落ちをスプーンでこそげる', '細かくたたいてねぎを混ぜる', 'ご飯にのせ、のりを散らす'], {});
PR('tessa', 'ふぐ刺し（てっさ）', 'ふぐ料理', [N('fg_mi', 40, 'raw')], ['negi', 'soy', 'vinegar', 'lemon', 'daikon', 'chili', 'fg_skin'], ['ふぐの身を一晩寝かせる', '薄造り（透けるほど薄く）に引く', '皿に花のように並べる', 'ポン酢・もみじおろし'], { chk: f => f.raw && f.raw.cutOf && f.raw.cutOf.fg_mi ? 1 : .7 });
PR('tecchiri', 'てっちり（ふぐ鍋）', 'ふぐ料理', [N('fg_mi|fg_ara', 80, 'boil'), N('hakusai|negi|tofu|shiitake', 50, 'boil')], ['soy', 'vinegar', 'fg_skin', 'fg_shirako'], ['昆布だしを張る', 'アラから煮て、身・野菜を加える', 'ポン酢で', '〆は雑炊'], {});
PR('kanimiso', 'カニ味噌の甲羅焼き', '和食', [N('k_miso', 25, 'pan|oven')], ['k_kata', 'k_leg', 'negi', 'egg', 'miso'], ['甲羅にカニ味噌とほぐし身を入れる', '直火またはオーブンでふつふつするまで焼く'], {});
PR('shiokara2', 'イカの塩辛（自家製）', '和食', [N('i_dou', 40, 'raw'), N('i_wata', 8), N('salt', 1)], ['ginger', 'mirin'], ['ワタに塩をして一晩置く', '胴を細切りにする', 'ワタと和えて寝かせる'], {});
PR('tsumirejiru', 'つみれ汁', '和食', [N('surimi', 50, 'boil'), N('miso|soy', 6)], ['negi', 'ginger', 'daikon', 'carrot', 'aburaage'], ['すり身に生姜・ねぎを混ぜる', '煮立っただしにスプーンで落とす', '浮いてきたら味噌を溶く'], {});
PR('satsumaage', 'さつま揚げ', '和食', [N('surimi', 80, 'fry')], ['carrot', 'negi', 'sugar', 'salt', 'katakuri', 'ginger'], ['すり身に野菜を混ぜて成形', '160℃でじっくり揚げる'], {});
PR('basashi', '馬刺し', '和食', [N('g_horse', 50, 'raw')], ['soy', 'ginger', 'garlic', 'negi'], ['冷凍処理済みの馬肉を半解凍で薄く切る', '生姜・にんにく醤油で'], {});
PR('shikaroast', '鹿肉のロースト', 'ジビエ', [N('g_deer_loin|g_deer_momo|g_kangaroo|g_ostrich', 100, 'oven|pan'), N('salt', .5)], ['pepper', 'garlic', 'butter', 'oliveoil'], ['常温に戻し塩こしょう', '表面を焼き固める', '低温のオーブンで中心75℃に', '休ませてから切る'], { spec: 'kaitai' });
PR('botannabe', 'ぼたん鍋（猪鍋）', 'ジビエ', [N('g_boar_bara|g_boar_momo', 80, 'boil'), N('miso', 8), N('hakusai|negi|shiitake|daikon', 40, 'boil')], ['sugar', 'mirin', 'tofu', 'ginger'], ['猪肉を薄切りにして牡丹のように盛る', '味噌仕立ての鍋に野菜', '猪肉を入れてよく煮る'], {});
PR('buriteri', 'ぶりの照り焼き', '和食', [N('n_buri', 80, 'pan'), N('soy', 6), N('mirin|sugar', 5)], ['salt', 'ginger'], ['ぶりに塩をして水気を拭く', '両面を焼いて余分な脂を拭く', 'タレを煮からめる'], {});
PR('katsuotataki', 'カツオのたたき', '和食', [N('n_katsuo', 80, 'pan|raw')], ['salt', 'garlic', 'negi', 'ginger', 'soy', 'vinegar', 'lemon'], ['カツオのさくの表面だけを強火で焼く', '氷水で締めて厚めに切る', '薬味とポン酢で'], { chk: f => f.raw && f.raw.meth.n_katsuo && f.raw.meth.n_katsuo.has('pan') ? 1 : .6 });
PR('hokkeyaki', '焼きホッケ', '和食', [N('n_hokke', 100, 'pan|oven')], ['daikon', 'lemon', 'soy'], ['開きホッケを皮目から焼く', '大根おろしを添える'], {});
NR('sashimimori', '刺身の盛り合わせ', '和食', [N('tuna|chutoro|otoro|salmon|tai|aji|n_buri|n_katsuo|squid|scallop|kinmedai|g_horse', 60, 'raw')], ['soy', 'wasabi', 'daikon', 'kyuri', 'tuna', 'chutoro', 'otoro', 'salmon', 'tai', 'n_buri', 'n_katsuo', 'squid', 'scallop', 'ikura', 'uni'], ['さくを繊維を断つ向きに引き切りする', '厚みをそろえて切る', 'つまと一緒に盛り、わさび醤油で'], { chk: f => clamp(Object.keys(f.ingG).filter(k => ['tuna', 'chutoro', 'otoro', 'salmon', 'tai', 'aji', 'n_buri', 'n_katsuo', 'squid', 'scallop', 'kinmedai'].includes(k)).length / 2, .6, 1) });
for (const r of RECIPES) RECIPE[r.id] = r;
Object.assign(RECIPE_SPR, { tebichi: 'dd_beefstew', ashitebichi: 'ud_tailsoup', sashimimori: 'f_sashimi', gyutan: 'pt_b_tongue', yakiniku: 'pt_b_harami', motsuni: 'dd_beefstew', tailsoup: 'dd_potaufeu', gyusujini: 'dd_beefstew', yakitori: 'dd_teriyaki', tebasakikara: 'dd_karaage', sunagimo: 'pt_c_sunagimo', rebaitame: 'dd_hoikoro', hirekatsu: 'n_fried', harasuyaki: 'dd_salmongrill', kamayaki: 'pt_fp_kama', negitoro2: 'dd_s_negitoro', tessa: 'f_sashimi', tecchiri: 'dd_bouilla', kanimiso: 'pt_s_kani', shiokara2: 'pt_s_shiokara', tsumirejiru: 'dd_zosui', satsumaage: 'n_fried', basashi: 'pt_g_horse', shikaroast: 'dd_roastpork', botannabe: 'dd_beefstew', buriteri: 'dd_teriyaki', katsuotataki: 'pt_f_katsuo', hokkeyaki: 'pt_f_hokke' });

/* ---------- 寿司台：モックアップの和風カウンター＋巻きす ---------- */
const _drawSushiStationMK = drawSushiStation;
drawSushiStation = function (g, t) {
  if (!kOK('su_mat') || !kOK('su_bd') || !kOK('su_wood')) return _drawSushiStationMK(g, t);
  ensureSushiKitchen(); const G = geo('sushi'); const s = G.s; const X = K().sushi;
  const wi = KI.su_wood, wh = wi.naturalHeight * CW / wi.naturalWidth;
  for (let y = 0; y < CH; y += wh - 1) g.drawImage(wi, 0, y, CW, wh);
  const bi = KI.su_bd, bh = bi.naturalHeight * CW / bi.naturalWidth; g.drawImage(bi, 0, 0, CW, bh);
  const v = g.createRadialGradient(CW / 2, CH * .55, Math.min(CW, CH) * .25, CW / 2, CH / 2, Math.max(CW, CH) * .8);
  v.addColorStop(0, 'rgba(255,170,80,.06)'); v.addColorStop(1, 'rgba(10,4,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, CW, CH);
  g.save(); g.translate(G.cx, G.cy);
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18 * s; g.shadowOffsetY = 9 * s;
  g.drawImage(KI.su_mat, -226 * s, -146 * s, 452 * s, 292 * s); g.shadowColor = 'transparent';
  drawPiecesTop(g, X.pieces, s, 1, 'best');
  g.restore();
  pressTick(1 / 60);
};
const _geoSU = geo;
geo = function (st) {
  if (st === 'sushi' && typeof KI !== 'undefined' && kOK('su_bd')) {
    const bh = CW * 258 / 881; const top = Math.min(bh * .74, CH * .3);
    const s = Math.min((CW - 10) / 456, (CH - top - 10) / 296); return { cx: CW / 2, cy: top + (CH - top) / 2, s, ky: 1 };
  }
  return _geoSU(st);
};

/* ---------- Ver.2.0 追加：子部位・対応食材の拡充 ---------- */
PT('b_chateau', '牛シャトーブリアン', 'シャトーブリアン', 'beef', { fat: .08, tender: 1.08, coll: .03, umami: 1, grain: .2, price: 2800 });
PT('b_ribcap', '牛リブキャップ（かぶり）', 'リブキャップ', 'beef', { fat: .4, tender: .8, coll: .15, umami: 1.2, grain: .3, price: 1500 });
PT('t_jabara', '大トロ（蛇腹）', '蛇腹', 'tuna', { fat: .46, tender: .97, coll: .08, umami: 1.3, grain: .1, price: 3200, alias: 'otoro', col: '#f4bcc0' });
PT('g_lamb_rack', 'ラムラック（骨付きロース）', 'ラムロース', 'game', { fat: .22, tender: .82, coll: .12, umami: 1.05, grain: .3, price: 900, prof: 'beef', taste: [0, 0, 0, 0, 0, 0, 0, .8] });
PT('g_lamb_leg', 'ラムもも', 'ラムもも', 'game', { fat: .1, tender: .6, coll: .25, umami: 1.05, grain: .5, price: 500, prof: 'beef', taste: [0, 0, 0, 0, 0, 0, 0, .8] });
PT('g_boar_loin', '猪ロース', '猪ロース', 'game', { fat: .28, tender: .62, coll: .2, umami: 1.2, grain: .4, price: 1100, alias: 'pork' });
PT('g_duck_momo', '鴨もも', '鴨もも', 'game', { fat: .2, tender: .5, coll: .35, umami: 1.2, grain: .4, price: 700, prof: 'beef', alias: 'duck' });
PT('tako_ashi', 'タコの足', '足', 'squid', { fat: .01, tender: .35, coll: .5, umami: 1.1, grain: .3, price: 300, alias: 'octopus', col: '#c86a6a' });
PT('tako_atama', 'タコの頭', '頭', 'squid', { fat: .01, tender: .45, coll: .4, umami: 1, grain: .2, price: 150, alias: 'octopus', col: '#c87a70', sashimi: 0 });
PT('tara_shirako', '真ダラの白子', '白子', 'fish', { fat: .05, tender: .98, coll: .02, umami: 1.3, grain: 0, price: 800, col: '#f6f0e8', sashimi: 0 });
Object.assign(ING_SPR, { b_chateau: 'ubw_fillet', b_ribcap: 'ubw_ribloin', t_jabara: 'pt_f_otoro', g_lamb_rack: 'pt_g_lamb', g_lamb_leg: 'pt_g_lamb', g_boar_loin: 'pt_g_boar_bara', g_duck_momo: 'pt_g_duck', tako_ashi: 'pt_s_tako', tako_atama: 'pt_s_tako', tara_shirako: 'pt_fp_shirako' });
AN('lamb_half', 'ラム 半丸', 'game', { w: 9000, price: 16000, shops: ['butcher', 'luxury'], icon: 'pt_g_lamb',
  map: [' NNSSSSRRRRRRRRRRLLLLLLLL ', 'NNNSSSSRRRRRRRRRRLLLLLLLLL', 'NNNSSSSBBBBBBBBBBLLLLLLLLL', ' NNSSSSFFFFFFFFFFLLLLLLLL ', '   SSS  FFFFFFFF   LLLL   '], key: { N: 'g_lamb', S: 'g_lamb', R: 'g_lamb_rack', L: 'g_lamb_leg', B: 'gara_beef', F: 'w_beeffat' }, th: { B: 1, F: .5 } });
AN('deer_half', 'エゾ鹿 半丸', 'game', { w: 14000, price: 22000, shops: ['butcher', 'luxury'], icon: 'pt_g_deer_loin',
  map: [' NNLLLLLLLLLLLMMMMMMMM ', 'NNNLLLLLLLLLLLMMMMMMMMM', 'NNNBBBBBBBBBBBMMMMMMMMM', ' NNAAAAAAAAAAA MMMMMMM ', '   AAAAAAAAAA   MMMM   '], key: { N: 'g_deer_bara', L: 'g_deer_loin', M: 'g_deer_momo', A: 'g_deer_bara', B: 'gara_beef' }, th: { B: 1 } });
AN('boar_half', '猪 半丸', 'game', { w: 16000, price: 24000, shops: ['butcher', 'luxury'], icon: 'pt_g_boar_bara',
  map: [' NNLLLLLLLLLLLMMMMMMMM ', 'NNNLLLLLLLLLLLMMMMMMMMM', 'NNNBBBBBBBBBBBMMMMMMMMM', ' NNAAAAAAAAAAA MMMMMMM ', '   FFFFFFFFFF   MMMM   '], key: { N: 'g_boar_bara', L: 'g_boar_loin', M: 'g_boar_momo', A: 'g_boar_bara', B: 'gara_pork', F: 'w_porkfat' }, th: { B: 1, F: .6 } });
AN('duck_whole', '合鴨 一羽', 'game', { w: 2400, price: 4200, shops: ['butcher', 'luxury'], icon: 'pt_g_duck',
  map: ['   GGGG   ', ' LLLLLLLL ', ' LLLLLLLL ', ' GGGGGGGG ', 'MMMGGGGMMM', 'MMMGWWGMMM', ' MM GG MM '], key: { G: 'gara_chicken', L: 'g_duck', M: 'g_duck_momo', W: 'WASTE' }, th: { G: 1.1 } });
AN('tako_whole', 'マダコ 一杯（生）', 'squid', { w: 1500, price: 2600, shops: ['fishmonger'], icon: 'pt_s_tako',
  map: ['  HHHHHH  ', ' HHHWWHHH ', '  HHHHHH  ', 'AAAAAAAAAA', 'AAAAAAAAAA', 'A A A A A '], key: { H: 'tako_atama', W: 'WASTE', A: 'tako_ashi' }, th: { W: .6 } });
AN('tara_whole', '真ダラ 一尾', 'fish', { w: 3500, price: 3800, shops: ['fishmonger'], icon: 'pt_f_tara',
  map: [' HHHHKKSSSSSSSSSSSSSSSSSTTT ', 'HHHHHKKSSSSSSSSSSSSSSSSSTTTT', 'HHHHHKKBBBBBBBBBBBBBBBBBTTTT', 'HHHHHKKSSSSQQQQWWWSSSSSSTTT ', ' HHHHKKSSSSSSSSSSSSSSSTT    '], key: { H: 'ara', K: 'ara', S: 'n_tara', B: 'ara', T: 'ara', Q: 'tara_shirako', W: 'WASTE' }, th: { T: .5, W: .7, B: .8 } });
/* ranch & aquaculture artwork from the user-provided mockups */
// 野菜（切る前・シート）
Object.assign(ING_SPR, { onion: 'uw_onion', carrot: 'uw_carrot', potato: 'uw_potato', satsumaimo: 'uw_satsumaimo', daikon: 'uw_daikon', kabu: 'uw_kabu', cabbage: 'uw_cabbage', hakusai: 'uw_hakusai', lettuce: 'uw_lettuce', kyuri: 'uw_kyuri', tomato: 'uw_tomato', nasu: 'uw_nasu', zucchini: 'uw_zucchini', broccoli: 'uw_broccoli', cauliflower: 'uw_cauliflower', spinach: 'uw_spinach', komatsuna: 'uw_komatsuna', negi: 'uw_negi', nira: 'uw_nira', garlic: 'uw_garlic', ginger: 'uw_ginger', parsley: 'uw_parsley', shiso: 'uw_shiso' });
RECIPE.rebaitame.opt.push('nira'); RECIPE.sashimimori.opt.push('shiso'); RECIPE.ramen.opt.push('nira');
// かぶ・ニラ・大葉・パプリカ・ピーマン（シート）
Object.assign(ING_SPR, { kabu: 'uk_kabu_whole', paprika: 'uk_r_whole', paprika_y: 'uk_y_whole', piman: 'uk_g_whole' });
{ const V = (id, m) => { CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); };
  V('kabu', { '*': 'uk_kabu_kushi', 'ぶつ切り': 'uk_kabu_kushi', '大きめの角切り': 'uk_kabu_kushi', '薄切り': 'uk_kabu_usu', '輪切り': 'uk_kabu_hangetsu', '角切り': 'uk_kabu_kaku', '細切り': 'uk_kabu_hoso', '千切り': 'uk_kabu_hoso', 'みじん切り': 'uk_kabu_suri' });
  V('nira', { '*': 'uk_nira_zaku', 'ぶつ切り': 'uk_nira_zaku', '角切り': 'uk_nira_zaku', '大きめの角切り': 'uk_nira_half', '輪切り': 'uk_nira_koguchi', 'みじん切り': 'uk_nira_koguchi', '細切り': 'uk_nira_hoso', '千切り': 'uk_nira_hoso', '薄切り': 'uk_nira_naname' });
  V('shiso', { '*': 'uk_shiso_chigiru', '千切り': 'uk_shiso_sen', '細切り': 'uk_shiso_sen', 'みじん切り': 'uk_shiso_mijin' });
  V('paprika', { '*': 'uk_r_ran', '千切り': 'uk_r_hoso', '細切り': 'uk_r_stick', '角切り': 'uk_r_kaku', '輪切り': 'uk_r_wa', '薄切り': 'uk_r_wa', 'ぶつ切り': 'uk_r_ran', '大きめの角切り': 'uk_r_ran', 'みじん切り': 'uk_r_kaku' }); V('paprika_y', { '*': 'uk_y_ran', '千切り': 'uk_y_hoso', '細切り': 'uk_y_stick', '角切り': 'uk_y_kaku', '輪切り': 'uk_y_wa', '薄切り': 'uk_y_wa', 'ぶつ切り': 'uk_y_ran', '大きめの角切り': 'uk_y_ran', 'みじん切り': 'uk_y_kaku' }); V('piman', { '*': 'uk_g_ran', '千切り': 'uk_g_hoso', '細切り': 'uk_g_stick', '角切り': 'uk_g_kaku', '輪切り': 'uk_g_wa', '薄切り': 'uk_g_wa', 'ぶつ切り': 'uk_g_ran', '大きめの角切り': 'uk_g_ran', 'みじん切り': 'uk_g_kaku' }); }
// 握ったシャリ・にぎり寿司の絵（ユーザーの絵）
const NIGIRI_SPR = { otoro: 'ub_nigiri_otoro', tuna: 'ub_nigiri_tuna', squid: 'ub_nigiri_squid', i_dou: 'ub_nigiri_squid', salmon: 'ub_nigiri_salmon', saba: 'ub_nigiri_saba' };
function sushiSprKey(S2) {
  if (S2.stage === 'ball') return 'ub_shari';
  const t = S2.tops || [];
  if (S2.stage === 'gunkan' && t.length >= 1) return { tuna: 'us_tuna_gunkan', chutoro: 'us_tuna_gunkan', salmon: 'us_salmon_gunkan' }[t[0]] || null;
  if (S2.stage !== 'nigiri' || t.length !== 1 || S2.nori) return null;
  const f = t[0] === 'i_dou' ? 'squid' : t[0];
  if ((S2.aburi || 0) > .1) return { otoro: 'us_otoro_aburi', salmon: 'us_salmon_aburi', saba: 'us_saba_aburi' }[f] || null;
  const th = S2.topTh || 7;   // ネタの厚み（mm）：6mm より薄い・11mm 以上で絵を変える
  const thin = { tuna: 'us_tuna_usu', otoro: 'us_otoro_usu', squid: 'us_squid_hoso', salmon: 'us_salmon_sogi', saba: 'us_saba_sogi' };
  const thick = { tuna: 'us_tuna_atsu', otoro: 'us_otoro_atsu', squid: 'us_squid_tanzaku', salmon: 'us_salmon_atsu', saba: 'us_saba_atsu' };
  if (th < 6 && thin[f]) return thin[f];
  if (th >= 11 && thick[f]) return thick[f];
  return NIGIRI_SPR[t[0]] || null;
}
// 切る前の刺身用のさく（ユーザーの絵）・マグロの切り付け
Object.assign(ING_SPR, { tuna: 'us_tuna_blk', otoro: 'us_otoro_blk', i_dou: 'us_squid_blk', salmon: 'us_salmon_blk' });
CUT_SPR.tuna = Object.assign({}, CUT_SPR.tuna || {}, { '切り付け': 'us_tuna_sashimi' });
const _drawSushiU = drawSushi;
drawSushi = function (g, p, s, w, h, R, br) {
  const key = sushiSprKey(p.sushi); const c = key && sprCanvas(key);
  if (!c) return _drawSushiU(g, p, s, w, h, R, br);
  const k = Math.min(w / c.width, h / c.height) * 1.12; const dw = c.width * k, dh = c.height * k;
  g.drawImage(c, -dw / 2, -dh / 2, dw, dh);
};
// 鶏もも肉・豚バラ薄切りも、ユーザーの絵に（鶏ももは部位の絵、豚バラ薄切りは豚の薄切りの絵）
ING_SPR.chicken = 'uc_momo'; ING_SPR.pork = 'up_usugiri';
CUT_SPR.chicken = { '*': 'ucc_momo', 'みじん切り': 'chicken_mince' };
// 長ねぎの輪切り・小口切り、うに（ユーザーの絵）
CUT_SPR.negi = Object.assign({}, CUT_SPR.negi, { '輪切り': 'uv_negi_wa', '薄切り': 'uv_negi_wa' });
ING_SPR.uni = 'ut_uni';
// 野菜の切ったあと（ユーザーの絵：トマト・玉ねぎ・じゃがいも・キャベツ・きゅうり・レタス・ピーマン）
const _cutU = (id, m) => { CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); };
_cutU('tomato', { '千切り': 'uv_tm_sen', 'みじん切り': 'uv_tm_mince', '輪切り': 'uv_tm_wa', '細切り': 'uv_tm_hoso' });
_cutU('onion', { '輪切り': 'uv_onion_wa' });
_cutU('potato', { 'みじん切り': 'uv_potato_mince', '薄切り': 'uv_potato_usu', '輪切り': 'uv_potato_usu' });
_cutU('cabbage', { '薄切り': 'uv_cabbage_usu' });
_cutU('kyuri', { '千切り': 'uv_cuke_sen', 'みじん切り': 'uv_cuke_mince', '角切り': 'uv_cuke_mince', '細切り': 'uv_cuke_hoso' });
_cutU('lettuce', { '千切り': 'uv_lettuce_sen', 'みじん切り': 'uv_lettuce_mince', '薄切り': 'uv_lettuce_usu', '細切り': 'uv_lettuce_hoso' });
_cutU('piman', { '薄切り': 'uv_piman_usu' });
// 野菜2・魚介の切ったあと（ユーザーの絵）
{
  const V3 = k => 'uv3_' + k, SF = k => 'usf_' + k;
  const sen = '千切り', min = 'みじん切り', usu = '薄切り', wa = '輪切り', hoso = '細切り', bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', ki = '切り付け';
  const M = {
    hakusai: { [min]: V3('hakusai_mince'), [usu]: V3('hakusai_usu') },
    nasu: { [sen]: V3('nasu_sen'), [min]: V3('nasu_mince'), [hoso]: V3('nasu_hoso') },
    paprika: { [usu]: V3('papr_usu') }, paprika_y: { [usu]: V3('papy_usu') },
    zucchini: { [usu]: V3('zuc_usu'), [wa]: V3('zuc_usu'), [hoso]: V3('zuc_hoso') },
    broccoli: { [sen]: V3('bro_sen'), [min]: V3('bro_mince'), [usu]: V3('bro_usu'), [hoso]: V3('bro_hoso') },
    cauliflower: { [sen]: V3('cau_sen'), [min]: V3('cau_mince'), [usu]: V3('cau_usu'), [hoso]: V3('cau_hoso') },
    toumorokoshi: { [sen]: V3('corn_sen'), [min]: V3('corn_mince'), [usu]: V3('corn_usu'), [wa]: V3('corn_usu'), [hoso]: V3('corn_hoso') },
    spinach: { [min]: V3('spin_mince'), [usu]: V3('spin_usu'), [hoso]: V3('spin_hoso') },
    komatsuna: { [min]: V3('komatsu'), [usu]: V3('komatsu'), [hoso]: V3('komatsu') },
    kabocha: { [usu]: V3('kabo_usu'), [hoso]: V3('kabo_hoso') },
    fukinoto: { [usu]: V3('fuki_usu') },
    satsumaimo: { [sen]: V3('sat_sen'), [min]: V3('sat_mince'), [usu]: V3('sat_usu'), [wa]: V3('sat_usu'), [hoso]: V3('sat_hoso') },
    kabu: { [usu]: V3('kabu_usu') },
    avocado: { [usu]: V3('avo_usu'), [hoso]: V3('avo_hoso') },
    shrimp: { [bu]: SF('ebi_butsu'), [ka]: SF('ebi_kaku'), [ok]: SF('ebi_kaku'), [ki]: SF('ebi_kiri') },
    squid: { [bu]: SF('ika_butsu'), [ka]: SF('ika_butsu'), [ok]: SF('ika_butsu'), [ki]: SF('ika_kiri'), [usu]: SF('ika_wa'), [wa]: SF('ika_wa'), [hoso]: SF('ika_hoso') },
    salmon: { [bu]: SF('sake_butsu'), [ka]: SF('sake_kaku'), [ok]: SF('sake_butsu'), [ki]: SF('sake_kiri') },
    scallop: { [bu]: SF('hota_butsu'), [ka]: SF('hota_kaku'), [ok]: SF('hota_butsu'), [ki]: SF('hota_kiri') },
    tuna: { [bu]: SF('maguro_butsu'), [ka]: SF('maguro_kaku'), [ok]: SF('maguro_butsu'), [ki]: SF('maguro_kiri'), [hoso]: SF('maguro_hoso') },
    kani: { [bu]: SF('kani_butsu'), [ka]: SF('kani_kaku'), [ok]: SF('kani_butsu'), [ki]: SF('kani_kiri') },
    otoro: { [bu]: SF('otoro_butsu'), [ka]: SF('otoro_kaku'), [ok]: SF('otoro_butsu'), [ki]: SF('otoro_kiri') },
    chutoro: { [bu]: SF('chutoro_kaku'), [ka]: SF('chutoro_kaku'), [ok]: SF('chutoro_kaku'), [ki]: SF('chutoro_kiri') },
    octopus: { [bu]: SF('tako_butsu'), [ka]: SF('tako_ookaku'), [ok]: SF('tako_ookaku'), [ki]: SF('tako_kiri'), [hoso]: SF('tako_hoso') },
    mentaiko: { [bu]: SF('mentai_butsu'), [ka]: SF('mentai_kaku'), [ok]: SF('mentai_butsu'), [ki]: SF('mentai_kiri') },
    anago: { [bu]: SF('anago_butsu'), [ka]: SF('anago_kaku'), [ok]: SF('anago_butsu'), [ki]: SF('anago_kiri'), [hoso]: SF('anago_hoso') }
  };
  for (const [id, m] of Object.entries(M)) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}
// 肉・加工品・チーズ・パン・豆腐・海藻・キノコ・香味野菜など、切ったあと（ユーザーの絵）
{
  const bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', usu = '薄切り', hoso = '細切り', sen = '千切り', wa = '輪切り', min = 'みじん切り', ki = '切り付け';
  const R4 = k => ({ [bu]: k + '1', [ok]: k + '1', [ka]: k + '2', [usu]: k + '3', [hoso]: k + '4' });
  const B4 = r => { const k = 'um2_b' + r + '_'; return { [bu]: k + '1', [ok]: k + '1', [ka]: k + '2', [usu]: k + '3', [hoso]: k + '4' }; };
  const G = {};
  const set = (ids, m) => { for (const id of ids) G[id] = Object.assign(G[id] || {}, m); };
  set(['pork', 'p_bara', 'p_tontoro'], R4('um1_pbara'));
  set(['p_loin', 'p_chuckloin', 'p_fillet', 'p_momo', 'p_ude', 'p_neck', 'p_spare'], R4('um1_ploin'));
  set(['chicken', 'c_momo', 'c_seseri', 'c_bonjiri', 'c_senaka'], R4('um1_cmomo'));
  set(['c_mune', 'c_sasami', 'c_yagen'], R4('um1_cmune'));
  set(['c_tebasaki', 'c_tebanaka', 'c_tebamoto', 'c_kawa'], R4('um1_cteba'));
  set(['bacon'], { [usu]: 'um1_bacon1', [hoso]: 'um1_bacon2', [sen]: 'um1_bacon2' });
  set(['ham'], { [usu]: 'um1_bacon3', [sen]: 'um1_bacon4', [hoso]: 'um1_bacon4' });
  set(['sausage'], { [bu]: 'um1_sausage1', [wa]: 'um1_sausage1', [ka]: 'um1_sausage2', [usu]: 'um1_sausage3' });
  set(['pepperoni'], { [usu]: 'um1_sausage4', [wa]: 'um1_sausage4' });
  set(['cheese'], { [bu]: 'um1_cheese1', [ka]: 'um1_cheese1', [ok]: 'um1_cheese1', [usu]: 'um1_cheese2', [hoso]: 'um1_cheese3' });
  set(['bread'], { [ok]: 'um1_r9_1', [bu]: 'um1_r9_1', [ka]: 'um1_r9_1', [usu]: 'um1_r9_2' });
  set(['baguette'], { [bu]: 'um1_r9_3', [usu]: 'um1_r9_3', [wa]: 'um1_r9_3' });
  set(['tofu'], { [ok]: 'um1_r9_4', [bu]: 'um1_r9_4', [ka]: 'um1_r9_4' });
  set(['aburaage'], { [bu]: 'um1_r9_5', [usu]: 'um1_r10_1' });
  set(['marron'], { [ka]: 'um1_r10_2', [bu]: 'um1_r10_2', [hoso]: 'um1_r10_3' });
  set(['nori'], { [usu]: 'um1_r10_4', [hoso]: 'um1_r10_5', [sen]: 'um1_r10_5' });
  set(['wakame'], { [usu]: 'um1_r10_6', [sen]: 'um1_r10_7' });
  set(['beef', 'b_sirloin', 'b_ribloin', 'b_ribcap'], B4(1));
  set(['b_shank', 'b_neck', 'b_momo', 'b_shintama', 'b_ude', 'b_suji', 'b_tail', 'b_rump'], B4(2));
  set(['wagyu', 'b_chuckloin', 'b_zabuton', 'b_misuji'], B4(3));
  set(['b_fillet', 'b_chateau'], B4(4));
  set(['b_tomosankaku', 'b_kainomi', 'b_ichibo'], B4(5));
  set(['b_tongue'], B4(6)); set(['b_harami', 'b_flank'], B4(7)); set(['b_bara', 'b_nakaochi'], B4(8));
  set(['b_senmai', 'b_mino', 'b_giara'], B4(9)); set(['b_horumon', 'w_beeffat', 'w_porkfat'], B4(10));
  const M3 = k => 'um3_' + k;
  set(['shiitake'], { [usu]: M3('shiitake_usu'), [ka]: M3('shiitake_kaku'), [bu]: M3('shiitake_kaku'), [ok]: M3('shiitake_kaku') });
  set(['shimeji'], { [bu]: M3('shimeji_butsu'), [ok]: M3('shimeji_butsu'), [usu]: M3('shimeji_2'), [hoso]: M3('shimeji_2') });
  set(['eringi'], { [usu]: M3('eringi_usu'), [ka]: M3('eringi_kaku'), [bu]: M3('eringi_butsu'), [ok]: M3('eringi_ookaku') });
  set(['enoki'], { [bu]: M3('enoki_1'), [ok]: M3('enoki_1'), [usu]: M3('enoki_2'), [hoso]: M3('enoki_2') });
  set(['maitake'], { [bu]: M3('maitake_butsu'), [ok]: M3('maitake_butsu'), [usu]: M3('maitake_hoso'), [hoso]: M3('maitake_hoso') });
  set(['mushroom'], { [usu]: M3('mush_usu'), [bu]: M3('mush_kaku'), [ka]: M3('mush_kaku'), [ok]: M3('mush_kaku') });
  set(['nameko'], { [bu]: M3('nameko_butsu'), [usu]: M3('nameko_2'), [hoso]: M3('nameko_2') });
  set(['garlic'], { [usu]: M3('garlic_usu'), [wa]: M3('garlic_usu'), [min]: M3('garlic_mince') });
  set(['ginger'], { [usu]: M3('ginger_usu'), [sen]: M3('ginger_sen'), [hoso]: M3('ginger_sen') });
  set(['unagi_mi'], { [bu]: M3('unagi_butsu'), [ka]: M3('unagi_kaku'), [ki]: M3('unagi_kiri') });
  set(['awabi'], { [ki]: M3('awabi_kiri'), [ka]: M3('awabi_kaku'), [bu]: M3('awabi_kaku'), [hoso]: M3('awabi_hoso') });
  set(['oyster'], { [bu]: M3('oyster_butsu'), [ka]: M3('oyster_2') });
  set(['tara_shirako', 's_shirako', 'fg_shirako'], { [bu]: M3('shirako'), [ka]: M3('shirako') });
  set(['fukahire'], { [bu]: M3('fukahire1'), [ki]: M3('fukahire1') });
  for (const [id, m] of Object.entries(G)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}
// 鶏・内臓・加工品・チーズ・果物・ハーブ・豆腐など、切ったあと（ユーザーの絵 4枚目）
{
  const bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', usu = '薄切り', hoso = '細切り', sen = '千切り', wa = '輪切り', min = 'みじん切り';
  const U = k => 'um4_' + k;
  const M = {
    c_sasami: { [bu]: U('sasami1'), [ok]: U('sasami1'), [ka]: U('sasami2'), [usu]: U('sasami3'), [hoso]: U('sasami4') },
    c_tebasaki: { [bu]: U('teba5'), [ok]: U('teba5') }, c_tebamoto: { [bu]: U('teba6'), [ok]: U('teba6') },
    c_liver: { [bu]: U('lv1'), [ka]: U('lv2') }, c_heart: { [bu]: U('ht1'), [ka]: U('ht2') }, c_sunagimo: { [bu]: U('sn1'), [ka]: U('sn2') },
    c_shiroliver: { [bu]: U('sl1'), [ka]: U('sl2') },
    ham: { [usu]: U('ham_usu'), [hoso]: U('ham_hoso'), [sen]: U('ham_hoso') },
    bacon: { [bu]: U('bacon_blk'), [ka]: U('bacon_kaku') },
    sausage: { [wa]: U('saus_wa'), [bu]: U('saus_wa'), [ka]: U('saus_kaku') },
    pepperoni: { [usu]: U('pep_usu'), [wa]: U('pep_usu'), [hoso]: U('pep_hoso'), [sen]: U('pep_hoso') },
    cheese: { [ka]: U('cheese_kaku'), [bu]: U('cheese_kaku'), [usu]: U('cheese_usu'), [hoso]: U('cheese_shred') },
    chocolate: { [bu]: U('choco_bu'), [ka]: U('choco_bu'), [hoso]: U('choco_kizami') },
    marron: { [bu]: U('marron_ball') },
    strawberry: { [usu]: U('ichigo_usu'), [ka]: U('ichigo_kaku'), [bu]: U('ichigo_kaku') },
    banana: { [usu]: U('banana_usu'), [wa]: U('banana_usu'), [bu]: U('banana_usu'), [ok]: U('banana_kaku'), [ka]: U('banana_kaku') },
    orange: { [bu]: U('orange_kushi'), [usu]: U('orange_kushi'), [ok]: U('orange_kaku'), [ka]: U('orange_kaku') },
    mango: { [usu]: U('mango_usu2'), [bu]: U('mango_usu2'), [ok]: U('mango_kaku'), [ka]: U('mango_kaku') },
    lemon: { [usu]: U('lemon_usu'), [wa]: U('lemon_usu'), [ok]: U('lemon_kaku'), [bu]: U('lemon_kaku') },
    lime: { [usu]: U('lime_usu'), [wa]: U('lime_usu'), [ok]: U('lime_kaku'), [bu]: U('lime_kaku') },
    basil: { [sen]: U('herb1'), [min]: U('herb1') }, parsley: { [min]: U('herb2'), [sen]: U('herb2') },
    mint: { [hoso]: U('herb3'), [sen]: U('herb3'), [min]: U('herb3') }, pakuchi: { [sen]: U('herb4'), [min]: U('herb4') },
    shiso: { [sen]: U('herb5') },
    tofu: { [ka]: U('tofu_kaku'), [usu]: U('tofu_usu'), [hoso]: U('tofu_usu') },
    aburaage: { [hoso]: U('age_hoso') }, nori: { [hoso]: U('nori_kizami'), [sen]: U('nori_kizami') }, wakame: { [sen]: U('wakame') },
    umeboshi: { [bu]: U('ume1'), [hoso]: U('ume2'), [usu]: U('ume1') }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}
