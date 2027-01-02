// ゲームのデータ（食材・店・レシピ・スタート環境）。Resources/CookingLife/data/game.json から読む
// game.json はブラウザ版から tools/export-unity-data.js で書き出したもの（ブラウザ版と同じ数値）
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public class Ing
    {
        public string id, name, cat, unit, kind, store, col, liq, spr, form, spoonName, prof, license, look, skin, ckCol, green;
        public double[] dims = { 50, 50, 50 }; public double[] preCut; public bool raw, wholeFish, cookShift, aromaHeat, sol; public double peel, slice, hard = 1, brown = 1, caramel, fat;   // peel = 皮の割合（0 なら皮むき不要）
        public int shelf, price, buyQty, tier; public double unitW, tsp, water, abv; public bool free;
        public List<string> shops = new List<string>();
        public double milkFat;   // 自家製の乳（ranch.js）
        public string anat; public Dictionary<string, double> mixComp; public double agedTender; public string agedOf;   // 丸ごと・ブロック（ANAT）と熟成したもの
        public Ing Clone() => (Ing)MemberwiseClone();
        public string origin, seasonBest, obtain; public List<string> seasons = new List<string>();   // 食材図鑑（原産地・旬・入手方法）
        public double[] taste = new double[8];
        public bool main, sashimi, hasPeel, hasBuy; public string alias; public Part part;   // 評価用：主役の調味料・刺身用・部位（ブラウザ版 ING.part）
        public bool IsSeason => kind == "season";
        public bool ByWeight => unit == "g" || unit == "ml";
        /// <summary>量 → g（個・本などは1つの重さをかける）</summary>
        public double Grams(double amt) => ByWeight ? amt : amt * (unitW > 0 ? unitW : 1);
    }

    public class Shop
    {
        public string id, name, desc; public double mul; public int q0, q1, f0, f1, need;
    }

    /// <summary>肉・魚の部位の性質（ブラウザ版 PARTS）</summary>
    public class Part { public double fat, tender, coll, grain, crunchy, umami; public bool byp, toxic; public string sp, lb; }

    public class Need { public string i, m, c; public double g; public string[] ids; }   // c：合う切り方（recipecut.js）
    public class Recipe
    {
        public string id, name, genre, spr, art, spec; public bool partLevel;   // art：その料理の絵（食材の絵ではない）
        public List<Need> need = new List<Need>(); public List<string> opt = new List<string>(), steps = new List<string>();
    }

    public class Env
    {
        public string id, name, tag, desc; public int money, upkeep, rentFee; public bool rest;
        public List<(string id, double amt)> pantry = new List<(string, double)>();
        public List<string> tools = new List<string>();   // 最初から持っている設備（はかり・温度計など）
        public string knife = "santoku"; public double sharp = 80; public List<string> knives = new List<string>();
        public string pan = "nonstick"; public List<string> pans = new List<string>();
    }

    /// <summary>火の通り方の性質（ブラウザ版 PROF）</summary>
    public class Prof
    {
        public bool meat, egg, rice; public double safe, over, moist, softTime, rawOk; public double[] ideal, ok; public string label;
        public static readonly Prof None = new Prof();
    }

    /// <summary>フライパン（ブラウザ版 PANS）</summary>
    public class PanTool { public string id, name, note; public double resp = .035, cap = .9, stick, hot = 1; public int price; public bool wok; }
    public class Gear { public string id, name, note; public int price; }

    public class Knife { public string id, name, note; public double wear = 1, peel = 1; public int price; }

    /// <summary>料理コンテスト（ブラウザ版 CONTESTS）。出場条件 req は Contest.Req に id ごとに書く</summary>
    public class ContestDef { public string id, name, desc, reqText; public int fee, need; public bool qual, drink; public List<int> prize = new List<int>(); public Dictionary<string, double> w = new Dictionary<string, double>(); }
    public class JudgeDef { public string name, note; public Dictionary<string, double> bias = new Dictionary<string, double>(); }

    public static class Db
    {
        public static readonly Dictionary<string, Ing> Ing = new Dictionary<string, Ing>();
        public static readonly List<Ing> IngList = new List<Ing>();
        public static readonly List<Shop> Shops = new List<Shop>();
        public static readonly List<Recipe> Recipes = new List<Recipe>();
        public static readonly List<Gear> Gears = new List<Gear>(), Equips = new List<Gear>();
        public static readonly Dictionary<string, Recipe> RecipeOf = new Dictionary<string, Recipe>();
        public static readonly List<Env> Envs = new List<Env>();
        public static readonly Dictionary<string, double> Cap = new Dictionary<string, double>();
        // 絵の対応（ブラウザ版の ING_SPR / CUT_SPR / CHUNK_ING）
        public static readonly Dictionary<string, string> IngSpr = new Dictionary<string, string>();
        public static readonly Dictionary<string, Dictionary<string, string>> CutSpr = new Dictionary<string, Dictionary<string, string>>();
        public static readonly Dictionary<string, string> ChunkIng = new Dictionary<string, string>();
        public static readonly Dictionary<string, List<string>> Chunks = new Dictionary<string, List<string>>();
        public static readonly Dictionary<string, int[]> SprBox = new Dictionary<string, int[]>();      // 透明でない部分 x,y,w,h と絵全体の w,h（左上が原点）
        public static readonly Dictionary<string, int[]> SprStraight = new Dictionary<string, int[]>(); // まっすぐにした絵がある（w,h）
        public static readonly List<Knife> Knives = new List<Knife>();
        public static readonly Dictionary<string, Prof> Profs = new Dictionary<string, Prof>();
        public static readonly List<PanTool> Pans = new List<PanTool>();
        /// <summary>熟成などで作った食材を登録する（ブラウザ版 registerCustom）</summary>
        public static void AddCustom(CustomIng c)
        {
            var b = I(c.baseId); if (b == null && c.fpW > 0) b = I("bread"); if (b == null) return;
            var n = b.Clone(); n.id = c.id; n.name = c.name; n.taste = c.taste.ToArray(); n.shops = new List<string>(); n.price = 0; n.tier = 9; n.part = null; n.anat = null;
            n.agedOf = c.baseId; n.agedTender = c.agedTender; n.mixComp = c.mixComp != null ? new Dictionary<string, double>(c.mixComp) : null;
            if (c.alias != null) n.alias = c.alias; if (c.water.HasValue) n.water = c.water.Value; if (c.shelf.HasValue) n.shelf = (int)c.shelf.Value; n.milkFat = 0;
            if (!Ing.ContainsKey(c.id)) IngList.Add(n); else IngList[IngList.FindIndex(x => x.id == c.id)] = n;
            if (c.fpW > 0)   // 工場の自社製品（factoryui.js fStock の「レストランへ回す」）
            { n.cat = "自社製品"; n.kind = "solid"; n.unit = "個"; n.unitW = c.fpW; n.prof = "none"; n.store = c.fpStore; n.shelf = 20; n.buyQty = 1; n.agedOf = null; if (I(c.baseId) == null) { n.water = .5; n.taste = new double[8]; } }
            if (c.sauceCol != null)   // ボウルで作ったオリジナル調味料（ui.js saveSauceModal）
            { n.cat = "オリジナル調味料"; n.kind = "season"; n.unit = "g"; n.col = n.liq = c.sauceCol; n.form = "liquid"; n.tsp = 6; n.store = "fridge"; n.shelf = 21; n.buyQty = 0; n.agedOf = null; n.unitW = 1; }
            Ing[c.id] = n; if (c.fpW > 0) { if (c.fpSpr != null) IngSpr[c.id] = c.fpSpr; } else if (c.baseId != null && IngSpr.TryGetValue(c.baseId, out var sp)) IngSpr[c.id] = sp;
        }
        public static readonly Dictionary<string, string> DrinkSpr = new Dictionary<string, string>();   // ドリンクの絵（ブラウザ版 recipeSpr(ドリンクid)）
        public static readonly List<ContestDef> Contests = new List<ContestDef>(); public static readonly List<JudgeDef> Judges = new List<JudgeDef>();
        public static Prof ProfOf(string ingId) { var i = I(ingId); return i != null && i.prof != null && Profs.TryGetValue(i.prof, out var p) ? p : Prof.None; }
        public static PanTool PanOf(string id) { foreach (var p in Pans) if (p.id == id) return p; return Pans.Count > 0 ? Pans[0] : new PanTool { id = "nonstick", name = "フッ素加工フライパン" }; }
        public static readonly Dictionary<string, Dictionary<int, string>> Unlocks = new Dictionary<string, Dictionary<int, string>>();
        public static readonly Dictionary<string, string> SkillName = new Dictionary<string, string>();
        public static int[] XpT = { 0, 60, 180, 400, 800, 1500, 2500, 4000, 6000, 9000 };
        /// <summary>「k_carrot_0, k_carrot_1…」のような、切ったかけらの絵の一覧</summary>
        public static List<string> ChunkKeys(string prefix)
        {
            if (!Chunks.TryGetValue(prefix, out var l)) Chunks[prefix] = l = SprBox.Keys.Where(k => k.StartsWith(prefix + "_")).OrderBy(k => k, System.StringComparer.Ordinal).ToList();
            return l;
        }
        public static bool HasSpr(string k) => k != null && SprBox.ContainsKey(k);
        public static Knife KnifeOf(string id) { foreach (var k in Knives) if (k.id == id) return k; return Knives.Count > 0 ? Knives[0] : new Knife { id = "santoku", name = "三徳包丁", wear = 1, peel = 1 }; }
        /// <summary>経験値 → レベル（ブラウザ版の lvl と同じ）</summary>
        public static int Lvl(double xp) { int l = 1; for (int i = 1; i < XpT.Length; i++) if (xp >= XpT[i]) l = i + 1; return l; }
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
                    form = J.S(x, "form", null), spoonName = J.S(x, "spoonName", null), prof = J.S(x, "prof", "none"), license = J.S(x, "license", null), look = J.S(x, "look", "generic"), skin = J.S(x, "skin", null), ckCol = J.S(x, "ckCol", null), green = J.S(x, "green", null),
                    raw = J.B(x, "raw"), wholeFish = J.B(x, "wholeFish"), cookShift = J.B(x, "cookShift"), aromaHeat = J.B(x, "aromaHeat"), sol = J.B(x, "sol"), brown = J.D(x, "brown", 1), caramel = J.D(x, "caramel"), fat = J.D(x, "fat"), peel = J.D(x, "peel"), slice = J.D(x, "slice"), hard = J.D(x, "hard", 1),
                    shelf = J.I(x, "shelf", 7), price = J.I(x, "price", 100), buyQty = J.I(x, "buyQty", 100), tier = J.I(x, "tier"),
                    unitW = J.D(x, "unitW", 1), abv = J.D(x, "abv"), tsp = J.D(x, "tsp", 5), water = J.D(x, "water", .7), free = J.B(x, "free"),
                };
                foreach (var s in J.L(J.G(x, "shops"))) I.shops.Add(J.Str(s));
                I.anat = J.S(x, "anat", null); I.milkFat = J.D(x, "milkFat");
                I.origin = J.S(x, "origin", null); I.seasonBest = J.S(x, "seasonBest", null); I.obtain = J.S(x, "obtain", null); foreach (var s in J.L(J.G(x, "seasons"))) I.seasons.Add(J.Str(s));
                I.main = J.B(x, "main"); I.sashimi = J.B(x, "sashimi"); I.hasPeel = J.G(x, "peel") != null; I.hasBuy = J.D(x, "buyQty") > 0; I.alias = J.S(x, "alias", null);
                var pt = J.G(x, "part"); if (pt != null) I.part = new Part { fat = J.D(pt, "fat"), tender = J.D(pt, "tender"), coll = J.D(pt, "coll"), grain = J.D(pt, "grain"), crunchy = J.D(pt, "crunchy"), umami = J.D(pt, "umami"), byp = J.B(pt, "byp"), toxic = J.B(pt, "toxic"), sp = J.S(pt, "sp", null), lb = J.S(pt, "lb", null) };
                var dm = J.L(J.G(x, "dims")); if (dm.Count >= 3) I.dims = new[] { (double)dm[0], (double)dm[1], (double)dm[2] };
                var pc = J.L(J.G(x, "preCut")); if (pc.Count >= 4) I.preCut = new[] { (double)pc[0], (double)pc[1], (double)pc[2], (double)pc[3] };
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
            foreach (var x in J.L(J.G(o, "recipes")))
            {
                var r = new Recipe { id = J.S(x, "id"), name = J.S(x, "name"), genre = J.S(x, "genre"), spr = J.S(x, "spr", null), art = J.S(x, "art", null), spec = J.S(x, "spec", null), partLevel = J.B(x, "partLevel") };
                foreach (var n in J.L(J.G(x, "need"))) { var nd = new Need { i = J.S(n, "i"), m = J.S(n, "m", null), c = J.S(n, "c", null), g = J.D(n, "g") }; nd.ids = nd.i.Split('|'); r.need.Add(nd); }
                foreach (var t in J.L(J.G(x, "opt"))) r.opt.Add(J.Str(t));
                foreach (var t in J.L(J.G(x, "steps"))) r.steps.Add(J.Str(t));
                Recipes.Add(r); RecipeOf[r.id] = r;
            }
            ShopLv.Load(J.G(o, "shoplv"));   // 店のレベルで解放するレシピ・食材
            foreach (var x in J.L(J.G(o, "envs")))
            {
                var e = new Env { id = J.S(x, "id"), name = J.S(x, "name"), tag = J.S(x, "tag"), desc = J.S(x, "desc"), money = J.I(x, "money"), upkeep = J.I(x, "upkeep"), rentFee = J.I(x, "rentFee"), rest = J.B(x, "rest") };
                foreach (var p in J.L(J.G(x, "pantry"))) { var pl = J.L(p); if (pl.Count >= 2) e.pantry.Add((J.Str(pl[0]), pl[1] is double d ? d : 0)); }
                foreach (var t in J.L(J.G(x, "tools"))) e.tools.Add(J.Str(t));
                e.knife = J.S(x, "knife", "santoku"); e.sharp = J.D(x, "sharp", 80); e.pan = J.S(x, "pan", "nonstick");
                foreach (var t in J.L(J.G(x, "pans"))) e.pans.Add(J.Str(t));
                foreach (var t in J.L(J.G(x, "knives"))) e.knives.Add(J.Str(t));
                Envs.Add(e);
            }
            var sp = J.G(o, "spr");
            if (J.O(J.G(sp, "ing")) != null) foreach (var kv in J.O(J.G(sp, "ing"))) IngSpr[kv.Key] = J.Str(kv.Value);
            if (J.O(J.G(sp, "chunk")) != null) foreach (var kv in J.O(J.G(sp, "chunk"))) ChunkIng[kv.Key] = J.Str(kv.Value);
            if (J.O(J.G(sp, "cut")) != null) foreach (var kv in J.O(J.G(sp, "cut"))) { var m = new Dictionary<string, string>(); foreach (var c in J.O(kv.Value)) m[c.Key] = J.Str(c.Value); CutSpr[kv.Key] = m; }
            if (J.O(J.G(o, "prof")) != null) foreach (var kv in J.O(J.G(o, "prof")))
            {
                var x = kv.Value; double[] A(string k) { var l = J.G(x, k) as List<object>; return l == null ? null : l.Select(v => v is double d ? d : 0).ToArray(); }
                Profs[kv.Key] = new Prof { meat = J.B(x, "meat"), egg = J.B(x, "egg"), rice = J.B(x, "rice"), safe = J.D(x, "safe"), over = J.D(x, "over"), moist = J.D(x, "moist"), softTime = J.D(x, "softTime"), rawOk = J.D(x, "rawOk"), ideal = A("ideal"), ok = A("ok"), label = J.S(x, "label", null) };
            }
            foreach (var x in J.L(J.G(o, "gear"))) Gears.Add(new Gear { id = J.S(x, "id"), name = J.S(x, "name"), note = J.S(x, "note"), price = J.I(x, "price") });
            foreach (var x in J.L(J.G(o, "equip"))) Equips.Add(new Gear { id = J.S(x, "id"), name = J.S(x, "name"), note = J.S(x, "note"), price = J.I(x, "price") });
            foreach (var x in J.L(J.G(o, "pans"))) Pans.Add(new PanTool { id = J.S(x, "id"), name = J.S(x, "name"), note = J.S(x, "note"), resp = J.D(x, "resp", .035), cap = J.D(x, "cap", .9), stick = J.D(x, "stick"), wok = J.D(x, "wok") > 0, hot = J.D(x, "hot", 1), price = J.I(x, "price") });
            foreach (var x in J.L(J.G(o, "knives"))) Knives.Add(new Knife { id = J.S(x, "id"), name = J.S(x, "name"), note = J.S(x, "note"), wear = J.D(x, "wear", 1), peel = J.D(x, "peel", 1), price = J.I(x, "price") });
            foreach (var x in J.L(J.G(o, "skills")))
            {
                var id = J.S(x, "id"); SkillName[id] = J.S(x, "name"); var u = new Dictionary<int, string>();
                if (J.O(J.G(x, "unlocks")) != null) foreach (var kv in J.O(J.G(x, "unlocks"))) if (int.TryParse(kv.Key, out var lv)) u[lv] = J.Str(kv.Value);
                Unlocks[id] = u;
            }
            Farm.Load(o); Fish.Load(o); Parts.Load(o); Ranch.Load(o); Factory.Load(o);
            if (J.O(J.G(o, "drinkSpr")) != null) foreach (var kv in J.O(J.G(o, "drinkSpr"))) DrinkSpr[kv.Key] = J.Str(kv.Value);
            foreach (var x in J.L(J.G(o, "contests")))
            {
                var c = new ContestDef { id = J.S(x, "id"), name = J.S(x, "name"), fee = J.I(x, "fee"), desc = J.S(x, "desc", ""), reqText = J.S(x, "reqText", null), qual = J.B(x, "qual"), need = J.I(x, "need"), drink = J.B(x, "drink") };
                foreach (var v in J.L(J.G(x, "prize"))) c.prize.Add((int)(double)v);
                if (J.O(J.G(x, "w")) != null) foreach (var kv in J.O(J.G(x, "w"))) c.w[kv.Key] = kv.Value is double d ? d : 1;
                Contests.Add(c);
            }
            foreach (var x in J.L(J.G(o, "judges")))
            {
                var j = new JudgeDef { name = J.S(x, "name"), note = J.S(x, "note", "") };
                if (J.O(J.G(x, "bias")) != null) foreach (var kv in J.O(J.G(x, "bias"))) j.bias[kv.Key] = kv.Value is double d ? d : 1;
                Judges.Add(j);
            }
            var xt = J.L(J.G(o, "xpT")); if (xt.Count > 0) XpT = xt.Select(v => (int)(double)v).ToArray();
            var mt = Resources.Load<TextAsset>("CookingLife/data/sprmeta");
            if (mt != null)
            {
                var mo = Json.Parse(mt.text);
                if (J.O(J.G(mo, "box")) != null) foreach (var kv in J.O(J.G(mo, "box"))) SprBox[kv.Key] = J.L(kv.Value).Select(v => (int)(double)v).ToArray();
                if (J.O(J.G(mo, "st")) != null) foreach (var kv in J.O(J.G(mo, "st"))) SprStraight[kv.Key] = J.L(kv.Value).Select(v => (int)(double)v).ToArray();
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
