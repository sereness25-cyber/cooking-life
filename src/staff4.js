/* =========================================================
   COOKING LIFE — スタッフ（4）
   ① 新しい能力：経理・人事・農場・牧場・釣り・採取。担当にすると毎日その仕事をする
      ・農場：水やり・害虫とり・収穫　・釣り：魚を釣ってくる　・採取：山や海で食材を集める
      ・経理：毎日の支払いを見直して、お金が少し浮く　・人事：ほかのスタッフのやる気と疲れ、応募者の腕
      ・牧場は、いままでの「飼育技術」（s.husb）をそのまま使う
   ② 研修：何日か研修に出る。そのあいだは休みあつかいで働けない。戻ると能力が1上がる
   ③ レシピ指導：1人前の食材と1時間を使う。むずかしい料理ほど、何度も教えるほど上がりにくい
   ④ スタッフの画面：一覧はカード、くわしくはタブ（能力｜担当・役割｜育てる｜給与・シフト）
   数値は仮
   ========================================================= */
const SF4_ROLES = { all: 'なんでも', prep: '下処理', heat: '加熱', plate: '盛り付け', hall: 'ホール' };
const SF4_SK = [['acct', '経理'], ['hr', '人事'], ['farm', '農場'], ['ranch', '牧場'], ['fish', '釣り'], ['forage', '採取']];
const SF4_COOK = [['knife', '包丁'], ['heat', '火加減'], ['taste', '味覚'], ['plate', '盛り付け']];
const SF4_ASG = [['', 'キッチン', 'お店で料理・接客'], ['farm', '農場', '水やり・収穫'], ['ranch', '牧場', '動物の世話'], ['aqua', '養殖場', '魚の世話'], ['fish', '釣り', '魚を釣ってくる'],
  ['forage', '採取', '山や海で集める'], ['factory', '工場', '製品をつくる'], ['acct', '経理', '支払いを見直す'], ['hr', '人事', 'みんなの調子を整える']];
const SF4_ASGK = { farm: 'farm', ranch: 'ranch', aqua: 'ranch', fish: 'fish', forage: 'forage', acct: 'acct', hr: 'hr' };   // 担当 → 使う能力
function sf4Init(s) {
  if (!s.sk2) { const R = mulberry(hashStr('sk2:' + s.id + ':' + s.name)); s.sk2 = {}; for (const [k] of SF4_SK) if (k !== 'ranch') s.sk2[k] = 1 + Math.floor(R() * 5); }
  if (!s.husb) s.husb = Math.round(2 + Math.random() * 5);
  return s;
}
function sf4Lv(s, k) { sf4Init(s); return k === 'ranch' ? (s.husb || 1) : (s.sk2[k] || 1); }
function sf4Add(s, k, v) { sf4Init(s); if (k === 'ranch') s.husb = Math.min(10, (s.husb || 1) + v); else s.sk2[k] = Math.min(10, (s.sk2[k] || 1) + v); }
function sf4AsgName(k) { const a = SF4_ASG.find(x => x[0] === (k || '')); return k === 'train' ? '研修中' : a ? a[1] : 'キッチン'; }
function sf4Training(s) { return !!(s.train && s.assign === 'train'); }

/* ---------- ① 担当の仕事（1日を終えるとき） ---------- */
function sf4Workers(k) { return S.staff.filter(s => s.assign === k && !sf4Training(s) && (s.fatigue || 0) < 90 && (typeof sf3Working !== 'function' || sf3Working(s))); }
function sf4Work() {
  const out = [];
  const grow = s => s.growth || 1;
  // 農場
  for (const s of sf4Workers('farm')) {
    const lv = sf4Lv(s, 'farm'); const F = farmState(); let w = 0, pe = 0; const got = {};
    F.plots.forEach((p, i) => {
      if (!p.crop) return; const c = CROPS[p.crop];
      if (p.grow >= c.days) {
        const q = clamp(Math.round(1 + p.care / 25 + lv * .1 + (c.seasons.includes(season()) ? .5 : -.5)), 1, 5);
        const amt = Math.max(1, Math.round(lerp(c.yield[0], c.yield[1], Math.random()) * (.7 + p.care / 200)));
        invAdd(p.crop, amt, q, 100); S.seen[p.crop] = 1; got[p.crop] = (got[p.crop] || 0) + amt; F.plots[i] = { crop: null }; return;
      }
      if (p.watered !== S.day) { p.watered = S.day; w++; }
      p.care = Math.min(100, (p.care || 0) + 2 + lv * .4);
      if (p.pest && Math.random() < .5 + lv * .06) { p.pest = 0; pe++; }
    });
    const hv = Object.entries(got).map(([id, a]) => `${ING[id].name} ${a}${ING[id].unit}`);
    out.push(`${s.name}（農場）：` + ([w ? `水やり ${w}区画` : '', pe ? `害虫とり ${pe}区画` : '', hv.length ? `収穫 ${hv.join('・')}` : ''].filter(Boolean).join('・') || '畑に作物がありません'));
    s.fatigue = Math.min(100, (s.fatigue || 0) + 10); sf4Add(s, 'farm', .06 * grow(s));
  }
  // 釣り
  for (const s of sf4Workers('fish')) {
    const lv = sf4Lv(s, 'fish'); const sea = season(); const spots = ['pier'].concat(lv >= 4 ? ['rocks'] : [], ['river']);
    const n = 1 + Math.floor(lv / 3) + (Math.random() < (lv % 3) / 3 ? 1 : 0); const got = [];
    for (let i = 0; i < n; i++) {
      if (Math.random() > .55 + lv * .04) continue;
      const FL = fishList(spots[(Math.random() * spots.length) | 0]), tot = FL.reduce((a, b) => a + b[1], 0); let f = FL[0][0]; const r = Math.random() * tot; let acc = 0; for (const [id, p] of FL) { acc += p; if (r <= acc) { f = id; break; } }
      const st = FISHSTAT[f]; const wt = Math.round(lerp(st.size[0], st.size[1], Math.pow(Math.random(), 1.6 - lv * .05)));
      const q = clamp(Math.round(2.5 + lv * .2 + Math.random()), 2, 5); const l = invAdd(f, ING[f].unit === 'g' ? wt : 1, q, 100); l.wt = wt; S.seen[f] = 1; got.push(`${ING[f].name}（${wt}g）`);
    }
    out.push(`${s.name}（釣り）：` + (got.length ? got.join('・') : '今日は釣れませんでした'));
    s.fatigue = Math.min(100, (s.fatigue || 0) + 10); sf4Add(s, 'fish', .06 * grow(s));
  }
  // 採取
  for (const s of sf4Workers('forage')) {
    const lv = sf4Lv(s, 'forage'); const locs = Object.keys(FORAGE); const L = FORAGE[locs[(Math.random() * locs.length) | 0]]; const items = L.items[season()] || [];
    const n = 2 + Math.floor(lv / 3); const got = {};
    for (let i = 0; i < n && items.length; i++) {
      const id = items[(Math.random() * items.length) | 0]; const I = ING[id]; if (!I) continue;
      const amt = I.unit === 'g' ? (id === 'asari' ? 150 : id === 'wakame' ? 60 : 15) : 1 + ((Math.random() * 3) | 0);
      invAdd(id, amt, 3 + (Math.random() < .2 + lv * .04 ? 1 : 0), 100); S.seen[id] = 1; got[id] = (got[id] || 0) + amt;
    }
    const g = Object.entries(got).map(([id, a]) => `${ING[id].name} ${a}${ING[id].unit}`);
    out.push(`${s.name}（採取・${L.name}）：` + (g.length ? g.join('・') : '何も見つかりませんでした'));
    s.fatigue = Math.min(100, (s.fatigue || 0) + 10); sf4Add(s, 'forage', .06 * grow(s));
  }
  // 経理：今日の支払い（給与・維持費）の一部が浮く
  for (const s of sf4Workers('acct')) {
    const lv = sf4Lv(s, 'acct'); const E = ENVS[S.env] || {};
    const cost = S.staff.reduce((a, x) => a + (x.wage || 0), 0) + (E.upkeep || 0) + (S.rest.owned && S.env !== 'rest' ? 1500 : 0);
    const back = Math.round(cost * Math.min(.15, lv * .015));
    if (back > 0) { S.money += back; out.push(`${s.name}（経理）：支払いを見直して ${yen(back)} 浮きました`); } else out.push(`${s.name}（経理）：今日は見直せる支払いがありませんでした`);
    s.fatigue = Math.min(100, (s.fatigue || 0) + 8); sf4Add(s, 'acct', .06 * grow(s));
  }
  // 人事：ほかのスタッフのやる気が上がり、疲れが少し取れる
  for (const s of sf4Workers('hr')) {
    const lv = sf4Lv(s, 'hr'); const L = S.staff.filter(x => x !== s);
    for (const x of L) { x.motiv = Math.min(100, (x.motiv || 60) + .5 + lv * .25); x.fatigue = Math.max(0, (x.fatigue || 0) - lv * .8); }
    out.push(`${s.name}（人事）：${L.length ? `${L.length}人の調子を整えました（やる気が上がり、疲れが少し取れます）` : 'ほかのスタッフがいません'}`);
    s.fatigue = Math.min(100, (s.fatigue || 0) + 8); sf4Add(s, 'hr', .06 * grow(s));
  }
  // 担当なのに働かなかった人
  for (const x of S.staff) if (['farm', 'fish', 'forage', 'acct', 'hr'].includes(x.assign) && !sf4Workers(x.assign).includes(x)) out.push(`${x.name}（${sf4AsgName(x.assign)}）：${(x.fatigue || 0) >= 90 ? '疲れすぎていて、仕事ができませんでした' : '今日は休みでした'}`);
  return out;
}
// 人事の担当がいると、応募者の腕が少し良くなる
const _makeApplicantSF4 = makeApplicant;
makeApplicant = function (kind) {
  const a = _makeApplicantSF4.apply(this, arguments); sf4Init(a);
  const h = S.staff.filter(s => s.assign === 'hr').map(s => sf4Lv(s, 'hr')); const lv = h.length ? Math.max(...h) : 0;
  if (lv) { for (const k in a.sk) if (Math.random() < lv * .06) a.sk[k] = Math.min(10, a.sk[k] + 1); for (const k in a.sk2) if (Math.random() < lv * .06) a.sk2[k] = Math.min(10, a.sk2[k] + 1); }
  return a;
};

/* ---------- ② 研修 ---------- */
function sf4TrainCost(lv) { return 2000 + lv * 1500; }
function sf4TrainDays(lv) { return 2 + Math.floor(lv / 4); }
function sf4CurLv(s, k) { return SF4_COOK.some(x => x[0] === k) ? s.sk[k] : sf4Lv(s, k); }
function sf4KeyName(k) { return (SF4_COOK.concat(SF4_SK).find(x => x[0] === k) || [k, k])[1]; }
function sf4StartTrain(s, k) {
  if (sf4Training(s)) return toast(`${s.name}は研修中です`);
  const lv = sf4CurLv(s, k); if (lv >= 10) return toast('もう最高の腕前です');
  const cost = sf4TrainCost(lv), days = sf4TrainDays(lv); if (S.money < cost) return toast('所持金が足りません');
  confirmBox(`${s.name}を「${sf4KeyName(k)}」の研修に出しますか？\n${yen(cost)}・${days}日間（そのあいだは休みになり、働けません）`, '研修に出す', () => {
    S.money -= cost; s.train = { k, until: S.day + days, from: lv }; s.trainPrev = s.assign || null; s.assign = 'train';
    HR().today[s.id] = { off: true, train: true }; s.log = s.log || []; s.log.unshift(`${S.day}日目 研修へ（${sf4KeyName(k)}）`);
    toast(`${s.name}が${days}日間の研修に出かけました`); save(); render();
  });
}
function sf4FinishTrain(s) {
  const k = s.train.k; const before = sf4CurLv(s, k);
  if (SF4_COOK.some(x => x[0] === k)) { s.sk[k] = Math.min(10, s.sk[k] + 1); s.xp[k] = 0; } else sf4Add(s, k, 1);
  const after = sf4CurLv(s, k); s.assign = s.trainPrev || null; delete s.train; delete s.trainPrev;
  s.log = s.log || []; s.log.unshift(`${S.day}日目 研修から戻った（${sf4KeyName(k)} ${Math.floor(before)}→${Math.floor(after)}）`);
  return `${s.name}が研修から戻りました（${sf4KeyName(k)} ${Math.floor(before)} → ${Math.floor(after)}）`;
}
const _rollAttendanceSF4 = rollAttendance;
rollAttendance = function () {
  const r = _rollAttendanceSF4.apply(this, arguments);
  S.sf4Back = S.sf4Back || [];
  for (const s of S.staff) {
    if (!sf4Training(s)) continue;
    if (S.day >= s.train.until) { S.sf4Back.push(sf4FinishTrain(s)); continue; }
    HR().today[s.id] = { off: true, train: true };
  }
  return r;
};

/* ---------- 1日を終える ---------- */
const _endDaySF4 = endDay;
endDay = function () {
  let work = []; try { work = sf4Work(); } catch (e) { console.warn(e); }
  const r = _endDaySF4.apply(this, arguments);
  const back = (S.sf4Back || []).splice(0); const all = work.concat(back);
  S.sf4Last = { day: S.day - 1, lines: all };
  if (all.length) {
    const box = document.querySelector('#modal .box'); const ok = box && box.querySelector('[data-x=ok]');
    const html = `<div class="sf4-day"><h4>スタッフの仕事</h4>${all.map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
    if (ok) (ok.closest('.row') || ok).insertAdjacentHTML('beforebegin', html); else toast(all.join('\n'), 5000);
  }
  save(); return r;
};

/* ---------- ③ レシピ指導 ---------- */
function sf4Need(r) {
  return (r.ings || []).filter(x => ING[x.id] && !ING[x.id].free && x.g > 0).map(x => { const I = ING[x.id]; return { id: x.id, g: x.g, amt: I.unit === 'g' || I.unit === 'ml' ? x.g : x.g / (I.unitW || 1) }; });
}
function sf4Miss(r) { return sf4Need(r).filter(n => ccHave(n.id) < n.g * .999).map(n => ING[n.id].name); }
function sf4TeachGain(s, r) {
  const m = (s.mastery || {})[r.uid] || 0; const n = sf4Need(r).length; const diff = 1 + Math.max(0, n - 3) * .12 + Math.min(10, (r.steps || []).length) * .04;
  return Math.min(1 - m, .3 * (s.growth || 1) * (1 + s.sk.knife * .03) * (1 - m * .6) / diff);
}
function sf4Teach(s, r) {
  if (sf4Training(s)) return toast(`${s.name}は研修中です`);
  if ((s.fatigue || 0) > 85) return toast(`${s.name}は疲れています`);
  s.mastery = s.mastery || {}; if ((s.mastery[r.uid] || 0) >= 1) return toast('もう完全に覚えています');
  const miss = sf4Miss(r); if (miss.length) return toast(`食材が足りません：${miss.slice(0, 4).join('・')}`, 3500);
  for (const n of sf4Need(r)) invTake(n.id, n.amt);
  const g = sf4TeachGain(s, r); s.mastery[r.uid] = Math.min(1, (s.mastery[r.uid] || 0) + g);
  s.fatigue = Math.min(100, (s.fatigue || 0) + 10); s.xp.heat += 6; s.xp.plate += 4; staffLevelUp(s); S.min += 60;
  toast(`${s.name}に${r.name}を作って見せました（習熟度 ${Math.round(s.mastery[r.uid] * 100)}%・1時間）`, 3500); save(); renderTop(); render();
}

/* ---------- ④ スタッフの画面 ---------- */
function sf4Bar(n, v, sub) { return `<div class="sf4-b"><small>${n}</small><i><em style="width:${Math.min(100, v * 10)}%"></em></i><b>${Math.floor(v)}</b>${sub ? `<span>${sub}</span>` : ''}</div>`; }
function sf4Cond(n, v, col) { return `<div class="sf4-c"><small>${n}</small><i><em style="width:${clamp(v, 0, 100)}%;background:${col}"></em></i><b>${Math.round(v)}</b></div>`; }
function sf4TabAbility(s) {
  const asgK = SF4_ASGK[s.assign];
  return `<h4 class="sf4-h">料理の腕</h4><div class="sf4-bars">${SF4_COOK.map(([k, n]) => sf4Bar(n, s.sk[k])).join('')}</div>
  <h4 class="sf4-h">仕事の腕</h4><div class="sf4-bars">${SF4_SK.map(([k, n]) => sf4Bar(n, sf4Lv(s, k), asgK === k ? '担当中' : '')).join('')}</div>
  <p class="sf4-note">仕事の腕は、その担当にして働くと少しずつ上がります。研修でも上げられます。</p>
  <h4 class="sf4-h">今の調子</h4><div class="sf4-conds">${sf4Cond('疲れ', s.fatigue || 0, '#f0a0b0')}${sf4Cond('体調', s.health == null ? 90 : s.health, '#7cc483')}${sf4Cond('やる気', s.motiv == null ? 70 : s.motiv, '#f2c063')}${sf4Cond('人間関係', s.rel == null ? 60 : s.rel, '#88bbff')}</div>
  <p class="sf4-note">相性：${S.staff.filter(o => o.id !== s.id).map(o => `${esc(o.name)} ${compat(s, o) > .6 ? '◎' : compat(s, o) > .35 ? '○' : '△'}`).join('・') || 'ほかのスタッフはいません'}</p>`;
}
function sf4TabAssign(s) {
  const tr = sf4Training(s);
  return `<h4 class="sf4-h">担当（どこで働くか）</h4>${tr ? `<p class="sf4-note">研修中です。戻ってきたら、前の担当（${sf4AsgName(s.trainPrev)}）に戻ります。</p>` : ''}
  <div class="sf4-asg">${SF4_ASG.map(([k, n, d]) => { const sk = SF4_ASGK[k]; return `<button class="sf4-ab${(s.assign || '') === k ? ' on' : ''}" data-sf4a="${k}" ${tr ? 'disabled' : ''}><b>${n}</b><small>${d}</small>${sk ? `<em>腕前 ${Math.floor(sf4Lv(s, sk))}</em>` : ''}</button>`; }).join('')}</div>
  <h4 class="sf4-h">キッチンでの役割</h4><div class="sf4-row">${Object.entries(SF4_ROLES).map(([k, n]) => `<button class="btn sm ${s.role === k ? 'on' : ''}" data-sf4r="${k}">${n}</button>`).join('')}</div>
  <p class="sf4-note">役割は、担当が「キッチン」のときに使います。</p>`;
}
function sf4TabGrow(s) {
  const tr = sf4Training(s);
  const teach = S.recipes.filter(r => !r.drink).slice(0, 12);
  const trRow = ([k, n]) => { const lv = sf4CurLv(s, k); const max = lv >= 10; return `<button class="sf4-tb" data-sf4tr="${k}" ${tr || max ? 'disabled' : ''}><b>${n} ${Math.floor(lv)}</b><small>${max ? '最高の腕前' : `${yen(sf4TrainCost(lv))}・${sf4TrainDays(lv)}日`}</small></button>`; };
  return `<h4 class="sf4-h">研修に出す</h4>
  ${tr ? `<div class="sf4-trnow">研修中：${sf4KeyName(s.train.k)}（あと${Math.max(1, s.train.until - S.day)}日）</div>` : '<p class="sf4-note">研修に出すと、そのあいだは休みになり働けません。戻ってくると、その腕前が1上がります。</p>'}
  <div class="sf4-tg">${SF4_COOK.map(trRow).join('')}</div><div class="sf4-tg">${SF4_SK.map(trRow).join('')}</div>
  <h4 class="sf4-h">レシピ指導</h4><p class="sf4-note">自分で作って見せます。1人前の食材と1時間を使います。むずかしい料理ほど、何度も教えるほど、覚えるのに時間がかかります。</p>
  ${teach.length ? `<div class="sf4-rl">${teach.map(r => { const m = (s.mastery || {})[r.uid] || 0; const miss = sf4Miss(r); const done = m >= 1;
    return `<div class="sf4-rc"><div class="sf4-rt"><b>${esc(r.name)}</b><i><em style="width:${Math.round(m * 100)}%"></em></i><small>${done ? '完全に覚えました' : miss.length ? `足りない：${esc(miss.slice(0, 3).join('・'))}` : `1回で 約+${Math.round(sf4TeachGain(s, r) * 100)}%`}</small></div><span class="sf4-rp">${Math.round(m * 100)}%</span><button class="btn sm ${!miss.length && !done ? 'pri' : ''}" data-sf4te="${r.uid}" ${tr || done || miss.length ? 'disabled' : ''}>教える</button></div>`; }).join('')}</div>`
    : '<p class="sf4-note">マイレシピがまだありません。キッチンで料理を作ってレシピに保存すると、教えられるようになります。</p>'}`;
}
function sf4Status(s) { const t = (HR().today || {})[s.id] || {}; return sf4Training(s) ? ['研修中', 'tr'] : t.off ? ['休み', ''] : t.absent ? ['欠勤', 'bad'] : ['出勤', 'ok']; }
function sf4OpenSheet(s, hrBox, fire) {
  const tab = (UI.sf4Tab && UI.sf4Tab[s.id]) || 'ab';
  openSheet('staff:' + s.id, s.name, body => {
    body.innerHTML = `<div class="sf4-top"><span class="pill ${sf4Status(s)[1]}">${sf4Status(s)[0]}</span><span class="pill">${esc(s.title || '一般スタッフ')}</span><span class="pill">担当：${sf4AsgName(s.assign)}</span></div>
    <div class="sf4-tabs">${[['ab', '能力'], ['as', '担当・役割'], ['gr', '育てる'], ['pay', '給与・シフト']].map(([k, n]) => `<button data-sf4t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="sf4-pane"></div>`;
    const pane = body.querySelector('.sf4-pane');
    if (tab === 'ab') pane.innerHTML = sf4TabAbility(s);
    else if (tab === 'as') pane.innerHTML = sf4TabAssign(s);
    else if (tab === 'gr') pane.innerHTML = sf4TabGrow(s);
    else { if (hrBox) pane.appendChild(hrBox); if (fire) { const d = document.createElement('div'); d.className = 'sf4-fire'; d.innerHTML = '<p class="sf4-note">契約を終えると、このスタッフはお店をやめます。</p>'; d.appendChild(fire); pane.appendChild(d); } }
    body.querySelectorAll('[data-sf4t]').forEach(b => b.onclick = () => { UI.sf4Tab = UI.sf4Tab || {}; UI.sf4Tab[s.id] = b.dataset.sf4t; sf4OpenSheet(s, hrBox, fire); });
    body.querySelectorAll('[data-sf4a]').forEach(b => b.onclick = () => { const k = b.dataset.sf4a || null; s.assign = k; if (k === 'factory' && !s.frole) s.frole = 'prod'; toast(`${s.name}を${sf4AsgName(k)}の担当にしました`); save(); render(); });
    body.querySelectorAll('[data-sf4r]').forEach(b => b.onclick = () => { s.role = b.dataset.sf4r; save(); render(); });
    body.querySelectorAll('[data-sf4tr]').forEach(b => b.onclick = () => sf4StartTrain(s, b.dataset.sf4tr));
    body.querySelectorAll('[data-sf4te]').forEach(b => b.onclick = () => { const r = S.recipes.find(x => String(x.uid) === b.dataset.sf4te); if (r) sf4Teach(s, r); });
  }, { icon: '👤', sub: `${s.age}歳・${s.trait || ''}`, cls: 'wide' });
}
uxStaff = function (scr) {
  const sec = scr.querySelector('.section'); if (!sec) return;
  sec.querySelectorAll('.list > .card').forEach(c => {
    const ex = c.children[1]; if (!ex) return; const r = ex.querySelector('[data-role]'); if (!r) return; const id = r.dataset.role.split(':')[0];
    const s = S.staff.find(x => x.id === +id); if (!s) return; sf4Init(s); ex.remove();
    const hrBox = ex.querySelector('.hr-box');
    const fire = [...c.querySelectorAll('button')].find(b => /契約終了/.test(b.textContent)) || null;
    const st = sf4Status(s); const asgK = SF4_ASGK[s.assign];
    c.classList.add('sf4-card');
    c.innerHTML = `<div class="sf4-ch"><div class="sf4-av">${esc((s.name || '?').slice(0, 1))}</div><div class="sf4-nm"><b>${esc(s.name)}</b><small>${s.age}歳・${esc(s.trait || '')}・${esc(s.title || '一般スタッフ')}</small></div><span class="pill ${st[1]}">${st[0]}</span></div>
      <div class="sf4-cl"><span class="sf4-asgp">${sf4AsgName(s.assign)}${sf4Training(s) ? `（${sf4KeyName(s.train.k)}・あと${Math.max(1, s.train.until - S.day)}日）` : asgK ? `・腕前 ${Math.floor(sf4Lv(s, asgK))}` : ''}</span>
      <span class="sf4-mini">疲れ <b class="${(s.fatigue || 0) >= 70 ? 'w' : ''}">${Math.round(s.fatigue || 0)}</b>・やる気 <b>${Math.round(s.motiv == null ? 70 : s.motiv)}</b></span></div>
      <div class="sf4-bars sm">${SF4_COOK.map(([k, n]) => sf4Bar(n, s.sk[k])).join('')}</div>
      <button class="btn pri sf4-open" data-uxs="${s.id}">くわしく見る・育てる</button>`;
    const open = () => sf4OpenSheet(s, hrBox, fire);
    c.querySelector('[data-uxs]').onclick = open;
    if (UX.sheet && UX.sheet.key === 'staff:' + s.id) open();
    else { const sk = UX.stack.find(x => x.key === 'staff:' + s.id); if (sk) sk.build = null; }
  });
  // 前の日のスタッフの仕事
  if (S.sf4Last && S.sf4Last.lines && S.sf4Last.lines.length && S.sf4Last.day === S.day - 1 && !scr.querySelector('.sf4-last')) {
    sec.insertAdjacentHTML('beforebegin', `<div class="sf4-day sf4-last"><h4>きのうのスタッフの仕事</h4>${S.sf4Last.lines.map(t => `<p>${esc(t)}</p>`).join('')}</div>`);
  }
};

document.head.insertAdjacentHTML('beforeend', `<style>
.sf4-card{display:flex;flex-direction:column;gap:8px}
.sf4-ch{display:flex;align-items:center;gap:10px}.sf4-av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:18px;color:#3a1d05;background:linear-gradient(180deg,#ffe2a0,#de9330);flex:none}
.sf4-nm{flex:1;min-width:0;display:flex;flex-direction:column}.sf4-nm b{font-size:16px}.sf4-nm small{font-size:11px;color:#bba27a}
.sf4-cl{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px}.sf4-asgp{color:#ffd88a;font-weight:700}.sf4-mini{color:#bba27a}.sf4-mini b{color:#f6ead6}.sf4-mini b.w{color:#ff9a8a}
.pill.tr{background:#3a3a6a;color:#d8d8ff}
.sf4-bars{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}.sf4-bars.sm{grid-template-columns:repeat(4,1fr);gap:4px 8px}
.sf4-b{display:grid;grid-template-columns:1fr auto;gap:2px 6px;align-items:center}.sf4-b small{font-size:11px;color:#bba27a}.sf4-b b{font-size:13px;color:#f6ead6}
.sf4-b i{grid-column:1/3;display:block;height:6px;border-radius:3px;background:#160e09;overflow:hidden}.sf4-b em{display:block;height:100%;background:linear-gradient(90deg,#c98a2e,#f2c063)}
.sf4-b span{grid-column:1/3;font-size:10px;color:#9fd07a}
.sf4-open{width:100%}
.sf4-pane{min-height:58dvh}
.sf4-top{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.sf4-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;border-radius:12px;background:#170e07;margin-bottom:10px;position:sticky;top:0;z-index:2}
.sf4-tabs button{border:none;border-radius:9px;padding:9px 2px;font-size:13px;font-weight:700;color:#c9b08a;background:transparent;cursor:pointer}
.sf4-tabs button.on{color:#3a1d05;background:linear-gradient(180deg,#ffe2a0,#f2b552 55%,#de9330)}
.sf4-h{margin:12px 0 6px;color:#f2c46a;font-size:14px}.sf4-h:first-child{margin-top:2px}
.sf4-note{margin:6px 0;font-size:12px;color:#bba27a;line-height:1.6}
.sf4-conds{display:flex;flex-direction:column;gap:6px}.sf4-c{display:grid;grid-template-columns:64px 1fr 30px;gap:8px;align-items:center}.sf4-c small{font-size:12px;color:#bba27a}.sf4-c b{font-size:13px;text-align:right}
.sf4-c i{display:block;height:8px;border-radius:4px;background:#160e09;overflow:hidden}.sf4-c em{display:block;height:100%}
.sf4-asg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.sf4-ab{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px;border-radius:10px;border:1.5px solid #8a6435;background:linear-gradient(180deg,#3a2716,#22160e);color:#f6ead6;cursor:pointer;text-align:left;min-height:64px}
.sf4-ab b{font-size:14px}.sf4-ab small{font-size:10px;color:#bba27a;line-height:1.3}.sf4-ab em{font-style:normal;font-size:10px;color:#ffd88a}
.sf4-ab.on{border-color:#ffd27a;background:linear-gradient(180deg,#6a4518,#3a240e);box-shadow:0 0 0 2px rgba(255,210,122,.35)}.sf4-ab:disabled{opacity:.5}
.sf4-row{display:flex;flex-wrap:wrap;gap:6px}
.sf4-tg{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:6px}
.sf4-tb{display:flex;flex-direction:column;align-items:flex-start;padding:8px 10px;border-radius:10px;border:1.5px solid #8a6435;background:linear-gradient(180deg,#3a2716,#22160e);color:#f6ead6;cursor:pointer;text-align:left}
.sf4-tb b{font-size:13px}.sf4-tb small{font-size:11px;color:#ffd88a}.sf4-tb:disabled{opacity:.45}
.sf4-trnow{padding:10px;border-radius:10px;background:#2c2c55;color:#e0e0ff;font-weight:700;margin-bottom:8px}
.sf4-rl{display:flex;flex-direction:column;gap:6px}.sf4-rc{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.05)}
.sf4-rt{display:flex;flex-direction:column;gap:3px;min-width:0}.sf4-rt b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf4-rt small{font-size:10.5px;color:#bba27a}
.sf4-rt i{display:block;height:5px;border-radius:3px;background:#160e09;overflow:hidden}.sf4-rt em{display:block;height:100%;background:#9fd07a}.sf4-rp{font-weight:800;color:#ffd88a;font-size:14px}
.sf4-fire{margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,220,160,.15)}
.sf4-day{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(159,208,122,.08);border:1px solid rgba(159,208,122,.35)}.sf4-day h4{margin:0 0 4px;color:#b8e090;font-size:13px}.sf4-day p{margin:2px 0;font-size:12px;line-height:1.5}
</style>`);
