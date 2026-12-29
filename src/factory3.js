/* =========================================================
   食品工場 Ver.2（統合仕様 第36〜46章）
   24時間自動稼働・倉庫無制限・故障なし・優先度・在庫連動生産・予約生産・自動仕入れ・
   出荷予約（自社/外部配送）・ロット/リコール・OEM・オリジナル料理の商品化・賞味期限
   ========================================================= */
FCFG.open = 0; FCFG.close = 1440;
for (const k of Object.keys(FEQ)) if (FEQ[k].wh) delete FEQ[k];
FZONES.splice(FZONES.indexOf('倉庫'), 1);
for (const T of Object.values(FTPL)) T.staff = 0;
whCap = function () { return Infinity; };
const FSUP = { general: { name: '一般食材卸', mul: 1, q: 3, lead: 1 }, premium: { name: '高級食材卸', mul: 1.45, q: 4, lead: 1 }, local: { name: '地元農家・漁港直送', mul: .95, q: 3, lead: 2 } };
const PRIO = { high: ['高', 3000], mid: ['中', 2000], low: ['低', 1000] };
const OEM_CO = ['東和フーズ', 'ミナト食品', '北斗デリカ', 'さくら商事', 'グルメマート本部'];
const SHELF_BASE = { bread: 4, hamburg: 180, cheese: 30, curry: 365, juice: 21, sausage: 20, ham: 25, bacon: 30, himono: 120, kamaboko: 10, sabacan: 1095, cookie: 90, choco: 30, gyoza: 180, udon: 7, ramen: 7, pasta: 730, miso: 365, shoyu: 540, ketchup: 365, beer: 270, liqueur: 730 };
const FORMS = { frozen: { name: '冷凍食品', store: 'freezer', shelf: 180, steps: ['mixer', 'former', ['oven', 'heat', '加熱', 75], 'cooler', ['blastfreezer'], 'packer'], packs: ['tray', 'bag', 'box'] }, retort: { name: 'レトルト食品', store: 'room', shelf: 365, steps: ['cutter', ['kettle', 'stew', '加熱調理'], 'filler', ['sterilizer', 'retort', 'レトルト殺菌', 120]], packs: ['pouch', 'box'], seal: 'retort' }, can: { name: '缶詰', store: 'room', shelf: 1095, steps: ['cutter', ['kettle', 'stew', '加熱調理'], 'filler', ['sterilizer', 'retort', '殺菌', 115], 'cooler'], packs: ['can'], seal: 'retort' }, chilled: { name: 'チルド食品', store: 'fridge', shelf: 5, steps: ['cutter', ['kettle', 'heat', '加熱', 75], 'cooler', 'packer'], packs: ['tray', 'box', 'cup'] } };
function shelfDays(p, ver) { const T = FTPL[p.tpl]; ver = ver || curVer(p); const base = T.shelf || SHELF_BASE[p.tpl] || { room: 60, fridge: 10, freezer: 180 }[T.store]; return Math.max(1, Math.round(base * (FPACK[ver.pack.type] ? FPACK[ver.pack.type].keep : 1) * (FSEAL[ver.pack.seal] ? FSEAL[ver.pack.seal][2] : 1) / 1.2)); }

/* ---------- lines, priority, reserved start ---------- */
lineCount = function () { const F = FS2(); if (!F.size) return 0; const up = Object.values(F.eq).reduce((a, e) => a + Math.max(0, e.lv - 1), 0); return FCFG.sizes[F.size].lines + Math.floor(up / 3); };
const _jobPrioF3 = jobPriority;
jobPriority = function (j) { return (PRIO[j.prio || 'mid'] || PRIO.mid)[1] + _jobPrioF3(j); };
const _tryStartF3 = tryStartBatch;
tryStartBatch = function (F, L) { const hold = F.jobs.filter(j => j.startAt && j.startAt > nowT() && j.status !== 'done'); const st = hold.map(j => j.status); hold.forEach(j => j.status = 'stopped'); try { return _tryStartF3(F, L); } finally { hold.forEach((j, i) => j.status = st[i]); } };
const _finishBatchF3 = finishBatch;
finishBatch = function (F, L) {
  for (const k in F.eq) { F.eq[k].cond = 1; F.eq[k].broken = false; }
  const n0 = F.log.length; _finishBatchF3(F, L);
  for (const k in F.eq) { F.eq[k].cond = 1; F.eq[k].broken = false; }
  F.log = F.log.filter(l => !/が故障$/.test(l.t)); const b = F.batches[0];
  if (b) { for (const r of b.recs) if (/設備故障|温度が安定せず/.test(r.ok)) { r.ok = '良好'; r.bad = false; } const p = F.products.find(x => x.id === b.pid); b.shelf = shelfDays(p, curVer(p, b.ver)); b.exp = b.made + b.shelf; for (const l of F.wh) if (l.lot === b.id) l.exp = b.exp; }
};
/* ---------- tick: auto-replenish, procurement, reserved shipping ---------- */
const _factoryTickF3 = factoryTick;
factoryTick = function (endOfDay) {
  const F = S && S.factory; if (!F || !F.size) return _factoryTickF3(endOfDay);
  for (const j of F.jobs) if (j.startAt && j.startAt <= nowT() && j.status === 'reserved') j.status = 'waiting';
  for (const p of F.products) { const a = p.auto; if (!a || !a.on || !p.versions.some(v => v.final)) continue; const stock = F.wh.filter(l => l.pid === p.id).reduce((x, l) => x + l.qty, 0); const pend = F.jobs.filter(j => j.pid === p.id && j.status !== 'done' && j.status !== 'stopped').reduce((x, j) => x + (j.mode === 'continuous' ? FCFG.batch : j.qty - j.done), 0); if (stock + pend < a.min) { F.jobs.push({ id: fNewId('J'), pid: p.id, ver: p.versions.filter(v => v.final).pop().v, mode: 'reserve', qty: a.qty, done: 0, day: S.day, status: 'waiting', prio: a.prio || p.prio || 'mid', auto: 1 }); flog(`在庫の自動補充：${p.name}が最低在庫${a.min}より少なくなったので${a.qty}個を自動で作ります`); } }
  procure(); poArrive();
  for (const o of F.orders) if (o.shipAt && o.shipAt <= nowT() && o.status === 'accepted') { const err = o.shipBy === 'ext' ? extShip(o) : shipOrder(o, autoVeh(o)); if (err) { flog(`予約出荷できません（${custName(o.cust)}）：${err}`); o.shipAt = null; } else o.shipAt = null; }
  return _factoryTickF3(endOfDay);
};
function autoVeh(o) { const F = FS2(); const p = F.products.find(x => x.id === o.pid); const T = FTPL[p.tpl]; const need = o.qty * FPACK[curVer(p).pack.type].vol; const vs = F.vehicles.filter(v => vehFree(v) && TEMP_OK[T.store].includes(FVEH[v.type].temp)).sort((a, b) => FVEH[b.type].cap - FVEH[a.type].cap); const out = []; let cap = 0; for (const v of vs) { if (cap >= need) break; out.push(v.id); cap += FVEH[v.type].cap; } return out; }
function procure() {
  const F = FS2(); F.procure = F.procure || {}; F.po = F.po || [];
  for (const [id, c] of Object.entries(F.procure)) { if (!c.on || !ING[id]) continue; const onOrder = F.po.filter(o => o.id === id && !o.done).reduce((a, o) => a + o.amt, 0); if (rawAmt(id) + onOrder >= c.min) continue; const sup = FSUP[c.sup || 'general']; const cost = Math.round(rawPrice(id) * c.qty * sup.mul); if (S.money < cost) { if (!c.warned) { c.warned = S.day; flog(`資金不足のため${ING[id].name}を自動発注できません`); } continue; } c.warned = 0; S.money -= cost; F.fin.raw = (F.fin.raw || 0) + cost; F.po.push({ id, amt: c.qty, q: sup.q, arrive: nowT() + sup.lead * 1440, cost, sup: c.sup || 'general', day: S.day }); flog(`自動発注：${ING[id].name} ${c.qty}${ING[id].unit}（${sup.name}・${yen(cost)}）`); }
}
function poArrive() { const F = FS2(); for (const o of (F.po || []).filter(o => !o.done && o.arrive <= nowT())) { rawAdd(o.id, o.amt, o.q, null); o.done = S.day; } F.po = (F.po || []).filter(o => !o.done || o.done > S.day - 7); }
function extShip(o) {
  const F = FS2(); const p = F.products.find(x => x.id === o.pid); const c = F.customers.find(x => x.id === o.cust) || { dist: 30, type: 'スーパー' }; const minR = rankVal((FCTYPE[c.type] || { rank: 'C' }).rank);
  const lots = F.wh.filter(l => l.pid === p.id && rankVal(l.rank) >= minR).sort((a, b) => a.made - b.made); const avail = lots.reduce((a, l) => a + l.qty, 0); if (avail < o.qty) return `出荷できる在庫が足りません（${avail}/${o.qty}）`;
  let need = o.qty; const taken = []; for (const l of lots) { if (!need) break; const t = Math.min(l.qty, need); l.qty -= t; need -= t; taken.push({ lot: l.lot, qty: t, rank: l.rank }); } F.wh = F.wh.filter(l => l.qty > 0);
  const cost = Math.round(o.qty * 15 * (FTPL[p.tpl].store !== 'room' ? 1.6 : 1) + c.dist * 40); fspend('logistics', cost); const mins = Math.round(c.dist / 40 * 60 + 180);
  F.deliveries.push({ id: fNewId('D'), order: o.id, veh: [], ids: [], qty: o.qty, lots: taken, depart: nowT(), arrive: nowT() + mins, back: nowT() + mins, status: 'shipping', cost, events: ['外部配送業者に委託'] }); o.status = 'shipping'; flog(`外部配送で出荷：${p.name} ${o.qty} → ${custName(o.cust)}`); return null;
}
/* ---------- daily: expiry, recall alerts, OEM offers ---------- */
const _factoryDayF3 = factoryDay;
factoryDay = function () {
  const F = FS2(); const r = _factoryDayF3.apply(this, arguments);
  for (const l of F.wh) if (l.exp != null && S.day > l.exp) { F.quarantine.push({ lot: l.lot, pid: l.pid, ver: l.ver, rej: l.qty, rework: 0, unsafe: true, rank: '不合格', why: '賞味期限切れ' }); flog(`賞味期限が切れたので、ロット${l.lot}を売らずに分けました`); l.qty = 0; } F.wh = F.wh.filter(l => l.qty > 0);
  for (const b of F.batches.filter(b => !b.recalled && !b.alert && b.made > S.day - 10)) if (Math.random() < (b.score < 70 ? .04 : .006)) { b.alert = S.day; flog(`⚠ ロット${b.id}（${(F.products.find(p => p.id === b.pid) || {}).name}）に品質の苦情が来ました。回収（リコール）するか考えましょう`); }
  F.oem = F.oem || []; if (Math.random() < .2 && F.oem.filter(o => o.status === 'offer').length < 3) { const tps = Object.keys(FTPL).filter(k => !FTPL[k].orig && !FTPL[k].license); const k = tps[(Math.random() * tps.length) | 0]; const T = FTPL[k]; const qty = Math.round((100 + Math.random() * 400) / 10) * 10; F.oem.push({ id: fNewId('OEM'), co: OEM_CO[(Math.random() * OEM_CO.length) | 0], tpl: k, qty, due: S.day + 5 + ((Math.random() * 6) | 0), reward: Math.round(qty * T.basePrice * .55 / 100) * 100, status: 'offer', day: S.day }); flog(`ほかの会社から製造の依頼（OEM）が届いた：${T.name} ${qty}個`); }
  for (const o of F.oem) { if (o.status === 'offer' && S.day > o.day + 3) o.status = 'expired'; if (o.status === 'accepted' && S.day > o.due + 2) { o.status = 'failed'; flog(`OEMの納期に間に合わず、約束を守れませんでした：${o.co}`); } }
  return r;
};
function recallLot(id) {
  const F = FS2(); const b = F.batches.find(x => x.id === id); if (!b || b.recalled) return 'もう終わっています'; const p = F.products.find(x => x.id === b.pid);
  let inWh = 0; for (const l of F.wh) if (l.lot === id || l.lot === id + 'R') { inWh += l.qty; l.qty = 0; } F.wh = F.wh.filter(l => l.qty > 0);
  let out = 0, refund = 0; for (const d of F.deliveries) for (const t of d.lots) if (t.lot === id) { out += t.qty; const o = F.orders.find(x => x.id === d.order); refund += t.qty * (o ? o.price : 0); }
  for (const L of (S.mkt ? S.mkt.list : [])) if (L.lot === id) { out += L.qty; L.qty = 0; }
  const cost = 50000 + out * 80 + refund; S.money -= cost; F.fin.recall = (F.fin.recall || 0) + cost; bizBook('食品製造', -cost, `リコール費用（ロット${id}）`, 'cost');
  b.recalled = S.day; const B = F.brands.find(x => x.id === p.brand); if (B) { B.trust = clamp(B.trust - 8, 0, 100); B.aware = clamp(B.aware + 1, 0, 100); }
  flog(`リコール：ロット${id}（倉庫${inWh}・出荷済${out}を回収）費用${yen(cost)}`); return null;
}
function acceptOem(o) { const F = FS2(); const p = newProduct(o.tpl, `${FTPL[o.tpl].name}（${o.co} OEM）`); if (!p) return; p.oem = o.id; curVer(p).final = true; o.pid = p.id; o.status = 'accepted'; F.jobs.push({ id: fNewId('J'), pid: p.id, ver: 1, mode: 'reserve', qty: o.qty, done: 0, day: S.day, due: o.due, status: 'waiting', prio: 'high' }); }
function deliverOem(o) { const F = FS2(); const lots = F.wh.filter(l => l.pid === o.pid).sort((a, b) => a.made - b.made); const avail = lots.reduce((a, l) => a + l.qty, 0); if (avail < o.qty) return `在庫が足りません（${avail}/${o.qty}）`; let need = o.qty; for (const l of lots) { const t = Math.min(l.qty, need); l.qty -= t; need -= t; if (!need) break; } F.wh = F.wh.filter(l => l.qty > 0); fearn(o.reward); o.status = 'done'; o.doneDay = S.day; flog(`OEM納品：${o.co}へ${o.qty}個・報酬${yen(o.reward)}（あとで入ります）`); return null; }

/* ---------- original recipe → product ---------- */
function origTpl(def) {
  const F0 = FORMS[def.form]; const tot = def.ings.reduce((a, i) => a + i.g, 0) || 1; const content = clamp(Math.round(tot), 80, 600); const k = content / tot;
  const ings = def.ings.map(i => { const I = ING[i.id] || {}; const g = r1(i.g * k); const meat = (PROF[I.prof] || {}).meat; return { k: i.id, ids: [i.id], def: g, ideal: [r1(g * .85), r1(g * 1.15) || .5], ax: isSeason(i.id) ? ['taste'] : meat ? ['taste', 'volume'] : ['taste', 'texture'], meat: meat ? 1 : 0 }; });
  const steps = [{ n: '原材料受け入れ', eq: null, qc: 'raw' }];
  for (const s of F0.steps) { if (typeof s === 'string') steps.push({ n: FEQ[s].name.replace(/（.*）|設備|機/g, ''), eq: s, ...(s === 'packer' || s === 'filler' ? { qc: 'pack' } : {}) }); else { const [eq, key, label, safe] = s; steps.push(key ? { n: label, eq, p: (key === 'stew' ? { key, label: '加熱時間', unit: '分', min: 5, max: 180, def: 40, ideal: [30, 60], ax: ['taste', 'texture'] } : { key, label: `${label}温度`, unit: '℃', min: 60, max: 130, def: safe + 3, ideal: [safe, safe + 8], ax: ['texture', 'taste'], safe }) } : { n: FEQ[eq].name, eq }); } }
  return { name: def.name, cat: F0.name, unit: '個', content, store: F0.store, spr: def.spr || null, base: def.ings[0] && def.ings[0].id, em: { frozen: '❄️', retort: '🍛', can: '🥫', chilled: '🥡' }[def.form], basePrice: Math.round(def.cost * 2.4 / 10) * 10 + 100, staff: 0, packs: F0.packs, needSeal: F0.seal ? [F0.seal] : null, ings, steps, orig: 1, scoreMul: .62 + def.score / 260, shelf: F0.shelf };
}
function registerOrig(p) { if (p.origDef && !FTPL[p.tpl]) FTPL[p.tpl] = origTpl(p.origDef); }
function productFromRecipe(r, form) {
  const id = 'orig_' + r.uid + '_' + form; const def = { name: r.name, form, score: r.score, cost: r.cost, ings: (r.ings || []).filter(i => ING[i.id] && !ING[i.id].free && i.g > .05).map(i => ({ id: i.id, g: i.g })), spr: r.match ? recipeSpr(r.match) : null };
  if (!def.ings.length) return null; FTPL[id] = origTpl(def);
  const p = newProduct(id, `${r.name}（${FORMS[form].name}）`); if (!p) return null; p.origDef = def; const v = curVer(p); v.pack.type = FTPL[id].packs[0]; if (FORMS[form].seal) v.pack.seal = FORMS[form].seal; v.note = 'オリジナル料理から'; return p;
}
const _evalVerF3 = evalVer;
evalVer = function (p, ver, ctx) { registerOrig(p); const e = _evalVerF3(p, ver, ctx); const T = FTPL[p.tpl]; if (T && T.scoreMul) { for (const a in e.ax) e.ax[a] = clamp(e.ax[a] * T.scoreMul, 0, 1.05); e.score = Math.round(e.score * T.scoreMul); } e.shelf = shelfDays(p, ver); return e; };
const _migrateF3 = migrate;
migrate = function (s) { const r = _migrateF3(s); if (r.factory) { for (const p of r.factory.products || []) if (p.origDef && !FTPL[p.tpl]) FTPL[p.tpl] = origTpl(p.origDef); for (const k of Object.keys(r.factory.eq || {})) if (!FEQ[k]) delete r.factory.eq[k]; } return r; };
