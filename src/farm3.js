/* =========================================================
   COOKING LIFE — 農場をわかりやすく（「次にやること」・まとめて収穫・畑の絵をタップ・あと何日・旬のおすすめ）
   farm2.js の plotCard / drawFarm、outdoor.js の renderFarm の外側にかぶせる
   ========================================================= */
// 毎日水をやったときに、あと何日で収穫できるか
function fm3Left(p) { const c = CROPS[p.crop]; if (!c) return 0; const r = (c.seasons.includes(season()) ? 1.15 : .6) * (p.pest ? .7 : 1); return Math.max(0, Math.ceil((c.days - p.grow) / r - 1e-9)); }
function fm3Wet(p) { return p.watered === S.day || S.weather === '雨'; }
function fm3Step() {
  const F = farmState(); const P = F.plots.map((p, i) => [p, i]);
  const ready = P.filter(([p]) => p.crop && p.grow >= CROPS[p.crop].days), pest = P.filter(([p]) => p.crop && p.pest && p.grow < CROPS[p.crop].days);
  const dry = P.filter(([p]) => p.crop && !fm3Wet(p) && p.grow < CROPS[p.crop].days), empty = P.filter(([p]) => !p.crop);
  if (ready.length) return { n: 4, t: '収穫しよう', d: `${ready.map(([p]) => ING[p.crop].name).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join('・')} が育ちました（${ready.length}区画）。`, b: ready.length > 1 ? `まとめて収穫（${ready.length}）` : '収穫する', act: 'harvestall' };
  if (pest.length) return { n: 3, t: '害虫をとろう', d: `${pest.length}区画に害虫がいます。放っておくと育ちが遅くなり、品質も下がります。`, b: '害虫をとる', act: 'pestall' };
  if (dry.length) return { n: 2, t: '水をやろう', d: `${dry.length}区画が水をほしがっています。水をやらないと、ほとんど育ちません。`, b: '全部に水やり', act: 'waterall' };
  if (empty.length) { const sea = season(); const rec = Object.keys(CROPS).filter(id => CROPS[id].seasons.includes(sea)).slice(0, 3).map(id => ING[id].name); return { n: 1, t: '種をまこう', d: `空いている区画が ${empty.length} あります。今が旬なのは ${rec.join('・')} など。旬の作物はよく育ちます。`, b: '種をえらぶ', act: 'plant:' + empty[0][1] }; }
  const grow = P.filter(([p]) => p.crop).sort((a, b) => fm3Left(a[0]) - fm3Left(b[0]));
  const g = grow[0] && grow[0][0];
  return { n: 3, t: '今日の作業は完了！', d: g ? `1日を終えると育ちます。いちばん早いのは${ING[g.crop].name}で、あと約${fm3Left(g)}日。毎日水をやりましょう。` : '1日を終えると育ちます。', b: '1日を終える', act: 'endday' };
}
function fm3Act(k, el) {
  const [a, arg, c] = k.split(':'); const F = farmState();
  if (a === 'endday') return confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', endDay);
  if (a === 'harvestall') { const L = F.plots.map((p, i) => i).filter(i => F.plots[i].crop && F.plots[i].grow >= CROPS[F.plots[i].crop].days); for (const i of L) farmAct('harvest', i, null, el); return; }
  if (a === 'pestall') { F.plots.forEach((p, i) => { if (p.crop && p.pest) farmAct('pest', i, null, el); }); return; }
  if (a === 'waterall') return farmAct('waterall', 0, null, el);
  if (a === 'sow') return farmAct('plant', +arg, c, el);
  if (a === 'plant') { const card = el.querySelectorAll('.grid > .card')[+arg]; const b = card && card.querySelector('.ux-plant'); if (b) b.click(); else if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (a === 'card') { const card = el.querySelectorAll('.grid > .card')[+arg]; if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.remove('fm3-flash'); void card.offsetWidth; card.classList.add('fm3-flash'); } }
}
const _renderFarmF3 = renderFarm;
renderFarm = function (el) {
  _renderFarmF3(el);
  const F = farmState(); const st = fm3Step(); const sea = season();
  // 1. 次にやること
  const names = ['種まき', '水やり', '育てる', '収穫'];
  const head = el.querySelector(':scope > .row');
  const card = `<div class="fm3-next"><div class="fm3-steps">${names.map((n, i) => `<span class="${i + 1 === st.n ? 'now' : ''}"><b>${['🌱', '💧', '☀️', '🧺'][i]}</b>${n}</span>`).join('<em>›</em>')}</div>
    <div class="fm3-body"><div><small>次にやること</small><h4>${st.t}</h4><p>${st.d}</p></div><button class="btn pri" data-f3="${st.act}">${st.b}</button></div></div>`;
  if (head) head.insertAdjacentHTML('afterend', card);
  // 説明の文は「？」に入っているので、短くする
  const tip = el.querySelector(':scope > p.muted'); if (tip) tip.innerHTML = `毎日水をやって<b>1日を終える</b>と育ちます。旬の作物はよく育ち、水・肥料で手入れするほど品質（★）が上がります。${S.weather === '雨' ? '<br>今日は雨なので水やり不要。' : ''}<br><small>畑の絵をタップすると、その区画を操作できます。</small>`;
  // 2. 水やりボタンに、水がほしい区画の数
  const wa = el.querySelector('[data-f=waterall]');
  if (wa) { const dry = F.plots.filter(p => p.crop && !fm3Wet(p) && p.grow < CROPS[p.crop].days).length; wa.innerHTML = `💧 全部に水やり${dry ? `（${dry}）` : ''}`; if (!dry) wa.classList.remove('pri'); }
  // 3. 区画のカード：あと何日・旬のおすすめ
  el.querySelectorAll('.grid > .card').forEach((cd, i) => {
    const p = F.plots[i]; if (!p) return;
    if (p.crop) {
      const ok = p.grow >= CROPS[p.crop].days; const h3 = cd.querySelector('h3');
      if (h3) h3.insertAdjacentHTML('beforeend', ok ? ' <span class="fm3-badge ok">収穫できます</span>' : ` <span class="fm3-badge">あと約${fm3Left(p)}日</span>`);
      if (!ok && !fm3Wet(p)) cd.classList.add('fm3-dry');
    } else {
      const rec = Object.keys(CROPS).filter(id => CROPS[id].seasons.includes(sea)).slice(0, 3);
      cd.insertAdjacentHTML('beforeend', `<div class="fm3-rec"><small>旬のおすすめ</small><div>${rec.map(id => { const u = farmIconURL(id); return `<button class="btn sm" data-f3="sow:${i}:${id}">${u ? `<img src="${u}" alt="">` : ''}${esc(ING[id].name)} ${yen(CROPS[id].seed)}</button>`; }).join('')}</div></div>`);
    }
  });
  el.querySelectorAll('[data-f3]').forEach(b => b.onclick = e => { e.stopPropagation(); fm3Act(b.dataset.f3, el); });
  // 4. 畑の絵をタップ → その区画
  const cv = el.querySelector('#farmCv');
  if (cv) { cv.style.cursor = 'pointer'; cv.onclick = e => { const r = cv.getBoundingClientRect(); const n = F.plots.length; const cols = Math.min(4, n), rows = Math.ceil(n / 4);
    const i = Math.floor((e.clientY - r.top) / r.height * rows) * 4 + Math.floor((e.clientX - r.left) / r.width * cols); const p = F.plots[i]; if (!p) return;
    if (!p.crop) fm3Act('plant:' + i, el); else if (p.grow >= CROPS[p.crop].days) farmAct('harvest', i, null, el); else fm3Act('card:' + i, el); }; }
};
(() => { const s = document.createElement('style'); s.textContent = `
.fm3-next{margin:10px 0;background:linear-gradient(180deg,#3a2a18,#22170c);border:2px solid #e2b765;border-radius:16px;padding:10px 12px;box-shadow:0 0 14px rgba(242,181,82,.25)}
.fm3-steps{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.fm3-steps span{flex:1;display:flex;flex-direction:column;align-items:center;font-size:11px;color:#9a8466;font-weight:700;white-space:nowrap}
.fm3-steps b{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#3a2c1c;border:1.5px solid #6a5232;font-size:15px;margin-bottom:2px;filter:grayscale(.6)}
.fm3-steps .now{color:#ffd88a}.fm3-steps .now b{background:#f2b552;border-color:#ffe2a0;box-shadow:0 0 8px #f2b552;filter:none}
.fm3-steps em{color:#6a5232;font-style:normal;font-size:14px}
.fm3-body{display:flex;gap:10px;align-items:center}.fm3-body>div{flex:1;min-width:0}
.fm3-body small{color:#e2b765;font-weight:800;font-size:11px}.fm3-body h4{margin:1px 0 2px;font-size:17px;color:#fff2d6}.fm3-body p{margin:0;font-size:12px;color:#d8c4a0;line-height:1.45}
.fm3-body .btn{flex:none;max-width:44%;white-space:normal;line-height:1.25}
.fm3-badge{font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px;background:#3a2c1c;color:#e8cfa0;vertical-align:middle;white-space:nowrap}
.fm3-badge.ok{background:#f2b552;color:#2a1a0c}
.fm3-dry{border-color:#e2b765!important;box-shadow:0 0 0 1px rgba(242,181,82,.35)}
.fm3-rec{margin-top:8px}.fm3-rec small{color:#9fd07a;font-weight:800;font-size:11px}.fm3-rec>div{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.fm3-rec .btn img{height:20px;vertical-align:middle;margin-right:3px}
@keyframes fm3f{0%{box-shadow:0 0 0 3px #f2b552}100%{box-shadow:0 0 0 0 transparent}}.fm3-flash{animation:fm3f 1.2s}
`; document.head.appendChild(s); })();
