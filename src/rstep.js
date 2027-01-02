/* =========================================================
   COOKING LIFE — 手順を見ながら作る
   ・レシピを選んでいると、キッチン上の「次にやること」が、そのレシピの手順になる
   ・今の手順を光らせ、できたら自動で ✓ をつけて次へ（わからない手順は ▶ で進める）
   ・手順が見られるのは、店のレベルで解放されたレシピ（とマイレシピ）だけ
   ========================================================= */
function rsGuide() {
  const g = S.guide; if (!g) return null;
  if (g.type === 'builtin') { const r = RECIPE[g.id]; if (!r || !(r.steps || []).length) return null; if (typeof recipeOpen === 'function' && !recipeOpen(r.id) && !(typeof c1On === 'function' && c1On())) return null; return { steps: r.steps }; }
  if (g.type === 'mine') { const r = S.recipes.find(x => x.uid === g.id); if (!r || !(r.steps || []).length) return null; return { steps: r.steps.slice(0, 14) }; }
  return null;
}
// 手順の文と、いまのキッチンの様子から「できたか」を見る（true：できた／false：まだ／null：わからない）
function rsDone(t) {
  const k = K(); const sts = Object.values(k).filter(x => x && Array.isArray(x.pieces)); const all = sts.flatMap(x => x.pieces);
  const hist = (m, sec) => all.some(p => p.hist && (p.hist[m] || 0) >= sec);
  const has = x => x && (x.pieces.length > 0);
  if (/盛/.test(t)) return has(k.plate) || (k.plate.pool && k.plate.pool.w > 1);
  if (/握|ネタをのせ|シャリ/.test(t)) return null;
  if (/沸騰|沸か/.test(t)) return (k.pot.T || 0) >= 97 || hist('boil', 5);
  if (/予熱|熱し/.test(t)) return (k.pan.heat || 0) > 0 || (k.pan.T || 0) > 60 || (k.pot.heat || 0) > 0;
  if (/割/.test(t)) return all.some(p => p.ing === 'egg' && (p.cracked || p.form !== 'egg'));
  if (/揚げ/.test(t)) return hist('fry', 20);
  if (/オーブン/.test(t)) return has(k.oven) || hist('oven', 20);
  if (/鍋を振|炒め|焼/.test(t)) return hist('pan', 20) || hist('oven', 20);
  if (/煮|茹で|ゆで/.test(t)) return hist('boil', 30);
  if (/フライパン/.test(t)) return has(k.pan) || hist('pan', 5);
  if (/鍋/.test(t)) return has(k.pot) || hist('boil', 5);
  if (/こね|混ぜ|和え|ボウル/.test(t)) return has(k.bowl) || hist('mix', 1) || all.some(p => p.look === 'mix' || p.mixComp);
  if (/切|刻|みじん|おろ/.test(t)) return all.some(p => p.cut || p.ground);
  return null;
}
function rsAuto(G) {
  let auto = 0; for (let i = G.steps.length - 1; i >= 0; i--) { let d = null; try { d = rsDone(G.steps[i]); } catch (e) { } if (d === true) { auto = i + 1; break; } }
  if (K().plate && K().plate.done) auto = G.steps.length;
  return auto;
}
// 自動で進むのは「新しくできたことがあったとき」だけ（◀で戻したあとも、勝手に先へは戻らない）
function rsNow() {
  const G = rsGuide(); if (!G) return null; const N = G.steps.length; const g = S.guide; const auto = rsAuto(G);
  if (g.stepAuto == null) g.step = Math.max(g.step || 0, auto);
  else if (auto > g.stepAuto && auto > (g.step || 0)) { g.step = auto; if (auto < N) toast(`できた！ 次は「${G.steps[auto]}」`); else toast('手順は全部できました。「完成！」で仕上げよう'); }
  g.stepAuto = auto;
  return { steps: G.steps, N, cur: Math.min(N, g.step || 0) };
}
const _kt3HTMLRS = kt3HTML;
kt3HTML = function () {
  let R = null; try { R = rsNow(); } catch (e) { R = null; }
  if (!R) return _kt3HTMLRS.apply(this, arguments);
  const open = !!UI.kt3Open, st = kt3Step(), fin = R.cur >= R.N;
  const t = fin ? '手順は全部できました。「完成！」で仕上げよう' : R.steps[R.cur];
  const list = `<ol class="rs-l">${R.steps.map((s, i) => `<li class="${i < R.cur ? 'done' : i === R.cur ? 'now' : ''}"><b>${i < R.cur ? '✓' : i + 1}</b><span>${esc(s)}</span></li>`).join('')}</ol>`;
  return `<div class="kt3-body"><span class="kt3-n">${Math.min(R.cur + 1, R.N)}/${R.N}<small>手順</small></span><div class="kt3-tx"><h4>${esc(t)}<em>${open ? '▲' : '▼'}</em></h4>${st.warn ? `<p class="rs-w">${esc(st.t)}</p>` : ''}</div>`
    + `<span class="rs-b"><button class="btn sm" data-kt3="rs:prev" ${R.cur <= 0 ? 'disabled' : ''} aria-label="前の手順">◀</button><button class="btn sm" data-kt3="rs:next" ${fin ? 'disabled' : ''} aria-label="次の手順">▶</button></span></div>${open ? list : ''}`;
};
const _kt3BindRS = kt3Bind;
kt3Bind = function (box) {
  _kt3BindRS.apply(this, arguments);
  box.querySelectorAll('[data-kt3^="rs:"]').forEach(b => b.onclick = e => {
    e.stopPropagation(); const g = S.guide; if (!g) return; const R = rsNow(); if (!R) return;
    const v = b.dataset.kt3 === 'rs:next' ? R.cur + 1 : R.cur - 1; g.step = clamp(v, 0, R.N); box._h = null; kt3Fill(); save();
  });
};
document.head.insertAdjacentHTML('beforeend', `<style>
.rs-b{flex:none;display:flex;gap:4px}.rs-b .btn{min-width:34px;padding:4px 8px}
.rs-w{color:#ff9a86!important;font-weight:700}
.rs-l{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:3px}
.rs-l li{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;color:#cdb88f;line-height:1.4}
.rs-l li b{flex:none;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#3a2c1c;border:1px solid #6a5232;font-size:10px;color:#bba27a}
.rs-l li.done{color:#9fd07a}.rs-l li.done b{background:#4c7a2c;border-color:#7fb35a;color:#fff}
.rs-l li.now{color:#fff2d6;font-weight:700}.rs-l li.now b{background:#f2b552;border-color:#ffe2a0;color:#2a1a0c}
</style>`);
