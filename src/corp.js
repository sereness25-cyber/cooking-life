/* =========================================================
   COOKING LIFE — 会社経営：会計帳簿・法人化・個人/法人資産・税金・銀行融資・簡易株式・事業部・売掛/買掛
   数値はすべて仮設定（CCFG）
   ========================================================= */
const CCFG = {
  found: { money: 1000000, sales: 3000000, fee: 250000, minCap: 100000 },
  tax: { personal: .15, corp: .25, salary: .1 }, month: 30,
  banks: { cho: { name: 'ちょうりょう信用金庫', base: .022, max: 3000000, strict: .35, desc: '地元の銀行。審査はやさしめですが、借りられる額は少なめです' }, megumi: { name: 'めぐみ銀行', base: .016, max: 30000000, strict: .55, desc: '利息が安く、審査はふつうです' }, sakura: { name: 'さくらフードファイナンス', base: .03, max: 100000000, strict: .45, desc: '食品のお店にくわしい会社。たくさん借りられますが、利息は高めです' } },
  divs: ['レストラン事業部', '食品製造事業部', '農業・畜産事業部', '水産・養殖事業部', '小売・販売事業部', 'ブランド事業部']
};
const DIVKEY = { 'レストラン': 'レストラン事業部', '食品製造': '食品製造事業部', '農業・畜産': '農業・畜産事業部', '水産・養殖': '水産・養殖事業部', '小売・販売': '小売・販売事業部', 'ブランド': 'ブランド事業部' };
function BZ() {
  if (!S.biz) S.biz = { sales: 0, profit: 0 };
  const B = S.biz; B.ledger = B.ledger || []; B.month = B.month || {}; B.divs = B.divs || Object.fromEntries(CCFG.divs.map(d => [d, { head: null, budget: 0, policy: '維持', closed: false }])); B.ar = B.ar || []; B.ap = B.ap || []; B.loans = B.loans || []; B.credit = B.credit == null ? 50 : B.credit; B.taxPaid = B.taxPaid || 0; B.months = B.months || [];
  return B;
}
// kind: 'rev' (売上), 'cogs' (売上原価), 'labor' (人件費), 'sell' (販売費), 'cost' (その他営業経費), 'fin' (金融), 'tax'
function bizBook(div, amt, note, kind) {
  const B = BZ(); kind = kind || (amt >= 0 ? 'rev' : 'cost'); const d = DIVKEY[div] || div;
  B.ledger.unshift({ day: S.day, div: d, amt: Math.round(amt), note, kind }); if (B.ledger.length > 400) B.ledger.length = 400;
  const m = B.month[d] = B.month[d] || { rev: 0, cogs: 0, labor: 0, sell: 0, cost: 0 }; if (m[kind] != null) m[kind] += Math.abs(Math.round(amt));
  if (kind === 'rev') B.sales += Math.round(amt);
}
function plOf(m) { const rev = m.rev || 0, gross = rev - (m.cogs || 0); return { rev, gross, op: gross - (m.labor || 0) - (m.sell || 0) - (m.cost || 0) }; }
// capture flows from systems that existed before the ledger
const _endDayCP = endDay;
endDay = function () {
  const B = BZ(); const F = S.factory;
  const rs = S.rest.daySales || 0; if (rs) bizBook('レストラン', rs, 'レストラン売上');
  const f0 = F ? JSON.parse(JSON.stringify(F.fin)) : null;
  const staffWage = S.staff.reduce((a, s) => a + (s.wage || 0), 0);
  const r = _endDayCP.apply(this, arguments);
  if (staffWage) bizBook(staffDiv(), -staffWage, 'スタッフ給与', 'labor');
  if (F && f0) { const d = k => (F.fin[k] || 0) - (f0[k] || 0); if (d('sales')) bizBook('食品製造', d('sales'), '工場の販売'); const c = d('raw') + d('pack') + d('utilities') + d('upkeep'); if (c) bizBook('食品製造', -c, '製造経費', 'cogs'); if (d('labor')) bizBook('食品製造', -d('labor'), '工場作業員', 'labor'); if (d('logistics')) bizBook('食品製造', -d('logistics'), '配送費', 'sell'); if (d('ads') + d('tasting') + d('dev')) bizBook('ブランド', -(d('ads') + d('tasting') + d('dev')), '宣伝・試食・開発', 'sell'); }
  monthlyClose();
  return r;
};
function staffDiv() { return S.rest.owned ? 'レストラン' : '小売・販売'; }
const _slaughterCP = slaughter;
slaughter = function (a) { const r = _slaughterCP(a); if (r && r.sale) bizBook('農業・畜産', r.sale - r.fee, '枝肉の卸売'); return r; };
const _aqHarvestCP = aqHarvest;
aqHarvest = function (f, n, mode) { const m0 = S.money; const r = _aqHarvestCP(f, n, mode); if (mode === 'sell' && S.money > m0) bizBook('水産・養殖', S.money - m0, '養殖物の出荷'); return r; };

/* ---------- company ---------- */
function isCorp() { return !!(S && S.corp && S.corp.founded); }
function foundCheck() { const B = BZ(); const c = [['所持金', S.money, CCFG.found.money, yen], ['累計売上', B.sales + (S.rest.total || 0), CCFG.found.sales, yen]]; return { c, ok: c.every(([, v, n]) => v >= n) }; }
function foundCompany(o) {
  const B = BZ(); if (isCorp()) return 'すでに会社があります';
  const cap = Math.round(o.cap); if (cap < CCFG.found.minCap) return `資本金は${yen(CCFG.found.minCap)}以上`; if (S.money < cap + CCFG.found.fee) return '所持金が足りません（資本金＋設立費用）';
  S.money -= CCFG.found.fee; const personal = S.money - cap;
  S.corp = { founded: S.day, name: o.name, logo: o.logo, form: o.form, hq: o.hq, rep: o.rep, officers: o.officers || [], cap, shares: [{ name: o.rep || 'あなた', pct: 100, you: true }], salary: o.salary || 200000, subs: [] };
  S.personal = { money: personal, taxPaid: 0, loans: [] };
  S.money = cap; // the game's cash from here on is the company's
  bizBook('小売・販売', -CCFG.found.fee, '会社設立費用', 'cost');
  ensureBrand(); return null;
}
// personal ↔ corporate transfers
function corpTransfer(kind, amt) {
  if (!isCorp()) return '会社がありません'; amt = Math.round(amt); if (!(amt > 0)) return '金額を入れてください'; const P = S.personal, C = S.corp, B = BZ();
  if (kind === 'invest') { if (P.money < amt) return '個人資産が足りません'; P.money -= amt; S.money += amt; C.cap += amt; return null; }
  if (kind === 'lendToCorp') { if (P.money < amt) return '個人資産が足りません'; P.money -= amt; S.money += amt; C.ownerLoan = (C.ownerLoan || 0) + amt; return null; }
  if (kind === 'repayOwner') { if (!(C.ownerLoan > 0)) return '会社への貸付はありません'; amt = Math.min(amt, C.ownerLoan); if (S.money < amt) return '会社の資金が足りません'; S.money -= amt; P.money += amt; C.ownerLoan -= amt; return null; }
  if (kind === 'lendToOwner') { if (S.money < amt) return '会社の資金が足りません'; S.money -= amt; P.money += amt; C.loanToOwner = (C.loanToOwner || 0) + amt; return null; }
  if (kind === 'dividend') { const ret = (C.retained || 0); if (amt > ret) return `配当できるのは、これまでの利益の残り（${yen(Math.max(0, ret))}）まで`; if (S.money < amt) return '会社の資金が足りません'; S.money -= amt; C.retained -= amt; const mine = C.shares.filter(s => s.you).reduce((a, s) => a + s.pct, 0) / 100; const net = Math.round(amt * mine * (1 - .2)); P.money += net; P.taxPaid += Math.round(amt * mine * .2); return null; }
  if (kind === 'sellAsset') { if (S.money < amt) return '会社の資金が足りません'; S.money -= amt; P.money += amt; return null; }
  return '不明な取引';
}
function outsideInvest(pct, amt) { const C = S.corp; const me = C.shares.find(s => s.you); if (me.pct - pct < 51) return '会社をあなたが動かすため、株は51%以上持っている必要があります'; me.pct -= pct; C.shares.push({ name: ['エンジェル投資家 高橋', 'フードベンチャーズ', '地域ファンド'][(Math.random() * 3) | 0], pct }); S.money += amt; C.cap += amt; return null; }

/* ---------- monthly close: taxes, salary, loans, AR/AP ---------- */
function monthlyClose() {
  const B = BZ(); B.mdays = (B.mdays || 0) + 1;
  // AR/AP settle daily when due
  for (const a of B.ar.filter(x => !x.paid && x.due <= S.day)) { S.money += a.amt; a.paid = S.day; }
  for (const a of B.ap.filter(x => !x.paid && x.due <= S.day)) { S.money -= a.amt; a.paid = S.day; }
  B.ar = B.ar.filter(x => !x.paid || x.paid > S.day - 30); B.ap = B.ap.filter(x => !x.paid || x.paid > S.day - 30);
  if (B.mdays < CCFG.month) return; B.mdays = 0;
  // P&L of the month
  const tot = { rev: 0, cogs: 0, labor: 0, sell: 0, cost: 0 }; for (const d in B.month) for (const k in tot) tot[k] += B.month[d][k] || 0;
  if (isCorp()) { const C = S.corp; const sal = C.salary || 0; S.money -= sal; tot.labor += sal; const itax = Math.round(sal * CCFG.tax.salary); S.personal.money += sal - itax; S.personal.taxPaid += itax; }
  // loans
  let interest = 0; for (const L of B.loans.filter(l => l.bal > 0)) { const r = loanPay(L); interest += r.interest; }
  for (const L of (S.personal ? S.personal.loans : []).filter(l => l.bal > 0)) loanPay(L, true);
  const pl = plOf(tot); const pre = pl.op - interest;
  const rate = isCorp() ? CCFG.tax.corp : CCFG.tax.personal; const tax = Math.max(0, Math.round(pre * rate));
  if (tax) { S.money -= tax; B.taxPaid += tax; }
  if (isCorp()) S.corp.retained = (S.corp.retained || 0) + pre - tax;
  B.months.unshift({ day: S.day, ...tot, interest, tax, op: pl.op, net: pre - tax, divs: JSON.parse(JSON.stringify(B.month)) }); B.months.length = Math.min(B.months.length, 24);
  B.month = {};
  B.credit = clamp(B.credit + (pre > 0 ? 2 : -3) + (S.money > 0 ? 1 : -5), 0, 100);
  for (const L of B.loans) if (L.type === 'var' && L.bal > 0) L.rate = clamp(r1((L.rate + (Math.random() - .45) * .004) * 1000) / 1000, .005, .12);
  setTimeout(() => toast(`📊 月次決算：営業利益 ${yen(pl.op)}・税金 ${yen(tax)}${interest ? `・支払利息 ${yen(interest)}` : ''}`, 5000), 900);
}
function loanPay(L, personal) {
  const pay = Math.min(L.bal * (1 + L.rate / 12), L.monthly); const interest = Math.round(L.bal * L.rate / 12); const prin = Math.round(pay - interest);
  const wallet = personal ? S.personal : S;
  if (wallet.money >= pay) { wallet.money -= Math.round(pay); L.bal = Math.max(0, L.bal - prin); L.paid = (L.paid || 0) + 1; L.late = 0; }
  else { L.late = (L.late || 0) + 1; L.bal += Math.round(L.bal * .015); BZ().credit = clamp(BZ().credit - 12, 0, 100); setTimeout(() => toast(`⚠ ${CCFG.banks[L.bank].name}への返済が遅れた（遅れ${L.late}回・遅れた分のお金が上乗せされます）`, 5000), 1200); if (L.late >= 3) setTimeout(() => toast('🚨 返済の遅れが続いています。お金のやりくりを直さないと、会社がつぶれてしまいます', 6000), 1600); }
  return { interest: L.late ? 0 : interest };
}
/* ---------- bank screening ---------- */
function screen(bankId, o) {
  const B = BZ(); const K = CCFG.banks[bankId]; const M = B.months.slice(0, 3); const avgRev = M.length ? M.reduce((a, m) => a + m.rev, 0) / M.length : (B.sales / Math.max(1, S.day / 30)); const avgNet = M.length ? M.reduce((a, m) => a + m.net, 0) / M.length : 0;
  const n = o.months; const r0 = K.base + (100 - B.credit) / 2000 + (o.type === 'var' ? -.004 : 0) + (o.collateral ? -.006 : 0) + (o.guarantee ? -.003 : 0) + (o.purpose === 'equip' ? -.002 : 0); const rate = Math.max(.005, r1(r0 * 1000) / 1000);
  const monthly = Math.round(o.amt * (rate / 12) / (1 - Math.pow(1 + rate / 12, -n)));
  const ability = avgNet > 0 ? monthly / avgNet : 9; const lev = (B.loans.reduce((a, l) => a + l.bal, 0) + o.amt) / Math.max(1, avgRev * 12);
  let score = B.credit / 100 * .35 + clamp(1.2 - ability, 0, 1) * .3 + clamp(1 - lev, 0, 1) * .15 + ({ good: .15, ok: .08, none: 0 }[o.plan] || 0) + (o.collateral ? .1 : 0) + (o.guarantee ? .05 : 0) + (isCorp() === (o.who === 'corp') ? 0 : -.1);
  const ok = o.amt <= K.max && score >= K.strict; const why = !ok ? (o.amt > K.max ? `上限は${yen(K.max)}です` : ability > 1.2 ? '毎月返すお金に対して、利益が足りないと言われました' : B.credit < 40 ? 'まだ信用が足りないと言われました' : 'これまでの実績がまだ足りないと言われました') : '';
  return { ok, rate, monthly, score: Math.round(score * 100), why, need: Math.round(K.strict * 100) };
}
function borrow(bankId, o) { const s = screen(bankId, o); if (!s.ok) return s; const L = { id: nid(), bank: bankId, who: o.who, purpose: o.purpose, amt: o.amt, bal: o.amt, rate: s.rate, type: o.type, months: o.months, monthly: s.monthly, collateral: o.collateral, guarantee: o.guarantee, day: S.day, paid: 0, late: 0 }; if (o.who === 'personal' && S.personal) { S.personal.loans.push(L); S.personal.money += o.amt; } else { BZ().loans.push(L); S.money += o.amt; } return s; }
function prepay(L, amt, personal) { const W = personal ? S.personal : S; amt = Math.min(amt, L.bal); if (W.money < amt) return '資金が足りません'; W.money -= amt; L.bal -= amt; return null; }
function refinance(L, bankId) { const s = screen(bankId, { amt: L.bal, months: Math.max(6, L.months - L.paid), type: 'fixed', who: L.who, purpose: L.purpose, collateral: L.collateral, guarantee: L.guarantee, plan: 'ok' }); if (!s.ok) return s.why; if (s.rate >= L.rate) return `今より利息が安くなりません（${(s.rate * 100).toFixed(1)}%）`; L.bank = bankId; L.rate = s.rate; L.monthly = s.monthly; L.months = Math.max(6, L.months - L.paid); L.paid = 0; return null; }

/* ---------- AR/AP hooks: B2B sales are paid on terms ---------- */
const _fearnCP = fearn;
fearn = function (v) { const F = FS2(); F.fin.sales += v; F.today = F.today || {}; F.today.sales = (F.today.sales || 0) + v; BZ().ar.push({ id: nid(), amt: v, due: S.day + 14, day: S.day, note: '工場の納品（14日後にお金が入ります）' }); };
