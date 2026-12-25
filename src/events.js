/* =========================================================
   COOKING LIFE — 季節のイベント（季節ごとに2つ、3日間。120日ごとにくり返す）
   お題の料理を60点以上でごほうび（1回のイベントで1度）・食材2割引・レストランの客2割増し。数値は仮
   ========================================================= */
const EVT_REWARD = 5000, EVT_DISC = .8, EVT_CUST = 1.2, EVT_MIN = 60;
const EVENTS = [
  { id: 'hina', name: 'ひな祭り', sea: 0, from: 3, to: 5, dish: 'chirashi', ings: ['kome', 'rice', 'egg', 'shrimp'] },
  { id: 'hanami', name: 'お花見', sea: 0, from: 20, to: 22, dish: 'shortcake', ings: ['strawberry', 'cream'] },
  { id: 'matsuri', name: '夏祭り', sea: 1, from: 8, to: 10, dish: 'yakisoba', ings: ['ramen', 'cabbage', 'pork'] },
  { id: 'doyo', name: '土用の丑の日', sea: 1, from: 22, to: 24, dish: 'kabayaki', ings: ['unagi_mi', 'unagi_whole'] },
  { id: 'tsukimi', name: 'お月見', sea: 2, from: 10, to: 12, dish: 'pumpkin', ings: ['kabocha', 'milk'] },
  { id: 'harvest', name: '収穫祭', sea: 2, from: 24, to: 26, dish: 'creamstew', ings: ['potato', 'carrot', 'onion'] },
  { id: 'fugu', name: 'ふぐの季節', sea: 3, from: 10, to: 12, dish: 'tecchiri', ings: ['fg_mi', 'fugu_whole', 'hakusai'] },
  { id: 'bansan', name: '冬の晩餐会', sea: 3, from: 24, to: 26, dish: 'beefstew', ings: ['beef', 'b_shank', 'b_bara'] }
];
/** その日のイベント（なければ null） */
function evtOn(day = S.day) { const sea = Math.floor((day - 1) / 30) % 4, d = (day - 1) % 30 + 1; return EVENTS.find(e => e.sea === sea && d >= e.from && d <= e.to) || null; }
/** 何日後に始まるイベントか（3日以内のもの） */
function evtSoon(day = S.day) { for (let k = 1; k <= 3; k++) { const e = evtOn(day + k); if (e && e !== evtOn(day)) return [e, k]; } return null; }
function evtLeft(day = S.day) { const e = evtOn(day); return e ? e.to - ((day - 1) % 30 + 1) : 0; }
function evtKey(e, day = S.day) { return e.id + ':' + Math.floor((day - 1) / 120); }
/** お題の料理ができたらごほうび。メッセージを返す */
function evtDish(ev) {
  const e = evtOn(); if (!e || !ev || ev.match !== e.dish || ev.total < EVT_MIN || ev.cls === '調理失敗') return null;
  if (!S.evt) S.evt = { done: {} }; const k = evtKey(e); if (S.evt.done[k]) return null;
  S.evt.done[k] = S.day; S.money += EVT_REWARD; return `${e.name}のお題「${RECIPE[e.dish].name}」達成！ ごほうび ${yen(EVT_REWARD)}`;
}
// 食材の割引
const _priceMulE = priceMul;
priceMul = function (id) { const m = _priceMulE.apply(this, arguments); const e = S && evtOn(); return e && e.ings.includes(id) ? m * EVT_DISC : m; };
// レストランの客を増やす（次の客が来るまでの時間を短くする）
const _restTickE = restTick;
restTick = function (now) { const R = S.rest; const before = R.nextSpawn; const r = _restTickE.apply(this, arguments); if (R.nextSpawn !== before && R.nextSpawn > now && evtOn()) R.nextSpawn = now + (R.nextSpawn - now) / EVT_CUST; return r; };
// 料理の完成
const _finishDishE = finishDish;
finishDish = function () { const d0 = S.dishes; const r = _finishDishE.apply(this, arguments); if (S.dishes > d0 && _qCap) { const m = evtDish(_qCap); if (m) { setTimeout(() => toast(m, 4500), 900); save(); renderTop(); } } return r; };
// 今日のメモ
const _hubNotesE = hubNotes;
hubNotes = function () { const n = _hubNotesE.apply(this, arguments); const s = evtSoon(); if (s) n.unshift(`<b style="color:#f2c063">あと${s[1]}日で「${s[0].name}」</b>：お題は「${esc(RECIPE[s[0].dish].name)}」`); return n; };
// ホームの帯
const _renderHubE = renderHub;
renderHub = function () {
  const r = _renderHubE.apply(this, arguments); const e = S && evtOn(); const at = document.querySelector('#hub .hb-ach') || document.querySelector('#hub .hb-quest');
  if (e && at) {
    const done = S.evt && S.evt.done[evtKey(e)]; const left = evtLeft(); const names = e.ings.filter(i => ING[i]).map(i => ING[i].name).join('・');
    at.insertAdjacentHTML('beforebegin', `<section class="hb-evt" style="margin:12px 0 0;border:1.5px solid #e0a040;border-radius:14px;padding:10px 12px;background:linear-gradient(180deg,rgba(110,58,18,.92),rgba(50,26,10,.92))"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="color:#ffd27a;font-size:16px">${esc(e.name)} 開催中</b><small style="color:#f0d8b0">${left ? `あと${left}日` : '今日まで'}</small></div><div style="font-size:13px;color:#f3e6cf;margin-top:4px">お題「${esc(RECIPE[e.dish].name)}」を${EVT_MIN}点以上で作ると ${yen(EVT_REWARD)}${done ? '（達成済み）' : ''}</div><div style="font-size:12px;color:#d8c8ac;margin-top:2px">${esc(names)}が2割引${S.rest.owned ? '・レストランのお客が2割増し' : ''}</div></section>`);
  }
  return r;
};
