/* =========================================================
   COOKING LIFE — 料理コンテストをわかりやすく
   ・上に「コンテストのようす」：出場中なら手順（作る→出品→審査）と、その大会で点が高いところ
     出場していなければ、おすすめの大会と、これまでの成績
   ・各大会：重視するところ・条件・1〜3位の賞金を、いつも見えるように
   ・エントリーの前に確認（参加費・審査・流れ）
   ・結果に「ライバルの点」と「次に上げるとよいところ」、成績を記録
   ========================================================= */
const CT3_K = { taste: '味', texture: '食感', aroma: '香り', look: '見た目', tech: '技術', creat: '独創性' };
const CT3_TIP = { taste: '塩・しょうゆ・だしで味を整え、味見をしよう', texture: '火を通しすぎない・切り方の大きさをそろえよう', aroma: '香味野菜や焼き色で香りを出そう', look: '盛り付け・ソース・彩りに気を配ろう', tech: '切り方をそろえ、火加減を正確にしよう', creat: '定番に食材や調味料を足してアレンジしよう' };
function ct3Top(c) { return Object.entries(c.w).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => CT3_K[k]); }
function ct3Open(c) { return !c.need || S.dishes >= c.need; }
function ct3Best(id) { const h = (S.ctHist || []).filter(x => x.id === id); return h.length ? Math.min(...h.map(x => x.rank)) : 0; }
function ct3Rec() {
  const L = CONTESTS.filter(c => ct3Open(c) && S.money >= c.fee && !c.drink);
  return L.filter(c => ct3Best(c.id) !== 1).sort((a, b) => a.fee - b.fee)[0] || L[0] || null;
}
function ct3Card() {
  const H = S.ctHist || []; const rec = `優勝 ${S.wins || 0}回・出場 ${H.length}回${H.length ? `・前回 ${H[H.length - 1].rank}位（${esc(H[H.length - 1].cname)}）` : ''}`;
  if (S.contest) {
    const c = CONTESTS.find(x => x.id === S.contest); const st = c.drink ? 'カフェ・バー' : 'キッチン';
    return `<div class="ct3-tx"><small>出場中</small><h4>🏆 ${esc(c.name)}</h4><ol class="ct3-steps"><li class="on">${st}で料理を作る${c.reqText ? `（条件：${esc(c.reqText)}）` : ''}</li><li>できたら完成画面で「出品する」</li><li>3人の審査員が採点 → 順位と賞金</li></ol><p>この大会は <b>${ct3Top(c).join('・')}</b> の点が高い。${c.qual ? '食材の品質も審査されます。' : ''}</p></div><div class="ct3-bs"><button class="btn sm pri" data-ct3="go">${st}へ</button><button class="btn sm" data-ct3="quit">棄権する</button></div>`;
  }
  const r = ct3Rec();
  if (!r) return `<div class="ct3-tx"><small>コンテストのようす</small><h4>今は出られる大会がありません</h4><p>参加費が足りないか、料理の数が足りません。${rec}</p></div>`;
  return `<div class="ct3-tx"><small>おすすめの大会</small><h4>${esc(r.name)}</h4><p>${esc(r.desc)}。参加費 ${yen(r.fee)}・優勝 ${yen(r.prize[0])}。${r.reqText ? `条件：${esc(r.reqText)}。` : ''}</p><p class="ct3-rec">${rec}</p></div><div class="ct3-bs"><button class="btn sm pri" data-ct3="entry:${r.id}">エントリー</button></div>`;
}
function ct3Entry(c) {
  if (S.money < c.fee) return toast('参加費が足りません');
  const st = c.drink ? 'カフェ・バー' : 'キッチン';
  const b = modal(`<div class="eyebrow">エントリー</div><h3 style="margin:2px 0 8px">${esc(c.name)}</h3><div class="ct3-cf"><div><span>参加費</span><b>${yen(c.fee)}</b>（棄権しても戻りません）</div><div><span>賞金</span><b>1位 ${yen(c.prize[0])}</b>・2位 ${yen(c.prize[1])}・3位 ${yen(c.prize[2])}</div><div><span>重視</span><b>${ct3Top(c).join('・')}</b>${c.qual ? '・食材の品質' : ''}</div>${c.reqText ? `<div><span>条件</span><b>${esc(c.reqText)}</b>（満たさないと減点）</div>` : ''}<div><span>流れ</span>${st}で作る → 完成画面の「出品する」 → 3人が採点</div></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">エントリー（${yen(c.fee)}）</button></div>`);
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => { closeModal(); S.money -= c.fee; S.contest = c.id; toast(`${c.name}にエントリー！`); save(); renderTop(); go(c.drink ? 'cafe' : 'kitchen'); };
}
const _renderContestCT3 = renderContest;
renderContest = function (el) {
  const r = _renderContestCT3.apply(this, arguments);
  // 元の「出場中」の行は上のカードにまとめる
  const tk = el.querySelector('#toK'); if (tk) { const it = tk.closest('.item'); it && it.remove(); }
  const p = el.querySelector('h2 + p.muted') || el.querySelector('h2');
  if (p) p.insertAdjacentHTML('afterend', `<div class="ct3 ${S.contest ? 'on' : ''}" id="ct3">${ct3Card()}</div>`);
  el.querySelectorAll('[data-ct3]').forEach(b => b.onclick = () => {
    const a = b.dataset.ct3;
    if (a === 'go') return go(S.contest === 'drink' ? 'cafe' : 'kitchen');
    if (a === 'quit') return confirmBox('棄権しますか？（参加費は戻りません）', '棄権する', () => { S.contest = null; save(); render(); });
    if (a.startsWith('entry:')) return ct3Entry(CONTESTS.find(c => c.id === a.slice(6)));
  });
  // 各大会：重視・条件・賞金をいつも見えるように、エントリーは確認してから
  el.querySelectorAll('[data-ct]').forEach(b => {
    const c = CONTESTS.find(x => x.id === b.dataset.ct); if (!c) return; const card = b.closest('.card');
    b.onclick = () => ct3Entry(c);
    if (S.contest === c.id) { b.textContent = '出場中'; card && card.classList.add('ct3-now'); }
    if (!card) return; const best = ct3Best(c.id);
    const h = card.querySelector('h3'); if (h && best) h.insertAdjacentHTML('beforeend', ` <span class="ct3-medal">${best === 1 ? '🥇優勝' : best === 2 ? '🥈2位' : best === 3 ? '🥉3位' : `最高${best}位`}</span>`);
    const k = [...card.querySelectorAll('.k')].find(x => /参加費/.test(x.textContent));
    if (k) k.insertAdjacentHTML('afterend', `<span class="k ux-keep ct3-sum">重視：<b>${ct3Top(c).join('・')}</b>${c.reqText ? `　条件：<b>${esc(c.reqText)}</b>` : ''}${c.qual ? '　<b>食材の品質も審査</b>' : ''}</span><span class="k ux-keep ct3-pz">1位 ${yen(c.prize[0])}・2位 ${yen(c.prize[1])}・3位 ${yen(c.prize[2])}</span>`);
  });
  return r;
};
// 結果：ライバルの点・次に上げるとよいところ・成績の記録
const _contestJudgeCT3 = contestJudge;
contestJudge = function (ev) {
  const c = CONTESTS.find(x => x.id === S.contest); const r = _contestJudgeCT3.apply(this, arguments);
  try {
    const box = document.querySelector('#modal .box') || document.querySelector('#modal'); if (!c || !box) return r;
    const h2 = box.querySelector('h2'); const rank = h2 ? parseInt(h2.textContent) || 0 : 0;
    const nums = [...box.querySelectorAll('.list .num')].map(e => +e.textContent).filter(n => !isNaN(n)); const avg = nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0;
    S.ctHist = S.ctHist || []; S.ctHist.push({ id: c.id, cname: c.name, rank, avg, dish: ev.name, day: S.day }); if (S.ctHist.length > 50) S.ctHist.shift();
    const max = { taste: 30, texture: 20, aroma: 15, look: 15, tech: 15, creat: 5 };
    const weak = Object.keys(max).filter(k => ev.sub && ev.sub[k] != null).sort((a, b) => (ev.sub[a] / max[a] - 1) * c.w[a] - (ev.sub[b] / max[b] - 1) * c.w[b])[0];
    const bars = Object.keys(max).filter(k => ev.sub && ev.sub[k] != null).map(k => { const v = Math.round(ev.sub[k] / max[k] * 100); return `<div class="ct3-bar ${k === weak ? 'weak' : ''}"><span>${CT3_K[k]}${c.w[k] >= 1.3 ? '★' : ''}</span><i><em style="width:${Math.min(100, v)}%"></em></i><b>${v}</b></div>`; }).join('');
    const list = box.querySelector('.list');
    const html = `<div class="ct3-res">${bars ? `<div class="ct3-bars">${bars}<small>★は、この大会で重く見られるところ</small></div>` : ''}${weak ? `<p class="ct3-tip">次は<b>${CT3_K[weak]}</b>を上げよう：${CT3_TIP[weak]}</p>` : ''}</div>`;
    if (list) list.insertAdjacentHTML('afterend', html); save();
  } catch (e) { }
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.ct3{display:flex;gap:10px;align-items:center;margin:10px 0 12px;background:linear-gradient(180deg,#3a2a18,#22170c);border:2px solid #e2b765;border-radius:16px;padding:10px 12px;box-shadow:0 0 14px rgba(242,181,82,.2)}
.ct3.on{border-color:#f2b552;box-shadow:0 0 18px rgba(242,181,82,.4)}
.ct3-tx{flex:1;min-width:0}.ct3-tx small{color:#e2b765;font-weight:800;font-size:11px}.ct3-tx h4{margin:1px 0 4px;font-size:16px;color:#fff2d6}
.ct3-tx p{margin:2px 0 0;font-size:12px;color:#d8c4a0;line-height:1.45}.ct3-tx p b{color:#f2b552}.ct3-rec{color:#bba27a!important;font-size:11px!important}
.ct3-bs{display:flex;flex-direction:column;gap:6px;flex:none;max-width:38%}.ct3-bs .btn{white-space:normal;line-height:1.25}
.ct3-steps{margin:2px 0 4px;padding-left:18px;font-size:12px;color:#bba27a;line-height:1.5}.ct3-steps li.on{color:#fff2d6;font-weight:700}
.ct3-sum{font-size:12px!important}.ct3-sum b{color:#f2b552}.ct3-pz{font-size:11.5px!important;color:#bba27a!important}
.ct3-medal{font-size:12px;color:#f2b552;font-weight:700}.card.ct3-now{border-color:#f2b552!important;box-shadow:0 0 14px rgba(242,181,82,.35)}
.ct3-res{margin-top:10px}.ct3-avg{font-size:13px;color:#d8c4a0;margin-bottom:6px}.ct3-avg b{font-size:22px;color:#fff2d6}
.ct3-bars{display:flex;flex-direction:column;gap:4px}.ct3-bars small{font-size:10.5px;color:#bba27a}
.ct3-bar{display:grid;grid-template-columns:4.5em 1fr 2.2em;gap:6px;align-items:center;font-size:12px;color:#d8c4a0}
.ct3-bar i{display:block;height:7px;border-radius:4px;background:#160e09;overflow:hidden}.ct3-bar em{display:block;height:100%;background:#6fbf73}
.ct3-bar.weak em{background:#e5533d}.ct3-bar.weak span,.ct3-bar.weak b{color:#ff9a88}.ct3-bar b{text-align:right}
.ct3-cf{display:flex;flex-direction:column;gap:6px;font-size:13px;color:#d8c4a0;line-height:1.45}.ct3-cf span{display:inline-block;min-width:3.6em;color:#bba27a;font-size:11.5px}.ct3-cf b{color:#fff2d6}
.ct3-tip{margin:8px 0 0;font-size:12.5px;color:#fff2d6;background:rgba(242,181,82,.12);border:1px solid rgba(242,181,82,.4);border-radius:10px;padding:6px 9px;line-height:1.45}.ct3-tip b{color:#f2b552}
</style>`);
