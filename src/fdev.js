/* =========================================================
   商品開発をわかりやすく：どうやったら良い商品になるか
   ・上に「点数のしくみ」と「上げられるところ（+何点）」
   ・材料の量・工程のスライダーの下に、ちょうどいい範囲（緑）と今の位置、
     「ちょうどいい／少ない／多い」と、どの評価に効くか
   ・はみ出しを直す
   計算（evalVer）は変えない。表示だけ
   ========================================================= */
const FD_AX = { taste: '味', aroma: '香り', texture: '食感', look: '見た目', volume: '量' };
const FD_W = { taste: 35, texture: 25, aroma: 15, look: 15, volume: 10 };
/** 1つの項目をちょうどいい範囲のまん中にしたら何点上がるか */
function fdGains(p, ver) {
  const T = FTPL[p.tpl], k = ver.content / T.content, base = evalVer(p, ver).score, out = [];
  T.ings.forEach((s, i) => {
    const vi = ver.ings[i], x = vi.g / k; if (x >= s.ideal[0] && x <= s.ideal[1]) return;
    const v2 = JSON.parse(JSON.stringify(ver)); v2.ings[i].g = Math.round((s.ideal[0] + s.ideal[1]) / 2 * k * 10) / 10;
    const g = evalVer(p, v2).score - base; if (g > 0) out.push({ t: `${ING[vi.id] ? ING[vi.id].name : s.k}を${x < s.ideal[0] ? '増やす' : '減らす'}`, sub: `ちょうどいい：${r1(s.ideal[0] * k)}〜${r1(s.ideal[1] * k)}${(ING[vi.id] || {}).unit === 'ml' ? 'ml' : 'g'}`, g });
  });
  for (const s of T.steps) if (s.p) {
    const v = ver.params[s.p.key]; if (v >= s.p.ideal[0] && v <= s.p.ideal[1]) continue;
    const v2 = JSON.parse(JSON.stringify(ver)); v2.params[s.p.key] = Math.round((s.p.ideal[0] + s.p.ideal[1]) / 2);
    const g = evalVer(p, v2).score - base; if (g > 0) out.push({ t: `${s.p.label}を${v < s.p.ideal[0] ? (s.p.unit === '℃' ? '上げる' : '長くする') : (s.p.unit === '℃' ? '下げる' : '短くする')}`, sub: `ちょうどいい：${s.p.ideal[0]}〜${s.p.ideal[1]}${s.p.unit}`, g });
  }
  if (!T.packs.includes(ver.pack.type)) out.push({ t: `包装を${T.packs.map(x => FPACK[x].name).join('・')}にする`, sub: 'パッケージ画面で決めます。見た目の点が上がります', g: null });
  return out.sort((a, b) => (b.g || 0) - (a.g || 0));
}
/** スライダーの下の「ちょうどいい範囲」の帯 */
function fdBand(min, max, a, b, v, ax) {
  const P = x => clamp((x - min) / Math.max(1e-6, max - min) * 100, 0, 100);
  const st = v < a ? ['low', '少ない'] : v > b ? ['high', '多い'] : ['ok', 'ちょうどいい'];
  return `<div class="fd-band"><div class="fd-tr"><i style="left:${P(a)}%;width:${Math.max(2, P(b) - P(a))}%"></i><b style="left:${P(v)}%"></b></div><span class="fd-st ${st[0]}">${st[1]}</span><small>${ax.map(x => FD_AX[x]).join('・')}に効く</small></div>`;
}
function fdTopHTML(p, ver, F, openHow) {
  const T = FTPL[p.tpl], ev = evalVer(p, ver);
  const G = fdGains(p, ver); const rank = typeof rankOf === 'function' ? rankOf(ev.score) : '';
  const axBar = Object.keys(FD_W).map(a => { const v = Math.round((ev.ax[a] || 0) * 100); return `<div class="fd-ax"><span>${FD_AX[a]}<em>${FD_W[a]}%</em></span><div><i style="width:${Math.min(100, v)}%" class="${v >= 90 ? 'ok' : v >= 75 ? 'mid' : 'bad'}"></i></div><b>${v}</b></div>`; }).join('');
  return `<div class="fd-top">
    <div class="fd-score"><div><small>予測評価</small><b>${ev.score}<span>点</span></b>${rank ? `<em>${esc(rank)}</em>` : ''}</div>${ev.safe ? '<span class="pill ok">安全基準OK</span>' : '<span class="pill bad">安全基準NG（直さないと作れない）</span>'}</div>
    <div class="fd-axs">${axBar}</div>
    <div class="fd-gain"><h4>${G.length ? '点を上げるには' : 'レシピはちょうどいい範囲に入っています'}</h4>${G.length ? G.slice(0, 4).map(g => `<div class="fd-gi"><b>${esc(g.t)}</b>${g.g ? `<em>+${g.g}点</em>` : ''}<small>${esc(g.sub)}</small></div>`).join('') : '<p>このあとは、作るときに<b>原材料の品質（★）</b>・<b>設備のレベル</b>・<b>工場スタッフの腕</b>で点が上がります。</p>'}</div>
    <details class="fd-how"${(openHow != null ? openHow : (F.products.length <= 1 && p.versions.length <= 1)) ? ' open' : ''}><summary>いい商品を作るコツ</summary><ol>
      <li><b>材料の量</b>と<b>工程（時間・温度）</b>を、スライダーの下の<span class="fd-g">緑の範囲</span>に合わせます。外れるほど、その工程に関係する点（味・食感など）が下がります</li>
      <li>評価の重さは <b>味35%・食感25%・香り15%・見た目15%・量10%</b>。点への影響が大きい「味」「食感」から合わせましょう</li>
      <li><b>安全基準</b>（加熱の温度など）を満たさないと、製品にできません</li>
      <li>包装を商品に合ったものにする・ブランドのロゴをつけると<b>見た目</b>が上がる</li>
      <li>決めたら「製品版として確定」→<b>試食会</b>で本当の評判を確かめます。直したいときは「改良版」を作って比べましょう</li>
      <li>実際に作るときは、<b>原材料の品質（★）・設備のレベル・工場スタッフの腕</b>でさらに上がります（予想は★3・設備Lv1のときの数字です）</li></ol></details>
  </div>`;
}
/** スライダーを動かしているあいだ、数字をその場で変える（離したら今までどおり全体を描きなおす） */
function fdLive(el, p, ver, src) {
  const T = FTPL[p.tpl], k = ver.content / T.content, ev = evalVer(p, ver);
  const top = el.querySelector('.fd-top'); if (top) { const how = top.querySelector('.fd-how'); top.outerHTML = fdTopHTML(p, ver, FS2(), how ? how.open : null); }
  const band = (r, min, max, a, b, v, ax) => { const old = r.parentElement.querySelector('.fd-band'); if (old) old.outerHTML = fdBand(min, max, a, b, v, ax); };
  el.querySelectorAll('[data-fi]').forEach(r => { const i = +r.dataset.fi, s = T.ings[i]; if (s) band(r, +r.min, +r.max, s.ideal[0] * k, s.ideal[1] * k, ver.ings[i].g, s.ax); });
  el.querySelectorAll('[data-fpp]').forEach(r => { const s = T.steps.find(x => x.p && x.p.key === r.dataset.fpp); if (s) band(r, +r.min, +r.max, s.p.ideal[0], s.p.ideal[1], ver.params[s.p.key], s.p.ax); });
  // 動かしたスライダーの横の数字
  if (src) { const row = src.closest('.fc-ing'); const nb = row && row.querySelector('b.num'); if (nb) nb.textContent = src.id === 'fPrice' ? yen(p.price) : nb.textContent.replace(/-?[\d,.]+/, String(+src.value)); }
  // バージョン比較の表（今の行）
  const tr = el.querySelector(`tr[data-ver="${ver.v}"]`); if (tr) { const td = tr.querySelectorAll('td'); const vals = ['taste', 'aroma', 'texture', 'look', 'volume'].map(a => Math.round(ev.ax[a] * 100)); vals.forEach((v, j) => { if (td[2 + j]) td[2 + j].textContent = v; }); if (td[7]) td[7].innerHTML = `<b>${ev.score}</b>`; if (td[8]) td[8].textContent = yen(ev.cost); }
  // 下の予測評価
  const fe = el.querySelector('.fc-eval'); if (fe) { const b0 = fe.querySelector('b'); if (b0) b0.textContent = `予測評価 ${ev.score}点`; fe.innerHTML = fe.innerHTML.replace(/原価 [^・<]+/, `原価 ${yen(ev.cost)}/${T.unit}`).replace(/卸値目安 [^ <]+/, `卸値目安 ${yen(Math.round(p.price * FCFG.wholesale))}`); const pl = fe.querySelector('.pill'); if (pl) { pl.className = 'pill ' + (ev.safe ? 'ok' : 'bad'); pl.textContent = ev.safe ? '安全基準OK' : '安全基準NG'; } const sm = fe.querySelector('small'); if (sm) sm.textContent = ev.notes.join('・') || 'バランスの良いレシピです'; }
}
function fdEnhance(el) {
  const F = FS2(); const p = F.products.find(x => x.id === UI.fp) || F.products[0]; if (!p) return;
  const T = FTPL[p.tpl], ver = curVer(p), ev = evalVer(p, ver), k = ver.content / T.content;
  // スライダーごとの帯
  el.querySelectorAll('[data-fi]').forEach(r => { const i = +r.dataset.fi, s = T.ings[i]; if (!s || r.parentElement.querySelector('.fd-band')) return; r.insertAdjacentHTML('afterend', fdBand(+r.min, +r.max, s.ideal[0] * k, s.ideal[1] * k, ver.ings[i].g, s.ax)); });
  el.querySelectorAll('[data-fpp]').forEach(r => { const s = T.steps.find(x => x.p && x.p.key === r.dataset.fpp); if (!s || r.parentElement.querySelector('.fd-band')) return; r.insertAdjacentHTML('afterend', fdBand(+r.min, +r.max, s.p.ideal[0], s.p.ideal[1], ver.params[s.p.key], s.p.ax)); });
  if (!ver.final) {
    el.querySelectorAll('[data-fi]').forEach(r => r.addEventListener('input', () => { ver.ings[+r.dataset.fi].g = +r.value; fdLive(el, p, ver, r); }));
    el.querySelectorAll('[data-fpp]').forEach(r => r.addEventListener('input', () => { ver.params[r.dataset.fpp] = +r.value; fdLive(el, p, ver, r); }));
    const fc = el.querySelector('#fCont'); if (fc) fc.addEventListener('input', () => { ver.content = +fc.value; fdLive(el, p, ver, fc); });
  }
  const fpz = el.querySelector('#fPrice'); if (fpz) fpz.addEventListener('input', () => { p.price = +fpz.value; fdLive(el, p, ver, fpz); });
  // 上の「点数のしくみ・上げられるところ」
  const body = el.querySelector('#fpBody .fc-card'); if (!body || body.querySelector('.fd-top')) return;
  const html = fdTopHTML(p, ver, F);
  const h4 = [...body.querySelectorAll('h4')].find(h => /バージョン比較/.test(h.textContent));
  (h4 || body.firstElementChild).insertAdjacentHTML(h4 ? 'beforebegin' : 'afterend', html);
}
const _fDevFD = fDev;
fDev = function (el) { const r = _fDevFD.apply(this, arguments); try { fdEnhance(el); } catch (e) { console.warn(e); } return r; };

document.head.insertAdjacentHTML('beforeend', `<style>
/* はみ出しを直す */
#modal>div:has(.fc-card){width:100%!important;max-width:100vw!important;box-sizing:border-box}
#modal .sh-body:has(.fc-card){min-width:0;overflow-x:hidden;max-width:100%;box-sizing:border-box}
#modal .sh-body:has(.fc-card)>*{max-width:100%;min-width:0}
#fpBody{min-width:0;max-width:100%}
.fc-card{max-width:100%;box-sizing:border-box;overflow:hidden}
.fc-card .row{flex-wrap:wrap}
.fc-grid{grid-template-columns:1fr!important}
.fc-ing{min-width:0}.fc-ing .grow{min-width:0}.fc-ing select{max-width:100%}
.fc-ing input[type=range]{width:100%}
.fc-eval{overflow-wrap:anywhere}
.tw{overflow-x:auto;max-width:100%}
/* ちょうどいい範囲の帯 */
.fd-band{display:flex;align-items:center;gap:6px;margin-top:3px;flex-wrap:wrap}
.fd-tr{position:relative;flex:1 1 100%;height:6px;border-radius:3px;background:#170e07;box-shadow:inset 0 1px 2px rgba(0,0,0,.7)}
.fd-tr i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(180deg,#8fd06a,#4c9a2c)}
.fd-tr b{position:absolute;top:-3px;width:4px;height:12px;margin-left:-2px;border-radius:2px;background:#ffe2a0;box-shadow:0 0 0 1px #3a2410}
.fd-st{font-size:11px;font-weight:700;padding:0 7px;border-radius:999px;line-height:18px}
.fd-st.ok{background:#2f5a1c;color:#c8f0a8}.fd-st.low,.fd-st.high{background:#6a2a14;color:#ffd0b8}
.fd-band small{font-size:10.5px;color:#b9a17c}
.fd-g{color:#9fe07a;font-weight:700}
/* 上の点数と上げかた */
.fd-top{display:flex;flex-direction:column;gap:8px;margin:8px 0 10px}
.fd-score{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.fd-score>div{display:flex;align-items:baseline;gap:8px}
.fd-score small{color:#c9b08a;font-size:12px}.fd-score b{font-size:34px;color:#ffe2a0;line-height:1}.fd-score b span{font-size:14px;margin-left:2px}
.fd-score em{font-style:normal;font-weight:700;color:#3a1d05;background:linear-gradient(180deg,#ffe2a0,#de9330);border-radius:8px;padding:1px 8px;font-size:13px}
.fd-axs{display:flex;flex-direction:column;gap:3px}
.fd-ax{display:grid;grid-template-columns:72px 1fr 28px;align-items:center;gap:6px;font-size:12px}
.fd-ax span em{font-style:normal;color:#9a8466;font-size:10px;margin-left:3px}
.fd-ax>div{height:8px;border-radius:4px;background:#170e07;box-shadow:inset 0 1px 2px rgba(0,0,0,.7);overflow:hidden}
.fd-ax i{display:block;height:100%;border-radius:4px}.fd-ax i.ok{background:#6fbf45}.fd-ax i.mid{background:#e0b040}.fd-ax i.bad{background:#d0603a}
.fd-ax b{text-align:right;color:#f6ead6}
.fd-gain{border:1.5px solid #e2b765;border-radius:12px;padding:8px 10px;background:linear-gradient(180deg,#3a2a18,#22170c)}
.fd-gain h4{margin:0 0 4px;font-size:14px;color:#ffd88a}.fd-gain p{margin:0;font-size:12px;line-height:1.6}
.fd-gi{display:grid;grid-template-columns:1fr auto;column-gap:8px;padding:4px 0;border-top:1px solid rgba(242,181,82,.15)}
.fd-gi:first-of-type{border-top:none}
.fd-gi b{font-size:13px}.fd-gi em{font-style:normal;font-weight:700;color:#9fe07a;grid-row:1/3;grid-column:2;align-self:center;font-size:15px}
.fd-gi small{font-size:11px;color:#b9a17c}
.fd-how{border:1px solid rgba(160,118,60,.6);border-radius:10px;padding:6px 10px}
.fd-how summary{cursor:pointer;font-weight:700;color:#f2c46a;font-size:13px}
.fd-how ol{margin:6px 0 2px;padding-left:18px;font-size:12px;line-height:1.6}.fd-how li{margin-bottom:3px}
</style>`);
