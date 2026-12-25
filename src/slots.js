/* =========================================================
   COOKING LIFE — セーブスロット（3つ・仮）。タイトルで選ぶ・設定で切り替え／コピー／削除
   ========================================================= */
function slotInfo(n) { const s = loadSave(n); if (!s) return null; return { day: s.day || 1, money: s.money || 0, env: (ENVS[s.env] || {}).name || '', at: s.savedAt || 0 }; }
function slotsUsed() { const a = []; for (let n = 1; n <= SLOT_N; n++) if (slotInfo(n)) a.push(n); return a; }
function slotWhen(t) { if (!t) return ''; const d = new Date(t); const p = x => String(x).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function slotDesc(n) { const i = slotInfo(n); return i ? `${i.day}日目・${yen(i.money)}${i.env ? '・' + esc(i.env) : ''}${i.at ? `<br>最後のセーブ ${slotWhen(i.at)}` : ''}` : '空き'; }
function slotLoad(n) { const s = loadSave(n); if (!s) return; setSlot(n); S = migrate(s); registerCustom(); S.rest.open = false; S.rest.cust = []; closeModal(); UI.screen = 'hub'; render(); toast(`スロット${n}を読み込みました`); }
/** タイトルの枠えらび。mode: load（続きから）／new（新しく始める） */
function slotPicker(mode, env) {
  const rows = []; for (let n = 1; n <= SLOT_N; n++) { const used = !!slotInfo(n);
    rows.push(`<div class="item"><div class="grow"><div class="t">スロット${n}</div><div class="s">${slotDesc(n)}</div></div>${mode === 'load' ? `<button class="btn sm pri" data-sl="${n}" ${used ? '' : 'disabled'}>読み込む</button>` : `<button class="btn sm ${used ? '' : 'pri'}" data-sl="${n}">${used ? '上書き' : 'ここに作る'}</button>`}</div>`); }
  const b = modal(`<h3>${mode === 'load' ? '続きから（スロットを選ぶ）' : `${esc(ENVS[env].name)}で始める（セーブする枠を選ぶ）`}</h3><div class="list">${rows.join('')}</div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-x="close">閉じる</button></div>`);
  b.querySelector('[data-x=close]').onclick = closeModal;
  b.querySelectorAll('[data-sl]').forEach(x => x.onclick = () => { const n = +x.dataset.sl;
    if (mode === 'load') return slotLoad(n);
    const go2 = () => { closeModal(); setSlot(n); newGame(env); save(); UI.screen = 'hub'; render(); toast(`${ENVS[env].name}で料理人生のはじまり（スロット${n}）`); };
    if (slotInfo(n)) { closeModal(); confirmBox(`スロット${n}のデータを上書きして新しく始めますか？`, '始める', go2); } else go2(); });
}
/** 設定の「セーブスロット」：切り替え・コピー・削除 */
function slotManage() {
  save(); const rows = []; for (let n = 1; n <= SLOT_N; n++) { const used = !!slotInfo(n), cur = n === SLOT;
    rows.push(`<div class="item" style="flex-wrap:wrap"><div class="grow" style="flex-basis:100%"><div class="t">スロット${n}${cur ? '（今遊んでいる）' : ''}</div><div class="s">${slotDesc(n)}</div></div><div class="row" style="gap:6px;width:100%;justify-content:flex-end;${cur ? 'display:none' : ''}">${cur ? '' : `${used ? `<button class="btn sm" data-sw="${n}">切り替え</button>` : ''}<button class="btn sm" data-cp="${n}">ここへコピー</button>${used ? `<button class="btn sm" data-rm="${n}">消す</button>` : ''}`}</div></div>`); }
  const b = modal(`<h3>セーブスロット</h3><p class="muted" style="margin:0 0 8px;font-size:12px">今のデータは自動でスロット${SLOT}にセーブされています。</p><div class="list">${rows.join('')}</div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-x="close">閉じる</button></div>`);
  b.querySelector('[data-x=close]').onclick = closeModal;
  b.querySelectorAll('[data-sw]').forEach(x => x.onclick = () => slotLoad(+x.dataset.sw));
  b.querySelectorAll('[data-cp]').forEach(x => x.onclick = () => { const n = +x.dataset.cp; const doIt = () => { try { localStorage.setItem(slotKey(n), localStorage.getItem(slotKey())); toast(`スロット${n}にコピーしました`); } catch (e) { toast('コピーできませんでした（容量が足りないかもしれません）'); } slotManage(); };
    if (slotInfo(n)) { closeModal(); confirmBox(`スロット${n}のデータを上書きしてコピーしますか？`, 'コピー', doIt); } else doIt(); });
  b.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { const n = +x.dataset.rm; closeModal(); confirmBox(`スロット${n}のデータを消しますか？（元に戻せません）`, '消す', () => { try { localStorage.removeItem(slotKey(n)); } catch (e) { } slotManage(); }); });
}
// 設定に「セーブスロット」
const _settingsSlot = settingsModal;
settingsModal = function () {
  const r = _settingsSlot.apply(this, arguments); const list = document.querySelector('#modal .list');
  if (list && S) { const d = document.createElement('div'); d.className = 'item'; d.innerHTML = `<div class="grow">セーブスロット<div class="s">今はスロット${SLOT}。切り替え・コピー・削除</div></div><button class="btn sm" id="slotMng">開く</button>`;
    const sv = list.querySelector('[data-x=save]'); (sv ? sv.closest('.item') : list.lastElementChild).after(d); d.querySelector('#slotMng').onclick = () => { closeModal(); slotManage(); }; }
  return r;
};
