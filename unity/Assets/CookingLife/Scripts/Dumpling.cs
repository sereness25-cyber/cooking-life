// 点心と手打ち麺（ブラウザ版 sushi.js の後半）：生地を伸ばす・麺に切る・皮を型抜き・包む・ひだ・破れ
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace CookingLife
{
    /// <summary>点心のピースの状態（ブラウザ版 p.dump）</summary>
    public class Dump
    {
        public string type = "gyoza"; public double fill, wrap, seal; public int pleats; public bool burst, @checked;
        public Dump Clone() => (Dump)MemberwiseClone();
        static string N(double v) => double.IsNaN(v) || double.IsInfinity(v) ? "0" : v.ToString("R", CultureInfo.InvariantCulture);
        public string ToJson() => $"{{\"type\":\"{type}\",\"fill\":{N(fill)},\"wrap\":{N(wrap)},\"seal\":{N(seal)},\"pleats\":{pleats},\"burst\":{(burst ? "true" : "false")},\"checked\":{(@checked ? "true" : "false")}}}";
        public static Dump FromJson(object o) => new Dump { type = J.S(o, "type", "gyoza"), fill = J.D(o, "fill"), wrap = J.D(o, "wrap"), seal = J.D(o, "seal"), pleats = J.I(o, "pleats"), burst = J.B(o, "burst"), @checked = J.B(o, "checked") };
    }

    public static class DumpCook
    {
        public class DT { public string name; public double fill; public int[] pleat; public double[] dims; }
        public static readonly Dictionary<string, DT> Types = new Dictionary<string, DT>
        {
            ["gyoza"] = new DT { name = "餃子", fill = 12, pleat = new[] { 5, 9 }, dims = new double[] { 70, 36, 18 } },
            ["suigyoza"] = new DT { name = "水餃子", fill = 12, pleat = new[] { 5, 9 }, dims = new double[] { 62, 38, 20 } },
            ["xlb"] = new DT { name = "小籠包", fill = 14, pleat = new[] { 10, 16 }, dims = new double[] { 44, 44, 30 } },
            ["shumai"] = new DT { name = "焼売", fill = 15, pleat = new[] { 3, 6 }, dims = new double[] { 36, 36, 30 } },
            ["harumaki"] = new DT { name = "春巻き", fill = 35, pleat = new[] { 2, 4 }, dims = new double[] { 110, 32, 30 } },
            ["nikuman"] = new DT { name = "肉まん", fill = 30, pleat = new[] { 10, 16 }, dims = new double[] { 90, 90, 45 } },
        };
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double G(Dictionary<string, double> d, string k) => d.TryGetValue(k, out var v) ? v : 0;
        static double Rand() => Kitchen.Rng.NextDouble();
        public static string LastNote;
        static void Spec(string k, double n) { var m = State.S.AddSpec(k, n); if (m != null) LastNote = m; }
        static List<Piece> L(string st) => st == "bowl" ? State.S.bowl.pieces : State.S.board;

        /// <summary>生地を2mmに伸ばす（ブラウザ版 rollDough）</summary>
        public static string RollDough(Piece p)
        {
            double side = Math.Sqrt(p.w * 1000 / 2);
            p.sheet = true; p.shaped = true; p.dims = new[] { side, side, 2 }; p.fw = side; p.fh = side; p.form = "paste";
            p.even = Clamp(.55 + State.S.SpecLv("seimen") * .05 + Rand() * .15, 0, 1);
            Spec("seimen", 2); State.S.LogStep("生地を伸ばす");
            return $"生地を2mmに伸ばした{(p.restT > 900 ? "（よく寝かせたので伸ばしやすい）" : "（寝かせると扱いやすい）")}";
        }
        /// <summary>伸ばした生地を麺に切る（幅 w mm）</summary>
        public static Piece Noodle(Piece p, double w)
        {
            var Lb = State.S.board; var q = p.Clone(); q.ing = "teuchi";
            double salt = G(q.comp, "salt"); q.comp = new Dictionary<string, double> { ["teuchi"] = q.w - salt }; if (salt > 0) q.comp["salt"] = salt;
            q.look = null; q.mixCol = null; q.sheet = false; q.pile = true; q.form = "solid"; q.shaped = false; q.cut = true;
            q.dims = new[] { p.fw, w, 2 }; q.n = Math.Max(2, (int)Math.Round(p.fw / w, MidpointRounding.AwayFromZero)); q.koshi = p.elastic + (p.restT > 900 ? .3 : 0); q.even = (p.even ?? .6) * (w < 2 ? .9 : 1); q.var = 1 - q.even.Value; q.name = null;
            int i = Lb.IndexOf(p); Lb[i] = q; Spec("seimen", 4); State.S.LogStep("生地を切って麺にする");
            return q;
        }
        /// <summary>伸ばした生地から皮を型抜き</summary>
        public static int CutWrappers(Piece p)
        {
            var Lb = State.S.board; int n = Math.Max(1, (int)Math.Floor(p.fw * p.fh / (Math.PI * 40 * 40) * .85)); Lb.Remove(p);
            for (int i = 0; i < n; i++)
            {
                var q = p.Clone(); q.Scale(1.0 / n); q.sheet = false; q.wrap = true; q.look = "wrapper"; q.dims = new double[] { 80, 80, 2 }; q.fw = 80; q.fh = 80; q.form = "solid";
                PlaceBoard(q); Lb.Add(q);
            }
            Spec("dimsum", 2); State.S.LogStep("生地から皮を作る");
            return n;
        }
        static void PlaceBoard(Piece p)
        {
            var Lb = State.S.board; double bx = 0, by = 0, bd = -1e9;
            for (int t = 0; t < 40; t++)
            {
                double x = (Rand() - .5) * (420 - p.fw), y = (Rand() - .5) * (270 - p.fh);
                double d = 1e9; foreach (var q in Lb) d = Math.Min(d, Math.Sqrt((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)) - (Math.Max(q.fw, q.fh) + Math.Max(p.fw, p.fh)) / 2);
                if (d > bd) { bd = d; bx = x; by = y; }
            }
            p.x = bx; p.y = by; p.rot = 0;
        }

        /// <summary>包む（ブラウザ版 dumplingModal の「包む」）。1個あたりの具 fg グラム。できた点心を返す</summary>
        public static List<Piece> Make(string st, List<Piece> sel, string type, double fg)
        {
            var wraps = sel.Where(p => p.wrap).ToList(); var fills = sel.Where(p => !p.wrap).ToList();
            double fillW = fills.Sum(p => p.w); int n = Math.Min(wraps.Count, (int)Math.Floor(fillW / fg));
            var made = new List<Piece>(); if (n <= 0 || fills.Count == 0) return made;
            var filling = fills.Count == 1 ? fills[0] : Kitchen.MergeInto(fills, false); var T = Types[type];
            for (int i = 0; i < n; i++)
            {
                var w = wraps[i]; var f = filling.Clone(); f.Scale(fg / filling.w);
                var q = w.Clone(); SushiCook.AbsorbInto(q, f); q.maxCore = Math.Min(w.maxCore, f.maxCore); q.mxB = q.mxT = q.core;
                q.wrap = false; q.look = "dump"; q.form = "dumpling"; q.dims = (double[])T.dims.Clone(); q.fw = T.dims[0]; q.fh = T.dims[1];
                var fi = f.ing != null ? Db.I(f.ing) : null; q.ing = fi != null && fi.kind != "season" ? f.ing : "mince"; q.name = null;
                q.dump = new Dump { type = type, fill = f.w, wrap = w.w }; q.hist = new Dictionary<string, double>();
                made.Add(q);
            }
            var Ls = L(st);
            foreach (var w in wraps.Take(n)) Ls.Remove(w);
            double used = fg * n;
            if (fills.Count == 1) { if (filling.w - used < 1) Ls.Remove(filling); else filling.Scale((filling.w - used) / filling.w); } else foreach (var f in fills) Ls.Remove(f);
            foreach (var q in made) { if (st == "bowl") Cook.Place(Ls, q, 98); else PlaceBoard(q); Ls.Add(q); }
            Spec("dimsum", 2); State.S.LogStep($"{T.name}を{n}個包む");
            return made;
        }
        /// <summary>ひだを1つ付ける</summary>
        public static string Pleat(Piece p)
        {
            var d = p.dump; d.pleats++; var ideal = Types[d.type].pleat;
            d.seal = Clamp(Eval.Bell(d.pleats, ideal[0], ideal[1]) + State.S.SpecLv("dimsum") * .02, 0, 1); Spec("dimsum", .6); Snd.P("pop");
            return d.pleats == ideal[0] ? $"{Types[d.type].name}：ひだ {d.pleats}（きれいに閉じた）" : $"ひだ {d.pleats}";
        }
        public static void AutoPleat(List<Piece> sel) { foreach (var p in sel) if (p.dump != null) { var i = Types[p.dump.type].pleat; p.dump.pleats = (int)Math.Round((i[0] + i[1]) / 2.0, MidpointRounding.AwayFromZero); p.dump.seal = 1; } }

        /// <summary>毎回の計算：生地を寝かせる・加熱中の点心が破れるか（ブラウザ版 doughRest・dumplingCheck）</summary>
        public static string Step(double dt)
        {
            var S = State.S; string msg = null;
            foreach (var Lx in new[] { S.board, S.bowl.pieces }) foreach (var p in Lx) if (Cook.IsDough(p) && G(p.comp, "yeast") <= 0) p.restT += dt;
            foreach (var Lx in new[] { S.pan.pieces, S.pot.pieces })
                foreach (var p in Lx)
                {
                    var d = p.dump; if (d == null || d.burst || d.@checked || p.core < 70) continue; d.@checked = true;
                    double lim = d.type == "gyoza" || d.type == "suigyoza" ? 2.2 : d.type == "xlb" ? 2.6 : d.type == "shumai" ? 2.9 : d.type == "harumaki" ? 3 : d.type == "nikuman" ? 1.7 : 2.4;
                    double ratio = d.fill / Math.Max(1, d.wrap);
                    double prob = Math.Max(0, (ratio - lim) * .8) + (1 - d.seal) * .55 - S.SpecLv("dimsum") * .03;
                    if (prob > 0 && Rand() < prob) { d.burst = true; p.moist = Math.Max(.4, p.moist - .15); msg = $"{Kitchen.PieceName(p)}が破れて具があふれた！（具が多すぎるか、包み方がゆるかったようです）"; }
                }
            return msg;
        }
    }
}
