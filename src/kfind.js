/* =========================================================
   COOKING LIFE — キッチンを見やすく
   ・ガイド：材料を1つずつ縦に並べ、そろっているかを ✓ / ✕ で。横にはみ出さない。開いても高さはおさえる
   ・食材の欄：名前で探す欄（9品以上のとき）。ガイド中は、レシピで使う食材を先頭に
   ========================================================= */
const kfKana = s => (s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).toLowerCase();
function kfGuideIds() {
  if (!S.guide) return new Set();
  try { const gd = guideData(); return new Set(gd.ings.flatMap(i => i.ids || [])); } catch (e) { return new Set(); }
}
const _updateTopKF = updateTop;
updateTop = function () {
  const r = _updateTopKF.apply(this, arguments);
  const g = document.querySelector('#kTop .guide'); if (!g || !S.guide || g.dataset.kf) return r;
  let gd; try { gd = guideData(); } catch (e) { return r; }
  g.dataset.kf = '1'; g.classList.add('kg');
  const ings = gd.ings || [], okN = ings.filter(i => i.ok).length, miss = ings.length - okN;
  const bn = g.querySelector('.bt-n');
  const itemHTML = i => {
    const ids = i.ids || [], names = ids.map(id => (ING[id] || {}).name || id);
    const amt = (i.label.match(/\s(\d[\d.]*g〜?|×\d+)$/) || [])[1] || '';
    const main = names.length > 2 ? `${names[0]} など${names.length}種のどれか` : names.join(' か ');
    return `<div class="kg-i ${i.ok ? 'ok' : 'ng'}"><i>${i.ok ? '✓' : '✕'}</i><span><b>${esc(main)}${i.cut ? `（${esc(i.cut)}）` : ''}</b>${amt ? `<em>${esc(amt)}</em>` : ''}${names.length > 2 ? `<small>${esc(names.join('・'))}</small>` : ''}</span></div>`;
  };
  g.innerHTML = `<div class="kg-h"><b class="kg-n">📖 ${esc(gd.name)}${(gd.n || 1) > 1 ? `（${gd.n}人分）` : ''}</b>`
    + `<span class="kg-st ${miss ? 'ng' : 'ok'}">材料 ${okN}/${ings.length}</span>`
    + `<span class="kg-b">${miss ? '<button class="btn sm" data-g="buy">足りない分を買う</button>' : ''}<button class="btn sm" data-g="tog">${UI.guideOpen ? '閉じる' : '材料・手順'}</button><button class="btn sm" data-g="end" aria-label="ガイドを終える">✕</button></span></div>`
    + (UI.guideOpen ? `<div class="kg-body"><div class="kg-bn"></div><div class="kg-t">材料</div><div class="kg-l">${ings.map(itemHTML).join('')}</div><div class="kg-t">手順</div><ol class="kg-s">${(gd.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : '');
  if (UI.guideOpen && bn) g.querySelector('.kg-bn').appendChild(bn);
  g.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const a = b.dataset.g; if (a === 'tog') UI.guideOpen = !UI.guideOpen; if (a === 'end') S.guide = null; if (a === 'buy') buyMissing(); updateTop(); updateDrawer(); setTimeout(() => { if (typeof sizeCanvas === 'function') sizeCanvas(); }, 0); });
  return r;
};

const _updateDrawerKF = updateDrawer;
updateDrawer = function () {
  const r = _updateDrawerKF.apply(this, arguments);
  const l = document.getElementById('dl'); if (!l || UI.dtab !== 'ing') return r;
  const cards = [...l.querySelectorAll('[data-take]')];
  // ガイド中：レシピで使う食材を先頭に
  const gids = kfGuideIds();
  if (gids.size) {
    const use = cards.filter(b => { const x = S.inv.find(q => String(q.uid) === b.dataset.take); return x && !x.dish && gids.has(x.id); });
    if (use.length) {
      const first = cards[0];
      const h1 = document.createElement('div'); h1.className = 'kf-sec'; h1.textContent = `📖 このレシピで使う（${use.length}）`;
      first.before(h1); use.forEach(b => { b.classList.add('kf-use'); h1.after(b); });
      for (let i = use.length - 1; i > 0; i--) use[i - 1].after(use[i]);
      if (use.length < cards.length) { const h2 = document.createElement('div'); h2.className = 'kf-sec'; h2.textContent = 'ほかの食材'; use[use.length - 1].after(h2); }
    }
  }
  // 名前で探す
  if (cards.length >= 9 || UI.ingQ) {
    const box = document.createElement('div'); box.className = 'kf-q';
    box.innerHTML = `<input type="search" placeholder="🔍 名前で探す（例：トマト・大根）" value="${esc(UI.ingQ || '')}" aria-label="食材を名前で探す"><span class="kf-none" hidden>見つかりません</span>`;
    const anchor = l.querySelector('.ifil') || l.querySelector('.ihint');
    if (anchor) anchor.after(box); else l.prepend(box);
    const inp = box.querySelector('input'), none = box.querySelector('.kf-none');
    const apply = () => {
      const q = kfKana(inp.value.trim()); UI.ingQ = inp.value.trim(); let n = 0;
      cards.forEach(b => { const nm = kfKana((b.querySelector('b') || b).textContent); const hit = !q || nm.includes(q); b.style.display = hit ? '' : 'none'; if (hit) n++; });
      l.querySelectorAll('.kf-sec').forEach(s => s.style.display = q ? 'none' : '');
      none.hidden = !(q && !n);
    };
    inp.oninput = apply; inp.onkeydown = e => e.stopPropagation(); apply();
  }
  return r;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.guide.kg{padding:8px 10px;max-height:none!important;overflow:visible!important}
.kg-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.kg-n{flex:1 1 120px;min-width:0;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kg-st{font-size:11.5px;padding:2px 8px;border-radius:10px;white-space:nowrap}.kg-st.ok{background:#25432a;color:#9fe0a6}.kg-st.ng{background:#4a2a1e;color:#ffb08a}
.kg-b{display:flex;gap:4px;flex:none;margin-left:auto}.kg-b .btn{padding:4px 10px;min-height:30px;font-size:12.5px}
.kg-body{max-height:min(150px,22vh);overflow-y:auto;margin-top:6px;padding-right:2px}
.kg-bn .bt-n{margin-top:0;margin-bottom:4px}
.kg-t{font-size:11.5px;color:#d8bf8f;margin:6px 0 3px;font-weight:700}
.kg-l{display:flex;flex-direction:column;gap:3px}
.kg-i{display:flex;gap:6px;align-items:flex-start;padding:4px 6px;border-radius:8px;background:rgba(255,255,255,.04)}
.kg-i>i{font-style:normal;font-weight:800;width:16px;text-align:center;flex:none}.kg-i.ok>i{color:#8fd896}.kg-i.ng>i{color:#ff9a7a}
.kg-i>span{min-width:0;flex:1;overflow-wrap:anywhere;font-size:13px}.kg-i em{font-style:normal;color:#e8cf9a;margin-left:6px;font-size:12px}
.kg-i small{display:block;color:#b9a27c;font-size:11px;line-height:1.35;margin-top:1px}
.kg-s{margin:0;padding-left:20px;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.kf-q{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin:2px 0 4px}
.kf-q input{flex:1;min-width:0;font-size:15px;padding:8px 12px;border-radius:12px;border:1.5px solid #6f5222;background:#1e150c;color:#f4e6c8}
.kf-none{font-size:12px;color:#d8bf8f;white-space:nowrap}
.kf-sec{grid-column:1/-1;font-size:12px;font-weight:700;color:#e8cf9a;margin:4px 2px 0}
.ingt.kf-use{box-shadow:0 0 0 2px #e0a93a inset}
/* 機材のタブの列はつぶさない（つぶれると、台の下から少しだけのぞいてしまう）。かわりに材料・手順の欄を低くする */
.stage>.nv3-row{flex-shrink:0}
.kg-body{max-height:clamp(64px,calc(100dvh - 570px),150px)}
</style>`);
