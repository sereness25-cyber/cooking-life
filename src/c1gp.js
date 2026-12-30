/* ---------- C-1グランプリ（タイトル画面から遊ぶミニゲーム） ---------- */
// セーブとは別に遊ぶ（お金・在庫・腕前は変わらない）。ランダムなお題3品を、いつものキッチンで1品ずつ時間内に作る。
// 簡単にしたところ：洗う／皮むきはいらない・レシピの手順を最初から出す。
// 食材は持たずに始めて、1品ごとに「食材選び」で選ぶ（制限時間の中。必要な食材には印。基本の調味料だけは最初からある）。
// 品質（★）も選ぶ。1品ごとに予算があり、★が高いほど高い。予算はお題の必要な食材を★2でそろえた額の1.7倍（数値は仮）。
// 隠し味（C1_HIDDEN）・特別な食材（C1_SPECIAL）をお皿の料理に使うと、審査員ひとりにつき +8点・+12点（お題で必要な食材のときはつかない。数値は仮）。
// 審査員5人が1品につき100点ずつ。3品の合計（1500点満点）で、ライバル9組と順位をきそう。数値は仮。
const C1_SEC = 300;   // 1品の制限時間（秒）
const C1_JUDGES = [
  { name: '審査員長 大森', bias: { taste: 1.3, tech: 1.2 }, note: '基本に忠実' },
  { name: 'パティシエ 七瀬', bias: { look: 1.5, creat: 1.3 }, note: '見た目を大切にします' },
  { name: '料理研究家 斎藤', bias: { texture: 1.3, aroma: 1.3 }, note: '食感と香りにうるさい' },
  { name: '板前 黒田', bias: { tech: 1.4, texture: 1.2 }, note: '包丁と火の入れ方を見ます' },
  { name: '食べ歩きの達人 春川', bias: { taste: 1.5, aroma: 1.1 }, note: 'おいしさがいちばん' }
];
const C1_RIVALS = ['チーム紅蓮', '洋食屋ひだまり', '中華の龍', '割烹しずく', 'ビストロ・ミモザ', '屋台の星', '町の定食屋', 'パスタ工房', '若手料理人 タクミ'];
const C1_GENRE = ['洋食', '和食', '中華', 'イタリアン', 'エスニック', '韓国料理', 'ハワイアン', 'フランス料理', '軽食'];
const C1_GRADE = [{ q: 2, name: 'ふつう', mul: 1 }, { q: 3, name: 'よい', mul: 1.5 }, { q: 5, name: '最高', mul: 2.6 }];
const C1_HIDDEN = ['honey', 'chocolate', 'miso', 'katsuobushi', 'oystersauce', 'umeboshi', 'cocoa', 'matcha', 'lemon', 'vanilla', 'garlic', 'ginger', 'sesameoil', 'cheese', 'mayo'];
const C1_SPECIAL = ['wagyu', 'uni', 'ikura', 'awabi', 'fukahire', 'otoro', 't_otoro', 'b_chateau', 'b_fillet', 'fg_shirako', 'k_miso', 'kani', 'kinmedai', 'b_sirloin', 'chutoro', 'g_deer_loin'];
const C1_BONUS = { hidden: 8, special: 12 };
const C1_BASIC = [['salt', 500], ['pepper', 50], ['sugar', 500], ['soy', 300], ['oil', 500], ['butter', 100], ['mirin', 200], ['sake', 200]];
let C1 = null;
const c1On = () => !!(C1 && S && S.c1);
function c1Pool() {
  return RECIPES.filter(r => C1_GENRE.includes(r.genre) && !r.partLevel && r.need && r.need.length && r.need.length <= 5 && r.need.every(n => n.i.split('|').some(i => ING[i])));
}
function c1Best() { try { return JSON.parse(localStorage.getItem('cookinglife.c1best') || 'null'); } catch (e) { return null; } }
function c1Clock(ms) { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function c1IsNeed(r, id) { return r.need.some(n => n.i.split('|').includes(id)); }
function c1Qty(r, id) {   // 選んだときに出す量（g・ml、または個数）。お題で必要な食材は多めに、ほかは少しだけ
  const I = ING[id], byW = I.unit === 'g' || I.unit === 'ml';
  const n = r.need.find(n => n.i.split('|').includes(id));
  if (n) { const g = n.g || 50; return byW ? Math.round(Math.max(g * 1.6, g + 60)) : Math.max(2, Math.ceil(g / Math.max(1, I.unitW || 50) * 1.4) + 1); }
  if (C1_HIDDEN.includes(id)) return byW ? 15 : 1;
  if (C1_SPECIAL.includes(id)) return byW ? 40 : 1;
  return byW ? Math.min(120, Math.max(10, I.buyQty || 100)) : Math.min(2, Math.max(1, I.buyQty || 1));
}
function c1Cost(r, id, gr) { const I = ING[id]; return Math.max(10, Math.round(I.price * c1Qty(r, id) / Math.max(1, I.buyQty || 1) * gr.mul / 10) * 10); }
function c1Budget(r, pick) {   // 必要な食材を★2でそろえた額の1.7倍＋特別な食材1つ分くらい
  const sum = k => pick.filter(x => x.k === k).map(x => c1Cost(r, x.id, C1_GRADE[0]));
  const base = sum('need').reduce((a, x) => a + x, 0), sp = sum('special'), spc = sp.length ? Math.min(...sp) : 0;
  return Math.max(300, Math.ceil((base * 1.7 + spc) / 100) * 100);
}
function c1AddIng(r, id, gr) { const I = ING[id]; if (!I || I.free) return; invAdd(id, c1Qty(r, id), (gr || C1_GRADE[0]).q, 100); }
// 食材選びに並べるもの：お題で使う食材・入れてもよい食材・使わない食材（同じなかまから）をまぜる
function c1PickList(r) {
  const basic = new Set(C1_BASIC.map(x => x[0])), need = [], opt = [];
  for (const n of r.need) { const id = n.i.split('|').find(i => ING[i] && !ING[i].free); if (id && !basic.has(id) && !need.includes(id)) need.push(id); }
  for (const id of r.opt || []) if (ING[id] && !ING[id].free && !basic.has(id) && !need.includes(id) && !opt.includes(id)) opt.push(id);
  const cats = new Set([...need, ...opt].map(id => ING[id].cat));
  const pool = Object.keys(ING).filter(id => { const I = ING[id]; return !I.free && !basic.has(id) && !need.includes(id) && !opt.includes(id) && !I.dish && !I.partLevel && I.price > 0 && I.price <= 1500 && !C1_HIDDEN.includes(id) && !C1_SPECIAL.includes(id); });
  const near = pool.filter(id => cats.has(ING[id].cat)), far = pool.filter(id => !cats.has(ING[id].cat));
  const take = (a, n) => { const o = []; a = a.slice(); while (o.length < n && a.length) o.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return o; };
  const used = new Set([...need, ...opt]);
  const hid = take(C1_HIDDEN.filter(id => ING[id] && !used.has(id) && !basic.has(id)), 2), sp = take(C1_SPECIAL.filter(id => ING[id] && !used.has(id)), 2);
  const fake = take(near.filter(id => !hid.includes(id) && !sp.includes(id)), 5); fake.push(...take(far.filter(id => !hid.includes(id) && !sp.includes(id) && !fake.includes(id)), Math.max(0, 8 - fake.length)));
  const all = [...need.map(id => ({ id, k: 'need' })), ...opt.map(id => ({ id, k: 'opt' })), ...hid.map(id => ({ id, k: 'hidden' })), ...sp.map(id => ({ id, k: 'special' })), ...fake.map(id => ({ id, k: '' }))];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}
const C1_TAG = { need: '必要', opt: 'お好み', hidden: '隠し味', special: '特別' };
function c1Pick() {
  if (!c1On() || C1.judging) return;
  const r = RECIPE[C1.list[C1.i]], have = new Set(S.inv.map(l => l.id)), on = {};
  const ico = id => { const k = ING_SPR[id]; const u = k && typeof sprURL === 'function' ? sprURL(k) : null; return u ? `<img src="${u}" alt="">` : `<span class="c1pi-n">${esc((ING[id].name || '').slice(0, 1))}</span>`; };
  const sum = () => Object.entries(on).reduce((a, [id, g]) => a + c1Cost(r, id, C1_GRADE[g]), 0);
  const b = modal(`<div class="c1box"><div class="eyebrow">${C1.i + 1}品目　食材選び</div><h2 class="c1h">お題「${esc(r.name)}」</h2>
    <p style="margin:0;font-size:12.5px;line-height:1.6">使う食材の品質（★）を押して選ぼう。★が高いほどおいしくなりますが、値段も上がります。予算の中でそろえよう。<b class="c1tag need">必要</b>はお題で使う食材、<b class="c1tag opt">お好み</b>は入れてもよい食材です。<b class="c1tag hidden">隠し味</b>や<b class="c1tag special">特別</b>な食材を料理に使うと、ボーナス点が入ります。選んでいるあいだも時間は進みます。塩・こしょう・砂糖・しょうゆ・油・バター・みりん・酒は、キッチンにあります。</p>
    <div class="c1bud"><span>予算 ${yen(C1.budget)}</span><span>使った ${yen(C1.spent)}</span><b id="c1left"></b></div>
    <div class="c1pick">${C1.pick.map(x => `<div class="c1pi${have.has(x.id) ? ' have' : ''}" data-id="${x.id}">${ico(x.id)}<span class="c1pn">${esc(ING[x.id].name)}</span>${x.k ? `<b class="c1tag ${x.k}">${C1_TAG[x.k]}</b>` : ''}${have.has(x.id) ? '<small>用意しました</small>' : `<div class="c1g">${C1_GRADE.map((gr, gi) => `<button data-g="${gi}"><i>★${gr.q}</i><small>${yen(c1Cost(r, x.id, gr))}</small></button>`).join('')}</div>`}</div>`).join('')}</div>
    <div class="row" style="justify-content:space-between;align-items:center"><span class="c1time" id="c1pt"></span><button class="btn pri" data-x="go">キッチンへ</button></div></div>`, 'wide');
  const upd = () => {
    const left = C1.budget - C1.spent - sum(), el = b.querySelector('#c1left'); el.textContent = `残り ${yen(left)}`; el.classList.toggle('neg', left < 0);
    b.querySelectorAll('.c1pi[data-id]').forEach(c => { const g = on[c.dataset.id]; c.classList.toggle('on', g != null); c.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', +x.dataset.g === g)); });
  };
  b.querySelectorAll('.c1g [data-g]').forEach(btn => btn.onclick = () => {
    const id = btn.closest('.c1pi').dataset.id, g = +btn.dataset.g, old = on[id];
    if (old === g) delete on[id]; else {
      on[id] = g;
      if (C1.budget - C1.spent - sum() < 0) { if (old == null) delete on[id]; else on[id] = old; toast('予算が足りません。ほかの食材の★を下げるか、選ぶのをやめよう'); }
    }
    upd();
  });
  upd();
  const tick = () => { const t = b.querySelector('#c1pt'); if (!t || !b.isConnected || !c1On()) return; const left = C1.end ? Math.max(0, C1.end - Date.now()) : 0; t.textContent = '残り時間 ' + c1Clock(left); t.classList.toggle('hurry', left < 30000); setTimeout(tick, 250); };
  tick();
  b.querySelector('[data-x=go]').onclick = () => {
    const ids = Object.keys(on);
    for (const id of ids) { C1.spent += c1Cost(r, id, C1_GRADE[on[id]]); c1AddIng(r, id, C1_GRADE[on[id]]); }
    closeModal(); if (ids.length) toast(`${ids.map(id => ING[id].name).slice(0, 3).join('・')}${ids.length > 3 ? `など${ids.length}品` : ''}を用意しました`);
    render();
  };
}
function c1Stock(r) {
  const add = (id, g) => {
    const I = ING[id]; if (!I || I.free) return;
    if (I.unit === 'g' || I.unit === 'ml') invAdd(id, Math.round(Math.max(g * 1.6, g + 60)), 3, 100);
    else invAdd(id, Math.max(2, Math.ceil(g / Math.max(1, I.unitW || 50) * 1.4) + 1), 3, 100);
  };
  for (const n of r.need) { const id = n.i.split('|').find(i => ING[i] && !ING[i].free) || n.i.split('|').find(i => ING[i]); if (id) add(id, n.g || 50); }
  for (const id of r.opt || []) if (ING[id] && !S.inv.some(l => l.id === id)) add(id, ING[id].unit === 'g' || ING[id].unit === 'ml' ? 120 : 60);
  for (const [id, g] of C1_BASIC) if (ING[id] && !S.inv.some(l => l.id === id)) invAdd(id, g, 3, 100);
}
function c1Start() {
  const pool = c1Pool(), list = [];
  while (list.length < 3 && pool.length) list.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
  C1 = { list, i: 0, res: [], end: 0, judging: false, prevS: S, prevSlot: typeof SLOT !== 'undefined' ? SLOT : null };
  S = migrate({ env: 'rental', money: 0, tools: JSON.parse(JSON.stringify(ENVS.rental.tools)) });
  S.tools.pans = S.tools.pans || ['copper']; S.tools.knives = S.tools.knives || ['gyuto'];
  S.kitchen = freshKitchen(); S.c1 = true; S.weather = '晴れ';
  if (S.tut) S.tut.on = false;
  c1Intro();
}
function c1Intro() {
  const b = modal(`<div class="c1box"><div class="eyebrow">タイトル画面のミニゲーム</div><h2 class="c1h">C-1グランプリ</h2>
    <p style="margin:0;line-height:1.7">お題の料理を3品、1品ずつ作ろう。審査員5人が、1品につき100点ずつ点をつけます。3品の合計点（1500点満点）で順位が決まります。</p>
    <div class="c1list">${C1.list.map((id, i) => `<div><b>${i + 1}品目</b><span>${esc(RECIPE[id].name)}</span><small>${esc(RECIPE[id].genre)}</small></div>`).join('')}</div>
    <ul class="c1rule"><li>1品の制限時間は${C1_SEC / 60}分です。時間になると、お皿にある料理で審査します。</li><li>はじめは食材を持っていません。1品ごとに「食材選び」で、使う食材と品質（★）を予算の中で選ぼう（選んでいるあいだも時間は進みます）。足りないときは、キッチンの「食材」から足せます。</li><li>隠し味や特別な食材を料理に使うと、ボーナス点が入ります。</li><li>塩・こしょうなどの基本の調味料は用意してあります。洗ったり皮をむいたりしなくて大丈夫です。</li><li>作り方の手順は、キッチンの上に出ています。できたら「完成！」を押そう。</li><li>セーブデータとは別に遊べます。お金や在庫は変わりません。</li></ul>
    <div class="c1jg">${C1_JUDGES.map(j => `<div class="c1j"><b>${esc(j.name)}</b><small>${esc(j.note)}</small></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="go">1品目をはじめる</button></div></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => c1Quit();
  b.querySelector('[data-x=go]').onclick = () => c1Begin();
}
function c1Begin() {
  const rid = C1.list[C1.i], r = RECIPE[rid];
  S.kitchen = freshKitchen(); S.inv = []; for (const [id, g] of C1_BASIC) if (ING[id]) invAdd(id, g, 3, 100);   // 最初は基本の調味料だけ
  C1.pick = c1PickList(r); C1.budget = c1Budget(r, C1.pick); C1.spent = 0;
  if (S.discovered[rid] == null) S.discovered[rid] = 0;   // ガイドに料理名を出す
  S.guide = { type: 'builtin', id: rid }; UI.guideOpen = false;   // 手順は「開く」で（開いたままだと台やボタンが押しつぶされる）
  C1.end = Date.now() + C1_SEC * 1000; C1.judging = false;
  closeModal(); UI.sel && UI.sel.clear(); UI.station = 'board'; UI.paused = false;
  UI.screen = 'c1'; go('kitchen');
  toast(`${C1.i + 1}品目「${r.name}」スタート！`);
  c1Pick();
}
function c1Tick() {
  if (!c1On() || !C1.end || C1.judging) return;
  const left = Math.max(0, C1.end - Date.now());
  const el = document.getElementById('c1t'); if (el) { el.textContent = c1Clock(left); el.classList.toggle('hurry', left < 30000); }
  if (left <= 0) { closeModal(); toast('時間です！ 今のお皿の料理で審査します'); c1Submit(); }
}
setInterval(c1Tick, 250);
// お皿の料理に入っている食材
function c1PlateIngs(L) {   // L：お皿（pieces と pool）
  const ids = new Set();
  for (const p of L.pieces || []) { ids.add(p.ing); for (const k in p.comp || {}) if (p.comp[k] > .01) ids.add(k); }
  for (const k in (L.pool && L.pool.comp) || {}) if (L.pool.comp[k] > .01) ids.add(k);
  return ids;
}
// 隠し味・特別な食材のボーナス（お題で必要な食材は数えない）
function c1Bonus(L, rid) {
  const ids = c1PlateIngs(L), r = rid && RECIPE[rid], need = new Set(r ? r.need.flatMap(n => n.i.split('|')) : []);
  const hid = [...ids].filter(id => C1_HIDDEN.includes(id) && !need.has(id)), sp = [...ids].filter(id => C1_SPECIAL.includes(id) && !need.has(id));
  return { hid, sp, pts: (hid.length ? C1_BONUS.hidden : 0) + (sp.length ? C1_BONUS.special : 0) };
}
function c1Score(ev, rid, bonus) {
  if (!ev) return { s: C1_JUDGES.map(() => 0), why: 'お皿に料理がのっていませんでした' };
  const max = { taste: 30, texture: 20, aroma: 15, look: 15, tech: 15, creat: 5 };
  let mul = 1, why = '';
  if (ev.cls === '調理失敗') { mul = .45; why = 'うまく料理になっていませんでした'; }
  else if (ev.match !== rid) { mul = .6; why = `お題とちがう料理${ev.match && RECIPE[ev.match] ? `（${RECIPE[ev.match].name}）` : ''}になっていました`; }
  if (ev.unsafe && ev.unsafe.length) { mul *= .5; why = (why ? why + '。' : '') + '安全に食べられない状態でした'; }
  const s = C1_JUDGES.map(j => {
    let num = 0, den = 0; for (const k in max) { const w = j.bias[k] || 1; num += (ev.sub[k] || 0) * w; den += max[k] * w; }
    return Math.round(clamp(num / den * 100 * mul + (bonus ? bonus.pts * Math.max(mul, .6) : 0) + (Math.random() - .5) * 6, 0, 100));
  });
  return { s, why };
}
function c1Submit() {
  if (!c1On() || C1.judging) return; C1.judging = true; C1.end = 0;
  const rid = C1.list[C1.i], L = K().plate;
  let ev = null; try { ev = evaluateDish(L.pieces, L.pool, L); } catch (e) { ev = null; }
  let img = ''; if (ev) { try { img = snapshotPlate(L, 240, 150).toDataURL('image/jpeg', .72); } catch (e) { } }
  const bonus = ev ? c1Bonus(L, rid) : null; const sc = c1Score(ev, rid, bonus);
  C1.res[C1.i] = { rid, name: ev ? ev.name : '', img, s: sc.s, why: sc.why, bonus, tot: sc.s.reduce((a, x) => a + x, 0) };
  c1Reveal();
}
function c1Reveal() {
  const R = C1.res[C1.i], r = RECIPE[R.rid];
  const b = modal(`<div class="c1box"><div class="eyebrow">C-1グランプリ　${C1.i + 1}品目の審査</div><h2 class="c1h">お題「${esc(r.name)}」</h2>
    ${R.img ? `<img class="c1img" src="${R.img}" alt="">` : ''}
    <p style="margin:0">${R.name ? `出した料理：${esc(R.name)}` : ''}${R.why ? `<br><span style="color:var(--hot)">${esc(R.why)}</span>` : ''}</p>
    ${R.bonus && R.bonus.pts ? `<div class="c1bonus">${R.bonus.hid.length ? `<div>隠し味ボーナス（${esc(R.bonus.hid.map(id => ING[id].name).join('・'))}）　審査員ひとりにつき <b>+${C1_BONUS.hidden}点</b></div>` : ''}${R.bonus.sp.length ? `<div>特別な食材ボーナス（${esc(R.bonus.sp.map(id => ING[id].name).join('・'))}）　審査員ひとりにつき <b>+${C1_BONUS.special}点</b></div>` : ''}</div>` : ''}
    <div class="c1jg">${C1_JUDGES.map((j, i) => `<div class="c1j" data-j="${i}"><b>${esc(j.name)}</b><small>${esc(j.note)}</small><span class="c1s">?</span></div>`).join('')}</div>
    <div class="c1sum">この料理の点数　<b id="c1sum">…</b> / 500</div>
    <div class="row" style="justify-content:flex-end"><button class="btn pri" id="c1next" hidden>${C1.i < C1.list.length - 1 ? '次の料理へ' : '結果発表へ'}</button></div></div>`, 'wide');
  let k = 0, acc = 0;
  const step = () => {
    if (!c1On() || !b.isConnected) return;
    if (k < C1_JUDGES.length) {
      const row = b.querySelector(`[data-j="${k}"]`); acc += R.s[k]; row.querySelector('.c1s').textContent = R.s[k]; row.classList.add('on');
      try { sfx('ding'); } catch (e) { }
      k++; setTimeout(step, 650);
    } else { b.querySelector('#c1sum').textContent = acc; b.querySelector('#c1next').hidden = false; }
  };
  setTimeout(step, 700);
  b.querySelector('#c1next').onclick = () => { C1.i++; if (C1.i < C1.list.length) c1Begin(); else c1Final(); };
}
function c1Final() {
  const tot = C1.res.reduce((a, R) => a + R.tot, 0);
  const all = C1_RIVALS.map(n => ({ n, t: Math.round(clamp(960 + (Math.random() - .5) * 380, 450, 1420)) }));
  all.push({ n: 'あなた', t: tot, me: true }); all.sort((a, b) => b.t - a.t || (a.me ? -1 : 1));
  const rank = all.findIndex(x => x.me) + 1;
  const best = c1Best(); const isBest = !best || tot > best.t;
  if (isBest) { try { localStorage.setItem('cookinglife.c1best', JSON.stringify({ t: tot, rank, at: Date.now() })); } catch (e) { } }
  const b = modal(`<div class="c1box"><div class="eyebrow">C-1グランプリ　結果発表</div><h2 class="c1h">${rank}位${rank === 1 ? '　優勝おめでとう！' : ''}</h2>
    <div class="c1sum">合計　<b>${tot}</b> / 1500${isBest ? '　<span class="c1new">自己ベスト！</span>' : `　<small>自己ベスト ${best.t}点</small>`}</div>
    <div class="c1list">${C1.res.map((R, i) => `<div><b>${i + 1}品目</b><span>${esc(RECIPE[R.rid].name)}</span><small>${R.tot}点</small></div>`).join('')}</div>
    <div class="c1rank">${all.map((x, i) => `<div class="${x.me ? 'me' : ''}"><b>${i + 1}位</b><span>${esc(x.n)}</span><small>${x.t}点</small></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="title">タイトルに戻る</button><button class="btn pri" data-x="again">もう一度挑戦する</button></div></div>`, 'wide');
  b.querySelector('[data-x=title]').onclick = () => c1Quit();
  b.querySelector('[data-x=again]').onclick = () => { c1Quit(true); c1Start(); };
}
function c1Quit(silent) {
  if (C1) { S = C1.prevS; if (C1.prevSlot != null && typeof SLOT !== 'undefined') SLOT = C1.prevSlot; }
  C1 = null; closeModal(); document.body.classList.remove('c1on');
  if (!silent) { UI.screen = 'title'; render(); }
}
// セーブしない
const _saveC1 = save; save = function () { if (S && S.c1) return; return _saveC1.apply(this, arguments); };
// キッチンのほかへ行くときは、やめるかを聞く
const _goC1 = go; go = function (sc) {
  if (c1On() && sc !== 'kitchen') { if (!C1.judging) confirmBox('C-1グランプリをやめて、タイトルに戻りますか？（ここまでの点数は残りません）', 'やめる', () => c1Quit()); return; }
  return _goC1.apply(this, arguments);
};
// 上の帯：お金や日付のかわりに「やめる」と大会名
const _renderTopC1 = renderTop; renderTop = function () {
  if (!c1On()) return _renderTopC1.apply(this, arguments);
  const t = $('#top'); t.hidden = false;
  t.innerHTML = `<button class="t-menu" id="menuBtn" aria-label="やめる">やめる</button><div class="t-title"><span>C-1グランプリ</span></div>`;
  $('#menuBtn').onclick = () => go('hub');
};
// キッチンの上：何品目・お題・残り時間・審査へ
const _updateTopC1 = updateTop; updateTop = function () {
  const r0 = _updateTopC1.apply(this, arguments);
  document.body.classList.toggle('c1on', c1On());
  const el = $('#kTop'); if (!c1On() || !el) return r0;
  const rid = C1.list[C1.i]; const left = C1.end ? Math.max(0, C1.end - Date.now()) : 0;
  el.insertAdjacentHTML('afterbegin', `<div class="c1bar"><span class="c1n">${C1.i + 1}品目／${C1.list.length}</span><b>お題「${esc(RECIPE[rid].name)}」</b><span class="c1time ${left < 30000 ? 'hurry' : ''}" id="c1t">${c1Clock(left)}</span><button class="btn sm" data-c1="pick">食材</button><button class="btn sm pri" data-c1="sub">審査へ</button></div>`);
  el.querySelector('[data-c1=pick]').onclick = () => c1Pick();
  el.querySelector('[data-c1=sub]').onclick = () => finishDish();
  return r0;
};
// 完成！：ふつうの完成画面のかわりに審査へ
const _finishDishC1 = finishDish; finishDish = function () {
  if (!c1On()) return _finishDishC1.apply(this, arguments);
  const L = K().plate; if (!L.pieces.length && !(L.pool && L.pool.w > 1)) return toast('お皿に料理をのせてから審査を受けよう');
  confirmBox('この料理で審査を受けますか？', '審査を受ける', () => c1Submit());
};
// 食材を出したら、洗って皮もむいてある
const _takeIngC1 = takeIng; takeIng = function () {
  if (!c1On()) return _takeIngC1.apply(this, arguments);
  const k = K(), before = new Set(STATIONS.flatMap(st => (k[st] && k[st].pieces) || []));
  const r = _takeIngC1.apply(this, arguments);
  for (const st of STATIONS) for (const p of (k[st] && k[st].pieces) || []) if (!before.has(p)) { p.washed = true; if (p.peel != null) p.peel = 1; }
  return r;
};
// タイトル画面のボタン
const _renderTitleC1 = renderTitle; renderTitle = function () {
  const r = _renderTitleC1.apply(this, arguments);
  const d = document.querySelector('#title .t-col'); if (!d) return r;
  const best = c1Best();
  d.insertAdjacentHTML('beforeend', `<button class="t-c1" id="c1go"><b>C-1グランプリ</b><small>お題の料理3品で、審査員5人の点数をきそう${best ? `（自己ベスト ${best.t}点）` : ''}</small></button>`);
  document.getElementById('c1go').onclick = () => c1Start();
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
#title .t-c1{display:flex;flex-direction:column;align-items:center;gap:4px;margin:14px auto 4px;width:min(560px,100%);padding:12px 16px;border-radius:18px;border:2px solid #e9b44c;background:linear-gradient(180deg,#3a1d0a,#22110a);color:#ffe2a3;cursor:pointer;font-family:var(--display)}
#title .t-c1 b{font-size:24px;letter-spacing:.08em}#title .t-c1 small{font-size:12px;color:#e8d3ad;font-family:inherit;font-weight:400}
#title .t-c1:active{transform:scale(.98)}
.c1box{display:flex;flex-direction:column;gap:10px}.c1h{margin:0;color:var(--gold2,#ffd27a)}
.c1list,.c1rank{display:flex;flex-direction:column;gap:4px}.c1list>div,.c1rank>div{display:flex;gap:10px;align-items:center;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.05)}
.c1list span,.c1rank span{flex:1}.c1list small,.c1rank small{color:var(--muted,#bba)}.c1rank .me{background:rgba(233,180,76,.25);outline:1px solid #e9b44c}
.c1rule{margin:0;padding-left:1.2em;line-height:1.7;font-size:13px}
.c1jg{display:grid;grid-template-columns:1fr;gap:4px}.c1j{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.05)}
.c1j b{white-space:nowrap}.c1j small{flex:1;color:var(--muted,#bba);font-size:11px}.c1s{font-size:22px;font-weight:800;min-width:2.2em;text-align:right;color:#888}
.c1j.on .c1s{color:#ffd27a;animation:c1pop .35s}@keyframes c1pop{0%{transform:scale(1.8)}100%{transform:scale(1)}}
.c1sum{font-size:16px}.c1sum b{font-size:28px;color:#ffd27a}.c1new{color:#ff9a6a;font-weight:800}
.c1img{width:100%;max-height:180px;object-fit:cover;border-radius:12px}
body.c1on #kt3{display:none!important}body.c1on .stage>#kTabs,body.c1on .stage>#kAct,body.c1on .stage>#kTop{flex-shrink:0}body.c1on .stage>#cvwrap{min-height:200px}
.c1bar{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:12px;background:#2b2416;border:1px solid #6f5222}
.c1bar b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.c1n{font-size:12px;color:#e8d3ad;white-space:nowrap}
.c1bud{display:flex;gap:10px;align-items:center;font-size:12.5px;padding:6px 10px;border-radius:10px;background:#2b2416;border:1px solid #6f5222}.c1bud b{margin-left:auto;font-size:16px;color:#ffd27a}.c1bud b.neg{color:#ff6a4a}
.c1g{display:flex;gap:3px;width:100%}.c1g button{flex:1;display:flex;flex-direction:column;align-items:center;padding:3px 0;border-radius:8px;border:1px solid #6f5222;background:#1e1810;color:#e8d3ad;font:inherit;cursor:pointer;min-width:0}
.c1g button i{font-style:normal;font-size:11px;color:#ffd27a;font-weight:700}.c1g button small{font-size:9.5px;color:#bba}.c1g button.on{background:#e9b44c;border-color:#ffd27a}.c1g button.on i,.c1g button.on small{color:#2a1a08}
.c1pn{text-align:center}
.c1pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px;max-height:52vh;overflow:auto;padding:2px}
.c1pi{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px 5px;border-radius:12px;border:2px solid #5a4526;background:#2a2116;color:#f3e6cc;font:inherit;font-size:12px;line-height:1.25}
.c1pi img{width:46px;height:46px;object-fit:contain}.c1pi-n{width:46px;height:46px;display:grid;place-items:center;font-size:22px;border-radius:50%;background:#3a2d1c}
.c1pi.on{border-color:#ffd27a;background:#4a3818;box-shadow:0 0 0 2px #ffd27a55}.c1pi.have{opacity:.45}.c1pi small{color:#bba;font-size:10px}
.c1tag{display:inline-block;font-size:10px;padding:1px 6px;border-radius:8px;font-weight:700}.c1tag.need{background:#c0442a;color:#fff}.c1tag.opt{background:#3b6a3a;color:#eaffde}.c1tag.hidden{background:#6a3b8a;color:#f6e6ff}.c1tag.special{background:#c79a2a;color:#2a1a08}
.c1bonus{display:flex;flex-direction:column;gap:3px;padding:6px 10px;border-radius:10px;background:rgba(199,154,42,.18);border:1px solid #c79a2a;font-size:13px}.c1bonus b{color:#ffd27a}
.c1time{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;color:#ffe2a3}.c1time.hurry{color:#ff6a4a}
</style>`);

// ふだんの料理にも、隠し味・特別な食材のボーナス（料理の点に +8点・+12点。できた料理のレシピで必要な食材は数えない。C-1グランプリは審査員ごとに足すので、ここでは足さない）
const _evaluateDishBN = evaluateDish;
evaluateDish = function (pieces, pool, plate) {
  const r = _evaluateDishBN.apply(this, arguments);
  if (!r || c1On() || r.cls === '調理失敗' || r.total == null) return r;
  const b = c1Bonus({ pieces: pieces || [], pool }, r.match);
  if (!b.pts) return r;
  r.total = Math.min(100, Math.round(r.total + b.pts)); r.ingBonus = b;
  (r.notes = r.notes || []).push(...(b.hid.length ? [`隠し味ボーナス：${b.hid.map(id => ING[id].name).join('・')}で味に深みが出ました（+${C1_BONUS.hidden}点）`] : []), ...(b.sp.length ? [`特別な食材ボーナス：${b.sp.map(id => ING[id].name).join('・')}を使ったぜいたくな一皿です（+${C1_BONUS.special}点）`] : []));
  return r;
};
// 「よかった点」に出す
const _noteSayBN = noteSay;
noteSay = function (notes) {
  const bn = (notes || []).filter(n => /^(隠し味|特別な食材)ボーナス：/.test(n));
  const o = _noteSayBN((notes || []).filter(n => !bn.includes(n)));
  o.good.push(...bn); return o;
};
