// 料理の評価（ブラウザ版 sim.js の evaluateDish / texScore / features / matchRecipe と、
// parts.js・sushi.js・bake.js・debug.js・ranch.js の上書きをまとめて移したもの）
// 寿司・点心・おにぎり・オーブン・発酵・ひき肉の配合は Unity 版にまだないので「ない」として計算する（ブラウザ版でそれらを使わないときと同じ答え）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class Features
    {
        public Dictionary<string, double> ingG = new Dictionary<string, double>();
        public Dictionary<string, HashSet<string>> meth = new Dictionary<string, HashSet<string>>();
        public Dictionary<string, string> cutOf = new Dictionary<string, string>();
        public double eggStir, beefThick, proofMax, glutenMax, airMax, braise, oni; public int oniN;
        public bool eggMixed, eggWhole, kneaded, soup, filleted, tempered, teuchi, burst, takikomi;
        public Dictionary<string, double> parts = new Dictionary<string, double>();
        public Features raw;
        // 寿司・点心（Unity 版ではまだ作れないので空）
        public HashSet<string> sushiTypes = new HashSet<string>(), sushiTops = new HashSet<string>(), dump = new HashSet<string>();
        public bool sushiAburi; public int sushiN;
        public double G(string k) => ingG.TryGetValue(k, out var v) ? v : 0;
        public bool Has(string k) => G(k) != 0;
    }

    public class DishEval
    {
        public string slLocked;   // 店のレベルが足りなくて、当てはまらなかったレシピ
        /// <summary>同じ評価で、量と名前だけちがう1皿（まとめて作った料理を分けたとき）</summary>
        public DishEval CloneFor(double w, string nm) { var e = (DishEval)MemberwiseClone(); e.W = w; e.name = nm; return e; }
        public int total; public double taste, texture, aroma, look, tech, creat;
        public string cls, match, name; public double matchScore, W, temp, meatG, vegG, cost, avgQ, burntShare;
        public bool drink; public string kind; public string info; public int deco;   // ドリンク（ブラウザ版 evaluateDrink の drink・kind）
        public double[] c; public Features f; public List<string> notes = new List<string>(), unsafeL = new List<string>(); public bool soup;
    }

    public static class Eval
    {
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double Lerp(double a, double b, double t) => a + (b - a) * t;
        static double G(Dictionary<string, double> d, string k) => d.TryGetValue(k, out var v) ? v : 0;
        public static double Bell(double x, double lo, double hi) { if (x >= lo && x <= hi) return 1; double tol = Math.Max(hi - lo, Math.Max(Math.Abs(lo) * .5, 1e-3)) * .8; return Clamp(1 - (x < lo ? lo - x : x - hi) / tol, 0, 1); }
        static double[] Hx(string h) { var c = (h ?? "#cccccc").TrimStart('#'); int v = Convert.ToInt32(c.Substring(0, Math.Min(6, c.Length)), 16); return new double[] { (v >> 16) & 255, (v >> 8) & 255, v & 255 }; }
        static double[] MixC(double[] a, double[] b, double t) => new[] { Lerp(a[0], b[0], t), Lerp(a[1], b[1], t), Lerp(a[2], b[2], t) };
        static string ReplaceFirst(string s, string a, string b) { int i = s.IndexOf(a, StringComparison.Ordinal); return i < 0 ? s : s.Substring(0, i) + b + s.Substring(i + a.Length); }
        static bool IsSeason(string id) { var I = Db.I(id); return I != null && I.kind == "season"; }
        static bool MainIng(string k) { var I = Db.I(k); return I != null && (I.kind != "season" || I.main); }
        static Prof ProfOf(string ing) => Db.ProfOf(ing);
        static bool IsDough(Piece p) => (G(p.comp, "bflour") + G(p.comp, "flour")) > p.w * .22 && G(p.comp, "mince") <= 0;

        // ---------- 味 ----------
        public static double[] TasteVec(Piece p)
        {
            var v = (double[])p.ext.Clone();
            double[] qmT = { .82, .82, .95, 1.05, 1.15, 1.25 };
            double qm = qmT[(int)Clamp(Math.Round((double)(p.q == 0 ? 2 : p.q), MidpointRounding.AwayFromZero), 1, 5)];
            double fr = p.fresh < 40 ? .8 : p.fresh < 70 ? .92 : 1;
            foreach (var kv in p.comp)
            {
                var I = Db.I(kv.Key); if (I == null) continue; double g = kv.Value; var T = I.taste;
                double ck = 0; if (I.cookShift) ck = Clamp((p.maxCore - 50) / 30, 0, 1);
                for (int d = 0; d < 8; d++)
                {
                    double t = T[d];
                    if (I.cookShift) { if (d == 5) t *= (1 - ck * .9); if (d == 0) t *= (1 + ck * .9); if (d == 7 && I.aromaHeat) t *= (1 - ck * .3); }
                    if (I.kind != "season") { if (d == 4 || d == 6 || d == 7) t *= qm * fr; }
                    v[d] += g * t;
                }
            }
            return v;
        }
        public static double[] PoolVec(Pool pl)
        {
            var v = (double[])pl.ext.Clone();
            foreach (var kv in pl.comp) { var I = Db.I(kv.Key); if (I == null) continue; for (int d = 0; d < 8; d++) v[d] += kv.Value * I.taste[d]; }
            return v;
        }
        public static (double[] c, double W) TasteOf(List<Piece> pieces, IEnumerable<Pool> pools)
        {
            var v = new double[8]; double W = 0;
            foreach (var p in pieces) { var t = TasteVec(p); for (int d = 0; d < 8; d++) v[d] += t[d]; W += p.w; }
            foreach (var pl in pools) if (pl != null && pl.w > .5) { var t = PoolVec(pl); for (int d = 0; d < 8; d++) v[d] += t[d]; W += pl.w; }
            return (v.Select(x => W > 0 ? Math.Max(0, x / W) : 0).ToArray(), W);
        }
        public static List<string> TasteComments(double[] c)
        {
            var o = new List<string>(); double s = c[1];
            o.Add(s < .45 ? "塩味がかなり足りない" : s < .75 ? "やや薄味" : s <= 1.25 ? "ちょうどいい塩加減" : s <= 1.6 ? "塩味が少し強い" : "しょっぱい！");
            if (c[4] < .45) o.Add("うま味が物足りない"); else if (c[4] > 1.1) o.Add("うま味がしっかり感じられる");
            if (c[0] > 1.5) o.Add("甘すぎる"); else if (c[0] > .7) o.Add("甘みがある");
            if (c[2] > .9) o.Add("酸っぱい"); else if (c[2] > .3) o.Add("ほどよい酸味");
            if (c[3] > .3) o.Add("焦げたような苦味がある");
            if (c[5] > 1) o.Add("かなり辛い"); else if (c[5] > .25) o.Add("ピリッと辛い");
            if (c[6] > 2.2) o.Add("油っぽい"); else if (c[6] > .8) o.Add("コクがある");
            if (c[7] > .5) o.Add("香りがよい"); else if (c[7] < .15) o.Add("香りが弱い");
            return o;
        }

        // ---------- 部位（parts.js） ----------
        public class PartA { public double fat, tender, coll, grain, crunchy, umami; }
        public static PartA PiecePart(Piece p)
        {
            double w = 0; var a = new PartA();
            foreach (var kv in p.origin ?? p.comp)
            {
                var pd = Db.I(kv.Key)?.part; if (pd == null || pd.byp) continue; double g = kv.Value; w += g;
                a.fat += pd.fat * g; a.tender += pd.tender * g; a.coll += pd.coll * g; a.grain += pd.grain * g; a.crunchy += pd.crunchy * g; a.umami += pd.umami * g;
            }
            if (w < 1) return null;
            a.fat /= w; a.tender /= w; a.coll /= w; a.grain /= w; a.crunchy /= w; a.umami /= w;
            if (p.ind != null) { a.fat *= p.ind.fatMul; a.tender = Clamp(a.tender * p.ind.tenderMul, 0, 1.1); }
            a.tender = Clamp(a.tender + p.agedTender, 0, 1.15);
            return a;
        }
        static string AliasOf(string id) { var I = Db.I(id); if (I == null) return id; return I.alias ?? id; }

        // ---------- 食感 ----------
        static double? SpecialTex(Piece p)
        {
            var su = p.sushi;
            if (su != null)
            {
                double shariG = su.shariG > 0 ? su.shariG : p.w; double vin = G(p.comp, "vinegar") / Math.Max(1, shariG);
                double shariQ = su.riceQ * (.5 + .5 * Bell(vin, .05, .13));
                double tempS = Bell(su.shariT, 22, 40); double v;
                int nl = State.S.SpecLv("nigiri");
                if (su.stage == "ball") v = .3;
                else if (su.stage == "maki" || su.stage == "log") v = .3 * Bell(su.tight, .45, .8) + .25 * shariQ + .2 * (su.cutQ >= 0 ? su.cutQ : .8) + .15 * tempS + .1 * Clamp(su.fillN / 2.0, 0, 1);
                else if (su.stage == "rolling") v = .2;
                else
                {
                    double ratio = su.topG / Math.Max(1, shariG);
                    var ideal = su.stage == "gunkan" ? new[] { .25, .8 } : su.stage == "temaki" ? new[] { .4, 1.4 } : su.stage == "inari" ? new[] { .3, 1.0 } : new[] { .45, 1.15 };
                    double densS = su.stage == "nigiri" ? Bell(su.dens, .48 - nl * .01, .76 + nl * .01) : .9;
                    double shapeS = su.stage == "nigiri" ? Clamp(su.taps / 5.0, 0, 1) : .9;
                    double thick = su.topTh > 0 ? su.topTh : 7; double cutS = su.stage == "nigiri" ? Bell(thick, 4.5 - State.S.SpecLv("kiritsuke") * .1, 10) : 1;
                    double topS = 1; if (su.aburi > 0) topS = su.aburi > 1 ? .4 : Bell(su.aburi, .15, .75);
                    v = .28 * densS + .12 * shapeS + .2 * shariQ + .12 * tempS + .14 * Bell(ratio, ideal[0], ideal[1]) + .07 * cutS + .07 * topS;
                    if (su.dens > .95) v -= .25; if (su.stage == "nigiri" && su.dens < .25) v -= .2;
                }
                return Clamp(v, 0, 1.05);
            }
            var du = p.dump;
            if (du != null)
            {
                var mp = ProfOf("mince"); double v = p.maxCore >= mp.safe ? .7 : .25;
                v += .12 * du.seal + .08 * Bell(du.fill / Math.Max(1, du.wrap), .9, 2.1);
                double br = Math.Max(p.brB, p.brT);
                if (du.type == "gyoza" && G(p.hist, "pan") > 30) v += br >= .3 && br <= .95 ? .12 : -.05;
                if ((du.type == "xlb" || du.type == "shumai" || du.type == "nikuman" || du.type == "suigyoza") && G(p.hist, "steam") + G(p.hist, "boil") > 60) v += .1;
                if (du.type == "harumaki" && G(p.hist, "fry") > 30) v += br >= .3 && br <= .9 ? .12 : 0;
                if (du.burst) v -= .35;
                return Clamp(v, 0, 1.1);
            }
            if (p.ing == "kome") return .05;
            if (p.ing == "rice" && p.riceQ != null) { double v = .55 + .4 * p.riceQ.Value; if (G(p.hist, "pan") > 20) v += p.crisp * .1 - (p.moist > .97 ? .08 : 0); if (p.mash > 1) v -= .15; return Clamp(v, 0, 1.05); }
            if (p.ing == "tofu" || G(p.comp, "tofu") > p.w * .5) return Clamp(.95 - Math.Min(.6, p.broken * .4), 0, 1);
            if (p.ing == "teuchi")
            {
                var pr = ProfOf("teuchi"); double v = p.soft < .12 ? 0 : p.soft < pr.ideal[0] ? Lerp(.4, 1, p.soft / pr.ideal[0]) : p.soft <= pr.ideal[1] ? 1 : p.soft > pr.over ? .45 : .75;
                v *= .75 + .25 * Bell(p.koshi, .7, 2); v *= .85 + .15 * (p.even ?? .7); return v;
            }
            if (Cook.IsChoco(p)) { double s = p.core > 30 ? .65 : p.tState == 3 ? 1 : .55; if (p.scorch) s -= .3; return s; }
            if (IsDough(p))
            {
                if (G(p.hist, "oven") < 30 && G(p.hist, "pan") < 30 && G(p.hist, "fry") < 20) return .15;
                double s = p.baked || p.maxCore >= 92 ? .72 : .35; double br = Math.Max(p.brT, p.brB);
                if (G(p.comp, "yeast") > 0)
                {
                    if (p.elastic >= .6 && p.elastic <= 2.4) s += .1; else s -= .08;
                    double pr = p.proof; if (pr >= .7 && pr <= 1.45) s += .15; else if (pr < .4) s -= .15; else if (pr > 1.7) s -= .15;
                    if (br >= .4 && br <= .95) s += .08;
                }
                else if (G(p.comp, "egg") > p.w * .25) { s += p.air > .5 ? .22 : -.1; if (br >= .25 && br <= .8) s += .06; }
                else { if (br >= .35 && br <= .9) s += .2; if (p.elastic > 1) s -= .1; }
                if (p.moist < .72) s -= .15;
                s += State.S.SpecLv(G(p.comp, "yeast") > 0 ? "bread" : "pastry") * .006;
                return s;
            }
            return null;
        }
        static double SpecialPenalty(Piece p)
        {
            var I = p.I; double d = 0;
            if (I != null && I.wholeFish && !p.filleted) { if (!p.gutted) d += .35; if ((p.peel ?? 0) < .8) d += .15; }
            if (p.ing == "shrimp") { if ((p.peel ?? 0) < .8 && !(G(p.hist, "fry") > 0)) d += .2; d += .1; }   // 背わた取りはまだない
            if (p.ing == "ara") d += .5;
            if (G(p.comp, "cheese") != 0 && p.melted) d -= .08;
            return d;
        }
        static List<string> SpecialNotes(List<Piece> pieces)
        {
            var n = new List<string>();
            if (pieces.Any(p => (p.I?.wholeFish ?? false) && !p.gutted && !p.filleted)) n.Add("魚の内臓が残っている");
            if (pieces.Any(p => p.ing == "shrimp")) n.Add("エビの背わたが残っている");
            if (pieces.Any(p => IsDough(p) && p.proof > 1.7)) n.Add("過発酵");
            if (pieces.Any(p => IsDough(p) && G(p.comp, "yeast") != 0 && p.proof < .4 && G(p.hist, "oven") != 0)) n.Add("発酵不足で生地が詰まっている");
            if (pieces.Any(p => Cook.IsChoco(p) && p.tState != 3 && p.core < 28)) n.Add("チョコの表面が白くなった（温度の調整に失敗）");
            if (pieces.Any(p => p.sushi != null && p.sushi.dens > .95)) n.Add("シャリを握りすぎて潰れている");
            if (pieces.Any(p => p.sushi != null && p.sushi.stage == "nigiri" && p.sushi.dens < .25)) n.Add("握りが弱くシャリが崩れる");
            if (pieces.Any(p => p.ing == "kome")) n.Add("米に芯が残っている");
            if (pieces.Any(p => p.dump != null && p.dump.burst)) n.Add("点心が破れている");
            if (pieces.Any(p => p.broken > 1)) n.Add("豆腐が崩れている");
            if (pieces.Any(p => G(p.comp, "huajiao") != 0)) n.Add("花椒のしびれ");
            return n;
        }
        static double TexBase(Piece p)
        {
            var sx = SpecialTex(p);
            if (sx != null) { double s2 = sx.Value; double b2 = Math.Max(p.brB, p.brT); if (b2 > 1.15) s2 *= Math.Max(.15, 1 - (b2 - 1.15) * 1.3); return Clamp(s2 - SpecialPenalty(p), 0, 1.1); }
            var I = p.I; var pr = ProfOf(p.ing);
            double s = .8;
            if (p.look == "mix" && p.form == "paste")
            {
                var mp = Db.Profs.TryGetValue("mince", out var m0) ? m0 : Prof.None; double mc = p.maxCore;
                s = mc < mp.safe ? .25 : mc <= mp.ideal[1] ? 1 : mc <= mp.ok[1] ? .8 : .55;
                s *= Lerp(.7, 1, Clamp((p.moist - .65) / .25, 0, 1));
                if (p.elastic < .3) s -= .15; else if (p.elastic > 1.8) s -= .1;
                if (p.form == "paste" && !p.shaped && G(p.hist, "pan") > 0) s -= .05;
            }
            else if (pr.meat)
            {
                double mc = p.maxCore;
                if (mc < 40) s = .2;
                else if (pr.safe > 0 && mc < pr.safe) s = .3;
                else if (mc >= pr.ideal[0] && mc <= pr.ideal[1]) s = 1;
                else if (mc >= pr.ok[0] && mc <= pr.ok[1]) s = .78;
                else if (mc > pr.over) s = .42; else s = .6;
                s *= Lerp(.72, 1, Clamp((p.moist - .68) / .25, 0, 1));
                double cooked = G(p.hist, "pan") + G(p.hist, "fry"); double br = Math.Max(p.brB, p.brT);
                if (cooked > 20) { if (br >= .35 && br <= 1) s += .08; else if (br < .15) s -= .08; }
                if (p.crisp > .5) s += .06;
            }
            else if (pr.egg)
            {
                if (p.form == "egg") { double mc = p.maxCore; s = mc < 55 ? .4 : mc < 62 ? .75 : mc <= 80 ? 1 : mc <= 88 ? .85 : .7; }
                else
                {
                    bool set = p.mxB > 74 && p.maxCore > 64;
                    if (!set) s = p.maxCore < 45 ? .35 : .55; else s = p.maxCore > 96 ? .68 : p.maxCore > 88 ? .85 : 1;
                    if (p.air > .4) s += .05;
                    if (p.look == "mix" && p.uni < .7) s -= .1;
                }
            }
            else if (pr.rice) { s = .85 + (G(p.hist, "pan") > 20 ? .1 : 0) + p.crisp * .05; if (p.moist < .7) s -= .2; }
            else if (pr.softTime > 0)
            {
                double so = p.soft;
                if (so < .12) s = pr.rawOk;
                else if (so >= pr.ideal[0] && so <= pr.ideal[1]) s = 1;
                else if (so < pr.ideal[0]) s = Lerp(Math.Max(pr.rawOk, .4), 1, so / pr.ideal[0]);
                else if (so > pr.over) s = .45; else s = Lerp(1, .6, (so - pr.ideal[1]) / (pr.over - pr.ideal[1]));
                if (p.crumble) s -= .1;
                if (p.crisp > .5) s += .05;
                if (I != null && I.peel > 0 && p.peel != null && p.peel < .7 && p.ing != "potato") s -= .2;
            }
            double brr = Math.Max(p.brB, p.brT);
            if (brr > 1.15) s *= Math.Max(.15, 1 - (brr - 1.15) * 1.3);
            if (p.shell > 0) s -= .25 * Math.Min(1, p.shell);
            s -= SpecialPenalty(p);
            return Clamp(s, 0, 1.1);
        }
        public static double TexScore(Piece p)
        {
            double s = TexBase(p);
            if (p.ground && p.origin != null)   // ひき肉：脂の割合で食感が変わる（parts.js texScore）
            {
                double fw = 0, ww = 0; foreach (var kv in p.origin) { var pd = Db.I(kv.Key)?.part; if (pd == null) continue; fw += pd.fat * kv.Value; ww += kv.Value; }
                if (ww > 0) { double fat = fw / ww; s += fat < .08 ? -.1 : fat <= .3 ? .05 : fat > .42 ? -.05 : 0; }
                return Clamp(s, 0, 1.1);
            }
            var a = PiecePart(p); if (a == null) return s;
            if (p.maxCore < 40)
            {
                bool sash = (p.origin ?? p.comp).Keys.Any(k => Db.I(k)?.sashimi ?? false);
                if (sash && !p.ground) s = Math.Max(s, .68 + Clamp(a.tender, 0, 1) * .28 - (p.fresh < 70 ? .25 : 0));
                s += (a.tender - .7) * .15 + (a.fat - .1) * .1; if (a.crunchy != 0) s += .02; return Clamp(s, 0, 1.1);
            }
            double longT = G(p.hist, "boil") + G(p.hist, "steam") + G(p.hist, "oven") * .4;
            double gel = Clamp(longT / 5400, 0, 1);
            if (a.crunchy != 0) s += .04;
            else if (a.coll > .45) { if (gel > .45) s = Math.Max(s, Lerp(.72, 1.05, gel) - (a.coll < .6 ? .05 : 0)); else s -= a.coll * .45 * (1 - gel / .45); }
            else if (gel > .6 && a.tender > .7 && a.coll < .25) s -= .1;
            if (gel < .3) s *= Lerp(.84, 1.04, Clamp(a.tender, 0, 1));
            if (p.cut && a.grain > .4) s += p.againstGrain ? .04 * a.grain : -.08 * a.grain;
            s += Clamp((a.fat - .15) * .14, -.03, .05);
            return Clamp(s, 0, 1.12);
        }

        // ---------- 安全 ----------
        public static List<string> PieceSafe(Piece p)
        {
            var iss = new List<string>();
            if (p.sushi != null)
            {
                foreach (var t in p.sushi.topInfo)
                {
                    var I = Db.I(t.ing); var pr = ProfOf(t.ing); if (I == null) continue;
                    if (t.raw && pr.meat && pr.safe > 0) iss.Add($"{I.name}の生食");
                    if (t.raw && I.raw && (pr.meat || I.prof == "shell") && !(I.sashimi || t.q >= 3)) iss.Add($"{I.name}は刺身用ではない");
                    if (t.raw && I.raw && t.fresh < 70) iss.Add($"{I.name}の鮮度が刺身に不十分");
                }
                if (p.contam) iss.Add("交差汚染");
            }
            else
            {
            foreach (var kv in p.comp)
            {
                var I = Db.I(kv.Key); var pr = ProfOf(kv.Key);
                if (I != null && pr.meat && pr.safe > 0 && kv.Value > 1 && p.maxCore < pr.safe) iss.Add($"{I.name}に火が通りきっていません（中が{Math.Round(p.maxCore, MidpointRounding.AwayFromZero)}℃。{pr.safe}℃以上まで焼きましょう）");
            }
            if (p.contam && p.maxCore < 75) iss.Add($"{Kitchen.PieceName(p)}に、生肉をさわった包丁やまな板の菌がついています");
            if (p.fresh < 12) iss.Add($"{Kitchen.PieceName(p)}が傷んでいる");
            if (G(p.comp, "egg") > 0 && p.form == "liquid" && p.maxCore < 60 && p.fresh < 60) iss.Add("古い卵を生で使っています");
            // 生の魚・貝
            var Ii = p.I; var pi = ProfOf(p.ing);
            if (p.dump == null && Ii != null && Ii.raw && pi.meat && pi.safe == 0 && p.maxCore < 45 && (Ii.prof == "fish" || Ii.prof == "shell"))
            { if (!(Ii.sashimi || p.q >= 3)) iss.Add($"{Ii.name}は刺身用ではありません（生では食べられません）"); else if (p.fresh < 70) iss.Add($"{Ii.name}の鮮度が刺身に不十分"); }
            }
            // 部位
            foreach (var kv in p.comp)
            {
                var pd = Db.I(kv.Key)?.part; if (pd == null) continue;
                if (pd.toxic) iss.Add("ふぐの有毒部位（テトロドトキシン）が含まれている");
                if (pd.sp == "fugu" && !State.S.tools.Contains("license_fugu")) iss.Add("ふぐを料理してお客さんに出すには、免許が必要です");
                var nm = Db.I(kv.Key).name;
                if (pd.sp != null && pd.sp.EndsWith("O") && p.maxCore < 75 && !iss.Any(x => x.Contains(nm))) iss.Add($"{nm}（内臓）が生か、火が通りきっていません");
            }
            iss = iss.Distinct().ToList();
            if ((G(p.comp, "unagi_mi") > 0 || G(p.comp, "unagi_kimo") > 0) && p.maxCore < 70) iss.Add("うなぎは生では食べられません。中まで70℃以上に火を通しましょう");
            if (G(p.comp, "koi") > 0 && p.maxCore < 63) iss.Add("川魚（コイ）に火が通りきっていません");
            if (G(p.comp, "eggyolk") + G(p.comp, "eggwhite") > 0 && p.form == "liquid" && p.maxCore < 60 && p.fresh < 60 && !iss.Contains("古い卵を生で使っています")) iss.Add("古い卵を生で使っています");
            return iss;
        }

        // ---------- 特徴 ----------
        static Features FeatBase(List<Piece> pieces, Pool pool, Pool extra)
        {
            var f = new Features(); var cutW = new Dictionary<string, double>();
            void AddM(string i, string m) { if (!f.meth.TryGetValue(i, out var s)) f.meth[i] = s = new HashSet<string>(); s.Add(m); }
            foreach (var p in pieces)
            {
                var ms = new List<string>();
                if (G(p.hist, "pan") > 15) ms.Add("pan");
                if (G(p.hist, "boil") > 20) ms.Add("boil");
                if (G(p.hist, "fry") > 15) ms.Add("fry");
                if (ms.Count == 0 && p.maxCore < 50) ms.Add("raw");
                if (G(p.hist, "mix") > 0 || p.look == "mix") ms.Add("mix");
                foreach (var kv in p.comp) { f.ingG[kv.Key] = f.G(kv.Key) + kv.Value; foreach (var m in ms) AddM(kv.Key, m); }
                var cs = Kitchen.CutStyle(p); if (!string.IsNullOrEmpty(cs) && (!cutW.ContainsKey(p.ing) || p.w > cutW[p.ing])) { cutW[p.ing] = p.w; f.cutOf[p.ing] = cs; }
                if (G(p.comp, "egg") != 0) { f.eggStir = Math.Max(f.eggStir, p.stir); if (p.look == "mix") f.eggMixed = true; if (p.form == "egg") f.eggWhole = true; }
                if (p.elastic > .3) f.kneaded = true;
                if (G(p.hist, "oven") > 30) foreach (var k in p.comp.Keys) AddM(k, "oven");
                if (p.filleted) f.filleted = true; if (p.tState == 3 && p.core < 28) f.tempered = true;
                f.proofMax = Math.Max(f.proofMax, p.proof);
                f.glutenMax = Math.Max(f.glutenMax, G(p.comp, "yeast") != 0 ? p.elastic : 0); f.airMax = Math.Max(f.airMax, p.air);
                if (p.ing == "beef") f.beefThick = Math.Max(f.beefThick, p.dims[2]);
                if (p.ing == "rice" && p.takikomi) f.takikomi = true;   // 炊き込みご飯（takikomi.js）
            }
            if (pool != null && pool.w > .5) foreach (var kv in pool.comp) { f.ingG[kv.Key] = f.G(kv.Key) + kv.Value; if (pool.boil > 20) AddM(kv.Key, "boil"); }
            if (extra != null && extra.w > .2) foreach (var kv in extra.comp) f.ingG[kv.Key] = f.G(kv.Key) + kv.Value;
            f.soup = pool != null && pool.w >= 90 && pool.water / pool.w > .45;
            // sushi.js：蒸した・手打ち
            foreach (var p in pieces)
            {
                if (G(p.hist, "steam") > 30) foreach (var k in p.comp.Keys) AddM(k, "steam");
                if (p.ing == "teuchi") f.teuchi = true;
                var su = p.sushi; if (su != null && su.stage != "ball" && su.stage != "rolling") { f.sushiTypes.Add(su.stage); foreach (var t in su.tops) f.sushiTops.Add(t); if (su.aburi > .15) f.sushiAburi = true; f.sushiN++; }
                if (p.dump != null) { f.dump.Add(p.dump.type); if (p.dump.burst) f.burst = true; }
            }
            return f;
        }
        public static Features GetFeatures(List<Piece> pieces, Pool pool, Pool extra)
        {
            var raw = FeatBase(pieces, pool, extra);
            bool need = pieces.Any(p => p.comp.Keys.Any(k => AliasOf(k) != k)) || (pool != null && pool.comp.Keys.Any(k => AliasOf(k) != k));
            var parts = new Dictionary<string, double>(); double braise = 0;
            foreach (var p in pieces)
            {
                foreach (var kv in p.origin ?? p.comp) if (Db.I(kv.Key)?.part != null) parts[kv.Key] = G(parts, kv.Key) + kv.Value;
                var pp = PiecePart(p); if (pp != null && pp.coll > .45) braise = Math.Max(braise, G(p.hist, "boil") + G(p.hist, "steam") + G(p.hist, "oven") * .4);
            }
            Features f;
            if (!need) { f = raw; f.raw = raw; }
            else
            {
                Dictionary<string, double> Remap(Dictionary<string, double> c) { var o = new Dictionary<string, double>(); foreach (var kv in c) { var a = AliasOf(kv.Key); o[a] = G(o, a) + kv.Value; } return o; }
                var ps = pieces.Select(p => { var q = (Piece)p.Clone(); q.id = p.id; q.comp = Remap(p.comp); q.ing = AliasOf(p.ing); return q; }).ToList();
                Pool pl = pool == null ? null : new Pool { comp = Remap(pool.comp), ext = pool.ext, w = pool.w, water = pool.water, T = pool.T, boil = pool.boil };
                f = FeatBase(ps, pl, extra); f.raw = raw;
            }
            f.parts = parts; f.braise = braise; raw.parts = parts; raw.braise = braise;
            return f;
        }

        // ---------- レシピの判定 ----------
        static double Bread(Features f) => Clamp((f.proofMax > .6 ? .5 : 0) + (f.glutenMax > .6 ? .5 : 0), 0, 1);   // パン生地の発酵・こね（bakery.js の breadChk）
        // 料理の材料の切り方（recipecut.js と同じ）：切り方がちがう材料
        public static List<(string id, string cs, string want)> CutWrong(Recipe r, Features f)
        {
            var o = new List<(string, string, string)>(); if (r == null || f == null) return o;
            foreach (var n in r.need)
            {
                if (n.c == null) continue;
                var ids = n.ids.Where(id => f.G(id) > 0).ToList(); if (ids.Count == 0) continue;
                var id = ids.OrderByDescending(x => f.G(x)).First(); if (!f.cutOf.TryGetValue(id, out var cs) || string.IsNullOrEmpty(cs)) continue;
                var ok = n.c.Split('|'); if (!ok.Contains(cs)) o.Add((id, cs, ok[0]));
            }
            return o;
        }
        public static string CutLabel(string c) { var k = (c ?? "").Split('|')[0]; return k == "丸ごと" ? "切らずに" : k; }   // 画面に出す名前（rcutLabel）
        static string CutRawId(Features f, string id)   // 部位を使ったときはその名前（rcutRawId）
        {
            var raw = f.raw; if (raw == null || raw == f) return id;
            var k = raw.ingG.Keys.Where(x => x != id && AliasOf(x) == id && Db.I(x) != null).OrderByDescending(x => raw.ingG[x]).FirstOrDefault();
            return k != null && raw.ingG[k] > raw.G(id) ? k : id;
        }
        static double CutFactor(Recipe r, Features f) { int nc = r.need.Count(n => n.c != null); return nc > 0 ? 1 - .45 * CutWrong(r, f).Count / nc : 1; }
        static readonly Dictionary<string, Func<Features, double>> Chk = BuildChk();
        static Dictionary<string, Func<Features, double>> BuildChk()
        {
            var d = new Dictionary<string, Func<Features, double>>
            {
                ["medamayaki"] = f => f.eggStir < .6 && !f.eggMixed ? 1 : .3,
                ["scrambled"] = f => f.eggStir >= 1.2 ? 1 : .35,
                ["tamagoyaki"] = f => f.eggMixed && f.eggStir < 1.2 ? 1 : .4,
                ["yudetamago"] = f => f.eggWhole ? 1 : .3,
                ["takikomi"] = f => f.takikomi ? 1 : .35, ["kinokogohan"] = f => f.takikomi ? 1 : .35, ["cornrice"] = f => f.takikomi ? 1 : .35, ["taimeshi"] = f => f.takikomi ? 1 : .35,
                ["steak"] = f => f.beefThick >= 10 ? 1 : .6,
                ["pizza"] = f => f.G("basil") >= 1 || f.G("honey") >= 4 ? .9 : 1,
                ["baconpotatopizza"] = f => f.G("mayo") >= 4 ? .9 : 1,
                ["quattropizza"] = f => f.G("honey") >= 4 || f.G("tomato") + f.G("ketchup") >= 6 ? .9 : 1,   // 具の名前のピザを優先（data3.js）
                ["fries"] = f => { f.cutOf.TryGetValue("potato", out var c); return c == "細切り" || c == "ぶつ切り" || c == "角切り" ? 1 : .7; },
                ["misosoup"] = f => f.soup ? 1 : .3,
                ["hamburg"] = f => f.kneaded ? 1 : .6,
                ["vegsoup"] = f => f.soup ? 1 : .4,
                ["cabbagesalad"] = f => { f.cutOf.TryGetValue("cabbage", out var c); return c == "千切り" ? 1 : .5; },
                ["roll"] = f => Clamp((f.proofMax > .6 ? .5 : 0) + (f.glutenMax > .6 ? .5 : 0), 0, 1),
                // パン屋の6品（bakery.js）：バターロールと同じ発酵・こね。クロワッサンはバターが強力粉の25%以上
                ["anpan"] = f => Bread(f), ["melonpan"] = f => Bread(f), ["shokupan"] = f => Bread(f), ["sausagebread"] = f => Bread(f), ["chocobread"] = f => Bread(f),
                ["croissant"] = f => Bread(f) * (f.G("butter") >= f.G("bflour") * .25 ? 1 : .6),
                ["sponge"] = f => (f.airMax > .5 ? 1 : .4) * (f.G("cream") >= 20 ? .85 : 1),   // ロールケーキと区別（sweets.js）
                ["rollcake"] = f => f.airMax > .5 ? 1 : .4,
                ["crepe"] = f => f.G("milk") >= f.G("flour") * 1.3 ? 1 : .8,     // うすい生地はクレープ（sweets.js）
                ["pancake"] = f => f.G("milk") < f.G("flour") * 1.3 ? 1 : .8,
                ["cookie"] = f => f.G("milk") >= 15 && f.G("egg") >= 15 ? .85 : 1,   // マフィンと区別
                ["tempered"] = f => f.tempered ? 1 : .35,
                ["sashimi"] = f => f.filleted ? 1 : .4,
                ["roastbeef"] = f => f.beefThick >= 15 ? 1 : .6,
                ["nikomihamburg"] = f => f.kneaded ? 1 : .6,
                ["ramen"] = f => f.soup ? (f.teuchi && f.Has("mirin") ? .8 : 1) : .4,
                ["tsukemen"] = f => f.soup ? .5 : 1,
                ["udon"] = f => f.soup ? 1 : .4,
                ["cornpotage"] = f => f.soup ? 1 : .4,
                ["clamchowder"] = f => f.soup ? 1 : .4,
                ["tomatosoup"] = f => f.soup ? 1 : .4,
                ["s_moriawase"] = f => f.sushiTypes.Contains("nigiri") && f.sushiTops.Count >= 4 ? 1 : .3,
                ["s_tokujo"] = f => f.sushiTypes.Contains("nigiri") && f.sushiTops.Count >= 5 ? 1 : .3,
                ["s_temaki"] = f => f.sushiTypes.Contains("temaki") ? 1 : .2,
                ["s_hosomaki"] = f => f.sushiTypes.Contains("maki") ? 1 : .2,
                ["s_futomaki"] = f => f.sushiTypes.Contains("maki") && f.sushiTops.Count >= 3 ? 1 : .35,
                ["s_oshi"] = f => f.sushiTypes.Contains("oshi") ? 1 : .2,
                ["s_inari"] = f => f.sushiTypes.Contains("inari") ? 1 : .2,
                ["ebigyoza"] = f => (f.dump.Contains("xlb") || f.dump.Contains("suigyoza")) && f.G("shrimp") > 10 ? 1 : .25,
                ["kurozu"] = f => f.Has("onion") || f.Has("piman") ? .6 : 1,
                ["kakuni"] = f => 1,
                ["chukasoup"] = f => f.soup ? 1 : .4,
                ["kanitama"] = f => f.G("rice") > 50 ? .5 : 1,
                ["fukahiresoup"] = f => f.soup ? 1 : .5,
                ["fukahirenikomi"] = f => f.soup ? .6 : 1,
                ["teuchiudon"] = f => f.soup ? 1 : .5,
                ["gyutan"] = f => f.Has("b_tongue") ? 1 : .5,
                ["yakiniku"] = f => Clamp(f.parts.Keys.Count(k => k.StartsWith("b_")) / 3.0, .4, 1),
                ["motsuni"] = f => Clamp(f.braise / 2400, .3, 1),
                ["tailsoup"] = f => Clamp(f.braise / 5400, .2, 1),
                ["tebichi"] = f => Clamp(f.braise / 5400, .2, 1),
                ["ashitebichi"] = f => Clamp(f.braise / 5400, .2, 1),
                ["gyusujini"] = f => Clamp(f.braise / 5400, .2, 1),
                ["yakitori"] = f => Clamp(f.parts.Keys.Count(k => k.StartsWith("c_")) / 2.0, .5, 1),
                ["tessa"] = f => f.raw != null && f.raw.cutOf.ContainsKey("fg_mi") ? 1 : .7,
                ["katsuotataki"] = f => f.raw != null && f.raw.meth.TryGetValue("n_katsuo", out var m) && m.Contains("pan") ? 1 : .6,
                ["sashimimori"] = f => Clamp(f.ingG.Keys.Count(k => new[] { "tuna", "chutoro", "otoro", "salmon", "tai", "aji", "n_buri", "n_katsuo", "squid", "scallop", "kinmedai" }.Contains(k)) / 2.0, .6, 1),
                ["shirayaki"] = f => f.G("soy") > 4 ? .6 : 1,
                ["hitsumabushi"] = f => f.G("negi") + f.G("wasabi") > 2 ? 1 : .6,
                ["homecheese"] = f => (f.raw ?? f).ingG.Keys.Any(k => k.StartsWith("ch_")) ? 1 : .55,
                ["meringue"] = f => Clamp((f.raw ?? f).airMax / .6, .3, 1),
            };
            foreach (var id in new[] { "shionigiri", "shakenigiri", "tunamayonigiri", "umenigiri", "konbunigiri" }) d[id] = f => f.oniN > 0 ? .6 + f.oni * .4 : .3;
            // 握り寿司（sushi.js のネタ別）・点心はまだ作れないので、ブラウザ版で作っていないときと同じ値
            // 握り寿司（sushi.js の SU）：種類・ネタ・炙り
            void Su(string id, string type, string[] tops, bool? aburi = null) => d[id] = f => f.sushiTypes.Contains(type) && tops.All(f.sushiTops.Contains) && (aburi == null || f.sushiAburi == aburi) ? 1 : .2;
            Su("s_maguro", "nigiri", new[] { "tuna" }, false); Su("s_salmon", "nigiri", new[] { "salmon" }, false); Su("s_ebi", "nigiri", new[] { "shrimp" }); Su("s_ika", "nigiri", new[] { "squid" });
            Su("s_tamago", "nigiri", new[] { "egg" }); Su("s_ikura", "gunkan", new[] { "ikura" }); Su("s_uni", "gunkan", new[] { "uni" }); Su("s_negitoro", "gunkan", new[] { "tuna" });
            Su("s_kani", "nigiri", new[] { "kani" }); Su("s_anago", "nigiri", new[] { "anago" }); Su("s_aburisalmon", "nigiri", new[] { "salmon" }, true); Su("s_otoro", "nigiri", new[] { "otoro" });
            Su("s_chutoro", "nigiri", new[] { "chutoro" }); Su("s_awabi", "nigiri", new[] { "awabi" }); Su("s_hotate", "nigiri", new[] { "scallop" }); Su("s_kinmedai", "nigiri", new[] { "kinmedai" });
            Su("s_oyako", "nigiri", new[] { "salmon", "ikura" }); Su("s_aburiuni", "nigiri", new[] { "uni" }, true); Su("s_wagyu", "nigiri", new[] { "wagyu" }, true);
            Su("s_kanigunkan", "gunkan", new[] { "kani" }); Su("s_tobiko", "gunkan", new[] { "tobiko" });
            foreach (var id in new[] { "gyoza", "suigyoza", "shumai", "xlb", "harumaki", "nikuman" }) { var ty = id; d[id] = f => f.dump.Contains(ty) && !f.burst ? 1 : f.dump.Contains(ty) ? .7 : .25; }
            return d;
        }
        public static double ScoreRecipe(Recipe r, Features f)
        {
            var main = f.ingG.Keys.Where(k => MainIng(k) && f.ingG[k] >= 6).ToList();
            double mainW = main.Sum(k => f.ingG[k]); if (mainW == 0) mainW = 1;
            double tot = 0, got = 0;
            foreach (var n in r.need)
            {
                double w = n.ids.All(IsSeason) ? .6 : 1; tot += w;
                double g = n.ids.Sum(id => f.G(id)); if (g < n.g * .6) continue;
                if (n.m != null) { var ms = n.m.Split('|'); if (n.ids.Any(id => f.meth.TryGetValue(id, out var mm) && ms.Any(mm.Contains))) got += w; else got += w * .35; }
                else got += w;
            }
            double sc = got / tot;
            { bool hc = Chk.TryGetValue(r.id, out var chk); double cf = CutFactor(r, f); if (hc || r.need.Any(n => n.c != null)) sc *= Lerp(.55, 1, (hc ? chk(f) : 1) * cf); }   // 切り方（recipecut.js）
            var allowed = new HashSet<string>(r.need.SelectMany(n => n.ids).Concat(r.opt));
            double extra = 0; foreach (var i in main) if (!allowed.Contains(i)) { double sh = f.ingG[i] / mainW; if (sh > .08) extra += sh > .3 ? .28 : .13; }
            return sc - Math.Min(.5, extra);
        }
        /// <summary>店のレベルでまだ解放されていないレシピに当てはまりそうだったとき、その id（shoplv.js の UI.slHit）</summary>
        public static string LockedHit;
        static bool SlSkip(Recipe r, bool all) => !all && !ShopLv.Bypass() && State.S != null && !ShopLv.RecipeOpen(State.S, r.id);
        static (Recipe r, double s) MatchRecipe0(Features f, bool all)
        {
            Recipe best = null; double bs = -1;
            foreach (var r in Db.Recipes) { if (SlSkip(r, all)) continue; double sc = ScoreRecipe(r, f); if (sc > bs) { bs = sc; best = r; } }
            if (f.raw != null && f.raw != f)
                foreach (var r in Db.Recipes) if (r.partLevel && !SlSkip(r, all)) { double s = ScoreRecipe(r, f.raw) + .02; if (s > bs) { bs = s; best = r; } }
            return (best, bs);
        }
        /// <summary>レシピがない料理は作れない：まだ解放されていないレシピには当てはめない（shoplv.js）</summary>
        public static (Recipe r, double s) MatchRecipe(Features f)
        {
            var a = MatchRecipe0(f, true); var res = MatchRecipe0(f, false);
            LockedHit = a.r != null && a.s >= .85 && !ShopLv.Bypass() && State.S != null && !ShopLv.RecipeOpen(State.S, a.r.id) ? a.r.id : null;
            return res;
        }
        static string ShortName(string id) => ReplaceFirst(ReplaceFirst(ReplaceFirst(Db.I(id).name, "薄切り", ""), "切り身", ""), "ステーキ肉", "肉");
        public static string CreativeName(Features f)
        {
            if (f.sushiN == 0 && f.dump.Count > 0) return $"創作点心（{string.Join("・", f.dump.Select(t => DumpCook.Types[t].name))}）";
            if (f.sushiN > 0) { var tp = f.sushiTops.Take(2).Select(i => Db.I(i)?.name ?? i).ToList(); return $"創作寿司（{(tp.Count > 0 ? string.Join("・", tp) : "シャリ")}{(f.sushiAburi ? "・炙り" : "")}）"; }
            var main = f.ingG.Keys.Where(k => MainIng(k) && k != "water").OrderByDescending(k => f.ingG[k]).ToList();
            var nm = main.Take(2).Select(ShortName).ToList();
            var ms = new HashSet<string>(); foreach (var k in main) if (f.meth.TryGetValue(k, out var m)) ms.UnionWith(m);
            string tail = "盛り合わせ";
            if (ms.Contains("fry")) tail = "揚げ";
            else if (f.soup) tail = "スープ";
            else if (ms.Contains("boil")) tail = "煮込み";
            else if (ms.Contains("pan")) tail = (f.Has("soy") || f.Has("miso")) ? "炒め" : "ソテー";
            else if (ms.Contains("raw")) tail = (f.Has("oliveoil") || f.Has("vinegar")) ? "サラダ" : "和え";
            if (nm.Count == 0) return f.soup ? "特製スープ" : "特製ソース";
            return string.Join("と", nm) + "の" + tail;
        }

        // ---------- 見た目の色（draw.js pieceCol / brownCol） ----------
        static readonly HashSet<string> LightLooks = new HashSet<string> { "egg", "potato", "rice", "pasta", "onion", "cabbage", "chicken", "salmon", "pork", "negi", "garlic" };
        public static double[] BrownCol(double[] c, double br, Piece p)
        {
            if (br <= .02) return c;
            bool light = p != null && LightLooks.Contains(p.I?.look ?? "");
            var gold = light ? new double[] { 214, 156, 66 } : new double[] { 150, 88, 42 };
            double t1 = Clamp(br / .6, 0, 1), t2 = Clamp((br - .6) / .5, 0, 1), t3 = Clamp((br - 1.1) / .45, 0, 1);
            var o = MixC(c, gold, t1 * .92); o = MixC(o, new double[] { 98, 54, 24 }, t2 * .85); o = MixC(o, new double[] { 34, 25, 20 }, t3 * .95);
            return o;
        }
        public static double[] PieceCol(Piece p)
        {
            var I = p.I; var c = p.mixCol != null ? (double[])p.mixCol.Clone() : Hx(I?.col ?? "#cccccc");
            var pr = ProfOf(p.ing); double mx = Math.Max(p.mxT, p.mxB);
            if (p.look == "mix")
            {
                double cook = Clamp((Math.Max(mx, p.maxCore) - 55) / 30, 0, 1);
                if (p.form == "paste") c = MixC(c, new double[] { 138, 100, 80 }, cook);
                else if (G(p.comp, "egg") != 0) c = MixC(c, new double[] { 246, 214, 110 }, cook * .7);
            }
            else if (pr.meat && I?.ckCol != null)
            {
                double th = Cook.Thick(p);
                double lv = Clamp((Math.Max(mx * (th < 6 ? .9 : .55) + p.maxCore * (th < 6 ? .1 : .45), p.maxCore) - 42) / 30, 0, 1);
                c = MixC(c, Hx(I.ckCol), lv);
            }
            else if (I?.ckCol != null && p.ing != "egg") c = MixC(c, Hx(I.ckCol), Clamp(p.soft, 0, 1) * .85);
            if (p.peel != null && p.peel < 1 && I?.skin != null && p.form != "liquid") c = MixC(Hx(I.skin), c, Clamp(p.peel.Value, 0, 1));
            double tint = 0; var tc = new double[] { 0, 0, 0 };
            foreach (var k in new[] { "soy", "ketchup", "curry", "miso" })
            {
                double g = G(p.comp, k); if (g == 0) continue; var lq = Db.I(k)?.liq; if (lq == null) continue;
                double a = Clamp(g / p.w * (k == "soy" ? 7 : 4), 0, .55);
                tc = tint != 0 ? MixC(tc, Hx(lq), a / (tint + a)) : Hx(lq); tint += a;
            }
            if (tint > 0) c = MixC(c, tc, Clamp(tint, 0, .6));
            return c;
        }
        static (double h, double s, double l) RgbHue(double[] c)
        {
            double r = c[0] / 255, g = c[1] / 255, b = c[2] / 255; double mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b)); double l = (mx + mn) / 2, h = 0, s = 0;
            if (mx != mn) { double d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx == r ? (g - b) / d + (g < b ? 6 : 0) : mx == g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
            return (h, s, l);
        }
        static double JsRound(double v) => Math.Round(v, MidpointRounding.AwayFromZero);
        static string ColKey(double[] cc) { var h = RgbHue(cc); return h.s < .18 ? (h.l > .7 ? "w" : h.l < .25 ? "k" : "g") : (((long)JsRound(h.h / 30)) % 12).ToString(); }
        public static double UnitCost(string id) { var I = Db.I(id); if (I == null || !I.hasBuy) return 0; double per = (double)I.price / I.buyQty; return I.unit == "g" || I.unit == "ml" ? per : per / (I.unitW != 0 ? I.unitW : 1); }

        // ---------- 評価 ----------
        // 完成画面の「気になった点」：短いメモを、プレイヤーに向けた文にする（ui.js NOTE_SAY と同じ）
        static readonly Dictionary<string, (string t, bool good)> NoteSayT = new Dictionary<string, (string, bool)> {
            { "味が薄い", ("味が薄く感じます。塩やしょうゆを少し足してみましょう。", false) },
            { "塩辛い", ("しょっぱすぎます。塩を減らすか、具や水を足して薄めましょう。", false) },
            { "焦げの苦味", ("焦げて苦みが出ています。火を弱めるか、早めに裏返しましょう。", false) },
            { "汁物を平皿に盛っている", ("汁物が平らなお皿に盛られています。深皿やお椀に盛りましょう。", false) },
            { "卵の殻が混入", ("卵の殻が入っています。割るときに気をつけましょう。", false) },
            { "魚の内臓が残っている", ("魚の内臓が残っています。まな板で内臓を取ってから使いましょう。", false) },
            { "エビの背わたが残っている", ("エビの背わたが残っています。下ごしらえで取りましょう。", false) },
            { "過発酵", ("生地を発酵させすぎて、風味と食感が落ちています。発酵の時間を短くしましょう。", false) },
            { "発酵不足で生地が詰まっている", ("発酵が足りず、生地が詰まって固くなっています。もう少し長く発酵させましょう。", false) },
            { "チョコの表面が白くなった（温度の調整に失敗）", ("チョコの表面が白くなっています（テンパリングの失敗）。温度を上げ下げして整えましょう。", false) },
            { "握りがゆるく、おにぎりが崩れる", ("握りがゆるく、おにぎりが崩れてしまいます。もう少ししっかり握りましょう。", false) },
            { "握りすぎて固いおにぎり", ("強く握りすぎて固くなっています。ふんわり握りましょう。", false) },
            { "形が整っていない", ("形が整っていません。何回か握って形をととのえましょう。", false) },
            { "シャリを握りすぎて潰れている", ("シャリを強く握りすぎて、つぶれています。やさしく握りましょう。", false) },
            { "握りが弱くシャリが崩れる", ("握りが弱く、シャリが崩れてしまいます。もう少ししっかり握りましょう。", false) },
            { "米に芯が残っている", ("お米に芯が残っています。炊く時間や水の量を見直しましょう。", false) },
            { "点心が破れている", ("皮が破れています。包むときはやさしく扱いましょう。", false) },
            { "豆腐が崩れている", ("豆腐が崩れています。混ぜすぎないようにしましょう。", false) },
            { "花椒のしびれ", ("花椒のしびれがよく効いています。", true) },
            { "製氷機の透明な氷", ("製氷機の透明な氷で、見た目と口当たりが良くなっています。", true) }
        };
        public static (List<string> good, List<string> bad) NoteSay(List<string> notes)
        {
            var good = new List<string>(); var bad = new List<string>();
            var bn = new List<string>();
            foreach (var n in notes)
            {
                if (n.StartsWith("隠し味ボーナス：") || n.StartsWith("特別な食材ボーナス：")) { bn.Add(n); continue; }   // 「よかった点」の最後に出す
                if (NoteSayT.TryGetValue(n, out var v)) { (v.good ? good : bad).Add(v.t); continue; }
                var m = System.Text.RegularExpressions.Regex.Match(n, "^素材が良い（★(.+)）$");
                if (m.Success) { good.Add($"良い素材（★{m.Groups[1].Value}）を使ったので、味が引き立っています。"); continue; }
                if (n.EndsWith("。") || n.EndsWith("！") || n.StartsWith("まだ") || n.StartsWith("食材の") || n.StartsWith("・")) { bad.Add(n); continue; }
                bad.Add(n + "。");
            }
            good.AddRange(bn);
            return (good, bad);
        }
        // ---- シビアな点（sim.js の SEV / severeAdj と同じ。数値は仮）----
        public const double SevPow = 1.35, SevCap0 = .55, SevCapStep = .05;
        public static double SevCap(double l) => Math.Min(1, SevCap0 + SevCapStep * (l - 1));
        public static double SevFresh(double f) => f >= 90 ? 1 : f >= 80 ? .92 : f >= 65 ? .8 : f >= 45 ? .62 : .4;
        public static double SevQual(double q) => q <= 2 ? .72 + (Math.Max(1, q) - 1) * .16 : q <= 3 ? .88 + (q - 2) * .12 : 1 + (Math.Min(5, q) - 3) * .04;
        public static void SevereAdj(DishEval ev, double qAvg, double fAvg, List<string> notes)
        {
            int L(string k) => Db.Lvl(State.S.Skill(k));
            double Cv(double v, double m) => m * Math.Pow(Clamp(v / m, 0, 1), SevPow);
            double cT = SevCap(L("taste")), cH = SevCap(L("heat")), cP = SevCap(L("plate")), cK = SevCap((L("knife") + L("heat")) / 2.0);
            double ff = SevFresh(fAvg), qf = SevQual(qAvg);
            ev.taste = Math.Min(30, Cv(ev.taste, 30) * cT * ff * qf); ev.aroma = Math.Min(15, Cv(ev.aroma, 15) * cT * ff * qf);
            ev.texture = Math.Min(20, Cv(ev.texture, 20) * cH * ff * qf); ev.look = Cv(ev.look, 15) * cP * (.4 + .6 * ff); ev.tech = Cv(ev.tech, 15) * cK;
            if (ff < 1) notes.Add($"食材の鮮度が落ちていて（平均{JsRound(fAvg)}）、味・香り・食感・見た目の点が下がりました。買った食材は早めに使うか、冷蔵庫にしまいましょう。");
            if (qf < .88) notes.Add($"食材の品質が低め（★{(Math.Round(qAvg * 10, MidpointRounding.AwayFromZero) / 10).ToString(System.Globalization.CultureInfo.InvariantCulture)}）なので、味・香り・食感の点が下がりました。★の多い食材を使うと点が上がります。");
        }
        public static DishEval Evaluate(List<Piece> pieces0, Pool pool, PlateState plate)
        {
            var pieces = pieces0.Where(p => p.w > .2).ToList();
            bool hasPool = pool != null && pool.w > 2;
            if (pieces.Count == 0 && !hasPool) return null;
            var sauceP = plate?.sauceP;
            var tv = TasteOf(pieces, new[] { pool, sauceP }); var c = tv.c; double W = tv.W;
            var f = GetFeatures(pieces, pool, sauceP);
            var ev = new DishEval { c = c, W = W, f = f };
            var notes = ev.notes;
            // 味（30）
            double salt = c[1]; bool dessert = c[0] > 1.4 && salt < .6;
            double tS = dessert ? 9 * Bell(c[0], 2.5, 8) + 5 * (salt > .02 && salt < .45 ? 1 : .6) : salt < .2 ? 1 : salt < 1 ? 8 * Math.Exp(-Math.Pow((salt - 1) / .42, 2)) : 8 * Math.Exp(-Math.Pow((salt - 1.05) / .3, 2));
            tS += dessert ? 6 * Clamp(c[6] / 1.1, 0, 1) : 7 * Clamp(c[4] / 1, 0, 1);
            tS += 5 * Clamp(c[6] / .7, 0, 1) - (c[6] > 2.4 ? Math.Min(3, (c[6] - 2.4) * 2) : 0);
            tS += 4 * Clamp(c[7] / .45, 0, 1);
            double bal = 6; double bitterOk = f.G("chocolate") > 10 ? .9 : .25;
            if (c[3] > bitterOk) bal -= Math.Min(5, (c[3] - bitterOk) * 6);
            if (c[0] > 1.6 && !dessert) bal -= Math.Min(3, (c[0] - 1.6) * 2.5);
            if (c[2] > .9) bal -= Math.Min(3, (c[2] - .9) * 3);
            if (c[5] > 1.4) bal -= Math.Min(3, (c[5] - 1.4) * 2);
            if (c[2] > .12 && c[2] < .7 && c[4] > .6) bal += .5;
            if (c[0] > .25 && c[0] < 1.2 && c[1] > .6) bal += .5;
            tS += Clamp(bal, 0, 6);
            notes.AddRange(SpecialNotes(pieces));
            if (salt < .45 && !dessert) notes.Add("味が薄い"); else if (salt > 1.45) notes.Add("塩辛い");
            if (c[3] > .35) notes.Add("焦げの苦味");
            // 素材の質（★）と鮮度（sim.js と同じ）：★2がふつう
            double qW = pieces.Sum(p => p.w);
            double qAvg = qW != 0 ? pieces.Sum(p => (p.q == 0 ? 2 : p.q) * p.w) / qW : 2, fAvg = qW != 0 ? pieces.Sum(p => p.fresh * p.w) / qW : 100;
            double qBon = Clamp((qAvg - 2) * 2.5, -2.5, 7.5), fPen = fAvg < 40 ? -5 : fAvg < 70 ? -2 : 0;
            tS += qBon + fPen;
            string q1 = (Math.Round(qAvg * 10, MidpointRounding.AwayFromZero) / 10).ToString(System.Globalization.CultureInfo.InvariantCulture);
            if (qBon >= 2.5) notes.Add($"素材が良い（★{q1}）");   // 質が低い・鮮度が落ちた は SevereAdj で文にする
            ev.taste = Clamp(tS, 0, 30);
            // 食感（20）
            double tw = 0, ts = 0;
            foreach (var p in pieces) { double s = TexScore(p); ts += s * p.w; tw += p.w; }
            if (hasPool) { double ps = 1; if (f.soup && pool.T < 45) ps = .85; ts += ps * pool.w * .5; tw += pool.w * .5; }
            ev.texture = Clamp(20 * (tw != 0 ? ts / tw : .5), 0, 20);
            // 香り（15）
            double burntW = pieces.Sum(p => Math.Max(p.brB, p.brT) > 1.2 ? p.w : 0); double burntShare = W != 0 ? burntW / W : 0;
            double aroma = 15 * Clamp(c[7] / .5, 0, 1) - burntShare * 10 - (c[3] > .4 ? 3 : 0);
            if (f.soup && pool.T > 60) aroma += 1;
            aroma += qW != 0 ? Clamp((qAvg - 2) * .8, -1, 2.4) + (fAvg < 40 ? -2 : fAvg < 70 ? -.8 : 0) : 0;   // 良い素材は香りも立つ
            ev.aroma = Clamp(aroma, 0, 15);
            // 見た目（15）
            double look = 0; double R = Cook.PlateInner(plate != null ? plate.type : "flat");
            var cols = new HashSet<string>(); double area = 0, cx = 0, cy = 0, aw = 0, outside = 0; int overlaps = 0;
            foreach (var p in pieces)
            {
                var cc = BrownCol(PieceCol(p), Math.Max(p.brB, p.brT), p); double a = p.fw * p.fh;
                if (a > 60 || pieces.Count < 3) cols.Add(ColKey(cc));
                area += a; cx += p.x * a; cy += p.y * a; aw += a;
                double dd = Math.Sqrt(p.x * p.x + p.y * p.y) + Math.Max(p.fw, p.fh) / 2;
                if (dd > R) outside += Math.Min(1, (dd - R) / Math.Max(p.fw, p.fh)) * a;
            }
            for (int i = 0; i < pieces.Count; i++) for (int j = i + 1; j < pieces.Count; j++)
                { var a = pieces[i]; var b = pieces[j]; if (Math.Abs(a.x - b.x) < (a.fw + b.fw) / 2.4 && Math.Abs(a.y - b.y) < (a.fh + b.fh) / 2.4) overlaps++; }
            if (hasPool) { cols.Add((((long)JsRound(RgbHue(Cook.CompColD(pool.comp)).h / 30)) % 12).ToString()); area += Math.Min(Math.PI * R * R * .7, pool.w * 1000 / 9); }
            bool sauced = plate != null && plate.sauces.Count > 0;
            if (sauced) cols.Add("sauce");
            double[] colT = { 0, 1.5, 3, 4, 4.5 }; look += cols.Count == 0 ? 4.5 : colT[Math.Min(4, cols.Count)];   // ブラウザ版は 0 のとき || 4.5 になる
            double cov = area / (Math.PI * R * R);
            look += cov < .12 ? 1 : cov < .2 ? 2.2 : cov <= .62 ? 3 : cov <= .85 ? 2 : 1;
            if (aw != 0) { double d = Math.Sqrt((cx / aw) * (cx / aw) + (cy / aw) * (cy / aw)) / R; look += 3 * Clamp(1 - d * 1.6, 0, 1); } else look += 2;
            look += overlaps > 0 ? 1.5 : pieces.Count == 1 ? 1 : .5;
            if (sauced) look += 1;
            if (plate != null) { look += Dessert.Look(plate); ev.deco = Dessert.Kinds(plate); }   // デザート台の飾り
            if (pieces.Any(p => p.I?.prof == "herb" || G(p.comp, "parsley") != 0 || G(p.comp, "basil") != 0)) look += 1;
            if (plate != null) { if (f.soup && plate.type == "flat") { look -= 4; notes.Add("汁物を平皿に盛っている"); } if (f.soup && plate.type != "flat") look += 1; }
            look -= burntShare * 6; look -= (aw != 0 ? outside / aw : 0) * 6;
            ev.look = Clamp(look, 0, 15);
            // 調理技術（15）
            double tech = 0; var groups = new Dictionary<string, List<double>>();
            foreach (var p in pieces) if (p.cut && !p.pile && p.look != "mix") { if (!groups.ContainsKey(p.ing)) groups[p.ing] = new List<double>(); groups[p.ing].Add(p.w); }
            var cvs = new List<double>();
            foreach (var a in groups.Values) if (a.Count >= 2) { double m = a.Average(); double sd = Math.Sqrt(a.Sum(y => (y - m) * (y - m)) / a.Count); cvs.Add(sd / m); }
            foreach (var p in pieces.Where(p => p.pile && p.cut)) cvs.Add(p.var * 1.2);
            tech += cvs.Count > 0 ? 3 * Clamp(1 - cvs.Average() / .55, 0, 1) : 2.2;
            var proteins = State.S.hotLog.Where(e => e.protein).ToList();
            tech += proteins.Count > 0 ? 2 * Clamp(proteins.Sum(e => Clamp((e.T - 100) / 70, 0, 1)) / proteins.Count, 0, 1) : 1.6;
            var prot = pieces.Where(p => ProfOf(p.ing).meat || G(p.comp, "egg") != 0).ToList();
            tech += prot.Count > 0 ? 3 * prot.Sum(TexScore) / prot.Count : 2.4;
            tech += 2 * Clamp(1 - burntShare * 2.5, 0, 1);
            var sev = State.S.seasonEv; int during = sev.Count(e => e.when != "plate");
            tech += sev.Count > 0 ? (during > 0 ? 2 : 1.2) : .8;
            double hyg = 2; if (pieces.Any(p => p.contam)) hyg -= 1;
            if (pieces.Any(p => p.shell > 0)) { hyg -= .8; notes.Add("卵の殻が混入"); }
            if (pieces.Any(p => !p.washed && p.I != null && !p.I.hasPeel && p.maxCore < 60 && p.I.cat == "野菜")) hyg -= .5;
            tech += Clamp(hyg, 0, 2);
            tech += State.S.sharp > 45 ? 1 : .4;
            ev.tech = Clamp(tech, 0, 15);
            // 分類
            foreach (var p in pieces) ev.unsafeL.AddRange(PieceSafe(p));
            var mr = MatchRecipe(f); string slHit = LockedHit;
            if (slHit != null && (mr.r == null || mr.r.id != slHit)) ev.slLocked = slHit;
            string cls = mr.s >= .85 ? "定番料理" : mr.s >= .55 ? "アレンジ料理" : "創作料理";
            var nonSea = f.ingG.Keys.Where(k => MainIng(k) && k != "water").ToList();
            // 独創性（5）
            double creat = cls == "定番料理" ? 1 + Math.Min(1.5, (nonSea.Count - (mr.r != null ? mr.r.need.Count : 1)) * .5 + (sauced ? .5 : 0)) : cls == "アレンジ料理" ? 3 + Math.Min(1, nonSea.Count * .2) : 3.6 + Math.Min(1.4, nonSea.Count * .35);
            creat = Clamp(creat, 0, 5);
            double rawTotal = ev.taste + ev.texture + ev.aroma + ev.look + ev.tech + creat;
            SevereAdj(ev, qAvg, fAvg, notes);   // シビアな点（sim.js severeAdj と同じ）
            double total = ev.taste + ev.texture + ev.aroma + ev.look + ev.tech + creat;
            if (burntShare > .5 || rawTotal < 25 || (nonSea.Count == 0 && !hasPool)) cls = "調理失敗";
            if (cls == "調理失敗") { creat = 0; total = ev.taste + ev.texture + ev.aroma + ev.look + ev.tech; }
            ev.creat = creat; ev.total = (int)JsRound(total); ev.cls = cls; ev.match = mr.r?.id; ev.matchScore = mr.s;
            if (cls == "定番料理") ev.name = mr.r.name;
            else if (cls == "アレンジ料理")
            {
                var ex = nonSea.Where(k => mr.r != null && !mr.r.need.Any(n => n.ids.Contains(k))).OrderByDescending(k => f.ingG[k]).FirstOrDefault();
                ev.name = ex != null ? $"{ReplaceFirst(ReplaceFirst(Db.I(ex).name, "薄切り", ""), "切り身", "")}入り{mr.r.name}" : $"アレンジ{mr.r.name}";
            }
            else ev.name = cls == "調理失敗" ? "失敗作" : CreativeName(f);
            { double a = 0, w = 0; foreach (var p in pieces) { a += p.core * p.w; w += p.w; } if (hasPool) { a += pool.T * pool.w; w += pool.w; } ev.temp = w != 0 ? a / w : 22; }
            ev.meatG = f.ingG.Where(kv => ProfOf(kv.Key).meat).Sum(kv => kv.Value);
            ev.vegG = f.ingG.Where(kv => new[] { "野菜", "香味野菜", "ハーブ" }.Contains(Db.I(kv.Key)?.cat)).Sum(kv => kv.Value);
            ev.cost = f.ingG.Sum(kv => kv.Value * UnitCost(kv.Key));
            ev.avgQ = pieces.Count > 0 ? pieces.Sum(p => p.q * p.w) / pieces.Sum(p => p.w) : 2;
            ev.burntShare = burntShare; ev.soup = f.soup;
            ChefPts.Apply(ev); Makanai.Apply(ev); IngBonus.Apply(ev, pieces0, pool);
            { var rr = ev.match != null && Db.RecipeOf.TryGetValue(ev.match, out var r0) ? r0 : null;
              if (rr != null && ev.f != null && ev.cls != "調理失敗") foreach (var (id, cs, want) in CutWrong(rr, ev.f)) ev.notes.Add($"{Db.I(CutRawId(ev.f, id)).name}は{(want == "丸ごと" ? "切らずに使う" : want + "にする")}と、{rr.name}らしくなります（今は{cs}）"); }
            if (ev.slLocked != null && ev.match != ev.slLocked) ev.notes.Add($"「{Db.RecipeOf[ev.slLocked].name}」のレシピはまだないので、この料理にはなりません（店のレベル Lv{ShopLv.RecipeLv(ev.slLocked)} で解放）");   // 店のレベル（shoplv.js：いちばん最後に足す）
            return ev;
        }
    }
}
