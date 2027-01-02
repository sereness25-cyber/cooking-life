// カフェのショーケース（ブラウザ版 sweets2.js）：完成したスイーツを並べると、レストランのお客さんが一緒に買っていく。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class CaseItem { public int uid; public string name, match; public int score, price, day; }

    public static class Showcase
    {
        public const int Max = 8;
        public static readonly string[] SweetGenres = { "製菓", "和菓子", "製パン" };
        /// <summary>売れたときに知らせる（画面側が Toast をつなぐ）</summary>
        public static Action<string> Notify;
        public static bool IsSweet(string id) => id != null && Db.RecipeOf.TryGetValue(id, out var r) && SweetGenres.Contains(r.genre);
        public static bool IsWagashi(string id) => id != null && Db.RecipeOf.TryGetValue(id, out var r) && r.genre == "和菓子";
        public static int Price(int score) => Math.Max(300, (int)Math.Round((300 + score * 8) / 50.0, MidpointRounding.AwayFromZero) * 50);
        public static List<CaseItem> List(State S) => S.cafe.showcase ?? (S.cafe.showcase = new List<CaseItem>());
        public static bool CanAdd(DishEval ev) => ev != null && IsSweet(ev.match) && ev.cls != "調理失敗" && ev.cls != "創作料理" && ev.unsafeL.Count == 0;
        /// <summary>並べる。いっぱいなら false</summary>
        public static bool Add(State S, DishEval ev, string name)
        {
            Undo.Clear();
            var L = List(S); if (L.Count >= Max) return false;
            L.Add(new CaseItem { uid = Kitchen.NewId(), name = name, match = ev.match, score = ev.total, price = Price(ev.total), day = S.day });
            return true;
        }
        /// <summary>お客さんが一緒に買う（いちばん古いものから）。売れた金額を返す</summary>
        public static int Sell(State S, string who)
        {
            var L = List(S); if (L.Count == 0) return 0;
            var it = L[0]; L.RemoveAt(0);
            int pay = (int)Math.Round(it.price * (.7 + .6 * it.score / 100.0) / 10, MidpointRounding.AwayFromZero) * 10;
            S.money += pay; S.rest.daySales += pay; S.rest.total += pay; ShopLv.XP(S, 10 + pay / 100.0);
            Ach.Get(S).caseSold++; Quest.Ev(S, "casesell");
            Notify?.Invoke($"{who ?? "お客さん"}がショーケースの「{it.name}」も買った（+{State.Yen(pay)}）");
            return pay;
        }
        public static int SweetKinds(State S) => S.discovered.Keys.Count(IsSweet);
        public static int WagashiKinds(State S) => S.discovered.Keys.Count(IsWagashi);
    }
}
