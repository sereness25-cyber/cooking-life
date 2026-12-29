// 料理コンテストをわかりやすく（ブラウザ版 contest3.js）：ようす・おすすめ・エントリー前の確認・結果のアドバイス
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        // これまでの成績（Unity 版は保存しない）
        static readonly List<(string id, string name, int rank)> ct3Hist = new List<(string, string, int)>();
        static readonly Dictionary<string, string> Ct3Tip = new Dictionary<string, string> { { "taste", "塩・しょうゆ・だしで味を整え、味見をしよう" }, { "texture", "火を通しすぎない・切り方の大きさをそろえよう" }, { "aroma", "香味野菜や焼き色で香りを出そう" }, { "look", "盛り付け・ソース・彩りに気を配ろう" }, { "tech", "切り方をそろえ、火加減を正確にしよう" }, { "creat", "定番に食材や調味料を足してアレンジしよう" } };
        static List<string> Ct3Top(ContestDef c) => c.w.OrderByDescending(kv => kv.Value).Take(2).Select(kv => SubName.TryGetValue(kv.Key, out var n) ? n : kv.Key).ToList();
        static string Ct3Prizes(ContestDef c) => string.Join("・", c.prize.Take(3).Select((p, i) => $"{i + 1}位 {State.Yen(p)}"));
        static int Ct3Best(string id) { var h = ct3Hist.Where(x => x.id == id).ToList(); return h.Count > 0 ? h.Min(x => x.rank) : 0; }
        static string Ct3Medal(string id) { int b = Ct3Best(id); return b == 0 ? "" : b == 1 ? "  <color=#f2b552>優勝</color>" : $"  <color=#f2b552>最高{b}位</color>"; }

        float Ct3Card(State S, float x, float y, float w)
        {
            var cur = S.contest != null ? Contest.Of(S.contest) : null;
            string head, title, body; string b1, b2 = null; Action a1, a2 = null;
            string rec = $"優勝 {S.wins}回・出場 {ct3Hist.Count}回" + (ct3Hist.Count > 0 ? $"・前回 {ct3Hist[ct3Hist.Count - 1].rank}位（{ct3Hist[ct3Hist.Count - 1].name}）" : "");
            if (cur != null)
            {
                string st = cur.drink ? "カフェ・バー" : "キッチン";
                head = "出場中"; title = cur.name;
                body = $"1. {st}で料理を作る" + (cur.reqText != null ? $"（条件：{cur.reqText}）" : "") + "\n2. できたら完成画面で「出品する」\n3. 3人の審査員が採点 → 順位と賞金\nこの大会は <color=#f2b552>" + string.Join("・", Ct3Top(cur)) + "</color> の点が高い。" + (cur.qual ? "食材の品質も審査されます。" : "");
                b1 = st + "へ"; a1 = () => Go(cur.drink ? "cafe" : "kitchen");
                b2 = "棄権する"; a2 = () => Ask($"{cur.name}を棄権しますか？参加費は戻りません。", "棄権する", () => { S.contest = null; State.Save(); });
            }
            else
            {
                var L = Db.Contests.Where(c => (c.need <= 0 || S.dishes >= c.need) && S.money >= c.fee && !c.drink).ToList();
                var r = L.Where(c => Ct3Best(c.id) != 1).OrderBy(c => c.fee).FirstOrDefault() ?? L.FirstOrDefault();
                if (r == null) { head = "コンテストのようす"; title = "今は出られる大会がありません"; body = "参加費が足りないか、料理の数が足りません。\n" + rec; b1 = null; a1 = null; }
                else { head = "おすすめの大会"; title = r.name; body = $"{r.desc}。参加費 {State.Yen(r.fee)}・優勝 {State.Yen(r.prize.Count > 0 ? r.prize[0] : 0)}。" + (r.reqText != null ? $"条件：{r.reqText}。" : "") + "\n" + rec; b1 = "エントリー"; a1 = () => Ct3Entry(r); }
            }
            float bw = b1 != null ? w * .32f : 0, dw = w - bw - (b1 != null ? 34 : 24); float bh = Ui.TextH(body, dw, 12) + 4;
            float hgt = Math.Max(8 + 18 + 26 + bh + 8, b2 != null ? 112 : 70);
            var rr = new Rect(x, y, w, hgt); Ui.Box(rr, Ui.Hex("#2e2114"), cur != null ? Ui.Accent : Ui.Gold, 2);
            Ui.Text(new Rect(x + 12, y + 8, dw, 18), head, 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 26, dw, 26), title, FitFont(title, dw, 16), Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 52, dw, bh), body, 12, Ui.Muted);
            if (b1 != null && Ui.Button(new Rect(x + w - bw - 10, y + 10, bw, 44), b1, FitFont(b1, bw, 14), true)) a1();
            if (b2 != null && Ui.Button(new Rect(x + w - bw - 10, y + 60, bw, 40), b2, 13)) a2();
            return hgt + 10;
        }

        void Ct3Entry(ContestDef c)
        {
            var S = State.S; if (S.money < c.fee) { Toast("参加費が足りません"); return; }
            string st = c.drink ? "カフェ・バー" : "キッチン";
            var lines = new List<(string, string)> { ("参加費", $"{State.Yen(c.fee)}（棄権しても戻りません）"), ("賞金", Ct3Prizes(c)), ("重視", string.Join("・", Ct3Top(c)) + (c.qual ? "・食材の品質" : "")) };
            if (c.reqText != null) lines.Add(("条件", c.reqText + "（満たさないと減点）"));
            lines.Add(("流れ", $"{st}で作る → 完成画面の「出品する」 → 3人が採点"));
            Sheet("エントリー：" + c.name, a =>
            {
                float x = a.x, w = a.width, y = 0;
                foreach (var (k, v) in lines) { float h = Ui.TextH(v, w - 70, 13) + 4; Ui.Text(new Rect(x, y, 64, 22), k, 12, Ui.Muted, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + 68, y + 1, w - 70, h), v, 13, Ui.Ink); y += Math.Max(26, h + 4); }
                y += 6; float bw = (w - 10) / 2;
                if (Ui.Button(new Rect(x, y, bw, 48), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + bw + 10, y, bw, 48), $"エントリー（{State.Yen(c.fee)}）", 14, true))
                {
                    CloseSheet(); S.money -= c.fee; S.contest = c.id; State.Save(); Toast($"{c.name}にエントリー！"); Go(c.drink ? "cafe" : "kitchen");
                }
                return y + 56;
            });
        }

        /// <summary>結果：項目ごとの点（★は配点が高いところ）と、次に上げるとよいところ</summary>
        float Ct3Result(ContestResult res, DishEval ev, float x, float y, float w)
        {
            var c = res.c; float y0 = y;
            var max = new (string k, double m, double v)[] { ("taste", 30, ev.taste), ("texture", 20, ev.texture), ("aroma", 15, ev.aroma), ("look", 15, ev.look), ("tech", 15, ev.tech), ("creat", 5, ev.creat) };
            double W(string k) => c.w.TryGetValue(k, out var v) ? v : 1;
            var weak = max.OrderBy(t => (t.v / t.m - 1) * W(t.k)).First().k;
            foreach (var t in max)
            {
                int v = (int)Math.Round(t.v / t.m * 100); bool wk = t.k == weak;
                Ui.Text(new Rect(x, y, 70, 20), SubName[t.k] + (W(t.k) >= 1.3 ? "★" : ""), 12, wk ? Ui.Hex("#ff9a88") : Ui.Muted, TextAnchor.MiddleLeft, false);
                var bar = new Rect(x + 74, y + 7, w - 74 - 44, 7); Ui.Fill(bar, Ui.Hex("#160e09")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * Mathf.Clamp01(v / 100f), bar.height), wk ? Ui.Hot : Ui.Ok);
                Ui.Text(new Rect(x + w - 40, y, 40, 20), v.ToString(), 12, wk ? Ui.Hex("#ff9a88") : Ui.Muted, TextAnchor.MiddleRight, false);
                y += 22;
            }
            Ui.Text(new Rect(x, y, w, 18), "★は、この大会で重く見られるところ", 10, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
            string tip = $"次は<color=#f2b552>{SubName[weak]}</color>を上げよう：{Ct3Tip[weak]}"; float th = Ui.TextH(tip, w - 20, 13) + 10;
            var tr = new Rect(x, y, w, th); Ui.Box(tr, new Color(.95f, .71f, .32f, .12f), new Color(.95f, .71f, .32f, .4f), 1);
            Ui.Text(new Rect(x + 10, y + 5, w - 20, th - 10), tip, 13, Ui.Ink); y += th + 8;
            return y - y0;
        }
    }
}
