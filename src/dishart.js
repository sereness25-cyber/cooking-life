/* =========================================================
   COOKING LIFE — 料理の完成品に、料理のイラストを出す
   ・完成画面：レシピに合っていて、その料理の絵があれば出す（一致70%未満でも）
   ・冷蔵庫に保存した料理・キッチンの食材パネル：色の四角のかわりに料理の絵
   ========================================================= */
function dishArtKey(rid) { const k = rid && RECIPE_SPR[rid]; return k && SPRITE_MAP[k] ? k : null; }
function dishRid(x) {
  const d = x && x.dish; if (!d) return null;
  if (d.rid) return d.rid;
  const r = RECIPES.find(r => r.name === d.name); return r ? r.id : null;   // 前に保存した料理は名前で
}
function dishThumb(x, size) {
  const k = dishArtKey(dishRid(x)); const u = k && sprURL(k); if (!u) return '';
  return `<img class="dish-th" src="${u}" alt="" style="width:${size}px;height:${size}px;object-fit:contain;flex:none">`;
}
// 保存するとき、どの料理か（レシピ）を覚えておく
const _keepDishDA = keepDish;
keepDish = function (name) {
  const ev = UI.lastEval; const n0 = S.inv.length;
  const r = _keepDishDA.apply(this, arguments);
  const x = S.inv[S.inv.length - 1];
  if (S.inv.length > n0 && x && x.dish && ev && ev.match && ev.cls !== '調理失敗') { x.dish.rid = ev.match; save(); }
  return r;
};
