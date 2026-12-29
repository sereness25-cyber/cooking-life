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
  // 割った卵が目玉焼きの絵に見えないよう、液体はまだ混ざっていない1つの液にしておく
  bowlMix(0.001, 0, false, 0); const mx = K().bowl.pieces.find(p => p.look === 'mix'); if (mx) { mx.uni = 0; mx.air = 0; }
  toast(`${d.name}の材料をボウルに入れた。${d.how}と${d.name}になるよ${d.note ? '（' + d.note + '）' : ''}`, 4500); updateKitchen();
}
function bowlGuideSheet() {
  const rows = BOWL_DEFS.map((d, i) => { const ok = d.items.every(bowlHave); const miss = d.items.filter(x => !bowlHave(x)).map(([id]) => ING[id] ? ING[id].name : id);
    return `<div class="bg-row" data-bx="${i}" style="padding:7px 9px;border:1px solid ${ok ? 'var(--gold,#d9a441)' : '#5a4630'};border-radius:10px;margin-bottom:5px;cursor:pointer">
      <div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;line-height:1.35"><b style="font-size:14px">${esc(d.name)}</b>${ok ? ' <span style="color:#7fd18a;font-size:11px">材料あり</span>' : ` <span style="color:var(--hot,#ff7a6b);font-size:11px">足りない：${esc(miss.join('・'))}</span>`}
        <div style="font-size:11.5px;color:#d8c4a6">${esc(d.in)} → <b style="color:#fff">${esc(d.how)}</b></div></div>
        <button class="btn sm ${ok ? 'pri' : ''}" data-bp="${i}" ${ok ? '' : 'disabled'} style="flex:none">材料を出す</button></div>
      <div class="bg-next" style="display:none;font-size:11.5px;color:#f0dcc0;margin-top:4px">次に：${esc(d.next)}${d.note ? '<br>' + esc(d.note) : ''}</div></div>`; }).join('');
  const b = modal(`<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">ボウルでできるもの</h3><button class="btn sm" data-x="close">閉じる</button></div><p class="muted" style="margin:4px 0 8px;font-size:11.5px">入れるものと混ぜ方で、できるものが変わります。名前を押すと、次にすることが出ます。</p>${rows}`);
  b.querySelector('[data-x=close]').onclick = closeModal;
  b.querySelectorAll('[data-bp]').forEach(x => x.onclick = e => { e.stopPropagation(); bowlPut(BOWL_DEFS[+x.dataset.bp]); });
  b.querySelectorAll('[data-bx]').forEach(x => x.onclick = () => { const n = x.querySelector('.bg-next'); n.style.display = n.style.display === 'none' ? 'block' : 'none'; });
}
/** 今のボウルの様子：[一行目, ヒント] */
function bowlStatus() {
  const B = K().bowl; if (!B.pieces.length && !(B.pool && B.pool.w > 0)) return ['ボウルは空です', '「ボウルでできるもの」から材料を出すか、下の「食材」から入れよう'];
  const egg = B.pieces.some(p => p.ing === 'egg' && p.form === 'egg');
  const mix = B.pieces.find(p => p.look === 'mix' && !p.shaped);
  if (B.pieces.some(p => p.ing === 'kome') && B.pool && B.pool.w > 1) return ['米をといでいます', 'ぐるぐるなぞってとごう。とげたら鍋に移して炊こう'];
  if (!mix && B.pieces.some(p => (p.hist.mix || 0) > .5)) return ['具を混ぜ合わせました', '具は形のまま混ざります。液やペースト（卵・マヨネーズなど）が多いときだけ、なじんで1つになるよ']
  if (!mix) return ['まだ混ぜていません', egg ? '卵は下になぞると割れるよ。割ったら、ぐるぐるなぞって混ぜよう' : 'ぐるぐるなぞると混ざるよ'];
  const bar = v => { const n = Math.min(5, Math.floor(clamp(v, 0, 1) * 5 + 1e-9)); return '■'.repeat(n) + '□'.repeat(5 - n); };
  const nm = pieceName(mix), c = mix.comp, W = mix.w, uni = mix.uni || 0;
  const whip = (c.cream || 0) / W > .5, knead = mix.form === 'paste' || isDough(mix);
  const air = Math.min(1, (mix.air || 0) / .55), el = Math.min(1, (mix.elastic || 0) / 1.2);
  let line, how;
  if (egg) { line = `${nm}：混ざり具合 ${bar(uni)}`; how = '卵は下になぞると割れるよ'; }
  else if (uni < .85) { line = `${nm}：混ざり具合 ${bar(uni)}`; how = 'ぐるぐるなぞって、もう少し混ぜよう'; }
  else if (whip && air < 1) { line = `${nm}：泡立て ${bar(air)}`; how = '速くぐるぐるなぞると泡立つよ'; }
  else if (knead && isDough(mix) && el < 1) { line = `${nm}：こね ${bar(el)}`; how = '左右に往復してなぞると、こねられるよ'; }
  else { line = `${nm}：できた！`; how = null; }
  const nx = [];
  if (whip && air >= 1) nx.push('絞ったり、ケーキに使えるよ');
  if (nm === '卵液' && !c.milk) nx.push('牛乳と砂糖を入れると、プリン液になるよ');
  if (nm === '卵液' && !c.flour && !c.bflour) nx.push('小麦粉と砂糖を入れると、ケーキ生地になるよ');
  if (nm === 'ひき肉だね') nx.push('みじん切りの玉ねぎを入れると、ハンバーグだねになるよ');
  const fl = (c.flour || 0) + (c.bflour || 0); if (fl > 0 && fl / W <= .22) nx.push('粉をもっと入れると、生地になるよ');
  if (nm === 'パン生地') nx.push('こねられた！ このまま置いておくと発酵するよ');
  if (/のミックス$/.test(nm)) nx.push('「できること」で、何を入れると何になるか見られるよ');
  return [line, how || nx[0] || '食材をタップして「移す」から、フライパンやオーブンなどへ移そう'];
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
