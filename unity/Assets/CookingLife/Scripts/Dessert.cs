// デザート台（ブラウザ版 sweets.js の後半）：皿の画面で「絞る」「のせる」「ふる」。見た目の点が上がる
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static class Dessert
    {
        public static readonly string[] PipeIds = { "cream", "chocolate", "anko", "tsubuan", "kuromitsu", "honey" };
        public static readonly (string id, string name, string col)[] Dust = { ("sugar", "粉砂糖", "#fbfaf6"), ("cocoa", "ココア", "#5a3220"), ("matcha", "抹茶", "#6a9a3a"), ("kinako", "きな粉", "#d9b36a") };
        public static bool On => Equip2.Has("dessert");
        /// <summary>見た目の点：絞った +1・のせた +1・ふった +0.5（ブラウザ版 dessertLook）</summary>
        /// <summary>飾りの種類の数（絞る・のせる・ふる。sweets2.js の decoKinds）</summary>
        public static int Kinds(PlateState L) => L == null ? 0 : (L.decoPipe ? 1 : 0) + (L.decoTop > 0 ? 1 : 0) + (L.decoDust ? 1 : 0);
        public static double Look(PlateState L) => L == null ? 0 : (L.decoPipe ? 1 : 0) + (L.decoTop > 0 ? 1 : 0) + (L.decoDust ? .5 : 0);
        public static List<Cook.SauceSrc> PipeSources()
        {
            var S = State.S;
            return PipeIds.Where(id => Db.I(id) != null && S.InvAmt(id) > 0).Select(id => new Cook.SauceSrc { id = "inv:" + id, name = $"{Db.I(id).name}（在庫{Math.Round(S.InvAmt(id))}g）", inv = id }).ToList();
        }
        public static List<Ing> Tops() => Db.IngList.Where(I => (I.prof == "fruit" || I.id == "marron") && State.S.InvAmt(I.id) > 0).ToList();
        static string HexOf(double[] c) => "#" + string.Concat(c.Take(3).Select(v => ((int)Math.Round(v)).ToString("x2")));
        /// <summary>絞り終わった線に、ぽってりした粒を並べる</summary>
        public static void AfterPipe(Sauce s)
        {
            var L = Cook.Plate; if (s == null || s.pts.Count < 2 || !L.sauces.Contains(s)) return;
            string col = HexOf(s.c); double acc = 0;
            for (int i = 1; i < s.pts.Count; i++)
            {
                double x0 = s.pts[i - 1][0], y0 = s.pts[i - 1][1], x1 = s.pts[i][0], y1 = s.pts[i][1];
                acc += Math.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0));
                if (acc >= 6) { acc = 0; L.specks.Add(new Speck { x = x1, y = y1, r = 3.4, c = col }); L.specks.Add(new Speck { x = x1 - .9, y = y1 - 1, r = 1.1, c = "#fff6ea" }); }
            }
            L.decoPipe = true; State.S.LogStep("デザート台で絞る");
        }
        /// <summary>果物などを1つ、皿の真ん中あたりにのせる</summary>
        public static string Top(string id)
        {
            var I = Db.I(id); if (I == null) return null;
            int b0 = Kitchen.Board.Count; Kitchen.TakeToBoard(id, I.ByWeight ? 15 : 1);
            var add = Kitchen.Board.Skip(b0).ToList(); if (add.Count == 0) return $"{I.name}がありません";
            var R = new Random(Kitchen.Rng.Next()); var L = Cook.Plate;
            foreach (var p in add) { Kitchen.Board.Remove(p); p.x = (R.NextDouble() - .5) * 50; p.y = (R.NextDouble() - .5) * 50; L.pieces.Add(p); }
            L.decoTop++; return $"{I.name}をのせた";
        }
        /// <summary>茶こしで粉を1gふる</summary>
        public static string DustOn(string id, string col)
        {
            var L = Cook.Plate; var S = State.S;
            if (L.pieces.Count == 0 && L.pool.w < 1) return "皿が空です";
            if (S.InvAmt(id) < .5) return $"{Db.I(id)?.name ?? id}がありません";
            Cook.AddSeasoning(id, 1, "plate", null);
            var R = new Random(Kitchen.Rng.Next());
            for (int i = 0; i < 90; i++) { double a = R.NextDouble() * 6.283, r = Math.Sqrt(R.NextDouble()) * 60; L.specks.Add(new Speck { x = Math.Cos(a) * r, y = Math.Sin(a) * r, r = .5 + R.NextDouble() * .5, c = col }); }
            L.decoDust = true; S.LogStep($"デザート台で{Db.I(id).name}をふる");
            return (id == "sugar" ? "粉砂糖" : Db.I(id).name) + "をふった";
        }
    }
}
