// C-1グランプリの画面（ブラウザ版 c1gp.js）：タイトルのボタン・キッチンの帯・はじめ／審査／結果発表の画面
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        int c1LastK = -1;

        static string C1Clock(float s) { int t = Mathf.CeilToInt(s); return $"{t / 60}:{t % 60:00}"; }

        /// <summary>タイトル画面のボタン。高さを返す</summary>
        float C1TitleButton(float x, float y, float w)
        {
            var r = new Rect(x + 20, y, w - 40, 76);
            Ui.Box(r, Ui.Hex("#2a150a"), Ui.Accent, 2);
            Ui.Text(new Rect(r.x, r.y + 8, r.width, 32), "C-1グランプリ", 24, Ui.Gold2, TextAnchor.MiddleCenter, false);
            int b = C1.Best;
            Ui.Text(new Rect(r.x + 8, r.y + 42, r.width - 16, 24), "お題の料理3品で、審査員5人の点数をきそう" + (b >= 0 ? $"（自己ベスト {b}点）" : ""), 12, Ui.Ink, TextAnchor.MiddleCenter, false);
            if (Ui.Hit(r)) { C1.Start(); c1LastK = -1; }
            return r.height + 14;
        }

        /// <summary>キッチンの上の帯：何品目・お題・残り時間・審査へ。高さを返す</summary>
        float C1Banner(float x, float y, float w)
        {
            if (!C1.On || C1.panel != null || C1.i >= C1.list.Count) return 0;
            var r = new Rect(x, y, w, 42); Ui.Box(r, Ui.Hex("#2b2416"), Ui.Hex("#6f5222"), 1.2f);
            Ui.Text(new Rect(x + 8, y, 70, 42), $"{C1.i + 1}品目／{C1.list.Count}", 12, Ui.Ink, TextAnchor.MiddleLeft, false);
            var nm = "お題「" + Db.RecipeOf[C1.list[C1.i]].name + "」";
            Ui.Text(new Rect(x + 80, y, w - 80 - 160, 42), nm, FitFont(nm, w - 240, 15), Ui.Gold2, TextAnchor.MiddleLeft, false);
            float left = C1.Left;
            Ui.Text(new Rect(x + w - 158, y, 64, 42), C1Clock(left), 20, left < 30 ? Ui.Hex("#ff6a4a") : Ui.Hex("#ffe2a3"), TextAnchor.MiddleRight, false);
            if (Ui.Button(new Rect(x + w - 86, y + 5, 80, 32), "審査へ", 14, true)) FinishDish();
            return 46;
        }

        /// <summary>毎フレーム：時間切れなら審査へ</summary>
        void C1Tick()
        {
            if (!C1.Tick()) return;
            askText = null; sheetDraw = null; Toast("時間です！ 今のお皿の料理で審査します"); C1.Submit(); c1LastK = -1;
        }

        /// <summary>C-1グランプリの「完成！」：審査を受けるかを聞く</summary>
        bool C1Finish()
        {
            if (!C1.On) return false;
            var L = State.S.plate;
            if (L.pieces.Count == 0 && !(L.pool.w > 1)) { Toast("お皿に料理をのせてから審査を受けよう"); return true; }
            Ask("この料理で審査を受けますか？", "審査を受ける", () => { C1.Submit(); c1LastK = -1; });
            return true;
        }

        /// <summary>はじめ・審査・結果発表の画面（外をさわっても閉じない）</summary>
        void C1Overlay()
        {
            if (!C1.On || C1.panel == null) return;
            Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), new Color(0, 0, 0, .7f));
            float w = Mathf.Min(520, Ui.W - 24), x = (Ui.W - w) / 2, y = 30;
            var box = new Rect(x - 4, y - 8, w + 8, Ui.H - 44);
            Ui.Box(box, Ui.Bg2, Ui.Gold, 2);
            x += 12; w -= 24; y += 10;
            void Line(string t, int size, Color c, float gap = 6) { float h = Ui.TextH(t, w, size) + 2; Ui.Text(new Rect(x, y, w, h), t, size, c); y += h + gap; }
            void Row(string a, string b, string c, bool hi = false)
            {
                var r = new Rect(x, y, w, 34); Ui.Box(r, hi ? new Color(.91f, .71f, .3f, .25f) : new Color(1, 1, 1, .05f), hi ? Ui.Accent : new Color(0, 0, 0, 0), 1);
                Ui.Text(new Rect(x + 8, y, 90, 34), a, 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + 96, y, w - 190, 34), b, FitFont(b, w - 190, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + w - 96, y, 88, 34), c, 12, Ui.Muted, TextAnchor.MiddleRight, false);
                y += 38;
            }
            float bh = 48, by = box.yMax - bh - 14;
            if (C1.panel == "intro")
            {
                Line("タイトル画面のミニゲーム", 12, Ui.Muted, 2); Line("C-1グランプリ", 24, Ui.Gold2);
                Line("お題の料理を3品、1品ずつ作ろう。審査員5人が、1品につき100点ずつ点をつけます。3品の合計点（1500点満点）で順位が決まります。", 14, Ui.Ink);
                for (int k = 0; k < C1.list.Count; k++) { var r = Db.RecipeOf[C1.list[k]]; Row($"{k + 1}品目", r.name, r.genre); }
                y += 4;
                foreach (var t in new[] { $"1品の制限時間は{C1.Sec / 60}分です。時間になると、お皿にある料理で審査します。", "お題の食材と調味料は用意してあります。洗ったり皮をむいたりしなくて大丈夫です。", "作り方は、キッチンの上の「材料・手順」で見られます。できたら「完成！」か「審査へ」を押そう。", "セーブデータとは別に遊べます。お金や在庫は変わりません。" }) Line("・" + t, 13, Ui.Ink, 3);
                y += 6;
                foreach (var j in C1.Judges)
                {
                    Ui.Box(new Rect(x, y, w, 34), new Color(1, 1, 1, .05f), new Color(0, 0, 0, 0), 1);
                    Ui.Text(new Rect(x + 8, y, w * .55f, 34), j.name, FitFont(j.name, w * .55f, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w * .55f, y, w * .45f - 8, 34), j.note, FitFont(j.note, w * .45f - 8, 12), Ui.Muted, TextAnchor.MiddleRight, false);
                    y += 38;
                }
                if (Ui.Button(new Rect(x, by, (w - 10) * .4f, bh), "やめる", 16)) { C1.Quit(); Go("title"); return; }
                if (Ui.Button(new Rect(x + (w - 10) * .4f + 10, by, (w - 10) * .6f, bh), "1品目をはじめる", 16, true)) { C1.Begin(); station = "board"; sel.Clear(); Go("kitchen"); Toast($"1品目「{Db.RecipeOf[C1.list[0]].name}」スタート！"); }
            }
            else if (C1.panel == "reveal")
            {
                var R = C1.res[C1.i]; var rc = Db.RecipeOf[R.rid];
                Line($"C-1グランプリ　{C1.i + 1}品目の審査", 12, Ui.Muted, 2); Line($"お題「{rc.name}」", 22, Ui.Gold2);
                var art = rc.art != null ? Img.Spr(rc.art) : null;
                if (art != null && R.name != "") { Ui.Fit(new Rect(x + w / 2 - 80, y, 160, 110), art); y += 116; }
                if (R.name != "") Line("出した料理：" + R.name, 14, Ui.Ink, 2);
                if (!string.IsNullOrEmpty(R.why)) Line(R.why, 13, Ui.Hex("#ff9a6a"), 4);
                int shown = Mathf.Clamp(Mathf.FloorToInt((Time.realtimeSinceStartup - C1.revealT - .7f) / .65f) + 1, 0, C1.Judges.Length);
                if (shown != c1LastK) { if (shown > 0 && shown > c1LastK) Snd.P("ding"); c1LastK = shown; }
                int acc = 0;
                for (int k = 0; k < C1.Judges.Length; k++)
                {
                    var j = C1.Judges[k]; var r = new Rect(x, y, w, 44); Ui.Box(r, new Color(1, 1, 1, .05f), new Color(0, 0, 0, 0), 1);
                    Ui.Text(new Rect(x + 8, y + 2, w - 80, 22), j.name, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 8, y + 22, w - 80, 20), j.note, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    bool on = k < shown; if (on) acc += R.s[k];
                    Ui.Text(new Rect(x + w - 70, y, 62, 44), on ? R.s[k].ToString() : "?", 24, on ? Ui.Gold2 : Ui.Muted, TextAnchor.MiddleRight, false);
                    y += 48;
                }
                bool all = shown >= C1.Judges.Length;
                Line("この料理の点数　" + (all ? acc.ToString() : "…") + " / 500", 18, Ui.Gold2);
                if (all && Ui.Button(new Rect(x + w * .4f, by, w * .6f, bh), C1.i < C1.list.Count - 1 ? "次の料理へ" : "結果発表へ", 16, true))
                {
                    C1.Next(); c1LastK = -1;
                    if (C1.panel == null) { station = "board"; sel.Clear(); Go("kitchen"); Toast($"{C1.i + 1}品目「{Db.RecipeOf[C1.list[C1.i]].name}」スタート！"); }
                }
            }
            else if (C1.panel == "final")
            {
                int tot = C1.res.Sum(r => r.tot); int rank = C1.rank.FindIndex(q => q.me) + 1;
                Line("C-1グランプリ　結果発表", 12, Ui.Muted, 2); Line($"{rank}位" + (rank == 1 ? "　優勝おめでとう！" : ""), 26, Ui.Gold2);
                Line($"合計　{tot} / 1500" + (C1.isBest ? "　自己ベスト！" : $"　（自己ベスト {C1.bestT}点）"), 17, C1.isBest ? Ui.Hex("#ff9a6a") : Ui.Ink);
                for (int k = 0; k < C1.res.Count; k++) Row($"{k + 1}品目", Db.RecipeOf[C1.res[k].rid].name, C1.res[k].tot + "点");
                y += 6;
                for (int k = 0; k < C1.rank.Count; k++) { var q = C1.rank[k]; Row($"{k + 1}位", q.n, q.t + "点", q.me); if (y > by - 40) break; }
                if (Ui.Button(new Rect(x, by, (w - 10) / 2, bh), "タイトルに戻る", 15)) { C1.Quit(); Go("title"); return; }
                if (Ui.Button(new Rect(x + (w - 10) / 2 + 10, by, (w - 10) / 2, bh), "もう一度挑戦する", 15, true)) { C1.Quit(); Go("title"); C1.Start(); c1LastK = -1; }
            }
        }
    }
}
