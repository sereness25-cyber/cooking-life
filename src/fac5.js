/* =========================================================
   COOKING LIFE — 「調理器具・設備」をユーザーの絵どおりの見た目に
   ・上は棚と看板の絵（調理器具・設備）、タブに包丁とお店の絵
   ・設備の拡張：レベルアップの帯の絵、冷蔵庫・作業台・コックさん、低温調理器・ブラストチラー…の絵
   ・値段のボタンにコインの絵
   絵は src/facil_assets.js（FA_IMG）
   ========================================================= */
const FA_IC = { dishwasher: 'dishwasher', proofer: 'proofer', smoker: 'smoker', storage: 'fridge', counter: 'table', flow: 'chef', sousvide: 'sousvide', chiller: 'chiller', icemaker: 'icemaker', pizzaoven: 'pizzaoven', ricecooker: 'ricecooker', vacuum: 'vacuum' };
function fa5Dress(el) {
  // 見出し：看板の絵
  const h2 = el.querySelector(':scope > h2'), eb = el.querySelector(':scope > .eyebrow');
  if (h2 && FA_IMG.banner && !el.querySelector('.fa5-banner')) { h2.insertAdjacentHTML('beforebegin', `<div class="fa5-banner"><img src="${FA_IMG.banner}" alt="調理器具・設備"></div>`); h2.classList.add('fa5-hide'); if (eb) eb.classList.add('fa5-hide'); }
  // タブ：包丁とお店の絵
  el.querySelectorAll('.t2-tabs [data-t2]').forEach(b => { if (b.querySelector('img')) return; const k = b.dataset.t2 === 'tools' ? 'knife' : 'shop'; const t = b.dataset.t2 === 'tools' ? '調理器具' : '設備の拡張'; const sm = b.querySelector('small'); b.innerHTML = `<img src="${FA_IMG[k]}" alt=""><span><b>${t}</b>${sm ? sm.outerHTML : ''}</span>`; });
  const body = el.querySelector('#t2Body'); if (!body) return;
  body.querySelectorAll('.fcl-card .pill.ok').forEach(p => { if (!p.dataset.fa) { p.dataset.fa = 1; p.classList.add('fa5-done'); p.innerHTML = '✓ ' + p.textContent; } });
  // 設備の拡張
  body.querySelectorAll('.fcl-card').forEach(c => {
    const btn = c.querySelector('[data-fu],[data-fb]'); const id = btn ? (btn.dataset.fu || btn.dataset.fb) : null;
    const key = id ? FA_IC[id] : null; const ic = c.querySelector('.fc-ic');
    if (!id) { const h = c.querySelector('h3'); const name = h ? h.textContent.replace(/\s*Lv.*$/, '').trim() : ''; const f = Object.entries(Object.assign({}, FACIL, FACIL_BUY)).find(([, v]) => v.name === name); if (f && ic && FA_IC[f[0]]) ic.innerHTML = `<img src="${FA_IMG[FA_IC[f[0]]]}" alt="">`, ic.classList.add('img'); }
    else if (key && ic) { ic.innerHTML = `<img src="${FA_IMG[key]}" alt="">`; ic.classList.add('img'); }
    if (btn && !btn.querySelector('img')) btn.innerHTML = `<img src="${FA_IMG.coin}" alt="">${btn.textContent}`;
    const nx = c.querySelector('.fc-next'); if (nx && !nx.dataset.fa) { nx.dataset.fa = 1; nx.innerHTML = `<span class="fa5-arrow">➜</span>${nx.innerHTML}`; }
  });
  // 調理器具タブ：同じカード・コインのボタン・緑の「使用中／所有」
  body.querySelectorAll('.item').forEach(it => it.classList.add('fa5-item'));
  body.querySelectorAll('[data-bp],[data-bk],[data-bg]').forEach(b => { if (b.querySelector('img')) return; b.classList.add('fa5-buy'); b.innerHTML = `<img src="${FA_IMG.coin}" alt="">${b.textContent.replace('で購入', '')}`; });
  body.querySelectorAll('.item .pill.ok').forEach(p => { if (!p.dataset.fa) { p.dataset.fa = 1; p.classList.add('fa5-done'); p.innerHTML = '✓ ' + p.textContent; } });
  body.querySelectorAll('[data-use].on,[data-uk].on').forEach(b => b.classList.add('fa5-using'));
  body.querySelectorAll('.section > h3').forEach(h => {
    if (h.textContent.trim() === 'レベルアップ' && FA_IMG.ribbon) h.outerHTML = `<div class="fa5-ribbon"><img src="${FA_IMG.ribbon}" alt="レベルアップ"></div>`;
    else h.outerHTML = `<div class="fa5-plaque"><span>${h.textContent.trim()}</span></div>`;
  });
}
const _t2RenderFA5 = t2Render;
t2Render = function (el) { const r = _t2RenderFA5.apply(this, arguments); fa5Dress(el); return r; };
// 設備の拡張の中だけを描きなおしたとき（買ったあと）も着せかえる
const _renderLayoutFA5 = renderLayout;
renderLayout = function (el) { const r = _renderLayoutFA5.apply(this, arguments); if (el && el.id === 't2Body') fa5Dress(el.parentElement); return r; };
document.head.insertAdjacentHTML('beforeend', `<style>
.fa5-hide{display:none!important}
#t2Body .fa5-done{flex:none;background:rgba(60,110,40,.18)!important;border:1.5px solid #6fcf4a!important;color:#9be06a!important;font-weight:800;padding:5px 10px!important;border-radius:999px!important;font-size:13px!important}
.fa5-banner{margin:-6px -16px 8px;line-height:0}.fa5-banner img{width:100%;display:block}
.t2-tabs button{flex-direction:row!important;gap:8px!important;justify-content:center;padding:8px 8px!important;min-height:62px}
.t2-tabs button img{width:46px;height:46px;object-fit:contain;flex:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
.t2-tabs button small{font-size:10px!important;line-height:1.3}.t2-tabs button span{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}.t2-tabs button b{font-size:16px}
.fa5-ribbon{display:flex;justify-content:center;margin:12px 0 8px;position:relative}.fa5-ribbon img{width:min(100%,330px);display:block;-webkit-mask-image:radial-gradient(ellipse 52% 60% at 50% 50%,#000 78%,transparent 100%);mask-image:radial-gradient(ellipse 52% 60% at 50% 50%,#000 78%,transparent 100%)}
.fa5-ribbon::before,.fa5-ribbon::after{content:'';position:absolute;top:50%;width:14%;height:1.5px;background:linear-gradient(90deg,transparent,#c99a4a)}.fa5-ribbon::before{left:0}.fa5-ribbon::after{right:0;transform:scaleX(-1)}
.fa5-plaque{display:flex;justify-content:center;margin:16px 0 8px}.fa5-plaque span{padding:6px 34px;border-radius:10px;border:2px solid #c99a4a;background:linear-gradient(180deg,#5a3518,#3a2210);color:#fbe3b0;font-weight:900;font-size:18px;letter-spacing:.08em;box-shadow:0 0 0 3px rgba(0,0,0,.25),0 3px 8px rgba(0,0,0,.4)}
#t2Body .fcl-card{background:linear-gradient(180deg,#3a2414,#2a190d)!important;border:2px solid #c99a4a!important;border-radius:16px!important;padding:12px 10px!important;gap:9px!important;box-shadow:inset 0 0 0 1px rgba(255,220,150,.08),0 3px 8px rgba(0,0,0,.35)}
#t2Body .fc-ic.img{width:64px;height:64px;background:none;border-radius:12px;overflow:hidden}#t2Body .fc-ic.img img{width:100%;height:100%;object-fit:contain}
#t2Body .fcl-card h3{font-size:16px;color:#fff2d6;word-break:keep-all;overflow-wrap:anywhere}#t2Body .fcl-card h3 .pill{background:none;border:1.5px solid #c99a4a;color:#f3d79a}
#t2Body .fcl-card .s{font-size:13px;color:#e3d1b0;line-height:1.45}#t2Body .fc-next{color:#9be06a!important}.fa5-arrow{color:#7fd04a;margin-right:4px}
#t2Body .fc-lv i{width:28px;height:7px}#t2Body .fc-lv i.on{background:linear-gradient(#ffd27a,#f0a83a)}
#t2Body [data-fu],#t2Body [data-fb]{display:inline-flex;align-items:center;gap:5px;padding:7px 10px!important;border-radius:999px!important;font-size:13px!important;white-space:nowrap;font-weight:900;background:linear-gradient(#ffd98a,#eba640)!important;color:#3a220c!important;border:1.5px solid #ffe7b0!important;box-shadow:0 0 10px rgba(242,181,82,.35)}
#t2Body [data-fu] img,#t2Body [data-fb] img{width:16px;height:16px;object-fit:contain}
#t2Body .fa5-item{background:linear-gradient(180deg,#3a2414,#2a190d)!important;border:2px solid #c99a4a!important;border-radius:16px!important;padding:12px!important;box-shadow:inset 0 0 0 1px rgba(255,220,150,.08),0 3px 8px rgba(0,0,0,.35);gap:8px}
#t2Body .fa5-item .t{font-size:16px;color:#fff2d6;font-weight:800}#t2Body .fa5-item .s{font-size:13px;color:#e3d1b0;line-height:1.45}
#t2Body .fa5-buy{display:inline-flex;align-items:center;gap:5px;padding:7px 10px!important;border-radius:999px!important;font-size:13px!important;font-weight:900;white-space:nowrap;background:linear-gradient(#ffd98a,#eba640)!important;color:#3a220c!important;border:1.5px solid #ffe7b0!important;box-shadow:0 0 10px rgba(242,181,82,.35)}
#t2Body .fa5-buy img{width:16px;height:16px;object-fit:contain}
#t2Body .fa5-using{background:rgba(60,110,40,.18)!important;border:1.5px solid #6fcf4a!important;color:#9be06a!important;font-weight:800;border-radius:999px!important}
</style>`);
const _renderToolsFA5 = renderTools;
renderTools = function (el) { const r = _renderToolsFA5.apply(this, arguments); if (el && el.id === 't2Body') fa5Dress(el.parentElement); return r; };
