/* =========================================================
   COOKING LIFE — 行き先画面（モックアップ準拠）
   ========================================================= */
renderHub = function () {
  const k = K(); const cooking = k.pan.heat > 0 || k.pot.heat > 0 || k.pan.pieces.length || k.pot.pieces.length || k.board.pieces.length || k.plate.pieces.length;
  const R = ranchState(), A = aquaState(); const ready = A.facs.reduce((a, f) => a + (f.lot ? harvestable(f.lot) : 0), 0);
  const nBt = S.inv.filter(l => ING[l.id] && ING[l.id].anat).length;
  const D = {
    kitchen: ['キッチン', cooking ? '調理途中の食材があります' : '自由に料理を作る・研究する'],
    cafe: ['カフェ・バー', 'コーヒー焙煎・紅茶・カクテル'],
    rest: ['レストラン', S.rest.owned ? (S.rest.open ? '営業中' : `客席${S.rest.seats}席・メニュー${S.rest.menu.length}品`) : 'お店を開くと営業できます'],
    shop: ['食材ショップ', `${Object.keys(SHOPS).filter(s => shopOpen(s)).length}店で買い物できます`],
    inv: ['冷蔵庫・在庫', `保存・冷凍・加工${S.processing.length ? `（加工中${S.processing.length}）` : ''}`],
    recipes: ['レシピ図鑑', `マイレシピ${S.recipes.length}・定番${Object.keys(S.discovered).filter(x => RECIPE[x]).length}/${RECIPES.length}`],
    farm: ['農場', `${farmState().plots.filter(p => p.crop).length}/${farmState().plots.length}区画で栽培中`],
    ranch: ['牧場', R.animals.length ? `${R.animals.length}匹を飼育中` : '牛・豚・鶏・羊・ヤギを育てる'],
    aqua: ['養殖場', A.facs.length ? `設備${A.facs.length}${ready ? `・出荷可${ready}` : '・育成中'}` : '魚・エビ・貝・海藻を育てる'],
    fish: ['釣り場', `エサ${S.bait || 0}回分・堤防/磯/清流`],
    forage: ['食材採集', `${season()}の山・海・森`],
    staff: ['スタッフ', S.staff.length ? `${S.staff.length}人在籍` : '採用・育成'],
    tools: ['調理器具・設備', `包丁・フライパン・設備の拡張（保管庫Lv${facil().storage}）`],
    layout: ['設備の拡張', `保管庫Lv${facil().storage}・作業台Lv${facil().counter}・動線Lv${facil().flow}`],
    status: ['料理人ステータス', `包丁Lv${lvl(S.skills.knife)}・火Lv${lvl(S.skills.heat)}・味Lv${lvl(S.skills.taste)}`],
    research: ['部位研究・解体', nBt ? `解体待ち${nBt}件・部位比較・熟成` : '部位比較・熟成・目利き'],
    dex: ['食材図鑑', `${Object.keys(S.seen).length}種を発見`],
    contest: ['料理コンテスト', S.contest ? '出場中' : '出るのは自由・賞金がもらえる']
  };
  const I = HUB2_IMG;
  const big = id => `<button class="hb-m" data-go="${id}"><img class="hb-ph" src="${I['p_' + id]}" alt=""><img class="hb-ic" src="${I['i_' + id]}" alt=""><span class="hb-tx"><b>${D[id][0]}</b><small>${esc(D[id][1])}</small></span></button>`;
  const sm = (id, cls) => `<button class="hb-s ${cls}" data-go="${id}"><span class="hb-hd"><img src="${I['i_' + id]}" alt=""><b>${D[id][0]}</b></span><small>${esc(D[id][1])}</small><img class="hb-ph" src="${I['p_' + id]}" alt=""></button>`;
  const sec = (ic, t) => `<h3 class="hb-sec"><img src="${I[ic]}" alt="">${t}</h3>`;
  const clock = `${String(Math.floor(S.min / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.min % 60)).padStart(2, '0')}`;
  const notes = hubNotes();
  $('#main').innerHTML = `<div id="hub" class="hb2"><div class="hb-col">
    <header class="hb-head"><img class="hb-logo" src="${I.logo}" alt="COOKING LIFE 本格料理シミュレーション"></header>
    <div class="hb-bar"><div class="hb-stats"><span><i>📅</i><b>${S.day}日目 ${WEEK[weekday()]}</b><small>${season()}・${S.weather}</small></span><span><i>🕘</i><b class="num">${clock}</b><small>時刻</small></span><span><i>🪙</i><b class="num">${yen(S.money)}</b><small>所持金</small></span>${S.rest.owned ? `<span><i>⭐</i><b class="stars">${'★'.repeat(Math.round(S.rest.rep))}</b><small>評判</small></span>` : ''}</div>
      <div class="hb-btns"><button id="endDay">📅 一日を終える</button><button id="settings">⚙ 設定</button></div></div>
    ${sec('i_secMain', 'メイン')}<div class="hb-main">${['kitchen', 'cafe', 'rest', 'shop', 'inv', 'recipes'].map(big).join('')}</div>
    ${sec('i_secProd', '生産・調達')}<div class="hb-g5">${['farm', 'ranch', 'aqua', 'fish', 'forage'].map(id => sm(id, 'v')).join('')}</div>
    ${sec('i_secMng', '育成・管理')}<div class="hb-g3 hb-g2">${['staff', 'tools', 'status'].map(id => sm(id, 'm w')).join('')}</div><div class="hb-g3 hb-g2">${['research', 'dex', 'contest'].map(id => sm(id, 'm w')).join('')}</div>
    ${notes.length ? `<details class="hb-notes" ${UI.hubNotesOpen ? 'open' : ''}><summary>📝 今日のメモ（${notes.length}）</summary>${notes.map(n => `<p>${n}</p>`).join('')}</details>` : ''}
    <img class="hb-orn" src="${I.orn}" alt="">
  </div></div>`;
  document.querySelectorAll('#hub [data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  const dn = document.querySelector('.hb-notes'); if (dn) dn.ontoggle = () => UI.hubNotesOpen = dn.open;
  $('#endDay').onclick = () => confirmBox(`${S.day}日目を終えて翌日へ進みますか？`, '翌日へ', endDay);
  $('#settings').onclick = settingsModal;
};
/* cafe & fishing artwork from the user-provided mockups */
