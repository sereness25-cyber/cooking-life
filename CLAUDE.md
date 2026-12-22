# COOKING LIFE（Claude 用メモ）

- ユーザーへの報告は**日本語**でわかりやすく。確かめてから報告する。
- ソースは `src/`。直したら `sh build.sh`（SYNTAX_OK が出ること）→ Playwright でスマホ縦（390x844）の画面を撮って確かめる。
- 公開：claude.ai の Artifact https://claude.ai/artifact/4NsbbBba8WeWdMLStjj7ey に `cooking-life.html` を出す（同じ URL を更新）。
- 上書きのしかた：`const _x = fn; fn = function(){...}` でつなぐ（後ろのファイルほど外側）。トップレベルの const 名の重複に注意。
- 状態は `S`、画面は `go(screen)`/`render()`、ポップアップは `openSheet(key, title, build, opt)`（`uikit.js`）。
- ユーザーの絵をそのまま使う。スマホ縦で使いやすく。数値は仮でよいが、決まっていない仕様は決めつけない。
- ユーザーのメールアドレスは外部サービスに送らない。
