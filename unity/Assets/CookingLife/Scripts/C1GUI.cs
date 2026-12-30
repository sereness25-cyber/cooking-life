// C-1グランプリの画面（ブラウザ版 c1gp.js）：タイトルのボタン・キッチンの帯・はじめ／審査／結果発表の画面
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        int c1LastK = -1;
        Vector2 c1Scroll; float c1ContentH; bool c1Drag; Vector2 c1DragP; float c1Moved;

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
            Ui.Text(new Rect(x + 80, y, w - 80 - 220, 42), nm, FitFont(nm, w - 300, 15), Ui.Gold2, TextAnchor.MiddleLeft, false);
            float left = C1.Left;
            Ui.Text(new Rect(x + w - 218, y, 60, 42), C1Clock(left), 20, left < 30 ? Ui.Hex("#ff6a4a") : Ui.Hex("#ffe2a3"), TextAnchor.MiddleRight, false);
            if (Ui.Button(new Rect(x + w - 152, y + 5, 60, 32), "食材", 14)) { C1.panel = "pick"; C1.picking.Clear(); c1Scroll = Vector2.zero; }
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
                foreach (var t in new[] { $"1品の制限時間は{C1.Sec / 60}分です。時間になると、お皿にある料理で審査します。", "はじめは食材を持っていません。1品ごとに「食材選び」で、使う食材と品質（★）を予算の中で選ぼう（選んでいるあいだも時間は進みます）。足りないときは、キッチンの「食材」から足せます。", "隠し味や特別な食材を料理に使うと、ボーナス点が入ります。", "塩・こしょうなどの基本の調味料は用意してあります。洗ったり皮をむいたりしなくて大丈夫です。", "作り方は、キッチンの上の「材料・手順」で見られます。できたら「完成！」か「審査へ」を押そう。", "セーブデータとは別に遊べます。お金や在庫は変わりません。" }) Line("・" + t, 13, Ui.Ink, 3);
                y += 6;
                foreach (var j in C1.Judges)
                {
                    Ui.Box(new Rect(x, y, w, 34), new Color(1, 1, 1, .05f), new Color(0, 0, 0, 0), 1);
                    Ui.Text(new Rect(x + 8, y, w * .55f, 34), j.name, FitFont(j.name, w * .55f, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w * .55f, y, w * .45f - 8, 34), j.note, FitFont(j.note, w * .45f - 8, 12), Ui.Muted, TextAnchor.MiddleRight, false);
                    y += 38;
                }
                if (Ui.Button(new Rect(x, by, (w - 10) * .4f, bh), "やめる", 16)) { C1.Quit(); Go("title"); return; }
                if (Ui.Button(new Rect(x + (w - 10) * .4f + 10, by, (w - 10) * .6f, bh), "1品目をはじめる", 16, true)) { C1.Begin(); c1Scroll = Vector2.zero; station = "board"; sel.Clear(); Go("kitchen"); Toast($"1品目「{Db.RecipeOf[C1.list[0]].name}」スタート！"); }
            }
            else if (C1.panel == "pick")
            {
                var rc = Db.RecipeOf[C1.list[C1.i]]; var S = State.S;
                Line($"{C1.i + 1}品目　食材選び", 12, Ui.Muted, 2); Line($"お題「{rc.name}」", 22, Ui.Gold2, 4);
                Line("使う食材の品質（★）を押して選ぼう。★が高いほどおいしくなりますが、値段も上がります。予算の中でそろえよう。「必要」はお題で使う食材、「お好み」は入れてもよい食材です。「隠し味」や「特別」な食材を料理に使うと、ボーナス点が入ります。選んでいるあいだも時間は進みます。塩・こしょう・砂糖・しょうゆ・油・バター・みりん・酒は、キッチンにあります。", 12, Ui.Ink, 6);
                int leftY = C1.budget - C1.spent - C1.PickingSum();
                var br = new Rect(x, y, w, 34); Ui.Box(br, Ui.Hex("#2b2416"), Ui.Hex("#6f5222"), 1);
                Ui.Text(new Rect(x + 8, y, w * .6f, 34), $"予算 {State.Yen(C1.budget)}　使った {State.Yen(C1.spent)}", 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + w * .55f, y, w * .45f - 8, 34), "残り " + State.Yen(leftY), 17, leftY < 0 ? Ui.Hex("#ff6a4a") : Ui.Gold2, TextAnchor.MiddleRight, false);
                y += 40;
                var view = new Rect(x, y, w, by - 8 - y);
                // 指でなぞってスクロール
                var ev = Event.current;
                if (ev.type == EventType.MouseDown && view.Contains(ev.mousePosition)) { c1Drag = true; c1DragP = ev.mousePosition; c1Moved = 0; }
                else if (ev.type == EventType.MouseDrag && c1Drag) { c1Scroll.y -= ev.mousePosition.y - c1DragP.y; c1Moved += Mathf.Abs(ev.mousePosition.y - c1DragP.y); c1DragP = ev.mousePosition; ev.Use(); }
                else if (ev.type == EventType.MouseUp && ev.rawType == EventType.MouseUp) { }
                else if (ev.type == EventType.ScrollWheel && view.Contains(ev.mousePosition)) { c1Scroll.y += ev.delta.y * 20; ev.Use(); }
                c1Scroll.y = Mathf.Clamp(c1Scroll.y, 0, Mathf.Max(0, c1ContentH - view.height));
                c1Scroll = GUI.BeginScrollView(view, c1Scroll, new Rect(0, 0, view.width - 1, Mathf.Max(c1ContentH, view.height)), false, false, GUIStyle.none, GUIStyle.none);
                int cols = 2; float cw = (w - 6) / cols, ch = 118;
                for (int k = 0; k < C1.pick.Count; k++)
                {
                    var it = C1.pick[k]; var I = Db.I(it.id); if (I == null) continue;
                    var cr = new Rect((k % cols) * (cw + 6), (k / cols) * (ch + 6), cw, ch);
                    bool have = S.inv.Any(l => l.id == it.id), on = C1.picking.TryGetValue(it.id, out var g);
                    Ui.Box(cr, on ? Ui.Hex("#4a3818") : Ui.Hex("#2a2116"), on ? Ui.Gold2 : Ui.Hex("#5a4526"), on ? 2 : 1.2f);
                    IngIcon(new Rect(cr.x + 6, cr.y + 6, 40, 40), it.id);
                    Ui.Text(new Rect(cr.x + 50, cr.y + 4, cw - 54, 24), I.name, FitFont(I.name, cw - 54, 13), have ? Ui.Muted : Ui.Ink, TextAnchor.MiddleLeft, false);
                    if (it.k != "") { var tc = it.k == "need" ? "#c0442a" : it.k == "opt" ? "#3b6a3a" : it.k == "hidden" ? "#6a3b8a" : "#c79a2a"; var tr = new Rect(cr.x + 50, cr.y + 28, 52, 18); Ui.Fill(tr, Ui.Hex(tc)); Ui.Text(tr, C1.Tag[it.k], 11, it.k == "special" ? Ui.Hex("#2a1a08") : Color.white, TextAnchor.MiddleCenter, false); }
                    if (have) { Ui.Text(new Rect(cr.x, cr.y + 56, cw, 50), "用意しました", 13, Ui.Muted, TextAnchor.MiddleCenter, false); continue; }
                    float gw = (cw - 12 - 8) / 3;
                    for (int gi = 0; gi < C1.Grade.Length; gi++)
                    {
                        var gr = new Rect(cr.x + 6 + gi * (gw + 4), cr.y + 54, gw, 56); bool gon = on && g == gi;
                        Ui.Box(gr, gon ? Ui.Accent : Ui.Hex("#1e1810"), gon ? Ui.Gold2 : Ui.Hex("#6f5222"), 1);
                        Ui.Text(new Rect(gr.x, gr.y + 4, gr.width, 24), "★" + C1.Grade[gi].q, 14, gon ? Ui.Hex("#2a1a08") : Ui.Gold2, TextAnchor.MiddleCenter, false);
                        var pr = State.Yen(C1.Cost(rc, it.id, gi));
                        Ui.Text(new Rect(gr.x, gr.y + 28, gr.width, 22), pr, FitFont(pr, gr.width - 2, 11), gon ? Ui.Hex("#2a1a08") : Ui.Muted, TextAnchor.MiddleCenter, false);
                        if (GUI.Button(gr, GUIContent.none, GUIStyle.none) && c1Moved < 10 && !C1.Toggle(it.id, gi)) Toast("予算が足りません。ほかの食材の★を下げるか、選ぶのをやめよう");
                    }
                }
                if (ev.rawType == EventType.MouseUp) c1Drag = false;
                c1ContentH = ((C1.pick.Count + cols - 1) / cols) * (ch + 6);
                GUI.EndScrollView();
                float lt = C1.Left;
                Ui.Text(new Rect(x, by, w * .5f, bh), "残り時間 " + C1Clock(lt), 18, lt < 30 ? Ui.Hex("#ff6a4a") : Ui.Hex("#ffe2a3"), TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + w * .5f, by, w * .5f, bh), "キッチンへ", 16, true))
                {
                    var nm = C1.PickDone();
                    if (nm.Count > 0) Toast(string.Join("・", nm.Take(3)) + (nm.Count > 3 ? $"など{nm.Count}品" : "") + "を用意しました");
                }
            }
            else if (C1.panel == "reveal")
            {
                var R = C1.res[C1.i]; var rc = Db.RecipeOf[R.rid];
                Line($"C-1グランプリ　{C1.i + 1}品目の審査", 12, Ui.Muted, 2); Line($"お題「{rc.name}」", 22, Ui.Gold2);
                var art = rc.art != null ? Img.Spr(rc.art) : null;
                if (art != null && R.name != "") { Ui.Fit(new Rect(x + w / 2 - 80, y, 160, 110), art); y += 116; }
                if (R.name != "") Line("出した料理：" + R.name, 14, Ui.Ink, 2);
                if (!string.IsNullOrEmpty(R.why)) Line(R.why, 13, Ui.Hex("#ff9a6a"), 4);
                if (R.hid.Count > 0) Line($"隠し味ボーナス（{string.Join("・", R.hid.Select(id => Db.I(id)?.name))}）　審査員ひとりにつき +{C1.BonusHidden}点", 13, Ui.Gold2, 2);
                if (R.sp.Count > 0) Line($"特別な食材ボーナス（{string.Join("・", R.sp.Select(id => Db.I(id)?.name))}）　審査員ひとりにつき +{C1.BonusSpecial}点", 13, Ui.Gold2, 4);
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
                    if (C1.panel != "final") { c1Scroll = Vector2.zero; station = "board"; sel.Clear(); Go("kitchen"); Toast($"{C1.i + 1}品目「{Db.RecipeOf[C1.list[C1.i]].name}」スタート！"); }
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
