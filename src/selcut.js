/* =========================================================
   COOKING LIFE — 食材を選んでから、切り方を選ぶ
   ・まな板の食材をタップして選ぶ → その食材でできる切り方だけが出る → 押すとすぐ切れる
   ・切り方は食材で変わる：野菜は千切り・みじん切り・薄切り（丸い野菜は輪切り）・細切り
     肉・魚・きのこなどは角切り・薄切り（魚は切り付け）・細切り
   ・なぞって切るのも、前に選んだ切り方で今までどおりできる
   ========================================================= */
const SC_HIDE = ["half", "third"];   // 出さない切り方（半分・3等分はいらない）
const SC_ROUND = ['onion', 'carrot', 'tomato', 'negi'];
// もう切れない（切りおえた）。三枚におろした身は、まだ切れる
function scDone(p) { return !!(p.scDone || (p.cut && !p.filleted)); }
// 皮をむいてからでないと切れない野菜（玉ねぎ・にんじん・じゃがいもなど。ユーザーの希望。エビや丸ごとの魚は別のしくみ）
const SC_PEEL_LEFT = .1;   // 皮がこれより多く残っていたら切れない
function scNeedPeel(p) { const I = ING[p.ing] || {}; return !!(I.peel && p.peel != null && p.peel < 1 - SC_PEEL_LEFT && !p.cut && !I.wholeFish && !(typeof EZ_FISH !== 'undefined' && EZ_FISH.includes(I.cat)) && p.ing !== 'shrimp'); }
// なぞって切るときに、もう切らないもの（なぞって切っている途中の組は続けて切れる）
function scTraceDone(p) { return !!(p.scDone || (p.cut && !p.filleted && !p.ezG)); }
{ const _boardCutSC = boardCut; boardCut = function () {
    const B = K().board, done = B.pieces.filter(q => scTraceDone(q) || scNeedPeel(q)); if (!done.length) return _boardCutSC.apply(this, arguments);
    for (const q of done) B.pieces.splice(B.pieces.indexOf(q), 1);
    try { return _boardCutSC.apply(this, arguments); } finally { B.pieces.unshift(...done); }
  }; }
function scSel() { return K().board.pieces.filter(p => UI.sel.has(p.id)); }
function scName(st, ps) {
  if (st.k !== 'slice') return st.name;
  const fish = ps.every(p => EZ_FISH.includes((ING[p.ing] || {}).cat)), round = ps.every(p => SC_ROUND.includes((ING[p.ing] || {}).look));
  return fish ? '切り付け' : round ? '輪切り' : ps.some(p => SC_ROUND.includes((ING[p.ing] || {}).look)) ? '薄切り・輪切り' : '薄切り';
}
function scWho(ps) { const n = [...new Set(ps.map(p => (ING[p.ing] || {}).name).filter(Boolean))]; return n.length > 2 ? `${n[0]}など${n.length}種` : n.join('・'); }
ezStyRow = function () {
  const el = $('#kAct'); if (!el || UI.station !== 'board') return;   // 「切る」「皮をむく」「動かす」のどれでも出す
  const sel = scSel(), cut = sel.filter(p => !scDone(p) && !scNeedPeel(p) && (p.ezK || ezKind(p)));   // 切ったものは、ほかの切り方で切りなおさない（ユーザーの希望）
  let bs = [], note = '';
  if (!sel.length) note = K().board.pieces.length ? '食材をタップして選ぶと、その食材の切り方が出ます' : 'まな板に食材を出すと、ここに切り方が出ます';
  else if (!cut.length && sel.some(scNeedPeel)) note = `${scWho(sel.filter(scNeedPeel))}は、先に皮をむこう（「皮をむく」を選んで、食材の上を指でこする）`;
  else if (!cut.length) note = sel.some(p => (ING[p.ing] || {}).wholeFish && !p.filleted) ? '丸ごとの魚は、横になぞると三枚におろせます' : `${scWho(sel)}は、これ以上切れません`;
  else {
    const kinds = new Set(cut.map(p => p.ezK || ezKind(p)));
    const list = EZ_STY.filter(s => !SC_HIDE.includes(s.k) && [...kinds].every(k => s.kinds.includes(k)));
    if (!list.length) note = '野菜と、肉・魚などを一緒に選んでいます。1つずつ選んでね';
    bs = list.map(s => { const b = document.createElement('button'); const nm = scName(s, cut);
      b.className = 'btn sm sc-b' + (UI.ezSty === s.k ? ' on' : ''); b.textContent = nm;
      b.onclick = e => { e.stopPropagation(); UI.ezSty = s.k; const done = new Set(), bef = new Set(K().board.pieces);
        for (const p of cut) { if (!K().board.pieces.includes(p)) continue; if (p.ezG) { if (done.has(p.ezG)) continue; done.add(p.ezG); } ezCutTo(p, s); }
        for (const q of K().board.pieces) if (!bef.has(q) || cut.includes(q)) q.scDone = true;
        UI.sel.clear(); if (typeof updateKitchen === 'function') updateKitchen(); else { updateSel(); updateActions(); } };
      return b; });
  }
  const row = kbRow('切り方', bs); row.classList.add('ez-sty');
  if (note) { const n = document.createElement('span'); n.className = 'sc-note'; n.textContent = note; row.appendChild(n); }
  else { const w = document.createElement('span'); w.className = 'sc-who'; w.textContent = scWho(cut) + '：'; const lab = row.querySelector('.kb-lab'); (lab ? lab.after(w) : row.prepend(w)); }
  const first = el.querySelector('.kb-row'); if (first && first.nextSibling) el.insertBefore(row, first.nextSibling); else el.appendChild(row);
};
// 選ぶ・選ぶのをやめるたびに、切り方の列を作りなおす
const _updateSelSC = updateSel;
updateSel = function () { const r = _updateSelSC.apply(this, arguments); if (UI.screen === 'kitchen' && UI.station === 'board') { const k = [...UI.sel].join(','); if (k !== updateSel._k) { updateSel._k = k; updateActions(); } } return r; };
// なぞったのに切り方をまだ選んでいないとき
const _boardCutSC = boardCut;
boardCut = function (pt) {
  if (!UI.ezSty) { const a = pt.path[0], b = pt.path[pt.path.length - 1]; const [x0, y0] = toMM('board', a[0], a[1]), [x1, y1] = toMM('board', b[0], b[1]);
    if (Math.hypot(x1 - x0, y1 - y0) >= 15 && K().board.pieces.some(p => ezKind(p) && ezHit(p, x0, y0, x1, y1))) { toast('食材をタップして選んでから、下の「切り方」を押してね'); return; } }
  return _boardCutSC.apply(this, arguments);
};
const _hudChipsSC = hudChips;
hudChips = function (st) { const h = _hudChipsSC.apply(this, arguments); return st === 'board' ? h.replace('食材をタップして、下の「切り方」を押すと切れる', '食材をタップ → 下の「切り方」を押すと切れる') : h; };
document.head.insertAdjacentHTML('beforeend', `<style>
.ez-sty .sc-note{font-size:12px;color:#d8bf8f;padding:4px 2px;white-space:normal;line-height:1.4}
.ez-sty .sc-who{font-size:12.5px;color:#ffd98a;font-weight:700;white-space:nowrap;align-self:center;flex:none}
.ez-sty .sc-b.on{box-shadow:0 0 0 2px #e0a93a inset}
.ez-sty .kb-sc{flex-wrap:wrap;overflow:visible;row-gap:5px;-webkit-mask-image:none;mask-image:none;padding-right:0}
</style>`);
