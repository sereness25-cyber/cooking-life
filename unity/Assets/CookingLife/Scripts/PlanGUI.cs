using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        bool planAdding; string planQ = "";
        /// <summary>献立の料理を全部作るのに足りない材料（同じ材料はまとめる。plan.js の planNeed）</summary>
        (List<string> miss, List<(Offer o, int n)> buy, bool ng, int cost) PlanNeed(State S, IEnumerable<PlanItem> items)
        {
            var tot = new Dictionary<string, (List<string> ids, double g)>();
            foreach (var it in items)
            {
                if (it.done || !Db.RecipeOf.TryGetValue(it.rid, out var r)) continue;
                foreach (var n in r.need) { string key = string.Join("|", n.ids); double g = (n.g > 0 ? n.g : 1) * Math.Max(1, it.n); tot[key] = tot.TryGetValue(key, out var v) ? (v.ids, v.g + g) : (n.ids.ToList(), g); }
            }
            var miss = new List<string>(); var buy = new List<(Offer, int)>(); bool ng = false;
            foreach (var kv in tot)
            {
                var ids = kv.Value.ids.Where(i => Db.I(i) != null).ToList(); if (ids.Count == 0 || ids.Any(i => Db.I(i).free)) continue;
                double g = kv.Value.g; if (ids.Any(i => Db.I(i).Grams(S.InvAmt(i)) >= g * .999)) continue;
                var opts = ids.Select(i => Sh3Best(S, Db.I(i))).Where(o => o != null).OrderBy(o => o.price).ToList();
                if (opts.Count == 0) { ng = true; miss.Add(Db.I(ids[0]).name); continue; }
                var o = opts[0]; double per = o.I.Grams(o.I.buyQty); int k = Math.Max(1, (int)Math.Ceiling((g - o.I.Grams(S.InvAmt(o.I.id))) / Math.Max(1, per)));
                buy.Add((o, k)); miss.Add(o.I.name);
            }
            return (miss, buy, ng, buy.Sum(b => b.Item1.price * b.Item2));
        }
        void PlanCook(PlanItem it) { StartGuide(new GuideRef { type = "builtin", bid = it.rid, n = it.n > 1 ? it.n : 0 }); }
        void PlanSheet(bool adding = false)
        {
            planAdding = adding; var S = State.S;
            Sheet("今日の献立", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width; var P = Plan.St(S);
                if (planAdding)
                {
                    if (Ui.Button(new Rect(x, y, 120, 36), "< 献立へ", 13)) planAdding = false;
                    planQ = Field(new Rect(x + 128, y, w - 128, 36), planQ, "料理の名前で探す"); y += 44;
                    var known = Db.Recipes.Where(r => S.discovered.ContainsKey(r.id)).ToList();
                    var genres = known.Select(r => r.genre).Distinct().ToList();
                    float gx = x; foreach (var g in genres) { float gw = 14 * g.Length + 22; if (gx + gw > x + w) { gx = x; y += 36; } if (Tab(new Rect(gx, y, gw, 30), g, planQ == g, 12)) planQ = planQ == g ? "" : g; gx += gw + 4; }
                    y += 38;
                    string q = (planQ ?? "").Trim();
                    var list = (q == "" ? known : known.Where(r => r.name.Contains(q) || r.genre == q)).Take(80).ToList();
                    if (known.Count == 0) { Ui.Text(new Rect(x, y, w, 40), "まだ作ったことのある料理がありません。料理を作ると、ここから献立に入れられます。", 12, Ui.Muted); y += 44; }
                    foreach (var r in list)
                    {
                        bool inP = P.items.Any(z => z.rid == r.id && !z.done); var d = Sh3Need(S, r); var b = new Rect(x, y, w, 60);
                        Ui.Box(b, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .4f), 1);
                        DishPic(new Rect(x + 6, y + 8, 54, 44), r, false);
                        float tw = w - 66 - 96;
                        Ui.Text(new Rect(x + 66, y + 4, tw, 24), r.name, FitFont(r.name, tw, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
                        string sub = r.genre + (S.discovered[r.id] > 0 ? $"・最高 {S.discovered[r.id]}点" : "") + "・" + (d.miss.Count > 0 ? "足りない：" + string.Join("・", d.miss.Take(2)) : "今ある材料で作れる");
                        Ui.Text(new Rect(x + 66, y + 30, tw, 22), sub, FitFont(sub, tw, 11), Ui.Muted, TextAnchor.MiddleLeft, false);
                        if (Ui.Button(new Rect(b.xMax - 88, y + 12, 80, 36), inP ? "入れた" : "入れる", 13, !inP, !inP)) { var m = Plan.Add(S, r.id); if (m != null) Toast(m); State.Save(); }
                        y += 66;
                    }
                    return y - rr.y + 10;
                }
                Ui.Text(new Rect(x, y, w, 20), "作りたい料理を入れて、材料をまとめて買う", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26;
                if (P.items.Count == 0) { Ui.Text(new Rect(x, y, w, 40), "献立はまだ空です。「＋ 料理を足す」から、今日作りたい料理を入れよう。", 12, Ui.Muted); y += 44; }
                for (int i = 0; i < P.items.Count; i++)
                {
                    var it = P.items[i]; if (!Db.RecipeOf.TryGetValue(it.rid, out var r)) continue;
                    var b = new Rect(x, y, w, 84); Ui.Box(b, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, it.done ? .25f : .5f), 1.2f);
                    DishPic(new Rect(x + 6, y + 10, 60, 48), r, false);
                    float tw = w - 72 - 96;
                    Ui.Text(new Rect(x + 72, y + 4, tw, 24), (it.done ? "[済] " : "") + r.name, FitFont(r.name, tw, 14), it.done ? Ui.Muted : Ui.Ink, TextAnchor.MiddleLeft, false);
                    if (it.done) Ui.Text(new Rect(x + 72, y + 30, tw, 22), $"できた（{it.score}点）", 12, Ui.Hex("#9fe0a0"), TextAnchor.MiddleLeft, false);
                    else
                    {
                        var one = PlanNeed(S, new[] { it });
                        string sub = one.miss.Count > 0 ? $"<color=#ef9a7a>足りない：{string.Join("・", one.miss.Take(3))}</color>" : "<color=#9fe0a0>今ある材料で作れる</color>";
                        Ui.Text(new Rect(x + 72, y + 28, tw, 22), sub, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                        if (Ui.Button(new Rect(x + 72, y + 52, 30, 26), "-", 13)) { it.n = Math.Max(1, it.n - 1); State.Save(); }
                        Ui.Text(new Rect(x + 104, y + 52, 60, 26), $"{Math.Max(1, it.n)}人分", 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
                        if (Ui.Button(new Rect(x + 166, y + 52, 30, 26), "+", 13)) { it.n = Math.Min(8, Math.Max(1, it.n) + 1); State.Save(); }
                        if (Ui.Button(new Rect(b.xMax - 88, y + 8, 80, 34), "作る", 14, true)) { PlanCook(it); return y - rr.y; }
                    }
                    if (Ui.Button(new Rect(b.xMax - 88, y + 46, 80, 30), "外す", 12)) { P.items.RemoveAt(i); State.Save(); return y - rr.y; }
                    y += 90;
                }
                if (Ui.Button(new Rect(x, y, w, 42), "＋ 料理を足す", 15)) planAdding = true;
                y += 50;
                if (P.items.Any(z => !z.done))
                {
                    var nd = PlanNeed(S, P.items);
                    string t = nd.buy.Count > 0 ? $"{string.Join("・", nd.miss)}（{State.Yen(nd.cost)}）" : nd.ng ? "今は買えるお店が開いていない材料があります：" + string.Join("・", nd.miss) : "足りない材料はありません";
                    float th = Ui.TextH(t, w - 20, 12) + 4; var b = new Rect(x, y, w, th + 82);
                    Ui.Box(b, Ui.Hex("#3a2612"), Ui.Hex("#f2b552"), 2);
                    Ui.Text(new Rect(x + 10, y + 6, w - 20, 22), "まとめて買う", 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 30, w - 20, th), t, 12, Ui.Ink);
                    if (Ui.Button(new Rect(x + 10, y + 34 + th, w - 20, 40), "カートに入れて店へ", 15, true, nd.buy.Count > 0))
                    { foreach (var bb in nd.buy) { cart.TryGetValue(bb.o.Key, out var c); SetCart(bb.o, Math.Max(c.n, bb.n)); } CloseSheet(); Toast($"{string.Join("・", nd.miss)}をカートに入れた"); Go("shop"); }
                    y += b.height + 8;
                }
                return y - rr.y + 10;
            });
        }
        /// <summary>図鑑の「今日の献立」ボタン</summary>
        float PlanButton(float x, float y, float w)
        {
            if (Ui.Button(new Rect(x, y, w, 40), $"今日の献立（{Plan.Left(State.S)}品）", 15)) PlanSheet();
            return 46;
        }
    }
}
