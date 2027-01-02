// レシピガイド（ブラウザ版 ui.js の guideData・buyMissing と、キッチン上の「レシピガイド」）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        class GuideIng { public string label, cut; public bool ok; public string[] ids; public double need; }   // cut：合う切り方（recipecut.js）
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
                        cut = n.c != null ? Eval.CutLabel(n.c) : null,
                        ok = free || n.ids.Any(id => GuideHave(S, id) >= need * .999)
                    };
                }).ToList();
                return (S.discovered.ContainsKey(r.id) ? r.name : "？？？（まだ作っていない料理）", ShopLv.RecipeOpen(S, r.id) || C1.On ? r.steps : new List<string>(), ings);   // レシピがないと手順は見られない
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
        void StartGuide(GuideRef g)
        {
            if (g != null && g.type == "builtin" && !ShopLv.RecipeOpen(State.S, g.bid)) { Toast($"「{Db.RecipeOf[g.bid].name}」は店のレベル Lv{ShopLv.RecipeLv(g.bid)} で作れるようになります"); return; }
            State.S.guide = g; CloseSheet(); Go("kitchen"); Toast("レシピガイドを表示しました（キッチンの上）"); }
        /// <summary>キッチンの上の細い帯。押すと材料と手順を開く</summary>
        float GuideBar(float x, float y, float w)
        {
            var S = State.S; if (S.guide == null) return 0; var gd = GuideData(S); if (S.guide == null) return 0;
            int miss = gd.ings.Count(i => !i.ok);
            var r = new Rect(x, y, w, 40); Ui.Box(r, new Color(0.18f, 0.11f, 0.07f, 0.95f), Ui.Gold, 1.2f);
            float bw = 64;
            int okN = gd.ings.Count - miss;
            Ui.Text(new Rect(x + 8, y, w - bw * 3 - 20, 40), $"{gd.name}" + (GuideN(S) > 1 ? $"  <size=11>{GuideN(S)}人分</size>" : "") + $"  <size=11><color={(miss > 0 ? "#ffb08a" : "#9fe0a6")}>材料 {okN}/{gd.ings.Count}</color></size>", 13, Ui.Gold2, TextAnchor.MiddleLeft);
            if (!C1.On && Ui.Button(new Rect(x + w - bw * 3 - 8, y + 4, bw, 32), "買う", 12)) GuideBuyMissing();   // C-1グランプリは食材が用意してある
            if (Ui.Button(new Rect(x + w - bw * 2 - 4, y + 4, bw, 32), "材料・手順", 11)) GuideSheet();
            if (Ui.Button(new Rect(x + w - bw, y + 4, bw - 4, 32), "×", 13)) S.guide = null;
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
                // 材料：1つずつ縦に、そろっているかを ○ / × で（kfind.js）
                Line($"材料（{gd.ings.Count(i => i.ok)}/{gd.ings.Count} そろっている）", 13, Ui.Gold2);
                foreach (var gi in gd.ings)
                {
                    var names = (gi.ids ?? new string[0]).Select(id => Db.I(id) != null ? Db.I(id).name : id).ToList();
                    var am = System.Text.RegularExpressions.Regex.Match(gi.label ?? "", @"\s(\d[\d.]*g〜?|×\d+)$");
                    string main = names.Count > 2 ? $"{names[0]} など{names.Count}種のどれか" : string.Join(" か ", names);
                    string t = $"<color={(gi.ok ? "#8fd896" : "#ff9a7a")}>{(gi.ok ? "○" : "×")}</color>  <b>{main}{(gi.cut != null ? $"（{gi.cut}）" : "")}</b>" + (am.Success ? $"  <color=#e8cf9a>{am.Groups[1].Value}</color>" : "") + (gi.ok ? "" : "  <size=11><color=#ff9a7a>（ない）</color></size>");
                    float th = Ui.TextH(t, w - 16, 14) + 6;
                    if (names.Count > 2) th += Ui.TextH(string.Join("・", names), w - 30, 11) + 2;
                    Ui.Fill(new Rect(x, y, w, th + 4), new Color(1, 1, 1, .04f));
                    Ui.Text(new Rect(x + 8, y + 2, w - 16, Ui.TextH(t, w - 16, 14) + 4), t, 14, Ui.Ink);
                    if (names.Count > 2) Ui.Text(new Rect(x + 30, y + 2 + Ui.TextH(t, w - 16, 14) + 4, w - 30, th), string.Join("・", names), 11, Ui.Muted);
                    y += th + 8;
                }
                Line("手順", 13, Ui.Gold2);
                for (int i = 0; i < gd.steps.Count; i++) Line($"{i + 1}. {gd.steps[i]}", 14);
                y += 6; float bw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, bw, 46), "不足食材を購入", 14)) GuideBuyMissing();
                if (Ui.Button(new Rect(x + bw + 8, y, bw, 46), "閉じる", 15, true)) CloseSheet();
                return y + 54;
            });
        }
    }
}
