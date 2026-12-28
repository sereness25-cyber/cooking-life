/* =========================================================
   COOKING LIFE — パン屋の料理を増やす（製パン 6品）
   あんパン・メロンパン・クロワッサン・食パン・ウインナーロール・チョコパン
   どれも「強力粉＋イーストの生地を発酵させてオーブンで焼く」。何をのせる・包むかで分かれる
   具は発酵の前に生地へ入れる（発酵したあとに混ぜると、生地がしぼんで発酵がやり直しになるため）
   ヒント（未発見のとき材料の最初の2つが出る）で分かるよう、具を先に書く
   バターロールより前に入れる（同じ点のときは前のレシピになるので、具の入ったパンが先に選ばれる）
   ========================================================= */
const breadChk = f => clamp((f.proofMax > .6 ? .5 : 0) + (f.glutenMax > .6 ? .5 : 0), 0, 1);   // バターロールと同じ（発酵・こね）
const BAKERY = [];
{
  const B = (id, name, need, opt, steps, o = {}) => BAKERY.push(Object.assign({ id, name, genre: '製パン', spec: 'bread', need, opt, steps, chk: breadChk }, o));
  const base = ['salt', 'sugar', 'water', 'milk', 'butter', 'egg'];
  B('anpan', 'あんパン', [N('anko|tsubuan', 20), N('bflour', 60, 'oven'), N('yeast', .6)], [...base, 'kinako'],
    ['強力粉・砂糖・塩・イースト・水でパン生地を作り、よくこねる', 'あんこを入れて包むようにまとめる', '発酵させる（約2倍に膨らむまで）', '190℃前後のオーブンで焼く']);
  B('melonpan', 'メロンパン', [N('flour', 15), N('sugar', 10), N('bflour', 60, 'oven'), N('yeast', .6)], [...base, 'vanilla', 'cocoa', 'matcha'],
    ['強力粉・イースト・水でパン生地を作り、よくこねる', '薄力粉・砂糖・バターを足して、クッキー生地で包むようにまとめる', '発酵させる（約2倍に膨らむまで）', '180℃前後のオーブンで焼く']);
  B('croissant', 'クロワッサン', [N('butter', 20), N('bflour', 60, 'oven'), N('yeast', .6)], ['salt', 'sugar', 'water', 'milk', 'egg'],
    ['強力粉・イースト・牛乳でパン生地を作り、よくこねる', 'バターをたっぷり折り込む（強力粉の3割くらい）', '発酵させる（約2倍に膨らむまで）', '200℃前後のオーブンで焼く'],
    { chk: f => breadChk(f) * ((f.ingG.butter || 0) >= (f.ingG.bflour || 0) * .25 ? 1 : .6) });
  B('shokupan', '食パン', [N('bflour', 150, 'oven'), N('yeast', 1.5)], base,
    ['強力粉・砂糖・塩・イースト・水（牛乳）で生地を作る', 'よくこねて一次発酵させる', '型に入れて二次発酵させる', '200℃前後のオーブンでじっくり焼く']);
  B('sausagebread', 'ウインナーロール', [N('sausage', 20), N('bflour', 50, 'oven'), N('yeast', .5)], [...base, 'ketchup', 'mayo', 'cheese', 'parsley'],
    ['強力粉・砂糖・塩・イースト・水でパン生地を作り、よくこねる', 'ソーセージに巻きつける', '発酵させる（約2倍に膨らむまで）', '190℃前後のオーブンで焼く（ケチャップやマヨネーズをかけてもよい）']);
  B('chocobread', 'チョコパン', [N('chocolate', 15), N('bflour', 60, 'oven'), N('yeast', .6)], [...base, 'cocoa'],
    ['強力粉・砂糖・塩・イースト・水でパン生地を作り、よくこねる', 'チョコレートを入れて包むようにまとめる', '発酵させる（約2倍に膨らむまで）', '190℃前後のオーブンで焼く']);
}
{ const i = RECIPES.findIndex(r => r.id === 'roll'); RECIPES.splice(i < 0 ? RECIPES.length : i, 0, ...BAKERY); for (const r of BAKERY) RECIPE[r.id] = r; }
// 絵（ユーザーの絵、sprites_extra.js の us_○○）。読み込み前は描かない（sweets.js と同じしくみ）
for (const r of BAKERY) { const k = 'us_' + r.id; SW_KEYS.push(k); if (!SPRITE_MAP[k]) SPRITE_MAP[k] = [0, 0, 1, 1]; RECIPE_SPR[r.id] = k; }
