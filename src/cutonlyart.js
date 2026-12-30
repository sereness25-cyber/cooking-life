/* =========================================================
   COOKING LIFE — 切ったあとの絵がない切り方は出さない
   ・まな板の「切り方」の列に、その食材を切ったとき「切ったあとの絵（CUT_SPR）」が出る切り方だけを並べる
   ・確かめ方：選んだ食材の写しを、見えないところで実際に切ってみる（まな板・切れ味・経験値・記録はもとに戻す）
   ・結果は食材・重さ・形ごとに覚えておく
   ========================================================= */
const EZ_ART_C = new Map();
// いろいろな食材で使い回している「切り方だけの絵」は、その食材の絵として数えない
const EZ_GENERIC = new Set(['uc_mijin', 'uc_sengiri', 'uc_hosogiri', 'uc_kakugiri', 'uc_butsugiri', 'uc_wagiri', 'uc_sainome', 'uc_kiritsuke', 'uc_kaku_big', 'uc_mijin_fine', 'uc_koguchi', 'uc_kizami']);
let EZ_PRED = false;
function ezArtBase(p) {
  if (p.ezG && EZ_FIRST[p.ezG]) { try { const b = JSON.parse(EZ_FIRST[p.ezG].json); ezClean(b); return b; } catch (e) { } }
  const b = JSON.parse(JSON.stringify(p)); ezClean(b); return b;
}
function ezArtOk(p, st) {
  const base = ezArtBase(p);
  const key = [base.ing, st.k, Math.round(base.w / 20), (base.dims || []).map(d => Math.round(d / 8)).join(','), base.cut ? 1 : 0, base.peel != null ? Math.round(base.peel) : '-'].join('|');
  if (EZ_ART_C.has(key)) return EZ_ART_C.get(key);
  const m0 = CUT_SPR[base.ing] || {}, m = {}; for (const n in m0) if (!EZ_GENERIC.has(m0[n])) m[n] = m0[n]; const keys = new Set(Object.values(m));
  // その切り方の名前の絵がなければ出さない（細切りなのに薄切りの絵になる、などを防ぐ）
  const NM = { jul: ['千切り'], mince: ['みじん切り'], cube: ['角切り', '大きめの角切り', 'ぶつ切り'], slice: ['薄切り', '輪切り', '切り付け', '小口切り'], fine: ['細切り'], half: null, third: null };
  const want = NM[st.k];
  if (!keys.size || (want && !want.some(n => m[n] && SPRITE_MAP[m[n]]))) { EZ_ART_C.set(key, false); return false; }
  const B = K().board, k = K();
  const keep = { pieces: B.pieces, stain: B.stain, dirty: B.dirty, sharp: S.sharp, tsharp: S.tools ? S.tools.sharp : null, uidc: S.uidc, skills: JSON.stringify(S.skills), bdirty: S.boardDirty, log: k.log ? JSON.stringify(k.log) : null,
    sel: [...UI.sel], first: Object.assign({}, EZ_FIRST), orig: Object.assign({}, EZ_ORIG), parts: typeof particles !== 'undefined' ? particles.length : 0, ezSty: UI.ezSty };
  const fns = {}; for (const f of ['toast', 'sfx', 'logStep', 'addXP', 'updateKitchen', 'ingFlash', 'questEv', 'achEv', 'updateSel', 'updateActions']) if (typeof window[f] === 'function') { fns[f] = window[f]; window[f] = () => { }; }
  let ok = true; EZ_PRED = true;
  try {
    base.id = nid(); B.pieces = [base]; B.stain = [];
    ezCutTo(base, st);
    ok = B.pieces.length > 0 && B.pieces.every(r => { const sp = pieceSprite(r); return !!(sp && keys.has(sp.key)); });
  } catch (e) { ok = true; window.__oaErr = String(e && e.stack || e); }   // 確かめられないときは出しておく
  finally {
    EZ_PRED = false;
    for (const f in fns) window[f] = fns[f];
    B.pieces = keep.pieces; B.stain = keep.stain; B.dirty = keep.dirty; S.sharp = keep.sharp; if (S.tools && keep.tsharp != null) S.tools.sharp = keep.tsharp; S.uidc = keep.uidc; S.skills = JSON.parse(keep.skills); S.boardDirty = keep.bdirty;
    if (keep.log != null) k.log = JSON.parse(keep.log);
    UI.sel.clear(); for (const x of keep.sel) UI.sel.add(x); UI.ezSty = keep.ezSty;
    for (const x in EZ_FIRST) if (!(x in keep.first)) delete EZ_FIRST[x]; Object.assign(EZ_FIRST, keep.first);
    for (const x in EZ_ORIG) if (!(x in keep.orig)) delete EZ_ORIG[x]; Object.assign(EZ_ORIG, keep.orig);
    if (typeof particles !== 'undefined') particles.length = Math.min(particles.length, keep.parts);
  }
  EZ_ART_C.set(key, ok); return ok;
}
// 切り方の列：絵が出る切り方だけ（選んだ食材のどれか1つでも絵が出れば出す）
const _ezStyRowOA = ezStyRow;
ezStyRow = function () {
  const r = _ezStyRowOA.apply(this, arguments);
  const row = document.querySelector('#kAct .ez-sty'); if (!row) return r;
  const cut = scSel().filter(p => p.ezK || ezKind(p)); if (!cut.length) return r;
  const kinds = new Set(cut.map(p => p.ezK || ezKind(p)));
  const list = EZ_STY.filter(s => !SC_HIDE.includes(s.k) && [...kinds].every(k => s.kinds.includes(k)));
  const btns = [...row.querySelectorAll('.sc-b')]; if (btns.length !== list.length) return r;
  let left = 0;
  btns.forEach((b, i) => { if (cut.some(p => ezArtOk(p, list[i]))) left++; else b.remove(); });
  if (!left && btns.length) {
    const who = row.querySelector('.sc-who'); if (who) who.remove();
    const n = document.createElement('span'); n.className = 'sc-note'; n.textContent = `${scWho(cut)}は、切ったあとの絵がまだないので、ここでは切れません`; row.appendChild(n);
  }
  return r;
};
// なぞって切るとき：前に選んだ切り方でも、絵が出ないなら切らない
const _ezCutToOA = ezCutTo;
ezCutTo = function (p, st) {
  if (!EZ_PRED && p && st && !ezArtOk(p, st)) { toast(`${(ING[p.ing] || {}).name || 'この食材'}の「${ezStyName(st, p)}」は、切ったあとの絵がまだないので切れません`); return; }
  return _ezCutToOA.apply(this, arguments);
};
