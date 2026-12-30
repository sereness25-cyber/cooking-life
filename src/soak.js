/* =========================================================
   COOKING LIFE — 調味料の染み込み（選んだ食材の情報に「ついている調味料」と「染み込み具合」を出す）
   ・調味料がついている間、少しずつ染みていく。薄いほど早く、温かいほど早い
   ・今は見るためだけ（味の点数は変えない）。Unity 版 Soak.cs と同じ計算
   ========================================================= */
function soakSea(p) {   // その食材についている調味料（g）
  const o = {}; for (const k in p.comp || {}) { const I = ING[k]; if (k !== p.ing && I && I.kind === 'season' && p.comp[k] >= .05) o[k] = p.comp[k]; } return o;
}
function soakTick(dt) {
  const k = K(); const lists = [k.board.pieces];
  for (const st of ['sushi', 'bowl', 'pan', 'pot', 'oven', 'plate', 'pan2', 'pot2']) if (k[st] && k[st].pieces) lists.push(k[st].pieces);
  for (const L of lists) for (const p of L) {
    let has = false; for (const id in p.comp || {}) { const I = ING[id]; if (id !== p.ing && I && I.kind === 'season' && p.comp[id] >= .05) { has = true; break; } }
    if (!has) continue;
    const th = thick(p), tau = 240 * (th / 3) * (th / 3), heat = p.core >= 60 ? 4 : p.core >= 35 ? 2 : 1;
    p.soak = 1 - (1 - (p.soak || 0)) * Math.exp(-dt * heat / tau);
  }
}
function soakWord(s) { return s < .15 ? 'まだ表面についているだけです' : s < .5 ? '少しずつ染みてきています' : s < .85 ? 'だいぶ染みてきました' : '中までよく染みています'; }
// 分量を、遊ぶ人にわかりやすく（はかりがあれば g、なければ「小さじ1くらい」）
function soakAmt(k, g) {
  const I = ING[k]; if (S.tools && S.tools.scale) return `${r1(g)}${I.unit === 'ml' ? 'ml' : 'g'}`;
  const t = I.tsp || 5; if (g < t * .25) return '少し';
  const n = g / t; if (I.spoonName) return `${I.spoonName}${Math.max(.5, Math.round(n * 2) / 2)}くらい`;
  return n >= 2.6 ? `大さじ${Math.max(.5, Math.round(n / 3 * 2) / 2)}くらい` : `小さじ${Math.max(.5, Math.round(n * 2) / 2)}くらい`;
}
// 「醤油（小さじ1くらい）とみりん（小さじ0.5くらい）で味がついています。」
function soakSeaText(sea) {
  const ks = Object.keys(sea); if (!ks.length) return 'まだ味はついていません。';
  const ps = ks.slice(0, 3).map(k => `${ING[k].name}（${soakAmt(k, sea[k])}）`);
  return (ps.length > 1 ? ps.slice(0, -1).join('・') + 'と' + ps[ps.length - 1] : ps[0]) + (ks.length > 3 ? 'など' : '') + 'で味がついています。';
}
// 選んだ食材の「ついている調味料・染み込み具合」の1行
function soakLine(ps) {
  const sea = {}; let sw = 0, ws = 0;
  for (const p of ps) { const o = soakSea(p); let t = 0; for (const k in o) { sea[k] = (sea[k] || 0) + o[k]; t += o[k]; } if (t > 0) { sw += (p.soak || 0) * p.w; ws += p.w; } }
  const ks = Object.keys(sea); if (!ks.length) return '';
  const s = ws ? sw / ws : 0;
  return soakSeaText(sea) + soakWord(s) + '。';
}
{ const _simSoak = simulate; simulate = function (dt) { const r = _simSoak.apply(this, arguments); soakTick(dt); return r; }; }
{ const _selInfoSoak = selInfo; selInfo = function (sel) { const r = _selInfoSoak.apply(this, arguments); const l = soakLine(sel); return l ? r + `<span class="sk-l">${esc(l)}</span>` : r; }; }
document.head.insertAdjacentHTML('beforeend', `<style>.sk-l{display:block;flex-basis:100%;font-size:11px;color:#e8d3ad;margin-top:2px;line-height:1.35}
#kMove .km-info .sk-l{display:block;white-space:normal;padding:0!important;color:#f2dcb4}</style>`);

/* ---------- ボウルで漬け込む（ユーザーの希望） ----------
   ボウルにタレ（底の液・混ぜた液やペースト）と食材があるとき、「漬け込む」で時間を選ぶ
   その時間のぶん、タレが食材について（最大でタレの半分）、時間も進む（染み込みも進む）。Unity 版 Soak.Marinate と同じ */
function mariTare(p) { return !p.shaped && p.form !== 'egg' && (p.form === 'liquid' || p.form === 'paste' || p.look === 'mix') && !isDough(p) && !isChoco(p) && Object.keys(soakSea(p)).length > 0; }
function mariTarget(p) { return !mariTare(p) && !p.shaped && p.look !== 'mix' && !['liquid', 'paste', 'egg', 'grain'].includes(p.form) && !isDough(p) && !isChoco(p); }
function mariTareG(B) {
  let g = 0; for (const k in B.pool.comp) if (k !== 'water') g += B.pool.comp[k];
  for (const p of B.pieces) if (mariTare(p)) for (const k in p.comp) if (k !== 'water') g += p.comp[k];
  return g;
}
function canMarinate() { const B = K().bowl; return B.pieces.some(mariTarget) && mariTareG(B) >= .3; }
function marinate(sec) {
  const B = K().bowl; const tg = B.pieces.filter(mariTarget); if (!tg.length) return;
  const f = .5 * (1 - Math.exp(-sec / 1200));   // 10分で約2割、1時間で約半分のタレが食材につく
  const tot = tg.reduce((a, p) => a + p.w / Math.sqrt(thick(p)), 0) || 1;
  const give = (comp, k, mv) => { for (const p of tg) { const s = (p.w / Math.sqrt(thick(p))) / tot; p.comp[k] = (p.comp[k] || 0) + mv * s; p.w += mv * (1 - ((ING[k] || {}).water || 0)) * s; } };
  for (const k of Object.keys(B.pool.comp)) { if (k === 'water') continue; const mv = B.pool.comp[k] * f; if (mv <= 0) continue; B.pool.comp[k] -= mv; B.pool.w = Math.max(0, B.pool.w - mv * (1 - ((ING[k] || {}).water || 0))); give(B.pool.comp, k, mv); }
  for (const s of B.pieces.filter(mariTare)) for (const k of Object.keys(s.comp)) { if (k === 'water') continue; const mv = s.comp[k] * f; if (mv <= 0) continue; s.comp[k] -= mv; s.w = Math.max(.1, s.w - mv); give(s.comp, k, mv); }
  fastForward(sec);
  const L = K().log; if (L.length && /分待つ$/.test(L[L.length - 1].text || '')) L.pop();
  logStep(`${tg.map(pieceName).filter((v, i, a) => a.indexOf(v) === i).join('・')}を${sec >= 3600 ? sec / 3600 + '時間' : sec / 60 + '分'}漬け込む`);
  UI.sel.clear(); for (const p of tg) UI.sel.add(p.id); updateKitchen();
}
function marinateSheet() {
  if (!canMarinate()) return toast('ボウルにタレ（醤油などの調味料を混ぜたもの）と、漬けたい食材を入れよう');
  const tg = K().bowl.pieces.filter(mariTarget);
  openSheet('marinate', '漬け込む', b => {
    b.innerHTML = `<p class="muted" style="margin:0 0 8px">${esc(tg.map(pieceName).filter((v, i, a) => a.indexOf(v) === i).join('・'))}をタレに漬けます。長く漬けるほど、タレがついて味が染みます。薄く切った食材ほど早く染みます。<br>選んだ時間だけ、ゲームの時間が進みます。</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${[[600, '10分'], [1800, '30分'], [3600, '1時間'], [10800, '3時間']].map(([s, l]) => `<button class="btn" data-mr="${s}">${l}</button>`).join('')}</div>`;
    b.querySelectorAll('[data-mr]').forEach(x => x.onclick = () => { closeModal(); marinate(+x.dataset.mr); });
  }, { icon: '🥣', sub: 'ボウルのタレに食材を漬けます' });
}
{ const _bowlExtraMr = bowlExtraActions; bowlExtraActions = function () { return _bowlExtraMr.apply(this, arguments) + (canMarinate() ? actBtn('marinate', '漬け込む', { cls: 'pri' }) : ''); }; }
{ const _doActionMr = doAction; doAction = function (a) { if (a === 'marinate') return marinateSheet(); return _doActionMr.apply(this, arguments); }; }
