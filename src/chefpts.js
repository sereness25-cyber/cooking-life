/* =========================================================
   COOKING LIFE — 能力ポイントの振り分け
   ・腕前（包丁技術・火加減・味覚・盛り付け）はそのまま。使うと上がって、補助機能が増える
   ・腕前の経験値の合計で「料理人レベル」が上がる。1つ上がるごとに能力ポイント 3（仮）
   ・ポイントは5つの能力に自分で振り分ける（1つ20まで・振り直しはなし）。数値は仮
     包丁さばき：切れ味の減り −3%／火の扱い：食感 +0.3／味の感覚：味 +0.3／盛り付けセンス：見た目 +0.3／手早さ：キッチンの時計 −2%
   ========================================================= */
const CP_DEF = [
  { k: 'knife', name: '包丁さばき', ic: '🔪', per: '切れ味の減り', fx: n => `−${n * 3}%` },
  { k: 'heat', name: '火の扱い', ic: '🔥', per: '食感の点', fx: n => `+${r1(n * .3)}` },
  { k: 'taste', name: '味の感覚', ic: '👅', per: '味の点', fx: n => `+${r1(n * .3)}` },
  { k: 'plate', name: '盛り付けセンス', ic: '🍽', per: '見た目の点', fx: n => `+${r1(n * .3)}` },
  { k: 'speed', name: '手早さ', ic: '⏱', per: 'キッチンで時計が進む速さ', fx: n => `−${n * 2}%` }
];
const CP_MAX = 20, CP_PER_LV = 3;
function cpState() { const C = S.chefPts = S.chefPts || {}; C.alloc = C.alloc || {}; for (const d of CP_DEF) C.alloc[d.k] = C.alloc[d.k] || 0; return C; }
const cpXP = () => Object.values(S.skills || {}).reduce((a, x) => a + (x || 0), 0);
const cpLv = (xp = cpXP()) => 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 30));
const cpNextXP = lv => 30 * lv * lv;   // 次のレベルに必要な合計経験値
const cpPt = k => Math.min(CP_MAX, (cpState().alloc[k] || 0));
function cpFree() { const C = cpState(); return (cpLv() - 1) * CP_PER_LV - Object.values(C.alloc).reduce((a, x) => a + x, 0); }
// レベルが上がったら知らせる
const _addXPCP = addXP;
addXP = function (sk, n) { const b = cpLv(); const r = _addXPCP.apply(this, arguments); const a = cpLv(); if (a > b) toast(`料理人レベルが Lv${a} に上がった！　能力ポイント +${(a - b) * CP_PER_LV}（料理人ステータスで振り分けよう）`, 4800); return r; };
// 効果：料理の点数
const _evaluateDishCP = evaluateDish;
evaluateDish = function () {
  const r = _evaluateDishCP.apply(this, arguments); if (!r || !r.sub || r.cls === '調理失敗') return r;
  const add = { texture: cpPt('heat') * .3, taste: cpPt('taste') * .3, look: cpPt('plate') * .3 };
  let d = 0; for (const k in add) if (add[k] > 0) { r.sub[k] += add[k]; d += add[k]; }
  if (d > 0) { r.total = Math.min(100, Math.round(r.total + d)); r.cpBonus = r1(d); }
  return r;
};
// 効果：包丁の切れ味の減り
const _ezCutToCP = ezCutTo;
ezCutTo = function () { const s0 = S.tools.sharp; const r = _ezCutToCP.apply(this, arguments); const dd = s0 - S.tools.sharp; if (dd > 0) S.tools.sharp += dd * Math.min(.6, cpPt('knife') * .03); return r; };
// 効果：キッチンの時計
const _simulateCP = simulate;
simulate = function (dt) { const m0 = S.min; const r = _simulateCP.apply(this, arguments); const f = Math.min(.4, cpPt('speed') * .02); if (f > 0 && S.min > m0) S.min = m0 + (S.min - m0) * (1 - f); return r; };
// 料理人ステータスに「能力」を出す
function cpHTML() {
  const C = cpState(), lv = cpLv(), xp = cpXP(), free = cpFree(), nx = cpNextXP(lv), pv = cpNextXP(lv - 1);
  return `<div class="section cp-box"><h3>能力${free > 0 ? `（${free}）` : ''}</h3><div class="cp-lv"><b>料理人レベル Lv${lv}</b><small>腕前の経験値の合計 ${Math.round(xp)}・次のレベルまで ${Math.max(0, Math.round(nx - xp))}</small></div>
  <div class="bar"><i style="width:${clamp((xp - pv) / (nx - pv), 0, 1) * 100}%"></i></div>
  <p class="cp-free">${free > 0 ? `<b>能力ポイント ${free}</b> を振り分けられます（＋で1ずつ）` : `能力ポイント 0（料理人レベルが上がると ${CP_PER_LV} もらえます）`}</p>
  <div class="cp-list">${CP_DEF.map(d => { const n = C.alloc[d.k] || 0; return `<div class="cp-i"><span class="cp-ic">${d.ic}</span><div class="cp-t"><b>${d.name} <span class="num">${n}</span><small>/${CP_MAX}</small></b><small>${d.per} ${n ? d.fx(n) : '（まだなし）'}${n < CP_MAX ? `・次 ${d.fx(n + 1)}` : '・最大'}</small><div class="cp-g"><i style="width:${n / CP_MAX * 100}%"></i></div></div><button class="btn sm ${free > 0 && n < CP_MAX ? 'pri' : ''}" data-cp="${d.k}" ${free > 0 && n < CP_MAX ? '' : 'disabled'} aria-label="${d.name}に1ポイント">＋</button></div>`; }).join('')}</div>
  <p class="muted" style="font-size:11.5px;margin:6px 0 0">腕前（「技術」の4つ）は使うと上がって補助機能が増えます。能力は、自分で選んで伸ばせます。振り分けたポイントは戻せません。</p></div>`;
}
const _renderStatusCP = renderStatus;
renderStatus = function (el) {
  const r = _renderStatusCP.apply(this, arguments);
  const g = el.querySelector('.grid'); const box = document.createElement('div'); box.innerHTML = cpHTML(); const node = box.firstElementChild;
  if (g) g.after(node); else el.appendChild(node);
  node.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { const C = cpState(); if (cpFree() <= 0 || C.alloc[b.dataset.cp] >= CP_MAX) return; C.alloc[b.dataset.cp]++; save(); renderStatus(el); });
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.cp-lv{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px}.cp-lv b{font-size:15px;color:#ffd98a}.cp-lv small{font-size:11.5px;color:#b9a27c}
.cp-box .bar{height:8px;border-radius:5px;background:#2a1c10;overflow:hidden;margin:4px 0 8px}.cp-box .bar i{display:block;height:100%;background:linear-gradient(90deg,#e0a93a,#ffd98a)}
.cp-free{margin:0 0 8px;font-size:13px}.cp-free b{color:#ffd98a}
.cp-list{display:flex;flex-direction:column;gap:6px}
.cp-i{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.04)}
.cp-ic{font-size:20px;width:26px;text-align:center}.cp-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cp-t b{font-size:13.5px}.cp-t b small{color:#b9a27c;font-weight:400}.cp-t>small{font-size:11.5px;color:#d8bf8f}
.cp-g{height:5px;border-radius:3px;background:#2a1c10;overflow:hidden}.cp-g i{display:block;height:100%;background:#e0a93a}
.cp-i .btn{min-width:44px;font-size:18px}
</style>`);
