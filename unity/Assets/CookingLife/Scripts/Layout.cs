// 厨房レイアウト（ブラウザ版 outdoor.js の layoutState・layoutScore と data2.js の EQUIP・FLOW）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    /// <summary>マス目に置いた大型設備（ブラウザ版 S.layout）。cells のキーは "x,y"</summary>
    public class LayoutState { public int w = 8, h = 5; public Dictionary<string, string> cells = new Dictionary<string, string>(); }

    public static class Layout
    {
        public class Eq { public string id, name, shortName, col; }
        public static readonly Eq[] Equip =
        {
            new Eq { id = "fridge", name = "冷蔵庫", shortName = "冷", col = "#7fb1d1" }, new Eq { id = "sink", name = "シンク", shortName = "洗", col = "#9ab7c0" },
            new Eq { id = "counter", name = "調理台", shortName = "台", col = "#b48852" }, new Eq { id = "stove", name = "コンロ", shortName = "火", col = "#d9643f" },
            new Eq { id = "oven", name = "オーブン", shortName = "窯", col = "#c9783a" }, new Eq { id = "plate", name = "盛り付け台", shortName = "盛", col = "#e8d9b8" },
            new Eq { id = "proofer", name = "発酵器", shortName = "酵", col = "#d6b27a" }, new Eq { id = "smoker", name = "燻製器", shortName = "燻", col = "#6b5a4a" },
            new Eq { id = "dishwasher", name = "食洗機", shortName = "食", col = "#a9c4cc" },
        };
        public static readonly string[] Flow = { "fridge", "sink", "counter", "stove", "plate" };
        public static readonly string[] Basic = { "fridge", "sink", "counter", "stove", "oven", "plate" };
        public static Eq E(string id) => Equip.FirstOrDefault(e => e.id == id);
        public static bool Owned(State S, string id) => Basic.Contains(id) || S.layoutOwned.Contains(id);
        public static LayoutState L(State S)
        {
            if (S.layout == null) S.layout = new LayoutState();
            var c = S.layout.cells;
            if (c.Count == 0) { c["0,0"] = "fridge"; c["1,0"] = "sink"; c["3,0"] = "counter"; c["5,0"] = "stove"; c["6,0"] = "oven"; c["7,3"] = "plate"; }
            return S.layout;
        }
        /// <summary>動線距離・混雑・効率（ブラウザ版 layoutScore）。効率はスタッフの調理の速さにかかる</summary>
        public static (int dist, int crowd, double eff, List<string> missing) Score(State S)
        {
            return (0, 0, 1 + S.facFlow * .1, new List<string>());   // 設備の拡張の「動線」で決まる（facil.js）。マス目は使わない
            var Lc = L(S).cells; var pos = new Dictionary<string, List<int[]>>();
            foreach (var kv in Lc) { var a = kv.Key.Split(','); if (!pos.TryGetValue(kv.Value, out var l)) pos[kv.Value] = l = new List<int[]>(); l.Add(new[] { int.Parse(a[0]), int.Parse(a[1]) }); }
            int dist = 0; var missing = new List<string>();
            for (int i = 0; i < Flow.Length - 1; i++)
            {
                pos.TryGetValue(Flow[i], out var A); pos.TryGetValue(Flow[i + 1], out var B);
                if (A == null || B == null) { missing.Add(E(A == null ? Flow[i] : Flow[i + 1]).name); continue; }
                int best = int.MaxValue; foreach (var p in A) foreach (var q in B) best = Math.Min(best, Math.Abs(p[0] - q[0]) + Math.Abs(p[1] - q[1])); dist += best;
            }
            int crowd = 0; var occ = new HashSet<string>(Lc.Keys);
            foreach (var k in occ) { var a = k.Split(','); int x = int.Parse(a[0]), y = int.Parse(a[1]), n = 0; foreach (var d in new[] { (1, 0), (-1, 0), (0, 1), (0, -1) }) if (occ.Contains($"{x + d.Item1},{y + d.Item2}")) n++; if (n >= 3) crowd++; }
            double eff = 1 + S.facFlow * .1;
            return (dist, crowd, eff, missing.Distinct().ToList());
        }
        public static int GrowCost(State S) => L(S).w * 6000;
        public static string Grow(State S)
        {
            var l = L(S); if (l.w >= 12) return "これ以上広げられません"; int c = GrowCost(S); if (S.money < c) return "所持金が足りません";
            S.money -= c; l.w = Math.Min(12, l.w + 2); l.h = Math.Min(8, l.h + 1); return null;
        }
    }
}
