// 調味料の染み込み（ブラウザ版 soak.js と同じ計算）。今は見るためだけで、味の点数は変えない
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static class Soak
    {
        public static IEnumerable<Piece> All(State S)
        {
            foreach (var p in S.board) yield return p;
            foreach (var L in new[] { S.sushi?.pieces, S.bowl?.pieces, S.pan?.pieces, S.pot?.pieces, S.oven?.pieces, S.plate?.pieces, S.pan2?.pieces, S.pot2?.pieces })
                if (L != null) foreach (var p in L) yield return p;
        }
        /// <summary>その食材についている調味料（g）</summary>
        public static Dictionary<string, double> Sea(Piece p)
        {
            var o = new Dictionary<string, double>();
            foreach (var kv in p.comp) { var I = Db.I(kv.Key); if (kv.Key != p.ing && I != null && I.IsSeason && kv.Value >= .05) o[kv.Key] = kv.Value; }
            return o;
        }
        public static void Tick(double dt)
        {
            var S = State.S; if (S == null) return;
            foreach (var p in All(S))
            {
                bool has = false; foreach (var kv in p.comp) { var I = Db.I(kv.Key); if (kv.Key != p.ing && I != null && I.IsSeason && kv.Value >= .05) { has = true; break; } }
                if (!has) continue;
                double th = Cook.Thick(p), tau = 240 * (th / 3) * (th / 3), heat = p.core >= 60 ? 4 : p.core >= 35 ? 2 : 1;
                p.soak = 1 - (1 - p.soak) * Math.Exp(-dt * heat / tau);
            }
        }
        public static string Word(double s) => s < .15 ? "まだ表面についているだけです" : s < .5 ? "少しずつ染みてきています" : s < .85 ? "だいぶ染みてきました" : "中までよく染みています";
        static string Num(double v) => v.ToString(System.Globalization.CultureInfo.InvariantCulture);
        /// <summary>分量を、遊ぶ人にわかりやすく（はかりがあれば g、なければ「小さじ1くらい」）</summary>
        public static string Amt(string k, double g)
        {
            var I = Db.I(k); if (State.S != null && State.S.tools.Contains("scale")) return $"{Num(R1(g))}{(I.unit == "ml" ? "ml" : "g")}";
            double t = I.tsp > 0 ? I.tsp : 5; if (g < t * .25) return "少し";
            double n = g / t; double H(double v) => Math.Max(.5, Math.Round(v * 2, MidpointRounding.AwayFromZero) / 2);
            if (I.spoonName != null) return $"{I.spoonName}{Num(H(n))}くらい";
            return n >= 2.6 ? $"大さじ{Num(H(n / 3))}くらい" : $"小さじ{Num(H(n))}くらい";
        }
        /// <summary>「醤油（小さじ1くらい）とみりん（小さじ0.5くらい）で味がついています。」</summary>
        public static string SeaText(List<KeyValuePair<string, double>> sea)
        {
            if (sea.Count == 0) return "まだ味はついていません。";
            var ps = sea.Take(3).Select(kv => $"{Db.I(kv.Key).name}（{Amt(kv.Key, kv.Value)}）").ToList();
            return (ps.Count > 1 ? string.Join("・", ps.Take(ps.Count - 1)) + "と" + ps[ps.Count - 1] : ps[0]) + (sea.Count > 3 ? "など" : "") + "で味がついています。";
        }
        static double R1(double v) => Math.Round(v * 10, MidpointRounding.AwayFromZero) / 10;
        /// <summary>選んだ食材の「ついている調味料・染み込み具合」の1行（なければ null）</summary>
        public static string Line(IEnumerable<Piece> ps)
        {
            var sea = new Dictionary<string, double>(); var order = new List<string>(); double sw = 0, ws = 0;
            foreach (var p in ps)
            {
                var o = Sea(p); double t = 0;
                foreach (var kv in o) { if (!sea.ContainsKey(kv.Key)) { sea[kv.Key] = 0; order.Add(kv.Key); } sea[kv.Key] += kv.Value; t += kv.Value; }
                if (t > 0) { sw += p.soak * p.w; ws += p.w; }
            }
            if (order.Count == 0) return null;
            double s = ws > 0 ? sw / ws : 0;
            return SeaText(order.Select(k => new KeyValuePair<string, double>(k, sea[k])).ToList()) + Word(s) + "。";
        }

        // ---- ボウルで漬け込む（ブラウザ版 soak.js の marinate と同じ） ----
        static double G(Dictionary<string, double> c, string k) => c.TryGetValue(k, out var v) ? v : 0;
        public static bool Tare(Piece p) => !p.shaped && p.form != "egg" && (p.form == "liquid" || p.form == "paste" || p.look == "mix") && !Cook.IsDough(p) && !Cook.IsChoco(p) && Sea(p).Count > 0;
        public static bool Target(Piece p) => !Tare(p) && !p.shaped && p.look != "mix" && p.form != "liquid" && p.form != "paste" && p.form != "egg" && p.form != "grain" && !Cook.IsDough(p) && !Cook.IsChoco(p);
        static double TareG(BowlState B)
        {
            double g = 0; foreach (var kv in B.pool.comp) if (kv.Key != "water") g += kv.Value;
            foreach (var p in B.pieces) if (Tare(p)) foreach (var kv in p.comp) if (kv.Key != "water") g += kv.Value;
            return g;
        }
        public static bool CanMarinate(BowlState B) => B.pieces.Any(Target) && TareG(B) >= .3;
        /// <summary>タレを食材につける（時間を進めるのは呼んだ側）。漬けた食材を返す</summary>
        public static List<Piece> Marinate(BowlState B, double sec)
        {
            var tg = B.pieces.Where(Target).ToList(); if (tg.Count == 0) return tg;
            double f = .5 * (1 - Math.Exp(-sec / 1200));
            double tot = tg.Sum(p => p.w / Math.Sqrt(Cook.Thick(p))); if (tot <= 0) tot = 1;
            void Give(string k, double mv)
            {
                double wat = Db.I(k)?.water ?? 0;
                foreach (var p in tg) { double s = (p.w / Math.Sqrt(Cook.Thick(p))) / tot; p.comp[k] = G(p.comp, k) + mv * s; p.w += mv * (1 - wat) * s; }
            }
            foreach (var k in B.pool.comp.Keys.ToList())
            {
                if (k == "water") continue; double mv = B.pool.comp[k] * f; if (mv <= 0) continue;
                B.pool.comp[k] -= mv; B.pool.w = Math.Max(0, B.pool.w - mv * (1 - (Db.I(k)?.water ?? 0))); Give(k, mv);
            }
            foreach (var s in B.pieces.Where(Tare).ToList())
                foreach (var k in s.comp.Keys.ToList())
                {
                    if (k == "water") continue; double mv = s.comp[k] * f; if (mv <= 0) continue;
                    s.comp[k] -= mv; s.w = Math.Max(.1, s.w - mv); Give(k, mv);
                }
            return tg;
        }
    }
}
