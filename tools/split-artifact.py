# 作品ページ用：cooking-life.html が 32MiB をこえるので、絵のデータ（SPRITE_EXTRA）を別ファイルに分ける
# 使い方：python3 tools/split-artifact.py 出力フォルダ  → 出力フォルダ/index.html と sprite_extra.js
import sys, os
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
html = open('cooking-life.html', encoding='utf-8').read()
src = open('src/sprites_extra.js', encoding='utf-8').read().split('\n')
a = next(i for i, l in enumerate(src) if l.startswith('const SPRITE_EXTRA = {'))
b = next(i for i in range(a, len(src)) if src[i] == '};')
block = '\n'.join(src[a:b + 1])
assert html.count(block) == 1, 'SPRITE_EXTRA が見つかりません'
html = html.replace(block, '')
i = html.index('<script>')
# 1ファイル 32MiB までなので、絵の行を半分ずつ2つのファイルに分ける（2つめは Object.assign で足す）
lines = src[a + 1:b]; h = len(lines) // 2
p1 = 'const SPRITE_EXTRA = {\n' + '\n'.join(lines[:h]) + '\n};\n'
p2 = 'Object.assign(SPRITE_EXTRA, {\n' + '\n'.join(lines[h:]) + '\n});\n'
html = html[:i] + '<script src="sprite_extra.js"></script>\n<script src="sprite_extra2.js"></script>\n' + html[i:]
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(out, 'sprite_extra.js'), 'w', encoding='utf-8').write(p1)
open(os.path.join(out, 'sprite_extra2.js'), 'w', encoding='utf-8').write(p2)
for f in ('index.html', 'sprite_extra.js', 'sprite_extra2.js'): print(f, round(os.path.getsize(os.path.join(out, f)) / 1048576, 2), 'MiB')
