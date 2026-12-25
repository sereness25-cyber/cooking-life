// レシピガイド（ブラウザ版 ui.js の guideData・buyMissing と、キッチン上の「レシピガイド」）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    /// <summary>いま見ているレシピガイド（ブラウザ版 S.guide）。type は "mine"（マイレシピ uid）か "builtin"（定番料理 id）</summary>
    public class GuideRef { public string type, bid; public int id; }

    public partial class App
    {
        class GuideIng { public string label; public bool ok; public string[] ids; }
        static (string name, List<string> steps, List<GuideIng> ings) GuideData(State S)
        {
            var g = S.guide;
            if (g.type == "builtin")
            {
                Db.RecipeOf.TryGetValue(g.bid ?? "", out var r); if (r == null) { S.guide = null; return ("", new List<string>(), new List<GuideIng>()); }
                var all = S.board.Concat(S.bowl.pieces).Concat(S.pan.pieces).Concat(S.pot.pieces).ToList();
                var ings = r.need.Select(n => new GuideIng
                {
                    ids = n.ids,
                    label = string.Join("か", n.ids.Select(id => Db.I(id)?.name ?? id)) + (n.g >= 5 ? $" {n.g}g〜" : ""),
                    ok = n.ids.Any(id => (Db.I(id)?.free ?? false) || S.InvAmt(id) > 0 || all.Any(p => p.comp.ContainsKey(id)))
                }).ToList();
                return (S.discovered.ContainsKey(r.id) ? r.name : "？？？（未発見の料理）", r.steps, ings);
            }
            var m = S.recipes.FirstOrDefault(x => x.uid == g.id); if (m == null) { S.guide = null; return ("", new List<string>(), new List<GuideIng>()); }
            return (m.name, m.steps.Take(14).ToList(), m.ings.Where(i => !(Db.I(i.id)?.free ?? false)).Select(i => new GuideIng
            {
                ids = new[] { i.id }, label = $"{Db.I(i.id)?.name ?? i.id} {Math.Round(i.g, 1)}g", ok = S.InvAmt(i.id) > 0
            }).ToList());
        }
        /// <summary>足りない食材をスーパーの値段で1パックずつ買う（ブラウザ版 buyMissing）</summary>
        void GuideBuyMissing()
        {
            var S = State.S; var gd = GuideData(S); var sup = Db.ShopOf("super"); int cost = 0; var items = new List<(Ing I, int pr)>();
            foreach (var i in gd.ings) if (!i.ok)
            {
                var I = Db.I(i.ids[0]); if (I == null || I.free || I.tier > 5) continue;
                int pr = (int)Math.Round(I.price * S.PriceMul(I, sup), MidpointRounding.AwayFromZero); cost += pr; items.Add((I, pr));
            }
            if (items.Count == 0) { Toast("不足している食材はありません"); return; }
            if (S.money < cost) { Toast("所持金が足りません"); return; }
            foreach (var (I, pr) in items) { S.money -= pr; S.InvAdd(I.id, I.buyQty, 2, 95); }
            S.min += 20; Toast($"{string.Join("・", items.Select(t => t.I.name))}を購入（{State.Yen(cost)}）");
        }
        void StartGuide(GuideRef g) { State.S.guide = g; CloseSheet(); Go("kitchen"); Toast("レシピガイドを表示しました（キッチンの上）"); }
        /// <summary>キッチンの上の細い帯。押すと材料と手順を開く</summary>
        float GuideBar(float x, float y, float w)
        {
            var S = State.S; if (S.guide == null) return 0; var gd = GuideData(S); if (S.guide == null) return 0;
            int miss = gd.ings.Count(i => !i.ok);
            var r = new Rect(x, y, w, 40); Ui.Box(r, new Color(0.18f, 0.11f, 0.07f, 0.95f), Ui.Gold, 1.2f);
            float bw = 64;
            Ui.Text(new Rect(x + 8, y, w - bw * 3 - 20, 40), $"ガイド：{gd.name}" + (miss > 0 ? $"  <size=11><color=#e8b04a>不足{miss}</color></size>" : ""), 13, Ui.Gold2, TextAnchor.MiddleLeft, false);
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
