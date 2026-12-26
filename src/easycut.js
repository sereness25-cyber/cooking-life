/* =========================================================
   COOKING LIFE — かんたんに切る
   包丁でなぞった回数で切り方が決まる（自由に切ることはできない）
   ・野菜（野菜・香味野菜・ハーブ）：1回で千切り、2回でみじん切り
   ・ほかの食材（肉・魚・きのこ・果物・豆腐など）：1回で半分、2回で3等分、3回で角切り
   ・丸ごとの魚だけは、今までどおり「内臓を取る」→ 横になぞって三枚におろす
   2回目からは、最初の形（切る前）から切りなおす（全部まな板にあるとき）
   ========================================================= */
const EZ_VEG = ['野菜', '香味野菜', 'ハーブ'];
const EZ_ORIG = {};   // 組 → 切る前の食材（JSON）と重さ
function ezKind(p) {
  const I = ING[p.ing] || {}; if (p.dump || p.sushi || p.wrap || (I.wholeFish && !p.filleted)) return null;
  if (p.pile) return p.ezG ? (p.ezK || null) : null;
  if (!(p.form === 'solid' || (p.form === 'paste' && p.shaped))) return null;
  return EZ_VEG.includes(I.cat) ? 'veg' : 'meat';
}
function ezHit(p, x0, y0, x1, y1) {
  const L = p.x - p.fw / 2, R = p.x + p.fw / 2, T = p.y - p.fh / 2, Bo = p.y + p.fh / 2;
  for (let i = 0; i <= 32; i++) { const t = i / 32, xx = lerp(x0, x1, t), yy = lerp(y0, y1, t); if (xx > L && xx < R && yy > T && yy < Bo) return true; }
  return false;
}
const EZ_MSG = { veg: ['千切りにした（もう1回なぞるとみじん切り）', 'みじん切りにした'], meat: ['半分に切った（もう1回なぞると3等分）', '3等分にした（もう1回なぞると角切り）', '角切りにした'] };
function ezStep(p) {
  const B = K().board, kind = p.ezK || ezKind(p), n = (p.ezN || 0) + 1, max = kind === 'veg' ? 2 : 3;
  if (n > max) { toast(kind === 'veg' ? 'もうみじん切りになっています' : 'もう角切りになっています'); return; }
  const g = p.ezG || ('ez' + nid()); let base = p;
  if (n > 1) {
    const grp = B.pieces.filter(q => q.ezG === g); const o = EZ_ORIG[g]; const W = grp.reduce((a, q) => a + q.w, 0);
    if (o && grp.length && Math.abs(W - o.w) < o.w * .03) {   // 全部まな板にある → 切る前の形から切りなおす
      base = JSON.parse(o.json); base.id = nid(); base.washed = grp.every(q => q.washed); if (grp[0].peel != null) base.peel = Math.min(...grp.map(q => q.peel));
      for (const q of grp) { const i = B.pieces.indexOf(q); if (i >= 0) B.pieces.splice(i, 1); UI.sel.delete(q.id); }
      B.pieces.push(base);
    }
  } else EZ_ORIG[g] = { json: JSON.stringify(p), w: p.w };
  const before = new Set(B.pieces); const ax = base.fw >= base.fh ? 'x' : 'y';
  if (kind === 'veg') autoCut(base, n === 1 ? 'jul' : 'mince');
  else if (n === 1) splitPiece('board', base, ax, .5);
  else if (n === 2) { const r = splitPiece('board', base, ax, 1 / 3); if (r) { const big = r[0].w > r[1].w ? r[0] : r[1]; splitPiece('board', big, ax, .5); } }
  else if (Math.max(base.fw, base.fh) >= 60) autoCut(base, 'cube');
  else {   // 小さいもの：縦に3つ、それぞれを横に3つ
    const mi = ax === 'x' ? 'y' : 'x'; const th = [];
    const r = splitPiece('board', base, ax, 1 / 3); if (r) { const big = r[0].w > r[1].w ? r[0] : r[1]; const r2 = splitPiece('board', big, ax, .5); th.push(r[0] === big ? r[1] : r[0], ...(r2 || [big])); } else th.push(base);
    for (const q of th) { const s1 = splitPiece('board', q, mi, 1 / 3); if (s1) { const bg = s1[0].w > s1[1].w ? s1[0] : s1[1]; splitPiece('board', bg, mi, .5); } }
    afterCutHygiene(B.pieces.filter(q => !before.has(q))); addXP('knife', 1); logStep(`${ING[base.ing].name}を角切り`); sfx('chop');
  }
  const made = B.pieces.filter(q => !before.has(q) || q === base);
  for (const q of made) { q.ezG = g; q.ezN = n; q.ezK = kind; }
  if (kind === 'meat' && n < 3) { afterCutHygiene(made); addXP('knife', 1); logStep(`${ING[base.ing].name}を${n === 1 ? '半分' : '3等分'}に切る`); sfx('chop'); }
  toast(`${ING[base.ing].name}を${EZ_MSG[kind][n - 1]}`);
}
const _boardCutEZ = boardCut;
boardCut = function (pt) {
  const a = pt.path[0], b = pt.path[pt.path.length - 1];
  const [x0, y0] = toMM('board', a[0], a[1]), [x1, y1] = toMM('board', b[0], b[1]);
  if (Math.hypot(x1 - x0, y1 - y0) < 15) return _boardCutEZ.apply(this, arguments);
  const B = K().board; const hits = B.pieces.filter(p => ezKind(p) && ezHit(p, x0, y0, x1, y1));
  // 丸ごとの魚（三枚おろし）だけは今までどおり。ほかはいったんよけて、自由には切らない
  const vertical = Math.abs(x1 - x0) < Math.abs(y1 - y0);
  const fish = B.pieces.filter(p => (ING[p.ing] || {}).wholeFish && !p.filleted && !p.pile && (!vertical || !p.gutted));
  if (vertical && B.pieces.some(p => (ING[p.ing] || {}).wholeFish && p.gutted && !p.filleted && !p.pile && ezHit(p, x0, y0, x1, y1))) toast('丸ごとの魚は、横になぞると三枚におろせるよ'); const rest = B.pieces.filter(p => !fish.includes(p));
  B.pieces.length = 0; B.pieces.push(...fish);
  let r; try { r = _boardCutEZ.apply(this, arguments); } finally { const now = B.pieces.slice(); B.pieces.length = 0; B.pieces.push(...rest, ...now); }
  const done = new Set();
  for (const p of hits) { if (!B.pieces.includes(p)) continue; if (p.ezG) { if (done.has(p.ezG)) continue; done.add(p.ezG); } ezStep(p); }
  return r;
};
// まな板の説明の1行も、切り方のきまりに合わせる
const _hudChipsEZ = hudChips;
hudChips = function (st) { const h = _hudChipsEZ.apply(this, arguments); return st === 'board' ? h.replace('スワイプで切る（端から端まで）・タップで選択', 'なぞった回数で切り方が決まる（野菜：千切り→みじん切り／ほか：半分→3等分→角切り）・タップで選択') : h; };
