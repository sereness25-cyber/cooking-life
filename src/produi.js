/* =========================================================
   COOKING LIFE — 牧場・養殖場 画面（モックアップのイラストを使用）
   ========================================================= */
RFAC.beehive = { name: '養蜂施設', price: 40000, opt: 1, note: '毎日ハチミツがとれます（春と夏に多く、冬は少なめ）' };
const pctBox = (b, W, H, ox = 0, oy = 0) => `left:${(b[0] - ox) / W * 100}%;top:${(b[1] - oy) / H * 100}%;width:${(b[2] - b[0]) / W * 100}%;height:${(b[3] - b[1]) / H * 100}%`;
// honey & petting hooks into the daily update
const _ranchDayPU = ranchDay;
ranchDay = function () {
  const R = ranchState();
  for (const a of R.animals) if (a.petDay === S.day) a.stress = Math.max(0, (a.stress || 0) - 10);
  const n = _ranchDayPU();
  if (R.fac.beehive) R.honey = Math.min(600, (R.honey || 0) + ({ 春: 70, 夏: 90, 秋: 45, 冬: 10 }[season()]) * (R.fac.beehive.lv || 1) * (S.weather === '雨' ? .5 : 1));
  return n || [];
};
function collectHoney(auto) {
  const R = ranchState(); const g = Math.round(R.honey || 0); if (g < 1) { if (!auto) toast('ハチミツはまだ溜まっていません'); return; }
  PTX.nextInd = { no: `H-${S.day}`, breed: `${season()}の百花蜜`, grade: '—', origin: '自家牧場', fatMul: 1, tenderMul: 1, sex: '—', day: S.day, farm: 1 };
  invAdd('honey', g, 4, 100, 'room'); PTX.nextInd = null; R.honey = 0; prodLog({ kind: 'egg', name: 'ハチミツ', qty: `${g}g` });
  if (!auto) { S.min += 15; addSpec('ranch', 2); toast(`ハチミツ ${g}g を採った`); }
}
function shearAll() { const R = ranchState(); let v = 0, n = 0; for (const a of R.animals) if (RSP[a.sp].wool && (a.wool || 0) >= 3) { v += Math.round(a.wool * 800); a.wool = 0; n++; } if (!n) return toast('刈れる羊毛がありません'); S.money += v; S.min += n * 10; prodLog({ kind: 'meat', name: '羊毛', qty: `${n}頭分`, info: `販売 ${yen(v)}` }); toast(`羊毛を${n}頭分刈って販売 ${yen(v)}`); }

/* ---------- ranch ---------- */
const RN_W = 850, RN_H = 793, RN_OY = 445;
const RN_HOUSE = { cowshed: [660, 680, 820, 760, '牛舎', '🐄'], sheepfold: [675, 880, 835, 955, '羊小屋', '🐑'], henhouse: [275, 905, 440, 975, '鶏小屋', '🐓'], pigsty: [668, 1100, 832, 1172, '豚小屋', '🐖'], beehive: [190, 1125, 352, 1195, '養蜂施設', '🍯'] };
const RN_BUB = { milk: [553, 640, 638, 728], egg: [286, 803, 364, 892], wool: [588, 843, 664, 932], honey: [218, 1033, 299, 1122], meat: [608, 1018, 692, 1107] };
const RN_SIDE = [['shop', 525], ['feed', 655], ['breed', 785], ['book', 915]];
renderRanch = function (el) {
  const R = ranchState(); const A = R.animals;
  const milk = A.reduce((a, x) => a + (x.milkPend || 0), 0), egg = A.reduce((a, x) => a + (x.eggPend || 0), 0), wool = A.filter(x => RSP[x.sp].wool && (x.wool || 0) >= 3).length, honey = Math.round(R.honey || 0);
  const meatReady = A.filter(x => stageOf(x) >= (RSP[x.sp].meatStage || 2) && !RSP[x.sp].quail && x.w >= RSP[x.sp].breeds[x.breed].maxW * .8);
  const capAll = ['cowshed', 'pigsty', 'henhouse', 'sheepfold'].reduce((a, h) => a + houseCap(h), 0);
  const hungry = A.filter(x => x.fedDay !== S.day), thirsty = R.fac.autowater ? [] : A.filter(x => x.waterDay !== S.day), pet = A.filter(x => x.petDay !== S.day), sick = A.filter(x => x.sick);
  const grow = A.filter(x => { const st = RSP[x.sp].stages; const s = stageOf(x); return s < 3 && st[s + 1] - x.age === 1; });
  const houseLab = h => { const [x0, y0, x1, y1, nm, em] = RN_HOUSE[h]; const F = R.fac[h]; const box = pctBox([x0, y0, x1, y1], RN_W, RN_H, 0, RN_OY);
    if (!F) return `<button class="rn-lab off" style="${box}" data-rn="build:${h}"><b>${nm}</b><small>未建設・${yen(RFAC[h].price)}</small></button>`;
    const info = h === 'beehive' ? `🐝 巣箱${F.lv || 1}` : `${em} ${houseCount(h)}/${houseCap(h)}`;
    return `<button class="rn-lab" style="${box}" data-rn="house:${h}"><b>${nm} Lv.${F.lv || 1}</b><small>${info}${(F.dirt || 0) > 60 ? ' <i class="rn-dirt">汚れ</i>' : ''}</small></button>`; };
  const bub = (k, n, label) => `<button class="rn-bub ${n ? 'on' : ''}" style="${pctBox(RN_BUB[k], RN_W, RN_H, 0, RN_OY)}" data-rn="bub:${k}" aria-label="${label}${n ? ' ' + n : ''}"><img src="${PROD_IMG['rb_' + k]}" alt="">${n ? `<span>${n}</span>` : ''}</button>`;
  const todo = [
    hungry.length ? ['❗', `エサやり（${hungry.length}匹）`, 'feedall'] : null,
    thirsty.length ? ['💧', `水やり（${thirsty.length}匹）`, 'waterall'] : null,
    pet.length ? ['🎁', `なでる（${pet.length}匹）`, 'pet'] : null,
    sick.length ? ['🩺', `病気（${sick.map(x => esc(animalName(x))).slice(0, 2).join('・')}）`, 'sick'] : null,
    grow.length ? ['🌱', `成長（${grow.length}匹が明日${STAGE_N[stageOf(grow[0]) + 1]}）`, 'book'] : null,
    meatReady.length ? ['🥩', `出荷できる（${meatReady.length}匹）`, 'bub:meat'] : null,
    !A.length ? ['🐣', '動物ショップで動物を迎えよう', 'shop'] : null
  ].filter(Boolean).slice(0, 4);
  el.innerHTML = `<div class="rn-wrap">
  <div class="rn-scene" style="background-image:url('${PROD_IMG.rn_scene}')">
    <div class="rn-lv" style="${pctBox([650, 460, 835, 515], RN_W, RN_H, 0, RN_OY)}">🌿 牧場 Lv.${specLv('ranch')}</div>
    ${RN_SIDE.map(([k, y]) => `<button class="rn-side" style="${pctBox([15, y - 58, 131, y + 58], RN_W, RN_H, 0, RN_OY)}" data-rn="${k}" aria-label="${{ shop: '動物ショップ', feed: 'エサ管理', breed: '繁殖', book: '個体図鑑' }[k]}"></button>`).join('')}
    ${Object.keys(RN_HOUSE).map(houseLab).join('')}
    ${bub('milk', milk ? `${r1(milk / 1000)}L` : 0, '搾乳')}${bub('egg', egg, '集卵')}${bub('wool', wool, '羊毛')}${bub('honey', honey ? honey + 'g' : 0, 'ハチミツ')}${bub('meat', meatReady.length, '食肉加工')}
    ${A.filter(x => x.grazeDay === S.day).length ? `<div class="rn-chip" style="left:36%;top:2%">🌾 放牧中 ${A.filter(x => x.grazeDay === S.day).length}匹</div>` : ''}
  </div>
  <section class="rn-card"><div class="rn-tab">今日の牧場状況</div>
    <div class="rn-cols"><div class="rn-c1"><div class="rn-h">🐾 飼育数</div><b class="rn-big">${A.length}/${capAll}</b></div>
    <div class="rn-c2"><div class="rn-h">🧺 回収できる生産物</div><div class="rn-prods">${[['egg', '🥚', '卵', egg], ['milk', '🥛', '牛乳', milk ? r1(milk / 1000) + 'L' : 0], ['wool', '🐑', '羊毛', wool], ['honey', '🍯', 'ハチミツ', honey ? honey + 'g' : 0]].map(([k, em, n, v]) => `<button data-rn="bub:${k}"><img src="${PROD_IMG['rb_' + k]}" alt=""><small>${n}</small><b>${v || 0}</b></button>`).join('')}</div></div>
    <div class="rn-c3"><div class="rn-h">📅 やること</div>${todo.map(([em, t, a]) => `<button class="rn-todo" data-rn="${a}"><span>${em}</span>${t}<i>›</i></button>`).join('') || '<div class="muted" style="font-size:12px">今日の世話は完了！</div>'}</div></div>
  </section>
  <div class="rn-acts"><button class="rn-btn gold" data-rn="omakase"><b>🤝 おまかせ（1時間）</b><small>水やり・えさ・収穫・採取</small></button><button class="rn-btn" data-rn="feedall"><b>🌾 みんなに</b><b>エサやり</b></button><button class="rn-btn" data-rn="collect"><b>🧺 まとめて</b><b>回収</b></button><button class="rn-btn blue" data-rn="auto"><b>⚙ 自動設備</b></button></div>
  <div class="row" style="margin-top:8px">${R.fac.pasture ? '<button class="btn" data-rn="graze">🌾 放牧に出す</button>' : ''}<button class="btn" data-rn="clean">🧹 畜舎を掃除</button><button class="btn" data-rn="dairy">🧀 乳製品をつくる</button><button class="btn" data-rn="pet">🤲 みんなをなでる</button></div>
  <p class="muted" style="font-size:12px;margin:6px 0">飼料在庫：${Object.entries(R.feed).filter(([, v]) => v > .05).map(([k, v]) => `${FEEDS[k].name.replace(/（.*）/, '')} ${r1(v)}kg`).join('・') || 'なし'}（${r1(feedStockTotal(R.feed))}/${feedCap()}kg）。建物や吹き出しをタップして操作できます。</p>
  ${Object.keys(RFAC).filter(h => RFAC[h].cap && R.fac[h]).map(h => houseSection(h)).join('')}
  ${staffPanel('ranch')}${prodHistHTML(['milk', 'egg', 'meat', 'death'])}</div>`;
  el.querySelectorAll('[data-rn]').forEach(b => b.onclick = e => { e.stopPropagation(); rnAct(b.dataset.rn); });
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => ranchAct(b.dataset.r, b.dataset.id));
  el.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
};
function rnAct(k) {
  const R = ranchState(); const [a, arg] = k.split(':');
  if (a === 'shop') return buyAnimalModal();
  if (a === 'feed') return buyFeedModal('ranch');
  if (a === 'breed') return breedModal();
  if (a === 'book' || a === 'sick') return animalBookModal(a === 'sick');
  if (a === 'auto') return ranchFacModal();
  if (a === 'dairy') return dairyModal();
  if (a === 'build') return ranchAct('build', arg);
  if (a === 'house') return houseModal(arg);
  if (a === 'bub') {
    if (arg === 'milk') collectMilk(false); else if (arg === 'egg') collectEggs(false); else if (arg === 'wool') shearAll(); else if (arg === 'honey') { if (!R.fac.beehive) return rnAct('build:beehive'); collectHoney(false); } else if (arg === 'meat') return meatModal();
  }
  if (a === 'feedall') { let f = 0, miss = 0; for (const x of R.animals) if (x.fedDay !== S.day) { if (feedAnimal(x, true)) f++; else miss++; } S.min += 5 + f * 2; addSpec('ranch', Math.min(6, f)); toast(miss ? `${f}匹にエサやり（エサが足りない ${miss}匹：「エサ管理」で買えます）` : `${f}匹にエサやりをした`); }
  if (a === 'waterall') { for (const x of R.animals) x.waterDay = S.day; S.min += 5; toast('水やりをした'); }
  if (a === 'pet') { let n = 0; for (const x of R.animals) if (x.petDay !== S.day) { x.petDay = S.day; x.stress = Math.max(0, (x.stress || 0) - 6); n++; } S.min += n; toast(n ? `${n}匹をなでた（ストレスが下がる）` : 'みんなもうなでた'); }
  if (a === 'clean') { for (const h in R.fac) if (RFAC[h].cap) { R.fac[h].clean = S.day; R.fac[h].dirt = Math.max(0, (R.fac[h].dirt || 0) - 40); } S.min += 20; addSpec('ranch', 2); toast('畜舎を掃除した'); }
  if (a === 'graze') return ranchAct('grazeall');
  if (a === 'collect') { collectMilk(true); collectEggs(true); collectHoney(true); const w = R.animals.some(x => RSP[x.sp].wool && x.wool >= 3); if (w) shearAll(); S.min += 15; toast('生産物をまとめて回収して冷蔵庫へ'); }
  if (a === 'omakase') {
    let f = 0; for (const x of R.animals) { if (x.fedDay !== S.day && feedAnimal(x, true)) f++; x.waterDay = S.day; if (R.fac.pasture && S.weather !== '雨' && ['cattle', 'sheep', 'goat'].includes(x.sp)) x.grazeDay = S.day; }
    for (const h in R.fac) if (RFAC[h].cap) { R.fac[h].clean = S.day; R.fac[h].dirt = Math.max(0, (R.fac[h].dirt || 0) - 40); }
    collectMilk(true); collectEggs(true); collectHoney(true); S.min += 60; addSpec('ranch', 3 + Math.min(8, f)); toast(`おまかせ完了（1時間）：エサ${f}匹・水やり・掃除・回収`, 3500);
  }
  save(); renderTop(); render();
}
function houseModal(h) {
  const R = ranchState(); const F = R.fac[h];
  if (h === 'beehive') { const b = modal(`<h3>🍯 養蜂施設 Lv.${F.lv || 1}</h3><p class="muted" style="margin:0">巣箱 ${F.lv || 1}箱。毎日ハチミツが溜まります（春と夏に多く、雨の日は半分）。今 ${Math.round(R.honey || 0)}g</p><div class="row"><button class="btn pri" data-x="col">採蜜する</button><button class="btn" data-x="up" ${(F.lv || 1) >= 4 ? 'disabled' : ''}>巣箱を増やす ${yen(25000 * (F.lv || 1))}</button><button class="btn" data-x="no">閉じる</button></div>`); b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); }; b.querySelector('[data-x=col]').onclick = () => { collectHoney(false); closeModal(); save(); render(); }; b.querySelector('[data-x=up]').onclick = () => { const c = 25000 * (F.lv || 1); if (S.money < c) return toast('所持金が足りません'); S.money -= c; F.lv = (F.lv || 1) + 1; closeModal(); save(); renderTop(); houseModal(h); }; return; }
  const b = modal(`<h3>${RFAC[h].name} Lv.${F.lv}</h3><p class="muted" style="margin:0">${houseCount(h)}/${houseCap(h)}・汚れ${Math.round(F.dirt || 0)}%</p><div class="list">${R.animals.filter(a => RSP[a.sp].house === h).map(animalRow).join('') || '<div class="muted">動物がいません</div>'}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-x="shop">動物を迎える</button><button class="btn" data-x="clean" ${F.clean === S.day ? 'disabled' : ''}>🧹 掃除</button><button class="btn" data-x="up">増築 ${yen(RFAC[h].up * F.lv)}</button><button class="btn pri" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelector('[data-x=shop]').onclick = buyAnimalModal;
  b.querySelector('[data-x=clean]').onclick = () => { closeModal(); ranchAct('clean', h); };
  b.querySelector('[data-x=up]').onclick = () => { closeModal(); ranchAct('upgrade', h); };
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = e => { e.stopPropagation(); const id = x.dataset.id; if (x.dataset.r === 'detail') return animalModal(R.animals.find(a => a.id === +id)); closeModal(); ranchAct(x.dataset.r, id); });
}
function animalBookModal(sickOnly) {
  const R = ranchState(); const L = R.animals.filter(a => !sickOnly || a.sick);
  const b = modal(`<h3>${sickOnly ? '病気の動物' : '個体図鑑'}</h3><p class="muted" style="margin:0">動物をタップすると、くわしい様子が見られます（品種・その子の特ちょう・育て方の記録・エサの変更・繁殖・治療・出荷）。</p><div class="list">${L.map(animalRow).join('') || '<div class="muted">いません</div>'}</div><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = e => { e.stopPropagation(); const id = x.dataset.id; if (x.dataset.r === 'detail') return animalModal(R.animals.find(a => a.id === +id)); closeModal(); ranchAct(x.dataset.r, id); });
}
function breedModal() {
  const R = ranchState(); const fem = R.animals.filter(a => a.sex === '♀' && stageOf(a) >= 2 && stageOf(a) <= 3 && !a.preg && !RSP[a.sp].quail);
  const b = modal(`<h3>💕 繁殖</h3><p class="muted" style="margin:0">大人になったメス（健康60以上）と、同じ種類のオスがいると、子どもが生まれます。子どもは両親の特ちょうを受けつぎます。</p><div class="list">${fem.map(a => { const mates = R.animals.filter(x => x.sp === a.sp && x.sex === '♂' && stageOf(x) >= 2 && x.health > 55); const T = RSP[a.sp]; const room = houseCap(T.house) - houseCount(T.house); return `<div class="item"><span class="rem">${T.em}</span><div class="grow"><div class="t">${esc(animalName(a))}</div><div class="s">健康${Math.round(a.health)}・${mates.length ? `相手：${mates.map(m => esc(animalName(m))).join('、')}` : 'オスがいません'}・空き${room}</div></div><button class="btn sm" data-bm="${a.id}" ${mates.length && a.health > 60 && room > 0 ? '' : 'disabled'}>繁殖</button></div>`; }).join('') || '<div class="muted">繁殖できるメスがいません</div>'}</div>${R.animals.filter(a => a.preg).map(a => `<p class="muted" style="margin:0">${RSP[a.sp].em}${esc(animalName(a))}：あと${a.preg.due - S.day}日で誕生</p>`).join('')}<div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="no">閉じる</button></div>`);
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-bm]').forEach(x => x.onclick = () => { const a = R.animals.find(y => y.id === +x.dataset.bm); const T = RSP[a.sp]; const m = R.animals.filter(y => y.sp === a.sp && y.sex === '♂' && stageOf(y) >= 2 && y.health > 55).sort((p, q) => q.health - p.health)[0]; a.preg = { due: S.day + T.gest, sire: m.id, breed: a.breed, gm: m.gm }; addSpec('ranch', 5); toast(`${animalName(a)}×${animalName(m)}（${T.gest}日後に誕生予定）`); save(); breedModal(); });
}
function meatModal() {
  const R = ranchState(); const L = R.animals.filter(x => stageOf(x) >= (RSP[x.sp].meatStage || 2) && !RSP[x.sp].quail);
  const b = modal(`<h3>🥩 食肉加工に出す</h3><p class="muted" style="margin:0">大人になった動物を、お肉の加工場に出します。どの子をどう育てたかは、お肉になっても記録に残ります。品種のふつうの体重の8割以上あると、お肉の質がよくなります。</p><div class="list">${L.map(a => { const B = RSP[a.sp].breeds[a.breed]; return `<div class="item"><span class="rem">${RSP[a.sp].em}</span><div class="grow"><div class="t">${esc(animalName(a))} ${a.sex}</div><div class="s">${STAGE_N[stageOf(a)]}・${wFmt(a.w)}（${Math.round(a.w / B.maxW * 100)}%）・健康${Math.round(a.health)}・${FEEDS[a.lastFeed || RSP[a.sp].feed].name.replace(/（.*）/, '')}</div></div><button class="btn sm" data-md="${a.id}">詳細</button></div>`; }).join('') || '<div class="muted">まだ出荷できる動物はいません</div>'}</div><div class="row" style="justify-content:flex-end"><button class="btn pri" data-x="no">閉じる</button></div>`, 'wide');
  b.querySelector('[data-x=no]').onclick = () => { closeModal(); render(); };
  b.querySelectorAll('[data-md]').forEach(x => x.onclick = () => animalModal(R.animals.find(y => y.id === +x.dataset.md)));
}

/* ---------- aquaculture ---------- */
const AQ_W = 826, AQ_H = 479, AQ_OX = 12, AQ_OY = 318;
const AQ_SLOT = { pond: [[30, 425, 235, 578, 62, 530, 205, 570]], ras: [[248, 425, 395, 578, 250, 530, 385, 570]], shrimppond: [[30, 600, 235, 778, 62, 718, 218, 772]], cage: [[430, 372, 615, 502, 458, 460, 595, 498], [628, 372, 818, 502, 650, 460, 795, 498]], raft: [[445, 515, 632, 640, 472, 590, 605, 628]], rope: [[638, 512, 828, 656, 637, 606, 825, 650]], net: [[445, 642, 632, 782, 475, 725, 605, 770]] };
const AQ_BADGE = { shrimppond: [186, 596, 257, 662], raft: [568, 498, 642, 557] };
const AQ_ART = { trout: 'mackerel', carp: 'mackerel', ayu: 'mackerel', madai: 'pt_f_tai', buri: 'pt_f_buri', hirame: 'pt_f_hirame', salmon: 'pt_f_salmon', shrimp: 'pt_s_ebi', crab: 'pt_s_kani', oyster: 'pt_s_kaki', scallop: 'pt_s_hotate', asari: 'pt_s_hamaguri', awabi: 'pt_s_awabi', wakame: 'wakame', konbu: 'ic_konbu', nori: 'nori' };
renderAqua = function (el) {
  const A = aquaState(); const lv = aqLevel(); UI.aqOpen = UI.aqOpen == null ? 0 : UI.aqOpen;
  const used = {}; const slots = [];
  A.facs.forEach((f, i) => { const L = AQ_SLOT[f.type]; if (!L) return; const k = used[f.type] = (used[f.type] || 0); used[f.type]++; if (k < L.length) slots.push([L[k], f, i]); else slots.find(s => s[1].type === f.type)[3] = (slots.find(s => s[1].type === f.type)[3] || 0) + 1; });
  const empties = []; for (const [t, L] of Object.entries(AQ_SLOT)) L.forEach((r, k) => { if (k >= (used[t] || 0) && (k === 0 || used[t])) empties.push([r, t]); });
  const tidal = A.facs.map((f, i) => [f, i]).filter(([f]) => f.type === 'tidal');
  const slotHTML = ([r, f, i, more]) => { const l = f.lot; const hv = l ? harvestable(l) : 0; const S0 = l && AQS[l.sp];
    return `<button class="aq-slot" style="${pctBox(r.slice(0, 4), AQ_W, AQ_H, AQ_OX, AQ_OY)}" data-aq="open:${i}" aria-label="${l ? S0.name : AQF[f.type].name}"></button>
    <button class="aq-lab ${l ? '' : 'empty'}" style="${pctBox(r.slice(4, 8), AQ_W, AQ_H, AQ_OX, AQ_OY)}" data-aq="open:${i}">${l ? `<span>${S0.em}</span>${S0.name.replace(/（.*）/, '')}` : `${AQF[f.type].name.replace(/（.*）/, '')}（空）`}${more ? ` +${more}` : ''}</button>
    ${(() => { const bd = AQ_SLOT[f.type][0] === r && AQ_BADGE[f.type]; const pos = bd ? pctBox(bd, AQ_W, AQ_H, AQ_OX, AQ_OY) : `left:${(r[2] - AQ_OX) / AQ_W * 100 - 9}%;top:${(r[1] - AQ_OY) / AQ_H * 100 + 2}%`; return hv ? `<span class="aq-hv" style="${pos}">収穫<br>可</span>` : bd ? `<span class="aq-hv dim" style="${pos}">${l ? '育成<br>中' : '空き'}</span>` : ''; })()}${l && l.health < 50 ? `<span class="aq-warn" style="left:${(r[0] - AQ_OX) / AQ_W * 100 + 2}%;top:${(r[1] - AQ_OY) / AQ_H * 100 + 3}%">⚠</span>` : ''}`; };
  el.innerHTML = `<div class="aq-wrap">
  <div class="aq-head" style="background-image:url('${PROD_IMG.aq_head}')"><div class="aq-lv" style="${pctBox([236, 120, 618, 172], 850, 180)}">施設レベル ${lv}：${['', '小規模養殖場', '中規模養殖場', '大規模養殖場', '総合養殖施設'][lv]}</div></div>
  <div class="aq-top"><button class="aq-b dark" data-aq="feedbuy">💰 餌を買う</button><button class="aq-b gold" data-aq="shop">🛠 設備ショップ</button></div>
  <div class="aq-frame"><div class="aq-scene lv${lv}" style="background-image:url('${PROD_IMG.aq_scene}')">
    ${empties.map(([r, t]) => `<button class="aq-none" style="${pctBox(r.slice(0, 4), AQ_W, AQ_H, AQ_OX, AQ_OY)}" data-aq="shop"><b>${AQF[t].name.replace(/（.*）/, '')}</b><small>未設置 ＋</small></button>`).join('')}
    ${slots.map(slotHTML).join('')}
    <div class="aq-tabs"><span class="aq-tab lab">🧪 ${['', '管理小屋', '管理棟', '管理センター', '総合研究棟'][lv]}</span><button class="aq-tab ${A.extra.hatchery ? '' : 'off'}" data-aq="shop">🥚 ふ化場${A.extra.hatchery ? '' : '（未）'}</button>${tidal.length ? tidal.map(([f, i]) => `<button class="aq-tab" data-aq="open:${i}">🐚 干潟${f.lot ? '・' + AQS[f.lot.sp].name + (harvestable(f.lot) ? '（収穫可）' : '') : '（空）'}</button>`).join('') : ''}</div>
  </div></div>
  <div class="aq-top"><button class="aq-b gold big" data-aq="feedall">🐟 まとめて給餌</button><button class="aq-b dark big" data-aq="waterall">💧 まとめて水換え・点検</button></div>
  <p class="aq-note">餌在庫：${Object.entries(A.feed).filter(([, v]) => v > .05).map(([k, v]) => `${FEEDS[k].name.replace(/（.*）/, '')} ${r1(v)}kg`).join('・') || 'なし'}。設備は買うと自動で置かれます。<br>日がたつと育ちます。エサ・水温・水のきれいさ・酸素・入れる数で、育ち方が変わります。</p>
  ${A.facs.length ? A.facs.map((f, i) => aqCard(f, i)).join('') : '<div class="aq-card"><p style="padding:12px">まだ設備がありません。「設備ショップ」で購入すると、上の養殖場に自動で配置されます。</p></div>'}
  ${staffPanel('aqua')}${prodHistHTML(['aqua'])}
  <div class="aq-wave" style="background-image:url('${PROD_IMG.aq_wave}')"></div></div>`;
  el.querySelectorAll('[data-aq]').forEach(b => b.onclick = e => { e.stopPropagation(); const [a, i] = b.dataset.aq.split(':'); if (a === 'open') { UI.aqOpen = +i; render(); setTimeout(() => { const c = $('#aqc' + i); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); return; } if (a === 'tog') { UI.aqOpen = UI.aqOpen === +i ? -1 : +i; render(); return; } aquaAct(a, i != null ? +i : null); });
  el.querySelectorAll('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2));
};
function aqCard(f, i) {
  const D0 = AQF[f.type]; const l = f.lot; const open = UI.aqOpen === i; const cap = aqCap(f);
  const ups = Object.entries(f.up).filter(([, v]) => v).map(([k, v]) => AQ_UP[k].name.replace('装置', '') + (v > 1 ? v : '')).join('・');
  if (!l) return `<div class="aq-card" id="aqc${i}"><button class="aq-row" data-aq="tog:${i}"><span class="aq-ic">🫙</span><b>${D0.name}</b><small>#${i + 1}・空き</small><span class="aq-pill">${ups || '設備なし'}</span></button>${open ? `<div class="aq-acts"><button class="aq-b gold" data-aq="stock:${i}">🐟 種苗を入れる</button><button class="aq-b dark" data-aq="up:${i}">🛠 設備強化</button></div><p class="aq-note" style="text-align:left;padding:0 12px 10px">${D0.note}・容量${cap.toLocaleString()}・水温${f.T ?? '—'}℃</p>` : ''}</div>`;
  const S0 = AQS[l.sp]; const hv = harvestable(l); const tf = aqTempF(l.sp, f.T ?? 20); const dens = l.count / cap; const u = S0.unit === 'g' ? '個体' : S0.unit;
  const art = l.sp === 'eel' ? `<img src="${PROD_IMG.aq_eel}" alt="">` : `<div class="aq-art2"><img src="${sprURL(AQ_ART[l.sp] || ING_SPR[S0.out]) || ''}" alt=""><span>${S0.em}</span></div>`;
  const row = (ic, n, v) => `<div class="aq-st"><span>${ic}</span><em>${n}</em><b>${v}</b></div>`;
  const stats = [row('🐟', '飼育数', `${l.count.toLocaleString()}${u} / ${cap.toLocaleString()}${dens > 1 ? ' <i class="hot">過密</i>' : ''}`), row('⚖️', 'サイズ', `${wFmt(l.w / 1000)} ${bar(l.w, S0.tw, '#f2c063')} 目標${wFmt(S0.tw / 1000)}`), row('💛', '健康', `${bar(l.health, 100, hCol(l.health))} ${Math.round(l.health)}${l.dead ? `<small>（死亡${l.dead}）</small>` : ''}`), row('🌡️', '水温', `<span style="color:${f.T == null || tf > .7 ? 'inherit' : tf > .4 ? '#e8b04a' : '#ff7a6a'}">${f.T ?? '—'}℃</span> <small>適温${S0.temp[0]}〜${S0.temp[1]}℃</small>`), row('💧', '水質', `${bar(f.wq, 100, hCol(f.wq))} ${Math.round(f.wq)}`), row('🫧', '酸素', `${bar(f.o2, 100, '#8bf')} ${Math.round(f.o2)}`), row('🍤', '餌', S0.feed ? `${FEEDS[l.lastFeed || S0.feed].name.replace(/（.*）/, '')}${l.fedDay === S.day ? '<small>（今日済）</small>' : '<i class="warn">（未給餌）</i>'}` : S0.type === 'weed' ? 'エサはいりません（光と海の栄養で育ちます）' : 'エサはいりません（海の小さな生き物を食べて育ちます）'), row('🪙', '原価', `${yen(Math.round(l.cost))} <small>（1${u}あたり ${yen(Math.round(l.cost / Math.max(1, l.count + (l.sold || 0))))}）</small>`)].join('');
  return `<div class="aq-card ${open ? 'open' : ''}" id="aqc${i}"><button class="aq-row" data-aq="tog:${i}"><span class="aq-ic">${S0.em}</span><b>${S0.name}</b><small>${D0.name} #${i + 1}・ロット${l.no}</small><span class="aq-pill ${hv ? 'ok' : ''}">📅 ${aqStage(l)}${hv ? `・出荷可${hv}${u}` : ''}</span><i class="aq-car">${open ? '▲' : '▼'}</i></button>
  ${open ? `<div class="aq-body"><div class="aq-art">${art}</div><div class="aq-stats">${stats}</div></div>
  <div class="aq-acts">${S0.feed ? `<button class="aq-b gold" data-aq="feed:${i}" ${l.fedDay === S.day ? 'disabled' : ''}>🍚 給餌</button><button class="aq-b dark" data-aq="feedsel:${i}">🔄 餌を変える</button>` : ''}<button class="aq-b dark" data-aq="water:${i}" ${f.wqDay === S.day ? 'disabled' : ''}>💧 水換え・点検</button><button class="aq-b dark" data-aq="up:${i}">🛠 設備強化</button><button class="aq-b dark" data-aq="detail:${i}">📈 履歴</button>${aquaState().extra.hatchery && S0.breed && hv >= 10 ? `<button class="aq-b dark" data-aq="breed:${i}">🥚 採卵・種苗</button>` : ''}<button class="aq-b gold" data-aq="harvest:${i}" ${hv ? '' : 'disabled'}>🧺 収穫${hv ? ` ${hv}${u}` : ''}</button></div>` : ''}</div>`;
}
/* ranch screen artwork from the user-provided mockup */
