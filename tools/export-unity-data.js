// ブラウザ版のデータ（食材・店・レシピ）を、Unity 用の JSON に書き出す
// 使い方: sh build.sh のあとに node tools/export-unity-data.js
//   → unity/Assets/Resources/CookingLife/data/game.json
// cooking-life.html を本物のブラウザ（Playwright）で開き、全部の追加が終わったあとのデータを取り出す
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.dirname(__dirname);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(ROOT, 'cooking-life.html'));
  await p.waitForFunction(() => typeof ING === 'object' && typeof RECIPES === 'object', null, { timeout: 30000, polling: 300 });
  await p.waitForTimeout(1500);
  const data = await p.evaluate(() => {
    const pick = (o, ks) => { const r = {}; for (const k of ks) if (o[k] !== undefined) r[k] = o[k]; return r; };
    const has = k => k && typeof SPRITE_MAP === 'object' && SPRITE_MAP[k] ? k : undefined;
    const ing = Object.values(ING).filter(I => !(S && S.custom && S.custom[I.id])).map(I => Object.assign(
      pick(I, ['id', 'name', 'cat', 'unit', 'kind', 'store', 'shelf', 'price', 'buyQty', 'unitW', 'tier', 'shops', 'col', 'liq', 'free', 'taste', 'form', 'tsp', 'spoonName', 'water', 'prof', 'license', 'dims', 'raw', 'milkFat', 'peel', 'look', 'slice', 'preCut', 'hard', 'skin', 'wholeFish', 'ckCol', 'green', 'brown', 'caramel', 'cookShift', 'aromaHeat', 'sol', 'fat', 'main', 'sashimi', 'abv', 'anat']),
      { origin: I.origin, seasonBest: I.seasonBest, seasons: typeof CROPS === 'object' && CROPS[I.id] ? CROPS[I.id].seasons : undefined, obtain: typeof obtainText === 'function' ? obtainText(I) : undefined, spr: has(ING_SPR[I.id]), alias: typeof I.alias === 'string' ? I.alias : undefined, part: I.part ? pick(I.part, ['fat', 'tender', 'coll', 'grain', 'crunchy', 'umami', 'byp', 'sp', 'toxic', 'lb']) : undefined }));
    const shops = Object.entries(SHOPS).map(([id, s]) => Object.assign({ id }, pick(s, ['name', 'desc', 'mul', 'q', 'fresh', 'need'])));
    const recipes = RECIPES.map(r => Object.assign(pick(r, ['id', 'name', 'genre', 'need', 'opt', 'spec', 'partLevel', 'steps']), { spr: has(typeof recipeSpr === 'function' ? recipeSpr(r.id) : null), art: has(typeof dishArtKey === 'function' ? dishArtKey(r.id) : null) }));
    const envs = Object.entries(ENVS).map(([id, e]) => Object.assign({ id }, pick(e, ['name', 'tag', 'desc', 'money', 'upkeep', 'rest', 'rentFee', 'pantry']), { tools: Object.keys(e.tools || {}).filter(k => e.tools[k] === true), knife: e.tools.knife, knives: e.tools.knives, sharp: e.tools.sharp, pan: e.tools.pan, pans: e.tools.pans }));
    const spr = { ing: ING_SPR, cut: CUT_SPR, chunk: CHUNK_ING };
    const knives = Object.entries(KNIVES).map(([id, k]) => Object.assign({ id }, pick(k, ['name', 'wear', 'peel', 'price', 'note'])));
    const skills = Object.entries(SKILLS).map(([id, k]) => ({ id, name: k.name, unlocks: k.unlocks || {} }));
    const prof = PROF; const pans = Object.entries(PANS).map(([id, k]) => Object.assign({ id }, pick(k, ['name', 'resp', 'cap', 'stick', 'hot', 'price', 'note', 'wok'])));
    const gear = Object.entries(GEAR).map(([id, g]) => Object.assign({ id }, pick(g, ['name', 'price', 'note']))); const equip = Object.entries(EQUIP).filter(([, e]) => e.price).map(([id, e]) => Object.assign({ id }, pick(e, ['name', 'price', 'note'])));
    const contests = CONTESTS.map(c => pick(c, ['id', 'name', 'fee', 'prize', 'w', 'desc', 'reqText', 'qual', 'need', 'drink'])); const judges = JUDGES.map(j => pick(j, ['name', 'bias', 'note']));
    const drinkSpr = {}; if (typeof DRINKS === 'object') for (const d of DRINKS) { const k = has(typeof recipeSpr === 'function' ? recipeSpr(d.id) : null); if (k) drinkSpr[d.id] = k; }
    const crops = Object.entries(CROPS).map(([id, c]) => Object.assign({ id }, pick(c, ['days', 'seasons', 'seed', 'yield', 'note']))); const forage = Object.entries(FORAGE).map(([id, f]) => ({ id, name: f.name, items: f.items }));
    const spots = Object.entries(SPOTS).map(([id, sp]) => Object.assign({ id }, pick(sp, ['name', 'fish', 'desc', 'need']))); const fishStat = Object.entries(FISHSTAT).map(([id, f]) => ({ id, pull: f.pull, size: f.size }));
    const anat = Object.values(ANAT).map(A => pick(A, ['id', 'name', 'sp', 'w', 'map', 'key', 'th', 'proc', 'license'])); const parts = Object.values(PARTS).map(P => pick(P, ['id', 'sp', 'lb', 'fat', 'tender', 'coll', 'umami', 'grain', 'crunchy', 'byp', 'toxic'])); const psp = Object.fromEntries(Object.entries(PSP).map(([k, v]) => [k, { base: v.base }]));
    const ranch = { feeds: FEEDS, rfNeed: RF_NEED, rsp: RSP, rfac: RFAC, stageN: STAGE_N, aqs: AQS, aqf: AQF, aqUp: AQ_UP, aqExtra: AQ_EXTRA, seaT: SEA_T, pondT: POND_T, art: AQ_ART };
    const recSpr = {}; for (const k in RECIPE) { const v = recipeSpr(k); if (v) recSpr[k] = v; }
    const factory = { cfg: FCFG, eq: FEQ, zones: FZONES, tpl: FTPL, pack: FPACK, mat: FMAT, seal: FSEAL, veh: FVEH, tempOk: TEMP_OK, cust0: FCUST0, ctype: FCTYPE, sup: FSUP, prio: PRIO, oemCo: OEM_CO, shelfBase: SHELF_BASE, forms: FORMS, lic: FLIC, recSpr };
    return { shoplv: typeof SHOPLV === 'object' ? SHOPLV : null, factory, ranch, anat, parts, psp, spots, fishStat, crops, forage, drinkSpr, contests, judges, gear, equip, prof, pans, ing, shops, recipes, envs, cap: CAP, tk: TK, spr, knives, skills, xpT: XP_T };
  });
  await b.close();
  if (errs.length) console.log('ページのエラー:', errs.slice(0, 3));
  const out = path.join(ROOT, 'unity/Assets/Resources/CookingLife/data');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'game.json'), JSON.stringify(data));
  const sprDir = path.join(ROOT, 'unity/Assets/Resources/CookingLife/img/spr');
  const miss = [...data.ing, ...data.recipes].filter(x => x.spr && !fs.existsSync(path.join(sprDir, x.spr + '.png')));
  console.log(`データを書き出しました：食材 ${data.ing.length}・店 ${data.shops.length}・レシピ ${data.recipes.length}（絵あり 食材 ${data.ing.filter(x => x.spr).length}）${miss.length ? ' 絵が見つからない: ' + miss.map(x => x.spr).join(',') : ''}`);
})();
