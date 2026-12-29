// まかない と 空腹度（ブラウザ版 makanai.js）。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class MkLog { public int day; public string who, dish; public bool fav, waste; }
    public class MakanaiState { public double hunger = 20; public double t = -1; public int saved; public List<MkLog> log = new List<MkLog>(); public Dictionary<string, int> staffDay = new Dictionary<string, int>(); public Dictionary<string, string> like = new Dictionary<string, string>(); }

    public static class Makanai
    {
        public const double Rate = 6, Sleep = 30; public const int EatMin = 20;
        public static MakanaiState St(State S) { if (S.makanai == null) S.makanai = new MakanaiState(); var M = S.makanai; if (M.log == null) M.log = new List<MkLog>(); if (M.staffDay == null) M.staffDay = new Dictionary<string, int>(); if (M.like == null) M.like = new Dictionary<string, string>(); return M; }
        static double Now(State S) => S.day * 1440.0 + S.min;
        /// <summary>時間がたった分だけおなかがすく。知らせる一言を返す</summary>
        public static string Tick(State S)
        {
            if (S == null) return null; var M = St(S); double now = Now(S);
            if (M.t < 0 || now < M.t) { M.t = now; return null; }
            double d = now - M.t; if (d < 1) return null; M.t = now;
            double add = d > 8 * 60 ? Sleep : d / 60 * Rate, b = M.hunger; M.hunger = Math.Max(0, Math.Min(100, M.hunger + add));
            if (b < 70 && M.hunger >= 70) return "おなかがすいてきました。ホームの「まかない」で何か食べましょう";
            if (b < 90 && M.hunger >= 90) return "おなかがペコペコです！ 手元がふるえて、料理の点数も下がっています";
            return null;
        }
        public static string Word(double h) => h >= 90 ? "ペコペコ" : h >= 70 ? "おなかがすいた" : h >= 40 ? "ちょっと小腹がすいた" : "おなかいっぱい";
        public static List<string> Genres() { var c = new Dictionary<string, int>(); foreach (var r in Db.Recipes) if (!string.IsNullOrEmpty(r.genre)) c[r.genre] = (c.TryGetValue(r.genre, out var v) ? v : 0) + 1; return c.Where(kv => kv.Value >= 10 && !kv.Key.Contains("製")).Select(kv => kv.Key).ToList(); }
        public static string Like(State S, Staff s)
        {
            var M = St(S); string key = s.id.ToString(); if (M.like.TryGetValue(key, out var g0)) return g0;
            var g = Genres(); uint h = 0; foreach (char ch in s.id.ToString() + (s.name ?? "")) h = unchecked(h * 31 + ch);
            string r = g.Count > 0 ? g[(int)(h % (uint)g.Count)] : "和食"; M.like[key] = r; return r;
        }
        public static string Genre(Lot l) => l.dish == null ? null : Db.Recipes.FirstOrDefault(r => r.name == l.dishName)?.genre;
        public static int Score(Lot l) => l.dishScore >= 0 ? l.dishScore : 50;
        /// <summary>おなかがすいていると点数が下がる（70を超えると、最大 −5）</summary>
        public static void Apply(DishEval ev)
        {
            var S = State.S; if (S == null || ev == null || ev.cls == "調理失敗") return; double h = St(S).hunger; if (h <= 70) return;
            int p = (int)Math.Round((h - 70) / 30 * 5, MidpointRounding.AwayFromZero); if (p <= 0) return;
            ev.total = Math.Max(0, ev.total - p); ev.notes.Add($"おなかがすいて集中できなかった（−{p}点）");
        }
        /// <summary>ペコペコ（90以上）だと、切ったものの大きさがそろいにくい</summary>
        public static void Shaky(IEnumerable<Piece> ps) { var S = State.S; if (S == null || St(S).hunger < 90) return; foreach (var q in ps) q.var = Math.Min(1, q.var + .12); }
        static void Log(State S, string who, Lot l, bool fav, bool waste) { var M = St(S); M.log.Insert(0, new MkLog { day = S.day, who = who, dish = l.dishName, fav = fav, waste = waste }); if (M.log.Count > 30) M.log.RemoveRange(30, M.log.Count - 30); }
        static bool Use(State S, Lot l) { S.inv.Remove(l); bool waste = l.fresh < 50; if (waste) { St(S).saved++; S.AddXP("taste", 3); } S.min += EatMin; return waste; }
        public static string EatSelf(State S, Lot l)
        {
            var M = St(S); int sc = Score(l); double b = M.hunger; int down = (int)Math.Round(35 + sc * .4, MidpointRounding.AwayFromZero); bool waste = Use(S, l);
            M.hunger = Math.Max(0, M.hunger - down); Log(S, "自分", l, false, waste); M.t = Now(S);
            return $"{l.dishName}を食べました。おなかが満たされた！（空腹度 {Math.Round(b)} → {Math.Round(M.hunger)}）{(waste ? "　むだを減らした！" : "")}";
        }
        public static string Feed(State S, Lot l, Staff s)
        {
            var M = St(S); int sc = Score(l); bool fav = Genre(l) != null && Genre(l) == Like(S, s); bool waste = Use(S, l);
            double f0 = s.fatigue, m0 = s.motiv;
            s.fatigue = Math.Max(0, Math.Min(100, s.fatigue - (8 + sc * .08))); s.motiv = Math.Max(0, Math.Min(100, s.motiv + 3 + sc * .05 + (fav ? 5 : 0))); if (fav) s.rel = Math.Min(100, s.rel + 2);
            M.staffDay[s.id.ToString()] = S.day; Log(S, s.name, l, fav, waste);
            return $"{s.name}に{l.dishName}をふるまいました{(fav ? "。好きな料理で大よろこび！" : "")}　疲れ {Math.Round(f0)}→{Math.Round(s.fatigue)}・やる気 {Math.Round(m0)}→{Math.Round(s.motiv)}{(waste ? "　むだを減らした！" : "")}";
        }
        public static bool AteToday(State S, Staff s) => St(S).staffDay.TryGetValue(s.id.ToString(), out var d) && d == S.day;
    }
}
