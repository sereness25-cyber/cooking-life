/* =========================================================
   COOKING LIFE — 機材の使い方をわかりやすく（ボウルは bowlguide.js）
   ・「○○でできること」の一覧（1つ2行・名前を押すと次の手順・かんたんなものは「材料を出す」）
   ・今の様子とヒント（機材の上）
   ・できたら次の手順（知らせ）
   量・温度・ヒントを出す目安は仮
   ========================================================= */
const STG = {
  board: { title: 'まな板でできること', defs: [
    { name: '切る', in: '食材', how: '食材をタップして選ぶと、下にその食材の切り方が出ます。押すとその切り方に切れます（野菜は千切り・みじん切りなど、肉や魚は角切り・薄切りなど）', next: '切ったら、食材をタップして「移す」から鍋などに移しましょう', items: [['carrot', 1]] },
    { name: '薄切り・輪切り・細切り', in: '食材', how: '食材をタップして、下の「薄切り」（玉ねぎなどは「輪切り」、魚は「切り付け」）か「細切り」を押します', next: '炒め物やサラダに使えるよ', items: [['carrot', 1]] },
    { name: 'みじん切り', in: '玉ねぎなどの野菜', how: '食材をタップして、下の「みじん切り」を押します', next: 'ハンバーグだねや炒め物に使えるよ', items: [['onion', 1]] },
    { name: '皮をむく', in: 'じゃがいも・にんじんなど', how: '上の「皮をむく」にして、食材の上をこすります', next: 'むけたら切って、鍋でゆでたり煮たりしよう', items: [['potato', 1]] },
    { name: '野菜を洗う', in: '野菜', how: '食材を選んで「洗う」', next: '洗うと、料理がきれいで安全になるよ' },
    { name: '魚をおろす', in: '丸ごとの魚', how: '選んで「内臓を取る」→「三枚におろす」', next: '切り身にしたら、焼いたり寿司にしたりできるよ' }
  ] },
  pan: { title: 'フライパンでできること', defs: [
    { name: '目玉焼き', in: '油・卵', how: '火をつけて、卵を焼く（白身が固まるまで）', next: '焼けたら「皿に盛る」→「完成！」', items: [['oil', 5], ['egg', 1]] },
    { name: 'スクランブルエッグ', in: '油・卵液（ボウルで作る）', how: '中をぐるぐるなぞって炒める', next: 'ふんわり固まったら「皿に盛る」' },
    { name: 'ハンバーグ', in: '成形したハンバーグだね', how: '焼いて、上になぞって裏返す。フタをすると中まで火が通る', next: '両面が焼けて中まで火が通ったら「皿に盛る」' },
    { name: '野菜炒め', in: '切った野菜・油', how: '強めの火で、中をぐるぐるなぞって炒める／ふちを持って手前に引いてあおる', next: '火が通ったら、調味料で味をつけて「皿に盛る」' },
    { name: '肉・魚を焼く', in: '肉や魚の切り身・油', how: '両面を焼く（上になぞって裏返す）', next: '中まで火が通ったら「皿に盛る」' }
  ] },
  pot: { title: '鍋でできること', defs: [
    { name: 'ゆで卵', in: '水・卵', how: '火をつけて、沸いたら卵を入れて待つ', next: 'ゆでたら「取り出す」→ まな板で切ったり、皿に盛ったり', items: [['water', 800], ['egg', 2]], note: '材料を出すと、卵は水から入ります' },
    { name: 'パスタをゆでる', in: '水・塩・スパゲッティ', how: '沸いてからパスタを入れて、ときどき混ぜる', next: 'ゆでたら「湯を切る」→ フライパンでソースとからめよう', items: [['water', 1000], ['salt', 10]], note: '材料を出すと、水と塩が入ります。沸いたら「食材」からスパゲッティを入れてね' },
    { name: '煮物・スープ', in: '水・切った具・調味料', how: '火を弱めにして、ときどき「かき混ぜる」', next: '具がやわらかくなったら「量って盛る」' },
    { name: '揚げ物', in: 'たっぷりの油・衣をつけた具', how: '油を170℃くらいにしてから具を入れる', next: 'きつね色になったら「取り出す」' },
    { name: 'ご飯を炊く', in: '研いだ米（ボウルで研ぐ）・水', how: 'フタをして火にかける', next: '炊けたら「量って盛る」で茶碗へ。酢を混ぜると酢飯になるよ' },
    { name: '蒸す', in: '水・点心やプリン液', how: '「せいろをのせる」→ 沸かして蒸す', next: '蒸せたら「取り出す」' }
  ] },
  oven: { title: 'オーブンでできること', defs: [
    { name: 'パン', in: '発酵したパン生地', how: '「オーブンをつける」→ 200℃くらいで焼く', next: 'こんがり焼けたら「皿に移す」' },
    { name: 'スポンジケーキ', in: 'ケーキ生地（ボウルで作る）', how: 'ボウルで「型に入れる」→ 170℃くらいで焼く', next: '焼けたら、ホイップクリームでショートケーキにもできるよ' },
    { name: 'クッキー', in: '成形したクッキー生地', how: '170〜180℃くらいで焼く', next: '焼き色がついたら「皿に移す」' },
    { name: 'プリン', in: 'プリン液（ボウルで作る）', how: 'ボウルで「型に入れる」→ 低め（150℃くらい）でじっくり', next: '固まったら「皿に移す」' }
  ] },
  sushi: { title: '寿司台でできること', defs: [
    { name: 'にぎり寿司', in: '酢飯（ボウルで作る）・切った刺身', how: '「シャリを取る」→ 押し続けて握る →「ネタをのせる」', next: 'できたら「→皿」で盛り付けへ' },
    { name: '巻き寿司', in: '海苔・酢飯・具', how: '「巻きすで巻く」→ 上になぞる →「切り分ける」', next: '切ったら盛り付けへ' },
    { name: '軍艦・いなり・手巻き', in: '酢飯・海苔や油揚げ・具', how: '「軍艦にする」「いなりにする」「手巻きにする」', next: 'できたら盛り付けへ' }
  ] },
  plate: { title: '盛り付けでできること', defs: [
    { name: '盛り付ける', in: '焼いたり煮たりした料理', how: 'それぞれの機材で「皿に盛る」を押して移し、指でなぞって並べます', next: '並べたら「完成！」で仕上げる' },
    { name: '皿をえらぶ', in: '—', how: '「平皿」「深皿」「茶碗」「どんぶり」を押して切りかえ', next: 'スープは深皿、ご飯は茶碗、丼ものはどんぶりが合うよ' },
    { name: 'ソースをかける', in: '煮汁・ケチャップなど', how: '「ソース」にして、指でなぞってかけます', next: '見た目も点数に入るよ' },
    { name: '完成！→提供する', in: '盛り付けた料理', how: '「完成！」で料理に仕上げてから、「提供する」を押す', next: '点数が出るよ。条件がそろっていないと失敗した料理になるので気をつけよう' }
  ] }
};
const stgHave = ([id, n]) => ING[id] && (ING[id].free || invAmt(id) >= n);
function stgPut(st, d) {
  const miss = d.items.filter(x => !stgHave(x)); if (miss.length) return toast(`足りない材料：${miss.map(([id]) => ING[id] ? ING[id].name : id).join('・')}`);
  closeModal(); UI.station = st;
  for (const [id, n] of d.items) { const I = ING[id]; if (I.kind === 'season') addSeasoning(id, n, st, false); else takeIng(id, n); }
  if (st === 'pan') for (const p of K().pan.pieces) if (p.ing === 'egg' && p.form === 'egg') crackEgg(p, .3);
  toast(`${d.name}の材料を${ST_NAME[st] || '寿司台'}に入れた。${(d.note || d.how).replace('材料を出すと、', '')}`, 4500); updateKitchen();
}
function stgSheet(st) {
  const G = STG[st]; if (!G) return;
  const rows = G.defs.map((d, i) => { const it = d.items || []; const ok = it.length && it.every(stgHave); const miss = it.filter(x => !stgHave(x)).map(([id]) => ING[id] ? ING[id].name : id);
    const tag = !it.length ? '' : ok ? ' <span style="color:#7fd18a;font-size:11px">材料あり</span>' : ` <span style="color:var(--hot,#ff7a6b);font-size:11px">足りない：${esc(miss.join('・'))}</span>`;
    return `<div data-sx="${i}" style="padding:7px 9px;border:1px solid ${ok ? 'var(--gold,#d9a441)' : '#5a4630'};border-radius:10px;margin-bottom:5px;cursor:pointer">
      <div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;line-height:1.35"><b style="font-size:14px">${esc(d.name)}</b>${tag}
        <div style="font-size:11.5px;color:#d8c4a6">${esc(d.in)} → <b style="color:#fff">${esc(d.how)}</b></div></div>
        ${it.length ? `<button class="btn sm ${ok ? 'pri' : ''}" data-sp="${i}" ${ok ? '' : 'disabled'} style="flex:none">材料を出す</button>` : ''}</div>
      <div class="sg-next" style="display:none;font-size:11.5px;color:#f0dcc0;margin-top:4px">次に：${esc(d.next)}${d.note ? '<br>' + esc(d.note) : ''}</div></div>`; }).join('');
  const b = modal(`<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">${esc(G.title)}</h3><button class="btn sm" data-x="close">閉じる</button></div><p class="muted" style="margin:4px 0 8px;font-size:11.5px">名前を押すと、次にすることが出ます。</p>${rows}`);
  b.querySelector('[data-x=close]').onclick = closeModal;
  b.querySelectorAll('[data-sp]').forEach(x => x.onclick = e => { e.stopPropagation(); stgPut(st, G.defs[+x.dataset.sp]); });
  b.querySelectorAll('[data-sx]').forEach(x => x.onclick = () => { const n = x.querySelector('.sg-next'); n.style.display = n.style.display === 'none' ? 'block' : 'none'; });
}
/* ---------- 今の様子：[一行目, ヒント, できたときの知らせ（あれば）] ---------- */
const STG_NOODLE = ['pasta', 'udon', 'soba', 'ramen', 'somen', 'chukamen'];
const stgCooked = p => STG_NOODLE.includes(p.ing) ? p.soft >= .8 : p.maxCore >= 72;
function stgStatus(st) {
  const k = K(), X = k[st]; if (!X) return null; const ps = X.pieces || []; const h = [];
  const names = ps.slice(0, 2).map(pieceName).join('・') + (ps.length > 2 ? ` ほか${ps.length - 2}品` : '');
  if (st === 'board') {
    if (!ps.length) return ['まな板は空です', '下の「食材」から出すか、「まな板でできること」を見よう'];
    if (ps.some(p => !p.washed && ['野菜', '香味野菜', 'ハーブ'].includes((ING[p.ing] || {}).cat))) h.push('野菜は、選んで「洗う」ときれいになるよ');
    if (ps.some(p => p.form === 'solid' && !p.cut && !p.pile)) h.push(ps.some(p => typeof ezKind === 'function' && ezKind(p)) ? '食材をタップして、下の「切り方」を押すと切れるよ' : '食材をタップして、下の「切り方」を押すと切れるよ');
    else h.push('切れたら、食材をタップ →「移す」から機材へ');
    return [`今：${names}`, h.slice(0, 2).join('／')];
  }
  if (st === 'pan') {
    const P = X;
    if (!ps.length && P.pool.w < .5) {   // 空：①油 → ②火 → ③食材 の順に案内
      if (panOil(P) < .5 && !P.heat) return ['フライパン：①油を入れる', '下の「調味料」タブから油を入れよう。次に火をつけて温めるよ'];
      if (!P.heat) return ['フライパン：②火をつける', '下の「火力」を上げて、フライパンを温めよう'];
      if (P.T < 150) return [`フライパン：②温めています（${Math.round(P.T)}℃）`, '温まるまで少し待とう（150℃くらい）'];
      return [`フライパン：③食材を入れよう（${Math.round(P.T)}℃）`, '温まったよ。下の「食材」から入れよう'];
    }
    const egg = ps.find(p => p.ing === 'egg' && p.form === 'liquid' && p.look !== 'mix');
    const prog = p => p.form === 'liquid' && p.ing === 'egg' && typeof eggFry === 'function' ? eggFry(p) : STG_NOODLE.includes(p.ing) ? clamp(p.soft / .8, 0, 1) : clamp((p.maxCore - 20) / 52, 0, 1);
    const sl = ps.filter(p => p.form !== 'season'); const pr = sl.length ? Math.min(...sl.map(prog)) : 0;
    const burn = ps.some(p => p.brB > 1.0 || p.brT > 1.0);
    const word = burn ? '焦げそう' : pr >= 1 ? '焼けた' : pr >= .7 ? 'もう少し' : pr >= .25 ? '焼けてきた' : '生';
    const n5 = Math.min(5, Math.floor(pr * 5 + 1e-9)); let line = `${sl.length > 1 ? pieceName(sl[0]) + ' など' : names}：焼き具合 ${'■'.repeat(n5)}${'□'.repeat(5 - n5)} ${word}`;
    if (!P.heat) h.push('火がついていないよ。下の「火力」を上げよう');
    else if (P.T < 100) h.push('フライパンが温まるまで、少し待とう');
    if (burn) h.push('焦げそう！ 火を弱めるか「皿に盛る」');
    else if (ps.some(p => p.form === 'solid' && p.brB > .45 && p.brT < .15)) { line += '（裏返しどき）'; h.push('下が焼けてきたよ。上になぞると裏返せる'); }
    else if (egg && eggFry(egg) < 1) h.push('白身が固まるまで待とう');
    if (!h.length) h.push('上になぞると裏返す・中をぐるぐるなぞると炒める・ふちを持って手前にシュッと引くとあおる');
    const done = ps.length && ps.every(p => p.form === 'liquid' && p.ing === 'egg' ? eggFry(p) >= 1 : stgCooked(p));
    return [line, h.slice(0, 2).join('／'), done ? '焼けた！「皿に盛る」を押そう' : null];
  }
  if (st === 'pot') {
    const Q = X; const m = Q.pool.water > 15 ? `お湯 ${Math.round(Q.pool.water)}ml` : Q.oil > 120 ? `揚げ油 ${Math.round(Q.oil)}g` : '';
    if (!ps.length && !m && Q.pool.w < 2) return ['鍋：①水を入れる', '下の「調味料」タブから水を入れよう（「できること」から材料を出してもいいよ）'];
    if (!ps.length && Q.pool.water > 15 && !Q.heat) return [`鍋：②火をつける（お湯 ${Math.round(Q.pool.water)}ml）`, '下の「火力」を上げよう。じゃがいも・にんじんは、水から入れてもいいよ'];
    const prog = p => STG_NOODLE.includes(p.ing) ? clamp(p.soft / .8, 0, 1) : clamp((p.maxCore - 20) / 52, 0, 1);
    const sl = ps.filter(p => p.form !== 'season'); const pr = sl.length ? Math.min(...sl.map(prog)) : 0;
    const over = ps.some(p => STG_NOODLE.includes(p.ing) && p.soft > 1.4);
    const word = over ? 'ゆですぎ' : pr >= 1 ? '火が通った' : pr >= .7 ? 'もう少し' : pr >= .25 ? '煮えてきた' : '生';
    const n5 = Math.min(5, Math.floor(pr * 5 + 1e-9));
    const line = sl.length ? `${sl.length > 1 ? pieceName(sl[0]) + ' など' : names}：${ps.some(p => STG_NOODLE.includes(p.ing)) ? 'ゆで具合' : '煮え具合'} ${'■'.repeat(n5)}${'□'.repeat(5 - n5)} ${word}` : `鍋：${m || '煮汁'}`;
    if (!Q.heat) h.push('火がついていないよ。下の「火力」を上げよう');
    let msg = null;
    if (Q.pool.water > 15) {
      if (Q.pool.water < 200 && Q.heat) { h.push('お湯が減ってきたよ。「調味料」から水を足そう'); msg = 'お湯が減ってきた！ 水を足そう'; }
      if (Q.T < 97) h.push('沸くまで待とう（100℃）。フタをすると早いよ');
      else if (!ps.length) { h.push('沸いた！ パスタや葉物はここで入れよう'); msg = 'お湯が沸いた！ パスタや葉物はここで入れよう'; }
      if (over) h.push('ゆですぎかも！ 早めに「湯を切る」');
    } else if (Q.oil > 120) { if (Q.T < 160) h.push('170℃くらいになるまで待とう'); else if (!ps.length) { h.push('ちょうどいい温度。具を入れよう'); msg = '油が温まった！ 具を入れよう'; } }
    if (Q.scorch > 5) h.push('焦げ付いてきた！ 火を弱めて「かき混ぜる」');
    if (ps.length && ps.every(stgCooked)) msg = Q.pool.water > 15 && ps.some(p => p.ing === 'pasta') ? 'ゆであがった！「湯を切る」を押そう' : '火が通った！「取り出す」か「量って盛る」を押そう';
    if (!h.length) h.push('ぐるぐるなぞるとかき混ぜる');
    return [line, h.slice(0, 2).join('／'), msg];
  }
  if (st === 'oven') {
    const O = X;
    if (!ps.length) {   // 空：①温度を決めてつける → ②予熱 → ③入れる
      if (!O.on) return [`オーブン：①温度を決めてつける（設定 ${O.set}℃）`, '下の「設定温度」を動かして、「オーブンをつける」を押そう'];
      if (O.T < O.set - 15) return [`オーブン：②予熱中（${Math.round(O.T)}℃／${O.set}℃）`, '温まるまで待とう'];
      return ['オーブン：③食材を入れよう', '温まったよ。生地や型に入れたものを「→オーブン」で入れよう', '予熱できた！ 食材を入れよう'];
    }
    const prog = p => clamp((p.maxCore - 20) / 70, 0, 1);
    const pr = Math.min(...ps.map(prog)); const burn = ps.some(p => p.brT > 1 || p.brB > 1);
    const word = burn ? '焦げそう' : pr >= 1 ? '焼けた' : pr >= .7 ? 'もう少し' : pr >= .25 ? '焼けてきた' : '生';
    const n5 = Math.min(5, Math.floor(pr * 5 + 1e-9));
    const line = `${ps.length > 1 ? pieceName(ps[0]) + ' など' : names}：焼き具合 ${'■'.repeat(n5)}${'□'.repeat(5 - n5)} ${word}`;
    if (!O.on) h.push('オーブンが止まっているよ。「オーブンをつける」を押そう');
    else if (O.T < O.set - 15) h.push('入れると少し温度が下がるよ。そのまま焼こう');
    const done = ps.every(p => p.maxCore >= 90);
    if (burn) h.push('焦げそう！「皿に移す」か「オーブンを止める」');
    if (!h.length) h.push('タップで選ぶ・なぞって動かす');
    return [line, h.slice(0, 2).join('／'), burn ? '焦げそう！「皿に移す」か「オーブンを止める」' : done ? '焼けた！「皿に移す」を押そう' : null];
  }
  if (st === 'sushi') {
    if (!ps.length) return ['寿司台は空です', '酢飯（ボウルで作る）と、切り付けた刺身を「→寿司台」で入れよう'];
    const stg = p => p.sushi && p.sushi.stage; const press = X.mode === 'press';
    const roll = ps.find(p => stg(p) === 'rolling'); if (roll) { const n5 = Math.min(5, Math.floor((roll.sushi.roll || 0) * 5 + 1e-9)); return [`巻き寿司：巻いています ${'■'.repeat(n5)}${'□'.repeat(5 - n5)}`, '巻きすを上になぞって巻こう（3回くらい）']; }
    if (ps.some(p => stg(p) === 'log')) return ['巻き寿司：巻けた！', '選んで「切り分ける」を押そう'];
    const ball = ps.find(p => stg(p) === 'ball');
    if (ball) {
      const d = ball.sushi.dens || 0, t = ball.sushi.taps || 0; const n5 = Math.min(5, Math.floor(clamp(d / .62, 0, 1) * 5 + 1e-9));
      const word = d < .48 ? 'ゆるい' : d <= .76 ? 'ちょうどいい' : d <= .95 ? 'かため' : 'つぶれた';
      const bar = `握り具合 ${'■'.repeat(n5)}${'□'.repeat(5 - n5)} ${word}`;
      if (d < .48) return [`にぎり：②握ろう（${bar}）`, press ? 'シャリ玉を押し続けて握ろう' : '上の「指で」を「握る」にして、シャリ玉を押し続けよう'];
      if (t < 5) return [`にぎり：③形を整えよう（あと${5 - t}回）`, press ? 'シャリ玉を軽くタップして形を整えよう' : '「握る」にして、シャリ玉を軽くタップしよう'];
      if (!ps.some(p => !p.sushi && p.ing !== 'rice' && p.ing !== 'nori')) return ['にぎり：④ネタを用意しよう', 'まな板で魚をタップして「切り付け」を押そう。切れたら「移す」から寿司台に入れよう'];
      return ['にぎり：④ネタをのせよう', press ? '「動かす」にして、シャリ玉とネタを両方タップして「ネタをのせる」' : 'シャリ玉とネタを両方タップして選び、「ネタをのせる」'];
    }
    const done = ps.filter(p => p.sushi && !['ball', 'rolling', 'log'].includes(p.sushi.stage));
    if (done.length) return [`できた！ ${pieceName(done[0])}${done.length > 1 ? ` ほか${done.length - 1}個` : ''}`, '「→盛り付け」で皿へ。続けて作るなら「シャリを取る」'];
    if (!ps.some(p => shariOK(p))) return ['寿司台：酢飯がないよ', 'ボウルでご飯と酢を混ぜて、「→寿司台」で入れよう'];
    return ['にぎり：①シャリを取ろう', '「シャリを取る」で、にぎり1個分（15〜20g）を取ろう'];
  }
  if (st === 'plate') {
    const L = X; if (!ps.length && L.pool.w < 1) { L.tasted = false; return ['皿は空です', '各機材の「皿に盛る」で料理を移そう']; }
    const t = Math.round(dishTemp(L)); const cold = t < 45 && ps.some(p => p.maxCore > 70);
    if (typeof plateDone === 'function' && plateDone(L)) return ['盛り付け：②「提供する」', cold ? '冷めてきた…早めに「提供する」' : `${L.done.name}ができています。「提供する」で出そう`];
    if (!L.tasted) return ['盛り付け：①味見しよう', cold ? '冷めてきた…早めに「完成！」' : '「味見」で味をたしかめよう。なぞって動かすと並べられるよ'];
    return ['盛り付け：②仕上げて「完成！」', cold ? '冷めてきた…早めに「完成！」' : '味が足りなければ「調味料」から塩などをかけよう。できたら「完成！」'];
  }
  return null;
}
const _hudChipsS = hudChips;
hudChips = function (st) {
  let h = _hudChipsS.apply(this, arguments);
  if (STG[st]) { const r = stgStatus(st); if (r) h = `<div class="chip big" style="max-width:100%;white-space:normal;text-align:left;color:#ffd27a">${esc(r[0])}${r[1] ? `<br><span style="color:#f0dcc0;font-size:12px;font-weight:400">${esc(r[1])}</span>` : ''}</div>` + h; }
  return h;
};
// 「○○でできること」ボタン（機材の操作の先頭）
const _updateActionsS = updateActions;
updateActions = function () {
  const r = _updateActionsS.apply(this, arguments); const el = $('#kAct'); const st = UI.station;
  if (el && STG[st] && !el.querySelector('[data-a="stguide"]')) { const t = document.createElement('div'); t.innerHTML = actBtn('stguide', STG[st].title, { cls: 'pri' }); const bt = t.firstElementChild; bt.onclick = () => stgSheet(st); el.insertBefore(bt, el.firstChild); }
  return r;
};
// できたら次の手順（同じ知らせは、中身が変わるまで1回だけ）
let stgTold = {};
setInterval(() => { try {
  if (!S || UI.screen !== 'kitchen') return;
  for (const st of ['pan', 'pot', 'oven']) {
    const r = stgStatus(st); const X = K()[st]; const key = (X.pieces || []).map(p => p.id).join(',') + '|' + (r && r[2]);
    if (r && r[2]) { if (stgTold[st] !== key) { stgTold[st] = key; if (UI.station === st) { toast(r[2], 4500); if (typeof sfx === 'function') sfx('ding'); } else toast(`${ST_NAME[st]}：${r[2]}`, 4500); } }
    else if (stgTold[st] && !(r && r[2])) stgTold[st] = null;
  }
} catch (e) { } }, 800);
const _doActionS = doAction;
doAction = function (a) { if (a === 'stguide') return stgSheet(UI.station); return _doActionS.apply(this, arguments); };

// 盛り付けで味見したかを覚える（皿が空になると忘れる）
const _doTasteS = doTaste;
doTaste = function (st) { const r = _doTasteS.apply(this, arguments); if (st === 'plate' && K().plate) K().plate.tasted = true; return r; };

// 料理完成の画面が開いているあいだは、知らせを画面の中に小さく並べる（点数やボタンにかぶせない）
function resNotesBox() {
  const m = $('#modal'); const box = m && !m.hidden && m.querySelector('.box'); const e = box && box.querySelector('.eyebrow');
  if (!e || e.textContent !== '提供する料理') return null;
  let n = box.querySelector('.res-notes'); if (!n) { n = document.createElement('div'); n.className = 'res-notes'; n.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin:8px 0 4px'; box.firstElementChild.after(n); }
  return n;
}
function resNote(n, msg) { const d = document.createElement('div'); d.textContent = msg; d.style.cssText = 'font-size:12px;line-height:1.4;color:#f0dcc0;background:rgba(255,210,122,.1);border:1px solid rgba(255,210,122,.3);border-radius:8px;padding:5px 10px'; n.appendChild(d); }
const _toastRN = toast;
toast = function (msg) { const n = resNotesBox(); if (n) return resNote(n, msg); const r = _toastRN.apply(this, arguments); const l = $('#toast').lastElementChild; if (l) l.dataset.t = Date.now(); return r; };
const _modalRN = modal;
modal = function () { const b = _modalRN.apply(this, arguments); const n = resNotesBox(); if (n) { const t = $('#toast'); for (const d of [...t.children]) { if (Date.now() - (+d.dataset.t || 0) < 1500 && !/皿に盛った|へ$/.test(d.textContent)) resNote(n, d.textContent); d.remove(); } } return b; };
