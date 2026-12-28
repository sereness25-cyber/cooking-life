using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    /// <summary>キッチンの「元に戻す」（ブラウザ版 conv.js の UNDO）。切る・移す・入れる・捨てるなど、形が変わった操作を5回まで取り消す</summary>
    public static class Undo
    {
        public const int Max = 5;
        class Snap { public string json, label; public Dictionary<int, (string g, string k, string d, int n, int t, bool kiri)> ez; }
        static readonly List<Snap> stack = new List<Snap>();
        static Snap pend; static string pendSig; static int pendLog, epoch, pendEpoch;
        public static int Count => stack.Count;
        public static string LastLabel => stack.Count > 0 ? stack[stack.Count - 1].label : null;

        static IEnumerable<Piece> AllPieces(State S)
        {
            foreach (var p in S.board) yield return p;
            foreach (var L in new[] { S.bowl?.pieces, S.pan?.pieces, S.pot?.pieces, S.plate?.pieces, S.oven?.pieces, S.sushi?.pieces, S.pan2?.pieces, S.pot2?.pieces })
                if (L != null) foreach (var p in L) yield return p;
        }
        static string Take(State S)
        {
            var sb = new StringBuilder("{");
            sb.Append("\"board\":[").Append(string.Join(",", S.board.Select(Kitchen.ToJson))).Append("],");
            sb.Append($"\"bowl\":{Cook.BowlJson(S.bowl)},\"pot\":{Cook.PotJson(S.pot)},\"pan\":{Cook.PanJson(S.pan)},\"plate\":{Cook.PlateJson(S.plate)},\"oven\":{Cook.OvenJson(S.oven)},\"sushi\":{SushiCook.StateJson(S.sushi)},");
            if (S.pan2 != null) sb.Append($"\"pan2\":{Cook.PanJson(S.pan2)},");
            if (S.pot2 != null) sb.Append($"\"pot2\":{Cook.PotJson(S.pot2)},");
            sb.Append("\"inv\":[").Append(string.Join(",", S.inv.Select(State.LotToJson))).Append("],");
            sb.Append("\"log\":[").Append(string.Join(",", S.log.Select(Q))).Append("],");
            sb.Append("\"debris\":[").Append(string.Join(",", S.debris.Select(d => $"{{\"key\":{Q(d.key)},\"x\":{N(d.x)},\"y\":{N(d.y)},\"w\":{N(d.w)}}}"))).Append("],");
            sb.Append($"\"waste\":{S.waste},\"wasteDay\":{N(S.wasteDay)},\"sharp\":{N(S.sharp)},\"boardDirty\":{(S.boardDirty ? "true" : "false")}}}");
            return sb.ToString();
        }
        static void Apply(State S, Snap sn)
        {
            var o = Json.Parse(sn.json);
            S.board.Clear(); foreach (var x in J.L(J.G(o, "board"))) S.board.Add(Kitchen.FromJson(x));
            S.bowl = Cook.BowlFrom(J.G(o, "bowl")); S.pot = Cook.PotFrom(J.G(o, "pot")); S.pan = Cook.PanFrom(J.G(o, "pan"));
            S.plate = Cook.PlateFrom(J.G(o, "plate")); S.oven = Cook.OvenFrom(J.G(o, "oven")); S.sushi = SushiCook.StateFrom(J.G(o, "sushi"));
            if (J.G(o, "pan2") != null) S.pan2 = Cook.PanFrom(J.G(o, "pan2"));
            if (J.G(o, "pot2") != null) S.pot2 = Cook.PotFrom(J.G(o, "pot2"));
            S.inv.Clear(); foreach (var x in J.L(J.G(o, "inv"))) S.inv.Add(State.LotFromJson(x));
            S.log.Clear(); foreach (var x in J.L(J.G(o, "log"))) if (x is string ls) S.log.Add(ls);
            S.debris.Clear(); foreach (var x in J.L(J.G(o, "debris"))) S.debris.Add(new Debris { key = J.S(x, "key"), x = J.D(x, "x"), y = J.D(x, "y"), w = J.D(x, "w", 90) });
            S.waste = J.I(o, "waste"); S.wasteDay = J.D(o, "wasteDay"); S.sharp = J.D(o, "sharp", S.sharp); S.boardDirty = J.B(o, "boardDirty");
            foreach (var p in AllPieces(S)) if (sn.ez.TryGetValue(p.id, out var e)) { p.ezG = e.g; p.ezK = e.k; p.ezD = e.d; p.ezN = e.n; p.ezT = e.t; p.kiri = e.kiri; }   // かんたんに切る の組（保存しない値）
        }
        /// <summary>形が変わったか（温度や置き場所は見ない）</summary>
        static string Sig(State S)
        {
            var sb = new StringBuilder();
            void Ps(string name, List<Piece> L) { if (L == null) return; sb.Append(name).Append(':'); foreach (var p in L) sb.Append(p.id).Append('/').Append(Math.Round(p.w)).Append(p.cut ? "c" + p.cuts : "").Append(p.peel.HasValue ? "p" + Math.Round(p.peel.Value * 5) : "").Append(p.look).Append(p.form).Append(p.pile ? "P" : "").Append(','); sb.Append(';'); }
            Ps("b", S.board); Ps("w", S.bowl?.pieces); Ps("f", S.pan?.pieces); Ps("n", S.pot?.pieces); Ps("l", S.plate?.pieces); Ps("o", S.oven?.pieces); Ps("s", S.sushi?.pieces); Ps("f2", S.pan2?.pieces); Ps("n2", S.pot2?.pieces);
            sb.Append(Math.Round(S.bowl?.pool?.w ?? 0)).Append('|').Append(Math.Round(S.plate?.pool?.w ?? 0)).Append('|').Append(S.plate?.sauces?.Count ?? 0).Append('|').Append(S.plate?.type);
            sb.Append('|').Append(Math.Round(S.pot?.oil ?? 0)).Append('|').Append(S.pan?.fats?.Count ?? 0);
            foreach (var l in S.inv) sb.Append(l.uid).Append(':').Append(Math.Round(l.amt * 10)).Append(',');
            return sb.ToString();
        }
        /// <summary>押しはじめ（キッチンの画面で）</summary>
        public static void Begin(State S)
        {
            if (S == null) return;
            pend = new Snap { json = Take(S), ez = AllPieces(S).GroupBy(p => p.id).ToDictionary(g => g.Key, g => { var p = g.First(); return (p.ezG, p.ezK, p.ezD, p.ezN, p.ezT, p.kiri); }) };
            pendSig = Sig(S); pendLog = S.log.Count; pendEpoch = epoch;
        }
        /// <summary>はなしたあと：形が変わっていれば記録する</summary>
        public static void Commit(State S)
        {
            var p = pend; pend = null; if (p == null || S == null || pendEpoch != epoch) return;
            if (Sig(S) == pendSig) return;
            p.label = S.log.Count > pendLog ? S.log[S.log.Count - 1] : "直前の操作";
            stack.Add(p); if (stack.Count > Max) stack.RemoveAt(0);
        }
        public static void Clear() { stack.Clear(); pend = null; epoch++; }
        /// <summary>戻す。戻したものの名前（なければ null）</summary>
        public static string Do(State S)
        {
            pend = null; if (stack.Count == 0 || S == null) return null;
            var sn = stack[stack.Count - 1]; stack.RemoveAt(stack.Count - 1);
            Apply(S, sn); return sn.label;
        }
        static string N(double v) => v.ToString("0.###", CultureInfo.InvariantCulture);
        static string Q(string s) => "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
    }
}
