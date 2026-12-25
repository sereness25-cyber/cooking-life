/* =========================================================
   COOKING LIFE — ボウルをわかりやすく
   ・「ボウルでできるもの」の一覧（在庫で作れるか・材料を出す）
   ・今のボウルの様子（何になっているか・混ざり具合・泡立て・こね具合・近いもののヒント）
   ・できたら次の手順
   材料の量は仮
   ========================================================= */
const BOWL_DEFS = [
  { name: '卵液', in: '卵', how: '円を描いて混ぜる', next: 'フライパンへ入れて焼くと、卵焼きやスクランブルエッグになるよ', items: [['egg', 2]] },
  { name: 'プリン液', in: '卵・牛乳・砂糖', how: '円を描いて混ぜる', next: 'オーブンで焼くか鍋で蒸すと、カスタードプリンになるよ', items: [['egg', 2], ['milk', 200], ['sugar', 30]] },
  { name: 'ホイップクリーム', in: '生クリーム（砂糖）', how: '速く回して泡立てる', next: 'ケーキに盛り付けよう（ショートケーキなど）', items: [['cream', 200], ['sugar', 15]] },
  { name: 'ハンバーグだね', in: 'ひき肉・みじん切りの玉ねぎ（卵）', how: '左右に往復してこねる', next: '「分割して成形」を押して形を作り、フライパンで焼こう', items: [['mince', 200], ['egg', 1]], note: '玉ねぎはまな板でみじん切りにしてから入れてね' },
  { name: 'パン生地', in: '強力粉・ドライイースト・水', how: '左右に往復してこねる', next: 'しばらく置いて発酵させてから、オーブンで焼こう', items: [['bflour', 200], ['yeast', 3], ['water', 130]] },
  { name: 'ケーキ生地', in: '小麦粉・卵・砂糖', how: '円を描いて混ぜる', next: 'オーブンで焼くと、スポンジケーキになるよ', items: [['egg', 2], ['flour', 60], ['sugar', 60]] },
  { name: 'クッキー生地', in: '小麦粉・バター・砂糖', how: '左右に往復してこねる', next: '「分割して成形」で形を作って、オーブンで焼こう', items: [['flour', 100], ['butter', 50], ['sugar', 40]] },
  { name: '合わせ調味料', in: '調味料だけ（醤油・みりん・砂糖など）', how: '円を描いて混ぜる', next: '料理にかけたり、「オリジナル調味料として保存」できるよ', items: [['soy', 15], ['mirin', 15], ['sugar', 5]] },
  { name: '酢飯', in: 'ご飯・酢（砂糖・塩）', how: '円を描いて混ぜる（混ぜすぎない）', next: '寿司台で、にぎり寿司や巻き寿司を作ろう', items: [['rice', 200], ['vinegar', 20], ['sugar', 5], ['salt', 2]] },
  { name: '米をとぐ', in: '米・水', how: '円を描いて混ぜる', next: '鍋に移して水を入れ、炊いてご飯にしよう', items: [['kome', 300], ['water', 400]] }
];
const bowlHave = ([id, n]) => ING[id] && (ING[id].free || invAmt(id) >= n);
function bowlPut(d) {
  const miss = d.items.filter(x => !bowlHave(x)); if (miss.length) return toast(`足りない材料：${miss.map(([id]) => ING[id] ? ING[id].name : id).join('・')}`);
  closeModal(); UI.station = 'bowl'; if (UI.screen !== 'kitchen') go('kitchen');
  for (const [id, n] of d.items) { const I = ING[id]; if (I.kind === 'season') addSeasoning(id, n, 'bowl', false); else takeIng(id, n); }
  for (const p of K().bowl.pieces) if (p.ing === 'egg' && p.form === 'egg') crackEgg(p, .3);
  toast(`${d.name}の材料をボウルに入れた。${d.how}と${d.name}になるよ${d.note ? '（' + d.note + '）' : ''}`, 4500); updateKitchen();
}
function bowlGuideSheet() {
  const rows = BOWL_DEFS.map((d, i) => { const ok = d.items.every(bowlHave); const miss = d.items.filter(x => !bowlHave(x)).map(([id]) => ING[id] ? ING[id].name : id);
    return `<div class="item" style="flex-wrap:wrap"><div class="grow" style="flex-basis:100%"><div class="t">${esc(d.name)} ${ok ? '<span class="pill ok">材料あり</span>' : ''}</div>
      <div class="s">入れるもの：${esc(d.in)}<br>混ぜ方：<b style="color:var(--fg)">${esc(d.how)}</b><br>次に：${esc(d.next)}${miss.length ? `<br><span style="color:var(--hot)">足りない：${esc(miss.join('・'))}</span>` : ''}</div></div>
      <div class="row" style="width:100%;justify-content:flex-end"><button class="btn sm ${ok ? 'pri' : ''}" data-bp="${i}" ${ok ? '' : 'disabled'}>材料を出す</button></div></div>`; }).join('');
  const b = modal(`<h3>ボウルでできるもの</h3><p class="muted" style="margin:0 0 8px;font-size:12px">入れるものと混ぜ方で、できるものが変わります。「材料を出す」を押すと、材料がボウルに入ります（量は目安）。</p><div class="list">${rows}</div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-x="close">閉じる</button></div>`);
  b.querySelector('[data-x=close]').onclick = closeModal;
  b.querySelectorAll('[data-bp]').forEach(x => x.onclick = () => bowlPut(BOWL_DEFS[+x.dataset.bp]));
}
/** 今のボウルの様子：[一行目, ヒント] */
function bowlStatus() {
  const B = K().bowl; if (!B.pieces.length && !(B.pool && B.pool.w > 0)) return ['ボウルは空です', '「ボウルでできるもの」から材料を出すか、下の「食材」から入れよう'];
  const hints = [];
  if (B.pieces.some(p => p.ing === 'egg' && p.form === 'egg')) hints.push('卵は、下にスワイプすると割れるよ');
  const mix = B.pieces.find(p => p.look === 'mix' && !p.shaped);
  if (B.pieces.some(p => p.ing === 'kome') && B.pool && B.pool.w > 1) return ['米をといでいます', '円を描いて混ぜよう。とげたら鍋に移して炊こう'];
  if (!mix) { hints.push('円を描くようになぞると、混ざり始めるよ'); return ['まだ混ぜていません', hints.join('／')]; }
  const nm = pieceName(mix), c = mix.comp, W = mix.w, u = Math.round((mix.uni || 0) * 100);
  let line = `今：${nm}（混ざり具合 ${u}%`;
  if ((c.cream || 0) / W > .5) line += `・泡立て ${Math.round(Math.min(1, (mix.air || 0) / .55) * 100)}%`;
  if (mix.form === 'paste' || isDough(mix)) line += `・こね ${Math.round(Math.min(1, (mix.elastic || 0) / 1.2) * 100)}%`;
  line += '）';
  if (u < 85) hints.push('もう少し混ぜよう');
  if ((c.cream || 0) / W > .5 && (mix.air || 0) <= .55) hints.push('速く回すと泡立って、ホイップクリームになるよ');
  if (nm === '卵液' && !c.milk) hints.push('牛乳と砂糖を入れると、プリン液になるよ');
  if (nm === '卵液' && !c.flour && !c.bflour) hints.push('小麦粉と砂糖を入れると、ケーキ生地になるよ');
  if (nm === 'ひき肉だね') hints.push('みじん切りの玉ねぎを入れると、ハンバーグだねになるよ');
  const fl = (c.flour || 0) + (c.bflour || 0); if (fl > 0 && fl / W <= .22) hints.push('粉をもっと入れると、生地になるよ');
  if (nm === 'パン生地') hints.push('こねたら、置いておくと発酵するよ');
  if (/のミックス$/.test(nm)) hints.push('「ボウルでできるもの」で、何を入れると何になるか見られるよ');
  return [line, hints.slice(0, 2).join('／')];
}
// 今の様子を、ボウルの画面に出す
const _hudChipsB = hudChips;
hudChips = function (st) {
  let h = _hudChipsB.apply(this, arguments);
  if (st === 'bowl') { const [a, b] = bowlStatus(); h = `<div class="chip big" style="max-width:100%;white-space:normal;text-align:left;color:#ffd27a">${esc(a)}${b ? `<br><span style="color:#f0dcc0;font-size:12px;font-weight:400">${esc(b)}</span>` : ''}</div>` + h; }
  return h;
};
// 「ボウルでできるもの」ボタン
const _bowlExtraB = bowlExtraActions;
bowlExtraActions = function () { return actBtn('bowlguide', 'ボウルでできるもの', { cls: 'pri' }) + _bowlExtraB.apply(this, arguments); };
const _doActionB = doAction;
doAction = function (a) { if (a === 'bowlguide') return bowlGuideSheet(); return _doActionB.apply(this, arguments); };
// できたら次の手順
const BOWL_NEXT = Object.fromEntries(BOWL_DEFS.map(d => [d.name, d.next]));
setInterval(() => { try {
  if (!S || UI.screen !== 'kitchen') return; const mix = K().bowl.pieces.find(p => p.look === 'mix' && !p.shaped); if (!mix) return;
  const nm = pieceName(mix); const ready = (mix.uni || 0) >= .85 && (nm !== 'ホイップクリーム' || (mix.air || 0) > .55);
  if (ready && BOWL_NEXT[nm] && mix._told !== nm) { mix._told = nm; toast(`${nm}ができた！ ${BOWL_NEXT[nm]}`, 5000); if (typeof sfx === 'function') sfx('ding'); }
} catch (e) { } }, 700);
