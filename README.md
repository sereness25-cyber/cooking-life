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

## Unity 版（`unity/`、作りかけ）

ブラウザ版を Unity（Unity 6）に移している途中です。スマホ縦画面。

### はじめの1回だけ
1. GitHub Desktop でこのリポジトリを手元に持ってくる（Clone）
2. Unity Hub →「Add」→「Add project from disk」→ 持ってきたフォルダの中の **`unity`** フォルダを選ぶ
3. 開いたら ▶ を押すと遊べる

そのあとは、Unity を開くたび（と、Unity にもどってきたとき）に新しい版がないか自動で調べて、「更新する」を押すだけで最新になります。
メニュー「CookingLife → 最新に 更新する」でも調べられます。

### Unity 版でできているところ
- 0.1.0：タイトル（スタート環境 A〜D をえらぶ・続きから）、行き先画面（ブラウザ版と同じ絵）、セーブ、一日を終える。ほかの画面は「準備中」
- 0.2.0：ゲームのデータ（食材310・店10・レシピ226）をブラウザ版から読みこみ。**食材ショップ**（10店・全店くらべる・検索・並べかえ・カート・購入）、**冷蔵庫・在庫**（冷蔵/冷凍/常温・容量・鮮度・場所の移動・廃棄）。一日を終えると鮮度が下がる。最初の食材もブラウザ版と同じ
