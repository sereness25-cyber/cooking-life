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
/* ---------- セーブの引っ越し（ブラウザ版どうし）。ファイルは JSON、文字コピーは "CLB1." ＋ base64 ---------- */
const MOVE_HEAD = 'CLB1.';
const b64e = s => { const u = new TextEncoder().encode(s); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); };
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
function moveRaw(n) { if (n === SLOT && S) save(); try { return localStorage.getItem(slotKey(n)) || ''; } catch (e) { return ''; } }
function moveFile(n) { const raw = moveRaw(n); if (!raw) return null; const s = JSON.parse(raw); return JSON.stringify({ app: 'cookinglife', kind: 'browser', ver: 1, day: s.day, money: s.money, save: s }); }
function moveText(n) { const raw = moveRaw(n); return raw ? MOVE_HEAD + b64e(raw) : null; }
/** 読み込むデータを調べる。{ err } か { raw, desc } */
function moveCheck(text) {
  text = String(text || '').trim(); if (!text) return { err: 'データが空です' };
  let s;
  try {
    if (text.startsWith('CLU1.')) return { err: 'Unity 版のデータです。ブラウザ版には読み込めません' };
    if (text.startsWith(MOVE_HEAD)) s = JSON.parse(b64d(text.slice(MOVE_HEAD.length).replace(/\s+/g, '')));
    else { const w = JSON.parse(text); if (!w || w.app !== 'cookinglife') return { err: 'COOKING LIFE のデータではありません' }; if (w.kind === 'unity') return { err: 'Unity 版のデータです。ブラウザ版には読み込めません' }; s = w.save; }
  } catch (e) { return { err: text.startsWith(MOVE_HEAD) || text.startsWith('{') ? 'データが壊れているか、途中で切れています' : 'COOKING LIFE のデータではありません' }; }
  if (!s || typeof s !== 'object' || s.day == null || !Array.isArray(s.inv)) return { err: 'データが壊れているか、途中で切れています' };
  return { raw: JSON.stringify(s), desc: `${s.day}日目・${yen(s.money || 0)}` };
}
function movePut(n, raw) { localStorage.setItem(slotKey(n), raw); if (n === SLOT && S) { S = migrate(JSON.parse(raw)); registerCustom(); S.rest.open = false; S.rest.cust = []; } }
function moveExport(n) {
  const b = modal(`<h3>スロット${n}を書き出す</h3><p class="muted" style="margin:0 0 10px">${slotDesc(n)}</p>
    <button class="btn pri" style="width:100%" data-x="file">ファイルに保存</button>
    <button class="btn" style="width:100%;margin-top:8px" data-x="copy">文字をクリップボードにコピー</button>
    <textarea readonly style="width:100%;height:70px;margin-top:8px;font-size:10px;display:none" id="mvTxt"></textarea>
    <p class="muted" style="font-size:12px">引っ越し先のブラウザ版で、設定 →「セーブスロット」→「読み込む」を使ってください（Unity 版には読み込めません）。</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="close">閉じる</button></div>`);
  b.querySelector('[data-x=close]').onclick = () => slotManage();
  b.querySelector('[data-x=file]').onclick = async () => { const i = slotInfo(n); const name = `cookinglife-slot${n}-day${i ? i.day : 1}.json`; const data = moveFile(n);
    // claude.ai の Artifact の中では、ふつうのダウンロードができないので downloads を使う
    if (window.claude && typeof window.claude.use === 'function') {
      const dl = await window.claude.use('downloads').catch(() => null);
      if (dl) { try { await dl.save({ filename: name, data }); toast('ファイルを保存しました'); } catch (e) { toast(e && e.code === 'declined' ? '保存をやめました' : e && e.code === 'host_unavailable' ? 'このアプリではファイルを保存できません。ブラウザかパソコンで開くか、「文字をコピー」を使ってください' : 'ファイルを保存できませんでした。「文字をコピー」を使ってください'); } return; }
      toast('ここではファイルを保存できません。「文字をコピー」を使ってください'); return;
    }
    const blob = new Blob([data], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('ファイルを保存しました'); };
  b.querySelector('[data-x=copy]').onclick = async () => { const t = moveText(n); const ta = b.querySelector('#mvTxt'); ta.value = t; ta.style.display = '';
    try { await navigator.clipboard.writeText(t); toast('コピーしました。メモやメッセージに貼り付けて送れます'); } catch (e) { ta.select(); try { document.execCommand('copy'); toast('コピーしました'); } catch (e2) { toast('下の文字を長押しでコピーしてください'); } } };
}
function moveImport(n) {
  const b = modal(`<h3>スロット${n}に読み込む</h3>
    <button class="btn pri" style="width:100%" data-x="file">ファイルを選ぶ</button><input type="file" accept=".json,.txt,application/json,text/plain" id="mvFile" style="display:none">
    <p class="muted" style="margin:10px 0 4px;font-size:12px">または、コピーした文字をここに貼り付け：</p>
    <textarea id="mvIn" style="width:100%;height:80px;font-size:11px" placeholder="CLB1. で始まる文字"></textarea>
    <p id="mvErr" style="color:var(--hot);font-size:13px;margin:6px 0;min-height:1em"></p>
    <div class="row" style="justify-content:flex-end;gap:6px"><button class="btn" data-x="close">閉じる</button><button class="btn pri" data-x="paste">貼り付けた文字で読み込む</button></div>`);
  const err = m => { b.querySelector('#mvErr').textContent = m; };
  const tryIt = text => { const r = moveCheck(text); if (r.err) return err(r.err); const used = !!slotInfo(n);
    closeModal(); confirmBox(`「${r.desc}」のデータをスロット${n}に読み込みますか？${used ? '（今のスロットのデータは上書きされます）' : ''}`, '読み込む', () => {
      try { movePut(n, r.raw); } catch (e) { return toast('読み込めませんでした（容量が足りないかもしれません）'); }
      toast(`スロット${n}に読み込みました`); if (n === SLOT) { closeModal(); UI.screen = 'hub'; render(); } else slotManage(); }); };
  b.querySelector('[data-x=close]').onclick = () => slotManage();
  b.querySelector('[data-x=paste]').onclick = () => tryIt(b.querySelector('#mvIn').value);
  const f = b.querySelector('#mvFile'); b.querySelector('[data-x=file]').onclick = () => f.click();
  f.onchange = () => { const file = f.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => tryIt(rd.result); rd.onerror = () => err('ファイルを読めませんでした'); rd.readAsText(file); };
}
// スロット一覧に「書き出す」「読み込む」
const _slotManageM = slotManage;
slotManage = function () {
  const r = _slotManageM.apply(this, arguments);
  document.querySelectorAll('#modal .list > .item').forEach((it, i) => { const n = i + 1; const used = !!slotInfo(n);
    let row = it.querySelector('.row'); if (!row) { row = document.createElement('div'); row.className = 'row'; it.appendChild(row); }
    row.style.display = ''; row.style.flexWrap = 'wrap'; row.style.gap = '6px'; row.style.width = '100%'; row.style.justifyContent = 'flex-end';
    row.insertAdjacentHTML('afterbegin', `${used ? `<button class="btn sm" data-ex="${n}">書き出す</button>` : ''}<button class="btn sm" data-im="${n}">読み込む</button>`);
    const ex = row.querySelector('[data-ex]'); if (ex) ex.onclick = () => moveExport(n); row.querySelector('[data-im]').onclick = () => moveImport(n); });
  return r;
};
