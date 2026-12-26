/* =========================================================
   COOKING LIFE — キッチンのボタンをわかりやすく
   ・機材のボタン（#kAct）：「なぞると」（指の操作の切りかえ）／「操作」／「片づけ」に分けて、折り返して全部見せる
   ・選んだ食材のボタン（#kSel）：「移す」（ほかの機材へ）／「する」／「しまう」に分ける
   いろいろなファイルがボタンを足すので、できあがったボタンを最後に並べかえる
   ========================================================= */
(function () {
  const css = `
#kAct.kb{display:flex;flex-direction:column;gap:4px;overflow:visible}
.kb-row{display:flex;gap:4px;align-items:center;min-width:0}
.kb-lab{flex:0 0 auto;font-size:10.5px;color:#cfae7a;width:34px;line-height:1.15;letter-spacing:.02em;text-align:center}
.kb-sc{flex:1;min-width:0;display:flex;gap:4px;align-items:center;overflow-x:auto;scrollbar-width:none;padding:1px 14px 1px 0;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 18px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 18px),transparent)}
.kb-sc::-webkit-scrollbar{display:none}
.kb-sc>*{flex:0 0 auto}
#kAct .kb-sc>button{padding-left:7px;padding-right:7px}
.kb-seg{display:inline-flex;border:1.5px solid #c99a4c;border-radius:999px;overflow:hidden}
.kb-seg .btn.sm{border:0;border-radius:0;margin:0;min-height:30px;padding:3px 12px;background:transparent;box-shadow:none}
.kb-seg .btn.sm+.btn.sm{border-left:1px solid #6b4e2a}
.kb-seg .btn.sm.on{background:linear-gradient(180deg,#f3c26b,#d99a3a);color:#2a1a0c;font-weight:700}
.kb-sep{width:1px;height:24px;background:#5a4630;margin:0 2px}
.kb-row .btn.sm{min-height:30px;padding:3px 10px;font-size:12.5px}
.kb-guide{margin-left:auto}
#kSel .bar.kb{display:flex;flex-direction:column;gap:4px;overflow:visible}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
const KB_MODE = { m_knife: '切る', m_peel: '皮をむく', m_move: '動かす', pm_move: '並べる', pm_sauce: 'ソースを描く', sm_move: '動かす', sm_press: '握る' };
const KB_TIDY = ['washboard', 'cleanpan', 'cleanpot', 'cleanplate', 'trash', 'dropoil', 'bowldrain'];
const KB_GUIDE = ['stguide', 'bowlguide'];
function kbRow(lab, btns, extra) { const r = document.createElement('div'); r.className = 'kb-row'; if (lab) { const l = document.createElement('span'); l.className = 'kb-lab'; l.textContent = lab; r.appendChild(l); } const sc = document.createElement('div'); sc.className = 'kb-sc'; for (const b of btns) sc.appendChild(b); r.appendChild(sc); if (extra) { extra.style.flex = '0 0 auto'; r.appendChild(extra); } return r; }
function kbArrange() {
  const el = $('#kAct'); if (!el) return; const bs = [...el.querySelectorAll(':scope > button, :scope > .kb-row button')]; if (!bs.length) return;
  const mode = [], guide = [], tidy = [], main = [], dish = [];
  for (const b of bs) { const a = b.dataset.a || ''; if (a === 'guide') continue;   // 切る位置のガイドは、自由に切らなくなったので出さない
    if (/^dish_/.test(a)) { dish.push(b); continue; }
    if (KB_MODE[a]) { b.textContent = KB_MODE[a]; mode.push(b); } else if (KB_GUIDE.includes(a)) { b.textContent = 'できること'; guide.push(b); } else if (KB_TIDY.includes(a)) { if (a === 'trash') b.textContent = UI.sel && UI.sel.size ? `廃棄（${UI.sel.size}品）` : '全部廃棄'; tidy.push(b); } else main.push(b); }
  el.innerHTML = ''; el.classList.add('kb');
  if (mode.length) { const seg = document.createElement('span'); seg.className = 'kb-seg'; mode.forEach(b => seg.appendChild(b)); guide.forEach(b => b.classList.add('kb-guide')); el.appendChild(kbRow('指で', [seg], guide[0])); }
  else if (guide.length) { if (UI.station === 'pan' || UI.station === 'pot') main.splice(Math.min(4, main.length), 0, ...guide); else if (UI.station === 'oven') main.splice(Math.min(2, main.length), 0, ...guide); else main.unshift(...guide); }   // フライパン・鍋は、よく使う4つを先に
  const row = [...main]; if (tidy.length) { const s = document.createElement('span'); s.className = 'kb-sep'; row.push(s, ...tidy); }
  if (row.length) el.appendChild(kbRow('操作', row));
  if (dish.length) { const seg = document.createElement('span'); seg.className = 'kb-seg'; dish.forEach(b => seg.appendChild(b)); el.appendChild(kbRow('皿', [seg])); }   // 皿えらびは別の列に
}
function kbArrangeSel() {
  const el = $('#kSel'); if (!el || el.hidden) return; const bar = el.querySelector('.bar'); if (!bar || bar.classList.contains('kb')) return;
  const bs = [...bar.querySelectorAll('button')]; const pills = [...bar.querySelectorAll('.pill')];
  const move = [], keep = [], other = [];
  for (const b of bs) { const a = b.dataset.a || ''; if (/^to_/.test(a)) { b.textContent = b.textContent.replace(/^→/, ''); move.push(b); } else if (a === 'store' || a === 'discard') keep.push(b); else other.push(b); }
  bar.innerHTML = ''; bar.classList.add('kb');
  if (move.length) bar.appendChild(kbRow('移す', move));
  const sep = document.createElement('span'); sep.className = 'kb-sep';
  const row = [...pills, ...other]; if (keep.length) row.push(...(row.length ? [sep] : []), ...keep);
  if (row.length) bar.appendChild(kbRow('する', row));
}
const _updateActionsKB = updateActions;
updateActions = function () { const r = _updateActionsKB.apply(this, arguments); try { kbArrange(); } catch (e) { console.error(e); } return r; };
const _updateSelKB = updateSel;
updateSel = function () { const r = _updateSelKB.apply(this, arguments); try { kbArrangeSel(); } catch (e) { console.error(e); } return r; };
