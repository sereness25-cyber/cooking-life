// 炊飯器（キッチンの機材。ブラウザ版 ricecooker.js と同じ。数値は仮）
//  米を入れて水加減を選んで「炊く」→ 時間がたつと炊ける（保温）→「炊飯器から盛る」で取り出す
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class RcState { public bool on, done; public double g, water, rinse, t, w, qual = 1, ratio = 1.3; public int q = 3; }

    public static class RiceCook
    {
        public const double Dur = 2400;   // 炊ける時間（秒）
        public static readonly (string name, double r)[] Water = { ("かため", 1.15), ("ふつう", 1.3), ("やわらかめ", 1.45) };
        public static RcState R { get { var S = State.S; if (S.rcook == null) S.rcook = new RcState(); return S.rcook; } }
        static double Speed => State.S != null && State.S.layoutOwned.Contains("ricecooker") ? 1.6 : 1;   // 業務用炊飯器
        public static bool Busy => R.on || (R.done && R.w > 1);
        public static double Left => Math.Max(0, (Dur - R.t) / Speed);
        public static double Left0 => Dur / Speed;
        public static string WaterName(double r) { foreach (var x in Water) if (Math.Abs(x.r - r) < 1e-6) return x.name; return "ふつう"; }
        public static List<Piece> Kome(List<Piece> L) => L.Where(p => p.ing == "kome").ToList();

        public static void Put(List<Piece> L, Pool pool, int wi)
        {
            var ks = Kome(L); if (ks.Count == 0) return;
            double g = ks.Sum(p => p.dry > 0 ? p.dry : p.w), rin = ks.Min(p => p.rinsed), ratio = Water[wi].r;
            double qs = ks.Sum(p => p.q * (p.dry > 0 ? p.dry : p.w)) / Math.Max(1, g);
            foreach (var p in ks) L.Remove(p);
            if (pool != null && pool.w > 0 && pool.comp.Keys.All(k => k == "water")) { pool.comp.Clear(); pool.w = 0; pool.water = 0; }   // 研ぎ汁は捨てる
            var r = R; r.on = true; r.done = false; r.g = g; r.water = g * ratio; r.rinse = rin; r.q = (int)Math.Round(qs, MidpointRounding.AwayFromZero); r.t = 0; r.w = 0; r.ratio = ratio; r.qual = 1;
            State.S.LogStep($"米{Math.Round(g)}gを炊飯器で炊く（水加減 {Water[wi].name}）");
        }

        public static string Tick(double dt)
        {
            if (State.S == null) return null; var r = R; if (!r.on) return null;
            r.t += dt * Speed;
            if (r.t < Dur) return null;
            r.on = false; r.done = true; r.w = r.g + r.water; r.qual = r.rinse >= 2.5 ? 1 : .82;
            State.S.AddSpec("shari", 4);
            return $"炊飯器のご飯が炊けました（{WaterName(r.ratio)}）。「炊飯器から盛る」で取り出せます";
        }

        public static List<Piece> Take(double g)
        {
            var r = R; g = Math.Min(r.w, g); var ps = Kitchen.MakePieces("rice", g, r.q, 100);
            foreach (var p in ps) { p.core = p.mxB = p.mxT = 72; p.maxCore = 95; p.cooked = true; p.moist = 1; p.riceQ = r.qual; }
            r.w -= g; if (r.w < 1) { r.done = false; r.w = 0; }
            State.S.LogStep($"炊飯器からご飯を{Math.Round(g)}g盛る");
            return ps;
        }
    }
}
