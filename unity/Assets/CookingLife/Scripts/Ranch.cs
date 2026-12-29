// 牧場・養殖場（ブラウザ版 ranch.js の ranchDay・aquaDay・搾乳・集卵・食肉加工・収穫・乳製品と、produi.js の なでる・養蜂・羊毛・おまかせ）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    public class Feed { public string id, name, note; public int price; public double[] n; public string[] forSp; }
    public class Breed { public string id, name, milkId; public int price; public double gr, maxW, milk, fat, tender, egg, yolk, wool; }
    public class RSpecies { public string id, name, house, feed; public int[] stages; public double ration, w0; public int gest, litter, meatStage, life; public bool milk, egg, wool, quail; public List<Breed> breeds = new List<Breed>(); public Breed B(string k) => breeds.FirstOrDefault(b => b.id == k); }
    public class RFacDef { public string id, name, note; public int price, cap, up; public bool opt; }
    public class AqSp { public string id, name, type, water, feed, need, outId, unit, note; public string[] fac, seasons; public double[] temp; public int days, seed, breed; public double w0, tw, price, o2need, dens, dry; public bool molt, perW; }
    public class AqFacDef { public string id, name, water, note; public int price, cap; public bool land, filter; }
    public class AqUpDef { public string id, name, note; public int price; }

    public class Sick { public string name; public int day; }
    public class Preg { public int due, sire; public string breed; public double gm; }
    public class AHist { public int day, h, fed, graze; public double w; public string feed; }
    public class Animal
    {
        public int id, age, born, gen, fedDay, waterDay, grazeDay, petDay, eggPend, days; public string sp, breed, sex, lastFeed, nick;
        public double w, health, stress, gm, pm, mq, cost, buyCost, milkPend, wool, fatAcc; public Sick sick; public Preg preg; public List<AHist> hist = new List<AHist>(); public int[] parents;
    }
    public class RFac { public int lv = 1, clean; public double dirt; }
    public class RanchState { public Dictionary<string, RFac> fac = new Dictionary<string, RFac>(); public List<Animal> animals = new List<Animal>(); public Dictionary<string, double> feed = new Dictionary<string, double>(); public double honey; }
    public class AqLot { public string no, sp, lastFeed; public int count, age, age0, start, seedOwn, fedDay, dead, sold, notifiedDay; public double w, health, gm, cost, qAcc, fatAcc; public List<double[]> hist = new List<double[]>(); }
    public class AqFac { public int id, bought, wqDay; public string type; public Dictionary<string, int> up = new Dictionary<string, int>(); public double? T; public double wq, o2; public AqLot lot; public int Up(string k) => up.TryGetValue(k, out var v) ? v : 0; }
    public class AquaState { public List<AqFac> facs = new List<AqFac>(); public Dictionary<string, double> feed = new Dictionary<string, double>(); public HashSet<string> extra = new HashSet<string>(); public Dictionary<string, int> seedStock = new Dictionary<string, int>(); public int lvShown = 1; }
    public class ProdRec { public int day, q; public string kind, name, qty, feed, info, lot; public int? cost; }
    public class Proc { public string outId; public int amt, q, ready; }

    public static class Ranch
    {
        public static readonly Dictionary<string, Feed> Feeds = new Dictionary<string, Feed>();
        public static readonly Dictionary<string, double[]> Need = new Dictionary<string, double[]>();
        public static readonly Dictionary<string, RSpecies> Sp = new Dictionary<string, RSpecies>();
        public static readonly Dictionary<string, RFacDef> Fac = new Dictionary<string, RFacDef>();
        public static readonly Dictionary<string, AqSp> Aq = new Dictionary<string, AqSp>();
        public static readonly Dictionary<string, AqFacDef> AqF = new Dictionary<string, AqFacDef>();
        public static readonly Dictionary<string, AqUpDef> AqUp = new Dictionary<string, AqUpDef>();
        public static readonly Dictionary<string, AqUpDef> AqExtra = new Dictionary<string, AqUpDef>();
        public static readonly Dictionary<string, double> SeaT = new Dictionary<string, double>(), PondT = new Dictionary<string, double>();
        public static readonly Dictionary<string, string> Art = new Dictionary<string, string>();
        public static string[] StageN = { "幼齢期", "育成期", "成熟期", "生産期", "高齢期" };
        public static readonly string[] Houses = { "cowshed", "pigsty", "henhouse", "sheepfold" };
        static readonly string[] GrazeSp = { "cattle", "sheep", "goat", "pig", "chicken", "duck" };

        static double R() => Rest.Random01();
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double Lerp(double a, double b, double t) => a + (b - a) * t;
        static double Rd(double v) => Math.Round(v, MidpointRounding.AwayFromZero);
        public static double R1(double v) => Math.Round(v * 10, MidpointRounding.AwayFromZero) / 10;
        static double G(Dictionary<string, double> d, string k) => k != null && d.TryGetValue(k, out var v) ? v : 0;
        static double[] Arr(object o) => J.L(o).Select(v => v is double d ? d : 0).ToArray();
        static string[] Strs(object o) => J.L(o).Select(J.Str).ToArray();
        public static string Num(double v) => v.ToString(CultureInfo.InvariantCulture);   // JS の数の書き方

        public static void Load(object root)
        {
            var o = J.G(root, "ranch"); if (o == null) return;
            Feeds.Clear(); Need.Clear(); Sp.Clear(); Fac.Clear(); Aq.Clear(); AqF.Clear(); AqUp.Clear(); AqExtra.Clear(); SeaT.Clear(); PondT.Clear(); Art.Clear();
            foreach (var kv in J.O(J.G(o, "feeds"))) Feeds[kv.Key] = new Feed { id = kv.Key, name = J.S(kv.Value, "name"), note = J.S(kv.Value, "note"), price = J.I(kv.Value, "price"), n = Arr(J.G(kv.Value, "n")), forSp = Strs(J.G(kv.Value, "for")) };
            foreach (var kv in J.O(J.G(o, "rfNeed"))) Need[kv.Key] = Arr(kv.Value);
            foreach (var kv in J.O(J.G(o, "rsp")))
            {
                var x = kv.Value; var s = new RSpecies { id = kv.Key, name = J.S(x, "name"), house = J.S(x, "house"), feed = J.S(x, "feed"), stages = Arr(J.G(x, "stages")).Select(v => (int)v).ToArray(), ration = J.D(x, "ration"), w0 = J.D(x, "w0"), gest = J.I(x, "gest"), litter = J.I(x, "litter"), meatStage = J.I(x, "meatStage"), life = J.I(x, "life"), milk = J.B(x, "milk"), egg = J.B(x, "egg"), wool = J.B(x, "wool"), quail = J.B(x, "quail") };
                foreach (var b in J.O(J.G(x, "breeds"))) s.breeds.Add(new Breed { id = b.Key, name = J.S(b.Value, "name"), milkId = J.S(b.Value, "milkId", null), price = J.I(b.Value, "price"), gr = J.D(b.Value, "gr"), maxW = J.D(b.Value, "maxW"), milk = J.D(b.Value, "milk"), fat = J.D(b.Value, "fat"), tender = J.D(b.Value, "tender"), egg = J.D(b.Value, "egg"), yolk = J.D(b.Value, "yolk"), wool = J.D(b.Value, "wool") });
                Sp[kv.Key] = s;
            }
            foreach (var kv in J.O(J.G(o, "rfac"))) Fac[kv.Key] = new RFacDef { id = kv.Key, name = J.S(kv.Value, "name"), note = J.S(kv.Value, "note", ""), price = J.I(kv.Value, "price"), cap = J.I(kv.Value, "cap"), up = J.I(kv.Value, "up"), opt = J.B(kv.Value, "opt") };
            var sn = J.L(J.G(o, "stageN")); if (sn.Count == 5) StageN = sn.Select(J.Str).ToArray();
            foreach (var kv in J.O(J.G(o, "aqs")))
            {
                var x = kv.Value;
                Aq[kv.Key] = new AqSp { id = kv.Key, name = J.S(x, "name"), type = J.S(x, "type"), water = J.S(x, "water"), feed = J.S(x, "feed", null), need = J.S(x, "need", null), outId = J.S(x, "out"), unit = J.S(x, "unit"), note = J.S(x, "note"), fac = Strs(J.G(x, "fac")), seasons = J.G(x, "seasons") != null ? Strs(J.G(x, "seasons")) : null, temp = Arr(J.G(x, "temp")), days = J.I(x, "days"), seed = J.I(x, "seed"), breed = J.I(x, "breed"), w0 = J.D(x, "w0"), tw = J.D(x, "tw"), price = J.D(x, "price"), o2need = J.D(x, "o2need"), dens = J.D(x, "dens"), dry = J.D(x, "dry"), molt = J.B(x, "molt"), perW = J.B(x, "perW") };
            }
            foreach (var kv in J.O(J.G(o, "aqf"))) AqF[kv.Key] = new AqFacDef { id = kv.Key, name = J.S(kv.Value, "name"), water = J.S(kv.Value, "water"), note = J.S(kv.Value, "note"), price = J.I(kv.Value, "price"), cap = J.I(kv.Value, "cap"), land = J.B(kv.Value, "land"), filter = J.B(kv.Value, "filter") };
            foreach (var kv in J.O(J.G(o, "aqUp"))) AqUp[kv.Key] = new AqUpDef { id = kv.Key, name = J.S(kv.Value, "name"), note = J.S(kv.Value, "note"), price = J.I(kv.Value, "price") };
            foreach (var kv in J.O(J.G(o, "aqExtra"))) AqExtra[kv.Key] = new AqUpDef { id = kv.Key, name = J.S(kv.Value, "name"), note = J.S(kv.Value, "note"), price = J.I(kv.Value, "price") };
            foreach (var kv in J.O(J.G(o, "seaT"))) SeaT[kv.Key] = (double)kv.Value;
            foreach (var kv in J.O(J.G(o, "pondT"))) PondT[kv.Key] = (double)kv.Value;
            if (J.O(J.G(o, "art")) != null) foreach (var kv in J.O(J.G(o, "art"))) Art[kv.Key] = J.Str(kv.Value);
        }

        // ================= 牧場 =================
        public static double FeedMatch(string feedId, double[] need)
        {
            if (feedId == null || !Feeds.TryGetValue(feedId, out var F)) return .5; double d = 0;
            for (int i = 0; i < 5; i++) d += Math.Abs(F.n[i] - need[i]);
            return Clamp(1.15 - d * .32, .45, 1.12);
        }
        public static double FeedCap(State S) => S.ranch.fac.ContainsKey("feedstore") ? 1000 : 200;
        public static double FeedStock(Dictionary<string, double> st) => st.Where(kv => kv.Key != "grass").Sum(kv => kv.Value);
        public static int HouseCap(State S, string h) { if (!S.ranch.fac.TryGetValue(h, out var F)) return 0; return (int)(Fac[h].cap * (1 + (F.lv - 1) * .5)); }
        public static int HouseCount(State S, string h) => S.ranch.animals.Count(a => Sp[a.sp].house == h);
        public static int StageOf(Animal a) { var st = Sp[a.sp].stages; int s = 0; for (int i = 0; i < st.Length; i++) if (a.age >= st[i]) s = i; return s; }
        public static string Name(Animal a) => !string.IsNullOrEmpty(a.nick) ? a.nick : $"{Sp[a.sp].B(a.breed).name}#{(a.id.ToString().Length > 3 ? a.id.ToString().Substring(a.id.ToString().Length - 3) : a.id.ToString())}";
        public static string WFmt(double kg) => kg >= 10 ? $"{Rd(kg)}kg" : kg >= 1 ? $"{Num(R1(kg))}kg" : $"{Rd(kg * 1000)}g";
        public static bool Has(State S, string k) => S.ranch.fac.ContainsKey(k);
        public static void Log(State S, ProdRec r) { r.day = S.day; S.prod.Insert(0, r); if (S.prod.Count > 120) S.prod.RemoveRange(120, S.prod.Count - 120); }
        static double Stress0(Animal a) => a.stress != 0 ? a.stress : 10;   // ブラウザ版 (a.stress || 10)

        /// <summary>一日の終わりの牧場（ブラウザ版 ranchDay と produi.js の上書き）。お知らせを返す</summary>
        public static List<string> Day(State S)
        {
            var R0 = S.ranch;
            foreach (var a in R0.animals) if (a.petDay == S.day) a.stress = Math.Max(0, a.stress - 10);
            var notes = DayCore(S);
            if (R0.fac.TryGetValue("beehive", out var bh)) R0.honey = Math.Min(600, R0.honey + new Dictionary<string, double> { { "春", 70 }, { "夏", 90 }, { "秋", 45 }, { "冬", 10 } }[S.Season] * (bh.lv != 0 ? bh.lv : 1) * (S.Weather == "雨" ? .5 : 1));
            return notes;
        }
        static List<string> DayCore(State S)
        {
            var Rs = S.ranch; var notes = new List<string>(); if (Rs.animals.Count == 0) return notes;
            bool rain = S.Weather == "雨";
            var staff = S.staff.Where(s => s.assign == "ranch" && s.fatigue < 90).ToList();
            double skill = staff.Count > 0 ? staff.Max(s => s.husb != 0 ? s.husb : 4) : 0;
            if (staff.Count > 0)
            {
                foreach (var a in Rs.animals) if (R() < .55 + skill * .045) { if (a.fedDay != S.day) FeedAnimal(S, a, true); if (a.waterDay != S.day) a.waterDay = S.day; }
                foreach (var h in Rs.fac.Keys.ToList()) if (Fac[h].cap != 0 && R() < .5 + skill * .05) Rs.fac[h].clean = S.day;
                foreach (var s in staff) { s.fatigue += 18; s.husb = Math.Min(10, (s.husb != 0 ? s.husb : 4) + .08); }
            }
            if (Has(S, "autofeeder")) foreach (var a in Rs.animals) if (a.fedDay != S.day) FeedAnimal(S, a, true);
            foreach (var h in Rs.fac.Keys.ToList())
            {
                var F = Rs.fac[h]; if (Fac[h].cap == 0) continue;
                if (F.clean == S.day || Has(S, "hygiene")) F.dirt = Math.Max(0, F.dirt - (Has(S, "hygiene") ? 25 : 40));
                else F.dirt = Math.Min(100, F.dirt + 12 + HouseCount(S, h) / (double)Math.Max(1, HouseCap(S, h)) * 8);
            }
            var born = new List<Animal>();
            foreach (var a in Rs.animals.ToList())
            {
                var T = Sp[a.sp]; var B = T.B(a.breed); double dirt = Rs.fac.TryGetValue(T.house, out var F) ? F.dirt : 50;
                bool fed = a.fedDay == S.day;
                bool water = a.waterDay == S.day || Has(S, "autowater") || rain && a.grazeDay == S.day;
                bool graze = a.grazeDay == S.day && Has(S, "pasture") && !rain && GrazeSp.Contains(a.sp);
                double dens = HouseCount(S, T.house) / (double)Math.Max(1, HouseCap(S, T.house));
                bool grassFed = !fed && graze && (a.sp == "cattle" || a.sp == "sheep" || a.sp == "goat"); if (grassFed) fed = true;
                double nut = fed ? FeedMatch(grassFed ? "grass" : (a.lastFeed ?? T.feed), Need[a.sp]) : .25;
                a.stress = Clamp(Stress0(a) * .8 + 2 + (dens > 1 ? 15 : dens > .85 ? 4 : 0) + (fed ? 0 : 10) + (water ? 0 : 12) + (dirt > 60 ? 8 : 0) - (graze ? 14 : 0) + (S.Weather == "晴れ" && S.Season == "夏" && !graze ? 3 : 0), 0, 100);
                double dh = (fed ? 1.5 : -4) + (water ? 1 : -5) + (dirt > 60 ? -4 : 1) + (a.stress > 55 ? -4 : 0) + (graze ? 2 : 0) + (nut > .95 ? 1 : nut < .7 ? -2 : 0);
                if (a.sick != null) dh -= 3;
                a.health = Clamp(a.health + dh, a.sick != null ? 0 : 15, 100);
                if (a.sick == null && R() < (a.health < 40 ? .06 : a.health < 60 ? .02 : .004) * (dirt > 60 ? 2 : 1) * (dens > 1 ? 1.6 : 1) * (Has(S, "vetroom") ? .6 : 1))
                { a.sick = new Sick { name = new[] { "下痢", "風邪（呼吸器）", "皮膚炎", "食欲不振" }[(int)(R() * 4)], day = S.day }; notes.Add($"{Name(a)}が病気（{a.sick.name}）"); }
                if (a.health <= 0) { Rs.animals.Remove(a); notes.Add($"{Name(a)}が死んでしまった…"); Log(S, new ProdRec { kind = "death", name = Name(a), info = "健康0" }); continue; }
                a.age++;
                int st = StageOf(a); double k = 4.2 / (T.stages[3] != 0 ? T.stages[3] : 20);
                double env = Clamp(1 - a.stress / 220 - (dirt > 60 ? .08 : 0) - (dens > 1 ? (dens - 1) * .5 : 0), .4, 1.05);
                double g = k * (B.maxW - a.w) * nut * Lerp(.35, 1.05, a.health / 100) * env * B.gr * a.gm * (st >= 4 ? .2 : 1);
                a.w = Math.Max(a.w, a.w + g);
                var FF = Feeds[a.lastFeed ?? T.feed];
                a.fatAcc += fed ? FF.n[2] : 0; a.days++;
                a.cost += fed ? FF.price * T.ration : 0;
                double prodF = (st == 3 ? 1 : st == 4 ? .55 : 0) * Lerp(.3, 1.05, a.health / 100) * nut * env;
                if (T.milk && a.sex == "♀" && B.milk != 0 && st >= 3) { double ml = Rd(B.milk * (a.sp == "cattle" ? 2200 : 700) * prodF * (Has(S, "milker") ? 1.1 : 1) * a.pm); a.milkPend = Math.Min(a.milkPend + ml, ml * 3); }
                if (T.egg && a.sex == "♀" && st >= 2 && R() < B.egg * prodF * (a.lastFeed == "layer" ? 1.12 : 1) * a.pm) a.eggPend = Math.Min(a.eggPend + 1, 6);
                if (T.wool && st >= 2) a.wool = Math.Min(10, a.wool + .5 * (B.wool != 0 ? B.wool : 1));
                if (a.preg != null && a.preg.due <= S.day)
                {
                    int n = (int)Math.Max(1, Rd(T.litter * (.6 + R() * .7)));
                    int room = HouseCap(S, T.house) - HouseCount(S, T.house) - born.Count(b => Sp[b.sp].house == T.house);
                    int made = Math.Min(n, Math.Max(0, room));
                    for (int i = 0; i < made; i++)
                    {
                        double gm = Clamp((a.gm + (a.preg.gm != 0 ? a.preg.gm : 1)) / 2 * (1 + (R() - .5) * .12), .8, 1.25);
                        var c = MakeAnimal(S, a.sp, a.preg.breed ?? a.breed); c.age = 0; c.w = T.w0; c.gm = gm; c.parents = new[] { a.id, a.preg.sire }; c.gen = a.gen + 1; born.Add(c);
                    }
                    notes.Add($"{Name(a)}に子が{made}頭（羽）生まれた{(room < n ? "（舎が満員で一部は里親へ）" : "")}"); a.preg = null;
                }
                var lf = a.lastFeed ?? "-";
                a.hist.Add(new AHist { day = S.day, w = R1(a.w), h = (int)Rd(a.health), feed = lf.Length > 4 ? lf.Substring(0, 4) : lf, fed = fed ? 1 : 0, graze = graze ? 1 : 0 }); if (a.hist.Count > 40) a.hist.RemoveAt(0);
                if (st == 4 && R() < .03 && a.age > T.life) { notes.Add($"{Name(a)}が老衰で亡くなった"); Rs.animals.Remove(a); }
            }
            Rs.animals.AddRange(born);
            if (Has(S, "milker") || staff.Count > 0) CollectMilk(S, true);
            if (Has(S, "eggbelt") || staff.Count > 0) CollectEggs(S, true);
            if (Has(S, "pasture")) Rs.feed["grass"] = Math.Min(120, G(Rs.feed, "grass") + 20);
            return notes;
        }

        public static Animal MakeAnimal(State S, string sp, string breed)
        {
            var T = Sp[sp];
            var a = new Animal { id = ++S.uidc, sp = sp, breed = breed };
            a.sex = R() < .5 ? "♀" : "♂"; a.age = T.stages[1]; a.w = T.w0 * 4; a.health = 85; a.stress = 15;
            a.gm = Clamp(1 + (R() - .5) * .2, .85, 1.15); a.pm = Clamp(1 + (R() - .5) * .25, .8, 1.2); a.mq = Clamp(1 + (R() - .5) * .2, .85, 1.15);
            a.lastFeed = T.feed; a.born = S.day; return a;
        }
        public static string FeedAnimal(State S, Animal a, bool auto, out bool ok)
        {
            var Rs = S.ranch; var T = Sp[a.sp]; var f = a.lastFeed ?? T.feed; double need = T.ration; ok = false;
            if (f == "grass" && Has(S, "pasture") && a.grazeDay == S.day) { a.fedDay = S.day; ok = true; return null; }
            if (G(Rs.feed, f) < need) return auto ? null : $"{Feeds[f].name}の在庫が足りません（飼料を買う）";
            Rs.feed[f] = G(Rs.feed, f) - need; a.fedDay = S.day; ok = true; return null;
        }
        public static bool FeedAnimal(State S, Animal a, bool auto) { FeedAnimal(S, a, auto, out var ok); return ok; }

        public static string CollectMilk(State S, bool auto)
        {
            var Rs = S.ranch; var tot = new Dictionary<string, double>(); int cnt = 0;
            foreach (var a in Rs.animals) if (a.milkPend > 0)
            {
                var B = Sp[a.sp].B(a.breed); var id = B.milkId; var I = Db.I(id);
                int q = (int)Clamp(Rd(1 + a.health / 28 + (a.stress < 30 ? .5 : 0) + (Has(S, "milker") ? .3 : 0)), 1, 5);
                double fatPct = R1(I.milkFat * (1 + (Feeds[a.lastFeed].n[2] - .3) * .2) * a.mq);
                Parts.NextInd = new Ind { no = $"M-{a.id}", breed = B.name, grade = $"乳脂肪{Num(fatPct)}%", origin = "自家牧場", fatMul = fatPct / I.milkFat, tenderMul = 1, sex = "♀", day = S.day, farm = true, feed = Feeds[a.lastFeed ?? "hay"].name };
                S.InvAdd(id, Rd(a.milkPend), q, 100, "fridge"); Parts.NextInd = null;
                tot[id] = G(tot, id) + a.milkPend; cnt++; a.milkPend = 0;
            }
            if (cnt == 0) return auto ? null : "搾乳できる乳がありません";
            foreach (var kv in tot) Log(S, new ProdRec { kind = "milk", name = Db.I(kv.Key).name, qty = $"{Rd(kv.Value)}ml" });
            if (auto) return null;
            S.min += 15 + cnt * 5; var m = S.AddSpec("ranch", 3 + cnt);
            return "搾乳：" + string.Join("、", tot.Select(kv => $"{Db.I(kv.Key).name} {Rd(kv.Value)}ml")) + (m != null ? "\n" + m : "");
        }
        public static string CollectEggs(State S, bool auto)
        {
            var Rs = S.ranch; int n = 0, nq = 0;
            foreach (var a in Rs.animals) if (a.eggPend > 0)
            {
                var T = Sp[a.sp]; var B = T.B(a.breed);
                int q = (int)Clamp(Rd(1 + a.health / 30 + (a.lastFeed == "layer" ? .6 : 0) + (B.yolk > 1.1 ? .6 : 0)), 1, 5);
                Parts.NextInd = new Ind { no = $"E-{a.id}-{S.day}", breed = B.name, grade = $"卵黄{Rd(B.yolk * 100)}", origin = "自家牧場", fatMul = B.yolk, tenderMul = 1, yolk = B.yolk * (a.lastFeed == "layer" ? 1.05 : 1), sex = "♀", day = S.day, farm = true, feed = Feeds[a.lastFeed ?? "mix"].name };
                S.InvAdd(T.quail ? "uzura_egg" : "egg", a.eggPend, q, 100, "fridge"); Parts.NextInd = null;
                if (T.quail) nq += a.eggPend; else n += a.eggPend; a.eggPend = 0;
            }
            if (n == 0 && nq == 0) return auto ? null : "集める卵がありません";
            Log(S, new ProdRec { kind = "egg", name = "卵", qty = $"{n}個{(nq > 0 ? $"・うずら{nq}個" : "")}" });
            if (auto) return null;
            S.min += 10; var m = S.AddSpec("ranch", 2);
            return $"集卵：卵 {n}個{(nq > 0 ? $"・うずらの卵 {nq}個" : "")}" + (m != null ? "\n" + m : "");
        }
        public static string CollectHoney(State S, bool auto)
        {
            var Rs = S.ranch; int g = (int)Rd(Rs.honey); if (g < 1) return auto ? null : "ハチミツはまだ溜まっていません";
            Parts.NextInd = new Ind { no = $"H-{S.day}", breed = $"{S.Season}の百花蜜", grade = "—", origin = "自家牧場", fatMul = 1, tenderMul = 1, sex = "—", day = S.day, farm = true };
            S.InvAdd("honey", g, 4, 100, "room"); Parts.NextInd = null; Rs.honey = 0; Log(S, new ProdRec { kind = "egg", name = "ハチミツ", qty = $"{g}g" });
            if (auto) return null;
            S.min += 15; var m = S.AddSpec("ranch", 2); return $"ハチミツ {g}g を採った" + (m != null ? "\n" + m : "");
        }
        public static string ShearAll(State S)
        {
            int v = 0, n = 0; foreach (var a in S.ranch.animals) if (Sp[a.sp].wool && a.wool >= 3) { v += (int)Rd(a.wool * 800); a.wool = 0; n++; }
            if (n == 0) return "刈れる羊毛がありません";
            S.money += v; S.min += n * 10; Log(S, new ProdRec { kind = "meat", name = "羊毛", qty = $"{n}頭分", info = $"販売 {State.Yen(v)}" });
            return $"羊毛を{n}頭分刈って販売 {State.Yen(v)}";
        }
        public class MeatResult { public List<string> outs = new List<string>(); public int sale, fee, q; public Ind ind; }
        /// <summary>食肉加工（ブラウザ版 slaughter）</summary>
        public static MeatResult Slaughter(State S, Animal a)
        {
            var Rs = S.ranch; var T = Sp[a.sp]; var B = T.B(a.breed);
            double fatAvg = a.fatAcc / Math.Max(1, a.days != 0 ? a.days : 1);
            double fatMul = Clamp(B.fat * (.75 + fatAvg * .6) * (a.w / B.maxW > .8 ? 1.05 : .9), .6, 1.6);
            double tenderMul = Clamp(B.tender * (1 - Stress0(a) / 300) * (StageOf(a) >= 4 ? .88 : 1) * Lerp(.9, 1.04, a.health / 100), .75, 1.15);
            int bms = (int)Clamp(Rd(fatMul * 6 - 3), 1, 12);
            string grade = a.sp == "cattle" ? (fatMul > 1.35 ? "A5" : fatMul > 1.2 ? "A4" : fatMul > 1.02 ? "A3" : fatMul > .9 ? "B2" : "C2") + $" BMS{bms}" : a.sp == "pig" ? (fatMul > 1.1 ? "極上" : fatMul > .95 ? "上" : "中") : "—";
            int q = (int)Clamp(Rd(1 + a.health / 30 + (fatMul > 1.2 ? 1 : 0) + (a.stress < 25 ? .5 : 0)), 1, 5);
            var ind = new Ind { no = $"R{a.id:0000}", breed = B.name, grade = grade, origin = "自家牧場", fatMul = R1(fatMul * 100) / 100, tenderMul = Rd(tenderMul * 100) / 100, sex = a.sex, day = S.day, farm = true, days = a.age, feed = Feeds[a.lastFeed ?? T.feed].name, cost = (int)Rd(a.cost + a.buyCost) };
            var r = new MeatResult { ind = ind, q = q };
            void Add(string id, double amt) { var I = Db.I(id); if (I == null) return; Parts.NextInd = ind; S.InvAdd(id, amt, q, 100, "fridge"); Parts.NextInd = null; r.outs.Add(I.name + (I.unit == "g" ? $" {Rd(amt)}g" : $" ×{Num(amt)}")); }
            double sale = 0;
            if (a.sp == "cattle") { foreach (var k in new[] { "beef_loin", "beef_chuck", "beef_round", "beef_plate" }) Add(k, 1); Add("b_tongue", 900); Add("b_tail", 1200); Add("b_liver", 600); Add("b_harami", 700); Add("gara_beef", 3000); sale = Math.Max(0, a.w * .6 - 16) * 950 * fatMul; }
            else if (a.sp == "pig") { Add("pork_half", 1); Add("p_liver", 400); Add("p_heart", 200); Add("gara_pork", 1500); sale = Math.Max(0, a.w * .65 - 7) * 420 * fatMul; }
            else if (a.sp == "chicken") Add("chicken_full", 1);
            else if (a.sp == "duck") { Add("g_duck", Rd(a.w * 1000 * .35)); Add("gara_chicken", Rd(a.w * 1000 * .2)); }
            else if (a.sp == "sheep") { Add("g_lamb", 2500); sale = Math.Max(0, a.w * .5 - 2.5) * 1100; }
            else if (a.sp == "goat") { Add("g_goat", 2000); sale = Math.Max(0, a.w * .5 - 2) * 900; }
            else if (a.sp == "quail") r.outs.Add("（うずらは採卵用）");
            r.sale = (int)Rd(sale); r.fee = a.sp == "cattle" ? 15000 : a.sp == "pig" || a.sp == "sheep" || a.sp == "goat" ? 4000 : 300;
            S.money += r.sale - r.fee; Rs.animals.Remove(a);
            Log(S, new ProdRec { kind = "meat", name = $"{B.name}（{Name(a)}）", qty = WFmt(a.w), q = q, cost = ind.cost, feed = ind.feed, info = $"{grade}・脂{Num(ind.fatMul)}・柔{Num(ind.tenderMul)}・飼育{a.age}日" });
            S.AddSpec("ranch", 15);
            if (r.sale != 0) Factory.Book(S, "農業・畜産", r.sale - r.fee, "枝肉の卸売");   // corp.js の上書き
            return r;
        }
        /// <summary>動物を買う（ブラウザ版 buyAnimalModal の購入）</summary>
        public static string BuyAnimal(State S, string sp, string bk, string sex, bool adult)
        {
            var T = Sp[sp]; var B = T.B(bk); int price = adult ? (int)Rd(B.price * 1.6) : B.price;
            if (S.money < price) return "所持金が足りません";
            S.money -= price; var a = MakeAnimal(S, sp, bk); a.sex = sex; a.buyCost = price;
            if (adult) { a.age = T.stages[3]; a.w = B.maxW * .88; } else a.w = Lerp(T.w0, B.maxW, .12);
            if (adult && sex == "♀") { if (T.milk && B.milk != 0) a.milkPend = Rd(B.milk * (sp == "cattle" ? 2200 : 700)); if (T.egg) a.eggPend = 1; }
            S.ranch.animals.Add(a); Log(S, new ProdRec { kind = "buy", name = $"{B.name}{sex}", cost = B.price });
            return $"{B.name}（{(adult ? "成獣" : "若")}{sex}）を迎えた";
        }
        public static void CleanAll(State S) { foreach (var h in S.ranch.fac.Keys) if (Fac[h].cap != 0) { S.ranch.fac[h].clean = S.day; S.ranch.fac[h].dirt = Math.Max(0, S.ranch.fac[h].dirt - 40); } }
        public static string CareAll(State S)
        {
            int f = 0, miss = 0; foreach (var x in S.ranch.animals) { if (x.fedDay != S.day) { if (FeedAnimal(S, x, true)) f++; else miss++; } x.waterDay = S.day; }
            CleanAll(S); S.min += 20 + S.ranch.animals.Count * 2; S.AddSpec("ranch", 2 + Math.Min(8, f));
            return $"まとめて世話をした（エサやり{f}{(miss > 0 ? $"・飼料不足{miss}" : "")}）";
        }
        public static string GrazeAll(State S)
        {
            foreach (var x in S.ranch.animals) if (GrazeSp.Contains(x.sp)) x.grazeDay = S.day;
            foreach (var x in S.ranch.animals) if (x.lastFeed == "grass" && x.grazeDay == S.day) x.fedDay = S.day;
            S.min += 15; return (S.Weather == "雨" ? "雨なので放牧は控えめに（効果が薄い）\n" : "") + "放牧に出した（牧草を食べる動物はそのまま給餌完了）";
        }
        public static string PetAll(State S) { int n = 0; foreach (var x in S.ranch.animals) if (x.petDay != S.day) { x.petDay = S.day; x.stress = Math.Max(0, x.stress - 6); n++; } S.min += n; return n > 0 ? $"{n}匹をなでた（ストレスが下がる）" : "みんなもうなでた"; }
        public static string Collect(State S) { CollectMilk(S, true); CollectEggs(S, true); CollectHoney(S, true); if (S.ranch.animals.Any(x => Sp[x.sp].wool && x.wool >= 3)) ShearAll(S); S.min += 15; return "生産物をまとめて回収して冷蔵庫へ"; }
        public static string Omakase(State S)
        {
            int f = 0; foreach (var x in S.ranch.animals) { if (x.fedDay != S.day && FeedAnimal(S, x, true)) f++; x.waterDay = S.day; if (Has(S, "pasture") && S.Weather != "雨" && (x.sp == "cattle" || x.sp == "sheep" || x.sp == "goat")) x.grazeDay = S.day; }
            CleanAll(S); CollectMilk(S, true); CollectEggs(S, true); CollectHoney(S, true); S.min += 60; S.AddSpec("ranch", 3 + Math.Min(8, f));
            return $"おまかせ完了（1時間）：エサ{f}匹・水やり・掃除・回収";
        }
        public static List<Animal> Mates(State S, Animal a) => S.ranch.animals.Where(x => x.sp == a.sp && x.sex == "♂" && StageOf(x) >= 2 && x.health > 55).ToList();
        public static string Breed(State S, Animal a)
        {
            var T = Sp[a.sp]; var m = Mates(S, a).OrderByDescending(x => x.health).FirstOrDefault(); if (m == null) return "オスがいません";
            if (HouseCap(S, T.house) - HouseCount(S, T.house) <= 0) return "舎に空きがありません（増築を）";
            a.preg = new Preg { due = S.day + T.gest, sire = m.id, breed = a.breed, gm = m.gm }; S.AddSpec("ranch", 5);
            return $"{Name(a)}×{Name(m)}（{T.gest}日後に誕生予定）";
        }

        // ---- 乳製品 ----
        public static readonly (string k, string n, int d, Func<Lot, double> f, string note)[] Dairy =
        {
            ("cream", "生クリーム", 1, l => l.amt * Db.I(l.id).milkFat / 100 * 2.6, "遠心分離で乳脂肪を集める"),
            ("butter", "バター", 1, l => l.amt * Db.I(l.id).milkFat / 100 * 1.05, "クリームを撹拌して脂肪を固める"),
            ("yogurt", "ヨーグルト", 1, l => l.amt * .95, "乳酸菌で発酵（1日）"),
            ("ch_fresh", "フレッシュチーズ", 1, l => l.amt * (.1 + Db.I(l.id).milkFat / 100), "凝固させて水切り（1日）"),
            ("ch_7", "セミハードチーズ（7日熟成）", 7, l => l.amt * (.09 + Db.I(l.id).milkFat / 120), "圧搾して熟成。コクが出る"),
            ("ch_21", "ハードチーズ（21日熟成）", 21, l => l.amt * (.08 + Db.I(l.id).milkFat / 140), "長期熟成。うま味が凝縮"),
        };
        public static string MakeDairy(State S, Lot l, string k)
        {
            var P = Dairy.First(p => p.k == k); var I = Db.I(l.id); int g = (int)Rd(P.f(l)); string outId = k; int days = P.d;
            if (k.StartsWith("ch_"))
            {
                var bs = Db.I("cheese"); double fat = I.milkFat; int age = k == "ch_fresh" ? 0 : int.Parse(k.Substring(3));
                string id = $"ch_{l.id.Replace("rm_", "")}_{age}";
                if (Db.I(id) == null)
                {
                    var t = bs.taste.ToArray(); t[4] *= .6 + age * .05; t[6] *= .7 + fat / 8; t[7] *= .6 + age * .04 + I.taste[7]; t[1] *= age != 0 ? 1 : .6;
                    var nm = I.name.Replace("自家製", "").Replace("（", "").Replace("）", "");
                    var c = new CustomIng { id = id, baseId = "cheese", name = $"自家製{(age != 0 ? $"熟成{age}日" : "フレッシュ")}チーズ（{nm}）", taste = t, alias = "cheese", water = age != 0 ? .38 : .58, shelf = age != 0 ? 40 : 7 };
                    S.custom.Add(c); Db.AddCustom(c);
                }
                outId = id;
            }
            int q = (int)Clamp(l.q + (k == "ch_21" ? 1 : 0), 1, 5);
            S.processing.Add(new Proc { outId = outId, amt = g, q = q, ready = S.day + days - 1 });
            S.inv.Remove(l); S.min += 30; S.AddSpec("ranch", 4);
            Log(S, new ProdRec { kind = "milk", name = $"{Db.I(outId).name}（仕込み）", qty = $"{g}g", q = q, info = $"原料 {I.name} {Rd(l.amt)}ml" });
            return $"{Db.I(outId).name} {g}g を仕込んだ（{days}日後に完成・冷蔵庫へ）";
        }
        /// <summary>加工品の受け取り（ブラウザ版 endDay の S.processing）</summary>
        public static List<string> PickProcessing(State S)
        {
            var done = new List<string>();
            foreach (var pr in S.processing.ToList()) if (pr.ready <= S.day + 1) { var I = Db.I(pr.outId); S.InvAdd(pr.outId, pr.amt, pr.q, 100, I?.store ?? "fridge"); done.Add(I?.name ?? pr.outId); S.processing.Remove(pr); }
            return done;
        }

        // ================= 養殖場 =================
        public static double TempF(string sp, double T) { var r = Aq[sp].temp; double opt = (r[0] + r[1]) / 2, wid = (r[1] - r[0]) / 1.6 + 2; return Math.Exp(-Math.Pow((T - opt) / wid, 2)); }
        public static int Cap(AqFac f) => (int)Rd(AqF[f.type].cap * (1 + f.Up("expand") * .5));
        static double Erf(double x) { double t = 1 / (1 + .3275911 * Math.Abs(x)); double y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.Exp(-x * x); return x >= 0 ? y : -y; }
        public static int Harvestable(AqLot l) { double z = Math.Log(Math.Max(1e-6, l.w) / Aq[l.sp].tw) / .2; double ph = .5 * (1 + Erf(z / Math.Sqrt(2))); return (int)Math.Floor(l.count * ph); }
        public static string Stage(AqLot l)
        {
            var T = Aq[l.sp]; double f = l.w / T.tw;
            if (T.type == "weed") return f < .15 ? "種付け" : f < .5 ? "幼葉" : f < .9 ? "生長期" : "収穫期";
            if (T.type == "shell") return f < .2 ? "稚貝" : f < .6 ? "成長期" : f < .95 ? "成貝" : "出荷可能";
            if (T.type == "crust") return f < .1 ? "稚エビ・稚ガニ" : f < .5 ? "脱皮成長期" : f < .95 ? "成体" : "出荷可能";
            return f < .05 ? "稚魚" : f < .25 ? "幼魚" : f < .7 ? "成長期" : f < .95 ? "成魚" : "出荷可能";
        }
        public static string UnitN(AqSp s) => s.unit == "g" ? "個体" : s.unit;
        static readonly string[] OpenWq = { "cage", "raft", "tidal", "rope", "net" };
        public static double BaseT(State S, string type) { var D = AqF[type]; return D.water == "fresh" || (D.land && type != "shrimppond") ? PondT[S.Season] : SeaT[S.Season]; }
        public static double Ration(AqLot l) => Math.Max(.05, l.count * l.w * .02 / 1000);

        /// <summary>一日の終わりの養殖場（ブラウザ版 aquaDay）</summary>
        public static List<string> AquaDay(State S)
        {
            var A = S.aqua; var notes = new List<string>(); if (A.facs.Count == 0) return notes; string sea = S.Season;
            var staff = S.staff.Where(s => s.assign == "aqua" && s.fatigue < 90).ToList(); double skill = staff.Count > 0 ? staff.Max(s => s.husb != 0 ? s.husb : 4) : 0;
            foreach (var s in staff) { s.fatigue += 18; s.husb = Math.Min(10, (s.husb != 0 ? s.husb : 4) + .08); }
            foreach (var f in A.facs.ToList())
            {
                var l = f.lot; double T = BaseT(S, f.type) + (R() - .5) * 2.5;
                if (l != null && f.Up("heater") > 0) { var rr = Aq[l.sp].temp; double opt = (rr[0] + rr[1]) / 2; T = T + (opt - T) * (.55 + f.Up("heater") * .2); }
                if (f.type == "ras") T = f.T != null ? f.T.Value + (T - f.T.Value) * .35 : T;
                f.T = R1(T); double fT = f.T.Value;
                if (l == null) { f.wq = Math.Min(100, (f.wq != 0 ? f.wq : 90) + 5); f.o2 = 95; continue; }
                var S0 = Aq[l.sp]; var D = AqF[f.type];
                bool fed = l.fedDay == S.day; bool feedOK = S0.feed != null;
                if (feedOK && !fed && (f.Up("autofeed") > 0 || (staff.Count > 0 && R() < .6 + skill * .04))) fed = AqFeed(S, f, true, out _);
                double load = l.count * l.w / (Cap(f) * S0.tw);
                if (staff.Count > 0 && R() < .4 + skill * .05 && f.wq < 70) f.wq += 15;
                f.wq = Clamp((f.wq != 0 ? f.wq : 90) - load * (S0.type == "fish" || S0.type == "crust" ? 9 : 3) - (fed ? (l.lastFeed == "fishfat" ? 4 : 2) : 0) + f.Up("filter") * 5 + (D.filter ? 4 : 0) + (OpenWq.Contains(f.type) ? 6 : 0) - (fT > 26 ? 2 : 0), 5, 100);
                f.o2 = Clamp(100 - load * 35 - Math.Max(0, fT - 20) * 2.2 + f.Up("aerator") * 22 + (OpenWq.Contains(f.type) ? 10 : 0), 15, 100);
                double tf = TempF(l.sp, fT); double dens = l.count / (double)Cap(f) / (S0.dens != 0 ? S0.dens : 1);
                double o2F = Clamp(f.o2 / (75 * (S0.o2need != 0 ? S0.o2need : 1)), .3, 1), wqF = Clamp(f.wq / 75, .3, 1);
                double dh = (tf > .7 ? 1 : tf > .4 ? -1 : -5) + (wqF < .7 ? -6 : 1) + (o2F < .7 ? -7 : 0) + (dens > 1 ? -5 * (dens - 1) * 3 : 0) + (feedOK ? (fed ? 1 : -3) : 0);
                l.health = Clamp(l.health + dh, 0, 100);
                if (l.health < 50) { int die = (int)Math.Max(l.health < 20 ? 1 : 0, Rd(l.count * (50 - l.health) / 50 * .08)); if (die > 0) { l.count -= die; l.dead += die; notes.Add($"{D.name}の{S0.name}が{die}{UnitN(S0)}死亡（健康{Rd(l.health)}）"); } }
                if (S0.molt && dens > .8 && R() < .3) { int d = (int)Rd(l.count * .02); l.count -= d; l.dead += d; }
                double Wmax = S0.tw / .87, k = -Math.Log((Wmax - S0.tw) / (Wmax - S0.w0)) / S0.days;
                double foodF;
                if (S0.type == "fish" || S0.type == "crust" || l.sp == "awabi") foodF = fed ? FeedMatch(l.lastFeed ?? S0.feed, Need[S0.need]) : .15;
                else if (S0.type == "shell") foodF = new Dictionary<string, double> { { "春", 1.1 }, { "夏", .95 }, { "秋", 1.05 }, { "冬", .75 } }[sea] * Clamp(1.15 - dens * .3, .5, 1);
                else foodF = S0.seasons != null && S0.seasons.Contains(sea) ? 1.1 : .35;
                double densF = dens > 1 ? 1 / Math.Pow(dens, 1.4) : 1;
                double gk = k * foodF * tf * Lerp(.5, 1, wqF) * o2F * Lerp(.35, 1.05, l.health / 100) * densF * l.gm;
                l.w = Math.Max(l.w, Wmax - (Wmax - l.w) * Math.Exp(-gk));
                l.age++;
                l.qAcc += l.health / 100 * .45 + wqF * .2 + tf * .15 + (feedOK ? (fed ? FeedMatch(l.lastFeed ?? S0.feed, Need[S0.need]) : .3) : foodF) * .2;
                l.fatAcc += fed && l.lastFeed != null && Feeds.ContainsKey(l.lastFeed) ? Feeds[l.lastFeed].n[2] : .3;
                l.cost += (fed && S0.feed != null ? Feeds[l.lastFeed ?? S0.feed].price * Ration(l) : 0) + 60 + f.up.Values.Sum() * 30;
                int hv = Harvestable(l); if (hv > 0 && l.notifiedDay == 0) { l.notifiedDay = S.day; notes.Add($"{S0.name}が出荷可能（{hv}{UnitN(S0)}）"); }
                l.hist.Add(new double[] { S.day, R1(l.w), Rd(l.health), Rd(fT), Rd(f.wq), Rd(f.o2), fed ? 1 : 0, l.count }); if (l.hist.Count > 40) l.hist.RemoveAt(0);
                if (l.count <= 0) { notes.Add($"{D.name}の{S0.name}が全滅した"); Log(S, new ProdRec { kind = "aqua", name = S0.name, qty = "全滅", cost = (int)Rd(l.cost) }); f.lot = null; }
            }
            return notes;
        }
        public static bool AqFeed(State S, AqFac f, bool auto, out string msg)
        {
            msg = null; var l = f.lot; if (l == null) return false; var S0 = Aq[l.sp];
            if (S0.feed == null) { if (!auto) msg = $"{S0.name}は給餌不要（{(S0.type == "weed" ? "光と栄養塩" : "プランクトン")}で育つ）"; return false; }
            var fid = l.lastFeed ?? S0.feed; double need = Ration(l);
            if (G(S.aqua.feed, fid) < need) { if (!auto) msg = $"{Feeds[fid].name}が足りません（必要 {Num(R1(need))}kg）"; return false; }
            S.aqua.feed[fid] = G(S.aqua.feed, fid) - need; l.fedDay = S.day; if (!auto) { S.min += 5; S.AddSpec("aqua", 1); }
            return true;
        }
        public static void AqWater(State S, AqFac f) { f.wqDay = S.day; f.wq = Math.Min(100, (f.wq != 0 ? f.wq : 80) + (f.Up("monitor") > 0 ? 30 : 22)); f.o2 = Math.Min(100, (f.o2 != 0 ? f.o2 : 80) + 8); S.money -= 300; S.min += 10; if (f.lot != null) f.lot.cost += 300; }
        public static int AqLevel(State S) { var A = S.aqua; int n = A.facs.Count + A.extra.Count; int up = A.facs.Sum(f => f.up.Values.Sum()); double sc = n + up * .35; return sc >= 9 ? 4 : sc >= 5 ? 3 : sc >= 2.5 ? 2 : 1; }
        public static readonly string[] LvName = { "", "小規模養殖場", "中規模養殖場", "大規模養殖場", "総合養殖施設" };
        /// <summary>収穫（ブラウザ版 aqHarvest）。mode は "inv" か "sell"</summary>
        public static string AqHarvest(State S, AqFac f, int n, string mode)
        {
            var l = f.lot; var S0 = Aq[l.sp]; n = Math.Min(n, Harvestable(l)); if (n <= 0) return null;
            int days = l.age - l.age0;
            double avgQ = l.qAcc / Math.Max(1, days); int q = (int)Clamp(Rd(avgQ * 5.4 - .3), 1, 5);
            double fatAvg = l.fatAcc / Math.Max(1, days); double fatMul = R1(Clamp(.75 + fatAvg * .55 + (l.w / S0.tw - 1) * .2, .6, 1.5) * 100) / 100;
            double hw = Math.Max(S0.tw, l.w * 1.04);
            int unitCost = (int)Rd(l.cost / Math.Max(1, l.count + l.sold));
            var ind = new Ind { no = l.no, breed = $"養殖{S0.name}", grade = $"飼育{days}日", origin = "自家養殖場", fatMul = fatMul, tenderMul = Clamp(.95 + (l.health - 70) / 400, .85, 1.05), sex = "—", day = S.day, farm = true, days = days, feed = l.lastFeed != null && Feeds.ContainsKey(l.lastFeed) ? Feeds[l.lastFeed].name : "自然餌", cost = unitCost, wMul = hw / S0.tw };
            string res;
            if (mode == "sell") { int v = (int)Rd(n * (S0.price != 0 ? S0.price : 50) * (S0.unit == "g" || S0.perW ? hw : hw / S0.tw) * Lerp(.7, 1.25, (q - 1) / 4.0)); S.money += v; if (v > 0) Factory.Book(S, "水産・養殖", v, "養殖物の出荷"); res = $"市場に出荷：{n}{UnitN(S0)} → {State.Yen(v)}"; }
            else
            {
                var o = S0.outId; Parts.NextInd = ind;
                if (S0.unit == "g") { int amt = (int)Rd(n * hw * (S0.dry != 0 ? S0.dry : 1)); S.InvAdd(o, amt, q, 100, "fridge"); res = $"{Db.I(o).name} {amt}g"; }
                else if (o == "nori") { int amt = (int)Rd(n * hw); S.InvAdd("nori", amt, q, 100, "room"); res = $"海苔 {amt}枚"; }
                else if (o == "scallop_shell") { int amt = (int)Math.Max(1, Rd(n / 3.0)); S.InvAdd(o, amt, q, 100, "fridge"); res = $"{Db.I(o).name} ×{amt}（{n}枚）"; }
                else { S.InvAdd(o, n, q, 100, "fridge"); res = $"{Db.I(o).name} ×{n}"; }
                Parts.NextInd = null; S.seen.Add(o);
            }
            l.count -= n; l.sold += n;
            Log(S, new ProdRec { kind = "aqua", name = S0.name, qty = $"{n}{UnitN(S0)}", q = q, cost = unitCost, feed = ind.feed, info = $"平均{WFmt(hw / 1000)}・脂{Num(fatMul)}・飼育{days}日・健康{Rd(l.health)}", lot = l.no });
            S.AddSpec("aqua", 6 + Math.Min(20, Rd(n / 10.0))); S.min += 20;
            if (l.count <= 0) f.lot = null;
            return res;
        }
        public static string BuyFac(State S, string k)
        {
            var D = AqF[k]; var A = S.aqua; if (S.money < D.price) return "所持金が足りません"; if (A.facs.Count >= 16) return "敷地がいっぱいです";
            S.money -= D.price; A.facs.Add(new AqFac { id = ++S.uidc, type = k, T = BaseT(S, k), wq = 92, o2 = 95, bought = S.day });
            int lv = AqLevel(S); string m = $"{D.name}を購入（自動配置しました{(lv > A.lvShown ? $"・養殖場がレベル{lv}に拡張！" : "")}）"; A.lvShown = lv; return m;
        }
        public static string Stock(State S, AqFac f, string k, int n)
        {
            var A = S.aqua; var S0 = Aq[k]; int own = Math.Min(A.seedStock.TryGetValue(k, out var ss) ? ss : 0, n); int c = (n - own) * S0.seed;
            if (S.money < c) return "所持金が足りません";
            S.money -= c; A.seedStock[k] = (A.seedStock.TryGetValue(k, out var s2) ? s2 : 0) - own;
            string idS = (++S.uidc).ToString();
            f.lot = new AqLot { no = $"{k.ToUpperInvariant().Substring(0, Math.Min(3, k.Length))}-{S.day:000}-{(idS.Length > 3 ? idS.Substring(idS.Length - 3) : idS)}", sp = k, count = n, w = S0.w0, health = 90, gm = Clamp(1 + (R() - .5) * .16, .88, 1.12), lastFeed = S0.feed, cost = c, start = S.day, seedOwn = own };
            f.wq = Math.Max(f.wq != 0 ? f.wq : 90, 85);
            Log(S, new ProdRec { kind = "aqua", name = $"{S0.name}（種苗投入）", qty = n.ToString("N0"), cost = c, info = own > 0 ? $"自家種苗{own}" : "購入" });
            S.AddSpec("aqua", 3); return $"{S0.name}の種苗を{n:N0}入れた";
        }
        public static string AqBreed(State S, AqFac f)
        {
            var l = f.lot; var T = Aq[l.sp]; int n = (int)Rd(Math.Min(Harvestable(l), 20) * (T.type == "shell" ? 60 : T.type == "crust" ? 80 : 25));
            S.aqua.seedStock[l.sp] = (S.aqua.seedStock.TryGetValue(l.sp, out var v) ? v : 0) + n; S.min += 60; S.AddSpec("aqua", 10);
            return $"親から採卵し、{T.name}の種苗 {n} を確保（次の種苗投入で無料で使える）";
        }
        public static int UpMax(string k) => k == "expand" ? 3 : k == "autofeed" || k == "monitor" ? 1 : 3;

        // ================= 保存 =================
        static string N(double v) => v.ToString("R", CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
        static string Dict(Dictionary<string, double> d) => "{" + string.Join(",", d.Select(kv => Q(kv.Key) + ":" + N(kv.Value))) + "}";
        static Dictionary<string, double> DictFrom(object o) { var d = new Dictionary<string, double>(); if (J.O(o) != null) foreach (var kv in J.O(o)) d[kv.Key] = kv.Value is double v ? v : 0; return d; }
        public static string ToJson(State S)
        {
            var sb = new StringBuilder("{\"ranch\":{\"fac\":{");
            var Rs = S.ranch; sb.Append(string.Join(",", Rs.fac.Select(kv => $"{Q(kv.Key)}:{{\"lv\":{kv.Value.lv},\"dirt\":{N(kv.Value.dirt)},\"clean\":{kv.Value.clean}}}")));
            sb.Append($"}},\"feed\":{Dict(Rs.feed)},\"honey\":{N(Rs.honey)},\"animals\":[");
            sb.Append(string.Join(",", Rs.animals.Select(a =>
                $"{{\"id\":{a.id},\"sp\":{Q(a.sp)},\"breed\":{Q(a.breed)},\"sex\":{Q(a.sex)},\"nick\":{Q(a.nick)},\"lastFeed\":{Q(a.lastFeed)},\"age\":{a.age},\"born\":{a.born},\"gen\":{a.gen},\"fedDay\":{a.fedDay},\"waterDay\":{a.waterDay},\"grazeDay\":{a.grazeDay},\"petDay\":{a.petDay},\"eggPend\":{a.eggPend},\"days\":{a.days}," +
                $"\"w\":{N(a.w)},\"health\":{N(a.health)},\"stress\":{N(a.stress)},\"gm\":{N(a.gm)},\"pm\":{N(a.pm)},\"mq\":{N(a.mq)},\"cost\":{N(a.cost)},\"buyCost\":{N(a.buyCost)},\"milkPend\":{N(a.milkPend)},\"wool\":{N(a.wool)},\"fatAcc\":{N(a.fatAcc)}," +
                $"\"sick\":{(a.sick == null ? "null" : $"{{\"name\":{Q(a.sick.name)},\"day\":{a.sick.day}}}")},\"preg\":{(a.preg == null ? "null" : $"{{\"due\":{a.preg.due},\"sire\":{a.preg.sire},\"breed\":{Q(a.preg.breed)},\"gm\":{N(a.preg.gm)}}}")}," +
                $"\"parents\":{(a.parents == null ? "null" : $"[{a.parents[0]},{a.parents[1]}]")},\"hist\":[{string.Join(",", a.hist.Select(h => $"[{h.day},{N(h.w)},{h.h},{Q(h.feed)},{h.fed},{h.graze}]"))}]}}")));
            sb.Append("]},\"aqua\":{\"facs\":[");
            var A = S.aqua;
            sb.Append(string.Join(",", A.facs.Select(f => $"{{\"id\":{f.id},\"type\":{Q(f.type)},\"bought\":{f.bought},\"wqDay\":{f.wqDay},\"T\":{(f.T.HasValue ? N(f.T.Value) : "null")},\"wq\":{N(f.wq)},\"o2\":{N(f.o2)},\"up\":{{{string.Join(",", f.up.Select(kv => Q(kv.Key) + ":" + kv.Value))}}},\"lot\":{LotJson(f.lot)}}}")));
            sb.Append($"],\"feed\":{Dict(A.feed)},\"extra\":[{string.Join(",", A.extra.Select(Q))}],\"seedStock\":{{{string.Join(",", A.seedStock.Select(kv => Q(kv.Key) + ":" + kv.Value))}}},\"lvShown\":{A.lvShown}}},\"prod\":[");
            sb.Append(string.Join(",", S.prod.Select(p => $"{{\"day\":{p.day},\"q\":{p.q},\"kind\":{Q(p.kind)},\"name\":{Q(p.name)},\"qty\":{Q(p.qty)},\"feed\":{Q(p.feed)},\"info\":{Q(p.info)},\"lot\":{Q(p.lot)},\"cost\":{(p.cost.HasValue ? p.cost.Value.ToString() : "null")}}}")));
            sb.Append("],\"processing\":[").Append(string.Join(",", S.processing.Select(p => $"{{\"out\":{Q(p.outId)},\"amt\":{p.amt},\"q\":{p.q},\"ready\":{p.ready}}}")));
            sb.Append("],\"notes\":[").Append(string.Join(",", S.prodNotes.Select(Q))).Append("]}");
            return sb.ToString();
        }
        static string LotJson(AqLot l) => l == null ? "null" :
            $"{{\"no\":{Q(l.no)},\"sp\":{Q(l.sp)},\"lastFeed\":{Q(l.lastFeed)},\"count\":{l.count},\"age\":{l.age},\"age0\":{l.age0},\"start\":{l.start},\"seedOwn\":{l.seedOwn},\"fedDay\":{l.fedDay},\"dead\":{l.dead},\"sold\":{l.sold},\"notifiedDay\":{l.notifiedDay},\"w\":{N(l.w)},\"health\":{N(l.health)},\"gm\":{N(l.gm)},\"cost\":{N(l.cost)},\"qAcc\":{N(l.qAcc)},\"fatAcc\":{N(l.fatAcc)},\"hist\":[{string.Join(",", l.hist.Select(h => "[" + string.Join(",", h.Select(N)) + "]"))}]}}";
        public static void FromJson(State S, object o)
        {
            S.ranch = new RanchState(); S.aqua = new AquaState(); S.prod.Clear(); S.processing.Clear(); S.prodNotes.Clear(); if (o == null || J.O(o) == null) return;
            var r = J.G(o, "ranch");
            if (J.O(J.G(r, "fac")) != null) foreach (var kv in J.O(J.G(r, "fac"))) S.ranch.fac[kv.Key] = new RFac { lv = J.I(kv.Value, "lv", 1), dirt = J.D(kv.Value, "dirt"), clean = J.I(kv.Value, "clean") };
            S.ranch.feed = DictFrom(J.G(r, "feed")); S.ranch.honey = J.D(r, "honey");
            foreach (var x in J.L(J.G(r, "animals")))
            {
                var a = new Animal { id = J.I(x, "id"), sp = J.S(x, "sp"), breed = J.S(x, "breed"), sex = J.S(x, "sex"), nick = J.S(x, "nick", null), lastFeed = J.S(x, "lastFeed", null), age = J.I(x, "age"), born = J.I(x, "born"), gen = J.I(x, "gen"), fedDay = J.I(x, "fedDay"), waterDay = J.I(x, "waterDay"), grazeDay = J.I(x, "grazeDay"), petDay = J.I(x, "petDay"), eggPend = J.I(x, "eggPend"), days = J.I(x, "days"),
                    w = J.D(x, "w"), health = J.D(x, "health"), stress = J.D(x, "stress"), gm = J.D(x, "gm", 1), pm = J.D(x, "pm", 1), mq = J.D(x, "mq", 1), cost = J.D(x, "cost"), buyCost = J.D(x, "buyCost"), milkPend = J.D(x, "milkPend"), wool = J.D(x, "wool"), fatAcc = J.D(x, "fatAcc") };
                var sk = J.G(x, "sick"); if (J.O(sk) != null) a.sick = new Sick { name = J.S(sk, "name"), day = J.I(sk, "day") };
                var pg = J.G(x, "preg"); if (J.O(pg) != null) a.preg = new Preg { due = J.I(pg, "due"), sire = J.I(pg, "sire"), breed = J.S(pg, "breed", null), gm = J.D(pg, "gm") };
                var pa = J.L(J.G(x, "parents")); if (pa.Count == 2) a.parents = new[] { (int)(double)pa[0], (int)(double)pa[1] };
                foreach (var h in J.L(J.G(x, "hist"))) { var L = J.L(h); if (L.Count == 6) a.hist.Add(new AHist { day = (int)(double)L[0], w = (double)L[1], h = (int)(double)L[2], feed = J.Str(L[3]), fed = (int)(double)L[4], graze = (int)(double)L[5] }); }
                if (Sp.ContainsKey(a.sp) && Sp[a.sp].B(a.breed) != null) S.ranch.animals.Add(a);
            }
            var aq = J.G(o, "aqua");
            foreach (var x in J.L(J.G(aq, "facs")))
            {
                var f = new AqFac { id = J.I(x, "id"), type = J.S(x, "type"), bought = J.I(x, "bought"), wqDay = J.I(x, "wqDay"), T = J.G(x, "T") is double t ? t : (double?)null, wq = J.D(x, "wq"), o2 = J.D(x, "o2") };
                if (J.O(J.G(x, "up")) != null) foreach (var kv in J.O(J.G(x, "up"))) f.up[kv.Key] = (int)(double)kv.Value;
                var l = J.G(x, "lot");
                if (J.O(l) != null)
                {
                    f.lot = new AqLot { no = J.S(l, "no"), sp = J.S(l, "sp"), lastFeed = J.S(l, "lastFeed", null), count = J.I(l, "count"), age = J.I(l, "age"), age0 = J.I(l, "age0"), start = J.I(l, "start"), seedOwn = J.I(l, "seedOwn"), fedDay = J.I(l, "fedDay"), dead = J.I(l, "dead"), sold = J.I(l, "sold"), notifiedDay = J.I(l, "notifiedDay"), w = J.D(l, "w"), health = J.D(l, "health"), gm = J.D(l, "gm", 1), cost = J.D(l, "cost"), qAcc = J.D(l, "qAcc"), fatAcc = J.D(l, "fatAcc") };
                    foreach (var h in J.L(J.G(l, "hist"))) f.lot.hist.Add(J.L(h).Select(v => v is double d ? d : 0).ToArray());
                    if (!Aq.ContainsKey(f.lot.sp)) f.lot = null;
                }
                if (AqF.ContainsKey(f.type)) S.aqua.facs.Add(f);
            }
            S.aqua.feed = DictFrom(J.G(aq, "feed")); foreach (var e in J.L(J.G(aq, "extra"))) S.aqua.extra.Add(J.Str(e));
            if (J.O(J.G(aq, "seedStock")) != null) foreach (var kv in J.O(J.G(aq, "seedStock"))) S.aqua.seedStock[kv.Key] = (int)(double)kv.Value;
            S.aqua.lvShown = J.I(aq, "lvShown", 1);
            foreach (var x in J.L(J.G(o, "prod"))) S.prod.Add(new ProdRec { day = J.I(x, "day"), q = J.I(x, "q"), kind = J.S(x, "kind"), name = J.S(x, "name"), qty = J.S(x, "qty", null), feed = J.S(x, "feed", null), info = J.S(x, "info", null), lot = J.S(x, "lot", null), cost = J.G(x, "cost") is double c ? (int)c : (int?)null });
            foreach (var x in J.L(J.G(o, "processing"))) S.processing.Add(new Proc { outId = J.S(x, "out"), amt = J.I(x, "amt"), q = J.I(x, "q"), ready = J.I(x, "ready") });
            foreach (var x in J.L(J.G(o, "notes"))) S.prodNotes.Add(J.Str(x));
        }
    }
}
