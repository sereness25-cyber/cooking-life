/* =========================================================
   COOKING LIFE — 料理日記
   ・料理を完成させるたびに、日付ごとに残る：写真（料理の絵があるときは絵を使い、写真はしまわない）・料理名・点数・行き先
   ・「はじめて」の日に思い出の印：はじめての料理／はじめて80点・90点／はじめてのお客さん／新しい料理を発見／はじめてのお弁当
   ・日ごとの最高点のグラフ
   ・残すのは新しい200品まで（それより古いものは消す）
   ========================================================= */
const DIARY_MAX = 200;
function diaryState() { const D = S.diary = S.diary || {}; D.list = D.list || []; D.memo = D.memo || []; D.flags = D.flags || {}; return D; }
/** 思い出（同じ種類は1回だけ） */
function diaryNote(flag, text) {
  const D = diaryState(); if (flag && D.flags[flag]) return; if (flag) D.flags[flag] = S.day;
  D.memo.push({ d: S.day, t: Math.round(S.min), text }); if (D.memo.length > 100) D.memo.shift();
}
/** 小さい写真（料理の絵があれば null） */
function diaryPic(ev) {
  if (ev.match && ev.cls !== '調理失敗' && ev.matchScore >= .7 && typeof dishArtKey === 'function' && dishArtKey(ev.match)) return null;
  try { const c = snapshotPlate(K().plate, 120, 75); return c.toDataURL('image/jpeg', .6); } catch (e) { return null; }
}
const _finishDishDY = finishDish;
finishDish = function () {
  const L = K().plate; const first = !L.awarded; const known = {}; for (const k in S.discovered) known[k] = 1;
  const r = _finishDishDY.apply(this, arguments);
  const ev = UI.lastEval; if (!ev || !first) return r;
  const D = diaryState();
  const e = { uid: nid(), d: S.day, t: Math.round(S.min), name: ev.name, score: ev.total, cls: ev.cls, match: ev.match && ev.matchScore >= .7 ? ev.match : null, W: Math.round(ev.W), to: '' };
  const pic = diaryPic(ev); if (pic) e.img = pic;
  D.list.push(e); while (D.list.length > DIARY_MAX) D.list.shift(); UI.diaryCur = e.uid;
  diaryNote('first', `はじめての料理「${ev.name}」（${ev.total}点）`);
  if (ev.total >= 80) diaryNote('s80', `はじめて80点を出した！「${ev.name}」${ev.total}点`);
  if (ev.total >= 90) diaryNote('s90', `はじめて90点を出した！「${ev.name}」${ev.total}点`);
  if (ev.match && !known[ev.match] && S.discovered[ev.match] != null && RECIPE[ev.match]) diaryNote('rc:' + ev.match, `新しい料理「${RECIPE[ev.match].name}」を見つけた`);
  save(); return r;
};
/** いま完成させた料理の行き先 */
function diaryTo(text) { const D = diaryState(); const e = D.list.find(x => x.uid === UI.diaryCur); if (!e) return; e.to = e.to ? (e.to.split('・').length < 4 ? e.to + '・' + text : e.to) : text; }
const _serveToDY = serveTo; serveTo = function (c) { const r = _serveToDY.apply(this, arguments); diaryTo(`${c.name}に提供`); diaryNote('serve', `はじめてのお客さん：${c.name}`); return r; };
const _keepDishDY = keepDish; keepDish = function () { diaryTo('冷蔵庫へ'); return _keepDishDY.apply(this, arguments); };
if (typeof caseAdd === 'function') { const _ca = caseAdd; caseAdd = function () { diaryTo('ショーケース'); return _ca.apply(this, arguments); }; }
if (typeof contestJudge === 'function') { const _cj = contestJudge; contestJudge = function () { diaryTo('コンテストに出品'); return _cj.apply(this, arguments); }; }
if (typeof batchPanel === 'function') { const _bp = batchPanel; batchPanel = function (box, ev, name, N) { if (UI.batch && UI.batch.left === N) diaryTo(`${N}人分に分けた`); return _bp.apply(this, arguments); }; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#modal [data-x=eat]'); if (b) diaryTo('試食'); }, true);

/* ---------- 画面 ---------- */
/** 同じ料理の前回より何点上がったか */
function diaryPrev(D, e) { const i = D.list.indexOf(e); for (let j = i - 1; j >= 0; j--) { const p = D.list[j]; if (e.match ? p.match === e.match : p.name === e.name) return p; } return null; }
function diaryDiff(D, e) { const p = diaryPrev(D, e); if (!p) return ''; const d = e.score - p.score; return `<small class="dy-df ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">前回より${d > 0 ? '+' : ''}${d}</small>`; }
function diaryGraph(D) {
  const best = {}; for (const e of D.list) best[e.d] = Math.max(best[e.d] || 0, e.score);
  const days = Object.keys(best).map(Number).sort((a, b) => a - b).slice(-14); if (days.length < 2) return '<p class="muted dy-g0">2日以上料理を作ると、上達のグラフが出ます</p>';
  const W = 320, H = 110, px = i => 18 + i * (W - 30) / (days.length - 1), py = v => H - 16 - v / 100 * (H - 28);
  const pts = days.map((d, i) => `${px(i).toFixed(1)},${py(best[d]).toFixed(1)}`).join(' ');
  return `<svg class="dy-gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="日ごとの最高点">${[0, 50, 100].map(v => `<line x1="14" x2="${W - 6}" y1="${py(v)}" y2="${py(v)}" stroke="rgba(255,220,160,.15)"/><text x="2" y="${py(v) + 3}" font-size="8" fill="#b9a27c">${v}</text>`).join('')}
    <polyline points="${pts}" fill="none" stroke="#f2b552" stroke-width="2.5" stroke-linejoin="round"/>${days.map((d, i) => `<circle cx="${px(i)}" cy="${py(best[d])}" r="3.2" fill="#ffd98a"/><text x="${px(i)}" y="${H - 3}" font-size="8" fill="#b9a27c" text-anchor="middle">${d}</text>`).join('')}</svg>`;
}
function diarySheet() {
  openSheet('diary', '料理日記', body => {
    const D = diaryState(); const byDay = {};
    for (const e of D.list) (byDay[e.d] = byDay[e.d] || { list: [], memo: [] }).list.push(e);
    for (const m of D.memo) (byDay[m.d] = byDay[m.d] || { list: [], memo: [] }).memo.push(m);
    const days = Object.keys(byDay).map(Number).sort((a, b) => b - a);
    const pic = e => { const k = e.match && typeof dishArtKey === 'function' ? dishArtKey(e.match) : null; const u = (k && sprURL(k)) || e.img; return u ? `<img src="${u}" alt="">` : '<span>🍽</span>'; };
    const best = D.list.reduce((a, e) => Math.max(a, e.score), 0);
    body.innerHTML = `<div class="dy-top"><span><b>${D.list.length}</b>品</span><span>最高 <b>${best}</b>点</span><span>思い出 <b>${D.memo.length}</b></span></div>
      <h4 class="bt-h4">上達のグラフ（日ごとの最高点）</h4>${diaryGraph(D)}
      ${days.length ? days.map(d => `<div class="dy-day"><h4>${d}日目</h4>${byDay[d].memo.map(m => `<p class="dy-memo">⭐ ${esc(m.text)}</p>`).join('')}
        <div class="dy-list">${byDay[d].list.slice().reverse().map(e => `<div class="dy-e"><div class="dy-im">${pic(e)}</div><div class="grow"><b>${esc(e.name)}</b><small>${btClock(e.t % 1440)}・${e.W}g${e.to ? '・' + esc(e.to) : ''}</small></div><div class="dy-r"><span class="dy-sc ${e.score >= 80 ? 'hi' : ''}">${e.score}点</span>${diaryDiff(D, e)}</div></div>${e.match && RECIPE[e.match] ? `<div class="dy-act"><button class="btn xs" data-dyre="${e.match}">もう一度作る</button><button class="btn xs" data-dypl="${e.match}">献立に入れる</button></div>` : ''}`).join('')}</div></div>`).join('') : '<p class="muted">まだ何も書かれていません。料理を完成させると、ここに残ります。</p>'}`;
    body.querySelectorAll('[data-dyre]').forEach(b => b.onclick = () => { closeModal(); S.guide = { type: 'builtin', id: b.dataset.dyre }; UI.guideOpen = false; go('kitchen'); });
    body.querySelectorAll('[data-dypl]').forEach(b => b.onclick = () => { if (typeof planAdd === 'function') planAdd(b.dataset.dypl); });
  }, { icon: '📔', sub: '作った料理と思い出が、日付ごとに残ります' });
}
// 入口：ホーム（育成・管理の下）
const _renderHubDY = renderHub;
renderHub = function () {
  const r = _renderHubDY.apply(this, arguments);
  const g = [...document.querySelectorAll('#hub .hb-g2')].pop();
  if (g && !document.querySelector('#hub .dy-hub')) {
    g.insertAdjacentHTML('afterend', `<div class="dy-hub"><button data-dyh="diary"><i>📔</i><b>料理日記</b><small>${diaryState().list.length}品・思い出${diaryState().memo.length}</small></button><button data-dyh="bento"><i>🍱</i><b>お弁当</b><small>棚${btState().shelf.length}/${BT_SHELF}${btState().order ? '・注文あり' : ''}</small></button></div>`);
    document.querySelector('#hub [data-dyh=diary]').onclick = diarySheet; document.querySelector('#hub [data-dyh=bento]').onclick = bentoSheet;
  }
  return r;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.dy-top{display:flex;gap:8px}.dy-top span{flex:1;text-align:center;border:1px solid #6f5222;border-radius:10px;padding:6px;background:#22170c;font-size:12px;color:#d8bf8f}.dy-top b{font-size:18px;color:#ffd98a}
.dy-gr{width:100%;height:auto;background:#1d140c;border-radius:10px;border:1px solid #4d3720}.dy-g0{font-size:12px}
.dy-day{margin-top:12px}.dy-day h4{margin:0 0 4px;color:#ffd98a;font-size:14px;border-bottom:1px solid #4d3720;padding-bottom:2px}
.dy-memo{margin:2px 0 4px;font-size:12.5px;color:#ffe2a0;background:rgba(242,181,82,.12);border-radius:8px;padding:4px 8px}
.dy-list{display:flex;flex-direction:column;gap:4px}.dy-e{display:flex;align-items:center;gap:8px;border:1px solid #4d3720;border-radius:10px;padding:4px 8px;background:#22170c}
.dy-im{flex:none;width:56px;height:38px;border-radius:6px;overflow:hidden;background:#1a110a;display:flex;align-items:center;justify-content:center}.dy-im img{width:100%;height:100%;object-fit:contain}
.dy-e b{display:block;font-size:13px;color:#fff1d6}.dy-e small{font-size:11px;color:#c9b08a}.dy-sc{font-weight:800;color:#e8d3ad}.dy-sc.hi{color:#ffd98a}
.dy-e .grow{flex:1;min-width:0}.dy-r{display:flex;flex-direction:column;align-items:flex-end}.dy-df{font-size:10.5px;color:#c9b08a}.dy-df.up{color:#9fe0a0}.dy-df.dn{color:#ef9a7a}.dy-act{display:flex;gap:6px;justify-content:flex-end;margin:-2px 0 4px}.dy-act .btn{font-size:11.5px;padding:3px 10px}
.dy-hub{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.dy-hub button{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;align-items:center;column-gap:8px;text-align:left;border:1.5px solid #8a6a3c;border-radius:14px;padding:8px 10px;background:linear-gradient(180deg,#3a2a18,#22170c);color:#fff1d6;cursor:pointer}
.dy-hub i{grid-row:1/3;font-style:normal;font-size:24px}.dy-hub b{font-size:14px}.dy-hub small{font-size:11px;color:#d8bf8f}
</style>`);
