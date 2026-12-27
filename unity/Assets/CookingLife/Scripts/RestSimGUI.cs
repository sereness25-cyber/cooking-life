// レストランをわかりやすく・シミュレーションゲームのように（ブラウザ版 rest3.js）
// 今日の店の状況バー・店内の様子（席・注文の吹き出し・待てる時間）・次にやること・本日の成績
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static readonly float[,] Rs3Seat = { { 22, 56 }, { 42, 42 }, { 56, 74 }, { 80, 66 }, { 14, 82 }, { 34, 86 }, { 74, 88 }, { 90, 84 }, { 20, 36 }, { 64, 46 }, { 46, 92 }, { 88, 46 } };
        static readonly string[] Rs3Col = { "#e07a5f", "#81b29a", "#f2cc8f", "#6d9dc5", "#c98bb9", "#e9a23b", "#7fb069", "#d4776b" };
        static Texture2D rs3Disc;
        static Texture2D Rs3Disc()
        {
            if (rs3Disc != null) return rs3Disc;
            int n = 64; rs3Disc = new Texture2D(n, n, TextureFormat.RGBA32, false); var px = new Color[n * n];
            for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) { float d = Mathf.Sqrt((x - n / 2f + .5f) * (x - n / 2f + .5f) + (y - n / 2f + .5f) * (y - n / 2f + .5f)); px[y * n + x] = new Color(1, 1, 1, Mathf.Clamp01(n / 2f - d)); }
            rs3Disc.SetPixels(px); rs3Disc.Apply(); return rs3Disc;
        }
        static void Rs3Circle(Rect r, Color c) { var o = GUI.color; GUI.color = c; GUI.DrawTexture(r, Rs3Disc()); GUI.color = o; }
        static Color Rs3ColOf(string name) { uint h = 0; foreach (char ch in name) h = h * 31 + ch; return Ui.Hex(Rs3Col[h % Rs3Col.Length]); }
        static double Rs3Left(Customer c) => Math.Max(0, Math.Min(1, 1 - (RestNow - c.arrive) / (c.patience * 1000)));

        float Rs3Bar(State S, float x, float y, float w)
        {
            var R = S.rest; var d = Rest.Day(S); double dr = S.rep - d.rep0;
            var r = new Rect(x, y, w, 46); Ui.Box(r, new Color(0, 0, 0, .25f), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .45f), 1.5f);
            string drs = dr > .005 ? $"<color=#7fd65a><size=10>▲{Math.Abs(dr):0.00}</size></color>" : dr < -.005 ? $"<color=#ff7a66><size=10>▼{Math.Abs(dr):0.00}</size></color>" : "";
            var cells = new[] { ("来客", $"{R.dayCount}人"), ("売上", State.Yen(R.daySales)), ("満足度", d.n > 0 ? $"{Math.Round(d.sat / d.n * 100)}%" : "—"), ("評判", $"{Math.Round(S.rep, 1)}{drs}"), ("待ち", $"{R.cust.Count}人") };
            float cw = w / 5;
            for (int i = 0; i < 5; i++)
            {
                Ui.Text(new Rect(x + i * cw, y + 4, cw, 16), cells[i].Item1, 10, Ui.Hex("#bba27a"), TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(x + i * cw, y + 20, cw, 22), cells[i].Item2, 13, Ui.Ink, TextAnchor.MiddleCenter, false);
            }
            return y + 54;
        }

        void Rs3Hall(State S, Rect hr)
        {
            var R = S.rest; var A = S.restAuto; double now = RestNow; int n = Math.Min(12, R.seats);
            Rest.Fx.RemoveAll(f => now - f.t > 3800);
            Vector2 P(int s) { s = Mathf.Clamp(s, 0, 11); return new Vector2(hr.x + hr.width * Rs3Seat[s, 0] / 100f, hr.y + hr.height * Rs3Seat[s, 1] / 100f); }
            for (int i = 0; i < n; i++) { var p = P(i); Rs3Circle(new Rect(p.x - 14, p.y + 12, 28, 10), new Color(0, 0, 0, .3f)); }
            string msg = null;
            if (R.open)
            {
                for (int ci = 0; ci < R.cust.Count; ci++)
                {
                    var c = R.cust[ci]; var p = P(Rest.Seat(R, c)); double l = Rs3Left(c);
                    float shake = l < .3 ? Mathf.Sin(Time.realtimeSinceStartup * 25) * 1.5f : 0;
                    var fr = new Rect(p.x - 15 + shake, p.y - 15, 30, 30);
                    Rs3Circle(new Rect(fr.x - 2, fr.y - 2, 34, 34), Ui.Hex("#fff6e0")); Rs3Circle(fr, Rs3ColOf(c.name));
                    Ui.Text(fr, c.name.Substring(0, 1), 14, Color.white, TextAnchor.MiddleCenter, false);
                    if (c.vip || c.cid != null) Ui.Text(new Rect(fr.xMax - 8, fr.y - 8, 14, 14), c.vip ? "★" : "♥", 11, Ui.Hex("#ffd45a"), TextAnchor.MiddleCenter, false);
                    string txt = c.order.text.Replace("「", "").Replace("」", ""); if (txt.Length > 9) txt = txt.Substring(0, 9) + "…"; if (c.staffCooking != null) txt = "調理中 " + txt;
                    float bw = Mathf.Min(150, txt.Length * 11 + 14); float bx = Mathf.Clamp(p.x - bw / 2, hr.x + 2, hr.xMax - bw - 2);
                    var br = new Rect(bx, fr.y - 22, bw, 18); Ui.Box(br, Ui.Hex("#fffaf0"), new Color(0, 0, 0, .25f), 1); Ui.Text(br, txt, 10, Ui.Hex("#3a2412"), TextAnchor.MiddleCenter, false, false);
                    var gr = new Rect(p.x - 17, fr.yMax + 3, 34, 5); Ui.Fill(gr, new Color(0, 0, 0, .55f)); Ui.Fill(new Rect(gr.x, gr.y, gr.width * (float)l, 5), l > .55 ? Ui.Hex("#6cc04a") : l > .3 ? Ui.Hex("#f2b552") : Ui.Hex("#e5533d"));
                    var hit = new Rect(p.x - 24, fr.y - 22, 48, 60);
                    if (Event.current.type == EventType.MouseDown && hit.Contains(Event.current.mousePosition) && !Ui.Block) { Event.current.Use(); Rs3CustSheet(S, c); }
                }
                foreach (var f in Rest.Fx)
                {
                    var p = P(f.seat); float k = (float)((now - f.t) / 3800); var oc = GUI.color; GUI.color = new Color(1, 1, 1, 1 - Mathf.Max(0, k - .7f) / .3f);
                    var fr = new Rect(p.x - 15, p.y - 15, 30, 30); Rs3Circle(new Rect(fr.x - 2, fr.y - 2, 34, 34), Ui.Hex("#fff6e0")); Rs3Circle(fr, f.bad ? Ui.Hex("#c0392b") : Rs3ColOf(f.name));
                    Ui.Text(fr, f.face, 16, Color.white, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(p.x - 50, fr.y - 20 - k * 22, 100, 18), f.txt, 13, f.bad ? Ui.Hex("#ff9a8a") : Ui.Hex("#ffe08a"), TextAnchor.MiddleCenter, false);
                    GUI.color = oc;
                }
                if (R.cust.Count == 0 && Rest.Fx.Count == 0) msg = "お客さんを待っています…";
            }
            else if (A.on && S.min >= A.open && S.min < A.close)
            {
                bool peak = (S.min >= 690 && S.min < 810) || (S.min >= 1080 && S.min < 1230); int k = Math.Max(1, (int)Math.Round(n * (peak ? .75 : .35))); int hrn = (int)(S.min / 30);
                for (int i = 0; i < k; i++) { int s = (i * 5 + hrn * 3) % n; var p = P(s); var fr = new Rect(p.x - 15, p.y - 15, 30, 30); Rs3Circle(new Rect(fr.x - 2, fr.y - 2, 34, 34), Ui.Hex("#fff6e0")); Rs3Circle(fr, Ui.Hex(Rs3Col[(s + hrn) % Rs3Col.Length])); Ui.Text(fr, "客", 13, Color.white, TextAnchor.MiddleCenter, false); }
                msg = "自動営業中・スタッフが接客しています";
            }
            else msg = "閉店中 — 開店するとお客さんが来ます";
            if (msg != null) { float mw = msg.Length * 13 + 24; var mr = new Rect(hr.center.x - mw / 2, hr.yMax - 30, mw, 24); Ui.Box(mr, new Color(.08f, .05f, .02f, .75f), new Color(0, 0, 0, 0), 0); Ui.Text(mr, msg, 12, Ui.Hex("#f2d9a8"), TextAnchor.MiddleCenter, false); }
        }

        float Rs3Next(State S, float x, float y, float w)
        {
            var R = S.rest; var A = S.restAuto; int n; string t, d, b, act; bool warn = false;
            bool plate = S.plate != null && S.plate.pieces.Count > 0;
            if (R.menu.Count == 0 && !R.open)
            {
                n = 1;
                if (S.recipes.Count == 0) { t = "まず料理を作ろう"; d = "メニューにのせるには、キッチンで料理を作って「レシピとして保存」します。メニューがなくても、お客さんの「リクエスト注文」だけで営業はできます。"; b = "キッチンへ"; act = "kitchen"; }
                else { t = "メニューを登録しよう"; d = $"保存したレシピ（{S.recipes.Count}品）から、店で出す料理と値段を決めます。原価の3倍くらいが目安です。"; b = "レシピから登録"; act = "menu"; }
            }
            else if (!R.open)
            {
                if (A.on && S.min >= A.open && S.min < A.close) { n = 3; t = "スタッフが営業中です"; d = $"自動営業中（{HM(A.open)}〜{HM(A.close)}）。売上や来客は上のバーで見られます。自分で料理を出したいときは、お店を開けます。"; b = "お店を開ける"; act = "open"; }
                else if (S.min >= 1260) { n = 6; t = "今日はもう遅い時間です"; d = "1日を終えると、翌日の朝になります。明日の仕込み（食材の買い出し）もしておきましょう。"; b = "1日を終える"; act = "endday"; }
                else { n = 2; t = "お店を開けよう"; d = $"「開店」するとお客さんが来はじめ、席に座って注文します。客席 {R.seats}席・評判 {Math.Round(S.rep, 1)}。評判が高いほどお客さんがよく来ます。"; b = "開店してキッチンへ"; act = "open"; }
            }
            else if (R.cust.Count > 0 && plate) { n = 5; t = "料理を出そう"; d = "お皿に盛った料理があります。キッチンで「完成」を押すと、お客さんを選んで出せます。"; b = "キッチンへ"; act = "kitchen"; }
            else if (R.cust.Count > 0)
            {
                var free = R.cust.Where(c => c.staffCooking == null).ToList(); var c0 = (free.Count > 0 ? free : R.cust).OrderBy(Rs3Left).First(); double l = Rs3Left(c0);
                string hint = c0.order.type == "menu" ? "メニューの料理です。" : c0.order.type == "req" ? "条件に合う料理なら何でもOK。" : c0.order.type == "drink" ? "カフェ・バーで作る飲み物です。" : "";
                string ot = c0.order.text.StartsWith("「") ? c0.order.text : "「" + c0.order.text + "」";
                n = 4; t = c0.staffCooking != null ? $"{c0.staffCooking}が{c0.name}の料理を作っています" : $"{c0.name}の注文を作ろう";
                d = $"{ot}{hint}{(l < .35 ? " もうすぐ帰ってしまいます！" : "")}（待っている人 {R.cust.Count}人）"; warn = l < .35;
                b = c0.order.type == "drink" ? "カフェ・バーへ" : "キッチンへ"; act = c0.order.type == "drink" ? "cafe" : "kitchen";
            }
            else if (S.min >= 1260) { n = 6; t = "そろそろ閉店しよう"; d = "夜も遅くなりました。閉店すると、今日の成績が見られます。"; b = "閉店する"; act = "close"; }
            else { var dd = Rest.Day(S); n = 3; t = "お客さんを待っています"; d = $"お客さんが来ると、席に座って注文の吹き出しが出ます。{(dd.n > 0 ? $"今日はここまで {dd.n}人に料理を出しました。" : "")}その間に、料理の下ごしらえをしておくのも手です。"; b = "キッチンへ"; act = "kitchen"; }

            float bw = w * .38f, dw = w - bw - 34; float dh = Ui.TextH(d, dw, 12) + 4; float hgt = 50 + 44 + dh + 10;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            string[] names = { "メニュー", "開店", "接客", "調理", "提供", "閉店" }; float sw = (w - 20) / 6;
            for (int i = 0; i < 6; i++)
            {
                float cx = x + 10 + sw * i + sw / 2; var cr = new Rect(cx - 12, y + 8, 24, 24);
                Color bg = i + 1 < n ? Ui.Hex("#4c7a2c") : i + 1 == n ? Ui.Hex("#f2b552") : Ui.Hex("#3a2c1c");
                Rs3Circle(cr, i + 1 == n ? Ui.Hex("#ffe2a0") : Ui.Hex("#6a5232")); Rs3Circle(new Rect(cr.x + 1.5f, cr.y + 1.5f, 21, 21), bg);
                Ui.Text(cr, i + 1 < n ? "済" : (i + 1).ToString(), 11, i + 1 == n ? Ui.Hex("#2a1a0c") : Ui.Ink, TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(cx - sw / 2, y + 32, sw, 14), names[i], 10, i + 1 < n ? Ui.Hex("#9fd07a") : i + 1 == n ? Ui.Hex("#ffd88a") : Ui.Muted, TextAnchor.MiddleCenter, false);
            }
            float ty = y + 50;
            Ui.Text(new Rect(x + 12, ty, dw, 18), "次にやること", 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 18, dw, 24), t, FitFont(t, dw, 16), Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 44, dw, dh), d, 12, warn ? Ui.Hex("#ffb4a6") : Ui.Muted);
            if (Ui.Button(new Rect(x + w - bw - 10, ty + 6, bw, 56), b, FitFont(b, bw, 14), true))
            {
                if (act == "kitchen") Go("kitchen");
                else if (act == "cafe") Go("cafe");
                else if (act == "menu") AddMenuSheet();
                else if (act == "open") { if (R.menu.Count == 0) Toast("メニューが空なので、リクエスト注文だけ来ます"); R.open = true; R.nextSpawn = RestNow + 5000; State.Save(); Go("kitchen"); }
                else if (act == "close") { R.open = false; R.cust.Clear(); State.Save(); Toast("営業を終了した"); Rs3Report(S); }
                else if (act == "endday") Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => EndDayNow());
            }
            return y + hgt + 10;
        }

        void Rs3CustSheet(State S, Customer c)
        {
            var ch = c.cid != null ? Rest.Chars.FirstOrDefault(x => x.id == c.cid) : null; S.rest.regulars.TryGetValue(c.cid ?? "", out var g);
            var p = c.pref ?? new Dictionary<string, double>(); double V(string k) => p.TryGetValue(k, out var v) ? v : 0;
            var pf = new List<string>();
            if (V("spicy") > 0) pf.Add("辛いのが好き"); else if (V("spicy") < 0) pf.Add("辛いのは苦手");
            if (V("salty") < 0) pf.Add("うす味が好き"); if (V("rich") > 0) pf.Add("こってり好き"); else if (V("rich") < 0) pf.Add("あっさり好き");
            if (V("sweet") > 0) pf.Add("甘めが好き"); if (V("veg") != 0) pf.Add("野菜たっぷりが好き"); if (V("soft") != 0) pf.Add("やわらかいのが好き"); if (V("portion") > 330) pf.Add("大盛りが好き");
            var o = c.order; string kind = o.type == "menu" ? "メニューの料理" : o.type == "req" ? "リクエスト（条件に合えば何でもOK）" : o.type == "drink" ? "飲み物（カフェ・バーで作る）" : "食材の指定（その食材を20g以上）";
            Sheet(c.name, a =>   // 名前だけを見出しに（役・年齢は下の行に。長いと切れるので）
            {
                float yy = 0; double l = Rs3Left(c);
                var rows = new List<(string, string)> { ("お客さん", (c.vip ? "VIP のお客さん" : ch != null ? "常連のお客さん" : "お客さん") + (ch != null ? $"・{ch.role}・{ch.age}歳" : "")), ("注文", o.text), ("種類", kind), ("値段", State.Yen(o.price)), ("好み", pf.Count > 0 ? string.Join("・", pf) : "とくになし") };
                if (ch != null && !string.IsNullOrEmpty(ch.hint)) rows.Add(("ヒント", ch.hint));
                if (g != null) rows.Add(("来店", $"{g.visits}回・なじみ度 {Math.Round(g.aff, 1)}"));
                rows.Add(("待てる時間", $"{(l > .55 ? "まだ大丈夫" : l > .3 ? "そろそろ急いで" : "もうすぐ帰ってしまう")}（{Math.Round(l * 100)}%）"));
                if (c.staffCooking != null) rows.Add(("調理", $"{c.staffCooking}が作っています"));
                foreach (var (k, v) in rows) { float th = Mathf.Max(24, Ui.TextH(v, a.width - 100, 14) + 4); Ui.Text(new Rect(a.x, yy, 96, 24), k, 13, Ui.Muted, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(a.x + 100, yy + 2, a.width - 100, th), v, 14, Ui.Ink); yy += th + 4; }
                string note = "満足度は「料理の完成度」「注文に合っているか」「好み」「温かさ」「待ち時間」で決まります。"; float nh = Ui.TextH(note, a.width, 12) + 4; Ui.Text(new Rect(a.x, yy + 4, a.width, nh), note, 12, Ui.Muted); yy += nh + 10;
                if (Ui.Button(new Rect(a.x, yy, a.width, 46), o.type == "drink" ? "カフェ・バーで作る" : "この注文を作る", 15, true)) { CloseSheet(); Go(o.type == "drink" ? "cafe" : "kitchen"); }
                return yy + 56;
            });
        }

        void Rs3Report(State S)
        {
            var R = S.rest; var d = Rest.Day(S); double dr = S.rep - d.rep0; var top = d.dish.OrderByDescending(kv => kv.Value).Take(3).ToList();
            int sales = R.daySales; double cost = d.cost;
            Sheet($"{S.day}日目　本日の成績", a =>
            {
                float yy = 0; float cw = (a.width - 12) / 3;
                void Cell(int i, int row, string k, string v, float wmul = 1) { var r = new Rect(a.x + i * (cw + 6), yy + row * 62, cw * wmul + (wmul - 1) * 6, 56); Ui.Box(r, new Color(0, 0, 0, .2f), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .35f), 1); Ui.Text(new Rect(r.x, r.y + 6, r.width, 16), k, 11, Ui.Muted, TextAnchor.MiddleCenter, false); Ui.Text(new Rect(r.x, r.y + 24, r.width, 26), v, 16, Ui.Ink, TextAnchor.MiddleCenter, false); }
                Cell(0, 0, "売上", State.Yen(sales)); Cell(1, 0, "原価", State.Yen((int)Math.Round(cost))); Cell(2, 0, "もうけ", State.Yen((int)Math.Round(sales - cost)));
                Cell(0, 1, "お客さん", $"{R.dayCount}人"); Cell(1, 1, "満足度", d.n > 0 ? $"{Math.Round(d.sat / d.n * 100)}%" : "—"); Cell(2, 1, "帰った人", $"{d.left}人");
                string ds = dr > .005 ? $"<color=#7fd65a>▲{Math.Abs(dr):0.00}</color>" : dr < -.005 ? $"<color=#ff7a66>▼{Math.Abs(dr):0.00}</color>" : "";
                Cell(0, 2, "評判", $"{Math.Round(d.rep0, 1)} → {Math.Round(S.rep, 1)} {ds}", 3);
                yy += 62 * 3 + 4;
                if (top.Count > 0) { string tt = "よく出た料理：" + string.Join("・", top.Select(kv => $"{kv.Key}（{kv.Value}）")); float th = Ui.TextH(tt, a.width, 13) + 4; Ui.Text(new Rect(a.x, yy, a.width, th), tt, 13, Ui.Ink); yy += th + 4; }
                string adv = d.left > 0 ? "待たせすぎて帰った人がいました。スタッフを雇うと、注文を手分けして作れます。" : d.n > 0 && d.sat / d.n < .55 ? "満足度が低めです。注文に合った料理・温かい料理を出すと上がります。" : d.n > 0 ? "いい1日でした！" : "今日はお客さんに料理を出せませんでした。";
                float ah = Ui.TextH(adv, a.width, 12) + 4; Ui.Text(new Rect(a.x, yy, a.width, ah), adv, 12, Ui.Muted); yy += ah + 8;
                if (Ui.Button(new Rect(a.x, yy, a.width, 44), "OK", 15, true)) CloseSheet();
                return yy + 54;
            });
        }
    }
}
