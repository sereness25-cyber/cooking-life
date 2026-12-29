/* =========================================================
   COOKING LIFE — illustrated sprites from the user's asset sheets
   ========================================================= */
const SPR = { img: null, ready: false, cv: {}, url: {} };
(function loadAtlas() {
  const im = new Image();
  im.onload = () => { SPR.img = im; SPR.ready = true; if (typeof onSpritesReady === 'function') onSpritesReady(); };
  im.src = SPRITE_ATLAS;
})();
function sprCanvas(key) {
  if (SPR.cv[key]) return SPR.cv[key];
  const r = SPRITE_MAP[key]; if (!r || !SPR.ready) return null;
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3];
  c.getContext('2d').drawImage(SPR.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  return (SPR.cv[key] = c);
}
function sprBox(key) { // opaque bounding box (sprites have transparent margins)
  SPR.box = SPR.box || {}; if (SPR.box[key]) return SPR.box[key];
  const c = sprCanvas(key); if (!c) return null;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  } catch (e) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
  if (x1 < x0) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
  return (SPR.box[key] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
}
function sprStraight(key) { // rotate a diagonal sprite so its long axis is horizontal, then trim
  SPR.st = SPR.st || {}; if (key in SPR.st) return SPR.st[key];
  const c = sprCanvas(key); if (!c) return null;
  let d; try { d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; } catch (e) { return (SPR.st[key] = null); }
  let n = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 60) { n++; mx += x; my += y; xx += x * x; yy += y * y; xy += x * y; }
  if (n < 20) return (SPR.st[key] = null);
  mx /= n; my /= n; const a = xx / n - mx * mx, b = yy / n - my * my, cc = xy / n - mx * my;
  const ang = .5 * Math.atan2(2 * cc, a - b); const l1 = (a + b) / 2 + Math.sqrt(((a - b) / 2) ** 2 + cc * cc), l2 = (a + b) / 2 - Math.sqrt(((a - b) / 2) ** 2 + cc * cc);
  if (l1 / Math.max(1, l2) < 3) return (SPR.st[key] = null); // not elongated
  const D = Math.ceil(Math.hypot(c.width, c.height)); const r = document.createElement('canvas'); r.width = r.height = D;
  const g = r.getContext('2d'); g.translate(D / 2, D / 2); g.rotate(-ang); g.drawImage(c, -mx, -my);
  const rd = g.getImageData(0, 0, D, D).data; let x0 = D, y0 = D, x1 = -1, y1 = -1;
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) if (rd[(y * D + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return (SPR.st[key] = null);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(r, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return (SPR.st[key] = o);
}
function sprURL(key) {
  if (SPR.url[key]) return SPR.url[key];
  const c = sprCanvas(key); if (!c) return null;
  try { SPR.url[key] = c.toDataURL('image/png'); } catch (e) { return null; }
  return SPR.url[key];
}
// ingredient → whole / icon sprite
const ING_SPR = {
  lettuce: 'v2_lettuce', broccoli: 'v2_broccoli', cauliflower: 'v2_cauliflower', piman: 'v2_piman', paprika: 'v2_paprika', paprika_y: 'v2_paprika_y', nasu: 'v2_nasu', zucchini: 'v2_zucchini', kyuri: 'v2_kyuri', daikon: 'v2_daikon',
  spinach: 'v2_spinach', komatsuna: 'v2_komatsuna', hakusai: 'v2_hakusai', moyashi: 'v2_moyashi', enoki: 'v2_enoki', shimeji: 'v2_shimeji', eringi: 'v2_eringi',
  egg: 'n_egg_brown', milk: 'milk', butter: 'butter', cheese: 'v_cheese', cream: 'whipped', yogurt: 'yogurt', rice: 'rice', flour: 'c_flour', bflour: 'c_bflour', katakuri: 'c_katakuri', panko: 'n_panko',
  pasta: 'noodle_raw', onion: 'b_onion_whole', carrot: 'b_carrot_whole', potato: 'b_potato_whole', tomato: 'b_tomato_whole', cabbage: 'b_cabbage_quarter', negi: 'b_negi_whole', garlic: 'v_garlic', ginger: 'ginger',
  beef: 'beef', pork: 'porkbelly', chicken: 'chicken_whole', mince: 'mince', salmon: 'salmon_fillet', aji: 'mackerel', saba: 'mackerel', tai: 'mackerel', ayu: 'mackerel', lime: 'c_lime', chocolate: 'c_choco', mint: 'c_mint', coffee_green: 'c_coffee', tea_black: 'c_tea', tea_green: 'c_greentea', gin: 'c_gin', rum: 'c_rum', vodka: 'c_gin', yeast: 'c_yeast', vanilla: 'c_vanilla', shrimp: 'shrimp', shiitake: 'n_shiitake', asari: 'n_asari', sesame: 'n_sesame', wakame: 'wakame',
  basil: 'basil', parsley: 'v_parsley', strawberry: 'v_strawberry', banana: 'banana', orange: 'orange', lemon: 'lemon',
  salt: 'salt', pepper: 'pepper', sugar: 'sugar', soy: 'soy', miso: 'miso', vinegar: 'vinegar', mirin: 'mirin', oil: 'oil', oliveoil: 'oil', sesameoil: 'oil', ketchup: 'ketchup', curry: 'curryroux',
  consomme: 'consomme', chili: 'chili', nampla: 'oystersauce', gochujang: 'chilisauce', honey: 'c_honey', coconut: 'cream_bowl', ara: 'tuna'
};
// cut style piles
const CUT_SPR = {
  lettuce: { '*': 'v2_lettuce_torn' }, broccoli: { '*': 'v2_broccoli_floret' }, cauliflower: { '*': 'v2_cauliflower' }, moyashi: { '*': 'v2_moyashi' }, enoki: { '*': 'v2_enoki' }, shimeji: { '*': 'v2_shimeji' },
  piman: { '輪切り': 'v2_piman_ring', '薄切り': 'v2_piman_ring', '細切り': 'v2_piman_ring', '千切り': 'v2_piman_ring' }, paprika: { '輪切り': 'v2_paprika_slice', '薄切り': 'v2_paprika_slice', '細切り': 'v2_paprika_slice', '千切り': 'v2_paprika_slice' },
  paprika_y: { '輪切り': 'v2_paprika_y_slice', '薄切り': 'v2_paprika_y_slice', '細切り': 'v2_paprika_y_slice', '千切り': 'v2_paprika_y_slice' },
  nasu: { '輪切り': 'v2_nasu_ring', '薄切り': 'v2_nasu_ring' }, zucchini: { '輪切り': 'v2_zucchini_ring', '薄切り': 'v2_zucchini_ring' }, daikon: { '輪切り': 'v2_daikon_ring', '薄切り': 'v2_daikon_ring' },
  kyuri: { '輪切り': 'v2_kyuri_slice', '薄切り': 'v2_kyuri_slice', '細切り': 'b_kyuri_jul', '千切り': 'b_kyuri_jul', 'みじん切り': 'b_kyuri_mince', 'ぶつ切り': 'n_kyuri_stick', '角切り': 'b_kyuri_mince' },
  hakusai: { '*': 'v2_cabbage_zaku', '千切り': 'v2_cabbage_jul', '細切り': 'v2_cabbage_jul' }, spinach: { '*': 'v2_spinach' }, komatsuna: { '*': 'v2_komatsuna' },
  onion: { 'みじん切り': 'b_onion_mince', '薄切り': 'b_onion_thin', '細切り': 'b_onion_thin', '千切り': 'b_onion_thin', '輪切り': 'b_onion_ring', '角切り': 'n_onion_cube', 'ぶつ切り': 'b_onion_wedge', '大きめの角切り': 'n_onion_cube' },
  carrot: { 'みじん切り': 'b_carrot_mince', '輪切り': 'n_carrot_ring', '薄切り': 'n_carrot_ring', '角切り': 'b_carrot_cube', '大きめの角切り': 'b_carrot_cube', '細切り': 'n_carrot_jul', '千切り': 'n_carrot_jul', 'ぶつ切り': 'n_carrot_stick' },
  potato: { '角切り': 'n_potato_cube', '大きめの角切り': 'n_potato_cube', 'ぶつ切り': 'b_potato_rangiri', '薄切り': 'n_potato_ichou', '輪切り': 'n_potato_ichou', 'みじん切り': 'n_potato_mash' },
  tomato: { '角切り': 'b_tomato_cube', '大きめの角切り': 'b_tomato_cube', 'みじん切り': 'b_tomato_mince', '輪切り': 'b_tomato_ring', '薄切り': 'b_tomato_wedge', 'ぶつ切り': 'b_tomato_wedge' },
  cabbage: { '千切り': 'b_cabbage_jul', '細切り': 'b_cabbage_jul', 'みじん切り': 'b_cabbage_mince', 'ぶつ切り': 'b_cabbage_zaku', '角切り': 'b_cabbage_zaku', '大きめの角切り': 'b_cabbage_zaku', '薄切り': 'b_cabbage_coarse' },
  negi: { '輪切り': 'b_negi_koguchi', '薄切り': 'b_negi_koguchi', 'みじん切り': 'b_negi_mince', 'ぶつ切り': 'b_negi_diag', '細切り': 'b_negi_diag', '千切り': 'b_negi_diag' },
  garlic: { 'みじん切り': 'v_garlic_mince', '薄切り': 'v_garlic_slice', '輪切り': 'v_garlic_slice' },
  ginger: { 'みじん切り': 'v_garlic_grated' },
  parsley: { 'みじん切り': 'v_parsley_mince', '細切り': 'v_parsley_coarse', 'ぶつ切り': 'v_parsley_coarse' },
  strawberry: { '薄切り': 'v_strawberry_slice', '輪切り': 'v_strawberry_slice', '角切り': 'v_strawberry_cube' },
  cheese: { 'みじん切り': 'v_cheese_grated', '薄切り': 'v_cheese_slice', '角切り': 'v_cheese_cube' },
  shiitake: { '薄切り': 'n_shiitake_slice', '輪切り': 'n_shiitake_slice', 'みじん切り': 'n_shiitake_mince', '角切り': 'n_shiitake_mince', 'ぶつ切り': 'n_shiitake_slice' },
  chicken: { '角切り': 'chicken_cube', '大きめの角切り': 'chicken_cube', 'ぶつ切り': 'chicken_cube', '薄切り': 'chicken_sogi', 'みじん切り': 'chicken_mince' },
  salmon: { '薄切り': 'salmon_slice', '角切り': 'salmon_cube', '大きめの角切り': 'salmon_cube', 'みじん切り': 'salmon_cube' }
};
const RECIPE_SPR = { omurice: 'd_omurice', hamburg: 'd_hamburg', steak: 'd_steak', curry: 'd_curry', tomatopasta: 'd_shrimppasta', tomatosalad: 'd_salad', vegsoup: 'd_potage', shortcake: 'nd_shortcake' };
const STATION_SPR = { board: 'board', bowl: 'bowl', pan: 'frypan', pot: 'stockpot', oven: null, plate: null };

const CHUNKS = {};
function chunkKeys(prefix) { if (!CHUNKS[prefix]) CHUNKS[prefix] = Object.keys(SPRITE_MAP).filter(k => k.startsWith(prefix + '_')); return CHUNKS[prefix]; }
const CHUNK_ING = { kyuri: 'k_kyuri', tomato: 'k_tomato', onion: 'k_onion', potato: 'k_potato', carrot: 'k_carrot', cabbage: 'k_cabbage', beef: 'k_meat', pork: 'k_meat' };
// liquid-surface textures (normalized crop of each bowl sprite)
const TEX = { m_egg_top: [0, 0, 1, 1], m_egg: [.22, .3, .78, .62], m_pancake: [.06, .4, .42, .66], m_cake: [.1, .42, .48, .64], m_tempura: [.06, .4, .42, .66], m_sauce: [.2, .3, .8, .62], m_soup: [.12, .4, .62, .72], m_dressing: [.2, .35, .78, .65] };
function mixTexKey(c, w) {
  const fl = (c.flour || 0) + (c.bflour || 0) + (c.katakuri || 0);
  if (fl / w > .12) { if (c.egg && c.sugar && !c.milk) return 'm_cake'; if (c.egg || c.milk) return 'm_pancake'; return 'm_tempura'; }
  if ((c.egg || 0) / w > .35) return 'm_egg';
  if ((c.egg || 0) / w > .2 && c.milk) return 'm_egg';   // プリン液（白い汁に見えないよう、卵の色で）
  return poolTexKey(c);
}
function poolTexKey(c) {
  const w = Object.values(c).reduce((a, b) => a + b, 0) || 1;
  if (((c.milk || 0) + (c.cream || 0) + (c.coconut || 0)) / w > .15) return 'm_soup';
  if (((c.oil || 0) + (c.oliveoil || 0)) / w > .2 && (c.vinegar || c.lemon)) return 'm_dressing';
  if (((c.soy || 0) + (c.ketchup || 0) + (c.miso || 0) + (c.mirin || 0) + (c.curry || 0) + (c.nampla || 0)) / w > .2) return 'm_sauce';
  if ((c.egg || 0) / w > .35) return 'm_egg';
  return null;
}
function drawLiquidTex(g, key, cx, cy, rx, ry, tintCol, tintA) {
  if (key === 'm_egg' && SPR.extra && SPR.extra.m_egg_top) key = 'm_egg_top';   // 真上から見た溶き卵の絵があれば、そちらを使う
  const cv = key && sprCanvas(key); const t = TEX[key]; if (!cv || !t) return false;
  g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
  const sw = cv.width * (t[2] - t[0]), sh = cv.height * (t[3] - t[1]);
  const up = Math.max(rx * 2 / sw, ry * 2 / sh); if (up > 2.5) { g.imageSmoothingQuality = 'high'; g.filter = `blur(${Math.min(6, up * .35).toFixed(1)}px)`; }   // 小さい絵を大きく引きのばすときは、ギザギザを目立たなくする
  g.drawImage(cv, cv.width * t[0], cv.height * t[1], sw, sh, cx - rx, cy - ry, rx * 2, ry * 2);
  g.filter = 'none';
  if (tintCol && tintA) { g.globalCompositeOperation = 'color'; g.fillStyle = rgb(tintCol, tintA); g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2); g.globalCompositeOperation = 'source-over'; }
  const sh2 = g.createRadialGradient(cx - rx * .3, cy - ry * .4, 1, cx, cy, Math.max(rx, ry)); sh2.addColorStop(0, 'rgba(255,255,255,.15)'); sh2.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = sh2; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  g.restore(); return true;
}
function pieceSprite(p) {
  if (!SPR.ready) return null;
  const I = ING[p.ing] || {};
  const set = p.mxB > 74 && p.maxCore > 62; const brw = Math.max(p.brB, p.brT);
  // eggs
  if (p.ing === 'egg' && p.form === 'liquid' && p.look !== 'mix') return { key: p.stir > .9 && set ? 'n_scrambled' : set ? 'n_medamayaki' : 'n_egg_rawcrack', egg: 1 };
  if (p.look === 'mix' && p.form === 'liquid' && (p.comp.egg || 0) > p.w * .35 && set && !p.ramekin) return { key: p.stir > .9 ? 'n_scrambled' : 'n_tamagoyaki', egg: 1 };
  if (p.look === 'mix' && p.ramekin && p.maxCore > 72) return { key: 'n_pudding', egg: 1 };
  // finished cooking states
  if (p.look === 'mix' && p.form === 'paste' && p.comp.mince && p.shaped && p.maxCore > 55 && brw > .25) return { key: 'n_hamburg', done: 1 };
  if (p.ing === 'mince' && p.ground && p.origin && !p.shaped && p.maxCore < 50 && Object.keys(p.origin).every(k => k === 'pork' || k.startsWith('p_'))) return { key: 'up_hikiniku' };   // 豚だけをひいた肉
  if (p.ing === 'surimi' && p.form !== 'liquid' && !p.shaped && p.maxCore < 50) return { key: 'fish_mince' };   // まな板の上のすり身（魚のミンチ）
  if (p.ing === 'asari') return { key: p.maxCore > 68 ? 'n_asari_open' : 'n_asari', pile: 1, done: 1 };
  if (p.ing === 'beef' && !p.cut && !p.section) {
    if (brw > .3 && ((p.hist.pan || 0) + (p.hist.oven || 0)) > 20) return { key: p.maxCore < 55 ? 'n_beef_rare' : p.maxCore < 65 ? 'n_beef_medium' : 'n_beef_well', done: 1 };
    if (p.maxCore < 40 && ((p.comp.salt || 0) + (p.comp.pepper || 0)) > .3) return { key: 'n_beef_seasoned' };
  }
  if (p.ing === 'salmon' && !p.cut && brw > .3) return { key: 'n_salmon_grilled', done: 1 };
  if (p.ing === 'chicken' && (p.hist.fry || 0) > 20 && brw > .2) return { key: 'n_fried', done: 1 };
  if (p.ing === 'carrot' && !p.cut && (p.peel || 0) >= .85) return { key: 'n_carrot_peeled' };
  // mixtures
  if (p.look === 'mix') {
    if (p.form === 'liquid' && !p.ramekin && (p.mxB < 70 || p.stir < .9) && p.maxCore < 60) { const k = mixTexKey(p.comp, p.w); return k ? { tex: k } : null; }
    if (p.form === 'paste' && p.comp.mince && !p.pile) return { key: 'mince', clip: 1 };
    if (p.form === 'paste' && p.comp.surimi && !p.pile) return { key: 'fish_mince', clip: 1 };
    if (p.form === 'paste' && isDough(p) && p.maxCore < 60 && !p.mold) return { key: p.comp.yeast ? 'breaddough' : 'pizzadough', clip: 1 };
    if (isDough(p) && p.comp.yeast && p.baked && p.shaped) return { key: 'roll' };
    return null;
  }
  if (p.form === 'liquid' || (isChoco(p) && (p.tState || p.core > 30))) return null;
  // piles
  if (p.pile && p.n > 1) {
    if ((I.wholeFish || p.look === 'fillet') && cutStyle(p) === 'みじん切り') return { key: 'fish_mince', pile: 1 };
    if (I.wholeFish || p.look === 'fillet') return { key: 'f_flake' };
    const m = CUT_SPR[p.ing]; const st = cutStyle(p); const k2 = m && (m[st] || m['*']); if (k2) return { key: k2, pile: 1 };
    // 切り付けの絵がないときは、ほかの切り方の絵か、その食材の絵を山の大きさで（細い帯や四角にしない）
    if (p.kiri) { const k3 = m && (m['薄切り'] || m['ぶつ切り'] || m['角切り']); if (k3) return { key: k3, pile: 1 }; if (ING_SPR[p.ing]) return { key: ING_SPR[p.ing], pile: 1 }; }
    return null;
  }
  if (p.ing === 'egg' && p.form === 'egg') return { key: p.cut ? 'egg_boiled' : 'n_egg_brown' };
  if (p.ing === 'pasta') return { key: p.soft > .45 ? 'noodle_boiled' : 'noodle_raw' };
  // cooked meat cross-sections
  if (p.section && (I.raw || p.comp.beef || p.comp.pork || p.comp.chicken)) {
    const big = Math.max(p.fw, p.fh) > 70; const pre = big ? 'bg_' : 'sl_';
    const kind = p.ing === 'chicken' ? 'chicken' : p.ing === 'pork' ? 'pork' : p.ing === 'beef' ? (p.maxCore < 62 ? 'beef_mr' : 'beef_wd') : null;
    if (kind) return { key: pre + kind, section: 1 };
  }
  // fish after preparation
  if (I.wholeFish) {
    if (p.filleted || p.look === 'fillet') {
      const mn = Math.min(p.dims[0], p.dims[1], p.dims[2]);
      if (p.cut && p.cuts > 1) return { key: mn <= 9 ? 'f_sashimi' : 'f_cuts', fish: 1 };
      return { key: (p.peel || 0) >= .9 ? 'f_fillet' : 'f_fillet_skin', fish: 1 };
    }
    if (p.gutted) return p.cut ? { key: 'f_cuts', fish: 1 } : { key: 'f_gutted', fish: 1 };
  }
  // knife-cut pieces
  if (p.cut && !p.section && CUT_SPR[p.ing] && CUT_SPR[p.ing]['*']) return { key: CUT_SPR[p.ing]['*'] };
  if (p.cut && !p.section) {
    const fmn = Math.min(p.fw, p.fh), fmx = Math.max(p.fw, p.fh); const thin = fmn <= 9 || fmx / fmn > 2.6;
    const peeled = (p.peel || 0) >= .85 || p.peeledAtCut;
    const whole = p.ing === 'onion' && peeled ? 'p_onion' : p.ing === 'potato' && peeled ? 'p_potato' : ING_SPR[p.ing];
    if (p.ing === 'onion' && peeled && p.cuts === 1 && !thin) return { key: 'p_onion_half', flip: p.src && p.src[0] > .3 };
    if (p.ing === 'potato' && peeled && p.cuts === 1 && !thin) return { key: 'p_potato_half', half: p.src && p.src[0] > .3 ? 1 : 0 };
    if (thin && whole && SPRITE_MAP[whole] && p.src) return { key: whole, src: p.src };
    const ck = CHUNK_ING[p.ing]; if (ck) { const ks = chunkKeys(ck); if (ks.length) return { key: ks[Math.abs(p.seed) % ks.length] }; }
    if (whole && SPRITE_MAP[whole] && p.src) return { key: whole, src: p.src };
    return null;
  }
  if (I.wholeFish && (p.ing === 'tai' || p.ing === 'ayu')) return { key: ING_SPR[p.ing] || 'mackerel', fish: 1 };
  if (p.ing === 'rice' || (p.ing === 'cheese' && p.melted)) return null;
  if (p.ing === 'pork') return { key: ING_SPR.pork && SPRITE_MAP[ING_SPR.pork] ? ING_SPR.pork : 'porkbelly' };
  if (p.ing === 'shrimp' && (p.peel || 0) > .5) return null;
  if (p.peel != null && p.peel > .05 && (p.ing === 'onion' || p.ing === 'potato')) return { key: ING_SPR[p.ing], over: p.ing === 'onion' ? 'p_onion' : 'p_potato', overA: clamp(p.peel, 0, 1) };
  const k = ING_SPR[p.ing]; return k && SPRITE_MAP[k] ? { key: k } : null;
}
let _tmp = null;
function drawSpriteTinted(g, key, w, h, tints, fitMul = 1.08, opt = {}) {
  let c = sprCanvas(key); if (!c) return false; let rot90 = false;
  if (opt.straight) { const st = sprStraight(key); if (st) { c = st; if (h > w && !opt.src) { rot90 = true; const t0 = w; w = h; h = t0; } } else opt.straight = false; }
  const bx = opt.straight ? [0, 0, c.width, c.height] : opt.half != null ? [0, 0, c.width, c.height] : (sprBox(key) || [0, 0, c.width, c.height]);
  let [sx, sy, sw, sh] = bx;
  if (opt.src) { sx = bx[0] + bx[2] * opt.src[0]; sy = bx[1] + bx[3] * opt.src[1]; sw = Math.max(1, bx[2] * (opt.src[2] - opt.src[0])); sh = Math.max(1, bx[3] * (opt.src[3] - opt.src[1])); }
  if (opt.half != null) { sw = c.width / 2; sx = opt.half ? c.width / 2 : 0; }
  let dw, dh;
  if (opt.straight) { const arF = c.width / c.height;
    if (opt.src) { const fx = Math.max(.02, opt.src[2] - opt.src[0]), fy = opt.src[3] - opt.src[1]; dw = w; dh = (w / fx) / arF * fy; }
    else { dw = w * fitMul; dh = dw / arF; } }
  else if (opt.src || opt.stretch) { dw = w; dh = h; }
  else { const ar = sw / sh; dw = w * fitMul; dh = dw / ar; if (dh > h * fitMul) { dh = h * fitMul; dw = dh * ar; }
    if (opt.long && !opt.straight) { const L = Math.max(w, h) * fitMul * .88; const m = Math.max(dw, dh); if (m < L) { const k = L / m; dw *= k; dh *= k; } } }
  const tw = Math.max(2, Math.ceil(dw)), th = Math.max(2, Math.ceil(dh));
  _tmp = _tmp || document.createElement('canvas'); if (_tmp.width < tw || _tmp.height < th) { _tmp.width = Math.max(_tmp.width, tw); _tmp.height = Math.max(_tmp.height, th); }
  const t = _tmp.getContext('2d'); t.clearRect(0, 0, _tmp.width, _tmp.height); t.globalCompositeOperation = 'source-over';
  t.save(); if (opt.flip) { t.translate(tw, 0); t.scale(-1, 1); } t.drawImage(c, sx, sy, sw, sh, 0, 0, tw, th); t.restore();
  if (opt.over) { const o = sprCanvas(opt.over); if (o) { t.globalAlpha = opt.overA; t.globalCompositeOperation = 'source-atop'; { const ob = sprBox(opt.over) || [0, 0, o.width, o.height]; t.drawImage(o, ob[0], ob[1], ob[2], ob[3], 0, 0, tw, th); } t.globalAlpha = 1; } }
  for (const [col, a, mode] of tints) { if (a <= .01) continue; t.globalCompositeOperation = mode || 'source-atop'; t.fillStyle = rgb(col, a); t.fillRect(0, 0, tw, th); }
  if (tints.some(x => x[2] && x[1] > .01)) { t.globalCompositeOperation = 'destination-in'; t.save(); if (opt.flip) { t.translate(tw, 0); t.scale(-1, 1); } t.drawImage(c, sx, sy, sw, sh, 0, 0, tw, th); t.restore(); }   // 合成モードの色が外にはみ出さないよう、形で切り抜く
  t.globalCompositeOperation = 'source-over';
  g.save(); g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = Math.min(10, 3 + dw * .03); g.shadowOffsetY = Math.min(5, 1 + dw * .015);
  if (rot90) g.rotate(Math.PI / 2);
  g.drawImage(_tmp, 0, 0, tw, th, -dw / 2, -dh / 2, dw, dh); g.restore();
  return true;
}
function spriteDraw(g, p, s, w, h, view, br) {
  const sp = pieceSprite(p); if (!sp) return false;
  const I = ING[p.ing] || {}; const pr = PROF[I.prof] || {};
  if (sp.tex) { const c = p.mixCol || compCol(p.comp); return drawLiquidTex(g, sp.tex, 0, 0, w / 2, h / 2, c, sp.tex === 'm_sauce' || sp.tex === 'm_soup' ? .45 : .15); }
  const tints = [];
  const mx = view === 'top' ? p.mxT : Math.max(p.mxT, p.mxB);
  if (sp.done || sp.egg) { if (Math.max(p.brB, p.brT) > (sp.egg ? .8 : 1.15)) tints.push([[35, 25, 18], clamp((Math.max(p.brB, p.brT) - (sp.egg ? .8 : 1.15)) * .9, 0, .85)]); }
  else if (!sp.section) {
    if (pr.meat && I.ckCol) { const ca = clamp((Math.max(mx * .6 + p.maxCore * .4, p.maxCore) - 42) / 30, 0, 1) * .8, cc = hx(sp.fish ? '#efe6dc' : I.ckCol); tints.push([cc, ca, 'color'], [cc, ca * .45]); }   // 焼けた色：模様と輪郭を残して色だけ変える
    else if (I.ckCol && p.soft > .1) tints.push([hx(I.ckCol), clamp(p.soft, 0, 1) * .45]);
    if (p.look === 'mix' && p.comp.mince) tints.push([[138, 100, 80], clamp((Math.max(mx, p.maxCore) - 50) / 30, 0, 1) * .75]);
    if (sp.key && sp.key.startsWith('ub_')) { } else if (p.ing === 'tai') tints.push([[235, 120, 120], .45, 'color']); else if (p.ing === 'ayu') tints.push([[150, 160, 110], .35, 'color']);
    for (const k of ['soy', 'ketchup', 'curry', 'miso']) { const gg = p.comp[k]; if (gg) tints.push([hx(ING[k].liq), clamp(gg / p.w * (k === 'soy' ? 6 : 3.5), 0, .5)]); }
    if (br > .05) { const bc = brownCol([200, 160, 110], br, p); tints.push([bc, clamp(br * .85, 0, .93)]); }
  } else if (Math.max(p.brB, p.brT) > 1.2) tints.push([[30, 22, 18], clamp((Math.max(p.brB, p.brT) - 1.2), 0, .8)]);
  if (p.glaze > .2) tints.push([[255, 240, 210], p.glaze * .18, 'lighter']);
  let fm = sp.pile ? (/^u/.test(sp.key) ? 1.4 : 1.15) : sp.clip ? 1 : 1.08;   // 切ったひと山の絵（すき間がある写真）は、丸ごとと同じくらいの大きさに見えるよう大きめに
  if (p.cut && !sp.src && !sp.pile && !sp.clip && I.dims && ING_SPR[p.ing]) { const st = sprStraight(ING_SPR[p.ing]); if (st) fm *= clamp((I.dims[0] * 1.08 / (st.width / st.height)) / I.dims[1], 1, 1.5); }
  return drawSpriteTinted(g, sp.key, w, h, tints, fm, { src: sp.src, flip: sp.flip, half: sp.half, over: sp.over, overA: sp.overA, stretch: sp.clip, long: !p.cut && !p.pile && !sp.pile && !sp.clip && !sp.src && !sp.tex, straight: !p.pile && !sp.pile && !sp.clip && !sp.tex && Math.max(p.fw, p.fh) / Math.max(1, Math.min(p.fw, p.fh)) > 1.8 && (!p.cut || !!sp.src) });
}
// --- DOM icons
function swHTML(id, extraStyle = '') {
  const I = ING[id] || {}; const k = ING_SPR[id];
  const u = k && sprURL(k);
  if (u) return `<img class="sw" src="${u}" alt="" style="object-fit:contain;background:rgba(255,255,255,.06);${extraStyle}">`;
  return `<div class="sw" style="background:${I.liq || I.col};${extraStyle}"></div>`;
}
function onSpritesReady() {
  SPR.url = {};
  if (typeof S !== 'undefined' && S && typeof render === 'function' && UI.screen !== 'kitchen') render();
  else if (UI && UI.screen === 'kitchen') { updateDrawer(); const t = $('#kTabs'); if (t) { t.innerHTML = ''; updateTabs(); } }
}
Object.assign(RECIPE_SPR, { omurice: 'nd_omurice', hamburg: 'nd_hamburg', curry: 'nd_curry', medamayaki: 'n_medamayaki', scrambled: 'n_scrambled', tamagoyaki: 'n_tamagoyaki', yudetamago: 'egg_boiled', steak: 'n_steak_section', meuniere: 'n_salmon_grilled', karaage: 'n_fried', pudding: 'n_pudding', shortcake: 'nd_shortcake', tomatopasta: 'd_shrimppasta', peperoncino: 'nd_carbonara', vegsoup: 'd_potage', misosoup: 'm_soup', asarisoup: 'n_asari_open', yasaiitame: 'v2_cabbage_zaku', chahan: 'rice', fries: 'b_potato_wedge', roastchicken: 'sl_chicken', shogayaki: 'sl_pork', sashimi: 'f_sashimi', shioyaki: 'f_gutted', tempered: 'c_choco', sponge: 'm_cake', cookie: 'm_pancake', roll: 'roll', pizza: 'pizzadough', greensalad: 'v2_lettuce_torn', tomatosalad: 'v2_tomato_slice', cabbagesalad: 'v2_cabbage_jul', ohitashi: 'v2_spinach', mushsaute: 'v2_shimeji', chinjao: 'v2_piman_ring', nasuitame: 'v2_nasu_ring', ratatouille: 'v2_zucchini_ring', ebichili: 'shrimp', garlicshrimp: 'shrimp', ajifry: 'n_fried', arajiru: 'm_soup', thaicurry: 'nd_curry', gapao: 'rice', bibimbap: 'rice', potatosaute: 'n_potato_cube' });
function recipeSpr(rid) {
  if (RECIPE_SPR[rid] && SPRITE_MAP[RECIPE_SPR[rid]]) return RECIPE_SPR[rid];
  const r = RECIPE[rid]; if (!r) return null;
  for (const n of r.need) for (const i of n.i.split('|')) { const k = ING_SPR[i]; if (k && SPRITE_MAP[k] && !isSeason(i)) return k; }
  return null;
}
function dishImgHTML(rid, size = 72, locked = false) {
  const k = recipeSpr(rid); const u = k && sprURL(k); if (!u) return '';
  return `<img src="${u}" alt="${locked ? '未発見の料理' : ''}" class="${locked ? 'dish-sil' : ''}" style="width:${size}px;height:${Math.round(size * .62)}px;object-fit:contain">`;
}
function drawDishParade(g, W, H, t) {
  const keys = ['d_omurice', 'd_hamburg', 'd_carbonara', 'd_steak', 'd_curry', 'd_shrimppasta', 'd_salad', 'd_pancake', 'd_parfait', 'd_potage'];
  const hgt = H * .3; let x = -((t * 30) % (hgt * 1.7 * keys.length));
  for (let rep = 0; rep < 2; rep++) for (const k of keys) {
    const c = sprCanvas(k); if (!c) return; const dh = hgt, dw = dh * c.width / c.height;
    if (x + dw > 0 && x < W) g.drawImage(c, x, H - dh - 6, dw, dh); x += hgt * 1.7;
  }
}
Object.assign(RECIPE_SPR,{"steak": "dd_steak", "roastchicken": "dd_roastchicken", "shogayaki": "dd_porkginger", "curry": "dd_curryrice", "omurice": "dd_omurice", "peperoncino": "dd_peperoncino", "chahan": "dd_chahan", "meuniere": "dd_salmongrill", "hamburg": "dd_hamburg", "karaage": "dd_karaage", "teriyaki": "dd_teriyaki", "vegsoup": "dd_minestrone", "tomatosalad": "dd_caprese", "cabbagesalad": "dd_coleslaw", "pizza": "dd_pizzatoast", "pudding": "dd_pudding", "gapao": "dd_gapao", "garlicshrimp": "dd_ajillo", "ajifry": "dd_ajifry", "greensalad": "dd_caesar", "tomatopasta": "dd_napolitan", "ebichili": "dd_ebifry", "potatosaute": "dd_potatosalad", "thaicurry": "dd_curryrice", "d_drip": "dd_coffee", "d_blacktea": "dd_tea", "d_gintonic": "dd_gintonic", "d_mojito": "dd_mojito", "d_berrysmoothie": "dd_berrysmoothie", "d_bananajuice": "dd_mangosmoothie", "d_orange": "dd_lemonade", "d_latte": "dd_cocoa", "d_greentea": "dd_matchalatte"});

