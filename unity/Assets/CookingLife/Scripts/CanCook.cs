using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    /// <summary>今ある食材で作れる料理（ブラウザ版 conv.js の ccList）</summary>
    public static class CanCook
    {
        public class Item { public Recipe r; public List<string> miss = new List<string>(), soon = new List<string>(); public int real; }
        /// <summary>使える量（g）。傷んだ食材（鮮度25未満）と料理の作り置きは数えない</summary>
        public static double Have(State S, string id)
        {
            var I = Db.I(id); if (I == null) return 0; double a = 0;
            foreach (var l in S.inv) if (l.id == id && l.dish == null && l.fresh >= 25 && (l.rem == null || l.subTaken != null)) a += l.amt;
            return I.Grams(a);
        }
        public static Item Check(State S, Recipe r, HashSet<string> soonIds)
        {
            var it = new Item { r = r };
            foreach (var n in r.need)
            {
                var ids = n.ids.Where(i => Db.I(i) != null).ToList(); if (ids.Count == 0) continue;
                if (ids.Any(i => Db.I(i).free)) continue;
                double g = (n.g > 0 ? n.g : 1) * .999; var ok = ids.Where(i => Have(S, i) >= g).ToList();
                if (ok.Count > 0) { it.real++; var sn = ok.FirstOrDefault(soonIds.Contains); if (sn != null) it.soon.Add(Db.I(sn).name); }
                else it.miss.Add(string.Join("か", ids.Select(i => Db.I(i).name)));
            }
            return it;
        }
        /// <summary>now：今すぐ作れる、one：あと1品。soon は「傷みそう」の判定（null なら使わない）</summary>
        public static (List<Item> now, List<Item> one) List(State S, Func<Lot, bool> soon)
        {
            var soonIds = new HashSet<string>(); if (soon != null) foreach (var l in S.inv) if (l.dish == null && soon(l)) soonIds.Add(l.id);
            var all = Db.Recipes.Where(r => ShopLv.RecipeOpen(S, r.id)).Select(r => Check(S, r, soonIds)).Where(x => x.real > 0 && x.miss.Count <= 1).ToList();
            double D(Recipe r) => S.discovered.TryGetValue(r.id, out var v) ? v : 0;
            int Known(Recipe r) => S.discovered.ContainsKey(r.id) ? 1 : 0;
            // ブラウザ版の sort と同じ順（同じなら元の並び）
            var idx = new Dictionary<Item, int>(); for (int i = 0; i < all.Count; i++) idx[all[i]] = i;
            all.Sort((a, b) =>
            {
                int c = a.miss.Count.CompareTo(b.miss.Count); if (c != 0) return c;
                c = b.soon.Count.CompareTo(a.soon.Count); if (c != 0) return c;
                c = Known(b.r).CompareTo(Known(a.r)); if (c != 0) return c;
                c = D(b.r).CompareTo(D(a.r)); if (c != 0) return c;
                return idx[a].CompareTo(idx[b]);
            });
            return (all.Where(x => x.miss.Count == 0).ToList(), all.Where(x => x.miss.Count == 1).ToList());
        }
    }
}
