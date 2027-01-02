// 火を通す計算（ブラウザ版 sim.js の heatPiece / panStep、ui.js の addSeasoning / flipPiece / toss / panStir / crackEgg と同じ式）
// dt は秒（ゲーム内）。キッチンにいる間、App.Update が 0.25 秒ずつに分けて呼ぶ
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    /// <summary>液体（煮汁・ソース）。comp = 中身、water = 水分、ext = 増えた味</summary>
    public class OvenState { public List<Piece> pieces = new List<Piece>(); public double T = 22, set = 180, maxT = 22; public bool on; }
    public class HotLog { public double T; public bool protein; }
    public class SeasonEv { public string id, st, when; public double g, T; }

    public class Pool
    {
        public Dictionary<string, double> comp = new Dictionary<string, double>();
        public double[] ext = new double[8];
        public double w, water, T = 22, boil;
    }

    /// <summary>フライパン</summary>
    public class PanState
    {
        public List<Piece> pieces = new List<Piece>();
        public double T = 22, maxT = 22, burnt, shake; public int heat; public bool lid;
        public Dictionary<string, double> fats = new Dictionary<string, double>();
        public Pool pool = new Pool();
        public double Oil => fats.Values.Sum();
    }

    /// <summary>ボウル</summary>
    public class BowlState
    {
        public List<Piece> pieces = new List<Piece>();
        public Pool pool = new Pool();
        public bool proofer;   // 発酵器に入れている（35℃）
    }

    /// <summary>鍋。boilMode = water（ゆでる・煮る）／oil（揚げる）／dry（から焼き・炒る）</summary>
    public class PotState
    {
        public List<Piece> pieces = new List<Piece>();
        public double T = 22, oil, lastStir, maxT = 22, scorch; public int heat; public bool lid, steamer, sv;
        public string oilType = "oil", boilMode = "";
        public Pool pool = new Pool();
        public Dictionary<string, double> tkMax;   // 炊き込みご飯：米が吸った煮汁の味（いちばん多かった量）
    }

    /// <summary>皿。type = flat（平皿）／deep（深皿）／bowl（茶碗）／don（どんぶり）。sauces = 描いたソースの線、specks = こしょうなどの粒</summary>
    public class PlateState
    {
        public List<Piece> pieces = new List<Piece>();
        public Pool pool = new Pool();
        public Pool sauceP;   // 描いたソースの中身
        public string type = "flat";
        public List<Sauce> sauces = new List<Sauce>();
        public bool decoPipe, decoDust; public int decoTop;   // デザート台の飾り（Dessert.cs）
        public List<Speck> specks = new List<Speck>();
        public double[] poolPos = { 0, 0 };
        public PlateDone done;   // 完成させた料理（Complete.cs）。盛り付けで何か変えたら、完成させなおす
        public bool awarded;   // 完成で経験値をもらった（同じ皿で何度ももらえない）
    }
    public class Sauce { public double[] c; public double w; public List<double[]> pts = new List<double[]>(); }
    public class Speck { public double x, y, r; public string c; }

    public static partial class Cook
    {
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double Rand() => Kitchen.Rng.NextDouble();
        static double G(Dictionary<string, double> d, string k) => d.TryGetValue(k, out var v) ? v : 0;
        public static PanState Pan => State.S.pan;

        public static double Thick(Piece p)
        {
            if (p.form == "egg") return 34;
            return Math.Max(1.2, Math.Min(p.dims[0], Math.Min(p.dims[1], p.dims[2])));
        }
        public static bool IsDough(Piece p) => (G(p.comp, "bflour") + G(p.comp, "flour")) > p.w * .22 && G(p.comp, "mince") <= 0;

        // ================= 1つのピースを温める =================
        public static void HeatPiece(Piece p, double Tb, double Tt, string mode, double dt)
        {
            HeatPiece0(p, Tb, Tt, mode, dt);
            // ゆで卵の殻をむく（complete.js）：殻つきの卵に中まで火が通ったら（70℃以上）、まな板の「皮をむく」でむける
            if (p.ing == "egg" && p.form == "egg" && p.peel == null && p.maxCore >= 70) p.peel = 0;
        }
        static void HeatPiece0(Piece p, double Tb, double Tt, string mode, double dt)
        {
            var I = p.I; var pr = Db.ProfOf(p.ing);
            double th = Thick(p); bool liquidish = p.form == "liquid";
            if (mode == "boil" || mode == "steam") { p.dryB = Math.Max(0, p.dryB - dt * .05); p.dryT = Math.Max(0, p.dryT - dt * .05); }
            else
            {
                double dm = (liquidish ? 2.2 : 1) * (p.coat > 0 ? 1.5 : 1);
                p.dryB = Clamp(p.dryB + Math.Max(0, Tb - 100) * .0008 * dt * dm, 0, 1);
                p.dryT = Clamp(p.dryT + Math.Max(0, Tt - 100) * .0008 * dt * dm, 0, 1);
            }
            double sB = Tb > 100 ? 100 + (Tb - 100) * p.dryB : Tb;
            double sT = Tt > 100 ? 100 + (Tt - 100) * p.dryT : Tt;
            if (mode == "pan") sT = Math.Max(sT, (p.core + sT) / 2);
            p.mxB = Math.Max(p.mxB, sB); p.mxT = Math.Max(p.mxT, sT);
            double avg = (sB + sT) / 2;
            double k = Math.Min(1, 2.5 / (th * th) * dt * (p.pile ? 1.3 : 1));
            p.core += (avg - p.core) * k;
            if (p.water0 > 0 && p.moist > .25 && p.core > 100) p.core = 100;
            p.maxCore = Math.Max(p.maxCore, p.core);
            // 焼き色（メイラード反応・カラメル化）
            double br = (I?.brown ?? 1) * (p.coat > 0 ? 1.25 : 1) * (p.glaze > .2 ? 1.2 : 1);
            double Rate(double T) => T > 115 ? .0065 * Math.Pow((T - 115) / 100, 1.5) * br : 0;
            double dB = Rate(sB) * dt, dT = Rate(sT) * dt;
            if (p.stick > .3) dB *= 1.25;
            double f = Clamp(10 / th, .4, 1) * .9;
            double preB = p.brB, preT = p.brT;
            p.brB += dB; p.brT += dT;
            double good = Math.Max(0, Math.Min(1, p.brB) - Math.Min(1, preB)) + Math.Max(0, Math.Min(1, p.brT) - Math.Min(1, preT));
            double bad = Math.Max(0, p.brB - Math.Max(1, preB)) + Math.Max(0, p.brT - Math.Max(1, preT));
            if (good > 0) { double gw = good / 2 * p.w * f; p.ext[4] += gw * .9; p.ext[6] += gw * .5; p.ext[7] += gw * 1.3; if (I != null && I.caramel > 0) p.ext[0] += gw * .9 * I.caramel; }
            if (bad > 0) { double bw = bad / 2 * p.w * f; p.ext[3] += bw * 3; p.ext[7] -= bw * 1; p.ext[4] -= bw * .5; }
            // 香味野菜は熱い油で香りが立つ
            if (I != null && I.aromaHeat && sB > 95 && sB < 190 && mode != "boil") p.ext[7] += dt * .0035 * p.w * 6;
            if (p.ing == "pepper" || G(p.comp, "pepper") > 0) { if (sB > 200) p.ext[3] += dt * .00002 * G(p.comp, "pepper"); }
            if (I?.prof == "herb" && p.core > 70) p.ext[7] -= dt * .02 * p.w;
            // 水分が抜ける
            if (p.water0 > 0)
            {
                double loss = 0;
                if (p.core > 55) loss += (pr.moist > 0 ? pr.moist : .15) * (p.core - 55) / 45 * dt / 100 * (1 + 8 / th);
                if (mode != "boil" && sB > 100) loss += .00018 * dt * (sB - 100) / 100 * (10 / th) * (liquidish ? 2 : 1);
                if (mode == "fry") loss *= 1.4;
                if (IsDough(p)) loss *= .12;
                loss = Math.Min(loss, p.moist - .15);
                if (loss > 0) { p.moist -= loss; p.w -= loss * p.water0; }
            }
            // やわらかくなる
            if (pr.softTime > 0 && p.core > 78) p.soft += dt * ((p.core - 78) / 22) / pr.softTime;
            if (p.ing == "pasta" && mode == "boil" && p.core > 85)
            {
                double dryW = G(p.comp, "pasta"); if (dryW == 0) dryW = p.w;
                double target = dryW * (1 + 1.25 * Math.Min(p.soft, 1.4));
                double add = Math.Max(0, (target - p.w) * Math.Min(1, .03 * dt));
                p.w += add; p.water0 += add;
                p.dims[1] = p.dims[2] = Math.Max(p.dims[1], 22 * Math.Sqrt(dryW / 100) * (1 + .5 * Math.Min(1, p.soft)));
            }
            if (p.ing == "rice" && mode == "pan") p.crisp = Clamp(p.crisp + dt * Math.Max(0, sB - 150) * .00008, 0, 1);
            if (p.coat > 0 && mode == "fry" && sB > 140) p.crisp = Clamp(p.crisp + dt * .006 * (sB - 140) / 40, 0, 1.3);
            if (mode == "fry" && sB > 150) p.crisp = Clamp(p.crisp + dt * .002, 0, 1.3);
            if (Tb > 60 || Tt > 60) p.hist[mode] = G(p.hist, mode) + dt;
        }

        // ================= フライパン =================
        public static void PanStep(double dt)
        {
            var P = Pan; var tool = Db.PanOf(State.S.panTool);
            double target = 22 + P.heat * 26.5 * tool.hot;
            P.T += (target - P.T) * Math.Min(1, tool.resp * Equip2.StoveMul() * dt);   // コンロの火力（設備の拡張）
            double oil = P.Oil;
            double load = 0;
            foreach (var p in P.pieces) load += (P.T - p.core) * p.w * .00008 * (1 - p.dryB * .5);
            P.T -= load * dt / tool.cap;
            var pool = P.pool;
            if (pool.water > .5 && P.T > 100)
            {
                double ev = Math.Min(pool.water, (P.T - 100) * .028 * dt * (P.lid ? .35 : 1) + .002 * dt);
                pool.water -= ev; pool.w -= ev;
                P.T -= (P.T - 102) * Math.Min(1, .08 * dt) * (pool.water / (pool.water + 25));
            }
            pool.T = Math.Min(P.T, pool.water > 1 ? 100 : P.T);
            if (pool.water > 5) pool.boil += P.T > 98 ? dt : 0;
            double solids = pool.w - pool.water;
            if (solids > .5 && pool.water < 3 && P.T > 175) { pool.ext[3] += dt * .004 * solids * (P.T - 175) / 40; P.burnt += dt * .02; }
            if (G(P.fats, "butter") > 0 && P.T > 140) { double bt = Math.Min(P.fats["butter"], 30); if (P.T < 190) pool.ext[7] += dt * .004 * bt; else pool.ext[3] += dt * .01 * bt; }
            if (oil > 0 && P.T > 235) { pool.ext[3] += dt * .005 * oil; P.burnt += dt * .01; }
            double contact = (oil > 2 || tool.stick == 0) ? .96 : .86;
            int n = P.pieces.Count;
            foreach (var p in P.pieces)
            {
                double Tb = P.T * (p.form == "liquid" ? .97 : contact);
                double Tt = P.lid ? Math.Min(98, 25 + P.T * .45) : 25 + .25 * (p.core - 25);
                HeatPiece(p, Tb, Tt, "pan", dt);
                var pr = Db.ProfOf(p.ing);
                if (tool.stick > 0 && oil < 2 && (pr.meat || p.ing == "egg") && P.T > 90) p.stick = Clamp(p.stick + dt * .006 * tool.stick, 0, 1);
                if (oil > .3)
                {
                    double a = Math.Min(oil * .5, p.w * .00045 * dt * (p.coat > 0 ? 2.2 : 1) * (P.T > 120 ? 1 : .3) * (p.ing == "egg" ? 1.5 : 1));
                    if (a > 0) { foreach (var k in P.fats.Keys.ToList()) { double s = P.fats[k] / oil * a; P.fats[k] -= s; p.comp[k] = G(p.comp, k) + s; } p.w += a; }
                }
            }
            // 煮汁が食材にからむ
            if (pool.w > .3 && n > 0)
            {
                double tot = P.pieces.Sum(p => p.w / Math.Sqrt(Thick(p))); if (tot == 0) tot = 1;
                double fr = Math.Min(.9, .045 * dt * (P.T > 90 ? 2 : 1) * (pool.water < 5 ? 1.8 : 1));
                foreach (var k in pool.comp.Keys.ToList())
                {
                    if (k == "water") continue; var I = Db.I(k); if (I == null) continue;
                    double mv = pool.comp[k] * fr; if (mv <= 0) continue;
                    pool.comp[k] -= mv; double wv = mv * (1 - I.water);
                    foreach (var p in P.pieces) { double s = (p.w / Math.Sqrt(Thick(p))) / tot; p.comp[k] = G(p.comp, k) + mv * s; p.w += wv * s; }
                    pool.w -= wv;
                }
                for (int d = 0; d < 8; d++) { double mv = pool.ext[d] * fr; pool.ext[d] -= mv; foreach (var p in P.pieces) p.ext[d] += mv * (p.w / Math.Sqrt(Thick(p))) / tot; }
                if (pool.water < 8 && P.T > 110 && P.T < 185)
                {
                    double sweet = P.pieces.Sum(p => G(p.comp, "sugar") + G(p.comp, "mirin") + G(p.comp, "ketchup") + G(p.comp, "soy") * .3);
                    if (sweet > 1) foreach (var p in P.pieces) { p.glaze = Clamp(p.glaze + dt * .012, 0, 1); p.ext[7] += dt * .001 * p.w; }
                }
                if (pool.w < .3) { pool.w = 0; pool.water = 0; }
            }
            P.maxT = Math.Max(P.maxT, P.T);
        }

        /// <summary>まな板などに置いたものは、ゆっくり室温にもどる（ブラウザ版 idleStep）</summary>
        public static void IdleStep(double dt)
        {
            foreach (var p in State.S.board) p.core += (22 - p.core) * Clamp(.0004 * dt, 0, 1);
            foreach (var p in State.S.bowl.pieces) p.core += (22 - p.core) * Clamp(.0004 * dt, 0, 1);
        }

        public static PotState Pot => State.S.pot;
        static double Lerp(double a, double b, double t) => a + (b - a) * t;
        static double Bell(double x, double lo, double hi) { if (x >= lo && x <= hi) return 1; double tol = Math.Max(hi - lo, Math.Max(Math.Abs(lo) * .5, 1e-3)) * .8; return Clamp(1 - (x < lo ? lo - x : x - hi) / tol, 0, 1); }
        static double NativeUmami(Piece p) { double u = 0; foreach (var kv in p.comp) { var I = Db.I(kv.Key); if (I != null && !I.IsSeason) u += kv.Value * I.taste[4]; } return u; }

        /// <summary>煮汁と具のあいだで味が行き来する（ブラウザ版 exchange）</summary>
        static void Exchange(Pool pool, List<Piece> pieces, double dt, double T)
        {
            if (pool.w <= 1 || pieces.Count == 0) return;
            foreach (var p in pieces)
            {
                double th = Thick(p);
                double k = Clamp(.0022 * dt * (T > 70 ? 2.5 : 1) * (8 / th), 0, .4);
                var keys = new List<string>(pool.comp.Keys); foreach (var kk in p.comp.Keys) if (!pool.comp.ContainsKey(kk)) keys.Add(kk);
                foreach (var s in keys)
                {
                    var I = Db.I(s); if (I == null || !I.sol || s == p.ing) continue;
                    double cb = G(pool.comp, s) / pool.w, cp = G(p.comp, s) / p.w;
                    double mv = (cb - cp) * k * Math.Min(p.w, pool.w);
                    if (mv > 0) mv = Math.Min(mv, G(pool.comp, s)); else mv = Math.Max(mv, -G(p.comp, s));
                    pool.comp[s] = G(pool.comp, s) - mv; p.comp[s] = G(p.comp, s) + mv;
                }
                if (T > 70)
                {
                    double nat = NativeUmami(p);
                    if (p.ex < .45 && nat > 0)
                    {
                        double fr = Math.Min(.45 - p.ex, .0009 * dt * (8 / th));
                        double outv = nat * fr; p.ex += fr;
                        p.ext[4] -= outv; pool.ext[4] += outv * 1.15; p.ext[6] -= outv * .4; pool.ext[6] += outv * .5; pool.ext[7] += outv * .2;
                    }
                }
            }
        }

        /// <summary>鍋（ブラウザ版 potStep ＋ せいろ）</summary>
        /// <summary>鍋：強いコンロなら、お湯の温まる速さを上げる（ブラウザ版 equip2.js）</summary>
        public static string PotStep(double dt)
        {
            var Q0 = Pot; double T0 = Q0.T; var r0 = PotStep0(dt); double mm = Equip2.StoveMul();
            if (mm > 1 && Q0.boilMode == "water" && Q0.heat > 0 && Q0.T > T0 && Q0.T < 100) Q0.T = Math.Min(100, Q0.T + (Q0.T - T0) * (mm - 1));
            return r0;
        }
        static string PotStep0(double dt)
        {
            var Q = Pot; var pool = Q.pool; string msg = null;
            double pW = Q.pieces.Sum(p => p.w);
            if (Q.steamer && pool.water >= 15)
            {
                Q.boilMode = "water";
                double m0 = pool.w / 1000 + .5;
                Q.T += (Q.heat * .10 / m0 - (Q.T - 22) * .0012) * dt; if (Q.T > 100) Q.T = 100;
                if (Q.T >= 99.3 && Q.heat > 0) { double ev = Math.Min(pool.water - 1, Q.heat * .05 * dt * (Q.lid ? .4 : 1)); if (ev > 0) { pool.water -= ev; pool.w -= ev; } }
                double steamT = Q.T >= 97 ? (Q.lid ? 100 : 92) : Q.T * .8;
                foreach (var p in Q.pieces) HeatPiece(p, steamT, steamT, "steam", dt);
                pool.T = Q.T; Q.maxT = Math.Max(Q.maxT, Q.T);
                return null;
            }
            Q.boilMode = pool.water > 15 ? "water" : Q.oil > 120 ? "oil" : "dry";
            if (Q.boilMode == "water")
            {
                double m = (pool.w + pW * .8) / 1000 + .4;
                Q.T += (Q.heat * .10 / m - (Q.T - 22) * .0012 * (Q.lid ? .5 : 1)) * dt;
                if (Q.T > 100) Q.T = 100;
                if (Q.T >= 99.3 && Q.heat > 0) { double ev = Math.Min(pool.water - 1, Q.heat * .06 * dt * (Q.lid ? .25 : 1)); if (ev > 0) { pool.water -= ev; pool.w -= ev; } }
                if (Q.T > 90) pool.boil += dt;
                double sub = Clamp(pool.water / (pW * .9 + 1), 0, 1);
                foreach (var p in Q.pieces)
                {
                    double Tt = sub >= 1 ? Q.T : (Q.lid ? Math.Min(Q.T, 98) : Lerp(30, Q.T, sub));
                    HeatPiece(p, Q.T, Tt, "boil", dt);
                    if (p.ing == "potato" && p.soft > 1.9 && !p.crumble) { p.crumble = true; msg = "じゃがいもが煮崩れてきた"; }
                    if (p.ing == "potato" && p.soft > 1.5) { double m2 = Math.Min(p.w * .002 * dt, p.w * .3); p.w -= m2; p.comp["potato"] = G(p.comp, "potato") * (p.w / (p.w + m2)); pool.comp["potato"] = G(pool.comp, "potato") + m2; pool.w += m2; }
                }
                Exchange(pool, Q.pieces, dt, Q.T);
                double thickR = G(pool.comp, "curry") / Math.Max(1, pool.w) + G(pool.comp, "flour") / Math.Max(1, pool.w) * 1.5;
                if (thickR > .045 && Q.heat > 4 && State.S.kt - Q.lastStir > 25) { pool.ext[3] += dt * .0015 * pool.w * (Q.heat - 4) / 6; Q.scorch += dt; }
                pool.T = Q.T;
            }
            else if (Q.boilMode == "oil")
            {
                double m = Q.oil / 1000 * .5 + .3;
                double load = 0;
                foreach (var p in Q.pieces) load += (Q.T - p.core) * p.w * .00004 * (p.moist > .5 ? 1.4 : 1);
                Q.T += (Q.heat * .11 / m - (Q.T - 22) * .0015 - load / m) * dt;
                Q.T = Math.Min(Q.T, 290);
                if (Q.T > 230) msg = "揚げ油が発煙している！火を弱めて";
                foreach (var p in Q.pieces)
                {
                    HeatPiece(p, Q.T * .97, Q.T * .97, "fry", dt);
                    double a = Math.Min(Q.oil * .2, p.w * .0006 * dt * (p.coat > 0 ? 1.6 : 1) * (Q.T < 150 ? 1.8 : 1));
                    if (a > 0) { Q.oil -= a; p.comp[Q.oilType] = G(p.comp, Q.oilType) + a; p.w += a; }
                }
                pool.T = Q.T;
            }
            else
            {
                Q.T += ((22 + Q.heat * 24) - Q.T) * Math.Min(1, .02 * dt);
                foreach (var p in Q.pieces)
                {
                    HeatPiece(p, Q.T * .85, Q.lid && (p.ing == "rice" || p.ing == "kome") ? Math.Max(30, p.core * .95) : 30, "pan", dt);
                    if (Q.oil > .3) { double a = Math.Min(Q.oil, p.w * .0004 * dt); Q.oil -= a; p.comp[Q.oilType] = G(p.comp, Q.oilType) + a; p.w += a; }
                }
                pool.T = Q.T;
            }
            Q.maxT = Math.Max(Q.maxT, Q.T);
            return msg;
        }

        /// <summary>米を炊く・蒸らす（ブラウザ版 riceStep）</summary>
        /// <summary>低温調理器：鍋のお湯を63℃に保つ（facil.js）</summary>
        public static void SvHold(double dt)
        {
            var Q = Pot; if (!Q.sv || State.S == null || !State.S.layoutOwned.Contains("sousvide")) return;
            if (Q.boilMode != "water") { Q.sv = false; return; }
            Q.T = Q.T > 63 ? Math.Max(63, Q.T - 1.5 * dt) : Math.Min(63, Q.T + .06 * dt);
        }
        // 炊き込みご飯（takikomi.js）：炊けたとき、鍋に具や調味料があれば、味をご飯にしみこませる
        public static string RiceStep(double dt)
        {
            var Q = Pot; var before = new HashSet<int>(Q.pieces.Where(p => p.ing == "kome").Select(p => p.id));
            if (before.Count > 0) { if (Q.tkMax == null) Q.tkMax = new Dictionary<string, double>(); foreach (var kv in Q.pool.comp) if (kv.Key != "water") Q.tkMax[kv.Key] = Math.Max(G(Q.tkMax, kv.Key), kv.Value); }
            var msg = RiceStep0(dt);
            var done = Q.pieces.Where(p => before.Contains(p.id) && p.ing == "rice").ToList(); if (done.Count == 0) return msg;
            var M = Q.tkMax ?? new Dictionary<string, double>(); Q.tkMax = null;
            bool gu = Q.pieces.Any(p => p.ing != "rice" && p.ing != "kome" && p.form != "liquid"); var sea = M.Where(kv => kv.Value > .05).Select(kv => kv.Key).ToList();
            if (!gu && sea.Count == 0) return msg;
            double tot = Math.Max(1e-9, done.Sum(p => p.w));
            foreach (var p in done) { double sh = p.w / tot; foreach (var k in sea) { double g = M[k] * .75 * sh; p.comp[k] = G(p.comp, k) + g; p.w += g; } p.takikomi = true; p.hist["boil"] = Math.Max(G(p.hist, "boil"), 60); }
            foreach (var k in sea) if (Q.pool.comp.TryGetValue(k, out var v)) { Q.pool.w = Math.Max(0, Q.pool.w - v); Q.pool.comp.Remove(k); }
            return "炊き込みご飯が炊けました！ 具と味がご飯にしみこんでいます";
        }
        static string RiceStep0(double dt)
        {
            var Q = Pot; string msg = null;
            foreach (var p in Q.pieces)
            {
                if (p.ing == "kome")
                {
                    if (Q.pool.water > 0 && Q.T > 55) { double a = Math.Min(Q.pool.water, dt * Clamp((Q.T - 50) / 50, 0, 1) * .0028 * p.dry); Q.pool.water -= a; Q.pool.w -= a; p.w += a; p.absorb += a; p.water0 += a; }
                    if (p.core >= 90) p.cookR += dt / 420 * (p.absorb / p.dry > .7 ? 1 : .35);
                    if (p.cookR >= 1 && Q.pool.water < 6)
                    {
                        double ratio = p.absorb / p.dry;
                        p.riceQ = Bell(ratio, 1.05, 1.45) * RinseQ(p.rinsed) * (p.brB > 1.1 ? .6 : 1);
                        p.ing = "rice"; p.comp = new Dictionary<string, double> { ["rice"] = p.w }; p.form = "grain"; p.moist = 1; p.cooked = true; p.maxCore = Math.Max(p.maxCore, 95);
                        msg = $"ご飯が炊けた（水加減 {ratio.ToString("0.00", CultureInfo.InvariantCulture)}倍・{(p.riceQ > .85 ? "ふっくら" : ratio < 1.05 ? "芯が残り気味" : ratio > 1.45 ? "やわらかすぎ" : "まずまず")}）";
                    }
                }
                else if (p.ing == "rice" && p.cooked && Q.heat == 0 && Q.lid)
                {
                    p.murashi += dt;
                    if (p.murashi > 300 && !p.murashiDone) { p.murashiDone = true; p.riceQ = Math.Min(1.1, (p.riceQ ?? .8) + .1); msg = "蒸らし完了。ご飯がつやつやに"; }
                }
            }
            return msg;
        }

        public static void PotStir(double drev)
        {
            var Q = Pot; Q.lastStir = State.S.kt;
            foreach (var p in Q.pieces)
            {
                p.x += (Rand() - .5) * 20 * drev; p.y += (Rand() - .5) * 20 * drev;
                double r = Math.Sqrt(p.x * p.x + p.y * p.y); if (r > 85) { p.x *= 85 / r; p.y *= 85 / r; }
                if (p.soft > 1.6) p.w *= 1 - drev * .01;
            }
            foreach (var p in Q.pieces) if (IsTofu(p)) p.broken += drev * .25;
        }

        /// <summary>鍋に入れる（ブラウザ版 addPieceTo('pot')）</summary>
        public static void AddToPot(Piece p)
        {
            var Q = Pot; State.S.LogStep($"{Kitchen.PieceName(p)}を鍋へ（{Math.Round(Q.T, MidpointRounding.AwayFromZero)}℃）");
            if (p.form == "liquid" && !(G(p.comp, "egg") > p.w * .2) && p.look == "mix") { AddPool(Q.pool, PieceToPool(p)); return; }
            if (Q.pool.water > 15) { double m = Q.pool.w + 400; Q.T = (Q.T * m + p.core * p.w * .8) / (m + p.w * .8); }
            else if (Q.oil > 120) Q.T -= p.w * Math.Max(0, Q.T - p.core) / (Q.oil * 2.2);
            Place(Q.pieces, p, 92);
            Q.pieces.Add(p);
        }

        /// <summary>動いている間に出たお知らせ（同じ文はしばらく出さない）</summary>
        public static string Notice;
        static readonly Dictionary<string, double> noticeAt = new Dictionary<string, double>();
        static void Note(string m, double gap = 120)
        {
            if (m == null) return; var t = State.S.kt;
            if (noticeAt.TryGetValue(m, out var t0) && t - t0 < gap) return;
            noticeAt[m] = t; Notice = m;
        }

        // ================= 皿 =================
        public static PlateState Plate => State.S.plate;
        public static double PlateInner(string type) => type == "deep" ? 92 : type == "bowl" ? 58 : type == "don" ? 90 : 118;

        /// <summary>皿の上でさめていく（ブラウザ版 plateStep）</summary>
        public static void PlateStep(double dt)
        {
            var L = Plate;
            foreach (var p in L.pieces) p.core += (24 - p.core) * Clamp(.0016 * dt * (10 / Thick(p)), 0, 1);
            if (L.pool.w > 0) L.pool.T += (24 - L.pool.T) * Clamp(.0009 * dt * (L.type == "deep" ? .8 : 1.3), 0, 1);
        }

        public static double DishTemp(PlateState L)
        {
            double a = 0, w = 0; foreach (var p in L.pieces) { a += p.core * p.w; w += p.w; }
            if (L.pool.w > 1) { a += L.pool.T * L.pool.w; w += L.pool.w; }
            return w > 0 ? a / w : 22;
        }

        public static Pool SplitPool(Pool pl, double f)
        {
            var o = new Pool();
            foreach (var k in pl.comp.Keys.ToList()) { o.comp[k] = pl.comp[k] * f; pl.comp[k] *= 1 - f; }
            for (int d = 0; d < 8; d++) { o.ext[d] = pl.ext[d] * f; pl.ext[d] *= 1 - f; }
            o.w = pl.w * f; o.water = pl.water * f; pl.w -= o.w; pl.water -= o.water; o.T = pl.T; o.boil = pl.boil; return o;
        }

        public static void AddToPlate(Piece p)
        {
            State.S.LogStep($"{Kitchen.PieceName(p)}を皿に盛る");
            p.rot = 0;
            Place(Plate.pieces, p, PlateInner(Plate.type) * .85); p.rot = 0;
            Plate.pieces.Add(p);
        }

        /// <summary>フライパンから皿に盛る（list が空なら全部）。全部盛ったら煮汁と油の一部も</summary>
        public static void PanToPlate(List<Piece> list)
        {
            var P = Pan; var L = Plate;
            if (list == null || list.Count == 0) list = P.pieces.ToList();
            foreach (var p in list) { P.pieces.Remove(p); AddToPlate(p); }
            if (P.pieces.Count == 0)
            {
                if (P.pool.w > .5) { AddPool(L.pool, P.pool); P.pool = new Pool(); }
                double oil = P.Oil;
                if (oil > .5) { double take = oil * .3; foreach (var k in P.fats.Keys.ToList()) { double sh = P.fats[k] / oil * take; P.fats[k] -= sh; L.pool.comp[k] = G(L.pool.comp, k) + sh; L.pool.w += sh; } }
            }
        }

        /// <summary>鍋から盛る（ブラウザ版 ladleModal）。g グラム、withPool = 汁も一緒に</summary>
        public static void Ladle(double g, bool withPool)
        {
            var Q = Pot; var L = Plate;
            double tot = Q.pool.w + Q.pieces.Sum(p => p.w);
            double bas = withPool ? tot : tot - Q.pool.w; double f = Clamp(g / Math.Max(1, bas), 0, 1);
            if (withPool && Q.pool.w > 0) AddPool(L.pool, SplitPool(Q.pool, f));
            foreach (var p in Q.pieces.OrderByDescending(q => q.w).ToList())
            {
                if (f >= .999) { Q.pieces.Remove(p); AddToPlate(p); continue; }
                if (p.pile || p.w > 40)
                {
                    var q = p.Clone(); q.id = Kitchen.NewId(); q.Scale(f); p.Scale(1 - f);
                    if (p.pile) { q.n = Math.Max(1, (int)Math.Round(p.n * f, MidpointRounding.AwayFromZero)); p.n = Math.Max(1, p.n - q.n); }
                    double k1 = Math.Sqrt(f); if (p.pile) { q.fw *= k1; q.fh *= k1; } else q.dims = (double[])p.dims.Clone();
                    AddToPlate(q); if (p.w < .5) Q.pieces.Remove(p);
                }
                else if (Rand() < f) { Q.pieces.Remove(p); AddToPlate(p); }
            }
        }

        /// <summary>揚げ物を油から引き上げて皿へ</summary>
        public static void LiftFried(List<Piece> list)
        {
            if (list == null || list.Count == 0) list = Pot.pieces.ToList();
            foreach (var p in list) { Pot.pieces.Remove(p); AddToPlate(p); }
        }

        // ---- ソースを描く（ブラウザ版 sauceSources / startSauce / moveSauce）
        public class SauceSrc { public string id, name, inv; public Func<Pool> pool; public Piece piece; }
        public static List<SauceSrc> SauceSources()
        {
            var S = State.S; var o = new List<SauceSrc>();
            if (Pan.pool.w > 1) o.Add(new SauceSrc { id = "pan", name = $"フライパンのソース（{Math.Round(Pan.pool.w)}g）", pool = () => Pan.pool });
            if (Pot.pool.w > 1 && Pot.pool.water / Pot.pool.w < .97) o.Add(new SauceSrc { id = "pot", name = $"鍋の汁（{Math.Round(Pot.pool.w)}g）", pool = () => Pot.pool });
            var bm = Bowl.pieces.FirstOrDefault(p => p.look == "mix" && p.form == "liquid"); if (bm != null) o.Add(new SauceSrc { id = "bowl", name = $"ボウルの{Kitchen.PieceName(bm)}（{Math.Round(bm.w)}g）", piece = bm });
            foreach (var id in new[] { "ketchup", "soy", "oliveoil", "mirin" }) if (Db.I(id) != null && S.InvAmt(id) > 0) o.Add(new SauceSrc { id = "inv:" + id, name = $"{Db.I(id).name}（在庫{Math.Round(S.InvAmt(id))}g）", inv = id });
            return o;
        }
        static double[] Hx3(string h) { var c = h ?? "#cccccc"; if (c.StartsWith("#")) c = c.Substring(1); if (c.Length == 3) c = "" + c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; int v = Convert.ToInt32(c.Substring(0, 6), 16); return new double[] { (v >> 16) & 255, (v >> 8) & 255, v & 255 }; }
        public static double[] CompColD(Dictionary<string, double> comp)
        {
            double r = 0, g = 0, b = 0, ws = 0;
            foreach (var kv in comp)
            {
                var I = Db.I(kv.Key); if (I == null) continue;
                double st = kv.Key == "water" ? .04 : kv.Key == "salt" || kv.Key == "sugar" ? .05 : (kv.Key == "oil" || kv.Key == "oliveoil") ? .25 : I.IsSeason ? 2.5 : 1;
                var c = Hx3(I.liq ?? I.col); double w = kv.Value * st; r += c[0] * w; g += c[1] * w; b += c[2] * w; ws += w;
            }
            return ws > 0 ? new[] { r / ws, g / ws, b / ws } : new double[] { 200, 200, 200 };
        }
        public static Sauce StartSauce(SauceSrc src, double mx, double my)
        {
            var col = src.inv != null ? Hx3(Db.I(src.inv).liq ?? Db.I(src.inv).col) : src.piece != null ? CompColD(src.piece.comp) : CompColD(src.pool().comp);
            var sc = new Sauce { c = col, w = src.inv == "oliveoil" ? 3 : 5 }; sc.pts.Add(new[] { mx, my }); Plate.sauces.Add(sc); return sc;
        }
        /// <summary>線をのばす。使った量（g）を返す。0 なら材料が足りない</summary>
        public static double MoveSauce(Sauce sc, SauceSrc src, double mx, double my)
        {
            var lp = sc.pts[sc.pts.Count - 1]; double d = Math.Sqrt((mx - lp[0]) * (mx - lp[0]) + (my - lp[1]) * (my - lp[1])); if (d < 2) return 0;
            double g = d * .055; var L = Plate; Pool take;
            if (src.inv != null) { if (State.S.InvAmt(src.inv) < g) return 0; State.S.InvTake(src.inv, g); take = new Pool { comp = { [src.inv] = g }, w = g, water = g * Db.I(src.inv).water, T = 22 }; }
            else if (src.piece != null) { if (src.piece.w < g) return 0; double f = g / src.piece.w; var q = src.piece.Clone(); q.Scale(f); src.piece.Scale(1 - f); take = PieceToPool(q); }
            else { var pl = src.pool(); if (pl.w < g) return 0; take = SplitPool(pl, g / pl.w); }
            if (L.sauceP == null) L.sauceP = new Pool(); AddPool(L.sauceP, take); sc.pts.Add(new[] { mx, my }); return g;
        }

        public static void Simulate(double dt)
        {
            var S = State.S; S.kt += dt;
            PanStep(dt); Note(PotStep(dt)); SvHold(dt); Note(RiceStep(State.S != null && State.S.layoutOwned.Contains("ricecooker") ? dt * 1.6 : dt), 1); Equip2.Stove2Tick(dt, Note); BakeHooks(dt); Note(RiceCook.Tick(dt), 1); PlateStep(State.S != null && State.S.layoutOwned.Contains("heatlamp") ? dt / 3 : dt); IdleStep(dt); Soak.Tick(dt);   // 保温ランプ：冷める速さ 1/3
            if ((int)Math.Floor(S.minF) != S.min) S.minF = S.min;   // ほかの所で時刻が変わったとき
            S.minF += dt / 60 * ChefPts.ClockMul; S.min = (int)Math.Floor(S.minF);
            if (Pan.shake > 0) Pan.shake = Math.Max(0, Pan.shake - dt * 2);
        }


        // ================= オーブン・発酵・チョコ（ブラウザ版 bake.js） =================
        public static OvenState Oven => State.S.oven;
        public static void OvenStep(double dt)
        {
            var O = Oven;
            double target = O.on ? O.set : 22, rate = O.on && O.T < O.set ? .022 : .006;
            O.T += (target - O.T) * Math.Min(1, rate * dt);
            double load = 0; foreach (var p in O.pieces) load += (O.T - p.core) * p.w * .00002;
            O.T -= load * dt;
            double Eff(double T) => T > 100 ? 100 + (T - 100) * .45 : T;
            foreach (var p in O.pieces)
            {
                HeatPiece(p, Eff(O.T * .95), Eff(O.T), "oven", dt);
                if (IsDough(p) && G(p.comp, "yeast") > 0 && p.core < 75 && p.proof > .3 && p.proof < 1.7) p.spring = Math.Min(.35, p.spring + dt * .004);
                if (IsDough(p) && p.core >= 92) p.baked = true;
                if (G(p.comp, "cheese") > 0 && p.core > 60 && !p.melted) { p.melted = true; p.fw *= 1.12; p.fh *= 1.12; }
            }
            O.maxT = Math.Max(O.maxT, O.T);
        }
        static string ProofStep(double dt)
        {
            string msg = null; var S = State.S;
            foreach (var L in new[] { S.board, Bowl.pieces, Oven.pieces })
            {
                if (L == Oven.pieces && Oven.T > 45) continue;
                foreach (var p in L)
                {
                    if (L == Bowl.pieces && Bowl.proofer && S.layoutOwned.Contains("proofer")) p.core += (35 - p.core) * Math.Min(1, .004 * dt);
                    if (G(p.comp, "yeast") <= 0 || !IsDough(p) || p.baked) continue;
                    double rate = Clamp((p.core - 8) / 27, 0, 1.25) * (p.core > 45 ? 0 : 1);
                    double yf = Clamp((G(p.comp, "yeast") / p.w) / .012, .3, 1.6);
                    double before = p.proof; p.proof = before + dt * rate * yf / 2400;
                    if (before < 1 && p.proof >= 1) msg = $"{Kitchen.PieceName(p)}が約2倍に膨らんだ（発酵できたサインです）";
                    if (before < 1.8 && p.proof >= 1.8) msg = $"{Kitchen.PieceName(p)}が過発酵でしぼみ始めた…";
                }
            }
            return msg;
        }
        static string ChocoTrack(Piece p)
        {
            if (!IsChoco(p)) return null; double c = p.core; string msg = null;
            if (c > 55 && !p.scorch) { p.scorch = true; msg = "チョコが熱すぎて分かれてしまった（ざらざらします）"; }
            if (c > 43) p.tState = 1;
            else if (p.tState == 1 && c < 29.5) p.tState = 2;
            else if (p.tState == 2 && c >= 29.5 && c <= 32.5) { p.tState = 3; msg = "テンパリング成功の温度帯！このまま冷やし固めよう"; }
            else if (p.tState == 3 && c > 34) p.tState = 1;
            p.form = c > 31 ? "liquid" : "solid";
            return msg;
        }
        static void BakeHooks(double dt)
        {
            OvenStep(dt); Note(ProofStep(dt));
            var S = State.S;
            foreach (var L in new[] { S.board, Bowl.pieces, Pan.pieces, Pot.pieces, Oven.pieces, Plate.pieces }) foreach (var p in L) if (G(p.comp, "chocolate") > 0) Note(ChocoTrack(p));
            Note(DumpCook.Step(dt), 1);
            if (IsWok && Pan.T > 230 && Pan.pieces.Count > 0 && Pan.heat >= 8) Note(State.S.AddSpec("wokheat", dt * .002), 1);
        }
        /// <summary>オーブンに入れる（ブラウザ版 addPieceTo('oven')）。予熱していないときは知らせる文を返す</summary>
        public static string AddToOven(Piece p)
        {
            var O = Oven; State.S.LogStep($"{Kitchen.PieceName(p)}をオーブンへ（{Math.Round(O.T, MidpointRounding.AwayFromZero)}℃）");
            State.S.hotLog.Add(new HotLog { T = O.T, protein = Db.ProfOf(p.ing).meat });
            if (p.form == "liquid" && !IsChoco(p)) { p.dims = new double[] { 90, 90, 32 }; p.fw = p.fh = 90; p.ramekin = true; }
            string msg = !O.on || O.T < O.set - 30 ? "オーブンがまだ温まっていません。先に温めておくと、ふっくら焼けます" : null;
            double bx = 0, by = 0, bd = -1e9;
            for (int t = 0; t < 40; t++)
            {
                double x = (Rand() - .5) * (420 - p.fw), y = (Rand() - .5) * (270 - p.fh);
                double d = 1e9; foreach (var q in O.pieces) d = Math.Min(d, Math.Sqrt((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)) - (Math.Max(q.fw, q.fh) + Math.Max(p.fw, p.fh)) / 2);
                if (d > bd) { bd = d; bx = x; by = y; }
            }
            p.x = bx; p.y = by; p.rot = 0;
            O.pieces.Add(p);
            return msg;
        }
        public static string OvenJson(OvenState O) => $"{{\"T\":{N(O.T)},\"set\":{N(O.set)},\"maxT\":{N(O.maxT)},\"on\":{(O.on ? "true" : "false")},\"pieces\":[{string.Join(",", O.pieces.Select(Kitchen.ToJson))}]}}";
        public static OvenState OvenFrom(object o)
        {
            var O = new OvenState(); if (J.O(o) == null) return O;
            O.T = J.D(o, "T", 22); O.set = J.D(o, "set", 180); O.maxT = J.D(o, "maxT", 22); O.on = J.B(o, "on");
            foreach (var x in J.L(J.G(o, "pieces"))) O.pieces.Add(Kitchen.FromJson(x));
            return O;
        }

        // ================= 入れる・動かす =================
        public static void AddPool(Pool dst, Pool src)
        {
            foreach (var kv in src.comp) dst.comp[kv.Key] = G(dst.comp, kv.Key) + kv.Value;
            for (int d = 0; d < 8; d++) dst.ext[d] += src.ext[d];
            dst.T = (dst.T * dst.w + src.T * src.w) / Math.Max(1, dst.w + src.w); dst.w += src.w; dst.water += src.water; dst.boil = Math.Max(dst.boil, src.boil);
        }

        /// <summary>フライパンに入れる（ブラウザ版 addPieceTo('pan')）。食材の温度ぶんフライパンが冷える</summary>
        public static void AddToPan(Piece p)
        {
            var P = Pan; var tool = Db.PanOf(State.S.panTool); State.S.LogStep($"{Kitchen.PieceName(p)}をフライパンへ（{Math.Round(P.T, MidpointRounding.AwayFromZero)}℃）");
            double T0 = P.T;
            P.T -= p.w * Math.Max(0, P.T - p.core) / (tool.cap * 1000) * 1.2;
            var pr = Db.ProfOf(p.ing); State.S.hotLog.Add(new HotLog { T = T0, protein = pr.meat || pr.egg });
            if (State.S.hotLog.Count > 300) State.S.hotLog.RemoveAt(0);
            if (p.form == "liquid") { double th = G(p.comp, "egg") > 0 ? (p.look == "mix" ? 7 : 9) : 6; double d = Clamp(Math.Sqrt(4 * p.w * 1000 / th / Math.PI), 60, 225); p.fw = p.fh = d; p.dims = new[] { d, d, th }; }
            Place(P.pieces, p, 118);
            P.pieces.Add(p);
        }

        /// <summary>丸い場所（半径 R mm）の中で、なるべく重ならないところに置く（ブラウザ版 placePiece）</summary>
        public static void Place(List<Piece> L, Piece p, double R)
        {
            double bx = 0, by = 0, bd = -1e9;
            for (int t = 0; t < 40; t++)
            {
                double a = Rand() * 6.283, r = Math.Sqrt(Rand()) * Math.Max(0, R - Math.Max(p.fw, p.fh) / 2);
                double x = Math.Cos(a) * r, y = Math.Sin(a) * r;
                double d = 1e9; foreach (var q in L) d = Math.Min(d, Math.Sqrt((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)) - (Math.Max(q.fw, q.fh) + Math.Max(p.fw, p.fh)) / 2.2);
                if (L.Count == 0) d = -Math.Sqrt(x * x + y * y);
                if (d > bd) { bd = d; bx = x; by = y; }
            }
            p.x = bx; p.y = by; p.rot = (Rand() - .5) * .6;
        }

        public static Pool PieceToPool(Piece p)
        {
            var pl = new Pool { comp = new Dictionary<string, double>(p.comp), ext = (double[])p.ext.Clone(), w = p.w, water = p.water0 * p.moist, T = p.core };
            return pl;
        }

        /// <summary>フライパンに入れる。たれ（卵の少ない混ぜた液体）は煮汁になる</summary>
        public static void AddToPanAny(Piece p)
        {
            if (p.form == "liquid" && !(G(p.comp, "egg") > p.w * .2) && p.look == "mix") { AddPool(Pan.pool, PieceToPool(p)); return; }
            AddToPan(p);
        }

        // ================= ボウル =================
        public static BowlState Bowl => State.S.bowl;
        public static bool IsChoco(Piece p) => G(p.comp, "chocolate") > p.w * .55;

        public static void AddToBowl(Piece p)
        {
            State.S.LogStep($"{Kitchen.PieceName(p)}をボウルへ");
            if (p.form == "liquid" && !p.cracked && p.look != "mix") { p.fw = Math.Min(180, p.fw); p.fh = Math.Min(170, p.fh); }
            Place(Bowl.pieces, p, 98);
            Bowl.pieces.Add(p);
        }

        public static string MixtureForm(Dictionary<string, double> comp, double w)
        {
            bool meat = comp.Keys.Any(k => Db.I(k)?.prof == "mince");
            double flour = G(comp, "flour") + G(comp, "katakuri") + G(comp, "bflour") + G(comp, "shiratama") + G(comp, "warabiko") + G(comp, "almondpow");   // 白玉粉などは sweets.js
            double liq = G(comp, "milk") + G(comp, "water") + G(comp, "egg") + G(comp, "cream") + G(comp, "coconut");
            if (meat || (flour / w > .25 && liq / w < .42)) return "paste";
            return "liquid";
        }

        public static string MixtureName(Piece m)
        {
            var c = m.comp; double W = m.w;
            if (G(c, "shiratama") / W > .22) return "白玉生地";
            if (G(c, "warabiko") / W > .12) return "わらび餅生地";
            double fl0 = G(c, "bflour") + G(c, "flour");
            if (fl0 / W > .22) return G(c, "yeast") > 0 ? "パン生地" : G(c, "egg") / W > .25 ? "ケーキ生地" : G(c, "butter") > 0 ? "クッキー生地" : "生地";
            var nonSea = c.Keys.Where(k => Db.I(k) != null && !Db.I(k).IsSeason).ToList();
            if (nonSea.Count == 0) return G(c, "cream") / W > .5 ? (m.air > .55 ? "ホイップクリーム" : "生クリーム") : "合わせ調味料";
            if (G(c, "mince") > 0) return G(c, "onion") > 0 ? "ハンバーグだね" : "ひき肉だね";
            if (G(c, "cream") / W > .5) return m.air > .55 ? "ホイップクリーム" : "生クリーム";
            if (G(c, "chocolate") / W > .5) return "溶かしチョコ";
            if (G(c, "egg") / W > .15 && G(c, "milk") / W > .3 && G(c, "sugar") > 0) return "プリン液";
            if (G(c, "egg") / W > .4) return "卵液";
            if (G(c, "flour") / W > .25) return "生地";
            return (Db.I(m.ing)?.name ?? "") + "のミックス";
        }

        /// <summary>ボウルで混ぜる（ブラウザ版 bowlMix）。drev = 回した回数、speed = mm/ミリ秒、kn = 往復した（こねた）</summary>
        /// <summary>ボウルで混ぜる（ブラウザ版 bowlMix と sushi.js の上書き：シャリは混ぜすぎるとつぶれる）</summary>
        public static string BowlMix(double drev, double speed, bool kn)
        {
            var msg = BowlMixBase(drev, speed, kn);
            foreach (var p in Bowl.pieces) if (p.ing == "rice" && G(p.comp, "vinegar") > 0) { p.mixN += drev; if (p.mixN > 4) p.mash = (p.mixN - 4) * .4; msg = State.S.AddSpec("shari", drev * .4) ?? msg; }
            return msg;
        }
        static string BowlMixBase(double drev, double speed, bool kn)
        {
            var B = Bowl; string msg = null;
            var kome = B.pieces.Where(p => p.ing == "kome").ToList();
            if (kome.Count > 0 && B.pool.w > 1 && B.pool.comp.Keys.All(k => k == "water")) { if (kome.All(p => p.rinseDone)) return null; foreach (var p in kome) if (!p.rinseDone) p.rinsed += drev * 1.2; var lu0 = State.S.AddSpec("shari", drev * .5); return lu0; }
            Piece mix = B.pieces.FirstOrDefault(p => p.look == "mix" && !p.shaped);
            // 細かく切った具は、液やペーストが十分あるときだけ溶けこむ（ui.js bowlMix と同じ）。ごはん（粒）は粒のまま
            bool Binds(Piece p) => p != mix && !p.shaped && p.form != "egg" && !IsChoco(p) && (p.form == "liquid" || p.form == "paste");
            bool Fine(Piece p) => p != mix && !p.shaped && p.form != "egg" && p.form != "grain" && !IsChoco(p) && p.pile && p.dims.Max() < 8 && p.form != "liquid" && p.form != "paste";
            double bindW = B.pieces.Where(Binds).Sum(p => p.w) + B.pool.w + (mix != null ? mix.w : 0), fineW = B.pieces.Where(Fine).Sum(p => p.w);
            bool fineOk = fineW > 0 && bindW >= (bindW + fineW) * .45;
            bool Mergeable(Piece p) => Binds(p) || (fineOk && Fine(p));
            var merg = B.pieces.Where(Mergeable).ToList();
            bool chunksExist = B.pieces.Any(p => p != mix && !Mergeable(p) && p.form != "egg");
            if (merg.Count > 0 || (B.pool.w > 0 && (mix != null || !chunksExist)))
            {
                var parts = new List<Piece>(); if (mix != null) parts.Add(mix); parts.AddRange(merg);
                if (B.pool.w > 0)
                {
                    var pp = Kitchen.BasePiece("water", 0, 2, 100);
                    pp.comp = new Dictionary<string, double>(B.pool.comp); pp.ext = (double[])B.pool.ext.Clone(); pp.w = B.pool.w; pp.water0 = B.pool.water; pp.moist = 1; pp.form = "liquid";
                    pp.core = 20; pp.mxB = 20; pp.mxT = 20; pp.maxCore = 999; pp.uni = 0;
                    parts.Add(pp); B.pool = new Pool();
                }
                if (parts.Count > 1 || mix == null)
                {
                    double prevU = mix != null ? mix.uni * mix.w : 0;
                    var m = Kitchen.MergeInto(parts, false);
                    m.maxCore = Math.Min(parts.Where(p => p.maxCore < 900).Select(p => p.maxCore).DefaultIfEmpty(100).Min(), 100);
                    m.form = MixtureForm(m.comp, m.w);
                    { double liqW = parts.Where(p => p.form == "liquid").Sum(p => p.w); if (m.form == "liquid" && liqW < m.w * .45) m.form = "paste"; }   // 液が少ないのに液にしない
                    m.uni = prevU / m.w; m.elastic = mix != null ? mix.elastic * (mix.w / m.w) : 0; m.air = mix != null ? mix.air : 0;
                    m.name = MixtureName(m); m.hist["mix"] = 1;
                    foreach (var p in parts) B.pieces.Remove(p);
                    if (m.form == "paste") { double d = Math.Sqrt(m.w * 1000 / 30); m.fw = d * 1.1; m.fh = d * .9; m.dims = new[] { m.fw, m.fh, 30 }; } else m.dims = new double[] { 150, 150, 10 };
                    m.x = 0; m.y = 0; B.pieces.Insert(0, m); mix = m;
                }
            }
            var chunks = B.pieces.Where(p => p != mix && p.form != "egg").ToList();
            if (mix != null)
            {
                double k = mix.form == "paste" ? .45 : 1.1;
                mix.uni = 1 - (1 - mix.uni) * Math.Exp(-drev * k * 2);
                if (speed > .35 && mix.form == "liquid") mix.air = Clamp(mix.air + drev * .08, 0, 1);
                if (mix.form == "paste" && kn) { mix.elastic += .06; mix.core += .15; if (mix.elastic > 2.2) msg = "こねすぎて、お肉が温まってきました"; }
                if (G(mix.comp, "flour") + G(mix.comp, "bflour") > 0 && mix.air > 0 && G(mix.comp, "yeast") <= 0) mix.air = Math.Max(0, mix.air - drev * (speed > .35 ? .12 : .045));
                if (mix.form == "liquid" && G(mix.comp, "cream") > mix.w * .5 && speed > .35) mix.air = Clamp(mix.air + drev * .06, 0, 1);
                if (IsDough(mix) && kn) { var lu = State.S.AddSpec(G(mix.comp, "yeast") > 0 ? "bread" : "pastry", .3); if (lu != null) msg = lu; }
                mix.mixCol = CompColD(mix.comp); mix.name = MixtureName(mix);
            }
            if (chunks.Count > 0 && ((mix != null && mix.form == "liquid") || B.pool.w > 0))
            {
                var src = mix != null && mix.form == "liquid" ? mix : null;
                double fr = Clamp(drev * (src != null ? .35 : .9), 0, 1);
                double tot = chunks.Sum(p => p.w / Math.Sqrt(Thick(p))); if (tot == 0) tot = 1;
                if (src != null)
                {
                    foreach (var kk in src.comp.Keys.ToList())
                    {
                        if (kk == "water") continue; var I = Db.I(kk); if (I == null || !I.IsSeason) continue;
                        double mv = src.comp[kk] * fr * .5; src.comp[kk] -= mv; src.w -= mv;
                        foreach (var p in chunks) { double sh = (p.w / Math.Sqrt(Thick(p))) / tot; p.comp[kk] = G(p.comp, kk) + mv * sh; p.w += mv * sh; if (I.form == "coat") p.coat += mv * sh; }
                    }
                    if (src.w < 1) B.pieces.Remove(src);
                }
                else
                {
                    var pl = B.pool;
                    foreach (var kk in pl.comp.Keys.ToList())
                    {
                        var I = Db.I(kk); double mv = pl.comp[kk] * fr; pl.comp[kk] -= mv;
                        foreach (var p in chunks) { double sh = (p.w / Math.Sqrt(Thick(p))) / tot; p.comp[kk] = G(p.comp, kk) + mv * sh; p.w += mv * sh; if (I != null && I.form == "coat") p.coat += mv * sh; }
                    }
                    for (int d = 0; d < 8; d++) { double mv = pl.ext[d] * fr; pl.ext[d] -= mv; foreach (var p in chunks) p.ext[d] += mv * (p.w / Math.Sqrt(Thick(p))) / tot; }
                    pl.w *= 1 - fr; pl.water *= 1 - fr; if (pl.w < .3) B.pool = new Pool();
                }
                foreach (var p in chunks) p.hist["mix"] = G(p.hist, "mix") + drev;
            }
            else if (chunks.Count > 1)   // 液がないときは、具どうしを形のまま混ぜ合わせる（少し動かす）
                foreach (var p in chunks) { p.hist["mix"] = G(p.hist, "mix") + drev; p.x = Math.Max(-50, Math.Min(50, p.x + (Rand() - .5) * drev * 40)); p.y = Math.Max(-40, Math.Min(40, p.y + (Rand() - .5) * drev * 40)); }
            if (Rand() < drev * 2) { var up = State.S.AddXP("knife", .3); if (up != null) msg = up; }
            return msg;
        }

        /// <summary>ひき肉だねなどを n 個に分けて成形する（dent = 真ん中をくぼませる）</summary>
        public static void Shape(Piece m, int n, bool dent)
        {
            var B = Bowl; B.pieces.Remove(m);
            for (int i = 0; i < n; i++)
            {
                var q = m.Clone(); q.id = Kitchen.NewId(); q.Scale(1.0 / n); double th = dent ? 17 : 22; double d = Math.Sqrt(4 * q.w * 1000 / (Math.PI * th));
                q.dims = new[] { d * 1.15, d * .87, th }; q.fw = q.dims[0]; q.fh = q.dims[1]; q.shaped = true; q.name = "成形した" + Kitchen.PieceName(m).Replace("だね", "");
                Place(B.pieces, q, 98); B.pieces.Add(q);
            }
            State.S.AddXP("knife", 2);
        }

        /// <summary>裏返す。くっついていたら表面がはがれる。まだ固まっていない卵はくずれる</summary>
        public static string Flip(Piece p)
        {
            if (p.form == "liquid" && p.mxB < 76) { p.stir += .7; return "まだ固まっていない…崩れた"; }
            if (p.pile) { double a = (p.brB + p.brT) / 2; p.brB = p.brT = a; double m = Math.Max(p.mxB, p.mxT); p.mxB = p.mxT = m; return null; }
            string msg = null;
            if (p.stick > .5) { p.Scale(.95); p.var += .1; msg = "フライパンにくっついて、表面がはがれました。油を多めにひきましょう"; }
            (p.brB, p.brT) = (p.brT, p.brB); (p.dryB, p.dryT) = (p.dryT, p.dryB); (p.mxB, p.mxT) = (p.mxT, p.mxB); p.stick = 0;
            p.flips++;
            return msg;
        }

        /// <summary>食材が跳ぶ高さ（絵だけ。指で振る強さで変わる）</summary>
        public static double TossH = 90;
        /// <summary>フライパンをあおる。str は振る強さ（ボタンは 1、指で速く引くほど大きい。pantoss.js）</summary>
        public static void Toss(double str = 1)
        {
            if (IsWok) { TossH = 90; WokToss(); return; }
            str = Math.Max(.2, Math.Min(1.5, str));
            var P = Pan; P.shake = Math.Min(1.2, .45 + .5 * str); P.T -= 6 * str; TossH = 10 + 30 * str;
            foreach (var p in P.pieces)
            {
                p.jump = 1;
                if (Rand() < Math.Min(.92, .2 + .5 * str)) Flip(p);
                p.x += (Rand() - .5) * 30 * str; p.y += (Rand() - .5) * 30 * str;
                double r = Math.Sqrt(p.x * p.x + p.y * p.y), R = 110 - Math.Max(p.fw, p.fh) / 2;
                if (r > R && r > 0) { p.x *= R / r; p.y *= R / r; }
                if (p.form == "liquid") p.stir += .25;
            }
        }

        /// <summary>フライパンの中を混ぜる（drev = 回した回数）</summary>
        public static string PanStir(double drev)
        {
            string msg = null;
            foreach (var p in Pan.pieces)
            {
                if (p.form == "liquid") p.stir += drev * 1.4;
                if (p.form == "paste" && !p.shaped)
                {
                    p.crumbleProg += drev;
                    if (p.crumbleProg > .6) { p.pile = true; p.n = (int)Math.Round(p.w / .4); p.dims = new double[] { 7, 6, 6 }; p.form = "solid"; msg = "ひき肉がそぼろ状にほぐれた"; }
                }
                if (p.pile) { double a = (p.brB + p.brT) / 2; p.brB += (a - p.brB) * .3; p.brT += (a - p.brT) * .3; }
                else if (Rand() < drev * 1.6) Flip(p);
                p.x += (Rand() - .5) * 6; p.y += (Rand() - .5) * 6;
            }
            foreach (var p in Pan.pieces) if (IsTofu(p)) p.broken += drev * .35;
            return msg;
        }
        static bool IsTofu(Piece p) => p.ing == "tofu" || G(p.comp, "tofu") > p.w * .5;
        public static bool IsWok => Db.PanOf(State.S.panTool).wok;
        /// <summary>中華鍋を振る（ブラウザ版 sushi.js の toss 上書き）。中身が舞って、230℃より熱いと香ばしくなる</summary>
        public static void WokToss()
        {
            var P = Pan; P.shake = 1; P.T -= 2;
            foreach (var p in P.pieces)
            {
                p.jump = 1; if (Rand() < .75) Flip(p);
                double ab = (p.brB + p.brT) / 2; p.brB = p.brT = ab * .985; p.dryB *= .7; p.x = (Rand() - .5) * 150; p.y = (Rand() - .5) * 150;
                if (p.form == "liquid") p.stir += .35;
                if (P.T > 230) { p.ext[7] += p.w * .003; if (p.ing == "rice") { p.crisp = Clamp(p.crisp + .05, 0, 1); p.moist = Math.Max(.6, p.moist - .008); } }
                if (p.ing == "tofu") p.broken += .25;
            }
            Note(State.S.AddSpec("wok", 1.2), 1); State.S.LogStep("中華鍋を振る");
        }

        /// <summary>卵を割る（speed = 下へなぞる速さ mm/ミリ秒）</summary>
        public static string CrackEgg(Piece p, double speed)
        {
            if (speed < .12) return "weak";
            p.shell = speed > .55 ? Clamp((speed - .55) * 2 + Rand() * .4, .2, 1.2) : 0;
            double shellW = p.w * .12;
            p.Scale((p.w - shellW) / p.w);
            p.form = "liquid"; p.cracked = true; p.dims = new double[] { 96, 86, 9 }; p.fw = 96; p.fh = 86;
            return p.shell > 0 ? "shell" : "ok";
        }

        // ================= 調味料 =================
        /// <summary>研いだ量で、炊き上がりの出来が変わる（数値は仮）。研がない 0.7 → 3回で 1。研ぎすぎると米が割れて少し下がる</summary>
        public static double RinseQ(double r) { if (r < 2.5) return .7 + .3 * r / 2.5; if (r <= 4.5) return 1; return Math.Max(.85, 1 - (r - 4.5) * .05); }
        public static string RinseWord(double r) => r < .5 ? "研いでいないので、ぬかのにおいが残ります" : r < 1.5 ? "少しだけ研げています" : r < 2.5 ? "もう少しでよく研げます" : r <= 4.5 ? "よく研げています" : "研ぎすぎて、米が少し割れています";
        public static string Approx(Ing I, double g)
        {
            double t = I.tsp; if (g < t * .25) return "少々";
            double n = g / t; string R1(double v) => Math.Round(v, 1).ToString(CultureInfo.InvariantCulture);
            if (I.spoonName != null) return $"{I.spoonName}×{R1(n)}";
            if (n >= 2.6) return $"大さじ{R1(n / 3)}";
            return $"小さじ{R1(n)}";
        }

        static void DistributeTo(List<Piece> list, string id, double g, Pool fallback)
        {
            var I = Db.I(id);
            if (list.Count == 0) { if (fallback != null) AddPool(fallback, new Pool { comp = { [id] = g }, w = g, water = g * I.water, T = 22 }); return; }
            double tot = list.Sum(p => p.fw * p.fh); if (tot == 0) tot = 1;
            foreach (var p in list) { double s = p.fw * p.fh / tot; p.comp[id] = G(p.comp, id) + g * s; p.w += g * s; if (I.form == "coat") p.coat += g * s; if (I.water > 0) p.water0 += g * s * I.water; }
        }

        /// <summary>調味料を入れる（ブラウザ版 addSeasoning の まな板・フライパン）。お知らせの文を返す</summary>
        public static string AddSeasoning(string id, double g, string st, List<Piece> boardTargets)
        {
            var S = State.S; var I = Db.I(id); if (I == null) return null;
            if (!I.free) { double have = S.InvAmt(id); if (have <= 0) return $"{I.name}がありません"; g = Math.Min(g, have); S.InvTake(id, g); }
            Snd.P("pour");
            S.seasonEv.Add(new SeasonEv { id = id, g = g, st = st, T = st == "pan" ? Pan.T : st == "pot" ? Pot.T : 22, when = st == "plate" ? "plate" : (st == "board" || st == "bowl") ? "pre" : "during" });
            double wpart = g * I.water; bool isFat = I.form == "oil" || I.form == "fat";
            string amtTxt = S.tools.Contains("scale") ? $"{Math.Round(g, 1)}{(I.unit == "ml" ? "ml" : "g")}" : Approx(I, g);
            string extra = null;
            if (st == "pan")
            {
                var P = Pan;
                if (isFat) { P.fats[id] = G(P.fats, id) + g; if (P.T > 150 && id == "butter") extra = "バターが泡立って香ばしい香り"; }
                else if (I.form == "liquid" || I.form == "paste" || I.form == "solid")
                {
                    AddPool(P.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
                    if (P.T > 150 && (id == "soy" || id == "miso")) { P.pool.ext[7] += g * 3; extra = "ジュワッ！焦がし醤油の香り"; }
                }
                else DistributeTo(P.pieces, id, g, P.pool);
            }
            else if (st == "pot")
            {
                var Q = Pot;
                if (isFat && Q.pool.water < 15) { Q.oil += g; Q.oilType = id == "butter" ? "oil" : id; if (id == "butter") { Q.oil -= g; AddPool(Q.pool, new Pool { comp = { ["butter"] = g }, w = g, water = 0, T = 22 }); } }
                else if (I.form == "coat" && Q.pool.water < 15 && Q.pieces.Count > 0) DistributeTo(Q.pieces, id, g, Q.pool);
                else
                {
                    if (id == "water" && Q.oil > 50) { if (!I.free) S.InvAdd(id, g, 2, 100); return "熱い油に水を入れると危ないので、やめておきました"; }
                    AddPool(Q.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
                    if (id == "water") { double m = Q.pool.w; Q.T = (Q.T * (m - g) + 18 * g) / m; }
                }
            }
            else if (st == "plate")
            {
                var L = Plate;
                if (L.pieces.Count == 0 && L.pool.w < 1 && S.InvAmt(id) >= 0) { if (!I.free) S.InvAdd(id, g, 2, 100); return "皿が空です"; }
                if (L.pool.w > 1 && (I.form == "liquid" || I.form == "paste")) AddPool(L.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
                else if (L.pieces.Count > 0) DistributeTo(L.pieces, id, g, L.pool.w > 1 ? L.pool : null);
                else AddPool(L.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
                if (id == "pepper" || id == "chili" || id == "parsley") { var R = new Random(Kitchen.Rng.Next()); for (int i = 0; i < Math.Min(60, g * 25); i++) L.specks.Add(new Speck { x = (R.NextDouble() - .5) * 140, y = (R.NextDouble() - .5) * 140, r = .5 + R.NextDouble() * .6, c = id == "chili" ? "#b8231a" : "#2f2a25" }); }
            }
            else if (st == "bowl") AddPool(Bowl.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
            else
            {
                if (boardTargets.Count == 0) return "まな板に食材がありません";
                if (I.form == "liquid" && id == "water") return "水はボウルか鍋に入れましょう";
                DistributeTo(boardTargets, id, g, null);
            }
            string stn = st == "pan" ? "フライパン" : st == "bowl" ? "ボウル" : st == "pot" ? "鍋" : st == "plate" ? "皿" : "まな板";
            State.S.LogStep($"{I.name} {amtTxt}（{stn}{(st == "pan" || st == "pot" ? " " + Math.Round(st == "pan" ? Pan.T : Pot.T, MidpointRounding.AwayFromZero) + "℃" : "")}）");
            return $"{I.name} {amtTxt} → {stn}" + (extra != null ? "　" + extra : "");
        }

        // ================= ようすの言葉 =================
        public static string BrText(double b) => b < .1 ? "なし" : b < .35 ? "薄い" : b < .7 ? "きつね色" : b < 1 ? "濃い" : b < 1.3 ? "焦げ気味" : "焦げ";
        public static string DoneText(Piece p)
        {
            var S = State.S; var pr = Db.ProfOf(p.ing); int lv = Db.Lvl(S.Skill("heat")); double mc = p.maxCore; bool thermo = S.tools.Contains("thermo");
            if (p.look == "mix" && p.form == "paste") return mc < 45 ? "生" : mc < 72 ? "中が生っぽい" : "中まで火が通った";
            if (pr.meat) { if (mc < 40) return "生"; if (lv < 2 && !thermo) return mc < 60 ? "表面が焼けている" : "火が通っていそう"; return mc < 50 ? "レア" : mc < 58 ? "ミディアムレア" : mc < 65 ? "ミディアム" : mc < 75 ? "ミディアムウェル" : "ウェルダン"; }
            if (pr.egg) return p.form == "egg" ? (mc < 55 ? "生" : mc < 66 ? "半熟" : mc < 75 ? "半熟〜固め" : "固ゆで") : (p.mxB < 74 ? "生" : mc < 66 ? "半熟" : "固まった");
            if (pr.softTime > 0) return p.soft < .12 ? "生" : p.soft < .6 ? "歯ごたえあり" : p.soft < 1.4 ? "柔らかい" : p.soft < 2 ? "とても柔らかい" : "煮崩れ";
            return mc > 60 ? "温かい" : "常温";
        }
        public static string HeatName(int h) => h == 0 ? "消火" : h <= 2 ? "とろ火" : h <= 4 ? "弱火" : h <= 6 ? "中火" : h <= 8 ? "中強火" : "強火";

        // ================= セーブ用 =================
        static string N(double v) => double.IsNaN(v) || double.IsInfinity(v) ? "0" : v.ToString("R", CultureInfo.InvariantCulture);
        static string D(Dictionary<string, double> d) => "{" + string.Join(",", d.Select(kv => "\"" + kv.Key + "\":" + N(kv.Value))) + "}";
        public static string PoolJson(Pool p) => $"{{\"comp\":{D(p.comp)},\"ext\":[{string.Join(",", p.ext.Select(N))}],\"w\":{N(p.w)},\"water\":{N(p.water)},\"T\":{N(p.T)},\"boil\":{N(p.boil)}}}";
        public static Pool PoolFrom(object o)
        {
            var p = new Pool { w = J.D(o, "w"), water = J.D(o, "water"), T = J.D(o, "T", 22), boil = J.D(o, "boil") };
            if (J.O(J.G(o, "comp")) != null) foreach (var kv in J.O(J.G(o, "comp"))) p.comp[kv.Key] = kv.Value is double d ? d : 0;
            var e = J.L(J.G(o, "ext")); for (int i = 0; i < 8 && i < e.Count; i++) p.ext[i] = e[i] is double d2 ? d2 : 0;
            return p;
        }
        public static string PanJson(PanState P) => $"{{\"T\":{N(P.T)},\"maxT\":{N(P.maxT)},\"burnt\":{N(P.burnt)},\"heat\":{P.heat},\"lid\":{(P.lid ? "true" : "false")},\"fats\":{D(P.fats)},\"pool\":{PoolJson(P.pool)},\"pieces\":[{string.Join(",", P.pieces.Select(Kitchen.ToJson))}]}}";
        public static string PotJson(PotState Q) => $"{{\"T\":{N(Q.T)},\"oil\":{N(Q.oil)},\"lastStir\":{N(Q.lastStir)},\"maxT\":{N(Q.maxT)},\"scorch\":{N(Q.scorch)},\"heat\":{Q.heat},\"lid\":{(Q.lid ? "true" : "false")},\"steamer\":{(Q.steamer ? "true" : "false")},\"oilType\":\"{Q.oilType}\",\"boilMode\":\"{Q.boilMode}\",\"pool\":{PoolJson(Q.pool)},\"pieces\":[{string.Join(",", Q.pieces.Select(Kitchen.ToJson))}]}}";
        public static PotState PotFrom(object o)
        {
            var Q = new PotState(); if (J.O(o) == null) return Q;
            Q.T = J.D(o, "T", 22); Q.oil = J.D(o, "oil"); Q.lastStir = J.D(o, "lastStir"); Q.maxT = J.D(o, "maxT", 22); Q.scorch = J.D(o, "scorch"); Q.heat = J.I(o, "heat");
            Q.lid = J.B(o, "lid"); Q.steamer = J.B(o, "steamer"); Q.oilType = J.S(o, "oilType", "oil"); Q.boilMode = J.S(o, "boilMode", "");
            if (J.O(J.G(o, "pool")) != null) Q.pool = PoolFrom(J.G(o, "pool"));
            foreach (var x in J.L(J.G(o, "pieces"))) Q.pieces.Add(Kitchen.FromJson(x));
            return Q;
        }
        public static string PlateJson(PlateState L)
        {
            string Sc(Sauce c) => $"{{\"c\":[{string.Join(",", c.c.Select(N))}],\"w\":{N(c.w)},\"pts\":[{string.Join(",", c.pts.Select(q => "[" + N(q[0]) + "," + N(q[1]) + "]"))}]}}";
            string Sp(Speck k) => $"{{\"x\":{N(k.x)},\"y\":{N(k.y)},\"r\":{N(k.r)},\"c\":\"{k.c}\"}}";
            return $"{{\"type\":\"{L.type}\",\"deco\":{{\"pipe\":{(L.decoPipe ? 1 : 0)},\"top\":{L.decoTop},\"dust\":{(L.decoDust ? 1 : 0)}}},\"awarded\":{(L.awarded ? "true" : "false")},\"done\":{DoneJson(L.done)},\"poolPos\":[{N(L.poolPos[0])},{N(L.poolPos[1])}],\"pool\":{PoolJson(L.pool)},\"sauceP\":{(L.sauceP == null ? "null" : PoolJson(L.sauceP))},\"sauces\":[{string.Join(",", L.sauces.Select(Sc))}],\"specks\":[{string.Join(",", L.specks.Select(Sp))}],\"pieces\":[{string.Join(",", L.pieces.Select(Kitchen.ToJson))}]}}";
        }
        public static PlateState PlateFrom(object o)
        {
            var L = new PlateState(); if (J.O(o) == null) return L;
            L.type = J.S(o, "type", "flat"); L.awarded = J.B(o, "awarded"); L.done = DoneFrom(J.G(o, "done"));
            var dc = J.G(o, "deco"); if (J.O(dc) != null) { L.decoPipe = J.B(dc, "pipe"); L.decoTop = (int)J.D(dc, "top"); L.decoDust = J.B(dc, "dust"); }
            var pp = J.L(J.G(o, "poolPos")); if (pp.Count == 2) L.poolPos = new[] { (double)pp[0], (double)pp[1] };
            if (J.O(J.G(o, "pool")) != null) L.pool = PoolFrom(J.G(o, "pool"));
            if (J.O(J.G(o, "sauceP")) != null) L.sauceP = PoolFrom(J.G(o, "sauceP"));
            foreach (var x in J.L(J.G(o, "sauces"))) { var c = new Sauce { c = J.L(J.G(x, "c")).Select(v => (double)v).ToArray(), w = J.D(x, "w", 5) }; foreach (var q in J.L(J.G(x, "pts"))) { var a = J.L(q); c.pts.Add(new[] { (double)a[0], (double)a[1] }); } L.sauces.Add(c); }
            foreach (var x in J.L(J.G(o, "specks"))) L.specks.Add(new Speck { x = J.D(x, "x"), y = J.D(x, "y"), r = J.D(x, "r"), c = J.S(x, "c", "#2f2a25") });
            foreach (var x in J.L(J.G(o, "pieces"))) L.pieces.Add(Kitchen.FromJson(x));
            return L;
        }
        public static string BowlJson(BowlState B) => $"{{\"proofer\":{(B.proofer ? "true" : "false")},\"pool\":{PoolJson(B.pool)},\"pieces\":[{string.Join(",", B.pieces.Select(Kitchen.ToJson))}]}}";
        public static BowlState BowlFrom(object o)
        {
            var B = new BowlState(); if (J.O(o) == null) return B;
            if (J.O(J.G(o, "pool")) != null) B.pool = PoolFrom(J.G(o, "pool")); B.proofer = J.B(o, "proofer");
            foreach (var x in J.L(J.G(o, "pieces"))) B.pieces.Add(Kitchen.FromJson(x));
            return B;
        }
        public static PanState PanFrom(object o)
        {
            var P = new PanState();
            if (J.O(o) == null) return P;
            P.T = J.D(o, "T", 22); P.maxT = J.D(o, "maxT", 22); P.burnt = J.D(o, "burnt"); P.heat = J.I(o, "heat"); P.lid = J.B(o, "lid");
            if (J.O(J.G(o, "fats")) != null) foreach (var kv in J.O(J.G(o, "fats"))) P.fats[kv.Key] = kv.Value is double d ? d : 0;
            if (J.O(J.G(o, "pool")) != null) P.pool = PoolFrom(J.G(o, "pool"));
            foreach (var x in J.L(J.G(o, "pieces"))) P.pieces.Add(Kitchen.FromJson(x));
            return P;
        }
    }

    // 料理の完成（Complete.cs / complete.js）
    /// <summary>盛り付けで完成させた料理（そのときのピースと汁の量）</summary>
    public class PlateDone { public List<int> ids = new List<int>(); public double pw; public string name, rid, why, near; public bool failed; }   // why：unsafe 生焼け／bad 焦げ・出来が悪い／norecipe どのレシピにも近くない。near：いちばん近いレシピ

    public static partial class Cook
    {
        /// <summary>盛り付けの料理が、完成させたときのままか（ブラウザ版 plateDone）</summary>
        public static bool IsPlateDone(PlateState L)
        {
            var d = L.done; if (d == null) return false;
            if (L.pieces.Count != d.ids.Count || !L.pieces.All(p => d.ids.Contains(p.id))) return false;
            return Math.Abs(L.pool.w - d.pw) < 1.5;
        }
        public static string DoneJson(PlateDone d) => d == null ? "null" : $"{{\"ids\":[{string.Join(",", d.ids)}],\"pw\":{N(d.pw)},\"name\":{Q(d.name)},\"rid\":{(d.rid == null ? "null" : Q(d.rid))},\"failed\":{(d.failed ? "true" : "false")},\"why\":{Q(d.why)},\"near\":{Q(d.near)}}}";
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
        public static PlateDone DoneFrom(object o)
        {
            if (J.O(o) == null) return null;
            var d = new PlateDone { pw = J.D(o, "pw"), name = J.S(o, "name", "料理"), rid = J.S(o, "rid", null), failed = J.B(o, "failed"), why = J.S(o, "why", null), near = J.S(o, "near", null) };
            foreach (var v in J.L(J.G(o, "ids"))) d.ids.Add((int)(double)v);
            return d;
        }
    }

}
