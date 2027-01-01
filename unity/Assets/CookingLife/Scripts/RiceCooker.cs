// 炊飯器（キッチンの機材。ブラウザ版 ricecooker.js と同じ。数値は仮）
//  米を入れて水加減を選んで「炊く」→ 時間がたつと炊ける（保温）→「炊飯器から盛る」で取り出す
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class RcState { public bool on, done; public double g, water, rinse, t, w, qual = 1, ratio = 1.3; public int q = 3; public List<string> mixPs; public Dictionary<string, double> mixComp; public double mixW; }   // mix：一緒に炊く具（炊き込みご飯、takikomi.js）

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
            var gu = pool != null ? L.Where(p => p.form != "liquid").ToList() : new List<Piece>();   // ボウルの具・調味料も一緒に炊く（炊き込みご飯）
            var sea = pool != null ? pool.comp.Where(kv => kv.Key != "water" && kv.Value > .05).ToDictionary(kv => kv.Key, kv => kv.Value) : new Dictionary<string, double>();
            R.mixPs = null; R.mixComp = null; R.mixW = 0;
            if (gu.Count > 0 || sea.Count > 0) { R.mixPs = gu.Select(Kitchen.ToJson).ToList(); R.mixComp = sea; foreach (var p in gu) L.Remove(p); pool.comp.Clear(); pool.w = 0; pool.water = 0; }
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
            if (r.mixPs != null) { r.mixW = r.w; return "炊き込みご飯が炊けました！「炊飯器から盛る」で取り出せます"; }
            return $"炊飯器のご飯が炊けました（{WaterName(r.ratio)}）。「炊飯器から盛る」で取り出せます";
        }

        public static List<Piece> Take(double g)
        {
            var r = R; g = Math.Min(r.w, g); var ps = Kitchen.MakePieces("rice", g, r.q, 100);
            foreach (var p in ps) { p.core = p.mxB = p.mxT = 72; p.maxCore = 95; p.cooked = true; p.moist = 1; p.riceQ = r.qual; }
            var extra = new List<Piece>();
            if (r.mixPs != null)
            {
                double fr = g / Math.Max(1, r.mixW > 0 ? r.mixW : r.w), pw = Math.Max(1e-9, ps.Sum(p => p.w));
                foreach (var p in ps) { double sh = p.w / pw; if (r.mixComp != null) foreach (var kv in r.mixComp) { double a = kv.Value * fr * sh; p.comp[kv.Key] = (p.comp.TryGetValue(kv.Key, out var v0) ? v0 : 0) + a; p.w += a; } p.takikomi = true; p.hist["boil"] = 60; }
                foreach (var js in r.mixPs)
                {
                    var q = Kitchen.FromJson(Json.Parse(js)); var c = q.Clone(); c.Scale(fr); if (c.n > 0) c.n = Math.Max(1, (int)Math.Round(q.n * fr, MidpointRounding.AwayFromZero));
                    if (!c.pile && c.dims != null) { double k3 = Math.Pow(Math.Max(.05, fr), 1.0 / 3); for (int i = 0; i < c.dims.Length; i++) c.dims[i] *= k3; }
                    c.core = c.mxB = c.mxT = 72; c.maxCore = Math.Max(q.maxCore, 95); c.moist = 1; c.hist["boil"] = 60; extra.Add(c);
                }
            }
            ps.AddRange(extra);
            r.w -= g; if (r.w < 1) { r.done = false; r.w = 0; r.mixPs = null; r.mixComp = null; r.mixW = 0; }
            State.S.LogStep($"炊飯器からご飯を{Math.Round(g)}g盛る");
            return ps;
        }
    }
}
