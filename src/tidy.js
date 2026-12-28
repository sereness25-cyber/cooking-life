/* =========================================================
   COOKING LIFE — まな板の画面を整理（文字を減らして、まな板を広く）
   ・まな板の上の「今：○○／ヒント」の吹き出しは出さない（上の「次にやること」と、選んだ食材の欄で分かる）
   ・レシピガイドは1行に（ガイド：名前・人数・材料と手順・買う・×）。「何人分」は開いたときだけ
   ・下の食材の欄：説明2行を1行に。分類ボタンは食材が9品以上のときだけ
   ========================================================= */
const _stgStatusT = stgStatus;
stgStatus = function (st) { if (st === 'board') return null; return _stgStatusT.apply(this, arguments); };

const _updateTopT = updateTop;
updateTop = function () {
  const r = _updateTopT.apply(this, arguments);
  const g = document.querySelector('#kTop .guide'); if (!g || !S.guide || g.dataset.tidy) return r;
  g.dataset.tidy = '1'; g.classList.add('tg');
  const row = g.querySelector(':scope > .row'); const b = row && row.querySelector('b');
  if (b) { const n = (S.guide.n || 1); b.textContent = b.textContent.replace('レシピガイド：', 'ガイド：') + (n > 1 ? `（${n}人分）` : ''); }
  const lab = { buy: '買う', tog: UI.guideOpen ? '閉じる' : '材料・手順', end: '✕' };
  g.querySelectorAll('[data-g]').forEach(x => { if (lab[x.dataset.g]) x.textContent = lab[x.dataset.g]; if (x.dataset.g === 'end') x.setAttribute('aria-label', 'ガイドを終える'); });
  const bn = g.querySelector('.bt-n'); if (bn && !UI.guideOpen) bn.remove();
  return r;
};

const _updateDrawerT = updateDrawer;
updateDrawer = function () {
  const r = _updateDrawerT.apply(this, arguments);
  const l = document.getElementById('dl'); if (!l) return r;
  const hint = l.querySelector('.ihint'), fit = l.querySelector('.fit-note');
  if (hint && fit) { const m = fit.textContent.match(/(\d+)品/); hint.innerHTML += `<span class="tg-hid">・使わない${m ? m[1] + '品' : '食材'}はかくしています</span>`; fit.remove(); }
  else if (fit) fit.classList.add('tg-fit');
  const fil = l.querySelector('.ifil'); if (fil && l.querySelectorAll('[data-take]').length <= 8 && !UI.ingGrp) fil.remove();
  return r;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.guide.tg{padding:6px 10px}.guide.tg>.row{flex-wrap:nowrap;gap:6px;align-items:center}
.guide.tg>.row>b{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}
.guide.tg>.row>.row{flex:none;flex-wrap:nowrap;gap:4px}.guide.tg [data-g]{padding:4px 10px;min-height:30px;font-size:12.5px}
.guide.tg .bt-n{margin-top:4px}
.ihint{font-size:12px}.tg-hid{color:#b9a27c;font-size:11px}
</style>`);
// 食材を選んで「移す・する」の欄が出たら、下の食材の欄を自動でたたむ（選ぶのをやめたら元に戻す）
let tgSelN = 0;
const _updateSelT = updateSel;
updateSel = function () {
  const r = _updateSelT.apply(this, arguments);
  const n = UI.screen === 'kitchen' ? UI.sel.size : 0;
  if (n > 0 && tgSelN === 0 && !UI.drawerMini) { UI.drawerMini = true; UI._autoMini = true; updateDrawer(); setTimeout(() => { if (typeof sizeCanvas === 'function') sizeCanvas(); }, 50); }
  else if (n === 0 && tgSelN > 0 && UI._autoMini) { UI.drawerMini = false; UI._autoMini = false; updateDrawer(); setTimeout(() => { if (typeof sizeCanvas === 'function') sizeCanvas(); }, 50); }
  tgSelN = n; return r;
};
// 選んでいるあいだに自分で開いたら、そのまま（選ぶのをやめても勝手に変えない）
const _updateDrawerT2 = updateDrawer;
updateDrawer = function () { if (UI._autoMini && !UI.drawerMini) UI._autoMini = false; return _updateDrawerT2.apply(this, arguments); };
