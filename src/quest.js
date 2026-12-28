/** 料理の腕4つの平均レベル（点がシビアなので、高い点の依頼は腕が上がってから出す） */
function skillAvgLv() { const k = ['knife', 'heat', 'taste', 'plate']; return k.reduce((a, x) => a + lvl((S.skills || {})[x] || 0), 0) / 4; }
/* =========================================================
   COOKING LIFE — 今日の依頼（ゲームの1日ごとに3つ。達成でお金。3つ全部でおまけ）
   数値はすべて仮設定（QUESTS・QUEST_BONUS）
   ========================================================= */
const QUEST_BONUS = 5000;
const QUESTS = [
  { id: 'dish2', t: '料理を2品作る', ev: 'dish', n: 2, r: 2000, c: () => true },
  { id: 'dish70', t: '70点以上の料理を作る', ev: 'dish70', n: 1, r: 4000, c: () => skillAvgLv() >= 6 },
  { id: 'dish85', t: '85点以上の料理を作る', ev: 'dish85', n: 1, r: 8000, c: () => (S.dishes || 0) >= 5 && skillAvgLv() >= 9 },
  { id: 'buy3', t: '食材ショップで3品買う', ev: 'buy', n: 3, r: 2000, c: () => true },
  { id: 'serve5', t: 'レストランで5人に料理を出す', ev: 'serve', n: 5, r: 5000, c: () => !!S.rest.owned },
  { id: 'fish1', t: '釣り場で魚を1匹釣る', ev: 'spec:fishing', n: 1, r: 3000, c: () => true },
  { id: 'farm1', t: '農場で収穫する', ev: 'spec:farm', n: 1, r: 3000, c: () => farmState().plots.some(p => p.crop) },
  { id: 'butch1', t: '肉や魚を解体する・ひき肉にする', ev: 'spec:kaitai', n: 1, r: 4000, c: () => (S.dishes || 0) >= 3 },
  { id: 'mkt1', t: '市場に出品する', ev: 'list', n: 1, r: 3000, c: () => !!(S.mkt && Object.keys(S.mkt.contracts || {}).length) }
];
const questDef = id => QUESTS.find(q => q.id === id);
/** その日の依頼を3つ選ぶ（日と依頼の名前から決まる。ブラウザ版と Unity 版で同じ） */
function questMix(h) { h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; return (h ^ (h >>> 16)) >>> 0; }
function questPick(day) { return QUESTS.filter(q => q.c()).map(q => [questMix(hashStr(q.id + ':' + day)), q.id]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]); }
function questState() { if (!S.quest || S.quest.day !== S.day) S.quest = { day: S.day, list: questPick(S.day).map(id => ({ id, prog: 0, got: false })), bonus: false }; return S.quest; }
function questProg(it) { const d = questDef(it.id); if (d.ev === 'list') return Math.min(d.n, (S.mkt && S.mkt.list || []).filter(x => x.day === S.day && !x.comp).length); return Math.min(d.n, it.prog); }
function questEv(ev, k = 1) {
  if (!S) return; const Q = questState(); let done = 0;
  for (const it of Q.list) { const d = questDef(it.id); if (d.ev !== ev || it.got) continue; const before = questProg(it); it.prog += k; if (before < d.n && questProg(it) >= d.n) done++; }
  if (done) toast('依頼を達成！ ホームの「今日の依頼」で受け取ろう', 3200);
}
function questClaim(i) {
  const Q = questState(); const it = Q.list[i]; const d = questDef(it.id); if (!it || it.got || questProg(it) < d.n) return null;
  it.got = true; S.money += d.r; let msg = `依頼「${d.t}」のごほうび ${yen(d.r)}`;
  if (!Q.bonus && Q.list.every(x => x.got)) { Q.bonus = true; S.money += QUEST_BONUS; msg += `。3つ全部達成のおまけ ${yen(QUEST_BONUS)}！`; }
  save(); return msg;
}
function questHTML() {
  const Q = questState();
  const done = Q.list.filter(it => it.got).length, canClaim = Q.list.some(it => !it.got && questProg(it) >= questDef(it.id).n);   // ふだんは1行だけ。受け取れるときは開いておく
  const rows = Q.list.map((it, i) => { const d = questDef(it.id); const p = questProg(it); const ok = p >= d.n;
    return `<div class="item" style="padding:8px 10px"><div class="grow"><div class="t" style="${it.got ? 'opacity:.55;text-decoration:line-through' : ''}">${esc(d.t)}</div><div class="s">${p}/${d.n}・ごほうび ${yen(d.r)}</div></div>${it.got ? '<span class="pill ok">受取済み</span>' : `<button class="btn sm ${ok ? 'hot' : ''}" data-qc="${i}" ${ok ? '' : 'disabled'}>受け取る</button>`}</div>`; }).join('');
  return `<details class="hb-quest" ${UI.hubQuestOpen || canClaim ? 'open' : ''} style="margin:12px 0;border:1.5px solid #8a6a3a;border-radius:14px;padding:10px 12px;background:linear-gradient(180deg,rgba(58,39,22,.92),rgba(34,22,14,.92))"><summary style="display:flex;justify-content:space-between;align-items:baseline;cursor:pointer;list-style:none"><b style="color:#f2c063;font-size:16px">今日の依頼 <span class="num">${done}/${Q.list.length}</span>${canClaim ? ' <span class="pill ok">受け取れる！</span>' : ''}</b><small class="muted">全部で ${yen(QUEST_BONUS)}${Q.bonus ? '（受取済み）' : ''} <span class="hbq-arw">▼</span></small></summary><div class="list" style="margin-top:6px">${rows}</div></details>`;
}
// 達成のきっかけ
const _finishDishQ = finishDish; let _qCap = null, _qCapOn = false;
const _evaluateDishQ = evaluateDish;
evaluateDish = function () { const r = _evaluateDishQ.apply(this, arguments); if (_qCapOn && !_qCap) _qCap = r; return r; };
finishDish = function () {
  const d0 = S.dishes; _qCap = null; _qCapOn = true; let r; try { r = _finishDishQ.apply(this, arguments); } finally { _qCapOn = false; }
  if (S.dishes > d0) { const sc = _qCap ? _qCap.total : 0; questEv('dish'); if (sc >= 70) questEv('dish70'); if (sc >= 85) questEv('dish85'); }
  return r;
};
const _serveToQ = serveTo; serveTo = function () { const r = _serveToQ.apply(this, arguments); questEv('serve'); return r; };
const _addSpecQ = addSpec; addSpec = function (k) { const r = _addSpecQ.apply(this, arguments); questEv('spec:' + k); return r; };
const _invAddQ = invAdd; invAdd = function () { if (S && UI.screen === 'shop') questEv('buy'); return _invAddQ.apply(this, arguments); };
// ホームに「今日の依頼」
const _renderHubQ = renderHub;
renderHub = function () {
  const r = _renderHubQ.apply(this, arguments); const sec = document.querySelector('#hub .hb-sec');
  if (S && sec) { sec.insertAdjacentHTML('beforebegin', questHTML()); const qd = document.querySelector('#hub .hb-quest'); if (qd) qd.ontoggle = () => UI.hubQuestOpen = qd.open; document.querySelectorAll('#hub [data-qc]').forEach(b => b.onclick = () => { const m = questClaim(+b.dataset.qc); if (m) { toast(m, 4000); if (typeof sfx === 'function') sfx('ding'); } render(); }); }
  return r;
};
