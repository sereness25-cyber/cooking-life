using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string btBox = "m", btName = ""; int btHelp = -1; readonly List<string> btPick = new List<string>();
        readonly System.Random btRnd = new System.Random();
        static readonly string[] BtHueHex = { "#e0533d", "#e8b53a", "#8fc043", "#3fae8c", "#4a7fd0", "#b55bc4", "#f3eee2", "#4a3a2c" };
        static Color BtHueCol(int h) => Ui.Hex(h >= 0 && h < BtHueHex.Length ? BtHueHex[h] : "#999999");

        /// <summary>時間が進んだら：お昼に売れる・注文（毎フレーム。タイトルでは動かない）</summary>
        void BentoTick()
        {
            var S = State.S; if (S == null || screen == "title" || Event.current.type != EventType.Repaint) return;
            foreach (var m in Bento.Tick(S, btRnd)) if (m != null) Toast(m);
        }
        string BtTypes(Dictionary<string, double> comp) { var t = Bento.Types(comp); return t.Count > 0 ? "・" + string.Join("/", t.Select(k => Bento.TName[k])) : ""; }

        void BentoSheet()
        {
            var S = State.S;
            Sheet("お弁当・テイクアウト", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width; var B = Bento.St(S);
                if (!Bento.Has(S, btBox)) btBox = "m";
                var bx = Bento.BoxOf(btBox);
                var cands = Bento.Cands(S);
                btPick.RemoveAll(k => !cands.Any(c => c.k == k)); while (btPick.Count > bx.slots) btPick.RemoveAt(btPick.Count - 1);
                var items = btPick.Select(k => cands.First(c => c.k == k)).ToList(); var sc = Bento.Calc(items, btBox);
                Ui.Text(new Rect(x, y, w, 20), "作り置きの料理を詰めて、お昼に売る", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                // やり方（はじめて並べるまでは開いておく。bentohelp.js）
                if (btHelp < 0) btHelp = B.made > 0 ? 0 : 1;
                {
                    var steps = new[] {
                        ("1. 料理を作って、冷蔵庫に入れる", "キッチンで料理を作り、完成画面で「冷蔵庫に保存」。ご飯・梅干しは、持っていればそのまま詰められます"),
                        ("2. 弁当箱のマスに詰める", "下の「詰められるもの」の「入れる」を押す。2品以上入れると並べられます"),
                        ("3. 「お弁当棚に並べる」", "お昼（11〜14時）に、通りがかりの人が買っていきます（棚は6個まで・売れ残りは次の日に片付け）") };
                    string more = "ときどき「○時までに○つ」の注文が来ます。間に合うと2割増しです";
                    float hh = 40;
                    if (btHelp == 1) { foreach (var st in steps) hh += 22 + Ui.TextH(st.Item2, w - 36, 12) + 6; hh += Ui.TextH(more, w - 24, 12) + 10; }
                    var hr = new Rect(x, y, w, hh); Ui.Box(hr, Ui.Hex("#2a1c10"), Ui.Hex("#6f5222"), 1.5f);
                    Ui.Text(new Rect(x + 12, y + 2, w - 120, 36), "お弁当のやり方", 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(hr.xMax - 96, y + 5, 88, 30), btHelp == 1 ? "閉じる" : "開く", 12)) btHelp = btHelp == 1 ? 0 : 1;
                    if (btHelp == 1)
                    {
                        float yy = y + 40;
                        foreach (var st in steps)
                        {
                            Ui.Text(new Rect(x + 14, yy, w - 28, 22), st.Item1, 13, Ui.Ink, TextAnchor.MiddleLeft, false); yy += 22;
                            float th = Ui.TextH(st.Item2, w - 36, 12); Ui.Text(new Rect(x + 28, yy, w - 36, th + 2), st.Item2, 12, Ui.Muted); yy += th + 6;
                        }
                        Ui.Text(new Rect(x + 12, yy, w - 24, Ui.TextH(more, w - 24, 12) + 2), more, 12, Ui.Ink);
                    }
                    y += hh + 8;
                }
                // 注文
                if (B.order != null)
                {
                    var o = B.order; string want = o.kind != null ? Bento.Kinds[o.kind].want : ""; float oh = want != "" ? 76 : 56; var orr = new Rect(x, y, w, oh); Ui.Box(orr, Ui.Hex("#3a2612"), Ui.Hex("#f2b552"), 2);
                    Ui.Text(new Rect(x + 10, y + 4, w - 150, 24), $"{o.who}の注文" + (o.kind != null && o.kind != "office" ? $"（{Bento.Kinds[o.kind].name}）" : ""), 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 28, w - 150, 22), $"お弁当を{o.n}つ・{Bento.Clock(o.due)}まで（2割増し）", 12, Ui.Ink, TextAnchor.MiddleLeft, false);
                    if (want != "") Ui.Text(new Rect(x + 10, y + 50, w - 20, 22), $"好み：{want}…合うものはさらに2割増し", 11, Ui.Hex("#9fe0a0"), TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(orr.xMax - 136, y + 10, 128, 36), $"渡す（棚{B.shelf.Count}/{o.n}）", 13, true, B.shelf.Count >= o.n)) { var m = Bento.Deliver(S); if (m != null) Toast(m); State.Save(); }
                    y += oh + 8;
                }
                // 弁当箱
                Ui.Text(new Rect(x, y, w, 22), "弁当箱", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                float tw = (w - 12) / 3;
                for (int i = 0; i < 3; i++)
                {
                    var b = Bento.Boxes[i]; bool has = Bento.Has(S, b.key); var r = new Rect(x + i * (tw + 6), y, tw, 34);
                    if (has) { if (Tab(r, $"{b.name}（{b.slots}マス）", btBox == b.key, 13)) btBox = b.key; }
                    else Ui.Button(r, $"{b.name}：未所有", 12, false, false);
                }
                y += 42;
                // 箱の中
                int ns = bx.slots; float boxH = ns == 2 ? 84 : 168; var outer = new Rect(x, y, w, boxH + 16);
                Ui.Box(outer, Ui.Hex("#3a2414"), Ui.Hex("#7a4b25"), 3);
                for (int i = 0; i < ns; i++)
                {
                    Rect sr; float ix = x + 8, iw = w - 16, iy = y + 8, gap = 6;
                    if (ns == 2) sr = new Rect(ix + i * (iw + gap) / 2, iy, (iw - gap) / 2, boxH);
                    else if (ns == 3) { float lw = (iw - gap) * .56f; sr = i == 0 ? new Rect(ix, iy, lw, boxH) : new Rect(ix + lw + gap, iy + (i - 1) * (boxH + gap) / 2, iw - lw - gap, (boxH - gap) / 2); }
                    else sr = new Rect(ix + (i % 2) * (iw + gap) / 2, iy + (i / 2) * (boxH + gap) / 2, (iw - gap) / 2, (boxH - gap) / 2);
                    var it = i < items.Count ? items[i] : null;
                    Ui.Box(sr, Ui.Hex(it != null ? "#2c1d10" : "#1d140c"), Ui.Hex(it != null ? "#e2b765" : "#8a6a3c"), it != null ? 1.5f : 1);
                    if (it != null)
                    {
                        Ui.Fill(new Rect(sr.xMax - 18, sr.y + 6, 12, 12), BtHueCol(Bento.Hue(it.comp)));
                        Ui.Text(new Rect(sr.x + 4, sr.y + sr.height / 2 - 24, sr.width - 8, 26), it.name, FitFont(it.name, sr.width - 8, 13), Ui.Ink, TextAnchor.MiddleCenter, false);
                        Ui.Text(new Rect(sr.x + 4, sr.y + sr.height / 2 + 2, sr.width - 8, 20), $"{Math.Round(it.w)}g・{it.score}点{BtTypes(it.comp)}", 10, Ui.Muted, TextAnchor.MiddleCenter, false);
                        if (Ui.Button(new Rect(sr.x + 4, sr.y + 4, 40, 22), "外す", 10)) btPick.RemoveAt(i);
                    }
                    else Ui.Text(sr, "＋ 詰める", 12, Ui.Muted, TextAnchor.MiddleCenter, false);
                }
                y += boxH + 24;
                if (items.Count > 0)
                {
                    Ui.Text(new Rect(x, y, 120, 34), $"{sc.total}点", 26, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 120, y, w - 120, 34), $"売値 {State.Yen(Bento.Price(sc.total, sc.W))}", 14, Ui.Ink, TextAnchor.MiddleRight, false); y += 36;
                    string d = $"料理 {Math.Round(sc.avg)}点・組み合わせ {(sc.types.Count > 0 ? string.Join("・", sc.types.Select(k => Bento.TName[k])) : "なし")}（+{sc.combo}）・彩り {sc.hues}色（+{sc.color}）・量 {Math.Round(sc.W)}g／目安{bx.target}g（+{sc.amount}）";
                    float dh = Ui.TextH(d, w, 12) + 2; Ui.Text(new Rect(x, y, w, dh), d, 12, Ui.Muted); y += dh + 6;
                }
                {   // 点数が上がるコツ（できているものに ○）
                    double ratio = sc.W / bx.target;
                    var tips = new[] {
                        (sc.types.Count >= 3, "主食・主菜・副菜をそろえる", sc.types.Count > 0 ? "今：" + string.Join("・", sc.types.Select(k => Bento.TName[k])) : ""),
                        (sc.hues >= 3, "色のちがう料理を入れる（3色以上）", items.Count > 0 ? $"今：{sc.hues}色" : ""),
                        (ratio >= .8 && ratio <= 1.25, $"量は {Math.Round(bx.target * .8)}〜{Math.Round(bx.target * 1.25)}g くらい", items.Count > 0 ? $"今：{Math.Round(sc.W)}g" : ""),
                        (items.Count > 0 && sc.avg >= 70, "おいしい料理（点数の高い料理）を詰める", items.Count > 0 ? $"今：平均{Math.Round(sc.avg)}点" : "") };
                    float th = 26 + tips.Length * 22; Ui.Fill(new Rect(x, y, w, th), new Color(1, 1, 1, .04f));
                    Ui.Text(new Rect(x + 10, y + 2, w - 20, 22), "点数が上がるコツ", 12, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    float yy = y + 24;
                    foreach (var tp in tips) { Ui.Text(new Rect(x + 10, yy, w - 20, 22), $"<color={(tp.Item1 ? "#8fd896" : "#b9a27c")}>{(tp.Item1 ? "○" : "・")}</color> {tp.Item2}" + (tp.Item3 != "" ? $"  <size=10><color=#b9a27c>{tp.Item3}</color></size>" : ""), 12, tp.Item1 ? Ui.Hex("#bfeec3") : Ui.Muted, TextAnchor.MiddleLeft, false); yy += 22; }
                    y += th + 8;
                }
                btName = Field(new Rect(x, y, w, 42), btName, bx.name + "弁当（名前は自由）"); y += 50;
                if (Ui.Button(new Rect(x, y, w, 46), "お弁当棚に並べる", 15, true, items.Count >= 2))
                {
                    var err = Bento.Pack(S, btBox, items, btName, out var made);
                    if (err != null) Toast(err); else { Toast($"「{made.name}」をお弁当棚に並べた（{made.score}点・{State.Yen(made.price)}）"); btPick.Clear(); btName = ""; State.Save(); }
                }
                y += 56;
                // 詰められるもの
                Ui.Text(new Rect(x, y, w, 22), "詰められるもの（冷蔵庫の料理・ご飯など）", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                if (!cands.Any(c => c.kind == "dish"))
                {
                    string t = "キッチンで料理を作って、完成画面の「冷蔵庫に保存」を押すと、ここに出てきます。「○人分に分ける」でも冷蔵庫に入ります。";
                    float th = Ui.TextH(t, w - 20, 12) + 4; var er = new Rect(x, y, w, 30 + th + 44); Ui.Box(er, Ui.Hex("#1d140c"), Ui.Hex("#8a6a3c"), 1);
                    Ui.Text(new Rect(x + 10, y + 4, w - 20, 24), "冷蔵庫に料理がありません", 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 28, w - 20, th), t, 12, Ui.Muted);
                    if (Ui.Button(new Rect(x + 10, y + 32 + th, 130, 36), "キッチンへ", 13, true)) { CloseSheet(); Go("kitchen"); }
                    y += er.height + 8;
                }
                foreach (var c in cands)
                {
                    bool on = btPick.Contains(c.k); var r = new Rect(x, y, w, 52);
                    Ui.Box(r, Ui.Hex("#2a1c12"), on ? Ui.Gold : new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .4f), on ? 1.8f : 1);
                    Ui.Text(new Rect(x + 10, y + 4, w - 110, 24), c.name, FitFont(c.name, w - 110, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 27, w - 110, 20), $"{Math.Round(c.w)}g・{c.score}点{BtTypes(c.comp)}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(r.xMax - 92, y + 9, 84, 34), on ? "入れた" : "入れる", 13, !on))
                    {
                        if (on) btPick.Remove(c.k); else if (btPick.Count < bx.slots) btPick.Add(c.k); else Toast("弁当箱がいっぱいです");
                    }
                    y += 58;
                }
                // 棚
                y += 6; Ui.Text(new Rect(x, y, w, 22), $"お弁当棚（{B.shelf.Count}/{Bento.Shelf}）", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;
                Ui.Text(new Rect(x, y, w, 36), "お昼（11〜14時）に通りがかりの人が買っていきます。売れ残りは次の日に片付けます。", 12, Ui.Muted); y += 40;
                if (B.shelf.Count == 0) { Ui.Text(new Rect(x, y, w, 22), "まだありません", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26; }
                float cw = (w - 12) / 3;
                for (int i = 0; i < B.shelf.Count; i++)
                {
                    var it = B.shelf[i]; var r = new Rect(x + (i % 3) * (cw + 6), y + (i / 3) * 70, cw, 64);
                    Ui.Box(r, Ui.Hex("#22170c"), Ui.Hex("#6f5222"), 1);
                    float hw = (cw - 12) / Math.Max(1, it.hues.Count);
                    for (int k = 0; k < it.hues.Count; k++) Ui.Fill(new Rect(r.x + 6 + k * hw, r.y + 6, hw - 2, 12), BtHueCol(it.hues[k]));
                    Ui.Text(new Rect(r.x + 6, r.y + 20, cw - 12, 20), it.name, FitFont(it.name, cw - 12, 12), Ui.Ink, TextAnchor.MiddleLeft, false);
                    bool fit = B.order != null && B.order.kind != null && B.order.kind != "office" && Bento.Fits(B.order.kind, it);
                    Ui.Text(new Rect(r.x + 6, r.y + 40, cw - 12, 20), $"{it.score}点・{State.Yen(it.price)}" + (fit ? "<color=#9fe0a0>・向き</color>" : ""), 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                }
                y += (B.shelf.Count + 2) / 3 * 70;
                return y - rr.y + 10;
            });
        }

        /// <summary>料理日記（diary.js）</summary>
        void DiarySheet()
        {
            var S = State.S;
            Sheet("料理日記", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width; var D = Diary.St(S);
                Ui.Text(new Rect(x, y, w, 20), "作った料理と思い出が、日付ごとに残ります", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26;
                float cw = (w - 12) / 3; int best = D.list.Count > 0 ? D.list.Max(e => e.score) : 0;
                var chips = new[] { ($"{D.list.Count}", "品"), ($"{best}", "最高点"), ($"{D.memo.Count}", "思い出") };
                for (int i = 0; i < 3; i++)
                {
                    var r = new Rect(x + i * (cw + 6), y, cw, 50); Ui.Box(r, Ui.Hex("#22170c"), Ui.Hex("#6f5222"), 1);
                    Ui.Text(new Rect(r.x, r.y + 3, r.width, 26), chips[i].Item1, 20, Ui.Gold2, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(r.x, r.y + 28, r.width, 18), chips[i].Item2, 11, Ui.Muted, TextAnchor.MiddleCenter, false);
                }
                y += 60;
                Ui.Text(new Rect(x, y, w, 22), "上達のグラフ（日ごとの最高点）", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                var pts = Diary.Best(S);
                if (pts.Count < 2) { Ui.Text(new Rect(x, y, w, 22), "2日以上料理を作ると、上達のグラフが出ます", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30; }
                else
                {
                    var g = new Rect(x, y, w, 130); Ui.Box(g, Ui.Hex("#1d140c"), Ui.Hex("#4d3720"), 1);
                    float gx = g.x + 30, gw = g.width - 44, gy = g.y + 10, gh = g.height - 34;
                    foreach (var v in new[] { 0, 50, 100 }) { float ly = gy + gh - v / 100f * gh; Ui.Fill(new Rect(gx, ly, gw, 1), new Color(1, .86f, .63f, .15f)); Ui.Text(new Rect(g.x + 2, ly - 9, 26, 18), v.ToString(), 9, Ui.Muted, TextAnchor.MiddleRight, false); }
                    Vector2 P(int i) => new Vector2(gx + i * gw / (pts.Count - 1), gy + gh - pts[i].best / 100f * gh);
                    for (int i = 0; i < pts.Count; i++)
                    {
                        var p = P(i);
                        if (i > 0) { var q = P(i - 1); int steps = (int)Mathf.Max(2, Vector2.Distance(p, q) / 2); for (int k = 0; k <= steps; k++) { var m = Vector2.Lerp(q, p, k / (float)steps); Ui.Fill(new Rect(m.x - 1.2f, m.y - 1.2f, 2.4f, 2.4f), Ui.Hex("#f2b552")); } }
                        Ui.Fill(new Rect(p.x - 3, p.y - 3, 6, 6), Ui.Hex("#ffd98a"));
                        Ui.Text(new Rect(p.x - 14, g.yMax - 22, 28, 18), pts[i].d.ToString(), 9, Ui.Muted, TextAnchor.MiddleCenter, false);
                    }
                    y += 138;
                }
                var days = D.list.Select(e => e.d).Concat(D.memo.Select(m => m.d)).Distinct().OrderByDescending(d => d).ToList();
                if (days.Count == 0) { Ui.Text(new Rect(x, y, w, 40), "まだ何も書かれていません。料理を完成させると、ここに残ります。", 12, Ui.Muted); y += 44; }
                foreach (var d in days.Take(30))
                {
                    y += 6; Ui.Text(new Rect(x, y, w, 24), $"{d}日目", 15, Ui.Gold2, TextAnchor.MiddleLeft, false); Ui.Fill(new Rect(x, y + 25, w, 1), Ui.Hex("#4d3720")); y += 30;
                    foreach (var m in D.memo.Where(m => m.d == d))
                    {
                        string t = "★ " + m.text; float th = Ui.TextH(t, w - 16, 12) + 8; var r = new Rect(x, y, w, th);
                        Ui.Fill(r, new Color(.95f, .71f, .32f, .12f)); Ui.Text(new Rect(x + 8, y + 3, w - 16, th - 4), t, 12, Ui.Hex("#ffe2a0")); y += th + 4;
                    }
                    foreach (var e in D.list.Where(e => e.d == d).Reverse())
                    {
                        var r = new Rect(x, y, w, 52); Ui.Box(r, Ui.Hex("#22170c"), Ui.Hex("#4d3720"), 1);
                        var R = e.match != null && Db.RecipeOf.ContainsKey(e.match) ? Db.RecipeOf[e.match] : null;
                        var pic = new Rect(x + 6, y + 6, 56, 40);
                        if (R != null) DishPic(pic, R, false); else { Ui.Fill(pic, Ui.Hex("#1a110a")); Ui.Text(pic, "料理", 11, Ui.Muted, TextAnchor.MiddleCenter, false); }
                        Ui.Text(new Rect(x + 70, y + 4, w - 140, 24), e.name, FitFont(e.name, w - 140, 13), Ui.Ink, TextAnchor.MiddleLeft, false);
                        string sub = $"{Bento.Clock(e.t % 1440)}・{e.W}g" + (string.IsNullOrEmpty(e.to) ? "" : "・" + e.to);
                        Ui.Text(new Rect(x + 70, y + 27, w - 140, 20), sub, FitFont(sub, w - 140, 11), Ui.Muted, TextAnchor.MiddleLeft, false);
                        int ix = D.list.IndexOf(e); var prev = D.list.Take(Math.Max(0, ix)).LastOrDefault(p => e.match != null ? p.match == e.match : p.name == e.name);
                        Ui.Text(new Rect(r.xMax - 76, y + 2, 70, 28), $"{e.score}点", 15, e.score >= 80 ? Ui.Gold2 : Ui.Ink, TextAnchor.MiddleRight, false);
                        if (prev != null) { int df = e.score - prev.score; Ui.Text(new Rect(r.xMax - 106, y + 28, 100, 20), $"前回より{(df > 0 ? "+" : "")}{df}", 10, df > 0 ? Ui.Hex("#9fe0a0") : df < 0 ? Ui.Hex("#ef9a7a") : Ui.Muted, TextAnchor.MiddleRight, false); }
                        y += 56;
                        if (R != null)
                        {   // もう一度作る・献立に入れる
                            if (Ui.Button(new Rect(x + w - 236, y, 112, 30), "もう一度作る", 12)) { StartGuide(new GuideRef { type = "builtin", bid = R.id }); return y - rr.y; }
                            if (Ui.Button(new Rect(x + w - 118, y, 118, 30), "献立に入れる", 12)) { var m = Plan.Add(S, R.id); if (m != null) Toast(m); State.Save(); }
                            y += 36;
                        }
                    }
                }
                return y - rr.y + 10;
            });
        }

        /// <summary>ホームの「料理日記」「お弁当」</summary>
        float DiaryHubButtons(float x, float y, float w)
        {
            var S = State.S; float bw = (w - 16) / 3; var D = Diary.St(S); var B = Bento.St(S); var P = Plan.St(S);
            if (Ui.Button(new Rect(x, y, bw, 56), $"今日の献立\n<size=11>{(P.items.Count > 0 ? $"{P.items.Count}品・あと{Plan.Left(S)}品" : "作りたい料理")}</size>", 14)) PlanSheet();
            if (Ui.Button(new Rect(x + bw + 8, y, bw, 56), $"料理日記\n<size=11>{D.list.Count}品・思い出{D.memo.Count}</size>", 14)) DiarySheet();
            if (Ui.Button(new Rect(x + 2 * (bw + 8), y, bw, 56), $"お弁当\n<size=11>棚{B.shelf.Count}/{Bento.Shelf}{(B.order != null ? "・注文" : "")}</size>", 14)) BentoSheet();
            return y + 64;
        }
    }
}
