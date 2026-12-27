/* =========================================================
   COOKING LIFE — 食材ショップをわかりやすく
   ・上に「買い物のようす」：所持金・カート・入れる場所の空き（買ったあと）と、ひとことの案内
   ・「料理から買う」：作りたい料理を選ぶと、足りない食材をまとめてカートへ（安い店から）
   ・閉まっている店に「あと N品で開店」
   ・カートに入れた食材の行を光らせる
   ========================================================= */
const SH3_LOC = { fridge: '冷蔵庫', freezer: '冷凍庫', room: '常温棚' };
function sh3Offer(I, shop) { const sh = SHOPS[shop]; const q = sh.q[0] + (hashStr(I.id + shop + S.day) % (sh.q[1] - sh.q[0] + 1)); const fresh = Math.round(lerp(sh.fresh[0], sh.fresh[1], (hashStr(I.id + S.day + shop) % 100) / 100)); return { I, shop, q: I.kind === 'season' ? Math.max(2, q - 1) : q, fresh, price: Math.round(I.price * priceMul(I.id, shop)) }; }
// いちばん安い店（今の店で売っていれば今の店）
function sh3Best(id) { const I = ING[id]; if (!I || !I.shops || I.free || !ingAvail(id)) return null; const open = I.shops.filter(s => SHOPS[s] && shopOpen(s)); if (!open.length) return null; if (open.includes(UI.shop)) return sh3Offer(I, UI.shop); return open.map(s => sh3Offer(I, s)).sort((a, b) => a.price - b.price)[0]; }
const sh3G = (I, n) => I.unit === 'g' || I.unit === 'ml' ? n : n * (I.unitW || 1);
function sh3Have(id) { const I = ING[id]; return I ? sh3G(I, invAmt(id)) : 0; }
function sh3Cart() { return Object.values(UI.cart || {}).filter(c => c.n > 0); }
function sh3CartW() { const w = { fridge: 0, freezer: 0, room: 0 }; for (const c of sh3Cart()) { const I = c.o.I; w[I.store || 'room'] += sh3G(I, I.buyQty * c.n); } return w; }
function sh3Free(id) { const I = ING[id]; return I && I.free; }
// 料理ごとの、足りない食材
function sh3Need(r) {
  const miss = [], buy = []; let ng = false;
  for (const n of r.need || []) {
    const ids = n.i.split('|').filter(i => ING[i]); if (!ids.length || ids.some(sh3Free)) continue;
    const g = n.g || 1; if (ids.some(i => sh3Have(i) >= g * .999)) continue;
    const opts = ids.map(i => sh3Best(i)).filter(Boolean).sort((a, b) => a.price - b.price);
    if (!opts.length) { ng = true; miss.push(ING[ids[0]].name); continue; }
    const o = opts[0]; const per = sh3G(o.I, o.I.buyQty); const n2 = Math.max(1, Math.ceil((g - sh3Have(o.I.id)) / per)); buy.push({ o, n: n2 }); miss.push(o.I.name);
  }
  return { miss, buy, ng, cost: buy.reduce((a, b) => a + b.o.price * b.n, 0) };
}
function sh3AddBuy(buy) { UI.cart = UI.cart || {}; for (const b of buy) { const key = b.o.shop + ':' + b.o.I.id; const c = UI.cart[key] = UI.cart[key] || { o: b.o, n: 0 }; c.o = b.o; c.n = Math.max(c.n, b.n); } }
function sh3RecSheet(el) {
  openSheet('sh3rec', '料理から買う', body => {
    const q = (UI.sh3q || '').trim();
    const L = RECIPES.filter(r => !q || r.name.includes(q) || (r.genre || '').includes(q) || (q === 'スイーツ' && SWEET_GENRES.includes(r.genre))).map(r => ({ r, d: sh3Need(r), known: S.discovered[r.id] != null }))
      .filter(x => !x.d.ng).sort((a, b) => (b.known - a.known) || (a.d.buy.length - b.d.buy.length) || (a.d.cost - b.d.cost)).slice(0, 60);
    body.innerHTML = `<p class="muted" style="margin:0 0 8px">作りたい料理を選ぶと、足りない食材をカートに入れます（その料理に最低限いる分。今の店で売っていなければ、いちばん安い店のもの）。</p>
      <input class="iv3-q" id="sh3q" type="search" placeholder="🔍 料理名・ジャンルでさがす" value="${esc(UI.sh3q || '')}" style="margin:0 0 8px"><div class="row" style="margin:0 0 8px;gap:6px">${[['', 'すべて'], ['スイーツ', '🍰 スイーツ'], ['和菓子', '和菓子']].map(([v, t]) => `<button class="btn sm ${q === v ? 'on' : ''}" data-s3g="${v}">${t}</button>`).join('')}</div>
      <div class="sh3-recs">${L.map(x => `<button class="sh3-rec ${x.d.buy.length ? '' : 'ok'}" data-sr="${x.r.id}"><b>${esc(x.r.name)}${x.known ? ' <span class="sh3-k">作ったことあり</span>' : ''}</b><small>${x.d.buy.length ? `足りない：${esc(x.d.miss.join('・'))}` : '材料は全部そろっています'}</small><span class="sh3-p">${x.d.buy.length ? yen(x.d.cost) : '✓'}</span></button>`).join('') || '<div class="muted">あてはまる料理がありません</div>'}</div>`;
    const qi = body.querySelector('#sh3q'); qi.onchange = () => { UI.sh3q = qi.value; sh3RecSheet(el); }; body.querySelectorAll('[data-s3g]').forEach(b => b.onclick = () => { UI.sh3q = b.dataset.s3g; sh3RecSheet(el); });
    body.querySelectorAll('[data-sr]').forEach(b => b.onclick = () => {
      const r = RECIPE[b.dataset.sr]; const d = sh3Need(r);
      if (!d.buy.length) { closeModal(); return confirmBox(`${r.name}の材料は全部そろっています。キッチンで作りますか？`, 'キッチンへ', () => { S.guide = { type: 'builtin', id: r.id }; UI.guideOpen = false; go('kitchen'); }); }
      sh3AddBuy(d.buy); closeModal(); toast(`${r.name}の材料 ${d.buy.length}品をカートに入れた`); UI.sh3last = r.id; renderShop(el);
    });
  }, { icon: '🧾' });
}
function sh3Card() {
  const items = sh3Cart(); const sum = items.reduce((a, c) => a + c.o.price * c.n, 0); const w = sh3CartW();
  const over = Object.keys(SH3_LOC).filter(k => w[k] > 0 && storageUse(k) + w[k] > CAP[k]);
  const sp = Object.keys(SH3_LOC).map(k => { const u = storageUse(k) + w[k], p = Math.min(100, u / CAP[k] * 100); return `<div class="sh3-sp ${u > CAP[k] ? 'b' : p > 85 ? 'w' : ''}"><small>${SH3_LOC[k]}</small><i><em style="width:${p}%"></em></i><b>${(u / 1000).toFixed(1)}/${(CAP[k] / 1000).toFixed(0)}kg</b></div>`; }).join('');
  let t, d, warn = 0;
  if (sum > S.money) { t = `所持金が ${yen(sum - S.money)} 足りません`; d = 'カートから減らすか、安い店（八百屋など）で買いましょう。'; warn = 1; }
  else if (over.length) { t = `${over.map(k => SH3_LOC[k]).join('・')}に入りきりません`; d = '買うと容量オーバーになり、入りきらない分は傷みやすくなります。冷蔵庫を片づけるか、「設備の拡張」で広げましょう。'; warn = 1; }
  else if (items.length) { t = `カートに ${items.length}品・${yen(sum)}`; d = `買ったあとの残り ${yen(S.money - sum)}。いちばん下の「購入する」で買えます。${UI.sh3last && RECIPE[UI.sh3last] ? `（${RECIPE[UI.sh3last].name}の材料）` : ''}`; }
  else { t = '何を買うか決めよう'; d = '「料理から買う」で作りたい料理を選ぶと、足りない食材をまとめてカートに入れます。'; }
  return `<div class="sh3-top"><div class="sh3-tx"><small>買い物のようす</small><h4 class="${warn ? 'warn' : ''}">${esc(t)}</h4><p>${esc(d)}</p></div><div class="sh3-bs"><button class="btn sm pri" data-sh3="rec">🧾 料理から買う</button><button class="btn sm" data-sh3="inv">冷蔵庫を見る</button></div></div><div class="sh3-sps">${sp}</div>`;
}
const _renderShopSH3 = renderShop;
renderShop = function (el) {
  const r = _renderShopSH3.apply(this, arguments);
  const head = el.querySelector('#cat') && el.querySelector('#cat').closest('.row');
  if (head) head.insertAdjacentHTML('afterend', `<div class="sh3" id="sh3">${sh3Card()}</div>`);
  const box = el.querySelector('#sh3');
  if (box) box.querySelectorAll('[data-sh3]').forEach(b => b.onclick = () => b.dataset.sh3 === 'rec' ? sh3RecSheet(el) : go('inv'));
  // 閉まっている店：あと何品で開くか
  el.querySelectorAll('[data-shop]').forEach(b => { const s = SHOPS[b.dataset.shop]; if (shopOpen(b.dataset.shop) || !s.need) return; const n = s.need - S.dishes; b.innerHTML = `${esc(s.name)}<small class="sh3-lock">🔒あと${n}品</small>`; b.title = `料理を${s.need}品作ると開店`; });
  // カートに入れた行を光らせる・カートが変わったら上の案内も更新
  const mark = () => { el.querySelectorAll('[data-inc]').forEach(b => { const it = b.closest('.item'); const c = UI.cart[b.dataset.inc]; it && it.classList.toggle('sh3-in', !!(c && c.n > 0)); }); const bx = el.querySelector('#sh3'); if (bx) { bx.innerHTML = sh3Card(); bx.querySelectorAll('[data-sh3]').forEach(b => b.onclick = () => b.dataset.sh3 === 'rec' ? sh3RecSheet(el) : go('inv')); } };
  el.querySelectorAll('[data-inc],[data-dec]').forEach(b => { const f = b.onclick; b.onclick = e => { f && f.call(b, e); mark(); }; });
  mark();
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.sh3{margin:10px 0 4px;background:linear-gradient(180deg,#3a2a18,#22170c);border:2px solid #e2b765;border-radius:16px;padding:10px 12px;box-shadow:0 0 14px rgba(242,181,82,.2)}
.sh3-top{display:flex;gap:10px;align-items:center}.sh3-tx{flex:1;min-width:0}.sh3-tx small{color:#e2b765;font-weight:800;font-size:11px}
.sh3-tx h4{margin:1px 0 2px;font-size:15px;color:#fff2d6}.sh3-tx h4.warn{color:#ffb09e}.sh3-tx p{margin:0;font-size:12px;color:#d8c4a0;line-height:1.45}
.sh3-bs{display:flex;flex-direction:column;gap:6px;flex:none;max-width:42%}.sh3-bs .btn{white-space:normal;line-height:1.25}
.sh3-sps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}
.sh3-sp{background:rgba(0,0,0,.22);border-radius:10px;padding:4px 6px;display:flex;flex-direction:column;gap:2px}.sh3-sp small{font-size:10.5px;color:#bba27a}.sh3-sp b{font-size:11px;font-family:var(--mono,monospace);color:#d8c4a0}
.sh3-sp i{display:block;height:5px;border-radius:3px;background:#160e09;overflow:hidden}.sh3-sp em{display:block;height:100%;background:#6fbf73}
.sh3-sp.w em{background:#f2b552}.sh3-sp.b em{background:#e5533d}.sh3-sp.b b{color:#ff7a66}
.sh3-lock{display:block;font-size:9.5px;opacity:.85;line-height:1}
.item.sh3-in{border-color:#f2b552!important;box-shadow:0 0 10px rgba(242,181,82,.3)}
.sh3-recs{display:flex;flex-direction:column;gap:6px}
.sh3-rec{display:grid;grid-template-columns:1fr auto;gap:0 8px;text-align:left;background:#2a1c12;border:1.5px solid rgba(226,183,101,.45);border-radius:12px;padding:8px 10px;color:#f6ead6;font-family:inherit;cursor:pointer}
.sh3-rec b{font-size:14px}.sh3-rec small{grid-column:1;font-size:11.5px;color:#d8c4a0;line-height:1.4}.sh3-rec .sh3-p{grid-column:2;grid-row:1/3;align-self:center;font-weight:800;color:#f2b552}
.sh3-rec.ok{border-color:rgba(111,191,115,.6)}.sh3-rec.ok .sh3-p{color:#6fbf73}.sh3-k{font-size:10px;color:#9fd3f2;font-weight:400}
</style>`);
