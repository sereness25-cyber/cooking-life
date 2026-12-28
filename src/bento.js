/* =========================================================
   COOKING LIFE — お弁当・テイクアウト
   ・弁当箱（小2マス・中3マス・大4マス）に、冷蔵庫の作り置き料理と、ご飯・梅干しなどを詰める
     中は最初から。小・大は「調理器具・設備」で買う（値段は仮）
   ・点数：中の料理の点数（6割）＋組み合わせ（主食・主菜・副菜）＋彩り＋量
   ・お弁当棚（6個まで）：お昼（11〜14時）に、通りがかりの人が買っていく。その日のうちに売れなかったものは片付ける
   ・テイクアウトの注文：ときどき「○時までに、お弁当を○つ」。間に合うと2割増しで、評判も少し上がる
   ========================================================= */
const BT_BOX = { s: { name: '小', slots: 2, target: 350 }, m: { name: '中', slots: 3, target: 500 }, l: { name: '大', slots: 4, target: 700 } };
const BT_SHELF = 6;
const BT_LUNCH = [660, 840];          // 11:00〜14:00
const BT_SELLP = .03;                 // お昼の1分ごとに売れる確率
const BT_READY = [['rice', 150, 'ご飯'], ['umeboshi', 1, '梅干し']];   // 料理でなくても詰められるもの（量は在庫の単位）
const BT_CAT = {
  staple: ['米', '麺類', 'パン', '生地・皮'],
  main: ['卵', '牛肉', '豚肉', '鶏肉', 'その他の肉', '魚介類', '肉の加工品', '牛ホルモン', '豚ホルモン', '鶏ホルモン', 'ジビエ・その他の肉', 'マグロ', '鮭', '魚（切り身）', 'ふぐ', 'カニ', 'イカ', 'ホタテ', 'うなぎ', '丸ごと・ブロック', '豆類'],
  side: ['野菜', '香味野菜', 'キノコ', '海藻', '漬物', '果物', 'ハーブ']
};
GEAR.bentoS = { name: '弁当箱（小・2マス）', price: 800, note: 'お弁当：おかず少なめの小さな箱' };
GEAR.bentoL = { name: '弁当箱（大・4マス）', price: 2500, note: 'お弁当：4品入る大きな箱' };

function btState() {
  const B = S.bento = S.bento || {};
  B.shelf = B.shelf || []; B.made = B.made || 0; B.sold = B.sold || 0; if (B.order === undefined) B.order = null;
  return B;
}
const btBoxes = () => ['s', 'm', 'l'].filter(k => k === 'm' || (k === 's' ? S.tools.bentoS : S.tools.bentoL));

/* ---------- 中身の見方 ---------- */
/** 詰められるもの（冷蔵庫の作り置き料理・ご飯など） */
function btCands() {
  const out = [];
  for (const l of S.inv) if (l.dish && l.fresh >= 25) out.push({ k: 'd' + l.uid, kind: 'dish', uid: l.uid, name: l.dish.name, w: l.dish.w, score: l.dish.score != null ? l.dish.score : 50, comp: btDishComp(l.dish) });
  for (const [id, amt, nm] of BT_READY) { const I = ING[id]; if (!I) continue; const have = S.inv.filter(l => l.id === id && !l.dish && l.fresh >= 25).reduce((a, l) => a + l.amt, 0); if (have >= amt * .999) out.push({ k: 'i' + id, kind: 'ing', id, amt, name: nm, w: ccUnitG(I, amt), score: 60, comp: { [id]: ccUnitG(I, amt) } }); }
  return out;
}
function btDishComp(d) { const c = {}; const add = o => { for (const k in o || {}) c[k] = (c[k] || 0) + o[k]; }; add(d.piece && d.piece.comp); add(d.pool && d.pool.comp); return c; }
/** その料理が、主食・主菜・副菜のどれにあたるか（いくつでも） */
function btTypes(comp) {
  let tot = 0; const g = { staple: 0, main: 0, side: 0 };
  for (const k in comp) { const I = ING[k]; if (!I || I.kind === 'season' || k === 'water') continue; tot += comp[k]; for (const t in BT_CAT) if (BT_CAT[t].includes(I.cat)) g[t] += comp[k]; }
  if (tot <= 0) return [];
  const r = []; if (g.staple / tot >= .4) r.push('staple'); if (g.main / tot >= .25) r.push('main'); if (g.side / tot >= .3) r.push('side'); return r;
}
/** 色のなかま（0〜5：色相、6：白っぽい、7：黒っぽい）。いちばん多い食材の色で決める */
function btHue(comp) {
  let best = null, bw = 0; for (const k in comp) { const I = ING[k]; if (!I || I.kind === 'season' || k === 'water') continue; if (comp[k] > bw) { bw = comp[k]; best = I; } }
  const hex = (best && best.col) || '#cccccc'; const n = parseInt(hex.slice(1), 16); const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (l > .85 || (d < .12 && l > .55)) return 6; if (l < .2 || d < .12) return 7;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360;
  return Math.floor(h / 60) % 6;
}
/** 点数（中身 items：{score, w, comp}） */
function btScore(items, box) {
  if (!items.length) return { total: 0, avg: 0, combo: 0, color: 0, amount: 0, types: [], W: 0 };
  const avg = items.reduce((a, x) => a + x.score, 0) / items.length;
  const types = [...new Set(items.flatMap(x => btTypes(x.comp)))];
  const combo = [0, 5, 14, 25][Math.min(3, types.length)];
  const hues = new Set(items.map(x => btHue(x.comp))).size; const color = Math.min(10, Math.max(0, (hues - 1) * 4));
  const W = items.reduce((a, x) => a + x.w, 0); const ratio = W / BT_BOX[box].target;
  const amount = ratio >= .8 && ratio <= 1.25 ? 5 : ratio >= .6 && ratio <= 1.5 ? 2 : 0;
  const total = clamp(Math.round(avg * .6 + combo + color + amount), 0, 100);
  return { total, avg, combo, color, amount, types, W, hues };
}
const btPrice = (score, W) => Math.max(400, Math.round((200 + score * 8 + W * .6) / 50) * 50);
const BT_TNAME = { staple: '主食', main: '主菜', side: '副菜' };

/* ---------- 詰める・売る ---------- */
function btPack(box, items, name) {
  const B = btState(); if (B.shelf.length >= BT_SHELF) return toast(`お弁当棚がいっぱいです（${BT_SHELF}個まで）`), false;
  if (items.length < 2) return toast('2品以上詰めよう'), false;
  const sc = btScore(items, box);
  for (const x of items) { if (x.kind === 'dish') S.inv = S.inv.filter(l => l.uid !== x.uid); else invTake(x.id, x.amt); }
  const it = { uid: nid(), name: name || `${BT_BOX[box].name}弁当`, box, score: sc.total, price: btPrice(sc.total, sc.W), W: Math.round(sc.W), day: S.day, items: items.map(x => x.name), hues: items.map(x => btHue(x.comp)), types: sc.types };
  B.shelf.push(it); B.made++; save();
  toast(`「${it.name}」をお弁当棚に並べた（${sc.total}点・${yen(it.price)}）`);
  if (typeof diaryNote === 'function') diaryNote('bento', `はじめてのお弁当「${it.name}」（${sc.total}点）`);
  return it;
}
function btSellOne(who) {
  const B = btState(); if (!B.shelf.length) return 0; const it = B.shelf.shift();
  S.money += it.price; if (S.rest) { S.rest.daySales = (S.rest.daySales || 0) + it.price; S.rest.totalSales = (S.rest.totalSales || 0) + it.price; } B.sold++;
  toast(`🍱 ${who || '通りがかりの人'}が「${it.name}」を買っていった（+${yen(it.price)}）`); return it.price;
}
/** テイクアウトの注文（1日1回まで。決まった日にだけ来る） */
/** 配達先：会社（いつでも）・学校（平日・量が多め）・お花見（春・彩り）・運動会（秋・主食入り）。好みに合うお弁当はさらに2割増し */
const BT_KIND = {
  office: { name: '会社', want: '', who: null },
  school: { name: '学校', want: '量が多め（目安の重さ以上）', who: '近くの小学校' },
  hanami: { name: 'お花見', want: '彩りよく（3色以上）', who: '町内会' },
  undokai: { name: '運動会', want: '主食入り', who: '子ども会' }
};
const btFits = (kind, x) => kind === 'school' ? x.W >= BT_BOX[x.box].target : kind === 'hanami' ? new Set(x.hues).size >= 3 : kind === 'undokai' ? (x.types || []).includes('staple') : false;
function btMakeOrder(day) {
  const h = hashStr('bento' + day); if (h % 100 >= 45) return null;
  const n = 1 + (h >>> 7) % (S.rest && S.rest.rep >= 3.5 ? 3 : 2); const due = [720, 750, 780][(h >>> 11) % 3];
  const wd = (day - 1) % 7, se = SEASONS[Math.floor((day - 1) / 30) % 4];
  const kinds = ['office']; if (wd < 5) kinds.push('school'); if (se === '春') kinds.push('hanami'); if (se === '秋') kinds.push('undokai');
  const kind = kinds[(h >>> 15) % kinds.length];
  const names = (typeof CHARS !== 'undefined' ? CHARS : []).map(c => c.name); const who = BT_KIND[kind].who || (names.length ? names[(h >>> 3) % names.length] : 'お客さん');
  return { day, n: kind === 'office' ? n : n + 1, due, who, kind };
}
/** 渡すお弁当（好みに合うものから）と、もらえるお金 */
function btDeliverPlan(B, o) {
  const k = o.kind || 'office'; const idx = B.shelf.map((x, i) => i).sort((a, b) => (btFits(k, B.shelf[b]) - btFits(k, B.shelf[a])) || a - b).slice(0, o.n);
  const give = idx.map(i => B.shelf[i]); const pay = Math.round(give.reduce((a, x) => a + x.price * (1.2 + (btFits(k, x) ? .2 : 0)), 0) / 10) * 10;
  return { idx, give, pay, fit: give.filter(x => btFits(k, x)).length };
}
function btDeliver() {
  const B = btState(), o = B.order; if (!o) return;
  if (B.shelf.length < o.n) return toast(`お弁当が足りません（あと${o.n - B.shelf.length}個）`);
  const P = btDeliverPlan(B, o); B.shelf = B.shelf.filter((x, i) => !P.idx.includes(i));
  S.money += P.pay; if (S.rest) { S.rest.daySales = (S.rest.daySales || 0) + P.pay; S.rest.rep = Math.min(5, (S.rest.rep || 0) + .03 + (P.fit === o.n && o.kind !== 'office' ? .02 : 0)); } B.sold += o.n; B.order = null; B.done = (B.done || 0) + 1;
  toast(`🍱 ${o.who}にお弁当を${o.n}つ渡した（+${yen(P.pay)}${P.fit ? `・好みに合ったもの${P.fit}つ` : ''}・評判が少し上がった）`); save();
}
const btClock = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
/** 日が変わったら：売れ残りを片付けて、その日の注文を決める */
function btNewDay(quiet) {
  const B = btState(); B.orderDay = S.day;
  const old = B.shelf.filter(x => x.day < S.day); if (old.length) { B.shelf = B.shelf.filter(x => x.day >= S.day); if (!quiet) toast(`売れ残ったお弁当 ${old.length}個を片付けた`); }
  B.order = btMakeOrder(S.day);
  if (B.order && !quiet) setTimeout(() => toast(`📞 テイクアウトの注文：${B.order.who}「お弁当を${B.order.n}つ、${btClock(B.order.due)}までに」${B.order.kind && BT_KIND[B.order.kind].want ? `（${BT_KIND[B.order.kind].want}）` : ''}`, 5000), 800);
}
/** 時間が進んだら：お昼に売れる／注文の時間切れ */
function btTime(prevMin) {
  const B = btState();
  if (B.order && B.order.day === S.day && S.min > B.order.due) { toast(`${B.order.who}の注文（お弁当${B.order.n}つ）に間に合わなかった`); B.order = null; }
  const a = Math.max(prevMin, BT_LUNCH[0]), b = Math.min(S.min, BT_LUNCH[1]);
  for (let m = a; m < b && B.shelf.length; m++) { if (B.order && B.shelf.length <= B.order.n) break; if (Math.random() < BT_SELLP) btSellOne(); }
}
let btLast = null;
setInterval(() => {
  try {
    if (!S || UI.screen === 'title') { btLast = null; return; }
    const B = btState();
    if (B.orderDay !== S.day) { btNewDay(B.orderDay == null || !btLast); btLast = [S.min, S.day]; return; }
    if (!btLast || btLast[1] !== S.day) { btLast = [S.min, S.day]; return; }
    if (btLast[0] !== S.min) { const pm = btLast[0]; btLast = [S.min, S.day]; if (S.min > pm) btTime(pm); }
  } catch (e) { }
}, 500);

/* ---------- 作り置きに点数を残す（お弁当の点数に使う） ---------- */
const _keepDishBT = keepDish;
keepDish = function (name) { const ev = UI.lastEval; const n0 = S.inv.length; const r = _keepDishBT.apply(this, arguments); btStamp(n0, ev); return r; };
if (typeof batchKeepOne === 'function') { const _bk = batchKeepOne; batchKeepOne = function () { const ev = UI.lastEval; const n0 = S.inv.length; const r = _bk.apply(this, arguments); btStamp(n0, ev); return r; }; }
function btStamp(n0, ev) { if (!ev) return; for (const l of S.inv.slice(n0)) if (l.dish) { l.dish.score = ev.total; l.dish.match = ev.match || null; } }

/* ---------- 画面（下から出る欄） ---------- */
function bentoSheet() {
  UI.bt = UI.bt || { box: 'm', pick: [] };
  openSheet('bento', 'お弁当・テイクアウト', body => {
    const B = btState(), U = UI.bt; if (!btBoxes().includes(U.box)) U.box = 'm';
    const cands = btCands(); U.pick = U.pick.filter(k => cands.some(c => c.k === k)).slice(0, BT_BOX[U.box].slots);
    const items = U.pick.map(k => cands.find(c => c.k === k)); const sc = btScore(items, U.box);
    const o = B.order;
    body.innerHTML = `${o ? `<div class="bt-ord"><b>📞 ${esc(o.who)}の注文${o.kind && o.kind !== 'office' ? `（${BT_KIND[o.kind].name}）` : ''}</b><span>お弁当を${o.n}つ・${btClock(o.due)}まで（2割増し）${o.kind && BT_KIND[o.kind].want ? `<br>好み：${BT_KIND[o.kind].want}…合うものはさらに2割増し` : ''}</span><button class="btn sm pri" data-bto ${B.shelf.length < o.n ? 'disabled' : ''}>渡す（棚 ${B.shelf.length}/${o.n}）</button></div>` : ''}
      <h4 class="bt-h4">弁当箱</h4><div class="row bt-boxes">${['s', 'm', 'l'].map(k => btBoxes().includes(k) ? `<button class="btn sm ${U.box === k ? 'on' : ''}" data-btb="${k}">${BT_BOX[k].name}（${BT_BOX[k].slots}マス）</button>` : `<button class="btn sm" disabled title="調理器具・設備で買えます">${BT_BOX[k].name}：未所有</button>`).join('')}</div>
      <div class="bt-boxv bt-n${BT_BOX[U.box].slots}">${Array.from({ length: BT_BOX[U.box].slots }, (_, i) => { const x = items[i]; return `<div class="bt-slot ${x ? 'on' : ''}" data-bts="${i}">${x ? `<b>${esc(x.name)}</b><small>${Math.round(x.w)}g・${x.score}点${btTypes(x.comp).length ? '・' + btTypes(x.comp).map(t => BT_TNAME[t]).join('/') : ''}</small><i class="bt-c" style="background:${btHueCol(btHue(x.comp))}"></i>` : '<span>＋ 詰める</span>'}</div>`; }).join('')}</div>
      ${items.length ? `<div class="bt-sc"><b class="num">${sc.total}点</b><span>料理 ${Math.round(sc.avg)}点・組み合わせ ${sc.types.length ? sc.types.map(t => BT_TNAME[t]).join('・') : 'なし'}（+${sc.combo}）・彩り ${sc.hues}色（+${sc.color}）・量 ${Math.round(sc.W)}g／目安${BT_BOX[U.box].target}g（+${sc.amount}）</span><span>売値 ${yen(btPrice(sc.total, sc.W))}</span></div>` : ''}
      <div class="row"><input type="text" id="btName" maxlength="16" placeholder="${BT_BOX[U.box].name}弁当（名前は自由）" value="${esc(U.name || '')}"><button class="btn pri" data-btpack ${items.length < 2 ? 'disabled' : ''}>お弁当棚に並べる</button></div>
      <h4 class="bt-h4">詰められるもの</h4>${cands.length ? `<div class="list bt-cl">${cands.map(c => { const on = U.pick.includes(c.k); return `<button class="item bt-ci ${on ? 'on' : ''}" data-btc="${c.k}"><div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${Math.round(c.w)}g・${c.score}点${btTypes(c.comp).length ? '・' + btTypes(c.comp).map(t => BT_TNAME[t]).join('/') : ''}</div></div><span class="pill ${on ? 'ok' : ''}">${on ? '入れた' : '入れる'}</span></button>`; }).join('')}</div>` : '<p class="muted">冷蔵庫に作り置きの料理がありません。料理を完成させて「冷蔵庫で保存」するか、「○人分に分ける」で冷蔵庫に入れよう。ご飯・梅干しも詰められます。</p>'}
      <h4 class="bt-h4">お弁当棚（${B.shelf.length}/${BT_SHELF}）</h4><p class="muted bt-note">お昼（11〜14時）に通りがかりの人が買っていきます。売れ残りは次の日に片付けます。</p>
      ${B.shelf.length ? `<div class="bt-shelf">${B.shelf.map(x => `<div class="bt-sh"><div class="bt-mini">${x.hues.map(h => `<i style="background:${btHueCol(h)}"></i>`).join('')}</div><b>${esc(x.name)}</b><small>${x.score}点・${yen(x.price)}</small>${o && o.kind && o.kind !== 'office' && btFits(o.kind, x) ? `<small class="bt-fit">${BT_KIND[o.kind].name}向き</small>` : ''}</div>`).join('')}</div>` : '<p class="muted">まだありません</p>'}`;
    body.querySelectorAll('[data-btb]').forEach(b => b.onclick = () => { U.box = b.dataset.btb; bentoSheet(); });
    body.querySelectorAll('[data-btc]').forEach(b => b.onclick = () => { const k = b.dataset.btc; if (U.pick.includes(k)) U.pick = U.pick.filter(x => x !== k); else if (U.pick.length < BT_BOX[U.box].slots) U.pick.push(k); else return toast('弁当箱がいっぱいです'); bentoSheet(); });
    body.querySelectorAll('[data-bts]').forEach(b => b.onclick = () => { const i = +b.dataset.bts; if (U.pick[i]) { U.pick.splice(i, 1); bentoSheet(); } else { const l = body.querySelector('.bt-cl'); if (l) l.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    const nm = body.querySelector('#btName'); nm.oninput = () => U.name = nm.value;
    const pk = body.querySelector('[data-btpack]'); if (pk) pk.onclick = () => { if (btPack(U.box, items, (U.name || '').trim())) { U.pick = []; U.name = ''; bentoSheet(); } };
    const ob = body.querySelector('[data-bto]'); if (ob) ob.onclick = () => { btDeliver(); bentoSheet(); };
  }, { icon: '🍱', sub: '作り置きの料理を詰めて、お昼に売る' });
}
const btHueCol = h => ['#e0533d', '#e8b53a', '#8fc043', '#3fae8c', '#4a7fd0', '#b55bc4', '#f3eee2', '#4a3a2c'][h] || '#999';

// 入口：キッチン（カフェの横）・ホーム
const _updateTabsBT = updateTabs;
updateTabs = function () {
  const r = _updateTabsBT.apply(this, arguments);
  const row = document.querySelector('.nv3-row'); if (row && !row.querySelector('.bt-go')) { const b = document.createElement('button'); b.className = 'nv3-cafe bt-go'; b.title = 'お弁当'; b.innerHTML = '🍱<small>お弁当</small>'; b.onclick = bentoSheet; row.insertBefore(b, row.children[1] || null); }
  return r;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.bt-h4{margin:12px 0 6px;color:#ffd98a;font-size:14px}.bt-note{margin:0 0 6px;font-size:12px}
.bt-ord{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;border:2px solid #f2b552;border-radius:12px;padding:8px 10px;background:#3a2612;margin-bottom:4px}.bt-ord b{color:#ffd98a;flex-basis:100%}.bt-ord span{flex:1 1 100%;font-size:12.5px;color:#f0dcc0}
.bt-boxes{gap:6px;flex-wrap:wrap}
.bt-boxv{display:grid;gap:6px;margin:8px 0;padding:8px;border-radius:14px;background:linear-gradient(180deg,#4a2f1a,#2a190d);border:3px solid #7a4b25;box-shadow:inset 0 0 12px rgba(0,0,0,.5)}
.bt-n2{grid-template-columns:1fr 1fr}.bt-n3{grid-template-columns:1.3fr 1fr;grid-template-rows:1fr 1fr}.bt-n3 .bt-slot:first-child{grid-row:1/3}.bt-n4{grid-template-columns:1fr 1fr}
.bt-slot{position:relative;min-height:64px;border-radius:9px;background:#1d140c;border:1.5px dashed #8a6a3c;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6px;cursor:pointer}
.bt-slot.on{border-style:solid;border-color:#e2b765;background:#2c1d10}.bt-slot span{color:#b9a27c;font-size:12.5px}.bt-slot b{font-size:13px;color:#fff1d6}.bt-slot small{font-size:10.5px;color:#d8bf8f}
.bt-c{position:absolute;top:6px;right:6px;width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.4)}
.bt-sc{display:flex;flex-direction:column;gap:2px;margin:2px 0 8px}.bt-sc b{font-size:22px;color:#ffd98a}.bt-sc span{font-size:12px;color:#e8d3ad;line-height:1.5}
#btName{flex:1;min-width:0}
.bt-ci{width:100%;text-align:left;cursor:pointer}.bt-ci.on{border-color:#e2b765}
.bt-shelf{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.bt-sh{border:1px solid #6f5222;border-radius:10px;padding:6px;background:#22170c;display:flex;flex-direction:column;gap:2px;font-size:12px}.bt-sh b{color:#fff1d6;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bt-sh small{color:#d8bf8f}
.bt-fit{color:#9fe0a0!important}.bt-mini{display:flex;gap:2px;height:16px;border-radius:4px;overflow:hidden;background:#4a2f1a;padding:2px}.bt-mini i{flex:1;border-radius:2px}
</style>`);
