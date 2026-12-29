// 寿司台（ブラウザ版 sushi.js）：シャリを取る・握る・ネタをのせる・軍艦・手巻き・いなり・巻き寿司・押し寿司・炙り
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace CookingLife
{
    public class TopInfo { public string ing; public bool raw; public double fresh; public int q; }

    /// <summary>寿司のピースの状態（ブラウザ版 p.sushi）</summary>
    public class Sushi
    {
        public string stage = "ball";   // ball / nigiri / gunkan / temaki / inari / rolling / log / maki / oshi
        public double shariG, dens, riceQ = .8, shariT, topG, topTh = 7, aburi, roll, tight, cutQ = -1; public int taps, fillN;
        public bool futo, nori, warned, hasTopTh;
        public List<string> tops = new List<string>(); public List<TopInfo> topInfo = new List<TopInfo>();
        public Sushi Clone() { var c = (Sushi)MemberwiseClone(); c.tops = new List<string>(tops); c.topInfo = topInfo.Select(t => new TopInfo { ing = t.ing, raw = t.raw, fresh = t.fresh, q = t.q }).ToList(); return c; }
        static string N(double v) => double.IsNaN(v) || double.IsInfinity(v) ? "0" : v.ToString("R", CultureInfo.InvariantCulture);
        static string B(bool b) => b ? "true" : "false";
        public string ToJson() =>
            $"{{\"stage\":\"{stage}\",\"shariG\":{N(shariG)},\"dens\":{N(dens)},\"riceQ\":{N(riceQ)},\"shariT\":{N(shariT)},\"topG\":{N(topG)},\"topTh\":{N(topTh)},\"hasTopTh\":{B(hasTopTh)},\"aburi\":{N(aburi)},\"roll\":{N(roll)},\"tight\":{N(tight)},\"cutQ\":{N(cutQ)},\"taps\":{taps},\"fillN\":{fillN},\"futo\":{B(futo)},\"nori\":{B(nori)},\"warned\":{B(warned)}," +
            $"\"tops\":[{string.Join(",", tops.Select(t => "\"" + t + "\""))}],\"topInfo\":[{string.Join(",", topInfo.Select(t => $"{{\"ing\":\"{t.ing}\",\"raw\":{B(t.raw)},\"fresh\":{N(t.fresh)},\"q\":{t.q}}}"))}]}}";
        public static Sushi FromJson(object o)
        {
            var s = new Sushi
            {
                stage = J.S(o, "stage", "ball"), shariG = J.D(o, "shariG"), dens = J.D(o, "dens"), riceQ = J.D(o, "riceQ", .8), shariT = J.D(o, "shariT"), topG = J.D(o, "topG"), topTh = J.D(o, "topTh", 7), hasTopTh = J.B(o, "hasTopTh"),
                aburi = J.D(o, "aburi"), roll = J.D(o, "roll"), tight = J.D(o, "tight"), cutQ = J.D(o, "cutQ", -1), taps = J.I(o, "taps"), fillN = J.I(o, "fillN"), futo = J.B(o, "futo"), nori = J.B(o, "nori"), warned = J.B(o, "warned"),
            };
            foreach (var t in J.L(J.G(o, "tops"))) s.tops.Add(J.Str(t));
            foreach (var t in J.L(J.G(o, "topInfo"))) s.topInfo.Add(new TopInfo { ing = J.S(t, "ing"), raw = J.B(t, "raw"), fresh = J.D(t, "fresh"), q = J.I(t, "q") });
            return s;
        }
    }

    public class SushiState { public List<Piece> pieces = new List<Piece>(); public string mode = "move"; }

    public static class SushiCook
    {
        static SushiState X => State.S.sushi;
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double G(Dictionary<string, double> d, string k) => d.TryGetValue(k, out var v) ? v : 0;
        static double Rand() => Kitchen.Rng.NextDouble();
        static int SpecLv(string k) => State.S.SpecLv(k);
        /// <summary>経験値を足す。レベルが上がったら Cook のお知らせへ</summary>
        static void Spec(string k, double n) { var m = State.S.AddSpec(k, n); if (m != null) LastNote = m; }
        public static string LastNote;

        public static bool ShariOK(Piece p) => p != null && p.ing == "rice" && G(p.comp, "vinegar") > 0;
        public static void AbsorbInto(Piece dst, Piece src)
        {
            foreach (var kv in src.comp) dst.comp[kv.Key] = G(dst.comp, kv.Key) + kv.Value;
            for (int d = 0; d < 8; d++) dst.ext[d] += src.ext[d];
            dst.w += src.w; dst.water0 += src.water0; dst.coat += src.coat; dst.contam = dst.contam || src.contam; dst.fresh = Math.Min(dst.fresh, src.fresh);
        }
        static void Remove(params Piece[] list) { foreach (var p in list) X.pieces.Remove(p); }
        static TopInfo TopInfoOf(Piece p) => new TopInfo { ing = p.ing, raw = p.maxCore < 45, fresh = p.fresh, q = p.q };
        /// <summary>まな板・オーブンと同じ置き方（ブラウザ版 placePiece('sushi')）</summary>
        public static void Place(Piece p)
        {
            double bx = 0, by = 0, bd = -1e9;
            for (int t = 0; t < 40; t++)
            {
                double x = (Rand() - .5) * (420 - p.fw), y = (Rand() - .5) * (270 - p.fh);
                double d = 1e9; foreach (var q in X.pieces) d = Math.Min(d, Math.Sqrt((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)) - (Math.Max(q.fw, q.fh) + Math.Max(p.fw, p.fh)) / 2);
                if (d > bd) { bd = d; bx = x; by = y; }
            }
            p.x = bx; p.y = by; p.rot = 0;
        }
        public static void AddToSushi(Piece p) { State.S.LogStep($"{Kitchen.PieceName(p)}を寿司台へ"); Place(p); X.pieces.Add(p); }

        /// <summary>シャリを g グラムずつ n 個取る（ブラウザ版 takeShari）。できたシャリ玉を返す</summary>
        public static List<Piece> TakeShari(Piece src, double g, int n)
        {
            var made = new List<Piece>(); n = (int)Clamp(n, 1, 12);
            for (int i = 0; i < n && src.w >= g + .5; i++)
            {
                var q = src.Clone(); q.Scale(g / src.w); src.Scale((src.w - g) / src.w); src.n = Math.Max(1, (int)Math.Round(src.n * src.w / (src.w + g), MidpointRounding.AwayFromZero));
                q.pile = false; q.n = 1; q.form = "solid"; q.dims = new double[] { 42, 22, 20 }; q.fw = 42; q.fh = 24; q.look = "sushi"; q.name = null;
                q.sushi = new Sushi { stage = "ball", shariG = g, riceQ = src.riceQ ?? .8, shariT = src.core };
                Place(q); X.pieces.Add(q); made.Add(q);
            }
            if (src.w < 2) Remove(src);
            State.S.LogStep($"シャリを{g}gずつ取る");
            return made;
        }

        static double[] KiriSliceDims(double th) => new[] { Math.Max(th * 4.5, 30), Math.Max(th * 3, 22), th };
        /// <summary>切り付けのひと山から1切れ取り出す（ブラウザ版 kiriTakeOne）</summary>
        static Piece KiriTakeOne(Piece t)
        {
            if (t == null || !t.kiri || !t.pile || t.n < 2) return t;
            int n = t.n; double th = t.kiriTh > 0 ? t.kiriTh : 7; var one = t.Clone(); one.Scale(1.0 / n);
            one.n = 1; one.pile = false; one.dims = KiriSliceDims(th); one.fw = one.dims[0]; one.fh = one.dims[1];
            t.Scale((n - 1.0) / n); t.n = n - 1;
            if (t.n == 1) { t.pile = false; t.dims = KiriSliceDims(th); t.fw = t.dims[0]; t.fh = t.dims[1]; } else { double f = Math.Sqrt((n - 1.0) / n); t.fw *= f; t.fh *= f; }
            return one;
        }
        /// <summary>握り・軍艦・手巻き・いなり（ブラウザ版 makeSushi）。知らせる文を返す</summary>
        public static string MakeSushi(string type, List<Piece> sel)
        {
            var ball = sel.FirstOrDefault(p => p.sushi != null && p.sushi.stage == "ball"); if (ball == null) return null;
            var tops = sel.Where(p => p != ball && p.sushi == null && p.ing != "nori" && p.ing != "aburaage" && p.ing != "rice").ToList();
            var nori = sel.FirstOrDefault(p => p.ing == "nori"); var age = sel.FirstOrDefault(p => p.ing == "aburaage");
            if (type == "nigiri" && tops.Count == 0) return "ネタを選んでください";
            if (type == "gunkan" && nori == null) return "海苔を選んでください";
            tops = tops.Select(KiriTakeOne).ToList();   // 切り付けのひと山からは、1切れだけ使う
            var s = ball.sushi; s.stage = type; s.shariT = ball.core;
            foreach (var t in tops) { s.tops.Add(t.ing); s.topInfo.Add(TopInfoOf(t)); s.topG += t.w; if (type == "nigiri") { s.topTh = Math.Min(t.dims[0], Math.Min(t.dims[1], t.dims[2])); s.hasTopTh = true; } AbsorbInto(ball, t); }
            if (nori != null && type != "inari")
            {
                double g = Math.Min(nori.w, 1.5); var q = nori.Clone(); q.Scale(g / nori.w); AbsorbInto(ball, q);
                if (nori.w - g < .3) Remove(nori); else nori.Scale((nori.w - g) / nori.w);
                s.nori = true;
            }
            if (age != null && type == "inari") { AbsorbInto(ball, age); s.topG += age.w; Remove(age); }
            Remove(tops.ToArray());
            var dimsBy = type == "nigiri" ? new double[] { 48, 24, 22 } : type == "gunkan" ? new double[] { 34, 30, 30 } : type == "temaki" ? new double[] { 90, 45, 40 } : new double[] { 55, 35, 30 };
            ball.dims = dimsBy; ball.fw = dimsBy[0]; ball.fh = dimsBy[1];
            Spec("nigiri", 3); State.S.LogStep($"{Kitchen.PieceName(ball)}を作る");
            return type == "nigiri" && s.dens < .2 ? "ほとんど握っていない…シャリが崩れやすい（「握る」で押し続けよう）" : $"{Kitchen.PieceName(ball)}ができた";
        }

        /// <summary>巻きすに並べる（ブラウザ版 startRoll）</summary>
        public static Piece StartRoll(List<Piece> sel)
        {
            var nori = sel.FirstOrDefault(p => p.ing == "nori"); var shari = sel.FirstOrDefault(p => ShariOK(p) && p.sushi == null);
            if (nori == null || shari == null) return null;
            var fills = sel.Where(p => p != nori && p != shari && p.sushi == null).ToList();
            var roll = shari.Clone(); roll.pile = false; roll.n = 1; roll.form = "solid"; roll.look = "sushi";
            roll.sushi = new Sushi { stage = "rolling", shariG = shari.w, riceQ = shari.riceQ ?? .8, shariT = shari.core, tops = fills.Select(f => f.ing).ToList(), topInfo = fills.Select(TopInfoOf).ToList(), fillN = fills.Count, nori = true };
            foreach (var f in fills) { roll.sushi.topG += f.w; AbsorbInto(roll, f); }
            AbsorbInto(roll, nori);
            roll.dims = new double[] { 190, 120, 4 }; roll.fw = 190; roll.fh = 120; roll.x = 0; roll.y = 0;
            Remove(nori, shari); Remove(fills.ToArray()); X.pieces.Add(roll); X.mode = "move";
            return roll;
        }

        /// <summary>巻きすで1回巻く（上へスワイプ）。dy は mm、dt はミリ秒。巻き上がったら文を返す</summary>
        public static string RollSwipe(Piece p, double dy, double dt)
        {
            if (dy < 25) return null;
            double sp = dy / Math.Max(1, dt); var s = p.sushi;
            double tq = sp < .25 ? .3 : sp < 1.3 ? .65 + (Rand() - .5) * .15 : .95;
            s.tight = s.roll > 0 ? (s.tight * s.roll + tq * .34) / (s.roll + .34) : tq; s.roll = Math.Min(1, s.roll + .34); Snd.P("pop");
            Spec("maki", 2);
            if (s.roll >= 1)
            {
                s.stage = "log"; s.futo = s.fillN >= 3 || s.shariG >= 150; p.fw = s.futo ? 200 : 180; p.fh = s.futo ? 55 : 32;
                State.S.LogStep("巻きすで巻く");
                return $"巻き上がった（巻きのかたさ {(s.tight < .45 ? "ゆるい" : s.tight > .8 ? "きつい" : "ちょうどいい")}）。「切り分ける」で切ろう";
            }
            return $"巻き {Math.Round(s.roll * 100)}%";
        }

        /// <summary>巻き寿司を n 等分（ブラウザ版 cutRoll）</summary>
        public static void CutRoll(Piece log, int n)
        {
            var S = State.S; var s = log.sushi;
            double cutQ = Clamp(S.sharp / 85, .3, 1) * (s.tight < .35 ? .7 : 1) * (.85 + Db.Lvl(S.Skill("knife")) * .015);
            Remove(log);
            for (int i = 0; i < n; i++)
            {
                var q = log.Clone(); q.Scale(1.0 / n); q.sushi = s.Clone(); q.sushi.stage = "maki"; q.sushi.cutQ = cutQ; q.sushi.shariG = s.shariG / n; q.sushi.topG = s.topG / n;
                double d = s.futo ? 52 : 30; q.dims = new[] { d, d, 20 }; q.fw = d; q.fh = d; q.x = log.x - log.fw / 2 + (i + .5) * log.fw / n; q.y = log.y; q.rot = 0; X.pieces.Add(q);
            }
            S.sharp = Math.Max(5, S.sharp - n * .15); Spec("maki", 3); var m = S.AddXP("knife", n); if (m != null) LastNote = m;
            Snd.P("chop"); S.LogStep($"巻き寿司を{n}等分に切る");
        }

        /// <summary>押し寿司（ブラウザ版 makeOshi）</summary>
        public static Piece MakeOshi(List<Piece> sel)
        {
            var shari = sel.FirstOrDefault(p => ShariOK(p) && p.sushi == null); if (shari == null) return null;
            var tops = sel.Where(p => p != shari && p.sushi == null && p.ing != "nori").ToList();
            var q = shari.Clone(); q.pile = false; q.n = 1; q.form = "solid"; q.look = "sushi";
            q.sushi = new Sushi { stage = "oshi", shariG = shari.w, dens = .8, taps = 5, riceQ = shari.riceQ ?? .8, shariT = shari.core, tops = tops.Select(t => t.ing).ToList(), topInfo = tops.Select(TopInfoOf).ToList() };
            foreach (var t in tops) { q.sushi.topG += t.w; AbsorbInto(q, t); }
            q.dims = new double[] { 120, 60, 30 }; q.fw = 120; q.fh = 60;
            Remove(shari); Remove(tops.ToArray()); Place(q); X.pieces.Add(q); Spec("nigiri", 2);
            State.S.LogStep("押し寿司にする");
            return q;
        }

        /// <summary>バーナーで炙る</summary>
        public static void Aburi(List<Piece> sel)
        {
            foreach (var p in sel)
            {
                var s = p.sushi; if (s == null || s.tops.Count == 0) continue;
                s.aburi += .32; p.brT += .32; p.ext[7] += p.w * .06; p.ext[4] += p.w * .02; if (s.aburi > 1) p.ext[3] += p.w * .05;
                foreach (var t in s.topInfo) t.raw = t.raw && s.aburi < .6;
            }
            Snd.P("crack"); State.S.LogStep("ネタを炙る");
        }
        public static void AutoNigiri(List<Piece> sel) { foreach (var p in sel) if (p.sushi != null && p.sushi.stage == "ball") { p.sushi.dens = .62; p.sushi.taps = 5; } }

        /// <summary>握る：押し続けているあいだ（held はミリ秒、dtr は秒）</summary>
        public static void PressHold(Piece p, double held, double dtr)
        {
            if (held < 180) return; var s = p.sushi;
            s.dens += dtr * (.42 + Math.Sin(held / 90) * .04) * (1 - SpecLv("nigiri") * .02);
        }
        /// <summary>握る：指をはなしたとき。軽くタップなら形を整える。知らせる文を返す</summary>
        public static string PressUp(Piece p, bool tap)
        {
            var s = p.sushi; if (tap) { s.taps++; s.dens += .025; Snd.P("pop"); }
            Spec("nigiri", .5);
            if (s.dens > .95 && !s.warned) { s.warned = true; return "握りすぎてシャリが潰れた…"; }
            return null;
        }

        /// <summary>ボウルのシャリをうちわであおぐ</summary>
        public static void Fan()
        {
            foreach (var p in State.S.bowl.pieces.Where(q => q.ing == "rice")) { p.core = Math.Max(22, p.core - 5); p.gloss += .2; }
            Spec("shari", 1);
        }

        public static string StateJson(SushiState X) => $"{{\"mode\":\"{X.mode}\",\"pieces\":[{string.Join(",", X.pieces.Select(Kitchen.ToJson))}]}}";
        public static SushiState StateFrom(object o)
        {
            var X = new SushiState(); if (J.O(o) == null) return X;
            X.mode = J.S(o, "mode", "move"); foreach (var x in J.L(J.G(o, "pieces"))) X.pieces.Add(Kitchen.FromJson(x));
            return X;
        }
    }
}
