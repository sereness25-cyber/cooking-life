/* =========================================================
   COOKING LIFE — 料理を速く・楽にする機材（設備の拡張に追加。数値は仮）
   ・コンロの火力を上げる（レベルアップ）：フライパン・鍋の温まる速さ
   ・フードプロセッサー：まな板で選んだ食材を、ボタン1つでみじん切り・角切り・薄切り（包丁は減らない）
   ・皮むき機：まな板で選んだ野菜の皮を、ボタン1つでむけます
   ・保温ランプ：皿に盛った料理が冷めにくい
   ========================================================= */
FACIL.stove = { name: 'コンロの火力を上げる', ic: '🔥', max: 2, price: [20000, 50000], eff: lv => `フライパン・鍋の温まる速さ ${100 + lv * 30}%` };
Object.assign(FACIL_BUY, {
  fproc: { name: 'フードプロセッサー', ic: '🌀', price: 28000, eff: 'まな板で選んだ食材を、ボタン1つでみじん切り（野菜）・角切り（肉・魚など）・薄切りにできます（包丁の切れ味は落ちません）' },
  peeler: { name: '皮むき機', ic: '🥔', price: 32000, eff: 'まな板で選んだ野菜の皮を、ボタン1つでむけます' },
  heatlamp: { name: '保温ランプ', ic: '💡', price: 15000, eff: 'お皿に盛った料理が冷めにくくなります（冷める速さが3分の1）' }
});
const _facilE2 = facil;
facil = function () { const F = _facilE2.apply(this, arguments); if (F.stove == null) F.stove = 0; return F; };
const e2Stove = () => 1 + ((S && S.facil && S.facil.stove) || 0) * .3;

// 強いコンロ：フライパンは温度の追いつく速さ、鍋はお湯が温まる速さ
const _panStepE2 = panStep;
panStep = function (dt) {
  const m = e2Stove(); if (m === 1) return _panStepE2.apply(this, arguments);
  const t = PANS[S.tools.pan] || PANS.nonstick; const r0 = t.resp; t.resp = r0 * m;
  try { return _panStepE2.apply(this, arguments); } finally { t.resp = r0; }
};
const _potStepE2 = potStep;
potStep = function (dt) {
  const Q = K().pot; const T0 = Q.T; const r = _potStepE2.apply(this, arguments); const m = e2Stove();
  if (m > 1 && Q.boilMode === 'water' && Q.heat > 0 && Q.T > T0 && Q.T < 100) Q.T = Math.min(100, Q.T + (Q.T - T0) * (m - 1));
  return r;
};
// 保温ランプ：皿の料理が冷める速さ 1/3
const _plateStepE2 = plateStep;
plateStep = function (dt) { return _plateStepE2.call(this, facHas('heatlamp') ? dt / 3 : dt); };

// フードプロセッサー：なぞる回数ぶん、自動で切る（向きは縦＝みじん切り・角切り、横＝薄切り）
function e2Proc(dir) {
  const B = K().board; const sel = selected().filter(p => ezKind(p) || p.ezG);
  if (!sel.length) return toast('フードプロセッサーで切れる食材を選んでください');
  const sharp0 = S.tools.sharp; const names = []; const _t = toast; toast = () => {};
  try {
    for (const p0 of sel) {
      if (!B.pieces.includes(p0)) continue;
      let cur = p0;
      for (let i = 0; i < 4; i++) {
        const k = cur.ezK || ezKind(cur); if (!k) break;
        const same = !!cur.ezG && (cur.ezD || 'v') === dir; if (cur.ezG && !same) break;
        const n = same ? (cur.ezN || 0) : 0, max = dir === 'h' ? 1 : k === 'veg' ? 2 : 3; if (n >= max) break;
        ezStep(cur, dir);
        const nx = B.pieces.find(q => q.ezG && q.ezN === n + 1 && q.ing === p0.ing && (q.ezD || 'v') === dir); if (!nx) break; cur = nx;
      }
      if (cur !== p0 || cur.ezN) names.push(`${ING[p0.ing].name}を${cutStyle(cur) || '切った'}`);
    }
  } finally { toast = _t; S.tools.sharp = sharp0; }
  UI.sel.clear(); sfx('chop');
  toast(names.length ? `フードプロセッサーで ${names.join('・')}` : 'これ以上は細かくできません');
  updateKitchen();
}
// 皮むき機
function e2Peel() {
  const ps = selected().filter(p => p.peel != null && p.peel < 1);
  if (!ps.length) return toast('皮をむける食材を選んでください');
  for (const p of ps) { const I = ING[p.ing] || {}; scalePiece(p, 1 - (I.peel || .05) * (1 - p.peel) * 1.1); p.peel = 1; }
  logStep(`皮むき機で${ps.map(p => ING[p.ing].name).join('・')}の皮をむく`); sfx('chop');
  toast(`皮むき機で ${ps.map(p => ING[p.ing].name).join('・')} の皮をむいた`); updateKitchen();
}
const _specialActsE2 = specialActs;
specialActs = function (sel, st) {
  let b = _specialActsE2(sel, st);
  if (st === 'board' && facHas('peeler') && sel.some(p => p.peel != null && p.peel < 1)) b += actBtn('e2_peel', '皮むき機');
  if (st === 'board' && facHas('fproc') && sel.some(p => ezKind(p) || p.ezG)) {
    const veg = sel.some(p => (p.ezK || ezKind(p)) === 'veg');
    b += actBtn('e2_fpv', veg ? 'プロセッサー：みじん切り' : 'プロセッサー：角切り', { cls: 'pri' }) + actBtn('e2_fph', 'プロセッサー：薄切り');
  }
  return b;
};
const _specialActionE2 = specialAction;
specialAction = function (a) {
  if (a === 'e2_fpv') { e2Proc('v'); return true; }
  if (a === 'e2_fph') { e2Proc('h'); return true; }
  if (a === 'e2_peel') { e2Peel(); return true; }
  return _specialActionE2(a);
};
// 絵（ユーザーの見本から切り出した。facil_assets.js）
Object.assign(FA_IC, { fproc: 'fproc', peeler: 'peeler', heatlamp: 'heatlamp', stove: 'stove', stove2: 'stove2' });
