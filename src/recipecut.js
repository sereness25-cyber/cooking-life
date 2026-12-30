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
function rcutFactor(r, f) { const nc = r.need.filter(n => n.c).length; return nc ? 1 - .45 * rcutWrong(r, f).length / nc : 1; }
for (const r of RECIPES) if (r.need.some(n => n.c)) { const old = r.chk; r.chk = f => (old ? old(f) : 1) * rcutFactor(r, f); }
const _rcutEval = evaluateDish;
evaluateDish = function (pieces, pool, plate) {
  const ev = _rcutEval.apply(this, arguments);
  const r = ev && ev.match && RECIPE[ev.match];
  if (r && ev.f && ev.notes && ev.cls !== '調理失敗') for (const w of rcutWrong(r, ev.f)) ev.notes.push(`${ING[w.id].name}は${w.want}にすると、${r.name}らしくなります（今は${w.cs}）`);
  return ev;
};
// レシピの材料に切り方を出す（ings[].cut。表示は kfind.js・ui.js）
const _rcutGuide = guideData;
guideData = function () {
  const d = _rcutGuide.apply(this, arguments); const g = S.guide;
  if (g && g.type === 'builtin' && d && d.ings) { const r = RECIPE[g.id]; if (r) r.need.forEach((n, i) => { if (n.c && d.ings[i]) d.ings[i].cut = n.c.split('|')[0]; }); }
  return d;
};
