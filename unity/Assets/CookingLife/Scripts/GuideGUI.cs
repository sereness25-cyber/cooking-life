// レシピガイド（ブラウザ版 ui.js の guideData・buyMissing と、キッチン上の「レシピガイド」）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        class GuideIng { public string label; public bool ok; public string[] ids; public double need; }
        static int GuideN(State S) => S.guide != null && S.guide.n > 1 ? S.guide.n : 1;
        /// <summary>今ある量（g）：在庫（傷んだもの以外）＋キッチンの機材にあるもの（batch.js batchHaveG）</summary>
        static double GuideHave(State S, string id)
        {
            double k = 0; foreach (var p in S.board.Concat(S.bowl.pieces).Concat(S.pan.pieces).Concat(S.pot.pieces).Concat(S.plate.pieces)) if (p.comp.TryGetValue(id, out var v)) k += v;
            return CanCook.Have(S, id) + k;
        }
        static (string name, List<string> steps, List<GuideIng> ings) GuideData(State S)
        {
            var g = S.guide; int N = GuideN(S);
            if (g.type == "builtin")
            {
                Db.RecipeOf.TryGetValue(g.bid ?? "", out var r); if (r == null) { S.guide = null; return ("", new List<string>(), new List<GuideIng>()); }
                var ings = r.need.Select(n =>
                {
                    double need = (n.g > 0 ? n.g : 1) * N; bool free = n.ids.Any(id => Db.I(id)?.free ?? false);
                    return new GuideIng
                    {
                        ids = n.ids, need = need,
                        label = string.Join("か", n.ids.Select(id => Db.I(id)?.name ?? id)) + (n.g >= 5 ? $" {Math.Round(n.g * N, MidpointRounding.AwayFromZero)}g〜" : N > 1 ? $" ×{N}" : ""),
                        ok = free || n.ids.Any(id => GuideHave(S, id) >= need * .999)
                    };
                }).ToList();
                return (S.discovered.ContainsKey(r.id) ? r.name : "？？？（未発見の料理）", r.steps, ings);
            }
            var m = S.recipes.FirstOrDefault(x => x.uid == g.id); if (m == null) { S.guide = null; return ("", new List<string>(), new List<GuideIng>()); }
            return (m.name, m.steps.Take(14).ToList(), m.ings.Where(i => !(Db.I(i.id)?.free ?? false)).Select(i => new GuideIng
            {
                ids = new[] { i.id }, need = i.g * N, label = $"{Db.I(i.id)?.name ?? i.id} {Math.Round(i.g * N, 1)}g", ok = GuideHave(S, i.id) >= i.g * N * .999
            }).ToList());
        }
        /// <summary>足りない量を、スーパーの値段でまとめて買う（batch.js buyMissing。何人分なら、その分）</summary>
        void GuideBuyMissing()
        {
            var S = State.S; var gd = GuideData(S); var sup = Db.ShopOf("super"); int cost = 0; var items = new List<(Ing I, int pr, int packs)>();
            foreach (var i in gd.ings) if (!i.ok)
            {
                var id = i.ids.FirstOrDefault(x => Db.I(x) != null && !Db.I(x).free && Db.I(x).tier <= 5 && Db.I(x).buyQty > 0); if (id == null) continue; var I = Db.I(id);
                double shortG = Math.Max(1, i.need - GuideHave(S, id)); double per = I.Grams(I.buyQty); int packs = Math.Max(1, (int)Math.Ceiling(shortG / Math.Max(1, per)));
                int pr = (int)Math.Round(I.price * S.PriceMul(I, sup), MidpointRounding.AwayFromZero) * packs; cost += pr; items.Add((I, pr, packs));
            }
            if (items.Count == 0) { Toast("不足している食材はありません"); return; }
            if (S.money < cost) { Toast($"所持金が足りません（{State.Yen(cost)}）"); return; }
            foreach (var (I, pr, packs) in items) { S.money -= pr; S.InvAdd(I.id, I.buyQty * packs, 2, 95); }
            S.min += 20; Toast($"{string.Join("・", items.Select(t => t.I.name + (t.packs > 1 ? "×" + t.packs : "")))}を購入（{State.Yen(cost)}）");
        }
        void StartGuide(GuideRef g) { State.S.guide = g; CloseSheet(); Go("kitchen"); Toast("レシピガイドを表示しました（キッチンの上）"); }
        /// <summary>キッチンの上の細い帯。押すと材料と手順を開く</summary>
        float GuideBar(float x, float y, float w)
        {
            var S = State.S; if (S.guide == null) return 0; var gd = GuideData(S); if (S.guide == null) return 0;
            int miss = gd.ings.Count(i => !i.ok);
            var r = new Rect(x, y, w, 40); Ui.Box(r, new Color(0.18f, 0.11f, 0.07f, 0.95f), Ui.Gold, 1.2f);
            float bw = 64;
            Ui.Text(new Rect(x + 8, y, w - bw * 3 - 20, 40), $"ガイド：{gd.name}" + (GuideN(S) > 1 ? $"  <size=11>{GuideN(S)}人分</size>" : "") + (miss > 0 ? $"  <size=11><color=#e8b04a>不足{miss}</color></size>" : ""), 13, Ui.Gold2, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(x + w - bw * 3 - 8, y + 4, bw, 32), "買う", 12)) GuideBuyMissing();
            if (Ui.Button(new Rect(x + w - bw * 2 - 4, y + 4, bw, 32), "手順", 12)) GuideSheet();
            if (Ui.Button(new Rect(x + w - bw, y + 4, bw - 4, 32), "終了", 12)) S.guide = null;
            return 46;
        }
        void GuideSheet()
        {
            Sheet("レシピガイド", a =>
            {
                var S = State.S; if (S.guide == null) { CloseSheet(); return 0; }
                var gd = GuideData(S); float x = a.x, w = a.width, y = 0;
                void Line(string t, int size = 14, Color? c = null) { float h = Ui.TextH(t, w, size) + 4; Ui.Text(new Rect(x, y, w, h), t, size, c ?? Ui.Ink); y += h + 4; }
                Line(gd.name, 17, Ui.Gold2);
                {   // 何人分（batch.js）
                    int N = GuideN(S); float nw = (w - 18) / 4;
                    for (int k = 1; k <= 4; k++) if (Tab(new Rect(x + (k - 1) * (nw + 6), y, nw, 34), $"{k}人分", N == k, 13)) { S.guide.n = k; State.Save(); }
                    y += 40;
                    if (N > 1) Line($"材料は{N}倍。できたら完成画面で「{N}人分に分ける」", 12, Ui.Muted);
                }
                Line("材料：" + string.Join("、", gd.ings.Select(i => i.ok ? i.label : $"<color=#e8b04a>{i.label}（なし）</color>")), 13);
                for (int i = 0; i < gd.steps.Count; i++) Line($"{i + 1}. {gd.steps[i]}", 14);
                y += 6; float bw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, bw, 46), "不足食材を購入", 14)) GuideBuyMissing();
                if (Ui.Button(new Rect(x + bw + 8, y, bw, 46), "閉じる", 15, true)) CloseSheet();
                return y + 54;
            });
        }
    }
}
