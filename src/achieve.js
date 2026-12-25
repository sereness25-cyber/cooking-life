/* =========================================================
   COOKING LIFE — 実績・称号（20個。達成でお金。称号を1つ選んでホームに出す）
   称号の名前とごほうびは仮
   ========================================================= */
const ACHS = [
  { id: 'd1', t: '初めての料理', d: '料理を1品作る', ti: '見習い料理人', r: 1000, ok: A => S.dishes >= 1 },
  { id: 'd10', t: '料理10品', d: '料理を10品作る', ti: '一人前', r: 3000, ok: A => S.dishes >= 10 },
  { id: 'd100', t: '料理100品', d: '料理を100品作る', ti: '料理の鬼', r: 10000, ok: A => S.dishes >= 100 },
  { id: 'd500', t: '料理500品', d: '料理を500品作る', ti: '伝説の料理人', r: 30000, ok: A => S.dishes >= 500 },
  { id: 's80', t: '80点の料理', d: '80点以上の料理を作る', ti: '腕利き', r: 3000, ok: A => A.best >= 80 },
  { id: 's95', t: '95点の料理', d: '95点以上の料理を作る', ti: '神の舌', r: 30000, ok: A => A.best >= 95 },
  { id: 'r10', t: '料理を10種発見', d: '料理図鑑に10種登録する', ti: '探究者', r: 3000, ok: A => Object.keys(S.discovered || {}).length >= 10 },
  { id: 'r50', t: '料理を50種発見', d: '料理図鑑に50種登録する', ti: '料理博士', r: 10000, ok: A => Object.keys(S.discovered || {}).length >= 50 },
  { id: 'rest', t: 'レストランを開く', d: 'レストランを持つ', ti: 'オーナー', r: 3000, ok: A => !!S.rest.owned },
  { id: 'sales', t: '1日の売上 ¥50,000', d: 'レストランの1日の売上が ¥50,000 以上', ti: '繁盛店', r: 10000, ok: A => A.maxSales >= 50000 },
  { id: 'rep4', t: '評判★4', d: 'レストランの評判を★4にする', ti: '名店の主', r: 10000, ok: A => S.rest.owned && S.rest.rep >= 4 },
  { id: 'branch', t: '支店を出す', d: '支店を1店出す', ti: 'チェーン経営者', r: 10000, ok: A => !!(S.hr && S.hr.stores && S.hr.stores.length) },
  { id: 'staff5', t: 'スタッフ5人', d: 'スタッフを5人雇う', ti: '親方', r: 5000, ok: A => (S.staff || []).length >= 5 },
  { id: 'fish10', t: '魚を10匹釣る', d: '釣り場で10匹釣る', ti: '釣り人', r: 3000, ok: A => A.fish >= 10 },
  { id: 'farm10', t: '農場で10回収穫', d: '農場で10回収穫する', ti: '農家', r: 3000, ok: A => A.farm >= 10 },
  { id: 'ranch', t: '牧場か養殖場を持つ', d: '牧場の施設か養殖場を1つ持つ', ti: '牧場主', r: 5000, ok: A => !!((S.ranch && Object.keys(S.ranch.fac || {}).length) || (S.aqua && (S.aqua.facs || []).length)) },
  { id: 'm1m', t: '所持金 ¥1,000,000', d: '所持金を ¥1,000,000 以上にする', ti: '大金持ち', r: 10000, ok: A => S.money >= 1000000 },
  { id: 'q10', t: '依頼の達人', d: '今日の依頼を3つ全部、10日達成する', ti: '依頼の達人', r: 10000, ok: A => A.qfull >= 10 },
  { id: 'win', t: 'コンテスト優勝', d: '料理コンテストで優勝する', ti: 'チャンピオン', r: 10000, ok: A => (S.wins || 0) >= 1 },
  { id: 'day30', t: '30日目', d: '30日目になる', ti: 'ベテラン', r: 5000, ok: A => S.day >= 30 }
];
function achState() { if (!S.ach) S.ach = { got: {}, best: 0, fish: 0, farm: 0, qfull: 0, maxSales: 0, title: '' }; return S.ach; }
/** 条件を満たした実績を解除する。解除したものの名前の配列を返す */
function achCheck(quiet) {
  if (!S) return []; const A = achState(); A.maxSales = Math.max(A.maxSales, (S.rest && S.rest.daySales) || 0);
  const nw = []; for (const a of ACHS) if (!A.got[a.id] && a.ok(A)) { A.got[a.id] = S.day; S.money += a.r; nw.push(a); }
  if (nw.length && !quiet) { toast(nw.length === 1 ? `実績解除！「${nw[0].t}」 称号「${nw[0].ti}」・${yen(nw[0].r)}` : `実績を${nw.length}個解除！ ごほうび ${yen(nw.reduce((s, a) => s + a.r, 0))}`, 4200); if (typeof sfx === 'function') sfx('ding'); save(); if (typeof renderTop === 'function') renderTop(); }
  return nw;
}
function achSheet() {
  openSheet('ach', '実績・称号', body => {
    const A = achState(); const n = ACHS.filter(a => A.got[a.id]).length;
    body.innerHTML = `<p class="muted" style="margin:4px 0 8px">${n}/${ACHS.length} 達成。達成した実績の称号を選ぶと、ホームに出ます。</p><div class="list">${ACHS.map(a => { const g = A.got[a.id]; const cur = A.title === a.id;
      return `<div class="item" style="${g ? '' : 'opacity:.55'}"><div class="grow"><div class="t">${esc(a.t)}${g ? '' : '（未達成）'}</div><div class="s">${esc(a.d)}・称号「${esc(a.ti)}」・${yen(a.r)}${g ? `・${g}日目に達成` : ''}</div></div>${g ? `<button class="btn sm ${cur ? 'hot' : ''}" data-ti="${a.id}">${cur ? '使用中' : '称号にする'}</button>` : ''}</div>`; }).join('')}</div>`;
    body.querySelectorAll('[data-ti]').forEach(b => b.onclick = () => { A.title = A.title === b.dataset.ti ? '' : b.dataset.ti; save(); achSheet(); if (UI.screen === 'hub') render(); });
  }, { sub: '称号の名前とごほうびは仮' });
}
function achTitleName() { const A = achState(); const a = ACHS.find(x => x.id === A.title); return a ? a.ti : ''; }
// 記録をとる
const _finishDishA = finishDish;
finishDish = function () { const d0 = S.dishes; const r = _finishDishA.apply(this, arguments); if (S.dishes > d0 && _qCap) { const A = achState(); A.best = Math.max(A.best, _qCap.total || 0); } achCheck(); return r; };
const _addSpecA = addSpec;
addSpec = function (k) { const r = _addSpecA.apply(this, arguments); if (k === 'fishing') achState().fish++; if (k === 'farm') achState().farm++; return r; };
const _questClaimA = questClaim;
questClaim = function () { const had = questState().bonus; const r = _questClaimA.apply(this, arguments); if (!had && questState().bonus) achState().qfull++; return r; };
const _endDayA = endDay;
endDay = function () { achCheck(); return _endDayA.apply(this, arguments); };
// ホームに称号と「実績」
const _renderHubA = renderHub;
renderHub = function () {
  const r = _renderHubA.apply(this, arguments);
  if (S) { const A = achState(); const n = ACHS.filter(a => A.got[a.id]).length; const t = achTitleName(); const at = document.querySelector('#hub .hb-quest') || document.querySelector('#hub .hb-sec');
    if (at) { at.insertAdjacentHTML('beforebegin', `<div class="hb-ach" style="display:flex;align-items:center;gap:8px;margin:10px 0 0"><div style="flex:1;min-width:0;color:#e9d6b0;font-size:13px">称号：<b style="color:#f2c063">${t ? esc(t) : 'なし'}</b></div><button class="btn sm" id="achOpen">実績 ${n}/${ACHS.length}</button></div>`); document.getElementById('achOpen').onclick = achSheet; } }
  return r;
};
setInterval(() => { try { if (S && UI.screen !== 'title') achCheck(); } catch (e) { } }, 1500);
