// レストラン営業（ブラウザ版 screens.js の restTick / spawnCustomer / serveTo と data.js の CHARS・REQS）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    public class RestMenu { public int rid, price; public string name, match; public double cost; public List<string> sig = new List<string>(); }
    public class Order { public string type, text, id, match, name; public int q, price, rid; public List<string> sig = new List<string>(); }
    public class Customer { public string name, cid; public bool vip; public Dictionary<string, double> pref = new Dictionary<string, double>(); public double arrive, patience; public Order order; public string staffCooking; public int seat = -1; }
    public class Regular { public double aff; public int visits; public bool referred; public List<(int day, string dish, int sat)> hist = new List<(int, string, int)>(); }
    public class Char { public string id, name, role, hint; public int age; public int[] days; public bool vip; public Dictionary<string, double> pref; }

    /// <summary>お店の状態（ブラウザ版 S.rest。評判は State.rep、開業したかは State.restOwned）</summary>
    public class RestState
    {
        public int seats = 4, daySales, dayCount, total; public bool open; public double nextSpawn;
        public List<Customer> cust = new List<Customer>();
        public Dictionary<string, Regular> regulars = new Dictionary<string, Regular>();
        public List<RestMenu> menu = new List<RestMenu>();
    }

    /// <summary>お客さんに出した結果</summary>
    public class ServeResult { public string name, words, why; public double fit, pf, tf, sat, temp; public int total, pay, price; public string referral; }

    /// <summary>今日の記録（rest3.js の d3）と、出したあと・帰ったあとの演出</summary>
    public class RestDay { public int day = -1; public double rep0, sat, cost; public int n, left; public Dictionary<string, int> dish = new Dictionary<string, int>(); }
    public class RestFx { public int seat; public string name, face, txt; public double t; public bool bad; }

    public static class Rest
    {
        public static RestDay D3 = new RestDay(); public static readonly List<RestFx> Fx = new List<RestFx>();
        public static RestDay Day(State S) { if (D3.day != S.day) D3 = new RestDay { day = S.day, rep0 = S.rep }; return D3; }
        public static int Seat(RestState R, Customer c)
        {
            if (c.seat >= 0 && c.seat < R.seats) return c.seat;
            var used = new HashSet<int>(R.cust.Where(x => x != c && x.seat >= 0).Select(x => x.seat).Concat(Fx.Select(f => f.seat)));
            for (int i = 0; i < Math.Min(12, R.seats); i++) if (!used.Contains(i)) return c.seat = i;
            return c.seat = 0;
        }
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double G(Dictionary<string, double> d, string k) => d != null && d.TryGetValue(k, out var v) ? v : 0;
        static readonly Random rng = new Random();
        public static Func<double> Random01 = () => rng.NextDouble();   // テストで差しかえられるように
        static Dictionary<string, double> P(params (string, double)[] a) => a.ToDictionary(x => x.Item1, x => x.Item2);

        public static readonly Char[] Chars =
        {
            new Char { id = "tanaka", name = "田中さん", role = "近所の主婦", age = 46, pref = P(("salty", -.3), ("spicy", -.5), ("sweet", .2)), hint = "優しい味付けの和食が好き", days = new[] { 1, 2, 3 } },
            new Char { id = "yamamoto", name = "山本さん", role = "会社員", age = 34, pref = P(("rich", .5), ("portion", 380)), hint = "がっつり肉料理を大盛りで", days = new[] { 0, 1, 2, 3, 4 } },
            new Char { id = "kenta", name = "ケンタ", role = "大学生", age = 20, pref = P(("spicy", .8), ("portion", 350)), hint = "辛いものに目がない", days = new[] { 4, 5, 6 } },
            new Char { id = "hana", name = "ハナばあちゃん", role = "常連候補", age = 81, pref = P(("spicy", -1), ("soft", 1), ("salty", -.4)), hint = "辛いものが苦手で、やわらかい料理が好き", days = new[] { 0, 2, 4, 6 } },
            new Char { id = "kurokawa", name = "黒川", role = "グルメ評論家", age = 52, pref = P(("strict", 1)), hint = "料理の出来にきびしい人。お店の評判を大きく左右します", days = new[] { 5, 6 }, vip = true },
            new Char { id = "mio", name = "ミオ", role = "カフェ店員", age = 27, pref = P(("veg", 1), ("rich", -.3)), hint = "野菜たっぷりのさっぱり系", days = new[] { 1, 3, 5 } },
        };
        static readonly string[] Surn = { "佐藤", "鈴木", "高橋", "田村", "伊藤", "渡辺", "中村", "小林", "加藤", "吉田", "山田", "松本", "井上", "木村", "林", "清水" };
        static readonly string[] Fish = { "aji", "saba", "tai", "ayu", "salmon", "shrimp", "asari" };
        public static readonly (string t, Func<DishEval, bool> f)[] Reqs =
        {
            ("温かいスープが飲みたい", d => d.soup && d.temp >= 58),
            ("辛くない料理で", d => d.c[5] < .12),
            ("がっつり肉料理", d => d.meatG >= 110),
            ("野菜たっぷりで", d => d.vegG >= 120),
            ("卵を使った料理", d => d.f.G("egg") >= 30),
            ("さっぱりした味", d => d.c[6] < 1.1 && d.c[1] < 1.15),
            ("ご飯もの", d => d.f.G("rice") >= 100),
            ("麺料理", d => d.f.G("pasta") >= 50),
            ("ピリ辛で", d => d.c[5] >= .18),
            ("甘いデザートが食べたい", d => d.c[0] >= 1.3),
            ("焼きたてのパン", d => d.f.G("bflour") >= 40 && d.temp > 35),
            ("魚料理", d => Fish.Any(k => d.f.G(k) >= 30)),
        };
        /// <summary>ドリンクの注文（ブラウザ版 DRINK_REQS）。ブラウザ版は温度を d.T で見ていて、料理の評価には T がないので「温かい」「冷たい」が通らない。Unity 版は temp で見る</summary>
        public static readonly (string t, Func<DishEval, bool> f)[] DrinkReqs =
        {
            ("温かいコーヒー", d => d.kind == "coffee" && d.temp >= 55),
            ("紅茶かお茶を一杯", d => d.kind == "tea"),
            ("カクテルを一杯", d => d.kind == "cocktail"),
            ("冷たいフルーツドリンク", d => d.kind == "juice" && d.temp <= 12),
            ("さっぱりした冷たい飲み物", d => d.temp <= 12 && d.c[2] > .2),
        };
        public static int Weekday(State S) => (S.day - 1) % 7;
        static bool IsSeason(string id) => Db.I(id)?.kind == "season";

        /// <summary>待ちきれずに帰る客と、新しい客（ブラウザ版 restTick）。お知らせの文を返す</summary>
        public static List<string> Tick(State S, double now)
        {
            var msgs = new List<string>(); var R = S.rest; if (!R.open) return msgs;
            foreach (var c in R.cust.ToList()) if (now - c.arrive > c.patience * 1000) { Day(S).left++; Fx.Add(new RestFx { seat = Seat(R, c), name = c.name, face = "×", txt = "帰った…", t = now, bad = true }); R.cust.Remove(c); S.rep = Clamp(S.rep - .08, 0, 5); msgs.Add($"{c.name}は待ちきれずに帰ってしまった…"); }
            if (now >= R.nextSpawn && R.cust.Count < R.seats)
            {
                msgs.Add(Spawn(S, now));
                int wk = Weekday(S); double mul = (wk >= 5 ? 1.3 : 1) * (S.Weather == "雨" ? .7 : 1) * (.6 + S.rep * .2);
                R.nextSpawn = now + (38000 + Random01() * 40000) / mul / SeasonEvent.CustMul(S);   // 季節のイベントで客が増える
            }
            return msgs;
        }

        static Dictionary<string, double> RandPref()
        {
            var p = new Dictionary<string, double>(); double r = Random01();
            if (r < .25) p["spicy"] = .7; else if (r < .45) p["spicy"] = -.7;
            if (Random01() < .3) p["salty"] = -.3; if (Random01() < .3) p["rich"] = .4; if (Random01() < .2) p["sweet"] = .4;
            return p;
        }

        /// <summary>お客さんが来る（ブラウザ版 spawnCustomer）</summary>
        public static string Spawn(State S, double now)
        {
            var R = S.rest; int wk = Weekday(S);
            Char ch = null;
            var cands = Chars.Where(c => c.days.Contains(wk) && !R.cust.Any(x => x.cid == c.id) && (!c.vip || S.rep >= 2.5)).ToList();
            if (cands.Count > 0 && Random01() < .4) ch = cands[(int)(Random01() * cands.Count)];
            string name = ch != null ? ch.name : Surn[(int)(Random01() * Surn.Length)] + "さん";
            Order order; double r = Random01();
            var ids = S.inv.Where(l => l.dish == null && !IsSeason(l.id) && Db.I(l.id) != null).Select(l => l.id).Distinct().ToList();
            if (r > .82 && !(ch != null && ch.vip)) { int q = (int)(Random01() * DrinkReqs.Length); order = new Order { type = "drink", text = "「" + DrinkReqs[q].t + "」", q = q, price = 600 }; }
            else if (R.menu.Count > 0 && r < .6) { var m = R.menu[(int)(Random01() * R.menu.Count)]; order = new Order { type = "menu", text = m.name, price = m.price, rid = m.rid, match = m.match, sig = m.sig, name = m.name }; }
            else if (r < .85 || ids.Count == 0) { int q = (int)(Random01() * Reqs.Length); order = new Order { type = "req", text = "「" + Reqs[q].t + "」", q = q, price = ch != null && ch.vip ? 2400 : 1100 }; }
            else { string id = ids[(int)(Random01() * ids.Count)]; order = new Order { type = "ing", text = $"{Db.I(id).name}を使った料理", id = id, price = 1000 }; }
            R.cust.Add(new Customer { name = name, cid = ch?.id, vip = ch != null && ch.vip, pref = ch != null ? ch.pref : RandPref(), arrive = now, patience = ch != null && ch.id == "hana" ? 360 : ch != null && ch.vip ? 220 : 260, order = order });
            Snd.P("ding"); return $"いらっしゃいませ！ {name}：{order.text}";
        }

        /// <summary>料理を出す（ブラウザ版 serveTo）</summary>
        public static ServeResult Serve(State S, Customer c, DishEval ev, double now)
        {
            Undo.Clear();
            Quest.Ev(S, "serve"); Goal.Served(S);   // 今日の依頼・次の目標
            var R = S.rest; var o = c.order; double fit;
            if (o.type == "menu")
            {
                var r = S.recipes.FirstOrDefault(x => x.uid == o.rid);
                var sig = ev.f.ingG.Keys.Where(k => !IsSeason(k) && k != "water").OrderBy(k => k, StringComparer.Ordinal).ToList();
                double jac = 0;
                if (r != null) { var rs = r.Sig; var uni = new HashSet<string>(sig); uni.UnionWith(rs); jac = uni.Count == 0 ? 0 : sig.Count(x => rs.Contains(x)) / (double)uni.Count; }
                fit = (o.match != null && ev.match == o.match && ev.cls != "創作料理") || ev.name == o.name || jac >= .6 ? 1 : jac >= .35 ? .5 : .15;
            }
            else if (o.type == "req") fit = Reqs[o.q].f(ev) ? 1 : .15;
            else if (o.type == "drink") fit = ev.drink && DrinkReqs[o.q].f(ev) ? 1 : ev.drink ? .35 : .05;
            else fit = ev.f.G(o.id) >= 20 ? 1 : .1;
            if (ev.drink && o.type != "drink" && o.type != "menu") fit = .05;
            var p = c.pref ?? new Dictionary<string, double>(); double pf = .65;
            double spicy = G(p, "spicy"), salty = G(p, "salty"), rich = G(p, "rich");
            if (spicy != 0) pf += spicy > 0 ? (ev.c[5] > .25 ? .3 : -.1) : (ev.c[5] > .2 ? -.5 : .15);
            if (salty != 0) pf += salty < 0 ? (ev.c[1] > 1.15 ? -.25 : .1) : 0;
            if (rich != 0) pf += rich > 0 ? (ev.c[6] > 1 ? .2 : -.05) : (ev.c[6] > 1.4 ? -.25 : .1);
            if (G(p, "sweet") != 0) pf += ev.c[0] > .6 ? .15 : 0;
            if (G(p, "veg") != 0) pf += ev.vegG > 100 ? .2 : -.1;
            if (G(p, "soft") != 0) pf += ev.texture > 15 ? .1 : -.1;
            double portion = G(p, "portion") > 0 ? G(p, "portion") : 300; if (ev.W < portion * .5) pf -= .2; else if (ev.W > portion * .8) pf += .05;
            pf = Clamp(pf, 0, 1);
            bool expectHot = !(ev.f.meth.Values.All(s => s.Contains("raw") && s.Count == 1));
            double tf = !expectHot ? 1 : ev.temp >= 55 ? 1 : ev.temp >= 42 ? .6 : .25;
            double wf = Clamp(1 - (now - c.arrive) / (c.patience * 1000) * .7, 0, 1);
            double sat = .55 * ev.total / 100.0 + .2 * fit + .12 * pf + .08 * tf + .05 * wf;
            sat -= Math.Max(0, 40 + S.rep * 9 - ev.total) / 100.0 * .6;   // 評判が上がるほど期待も上がる（screens.js serveTo）
            if (c.vip) sat = Clamp(ev.total / 100.0 * 1.05 - .1 + .2 * fit - (1 - tf) * .2, 0, 1);
            sat = Clamp(sat, 0, 1);
            int pay = (int)(Math.Round(o.price * (.7 + .6 * sat) / 10, MidpointRounding.AwayFromZero) * 10);
            S.money += pay; R.daySales += pay; R.total += pay; R.dayCount++; ShopLv.XP(S, 10 + pay / 100.0);
            { var d = Day(S); d.sat += sat; d.n++; var mm = o.type == "menu" ? R.menu.FirstOrDefault(x => x.rid == o.rid) : null; d.cost += mm != null ? mm.cost : 0; string dn = ev.name ?? o.text; d.dish[dn] = (d.dish.TryGetValue(dn, out var dc) ? dc : 0) + 1;
              Fx.Add(new RestFx { seat = Seat(R, c), name = c.name, face = sat > .7 ? "◎" : sat > .45 ? "○" : "△", txt = "+" + State.Yen(pay), t = now }); }
            S.rep = Clamp(S.rep + (sat - .62) * (c.vip ? 1.4 : .3), 0, 5);
            R.cust.Remove(c);
            string referral = null;
            if (c.cid != null)
            {
                if (!R.regulars.TryGetValue(c.cid, out var g)) R.regulars[c.cid] = g = new Regular();
                g.visits++; g.aff = Clamp(g.aff + (sat > .72 ? 1 : sat < .45 ? -.6 : .3), -3, 8); g.hist.Add((S.day, ev.name, (int)Math.Round(sat * 100, MidpointRounding.AwayFromZero)));
                if (g.aff >= 5 && !g.referred) { g.referred = true; S.rep = Clamp(S.rep + .3, 0, 5); referral = $"{c.name}が友人に店を紹介してくれた！（評判アップ）"; }
            }
            string words = sat > .85 ? "すごくおいしい！また来ます！" : sat > .7 ? "おいしかった、ごちそうさま" : sat > .5 ? "まあまあかな" : sat > .3 ? "注文と違う気がする…" : "残念…";
            string why = fit < .5 ? "（注文に合っていない）" : pf < .45 ? "（好みに合わない）" : tf < .7 ? "（冷めていた）" : "";
            if (Showcase.List(S).Count > 0 && Random01() < (o.type == "drink" ? .7 : .35)) Showcase.Sell(S, c.name);   // ショーケースのスイーツも一緒に買う（sweets2.js）
            return new ServeResult { name = c.name, words = words, why = why, fit = fit, pf = pf, tf = tf, sat = sat, temp = ev.temp, total = ev.total, pay = pay, price = o.price, referral = referral };
        }

        /// <summary>メニューに載せるときの最初の値段（原価の3.2倍を50円単位）</summary>
        public static int DefaultPrice(double cost) => Math.Max(300, (int)(Math.Round(cost * 3.2 / 50, MidpointRounding.AwayFromZero) * 50));

        // 保存（客・営業中かどうかは保存しない：ブラウザ版も読み込むと閉店にもどる）
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n") + "\"";
        static string N(double v) => v.ToString("R", CultureInfo.InvariantCulture);
        public static string ToJson(RestState R)
        {
            var sb = new StringBuilder();
            sb.Append($"{{\"seats\":{R.seats},\"daySales\":{R.daySales},\"dayCount\":{R.dayCount},\"total\":{R.total},\"menu\":[");
            sb.Append(string.Join(",", R.menu.Select(m => $"{{\"rid\":{m.rid},\"name\":{Q(m.name)},\"price\":{m.price},\"cost\":{N(m.cost)},\"match\":{(m.match == null ? "null" : Q(m.match))},\"sig\":[{string.Join(",", m.sig.Select(Q))}]}}")));
            sb.Append("],\"regulars\":{");
            sb.Append(string.Join(",", R.regulars.Select(kv => $"{Q(kv.Key)}:{{\"aff\":{N(kv.Value.aff)},\"visits\":{kv.Value.visits},\"ref\":{(kv.Value.referred ? "true" : "false")},\"hist\":[{string.Join(",", kv.Value.hist.Skip(Math.Max(0, kv.Value.hist.Count - 20)).Select(h => $"{{\"day\":{h.day},\"dish\":{Q(h.dish)},\"sat\":{h.sat}}}"))}]}}")));
            sb.Append("}}");
            return sb.ToString();
        }
        public static RestState FromJson(object o)
        {
            var R = new RestState(); if (J.O(o) == null) return R;
            R.seats = J.I(o, "seats", 4); R.daySales = J.I(o, "daySales"); R.dayCount = J.I(o, "dayCount"); R.total = J.I(o, "total");
            foreach (var x in J.L(J.G(o, "menu")))
            {
                var m = new RestMenu { rid = J.I(x, "rid"), name = J.S(x, "name"), price = J.I(x, "price"), cost = J.D(x, "cost"), match = J.S(x, "match", null) };
                foreach (var t in J.L(J.G(x, "sig"))) m.sig.Add(J.Str(t)); R.menu.Add(m);
            }
            var rg = J.O(J.G(o, "regulars"));
            if (rg != null) foreach (var kv in rg)
            {
                var g = new Regular { aff = J.D(kv.Value, "aff"), visits = J.I(kv.Value, "visits"), referred = J.B(kv.Value, "ref") };
                foreach (var h in J.L(J.G(kv.Value, "hist"))) g.hist.Add((J.I(h, "day"), J.S(h, "dish"), J.I(h, "sat")));
                R.regulars[kv.Key] = g;
            }
            return R;
        }
    }
}
