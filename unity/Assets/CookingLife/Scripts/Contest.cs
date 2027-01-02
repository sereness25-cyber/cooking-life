// 料理コンテスト（ブラウザ版 contestJudge と CONTESTS の出場条件）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class ContestResult { public ContestDef c; public List<(JudgeDef j, int s)> scores = new List<(JudgeDef, int)>(); public int avg, rank, prize, decoBonus; public bool req; public string dish, cls; }

    public static class Contest
    {
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        public static ContestDef Of(string id) => Db.Contests.FirstOrDefault(c => c.id == id);
        static readonly string[] World = { "エスニック", "中華", "韓国料理", "イタリアン", "ハワイアン" };

        /// <summary>出場条件（ブラウザ版 CONTESTS[].req）</summary>
        public static bool Req(ContestDef c, DishEval d)
        {
            switch (c.id)
            {
                case "creative": return d.cls == "創作料理" || d.cls == "アレンジ料理";
                case "egg": return d.f.G("egg") >= 50;
                case "bread": return d.f.G("bflour") >= 50 && d.f.meth.TryGetValue("bflour", out var m) && m.Contains("oven");
                case "sweets": return d.c[0] >= 1.2 && !Showcase.IsWagashi(d.match);   // 洋菓子大会（sweets2.js）
                case "wagashi": return Showcase.IsWagashi(d.match) && d.cls != "調理失敗";
                case "trad": return d.cls == "定番料理";
                case "world": return d.match != null && Db.RecipeOf.TryGetValue(d.match, out var r) && World.Contains(r.genre);
                default: return true;
            }
        }

        /// <summary>ライバルの強さの目安。ブラウザ版は最初の4大会にしか値がなく、ほかの大会は計算が NaN になって必ず1位になるので、Unity 版は仮に 62 にしている</summary>
        static double Base(string id) => id == "home" ? 63 : id == "creative" ? 65 : id == "egg" ? 65 : id == "luxury" ? 76 : 67;

        /// <summary>審査（ブラウザ版 contestJudge）。乱数は Rest.Random01</summary>
        public static ContestResult Judge(State S, DishEval ev)
        {
            var c = Of(S.contest); S.contest = null; if (c == null) return null;
            int deco = c.id == "sweets" || c.id == "wagashi" ? Math.Min(3, ev.deco) : 0;   // デザート台の飾り：種類ごとに見た目 +1（sweets2.js）
            var max = new (string k, double m, double v)[] { ("taste", 30, ev.taste), ("texture", 20, ev.texture), ("aroma", 15, ev.aroma), ("look", 15, Math.Min(15, ev.look + deco)), ("tech", 15, ev.tech), ("creat", 5, ev.creat) };
            var res = new ContestResult { c = c, req = Req(c, ev), dish = ev.name, cls = ev.cls, decoBonus = deco };
            foreach (var j in Db.Judges)
            {
                double num = 0, den = 0;
                foreach (var (k, m, v) in max) { double w = (c.w.TryGetValue(k, out var cw) ? cw : 0) * (j.bias.TryGetValue(k, out var b) ? b : 1); num += v * w; den += m * w; }
                double s = num / den * 100;
                if (c.qual) s = s * .85 + (ev.avgQ / 5) * 15;
                s += (Rest.Random01() - .5) * 6; if (!res.req) s *= .6;
                res.scores.Add((j, (int)Math.Round(Clamp(s, 0, 100), MidpointRounding.AwayFromZero)));
            }
            res.avg = (int)Math.Round(res.scores.Sum(x => (double)x.s) / res.scores.Count, MidpointRounding.AwayFromZero);
            double bs = Base(c.id); var rivals = Enumerable.Range(0, 7).Select(_ => Math.Round(Clamp(bs + (Rest.Random01() - .5) * 26, 20, 96), MidpointRounding.AwayFromZero)).ToList();
            res.rank = 1 + rivals.Count(x => x > res.avg);
            res.prize = res.rank - 1 < c.prize.Count ? c.prize[res.rank - 1] : 0;
            S.money += res.prize; ShopLv.XP(S, res.prize / 100.0); if (res.rank == 1) S.wins++;
            if (S.restOwned && res.rank <= 3) S.rep = Clamp(S.rep + (4 - res.rank) * .2, 0, 5);
            return res;
        }
    }
}
