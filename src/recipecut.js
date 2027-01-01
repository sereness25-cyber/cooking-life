// 料理の材料の切り方（ユーザーの希望）
//  レシピの手順に書いてある切り方で切ると、その料理らしくなる。ちがう切り方だと、レシピとの一致が下がって、ひとことが出る。
//  表はレシピの手順の文から作った（せん切り＝千切り、乱切り・一口大＝ぶつ切りなど）。左がレシピの材料、右が合う切り方（最初が表示用）
const RECIPE_CUT = {
  yasaiitame: { 'cabbage': 'ぶつ切り|角切り|薄切り' },
  shogayaki: { 'ginger': 'みじん切り' },
  nikujaga: { 'potato': 'ぶつ切り|角切り|大きめの角切り', 'onion': 'ぶつ切り|薄切り|角切り' },
  curry: { 'potato|carrot|onion': '角切り|大きめの角切り' },
  tomatopasta: { 'garlic': 'みじん切り', 'tomato': '角切り|大きめの角切り' },
  hamburg: { 'onion': 'みじん切り' },
  karaage: { 'chicken': 'ぶつ切り|角切り|大きめの角切り' },
  vegsoup: { 'onion|carrot|cabbage|potato|tomato|broccoli|cauliflower|zucchini|hakusai': '角切り|大きめの角切り' },
  tomatosalad: { 'tomato': '輪切り|薄切り' },
  ratatouille: { 'nasu|zucchini': '角切り|大きめの角切り', 'paprika|paprika_y|piman|onion': '角切り|大きめの角切り', 'tomato': '角切り|大きめの角切り' },
  chinjao: { 'piman': '細切り|千切り', 'pork|beef': '細切り|千切り' },
  nasuitame: { 'nasu': 'ぶつ切り|角切り|大きめの角切り' },
  squidsaute: { 'squid': '輪切り|薄切り' },
  takomarine: { 'octopus': '薄切り|輪切り' },
  garlicrice: { 'garlic': 'みじん切り' },
  gyudon: { 'beef|pork': '薄切り|輪切り' },
  hiyashi: { 'kyuri': '千切り|細切り' },
  tomatosoup: { 'tomato': '角切り|大きめの角切り' },
  snackplate: { 'cheese': '角切り|大きめの角切り' },
  cheesesalad: { 'cheese': '角切り|大きめの角切り' },
  blt: { 'tomato': '輪切り|薄切り' },
  baconpotatopizza: { 'potato': '薄切り|輪切り' },
  jagamayopizza: { 'potato': '輪切り|薄切り' },
  mapo: { 'tofu': '角切り' },
  hoikoro: { 'cabbage': 'ぶつ切り|角切り|薄切り' },
  uzaku: { 'kyuri': '薄切り|輪切り' }
};
// 手順に切り方が書いていない料理（ふつうの作り方から決めた。丸ごと＝切らずに使う）
const RECIPE_CUT2 = {
  steak: { 'beef': '丸ごと' },
  nikujaga: { 'beef|pork': '薄切り|ぶつ切り' },
  peperoncino: { 'garlic': '薄切り|みじん切り' },
  shogayaki: { 'pork': '薄切り' },
  potatosaute: { 'potato': '角切り|ぶつ切り' },
  roastchicken: { 'chicken': '丸ごと' },
  chickensteak: { 'chicken': '丸ごと' },
  roastbeef: { 'beef': '薄切り' },
  gapao: { 'mince|chicken': 'みじん切り|角切り' },
  ebichili: { 'chili|garlic|ginger': 'みじん切り' },
  garlicshrimp: { 'garlic': 'みじん切り|薄切り' },
  thaicurry: { 'chicken|shrimp': 'ぶつ切り|角切り|大きめの角切り' },
  mushsaute: { 'shiitake|shimeji|eringi|enoki': '薄切り|ぶつ切り|細切り|角切り' },
  beefstew: { 'beef': 'ぶつ切り|角切り|大きめの角切り', 'potato|carrot|onion': 'ぶつ切り|角切り|大きめの角切り' },
  bouilla: { 'tomato': '角切り|大きめの角切り|ぶつ切り' },
  risotto: { 'shiitake|shimeji|eringi|enoki|maitake|mushroom': '薄切り|ぶつ切り|細切り|角切り' },
  oyakodon: { 'chicken': 'ぶつ切り|角切り' },
  carbonara: { 'bacon': '細切り|ぶつ切り|角切り' },
  kinokopasta: { 'shiitake|shimeji|eringi|enoki|maitake|mushroom': '薄切り|ぶつ切り|細切り|角切り' },
  clamchowder: { 'potato|onion|bacon': '角切り|大きめの角切り' },
  onionsoup: { 'onion': '薄切り|輪切り|千切り' },
  pumpkin: { 'kabocha': 'ぶつ切り|角切り|大きめの角切り' },
  potaufeu: { 'potato|carrot|cabbage': '大きめの角切り|ぶつ切り|丸ごと' },
  bisque: { 'tomato': '角切り|大きめの角切り|ぶつ切り' },
  creamstew: { 'chicken': 'ぶつ切り|角切り|大きめの角切り', 'potato|carrot|onion': 'ぶつ切り|角切り|大きめの角切り' },
  hamsalad: { 'ham': '丸ごと|薄切り' },
  pickles: { 'kyuri|carrot|paprika|paprika_y|daikon': 'ぶつ切り|細切り' },
  salmonsalad: { 'salmon': '薄切り' },
  chickensalad: { 'chicken': '細切り|千切り|ぶつ切り' },
  cheesesalad: { 'broccoli|kyuri|tomato|corn': '角切り|ぶつ切り' },
  hotdog: { 'sausage': '丸ごと' },
  sausagebread: { 'sausage': '丸ごと' },
  croque: { 'ham': '丸ごと|薄切り' },
  hamcheesesand: { 'ham': '丸ごと|薄切り' },
  teriyakisand: { 'chicken': '薄切り|ぶつ切り' },
  garlictoast: { 'garlic': 'みじん切り' },
  blt: { 'bacon': '丸ごと' },
  mixpizza: { 'sausage|ham|bacon': '輪切り|薄切り', 'piman|onion': '輪切り|薄切り|細切り' },
  mushroompizza: { 'shimeji|shiitake|eringi|maitake|mushroom': '薄切り|ぶつ切り|細切り|角切り' },
  teriyakipizza: { 'chicken': 'ぶつ切り|角切り|薄切り' },
  veggiepizza: { 'paprika|piman': '輪切り|薄切り|細切り', 'zucchini|nasu|tomato': '輪切り|薄切り' },
  shisenmapo: { 'tofu': '角切り' },
  maponasu: { 'nasu': 'ぶつ切り|角切り|大きめの角切り' },
  hoikoro: { 'pork': '薄切り|ぶつ切り' },
  happosai: { 'hakusai|cabbage': 'ぶつ切り|角切り|薄切り' },
  pekingduck: { 'duck': '薄切り' },
  ichigodaifuku: { 'strawberry': '丸ごと' },
  kakuni: { 'pork': '大きめの角切り|角切り|ぶつ切り' },
  subuta: { 'pork': 'ぶつ切り|角切り|大きめの角切り' },
  kurozu: { 'pork': 'ぶつ切り|角切り|大きめの角切り' }
};
for (const [rid, m] of Object.entries(RECIPE_CUT2)) RECIPE_CUT[rid] = Object.assign(RECIPE_CUT[rid] || {}, m);
if (typeof DON_CUT === 'object') for (const [rid, m] of Object.entries(DON_CUT)) RECIPE_CUT[rid] = Object.assign(RECIPE_CUT[rid] || {}, m);   // 丼（donburi.js）
for (const [rid, m] of Object.entries(RECIPE_CUT)) { const r = RECIPE[rid]; if (!r) continue; for (const n of r.need) if (m[n.i]) n.c = m[n.i]; }
// 切り方がちがう材料の一覧（入っていない材料・切っていないと判定できない材料は数えない）
function rcutWrong(r, f) {
  const out = []; if (!r || !f || !f.cutOf) return out;
  for (const n of r.need || []) {
    if (!n.c) continue;
    const ids = n.i.split('|').filter(id => (f.ingG[id] || 0) > 0); if (!ids.length) continue;
    const id = ids.slice().sort((a, b) => f.ingG[b] - f.ingG[a])[0]; const cs = f.cutOf[id]; if (!cs) continue;
    const ok = n.c.split('|'); if (!ok.includes(cs)) out.push({ id, cs, want: ok[0] });
  }
  return out;
}
// 画面に出す切り方の名前（丸ごと＝切らずに）
function rcutLabel(c) { const k = String(c || '').split('|')[0]; return k === '丸ごと' ? '切らずに' : k; }
function rcutFactor(r, f) { const nc = r.need.filter(n => n.c).length; return nc ? 1 - .45 * rcutWrong(r, f).length / nc : 1; }
for (const r of RECIPES) if (r.need.some(n => n.c)) { const old = r.chk; r.chk = f => (old ? old(f) : 1) * rcutFactor(r, f); }
// 部位（豚バラブロックなど）を使ったときは、その名前で言う
function rcutRawId(f, id) {
  const raw = f.raw; if (!raw || raw === f || typeof aliasOf !== 'function') return id;
  const ks = Object.keys(raw.ingG).filter(k => k !== id && aliasOf(k) === id && ING[k]).sort((a, b) => raw.ingG[b] - raw.ingG[a]);
  return ks.length && raw.ingG[ks[0]] > (raw.ingG[id] || 0) ? ks[0] : id;
}
const _rcutEval = evaluateDish;
evaluateDish = function (pieces, pool, plate) {
  const ev = _rcutEval.apply(this, arguments);
  const r = ev && ev.match && RECIPE[ev.match];
  if (r && ev.f && ev.notes && ev.cls !== '調理失敗') for (const w of rcutWrong(r, ev.f)) ev.notes.push(`${ING[rcutRawId(ev.f, w.id)].name}は${w.want === '丸ごと' ? '切らずに使う' : w.want + 'にする'}と、${r.name}らしくなります（今は${w.cs}）`);
  return ev;
};
// レシピの材料に切り方を出す（ings[].cut。表示は kfind.js・ui.js）
const _rcutGuide = guideData;
guideData = function () {
  const d = _rcutGuide.apply(this, arguments); const g = S.guide;
  if (g && g.type === 'builtin' && d && d.ings) { const r = RECIPE[g.id]; if (r) r.need.forEach((n, i) => { if (n.c && d.ings[i]) d.ings[i].cut = rcutLabel(n.c); }); }
  return d;
};
