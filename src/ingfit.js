/* =========================================================
   COOKING LIFE — 機材に合う食材だけを選べるように
   ・まな板：切るものだけ（卵・麺・米・ひき肉・缶詰・骨・皮などは出さない）
   ・まな板に乗っていても、切るものでなければ切らない（つぶれるだけにしない）
   ・フライパン・オーブン：骨・乾燥大豆・麹・麦芽・ホップは出さない
   ========================================================= */
const FIT_NOBOARD_CAT = ['卵', '麺類', '米', '発酵材料', '醸造材料', '生地・皮'];
const FIT_NOBOARD_ID = ['tunacan', 'corn', 'ikura', 'tobiko', 'uni', 'k_miso', 'daizu', 'moyashi', 'edamame'];
const FIT_NOHEAT_CAT = ['発酵材料', '醸造材料'];
function fitBone(I) { return I.cat === 'だし素材・副産物' && /骨|ガラ/.test(I.name); }
function fitNoBoard(id) {
  const I = ING[id]; if (!I) return false;
  if (I.kind && I.kind !== 'solid') return true;   // ひき肉・すり身・ご飯・飲みもの
  if (FIT_NOBOARD_CAT.includes(I.cat) || fitBone(I)) return true;
  if (FIT_NOBOARD_ID.includes(id)) return true;
  return /缶）?$|（乾燥）$/.test(I.name);   // 缶詰・乾物
}
function fitStation(st, id) {
  const I = ING[id]; if (!I) return true;
  if (st === 'board') return !fitNoBoard(id);
  if (st === 'pan' || st === 'oven') return !(FIT_NOHEAT_CAT.includes(I.cat) || fitBone(I) || /（乾燥）/.test(I.name));
  return true;
}
// 切らない食材は、まな板でなぞっても切らない
const _ezStepFIT = ezStep;
ezStep = function (p, dir) {
  if (p && p.look !== 'mix' && !p.cut && fitNoBoard(p.ing)) { toast(`${(ING[p.ing] || {}).name || 'これ'}は、まな板では切りません`); return; }
  return _ezStepFIT.apply(this, arguments);
};
// 食材パネル：いまの機材に合わないものは出さない
const _updateDrawerFIT = updateDrawer;
updateDrawer = function () {
  const r = _updateDrawerFIT.apply(this, arguments);
  if (UI.dtab !== 'ing') return r;
  const l = document.getElementById('dl'); if (!l) return r;
  const st = UI.station; let hid = 0;
  l.querySelectorAll('[data-take]').forEach(b => { const x = S.inv.find(q => String(q.uid) === b.dataset.take); if (x && !x.dish && !fitStation(st, x.id)) { b.remove(); hid++; } });
  if (hid) {
    const msg = `<div class="muted fit-note">${ST_NAME[st] || 'この機材'}で使わない食材 ${hid}品は出していません（${st === 'board' ? '鍋・ボウルなど' : 'ほかの機材'}を選ぶと出ます）</div>`;
    const hint = l.querySelector('.ihint'); if (hint) hint.insertAdjacentHTML('afterend', msg); else l.insertAdjacentHTML('afterbegin', msg);
  }
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>.fit-note{grid-column:1/-1;font-size:11.5px;padding:2px 4px 6px}</style>`);
