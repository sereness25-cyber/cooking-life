// 市場販売（ブラウザ版 market.js）：委託販売・NPC の購入・需要予測・口コミ・ブランド・広告・販促。数値はすべて仮設定
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace CookingLife
{
    public class MkContract { public int rank, since, paid; }
    public class MkSrc { public string lot, id; public int q; public double pack; }
    public class MkListing
    {
        public int id, day, qty, sold, q, outDay; public bool comp, pulled; public string mk, key, name, genre, policy, brand, seller, lot;
        public double cost, @ref, price, fresh, decay; public MkSrc src;
    }
    public class MkCompDay { public int day; public List<MkListing> list = new List<MkListing>(); }
    public class MkNpc
    {
        public int id, budget, bought; public string age, like, dislike, taste, purpose; public double ps, qc;
        public Dictionary<string, double> trust = new Dictionary<string, double>(); public Dictionary<string, int> last = new Dictionary<string, int>();
    }
    public class MkRevItem { public int day, star; public string mk, age, text; }
    public class MkRev { public int n; public double sum, buzz; public List<MkRevItem> recent = new List<MkRevItem>(); }
    public class MkHist { public int day; public string t; }
    public class MkAd { public int id, from, until; public string media, brand, mk, age, pref; public double power, cost; }
    public class MkPromo { public int id, from, until; public string type, brand, mk; public double v; public double? @base; }
    public class MkStat { public string name, mk; public int n, q; public double rev, fee, cost, price; }
    public class MarketState
    {
        public Dictionary<string, MkContract> contracts = new Dictionary<string, MkContract>();
        public List<MkListing> list = new List<MkListing>();
        public Dictionary<string, MkCompDay> comp = new Dictionary<string, MkCompDay>();
        public List<MkNpc> npcs = new List<MkNpc>();
        public Dictionary<string, MkRev> rev = new Dictionary<string, MkRev>();
        public List<MkHist> hist = new List<MkHist>();
        public double? clock;
        public Dictionary<string, Dictionary<string, int>> visited = new Dictionary<string, Dictionary<string, int>>();
        public List<MkAd> ads = new List<MkAd>(); public List<MkPromo> promos = new List<MkPromo>();
        public Dictionary<string, Dictionary<string, MkStat>> stats = new Dictionary<string, Dictionary<string, MkStat>>();
    }

    public static class Market
    {
        public class MkDef { public string k, name, desc; public int open, close; public double traffic, priceTol = 1; public int[] days; public Dictionary<string, double> mix, likes; }
        public class RankDef { public string name; public int slots, fee, monthly; public double comm; }
        static Dictionary<string, double> D(params (string, double)[] a) { var d = new Dictionary<string, double>(); foreach (var (k, v) in a) d[k] = v; return d; }
        static readonly int[] All7 = { 0, 1, 2, 3, 4, 5, 6 };
        public static readonly List<MkDef> Markets = new List<MkDef>
        {
            new MkDef { k = "asa", name = "朝市", open = 360, close = 600, traffic = 14, days = All7, mix = D(("高齢", .4), ("主婦", .4), ("会社員", .1), ("若者", .1)), likes = D(("野菜", 1.4), ("パン・菓子", 1.2), ("料理", 1), ("惣菜", 1.1), ("加工食品", .9), ("肉", 1), ("魚", 1.2), ("飲料", .7)), desc = "新鮮な野菜・パン・魚が人気。高齢者と主婦が多い" },
            new MkDef { k = "std", name = "通常市場", open = 600, close = 1080, traffic = 20, days = All7, mix = D(("高齢", .2), ("主婦", .3), ("会社員", .3), ("若者", .2)), likes = D(("野菜", 1), ("パン・菓子", 1), ("料理", 1.2), ("惣菜", 1.3), ("加工食品", 1.1), ("肉", 1.1), ("魚", 1), ("飲料", 1)), desc = "いちばん客数が多い。お弁当・惣菜が売れる" },
            new MkDef { k = "yoru", name = "夜市", open = 1080, close = 1380, traffic = 16, days = All7, mix = D(("高齢", .05), ("主婦", .15), ("会社員", .4), ("若者", .4)), likes = D(("野菜", .5), ("パン・菓子", .9), ("料理", 1.4), ("惣菜", 1.2), ("加工食品", 1), ("肉", 1.3), ("魚", .9), ("飲料", 1.5)), desc = "仕事帰りと若者。揚げ物・肉料理・お酒に合うものが人気" },
            new MkDef { k = "event", name = "イベント市場", open = 600, close = 1200, traffic = 30, days = new[] { 5, 6 }, mix = D(("高齢", .1), ("主婦", .25), ("会社員", .2), ("若者", .45)), likes = D(("野菜", .7), ("パン・菓子", 1.4), ("料理", 1.3), ("惣菜", 1), ("加工食品", 1), ("肉", 1.2), ("魚", 1), ("飲料", 1.3)), desc = "土日のみ。観光客が多く、多少高くても買ってくれる", priceTol = 1.25 },
        };
        public static MkDef Mk(string k) => Markets.First(m => m.k == k);
        public static readonly RankDef[] Ranks = { null, new RankDef { name = "ブロンズ", slots = 5, fee = 5000, monthly = 3000, comm = .15 }, new RankDef { name = "シルバー", slots = 12, fee = 30000, monthly = 10000, comm = .12 }, new RankDef { name = "ゴールド", slots = 30, fee = 120000, monthly = 30000, comm = .10 } };
        public const int Ship = 500, CarryMin = 30;
        public static readonly string[] Genres = { "料理", "惣菜", "パン・菓子", "加工食品", "野菜", "肉", "魚", "飲料" };
        public static readonly string[] Ages = { "高齢", "主婦", "会社員", "若者" };
        public static readonly (string k, string name, int cost, double power, string age)[] Media = { ("flyer", "チラシ", 5000, .15, "高齢"), ("radio", "ラジオ", 20000, .3, "会社員"), ("tv", "テレビ", 150000, 1.1, null), ("sns", "SNS", 3000, .12, "若者"), ("web", "インターネット広告", 10000, .25, null), ("infl", "インフルエンサー", 50000, .6, "若者") };
        public static readonly (string k, string name, string note)[] Promo = { ("sale", "期間限定セール", "%引き"), ("set", "セット販売", "2点で10%引き"), ("bulk", "まとめ買い割引", "2点で10%引き"), ("coupon", "クーポン", "5%引き"), ("point", "ポイント制度", "また買ってもらいやすくなります"), ("newcust", "新規顧客特典", "はじめての人が買いやすくなります"), ("repeat", "リピーター特典", "常連さんが買いやすくなります"), ("season", "季節限定", "話題になりやすくなります"), ("event", "イベント商品", "イベント市場で人気が出ます"), ("sample", "試食・サンプル配布", "1日1個配って、買ってもらいやすくします"), ("clear", "在庫処分セール", "鮮度が60より低いものを値引きします") };
        public static string PromoName(string k) => Promo.First(p => p.k == k).name;

        static double R() => Rest.Random01();
        static int Rnd(double v) => (int)Math.Round(v, MidpointRounding.AwayFromZero);
        static double Clamp(double v, double a, double b) => Math.Max(a, Math.Min(b, v));
        static double R1(double v) => Math.Round(v * 10, MidpointRounding.AwayFromZero) / 10;

        public static MarketState MK(State S)
        {
            if (S.mkt == null) S.mkt = new MarketState();
            if (S.mkt.npcs.Count == 0) for (int i = 0; i < 90; i++) S.mkt.npcs.Add(MkNpc(i));
            return S.mkt;
        }
        static MkNpc MkNpc(int i)
        {
            string age = Ages[(int)(R() * 4)];
            var n = new MkNpc { id = i, age = age, budget = Rnd((age == "会社員" ? 1500 : age == "若者" ? 900 : age == "高齢" ? 1200 : 1100) * (.6 + R() * .9)) };
            n.like = Genres[(int)(R() * Genres.Length)];
            n.dislike = new[] { "玉ねぎ", "にんじん", "魚", "辛い", "ピーマン", "なし", "なし" }[(int)(R() * 7)];
            n.taste = new[] { "濃い味", "あっさり", "甘め", "辛め", "普通" }[(int)(R() * 5)];
            n.ps = .5 + R(); n.qc = .5 + R();
            n.purpose = new[] { "自宅用", "お弁当", "おやつ", "贈り物", "晩ごはん" }[(int)(R() * 5)];
            return n;
        }

        // ---------- ブランド（工場と共通） ----------
        public static List<FBrand> Brands(State S) => Factory.F(S).brands;
        public static List<FBrand> EnsureBrand(State S)
        {
            var B = Brands(S);
            if (B.Count == 0) B.Add(new FBrand { id = Factory.NewId(S, "BR"), name = S.corp != null && S.corp.name != null ? S.corp.name : "わたしのキッチン", color = "#c0392b", concept = "家庭的", target = "ファミリー", logo = "食", aware = 3, trust = 30, pop = 5, repeat = 10 });
            return B;
        }
        public static double BrandValue(FBrand b) => Rnd(Math.Max(0, b.aware - 3) * 10000 + Math.Max(0, b.trust - 30) * 8000 + Math.Max(0, b.pop - 5) * 6000 + b.sales * .05);

        // ---------- 出品の計算 ----------
        public static string LotGenre(Lot l)
        {
            if (l.dish != null) { string n = l.dishName ?? ""; return Regex.IsMatch(n, "パン|ケーキ|クッキー|プリン|タルト|チョコ|マフィン|パフェ") ? "パン・菓子" : Regex.IsMatch(n, "サラダ|和え|おひたし|煮|炒め|唐揚げ|コロッケ|天ぷら|揚げ") ? "惣菜" : "料理"; }
            var I = Db.I(l.id); string nm = I?.name ?? "", cat = I?.cat ?? "";
            if (l.id.StartsWith("fp_")) return Regex.IsMatch(nm, "ジュース|ビール|リキュール") ? "飲料" : Regex.IsMatch(nm, "パン|クッキー|チョコ") ? "パン・菓子" : "加工食品";
            if (Regex.IsMatch(cat, "肉|ホルモン|ジビエ")) return "肉"; if (Regex.IsMatch(cat, "魚|マグロ|鮭|介|貝|イカ|カニ|ホタテ|うなぎ")) return "魚"; if (Regex.IsMatch(cat, "野菜|果物|キノコ|ハーブ|豆|卵|米")) return "野菜"; if (I?.kind == "drink" || Regex.IsMatch(cat, "飲料|乳")) return "飲料"; return "加工食品";
        }
        public static int LotQuality(State S, Lot l)
        {
            if (l.dish != null) { var r = S.recipes.FirstOrDefault(x => x.name == l.dishName); double bs = r != null ? r.score : (30 + (l.q != 0 ? l.q : 2) * 10); return (int)Clamp(Rnd(bs * (.55 + l.fresh / 220)), 5, 100); }
            return (int)Clamp(Rnd((25 + (l.q != 0 ? l.q : 2) * 13) * (.5 + l.fresh / 200)), 5, 100);
        }
        public class LotU { public int n; public string label; public double g; public double pack; }
        public static LotU LotUnit(Lot l)
        {
            var I = Db.I(l.id);
            if (l.dish != null) return new LotU { n = 1, label = "皿", g = l.dish.w };
            if (I != null && I.ByWeight) { double pack = Math.Max(50, Math.Min(500, I.buyQty != 0 ? I.buyQty : 100)); return new LotU { n = (int)Math.Floor(l.amt / pack), label = $"{pack}{I.unit}パック", g = pack, pack = pack }; }
            return new LotU { n = (int)Math.Floor(l.amt), label = I?.unit ?? "", g = I != null && I.unitW != 0 ? I.unitW : 100 };
        }
        public static double LotCost(State S, Lot l)
        {
            if (l.dish != null) { var r = S.recipes.FirstOrDefault(x => x.name == l.dishName); return r != null ? r.cost : Rnd(l.dish.w * 1.2); }
            var I = Db.I(l.id); var u = LotUnit(l);
            if (l.id.StartsWith("fp_")) { var p = Factory.F(S).products.FirstOrDefault(x => "fp_" + x.id == l.id); return p != null ? Factory.UnitCost(p, Factory.CurVer(p)) : 200; }
            bool w = I != null && I.ByWeight; double price = I != null && I.price != 0 ? I.price : 100; double bq = I != null ? (w ? I.buyQty : (I.buyQty != 0 ? I.buyQty : 1)) : 1;
            return Rnd(price / Math.Max(1e-6, bq) * (w ? u.g : 1));
        }
        static readonly Dictionary<string, double> RefBase = D(("料理", 2.6), ("惣菜", 2.2), ("パン・菓子", 2.8), ("加工食品", 2), ("野菜", 1.5), ("肉", 1.45), ("魚", 1.5), ("飲料", 2.2));
        public static double RefPrice(string genre, double q, double cost) { double b = RefBase.TryGetValue(genre, out var v) ? v : 2; return Math.Max(80, Rnd(cost * b * (.7 + q / 160) / 10) * 10); }
        public static MkRev RevOf(State S, string key) => MK(S).rev.TryGetValue(key ?? "", out var r) ? r : new MkRev();
        public static double RevAvg(State S, string key) { var r = RevOf(S, key); return r.n != 0 ? r.sum / r.n : 0; }

        // ---------- NPC の判断 ----------
        public static List<MkPromo> PromoFor(State S, MkListing L) => MK(S).promos.Where(p => p.until >= S.day && (p.brand == null || p.brand == L.brand) && (p.mk == null || p.mk == L.mk)).ToList();
        public static double EffPrice(State S, MkListing L)
        {
            double pr = L.price;
            foreach (var p in PromoFor(S, L)) { if (p.type == "sale") pr *= 1 - p.v / 100; if (p.type == "clear" && L.fresh < 60) pr *= 1 - p.v / 100; }
            return Rnd(pr);
        }
        public static double AdTraffic(State S, string mk) { double m = 1; foreach (var a in MK(S).ads) if (a.until >= S.day && (a.mk == null || a.mk == mk)) m += a.power; return m; }
        public static double AdMul(State S, string mk, string brand, string age)
        {
            double m = 1;
            foreach (var a in MK(S).ads) if (a.until >= S.day && (a.mk == null || a.mk == mk)) { if (a.brand == null || a.brand == brand) m += a.power * (a.age != null && a.age != age ? .3 : 1); }
            return m;
        }
        static double NpcUtil(State S, MkNpc n, MkListing L, string mk, bool comp)
        {
            var M = Mk(mk); double pr = comp ? L.price : EffPrice(S, L); double rf = L.@ref != 0 ? L.@ref : pr;
            if (pr > n.budget) return -9;
            double u = (L.q / 70.0) * n.qc + (M.likes.TryGetValue(L.genre, out var lk) ? lk : 1) * .35 + (n.like == L.genre ? .35 : 0) - (pr / rf - M.priceTol) * n.ps * 1.6 + (L.fresh - 70) / 200;
            if (!comp)
            {
                var B = Brands(S).FirstOrDefault(b => b.id == L.brand);
                if (B != null) u += (B.aware / 100) * .3 + ((n.trust.TryGetValue(B.id, out var tr) ? tr : 0) * .4) + (B.trust - 30) / 300;
                var r = RevOf(S, L.key); if (r.n != 0) u += (r.sum / r.n - 3) * .18 * Math.Min(1, r.n / 4.0) + Math.Min(.3, r.buzz * .03);
                u += (AdMul(S, mk, L.brand, n.age) - 1) * .5;
                n.last.TryGetValue(L.key, out var ls);
                foreach (var p in PromoFor(S, L)) { if (p.type == "sample") u += .25; if (p.type == "newcust" && ls == 0) u += .2; if (p.type == "repeat" && ls != 0) u += .25; if (p.type == "point" || p.type == "coupon") u += .12; if (p.type == "event" && mk == "event") u += .25; if (p.type == "season") u += .15; }
                if (ls > 0) u += ls * .15;
            }
            if (n.dislike != "なし" && (L.name ?? "").Contains(n.dislike)) u -= .8;
            return u;
        }
        static readonly Dictionary<string, string[]> CompNames = new Dictionary<string, string[]> { { "料理", new[] { "手作り弁当", "カレーライス", "ハンバーグ弁当", "焼きそば" } }, { "惣菜", new[] { "唐揚げ", "ポテトサラダ", "肉じゃが", "きんぴら" } }, { "パン・菓子", new[] { "食パン", "クッキー", "メロンパン", "マフィン" } }, { "加工食品", new[] { "ベーコン", "ジャム", "ピクルス" } }, { "野菜", new[] { "トマト", "キャベツ", "玉ねぎ" } }, { "肉", new[] { "豚こま", "鶏もも" } }, { "魚", new[] { "鮭切り身", "アジの開き" } }, { "飲料", new[] { "フルーツジュース", "コーヒー" } } };
        static readonly Dictionary<string, double> CompCost = D(("料理", 220), ("惣菜", 120), ("パン・菓子", 110), ("加工食品", 180), ("野菜", 70), ("肉", 220), ("魚", 200), ("飲料", 90));
        static readonly string[] Sellers = { "山田商店", "佐藤ファーム", "まるみ屋", "ベーカリー光", "田中惣菜" };
        public static List<MkListing> GenComp(State S, string mk)
        {
            var C = MK(S).comp; if (C.TryGetValue(mk, out var c0) && c0.day == S.day) return c0.list;
            var list = new List<MkListing>();
            foreach (var g in Genres)
            {
                var names = CompNames[g]; int take = Math.Min(names.Length, 2 + (int)(R() * 2));
                foreach (var nm in names.Take(take))
                {
                    double q = 40 + R() * 35; double rf = RefPrice(g, q, CompCost[g]);
                    var x = new MkListing { comp = true, key = "c_" + nm, name = nm, genre = g, q = Rnd(q) }; x.price = Rnd(rf * (.85 + R() * .3) / 10) * 10; x.@ref = rf; x.fresh = 85; x.qty = 999; x.seller = Sellers[(int)(R() * 5)];
                    list.Add(x);
                }
            }
            C[mk] = new MkCompDay { day = S.day, list = list }; return list;
        }
        public static double TrafficOf(State S, string mk, double hourMin)
        {
            var M = Mk(mk); int wk = Rest.Weekday(S); if (!M.days.Contains(wk)) return 0;
            double peak = 1 + .5 * Math.Exp(-Math.Pow((hourMin - (M.open + M.close) / 2.0) / 120, 2));
            double w = S.Weather == "晴れ" ? 1 : S.Weather == "くもり" ? .9 : S.Weather == "雨" ? .65 : 1;
            double se = S.Season == "春" ? 1.05 : S.Season == "夏" ? 1 : S.Season == "秋" ? 1.1 : S.Season == "冬" ? .9 : 1;
            return M.traffic * (wk >= 5 ? 1.35 : 1) * w * se * peak * AdTraffic(S, mk);
        }
        static void SimMarketHour(State S, string mk, double minute)
        {
            var M = MK(S); var L = M.list.Where(x => x.mk == mk && x.qty > 0 && x.fresh >= 15).ToList(); var comp = GenComp(S, mk);
            double buzz = 0; foreach (var x in L) buzz += Math.Min(1, RevOf(S, x.key).buzz * .02);
            int n = Rnd(TrafficOf(S, mk, minute) * (.7 + R() * .6) * (1 + buzz));
            var Rr = Mk(mk);
            for (int i = 0; i < n; i++)
            {
                string age = "主婦"; { double r = R(), a = 0; foreach (var k in Ages) { a += Rr.mix[k]; if (r <= a) { age = k; break; } } }
                var pool = M.npcs.Where(x => x.age == age).ToList(); var npc = pool[(int)(R() * pool.Count)];
                MkListing best = null; double bu = .95 + R() * .2;
                foreach (var x in L) { double u = NpcUtil(S, npc, x, mk, false) + (R() - .5) * .25; if (u > bu) { bu = u; best = x; } }
                foreach (var x in comp) { double u = NpcUtil(S, npc, x, mk, true) + (R() - .5) * .25; if (u > bu) { bu = u; best = x; } }
                if (best == null || best.comp) continue;
                int k2 = 1; if (PromoFor(S, best).Any(p => p.type == "bulk" || p.type == "set") && best.qty > 1 && R() < .4) k2 = 2;
                SellOne(S, best, npc, mk, Math.Min(k2, best.qty), minute);
            }
        }
        static void SellOne(State S, MkListing L, MkNpc npc, string mk, int k, double minute)
        {
            var M = MK(S); double pr = EffPrice(S, L); var pf = PromoFor(S, L);
            double disc = pf.Any(p => p.type == "bulk" || p.type == "set") && k > 1 ? .9 : 1; double coupon = pf.Any(p => p.type == "coupon") ? .95 : 1;
            int gross = Rnd(pr * k * disc * coupon); var rank = Ranks[M.contracts.TryGetValue(mk, out var ct) && ct.rank != 0 ? ct.rank : 1]; int fee = Rnd(gross * rank.comm);
            L.qty -= k; L.sold += k; if (L.qty <= 0) L.outDay = S.day;
            S.money += gross - fee; ShopLv.XP(S, (gross - fee) / 100.0); Factory.Book(S, "小売・販売", gross, $"市場販売：{L.name}"); Factory.Book(S, "小売・販売", -fee, "販売手数料", "cost"); Factory.Book(S, "小売・販売", -L.cost * k, "売上原価", "cogs");
            string dk = S.day.ToString(); if (!M.stats.TryGetValue(dk, out var day)) M.stats[dk] = day = new Dictionary<string, MkStat>();
            if (!day.TryGetValue(L.key, out var st)) day[L.key] = st = new MkStat { name = L.name, mk = mk, price = pr, q = L.q };
            st.n += k; st.rev += gross; st.fee += fee; st.cost += L.cost * k;
            npc.bought++; npc.last[L.key] = (npc.last.TryGetValue(L.key, out var lv) ? lv : 0) + 1;
            var B = Brands(S).FirstOrDefault(b => b.id == L.brand);
            double rf = L.@ref != 0 ? L.@ref : pr;
            double sat = L.q / 100.0 + (rf / pr - 1) * .6 + (L.fresh - 70) / 300 + (npc.like == L.genre ? .08 : 0);
            if (B != null)
            {
                npc.trust[B.id] = Clamp((npc.trust.TryGetValue(B.id, out var t0) ? t0 : 0) + (sat - .6) * .4, -1, 1);
                B.aware = Clamp(B.aware + .08, 0, 100); B.trust = Clamp(B.trust + (sat - .6) * .3, 0, 100); B.pop = Clamp(B.pop + .05, 0, 100); B.sales += gross;
                if (B.region == null) B.region = new Dictionary<string, double>(); B.region[mk] = Clamp((B.region.TryGetValue(mk, out var rg) ? rg : 0) + .3, 0, 100);
                if (B.genre == null) B.genre = new Dictionary<string, double>(); B.genre[L.genre] = Clamp((B.genre.TryGetValue(L.genre, out var gg) ? gg : 0) + (sat - .5), -50, 100);
            }
            if (R() < .35)
            {
                int star = (int)Clamp(Rnd(sat * 5 + (R() - .5) * 1.2), 1, 5);
                if (!M.rev.TryGetValue(L.key, out var r)) M.rev[L.key] = r = new MkRev();
                r.n++; r.sum += star; r.buzz += star >= 4 ? 1 : star <= 2 ? -1 : 0;
                var ax = new[] { "味", "香り", "食感", "見た目", "価格", "量", "鮮度" };
                string good = L.q > 70 ? ax[(int)(R() * 4)] : pr < rf ? "価格" : "量"; string bad = L.fresh < 60 ? "鮮度" : pr > rf * 1.15 ? "価格" : L.q < 50 ? "味" : "量";
                r.recent.Insert(0, new MkRevItem { day = S.day, star = star, mk = mk, age = npc.age, text = star >= 4 ? $"{good}が良い！また買いたい" : star == 3 ? $"{good}はいいけど{bad}がもう少し" : $"{bad}がいまいち…" });
                if (r.recent.Count > 20) r.recent.RemoveRange(20, r.recent.Count - 20);
            }
        }
        public static List<string> LastLost = new List<string>();
        /// <summary>売れたときのお知らせ（画面がトーストを出す）</summary>
        public static Action<string> OnSold;
        public static void Tick(State S, bool final)
        {
            var M = MK(S); var before = new Dictionary<string, int>(); if (M.stats.TryGetValue(S.day.ToString(), out var d0)) foreach (var kv in d0) before[kv.Key] = kv.Value.n;
            TickCore(S, final);
            if (final || OnSold == null || !M.stats.TryGetValue(S.day.ToString(), out var d1)) return;
            var sold = new List<string>(); double net = 0;
            foreach (var kv in d1) { int dn = kv.Value.n - (before.TryGetValue(kv.Key, out var b0) ? b0 : 0); if (dn > 0) { sold.Add($"{kv.Value.name}×{dn}"); net += Math.Round((kv.Value.rev - kv.Value.fee) / kv.Value.n * dn); } }
            if (sold.Count > 0) OnSold($"市場で売れた：{string.Join("・", sold.Take(2))}{(sold.Count > 2 ? $" ほか{sold.Count - 2}品" : "")}　＋{State.Yen((int)net)}");
        }
        static void TickCore(State S, bool final)
        {
            var M = MK(S); double T = Factory.NowT(S); if (M.clock == null) M.clock = T;
            double t = Math.Ceiling(M.clock.Value / 60) * 60; double end = final ? S.day * 1440 + 1440 : T; int guard = 0;
            while (t < end && guard++ < 48)
            {
                double minute = t % 1440; int dday = (int)Math.Floor(t / 1440);
                if (dday == S.day) foreach (var R0 in Markets) if (M.contracts.ContainsKey(R0.k) && minute >= R0.open && minute < R0.close) SimMarketHour(S, R0.k, minute);
                t += 60;
            }
            M.clock = Math.Max(M.clock.Value, end);
        }
        /// <summary>一日の締め（鮮度・売れ残り・月額・口コミの冷め）</summary>
        public static void Day(State S)
        {
            var M = MK(S); Tick(S, true);
            foreach (var L in M.list) L.fresh = Math.Max(0, L.fresh - L.decay);
            var keep = new List<MkListing>();
            foreach (var L in M.list)
            {
                if (L.qty <= 0) continue;
                if (L.fresh < 15) { Hist(S, $"{L.name}が鮮度切れになったので、売るのをやめて捨てました"); Factory.Book(S, "小売・販売", -L.cost * L.qty, "売れ残り廃棄", "cost"); continue; }
                if (L.policy == "return") { ReturnLot(S, L); continue; }
                if (L.policy == "discard") { Factory.Book(S, "小売・販売", -L.cost * L.qty, "売れ残り廃棄", "cost"); continue; }
                keep.Add(L);
            }
            M.list = keep;
            foreach (var r in M.rev.Values) r.buzz *= .85;
            M.ads.RemoveAll(a => a.until < S.day); M.promos.RemoveAll(p => p.until < S.day - 1);
            foreach (var kv in M.contracts) { var c = kv.Value; int last = c.paid != 0 ? c.paid : (c.since != 0 ? c.since : 1); if (S.day - last < 30) continue; c.paid = last + 30; var r = Ranks[c.rank]; S.money -= r.monthly; Factory.Book(S, "小売・販売", -r.monthly, $"{Mk(kv.Key).name} 月額維持費", "cost"); }
            foreach (var d in M.stats.Keys.ToList()) if (int.Parse(d) < S.day - 60) M.stats.Remove(d);
            M.visited.Remove((S.day - 2).ToString());
        }
        public static void ReturnLot(State S, MkListing L)
        {
            L.pulled = true;
            var src = L.src;
            if (src.lot != null) { for (int i = 0; i < L.qty; i++) { var l = State.LotFromJson(Json.Parse(src.lot)); l.uid = ++S.uidc; l.amt = 1; l.fresh = L.fresh; S.inv.Add(l); } }
            else S.InvAdd(src.id, L.qty * (src.pack != 0 ? src.pack : 1), src.q, L.fresh);
            L.qty = 0;
        }
        public static void Hist(State S, string t) { var M = MK(S); M.hist.Insert(0, new MkHist { day = S.day, t = t }); if (M.hist.Count > 60) M.hist.RemoveRange(60, M.hist.Count - 60); }

        // ---------- 出品を使いやすく（market2.js） ----------
        public class MkGroup { public string k, name, genre, unitLabel; public bool dish; public List<Lot> lots = new List<Lot>(); public Lot l; public int n, q; public double amt, cost, @ref; public LotU u; }
        public static List<MkGroup> Groups(State S)
        {
            var by = new Dictionary<string, MkGroup>(); var order = new List<MkGroup>();
            foreach (var l in S.inv)
            {
                if (l.rem != null) continue;
                if (l.dish != null) { string k = "d:" + l.dishName; if (!by.TryGetValue(k, out var g)) { by[k] = g = new MkGroup { k = k, dish = true, name = l.dishName }; order.Add(g); } g.lots.Add(l); g.n++; continue; }
                var I = Db.I(l.id); if (I == null || I.IsSeason || I.anat != null) continue;
                { string k = "i:" + l.id; if (!by.TryGetValue(k, out var g)) { by[k] = g = new MkGroup { k = k, dish = false, name = I.name }; order.Add(g); } g.lots.Add(l); g.amt += l.amt; }
            }
            var outL = new List<MkGroup>();
            foreach (var g in order)
            {
                g.l = g.lots.OrderByDescending(x => x.fresh).First();
                if (!g.dish) { var tmp = State.LotFromJson(Json.Parse(State.LotToJson(g.l))); tmp.amt = g.amt; g.u = LotUnit(tmp); g.n = g.u.n; if (g.n < 1) continue; } else g.u = LotUnit(g.l);
                g.genre = LotGenre(g.l); g.q = LotQuality(S, g.l); g.cost = LotCost(S, g.l); g.@ref = RefPrice(g.genre, g.q, g.cost); g.unitLabel = g.u.label;
                outL.Add(g);
            }
            return outL.OrderByDescending(g => g.dish ? 1 : 0).ThenBy(g => g.name, StringComparer.Ordinal).ToList();
        }
        public static string AmountText(MkGroup g, int n) => g.dish ? $"{n}皿" : g.u.pack != 0 ? $"{g.u.label}×{n}" : $"{n}{g.u.label}";
        public static MkListing Preview(State S, MkGroup g, string mk, double price, int qty) => new MkListing { mk = mk, genre = g.genre, q = g.q, cost = g.cost, @ref = g.@ref, price = price, fresh = g.l.fresh, qty = qty, key = mk + ":" + (g.dish ? g.name : g.l.id), brand = Brands(S).Count > 0 ? Brands(S)[0].id : null, name = g.name };
        public class Best { public double price, n, profit; public int lo, hi; }
        public static Best BestPrice(State S, MkGroup g, string mk, int qty)
        {
            double lo = Math.Max(10, Math.Ceiling(g.cost * 1.02 / 10) * 10), hi = Math.Max(lo + 10, Rnd(g.@ref * 1.8 / 10) * 10);
            double step = Math.Max(10, Rnd((hi - lo) / 24 / 10) * 10); Best best = null;
            for (double p = lo; p <= hi; p += step) { var f = Forecast(S, Preview(S, g, mk, p, qty)); if (f.n >= .5 && (best == null || f.profit > best.profit)) best = new Best { price = p, n = f.n, lo = f.lo, hi = f.hi, profit = f.profit }; }
            return best;
        }
        public static int SlotsLeft(State S, string mk) { var M = MK(S); if (!M.contracts.TryGetValue(mk, out var c)) return 0; return Ranks[c.rank].slots - M.list.Count(l => l.mk == mk && l.qty > 0); }
        public static string ListGroup(State S, MkGroup g, string mk, int qty, double price, string brand, string policy, bool carry, bool noTime)
        {
            var M = MK(S); EnsureBrand(S);
            if (SlotsLeft(S, mk) <= 0) return "出品できる数がいっぱいです（ランクが上がると増えます）";
            qty = Math.Max(1, Math.Min(qty, g.n)); MkSrc src;
            if (g.dish) { var same = S.inv.Where(y => y.dish != null && y.dishName == g.name).OrderByDescending(y => y.fresh).Take(qty).ToList(); qty = same.Count; if (qty == 0) return "もうありません"; src = new MkSrc { lot = State.LotToJson(same[0]) }; S.inv.RemoveAll(y => same.Contains(y)); }
            else { double pack = g.u.pack != 0 ? g.u.pack : 1; S.InvTake(g.l.id, qty * pack); src = new MkSrc { id = g.l.id, q = g.l.q, pack = pack }; }
            if (carry) { if (!noTime) S.min += CarryMin; Visit(S, mk); } else { S.money -= Ship; Factory.Book(S, "小売・販売", -Ship, "市場への配送費", "sell"); }
            var I = Db.I(g.l.id); double decay = g.dish ? 30 : g.l.id.StartsWith("fp_") ? 4 : Math.Max(2, 100 / ((I != null && I.shelf != 0 ? I.shelf : 7) * 1.1));
            M.list.Add(new MkListing { id = ++S.uidc, mk = mk, key = mk + ":" + (g.dish ? g.name : g.l.id), name = g.dish ? g.name : (I?.name ?? g.l.id) + (g.u.pack != 0 ? $"（{g.u.label}）" : ""), genre = g.genre, q = g.q, cost = g.cost, @ref = g.@ref, price = Math.Max(10, price), fresh = g.l.fresh, decay = decay, qty = qty, sold = 0, policy = policy ?? "keep", brand = brand ?? Brands(S)[0].id, src = src, day = S.day });
            return null;
        }
        public class Plan { public MkGroup g; public string mk; public double price, profit; public int qty, lo, hi; }
        public static (List<Plan> plan, List<string> skip) AutoPlan(State S)
        {
            var M = MK(S); var mks = M.contracts.Keys.ToList(); var left = mks.ToDictionary(k => k, k => SlotsLeft(S, k));
            var plan = new List<Plan>(); var skip = new List<string>();
            foreach (var g in Groups(S).Where(g => g.dish))
            {
                string bm = null; Best bb = null;
                foreach (var mk in mks) { if (left[mk] <= 0) continue; var b = BestPrice(S, g, mk, g.n); if (b != null && b.profit > 0 && (bb == null || b.profit > bb.profit)) { bm = mk; bb = b; } }
                if (bb == null) { skip.Add(g.name); continue; }
                left[bm]--; plan.Add(new Plan { g = g, mk = bm, price = bb.price, qty = g.n, lo = bb.lo, hi = bb.hi, profit = bb.profit });
            }
            return (plan, skip);
        }
        // その日の市場の売上（締めの表用）
        public static (int n, double net) DaySales(State S, int day) { var M = MK(S); if (!M.stats.TryGetValue(day.ToString(), out var d)) return (0, 0); return (d.Values.Sum(x => x.n), d.Values.Sum(x => x.rev - x.fee)); }
        public static List<string> DayLost(State S, int day) => MK(S).hist.Where(h => h.day == day && h.t.Contains("鮮度切れ")).Select(h => h.t.Split(new[] { "が鮮度切れ" }, StringSplitOptions.None)[0]).ToList();

        // ---------- 予測 ----------
        public class Fc { public double n; public int lo, hi, left, acc; public double rev, profit; }
        public static Fc Forecast(State S, MkListing L)
        {
            var M = MK(S); var Rr = Mk(L.mk); double exp = 0;
            for (int m = Rr.open; m < Rr.close; m += 60)
            {
                double tr = TrafficOf(S, L.mk, m); double p = 0; const int smp = 40; var comp = GenComp(S, L.mk);
                for (int i = 0; i < smp; i++)
                {
                    var n = M.npcs[(i * 7) % M.npcs.Count]; double u = NpcUtil(S, n, L, L.mk, false);
                    double cb = 1.05; foreach (var c in comp) cb = Math.Max(cb, NpcUtil(S, n, c, L.mk, true));
                    p += Clamp(.5 + (u - cb) * 2.2, 0, 1) / Math.Max(1, M.list.Count(x => x.mk == L.mk && x.genre == L.genre && x.qty > 0 && x.key != L.key) * .5 + 1);
                }
                exp += tr * p / smp;
            }
            int hist = M.stats.Values.Count(d => d.ContainsKey(L.key ?? "")); double err = .6 / Math.Sqrt(1 + hist / 3.0);
            double nn = Math.Min(L.qty, exp); var rank = Ranks[M.contracts.TryGetValue(L.mk, out var ct) && ct.rank != 0 ? ct.rank : 1]; double pr = EffPrice(S, L);
            return new Fc { n = R1(nn), lo = (int)Math.Max(0, Math.Floor(nn * (1 - err))), hi = (int)Math.Ceiling(nn * (1 + err)), rev = Rnd(nn * pr), profit = Rnd(nn * (pr * (1 - rank.comm) - L.cost)), left = (int)Math.Max(0, Rnd(L.qty - nn)), acc = Rnd((1 - err) * 100) };
        }

        // ---------- 出品・広告・販促（画面から） ----------
        public static bool Listable(Lot l) => l.rem == null && (l.dish != null || (Db.I(l.id) != null && !Db.I(l.id).IsSeason && Db.I(l.id).anat == null && LotUnit(l).n >= 1));
        public static MkListing Draft(State S, Lot l, string mk, int qty, double price, string brand)
        {
            string genre = LotGenre(l); int q = LotQuality(S, l); double cost = LotCost(S, l); var u = LotUnit(l); double rf = RefPrice(genre, q, cost);
            int maxQ = l.dish != null ? S.inv.Count(y => y.dish != null && y.dishName == l.dishName) : u.n;
            return new MkListing { mk = mk, genre = genre, q = q, cost = cost, @ref = rf, price = price > 0 ? price : rf, fresh = l.fresh, qty = Math.Min(Math.Max(1, qty), maxQ), key = mk + ":" + (l.dish != null ? l.dishName : l.id), brand = brand };
        }
        public static string List(State S, Lot l, string mk, int qty, double price, string brand, string policy, bool carry)
        {
            var M = MK(S); var rk = Ranks[M.contracts[mk].rank];
            if (M.list.Count(x => x.mk == mk && x.qty > 0) >= rk.slots) return "出品できる数がいっぱいです（ランクが上がると増えます）";
            var d = Draft(S, l, mk, qty, price, brand); var u = LotUnit(l); qty = Math.Max(1, qty); MkSrc src;
            if (l.dish != null) { var same = S.inv.Where(y => y.dish != null && y.dishName == l.dishName).Take(qty).ToList(); qty = same.Count; src = new MkSrc { lot = State.LotToJson(same[0]) }; S.inv.RemoveAll(y => same.Contains(y)); }
            else { qty = Math.Min(qty, u.n); double pack = u.pack != 0 ? u.pack : 1; S.InvTake(l.id, qty * pack); src = new MkSrc { id = l.id, q = l.q, pack = pack }; }
            if (carry) { S.min += CarryMin; Visit(S, mk); } else { S.money -= Ship; Factory.Book(S, "小売・販売", -Ship, "市場への配送費", "sell"); }
            var I = Db.I(l.id); double decay = l.dish != null ? 30 : l.id.StartsWith("fp_") ? 4 : Math.Max(2, 100 / ((I != null && I.shelf != 0 ? I.shelf : 7) * 1.1));
            M.list.Add(new MkListing { id = ++S.uidc, mk = mk, key = d.key, name = l.dish != null ? l.dishName : (I?.name ?? l.id) + (u.pack != 0 ? $"（{u.label}）" : ""), genre = d.genre, q = d.q, cost = d.cost, @ref = d.@ref, price = Math.Max(10, price > 0 ? price : d.@ref), fresh = l.fresh, decay = decay, qty = qty, sold = 0, policy = policy, brand = brand, src = src, day = S.day });
            return null;
        }
        public static void Visit(State S, string mk) { var M = MK(S); string k = S.day.ToString(); if (!M.visited.TryGetValue(k, out var v)) M.visited[k] = v = new Dictionary<string, int>(); v[mk] = 1; }
        public static bool Visited(State S, string mk) => MK(S).visited.TryGetValue(S.day.ToString(), out var v) && v.ContainsKey(mk);
        public static string Contract(State S, string mk)
        {
            var M = MK(S); int f = Ranks[1].fee; if (S.money < f) return "所持金が足りません";
            S.money -= f; Factory.Book(S, "小売・販売", -f, "市場契約費", "cost"); M.contracts[mk] = new MkContract { rank = 1, since = S.day }; return null;
        }
        public static string RankUp(State S, string mk)
        {
            var c = MK(S).contracts[mk]; int f = Ranks[c.rank + 1].fee; if (S.money < f) return "所持金が足りません";
            S.money -= f; Factory.Book(S, "小売・販売", -f, "市場ランクアップ", "cost"); c.rank++; return null;
        }
        public static string Ad(State S, string media, string brand, int days, string mk, string age, string pref)
        {
            var v = Media.First(m => m.k == media); int d = Math.Max(1, days); int c = v.cost * d; if (S.money < c) return "所持金が足りません";
            S.money -= c; Factory.Book(S, "ブランド", -c, $"広告：{v.name}", "sell"); var B = Brands(S).First(x => x.id == brand); B.aware = Clamp(B.aware + v.power * 8 * Math.Sqrt(d), 0, 100);
            MK(S).ads.Add(new MkAd { id = ++S.uidc, media = media, brand = B.id, from = S.day, until = S.day + d - 1, mk = mk, age = age ?? v.age, pref = pref, power = v.power, cost = c }); return null;
        }
        public static double AdSales(State S, int from, int until, string brand)
        {
            double s = 0; var M = MK(S);
            foreach (var kv in M.stats) { int d = int.Parse(kv.Key); if (d >= from && d <= until) foreach (var st in kv.Value) { var L = M.list.FirstOrDefault(l => l.key == st.Key); if (brand == null || L == null || L.brand == brand) s += st.Value.rev; } }
            return s;
        }
        public static string StartPromo(State S, string type, string brand, string mk, double v, int days)
        {
            var M = MK(S); int d = Math.Max(1, days);
            if (type == "sample") { int c = 300 * d; if (S.money < c) return "所持金が足りません"; S.money -= c; Factory.Book(S, "ブランド", -c, "試食・サンプル配布", "sell"); }
            double prev = M.stats.Where(kv => int.Parse(kv.Key) >= S.day - 7 && int.Parse(kv.Key) < S.day).Sum(kv => kv.Value.Values.Sum(x => x.rev)) / 7;
            M.promos.Add(new MkPromo { id = ++S.uidc, type = type, brand = brand, mk = mk, v = v, from = S.day, until = S.day + d - 1, @base = Rnd(prev) }); return null;
        }

        // ---------- 保存 ----------
        public static string ToJson(State S) => S.mkt == null ? "null" : Ser.To(S.mkt);
        public static void FromJson(State S, object o) { S.mkt = o != null && J.O(o) != null ? Ser.From<MarketState>(o) : null; }
    }
}
