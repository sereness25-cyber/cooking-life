// はじめての人向けの案内（ブラウザ版 tutorial.js）。目玉焼きで1日の流れ。新しく始めたときだけ出る。ごほうびは仮
// 各手順の hi は「次に押すところ」の名前。画面を描くところで TutMark(名前, 四角) を呼ぶと、そこが光って矢印が出る
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        const int TutReward = 5000;
        class TutStep { public string t, h, arrow; public Func<State, bool> ok; public Func<State, string> hi; public bool rest; }
        TutStep[] tutAll;
        static Piece TutEgg(System.Collections.Generic.List<Piece> L) => L.FirstOrDefault(p => p.ing == "egg");
        bool TutOn => State.S?.tut != null && State.S.tut.on;
        TutStep[] TutSteps(State S)
        {
            tutAll = tutAll ?? new[]
            {
                new TutStep { t = "キッチンへ行く", h = "光っている「キッチン」を押そう", ok = s => screen == "kitchen", hi = s => screen == "hub" ? "card:kitchen" : "back" },
                new TutStep { t = "卵をまな板に出す", h = "「食材を出す」を押して、「卵」を選ぼう", ok = s => TutEgg(s.board) != null || TutEgg(s.pan.pieces) != null,
                    hi = s => sheetDraw != null ? "lot:egg" : station != "board" ? "st:board" : "drawer" },
                new TutStep { t = "卵をフライパンに入れる", h = "まな板の卵をタップして選び、まな板の上に出る「移す」のフライパンを押そう", ok = s => TutEgg(s.pan.pieces) != null,
                    hi = s => station != "board" ? "st:board" : "topan", arrow = "卵をタップ" },
                new TutStep { t = "卵を割る", h = "フライパンの上の卵を、指で下になぞると割れるよ", ok = s => { var e = TutEgg(s.pan.pieces); return e != null && (e.cracked || e.form != "egg"); },
                    hi = s => station != "pan" ? "st:pan" : "panArea", arrow = "卵を下になぞる" },
                new TutStep { t = "火をつける", h = "「火力」のつまみを右に動かそう（4〜5くらいが中火）", ok = s => s.pan.heat > 0 || s.plate.pieces.Count > 0, hi = s => station != "pan" ? "st:pan" : "heat" },
                new TutStep { t = "焼けたら皿に盛る", h = "白身が白くなったら「皿に盛る」を押そう", ok = s => s.plate.pieces.Count > 0 || s.plate.pool.w > 0, hi = s => station != "pan" ? "st:pan" : "toplate" },
                new TutStep { t = "「完成！」→「提供する」で点数を見る", h = "「完成！」で料理に仕上げてから、「提供する」を押すと点数が出るよ", ok = s => s.dishes > s.tut.d0, hi = s => station != "plate" ? "st:plate" : "finish" },
                new TutStep { t = "食材ショップで買う", h = "ホームに戻って「食材ショップ」で何か買ってみよう", ok = s => s.tut.bought, hi = s => screen == "hub" ? "card:shop" : screen == "shop" ? "" : "back" },
                new TutStep { t = "次の日へ", h = "ホームの「一日を終える」を押すと、次の日になるよ", ok = s => s.day > s.tut.day0, hi = s => screen == "hub" ? "endday" : "back" },
                new TutStep { t = "レストランを開店する", h = "「レストラン」を開いて、開店しよう（メニューはあとで登録できる）", ok = s => s.rest.open, rest = true, hi = s => screen == "hub" ? "card:rest" : screen == "rest" ? "svc" : "back" },
            };
            return tutAll.Where(x => !x.rest || S.restOwned).ToArray();
        }
        void TutStart()
        {
            var S = State.S; if (S == null) return; S.tut = new TutState { on = true, step = 0, d0 = S.dishes, day0 = S.day }; State.Save();
            TutWelcome();
        }
        void TutWelcome()
        {
            Sheet("ようこそ COOKING LIFE へ", r =>
            {
                float y = r.y, w = r.width, x = r.x;
                string a = "食材を買って、切って、焼いて、盛り付けて、料理の点数を上げていくゲームです。慣れてきたら、レストランを開いたり、スタッフを雇ったりして、お店を大きくしていきます。";
                string b = "まずは目玉焼きを作ってみましょう。画面の上に「次にやること」が出て、押すところが光ります。";
                string c = "案内はいつでも「とばす」でやめられます（設定からもう一度始められます）。";
                float ha = Ui.TextH(a, w, 15); Ui.Text(new Rect(x, y, w, ha), a, 15, Ui.Ink, TextAnchor.UpperLeft, true); y += ha + 10;
                float hb = Ui.TextH(b, w, 15); Ui.Text(new Rect(x, y, w, hb), b, 15, Ui.Gold2, TextAnchor.UpperLeft, true); y += hb + 10;
                float hc = Ui.TextH(c, w, 12); Ui.Text(new Rect(x, y, w, hc), c, 12, Ui.Muted, TextAnchor.UpperLeft, true); y += hc + 14;
                if (Ui.Button(new Rect(x + w / 2 - 110, y, 220, 50), "はじめる", 17, true)) CloseSheet();
                return y + 60 - r.y;
            });
        }
        float tutAcc; string tutTarget = "";
        /// <summary>0.3秒ごとに、今の手順ができたか見る</summary>
        void TutTick()
        {
            var S = State.S; if (S?.tut == null || !S.tut.on || screen == "title") return;
            tutAcc += Time.unscaledDeltaTime; if (tutAcc < .3f) return; tutAcc = 0;
            var T = S.tut; var L = TutSteps(S); bool moved = false;
            while (T.step < L.Length && L[T.step].ok(S)) { T.step++; moved = true; }
            if (T.step >= L.Length) { T.on = false; T.done = true; S.money += TutReward; Toast($"案内はここまで！ ごほうび {State.Yen(TutReward)}。ホームの「次の目標」も見てみよう"); State.Save(); }
            else if (moved) { Toast($"できた！ 次は「{L[T.step].t}」"); State.Save(); }
        }
        /// <summary>画面を描く前に、今光らせる場所を決める</summary>
        void TutTargetUpdate()
        {
            tutTarget = "";
            var S = State.S; if (!TutOn || screen == "title" || askText != null) return;
            var L = TutSteps(S); var st = L[Math.Min(S.tut.step, L.Length - 1)];
            tutTarget = st.hi?.Invoke(S) ?? "";
            if (sheetDraw != null && !tutTarget.StartsWith("lot:")) tutTarget = "";   // シートが開いているときは、シートの中だけ
        }
        /// <summary>id が今の「押すところ」なら、四角を光らせて矢印を出す</summary>
        void TutMark(string id, Rect r)
        {
            if (Event.current.type != EventType.Repaint || tutTarget == "" || tutTarget != id) return;
            float a = .55f + .45f * Mathf.Sin(Time.realtimeSinceStartup * 6f);
            var c = new Color(1f, .82f, .48f, a);
            float t = 3;
            Ui.Fill(new Rect(r.x - 4, r.y - 4, r.width + 8, t), c); Ui.Fill(new Rect(r.x - 4, r.yMax + 1, r.width + 8, t), c);
            Ui.Fill(new Rect(r.x - 4, r.y - 4, t, r.height + 8), c); Ui.Fill(new Rect(r.xMax + 1, r.y - 4, t, r.height + 8), c);
            var S = State.S; var L = TutSteps(S); var st = L[Math.Min(S.tut.step, L.Length - 1)];
            string label = (st.arrow ?? "ここ");
            float lw = Ui.TextH(label, 999, 13) > 0 ? label.Length * 14 + 30 : 80, bob = Mathf.Sin(Time.realtimeSinceStartup * 5f) * 3;
            bool big = r.height > 200; bool up = !big && r.y < 60;
            float ly = big ? r.y + r.height * .35f : up ? r.yMax + 6 : r.y - 30;
            var lr = new Rect(Mathf.Clamp(r.center.x - lw / 2, 6, Ui.W - lw - 6), ly + bob, lw, 24);
            Ui.Fill(lr, Ui.Hex("#ffd27a"));
            Ui.Text(lr, up ? "▲ " + label : label + " ▼", 13, Ui.Hex("#3a1d05"), TextAnchor.MiddleCenter, false);
        }
        /// <summary>画面の上に「次にやること」を出す</summary>
        void TutBarGUI()
        {
            var S = State.S; if (!TutOn || screen == "title") return;
            var L = TutSteps(S); var st = L[Math.Min(S.tut.step, L.Length - 1)];
            float w = Mathf.Min(524, Ui.W - 16), x = (Ui.W - w) / 2;
            float hh = Ui.TextH(st.h, w - 120, 13), h = 50 + hh + 8, y = screen == "kitchen" ? 108 : screen == "hub" ? 8 : 60;
            var r = new Rect(x, y, w, h);
            Ui.Grad(r, Ui.Hex("#5a3a18"), Ui.Hex("#2a190c")); Ui.Box(r, new Color(0, 0, 0, 0), Ui.Hex("#ffd27a"), 2f);
            Ui.Text(new Rect(x + 12, y + 6, w - 120, 16), $"はじめての案内 {S.tut.step + 1}/{L.Length}", 11, Ui.Hex("#ffd27a"), TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 22, w - 120, 26), st.t, 17, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 48, w - 120, hh), st.h, 13, Ui.Hex("#f0dcc0"), TextAnchor.UpperLeft, true);
            if (Ui.Button(new Rect(x + w - 96, y + (h - 40) / 2, 84, 40), "とばす", 13))
                Ask("案内をやめますか？（設定からもう一度始められます）", "やめる", () => { S.tut.on = false; State.Save(); });
        }
    }
}
