/* =========================================================
   COOKING LIFE — Phase 4: oven, bread & pastry, chocolate,
   fish & shrimp preparation, new ingredient visuals
   ========================================================= */
ING.aji.flesh = '#e9b8b0'; ING.saba.flesh = '#d8968e'; ING.tai.flesh = '#f2d3cc'; ING.ayu.flesh = '#efd6c8';
const isDough = p => ((p.comp.bflour || 0) + (p.comp.flour || 0)) > p.w * .22 && !p.comp.mince;
const isChoco = p => (p.comp.chocolate || 0) > p.w * .55;
function addSpec(k, n) {
  S.spec = S.spec || {}; const b = lvl(S.spec[k] || 0); S.spec[k] = (S.spec[k] || 0) + n; const a = lvl(S.spec[k]);
  if (a > b) toast(`専門技術「${SPEC[k]}」が Lv${a} に上がった！`, 3800);
}
const specLv = k => lvl((S.spec || {})[k] || 0);

/* ---------- piece creation hook ---------- */
function pieceHook(p, I, g) {
  if (I.look === 'clam') { p.pile = true; p.n = Math.max(1, Math.round(g / 9)); p.dims = [34, 28, 16]; const a = Math.sqrt(p.n * 34 * 28 * 1.3); p.fw = a * 1.1; p.fh = a * .9; p.washed = false; }
  if (I.preCut) { const [l, w, t, gp] = I.preCut; p.n = Math.max(1, Math.round(g / gp)); p.pile = p.n > 1; p.cut = true; p.cuts = p.n; p.dims = [l, w, t]; const a = Math.sqrt(p.n * l * w * .45 + l * w * .55); p.fw = Math.max(l, a * 1.15); p.fh = Math.max(w, a * .87); }   // 切ってある肉
  if (I.wholeFish) { p.gutted = false; p.filleted = false; p.washed = false; }
  if (I.id === 'shrimp') { p.devein = false; }
  if (I.id === 'ara') { p.look = 'ara'; }
}

/* ---------- oven ---------- */
function ovenStep(dt) {
  const O = K().oven; if (!O) return;
  const target = O.on ? O.set : 22;
  const rate = O.on && O.T < O.set ? .022 : .006;
  O.T += (target - O.T) * Math.min(1, rate * dt);
  let load = 0; for (const p of O.pieces) load += (O.T - p.core) * p.w * .00002;
  O.T -= load * dt;
  for (const p of O.pieces) {
    const eff = T => T > 100 ? 100 + (T - 100) * .45 : T;
    heatPiece(p, eff(O.T * .95), eff(O.T), 'oven', dt);
    if (isDough(p) && p.comp.yeast && p.core < 75 && p.proof > .3 && p.proof < 1.7) p.spring = Math.min(.35, (p.spring || 0) + dt * .004);
    if (isDough(p) && p.core >= 92) p.baked = true;
    if (p.comp.cheese && p.core > 60 && !p.melted) { p.melted = 1; p.fw *= 1.12; p.fh *= 1.12; }
  }
  O.maxT = Math.max(O.maxT, O.T);
}
function proofStep(dt) {
  const k = K();
  for (const st of ['board', 'bowl', 'oven']) {
    if (st === 'oven' && k.oven.T > 45) continue;
    for (const p of k[st].pieces) {
      if (st === 'bowl' && k.bowl.proofer && S.layoutOwned && S.layoutOwned.proofer) p.core += (35 - p.core) * Math.min(1, .004 * dt);
      if (!p.comp.yeast || !isDough(p) || p.baked) continue;
      const rate = clamp((p.core - 8) / 27, 0, 1.25) * (p.core > 45 ? 0 : 1);
      const yf = clamp((p.comp.yeast / p.w) / .012, .3, 1.6);
      const before = p.proof || 0;
      p.proof = before + dt * rate * yf / 2400;
      if (before < 1 && p.proof >= 1) toastOnce('proof' + p.id, `${pieceName(p)}が約2倍に膨らんだ（発酵できたサインです）`);
      if (before < 1.8 && p.proof >= 1.8) toastOnce('over' + p.id, `${pieceName(p)}が過発酵でしぼみ始めた…`);
    }
  }
}
function chocoTrack(p) {
  if (!isChoco(p)) return;
  const c = p.core; p.tState = p.tState || 0;
  if (c > 55 && !p.scorch) { p.scorch = 1; toastOnce('choco' + p.id, 'チョコが熱すぎて分かれてしまった（ざらざらします）'); }
  if (c > 43) p.tState = 1;
  else if (p.tState === 1 && c < 29.5) p.tState = 2;
  else if (p.tState === 2 && c >= 29.5 && c <= 32.5) { p.tState = 3; toastOnce('temp' + p.id, 'テンパリング成功の温度帯！このまま冷やし固めよう'); }
  else if (p.tState === 3 && c > 34) p.tState = 1;
  p.form = c > 31 ? 'liquid' : 'solid';
}
function chocoStir(drev) { for (const p of K().bowl.pieces) if (isChoco(p) && p.core > 24) p.core -= drev * 5; }
function bakeHooks(dt) { ovenStep(dt); proofStep(dt); for (const st of STATIONS) for (const p of K()[st].pieces) if (p.comp.chocolate) chocoTrack(p); }

function specialTex(p) {
  if (isChoco(p)) { let s = p.core > 30 ? .65 : p.tState === 3 ? 1 : .55; if (p.scorch) s -= .3; return s; }
  if (isDough(p)) {
    if ((p.hist.oven || 0) < 30 && (p.hist.pan || 0) < 30 && (p.hist.fry || 0) < 20) return .15;
    let s = p.baked || p.maxCore >= 92 ? .72 : .35;
    const br = Math.max(p.brT, p.brB);
    if (p.comp.yeast) {
      if (p.elastic >= .6 && p.elastic <= 2.4) s += .1; else s -= .08;
      const pr = p.proof || 0; if (pr >= .7 && pr <= 1.45) s += .15; else if (pr < .4) s -= .15; else if (pr > 1.7) s -= .15;
      if (br >= .4 && br <= .95) s += .08;
    } else if ((p.comp.egg || 0) > p.w * .25) { s += (p.air || 0) > .5 ? .22 : -.1; if (br >= .25 && br <= .8) s += .06; }
    else { if (br >= .35 && br <= .9) s += .2; if (p.elastic > 1) s -= .1; }
    if (p.moist < .72) s -= .15;
    s += specLv(p.comp.yeast ? 'bread' : 'pastry') * .006;
    return s;
  }
  return null;
}
function specialPenalty(p) {
  const I = ING[p.ing] || {}; let d = 0;
  if (I.wholeFish && !p.filleted) { if (!p.gutted) d += .35; if ((p.peel || 0) < .8) d += .15; }
  if (p.ing === 'shrimp') { if ((p.peel || 0) < .8 && !(p.hist.fry > 0)) d += .2; if (!p.devein) d += .1; }
  if (p.ing === 'ara') d += .5;
  if (p.comp.cheese && p.melted) d -= .08;
  return d;
}
function specialNotes(pieces) {
  const n = [];
  if (pieces.some(p => (ING[p.ing] || {}).wholeFish && !p.gutted && !p.filleted)) n.push('魚の内臓が残っている');
  if (pieces.some(p => p.ing === 'shrimp' && !p.devein)) n.push('エビの背わたが残っている');
  if (pieces.some(p => isDough(p) && (p.proof || 0) > 1.7)) n.push('過発酵');
  if (pieces.some(p => isDough(p) && p.comp.yeast && (p.proof || 0) < .4 && p.hist.oven)) n.push('発酵不足で生地が詰まっている');
  if (pieces.some(p => isChoco(p) && p.tState !== 3 && p.core < 28)) n.push('チョコの表面が白くなった（温度の調整に失敗）');
  return n;
}

/* ---------- fish / shrimp prep ---------- */
function gutFish(p) {
  if (p.gutted) return;
  const lv = lvl(S.skills.knife) + specLv('washoku');
  const loss = .13 + (Math.random() * .04) * (1 - lv / 20);
  scalePiece(p, 1 - loss); p.gutted = true; K().board.dirty = 1;
  if (Math.random() < .12 - lv * .006) { p.ext[3] += p.w * .08; toast('苦玉（胆のう）を傷つけてしまった…苦味が出る'); }
  else toast('内臓を取り除いた');
  addXP('knife', 3); addSpec('washoku', 4); logStep(`${ING[p.ing].name}の内臓を取る`);
}
function filletFish(p) {
  const B = K().board; const I = ING[p.ing];
  if (!p.gutted) return toast('先に内臓を取りましょう');
  if (p.filleted) return toast('すでにおろしてあります');
  const lv = lvl(S.skills.knife) + specLv('washoku');
  const sharpF = clamp(S.tools.sharp / 90, .6, 1);
  const y = clamp((.48 + lv * .008) * sharpF + (Math.random() - .5) * .04, .35, .62);
  const idx = B.pieces.indexOf(p); if (idx < 0) return;
  const parts = [];
  for (const side of [-1, 1]) {
    const f = clonePiece(p); scalePiece(f, y / 2); f.filleted = true; f.look = 'fillet'; f.cut = true;
    f.dims = [p.dims[0] * .72, p.dims[1] * .55, Math.max(6, p.dims[2] * .42)]; f.fw = f.dims[0]; f.fh = f.dims[1];
    f.x = p.x; f.y = p.y + side * (f.fh / 2 + 4); f.var = (1 - y / .6) * .5; parts.push(f);
  }
  const araW = p.w * (1 - y);
  const ara = makePieces('ara', araW, p.q, p.fresh)[0]; ara.x = p.x; ara.y = p.y + parts[1].fh + 20; ara.fw = p.fw * .9; ara.fh = p.fh * .5; ara.dims = [p.dims[0], p.dims[1] * .5, p.dims[2] * .6];
  B.pieces.splice(idx, 1, ...parts, ara); B.dirty = 1;
  toast(`三枚におろした（使える身 ${Math.round(y * 100)}%・アラ ${Math.round(araW)}g はだしに使えます）`, 3800);
  addXP('knife', 8); addSpec('washoku', 10); logStep(`${I.name}を三枚におろす`, { k: 'cut' });
}
function specialActs(sel, st) {
  let b = ''; const p = sel[0]; if (sel.length !== 1) return b; const I = ING[p.ing] || {};
  if (st === 'board' && I.wholeFish && !p.filleted) { if (!p.gutted) b += actBtn('fish_gut', '内臓を取る'); else b += actBtn('fish_fillet', '三枚におろす'); }
  if (st === 'board' && p.ing === 'shrimp' && !p.devein) b += actBtn('shrimp_vein', '背わたを取る');
  return b;
}
function specialAction(a) {
  const sel = selected(); const p = sel[0];
  if (a === 'fish_gut') { gutFish(p); return true; }
  if (a === 'fish_fillet') { filletFish(p); UI.sel.clear(); return true; }
  if (a === 'shrimp_vein') { for (const q of sel) { q.devein = true; scalePiece(q, .98); } toast('背わたを取った'); addSpec('world', 1); logStep('エビの背わたを取る'); return true; }
  if (a === 'oven_power') { const O = K().oven; O.on = !O.on; if (O.on && !O.set) O.set = 180; logStep(`オーブン ${O.on ? O.set + '℃で' + (O.T < O.set - 20 ? '予熱' : '加熱') : '停止'}`); return true; }
  if (a === 'proofer') { if (!(S.layoutOwned && S.layoutOwned.proofer)) { toast('発酵器がありません（「設備の拡張」で買えます）'); return true; } K().bowl.proofer = !K().bowl.proofer; toast(K().bowl.proofer ? '発酵器に入れた（35℃）' : '発酵器から出した'); return true; }
  if (a === 'wait30') { fastForward(1800); return true; }
  if (a === 'mold') { const B = K().bowl; const m = B.pieces.find(q => q.look === 'mix'); if (!m) return true; const d = clamp(Math.sqrt(m.w * 1000 / 35 / Math.PI) * 2, 90, 220); m.dims = [d, d, 35]; m.fw = m.fh = d; m.shaped = true; m.mold = true; m.name = '型に入れた' + pieceName(m); toast('型に流し入れた'); return true; }
  return false;
}
function fastForward(sec) {
  const k = K(); const hot = k.pan.heat > 0 || k.pot.heat > 0 || (k.oven && k.oven.on);
  for (let t = 0; t < sec; t += 2) simulate(2);
  toast(`${Math.round(sec / 60)}分経過${hot ? '（加熱中の設備もその分進みました）' : ''}`);
  logStep(`${Math.round(sec / 60)}分待つ`);
}

/* ---------- oven UI pieces ---------- */
function ovenChips() {
  const O = K().oven;
  return `<div class="chip big" style="color:${O.T > 240 ? 'var(--hot)' : 'inherit'}">${Math.round(O.T)}℃</div><div class="chip">${O.on ? `設定 ${O.set}℃・${O.T < O.set - 15 ? '予熱中' : '加熱中'}` : '停止中'}</div>`;
}
function ovenActions() {
  const O = K().oven;
  return actBtn('oven_power', O.on ? 'オーブンを止める' : 'オーブンをつける', { cls: O.on ? 'on' : 'pri' }) + actBtn('toplate_o', '皿に移す', { cls: 'pri' }) + actBtn('taste', '味見') + actBtn('selall', '全選択');
}
function bowlExtraActions() {
  const B = K().bowl; const m = B.pieces.find(p => p.look === 'mix'); let h = '';
  if (B.pieces.some(p => p.comp.yeast)) h += actBtn('wait30', '発酵を待つ（30分）') + actBtn('proofer', B.proofer ? '発酵器から出す' : '発酵器に入れる', { cls: B.proofer ? 'on' : '' });
  if (m && (m.comp.egg || m.comp.milk || isDough(m))) h += actBtn('mold', '型に入れる');
  if (B.pieces.some(isChoco)) h += `<span class="pill">チョコをかき混ぜると冷める</span>`;
  return h;
}

/* ---------- drawing ---------- */
function drawOven(g, t) {
  const G = geo('oven'); const s = G.s, ky = G.ky; const O = K().oven;
  g.fillStyle = '#16191b'; g.fillRect(0, 0, CW, CH);
  const fw = 500 * s, fh = (330 * ky + 150) * s;
  g.save(); g.translate(G.cx, G.cy);
  // cavity
  rrect(g, -fw / 2, -fh / 2 - 30 * s, fw, fh + 40 * s, 18 * s); g.fillStyle = '#2c3033'; g.fill();
  const glow = O.on ? clamp((O.T - 60) / 200, 0, 1) : clamp((O.T - 60) / 300, 0, .4);
  const cg = g.createLinearGradient(0, -fh / 2, 0, fh / 2); cg.addColorStop(0, rgb(mixc([30, 26, 24], [120, 52, 24], glow))); cg.addColorStop(1, rgb(mixc([18, 16, 15], [70, 30, 14], glow)));
  rrect(g, -fw / 2 + 18 * s, -fh / 2 - 12 * s, fw - 36 * s, fh + 4 * s, 10 * s); g.fillStyle = cg; g.fill();
  // heating elements
  for (const yy of [-fh / 2 + 8 * s, fh / 2 - 22 * s]) { g.strokeStyle = rgb(mixc([70, 70, 72], [255, 96, 40], glow)); g.lineWidth = 5 * s; g.shadowColor = `rgba(255,90,30,${glow})`; g.shadowBlur = 18 * glow; g.beginPath(); for (let i = 0; i < 5; i++) { const x0 = -fw / 2 + 50 * s + i * (fw - 100 * s) / 5; g.moveTo(x0, yy); g.lineTo(x0 + (fw - 100 * s) / 5 * .8, yy); } g.stroke(); g.shadowBlur = 0; }
  // tray
  g.save(); g.scale(1, ky); g.fillStyle = '#3d4246'; rrect(g, -215 * s, -150 * s, 430 * s, 300 * s, 8 * s); g.fill(); g.strokeStyle = '#5c6367'; g.lineWidth = 4 * s; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 1; for (let x = -200; x < 210; x += 20) { g.beginPath(); g.moveTo(x * s, -145 * s); g.lineTo(x * s, 145 * s); g.stroke(); }
  g.restore();
  drawPiecesTop(g, [...O.pieces].sort((a, b) => a.y - b.y), s, ky, 'top');
  // glass reflection
  g.fillStyle = 'rgba(255,255,255,.035)'; g.beginPath(); g.moveTo(-fw / 2 + 20 * s, -fh / 2); g.lineTo(-fw / 2 + 140 * s, -fh / 2); g.lineTo(-fw / 2 + 60 * s, fh / 2); g.lineTo(-fw / 2 + 20 * s, fh / 2); g.fill();
  g.restore();
  if (O.T > 120 && O.pieces.length && Math.random() < .2) addParticle('steam', G.cx + (Math.random() - .5) * 300 * s, G.cy - 40 * s, s);
}
function drawDough(g, p, s, w, h, R, base, br) {
  const rise = 1 + Math.min(p.proof || 0, 1.5) * .35 + (p.spring || 0);
  const ww = w * Math.sqrt(rise), hh = h * Math.sqrt(rise);
  const baked = clamp((p.maxCore - 60) / 35, 0, 1);
  let c = mixc([240, 228, 205], [228, 196, 140], baked);
  if (p.comp.chocolate) c = mixc(c, [90, 50, 30], .6);
  if ((p.comp.egg || 0) > p.w * .25) c = mixc(c, [248, 214, 130], .5);
  c = brownCol(c, br, p);
  if (p.mold) { g.fillStyle = '#8a8f94'; g.beginPath(); g.ellipse(0, 0, ww / 2 + 4, hh / 2 + 4, 0, 0, 7); g.fill(); }
  blobPath(g, ww, hh, R, p.shaped ? .04 : .1, 22);
  g.fillStyle = radial(g, ww, hh, c, .22, -.28); g.fill();
  g.save(); blobPath(g, ww, hh, mulberry(p.seed), p.shaped ? .04 : .1, 22); g.clip();
  if (baked < .3) { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-ww * .15, -hh * .2, ww * .25, hh * .12, -.3, 0, 7); g.fill(); }
  if (p.comp.chocolate && !isChoco(p)) speckle(g, ww, hh, R, 14, 'rgba(60,30,20,.85)', ww * .03);
  if (br > .5) speckle(g, ww, hh, R, 30, `rgba(90,50,20,${clamp((br - .5) * .4, 0, .4)})`, ww * .02);
  if (p.comp.yeast && p.baked && p.shaped) { g.strokeStyle = rgb(shade(c, .25), .7); g.lineWidth = Math.max(1, ww * .02); g.beginPath(); g.moveTo(-ww * .25, -hh * .1); g.quadraticCurveTo(0, hh * .1, ww * .25, -hh * .1); g.stroke(); }
  g.restore();
}
function drawRamekin(g, p, w, h, R, base, br) {
  g.fillStyle = '#f4f2ee'; g.beginPath(); g.ellipse(0, 0, w / 2 + 6, h / 2 + 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; g.stroke();
  const set = clamp((p.maxCore - 65) / 15, 0, 1);
  const c = brownCol(mixc(p.mixCol || base, [244, 210, 120], set * .5), br * .8, p);
  g.fillStyle = rgb(c, .7 + set * .3); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
  if (p.maxCore > 90) speckle(g, w, h, R, 20, 'rgba(255,255,255,.45)', w * .02);
  g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(-w * .15, -h * .18, w * .2, h * .08, -.3, 0, 7); g.fill();
}
function drawChoco(g, p, w, h, R, br) {
  const c = p.scorch ? [80, 60, 50] : [74, 42, 26];
  if (p.form === 'liquid') { blobPath(g, w * 1.1, h * 1.1, R, .08, 20); g.fillStyle = radial(g, w, h, c, .35, -.3); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(-w * .1, -h * .1, w * .25, 3.6, 5); g.stroke(); return; }
  rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .08); g.fillStyle = rgb(c); g.fill();
  const nx = Math.max(1, Math.round(w / Math.max(8, h / 2))), ny = 2;
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; for (let i = 1; i < nx; i++) { g.beginPath(); g.moveTo(-w / 2 + i * w / nx, -h / 2); g.lineTo(-w / 2 + i * w / nx, h / 2); g.stroke(); } g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke();
  if (p.tState === 3) { const gl = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gl.addColorStop(0, 'rgba(255,255,255,.28)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(-w / 2, -h / 2, w, h); }
  else if (p.tState) { g.strokeStyle = 'rgba(220,210,200,.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo((R() - .5) * w, (R() - .5) * h); g.quadraticCurveTo((R() - .5) * w, (R() - .5) * h, (R() - .5) * w, (R() - .5) * h); g.stroke(); } }
}
function drawCheese(g, p, w, h, R, br) {
  const c = brownCol(p.melted ? [246, 206, 90] : [243, 214, 110], br, p);
  if (p.melted) { blobPath(g, w, h, R, .16, 22); g.fillStyle = radial(g, w, h, c, .3, -.15); g.fill(); if (br > .2) speckle(g, w, h, R, 25, `rgba(160,90,30,${clamp(br, 0, .7)})`, w * .03); return; }
  rrect(g, -w / 2, -h / 2, w, h, 3); g.fillStyle = radial(g, w, h, c, .2, -.2); g.fill();
  g.fillStyle = 'rgba(200,150,40,.45)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((R() - .5) * w * .8, (R() - .5) * h * .8, Math.min(w, h) * (.05 + R() * .07), 0, 7); g.fill(); }
}
function drawFruit(g, p, w, h, R, br) {
  const I = ING[p.ing]; const c = brownCol(hx(I.col), br, p);
  if (p.ing === 'strawberry') {
    g.beginPath(); g.moveTo(0, h / 2); g.bezierCurveTo(-w * .7, h * .1, -w * .5, -h * .55, 0, -h * .4); g.bezierCurveTo(w * .5, -h * .55, w * .7, h * .1, 0, h / 2); g.fillStyle = radial(g, w, h, c, .3, -.3); g.fill();
    if (!p.cut) { g.fillStyle = '#3f8a34'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .5; g.moveTo(0, -h * .4); g.lineTo(Math.cos(a) * w * .35, -h * .4 + Math.sin(a) * h * .25 + h * .1); } g.lineWidth = 3; g.strokeStyle = '#3f8a34'; g.stroke(); }
    speckle(g, w * .8, h * .8, R, 16, 'rgba(250,230,120,.85)', Math.max(.6, w * .025)); if (p.cut) { g.fillStyle = 'rgba(255,220,220,.6)'; g.beginPath(); g.ellipse(0, 0, w * .2, h * .3, 0, 0, 7); g.fill(); }
    return;
  }
  if (p.ing === 'banana' && !p.cut) { g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(0, h * 1.1, w / 2, -h * .2); g.quadraticCurveTo(0, h * .3, -w / 2, -h * .3); g.closePath(); g.fillStyle = radial(g, w, h, c, .2, -.25); g.fill(); g.fillStyle = '#4a3a20'; g.fillRect(w / 2 - 6, -h * .3, 6, h * .2); return; }
  if (p.cut) {
    const inner = p.ing === 'banana' ? [246, 238, 200] : shade(c, .35);
    g.fillStyle = rgb(c); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill(); g.fillStyle = rgb(inner); g.beginPath(); g.ellipse(0, 0, w * .44, h * .44, 0, 0, 7); g.fill();
    if (p.ing !== 'banana') { g.strokeStyle = rgb(shade(c, .6), .9); g.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w * .42, Math.sin(a) * h * .42); g.stroke(); } }
    return;
  }
  g.fillStyle = radial(g, w, h, c, .35, -.3); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill(); speckle(g, w, h, R, 30, 'rgba(0,0,0,.08)', Math.max(.5, w * .012));
}
function drawShrimp(g, p, w, h, R, br) {
  const cooked = clamp((p.maxCore - 45) / 25, 0, 1); const shell = 1 - clamp(p.peel || 0, 0, 1);
  let body = mixc([190, 175, 168], [246, 156, 120], cooked); body = mixc(body, mixc([140, 150, 160], [232, 96, 52], cooked), shell * .8); body = brownCol(body, br, p);
  const n = 6;
  for (let i = 0; i < n; i++) { const t = i / (n - 1); const x = -w / 2 + t * w * .85; const y = Math.sin(t * Math.PI) * -h * .15; const r = h * (.5 - t * .25); g.fillStyle = radial(g, r * 2, r * 2, shade(body, i % 2 ? .05 : -.05), .25, -.25); g.beginPath(); g.ellipse(x, y, r * .75, r, 0, 0, 7); g.fill(); }
  g.fillStyle = rgb(shade(body, -.15)); g.beginPath(); g.moveTo(w * .3, 0); g.lineTo(w / 2, -h * .35); g.lineTo(w / 2, h * .35); g.closePath(); g.fill();
  if (!p.devein && shell < .3) { g.strokeStyle = 'rgba(60,50,40,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w / 2 + 4, -h * .3); g.quadraticCurveTo(0, -h * .5, w * .3, -h * .2); g.stroke(); }
}
function drawFishWhole(g, p, w, h, R, br) {
  const I = ING[p.ing]; const cooked = clamp((p.mxT - 50) / 40, 0, 1);
  let c = mixc(hx(I.col), [190, 170, 150], cooked * .6); c = brownCol(c, br, p);
  g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(-w * .3, -h / 2, w * .15, -h * .45); g.quadraticCurveTo(w * .35, -h * .3, w * .38, 0); g.quadraticCurveTo(w * .35, h * .3, w * .15, h * .45); g.quadraticCurveTo(-w * .3, h / 2, -w / 2, 0); g.closePath();
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, rgb(shade(c, -.25))); gr.addColorStop(.45, rgb(shade(c, .25))); gr.addColorStop(1, rgb(shade(c, .5))); g.fillStyle = gr; g.fill();
  g.fillStyle = rgb(shade(c, -.2)); g.beginPath(); g.moveTo(w * .36, 0); g.lineTo(w / 2, -h * .42); g.lineTo(w * .46, 0); g.lineTo(w / 2, h * .42); g.closePath(); g.fill();
  if ((p.peel || 0) < .9) { g.save(); g.globalAlpha = .25 * (1 - (p.peel || 0)); g.strokeStyle = '#fff'; g.lineWidth = .7; for (let x = -w * .3; x < w * .3; x += Math.max(3, w * .03)) for (let y = -h * .3; y < h * .3; y += Math.max(3, h * .12)) { g.beginPath(); g.arc(x, y, Math.max(1.5, w * .015), 0, 3); g.stroke(); } g.restore(); }
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(-w * .28, 0, h * .32, -1, 1); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.arc(-w * .38, -h * .08, Math.max(1.5, h * .07), 0, 7); g.fill(); g.fillStyle = '#ddd'; g.beginPath(); g.arc(-w * .385, -h * .095, Math.max(.6, h * .025), 0, 7); g.fill();
  if (p.gutted) { g.strokeStyle = 'rgba(150,40,40,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w * .25, h * .3); g.lineTo(w * .05, h * .38); g.stroke(); }
}
function drawFillet(g, p, w, h, R, br) {
  const I = ING[p.ing]; const cooked = clamp((Math.max(p.mxT, p.mxB) * .5 + p.maxCore * .5 - 42) / 25, 0, 1);
  const c = brownCol(mixc(hx(I.flesh || '#ecc0b0'), [241, 232, 220], cooked), br, p);
  g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(-w * .2, -h * .6, w * .45, -h * .2); g.lineTo(w / 2, 0); g.lineTo(w * .45, h * .2); g.quadraticCurveTo(-w * .2, h * .6, -w / 2, 0); g.closePath();
  g.fillStyle = radial(g, w, h, c, .25, -.2); g.fill();
  g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 9, -h / 2); g.quadraticCurveTo(i * w / 9 + w * .06, 0, i * w / 9, h / 2); g.stroke(); }
  g.fillStyle = rgb(brownCol(hx(I.col), br, p), .9); g.fillRect(-w / 2, -h / 2, w, h * .16); g.restore();
}
function drawMushroom(g, p, w, h, R, br) {
  const c = brownCol(mixc(hx(ING.shiitake.col), hx(ING.shiitake.ckCol), clamp(p.soft, 0, 1)), br, p);
  if (p.cut) { rrect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * .3); g.fillStyle = rgb(mixc([236, 226, 205], c, .3)); g.fill(); g.fillStyle = rgb(c); g.fillRect(-w / 2, -h / 2, w, h * .25); return; }
  g.fillStyle = radial(g, w, h, c, .2, -.35); g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.fill();
  speckle(g, w, h, R, 14, 'rgba(240,225,200,.55)', w * .03);
  g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * w * .1, Math.sin(a) * h * .1); g.lineTo(Math.cos(a) * w * .45, Math.sin(a) * h * .45); g.stroke(); }
}
function drawClamBit(g, bw, bh, c, R, open) {
  g.fillStyle = rgb(c); g.beginPath(); g.ellipse(0, 0, bw / 2, bh / 2, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(40,30,20,.5)'; g.lineWidth = .8; for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(0, bh * .15, bw / 2 * i / 4, bh / 2 * i / 4, 0, 3.4, 6); g.stroke(); }
  if (open) { g.fillStyle = 'rgba(245,215,170,.95)'; g.beginPath(); g.ellipse(0, 0, bw * .3, bh * .25, 0, 0, 7); g.fill(); }
}
function specialDraw(g, p, s, w, h, R, base, br, lk) {
  if (isChoco(p)) { drawChoco(g, p, w, h, R, br); return true; }
  if (lk === 'mix' && isDough(p)) { drawDough(g, p, s, w, h, R, base, br); return true; }
  if (lk === 'mix' && p.mold) { drawDough(g, p, s, w, h, R, base, br); return true; }
  if ((lk === 'mix' && p.form === 'liquid' && p.ramekin)) { drawRamekin(g, p, w, h, R, base, br); return true; }
  switch (lk) {
    case 'cheese': drawCheese(g, p, w, h, R, br); return true;
    case 'fruit': drawFruit(g, p, w, h, R, br); return true;
    case 'shrimp': drawShrimp(g, p, w, h, R, br); return true;
    case 'fishwhole': drawFishWhole(g, p, w, h, R, br); return true;
    case 'fillet': drawFillet(g, p, w, h, R, br); return true;
    case 'mushroom': drawMushroom(g, p, w, h, R, br); return true;
    case 'ara': { blobPath(g, w, h, R, .25, 14); g.fillStyle = radial(g, w, h, brownCol([200, 180, 165], br, p), .2, -.3); g.fill(); g.strokeStyle = 'rgba(240,235,225,.8)'; g.lineWidth = 1; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 10, -h * .3); g.lineTo(i * w / 10 + 2, h * .3); g.stroke(); } return true; }
  }
  return false;
}
/* title screen artwork from the user-provided mockup */
