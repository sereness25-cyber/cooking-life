/* =========================================================
   COOKING LIFE — 調味料の染み込み（選んだ食材の情報に「ついている調味料」と「染み込み具合」を出す）
   ・調味料がついている間、少しずつ染みていく。薄いほど早く、温かいほど早い
   ・今は見るためだけ（味の点数は変えない）。Unity 版 Soak.cs と同じ計算
   ========================================================= */
function soakSea(p) {   // その食材についている調味料（g）
  const o = {}; for (const k in p.comp || {}) { const I = ING[k]; if (k !== p.ing && I && I.kind === 'season' && p.comp[k] >= .05) o[k] = p.comp[k]; } return o;
}
function soakTick(dt) {
  const k = K(); const lists = [k.board.pieces];
  for (const st of ['sushi', 'bowl', 'pan', 'pot', 'oven', 'plate', 'pan2', 'pot2']) if (k[st] && k[st].pieces) lists.push(k[st].pieces);
  for (const L of lists) for (const p of L) {
    let has = false; for (const id in p.comp || {}) { const I = ING[id]; if (id !== p.ing && I && I.kind === 'season' && p.comp[id] >= .05) { has = true; break; } }
    if (!has) continue;
    const th = thick(p), tau = 240 * (th / 3) * (th / 3), heat = p.core >= 60 ? 4 : p.core >= 35 ? 2 : 1;
    p.soak = 1 - (1 - (p.soak || 0)) * Math.exp(-dt * heat / tau);
  }
}
function soakWord(s) { return s < .15 ? '表面についているだけ' : s < .5 ? '少し染みている' : s < .85 ? '染みてきている' : 'よく染みている'; }
// 選んだ食材の「ついている調味料・染み込み具合」の1行
function soakLine(ps) {
  const sea = {}; let sw = 0, ws = 0;
  for (const p of ps) { const o = soakSea(p); let t = 0; for (const k in o) { sea[k] = (sea[k] || 0) + o[k]; t += o[k]; } if (t > 0) { sw += (p.soak || 0) * p.w; ws += p.w; } }
  const ks = Object.keys(sea); if (!ks.length) return '';
  const s = ws ? sw / ws : 0;
  return `ついている調味料：${ks.map(k => `${ING[k].name} ${r1(sea[k])}${ING[k].unit === 'ml' ? 'ml' : 'g'}`).join('・')}　染み込み：${soakWord(s)}（${Math.round(s * 100)}%）`;
}
{ const _simSoak = simulate; simulate = function (dt) { const r = _simSoak.apply(this, arguments); soakTick(dt); return r; }; }
{ const _selInfoSoak = selInfo; selInfo = function (sel) { const r = _selInfoSoak.apply(this, arguments); const l = soakLine(sel); return l ? r + `<span class="sk-l">${esc(l)}</span>` : r; }; }
document.head.insertAdjacentHTML('beforeend', `<style>.sk-l{display:block;flex-basis:100%;font-size:11px;color:#e8d3ad;margin-top:2px;line-height:1.35}
#kMove .km-info .sk-l{display:block;white-space:normal;padding:0!important;color:#f2dcb4}</style>`);
