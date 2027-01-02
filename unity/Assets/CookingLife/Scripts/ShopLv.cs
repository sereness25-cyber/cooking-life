// 店のレベル（ブラウザ版 shoplv.js）：お客さんに出す・売れると経験値。レベルでレシピ（1レベル最大5品）と食材が解放される。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static class ShopLv
    {
        public static int Max = 1;
        public static readonly Dictionary<string, int> RecipeLvOf = new Dictionary<string, int>(), IngLvOf = new Dictionary<string, int>();
        public static (int from, int to)? Pending;
        public static Action<string> Notify;
        public static Func<bool> Bypass = () => false;   // C-1グランプリ中は鍵をかけない（App がつなぐ）   // お知らせ（App がつなぐ）   // レベルが上がったお知らせ（ほかのポップアップが閉じてから出す）

        public static void Load(object o)
        {
            if (o == null) return;
            Max = Math.Max(1, J.I(o, "max"));
            if (J.G(o, "recipe") is Dictionary<string, object> r) foreach (var kv in r) RecipeLvOf[kv.Key] = (int)Convert.ToDouble(kv.Value);
            if (J.G(o, "ing") is Dictionary<string, object> g) foreach (var kv in g) IngLvOf[kv.Key] = (int)Convert.ToDouble(kv.Value);
        }
        public static int Need(int L) => 100 + 40 * (L - 1);   // L → L+1 に必要な経験値
        public static (int lv, int cur, int need) Info(double xp)
        {
            int L = 1; double x = xp; while (L < Max && x >= Need(L)) { x -= Need(L); L++; }
            return (L, (int)Math.Floor(x), L < Max ? Need(L) : 0);
        }
        public static int Lv(State S) => Info(S.shopXp).lv;
        public static int RecipeLv(string id) => id != null && RecipeLvOf.TryGetValue(id, out var v) ? v : 1;
        public static int IngLv(string id) => id != null && IngLvOf.TryGetValue(id, out var v) ? v : 1;
        public static bool RecipeOpen(State S, string id) => RecipeLv(id) <= Lv(S);
        public static bool IngOpen(State S, string id) => IngLv(id) <= Lv(S);
        public static string Text(State S) { var i = Info(S.shopXp); return i.need > 0 ? $"店のレベル Lv{i.lv}（次まで {i.cur}/{i.need}）" : $"店のレベル Lv{i.lv}（最高）"; }

        /// <summary>経験値を足す（1品出すと +10、売上100円ごとに +1 など）</summary>
        public static void XP(State S, double n)
        {
            if (S == null || !(n > 0)) return;
            int b = Lv(S); S.shopXp += Math.Round(n); int a = Lv(S);
            if (a > b) { Pending = (Pending?.from ?? b, a); Notify?.Invoke($"店のレベルが Lv{a} に上がりました"); }
        }
        public static List<Recipe> NewRecipes(int b, int a) => Db.Recipes.Where(r => { int L = RecipeLv(r.id); return L > b && L <= a; }).ToList();
        public static List<Ing> NewIngs(int b, int a) => Db.IngList.Where(I => { int L = IngLv(I.id); return L > b && L <= a && !I.free; }).ToList();
    }
}
