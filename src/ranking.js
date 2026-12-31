/* =========================================================
   COOKING LIFE — 長者番付（ユーザーの希望：最終目標は、収入ランキングで日本一・世界一になること）
   ・直近1年（月次決算4回分＝120日）の純利益（もうけ）で比べる
   ・町 → 県 → 日本 → 世界 の順。今のランキングで1位になると、次のランキングへ進む（月次決算のとき）
   ・ライバルは架空のお店・会社。数値はすべて仮
   ========================================================= */
const RANK_TIERS = [
  { key: '町', title: '町の長者番付', top: 3600000, names: ['定食まるや', 'パン工房こむぎ堂', 'そば処やまと', '洋食キッチン星屋', '寿司よし乃', 'カフェ木もれび', '焼肉たかみ', '中華ふく来', 'ケーキのいちご舎', '八百屋の青葉'] },
  { key: '県', title: '県の長者番付', top: 60000000, names: ['老舗料亭みやび', '北浜フーズ', 'しらかば製菓', 'うみかぜ水産', 'あおば牧場グループ', 'ひかり食品', 'らんぷ亭チェーン', 'つばめ珈琲', 'ほしの醸造', '山の手ベーカリー'] },
  { key: '日本', title: '日本の長者番付', top: 2000000000, names: ['大樹ダイニング', 'ひのもと食彩', 'はなみずき食品', '東雲ホールディングス', 'みなと水産グループ', '金の穂製粉', '千代田レストランズ', 'あかね乳業', 'やまびこ外食', '翠星グループ'] },
  { key: '世界', title: '世界の長者番付', top: 80000000000, names: ['グランシェフ・インターナショナル', 'ノルディック・フーズ', 'ゴールデンスプーン社', 'オーシャンハーベスト', 'ル・ソレイユ・グループ', 'パシフィック・ダイン', 'ロイヤルオーブン', 'ミラノ・クチーナ', 'シルクロード・フーズ', 'アトラス食品'] }
];
function rankState() { if (!S.rank) S.rank = { tier: 0, champ: false }; return S.rank; }
// 直近1年のもうけ（月次決算の純利益を最大4回分）
function rankYear() { const ms = ((S.biz && S.biz.months) || []).slice(0, 4); return { v: ms.reduce((a, m) => a + (m.net || 0), 0), n: ms.length }; }
function rankList(t) {
  const T = RANK_TIERS[t]; const L = T.names.map((n, i) => ({ n, v: Math.round(T.top * Math.pow(.72, i) / 10000) * 10000 }));
  L.push({ n: 'あなたのお店', me: true, v: Math.round(rankYear().v) });
  return L.sort((a, b) => b.v - a.v || (a.me ? 1 : 0) - (b.me ? 1 : 0));
}
function rankPos(t) { return rankList(t).findIndex(x => x.me) + 1; }
// 月次決算のあとに呼ぶ。1位なら次のランキングへ。メッセージを返す
function rankCheck() {
  const R = rankState(), out = []; if (rankYear().n < 1) return out;
  while (!R.champ && rankPos(R.tier) === 1) {
    if (R.tier >= RANK_TIERS.length - 1) { R.champ = true; out.push('世界の長者番付で1位になりました！ あなたは世界一の料理長者です'); }
    else { out.push(`${RANK_TIERS[R.tier].title}で1位になりました！ 次は「${RANK_TIERS[R.tier + 1].title}」です`); R.tier++; }
  }
  return out;
}
// お金の表し方（万円・億円）
function rankYen(v) { const s = v < 0 ? '-' : '', a = Math.abs(v); return s + (a >= 1e8 ? `${Math.round(a / 1e7) / 10}億円` : a >= 1e4 ? `${Math.round(a / 1e4)}万円` : `${Math.round(a)}円`); }
function rankChip() { const R = rankState(); return R.champ ? { label: '長者番付', val: '世界1位' } : { label: '長者番付', val: `${RANK_TIERS[R.tier].key} ${rankPos(R.tier)}位` }; }
function rankModal() {
  const R = rankState(), Y = rankYear(), t = R.tier, L = rankList(t);
  const rows = L.map((x, i) => `<tr${x.me ? ' style="background:rgba(255,210,122,.18);font-weight:700;color:#ffd27a"' : ''}><td style="text-align:right">${i + 1}位</td><td>${esc(x.n)}</td><td style="text-align:right" class="num">${rankYen(x.v)}</td></tr>`).join('');
  const steps = RANK_TIERS.map((T, i) => `<span style="padding:2px 8px;border-radius:10px;font-size:12px;${i < t || R.champ ? 'background:#6b8f3a;color:#fff' : i === t ? 'background:#ffd27a;color:#3a2410;font-weight:700' : 'background:rgba(255,255,255,.08);color:#a89070'}">${T.key}</span>`).join('<span style="color:#a89070">›</span>');
  const m = modal(`<div class="eyebrow">最終目標：世界の長者番付で1位</div><h2>${R.champ ? '世界一の料理長者' : esc(RANK_TIERS[t].title)}</h2>
    <div class="row" style="gap:4px;align-items:center;margin:4px 0 10px">${steps}</div>
    <p style="margin:0 0 6px">あなたの1年間のもうけ：<b class="num">${rankYen(Y.v)}</b>${Y.n < 4 ? `<small class="muted">（月次決算${Y.n}回分）</small>` : ''}</p>
    <div class="tw"><table class="t"><tbody>${rows}</tbody></table></div>
    <p class="muted" style="font-size:12px;margin:8px 0 0">1年間のもうけは、直近4回分の月次決算（30日ごと）の純利益を足したものです。月次決算のときに1位になっていると、次のランキングに進みます。</p>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn pri" data-x="1">閉じる</button></div>`);
  m.querySelector('[data-x]').onclick = closeModal;
}
// 月次決算（corp.js の endDay の中）のあとで順位を見る
const _endDayRank = endDay;
endDay = function () {
  const B = S.biz, m0 = B && B.months ? B.months[0] : null;
  const r = _endDayRank.apply(this, arguments);
  const B2 = S.biz; if (B2 && B2.months && B2.months[0] && B2.months[0] !== m0) { const ms = rankCheck(); if (ms.length) { save(); setTimeout(() => { toast('🏆 ' + ms[ms.length - 1], 6000); }, 1800); } }
  return r;
};
// ホームの小さなボタンに「長者番付」を足す（compact.js の cpToday のあと）
const _renderRank = render;
render = function () {
  const r = _renderRank.apply(this, arguments);
  try {
    if (UI.screen === 'hub' && S && !tutOn()) {
      const row = document.querySelector('#hub .cp-today');
      if (row && !row.querySelector('.cp-rank')) {
        const c = rankChip(); const b = document.createElement('button'); b.className = 'cp-tc cp-rank hot';
        b.innerHTML = `${cpIcon('rank')}<span><small>${c.label}</small><b>${esc(c.val)}</b></span>`; b.onclick = rankModal; row.appendChild(b);
      }
    }
  } catch (e) { console.warn(e); }
  return r;
};
CP_SVG.rank = '<path d="M12 8h16v8a8 8 0 0 1-16 0z"/><path d="M12 11H7a5 5 0 0 0 6 6M28 11h5a5 5 0 0 1-6 6M20 24v6M14 32h12"/>';
// ボタンが4つになっても1列に並べる
document.head.insertAdjacentHTML('beforeend', `<style>.cp-today{grid-template-columns:none!important;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}</style>`);
