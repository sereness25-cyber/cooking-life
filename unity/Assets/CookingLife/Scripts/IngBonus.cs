// 隠し味・特別な食材のボーナス（ブラウザ版 c1gp.js の C1_HIDDEN・C1_SPECIAL・c1Bonus と、ふだんの料理の evaluateDish の上書き）
// できた料理のレシピで必要な食材は数えない。ふだんの料理は点に +8点・+12点、C-1グランプリは審査員ごとに足す（C1.cs）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static class IngBonus
    {
        public static readonly string[] Hidden = { "honey", "chocolate", "miso", "katsuobushi", "oystersauce", "umeboshi", "cocoa", "matcha", "lemon", "vanilla", "garlic", "ginger", "sesameoil", "cheese", "mayo" };
        public static readonly string[] Special = { "wagyu", "uni", "ikura", "awabi", "fukahire", "otoro", "t_otoro", "b_chateau", "b_fillet", "fg_shirako", "k_miso", "kani", "kinmedai", "b_sirloin", "chutoro", "g_deer_loin" };
        // 料理のジャンルごとの隠し味・特別な食材（ジャンルにないとき・創作料理は Hidden・Special）
        static readonly Dictionary<string, (string[] hid, string[] sp)> Pair = new Dictionary<string, (string[], string[])>
        {
            { "和食", (new[] { "katsuobushi", "umeboshi", "ginger", "shiso", "wasabi", "sesameoil" }, new[] { "uni", "ikura", "awabi", "kinmedai", "t_otoro", "wagyu" }) },
            { "寿司", (new[] { "shiso", "wasabi", "ginger", "lemon", "umeboshi" }, new[] { "t_otoro", "otoro", "chutoro", "uni", "ikura", "awabi" }) },
            { "洋食", (new[] { "honey", "chocolate", "cheese", "ketchup", "mayo", "garlic" }, new[] { "wagyu", "b_fillet", "b_sirloin", "b_chateau", "kani" }) },
            { "中華", (new[] { "oystersauce", "sesameoil", "ginger", "garlic", "doubanjiang", "honey" }, new[] { "fukahire", "awabi", "kani", "k_miso", "wagyu" }) },
            { "イタリアン", (new[] { "garlic", "cheese", "lemon", "honey", "mentaiko" }, new[] { "uni", "kani", "ikura", "b_fillet", "wagyu" }) },
            { "フランス料理", (new[] { "honey", "lemon", "chocolate", "cheese", "garlic" }, new[] { "b_chateau", "b_fillet", "g_deer_loin", "g_duck", "awabi" }) },
            { "エスニック", (new[] { "nampla", "lime", "pakuchi", "honey", "garlic", "ginger" }, new[] { "kani", "awabi", "wagyu", "g_duck" }) },
            { "韓国料理", (new[] { "honey", "sesameoil", "garlic", "ginger", "gochujang" }, new[] { "wagyu", "uni", "awabi", "b_sirloin" }) },
            { "ハワイアン", (new[] { "honey", "lemon", "sesameoil", "garlic", "mango" }, new[] { "t_otoro", "wagyu", "kani", "ikura" }) },
            { "軽食", (new[] { "honey", "cheese", "mayo", "lemon", "mentaiko" }, new[] { "wagyu", "kani", "uni", "b_sirloin" }) },
            { "焼肉・ホルモン", (new[] { "honey", "garlic", "sesameoil", "lemon", "gochujang" }, new[] { "wagyu", "b_chateau", "b_sirloin", "b_fillet" }) },
            { "ジビエ", (new[] { "honey", "chocolate", "garlic", "lemon" }, new[] { "g_deer_loin", "g_duck", "b_chateau", "wagyu" }) },
            { "ふぐ料理", (new[] { "lemon", "shiso", "ginger", "umeboshi" }, new[] { "fg_shirako", "uni", "ikura", "awabi" }) },
            { "製菓", (new[] { "honey", "lemon", "cocoa", "vanilla", "rum", "matcha" }, new[] { "strawberry", "mango", "chocolate" }) },
            { "製パン", (new[] { "honey", "cheese", "cocoa", "matcha" }, new[] { "chocolate", "strawberry", "mango" }) },
            { "和菓子", (new[] { "matcha", "kinako", "honey", "lemon" }, new[] { "strawberry", "anko", "mango" }) },
        };
        /// <summary>その料理の隠し味・特別な食材</summary>
        public static (List<string> hid, List<string> sp) For(string rid)
        {
            var r = rid != null && Db.RecipeOf.TryGetValue(rid, out var rr) ? rr : null;
            var P = r != null && r.genre != null && Pair.TryGetValue(r.genre, out var pp) ? pp : (Hidden, Special);
            return (P.Item1.Where(id => Db.I(id) != null).ToList(), P.Item2.Where(id => Db.I(id) != null).ToList());
        }
        public const int Hidden8 = 8, Special12 = 12;   // 隠し味・特別な食材のボーナス（数値は仮）
        /// <summary>隠し味・特別な食材のボーナス（お題で必要な食材は数えない）</summary>
        public static (List<string> hid, List<string> sp, int pts) Calc(List<Piece> pieces, Pool pool, string rid)
        {
            var ids = new HashSet<string>();
            foreach (var p in pieces) { ids.Add(p.ing); foreach (var kv in p.comp) if (kv.Value > .01) ids.Add(kv.Key); }
            if (pool != null) foreach (var kv in pool.comp) if (kv.Value > .01) ids.Add(kv.Key);
            var need = new HashSet<string>(rid != null && Db.RecipeOf.TryGetValue(rid, out var rr) ? rr.need.SelectMany(n => n.ids) : Enumerable.Empty<string>());
            var PR = For(rid); var hid = ids.Where(id => PR.hid.Contains(id) && !need.Contains(id)).ToList(); var sp = ids.Where(id => PR.sp.Contains(id) && !need.Contains(id) && !hid.Contains(id)).ToList();
            return (hid, sp, (hid.Count > 0 ? Hidden8 : 0) + (sp.Count > 0 ? Special12 : 0));
        }
        /// <summary>ふだんの料理にも、隠し味・特別な食材のボーナス（料理の点に +8点・+12点。C-1グランプリでは審査員ごとに足すので、ここでは足さない）</summary>
        public static void Apply(DishEval ev, List<Piece> pieces, Pool pool)
        {
            if (ev == null || C1On() || ev.cls == "調理失敗") return;
            var b = Calc(pieces, pool, ev.match); if (b.pts == 0) return;
            ev.total = Math.Min(100, ev.total + b.pts);
            if (b.hid.Count > 0) ev.notes.Add($"隠し味ボーナス：{string.Join("・", b.hid.Select(id => Db.I(id).name))}で味に深みが出ました（+{Hidden8}点）");
            if (b.sp.Count > 0) ev.notes.Add($"特別な食材ボーナス：{string.Join("・", b.sp.Select(id => Db.I(id).name))}を使ったぜいたくな一皿です（+{Special12}点）");
        }
        public static Func<bool> C1On = () => false;   // C-1グランプリ中か（C1.cs が入れる）
    }
}
