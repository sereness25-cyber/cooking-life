/* =========================================================
   COOKING LIFE — ピザの絵（ユーザーの絵）を料理に結びつける。絵は sprites_extra.js の ue_ピザ
   絵のないピザ（ミックス・ベーコンポテト・ツナコーン・はちみつチーズ）は「ピザ」の絵
   ========================================================= */
const PIZZA_KEYS = ['ub_pepperoni', 'ue_margherita', 'ue_pepperonipizza', 'ue_mushroompizza', 'ue_teriyakipizza', 'ue_seafoodpizza', 'ue_quattropizza', 'ue_tunacornpizza', 'ue_baconeggpizza', 'ue_jagamayopizza', 'ue_mentaipizza', 'ue_veggiepizza'];
for (const k of PIZZA_KEYS) if (!SPRITE_MAP[k]) SPRITE_MAP[k] = [0, 0, 1, 1];
const _sprCanvasPZ = sprCanvas;
sprCanvas = function (key) { if (PIZZA_KEYS.includes(key) && !SPR.extra[key]) return null; return _sprCanvasPZ.apply(this, arguments); };
for (const k of PIZZA_KEYS) if (k.startsWith('ue_')) RECIPE_SPR[k.slice(3)] = k;
ING_SPR.pepperoni = 'ub_pepperoni';
for (const id of ['mixpizza', 'baconpotatopizza', 'honeycheesepizza']) if (!RECIPE_SPR[id] || RECIPE_SPR[id] === RECIPE_SPR.margherita) RECIPE_SPR[id] = RECIPE_SPR.pizza;
{ const t0 = Date.now(); const iv = setInterval(() => { if (PIZZA_KEYS.every(k => SPR.extra[k]) || Date.now() - t0 > 15000) { clearInterval(iv); if (SPR.ready && typeof onSpritesReady === 'function') onSpritesReady(); } }, 200); }
