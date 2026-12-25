/* =========================================================
   COOKING LIFE — 最初をわかりやすく
   ・案内中のホームは、最初に使うものだけを出す
   ・案内のあとは「次の目標」を1つずつ出す（できたら次へ）
   ========================================================= */
const GOALS = [
  { t: '料理を5品作る', h: 'キッチンで好きな料理を作って「完成！」。卵・ご飯・野菜だけでも料理になるよ', go: 'kitchen', n: () => S.dishes, of: 5 },
  { t: 'レシピを保存する', h: '「完成！」の画面で「レシピを保存」を押すと、マイレシピに残るよ', go: 'kitchen', n: () => S.recipes.length, of: 1 },
  { t: '70点以上の料理を作る', h: 'レシピ図鑑で料理を選んで「ガイドで作る」を使うと、手順を見ながら作れるよ', go: 'recipes', n: () => (S.ach && S.ach.best) || 0, of: 70, unit: '点' },
  { t: 'レストランを開く', h: '「レストラン」を開業すると、お客に料理を出して稼げるよ', go: 'rest', n: () => S.rest.owned ? 1 : 0, of: 1 },
  { t: 'メニューに料理を登録する', h: '「レストラン」で、保存したレシピに値段をつけてメニューにしよう', go: 'rest', n: () => (S.rest.menu || []).length, of: 1 },
  { t: 'お客に10回料理を出す', h: '「レストラン」で開店して、注文された料理を作って出そう', go: 'rest', n: () => (S.goalStat && S.goalStat.serve) || 0, of: 10, unit: '回' },
  { t: 'スタッフを1人雇う', h: '「スタッフ」で応募者を雇うと、お店を手伝ってくれるよ', go: 'staff', n: () => (S.staff || []).length, of: 1, unit: '人' }
];
function goalIdx() { if (S.goalI == null) S.goalI = 0; while (S.goalI < GOALS.length && GOALS[S.goalI].n() >= GOALS[S.goalI].of) S.goalI++; return S.goalI; }
let _goalLast = null;
function goalCheck() {
  if (!S || tutOn()) return; const before = S.goalI == null ? null : S.goalI; const i = goalIdx();
  if (before != null && i > before) { toast(i < GOALS.length ? `目標達成！ 次の目標は「${GOALS[i].t}」` : '目標をすべて達成！ あとは自由にお店を大きくしよう', 4000); save(); if (UI.screen === 'hub') render(); }
}
function goalHTML() {
  const i = goalIdx(); if (i >= GOALS.length) return '';
  const g = GOALS[i]; const n = Math.min(g.of, Math.round(g.n()));
  return `<section class="hb-goal" style="margin:12px 0 0;border:2px solid #ffd27a;border-radius:14px;padding:10px 12px;background:linear-gradient(180deg,rgba(90,58,24,.95),rgba(42,25,12,.95));display:flex;gap:10px;align-items:center">
    <div style="flex:1;min-width:0"><div style="font-size:11px;color:#ffd27a">次の目標 ${i + 1}/${GOALS.length}</div><b style="font-size:16px;color:#fff3dc">${esc(g.t)}</b><div style="font-size:12px;color:#e8d4b4;margin-top:2px">${esc(g.h)}</div><div style="font-size:12px;color:#ffd27a;margin-top:3px">いま ${n}${g.unit || ''} / ${g.of}${g.unit || ''}</div></div>
    <button class="btn sm pri" id="goalGo">行く</button></section>`;
}
// お客に出した回数
const _serveToG = serveTo; serveTo = function () { const r = _serveToG.apply(this, arguments); if (!S.goalStat) S.goalStat = { serve: 0 }; S.goalStat.serve++; return r; };
// ホーム
const _renderHubStart = renderHub;
renderHub = function () {
  const r = _renderHubStart.apply(this, arguments); const hub = document.getElementById('hub'); if (!hub || !S) return r;
  if (tutOn()) {
    // 案内中は、最初に使うものだけ
    const keep = new Set(['kitchen', 'shop', 'inv', ...(S.rest.owned ? ['rest'] : [])]);
    hub.querySelectorAll('.hb-main [data-go]').forEach(b => { if (!keep.has(b.dataset.go)) b.style.display = 'none'; });
    const col = hub.querySelector('.hb-col'); let after = false;
    for (const c of [...col.children]) { if (c.classList.contains('hb-main')) { after = true; continue; } if (after && !c.classList.contains('hb-orn')) c.style.display = 'none'; }
    hub.querySelectorAll('.hb-quest,.hb-ach,.hb-evt').forEach(e => e.style.display = 'none');
    hub.querySelector('.hb-main').insertAdjacentHTML('afterend', '<p class="muted" style="font-size:12px;text-align:center;margin:10px 0">案内が終わると、ほかの場所（カフェ・農場・スタッフなど）も表示されます</p>');
  } else {
    const at = hub.querySelector('.hb-evt') || hub.querySelector('.hb-ach') || hub.querySelector('.hb-quest') || hub.querySelector('.hb-sec');
    const h = goalHTML(); if (h && at) { at.insertAdjacentHTML('beforebegin', h); const b = document.getElementById('goalGo'); if (b) b.onclick = () => go(GOALS[goalIdx()].go); }
  }
  return r;
};
setInterval(() => { try { if (S && UI.screen !== 'title') goalCheck(); } catch (e) { } }, 1500);
