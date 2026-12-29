/* =========================================================
   COOKING LIFE — デバッグ機能
   開き方：設定 →「デバッグ」／ Ctrl+Shift+D ／ URLに ?debug ／ 画面右下の🐞（有効時）
   ========================================================= */
const DBG = { errors: [], on: false, fps: 0, fpsT: 0, fpsN: 0, tab: 'main', speedMul: 1 };
try { DBG.on = /[?&#]debug/.test(location.href) || localStorage.getItem('cookinglife.debug') === '1'; } catch (e) { }
window.addEventListener('error', e => dbgErr(e.message, (e.error && e.error.stack) || `${e.filename}:${e.lineno}`));
window.addEventListener('unhandledrejection', e => dbgErr(String(e.reason && e.reason.message || e.reason), e.reason && e.reason.stack));
function dbgErr(msg, stack) { DBG.errors.unshift({ t: new Date().toLocaleTimeString(), screen: typeof UI !== 'undefined' ? UI.screen : '?', msg: String(msg), stack: String(stack || '').split('\n').slice(0, 4).join('\n') }); DBG.errors.length = Math.min(DBG.errors.length, 50); dbgBadge(); }
function dbgBadge() {
  let b = document.getElementById('dbgFab');
  if (!DBG.on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'dbgFab'; b.setAttribute('aria-label', 'デバッグ'); b.onclick = () => debugModal(); document.body.appendChild(b); }
  b.innerHTML = `🐞${DBG.errors.length ? `<span>${DBG.errors.length}</span>` : ''}<small>${DBG.fps ? DBG.fps + 'fps' : ''}</small>`;
}
document.addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) { e.preventDefault(); DBG.on = true; try { localStorage.setItem('cookinglife.debug', '1'); } catch (x) { } dbgBadge(); debugModal(); } });
(function fpsLoop(t) { DBG.fpsN++; if (t - DBG.fpsT > 1000) { DBG.fps = DBG.fpsN; DBG.fpsN = 0; DBG.fpsT = t; if (DBG.on) dbgBadge(); } requestAnimationFrame(fpsLoop); })(0);
setTimeout(dbgBadge, 800);

const _settingsModalDBG = settingsModal;
settingsModal = function () {
  _settingsModalDBG();
  const list = document.querySelector('#modal .list'); if (!list) return;
  list.insertAdjacentHTML('beforeend', `<div class="item"><div class="grow">デバッグ<div class="s">お金・食材・日数・スキルの操作、状態の確認、エラー記録</div></div><button class="btn sm" data-x="dbg">開く</button></div>`);
  list.querySelector('[data-x=dbg]').onclick = () => { DBG.on = true; try { localStorage.setItem('cookinglife.debug', '1'); } catch (e) { } dbgBadge(); debugModal(); };
};

function dbgDone(msg) { save(); try { renderTop(); } catch (e) { } toast('🐞 ' + msg); if (UI.screen !== 'kitchen') render(); else if (typeof updateKitchen === 'function') updateKitchen(); debugModal(); }
const DBG_TABS = [['main', '基本'], ['ing', '食材'], ['skill', 'スキル・解放'], ['prod', '牧場・養殖'], ['kitchen', 'キッチン'], ['state', '状態・セーブ'], ['err', 'エラー']];
function debugModal() {
  if (!S) { toast('ゲームを開始してから使えます'); return; }
  const tab = DBG.tab; let h = '';
  const btn = (k, label, cls = '') => `<button class="btn sm ${cls}" data-d="${k}">${label}</button>`;
  const row = (title, sub, btns) => `<div class="item"><div class="grow"><div class="t">${title}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div><div class="row" style="justify-content:flex-end">${btns}</div></div>`;
  if (tab === 'main') {
    h += row('所持金', yen(S.money), btn('money:10000', '+1万') + btn('money:100000', '+10万') + btn('money:1000000', '+100万') + btn('money0', '0にする'));
    h += row('日付・時刻', `${S.day}日目 ${String(Math.floor(S.min / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.min % 60)).padStart(2, '0')}・${season()}・${S.weather}`, btn('day:1', '+1日') + btn('day:7', '+7日') + btn('day:30', '季節を進める') + btn('morning', '朝9時に'));
    h += row('天気', '', ['晴れ', 'くもり', '雨'].map(w => btn('weather:' + w, w)).join(''));
    h += row('調理シミュレーション速度', `現在 ×${UI.speed}`, [1, 4, 8, 16, 32].map(s => btn('speed:' + s, '×' + s, UI.speed === s ? 'on' : '')).join(''));
    h += row('移動', '任意の画面へ直接移動', ['title', 'hub', 'kitchen', 'shop', 'inv', 'recipes', 'rest', 'cafe', 'ranch', 'aqua', 'fish', 'research', 'contest', 'staff', 'tools'].map(s => btn('go:' + s, ({ title: 'タイトル', hub: '行き先' }[s] || SCREEN_NAME[s] || s).replace(/・.*/, ''))).join(''));
    h += row('ショップ', '全店舗の解放条件（料理数）を満たす', btn('dishes', '料理数を20に'));
    h += row('🐞ボタン', '画面右下に常に表示（FPS・エラー数）', btn('fab', DBG.on ? '表示中（消す）' : '表示する', DBG.on ? 'on' : ''));
  } else if (tab === 'ing') {
    const q = DBG.q || '';
    h += `<div class="row"><input type="text" id="dbgQ" placeholder="食材を検索（名前・ID）" value="${esc(q)}" style="flex:1"><select id="dbgQual">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === (DBG.qual || 3) ? 'selected' : ''}>品質★${n}</option>`).join('')}</select></div>`;
    h += row('まとめて追加', '', btn('ingall', '基本食材＋調味料を全部') + btn('ingparts', '部位を全部') + btn('ingwhole', '丸ごと・ブロック全種') + btn('ingfresh', '在庫の鮮度を100に') + btn('ingclear', '在庫を空に', 'hot'));
    const ids = Object.values(ING).filter(I => !q || I.name.includes(q) || I.id.includes(q)).slice(0, 40);
    h += `<div class="list" style="max-height:40vh;overflow:auto">${ids.map(I => row(`${swHTML(I.id, 'width:22px;height:22px;vertical-align:middle;border-radius:5px')} ${esc(I.name)} <span class="muted" style="font-size:11px">${I.id}</span>`, `在庫 ${Math.round(invAmt(I.id))}${I.unit}・${esc(I.cat)}`, btn('add:' + I.id + ':1', I.unit === 'g' || I.unit === 'ml' ? `+${I.buyQty || 100}${I.unit}` : `+1${I.unit}`) + btn('add:' + I.id + ':10', '×10'))).join('')}</div>`;
  } else if (tab === 'skill') {
    h += row('料理人スキル', Object.keys(S.skills).map(k => `${SKILLS[k].name} Lv${lvl(S.skills[k])}`).join('・'), btn('skill:3', '全部Lv3') + btn('skill:6', '全部Lv6') + btn('skill:10', '全部Lv10') + btn('skill:1', 'Lv1に戻す'));
    h += row('専門技術', Object.keys(SPEC).length + '種', btn('spec:5', '全部Lv5') + btn('spec:10', '全部Lv10') + btn('spec:1', 'Lv1に戻す'));
    h += row('レシピ図鑑', `定番 ${Object.keys(S.discovered).filter(x => RECIPE[x]).length}/${RECIPES.length}`, btn('recall', '全レシピ発見') + btn('recnone', '未発見に戻す'));
    h += row('食材図鑑', `${Object.keys(S.seen).length}種`, btn('seenall', '全食材を発見'));
    h += row('道具・設備', '', btn('toolsall', 'フライパン・包丁・計測器を全部') + btn('layoutall', '厨房設備を全部') + btn('license', 'ふぐ免許・熟成庫・業務用冷蔵庫'));
    h += row('レストラン', S.rest.owned ? `評判${r1(S.rest.rep)}` : '未開業', btn('restown', '開業済みにする') + btn('rep5', '評判★5'));
    h += row('スタッフ', `${S.staff.length}人`, btn('staffadd', '優秀なスタッフを1人追加') + btn('stafffresh', '疲労を回復'));
  } else if (tab === 'prod') {
    const R = ranchState(), A = aquaState();
    h += row('牧場', `動物${R.animals.length}・設備${Object.keys(R.fac).length}`, btn('rfacall', '全施設を建設') + btn('rfeed', '飼料を各100kg') + btn('ranimals', '各種の動物を追加') + btn('rgrow', '全頭を生産期・健康100に') + btn('rprod', '乳・卵を溜める'));
    h += row('養殖場', `設備${A.facs.length}`, btn('afacall', '全設備＋ふ化場') + btn('afeed', '餌を各200kg') + btn('astock', '空き設備に種苗') + btn('agrow', '全ロットを出荷サイズに') + btn('aheal', '水質・健康を回復'));
    h += row('時間を進める', '牧場・養殖場・農場の日次処理だけを実行（日付は進めない）', btn('pday:1', '1日分') + btn('pday:7', '7日分'));
    h += row('農場', '', btn('farmgrow', '全区画を収穫できる状態に'));
    h += row('会社', isCorp() ? `${esc(S.corp.name)}・会社資金${yen(S.money)}・個人${yen(S.personal.money)}` : '個人事業', isCorp() ? btn('cpmoney', '会社に+100万') + btn('pmoney', '個人に+100万') + btn('month', '月次決算まで進める') : btn('corp', '会社を無料で設立（資本金100万）'));
    h += row('食品工場', S.factory && S.factory.size ? `${FCFG.sizes[S.factory.size].name}` : (S.factory && S.factory.unlocked ? '解放済み' : '未解放'), btn('funlock', '解放する') + btn('fbuild', '小規模工場を無料で建設') + btn('fequip', '全設備＋車両＋作業員') + btn('fraw', '原材料を大量に') + btn('fday', '工場を1日進める'));
  } else if (tab === 'kitchen') {
    const k = K();
    h += row('キッチン', STATIONS.map(st => `${ST_NAME[st]}${k[st].pieces.length}`).join('・'), btn('kclear', '全部片付ける', 'hot') + btn('kcool', '火を止めて室温に'));
    h += row('調理の確認', '皿の上をその場で採点（完成扱いにはしない）', btn('keval', '皿を評価'));
    const ev = DBG.ev;
    if (ev) h += `<pre class="dbg-pre">${esc(ev)}</pre>`;
    const all = STATIONS.flatMap(st => k[st].pieces.map(p => [st, p]));
    h += `<div class="list" style="max-height:38vh;overflow:auto">${all.slice(0, 40).map(([st, p]) => row(`${ST_NAME[st]}：${esc(pieceName(p))}`, `${r1(p.w)}g・中心${Math.round(p.core)}℃（最高${Math.round(p.maxCore)}）・焼き色${r1(Math.max(p.brB, p.brT))}・柔${r1(p.soft)}・水分${Math.round(p.moist * 100)}%・鮮度${Math.round(p.fresh)}${pieceSafe(p).length ? '・<b style="color:var(--hot)">⚠' + esc(pieceSafe(p)[0]) + '</b>' : ''}`, btn('pc:' + p.id + ':cook', '中心75℃') + btn('pc:' + p.id + ':raw', '生に') + btn('pc:' + p.id + ':json', 'JSON'))).join('') || '<div class="muted">調理中の食材はありません</div>'}</div>`;
  } else if (tab === 'state') {
    let size = 0; try { size = (localStorage.getItem(slotKey()) || '').length; } catch (e) { }
    h += row('セーブデータ', `${Math.round(size / 1024)}KB・在庫${S.inv.length}ロット・カスタム食材${Object.keys(S.custom).length}`, btn('export', '書き出し（コピー）') + btn('import', '読み込み') + btn('savenow', '今すぐセーブ'));
    h += row('バージョン情報', `ING ${Object.keys(ING).length}・レシピ ${RECIPES.length}・スプライト ${Object.keys(SPRITE_MAP).length}・部位 ${Object.keys(PARTS).length}`, '');
    h += row('状態を見る', 'Sの主要項目をJSONで表示', ['skills', 'spec', 'tools', 'rest', 'research', 'ranch', 'aqua', 'prod', 'farm'].map(k => btn('show:' + k, k)).join(''));
    if (DBG.show) h += `<pre class="dbg-pre">${esc(DBG.show)}</pre>`;
    h += row('データ検査', 'レシピや画像の参照切れを調べる', btn('check', '検査する'));
    if (DBG.check) h += `<pre class="dbg-pre">${esc(DBG.check)}</pre>`;
    h += row('セーブを消す', '最初からやり直す', btn('wipe', '削除', 'hot'));
  } else if (tab === 'err') {
    h += row('エラー記録', `${DBG.errors.length}件（このページを開いてから）`, btn('errclear', 'クリア') + btn('errtest', 'テスト用エラーを出す'));
    h += DBG.errors.map(e => `<div class="item" style="display:block"><div class="t" style="color:var(--hot)">${esc(e.t)}［${esc(e.screen)}］${esc(e.msg)}</div><pre class="dbg-pre">${esc(e.stack)}</pre></div>`).join('') || '<p class="muted">エラーはありません 🎉</p>';
  }
  const b = modal(`<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">🐞 デバッグ</h3><button class="btn sm" data-x="close">閉じる</button></div><div class="row dbg-tabs">${DBG_TABS.map(([k, n]) => `<button class="btn sm ${tab === k ? 'on' : ''}" data-dt="${k}">${n}${k === 'err' && DBG.errors.length ? `（${DBG.errors.length}）` : ''}</button>`).join('')}</div><div class="list dbg-body">${h}</div>`, 'wide dbg');
  b.querySelector('[data-x=close]').onclick = closeModal;
  b.querySelectorAll('[data-dt]').forEach(x => x.onclick = () => { DBG.tab = x.dataset.dt; debugModal(); });
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { try { dbgAct(x.dataset.d); } catch (e) { dbgErr(e.message, e.stack); toast('🐞 失敗：' + e.message); } });
  const qi = b.querySelector('#dbgQ'); if (qi) { qi.oninput = () => { DBG.q = qi.value; clearTimeout(DBG.qt); DBG.qt = setTimeout(() => { debugModal(); const n = $('#dbgQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); }; b.querySelector('#dbgQual').onchange = e => DBG.qual = +e.target.value; }
}
function dbgAct(k) {
  const [a, x, y] = k.split(':'); const R = ranchState(), A = aquaState(); const q = DBG.qual || 3;
  const addIng = (id, n = 1) => { const I = ING[id]; if (!I || I.free) return; const amt = (I.unit === 'g' || I.unit === 'ml') ? (I.buyQty || 100) * n : n; invAdd(id, amt, q, 100); S.seen[id] = 1; };
  switch (a) {
    case 'money': S.money += +x; return dbgDone(`${yen(+x)} 追加`);
    case 'money0': S.money = 0; return dbgDone('所持金を0にした');
    case 'day': { const n = +x; for (let i = 0; i < n; i++) { endDay(); closeModal(); } return dbgDone(`${n}日進めた（${S.day}日目）`); }
    case 'morning': S.min = 540; return dbgDone('朝9時にした');
    case 'weather': S.weather = x; return dbgDone(`天気を${x}に`);
    case 'speed': UI.speed = +x; return dbgDone(`速度 ×${x}`);
    case 'go': closeModal(); UI.screen = x; render(); return;
    case 'dishes': S.dishes = Math.max(S.dishes, 20); return dbgDone('料理数20');
    case 'fab': DBG.on = !DBG.on; try { localStorage.setItem('cookinglife.debug', DBG.on ? '1' : '0'); } catch (e) { } dbgBadge(); return debugModal();
    case 'add': addIng(x, +y); return dbgDone(`${ING[x].name}を追加`);
    case 'ingall': for (const I of Object.values(ING)) if (!I.part && !I.anat && !I.mixComp && !I.agedOf && I.tier < 9 && I.kind !== 'drink' && !I.free) addIng(I.id); return dbgDone('基本食材と調味料を追加');
    case 'ingparts': for (const id in PARTS) if (ING[id] && ING[id].part) addIng(id, 3); return dbgDone('部位を全種追加（各300g）');
    case 'ingwhole': for (const id in ANAT) if (ING[id]) addIng(id); return dbgDone('丸ごと・ブロックを全種追加');
    case 'ingfresh': for (const l of S.inv) l.fresh = 100; return dbgDone('鮮度を100に');
    case 'ingclear': confirmBox('在庫をすべて削除しますか？', '削除', () => { S.inv = []; dbgDone('在庫を空にした'); }); return;
    case 'skill': for (const s in S.skills) S.skills[s] = XP_T[clamp(+x - 1, 0, 9)]; return dbgDone(`スキルをLv${x}に`);
    case 'spec': S.spec = S.spec || {}; for (const s in SPEC) S.spec[s] = XP_T[clamp(+x - 1, 0, 9)]; return dbgDone(`専門技術をLv${x}に`);
    case 'recall': for (const r of RECIPES) S.discovered[r.id] = S.discovered[r.id] || 80; return dbgDone('全レシピを発見済みに');
    case 'recnone': S.discovered = {}; return dbgDone('レシピを未発見に戻した');
    case 'seenall': for (const id in ING) S.seen[id] = 1; return dbgDone('全食材を発見');
    case 'toolsall': S.tools.pans = Object.keys(PANS); S.tools.knives = Object.keys(KNIVES); for (const g in GEAR) if (!/license|agingfridge|bigfridge/.test(g)) S.tools[g] = true; S.tools.sharp = 100; return dbgDone('道具を全部入手');
    case 'layoutall': S.layoutOwned = S.layoutOwned || {}; for (const id in EQUIP) S.layoutOwned[id] = 1; return dbgDone('厨房設備を全部入手');
    case 'license': S.tools.license_fugu = S.tools.agingfridge = S.tools.bigfridge = true; applyCap(); return dbgDone('ふぐ免許・熟成庫・業務用冷蔵庫');
    case 'restown': S.rest.owned = true; return dbgDone('レストランを開業済みに');
    case 'rep5': S.rest.rep = 5; return dbgDone('評判★5');
    case 'staffadd': { const s = makeApplicant('scout'); for (const k2 in s.sk) s.sk[k2] = 9; s.husb = 9; s.name += '（デバッグ）'; S.staff.push(s); return dbgDone(`${s.name}を採用`); }
    case 'stafffresh': for (const s of S.staff) s.fatigue = 0; return dbgDone('疲労を回復');
    case 'rfacall': for (const h in RFAC) R.fac[h] = R.fac[h] || { lv: RFAC[h].cap ? 3 : 1, dirt: 0 }; return dbgDone('牧場の全施設を建設');
    case 'rfeed': for (const f in FEEDS) if (FEEDS[f].for.some(s => RSP[s])) R.feed[f] = Math.max(R.feed[f] || 0, 100); return dbgDone('飼料を補充');
    case 'ranimals': for (const sp in RSP) { const T = RSP[sp]; if (!R.fac[T.house]) R.fac[T.house] = { lv: 3, dirt: 0 }; const bk = Object.keys(T.breeds)[0]; for (const sx of ['♀', '♂']) R.animals.push(makeAnimal(sp, bk, { sex: sx, w: T.breeds[bk].maxW * .6 })); } return dbgDone('各種の動物を追加');
    case 'rgrow': for (const an of R.animals) { const T = RSP[an.sp]; an.age = Math.max(an.age, T.stages[3]); an.w = Math.max(an.w, T.breeds[an.breed].maxW * .9); an.health = 100; an.stress = 5; an.sick = null; } return dbgDone('全頭を生産期に');
    case 'rprod': for (const an of R.animals) { const T = RSP[an.sp]; if (T.milk && an.sex === '♀') an.milkPend = 2000; if (T.egg && an.sex === '♀') an.eggPend = 6; if (T.wool) an.wool = 6; } if (R.fac.beehive) R.honey = 300; return dbgDone('生産物を溜めた');
    case 'afacall': for (const t in AQF) if (!A.facs.some(f => f.type === t)) A.facs.push({ id: nid(), type: t, up: { heater: 1, filter: 1, aerator: 1 }, T: 20, wq: 95, o2: 95, lot: null }); A.extra.hatchery = 1; return dbgDone('養殖設備を全種');
    case 'afeed': for (const f in FEEDS) if (FEEDS[f].for.some(s => !RSP[s])) A.feed[f] = Math.max(A.feed[f] || 0, 200); return dbgDone('餌を補充');
    case 'astock': { let n = 0; for (const f of A.facs) if (!f.lot) { const sp = Object.keys(AQS).find(s => AQS[s].fac.includes(f.type)); const S0 = AQS[sp]; const cnt = Math.round(aqCap(f) * .5); f.lot = { no: `DBG-${f.id}`, sp, count: cnt, w: S0.w0, health: 90, age: 0, age0: 0, gm: 1, lastFeed: S0.feed || null, cost: 0, hist: [], qAcc: 0, fatAcc: 0, start: S.day }; n++; } return dbgDone(`${n}設備に種苗を投入`); }
    case 'agrow': for (const f of A.facs) if (f.lot) { const S0 = AQS[f.lot.sp]; f.lot.w = S0.tw * 1.15; f.lot.age = Math.max(f.lot.age, S0.days); f.lot.qAcc = .9 * f.lot.age; f.lot.fatAcc = .5 * f.lot.age; } return dbgDone('全ロットを出荷サイズに');
    case 'aheal': for (const f of A.facs) { f.wq = 100; f.o2 = 100; if (f.lot) f.lot.health = 100; } return dbgDone('水質・健康を回復');
    case 'pday': { const n = +x; for (let i = 0; i < n; i++) { farmDay(); } return dbgDone(`牧場・養殖場・農場を${n}日分進めた`); }
    case 'corp': { if (isCorp()) return dbgDone('すでに会社があります'); S.money += 1000000 + CCFG.found.fee; const e = foundCompany({ name: '株式会社クッキングライフ', logo: '🍳', form: '株式会社', hq: '自宅', rep: 'あなた', officers: [], cap: 1000000, salary: 200000 }); return dbgDone(e || `${S.corp.name}を設立した`); }
    case 'cpmoney': S.money += 1000000; return dbgDone('会社の資金 +100万');
    case 'pmoney': S.personal.money += 1000000; return dbgDone('個人資産 +100万');
    case 'month': { const B = BZ(); const n = CCFG.month - (B.mdays || 0); for (let i = 0; i < n; i++) { endDay(); closeModal(); } return dbgDone(`${n}日進めて月次決算`); }
    case 'funlock': FS2().unlocked = true; return dbgDone('食品工場を解放');
    case 'fbuild': { const F = FS2(); F.unlocked = true; if (!F.size) { F.size = 's'; F.clock = nowT(); F.customers = FCUST0.map(([n, t, d], i) => ({ id: 'C' + (i + 1), name: n, type: t, dist: d, trust: 30, status: i < 1 ? 'active' : 'none' })); F.brands.push({ id: fNewId('BR'), name: 'マイフーズ', color: '#c0392b', concept: '家庭的', target: 'ファミリー', logo: '★', aware: 5, trust: 30, pop: 10, repeat: 10 }); F.workers = 4; } return dbgDone('工場を建設'); }
    case 'fequip': { const F = FS2(); for (const k in FEQ) F.eq[k] = F.eq[k] || { lv: 1, cond: 1, broken: false }; if (!F.vehicles.length) for (const k of ['small', 'reefer', 'freezer']) F.vehicles.push({ id: fNewId('V'), type: k, cond: 1 }); F.workers = Math.max(F.workers, 12); return dbgDone('設備・車両・作業員をそろえた'); }
    case 'fraw': { for (const T of Object.values(FTPL)) for (const s2 of T.ings) for (const id of s2.ids) if (ING[id] && !ING[id].free) rawAdd(id, (ING[id].unit === 'g' || ING[id].unit === 'ml') ? 200000 : 2000, 3, null); return dbgDone('原材料を補充'); }
    case 'fday': endDay(); closeModal(); return dbgDone('1日進めた');
    case 'farmgrow': for (const p of farmState().plots) if (p.crop) p.grow = CROPS[p.crop].days; return dbgDone('農場を収穫できる状態に');
    case 'kclear': S.kitchen = freshKitchen(); UI.sel.clear(); return dbgDone('キッチンを片付けた');
    case 'kcool': { const kk = K(); kk.pan.heat = 0; kk.pot.heat = 0; if (kk.oven) kk.oven.on = false; return dbgDone('火を止めた'); }
    case 'keval': { const L = K().plate; const ev = evaluateDish(L.pieces, L.pool, L); DBG.ev = ev ? `${ev.total}点 ${ev.cls}「${ev.name}」 match=${ev.match}(${r1(ev.matchScore)})\n味${r1(ev.sub.taste)} 食感${r1(ev.sub.texture)} 香り${r1(ev.sub.aroma)} 見た目${r1(ev.sub.look)} 技術${r1(ev.sub.tech)} 独創${r1(ev.sub.creat)}\n味ベクトル ${ev.c.map(v => r1(v)).join(' / ')}\n注意 ${ev.notes.join('・') || 'なし'}\n安全 ${ev.unsafe.join('・') || 'OK'}\n材料 ${Object.entries(ev.ingG).map(([i, g]) => `${i}:${Math.round(g)}g`).join(' ')}` : '皿が空です'; return debugModal(); }
    case 'pc': { const p = STATIONS.flatMap(st => K()[st].pieces).find(pp => pp.id === +x); if (!p) return; if (y === 'cook') { p.core = p.maxCore = p.mxB = p.mxT = 75; p.hist.pan = Math.max(p.hist.pan || 0, 60); } else if (y === 'raw') { p.core = p.maxCore = p.mxB = p.mxT = 5; p.brB = p.brT = 0; p.hist = {}; } else { DBG.ev = JSON.stringify(p, null, 1).slice(0, 3000); return debugModal(); } return dbgDone('食材の状態を変更'); }
    case 'export': { const t = JSON.stringify(S); const done = () => toast('🐞 セーブデータをコピーした（' + Math.round(t.length / 1024) + 'KB）'); if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => { DBG.show = t.slice(0, 20000); debugModal(); }); else { DBG.show = t.slice(0, 20000); debugModal(); } return; }
    case 'import': { const b = modal(`<h3>セーブデータを読み込む</h3><textarea id="dbgImp" style="width:100%;min-height:200px;font-size:11px" placeholder="書き出したJSONを貼り付け"></textarea><div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">読み込む</button></div>`); b.querySelector('[data-x=no]').onclick = debugModal; b.querySelector('[data-x=ok]').onclick = () => { try { const d = JSON.parse(b.querySelector('#dbgImp').value); S = migrate(d); registerCustom(); save(); closeModal(); UI.screen = 'hub'; render(); toast('🐞 読み込んだ'); } catch (e) { toast('JSONが読めません：' + e.message); } }; return; }
    case 'savenow': save(); return dbgDone('セーブした');
    case 'show': DBG.show = JSON.stringify(S[x], null, 1).slice(0, 8000); return debugModal();
    case 'check': { const out = []; for (const r of RECIPES) { for (const n of r.need) for (const i of n.i.split('|')) if (!ING[i]) out.push(`レシピ ${r.id}: 食材 ${i} がない`); for (const i of r.opt || []) if (!ING[i]) out.push(`レシピ ${r.id}: opt ${i} がない`); if (!recipeSpr(r.id)) out.push(`レシピ ${r.id}: 絵がない`); } for (const id in ING_SPR) if (ING[id] && !SPRITE_MAP[ING_SPR[id]]) out.push(`食材 ${id}: スプライト ${ING_SPR[id]} がない`); for (const l of S.inv) if (!l.dish && !ING[l.id]) out.push(`在庫 ${l.id}: 定義がない`); DBG.check = out.length ? `${out.length}件\n` + out.slice(0, 80).join('\n') : '問題なし ✅'; return debugModal(); }
    case 'wipe': confirmBox('セーブデータを削除しますか？', '削除', () => { try { localStorage.removeItem(slotKey()); } catch (e) { } S = null; UI.screen = 'title'; render(); }); return;
    case 'errclear': DBG.errors = []; dbgBadge(); return debugModal();
    case 'errtest': setTimeout(() => { throw new Error('デバッグ用のテストエラー'); }, 0); setTimeout(debugModal, 50); return;
  }
}
/* 完成画面：レシピと70%以上一致したら、レシピのイラストを美味しそうに大きく表示 */
const _finishDishHero = finishDish;
finishDish = function () {
  const r = _finishDishHero.apply(this, arguments);
  const ev = UI.lastEval; const box = document.querySelector('#modal .box');
  // レシピ一致70%以上で、その料理の絵があるときだけ出す
  if (!ev || !box || box.querySelector('.dh-hero') || !ev.match || ev.cls === '調理失敗' || (ev.matchScore || 0) < .7) return r;
  const k = dishArtKey(ev.match); const u = k && sprURL(k); if (!u) return r;
  const R = RECIPE[ev.match]; const pct = Math.min(100, Math.round(ev.matchScore * 100));
  const sp = Array.from({ length: 10 }, (_, i) => `<i style="left:${8 + (i * 37) % 84}%;top:${10 + (i * 53) % 70}%;animation-delay:${(i * .37) % 2.4}s"></i>`).join('');
  const st = Array.from({ length: 3 }, (_, i) => `<b style="left:${38 + i * 12}%;animation-delay:${i * .9}s"></b>`).join('');
  const html = `<div class="dh-hero"><div class="dh-glow"></div><div class="dh-steam">${st}</div><img class="dh-img" src="${u}" alt="${esc(R.name)}"><div class="dh-shine"></div><div class="dh-spark">${sp}</div>
    <div class="dh-cap"><span class="dh-badge">レシピ一致 ${pct}%</span><b>${esc(R.name)}</b><small>${ev.total >= 80 ? '最高の出来！' : ev.total >= 60 ? 'とても美味しそう！' : '美味しそうに完成！'}</small></div></div>`;
  const host = box.querySelector('#snapHost');
  if (host) host.insertAdjacentHTML('beforebegin', html); else box.insertAdjacentHTML('afterbegin', html);
  if (host) host.classList.add('dh-small');
  return r;
};
/* 料理の湯気：温度に応じてキッチンの食材と完成画面に湯気を出す */
function steamLevel(T) { return clamp((T - 48) / 37, 0, 1); }
function pieceTemp(p) { const c = p.core != null ? p.core : 20; const k = typeof S !== 'undefined' && S && S.kitchen ? K().t : 0; return p.surfAt != null && k - p.surfAt < 4 ? Math.max(c, p.surfT) : c; }
const _heatPieceST = heatPiece;
heatPiece = function (p, Tb, Tt, mode, dt) { const r = _heatPieceST.apply(this, arguments); const hot = Math.max(Tb, Tt); if (hot > 60 && p.form !== 'liquid' && (p.water0 || 0) > p.w * .05) { p.surfT = Math.min(100, hot); p.surfAt = K().t; } return r; };
function drawSteamAt(g, x, y, size, lv, seed, scale = 1) {
  if (lv <= 0) return;
  const t = performance.now() / 1000; const n = 2 + Math.round(lv * 3); size = Math.min(size, 130); const H = (45 + size * .7) * scale;
  g.save(); g.globalCompositeOperation = 'screen';
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < 7; j++) {
      const ph = ((t * (.28 + lv * .12) + k / n + j / 7 + (seed % 97) / 97) % 1);
      const px = x + (k - (n - 1) / 2) * size * .18 + Math.sin(ph * 5 + k * 1.7 + t * .6) * size * .14;
      const py = y - size * .15 - ph * H;
      const r = (6 + ph * 18) * scale * (.7 + size / 220);
      const a = Math.sin(ph * Math.PI) * (.09 + lv * .24);
      const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }
  g.restore();
}
const STQ = [];
const _drawPiecesTopST = drawPiecesTop;
drawPiecesTop = function (g, list, s, ky, view) {
  _drawPiecesTopST(g, list, s, ky, view);
  if (g.canvas !== (typeof cv !== 'undefined' && cv)) return;
  const m = g.getTransform(); const d = Math.min(2, window.devicePixelRatio || 1);
  for (const p of list) { const lv = steamLevel(pieceTemp(p)); if (lv <= 0 || p.w < 2) continue; const x = p.x * s, y = p.y * s * ky; STQ.push({ x: (m.a * x + m.c * y + m.e) / d, y: (m.b * x + m.d * y + m.f) / d, size: Math.max(14, Math.min(p.fw, p.fh) * s * Math.abs(m.a) / d), lv, seed: p.seed || p.id }); if (STQ.length > 30) break; }
};
const _drawParticlesST = drawParticles;
drawParticles = function (g, dt) { const r = _drawParticlesST.apply(this, arguments); if (STQ.length) { g.save(); g.setTransform(Math.min(2, window.devicePixelRatio || 1), 0, 0, Math.min(2, window.devicePixelRatio || 1), 0, 0); for (const q of STQ) drawSteamAt(g, q.x, q.y, q.size, q.lv, q.seed, 1); g.restore(); STQ.length = 0; } return r; };
// finished screen: steam over the plate photo and the recipe illustration, by serving temperature
const _finishDishST = finishDish;
finishDish = function () {
  const r = _finishDishST.apply(this, arguments);
  const ev = UI.lastEval; if (!ev) return r;
  const T = ev.temp || 20; const L = K().plate; const R0 = ev.match && RECIPE[ev.match];
  const cooked = (L.pieces || []).some(p => p.maxCore >= 45 || ['pan', 'boil', 'fry', 'oven', 'steam'].some(m => (p.hist[m] || 0) > 15)) || (L.pool && L.pool.w > 5 && (L.pool.T || 0) > 55);
  const coldDish = /製菓|デザート|ドリンク|サラダ/.test(R0 ? R0.genre + R0.name : '') || T < 15;
  const lv = steamLevel(T); // actual temperature: steam from 48℃ // actual serving temperature (plate photo)
  const heroLv = Math.max(lv, cooked && !coldDish ? .6 : 0); // the recipe illustration shows the dish at its best
  const mk = (n) => Array.from({ length: n }, (_, i) => `<b style="left:${22 + (i * 37) % 50}%;animation-delay:${(i * .63) % 2.6}s;animation-duration:${2.4 + (i % 3) * .5}s"></b>`).join('');
  const cnt = Math.round(2 + lv * 5);
  const hero = document.querySelector('#modal .dh-hero');
  if (hero) { const old = hero.querySelector('.dh-steam'); if (old) old.remove(); if (heroLv > 0) steamCanvas(hero, heroLv, { base: .55, top: .02 }); }
  const host = document.querySelector('#modal #snapHost');
  if (host && lv > 0) { host.style.position = 'relative'; steamCanvas(host, lv, { base: .62, top: .05 }); }
  if (host && ev.temp != null) { const tag = document.createElement('div'); tag.className = 'st-tag'; tag.textContent = lv > .55 ? `🔥 アツアツ ${Math.round(ev.temp)}℃` : lv > 0 ? `♨ あたたかい ${Math.round(ev.temp)}℃` : ev.temp < 15 ? `❄ ひんやり ${Math.round(ev.temp)}℃` : `${Math.round(ev.temp)}℃`; host.appendChild(tag); }
  return r;
};

// soft, misty steam (puffs of vapour) drawn on a canvas overlay; stops when the element leaves the page
function steamCanvas(host, lv, o = {}) {
  const c = document.createElement('canvas'); c.className = 'stc'; host.appendChild(c);
  const d = Math.min(2, window.devicePixelRatio || 1); const n = 14 + Math.round(lv * 16);
  const P = Array.from({ length: n }, () => ({ x: .3 + Math.random() * .4, ph: Math.random(), sp: .1 + Math.random() * .07, drift: (Math.random() - .5) * .12, sz: .7 + Math.random() * .6 }));
  const draw = () => {
    if (!c.isConnected) return; const r = c.getBoundingClientRect(); if (!r.width) return requestAnimationFrame(draw);
    if (c.width !== Math.round(r.width * d)) { c.width = r.width * d; c.height = r.height * d; }
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const W = r.width, H = r.height; g.clearRect(0, 0, W, H);
    const t = performance.now() / 1000; const y0 = H * (o.base || .55), y1 = H * (o.top || .05); const base = Math.min(W, H);
    g.filter = `blur(${Math.round(base * .025)}px)`;
    for (const q of P) {
      const life = (t * q.sp + q.ph) % 1; const y = y0 - (y0 - y1) * life; const x = W * (q.x + q.drift * life + Math.sin(t * .7 + q.ph * 9) * .02);
      const rad = base * (.06 + life * .14) * q.sz; const a = Math.sin(life * Math.PI) * (.17 + lv * .2);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.55, `rgba(255,255,255,${a * .45})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.filter = 'none'; requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw); return c;
}
/* 卵：黄身と白身に分ける */
D('eggyolk', '卵黄（黄身）', '卵', { unit: 'g', buyQty: 100, price: 0, store: 'fridge', shelf: 2, water: .5, fat: .3, taste: [.15, .05, 0, 0, .8, 0, 1.8, .4], look: 'generic', col: '#f2b632', ckCol: '#f6d36a', prof: 'egg', dims: [34, 34, 14], shops: [], tier: 9, alias: 'egg' });
D('eggwhite', '卵白（白身）', '卵', { unit: 'g', buyQty: 100, price: 0, store: 'fridge', shelf: 3, water: .88, taste: [0, .06, 0, 0, .3, 0, .1, .05], look: 'generic', col: '#f3efe2', ckCol: '#fbfaf5', prof: 'egg', dims: [70, 60, 6], shops: [], tier: 9, alias: 'egg' });
ING_SPR.eggyolk = 'yolk';
const canSplitEgg = p => p && p.ing === 'egg' && p.cracked && p.form === 'liquid' && p.look !== 'mix' && (p.stir || 0) < .3 && p.maxCore < 50;
const _specialActsEG = specialActs;
specialActs = function (sel, st) { let b = _specialActsEG(sel, st); if (sel.length === 1 && canSplitEgg(sel[0]) && st !== 'pan' && st !== 'pot') b += actBtn('egg_split', '黄身と白身に分ける'); return b; };
const _specialActionEG = specialAction;
specialAction = function (a) {
  if (a !== 'egg_split') return _specialActionEG(a);
  const L = K()[UI.station].pieces; const p = L.find(q => UI.sel.has(q.id)); if (!canSplitEgg(p)) return true;
  const lv = lvl(S.skills.knife); const broke = Math.random() < clamp(.3 - lv * .03, .03, .3);
  const mk = (id, f) => { const q = clonePiece(p); scalePiece(q, f); q.ing = id; q.comp = { [id]: q.w }; q.name = null; q.look = null; q.shell = p.shell; return q; };
  const y = mk('eggyolk', .34), w = mk('eggwhite', .66);
  y.dims = [34, 34, 14]; y.fw = y.fh = 34; w.dims = [80, 70, 6]; w.fw = 80; w.fh = 70; y.x = p.x - 30; w.x = p.x + 30; y.y = w.y = p.y;
  if (broke) { const leak = y.w * .1; y.w -= leak; y.comp.eggyolk -= leak; w.w += leak; w.comp.eggyolk = leak; w.yolkIn = true; }
  L.splice(L.indexOf(p), 1, y, w); UI.sel.clear();
  toast(broke ? '黄身が少し崩れて白身に混じった（メレンゲが泡立ちにくい）' : '黄身と白身をきれいに分けた', 3200); logStep('卵を黄身と白身に分ける'); addXP('knife', 2);
  return true;
};
// white with yolk mixed in won't whip well
const _bowlMixEG = bowlMix;
bowlMix = function () { const r = _bowlMixEG.apply(this, arguments); const m = K().bowl.pieces.find(q => q.look === 'mix'); if (m && (m.comp.eggwhite || 0) > m.w * .4 && (m.comp.eggyolk || 0) > m.comp.eggwhite * .03 && !(m.comp.egg)) m.air = Math.min(m.air, .35); return r; };
const _pieceSafeEG = pieceSafe;
pieceSafe = function (p) { const iss = _pieceSafeEG(p); if (((p.comp.eggyolk || 0) + (p.comp.eggwhite || 0)) > 0 && p.form === 'liquid' && p.maxCore < 60 && p.fresh < 60 && !iss.includes('古い卵を生で使っています')) iss.push('古い卵を生で使っています'); return iss; };
// recipes that need yolk or white specifically
PR('meringue', 'メレンゲクッキー', '製菓', [N('eggwhite', 30, 'oven'), N('sugar', 15)], ['vanilla', 'lemon', 'cocoa'], ['卵白を泡立てる（速く回す）', '砂糖を数回に分けて加え、角が立つまで泡立てる', '絞り出して低温のオーブン（100〜120℃）で乾燥焼き'], { chk: f => clamp((f.raw ? f.raw.airMax : f.airMax) / .6, .3, 1) });
PR('yolksoy', '卵黄の醤油漬け', '和食', [N('eggyolk', 15, 'raw'), N('soy', 8)], ['mirin', 'rice'], ['黄身を白身から分ける', '醤油（とみりん）に漬けて冷蔵庫で寝かせる', 'ご飯にのせる']);
PR('custard', 'カスタードクリーム', '製菓', [N('eggyolk', 30, 'pan|boil'), N('milk', 100), N('sugar', 20), N('flour|katakuri', 6)], ['butter', 'vanilla'], ['黄身と砂糖をすり混ぜる', '粉を加え、温めた牛乳でのばす', '鍋で絶えず混ぜながらとろみが出るまで加熱']);
for (const r of RECIPES) RECIPE[r.id] = r;
for (const r of RECIPES) if (r.partLevel) r.opt = (r.opt || []).filter(i => ING[i]);
Object.assign(RECIPE_SPR, { meringue: 'nd_shortcake', yolksoy: 'yolk', custard: 'n_pudding' });
/* おにぎりを握る：寿司台でご飯を取り分け、押し続けて握り、タップで形を整え、のりを巻く */
const ONI_SHAPE = { tri: '三角', tawara: '俵', maru: '丸' };
const plainRice = p => p && p.ing === 'rice' && !p.sushi && !p.oni && !(p.comp.vinegar > .5);
const _specialActsON = specialActs;
specialActs = function (sel, st) {
  let b = _specialActsON(sel, st);
  if (st === 'sushi' && sel.some(plainRice)) b += actBtn('oni_make', '🍙 おにぎりを作る', { cls: 'pri' });
  if (st === 'sushi' && sel.some(p => p.oni) && sel.some(p => p.ing === 'nori' && !p.oni)) b += actBtn('oni_nori', 'のりを巻く', { cls: 'pri' });
  if (st === 'sushi' && sel.some(p => p.oni) && K().sushi.mode !== 'press') b += `<span class="pill">「握る」にして、おにぎりを押し続けて握る・タップで形を整える</span>`;
  return b;
};
const _specialActionON = specialAction;
specialAction = function (a) {
  if (a === 'oni_make') { oniModal(); return true; }
  if (a === 'oni_nori') { oniNori(); return true; }
  return _specialActionON(a);
};
function oniModal() {
  const X = K().sushi; const sel = selected(); const src = sel.find(plainRice); if (!src) return;
  const fills = sel.filter(p => p !== src && !p.oni && p.ing !== 'nori');
  const b = modal(`<h3>🍙 おにぎりを作る</h3><p class="muted" style="margin:0">ご飯 ${Math.round(src.w)}g。1個80〜110gが目安。具は選んでいる食材（${fills.length ? fills.map(p => esc(pieceName(p))).join('・') : 'なし'}）を等分して中に入れます。</p>
    <label>1個の重さ <input type="range" id="og" min="40" max="${Math.max(40, Math.min(160, Math.floor(src.w)))}" value="${Math.min(95, Math.floor(src.w))}"> <b id="ogv"></b></label>
    <label>個数 <input type="number" id="on" min="1" max="10" value="1" style="width:70px"></label>
    <label class="row" style="gap:6px"><input type="checkbox" id="osalt" ${invAmt('salt') > 0 ? 'checked' : 'disabled'}> 手を水で濡らして塩をつける（1個あたり塩0.4g）</label>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x="no">やめる</button><button class="btn pri" data-x="ok">ご飯を取る</button></div>`);
  const r = b.querySelector('#og'), v = b.querySelector('#ogv'); const upd = () => v.textContent = r.value + 'g'; r.oninput = upd; upd();
  b.querySelector('[data-x=no]').onclick = closeModal;
  b.querySelector('[data-x=ok]').onclick = () => {
    const g = +r.value; const n = clamp(Math.min(+b.querySelector('#on').value || 1, Math.floor(src.w / g)), 1, 10); const shape = 'tri'; const salt = b.querySelector('#osalt').checked; closeModal(); UI.sel.clear();
    if (src.w < g) return toast('ご飯が足りません');
    for (let i = 0; i < n; i++) {
      const q = clonePiece(src); scalePiece(q, g / src.w); scalePiece(src, (src.w - g) / src.w);
      Object.assign(q, { pile: false, n: 1, form: 'solid', dims: [86, 78, 44], fw: 86, fh: 78, look: 'onigiri', name: null });
      q.oni = { stage: 'ball', dens: 0, taps: 0, shape, fill: null, nori: false, salt: false };
      for (const f of fills) { const part = f.w / (n - i); const fp = clonePiece(f); scalePiece(fp, part / f.w); scalePiece(f, (f.w - part) / f.w); for (const k in fp.comp) q.comp[k] = (q.comp[k] || 0) + fp.comp[k]; for (let j = 0; j < 8; j++) q.ext[j] += fp.ext[j]; q.w += fp.w; q.water0 += fp.water0; q.oni.fill = q.oni.fill || f.ing; q.oni.fillCol = (ING[f.ing] || {}).col; q.oni.fillHot = f.maxCore; }
      if (salt) { const t = invTake('salt', .4); if (t) { q.comp.salt = (q.comp.salt || 0) + t.got; for (let j = 0; j < 8; j++) q.ext[j] += (ING.salt.taste[j] || 0) * t.got; q.w += t.got; q.oni.salt = true; } }
      placePiece('sushi', q); X.pieces.push(q); UI.sel.add(q.id);
    }
    for (const f of fills) if (f.w < .5) removePieces('sushi', [f]);
    if (src.w < 2) removePieces('sushi', [src]);
    X.mode = 'press'; logStep(`ご飯を${g}gずつ取り、おにぎりを${n}個用意`); toast('「握る」モード：おにぎりを押し続けて握り、タップで形を整えよう', 3800); updateKitchen();
  };
}
function oniNori() {
  const X = K().sushi; const sel = selected(); const onis = sel.filter(p => p.oni && !p.oni.nori); const nori = sel.filter(p => p.ing === 'nori' && !p.oni);
  let k = 0; for (const o of onis) { const n = nori[k]; if (!n) break; for (const c in n.comp) o.comp[c] = (o.comp[c] || 0) + n.comp[c]; for (let j = 0; j < 8; j++) o.ext[j] += n.ext[j]; o.w += n.w; o.oni.nori = true; removePieces('sushi', [n]); k++; }
  if (!k) return toast('のりを一緒に選んでください'); toast(`${k}個にのりを巻いた`); logStep('のりを巻く'); updateKitchen();
}
// pressing / tapping (reuses the sushi counter gestures)
const _sushiPtrKindON = sushiPtrKind;
sushiPtrKind = function (hit) { if (hit && hit.oni && K().sushi.mode === 'press') return 'press'; return _sushiPtrKindON(hit); };
const _sushiPtrUpON = sushiPtrUp;
sushiPtrUp = function (pt, dt, last) {
  if (pt.kind === 'press' && pt.hit && pt.hit.oni) {
    const o = pt.hit.oni;
    if (dt < 200 && !pt.moved) { o.taps++; o.dens += .02; sfx('pop'); if (o.taps === 3) toast(`${ONI_SHAPE[o.shape]}に形が整った`); }
    if (o.dens > .25) o.stage = 'shaped';
    if (o.dens > .9 && !o.warned) { o.warned = 1; toast('握りすぎてご飯が潰れた…（固いおにぎり）'); }
    addSpec('washoku', .3); UI.sel.clear(); UI.sel.add(pt.hit.id); return true;
  }
  return _sushiPtrUpON(pt, dt, last);
};
const _pressTickON = pressTick;
pressTick = function (dtr) {
  const pt = UI.ptr; if (pt && pt.kind === 'press' && pt.hit && pt.hit.oni && UI.station === 'sushi') { const held = performance.now() - pt.t0; if (held < 180) return; pt.hit.oni.dens += dtr * .3; if (pt.hit.oni.dens > .25) pt.hit.oni.stage = 'shaped'; return; }
  return _pressTickON(dtr);
};
const _extraChipsON = extraChips;
extraChips = function (st) {
  let h = _extraChipsON(st); if (st !== 'sushi') return h;
  const o = selected().find(p => p.oni); if (o) { const d = o.oni.dens; h += `<div class="chip">🍙 握り ${specLv('washoku') >= 2 ? `<span class="num">${Math.round(d * 100)}</span>（適正35〜65）` : d < .25 ? 'ゆるい' : d <= .7 ? 'ふんわり・ちょうどいい' : 'かたい'}・形 ${Math.min(3, o.oni.taps)}/3${o.oni.nori ? '・のり' : ''}</div>`; }
  return h;
};
// quality
function oniScore(o) { return bell(o.dens, .35, .65) * .7 + Math.min(1, o.taps / 3) * .3; }
const _specialTexON = specialTex;
specialTex = function (p) { if (p.oni) { let v = .45 + oniScore(p.oni) * .55; if (p.oni.dens > .9) v -= .25; if (p.oni.dens < .15) v -= .25; if (p.moist < .7) v -= .15; return clamp(v, 0, 1.05); } return _specialTexON(p); };
const _specialNotesON = specialNotes;
specialNotes = function (pieces) { const n = _specialNotesON(pieces); const os = pieces.filter(p => p.oni); if (os.some(p => p.oni.dens < .25)) n.push('握りがゆるく、おにぎりが崩れる'); if (os.some(p => p.oni.dens > .8)) n.push('握りすぎて固いおにぎり'); if (os.some(p => p.oni.taps < 3)) n.push('形が整っていない'); return n; };
const _featuresON = features;
features = function (pieces, pool, extraPool) { const f = _featuresON(pieces, pool, extraPool); const os = pieces.filter(p => p.oni); f.oni = os.length ? os.reduce((a, p) => a + oniScore(p.oni), 0) / os.length : 0; f.oniN = os.length; if (f.raw && f.raw !== f) { f.raw.oni = f.oni; f.raw.oniN = f.oniN; } return f; };
for (const id of ['shionigiri', 'shakenigiri', 'tunamayonigiri', 'umenigiri', 'konbunigiri']) { const r = RECIPE[id]; if (!r) continue; const old = r.chk; r.chk = f => (old ? old(f) : 1) * (f.oniN ? .6 + f.oni * .4 : .3); r.steps = ['寿司台にご飯を出し（具も一緒に選ぶ）、「おにぎりを作る」', '「握る」にして押し続けて握る（ふんわり）', 'タップして三角に形を整える', 'のりを一緒に選んで「のりを巻く」', '皿に盛る']; }
// drawing
const _spriteDrawON = spriteDraw;
spriteDraw = function (g, p, s, w, h, view, br) {
  if (!p.oni) return _spriteDrawON(g, p, s, w, h, view, br);
  const o = p.oni; const R = mulberry(p.seed); const shaped = Math.min(1, o.taps / 3); const loose = 1 - clamp(o.dens / .5, 0, 1);
  const tri = (k) => { const ww = w * k, hh = h * k; g.beginPath(); if (o.shape === 'maru') g.ellipse(0, 0, ww / 2, hh / 2, 0, 0, 7); else if (o.shape === 'tawara') rrect(g, -ww / 2, -hh * .36, ww, hh * .72, hh * .36); else { const r = ww * .16; const P = [[0, -hh / 2], [ww / 2, hh / 2], [-ww / 2, hh / 2]]; g.moveTo((P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2); for (let i = 0; i < 3; i++) { const a = P[i], b2 = P[(i + 1) % 3]; g.arcTo(a[0], a[1], b2[0], b2[1], r); } g.closePath(); } };
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6 * s; g.shadowOffsetY = 3 * s;
  if (shaped < .4 || o.dens < .15) { blobPath(g, w * .95, h * .9, R, .08 + loose * .14, 16); } else tri(1);
  const gr = g.createRadialGradient(-w * .15, -h * .2, 2, 0, 0, Math.max(w, h) * .7); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, br > .3 ? '#e8d6b0' : '#e9e4d8'); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
  g.save(); g.clip(); for (let i = 0; i < Math.min(140, w * h / 30); i++) { const x = (R() - .5) * w, y = (R() - .5) * h; g.fillStyle = `rgba(${200 + R() * 40},${195 + R() * 40},${180 + R() * 40},.7)`; g.beginPath(); g.ellipse(x, y, 2.4 * s * (1 + loose * .3), 1.3 * s, R() * 3, 0, 7); g.fill(); }
  if (o.fill && o.fillCol) { g.fillStyle = o.fillCol; g.beginPath(); g.ellipse(0, -h * .12, w * .09, h * .08, 0, 0, 7); g.fill(); }
  if (o.nori) { g.fillStyle = '#1f2a1c'; g.fillRect(-w * .26, h * .02, w * .52, h * .6); g.fillStyle = 'rgba(120,150,110,.25)'; for (let i = 0; i < 6; i++) g.fillRect(-w * .26 + i * w * .09, h * .02, 1, h * .6); }
  g.restore(); g.restore(); return true;
};
const _pieceNameON = pieceName;
pieceName = function (p) { if (p.oni) { const f = p.oni.fill ? (ING[p.oni.fill] || {}).name : ''; return `${p.oni.stage === 'ball' ? '握る前の' : ''}${f ? f.replace(/（.*）|切り身/g, '') + 'の' : p.oni.salt ? '塩' : ''}おにぎり${p.oni.nori ? '（のり）' : ''}`; } return _pieceNameON(p); };
