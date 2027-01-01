# スマホ版（GitHub Pages の docs/）用：絵のデータ（SPRITE_EXTRA）を docs/spr/ の画像ファイルに分けて、
# docs/index.html を軽くする（1ファイルのままだと、スマホのブラウザで開けなくなるため）
# 使い方：python3 tools/split-docs.py   （build.sh から呼ぶ）
import os, re, base64, hashlib
html = open('docs/index.html', encoding='utf-8').read()
src = open('src/sprites_extra.js', encoding='utf-8').read().split('\n')
a = next(i for i, l in enumerate(src) if l.startswith('const SPRITE_EXTRA = {'))
b = next(i for i in range(a, len(src)) if src[i] == '};')
block = '\n'.join(src[a:b + 1])
assert html.count(block) == 1, 'SPRITE_EXTRA が見つかりません'
os.makedirs('docs/spr', exist_ok=True)
keep = set()
def rep(m):
    k, ext, data = m.group(1), m.group(2), m.group(3)
    raw = base64.b64decode(data); h = hashlib.md5(raw).hexdigest()[:8]
    fn = f'{k}.{ext}'; keep.add(fn); path = 'docs/spr/' + fn
    if not os.path.exists(path) or open(path, 'rb').read() != raw: open(path, 'wb').write(raw)
    return f'  {k}: "spr/{fn}?{h}",'
nb = re.sub(r'^  (\w+): "data:image/(\w+);base64,([^"]*)",', rep, block, flags=re.M)
for f in os.listdir('docs/spr'):
    if f not in keep: os.remove('docs/spr/' + f)
open('docs/index.html', 'w', encoding='utf-8').write(html.replace(block, nb))
print('スマホ版：絵', len(keep), '枚を分けました', round(os.path.getsize('docs/index.html') / 1048576, 1), 'MiB')
