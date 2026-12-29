/* =========================================================
   COOKING LIFE — 養殖場をわかりやすく（「次にやること」・設備ごとの今日の世話・できない理由・空き設備にすぐ種苗）
   produi.js の renderAqua の外側にかぶせる
   ========================================================= */
function aq3NeedFeed(f) { const l = f.lot; if (!l) return null; const S0 = AQS[l.sp]; if (!S0.feed) return null; const fid = l.lastFeed || S0.feed; return (aquaState().feed[fid] || 0) < aqRation(l) ? fid : null; }
function aq3Step() {
  const A = aquaState(); const F = A.facs.map((f, i) => [f, i]);
  if (!F.length) return { n: 1, t: '設備を買おう', d: 'まずは育てる場所から。淡水池（¥60,000）ならニジマス・コイ・鮎、海藻ロープ棚（¥30,000）なら餌のいらないワカメ・昆布が育てられます。', b: '設備ショップ', act: 'shop' };
  const lots = F.filter(([f]) => f.lot), empty = F.filter(([f]) => !f.lot);
  if (!lots.length) return { n: 2, t: '種苗を入れよう', d: `${AQF[empty[0][0].type].name.replace(/（.*）/, '')}が空いています。稚魚や海藻の種（種苗）を入れると、育ちはじめます。`, b: '種苗を入れる', act: 'stock:' + empty[0][1] };
  const nf = lots.map(([f]) => aq3NeedFeed(f)).filter(Boolean);
  if (nf.length) return { n: 3, t: '餌を買おう', d: `${FEEDS[nf[0]].name}が足りません。魚は毎日餌を食べます。`, b: '餌を買う', act: 'feedbuy' };
  const hungry = lots.filter(([f]) => AQS[f.lot.sp].feed && f.lot.fedDay !== S.day).length, dirty = F.filter(([f]) => f.wqDay !== S.day).length;
  if (hungry || dirty) return { n: 4, t: '今日の世話をしよう', d: [hungry ? `エサをまだあげていない設備 ${hungry}` : '', dirty ? `水換え・点検をまだしていない設備 ${dirty}` : ''].filter(Boolean).join('・') + '。ボタン1つで、エサやりと水換え・点検をまとめてできます。', b: 'まとめて世話する', act: 'careall' };
  const hv = lots.filter(([f]) => harvestable(f.lot) > 0);
  if (hv.length) { const [f, i] = hv[0]; return { n: 5, t: '収穫しよう', d: `${AQS[f.lot.sp].name}が ${harvestable(f.lot)}${AQS[f.lot.sp].unit === 'g' ? '' : AQS[f.lot.sp].unit} 出荷できる大きさです${hv.length > 1 ? `（ほか${hv.length - 1}設備）` : ''}。`, b: '収穫する', act: 'harvest:' + i }; }
  if (empty.length) return { n: 2, t: '空いている設備がある', d: `${AQF[empty[0][0].type].name.replace(/（.*）/, '')}が空いています。種苗を入れると、そのぶん多く育てられます。`, b: '種苗を入れる', act: 'stock:' + empty[0][1] };
  return { n: 6, t: '今日の世話は完了！', d: '1日を終えると育ちます。出荷できる大きさになったら収穫しましょう。', b: '1日を終える', act: 'endday' };
}
function aq3Act(k) {
  const [a, i] = k.split(':');
  if (a === 'endday') return confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', endDay);
  if (a === 'careall') { const A = aquaState(); let n = 0; for (const x of A.facs) if (x.lot && AQS[x.lot.sp].feed && x.lot.fedDay !== S.day && aqFeed(x, true)) n++; for (const x of A.facs) if (x.wqDay !== S.day) aqWater(x); S.min += 5 + n * 3; addSpec('aqua', n); toast(`まとめて世話をした（エサやり${n}・水換え）`); save(); renderTop(); return render(); }
  return aquaAct(a, i != null ? +i : null);
}
function aq3Why(k) {
  const A = aquaState();
  if (k === 'feedall') return !A.facs.some(f => f.lot && AQS[f.lot.sp].feed) ? '餌のいる魚がいません' : !A.facs.some(f => f.lot && AQS[f.lot.sp].feed && f.lot.fedDay !== S.day) ? '今日はもうエサをあげました' : '';
  if (k === 'waterall') return !A.facs.length ? '設備がありません' : !A.facs.some(f => f.wqDay !== S.day) ? '今日はもう点検しました' : '';
  return '';
}
const _renderAquaA3 = renderAqua;
renderAqua = function (el) {
  _renderAquaA3(el);
  const w = el.querySelector('.aq-wrap'); if (!w) return; const A = aquaState();
  const st = aq3Step(); const names = ['設備', '種苗', '餌', '世話', '収穫', '1日'];
  const top = w.querySelector('.aq-top');
  if (top) top.insertAdjacentHTML('afterend', `<div class="r3-next"><div class="r3-steps">${names.map((n, i) => `<span class="${i + 1 < st.n ? 'done' : i + 1 === st.n ? 'now' : ''}"><b>${i + 1 < st.n ? '✓' : i + 1}</b>${n}</span>`).join('')}</div>
    <div class="r3-body"><div><small>次にやること</small><h4>${st.t}</h4><p>${st.d}</p></div><button class="aq-b gold" data-a3="${st.act}">${st.b}</button></div></div>`);
  // まとめてボタン：できないときは理由
  w.querySelectorAll('[data-aq=feedall],[data-aq=waterall]').forEach(b => { const why = aq3Why(b.dataset.aq); b.classList.toggle('r3-off', !!why); if (why) b.insertAdjacentHTML('beforeend', `<small class="r3-why">${why}</small>`); });
  // 説明を短く
  const note = w.querySelector('.aq-note'); if (note) note.innerHTML = `餌在庫：${Object.entries(A.feed).filter(([, v]) => v > .05).map(([k, v]) => `${FEEDS[k].name.replace(/（.*）/, '')} ${r1(v)}kg`).join('・') || 'なし'}<br>毎日、給餌と水換え・点検をして<b>1日を終える</b>と育ちます。上の絵の設備をタップすると、その設備を開きます。`;
  // 設備のカード：今日の世話・空きならすぐ種苗
  A.facs.forEach((f, i) => {
    const c = w.querySelector('#aqc' + i); if (!c) return; const row = c.querySelector('.aq-row'); if (!row) return;
    let h = '';
    if (!f.lot) h = `<div class="aq3-st"><span class="r3-tag warn">空いています</span><button class="r3-mini" data-a3="stock:${i}">種苗を入れる</button></div>`;
    else {
      const S0 = AQS[f.lot.sp]; const fed = !S0.feed || f.lot.fedDay === S.day, wq = f.wqDay === S.day; const hv = harvestable(f.lot);
      h = `<div class="aq3-st"><span class="r3-tag ${fed ? 'ok' : 'warn'}">${S0.feed ? (fed ? 'エサ あげた' : 'エサ まだ') : 'エサ いらない'}</span><span class="r3-tag ${wq ? 'ok' : 'warn'}">${wq ? '水換え 済み' : '水換え まだ'}</span>${hv ? `<button class="r3-mini" data-a3="harvest:${i}">収穫する</button>` : ''}${f.lot.health < 50 ? '<span class="r3-tag warn">弱っています</span>' : ''}</div>`;
    }
    row.insertAdjacentHTML('afterend', h);
  });
  w.querySelectorAll('[data-a3]').forEach(b => b.onclick = e => { e.stopPropagation(); aq3Act(b.dataset.a3); });
};
(() => { const s = document.createElement('style'); s.textContent = `
.aq3-st{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:0 12px 10px}
.aq-b.r3-off{opacity:.55;filter:saturate(.4)}.aq-b .r3-why{display:block;width:100%;font-size:10px;font-weight:600;color:#e8cfa0}
.aq-top .aq-b.big{flex-wrap:wrap;justify-content:center}.r3-body .aq-b{flex:none;max-width:40%;white-space:normal;line-height:1.25;padding:10px 12px}
`; document.head.appendChild(s); })();
