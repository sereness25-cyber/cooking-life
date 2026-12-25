// はじめての人向けの案内（ブラウザ版 tutorial.js）。目玉焼きで1日の流れ。新しく始めたときだけ出る。ごほうびは仮
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        const int TutReward = 5000;
        class TutStep { public string t, h; public Func<State, bool> ok; public bool rest; }
        TutStep[] tutAll;
        TutStep[] TutSteps(State S)
        {
            tutAll = tutAll ?? new[]
            {
                new TutStep { t = "キッチンへ行く", h = "ホームの「キッチン」を開こう", ok = s => screen == "kitchen" },
                new TutStep { t = "冷蔵庫から卵を出す", h = "「食材を出す」から卵を選んで、まな板に出そう", ok = s => s.board.Count + s.pan.pieces.Count > 0 },
                new TutStep { t = "フライパンで卵を焼く", h = "卵を選んで「→フライパン」。上の「フライパン」で火をつけよう", ok = s => s.pan.pieces.Count > 0 && s.pan.heat > 0 },
                new TutStep { t = "皿に盛る", h = "焼けたら「皿に盛る」で盛り付けよう", ok = s => s.plate.pieces.Count > 0 || s.plate.pool.w > 0 },
                new TutStep { t = "完成！で評価を見る", h = "上の「盛り付け」で「完成！」を押そう", ok = s => s.dishes > s.tut.d0 },
                new TutStep { t = "食材ショップで買う", h = "ホームに戻って「食材ショップ」で何か買おう", ok = s => s.tut.bought },
                new TutStep { t = "次の日へ", h = "ホームの「一日を終える」で次の日へ進もう", ok = s => s.day > s.tut.day0 },
                new TutStep { t = "レストランを開店する", h = "「レストラン」でメニューに登録して、開店しよう", ok = s => s.rest.open, rest = true },
            };
            return tutAll.Where(x => !x.rest || S.restOwned).ToArray();
        }
        void TutStart() { var S = State.S; if (S == null) return; S.tut = new TutState { on = true, step = 0, d0 = S.dishes, day0 = S.day }; State.Save(); }
        float tutAcc;
        /// <summary>0.4秒ごとに、今の手順ができたか見る</summary>
        void TutTick()
        {
            var S = State.S; if (S?.tut == null || !S.tut.on || screen == "title") return;
            tutAcc += Time.unscaledDeltaTime; if (tutAcc < .4f) return; tutAcc = 0;
            var T = S.tut; var L = TutSteps(S); bool moved = false;
            while (T.step < L.Length && L[T.step].ok(S)) { T.step++; moved = true; }
            if (T.step >= L.Length) { T.on = false; T.done = true; S.money += TutReward; Toast($"案内はここまで！ ごほうび {State.Yen(TutReward)}。あとは自由に遊ぼう"); State.Save(); }
            else if (moved) { Toast($"できた！ 次は「{L[T.step].t}」"); State.Save(); }
        }
        /// <summary>画面の下（キッチンではまな板の上）に「次にやること」を出す</summary>
        void TutBarGUI()
        {
            var S = State.S; if (S?.tut == null || !S.tut.on || screen == "title") return;
            var L = TutSteps(S); var st = L[Math.Min(S.tut.step, L.Length - 1)];
            float w = Mathf.Min(520, Ui.W - 20), h = 74, x = (Ui.W - w) / 2, y = screen == "kitchen" ? 160 : Ui.H - h - 12;
            var r = new Rect(x, y, w, h);
            Ui.Grad(r, Ui.Hex("#3a2716"), Ui.Hex("#22160e")); Ui.Box(r, new Color(0, 0, 0, 0), Ui.Hex("#c9a15a"), 1.5f);
            Ui.Text(new Rect(x + 12, y + 6, w - 110, 16), $"はじめての案内 {S.tut.step + 1}/{L.Length}", 11, Ui.Hex("#c9a15a"), TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 22, w - 110, 22), st.t, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 44, w - 110, 24), st.h, 11, Ui.Muted, TextAnchor.MiddleLeft, true);
            if (Ui.Button(new Rect(x + w - 92, y + 18, 82, 38), "とばす", 13))
                Ask("案内をやめますか？（設定からもう一度始められます）", "やめる", () => { S.tut.on = false; State.Save(); });
        }
    }
}
