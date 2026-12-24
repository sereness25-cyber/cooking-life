"""スプライトの下ごしらえ（ブラウザ版の sprBox / sprStraight と同じことを前もってする）
- 透明でない部分の四角（bbox）を data/sprmeta.json に書く
- 斜めに細長い絵（ねぎ・にんじんなど）は、まっすぐ横向きにした絵を img/spr_st/ に書き出す
使い方: python3 tools/sprite-meta.py
"""
import json, math, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "unity/Assets/Resources/CookingLife")
SPR = os.path.join(RES, "img/spr"); ST = os.path.join(RES, "img/spr_st")
SIL = os.path.join(RES, "img/spr_sil"); STSIL = os.path.join(RES, "img/spr_st_sil")
os.makedirs(SIL, exist_ok=True); os.makedirs(STSIL, exist_ok=True)
def sil(im, path):
    # 色をつけるための「形だけ」の白い絵（ブラウザ版の source-atop の色づけを Unity でするため）
    w = Image.new("RGBA", im.size, (255, 255, 255, 0)); w.putalpha(im.getchannel("A")); w.save(path, optimize=True)
os.makedirs(ST, exist_ok=True)
meta = {"box": {}, "st": {}}
def bbox(im, th):
    a = im.getchannel("A").point(lambda v: 255 if v > th else 0)
    return a.getbbox()
for f in sorted(os.listdir(SPR)):
    if not f.endswith(".png"): continue
    k = f[:-4]; im = Image.open(os.path.join(SPR, f)).convert("RGBA"); W, H = im.size
    b = bbox(im, 24) or (0, 0, W, H)
    meta["box"][k] = [b[0], b[1], b[2] - b[0], b[3] - b[1], W, H]
    sil(im, os.path.join(SIL, f))
    # 細長さ（主成分）
    px = im.load(); n = mx = my = xx = yy = xy = 0
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            if px[x, y][3] > 60: n += 1; mx += x; my += y; xx += x * x; yy += y * y; xy += x * y
    if n < 20: continue
    mx /= n; my /= n; a = xx / n - mx * mx; bb = yy / n - my * my; cc = xy / n - mx * my
    ang = .5 * math.atan2(2 * cc, a - bb)
    r = math.sqrt(((a - bb) / 2) ** 2 + cc * cc); l1 = (a + bb) / 2 + r; l2 = (a + bb) / 2 - r
    if l1 / max(1, l2) < 3: continue
    D = math.ceil(math.hypot(W, H)); cv = Image.new("RGBA", (D, D), (0, 0, 0, 0))
    cv.paste(im, (round(D / 2 - mx), round(D / 2 - my)), im)
    rot = cv.rotate(math.degrees(ang), resample=Image.BICUBIC)
    b2 = bbox(rot, 24)
    if not b2: continue
    out = rot.crop(b2); out.save(os.path.join(ST, k + ".png"), optimize=True); sil(out, os.path.join(STSIL, k + ".png"))
    meta["st"][k] = [out.width, out.height]
os.makedirs(os.path.join(RES, "data"), exist_ok=True)
json.dump(meta, open(os.path.join(RES, "data/sprmeta.json"), "w"), separators=(",", ":"))
print(f"スプライト {len(meta['box'])} 枚の四角、まっすぐにした絵 {len(meta['st'])} 枚")
