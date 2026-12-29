/* =========================================================
   COOKING LIFE — まかない と 空腹度
   ・空腹度（自分）0〜100。時間がたつと増える（1時間で +6・寝ている間は +30 まで）。数値は仮
     70 を超えると料理の点数が下がる（最大 −5）・90 を超えると手元がぶれて切ったものの大きさがそろいにくい
   ・まかない：冷蔵庫の料理を自分やスタッフが食べる
     自分：空腹度が下がる（おいしいほど多く）／スタッフ：疲れが減ってやる気が上がる（1日1回・好物ならもっと）
   ・好み：スタッフごとに好きなジャンル。誰が何を食べたかを記録
   ・むだを減らす：鮮度 50 未満の料理をまかないにすると「むだを減らした」（味覚の経験値 +3・回数を記録）
   ========================================================= */
const MK_RATE = 6, MK_SLEEP = 30, MK_EAT_MIN = 20;
function mkState() { const M = S.makanai = S.makanai || {}; if (M.hunger == null) M.hunger = 20; M.log = M.log || []; M.saved = M.saved || 0; M.staffDay = M.staffDay || {}; return M; }
const mkNow = () => S.day * 1440 + S.min;
function mkTick() {
  if (typeof S === 'undefined' || !S || S.day == null) return; const M = mkState(), now = mkNow();
  if (M.t == null || now < M.t) { M.t = now; return; }
  const d = now - M.t; if (d < 1) return; M.t = now;
  const add = d > 8 * 60 ? MK_SLEEP : d / 60 * MK_RATE; const b = M.hunger; M.hunger = clamp(M.hunger + add, 0, 100);
  if (b < 70 && M.hunger >= 70) toast('おなかがすいてきました。ホームの「まかない」で何か食べましょう', 3800);
  else if (b < 90 && M.hunger >= 90) toast('とてもおなかがすいています！ 手元がふるえて、料理の点数も下がっています', 4200);
}
setInterval(mkTick, 1000);
const mkWord = h => h >= 90 ? '空腹' : h >= 70 ? 'おなかがすいた' : h >= 40 ? 'ちょっと小腹がすいた' : '満腹';
const mkGenres = () => { const c = {}; for (const r of RECIPES) if (r.genre) c[r.genre] = (c[r.genre] || 0) + 1; return Object.keys(c).filter(g => c[g] >= 10 && !/製/.test(g)); };   // 好物にするのは、料理が10品以上あるジャンル（製パン・製菓は除く）
function mkLike(s) { if (!s.like) { const g = mkGenres(); let h = 0; for (const c of String(s.id) + (s.name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; s.like = g[h % g.length] || '和食'; } return s.like; }
const mkGenre = l => (l.dish && l.dish.match && RECIPE[l.dish.match] && RECIPE[l.dish.match].genre) || null;
const mkScore = l => l.dish && l.dish.score != null ? l.dish.score : 50;
// 効果：料理の点数
const _evaluateDishMK = evaluateDish;
evaluateDish = function () {
  const r = _evaluateDishMK.apply(this, arguments); const h = mkState().hunger;
  if (r && h > 70 && r.cls !== '調理失敗') { const p = Math.round((h - 70) / 30 * 5); if (p > 0) { r.total = Math.max(0, r.total - p); r.mkPen = p; (r.notes = r.notes || []).push(`おなかがすいて集中できなかった（−${p}点）`); } }
  return r;
};
// 効果：空腹（90以上）だと切ったものがそろわない
const _ezCutToMK = ezCutTo;
ezCutTo = function () { const B = K().board, b0 = new Set(B.pieces); const r = _ezCutToMK.apply(this, arguments); if (mkState().hunger >= 90) for (const q of B.pieces) if (!b0.has(q) || q === arguments[0]) q.var = clamp((q.var || 0) + .12, 0, 1); return r; };
function mkLog(who, l, fav, waste) { const M = mkState(); M.log.unshift({ day: S.day, who, dish: l.dish.name, fav: !!fav, waste: !!waste }); M.log.length = Math.min(M.log.length, 30); }
function mkUse(l) { S.inv = S.inv.filter(x => x !== l); const waste = (l.fresh != null ? l.fresh : 100) < 50; if (waste) { mkState().saved++; addXP('taste', 3); } S.min += MK_EAT_MIN; return waste; }
function mkEatSelf(l) {
  const M = mkState(); const sc = mkScore(l), b = M.hunger; const down = Math.round(35 + sc * .4); const waste = mkUse(l);
  M.hunger = clamp(M.hunger - down, 0, 100); mkLog('自分', l, false, waste); M.t = mkNow();
  toast(`${l.dish.name}を食べました。おなかが満たされた！（空腹度 ${Math.round(b)} → ${Math.round(M.hunger)}）${waste ? '　むだを減らした！' : ''}`, 3800);
}
function mkFeed(l, s) {
  const M = mkState(); const sc = mkScore(l), fav = mkGenre(l) === mkLike(s); const waste = mkUse(l);
  const f0 = s.fatigue, m0 = s.motiv;
  s.fatigue = clamp(s.fatigue - (8 + sc * .08), 0, 100); s.motiv = clamp(s.motiv + 3 + sc * .05 + (fav ? 5 : 0), 0, 100); if (fav) s.rel = clamp((s.rel || 0) + 2, 0, 100);
  M.staffDay[s.id] = S.day; mkLog(s.name, l, fav, waste);
  toast(`${s.name}に${l.dish.name}をふるまいました${fav ? '。好きな料理で大よろこび！' : ''}　疲れ ${Math.round(f0)}→${Math.round(s.fatigue)}・やる気 ${Math.round(m0)}→${Math.round(s.motiv)}${waste ? '　むだを減らした！' : ''}`, 4200);
}
function mkSheet() {
  mkTick();
  openSheet('makanai', 'まかない', body => {
    const M = mkState(), h = M.hunger; const dishes = S.inv.filter(l => l.dish).sort((a, b) => (a.fresh ?? 100) - (b.fresh ?? 100));
    const staff = (S.staff || []).filter(s => !s.quit);
    body.innerHTML = `<div class="mk-h"><div><b>空腹度 ${Math.round(h)}</b><small>${mkWord(h)}</small></div><div class="mk-bar"><i style="width:${h}%;background:${h >= 90 ? '#e0603a' : h >= 70 ? '#e0a93a' : '#7cbf6a'}"></i></div>
      <p>${h >= 90 ? 'とてもおなかがすいています！ 手元がふるえて、料理の点数も下がっています。すぐに何か食べましょう' : h >= 70 ? 'おなかがすいてきました。このままだと料理の点数が少し下がります。何か食べましょう' : h >= 40 ? '時間がたつと、だんだんおなかがすいてきます。すきすぎると料理に集中できなくなるので、早めに食べましょう' : 'しばらくは大丈夫です。時間がたつと、だんだんおなかがすいてきます'}</p></div>
    <details class="mk-help"${M.log.length ? '' : ' open'}><summary>📖 まかないって？</summary><ol><li>冷蔵庫にある料理を、まかない（お店のみんなのごはん）にできます</li><li>自分で食べると、おなかが満たされます。おいしい料理ほど、たっぷり満たされます</li><li>スタッフにふるまうと、疲れがとれてやる気が出ます。好きな料理だと、とても喜んでくれます（ひとり1日1回まで）</li><li>鮮度が落ちてきた料理を使えば、捨てずにすみます。「むだを減らした！」になります</li></ol></details>
    <h4 class="mk-sec">冷蔵庫の料理（${dishes.length}）<small>早めに食べたいものから並んでいます</small></h4>
    ${dishes.length ? `<div class="mk-list">${dishes.map(l => { const fr = Math.round(l.fresh ?? 100), g = mkGenre(l), bad = fr < 25; return `<div class="mk-d"><div class="mk-dt"><b>${esc(l.dish.name)}</b><small>${mkScore(l)}点${g ? '・' + g : ''}・鮮度${fr}${bad ? '（傷んでいて食べられません）' : fr < 50 ? '　<em>そろそろ食べたい</em>' : ''}</small></div><div class="mk-db"><button class="btn sm pri" data-me="${l.uid}" ${bad ? 'disabled' : ''}>自分で食べる</button>${staff.length ? `<button class="btn sm" data-st="${l.uid}" ${bad ? 'disabled' : ''}>スタッフにふるまう</button>` : ''}</div></div>`; }).join('')}</div>`
      : `<div class="mk-empty">冷蔵庫に料理がありません。<br>キッチンで料理を作って、完成したら「冷蔵庫に保存」を押すと、ここに並びます。<button class="btn pri" data-go="kitchen">キッチンへ</button></div>`}
    ${staff.length ? `<h4 class="mk-sec">スタッフのようす</h4><div class="mk-staff">${staff.map(s => `<span>${esc(s.name)}<small>好きな料理：${mkLike(s)}　疲れ ${Math.round(s.fatigue)}・やる気 ${Math.round(s.motiv)}${M.staffDay[s.id] === S.day ? '・今日はもう食べました' : ''}</small></span>`).join('')}</div>` : ''}
    <h4 class="mk-sec">これまでのまかない</h4>
    ${M.log.length ? `<div class="mk-log">${M.log.slice(0, 12).map(e => `<div>${e.day}日目　${esc(e.who)}：${esc(e.dish)}${e.fav ? '（好きな料理）' : ''}${e.waste ? '（むだを減らした）' : ''}</div>`).join('')}</div>` : '<p class="muted" style="font-size:12px">まだありません。料理を食べたり、ふるまったりすると、ここに残ります</p>'}`;
    body.querySelectorAll('[data-me]').forEach(b => b.onclick = () => { const l = S.inv.find(x => x.uid == b.dataset.me); if (!l) return; mkEatSelf(l); save(); renderTop(); mkSheet(); });
    body.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const l = S.inv.find(x => x.uid == b.dataset.st); if (l) mkPick(l); });
    const g = body.querySelector('[data-go]'); if (g) g.onclick = () => { closeModal(); go('kitchen'); };
  }, { icon: '🍙', sub: '作った料理を、自分で食べたりスタッフにふるまったりできます' });
}
function mkPick(l) {
  const g = mkGenre(l);
  openSheet('makanai-who', `${l.dish.name}を誰にふるまう？`, body => {
    const staff = (S.staff || []).filter(s => !s.quit);
    body.innerHTML = `<div class="mk-list">${staff.map(s => { const done = mkState().staffDay[s.id] === S.day, fav = g && g === mkLike(s); return `<div class="mk-d"><div class="mk-dt"><b>${esc(s.name)}${fav ? ' <em>好きな料理！</em>' : ''}</b><small>好きな料理：${mkLike(s)}　疲れ ${Math.round(s.fatigue)}・やる気 ${Math.round(s.motiv)}${done ? '・今日はもう食べました' : ''}</small></div><div class="mk-db"><button class="btn sm pri" data-s="${s.id}" ${done ? 'disabled' : ''}>ふるまう</button></div></div>`; }).join('')}</div>`;
    body.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const s = S.staff.find(x => x.id == b.dataset.s); if (!s || !S.inv.includes(l)) return; mkFeed(l, s); save(); renderTop(); closeModal(); mkSheet(); });
  }, { icon: '🍙' });
}
// ホームに空腹度とまかない
const _renderHubMK = renderHub;
renderHub = function () {
  const r = _renderHubMK.apply(this, arguments); mkTick();
  const hub = document.querySelector('#hub'); if (!hub || hub.querySelector('.mk-hub')) return r;
  const h = mkState().hunger, at = hub.querySelector('.dy-hub') || [...hub.querySelectorAll('.hb-g2')].pop();
  const html = `<button class="mk-hub ${h >= 90 ? 'bad' : h >= 70 ? 'warn' : ''}"><i>🍙</i><div><b>まかない</b><small>空腹度 ${Math.round(h)}（${mkWord(h)}）${(S.staff || []).length ? '・スタッフにもふるまえます' : ''}</small><span class="mk-bar"><i style="width:${h}%"></i></span></div></button>`;
  const H = hub.querySelector('.hb-col') || hub, tabs = H.querySelector('.hn-tabs') || H.querySelector(':scope > .hb-sec');   // タブ（最初の見出し）の上：どのタブでも見える
  if (tabs) tabs.insertAdjacentHTML('beforebegin', html); else if (at) at.insertAdjacentHTML('afterend', html); else hub.insertAdjacentHTML('afterbegin', html);
  hub.querySelector('.mk-hub').onclick = mkSheet;
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.mk-hub{display:flex;align-items:center;gap:10px;width:100%;margin:8px 0;padding:8px 12px;border:1px solid #6f5222;border-radius:12px;background:#22170c;color:#f3e3c3;text-align:left}
.mk-hub>i{font-size:24px;font-style:normal}.mk-hub>div{flex:1;display:flex;flex-direction:column;gap:3px}.mk-hub b{font-size:14px}.mk-hub small{font-size:11.5px;color:#d8bf8f}
.mk-hub.warn{border-color:#e0a93a}.mk-hub.bad{border-color:#e0603a;box-shadow:0 0 0 1px #e0603a inset}
.mk-bar{display:block;height:7px;border-radius:4px;background:#3a2a1d;overflow:hidden}.mk-bar i{display:block;height:100%;background:#e0a93a}
.mk-hub.bad .mk-bar i{background:#e0603a}
.mk-h{padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)}.mk-h>div:first-child{display:flex;align-items:baseline;gap:8px}.mk-h b{font-size:16px;color:#ffd98a}.mk-h small{color:#d8bf8f}.mk-h p{margin:6px 0 0;font-size:12px;color:#d8bf8f}.mk-h .mk-bar{margin-top:4px}
.mk-help{margin:8px 0;font-size:12.5px}.mk-help summary{cursor:pointer;color:#ffd98a}.mk-help ol{margin:6px 0 0 18px;padding:0;display:flex;flex-direction:column;gap:3px}
.mk-sec{margin:12px 0 6px;font-size:14px;color:#ffd98a}.mk-sec small{font-weight:400;font-size:11.5px;color:#b9a27c;margin-left:6px}
.mk-list{display:flex;flex-direction:column;gap:6px}.mk-d{padding:8px;border-radius:10px;background:rgba(255,255,255,.04);display:flex;flex-direction:column;gap:6px}
.mk-dt{display:flex;flex-direction:column;gap:2px}.mk-dt b{font-size:14px}.mk-dt small{font-size:11.5px;color:#d8bf8f}.mk-dt em{color:#9fe08a;font-style:normal}
.mk-db{display:flex;gap:6px}.mk-db .btn{flex:1}
.mk-empty{text-align:center;font-size:13px;color:#d8bf8f;padding:10px;display:flex;flex-direction:column;gap:8px;align-items:center}
.mk-staff{display:flex;flex-direction:column;gap:4px}.mk-staff span{display:flex;flex-direction:column;font-size:13px;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,.04)}.mk-staff small{font-size:11.5px;color:#d8bf8f}
.mk-log{font-size:12px;color:#d8bf8f;display:flex;flex-direction:column;gap:2px}
</style>`);
