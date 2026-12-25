// 季節のイベント（ブラウザ版 events.js）。季節ごとに2つ、3日間。120日ごとにくり返す。
// お題の料理を60点以上でごほうび（1回のイベントで1度）・食材2割引・レストランの客2割増し。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class EvtState { public Dictionary<string, int> done = new Dictionary<string, int>(); }

    public static class SeasonEvent
    {
        public const int Reward = 5000, Min = 60; public const double Disc = .8, Cust = 1.2;
        public class Def { public string id, name, dish; public int sea, from, to; public string[] ings; }
        public static readonly Def[] All =
        {
            new Def { id = "hina", name = "ひな祭り", sea = 0, from = 3, to = 5, dish = "chirashi", ings = new[] { "kome", "rice", "egg", "shrimp" } },
            new Def { id = "hanami", name = "お花見", sea = 0, from = 20, to = 22, dish = "shortcake", ings = new[] { "strawberry", "cream" } },
            new Def { id = "matsuri", name = "夏祭り", sea = 1, from = 8, to = 10, dish = "yakisoba", ings = new[] { "ramen", "cabbage", "pork" } },
            new Def { id = "doyo", name = "土用の丑の日", sea = 1, from = 22, to = 24, dish = "kabayaki", ings = new[] { "unagi_mi", "unagi_whole" } },
            new Def { id = "tsukimi", name = "お月見", sea = 2, from = 10, to = 12, dish = "pumpkin", ings = new[] { "kabocha", "milk" } },
            new Def { id = "harvest", name = "収穫祭", sea = 2, from = 24, to = 26, dish = "creamstew", ings = new[] { "potato", "carrot", "onion" } },
            new Def { id = "fugu", name = "ふぐの季節", sea = 3, from = 10, to = 12, dish = "tecchiri", ings = new[] { "fg_mi", "fugu_whole", "hakusai" } },
            new Def { id = "bansan", name = "冬の晩餐会", sea = 3, from = 24, to = 26, dish = "beefstew", ings = new[] { "beef", "b_shank", "b_bara" } },
        };
        /// <summary>その日のイベント（なければ null）</summary>
        public static Def On(int day) { int sea = ((day - 1) / 30) % 4, d = (day - 1) % 30 + 1; return All.FirstOrDefault(e => e.sea == sea && d >= e.from && d <= e.to); }
        /// <summary>3日以内に始まるイベントと、その日数</summary>
        public static (Def e, int k) Soon(int day) { var now = On(day); for (int k = 1; k <= 3; k++) { var e = On(day + k); if (e != null && e != now) return (e, k); } return (null, 0); }
        public static int Left(int day) { var e = On(day); return e == null ? 0 : e.to - ((day - 1) % 30 + 1); }
        public static string Key(Def e, int day) => e.id + ":" + ((day - 1) / 120);
        public static bool Done(State S, Def e) => S.evt != null && S.evt.done.ContainsKey(Key(e, S.day));
        /// <summary>食材の値段にかける倍率（イベントの食材は2割引）</summary>
        public static double PriceMul(State S, string id) { var e = On(S.day); return e != null && e.ings.Contains(id) ? Disc : 1; }
        public static double CustMul(State S) => On(S.day) != null ? Cust : 1;
        /// <summary>お題の料理ができたらごほうび。メッセージを返す</summary>
        public static string Dish(State S, DishEval ev)
        {
            var e = On(S.day); if (e == null || ev == null || ev.match != e.dish || ev.total < Min || ev.cls == "調理失敗") return null;
            if (S.evt == null) S.evt = new EvtState(); var k = Key(e, S.day); if (S.evt.done.ContainsKey(k)) return null;
            S.evt.done[k] = S.day; S.money += Reward;
            return $"{e.name}のお題「{(Db.RecipeOf.TryGetValue(e.dish, out var r) ? r.name : e.dish)}」達成！ ごほうび {State.Yen(Reward)}";
        }
    }
}
