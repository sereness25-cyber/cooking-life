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
        public static string Word(double s) => s < .15 ? "表面についているだけ" : s < .5 ? "少し染みている" : s < .85 ? "染みてきている" : "よく染みている";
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
            return "ついている調味料：" + string.Join("・", order.Select(k => $"{Db.I(k).name} {R1(sea[k])}{(Db.I(k).unit == "ml" ? "ml" : "g")}")) + $"　染み込み：{Word(s)}（{Math.Round(s * 100, MidpointRounding.AwayFromZero)}%）";
        }
    }
}
