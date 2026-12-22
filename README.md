# COOKING LIFE

本格料理シミュレーション＋経営ゲーム（ブラウザで動く1ファイルのゲーム）。

- 公開ページ：https://claude.ai/artifact/4NsbbBba8WeWdMLStjj7ey
- `src/` がソース。`sh build.sh` で `cooking-life.html`（そのままブラウザで開けるゲーム）を作る
- `cooking-life.html` は作った結果（公開しているものと同じ）

## 中身

| 場所 | 中身 |
| --- | --- |
| `src/shell.html` | 画面の土台と CSS |
| `src/*.js` | プログラム（`build.sh` に書いた順番でつなげる） |
| `src/*_assets.js`, `src/sprites_data.js` | 画像（webp を base64 で埋めこんだもの） |

主なファイル：料理の物理・評価 `sim.js`、描画 `draw.js` `spriteuse.js`、キッチン操作 `ui.js`、各画面 `screens.js`、
部位・解体 `parts.js`、牧場・養殖 `ranch.js`、食品工場 `factory*.js`、市場 `market.js`、会社経営 `corp.js`、人事 `hr.js`、
UIの共通部品（ポップアップ・タブ）`uikit.js`、デバッグ `debug.js`。
