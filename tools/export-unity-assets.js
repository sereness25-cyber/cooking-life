// ブラウザ版（src/*_assets.js, sprites_data.js）の画像を Unity 用の PNG に書き出す
// 使い方: node tools/export-unity-assets.js   → unity/Assets/Resources/CookingLife/img/<組>/<名前>.png
// webp → png の変換は python3 (Pillow) でする
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.dirname(__dirname), SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'unity/Assets/Resources/CookingLife/img');
const groups = { TITLE_IMG: 'title', HUB_IMG: 'hub', HUB2_IMG: 'hub2', CAFE_IMG: 'cafe', CF2_IMG: 'cafe2', KIT_IMG: 'kitchen', PROD_IMG: 'prod', RN2_IMG: 'ranch2', FC_IMG: 'factory', FA_IMG: 'facil' };
const ctx = {};
const files = ['title_assets', 'hub_assets', 'cafe_assets', 'kitchen_assets', 'sushi_assets', 'prod_assets', 'ranch2_assets', 'hub2_assets', 'cafefish_assets', 'factory_assets', 'facil_assets', 'sprites_data'];
let code = files.map(f => fs.readFileSync(path.join(SRC, f + '.js'), 'utf8')).join('\n').replace(/^const ([A-Z0-9_]+)\s*=/gm, 'ctx.$1=').replace(/^(Object\.assign\()([A-Z0-9_]+)/gm, '$1ctx.$2').replace(/^SPRITE_MAP\s*=/gm, 'ctx.SPRITE_MAP=');
new Function('ctx', code)(ctx);
const tmp = path.join(require('os').tmpdir(), 'cl-export'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
const jobs = [];
for (const [g, dir] of Object.entries(groups)) {
  for (const [k, uri] of Object.entries(ctx[g] || {})) {
    if (typeof uri !== 'string' || !uri.startsWith('data:image')) continue;
    const f = path.join(tmp, `${dir}__${k}.webp`); fs.writeFileSync(f, Buffer.from(uri.split(',')[1], 'base64'));
    jobs.push([f, path.join(OUT, dir, k + '.png')]);
  }
}
const atlas = path.join(tmp, 'atlas.webp'); fs.writeFileSync(atlas, Buffer.from(ctx.SPRITE_ATLAS.split(',')[1], 'base64'));
fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify({ jobs, atlas, map: ctx.SPRITE_MAP, spr: path.join(OUT, 'spr') }));
cp.execFileSync('python3', ['-I', path.join(__dirname, 'webp2png.py'), path.join(tmp, 'jobs.json')], { stdio: 'inherit' });
// あとから足した・差しかえたスプライト（src/sprites_extra.js）は、アトラスより優先して上書きする
{
  const s = fs.readFileSync(path.join(SRC, 'sprites_extra.js'), 'utf8'); const ex = {};
  for (const m of s.matchAll(/^\s*([a-z0-9_]+):\s*"(data:image\/[a-z]+;base64,[^"]+)"/gm)) ex[m[1]] = m[2];
  const j2 = [];
  for (const [k, uri] of Object.entries(ex)) { const f = path.join(tmp, `extra__${k}.webp`); fs.writeFileSync(f, Buffer.from(uri.split(',')[1], 'base64')); j2.push([f, path.join(OUT, 'spr', k + '.png')]); }
  if (j2.length) { fs.writeFileSync(path.join(tmp, 'jobs2.json'), JSON.stringify({ jobs: j2 })); cp.execFileSync('python3', ['-I', path.join(__dirname, 'webp2png.py'), path.join(tmp, 'jobs2.json')], { stdio: 'inherit' }); }
}
