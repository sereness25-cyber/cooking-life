using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    /// <summary>ログインボーナスの記録（ブラウザ版 S.login）</summary>
    public class LoginState { public string last; public int step, total; }

    /// <summary>ログインボーナス（ブラウザ版 loginbonus.js）。本物の日付で1日1回、7日でひと回り。休んでも続きから。数値は仮</summary>
    public static class LoginBonus
    {
        public class Day { public int money; public (string id, double amt, int q)[] items = new (string, double, int)[0]; public bool season; }
        public static readonly Day[] Days =
        {
            new Day { money = 3000 },
            new Day { items = new[] { ("egg", 6.0, 3), ("milk", 1000.0, 3), ("butter", 200.0, 3) } },
            new Day { money = 5000 },
            new Day { items = new[] { ("wagyu", 200.0, 5) } },
            new Day { items = new[] { ("soy", 500.0, 3), ("mirin", 500.0, 3), ("miso", 500.0, 3) } },
            new Day { money = 10000 },
            new Day { money = 20000, season = true },
        };
        public static readonly Dictionary<string, (string id, double amt, int q)[]> SeasonSet = new Dictionary<string, (string, double, int)[]>
        {
            ["春"] = new[] { ("fukinoto", 6.0, 4), ("asari", 300.0, 4), ("strawberry", 10.0, 4) },
            ["夏"] = new[] { ("ayu", 3.0, 4), ("tomato", 4.0, 4), ("basil", 30.0, 4) },
            ["秋"] = new[] { ("shiitake", 8.0, 4), ("ikura", 100.0, 4), ("uni", 50.0, 4) },
            ["冬"] = new[] { ("oyster", 6.0, 4), ("kani", 200.0, 4), ("fg_mi", 150.0, 4) },
        };
        public static string Today => DateTime.Now.ToString("yyyy-MM-dd");
        public static LoginState L(State S) => S.login ?? (S.login = new LoginState());
        public static bool CanClaim(State S) => S != null && L(S).last != Today;
        public static List<(string id, double amt, int q)> Items(State S, int day)
        {
            var D = Days[day]; var r = D.items.ToList();
            if (D.season && SeasonSet.TryGetValue(S.Season, out var ss)) r.AddRange(ss);
            return r.Where(x => Db.I(x.id) != null).ToList();
        }
        public static string Label(State S, int day)
        {
            var D = Days[day]; var p = new List<string>(); if (D.money > 0) p.Add(State.Yen(D.money));
            foreach (var it in Items(S, day)) p.Add($"{Db.I(it.id).name} {it.amt}{Db.I(it.id).unit}");
            return string.Join("・", p);
        }
        /// <summary>今日のぶんを受け取る。受け取った日（0〜6）を返す。もう受け取っていたら -1</summary>
        public static int Claim(State S)
        {
            var l = L(S); if (l.last == Today) return -1; int day = l.step; var D = Days[day];
            S.money += D.money;
            foreach (var it in Items(S, day)) S.InvAdd(it.id, it.amt, it.q, 100);
            l.last = Today; l.step = (l.step + 1) % Days.Length; l.total++; State.Save();
            return day;
        }
    }
}
