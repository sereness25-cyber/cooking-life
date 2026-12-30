/* =========================================================
   COOKING LIFE — フライパンを指で振る（あおる）
   ・フライパンのふち（食材の外側）か、その外を指で押さえて、手前（下）にシュッと引くとあおれる
   ・速く引くほど食材が高く跳んで、よく返る。ゆっくりだと少しゆれるだけ
   ・押さえているあいだ、フライパンが指について少し動く。跳んだ食材は宙に浮いてから落ちる
   ・「あおる」ボタンは消した（ユーザーの希望）。数値は仮
   ========================================================= */
const PT_RIM = 106;        // これより外（mm）を押さえるとフライパンを持つ
const PT_WIN = 160;        // この時間（ms）のあいだに
const PT_MIN = 30;         // これだけ（px）手前に引くと、あおる
UI.panPull = 0;

const _tossPT = toss;
toss = function (str) {
  str = str == null ? 1 : clamp(str, .2, 1.5);
  if (typeof isWok === 'function' && isWok()) return _tossPT();
  const P = K().pan; P.shake = Math.min(1.2, .45 + .5 * str); P.T -= 6 * str;
  for (const p of P.pieces) {
    p.jump = 1; p.jumpH = 10 + 30 * str; p.jumpR = (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .8);
    if (Math.random() < Math.min(.92, .2 + .5 * str)) flipPiece(p);
    p.x += (Math.random() - .5) * 30 * str; p.y += (Math.random() - .5) * 30 * str;
    const r = Math.hypot(p.x, p.y), R = 110 - Math.max(p.fw, p.fh) / 2; if (r > R && r > 0) { p.x *= R / r; p.y *= R / r; }
  }
  if (P.T > 200 && str > .8) for (let i = 0; i < 4; i++) addParticle('spit', CW / 2 + (Math.random() - .5) * 120, CH / 2, 1);
  logStep('フライパンをあおる');
};

const _onDownPT = onDown;
onDown = function (e) {
  _onDownPT(e);
  const pt = UI.ptr; if (!pt || UI.station !== 'pan') return;
  // 食材の上からでも、なぞると炒める（中華鍋は振る）。上にすばやくなぞると、その食材を裏返す（ユーザーの希望）
  if (pt.kind === 'panpiece') { pt.flipHit = pt.hit; pt.kind = 'stir'; return; }
  if (pt.hit || pt.kind !== 'stir') return;
  const [mx, my] = toMM('pan', pt.x, pt.y);
  if (Math.hypot(mx, my) > PT_RIM) { pt.kind = 'pantoss'; pt.coolY = null; }
};
const _onMovePT = onMove;
onMove = function (e) {
  const pt = UI.ptr; if (!pt || pt.kind !== 'pantoss') return _onMovePT(e);
  const [x, y] = ptrPos(e); const now = performance.now();
  if (Math.hypot(x - pt.x, y - pt.y) > 8) pt.moved = true;
  pt.path.push([x, y, now]); if (pt.path.length > 400) pt.path.splice(1, 1);
  UI.panPull = clamp(y - pt.y, -24, 44) * .7;
  // いったんあおったら、指を少し戻すまで次はあおらない
  if (pt.coolY != null) { if (y < pt.coolY - 18 || now - pt.coolT > 450) pt.coolY = null; else return; }
  let old = pt.path[0]; for (let i = pt.path.length - 1; i >= 0; i--) { if (now - pt.path[i][2] > PT_WIN) break; old = pt.path[i]; }
  const pull = y - old[1];
  if (pull >= PT_MIN) {
    const sp = pull / Math.max(40, now - old[2]);           // px/ms
    toss(clamp(sp / 1.4, .25, 1.5)); pt.tossed = (pt.tossed || 0) + 1;
    pt.coolY = y; pt.coolT = now; pt.path = [[x, y, now]];
  }
};
const _onUpPT = onUp;
onUp = function (e) {
  const pt = UI.ptr;
  if (pt && pt.kind === 'stir' && pt.flipHit && UI.station === 'pan' && !(typeof isWok === 'function' && isWok())) {
    const last = pt.path[pt.path.length - 1], dt = performance.now() - pt.t0;
    if (dt < 350 && last[1] - pt.y < -20) { UI.ptr = null; flipPiece(pt.flipHit); logStep(`${pieceName(pt.flipHit)}を裏返す`); updateKitchen(); return; }
    if (!pt.moved) pt.hit = pt.flipHit;   // タップは今までどおり選ぶ
  }
  if (!pt || pt.kind !== 'pantoss') return _onUpPT(e);
  UI.ptr = null; UI.panPull = 0;
  if (!pt.tossed && pt.moved) toast('フライパンのふちを持って、手前にシュッとすばやく引くと、あおれます');
  updateKitchen();
};

// フライパンが指について動く／跳んだ食材は宙に浮く
const _drawPanPT = drawPan;
drawPan = function (g, t) {
  const wok = typeof isWok === 'function' && isWok();
  if (!UI.ptr || UI.ptr.kind !== 'pantoss') UI.panPull *= .7;
  const P = K().pan;
  if (!wok) for (const p of P.pieces) if (p.jump > 0) p.jump = Math.max(0, p.jump - .035);
  g.save(); g.translate(0, UI.panPull || 0);
  UI.ptJump = !wok;
  try { _drawPanPT(g, t); } finally { UI.ptJump = false; g.restore(); }
};
const _drawPiecesTopPT = drawPiecesTop;
drawPiecesTop = function (g, list, s, ky, mode) {
  if (!UI.ptJump || !list.some(p => p.jump > 0)) return _drawPiecesTopPT(g, list, s, ky, mode);
  const still = list.filter(p => !(p.jump > 0)), fly = list.filter(p => p.jump > 0);
  if (still.length) _drawPiecesTopPT(g, still, s, ky, mode);
  for (const p of fly) {
    const j = 1 - p.jump, h = Math.sin(j * Math.PI) * (p.jumpH || 60) * s;
    g.save();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(p.x * s, p.y * s * ky, p.fw * s * .4, p.fw * s * .4 * ky, 0, 0, 7); g.fill();
    const cx = p.x * s, cy = p.y * s * ky - h;
    g.translate(cx, cy); g.rotate(Math.sin(j * Math.PI) * (p.jumpR || .6)); g.translate(-cx, -p.y * s * ky);
    _drawPiecesTopPT(g, [p], s, ky, mode);
    g.restore();
  }
};
