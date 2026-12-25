# export-unity-assets.js から呼ばれる：webp を png にする・スプライト集から1枚ずつ切り出す
import json, os, sys
from PIL import Image
J = json.load(open(sys.argv[1]))
n = 0
for src, dst in J["jobs"]:
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    Image.open(src).save(dst, optimize=True); n += 1
if "atlas" in J:
    A = Image.open(J["atlas"]).convert("RGBA")
    os.makedirs(J["spr"], exist_ok=True)
    for k, r in J["map"].items():
        x, y, w, h = [int(v) for v in r[:4]]
        A.crop((x, y, x + w, y + h)).save(os.path.join(J["spr"], k + ".png"), optimize=True); n += 1
print(f"画像を書き出しました：{n}枚")
