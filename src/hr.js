/* =========================================================
   COOKING LIFE — 人事：給与（時給/月給）・シフト・コンディション・キャリア/昇進
   レストラン本格自動経営（本店＋支店・自動仕入れ・応援配置）
   数値はすべて仮設定（HCFG）
   ========================================================= */
const HCFG = {
  titles: [['一般スタッフ', 0], ['リーダー', 1500], ['店長', 3000], ['料理長', 3000], ['部門責任者', 4000], ['統括マネージャー', 6000], ['工場長', 5000]],
  tracks: { cook: '調理', hall: '接客', mgmt: '管理' }, otMul: 1.25, welfare: .15, branchPrice: 3000000, branchUpkeep: 8000
};
function hrInit(s) {
  if (s.pay) return s;
  s.pay = { type: 'hour', rate: Math.max(950, Math.round((s.wage || 6000) / 8 / 10) * 10) };
  s.title = s.title || '一般スタッフ'; s.track = s.track || (s.sk.heat + s.sk.knife >= s.sk.plate * 2 ? 'cook' : 'hall');
  s.health = s.health == null ? 90 : s.health; s.motiv = s.motiv == null ? (s.sat || 70) : s.motiv; s.rel = s.rel == null ? 60 : s.rel; s.adapt = s.adapt == null ? 30 : s.adapt;
  s.store = s.store || 'main'; s.shift = s.shift || defaultShift(s); s.days = s.days || 0; s.served = s.served || 0; s.eval = s.eval == null ? 60 : s.eval;
  s.want = s.want || (Math.random() < .4 ? 'リーダー' : Math.random() < .5 ? '料理長' : '一般スタッフ'); s.log = s.log || [];
  return s;
}
function defaultShift(s) { const off = [(s.id * 3) % 7, (s.id * 3 + 3) % 7]; return Array.from({ length: 7 }, (_, d) => off.includes(d) ? null : [600, 1260]); }
function hrs(sh) { return sh ? (sh[1] - sh[0]) / 60 : 0; }
function abilityOf(s) { return (s.sk.knife + s.sk.heat + s.sk.taste + s.sk.plate) / 4; }
function wantPay(s) { const t = HCFG.titles.find(t => t[0] === s.title) || HCFG.titles[0]; const base = 1000 + abilityOf(s) * 110 + Math.min(300, s.days * 2) + t[1] / 8; return s.pay.type === 'hour' ? Math.round(base / 10) * 10 : Math.round(base * 170 / 1000) * 1000; }
function paySat(s) { return clamp(s.pay.rate / wantPay(s), .5, 1.4); }
function dayPay(s, worked) {
  const t = HCFG.titles.find(t => t[0] === s.title) || HCFG.titles[0];
  const h = worked; const ot = Math.max(0, h - 8); const base = s.pay.type === 'hour' ? s.pay.rate * (h - ot) + s.pay.rate * HCFG.otMul * ot : s.pay.rate / 30 + (s.pay.rate / 170) * HCFG.otMul * ot;
  return Math.round((base + (h > 0 ? t[1] : t[1] / 2)) * (1 + (HR().welfare ? HCFG.welfare : 0)));
}
function HR() { if (!S.hr) S.hr = { welfare: false, autoShift: {}, today: {}, cost: [], stores: [] }; return S.hr; }
function storeName(id) { return id === 'main' ? '本店' : ((HR().stores.find(x => x.id === id) || {}).name || '?'); }
function onShiftNow(s, minute) { const sh = s.shift[weekday()]; const t = HR().today[s.id]; if (!sh || !t || t.absent) return false; const st = sh[0] + (t.late || 0); return minute >= st && minute < sh[1]; }
// start of day: attendance roll
function rollAttendance() {
  const H = HR(); H.today = {}; H.todayDay = S.day;
  for (const s of S.staff) { hrInit(s); const sh = s.shift[weekday()]; if (!sh) { H.today[s.id] = { off: true }; continue; }
    const pAbs = clamp((100 - s.health) / 300 + (s.fatigue > 85 ? .15 : 0) + (s.motiv < 30 ? .08 : 0), 0, .5); const pLate = clamp(.03 + (s.motiv < 50 ? .05 : 0) + (s.fatigue > 70 ? .05 : 0), 0, .3);
    if (Math.random() < pAbs) { H.today[s.id] = { absent: true }; s.log.unshift(`${S.day}日目 欠勤`); continue; }
    H.today[s.id] = { late: Math.random() < pLate ? 15 + ((Math.random() * 60) | 0) : 0 };
    if (H.today[s.id].late) s.log.unshift(`${S.day}日目 ${H.today[s.id].late}分遅刻`); s.log.length = Math.min(s.log.length, 20); }
}
// end of day: pay, fatigue/health/motivation, quitting, growth
const _endDayHR = endDay;
endDay = function () {
  const H = HR(); if (H.todayDay !== S.day) rollAttendance();
  const pays = {}; let quit = [];
  for (const s of S.staff) {
    hrInit(s); const t = H.today[s.id] || {}; const sh = s.shift[weekday()]; const worked = sh && !t.absent && !t.off ? Math.max(0, hrs(sh) - (t.late || 0) / 60) : 0;
    const p = dayPay(s, worked); pays[s.id] = p; s.wage = p; // the daily wage the base game pays
    if (worked) { s.fatigue = clamp(s.fatigue + worked * 5 + Math.max(0, worked - 8) * 6, 0, 100); s.days++; s.adapt = clamp(s.adapt + 1, 0, 100); } else s.fatigue = Math.max(0, s.fatigue - 35);
    s.health = clamp(s.health + (s.fatigue > 80 ? -6 : s.fatigue > 60 ? -2 : 2), 0, 100);
    const mates = S.staff.filter(o => o !== s && o.store === s.store); s.rel = clamp(mates.length ? mates.reduce((a, o) => a + compat(s, o), 0) / mates.length * 100 : 60, 0, 100);
    s.motiv = clamp(s.motiv * .9 + (paySat(s) * 60 + s.rel * .2 + (100 - s.fatigue) * .15 + (H.welfare ? 6 : 0) + (s.title === s.want ? 6 : 0)) * .1, 0, 100); s.sat = s.motiv;
    if (s.motiv < 18 && Math.random() < .25) quit.push(s);
    else if (s.health < 15 && Math.random() < .2) quit.push(s);
  }
  H.cost.unshift({ day: S.day, pays, total: Object.values(pays).reduce((a, b) => a + b, 0) }); H.cost.length = Math.min(H.cost.length, 31);
  for (const s of quit) { S.staff.splice(S.staff.indexOf(s), 1); setTimeout(() => toast(`😢 ${s.name}が${s.health < 15 ? '体調不良で' : '不満から'}退職した`, 5000), 800); }
  // restaurant & branches: finish the day
  restAutoTick(true);
  const r = _endDayHR.apply(this, arguments);
  // stores: upkeep, manager auto-shift for the new day
  for (const st of H.stores) { S.money -= HCFG.branchUpkeep; bizBook('レストラン', -HCFG.branchUpkeep, `${st.name} 家賃・光熱費`, 'cost'); st.daySales = 0; st.dayCount = 0; }
  for (const id of ['main', ...H.stores.map(x => x.id)]) if (H.autoShift[id] || S.staff.some(s => s.store === id && s.title === '店長')) autoShift(id);
  rollAttendance(); S.rest.autoClock = null; for (const st of H.stores) st.clock = null;
  return r;
};
function autoShift(storeId) {
  const st = storeId === 'main' ? (S.rest.auto || { open: 660, close: 1260 }) : HR().stores.find(x => x.id === storeId); if (!st) return;
  const L = S.staff.filter(s => s.store === storeId).map(hrInit); if (!L.length) return;
  const len = st.close - st.open; const half = Math.round(len / 2 / 30) * 30;
  L.forEach((s, i) => { s.shift = Array.from({ length: 7 }, (_, d) => { if ((d + i) % 7 === 0 || (d + i) % 7 === 3) return null; const wk = d >= 5; if (len <= 9 * 60 || wk) return [st.open, Math.min(st.close, st.open + 9 * 60)]; return i % 2 ? [st.open + half - 60, st.close] : [st.open, st.open + half + 60]; }); });
}

/* ---------- restaurant automatic operation ---------- */
function restAuto() { const R = S.rest; R.auto = R.auto || { on: false, open: 660, close: 1260, autoBuy: true }; return R.auto; }
function storeStaff(id, minute) { return S.staff.filter(s => s.store === id && !s.assign && onShiftNow(hrInit(s), minute)); }
function serveCapacity(id, minute) { const L = storeStaff(id, minute); const cooks = L.filter(s => s.track === 'cook' || s.role === 'heat' || s.role === 'all'); const hall = L.filter(s => s.track === 'hall' || s.role === 'hall'); return { L, cooks, hall, cap: Math.min(cooks.length * 6, Math.max(1, hall.length) * 8 + (cooks.length ? 2 : 0)) }; }
function buyFor(r, k) { // consume ingredients from inventory (auto-buy missing at the supermarket)
  const A = restAuto(); let cost = 0;
  for (const i of (r.ings || [])) { const I = ING[i.id]; if (!I || I.free) continue; const need = (I.unit === 'g' || I.unit === 'ml' ? i.g : i.g / (I.unitW || 100)) * k; const have = invAmt(i.id);
    if (have >= need) { invTake(i.id, need); cost += (I.price / Math.max(1e-6, I.buyQty || 1)) * need; continue; }
    if (!A.autoBuy || !(I.shops || []).length) return null; const lack = need - have; if (have > 0) invTake(i.id, have); const c = (I.price / Math.max(1e-6, I.buyQty || 1)) * lack * 1.15; if (S.money < c) return null; S.money -= c; cost += c; }
  return Math.round(cost);
}
function simStoreHour(id, minute) {
  const isMain = id === 'main'; const st = isMain ? S.rest : HR().stores.find(x => x.id === id); const menu = isMain ? S.rest.menu : st.menu; if (!menu.length) return;
  const C = serveCapacity(id, minute); const issues = st.issues = st.issues || {};
  if (!C.cooks.length) { issues.staff = (issues.staff || 0) + 1; return; }
  const peak = (minute >= 690 && minute < 810) || (minute >= 1080 && minute < 1230) ? 1.8 : .7; const wk = weekday();
  const demand = st.seats * .55 * peak * (wk >= 5 ? 1.3 : 1) * (S.weather === '雨' ? .75 : 1) * (.55 + st.rep * .18);
  const n = Math.round(demand * (.7 + Math.random() * .6)); const served = Math.min(n, C.cap); if (n > C.cap) issues.busy = (issues.busy || 0) + (n - C.cap);
  const mgr = S.staff.some(s => s.store === id && s.title === '店長'); const head = S.staff.some(s => s.store === id && s.title === '料理長');
  for (let i = 0; i < served; i++) {
    const m = menu[(Math.random() * menu.length) | 0]; const r = S.recipes.find(x => x.uid === m.rid); if (!r) continue;
    const cost = isMain ? buyFor(r, 1) : Math.round(r.cost * 1.1); if (cost == null) { issues.ing = (issues.ing || 0) + 1; continue; }
    const cook = C.cooks[i % C.cooks.length]; const cond = (cook.motiv / 100 * .4 + (100 - cook.fatigue) / 100 * .3 + cook.health / 100 * .3);
    const q = clamp(r.score * (.55 + abilityOf(cook) * .03 + ((cook.mastery || {})[r.uid] || 0) * .25 + (head ? .05 : 0)) * (.8 + cond * .25), 5, 100);
    const svc = C.hall.length ? clamp(C.hall.reduce((a, s) => a + s.sk.plate + s.motiv / 25, 0) / C.hall.length / 10, .3, 1.1) : .45;
    const happy = q / 100 * .7 + svc * .3 + (m.price < r.cost * 3 ? .05 : m.price > r.cost * 5 ? -.08 : 0);
    S.money += m.price; st.daySales = (st.daySales || 0) + m.price; st.dayCount = (st.dayCount || 0) + 1; if (isMain) S.rest.total += m.price; else st.total = (st.total || 0) + m.price;
    bizBook('レストラン', m.price, `${storeName(id)}：${m.name}`); bizBook('レストラン', -cost, '食材費', 'cogs');
    st.rep = clamp(st.rep + (happy - .62) * .02 * (mgr ? 1.2 : 1), 0, 5); cook.served = (cook.served || 0) + 1; cook.eval = clamp(cook.eval * .98 + q * .02, 0, 100); cook.mastery = cook.mastery || {}; cook.mastery[r.uid] = Math.min(1, (cook.mastery[r.uid] || 0) + .005);
    st.qsum = (st.qsum || 0) + q; st.qn = (st.qn || 0) + 1;
  }
}
function restAutoTick(final) {
  const A = restAuto(); const T = nowT();
  const run = (id, st, open, close) => { if (st.clock == null) st.clock = T; let t = Math.ceil(st.clock / 60) * 60; const end = final ? S.day * 1440 + close : T; let g = 0; while (t < end && g++ < 30) { const m = t % 1440; if (Math.floor(t / 1440) === S.day && m >= open && m < close) simStoreHour(id, m); t += 60; } st.clock = Math.max(st.clock, end); };
  if (S.rest.owned && A.on) { const st = S.rest; st.clock = S.rest.autoClock; run('main', { get clock() { return S.rest.autoClock; }, set clock(v) { S.rest.autoClock = v; } }, A.open, A.close); }
  for (const st of HR().stores) run(st.id, st, st.open, st.close);
}
const _frameHR = frame; let _hrAcc = 0;
frame = function (now) { if (S && (++_hrAcc % 40 === 0)) { if (HR().todayDay !== S.day) rollAttendance(); restAutoTick(false); } return _frameHR(now); };
