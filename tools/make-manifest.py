"""Unity の自動更新のための目録（unity/update-manifest.json）を作る。
unity/Assets/CookingLife/ と unity/Assets/Resources/CookingLife/ のファイルごとに sha1 を書く。
使い方: python3 tools/make-manifest.py "ひとこと説明"   （push する前に毎回）
"""
import hashlib, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
U = os.path.join(ROOT, "unity")
files = {}
for base in ["Assets/CookingLife", "Assets/Resources/CookingLife"]:
    for d, _, fs in os.walk(os.path.join(U, base)):
        for f in sorted(fs):
            if f.endswith(".meta"):
                continue
            p = os.path.join(d, f)
            rel = os.path.relpath(p, U).replace(os.sep, "/")
            files[rel] = hashlib.sha1(open(p, "rb").read()).hexdigest()
ver = open(os.path.join(U, "Assets/Resources/CookingLife/version.txt")).read().strip()
note = sys.argv[1] if len(sys.argv) > 1 else ""
json.dump({"version": ver, "note": note, "files": dict(sorted(files.items()))}, open(os.path.join(U, "update-manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"目録を作りました：版 {ver}、ファイル {len(files)}個")
