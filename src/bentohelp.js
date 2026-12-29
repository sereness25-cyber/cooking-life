/* =========================================================
   COOKING LIFE — お弁当をわかりやすく
   ・上に「やり方」（3つの手順）。はじめて並べるまでは開いておく
   ・点数が上がるコツを、できているものに ✓ をつけて出す
   ・詰める料理がないときは、作り方と「キッチンへ」
   ========================================================= */
const _bentoSheetBH = bentoSheet;
bentoSheet = function () {
  const r = _bentoSheetBH.apply(this, arguments);
  const h4 = [...document.querySelectorAll('.bt-h4')]; const boxH = h4.find(x => x.textContent === '弁当箱'); if (!boxH) return r;
  const body = boxH.parentElement; const B = btState(), U = UI.bt;
  if (UI.btHelp == null) UI.btHelp = !B.made;
  // やり方
  const help = document.createElement('div'); help.className = 'bh-help' + (UI.btHelp ? ' open' : '');
  help.innerHTML = `<button class="bh-t" data-bh>📖 お弁当のやり方 <span>${UI.btHelp ? '▲ 閉じる' : '▼ 開く'}</span></button>${UI.btHelp ? `<ol class="bh-steps">
    <li><b>料理を作って、冷蔵庫に入れる</b><small>キッチンで料理を作り、完成画面で「冷蔵庫で保存」。ご飯・梅干しは、持っていればそのまま詰められます</small></li>
    <li><b>弁当箱のマスに詰める</b><small>下の「詰められるもの」をタップ。2品以上入れると並べられます</small></li>
    <li><b>「お弁当棚に並べる」</b><small>お昼（11〜14時）に、通りがかりの人が買っていきます（棚は6個まで・売れ残りは次の日に片付け）</small></li>
  </ol><div class="bh-more">📞 ときどき「○時までに○つ」の注文が来ます。間に合うと2割増しです</div>` : ''}`;
  const ord = body.querySelector('.bt-ord'); (ord || boxH).before(help);
  help.querySelector('[data-bh]').onclick = () => { UI.btHelp = !UI.btHelp; bentoSheet(); };
  // 点数のコツ
  const cands = btCands(); const items = U.pick.map(k => cands.find(c => c.k === k)).filter(Boolean); const sc = btScore(items, U.box);
  const tg = BT_BOX[U.box].target, ratio = sc.W / tg;
  const tips = [
    [sc.types.length >= 3, `主食・主菜・副菜をそろえる`, sc.types.length ? `今：${sc.types.map(t => BT_TNAME[t]).join('・')}` : ''],
    [(sc.hues || 0) >= 3, `色のちがう料理を入れる（3色以上）`, items.length ? `今：${sc.hues || 0}色` : ''],
    [ratio >= .8 && ratio <= 1.25, `量は ${Math.round(tg * .8)}〜${Math.round(tg * 1.25)}g くらい`, items.length ? `今：${Math.round(sc.W)}g` : ''],
    [items.length && sc.avg >= 70, `おいしい料理（点数の高い料理）を詰める`, items.length ? `今：平均${Math.round(sc.avg)}点` : '']
  ];
  const tip = document.createElement('div'); tip.className = 'bh-tips';
  tip.innerHTML = `<div class="bh-tt">点数が上がるコツ</div>${tips.map(([ok, t, now]) => `<div class="bh-ti ${ok ? 'ok' : ''}"><i>${ok ? '✓' : '・'}</i><span>${t}${now ? `<small>${now}</small>` : ''}</span></div>`).join('')}`;
  const row = body.querySelector('#btName'); const rowEl = row && row.closest('.row'); if (rowEl) rowEl.before(tip);
  // 詰める料理がないとき
  if (!cands.some(c => c.kind === 'dish')) {
    const cH = h4.find(x => x.textContent === '詰められるもの');
    if (cH) { const n = document.createElement('div'); n.className = 'bh-empty'; n.innerHTML = `<b>冷蔵庫に料理がありません</b><span>キッチンで料理を作って、完成画面の「冷蔵庫で保存」を押すと、ここに出てきます。</span><button class="btn sm pri" data-bhk>キッチンへ</button>`; cH.after(n);
      n.querySelector('[data-bhk]').onclick = () => { if (typeof closeSheet === 'function') closeSheet(); else if (typeof closeModal === 'function') closeModal(); go('kitchen'); }; }
  }
  const cH2 = h4.find(x => x.textContent === '詰められるもの'); if (cH2) cH2.textContent = '詰められるもの（冷蔵庫の料理・ご飯など）';
  return r;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.bh-help{border:1.5px solid #6f5222;border-radius:12px;background:#2a1c10;margin:0 0 8px;overflow:hidden}
.bh-t{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;width:100%;padding:9px 12px;font-weight:700;color:#ffd98a;font-size:14px;cursor:pointer}.bh-t span{font-size:12px;color:#d8bf8f;font-weight:400}
.bh-steps{margin:0;padding:0 12px 4px 34px;display:flex;flex-direction:column;gap:6px}.bh-steps li{color:#ffd98a;font-weight:700}
.bh-steps b{display:block;color:#fff1d6;font-size:13.5px}.bh-steps small{display:block;color:#d8bf8f;font-size:12px;font-weight:400;line-height:1.5}
.bh-more{font-size:12px;color:#e8d3ad;padding:4px 12px 10px}
.bh-tips{border-radius:10px;background:rgba(255,255,255,.04);padding:6px 10px;margin:0 0 8px}
.bh-tt{font-size:12px;color:#ffd98a;font-weight:700;margin-bottom:3px}
.bh-ti{display:flex;gap:6px;font-size:12.5px;color:#d8bf8f;line-height:1.5}.bh-ti i{font-style:normal;width:14px;flex:none;text-align:center}
.bh-ti.ok{color:#bfeec3}.bh-ti.ok i{color:#8fd896;font-weight:800}.bh-ti small{color:#b9a27c;margin-left:6px;font-size:11px}
.bh-empty{display:flex;flex-direction:column;gap:4px;align-items:flex-start;border:1.5px dashed #8a6a3c;border-radius:10px;padding:8px 10px;margin:0 0 6px}
.bh-empty b{color:#fff1d6;font-size:13px}.bh-empty span{font-size:12px;color:#d8bf8f;line-height:1.5}
</style>`);
