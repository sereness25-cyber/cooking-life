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
    }

    /// <summary>鍋。boilMode = water（ゆでる・煮る）／oil（揚げる）／dry（から焼き・炒る）</summary>
    public class PotState
    {
        public List<Piece> pieces = new List<Piece>();
        public double T = 22, oil, lastStir, maxT = 22, scorch; public int heat; public bool lid, steamer;
        public string oilType = "oil", boilMode = "";
        public Pool pool = new Pool();
    }

    public static class Cook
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
        static bool IsDough(Piece p) => (G(p.comp, "bflour") + G(p.comp, "flour")) > p.w * .22 && G(p.comp, "mince") <= 0;

        // ================= 1つのピースを温める =================
        public static void HeatPiece(Piece p, double Tb, double Tt, string mode, double dt)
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
            P.T += (target - P.T) * Math.Min(1, tool.resp * dt);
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
        public static string PotStep(double dt)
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
                    if (p.ing == "potato" && p.soft > 1.9 && !p.hist.ContainsKey("crumble")) { p.hist["crumble"] = 1; msg = "じゃがいもが煮崩れてきた"; }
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
        public static string RiceStep(double dt)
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
                        p.riceQ = Bell(ratio, 1.05, 1.45) * (p.rinsed >= 2.5 ? 1 : .82) * (p.brB > 1.1 ? .6 : 1);
                        p.ing = "rice"; p.comp = new Dictionary<string, double> { ["rice"] = p.w }; p.form = "grain"; p.moist = 1; p.cooked = true; p.maxCore = Math.Max(p.maxCore, 95);
                        msg = $"ご飯が炊けた（水加減 {ratio.ToString("0.00", CultureInfo.InvariantCulture)}倍・{(p.riceQ > .85 ? "ふっくら" : ratio < 1.05 ? "芯が残り気味" : ratio > 1.45 ? "やわらかすぎ" : "まずまず")}）";
                    }
                }
                else if (p.ing == "rice" && p.cooked && Q.heat == 0 && Q.lid && p.core > 45)
                {
                    p.murashi += dt;
                    if (p.murashi > 420 && !p.murashiDone) { p.murashiDone = true; p.riceQ = Math.Min(1.1, (p.riceQ ?? .8) + .1); msg = "蒸らし完了。ご飯がつやつやに"; }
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
        }

        /// <summary>鍋に入れる（ブラウザ版 addPieceTo('pot')）</summary>
        public static void AddToPot(Piece p)
        {
            var Q = Pot;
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

        public static void Simulate(double dt)
        {
            var S = State.S; S.kt += dt;
            PanStep(dt); Note(PotStep(dt)); Note(RiceStep(dt), 1); IdleStep(dt);
            if ((int)Math.Floor(S.minF) != S.min) S.minF = S.min;   // ほかの所で時刻が変わったとき
            S.minF += dt / 60; S.min = (int)Math.Floor(S.minF);
            if (Pan.shake > 0) Pan.shake = Math.Max(0, Pan.shake - dt * 2);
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
            var P = Pan; var tool = Db.PanOf(State.S.panTool);
            P.T -= p.w * Math.Max(0, P.T - p.core) / (tool.cap * 1000) * 1.2;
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
            if (p.form == "liquid" && !p.cracked && p.look != "mix") { p.fw = Math.Min(180, p.fw); p.fh = Math.Min(170, p.fh); }
            Place(Bowl.pieces, p, 98);
            Bowl.pieces.Add(p);
        }

        public static string MixtureForm(Dictionary<string, double> comp, double w)
        {
            bool meat = comp.Keys.Any(k => Db.I(k)?.prof == "mince");
            double flour = G(comp, "flour") + G(comp, "katakuri") + G(comp, "bflour");
            double liq = G(comp, "milk") + G(comp, "water") + G(comp, "egg") + G(comp, "cream") + G(comp, "coconut");
            if (meat || (flour / w > .25 && liq / w < .42)) return "paste";
            return "liquid";
        }

        public static string MixtureName(Piece m)
        {
            var c = m.comp; double W = m.w;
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
        public static string BowlMix(double drev, double speed, bool kn)
        {
            var B = Bowl; string msg = null;
            var kome = B.pieces.Where(p => p.ing == "kome").ToList();
            if (kome.Count > 0 && B.pool.w > 1 && B.pool.comp.Keys.All(k => k == "water")) { foreach (var p in kome) p.rinsed += drev * 1.2; return null; }
            Piece mix = B.pieces.FirstOrDefault(p => p.look == "mix" && !p.shaped);
            bool Mergeable(Piece p) => p != mix && !p.shaped && p.form != "egg" && !IsChoco(p) && (p.form == "liquid" || p.form == "paste" || (p.pile && p.dims.Max() < 8));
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
                    m.form = MixtureForm(m.comp, m.w); m.uni = prevU / m.w; m.elastic = mix != null ? mix.elastic * (mix.w / m.w) : 0; m.air = mix != null ? mix.air : 0;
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
                if (mix.form == "paste" && kn) { mix.elastic += .06; mix.core += .15; if (mix.elastic > 2.2) msg = "こねすぎて肉が温まってきた"; }
                if (G(mix.comp, "flour") + G(mix.comp, "bflour") > 0 && mix.air > 0 && G(mix.comp, "yeast") <= 0) mix.air = Math.Max(0, mix.air - drev * (speed > .35 ? .12 : .045));
                if (mix.form == "liquid" && G(mix.comp, "cream") > mix.w * .5 && speed > .35) mix.air = Clamp(mix.air + drev * .06, 0, 1);
                mix.name = MixtureName(mix);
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
            if (p.stick > .5) { p.Scale(.95); p.var += .1; msg = "くっついて表面が剥がれた（油が足りない）"; }
            (p.brB, p.brT) = (p.brT, p.brB); (p.dryB, p.dryT) = (p.dryT, p.dryB); (p.mxB, p.mxT) = (p.mxT, p.mxB); p.stick = 0;
            p.flips++;
            return msg;
        }

        public static void Toss()
        {
            var P = Pan; P.shake = 1; P.T -= 6;
            foreach (var p in P.pieces)
            {
                if (Rand() < .55) Flip(p);
                p.x += (Rand() - .5) * 30; p.y += (Rand() - .5) * 30;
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
                    p.hist["crumble"] = G(p.hist, "crumble") + drev;
                    if (p.hist["crumble"] > .6) { p.pile = true; p.n = (int)Math.Round(p.w / .4); p.dims = new double[] { 7, 6, 6 }; p.form = "solid"; msg = "ひき肉がそぼろ状にほぐれた"; }
                }
                if (p.pile) { double a = (p.brB + p.brT) / 2; p.brB += (a - p.brB) * .3; p.brT += (a - p.brT) * .3; }
                else if (Rand() < drev * 1.6) Flip(p);
                p.x += (Rand() - .5) * 6; p.y += (Rand() - .5) * 6;
            }
            return msg;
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
                    if (id == "water" && Q.oil > 50) { if (!I.free) S.InvAdd(id, g, 2, 100); return "高温の油に水は危険！入れるのをやめた"; }
                    AddPool(Q.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
                    if (id == "water") { double m = Q.pool.w; Q.T = (Q.T * (m - g) + 18 * g) / m; }
                }
            }
            else if (st == "bowl") AddPool(Bowl.pool, new Pool { comp = { [id] = g }, w = g, water = wpart, T = 22 });
            else
            {
                if (boardTargets.Count == 0) return "まな板に食材がありません";
                if (I.form == "liquid" && id == "water") return "水はボウルか鍋へ";
                DistributeTo(boardTargets, id, g, null);
            }
            return $"{I.name} {amtTxt} → {(st == "pan" ? "フライパン" : st == "bowl" ? "ボウル" : st == "pot" ? "鍋" : "まな板")}" + (extra != null ? "　" + extra : "");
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
        public static string BowlJson(BowlState B) => $"{{\"pool\":{PoolJson(B.pool)},\"pieces\":[{string.Join(",", B.pieces.Select(Kitchen.ToJson))}]}}";
        public static BowlState BowlFrom(object o)
        {
            var B = new BowlState(); if (J.O(o) == null) return B;
            if (J.O(J.G(o, "pool")) != null) B.pool = PoolFrom(J.G(o, "pool"));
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
}
