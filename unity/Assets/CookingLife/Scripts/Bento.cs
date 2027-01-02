using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace CookingLife
{
    public class BentoBox { public int uid; public string name, box; public int score, price, W, day; public List<string> items = new List<string>(); public List<int> hues = new List<int>(); public List<string> types = new List<string>(); }
    public class BentoOrder { public int day, n, due; public string who, kind; }
    public class BentoState { public List<BentoBox> shelf = new List<BentoBox>(); public int made, sold, done, orderDay; public BentoOrder order; }

    /// <summary>お弁当・テイクアウト（ブラウザ版 bento.js）。数値は仮</summary>
    public static class Bento
    {
        public class Box { public string key, name; public int slots, target; }
        public static readonly Box[] Boxes = { new Box { key = "s", name = "小", slots = 2, target = 350 }, new Box { key = "m", name = "中", slots = 3, target = 500 }, new Box { key = "l", name = "大", slots = 4, target = 700 } };
        public static Box BoxOf(string k) => Boxes.First(b => b.key == k);
        public const int Shelf = 6, LunchA = 660, LunchB = 840; public const double SellP = .03;
        static readonly (string id, double amt, string name)[] Ready = { ("rice", 150, "ご飯"), ("umeboshi", 1, "梅干し") };
        static readonly string[] Staple = { "米", "麺類", "パン", "生地・皮" };
        static readonly string[] Main = { "卵", "牛肉", "豚肉", "鶏肉", "その他の肉", "魚介類", "肉の加工品", "牛ホルモン", "豚ホルモン", "鶏ホルモン", "ジビエ・その他の肉", "マグロ", "鮭", "魚（切り身）", "ふぐ", "カニ", "イカ", "ホタテ", "うなぎ", "丸ごと・ブロック", "豆類" };
        static readonly string[] Side = { "野菜", "香味野菜", "キノコ", "海藻", "漬物", "果物", "ハーブ" };
        public static readonly Dictionary<string, string> TName = new Dictionary<string, string> { { "staple", "主食" }, { "main", "主菜" }, { "side", "副菜" } };

        public static BentoState St(State S) { if (S.bento == null) S.bento = new BentoState(); return S.bento; }
        public static bool Has(State S, string box) => box == "m" || (box == "s" ? S.tools.Contains("bentoS") : S.tools.Contains("bentoL"));

        public class Cand { public string k, kind, id, name; public int uid, score; public double amt, w; public Dictionary<string, double> comp; }
        /// <summary>詰められるもの（冷蔵庫の作り置き料理・ご飯など）</summary>
        public static List<Cand> Cands(State S)
        {
            var o = new List<Cand>();
            foreach (var l in S.inv) if (l.dish != null && l.fresh >= 25) o.Add(new Cand { k = "d" + l.uid, kind = "dish", uid = l.uid, name = l.dishName ?? "料理", w = l.dish.w, score = l.dishScore >= 0 ? l.dishScore : 50, comp = new Dictionary<string, double>(l.dish.comp) });
            foreach (var (id, amt, nm) in Ready)
            {
                var I = Db.I(id); if (I == null) continue;
                double have = S.inv.Where(l => l.id == id && l.dish == null && l.fresh >= 25).Sum(l => l.amt);
                double g = I.ByWeight ? amt : amt * (I.unitW > 0 ? I.unitW : 1);
                if (have >= amt * .999) o.Add(new Cand { k = "i" + id, kind = "ing", id = id, amt = amt, name = nm, w = g, score = 60, comp = new Dictionary<string, double> { { id, g } } });
            }
            return o;
        }
        static bool Skip(string k, Ing I) => I == null || I.kind == "season" || k == "water";
        /// <summary>主食・主菜・副菜のどれにあたるか</summary>
        public static List<string> Types(Dictionary<string, double> comp)
        {
            double tot = 0, gs = 0, gm = 0, gd = 0;
            foreach (var kv in comp) { var I = Db.I(kv.Key); if (Skip(kv.Key, I)) continue; tot += kv.Value; if (Staple.Contains(I.cat)) gs += kv.Value; if (Main.Contains(I.cat)) gm += kv.Value; if (Side.Contains(I.cat)) gd += kv.Value; }
            var r = new List<string>(); if (tot <= 0) return r;
            if (gs / tot >= .4) r.Add("staple"); if (gm / tot >= .25) r.Add("main"); if (gd / tot >= .3) r.Add("side"); return r;
        }
        /// <summary>色のなかま（0〜5：色相、6：白っぽい、7：黒っぽい）</summary>
        public static int Hue(Dictionary<string, double> comp)
        {
            Ing best = null; double bw = 0;
            foreach (var kv in comp) { var I = Db.I(kv.Key); if (Skip(kv.Key, I)) continue; if (kv.Value > bw) { bw = kv.Value; best = I; } }
            string hex = !string.IsNullOrEmpty(best?.col) ? best.col : "#cccccc"; int n = int.Parse(hex.Substring(1), NumberStyles.HexNumber);
            double r = (n >> 16 & 255) / 255.0, g = (n >> 8 & 255) / 255.0, b = (n & 255) / 255.0;
            double mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b)), L = (mx + mn) / 2, d = mx - mn;
            if (L > .85 || (d < .12 && L > .55)) return 6; if (L < .2 || d < .12) return 7;
            double h = mx == r ? ((g - b) / d) % 6 : mx == g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360;
            return (int)Math.Floor(h / 60) % 6;
        }
        public class Score { public int total, combo, color, amount, hues; public double avg, W; public List<string> types = new List<string>(); }
        public static Score Calc(List<Cand> items, string box)
        {
            var s = new Score(); if (items.Count == 0) return s;
            s.avg = items.Average(x => (double)x.score);
            s.types = items.SelectMany(x => Types(x.comp)).Distinct().ToList();
            s.combo = new[] { 0, 5, 14, 25 }[Math.Min(3, s.types.Count)];
            s.hues = items.Select(x => Hue(x.comp)).Distinct().Count(); s.color = Math.Min(10, Math.Max(0, (s.hues - 1) * 4));
            s.W = items.Sum(x => x.w); double ratio = s.W / BoxOf(box).target;
            s.amount = ratio >= .8 && ratio <= 1.25 ? 5 : ratio >= .6 && ratio <= 1.5 ? 2 : 0;
            s.total = (int)Math.Max(0, Math.Min(100, Math.Round(s.avg * .6 + s.combo + s.color + s.amount, MidpointRounding.AwayFromZero)));
            return s;
        }
        public static int Price(int score, double W) => (int)Math.Max(400, Math.Round((200 + score * 8 + W * .6) / 50, MidpointRounding.AwayFromZero) * 50);

        /// <summary>弁当箱に詰めて棚に並べる。だめなときは理由を返す</summary>
        public static string Pack(State S, string box, List<Cand> items, string name, out BentoBox made)
        {
            made = null; var B = St(S);
            if (B.shelf.Count >= Shelf) return $"お弁当棚がいっぱいです（{Shelf}個まで）";
            if (items.Count < 2) return "2品以上詰めよう";
            var sc = Calc(items, box);
            foreach (var x in items) { if (x.kind == "dish") S.inv.RemoveAll(l => l.uid == x.uid); else S.InvTake(x.id, x.amt); }
            made = new BentoBox { uid = Kitchen.NewId(), name = string.IsNullOrWhiteSpace(name) ? BoxOf(box).name + "弁当" : name.Trim(), box = box, score = sc.total, price = Price(sc.total, sc.W), W = (int)Math.Round(sc.W, MidpointRounding.AwayFromZero), day = S.day, items = items.Select(x => x.name).ToList(), hues = items.Select(x => Hue(x.comp)).ToList(), types = sc.types.ToList() };
            B.shelf.Add(made); B.made++;
            Diary.Note(S, "bento", $"はじめてのお弁当「{made.name}」（{sc.total}点）");
            return null;
        }
        static string SellOne(State S)
        {
            var B = St(S); if (B.shelf.Count == 0) return null; var it = B.shelf[0]; B.shelf.RemoveAt(0);
            S.money += it.price; ShopLv.XP(S, 10 + it.price / 100.0); S.rest.daySales += it.price; S.rest.total += it.price; B.sold++;
            return $"通りがかりの人が「{it.name}」を買っていった（+{State.Yen(it.price)}）";
        }
        /// <summary>配達先：会社（いつでも）・学校（平日・量が多め）・お花見（春・彩り）・運動会（秋・主食入り）。好みに合うお弁当はさらに2割増し</summary>
        public static readonly Dictionary<string, (string name, string want, string who)> Kinds = new Dictionary<string, (string, string, string)>
        {
            { "office", ("会社", "", null) }, { "school", ("学校", "量が多め（目安の重さ以上）", "近くの小学校") },
            { "hanami", ("お花見", "彩りよく（3色以上）", "町内会") }, { "undokai", ("運動会", "主食入り", "子ども会") }
        };
        public static bool Fits(string kind, BentoBox x) => kind == "school" ? x.W >= BoxOf(x.box).target : kind == "hanami" ? x.hues.Distinct().Count() >= 3 : kind == "undokai" && (x.types?.Contains("staple") ?? false);
        static readonly string[] Seasons = { "春", "夏", "秋", "冬" };
        /// <summary>テイクアウトの注文（決まった日にだけ来る）</summary>
        public static BentoOrder MakeOrder(State S, int day)
        {
            uint h = State.HashStr("bento" + day.ToString(CultureInfo.InvariantCulture)); if (h % 100 >= 45) return null;
            int n = 1 + (int)((h >> 7) % (uint)(S.rep >= 3.5 ? 3 : 2)); int due = new[] { 720, 750, 780 }[(h >> 11) % 3];
            int wd = (day - 1) % 7; string se = Seasons[((day - 1) / 30) % 4];
            var kinds = new List<string> { "office" }; if (wd < 5) kinds.Add("school"); if (se == "春") kinds.Add("hanami"); if (se == "秋") kinds.Add("undokai");
            string kind = kinds[(int)((h >> 15) % (uint)kinds.Count)];
            var ch = Rest.Chars; string who = Kinds[kind].who ?? (ch.Length > 0 ? ch[(h >> 3) % (uint)ch.Length].name : "お客さん");
            return new BentoOrder { day = day, n = kind == "office" ? n : n + 1, due = due, who = who, kind = kind };
        }
        /// <summary>渡すお弁当（好みに合うものから）と、もらえるお金</summary>
        public static (List<int> idx, int pay, int fit) DeliverPlan(BentoState B, BentoOrder o)
        {
            string k = o.kind ?? "office";
            var idx = Enumerable.Range(0, B.shelf.Count).OrderBy(i => Fits(k, B.shelf[i]) ? 0 : 1).ThenBy(i => i).Take(o.n).ToList();
            double sum = idx.Sum(i => B.shelf[i].price * (1.2 + (Fits(k, B.shelf[i]) ? .2 : 0)));
            return (idx, (int)(Math.Round(sum / 10, MidpointRounding.AwayFromZero) * 10), idx.Count(i => Fits(k, B.shelf[i])));
        }
        public static string Deliver(State S)
        {
            var B = St(S); var o = B.order; if (o == null) return null;
            if (B.shelf.Count < o.n) return $"お弁当が足りません（あと{o.n - B.shelf.Count}個）";
            var P = DeliverPlan(B, o); B.shelf = B.shelf.Where((x, i) => !P.idx.Contains(i)).ToList();
            S.money += P.pay; ShopLv.XP(S, 10 + P.pay / 100.0); S.rest.daySales += P.pay; S.rep = Math.Min(5, S.rep + .03 + (P.fit == o.n && o.kind != "office" ? .02 : 0)); B.sold += o.n; B.order = null; B.done++;
            return $"{o.who}にお弁当を{o.n}つ渡した（+{State.Yen(P.pay)}{(P.fit > 0 ? $"・好みに合ったもの{P.fit}つ" : "")}・評判が少し上がった）";
        }
        public static string Clock(int m) => $"{m / 60}:{m % 60:00}";

        static int lastMin = -1, lastDay = -1;
        public static void Reset() { lastMin = -1; lastDay = -1; }
        /// <summary>毎フレーム：日が変わったら片付け・注文、お昼は売れる。出す知らせを返す</summary>
        public static List<string> Tick(State S, Random rnd)
        {
            var msgs = new List<string>(); var B = St(S);
            if (B.orderDay != S.day)
            {
                bool quiet = B.orderDay == 0 || lastDay < 0; B.orderDay = S.day;
                int old = B.shelf.RemoveAll(x => x.day < S.day); if (old > 0 && !quiet) msgs.Add($"売れ残ったお弁当 {old}個を片付けた");
                B.order = MakeOrder(S, S.day); if (B.order != null && !quiet) msgs.Add($"テイクアウトの注文：{B.order.who}「お弁当を{B.order.n}つ、{Clock(B.order.due)}までに」" + (B.order.kind != null && Kinds[B.order.kind].want != "" ? $"（{Kinds[B.order.kind].want}）" : ""));
                lastMin = S.min; lastDay = S.day; return msgs;
            }
            if (lastDay != S.day) { lastMin = S.min; lastDay = S.day; return msgs; }
            if (lastMin == S.min) return msgs;
            int pm = lastMin; lastMin = S.min; if (S.min < pm) return msgs;
            if (B.order != null && B.order.day == S.day && S.min > B.order.due) { msgs.Add($"{B.order.who}の注文（お弁当{B.order.n}つ）に間に合わなかった"); B.order = null; }
            int a = Math.Max(pm, LunchA), b = Math.Min(S.min, LunchB);
            for (int m = a; m < b && B.shelf.Count > 0; m++) { if (B.order != null && B.shelf.Count <= B.order.n) break; if (rnd.NextDouble() < SellP) msgs.Add(SellOne(S)); }
            return msgs;
        }
    }
}
