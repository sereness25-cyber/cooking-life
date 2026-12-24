// ゲームのデータ（食材・店・レシピ・スタート環境）。Resources/CookingLife/data/game.json から読む
// game.json はブラウザ版から tools/export-unity-data.js で書き出したもの（ブラウザ版と同じ数値）
using System.Collections.Generic;
using UnityEngine;

namespace CookingLife
{
    public class Ing
    {
        public string id, name, cat, unit, kind, store, col, liq, spr, form, spoonName, prof, license;
        public int shelf, price, buyQty, tier; public double unitW, tsp, water; public bool free;
        public List<string> shops = new List<string>();
        public double[] taste = new double[8];
        public bool IsSeason => kind == "season";
        public bool ByWeight => unit == "g" || unit == "ml";
        /// <summary>量 → g（個・本などは1つの重さをかける）</summary>
        public double Grams(double amt) => ByWeight ? amt : amt * (unitW > 0 ? unitW : 1);
    }

    public class Shop
    {
        public string id, name, desc; public double mul; public int q0, q1, f0, f1, need;
    }

    public class Recipe { public string id, name, genre, spr; }

    public class Env
    {
        public string id, name, tag, desc; public int money, upkeep, rentFee; public bool rest;
        public List<(string id, double amt)> pantry = new List<(string, double)>();
        public List<string> tools = new List<string>();   // 最初から持っている設備（はかり・温度計など）
    }

    public static class Db
    {
        public static readonly Dictionary<string, Ing> Ing = new Dictionary<string, Ing>();
        public static readonly List<Ing> IngList = new List<Ing>();
        public static readonly List<Shop> Shops = new List<Shop>();
        public static readonly List<Recipe> Recipes = new List<Recipe>();
        public static readonly List<Env> Envs = new List<Env>();
        public static readonly Dictionary<string, double> Cap = new Dictionary<string, double>();
        public static bool Loaded;

        public static void Load()
        {
            if (Loaded) return;
            var ta = Resources.Load<TextAsset>("CookingLife/data/game");
            if (ta == null) { Debug.LogError("game.json がありません"); return; }
            var o = Json.Parse(ta.text);
            foreach (var x in J.L(J.G(o, "ing")))
            {
                var I = new Ing
                {
                    id = J.S(x, "id"), name = J.S(x, "name"), cat = J.S(x, "cat"), unit = J.S(x, "unit", "g"), kind = J.S(x, "kind", "solid"),
                    store = J.S(x, "store", "fridge"), col = J.S(x, "col", "#cccccc"), liq = J.S(x, "liq", null), spr = J.S(x, "spr", null),
                    form = J.S(x, "form", null), spoonName = J.S(x, "spoonName", null), prof = J.S(x, "prof", "none"), license = J.S(x, "license", null),
                    shelf = J.I(x, "shelf", 7), price = J.I(x, "price", 100), buyQty = J.I(x, "buyQty", 100), tier = J.I(x, "tier"),
                    unitW = J.D(x, "unitW", 1), tsp = J.D(x, "tsp", 5), water = J.D(x, "water", .7), free = J.B(x, "free"),
                };
                foreach (var s in J.L(J.G(x, "shops"))) I.shops.Add(J.Str(s));
                var t = J.L(J.G(x, "taste")); for (int i = 0; i < 8 && i < t.Count; i++) I.taste[i] = t[i] is double d ? d : 0;
                Ing[I.id] = I; IngList.Add(I);
            }
            foreach (var x in J.L(J.G(o, "shops")))
            {
                var q = J.L(J.G(x, "q")); var f = J.L(J.G(x, "fresh"));
                Shops.Add(new Shop
                {
                    id = J.S(x, "id"), name = J.S(x, "name"), desc = J.S(x, "desc"), mul = J.D(x, "mul", 1), need = J.I(x, "need"),
                    q0 = q.Count > 0 ? (int)(double)q[0] : 2, q1 = q.Count > 1 ? (int)(double)q[1] : 2,
                    f0 = f.Count > 0 ? (int)(double)f[0] : 80, f1 = f.Count > 1 ? (int)(double)f[1] : 100,
                });
            }
            foreach (var x in J.L(J.G(o, "recipes"))) Recipes.Add(new Recipe { id = J.S(x, "id"), name = J.S(x, "name"), genre = J.S(x, "genre"), spr = J.S(x, "spr", null) });
            foreach (var x in J.L(J.G(o, "envs")))
            {
                var e = new Env { id = J.S(x, "id"), name = J.S(x, "name"), tag = J.S(x, "tag"), desc = J.S(x, "desc"), money = J.I(x, "money"), upkeep = J.I(x, "upkeep"), rentFee = J.I(x, "rentFee"), rest = J.B(x, "rest") };
                foreach (var p in J.L(J.G(x, "pantry"))) { var pl = J.L(p); if (pl.Count >= 2) e.pantry.Add((J.Str(pl[0]), pl[1] is double d ? d : 0)); }
                foreach (var t in J.L(J.G(x, "tools"))) e.tools.Add(J.Str(t));
                Envs.Add(e);
            }
            var cap = J.O(J.G(o, "cap"));
            if (cap != null) foreach (var kv in cap) Cap[kv.Key] = kv.Value is double d ? d : 0;
            Loaded = true;
        }

        public static Ing I(string id) { Load(); return id != null && Ing.TryGetValue(id, out var i) ? i : null; }
        public static Shop ShopOf(string id) { foreach (var s in Shops) if (s.id == id) return s; return null; }
        public static Env EnvOf(string id) { Load(); foreach (var e in Envs) if (e.id == id) return e; return Envs.Count > 0 ? Envs[0] : null; }

        /// <summary>食材の小さい絵（なければ null）</summary>
        public static Texture2D Icon(string id) { var x = I(id); return x != null && x.spr != null ? Img.Spr(x.spr) : null; }
    }
}
