/* =========================================================
   COOKING LIFE — スタッフをわかりやすく
   ・上に「スタッフのようす」：在籍・今日の出勤・今日の給料（見込み）・平均の疲れと、「次にやること」
     （雇う／疲れた人を休ませる／やる気が下がった人を見る／レシピを指導する／順調）
   ・在籍スタッフと応募者に、包丁・火加減・味覚・盛り付けの棒
   ・応募者に「おすすめ」（日給のわりに腕がよい人）
   ========================================================= */
const SF3_SK = [['knife', '包丁'], ['heat', '火加減'], ['taste', '味覚'], ['plate', '盛り付け']];
function sf3Today(s) { const H = HR(); const t = H.today[s.id] || {}; return t; }
function sf3Working(s) { hrInit(s); const t = sf3Today(s); return !t.off && !t.absent && !!s.shift[weekday()]; }
function sf3Pay() { return S.staff.reduce((a, s) => { hrInit(s); const sh = s.shift[weekday()]; return a + (sf3Working(s) ? dayPay(s, hrs(sh)) : 0); }, 0); }
function sf3Step() {
  const L = S.staff;
  if (!L.length) return S.applicants.length ? { t: 'スタッフを雇おう', d: 'スタッフは下処理・洗い物・味見を手伝い、レストランでは料理を作ったり、自動営業をしてくれます。「応募者」から選んで採用しよう。', b: '応募者を見る', act: 'apps' }
    : { t: 'スタッフを雇おう', d: 'まだ応募者がいません。求人広告（¥3,000）を出すと3人来ます。料理学校への依頼は無料で1日1回。', b: '求人広告を出す', act: 'ad' };
  const tired = L.filter(s => sf3Working(s) && (s.fatigue || 0) >= 80);
  if (tired.length) return { t: `${tired[0].name}が疲れています`, d: `疲れ ${Math.round(tired[0].fatigue)}。疲れたまま働くと失敗が増え、やる気も下がります。今日は休ませると回復します（今日の給料はかかりません）。`, b: '今日は休ませる', act: 'rest:' + tired[0].id };
  const low = L.filter(s => (s.motiv || 70) < 40);
  if (low.length) return { t: `${low[0].name}のやる気が下がっています`, d: 'やる気が低いと、欠勤や遅刻が増えます。給与を上げる・休みを増やす・研修をする、などで上がります。', b: '育成・人事を見る', act: 'open:' + low[0].id };
  const rec = S.recipes.filter(r => !r.drink);
  const noTeach = L.filter(s => s.role !== 'hall' && rec.length && !Object.values(s.mastery || {}).some(v => v > 0));
  if (noTeach.length) return { t: `${noTeach[0].name}にレシピを指導しよう`, d: 'マイレシピを指導すると、そのスタッフがレストランで同じ料理を作れるようになります（上手になるほど早く、おいしく）。', b: '指導する', act: 'open:' + noTeach[0].id };
  if (S.money < sf3Pay() * 3) return { t: '給料の支払いに注意', d: `今日の給料は約 ${yen(sf3Pay())}。所持金が少なくなっています。レストランで稼ぐか、シフトを減らしましょう。`, b: 'レストランへ', act: 'rest' };
  return { t: 'スタッフは順調です', d: '給料は一日の終わりに払います。研修やレシピ指導をすると、もっと上手になります。', b: 'レストランへ', act: 'rest' };
}
function sf3Card() {
  const L = S.staff; const st = sf3Step(); const work = L.filter(sf3Working).length; const fat = L.length ? Math.round(L.reduce((a, s) => a + (s.fatigue || 0), 0) / L.length) : 0;
  return `<div class="iv3-kpi"><div><small>在籍</small><b>${L.length}人</b></div><div><small>今日出勤</small><b>${work}人</b></div><div><small>今日の給料</small><b>${yen(sf3Pay())}</b></div><div class="${fat >= 70 ? 'w' : ''}"><small>平均の疲れ</small><b>${fat}</b></div></div>
  <div class="iv3-next"><div class="iv3-tx"><small>次にやること</small><h4>${esc(st.t)}</h4><p>${esc(st.d)}</p></div><div class="iv3-bs"><button class="btn sm pri" data-sf3="${st.act}">${esc(st.b)}</button></div></div>`;
}
function sf3Bars(s) { return `<div class="sf3-sk">${SF3_SK.map(([k, n]) => `<div><small>${n}</small><i><em style="width:${Math.min(100, s.sk[k] * 10)}%"></em></i><b>${s.sk[k]}</b></div>`).join('')}</div>`; }
const _renderStaffSF3 = renderStaff;
renderStaff = function (el) {
  const r = _renderStaffSF3.apply(this, arguments);
  const h2 = el.querySelector('h2'); const p = h2 && h2.nextElementSibling && h2.nextElementSibling.matches('p.muted') ? h2.nextElementSibling : h2;
  if (p) p.insertAdjacentHTML('afterend', `<div class="iv3" id="sf3">${sf3Card()}</div>`);
  el.querySelectorAll('[data-sf3]').forEach(b => b.onclick = () => {
    const a = b.dataset.sf3;
    if (a === 'rest') return go('rest');
    if (a === 'apps') { const t = el.querySelector('.ux-sectabs [data-sx="1"]'); if (t) t.click(); else el.querySelectorAll('.section')[1]?.scrollIntoView({ behavior: 'smooth' }); return; }
    if (a === 'ad') { const t = el.querySelector('[data-rc=ad]'); if (t) t.click(); return; }
    if (a.startsWith('rest:')) { const s = S.staff.find(x => x.id === +a.slice(5)); HR().today[s.id] = { off: true }; toast(`${s.name}を今日は休ませた`); save(); return renderStaff(el); }
    if (a.startsWith('open:')) { const o4 = el.querySelector(`[data-uxs="${a.slice(5)}"]`); if (o4) { UI.sf4Tab = UI.sf4Tab || {}; UI.sf4Tab[a.slice(5)] = 'gr'; return o4.click(); } const btn = el.querySelector(`[data-fire="${a.slice(5)}"]`); const c = btn && btn.closest('.card'); const o = c && c.querySelector('[data-uxs]'); if (o) o.click(); return; }
  });
  // 腕前の棒と、応募者の「おすすめ」
  const val = s => ((s.sk.knife + s.sk.heat + s.sk.taste + s.sk.plate) / 4) / Math.max(950, Math.round((s.wage || 6000) / 8 / 10) * 10) * sf3Grow(s);   // 実際の時給で比べる（成長の速さは、わかっているときだけ）
  const best = S.applicants.length > 1 ? S.applicants.slice().sort((a, b) => val(b) - val(a))[0] : null;
  el.querySelectorAll('[data-fire],[data-hire]').forEach(b => {
    const id = +(b.dataset.fire || b.dataset.hire); const s = (b.dataset.fire ? S.staff : S.applicants).find(x => x.id === id); const it = b.closest('.item'); if (!s || !it || it.querySelector('.sf3-sk')) return;
    const g = it.querySelector('.grow'); if (!g) return; g.insertAdjacentHTML('beforeend', sf3Bars(s));
    // 「包丁1 火加減1…」は棒で出すので消す。日給は、実際の払い方（時給×働いた時間）に合わせて出す
    const sl = g.querySelector('.s'); if (sl) { const rate = s.pay ? s.pay.rate : Math.max(950, Math.round((s.wage || 6000) / 8 / 10) * 10); const est = Math.round(s.pay && s.pay.type !== 'hour' ? s.pay.rate / 30 : rate * 8 + rate * HCFG.otMul * 3);
      sl.innerHTML = sl.innerHTML.replace(/^包丁\d+ 火加減\d+ 味覚\d+ 盛り付け\d+・/, '').replace(/日給[^・<]+/, s.pay && s.pay.type !== 'hour' ? `月給${yen(s.pay.rate)}` : `時給${yen(rate)}（1日11時間で約${yen(est)}）`); }
    if (b.dataset.hire) { const gk = sf3GrowKnown(s); g.insertAdjacentHTML('beforeend', `<div class="sf3-gr">成長の速さ：${gk ? `<b>${sf3GrowLabel(s.growth)}</b>` : '<span class="muted">？（試験でわかる）</span>'}</div>`); }
    if (b.dataset.hire && best && best.id === id) { const t = g.querySelector('.t'); t && t.insertAdjacentHTML('afterbegin', '<span class="sf3-best">おすすめ</span>'); it.classList.add('sf3-bestit'); }
  });
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.sf3-sk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:5px}
.sf3-sk div{display:grid;grid-template-columns:1fr auto;gap:1px 4px;align-items:center}.sf3-sk small{font-size:10px;color:#bba27a}.sf3-sk b{font-size:11px;color:#f6ead6}
.sf3-sk i{grid-column:1/3;display:block;height:5px;border-radius:3px;background:#160e09;overflow:hidden}.sf3-sk em{display:block;height:100%;background:#e2b765}
.sf3-best{display:inline-block;font-size:10.5px;background:#e2b765;color:#2a1a0c;border-radius:999px;padding:0 7px;margin-right:5px;font-weight:800}
.item.sf3-bestit{border-color:#f2b552!important;box-shadow:0 0 10px rgba(242,181,82,.3)}
.sf3-st{display:inline-block;font-size:10.5px;border-radius:999px;padding:0 7px;border:1px solid rgba(255,255,255,.25);color:#d8c4a0;font-weight:400}.sf3-st.ok{border-color:#6fbf73;color:#8fd493}.sf3-st.b{border-color:#ff7a66;color:#ff7a66}
</style>`);
// 採用のなおし：名前がかぶらない／募集したら知らせて新着を上に／採用したらすぐ保存
const _makeApplicantSF3 = makeApplicant;
makeApplicant = function (kind) {
  const a = _makeApplicantSF3.apply(this, arguments);
  const used = new Set([...(S.staff || []), ...(S.applicants || [])].map(x => x.name));
  const free = STAFF_NAMES.filter(n => !used.has(n));
  if (free.length) a.name = free[(Math.random() * free.length) | 0];
  // 時給は腕で決める（希望時給と同じ式：1000円＋腕の平均×110円）。wage は1日8時間ぶん
  a.wage = Math.round((1000 + abilityOf(a) * 110) / 10) * 10 * 8;
  return a;
};
const _renderStaffSF3b = renderStaff;
renderStaff = function (el) {
  const r = _renderStaffSF3b.apply(this, arguments);
  const NEW = UI.sf3New || [];
  el.querySelectorAll('[data-hire]').forEach(b => { if (!NEW.includes(+b.dataset.hire)) return; const t = b.closest('.item')?.querySelector('.t'); if (t && !t.querySelector('.sf3-new')) t.insertAdjacentHTML('afterbegin', '<span class="sf3-new">新着</span>'); });
  el.querySelectorAll('[data-rc]').forEach(b => { const orig = b.onclick; b.onclick = () => {
    const before = new Set(S.applicants.map(a => a.id)); orig();
    const add = S.applicants.filter(a => !before.has(a.id)); if (!add.length) return;
    S.applicants = [...add, ...S.applicants.filter(a => before.has(a.id))]; UI.sf3New = add.map(a => a.id);
    toast(`${add.map(a => a.name).join('・')}が応募してきた`); save(); renderStaff(el);
  }; });
  // 実技試験：結果は一人1回きまる（何度見ても同じ）。成長の速さがわかる
  el.querySelectorAll('[data-test]').forEach(b => b.onclick = () => {
    const a = S.applicants.find(x => x.id === +b.dataset.test); if (!a) return;
    if (!a.test) { const sc = Math.round(clamp(30 + (a.sk.knife + a.sk.heat + a.sk.taste + a.sk.plate) * 1.6 + (Math.random() - .5) * 14, 5, 98)); const tm = Math.round(30 - (a.sk.knife + a.sk.heat) + Math.random() * 6); a.test = { sc, tm }; save(); }
    const { sc, tm } = a.test;
    const m = modal(`<h3>${esc(a.name)}の実技試験</h3><p style="margin:0">課題：野菜炒め</p><p style="margin:0">完成度 <b class="num">${sc}</b>点・調理時間 ${tm}分</p><p class="muted" style="margin:0">${sc > 70 ? '手際がよく、味付けも安定している。' : sc > 50 ? '基本はできているが、火加減にムラがある。' : '包丁さばきがまだぎこちない。'}</p>
      <p style="margin:6px 0 0">成長の速さ：<b>${sf3GrowLabel(a.growth)}</b></p><p class="muted" style="margin:0;font-size:12px">${sf3GrowNote(a.growth)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">閉じる</button></div>`);
    m.querySelector('[data-x=no]').onclick = () => { closeModal(); renderStaff(el); };
  });
  el.querySelectorAll('[data-hire]').forEach(b => { const orig = b.onclick; b.onclick = () => { orig(); save(); renderTop(); }; });
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>.sf3-new{display:inline-block;font-size:10.5px;background:#6fcf4a;color:#14280a;border-radius:999px;padding:0 7px;margin-right:5px;font-weight:800}</style>`);
// 成長の速さ（growth）：料理学校卒はもともとわかる。ほかは実技試験でわかる
function sf3GrowKnown(s) { return !!(s.test || s.kind === 'school'); }
function sf3Grow(s) { return sf3GrowKnown(s) ? (s.growth || 1) : 1; }
function sf3GrowLabel(g) { return g >= 1.6 ? 'とても速い ◎' : g >= 1.25 ? '速い ○' : g >= 1.05 ? 'ふつう' : 'ゆっくり △'; }
function sf3GrowNote(g) { return g >= 1.6 ? '仕事をするとぐんぐん腕が上がる。' : g >= 1.25 ? '腕が上がるのが早いほう。' : g >= 1.05 ? 'ふつうのペースで腕が上がる。' : '腕が上がるのはゆっくり。'; }
document.head.insertAdjacentHTML('beforeend', `<style>.sf3-gr{font-size:12px;margin-top:4px;color:#e3d1b0}.sf3-gr b{color:#9be06a}</style>`);
