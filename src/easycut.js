/* =========================================================
   COOKING LIFE — かんたんに切る
   包丁でなぞった向きと回数で切り方が決まる（自由に切ることはできない）
   縦になぞる：野菜（野菜・香味野菜・ハーブ）は1回で千切り・2回でみじん切り
             ほかの食材（肉・魚・きのこ・果物・豆腐など）は1回で半分・2回で3等分・3回で角切り
   横になぞる：1回で輪切り（玉ねぎ・にんじんなど丸い野菜）か薄切り、2回で細切り
   向きは変えられない（縦に切ったものは横に、横に切ったものは縦には切れない）
   ・丸ごとの魚だけは、今までどおり「内臓を取る」→ 横になぞって三枚におろす
   2回目からは、最初の形（切る前）から切りなおす（全部まな板にあるとき）
   ========================================================= */
const EZ_VEG = ['野菜', '香味野菜', 'ハーブ'];
const EZ_FISH = ['魚介類', 'マグロ', '鮭', '魚（切り身）', 'ふぐ', 'カニ', 'イカ', 'ホタテ', 'うなぎ'];   // 横に1回で「切り付け」（にぎり・刺身用 8mm）
const EZ_ORIG = {};
const EZ_WEAR = .5;   // 1回なぞるごとに下がる切れ味（包丁の減りやすさをかける）   // 組 → 切る前の食材（JSON）と重さ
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
// 薄切り（1回）・細切り（2回）：長い向きに 4mm ずつ、細切りはさらに 9mm 幅に
function ezCutAxis(arr, axis, st) { const out = []; for (const q of arr) { let cur = q, guard = 0; while (cur && (axis === 'x' ? cur.fw : cur.fh) > st * 1.6 && guard++ < 80) { const f = st / (axis === 'x' ? cur.fw : cur.fh); const r = splitPiece('board', cur, axis, f + (Math.random() - .5) * .03 * (1 - lvl(S.skills.knife) / 10)); if (!r) break; out.push(r[0]); cur = r[1]; } if (cur) out.push(cur); } return out; }
function ezSlice(p, fine) {
  const B = K().board; const ax = p.fw >= p.fh ? 'x' : 'y', mi = ax === 'x' ? 'y' : 'x';
  const fish = !fine && EZ_FISH.includes((ING[p.ing] || {}).cat);
  let list = ezCutAxis([p], ax, fish ? 8 : 4); if (fine) list = ezCutAxis(list, mi, 9);
  if (fish) for (const q of list) { if (q.dims[2] < 12) { q.kiri = true; continue; } const d = q.dims; const nd = ax === 'x' ? [d[1], d[2], d[0]] : [d[0], d[2], d[1]]; q.dims = nd; q.fw = nd[0]; q.fh = nd[1]; q.kiri = true; }   // 切り付けは寝かせて置く（上から見て広い面）
  S.tools.sharp = Math.max(5, S.tools.sharp - list.length * .05 * KNIVES[S.tools.knife].wear); addXP('knife', 1 + list.length * .2);
  if (list.length > 30 && !ezSlice.noG) gatherPieces('board', list.filter(q => B.pieces.includes(q)));   // いくつかの切れ端をまとめて切るときは、山にしない（見た目がそろうように）
  afterCutHygiene(list); logStep(`${ING[p.ing].name}を${fine ? '細切り' : fish ? '切り付け' : '薄切り'}`); sfx('chop');
}
function ezStep(p, dir) {
  dir = dir || 'v';
  const sharp0 = S.tools.sharp;   // 切れ味は、なぞった回数で一定だけ下がる（切った数では下げない）
  const B = K().board, kind = p.ezK || ezKind(p), same = !!p.ezG && (p.ezD || 'v') === dir, n = same ? (p.ezN || 0) + 1 : 1;
  const max = dir === 'h' ? 2 : kind === 'veg' ? 2 : 3;
  if (n > max) { toast(dir === 'h' ? 'もう細切りになっています' : kind === 'veg' ? 'もうみじん切りになっています' : 'もう角切りになっています'); return; }
  if (p.ezG && !same) { toast((p.ezD || 'v') === 'v' ? '縦に切ったものは、横には切れません' : '横に切ったものは、縦には切れません'); return; }   // 向きを変えては切らない（縦から横も、横から縦も）
  // なぞった回数は、縦・横あわせて数える（縦3回のあとに横3回、のようには切れない）
  const T = p.ezG ? (p.ezT != null ? p.ezT : (p.ezN || 0)) : 0, maxT = kind === 'veg' ? 2 : 3;
  if (T >= maxT) { toast('もうこれ以上は切れません（縦・横あわせて' + maxT + '回まで）'); return; }
  // 組（ひとつの食材を切った切れ端たち）。EZ_ORIG[g].run は「今の向きで切りはじめる前」の切れ端（JSON）と、全体の重さ
  // 同じ向き：その前の形から切りなおす（半分→3等分）。向きを変えた：今の切れ端を、それぞれその向きで切る（半分→それぞれ薄切り）
  let g = p.ezG || ('ez' + nid()); let tg = [p];
  if (p.ezG) {
    const grp = B.pieces.filter(q => q.ezG === g); let o = EZ_ORIG[g]; const W = grp.reduce((a, q) => a + q.w, 0);
    if (o && !o.run) o = EZ_ORIG[g] = { run: [o.json], w: o.w };
    if (o && grp.length && Math.abs(W - o.w) < o.w * .03) {   // 全部まな板にある
      if (same || grp.some(q => q.pile)) {   // 細かくなって山になったものは、向きを変えても切りはじめる前の形から
        const wa = grp.every(q => q.washed), pe = grp[0].peel != null ? Math.min(...grp.map(q => q.peel)) : null;
        for (const q of grp) { const i = B.pieces.indexOf(q); if (i >= 0) B.pieces.splice(i, 1); UI.sel.delete(q.id); }
        tg = o.run.map(js => { const q = JSON.parse(js); q.id = nid(); q.washed = wa; if (pe != null) q.peel = pe; B.pieces.push(q); return q; });
      } else {
        o.run = grp.map(q => JSON.stringify(q)); tg = grp;
      }
    } else if (!same) {   // 一部をほかへ移したあとに向きを変えた：なぞった1切れだけを、新しい組として切る
      if (p.pile) { toast('もう細かくなっているので、切りなおせません'); return; }
      g = 'ez' + nid(); EZ_ORIG[g] = { run: [JSON.stringify(p)], w: p.w };
    }
  } else EZ_ORIG[g] = { run: [JSON.stringify(p)], w: p.w };
  const before = new Set(B.pieces); const base = tg[0];
  const cutOne = base => { const ax = base.fw >= base.fh ? 'x' : 'y';
  if (dir === 'h') ezSlice(base, n === 2);
  else if (kind === 'veg') autoCut(base, n === 1 ? 'jul' : 'mince');
  else if (n === 1) splitPiece('board', base, ax, .5);
  else if (n === 2) { const r = splitPiece('board', base, ax, 1 / 3); if (r) { const big = r[0].w > r[1].w ? r[0] : r[1]; splitPiece('board', big, ax, .5); } }
  else if (Math.max(base.fw, base.fh) >= 60) autoCut(base, 'cube');
  else {   // 小さいもの：縦に3つ、それぞれを横に3つ
    const mi = ax === 'x' ? 'y' : 'x'; const th = [];
    const r = splitPiece('board', base, ax, 1 / 3); if (r) { const big = r[0].w > r[1].w ? r[0] : r[1]; const r2 = splitPiece('board', big, ax, .5); th.push(r[0] === big ? r[1] : r[0], ...(r2 || [big])); } else th.push(base);
    for (const q of th) { const s1 = splitPiece('board', q, mi, 1 / 3); if (s1) { const bg = s1[0].w > s1[1].w ? s1[0] : s1[1]; splitPiece('board', bg, mi, .5); } }
    afterCutHygiene(B.pieces.filter(q => !before.has(q))); addXP('knife', 1); logStep(`${ING[base.ing].name}を角切り`); sfx('chop');
  } };
  ezSlice.noG = tg.length > 1; try { for (const q of tg) cutOne(q); } finally { ezSlice.noG = false; }
  const made = B.pieces.filter(q => !before.has(q) || tg.includes(q));
  for (const q of made) { q.ezG = g; q.ezN = n; q.ezK = kind; q.ezD = dir; q.ezT = T + 1; }
  if (dir === 'v' && kind === 'meat' && n < 3) { afterCutHygiene(made); addXP('knife', 1); logStep(`${ING[base.ing].name}を${n === 1 ? '半分' : '3等分'}に切る`); sfx('chop'); }
  const big = made.reduce((a, q) => (!a || q.w > a.w ? q : a), null);
  const what = dir === 'h' && n === 1 && EZ_FISH.includes((ING[base.ing] || {}).cat) ? '切り付け（にぎり・刺身用）にした' : dir === 'v' && kind === 'meat' && n < 3 ? (n === 1 ? '半分に切った' : '3等分にした') : `${big ? cutStyle(big) : ''}にした`;
  const nxt = n < max && T + 1 < maxT ? (dir === 'h' ? '（もう1回横になぞると細切り）' : kind === 'veg' ? '（もう1回縦になぞるとみじん切り）' : n === 1 ? '（もう1回縦になぞると3等分）' : '（もう1回縦になぞると角切り）') : '';
  S.tools.sharp = Math.max(5, sharp0 - EZ_WEAR * KNIVES[S.tools.knife].wear);
  toast(`${ING[base.ing].name}を${what}${nxt}`);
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
  for (const p of hits) { if (!B.pieces.includes(p)) continue; if (p.ezG) { if (done.has(p.ezG)) continue; done.add(p.ezG); } ezStep(p, vertical ? 'v' : 'h'); }
  return r;
};
// まな板の説明の1行も、切り方のきまりに合わせる
const _hudChipsEZ = hudChips;
hudChips = function (st) { const h = _hudChipsEZ.apply(this, arguments); return st === 'board' ? h.replace('スワイプで切る（端から端まで）・タップで選択', '縦：野菜は千切り→みじん切り、ほかは半分→3等分→角切り／横：輪切り・薄切り→細切り') : h; };

// 切り付けた魚は「切り付け」と呼ぶ
const _cutStyleEZ = cutStyle;
cutStyle = function (p) { if (p && p.kiri && !p.pile) return '切り付け'; return _cutStyleEZ.apply(this, arguments); };
