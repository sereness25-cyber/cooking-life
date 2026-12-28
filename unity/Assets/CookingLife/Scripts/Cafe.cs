// カフェ・バー（ブラウザ版 drink.js：コーヒー・紅茶・カクテル・ジュース と evaluateDrink）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    public class Beans { public double g, roast, even, grind, fines; }
    public class CoffeeState { public string stage = "roast"; public double roastG, roast, even = 1, gprog, fines, poured, bed, t, ey, milk, sugar; public int heat = 6, grind = 5, kettle = 92; public bool roasting; public Beans beans, ground; }
    public class TeaState { public string leaf = "tea_black"; public int g = 3, temp = 95, water; public double t, ex, milk, sugar; public bool steeping; }
    public class BarState { public Dictionary<string, double> comp = new Dictionary<string, double>(); public int ice, shake; public double stir, muddle; }
    public class BlendState { public Dictionary<string, double> comp = new Dictionary<string, double>(); public double prog; public int ice; }
    public class CafeState { public string mode = "coffee"; public CoffeeState co = new CoffeeState(); public TeaState te = new TeaState(); public BarState bar = new BarState(); public BlendState bl = new BlendState(); public List<CaseItem> showcase = new List<CaseItem>(); }

    /// <summary>できたドリンク（ブラウザ版 finishCoffee などの d）</summary>
    public class Drink
    {
        public string kind, leaf, method, info, spec; public Dictionary<string, double> comp = new Dictionary<string, double>();
        public double ml, T, tech, aromaQ, body, bal, abv; public double[] c = new double[8];
        public double G(string k) => comp.TryGetValue(k, out var v) ? v : 0;
        public bool Has(string k) => G(k) != 0;
    }

    public static class Cafe
    {
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double Bell(double x, double lo, double hi) => Eval.Bell(x, lo, hi);
        public static readonly (string id, string name)[] Modes = { ("coffee", "コーヒー"), ("tea", "紅茶・日本茶"), ("bar", "カクテル"), ("juice", "ジュース・スムージー") };
        public static readonly (string id, string name, string kind, Func<Drink, bool> chk)[] Drinks =
        {
            ("d_highball", "ハイボール", "cocktail", d => d.Has("whisky") && d.Has("soda") && !d.Has("cream")),
            ("d_irish", "アイリッシュクリーム", "cocktail", d => d.Has("whisky") && d.Has("cream")),
            ("d_lemonsour", "レモンサワー", "cocktail", d => d.Has("vodka") && d.Has("lemon") && d.Has("soda")),
            ("d_gincocktail", "ジンリッキー", "cocktail", d => d.Has("gin") && (d.Has("lime") || d.Has("lemon")) && d.Has("soda") && !d.Has("tonic")),
            ("d_darkrum", "ダークラム・オンザロック", "cocktail", d => d.Has("rum") && d.comp.Keys.Count(k => k != "ice") == 1),
            ("d_cassis", "カシスオレンジ", "cocktail", d => d.Has("cassis") && d.Has("orange")),
            ("d_peachfizz", "ピーチフィズ", "cocktail", d => d.Has("peachliq") && d.Has("soda")),
            ("d_rumcoke", "ラムコーク", "cocktail", d => d.Has("rum") && d.Has("cola")),
            ("d_strawmilk", "ストロベリーミルク", "juice", d => d.G("strawberry") >= 30 && d.Has("milk") && !d.Has("yogurt") && !d.Has("ice")),
            ("d_mango", "マンゴースムージー", "juice", d => d.G("mango") >= 60 && (d.Has("milk") || d.Has("yogurt"))),
            ("d_lemonade", "レモネード", "juice", d => d.Has("lemon") && (d.Has("sugar") || d.Has("honey")) && (d.Has("water") || d.Has("soda"))),
            ("d_soda", "ソーダ", "juice", d => d.Has("soda") && (d.Has("sugar") || d.Has("honey")) && !d.Has("lemon")),
            ("d_matchalatte", "抹茶ラテ", "juice", d => d.Has("matcha") && d.Has("milk")),
            ("d_cocoa", "ココア", "juice", d => d.Has("cocoa") && d.Has("milk")),
            ("d_drip", "ハンドドリップコーヒー", "coffee", d => !d.Has("milk")),
            ("d_latte", "カフェラテ", "coffee", d => d.G("milk") >= 60),
            ("d_blacktea", "ストレートティー", "tea", d => d.leaf == "tea_black" && !d.Has("milk")),
            ("d_milktea", "ミルクティー", "tea", d => d.leaf == "tea_black" && d.G("milk") >= 30),
            ("d_greentea", "緑茶", "tea", d => d.leaf == "tea_green"),
            ("d_gintonic", "ジントニック", "cocktail", d => d.Has("gin") && d.Has("tonic") && d.method != "shake"),
            ("d_mojito", "モヒート", "cocktail", d => d.Has("rum") && d.Has("mint") && (d.Has("lime") || d.Has("lemon")) && d.Has("soda")),
            ("d_daiquiri", "ダイキリ", "cocktail", d => d.Has("rum") && (d.Has("lime") || d.Has("lemon")) && (d.Has("sugar") || d.Has("honey")) && d.method == "shake" && !d.Has("soda")),
            ("d_moscow", "モスコミュール", "cocktail", d => d.Has("vodka") && d.Has("gingerale")),
            ("d_berrysmoothie", "いちごスムージー", "juice", d => d.G("strawberry") >= 40 && (d.Has("milk") || d.Has("yogurt"))),
            ("d_bananajuice", "バナナジュース", "juice", d => d.G("banana") >= 60 && d.Has("milk")),
            ("d_orange", "搾りたてオレンジジュース", "juice", d => d.G("orange") >= 80 && d.comp.Keys.Count(k => k != "ice") <= 2),
        };
        public static string DrinkName(string id) { foreach (var d in Drinks) if (d.id == id) return d.name; return null; }
        public static string SpecOf(string mode) => mode == "bar" ? "cocktail" : mode;
        public static string RoastName(double r) => r < .3 ? "生" : r < .5 ? "浅煎り" : r < .62 ? "中浅煎り" : r < .74 ? "中煎り" : r < .86 ? "深煎り" : r < 1 ? "フレンチ" : "焦げ";

        /// <summary>なぞる操作（ブラウザ版 cafeGesture）。drev＝回した量、rev＝向きが逆になった、sp＝速さ（px/ms）</summary>
        public static string Gesture(CafeState c, double drev, bool rev, double sp)
        {
            if (c.mode == "coffee")
            {
                var co = c.co;
                if (co.stage == "roast" && co.roasting) co.even = Math.Min(1, co.even + drev * .25);
                if (co.stage == "grind" && co.beans != null && co.gprog < 1)
                {
                    co.gprog = Math.Min(1, co.gprog + drev / Math.Max(2, co.beans.g / 2.5)); if (sp > 1.2) co.fines = Math.Min(1, co.fines + drev * .06);
                    if (co.gprog >= 1) { co.ground = new Beans { g = co.beans.g, roast = co.beans.roast, even = co.beans.even, grind = co.grind, fines = co.fines }; return "挽き終わった"; }
                }
            }
            else if (c.mode == "bar") { var b = c.bar; if (rev && sp > .9) b.shake += 1; else if (drev > 0) b.stir += drev * 2; if (b.comp.ContainsKey("mint") && drev > 0) b.muddle = Math.Min(1, b.muddle + drev * .3); }
            else if (c.mode == "juice") c.bl.prog = Math.Min(1.4, c.bl.prog + drev * .15);
            else if (c.mode == "tea" && c.te.steeping) c.te.t += drev * 4;
            return null;
        }

        /// <summary>時間を進める（ブラウザ版 cafeTick）。dg＝ゲームの秒（速さをかけたもの）、dtr＝本当の秒</summary>
        public static string Tick(CafeState c, double dg, double dtr, bool pouring, bool blending)
        {
            string msg = null; var co = c.co;
            if (co.roasting)
            {
                double pre = co.roast; co.roast += dg * co.heat * .00045; co.even = Math.Max(0, co.even - dg * .0016);
                if (pre < .45 && co.roast >= .45) { msg = "パチパチ…1ハゼ（浅煎りの目安）"; Snd.P("pop"); }
                if (pre < .72 && co.roast >= .72) { msg = "ピチピチ…2ハゼ（深煎りの入口）"; Snd.P("pop"); }
                if (pre < 1 && co.roast >= 1) msg = "煙が出てきた！焦げ始めている";
            }
            if (co.stage == "brew" && co.ground != null)
            {
                if (pouring) { double add = dtr * 22; co.poured += add; co.bed += add; }
                double drain = (2 + co.ground.grind * .8 - co.ground.fines * 1.2) * dg; double outv = Math.Min(co.bed, drain); co.bed -= outv;
                if (co.poured > 0) { co.t += dg; double tf = Clamp((co.kettle - 70) / 25.0, .2, 1.2); double k = (.004 + (10 - co.ground.grind) * .0011) * tf * (co.bed > 1 ? 1 : .18) * (1 + co.ground.fines * .5); co.ey += dg * k * (.28 - co.ey); }
            }
            var te = c.te; if (te.steeping && te.water > 0) { te.t += dg; double tau = (te.leaf == "tea_green" ? 60 : 120) * Clamp(95.0 / Math.Max(50, te.temp), .7, 2); te.ex = 1 - Math.Exp(-te.t / tau); }
            if (c.mode == "juice" && blending) c.bl.prog = Math.Min(1.4, c.bl.prog + dtr * .25);
            return msg;
        }

        static bool Take(State S, string id, double n) { if (S.InvAmt(id) < n - 1e-9) return false; S.InvTake(id, n); return true; }
        /// <summary>ボタンの操作（ブラウザ版 cafeAct）。できあがったら Drink を返す</summary>
        public static (Drink d, string msg) Act(State S, CafeState c, string a)
        {
            var co = c.co; var te = c.te; var bar = c.bar; var bl = c.bl;
            void Add(Dictionary<string, double> d, string k, double v) => d[k] = (d.TryGetValue(k, out var o) ? o : 0) + v;
            switch (a)
            {
                case "addbean": if (Take(S, "coffee_green", 20)) { co.roastG += 20; co.roast = Math.Min(co.roast, .05); co.even = 1; } break;
                case "roast":
                    if (co.roasting)
                    {
                        co.roasting = false; co.beans = new Beans { g = co.roastG * (1 - .18 * Math.Min(1, co.roast)), roast = co.roast, even = co.even }; co.roastG = 0; co.roast = 0; co.stage = "grind"; co.gprog = 0; co.fines = 0; co.ground = null;
                        var m = S.AddSpec("coffee", 4); return (null, $"{RoastName(co.beans.roast)}の豆ができた" + (m != null ? "\n" + m : ""));
                    }
                    co.roasting = true; break;
                case "milk": if (Take(S, "milk", 60)) co.milk += 60; break;
                case "sugarC": if (Take(S, "sugar", 5)) co.sugar += 5; break;
                case "brewdone": return (FinishCoffee(c), null);
                case "steep": if (Take(S, te.leaf, te.g)) { te.water = 200; te.t = 0; te.ex = 0; te.steeping = true; te.milk = 0; te.sugar = 0; } break;
                case "milkT": if (Take(S, "milk", 40)) te.milk += 40; break;
                case "sugarT": if (Take(S, "sugar", 5)) te.sugar += 5; break;
                case "lift": return (FinishTea(c), null);
                case "orangeB": if (Take(S, "orange", 1)) Add(bar.comp, "orange", 90); break;
                case "lime": case "lemon": if (Take(S, a, 1)) Add(bar.comp, a, (a == "lime" ? 25 : 35) * (.85 + Rest.Random01() * .3)); break;
                case "sugarB": if (Take(S, "sugar", 4)) Add(bar.comp, "sugar", 4); break;
                case "mint": if (Take(S, "mint", 3)) Add(bar.comp, "mint", 3); break;
                case "ice": bar.ice += 3; break;
                case "reset": c.bar = new BarState(); break;
                case "pour": { var d = FinishCocktail(c); return (d, d == null ? "量が少なすぎます" : null); }
                case "iceJ": bl.ice += 3; break;
                case "resetJ": c.bl = new BlendState(); break;
                case "pourJ": return (FinishJuice(c), null);
            }
            return (null, null);
        }
        /// <summary>カクテルに酒・割り材を入れる（ブラウザ版 data-bar）</summary>
        public static void AddBar(State S, CafeState c, string id, double ml) { var t = S.InvTake(id, Math.Min(ml, S.InvAmt(id))); if (t.got > 0) { c.bar.comp[id] = (c.bar.comp.TryGetValue(id, out var o) ? o : 0) + t.got; Snd.P("pour"); } }
        /// <summary>ジャーに果物を入れる（ブラウザ版 data-fr）</summary>
        public static void AddFruit(State S, CafeState c, string id) { if (!Take(S, id, 1)) return; var I = Db.I(id); c.bl.comp[id] = (c.bl.comp.TryGetValue(id, out var o) ? o : 0) + (I.unitW > 0 ? I.unitW : 100) * (id == "orange" || id == "lemon" ? .55 : .95); }
        /// <summary>ジャーに牛乳などを入れる（ブラウザ版 data-ad）</summary>
        public static void AddLiquid(State S, CafeState c, string id, double ml) { if (id != "water" && !Take(S, id, ml)) return; c.bl.comp[id] = (c.bl.comp.TryGetValue(id, out var o) ? o : 0) + ml; }

        static double[] CompTaste(Dictionary<string, double> comp, double total)
        {
            var v = new double[8];
            foreach (var kv in comp) { var I = Db.I(kv.Key); if (I == null) continue; for (int d = 0; d < 8; d++) v[d] += kv.Value * I.taste[d]; }
            return v.Select(x => x / Math.Max(1, total)).ToArray();
        }
        public static Drink FinishCoffee(CafeState c)
        {
            var co = c.co; var gr = co.ground; if (gr == null) return null;
            double ml = co.poured - gr.g * 2, tds = gr.g * co.ey / Math.Max(30, ml), ey = co.ey, milk = co.milk, sugar = co.sugar, r = gr.roast;
            var cv = new double[8];
            cv[2] = Clamp((.7 - r) * 1.6, 0, 1) * (ey < .18 ? 1.6 : 1) * (tds / .013);
            cv[3] = (r * .9 + (ey > .22 ? (ey - .22) * 25 : 0) + (r > 1 ? (r - 1) * 6 : 0)) * (tds / .013);
            cv[6] = Clamp(tds / .013, 0, 2) * .9 + milk / 100;
            cv[7] = (Bell(r, .5, .82) * 1.2 + .2) * gr.even * (1 - gr.fines * .3);
            cv[0] = sugar * 25 / (ml + milk) + milk * .4 / (ml + milk) + (r > .45 && r < .7 ? .15 : 0);
            var d = new Drink { kind = "coffee", ml = ml + milk, T = co.kettle - 10 - milk * .25, c = cv, method = "drip", spec = "coffee",
                tech = Bell(ey, .18, .22) * .5 + Bell(tds, .0115, .0145) * .3 + gr.even * .1 + (1 - gr.fines) * .1,
                info = $"抽出率 {(ey * 100).ToString("F1", CultureInfo.InvariantCulture)}%・濃度 TDS {(tds * 100).ToString("F2", CultureInfo.InvariantCulture)}%・{RoastName(r)}",
                aromaQ = cv[7] * Clamp(tds / .012, 0, 1), body = Bell(tds, .011, .015), bal = (1 - Math.Min(1, Math.Abs(cv[2] - cv[3] * .5) * .6)) * Bell(ey, .17, .23) };
            d.comp["coffee_green"] = gr.g; d.comp["water"] = ml; if (milk != 0) d.comp["milk"] = milk; if (sugar != 0) d.comp["sugar"] = sugar;
            c.co = new CoffeeState();
            return d;
        }
        public static Drink FinishTea(CafeState c)
        {
            var te = c.te; te.steeping = false;
            bool green = te.leaf == "tea_green"; double i0 = green ? 60 : 150, i1 = green ? 120 : 240, t0 = green ? 70 : 94, t1 = green ? 80 : 100;
            double strength = te.g / 200.0 / (green ? .017 : .014) * te.ex;
            double over = Math.Max(0, te.t / i1 - 1) + (green && te.temp > 85 ? (te.temp - 85) / 10.0 : 0);
            var cv = new double[8];
            cv[3] = strength * .3 + over * .9; cv[7] = strength * (green ? .9 : 1.1) * Bell(te.temp, t0 - 8, t1 + 3); cv[4] = green ? strength * .6 * (te.temp < 85 ? 1 : .6) : .1;
            double milk = te.milk, sugar = te.sugar; cv[6] = milk / 120 + strength * .2; cv[0] = sugar * 25 / (200 + milk) + milk * .4 / (200 + milk);
            var d = new Drink { kind = "tea", leaf = te.leaf, ml = 190 + milk, T = te.temp - 8 - milk * .3, c = cv, method = "steep", spec = "tea",
                tech = Bell(te.t, i0, i1) * .45 + Bell(te.temp, t0, t1) * .35 + Bell(te.g, green ? 3 : 2.5, green ? 4.5 : 3.5) * .2,
                info = $"蒸らし{Math.Round(te.t, MidpointRounding.AwayFromZero)}秒・{te.temp}℃・茶葉{te.g}g", aromaQ = cv[7], body = Bell(strength, .8, 1.25), bal = 1 - Clamp(over, 0, 1) };
            d.comp[te.leaf] = te.g; d.comp["water"] = 200; if (milk != 0) d.comp["milk"] = milk; if (sugar != 0) d.comp["sugar"] = sugar;
            c.te = new TeaState();
            return d;
        }
        public static Drink FinishCocktail(CafeState c)
        {
            var b = c.bar; double bs = b.comp.Values.Sum(); if (bs < 20) return null;
            string method = b.shake >= 8 ? "shake" : b.stir >= 3 ? "stir" : "build";
            double dil = b.ice > 0 ? (method == "shake" ? .28 : method == "stir" ? .18 : .1) * Math.Min(1, b.ice / 4.0) : 0;
            double T = b.ice > 0 ? (method == "shake" ? -2 : method == "stir" ? 1 : 4) + (b.ice < 3 ? 8 : 0) : 20;
            double ml = bs * (1 + dil), alc = b.comp.Sum(kv => kv.Value * (Db.I(kv.Key)?.abv ?? 0)), abv = alc / ml;
            var cv = CompTaste(b.comp, ml); if (b.comp.ContainsKey("mint")) cv[7] += b.muddle * .6;
            cv[5] += abv * 3;
            double fizz = G(b.comp, "tonic") + G(b.comp, "soda") + G(b.comp, "gingerale"); double flat = fizz != 0 && method == "shake" ? .5 : 0;
            var d = new Drink { kind = "cocktail", ml = ml, T = T, c = cv, method = method, abv = abv, spec = "cocktail",
                tech = Bell(abv, fizz != 0 ? .06 : .14, fizz != 0 ? .13 : .26) * .35 + Bell(T, -4, 6) * .25 + Bell(dil, .08, .3) * .2 + (1 - flat) * .2,
                info = $"{(method == "shake" ? "シェイク" : method == "stir" ? "ステア" : "ビルド")}・アルコール度数 {(abv * 100).ToString("F1", CultureInfo.InvariantCulture)}%・{Math.Round(T, MidpointRounding.AwayFromZero)}℃{(flat != 0 ? "・炭酸が抜けた" : "")}",
                aromaQ = cv[7], body = 1 - Math.Abs(cv[0] - cv[2] * .9) / 3, bal = Bell(cv[0] / Math.Max(.05, cv[2]), .5, 1.6) };
            foreach (var kv in b.comp) d.comp[kv.Key] = kv.Value; if (b.ice > 0) d.comp["ice"] = b.ice * 25;
            c.bar = new BarState();
            return d;
        }
        public static Drink FinishJuice(CafeState c)
        {
            var bl = c.bl; double bs = bl.comp.Values.Sum(); if (bl.comp.Count == 0) return null;
            double ml = bs + bl.ice * 20 * Math.Min(1, bl.prog); var cv = CompTaste(bl.comp, ml);
            double T = bl.ice > 0 ? 4 : 10, smooth = Math.Min(1, bl.prog);
            var d = new Drink { kind = "juice", ml = ml, T = T, c = cv, method = "blend", spec = "juice",
                tech = smooth * .5 + Bell(cv[0], 1.2, 3.2) * .25 + (bl.ice > 0 ? .25 : .1), info = $"なめらかさ {Math.Round(smooth * 100, MidpointRounding.AwayFromZero)}%・{Math.Round(ml, MidpointRounding.AwayFromZero)}ml",
                aromaQ = cv[7] / 2, body = smooth, bal = Bell(cv[0] / Math.Max(.1, cv[2]), 1.2, 6) };
            foreach (var kv in bl.comp) d.comp[kv.Key] = kv.Value; if (bl.ice > 0) d.comp["ice"] = bl.ice * 20;
            c.bl = new BlendState();
            return d;
        }
        static double G(Dictionary<string, double> d, string k) => d.TryGetValue(k, out var v) ? v : 0;
        static double UnitCost(string id) { var I = Db.I(id); if (I == null || I.buyQty <= 0) return 0; double per = I.price / (double)I.buyQty; return I.ByWeight ? per : per / (I.unitW > 0 ? I.unitW : 1); }

        /// <summary>ドリンクの評価（ブラウザ版 evaluateDrink）</summary>
        public static DishEval Evaluate(State S, Drink d)
        {
            var c = d.c;
            double taste = 30 * (.4 * d.bal + .35 * Clamp(d.body, 0, 1) + .25 * Clamp(1 - Math.Max(0, c[3] - (d.kind == "coffee" ? 1.4 : .5)) * .8, 0, 1));
            if (d.kind == "coffee" && c[2] > 1.2) taste -= 6;
            bool hot = d.kind == "coffee" || d.kind == "tea";
            double texture = 20 * (hot ? Bell(d.T, 60, 85) : Bell(d.T, -4, 8)) * (d.kind == "juice" ? .5 + .5 * Clamp(d.body, 0, 1) : 1);
            double aroma = 15 * Clamp(d.aromaQ / (d.kind == "cocktail" ? .9 : 1), 0, 1);
            double tech = 15 * Clamp(d.tech, 0, 1) + S.SpecLv(d.spec) * .2;
            (string id, string name, string kind, Func<Drink, bool> chk)? match = null;
            foreach (var r in Drinks) if (r.kind == d.kind && r.chk(d)) { match = r; break; }
            double look = 15 * (.6 + .2 * (d.Has("mint") || d.Has("lime") || d.Has("lemon") ? 1 : 0) + .2 * (d.kind == "juice" ? Clamp(d.body, 0, 1) : 1));
            string cls = match != null ? "定番ドリンク" : "オリジナルドリンク";
            double creat = match != null ? 1.5 : 3.5 + Math.Min(1.5, d.comp.Count * .25);
            double total = taste + texture + aroma + look + tech + creat;
            string name = match != null ? match.Value.name : d.kind == "coffee" ? "オリジナルコーヒー" : d.kind == "tea" ? "オリジナルティー" : d.kind == "cocktail" ? "オリジナルカクテル" : "オリジナルジュース";
            double cost = d.comp.Sum(kv => kv.Value * UnitCost(kv.Key));
            var f = new Features(); foreach (var kv in d.comp) f.ingG[kv.Key] = kv.Value;
            var ev = new DishEval { drink = true, kind = d.kind, total = (int)Math.Round(Clamp(total, 0, 100), MidpointRounding.AwayFromZero), taste = taste, texture = texture, aroma = aroma, look = look, tech = Math.Min(15, tech), creat = creat,
                cls = cls, match = match?.id, matchScore = 1, name = name, c = c, W = d.ml, temp = d.T, f = f, cost = cost, avgQ = 3, info = d.info };
            ev.notes.Add(d.info);
            Eval.SevereAdj(ev, 3, 100, new List<string>()); ev.total = (int)Math.Round(Clamp(ev.taste + ev.texture + ev.aroma + ev.look + ev.tech + ev.creat, 0, 100), MidpointRounding.AwayFromZero);   // シビアな点（drink.js）
            if (S != null && S.layoutOwned.Contains("icemaker") && (d.kind == "cocktail" || d.kind == "juice"))   // 製氷機（facil.js）
            { double l0 = ev.look, t0 = ev.texture; ev.look = Math.Min(15, l0 + 2); ev.texture = Math.Min(20, t0 + 1); ev.total = Math.Min(100, (int)Math.Round(ev.total + (ev.look - l0) + (ev.texture - t0), MidpointRounding.AwayFromZero)); ev.notes.Add("製氷機の透明な氷"); }
            return ev;
        }

        // 保存（作りかけ）
        static string N(double v) => v.ToString("R", CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
        static string D(Dictionary<string, double> d) => "{" + string.Join(",", d.Select(kv => $"{Q(kv.Key)}:{N(kv.Value)}")) + "}";
        static string Bn(Beans b) => b == null ? "null" : $"{{\"g\":{N(b.g)},\"roast\":{N(b.roast)},\"even\":{N(b.even)},\"grind\":{N(b.grind)},\"fines\":{N(b.fines)}}}";
        static Beans BnFrom(object o) => J.O(o) == null ? null : new Beans { g = J.D(o, "g"), roast = J.D(o, "roast"), even = J.D(o, "even", 1), grind = J.D(o, "grind", 5), fines = J.D(o, "fines") };
        static Dictionary<string, double> DFrom(object o) { var r = new Dictionary<string, double>(); var m = J.O(o); if (m != null) foreach (var kv in m) r[kv.Key] = J.D(m, kv.Key); return r; }
        public static string ToJson(CafeState c)
        {
            var co = c.co; var te = c.te;
            return $"{{\"mode\":{Q(c.mode)},\"co\":{{\"stage\":{Q(co.stage)},\"roastG\":{N(co.roastG)},\"roast\":{N(co.roast)},\"even\":{N(co.even)},\"gprog\":{N(co.gprog)},\"fines\":{N(co.fines)},\"poured\":{N(co.poured)},\"bed\":{N(co.bed)},\"t\":{N(co.t)},\"ey\":{N(co.ey)},\"milk\":{N(co.milk)},\"sugar\":{N(co.sugar)},\"heat\":{co.heat},\"grind\":{co.grind},\"kettle\":{co.kettle},\"beans\":{Bn(co.beans)},\"ground\":{Bn(co.ground)}}}," +
                $"\"te\":{{\"leaf\":{Q(te.leaf)},\"g\":{te.g},\"temp\":{te.temp},\"water\":{te.water},\"t\":{N(te.t)},\"ex\":{N(te.ex)},\"milk\":{N(te.milk)},\"sugar\":{N(te.sugar)},\"steeping\":{(te.steeping ? "true" : "false")}}}," +
                $"\"bar\":{{\"comp\":{D(c.bar.comp)},\"ice\":{c.bar.ice},\"shake\":{c.bar.shake},\"stir\":{N(c.bar.stir)},\"muddle\":{N(c.bar.muddle)}}},\"bl\":{{\"comp\":{D(c.bl.comp)},\"prog\":{N(c.bl.prog)},\"ice\":{c.bl.ice}}},\"case\":{Ser.To(c.showcase ?? new List<CaseItem>())}}}";
        }
        public static CafeState FromJson(object o)
        {
            var c = new CafeState(); if (J.O(o) == null) return c;
            c.mode = J.S(o, "mode", "coffee");
            var a = J.G(o, "co"); if (J.O(a) != null) c.co = new CoffeeState { stage = J.S(a, "stage", "roast"), roastG = J.D(a, "roastG"), roast = J.D(a, "roast"), even = J.D(a, "even", 1), gprog = J.D(a, "gprog"), fines = J.D(a, "fines"), poured = J.D(a, "poured"), bed = J.D(a, "bed"), t = J.D(a, "t"), ey = J.D(a, "ey"), milk = J.D(a, "milk"), sugar = J.D(a, "sugar"), heat = J.I(a, "heat", 6), grind = J.I(a, "grind", 5), kettle = J.I(a, "kettle", 92), beans = BnFrom(J.G(a, "beans")), ground = BnFrom(J.G(a, "ground")) };
            var t = J.G(o, "te"); if (J.O(t) != null) c.te = new TeaState { leaf = J.S(t, "leaf", "tea_black"), g = J.I(t, "g", 3), temp = J.I(t, "temp", 95), water = J.I(t, "water"), t = J.D(t, "t"), ex = J.D(t, "ex"), milk = J.D(t, "milk"), sugar = J.D(t, "sugar"), steeping = J.B(t, "steeping") };
            var b = J.G(o, "bar"); if (J.O(b) != null) c.bar = new BarState { comp = DFrom(J.G(b, "comp")), ice = J.I(b, "ice"), shake = J.I(b, "shake"), stir = J.D(b, "stir"), muddle = J.D(b, "muddle") };
            var l = J.G(o, "bl"); if (J.O(l) != null) c.bl = new BlendState { comp = DFrom(J.G(l, "comp")), prog = J.D(l, "prog"), ice = J.I(l, "ice") };
            if (J.G(o, "case") != null) c.showcase = Ser.From<List<CaseItem>>(J.G(o, "case")) ?? new List<CaseItem>();   // ショーケース（sweets2.js）
            return c;
        }
    }
}
