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
        public const int Hidden8 = 8, Special12 = 12;   // 隠し味・特別な食材のボーナス（数値は仮）
        /// <summary>隠し味・特別な食材のボーナス（お題で必要な食材は数えない）</summary>
        public static (List<string> hid, List<string> sp, int pts) Calc(List<Piece> pieces, Pool pool, string rid)
        {
            var ids = new HashSet<string>();
            foreach (var p in pieces) { ids.Add(p.ing); foreach (var kv in p.comp) if (kv.Value > .01) ids.Add(kv.Key); }
            if (pool != null) foreach (var kv in pool.comp) if (kv.Value > .01) ids.Add(kv.Key);
            var need = new HashSet<string>(rid != null && Db.RecipeOf.TryGetValue(rid, out var rr) ? rr.need.SelectMany(n => n.ids) : Enumerable.Empty<string>());
            var hid = ids.Where(id => Hidden.Contains(id) && !need.Contains(id)).ToList(); var sp = ids.Where(id => Special.Contains(id) && !need.Contains(id)).ToList();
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
