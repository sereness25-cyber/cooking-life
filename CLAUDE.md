# COOKING LIFE（Claude 用メモ）

- ユーザーへの報告は**日本語**でわかりやすく。確かめてから報告する。
- ソースは `src/`。直したら `sh build.sh`（SYNTAX_OK が出ること）→ Playwright でスマホ縦（390x844）の画面を撮って確かめる。
- アプリ版：`sh build.sh` が `docs/index.html` にも同じものを置く（GitHub Pages：https://sereness25-cyber.github.io/cooking-life/docs/ 、ルートの index.html はそこへ移るだけ。`docs/manifest.webmanifest`・`docs/sw.js`・アイコンでホーム画面に追加できる）。
- 公開：claude.ai の Artifact https://claude.ai/artifact/4NsbbBba8WeWdMLStjj7ey に `cooking-life.html` を出す（同じ URL を更新）。
- 上書きのしかた：`const _x = fn; fn = function(){...}` でつなぐ（後ろのファイルほど外側）。トップレベルの const 名の重複に注意。
- 状態は `S`、画面は `go(screen)`/`render()`、ポップアップは `openSheet(key, title, build, opt)`（`uikit.js`）。
- ゲームの中の文は、遊ぶ人に話しかける言い方で書く（です・ます／〜しよう）。体言止めのメモ、「（仮）」「数値は仮」、NPC・判定・適用・隔離のような開発や専門の言葉は画面に出さない（コメントには書いてよい）。
- ユーザーの絵をそのまま使う。スマホ縦で使いやすく。数値は仮でよいが、決まっていない仕様は決めつけない。
- ユーザーのメールアドレスは外部サービスに送らない。

## Unity 版（`unity/`）
- Unity 6（6000.0.58f2）。IMGUI だけで描く（シーン・プレハブなし。▶ で `App.Boot` が自動起動）。**縦画面**、座標は横 540×縦 960 以上（`Ui.cs`）。
- C# は `unity/Assets/CookingLife/`、画像・フォント・版は `unity/Assets/Resources/CookingLife/`。この2か所だけが自動更新の対象。
- あとから足した・差しかえたスプライト（ユーザーの絵）は `src/sprites_extra.js` の SPRITE_EXTRA に入れる（アトラスより優先。export-unity-assets.js が `img/spr/` にも書き出す）。
- 画像はブラウザ版から書き出す：`node tools/export-unity-assets.js`（`img/<組>/<名前>.png`、スプライトは `img/spr/`）。読むときは `Img.Get("hub2","p_kitchen")`／`Img.Spr("名前")`。
- データ（食材・店・レシピ・スタート環境）は `sh build.sh` のあと `node tools/export-unity-data.js` で `Resources/CookingLife/data/game.json` に書き出す（ブラウザ版を Playwright で開いて取り出すので、上書きされた後の値になる）。Unity 側は `Db.cs` が読む。
- スプライトの四角（sprBox）とまっすぐにした絵（sprStraight）は `python3 tools/sprite-meta.py` で前もって作る（`data/sprmeta.json`・`img/spr_st/`）。まな板の食材の描き方は `KitchenGUI.DrawSpr`（ブラウザ版 drawSpriteTinted と同じ大きさの決め方）。
- 火を通す計算（heatPiece / panStep / 裏返す・あおる・炒める・調味料）は `Cook.cs`、フライパンの画面は `PanGUI.cs`、ボウル（bowlMix・成形）は `Cook.cs` と `BowlGUI.cs`、ボウルでできるもの・今の様子（bowlguide.js）は `BowlGuideGUI.cs`、ほかの機材の「○○でできること」・今の様子（stationguide.js）は `StationGuideGUI.cs`（一覧の文言はブラウザ版と同じにする）、鍋（potStep・exchange・riceStep・せいろ）は `Cook.cs` と `PotGUI.cs`、盛り付け（plateStep・ladle・ソース）は `Cook.cs` と `PlateGUI.cs`、評価（evaluateDish・texScore・features・matchRecipe とレシピの chk）は `Eval.cs`、完成画面は `FinishGUI.cs`、オーブン・発酵・チョコ（bake.js）は `Cook.cs` の OvenStep／ProofStep／ChocoTrack と `OvenGUI.cs`、点心・手打ち麺は `Dumpling.cs`（DumpCook）と `DumpGUI.cs`、寿司台（sushi.js）は `Sushi.cs`（SushiCook）と `SushiGUI.cs`、調理器具・設備と厨房設備の購入は `ToolsGUI.cs`、中華鍋は `Cook.WokToss`、レストラン営業（restTick・spawnCustomer・serveTo）は `Rest.cs` と `RestGUI.cs`、スタッフ・人事・自動営業・一日の締め（hr.js など）は `Staff.cs`（StaffSys）と `StaffGUI.cs`、カフェ・バー（drink.js）は `Cafe.cs` と `CafeGUI.cs`、能力ポイントの振り分け（chefpts.js）は `ChefPts.cs` と `ChefPtsGUI.cs`、まかない・空腹度（makanai.js）は `Makanai.cs` と `MakanaiGUI.cs`、タイトル画面のミニゲーム C-1グランプリ（c1gp.js）は `C1.cs` と `C1GUI.cs`、隠し味・特別な食材のボーナス（c1gp.js の c1Bonus、ふだんの料理にも入る）は `IngBonus.cs`、料理コンテスト・料理人ステータス・食材図鑑（screens.js の renderContest・contestJudge・renderStatus、outdoor.js の renderDex2）は `Contest.cs` と `ContestGUI.cs`、農場・食材採集（outdoor.js の farm・forage、mockui.js の renderForage）は `Farm.cs` と `FarmGUI.cs`、釣り場（outdoor.js の fishPress・fishTick、cafefish.js の renderFishing）は `Fish.cs` と `FishGUI.cs`、部位研究・解体・熟成・目利き（parts.js）は `Parts.cs` と `ResearchGUI.cs`、牧場・養殖場（ranch.js・produi.js・ranchui2.js）は `Ranch.cs` と `RanchGUI.cs`、食品工場（factory*.js）は `Factory.cs` と `FactoryGUI.cs`、市場（market.js）は `Market.cs`、会社経営・帳簿・融資（corp.js）は `Corp.cs`、その画面（bizui.js）は `BizGUI.cs`、ログインボーナス（loginbonus.js）は `LoginBonus.cs` と `LoginBonusGUI.cs`、ホームの設定・今日のメモは `HubExtraGUI.cs`、はじめての案内（tutorial.js）は `TutorialGUI.cs`（押すところを光らせるのは、画面を描くところで `TutMark("名前", 四角)`、ブラウザ版は手順の hi() にセレクタ）、次の目標（start.js）は `Goal.cs` と `GoalGUI.cs`、今日の依頼（quest.js）は `Quest.cs` と `QuestGUI.cs`（達成のきっかけは `Quest.Ev`）、実績・称号（achieve.js）は `Ach.cs` と `AchGUI.cs`、季節のイベント（events.js）は `SeasonEvent.cs` と `SeasonEventGUI.cs`、セーブスロット（slots.js）は `State.Slot`・`State.Key` と `SlotGUI.cs`（セーブの場所は必ず `State.Key`／ブラウザ版は `slotKey()`）、セーブの引っ越し（slots.js の move*）は `SaveMove.cs` と `SaveMoveGUI.cs`（文字は ブラウザ版 "CLB1."・Unity 版 "CLU1." ＋ base64）、効果音（audioInit・sfx・audioTick）は `Sfx.cs`（計算のファイルからは `Snd.P("chop")` で鳴らす）、厨房レイアウト（layoutState・layoutScore）は `Layout.cs` と `ToolsGUI.cs`、ひき肉・すり身（grindSelected）は `Parts.Grind`、レシピガイドは `GuideGUI.cs`、レシピ図鑑は `RecipeGUI.cs`（保存データは `MyRecipe.cs`、工程は `State.LogStep`）。ブラウザ版のレシピに chk を足したら `Eval.cs` の Chk にも足す。焼き色は `img/spr_sil`・`img/spr_st_sil`（形だけの白い絵、sprite-meta.py が作る）に色をつけて重ねる。
- キッチンのピースと切る計算は `Kitchen.cs`（ブラウザ版 sim.js / ui.js の boardCut / spriteuse.js の pieceSprite）。切る（easycut.js：自由には切らず、なぞった向きと回数で切り方が決まる）は `Kitchen.EzStep`、自動で切る（autoCut）は `Kitchen.AutoCut`。食材を選んでから切り方を押して切る（selcut.js）は `Kitchen.EzCutSelected` と `KitchenGUI` の切り方の列。キッチンのボタンの並べかえ（kbar.js）は、できあがったボタンを最後に分けなおす（ボタンを足すときは data-a で「指で」「操作」「片づけ」「移す」「する」に入る）。
- Unity 版の画面を見るときは `tools/unity-view`（Unity 本体なしで画面を PNG にする。使い方は tools/unity-view/README.md）。
- 計算をブラウザ版から移したら `node tools/logic-check/browser.js` → `dotnet run --project tools/logic-check` で同じ答えになるか確かめる（JS の Math.round は C# では `MidpointRounding.AwayFromZero`）。
- 画面は `App` の partial（`ShopGUI.cs` `InvGUI.cs` …）。共通部品：`TopBar` `Tab` `Field` `Sheet`（下から出るポップアップ）`Ask`（確認）`Toast` `Scroll(view, draw)` `IngIcon`。
- Unity の文字に絵文字は使わない。MonoBehaviour のフィールド初期化で PlayerPrefs を使わない。Windows だけの API は使わない。
- **push する前に毎回**：
  1. `unity/Assets/Resources/CookingLife/version.txt` の版を上げる
  2. README の「Unity 版でできているところ」を直す
  3. `python3 tools/make-manifest.py "日本語のひとこと説明"`
  4. `dotnet build tools/unity-check`（なければ `apt-get install -y dotnet-sdk-8.0`）でエラーがないこと。`tools/logic-check` も OK になること
  5. `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit` → `git push origin main`
  6. 報告：「バージョン○○で、Unity を開くと自動で更新されます」
- 自動更新：`Editor/Updater.cs` が `raw.githubusercontent.com/sereness25-cyber/cooking-life/main/unity/update-manifest.json` を見て、sha1 がちがうファイルだけ取ってくる。リポジトリが非公開のときは、メニュー「CookingLife → GitHub の鍵を設定」で鍵（読み取り専用トークン）が必要。
