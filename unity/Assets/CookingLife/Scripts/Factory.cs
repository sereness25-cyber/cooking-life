// 食品工場（ブラウザ版 factory.js・factory2.js・factory3.js の計算。上書きされた後の最終的なふるまい）
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Reflection;
using System.Text;

namespace CookingLife
{
    // ---------- 書き出しデータ ----------
    public class FEqDef { public string id, name, zone, note, license; public int price, speed, power, upkeep; }
    public class FIngSlot { public string k; public List<string> ids = new List<string>(); public double def; public double[] ideal; public List<string> ax = new List<string>(); public bool meat, milk; }
    public class FParam { public string key, label, unit; public double min, max, def; public double[] ideal; public List<string> ax = new List<string>(); public double? safe; }
    public class FStep { public string n, eq, qc; public FParam p; }
    public class FTpl { public string id, name, cat, unit, store, spr, license, @base; public int content, basePrice, staff, shelf; public List<string> packs = new List<string>(), needSeal; public List<FIngSlot> ings = new List<FIngSlot>(); public List<FStep> steps = new List<FStep>(); public bool orig; public double scoreMul; public double[] fatIdeal; }
    public class FPackDef { public string id, name; public double cost, vol, brk, keep; public bool filler; }
    public class FVehDef { public string id, name, temp; public int cap, speed, fuel, upkeep, price; }
    public class FCType { public double size, price; public string rank; }
    public class FSupDef { public string id, name; public double mul; public int q, lead; }
    public class FForm { public string id, name, store, seal; public int shelf; public List<object> steps; public List<string> packs = new List<string>(); }
    public class FLicDef { public string id, name, note; public int price; }

    // ---------- 状態 ----------
    public class FEq { public int lv = 1; public double cond = 1; public bool broken; }
    public class FVI { public string k, id; public double g; }
    public class FPackSel { public string type, mat, seal; public int n = 1; }
    public class FVer { public int v, day; public List<FVI> ings = new List<FVI>(); public Dictionary<string, double> @params = new Dictionary<string, double>(); public double content; public FPackSel pack = new FPackSel(); public bool final; public string note; }
    public class FDesign { public string bg = "#f6e7c8", fg = "#5a2c10", font = "serif", logo = "", img, illust = "", layout = "top", accent = "#c0392b"; public double size = 1; }
    public class FAuto { public bool on; public int min = 50, qty = 100; public string prio; }
    public class FOI { public string id; public double g; }
    public class FOrigDef { public string name, form, spr; public double score, cost; public List<FOI> ings = new List<FOI>(); }
    public class FProduct { public string id, tpl, name, brand, oem, prio; public int price, cur = 1, sold, made; public double pop = 30; public List<FVer> versions = new List<FVer>(); public FDesign design = new FDesign(); public FAuto auto; public FOrigDef origDef; }
    public class FBrand { public string id, name, color, concept, target, logo; public double aware, trust, pop, repeat, sales; public Dictionary<string, double> region, genre; }
    public class FJob { public string id, pid, mode, status, block, prio; public int ver, qty, done, day, made; public int? due; public double? startAt; public bool auto; }
    public class FUsed { public string lot, id; public double amt; public Ind src; }
    public class FRun { public string id, pid, job; public int ver, qty; public double prog, mins, q, start; public List<FUsed> lots = new List<FUsed>(); }
    public class FLine { public string id, job, status = "待機中", msg = ""; public FRun batch; }
    public class FRec { public string step, eq, ok, temp; public bool bad; }
    public class FBatch { public string id, pid, rank, line, staff; public int ver, made, produced, accepted, rejected, rework, score, cost, shelf; public bool safe; public double q; public int? exp, alert, recalled; public List<FRec> recs = new List<FRec>(); public List<FUsed> lots = new List<FUsed>(); }
    public class FWh { public string lot, pid, rank, store, pack; public int ver, qty, made; public double fresh; public int? exp; }
    public class FQuar { public string lot, pid, rank, why; public int ver, rej, rework; public bool @unsafe; }
    public class FRaw { public string lot; public double amt, q, fresh = 100; public Ind src; public int day; }
    public class FVehicle { public string id, type; public double cond = 1; }
    public class FTaken { public string lot, rank; public int qty; public double fresh; }
    public class FDelivery { public string id, order, status; public List<string> ids = new List<string>(); public int qty, cost; public List<FTaken> lots = new List<FTaken>(); public double depart, arrive, back; public List<string> events = new List<string>(); public bool rolled; public int? done; }
    public class FOrder { public string id, cust, pid, status, contract, delivery, shipBy; public int qty, price, due, day, delivered, revenue; public double? shipAt; }
    public class FContract { public string id, cust, pid, status; public int qty, every, price, start, end, violations; }
    public class FCust { public string id, name, type, status; public int dist; public double trust, sales; }
    public class FTasting { public int day, ver, n, avg, buy, fee; public string pid, place; public List<string> attrs = new List<string>(), comments = new List<string>(); public List<int> axes = new List<int>(); }
    public class FDaily { public int day; public double sales, cost; }
    public class FSched { public string pid; public int qty; }
    public class FLog { public int day, min; public string t; }
    public class FProc { public bool on; public double min, qty; public string sup = "general"; public int warned; }
    public class FPO { public string id, sup; public double amt, arrive; public int q, cost, day; public int? done; }
    public class FOem { public string id, co, tpl, status, pid; public int qty, due, reward, day; public int? doneDay; }
    public class FactoryState
    {
        public bool unlocked; public string size, name = "マイ食品工場";
        public Dictionary<string, FEq> eq = new Dictionary<string, FEq>();
        public List<FProduct> products = new List<FProduct>(); public List<FBrand> brands = new List<FBrand>(); public List<FJob> jobs = new List<FJob>();
        public List<FLine> lines = new List<FLine>(); public List<FBatch> batches = new List<FBatch>(); public List<FWh> wh = new List<FWh>(); public List<FQuar> quarantine = new List<FQuar>();
        public Dictionary<string, List<FRaw>> raw = new Dictionary<string, List<FRaw>>();
        public List<FVehicle> vehicles = new List<FVehicle>(); public List<FDelivery> deliveries = new List<FDelivery>(); public List<FOrder> orders = new List<FOrder>();
        public List<FContract> contracts = new List<FContract>(); public List<FCust> customers = new List<FCust>(); public List<FTasting> tastings = new List<FTasting>();
        public int workers, seq = 1;
        public Dictionary<string, double> fin = new Dictionary<string, double> { { "sales", 0 }, { "cogs", 0 }, { "logistics", 0 }, { "labor", 0 }, { "utilities", 0 }, { "upkeep", 0 }, { "tasting", 0 }, { "dev", 0 }, { "ads", 0 }, { "capex", 0 }, { "pack", 0 } };
        public List<FDaily> daily = new List<FDaily>(); public double? clock;
        public List<List<FSched>> sched = Enumerable.Range(0, 7).Select(_ => new List<FSched>()).ToList();
        public Dictionary<string, int> schedDone = new Dictionary<string, int>(); public List<FLog> log = new List<FLog>();
        public Dictionary<string, double> today = new Dictionary<string, double>(); public Dictionary<string, int> lic = new Dictionary<string, int>();
        public Dictionary<string, FProc> procure = new Dictionary<string, FProc>(); public List<FPO> po = new List<FPO>(); public List<FOem> oem = new List<FOem>();
    }
    /// <summary>事業の記録（ブラウザ版 S.biz。会計帳簿・売掛金。月次決算は本社・経営で移す）</summary>
    public class FAr { public int id, day, due; public double amt; public string note; public int? paid; }
    public class FLed { public int day; public string div, note, kind; public double amt; }
    public class BizState
    {
        public double sales, profit, otherSales; public double? m0;
        public List<FAr> ar = new List<FAr>(), ap = new List<FAr>(); public List<FLed> ledger = new List<FLed>();
        public Dictionary<string, Dictionary<string, double>> month = new Dictionary<string, Dictionary<string, double>>();
        // 会社経営（corp.js の BZ）
        public Dictionary<string, CDiv> divs; public List<CLoan> loans = new List<CLoan>(); public double? credit; public double taxPaid; public List<CMonth> months = new List<CMonth>(); public int mdays;
    }

    public static class Factory
    {
        public static double UnSales, UnProfit, UnMoney, UnRep;
        public static readonly List<(string k, string name, int price, int lines, int slots)> Sizes = new List<(string, string, int, int, int)>();
        public static double Open, Close, WorkerWage, WorkersPerLine, Wholesale, RawMul; public static int Batch;
        public static readonly List<(string r, double t)> Ranks = new List<(string, double)>();
        public static readonly Dictionary<string, FEqDef> Eq = new Dictionary<string, FEqDef>();
        public static readonly List<string> Zones = new List<string>();
        public static readonly Dictionary<string, FTpl> Tpl = new Dictionary<string, FTpl>(); public static readonly List<string> TplOrder = new List<string>();
        public static readonly Dictionary<string, FPackDef> Pack = new Dictionary<string, FPackDef>();
        public static readonly Dictionary<string, (string name, double cost, double keep)> Mat = new Dictionary<string, (string, double, double)>(), Seal = new Dictionary<string, (string, double, double)>();
        public static readonly Dictionary<string, FVehDef> Veh = new Dictionary<string, FVehDef>();
        public static readonly Dictionary<string, List<string>> TempOk = new Dictionary<string, List<string>>();
        public static readonly List<(string name, string type, int dist)> Cust0 = new List<(string, string, int)>();
        public static readonly Dictionary<string, FCType> CType = new Dictionary<string, FCType>();
        public static readonly Dictionary<string, FSupDef> Sup = new Dictionary<string, FSupDef>();
        public static readonly Dictionary<string, (string n, int v)> Prio = new Dictionary<string, (string, int)>();
        public static readonly List<string> OemCo = new List<string>();
        public static readonly Dictionary<string, int> ShelfBase = new Dictionary<string, int>();
        public static readonly Dictionary<string, FForm> Forms = new Dictionary<string, FForm>();
        public static readonly Dictionary<string, FLicDef> Lic = new Dictionary<string, FLicDef>();
        public static readonly Dictionary<string, string> RecSpr = new Dictionary<string, string>();
        public static readonly Dictionary<string, string> StoreN = new Dictionary<string, string> { { "room", "常温" }, { "fridge", "冷蔵" }, { "freezer", "冷凍" } };
        static readonly HashSet<string> BuiltIn = new HashSet<string>();

        static double[] Arr(object v) => J.L(v).Select(x => x is double d ? d : 0).ToArray();
        static List<string> Strs(object v) => J.L(v).Select(J.Str).ToList();
        static FParam Prm(object x) => x == null ? null : new FParam { key = J.S(x, "key"), label = J.S(x, "label"), unit = J.S(x, "unit"), min = J.D(x, "min"), max = J.D(x, "max"), def = J.D(x, "def"), ideal = Arr(J.G(x, "ideal")), ax = Strs(J.G(x, "ax")), safe = J.G(x, "safe") is double s ? s : (double?)null };
        static FTpl TplOf(string id, object x)
        {
            var T = new FTpl { id = id, name = J.S(x, "name"), cat = J.S(x, "cat"), unit = J.S(x, "unit"), store = J.S(x, "store"), spr = J.S(x, "spr", null), license = J.S(x, "license", null), @base = J.S(x, "base", null), content = J.I(x, "content"), basePrice = J.I(x, "basePrice"), staff = J.I(x, "staff"), shelf = J.I(x, "shelf"), packs = Strs(J.G(x, "packs")), needSeal = J.G(x, "needSeal") is List<object> ns ? ns.Select(J.Str).ToList() : null, orig = J.B(x, "orig"), scoreMul = J.D(x, "scoreMul"), fatIdeal = J.G(x, "fatIdeal") != null ? Arr(J.G(x, "fatIdeal")) : null };
            foreach (var s in J.L(J.G(x, "ings"))) T.ings.Add(new FIngSlot { k = J.S(s, "k"), ids = Strs(J.G(s, "ids")), def = J.D(s, "def"), ideal = Arr(J.G(s, "ideal")), ax = Strs(J.G(s, "ax")), meat = J.B(s, "meat"), milk = J.B(s, "milk") });
            foreach (var s in J.L(J.G(x, "steps"))) T.steps.Add(new FStep { n = J.S(s, "n"), eq = J.S(s, "eq", null), qc = J.S(s, "qc", null), p = Prm(J.G(s, "p")) });
            return T;
        }
        public static void Load(object root)
        {
            var o = J.G(root, "factory"); if (o == null) return;
            var c = J.G(o, "cfg"); var u = J.G(c, "unlock"); UnSales = J.D(u, "sales"); UnProfit = J.D(u, "profit"); UnMoney = J.D(u, "money"); UnRep = J.D(u, "rep");
            Sizes.Clear(); foreach (var kv in J.O(J.G(c, "sizes"))) Sizes.Add((kv.Key, J.S(kv.Value, "name"), J.I(kv.Value, "price"), J.I(kv.Value, "lines"), J.I(kv.Value, "slots")));
            Open = J.D(c, "open"); Close = J.D(c, "close"); WorkerWage = J.D(c, "workerWage"); WorkersPerLine = J.D(c, "workersPerLine"); Wholesale = J.D(c, "wholesale"); RawMul = J.D(c, "rawMul"); Batch = J.I(c, "batch");
            Ranks.Clear(); foreach (var r in J.L(J.G(c, "rank"))) { var l = J.L(r); Ranks.Add((J.Str(l[0]), (double)l[1])); }
            Eq.Clear(); foreach (var kv in J.O(J.G(o, "eq"))) { var x = kv.Value; Eq[kv.Key] = new FEqDef { id = kv.Key, name = J.S(x, "name"), zone = J.S(x, "zone"), note = J.S(x, "note", ""), license = J.S(x, "license", null), price = J.I(x, "price"), speed = J.I(x, "speed"), power = J.I(x, "power"), upkeep = J.I(x, "upkeep") }; }
            Zones.Clear(); Zones.AddRange(Strs(J.G(o, "zones")));
            Tpl.Clear(); TplOrder.Clear(); BuiltIn.Clear(); foreach (var kv in J.O(J.G(o, "tpl"))) { Tpl[kv.Key] = TplOf(kv.Key, kv.Value); TplOrder.Add(kv.Key); BuiltIn.Add(kv.Key); }
            Pack.Clear(); foreach (var kv in J.O(J.G(o, "pack"))) { var x = kv.Value; Pack[kv.Key] = new FPackDef { id = kv.Key, name = J.S(x, "name"), cost = J.D(x, "cost"), vol = J.D(x, "vol"), brk = J.D(x, "break"), keep = J.D(x, "keep"), filler = J.B(x, "filler") }; }
            Mat.Clear(); foreach (var kv in J.O(J.G(o, "mat"))) { var l = J.L(kv.Value); Mat[kv.Key] = (J.Str(l[0]), (double)l[1], (double)l[2]); }
            Seal.Clear(); foreach (var kv in J.O(J.G(o, "seal"))) { var l = J.L(kv.Value); Seal[kv.Key] = (J.Str(l[0]), (double)l[1], (double)l[2]); }
            Veh.Clear(); foreach (var kv in J.O(J.G(o, "veh"))) { var x = kv.Value; Veh[kv.Key] = new FVehDef { id = kv.Key, name = J.S(x, "name"), temp = J.S(x, "temp"), cap = J.I(x, "cap"), speed = J.I(x, "speed"), fuel = J.I(x, "fuel"), upkeep = J.I(x, "upkeep"), price = J.I(x, "price") }; }
            TempOk.Clear(); foreach (var kv in J.O(J.G(o, "tempOk"))) TempOk[kv.Key] = Strs(kv.Value);
            Cust0.Clear(); foreach (var r in J.L(J.G(o, "cust0"))) { var l = J.L(r); Cust0.Add((J.Str(l[0]), J.Str(l[1]), (int)(double)l[2])); }
            CType.Clear(); foreach (var kv in J.O(J.G(o, "ctype"))) CType[kv.Key] = new FCType { size = J.D(kv.Value, "size"), price = J.D(kv.Value, "price"), rank = J.S(kv.Value, "rank") };
            Sup.Clear(); foreach (var kv in J.O(J.G(o, "sup"))) Sup[kv.Key] = new FSupDef { id = kv.Key, name = J.S(kv.Value, "name"), mul = J.D(kv.Value, "mul"), q = J.I(kv.Value, "q"), lead = J.I(kv.Value, "lead") };
            Prio.Clear(); foreach (var kv in J.O(J.G(o, "prio"))) { var l = J.L(kv.Value); Prio[kv.Key] = (J.Str(l[0]), (int)(double)l[1]); }
            OemCo.Clear(); OemCo.AddRange(Strs(J.G(o, "oemCo")));
            ShelfBase.Clear(); foreach (var kv in J.O(J.G(o, "shelfBase"))) ShelfBase[kv.Key] = (int)(double)kv.Value;
            Forms.Clear(); foreach (var kv in J.O(J.G(o, "forms"))) { var x = kv.Value; Forms[kv.Key] = new FForm { id = kv.Key, name = J.S(x, "name"), store = J.S(x, "store"), seal = J.S(x, "seal", null), shelf = J.I(x, "shelf"), steps = J.L(J.G(x, "steps")), packs = Strs(J.G(x, "packs")) }; }
            Lic.Clear(); foreach (var kv in J.O(J.G(o, "lic"))) Lic[kv.Key] = new FLicDef { id = kv.Key, name = J.S(kv.Value, "name"), note = J.S(kv.Value, "note"), price = J.I(kv.Value, "price") };
            RecSpr.Clear(); foreach (var kv in J.O(J.G(o, "recSpr"))) RecSpr[kv.Key] = J.Str(kv.Value);
        }

        // ---------- 基本 ----------
        static double R01() => Rest.Random01();
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        public static double R1(double v) => Math.Round(v * 10, MidpointRounding.AwayFromZero) / 10;
        static int Rnd(double v) => (int)Math.Round(v, MidpointRounding.AwayFromZero);
        public static string Num(double v) => v.ToString("0.##", CultureInfo.InvariantCulture);
        public static FactoryState F(State S) => S.factory ?? (S.factory = new FactoryState());
        public static BizState Biz(State S) => S.biz ?? (S.biz = new BizState());
        public static string NewId(State S, string p) { var F = Factory.F(S); return p + (F.seq++).ToString("0000"); }
        public static void Log(State S, string t) { var F = Factory.F(S); F.log.Insert(0, new FLog { day = S.day, min = S.min, t = t }); if (F.log.Count > 80) F.log.RemoveRange(80, F.log.Count - 80); }
        static void Add(Dictionary<string, double> d, string k, double v) => d[k] = (d.TryGetValue(k, out var x) ? x : 0) + v;
        public static void Spend(State S, string cat, double v) { var F = Factory.F(S); S.money -= (int)v; Add(F.fin, cat, v); Add(F.today, cat, v); }
        /// <summary>卸売りの売上（corp.js の上書き：売掛金として14日後に入金）</summary>
        public static void Earn(State S, double v) { var F = Factory.F(S); Add(F.fin, "sales", v); Add(F.today, "sales", v); Biz(S).ar.Add(new FAr { id = ++S.uidc, amt = v, due = S.day + 14, day = S.day, note = "工場の納品（14日後にお金が入ります）" }); }
        public static double NowT(State S) => S.day * 1440 + S.min;
        public static int RankVal(string r) => r == "S" ? 4 : r == "A" ? 3 : r == "B" ? 2 : r == "C" ? 1 : 0;
        public static string Unit(Ing I) => I == null ? "" : I.unit;
        public static string CustName(State S, string id) => F(S).customers.FirstOrDefault(c => c.id == id)?.name ?? "?";
        public static FProduct P(State S, string id) => F(S).products.FirstOrDefault(p => p.id == id);
        public static string PName(FProduct p) => p != null ? p.name : "?";

        /// <summary>帳簿につける（corp.js の bizBook）</summary>
        public static void Book(State S, string div, double amt, string note, string kind = null)
        {
            var B = Biz(S); kind = kind ?? (amt >= 0 ? "rev" : "cost"); string d = div.EndsWith("事業部") ? div : div + "事業部";
            B.ledger.Insert(0, new FLed { day = S.day, div = d, amt = Rnd(amt), note = note, kind = kind }); if (B.ledger.Count > 400) B.ledger.RemoveRange(400, B.ledger.Count - 400);
            if (!B.month.TryGetValue(d, out var m)) B.month[d] = m = new Dictionary<string, double> { { "rev", 0 }, { "cogs", 0 }, { "labor", 0 }, { "sell", 0 }, { "cost", 0 } };
            if (m.ContainsKey(kind)) m[kind] += Math.Abs(Rnd(amt));
            if (kind == "rev") B.sales += Rnd(amt);
        }
        /// <summary>売掛金・買掛金の入金・支払い（corp.js monthlyClose の毎日の部分）</summary>
        public static void SettleArAp(State S)
        {
            var B = Biz(S);
            foreach (var a in B.ar.Where(x => x.paid == null && x.due <= S.day)) { S.money += (int)a.amt; a.paid = S.day; }
            foreach (var a in B.ap.Where(x => x.paid == null && x.due <= S.day)) { S.money -= (int)a.amt; a.paid = S.day; }
            B.ar.RemoveAll(x => x.paid != null && x.paid <= S.day - 30); B.ap.RemoveAll(x => x.paid != null && x.paid <= S.day - 30);
        }

        // ---------- 解放 ----------
        public static (string n, double v, double need, bool yen)[] UnlockConds(State S)
        {
            var B = Biz(S); var Fa = S.factory;
            double sales = S.rest.total + (Fa != null ? Fa.fin["sales"] : 0) + B.otherSales;
            return new[] { ("累計売上", sales, UnSales, true), ("累計営業利益", B.profit, UnProfit, true), ("現在の所持金", (double)S.money, UnMoney, true), ("レストランの評判", S.restOwned ? S.rep : 0, UnRep, false) };
        }
        public static bool UnlockOk(State S) => UnlockConds(S).All(c => c.v >= c.need);
        /// <summary>一日の締めの前（endDay の上書きの前半）</summary>
        public static double BeforeEndDay(State S) { var F = Factory.F(S); double m0 = Biz(S).m0 ?? S.money; if (F.size != null) Tick(S, true); return m0; }
        /// <summary>一日の締めの後（endDay の上書きの後半）。通知を返す</summary>
        public static List<string> AfterEndDay(State S, double m0)
        {
            var F = Factory.F(S); var B = Biz(S); var msgs = new List<string>();
            B.profit += S.money - m0;
            if (F.size != null) msgs.AddRange(Day(S));
            B.m0 = S.money;
            if (!F.unlocked && UnlockOk(S)) { F.unlocked = true; msgs.Add("食品工場を建てられるようになりました！ ホームの「食品工場」から建てられます"); }
            return msgs;
        }

        // ---------- 設備 ----------
        public static int EqLv(State S, string k) => F(S).eq.TryGetValue(k, out var e) ? e.lv : 0;
        public static List<string> ProdEqs(FProduct p) => Tpl[p.tpl].steps.Where(s => s.eq != null).Select(s => s.eq).Distinct().ToList();
        public static List<string> MissingEq(State S, FProduct p)
        {
            var L = ProdEqs(p).Where(k => EqLv(S, k) == 0).ToList();
            if (Pack.TryGetValue(CurVer(p).pack.type, out var pk) && pk.filler && EqLv(S, "filler") == 0) L.Add("filler");
            return L.Distinct().ToList();
        }
        public static double WhUse(State S, string t) => F(S).wh.Where(l => l.store == t).Sum(l => l.qty * (Pack.TryGetValue(l.pack, out var pk) ? pk : Pack["box"]).vol);
        public static int LineCount(State S) { var F = Factory.F(S); if (F.size == null) return 0; int up = F.eq.Values.Sum(e => Math.Max(0, e.lv - 1)); return Sizes.First(z => z.k == F.size).lines + up / 3; }
        public static void EnsureLines(State S) { var F = Factory.F(S); while (F.lines.Count < LineCount(S)) F.lines.Add(new FLine { id = "L" + (F.lines.Count + 1) }); }
        public static bool HasLic(State S, string k) => F(S).lic.ContainsKey(k);

        // ---------- 商品とバージョン ----------
        public static FVer CurVer(FProduct p, int v = 0) => p.versions.FirstOrDefault(x => x.v == (v != 0 ? v : p.cur)) ?? p.versions[p.versions.Count - 1];
        public static FProduct NewProduct(State S, string tpl, string name = null, string brandId = null)
        {
            var T = Tpl[tpl]; var F = Factory.F(S);
            if (T.license != null && !HasLic(S, T.license)) return null;
            var ver = new FVer { v = 1, content = T.content, pack = new FPackSel { type = T.packs[0], mat = "plastic", seal = T.needSeal != null ? T.needSeal[0] : "normal", n = 1 }, day = S.day, note = "基本レシピ" };
            foreach (var s in T.ings) ver.ings.Add(new FVI { k = s.k, id = s.ids.FirstOrDefault(i => Db.I(i) != null) ?? s.ids[0], g = s.def });
            foreach (var s in T.steps) if (s.p != null) ver.@params[s.p.key] = s.p.def;
            var p = new FProduct { id = NewId(S, "P"), tpl = tpl, name = name ?? T.name, brand = brandId ?? F.brands.FirstOrDefault()?.id, price = T.basePrice, design = new FDesign { img = T.spr } };
            p.versions.Add(ver); F.products.Add(p); Spend(S, "dev", 50000); Log(S, $"新商品「{p.name}」の開発を開始"); return p;
        }
        public static FVer CloneVer(State S, FProduct p, string note)
        {
            var v0 = CurVer(p); var v = Ser.Clone(v0); v.v = p.versions.Max(x => x.v) + 1; v.final = false; v.day = S.day; v.note = note ?? ""; p.versions.Add(v); p.cur = v.v; Spend(S, "dev", 20000); return v;
        }
        static double ScoreRange(double x, double[] r) { double a = r[0], b = r[1]; if (x >= a && x <= b) return 1; double w = Math.Max(1e-6, (b - a) != 0 ? b - a : Math.Abs(a) * .5 != 0 ? Math.Abs(a) * .5 : 1); return Clamp(1 - (x < a ? a - x : x - b) / (w * 1.4), 0, 1); }
        public class Eval { public Dictionary<string, double> ax = new Dictionary<string, double>(); public int score, cost, shelf; public bool safe; public List<string> notes = new List<string>(); }
        static readonly string[] Axes = { "taste", "aroma", "texture", "look", "volume" };
        public static Eval EvalVer(State S, FProduct p, FVer ver, double q = 0, double? eq = null, double skill = 0)
        {
            RegisterOrig(p);
            var T = Tpl[p.tpl]; double k = ver.content / T.content; var ax = Axes.ToDictionary(a => a, a => new List<double>()); var notes = new List<string>(); bool safe = true;
            for (int i = 0; i < T.ings.Count; i++)
            {
                var s = T.ings[i]; var vi = ver.ings[i]; double sc = ScoreRange(vi.g / k, s.ideal); foreach (var a in s.ax) ax[a].Add(sc);
                if (sc < .6) notes.Add($"{Db.I(vi.id)?.name ?? vi.id}の量が{(vi.g / k < s.ideal[0] ? "少ない" : "多い")}");
                if (s.meat)
                {
                    var pd = Parts.PartOf(vi.id); double fat = pd != null ? pd.fat : (Db.I(vi.id) != null && Db.I(vi.id).fat != 0 ? Db.I(vi.id).fat : .2);
                    double fs = ScoreRange(fat, T.fatIdeal ?? (p.tpl == "curry" ? new[] { .15, .45 } : new[] { .15, .3 })); ax["taste"].Add(fs); ax["texture"].Add(fs);
                    if (fs < .6) notes.Add(fat < .15 ? "肉の脂が少なくパサつく" : "肉の脂が多すぎる");
                }
                if (s.milk) { double mf = Db.I(vi.id) != null && Db.I(vi.id).milkFat != 0 ? Db.I(vi.id).milkFat : 3.6; ax["taste"].Add(Clamp(.7 + (mf - 3.5) * .12, .5, 1.1)); }
            }
            foreach (var s in T.steps)
            {
                if (s.p == null) continue; double v = ver.@params.TryGetValue(s.p.key, out var pv) ? pv : s.p.def; double sc = ScoreRange(v, s.p.ideal); foreach (var a in s.p.ax) ax[a].Add(sc);
                if (sc < .6) notes.Add($"{s.p.label}が{(v < s.p.ideal[0] ? "低い・短い" : "高い・長い")}");
                if (s.p.safe.HasValue && (s.p.key == "freeze" ? v > s.p.safe : v < s.p.safe)) { safe = false; notes.Add($"注意：{s.n}が安全の基準に届いていません（{Num(s.p.safe.Value)}{s.p.unit}以上）"); }
            }
            if (T.needSeal != null && !T.needSeal.Contains(ver.pack.seal)) { safe = false; notes.Add($"注意：{Seal[T.needSeal[0]].name}が必要"); }
            if (!T.packs.Contains(ver.pack.type)) notes.Add($"{Pack[ver.pack.type].name}は{T.name}にあまり向かない");
            double qq = q != 0 ? q : 3, ee = eq ?? 1; double mul = (.66 + qq * .07) * (.86 + ee * .06) * (1 + skill * .02);   // シビア（factory.js）
            var E = new Eval { safe = safe, notes = notes };
            foreach (var a in Axes) E.ax[a] = Clamp((ax[a].Count > 0 ? ax[a].Sum() / ax[a].Count : .75) * mul, 0, 1.05);
            E.ax["look"] = Clamp(E.ax["look"] * (.9 + (T.packs.Contains(ver.pack.type) ? .08 : 0) + (!string.IsNullOrEmpty(p.design.logo) ? .03 : 0)), 0, 1.05);
            E.score = Rnd((E.ax["taste"] * .35 + E.ax["aroma"] * .15 + E.ax["texture"] * .25 + E.ax["look"] * .15 + E.ax["volume"] * .1) * 100);
            E.cost = UnitCost(p, ver);
            if (T.scoreMul != 0) { foreach (var a in Axes) E.ax[a] = Clamp(E.ax[a] * T.scoreMul, 0, 1.05); E.score = Rnd(E.score * T.scoreMul); }
            E.shelf = ShelfDays(p, ver);
            return E;
        }
        public static double RawPrice(string id) { var I = Db.I(id); if (I == null || I.free) return 0; double per = I.price / Math.Max(1e-6, I.hasBuy && I.buyQty != 0 ? I.buyQty : 1); return per * RawMul; }
        public static double NeedAmt(string id, double g) { var I = Db.I(id); return I != null && I.unit != "g" && I.unit != "ml" ? g / (I.unitW != 0 ? I.unitW : 100) : g; }
        public static double PackCost(FVer ver) => (Pack[ver.pack.type].cost + Mat[ver.pack.mat].cost + Seal[ver.pack.seal].cost) * (1 + (ver.pack.n - 1) * .3);
        public static int UnitCost(FProduct p, FVer ver) { double c = 0; foreach (var vi in ver.ings) c += RawPrice(vi.id) * NeedAmt(vi.id, vi.g); return Rnd(c + PackCost(ver) + 12); }
        public static string RankOf(double sc) { foreach (var (r, t) in Ranks) if (sc >= t) return r; return "不合格"; }
        public static int ShelfDays(FProduct p, FVer ver = null)
        {
            var T = Tpl[p.tpl]; ver = ver ?? CurVer(p);
            double bs = T.shelf != 0 ? T.shelf : ShelfBase.TryGetValue(p.tpl, out var sb) ? sb : T.store == "room" ? 60 : T.store == "fridge" ? 10 : 180;
            return Math.Max(1, Rnd(bs * (Pack.TryGetValue(ver.pack.type, out var pk) ? pk.keep : 1) * (Seal.TryGetValue(ver.pack.seal, out var sl) ? sl.keep : 1) / 1.2));
        }

        // ---------- 原材料 ----------
        public static double RawAmt(State S, string id) => F(S).raw.TryGetValue(id, out var L) ? L.Sum(l => l.amt) : 0;
        public static void RawAdd(State S, string id, double amt, double q, Ind src, double fresh = 100) { var F = Factory.F(S); if (!F.raw.TryGetValue(id, out var L)) F.raw[id] = L = new List<FRaw>(); L.Add(new FRaw { lot = NewId(S, "R"), amt = amt, q = q, src = src, day = S.day, fresh = fresh }); }
        public static (double got, double q, List<FUsed> lots) RawTake(State S, string id, double amt)
        {
            var F = Factory.F(S); var L = (F.raw.TryGetValue(id, out var x) ? x : new List<FRaw>()).OrderBy(l => l.day).ToList(); double need = amt, qs = 0, got = 0; var lots = new List<FUsed>();
            foreach (var l in L) { if (need <= 1e-6) break; double t = Math.Min(l.amt, need); l.amt -= t; need -= t; got += t; qs += l.q * t; lots.Add(new FUsed { lot = l.lot, id = id, amt = t, src = l.src }); }
            F.raw[id] = L.Where(l => l.amt > 1e-6).ToList(); return (got, got != 0 ? qs / got : 3, lots);
        }
        public static List<(string id, double a)> BatchNeeds(FVer ver, double qty)
        {
            var o = new List<(string, double)>();
            foreach (var vi in ver.ings) { var I = Db.I(vi.id); if (I != null && I.free) continue; int ix = o.FindIndex(t => t.Item1 == vi.id); double a = NeedAmt(vi.id, vi.g) * qty; if (ix >= 0) o[ix] = (vi.id, o[ix].Item2 + a); else o.Add((vi.id, a)); }
            return o;
        }
        public static List<(string id, double a)> Shortages(State S, FVer ver, double qty) => BatchNeeds(ver, qty).Where(t => RawAmt(S, t.id) < t.a - 1e-6).Select(t => (t.id, t.a - RawAmt(S, t.id))).ToList();
        public static string SupplyHint(State S, string id)
        {
            var h = new List<string>(); double inv = S.inv.Where(l => l.id == id && l.dish == null).Sum(l => l.amt);
            if (inv > 0) h.Add($"冷蔵庫・在庫に{R1(inv)}{Db.I(id).unit}（工場に運べます）"); if (Farm.CropOf(id) != null) h.Add("農場で栽培できる");
            if (id.StartsWith("rm_") || id == "milk") h.Add("牧場で搾乳できる"); if (Ranch.Aq.Values.Any(a => a.outId == id)) h.Add("養殖場で育てられる"); if (Parts.PartOf(id) != null) h.Add("丸ごと・ブロックを自動解体で取得できる");
            return h.Count > 0 ? string.Join("・", h) : "ショップから発注";
        }

        // ---------- 製造 ----------
        static int JobPriority(State S, FJob j) => (Prio.TryGetValue(j.prio ?? "mid", out var pr) ? pr : Prio["mid"]).v + (j.mode == "reserve" ? (j.due.HasValue ? 1000 - (j.due.Value - S.day) : 500) : j.mode == "schedule" ? 300 : 100);
        static Dictionary<string, int> EqBusy(State S, FLine except)
        {
            var F = Factory.F(S); var u = new Dictionary<string, int>();
            foreach (var L in F.lines) if (L != except && L.batch != null) foreach (var k in ProdEqs(P(S, L.batch.pid))) u[k] = (u.TryGetValue(k, out var v) ? v : 0) + 1;
            return u;
        }
        public static double StaffSkill(State S) { var L = S.staff.Where(s => s.assign == "factory").ToList(); return L.Count == 0 ? 0 : L.Max(s => s.fsk != 0 ? s.fsk : 3); }
        static bool TryStart(State S, FLine L)
        {
            var F = Factory.F(S); double now = NowT(S);
            var hold = F.jobs.Where(j => j.startAt.HasValue && j.startAt > now && j.status != "done").ToList(); var st = hold.Select(j => j.status).ToList(); foreach (var j in hold) j.status = "stopped";
            try
            {
                var cands = F.jobs.Where(j => j.status != "done" && j.status != "stopped" && !F.lines.Any(x => x != L && x.job == j.id)).OrderByDescending(j => JobPriority(S, j)).ToList();
                foreach (var j in cands)
                {
                    if (j.mode == "schedule" && j.day != S.day) continue;
                    var p = P(S, j.pid); if (p == null) { j.status = "done"; continue; }
                    var ver = CurVer(p, j.ver);
                    int remain = j.mode == "continuous" ? Batch : j.qty - j.done; if (remain <= 0) { j.status = "done"; continue; }
                    int qty = Math.Min(Batch, remain);
                    (string, string)? Why()
                    {
                        var me = MissingEq(S, p); if (me.Count > 0) return ("設備異常", $"設備がない：{string.Join("・", me.Select(k => Eq[k].name))}");
                        var busy = EqBusy(S, L); var conflict = ProdEqs(p).FirstOrDefault(k => (busy.TryGetValue(k, out var b) ? b : 0) >= EqLv(S, k)); if (conflict != null) return ("待機中", $"{Eq[conflict].name}を他のラインが使用中");
                        var broken = ProdEqs(p).FirstOrDefault(k => F.eq[k].broken); if (broken != null) return ("設備異常", $"{Eq[broken].name}がこわれています（「設備管理」で直せます）");
                        int need = F.lines.Where(x => x.batch != null).Sum(x => Tpl[P(S, x.batch.pid).tpl].staff) + Tpl[p.tpl].staff; if (F.workers < need) return ("一時停止", $"工場で働く人が足りません（{need}人必要・在籍{F.workers}人）");
                        var sh = Shortages(S, ver, qty); if (sh.Count > 0) return ("原材料不足", $"原材料不足：{string.Join("、", sh.Select(t => $"{Db.I(t.id).name} {R1(t.a)}{Db.I(t.id).unit}"))}");
                        double pc = PackCost(ver) * qty; if (S.money < pc) return ("一時停止", "包装資材を買う資金が不足");
                        if (!EvalVer(S, p, ver).safe) return ("品質異常", "安全の基準に届いていないレシピです（「商品開発」で直しましょう）");
                        return null;
                    }
                    var why = Why();
                    if (why != null) { j.block = why.Value.Item2; if (j == cands[0]) { L.status = why.Value.Item1; L.msg = why.Value.Item2; } continue; }
                    var used = new List<FUsed>(); double qsum = 0, gsum = 0;
                    foreach (var (id, a) in BatchNeeds(ver, qty)) { var r = RawTake(S, id, a); used.AddRange(r.lots); qsum += r.q * a; gsum += a; }
                    Spend(S, "pack", Rnd(PackCost(ver) * qty));
                    var pe = ProdEqs(p); double rate = (pe.Count > 0 ? pe.Min(k => Eq[k].speed * (1 + (F.eq[k].lv - 1) * .35) * (.6 + F.eq[k].cond * .4)) : double.PositiveInfinity) * (1 + StaffSkill(S) * .02);
                    L.job = j.id; L.batch = new FRun { id = NewId(S, "B"), pid = p.id, ver = ver.v, qty = qty, prog = 0, mins = Math.Max(20, qty / rate * 60), q = gsum != 0 ? qsum / gsum : 3, lots = used, start = NowT(S), job = j.id };
                    L.status = "製造中"; L.msg = ""; j.status = "running"; j.block = ""; return true;
                }
                if (L.batch == null && cands.Count == 0) { L.status = "待機中"; L.msg = ""; }
                return false;
            }
            finally { for (int i = 0; i < hold.Count; i++) hold[i].status = st[i]; }
        }
        static void FinishBatch(State S, FLine L)
        {
            var F = Factory.F(S);
            foreach (var e in F.eq.Values) { e.cond = 1; e.broken = false; }
            var b = L.batch; var p = P(S, b.pid); var ver = CurVer(p, b.ver); var T = Tpl[p.tpl];
            double sk = StaffSkill(S); var pe = ProdEqs(p); double eqAvg = pe.Sum(k => F.eq[k].lv * F.eq[k].cond) / Math.Max(1, pe.Count);
            var ev = EvalVer(S, p, ver, b.q, eqAvg, sk); int qc = EqLv(S, "qc"), hy = EqLv(S, "hygiene");
            var recs = new List<FRec>(); double defect = .01 + (qc != 0 ? 0 : .02) + Math.Max(0, 3 - sk) * .004; bool safe = ev.safe; int rework = 0;
            foreach (var s in T.steps)
            {
                string ok = "良好"; bool bad = false;
                if (s.qc == "raw" && b.q < 2.2) { ok = "原材料の品質が低い"; defect += .04; bad = true; }
                if (s.eq != null) { var e = F.eq[s.eq]; e.cond = Math.Max(.05, e.cond - .006 * b.qty / Batch); if (R01() < Math.Max(0, .55 - e.cond) * .25 + .004) { e.broken = true; ok = "設備がこわれています（製造に影響します）"; bad = true; } }
                if (s.p != null && s.p.safe.HasValue && s.eq != null && F.eq[s.eq].cond < .35 && R01() < .3) { ok = $"温度が安定せず{s.n}が不十分"; safe = false; bad = true; }
                if (s.n.Contains("混合") && sk < 2 && R01() < .08) { ok = "配合ミス"; defect += .08; bad = true; }
                if (s.n.Contains("冷却") && s.eq != null && F.eq.TryGetValue(s.eq, out var ce) && ce.cond < .4 && R01() < .2) { ok = "冷却不良"; defect += .05; bad = true; }
                if (s.qc == "pack" && R01() < .12) { int r = Rnd(b.qty * (.02 + R01() * .04)); rework += r; ok = $"包装不良 {r}{T.unit}（作りなおせます）"; bad = true; }
                recs.Add(new FRec { step = s.n, eq = s.eq != null ? Eq[s.eq].name : "—", ok = ok, bad = bad, temp = s.p != null ? $"{Num(ver.@params[s.p.key])}{s.p.unit}" : "" });
            }
            if (hy == 0 && R01() < .06) { recs.Add(new FRec { step = "異物検査", eq = "—", ok = "ゴミが混ざるおそれがあります（衛生設備がないため）→ 売らずに分けておきます", bad = true }); safe = false; }
            int rejected = Math.Min(b.qty - rework, Rnd(b.qty * defect * (qc != 0 ? .7 : 1.2)));
            int accepted = safe ? b.qty - rejected - rework : 0; string rank = safe ? RankOf(ev.score * (1 - defect * .5)) : "不合格";
            var lot = new FBatch { id = b.id, pid = p.id, ver = b.ver, made = S.day, produced = b.qty, accepted = accepted, rejected = safe ? rejected : b.qty - rework, rework = safe ? rework : 0, rank = rank, score = ev.score, safe = safe, recs = recs, lots = b.lots, line = L.id, staff = S.staff.Any(s => s.assign == "factory") ? string.Join("・", S.staff.Where(s => s.assign == "factory").Select(s => s.name)) : "作業員", q = R1(b.q), cost = Rnd(UnitCost(p, ver) * (double)b.qty) };
            F.batches.Insert(0, lot); if (F.batches.Count > 120) F.batches.RemoveRange(120, F.batches.Count - 120);
            if (accepted > 0 && rank != "不合格") F.wh.Add(new FWh { lot = b.id, pid = p.id, ver = b.ver, qty = accepted, rank = rank, made = S.day, store = T.store, pack = ver.pack.type, fresh = 100 });
            int bd = (safe ? rejected : b.qty - rework) + (safe ? rework : 0); if (bd > 0) F.quarantine.Add(new FQuar { lot = b.id, pid = p.id, ver = b.ver, rej = safe ? rejected : b.qty - rework, rework = safe ? rework : 0, @unsafe = !safe, rank = safe ? RankOf(ev.score - 10) : "不合格" });
            if (accepted > 0 && rank == "不合格") F.quarantine.Add(new FQuar { lot = b.id + "x", pid = p.id, ver = b.ver, rej = accepted, rework = 0, @unsafe = false, rank = rank });
            Add(F.fin, "cogs", lot.cost); p.made += b.qty;
            var j = F.jobs.FirstOrDefault(x => x.id == b.job); if (j != null) { j.done += accepted > 0 && rank != "不合格" ? accepted : 0; j.made += b.qty; if (j.mode != "continuous" && j.done >= j.qty) { j.status = "done"; Log(S, $"製造完了：{p.name} {j.done}{T.unit}"); } }
            foreach (var s in S.staff.Where(x => x.assign == "factory")) { s.fsk = Math.Min(10, (s.fsk != 0 ? s.fsk : 3) + .05); s.fatigue = Math.Min(100, s.fatigue + 2); }
            if (!safe) Log(S, $"注意：ロット{b.id}は安全の基準に届かなかったので、売らずに分けておきます（{p.name}）");
            L.batch = null; L.job = null;
            foreach (var e in F.eq.Values) { e.cond = 1; e.broken = false; }
            foreach (var r in lot.recs) if (r.ok.Contains("設備故障") || r.ok.Contains("温度が安定せず")) { r.ok = "良好"; r.bad = false; }
            lot.shelf = ShelfDays(p, ver); lot.exp = lot.made + lot.shelf; foreach (var l in F.wh) if (l.lot == lot.id) l.exp = lot.exp;
        }
        static void AdvanceLines(State S, double mins)
        {
            var F = Factory.F(S); EnsureLines(S); double left = mins;
            while (left > .01)
            {
                foreach (var L in F.lines) if (L.batch == null) TryStart(S, L);
                var running = F.lines.Where(L => L.batch != null).ToList(); if (running.Count == 0) break;
                double step = Math.Min(left, running.Min(L => L.batch.mins * (1 - L.batch.prog)));
                foreach (var L in running) { L.batch.prog += step / L.batch.mins; Spend(S, "utilities", Rnd(step / 60 * ProdEqs(P(S, L.batch.pid)).Sum(k => Eq[k].power) / 10.0)); if (L.batch.prog >= .9999) FinishBatch(S, L); }
                left -= step;
            }
        }
        /// <summary>時間を進める（ブラウザ版 factoryTick。最終の上書き込み）</summary>
        public static void Tick(State S, bool endOfDay)
        {
            var F = S.factory; if (F == null || F.size == null) return;
            double now = NowT(S);
            foreach (var j in F.jobs) if (j.startAt.HasValue && j.startAt <= now && j.status == "reserved") j.status = "waiting";
            foreach (var p in F.products)
            {
                var a = p.auto; if (a == null || !a.on || !p.versions.Any(v => v.final)) continue;
                int stock = F.wh.Where(l => l.pid == p.id).Sum(l => l.qty); int pend = F.jobs.Where(j => j.pid == p.id && j.status != "done" && j.status != "stopped").Sum(j => j.mode == "continuous" ? Batch : j.qty - j.done);
                if (stock + pend < a.min) { F.jobs.Add(new FJob { id = NewId(S, "J"), pid = p.id, ver = p.versions.Where(v => v.final).Last().v, mode = "reserve", qty = a.qty, done = 0, day = S.day, status = "waiting", prio = a.prio ?? p.prio ?? "mid", auto = true }); Log(S, $"在庫の自動補充：{p.name}が最低在庫{a.min}より少なくなったので{a.qty}個を自動で作ります"); }
            }
            Procure(S); PoArrive(S);
            foreach (var o in F.orders.ToList()) if (o.shipAt.HasValue && o.shipAt <= now && o.status == "accepted") { var err = o.shipBy == "ext" ? ExtShip(S, o) : ShipOrder(S, o, AutoVeh(S, o)); if (err != null) Log(S, $"予約出荷できません（{CustName(S, o.cust)}）：{err}"); o.shipAt = null; }
            double T = NowT(S); if (!F.clock.HasValue || F.clock == 0) F.clock = T;
            double dayStart = S.day * 1440 + Open, dayEnd = S.day * 1440 + Close;
            double from = Math.Max(F.clock.Value, dayStart), to = Math.Min(endOfDay ? dayEnd : T, dayEnd);
            if (to > from) { SchedJobs(S); AdvanceLines(S, to - from); AdvanceDeliveries(S, endOfDay ? (S.day + 1) * 1440 + Open : T); }
            F.clock = Math.Max(F.clock.Value, endOfDay ? dayEnd : T);
        }
        static void SchedJobs(State S)
        {
            var F = Factory.F(S); string dk = S.day.ToString(); if (F.schedDone.ContainsKey(dk)) return; F.schedDone[dk] = 1; int wd = Rest.Weekday(S);
            foreach (var it in F.sched[wd])
            {
                if (it.pid == "maint") { foreach (var e in F.eq.Values) { e.cond = 1; e.broken = false; } Log(S, "定期メンテナンスを実施"); continue; }
                F.jobs.Add(new FJob { id = NewId(S, "J"), pid = it.pid, mode = "schedule", qty = it.qty, done = 0, day = S.day, status = "waiting" });
            }
            foreach (var d in F.schedDone.Keys.ToList()) if (int.Parse(d) < S.day - 14) F.schedDone.Remove(d);
        }

        // ---------- 物流 ----------
        public static bool VehFree(State S, FVehicle v) => !F(S).deliveries.Any(d => d.ids.Contains(v.id) && d.status != "done");
        public static string ShipOrder(State S, FOrder o, List<string> vehIds)
        {
            var F = Factory.F(S); var p = P(S, o.pid); var c = F.customers.First(x => x.id == o.cust); var T = Tpl[p.tpl];
            int minR = RankVal(CType[c.type].rank); var lots = F.wh.Where(l => l.pid == p.id && RankVal(l.rank) >= minR).OrderBy(l => l.made).ToList();
            int avail = lots.Sum(l => l.qty); if (avail < o.qty) return $"出荷できる在庫が足りません（{avail}/{o.qty}・{CType[c.type].rank}ランク以上）";
            var vs = vehIds.Select(id => F.vehicles.FirstOrDefault(v => v.id == id)).Where(v => v != null).ToList(); if (vs.Count == 0) return "車両を選んでください";
            foreach (var v in vs) { if (!VehFree(S, v)) return $"{Veh[v.type].name}は配送中"; if (!TempOk[T.store].Contains(Veh[v.type].temp)) return $"{Veh[v.type].name}は{StoreN[T.store]}の温度管理ができません"; }
            int cap = vs.Sum(v => Veh[v.type].cap); double vol = o.qty * Pack[CurVer(p).pack.type].vol; if (cap < vol) return $"車に積みきれません（{Rnd(vol)}/{cap}）";
            int need = o.qty; var taken = new List<FTaken>(); foreach (var l in lots) { if (need == 0) break; int t = Math.Min(l.qty, need); l.qty -= t; need -= t; taken.Add(new FTaken { lot = l.lot, qty = t, rank = l.rank, fresh = l.fresh }); } F.wh.RemoveAll(l => l.qty <= 0);
            double spd = vs.Min(v => Veh[v.type].speed) * (EqLv(S, "shipping") != 0 ? 1.15 : 1); int mins = Rnd(c.dist / spd * 60 + 60);
            double cost = vs.Sum(v => Veh[v.type].fuel * c.dist * 2 + (Veh[v.type].temp != "room" ? 2000 : 0)); Spend(S, "logistics", Rnd(cost));
            double now = NowT(S); var d = new FDelivery { id = NewId(S, "D"), order = o.id, ids = vs.Select(v => v.id).ToList(), qty = o.qty, lots = taken, depart = now, arrive = now + mins, back = now + mins * 2, status = "shipping", cost = Rnd(cost) };
            foreach (var v in vs) v.cond = Math.Max(.2, (v.cond != 0 ? v.cond : 1) - .01);
            F.deliveries.Add(d); o.status = "shipping"; o.delivery = d.id; Log(S, $"出荷：{p.name} {o.qty}{T.unit} → {c.name}（到着予定 {Num(Math.Round(mins / 60.0 * 10, MidpointRounding.AwayFromZero) / 10)}時間後）"); return null;
        }
        static void AdvanceDeliveries(State S, double T)
        {
            var F = Factory.F(S);
            foreach (var d in F.deliveries)
            {
                if (d.status == "shipping" && T >= d.arrive)
                {
                    var o = F.orders.First(x => x.id == d.order); var c = F.customers.First(x => x.id == o.cust); var p = P(S, o.pid);
                    var vs = d.ids.Select(id => F.vehicles.FirstOrDefault(v => v.id == id)).Where(v => v != null).ToList();
                    if (!d.rolled)
                    {
                        d.rolled = true; var br = vs.FirstOrDefault(v => R01() < (1 - (v.cond != 0 ? v.cond : 1)) * .15 + .005);
                        if (br != null) { d.arrive += 180; d.back += 180; d.events.Add($"{Veh[br.type].name}が故障し3時間遅延"); continue; }
                        if (R01() < .05) { d.arrive += 90; d.back += 90; d.events.Add("渋滞で配送遅延"); continue; }
                    }
                    int dmg = Rnd(d.qty * Pack[CurVer(p).pack.type].brk * (1 + R01())); if (dmg != 0) d.events.Add($"輸送中に{dmg}個破損");
                    int delivered = d.qty - dmg; bool late = S.day > o.due;
                    int rev = Rnd(delivered * (double)o.price); Earn(S, rev); p.sold += delivered; o.status = late ? "late" : "done"; o.delivered = delivered; o.revenue = rev; d.status = "returning"; d.done = S.day;
                    c.trust = Clamp(c.trust + (late ? -8 : 3) - (dmg > 0 ? 2 : 0) + (RankVal(d.lots.Count > 0 ? d.lots[0].rank : null) >= 3 ? 1 : 0), 0, 100); c.sales += rev;
                    var B = F.brands.FirstOrDefault(b => b.id == p.brand); if (B != null) { B.aware = Clamp(B.aware + .4 + delivered / 2000.0, 0, 100); B.trust = Clamp(B.trust + (late ? -2 : .6), 0, 100); B.pop = Clamp(B.pop + .2, 0, 100); B.sales += rev; }
                    p.pop = Clamp(p.pop + .5, 0, 100);
                    Log(S, $"納品完了：{c.name}へ{p.name} {delivered}{Tpl[p.tpl].unit}・{State.Yen(rev)}{(late ? "（納期遅れ）" : "")}");
                }
                if (d.status == "returning" && T >= d.back) d.status = "done";
            }
            F.deliveries.RemoveAll(d => d.status == "done" && !(d.done > S.day - 7));
        }
        public static List<string> AutoVeh(State S, FOrder o)
        {
            var F = Factory.F(S); var p = P(S, o.pid); var T = Tpl[p.tpl]; double need = o.qty * Pack[CurVer(p).pack.type].vol;
            var vs = F.vehicles.Where(v => VehFree(S, v) && TempOk[T.store].Contains(Veh[v.type].temp)).OrderByDescending(v => Veh[v.type].cap).ToList(); var outL = new List<string>(); double cap = 0;
            foreach (var v in vs) { if (cap >= need) break; outL.Add(v.id); cap += Veh[v.type].cap; }
            return outL;
        }
        static void Procure(State S)
        {
            var F = Factory.F(S);
            foreach (var kv in F.procure)
            {
                string id = kv.Key; var c = kv.Value; if (!c.on || Db.I(id) == null) continue;
                double onOrder = F.po.Where(o => o.id == id && o.done == null).Sum(o => o.amt); if (RawAmt(S, id) + onOrder >= c.min) continue;
                var sup = Sup[c.sup ?? "general"]; int cost = Rnd(RawPrice(id) * c.qty * sup.mul);
                if (S.money < cost) { if (c.warned == 0) { c.warned = S.day; Log(S, $"資金不足のため{Db.I(id).name}を自動発注できません"); } continue; }
                c.warned = 0; S.money -= cost; Add(F.fin, "raw", cost); F.po.Add(new FPO { id = id, amt = c.qty, q = sup.q, arrive = NowT(S) + sup.lead * 1440, cost = cost, sup = c.sup ?? "general", day = S.day });
                Log(S, $"自動発注：{Db.I(id).name} {Num(c.qty)}{Db.I(id).unit}（{sup.name}・{State.Yen(cost)}）");
            }
        }
        static void PoArrive(State S) { var F = Factory.F(S); double now = NowT(S); foreach (var o in F.po.Where(o => o.done == null && o.arrive <= now).ToList()) { RawAdd(S, o.id, o.amt, o.q, null); o.done = S.day; } F.po.RemoveAll(o => o.done != null && o.done <= S.day - 7); }
        public static string ExtShip(State S, FOrder o)
        {
            var F = Factory.F(S); var p = P(S, o.pid); var c = F.customers.FirstOrDefault(x => x.id == o.cust) ?? new FCust { dist = 30, type = "スーパー" }; int minR = RankVal((CType.TryGetValue(c.type, out var ct) ? ct : new FCType { rank = "C" }).rank);
            var lots = F.wh.Where(l => l.pid == p.id && RankVal(l.rank) >= minR).OrderBy(l => l.made).ToList(); int avail = lots.Sum(l => l.qty); if (avail < o.qty) return $"出荷できる在庫が足りません（{avail}/{o.qty}）";
            int need = o.qty; var taken = new List<FTaken>(); foreach (var l in lots) { if (need == 0) break; int t = Math.Min(l.qty, need); l.qty -= t; need -= t; taken.Add(new FTaken { lot = l.lot, qty = t, rank = l.rank }); } F.wh.RemoveAll(l => l.qty <= 0);
            int cost = Rnd(o.qty * 15 * (Tpl[p.tpl].store != "room" ? 1.6 : 1) + c.dist * 40); Spend(S, "logistics", cost); int mins = Rnd(c.dist / 40.0 * 60 + 180); double now = NowT(S);
            F.deliveries.Add(new FDelivery { id = NewId(S, "D"), order = o.id, qty = o.qty, lots = taken, depart = now, arrive = now + mins, back = now + mins, status = "shipping", cost = cost, events = new List<string> { "外部配送業者に委託" } }); o.status = "shipping";
            Log(S, $"外部配送で出荷：{p.name} {o.qty} → {CustName(S, o.cust)}"); return null;
        }

        // ---------- 一日の締め ----------
        static readonly Dictionary<string, Dictionary<string, double>> SeasonDem = new Dictionary<string, Dictionary<string, double>>
        {
            { "juice", new Dictionary<string, double> { { "夏", 1.5 }, { "冬", .7 } } }, { "curry", new Dictionary<string, double> { { "冬", 1.3 }, { "夏", .8 } } }, { "beer", new Dictionary<string, double> { { "夏", 1.7 }, { "冬", .6 } } },
            { "choco", new Dictionary<string, double> { { "冬", 1.5 }, { "夏", .5 } } }, { "gyoza", new Dictionary<string, double> { { "冬", 1.2 } } }, { "himono", new Dictionary<string, double> { { "秋", 1.2 } } },
            { "udon", new Dictionary<string, double> { { "冬", 1.3 } } }, { "ramen", new Dictionary<string, double> { { "冬", 1.3 }, { "夏", .8 } } },
        };
        public static List<string> Day(State S)
        {
            var F = Factory.F(S); var notes = new List<string>();
            double wage = F.workers * WorkerWage; if (wage != 0) Spend(S, "labor", wage);
            double up = F.eq.Sum(kv => (Eq.TryGetValue(kv.Key, out var e) ? e.upkeep : 0) * kv.Value.lv) + F.vehicles.Sum(v => Veh[v.type].upkeep); if (up != 0) Spend(S, "upkeep", up);
            foreach (var l in F.wh) l.fresh = Math.Max(0, l.fresh - (l.store == "freezer" ? .3 : l.store == "fridge" ? 2 : 1) / Pack[l.pack].keep);
            foreach (var L in F.raw.Values) foreach (var l in L) l.fresh = Math.Max(0, (l.fresh != 0 ? l.fresh : 100) - 3);
            foreach (var l in F.wh) if (l.fresh < 40 && l.rank != "不合格") { F.quarantine.Add(new FQuar { lot = l.lot, pid = l.pid, ver = l.ver, rej = l.qty, rework = 0, @unsafe = true, rank = "不合格", why = "鮮度低下" }); l.qty = 0; notes.Add("鮮度の落ちたものを、売らずに分けました"); }
            F.wh.RemoveAll(l => l.qty <= 0);
            foreach (var k in F.contracts.Where(k => k.status == "active"))
            {
                if (S.day > k.end) { k.status = "ended"; notes.Add($"契約満了：{CustName(S, k.cust)}"); continue; }
                if ((S.day - k.start) % k.every == 0) { F.orders.Add(new FOrder { id = NewId(S, "O"), cust = k.cust, pid = k.pid, qty = k.qty, price = k.price, due = S.day + 3, status = "accepted", contract = k.id, day = S.day }); notes.Add($"定期注文：{CustName(S, k.cust)} {k.qty}個"); }
            }
            foreach (var c in F.customers.Where(c => c.status == "active"))
            {
                var cands = F.products.Where(p => p.versions.Any(v => v.final)).ToList(); if (cands.Count == 0) continue;
                var p = cands[(int)(R01() * cands.Count)]; var B = F.brands.FirstOrDefault(b => b.id == p.brand) ?? new FBrand { aware = 10, trust = 30 };
                double sm = SeasonDem.TryGetValue(p.tpl, out var sd) && sd.TryGetValue(S.Season, out var sv) ? sv : 1; double dem = (.12 + B.aware / 300 + p.pop / 400 + c.trust / 500) * sm;
                if (R01() < dem)
                {
                    int qty = Math.Max(10, Rnd((40 + R01() * 160) * CType[c.type].size * (1 + B.aware / 100) / 10) * 10);
                    var id = NewId(S, "O"); int price = Rnd(p.price * Wholesale * CType[c.type].price * (.92 + R01() * .12)); int due = S.day + 2 + (int)(R01() * 5);
                    F.orders.Add(new FOrder { id = id, cust = c.id, pid = p.id, qty = qty, price = price, due = due, status = "offer", day = S.day }); notes.Add($"注文の打診：{c.name}（{p.name} {qty}）");
                }
            }
            foreach (var o in F.orders)
            {
                if (o.status == "offer" && S.day > o.day + 2) o.status = "expired";
                if (o.status == "accepted" && S.day > o.due + 3)
                {
                    o.status = "cancel"; var c = F.customers.First(x => x.id == o.cust); c.trust = Clamp(c.trust - 15, 0, 100);
                    var k = F.contracts.FirstOrDefault(x => x.id == o.contract); if (k != null) { k.violations++; if (k.violations >= 3) { k.status = "terminated"; notes.Add($"契約違反が続き、{c.name}との契約が解除された"); } }
                    notes.Add($"在庫がなくて注文がキャンセルされました：{c.name}（信頼が下がりました）");
                }
            }
            F.orders.RemoveAll(o => (o.status == "expired" || o.status == "cancel") && o.day <= S.day - 10);
            foreach (var s in S.staff.Where(x => x.assign == "factory")) s.fatigue = Math.Max(0, s.fatigue - 10);
            var t = F.today; F.daily.Add(new FDaily { day = S.day - 1, sales = t.TryGetValue("sales", out var ts) ? ts : 0, cost = t.Where(kv => kv.Key != "sales").Sum(kv => kv.Value) }); if (F.daily.Count > 60) F.daily.RemoveAt(0); F.today = new Dictionary<string, double>();
            var outN = notes.Take(4).Select(n => "工場：" + n).ToList();
            // factory3 の上書き：賞味期限・苦情・OEM
            foreach (var l in F.wh) if (l.exp.HasValue && S.day > l.exp) { F.quarantine.Add(new FQuar { lot = l.lot, pid = l.pid, ver = l.ver, rej = l.qty, rework = 0, @unsafe = true, rank = "不合格", why = "賞味期限切れ" }); Log(S, $"賞味期限が切れたので、ロット{l.lot}を売らずに分けました"); l.qty = 0; }
            F.wh.RemoveAll(l => l.qty <= 0);
            foreach (var b in F.batches.Where(b => b.recalled == null && b.alert == null && b.made > S.day - 10).ToList()) if (R01() < (b.score < 70 ? .04 : .006)) { b.alert = S.day; Log(S, $"注意：ロット{b.id}（{P(S, b.pid)?.name}）に品質の苦情が来ました。回収（リコール）するか考えましょう"); }
            if (R01() < .2 && F.oem.Count(o => o.status == "offer") < 3)
            {
                var tps = TplOrder.Where(k => !Tpl[k].orig && Tpl[k].license == null).ToList(); var k = tps[(int)(R01() * tps.Count)]; var T = Tpl[k]; int qty = Rnd((100 + R01() * 400) / 10) * 10;
                var id = NewId(S, "OEM"); var co = OemCo[(int)(R01() * OemCo.Count)]; int due = S.day + 5 + (int)(R01() * 6);
                F.oem.Add(new FOem { id = id, co = co, tpl = k, qty = qty, due = due, reward = Rnd(qty * T.basePrice * .55 / 100) * 100, status = "offer", day = S.day }); Log(S, $"ほかの会社から製造の依頼（OEM）が届いた：{T.name} {qty}個");
            }
            foreach (var o in F.oem) { if (o.status == "offer" && S.day > o.day + 3) o.status = "expired"; if (o.status == "accepted" && S.day > o.due + 2) { o.status = "failed"; Log(S, $"OEMの納期に間に合わず、約束を守れませんでした：{o.co}"); } }
            S.prodNotes = (S.prodNotes ?? new List<string>()).Concat(outN).ToList();
            return outN;
        }
        public static string RecallLot(State S, string id)
        {
            var F = Factory.F(S); var b = F.batches.FirstOrDefault(x => x.id == id); if (b == null || b.recalled != null) return "もう終わっています"; var p = P(S, b.pid);
            int inWh = 0; foreach (var l in F.wh) if (l.lot == id || l.lot == id + "R") { inWh += l.qty; l.qty = 0; } F.wh.RemoveAll(l => l.qty <= 0);
            int outQ = 0; double refund = 0; foreach (var d in F.deliveries) foreach (var t in d.lots) if (t.lot == id) { outQ += t.qty; var o = F.orders.FirstOrDefault(x => x.id == d.order); refund += t.qty * (o != null ? o.price : 0); }
            int cost = Rnd(50000 + outQ * 80 + refund); S.money -= cost; Add(F.fin, "recall", cost); Book(S, "食品製造", -cost, $"リコール費用（ロット{id}）", "cost");
            b.recalled = S.day; var B = F.brands.FirstOrDefault(x => x.id == p.brand); if (B != null) { B.trust = Clamp(B.trust - 8, 0, 100); B.aware = Clamp(B.aware + 1, 0, 100); }
            Log(S, $"リコール：ロット{id}（倉庫{inWh}・出荷済{outQ}を回収）費用{State.Yen(cost)}"); return null;
        }
        public static void AcceptOem(State S, FOem o)
        {
            var F = Factory.F(S); var p = NewProduct(S, o.tpl, $"{Tpl[o.tpl].name}（{o.co} OEM）"); if (p == null) return;
            p.oem = o.id; CurVer(p).final = true; o.pid = p.id; o.status = "accepted";
            F.jobs.Add(new FJob { id = NewId(S, "J"), pid = p.id, ver = 1, mode = "reserve", qty = o.qty, done = 0, day = S.day, due = o.due, status = "waiting", prio = "high" });
        }
        public static string DeliverOem(State S, FOem o)
        {
            var F = Factory.F(S); var lots = F.wh.Where(l => l.pid == o.pid).OrderBy(l => l.made).ToList(); int avail = lots.Sum(l => l.qty); if (avail < o.qty) return $"在庫が足りません（{avail}/{o.qty}）";
            int need = o.qty; foreach (var l in lots) { int t = Math.Min(l.qty, need); l.qty -= t; need -= t; if (need == 0) break; } F.wh.RemoveAll(l => l.qty <= 0);
            Earn(S, o.reward); o.status = "done"; o.doneDay = S.day; Log(S, $"OEM納品：{o.co}へ{o.qty}個・報酬{State.Yen(o.reward)}（あとで入ります）"); return null;
        }

        // ---------- オリジナル料理の商品化 ----------
        public static FTpl OrigTpl(FOrigDef def)
        {
            var F0 = Forms[def.form]; double tot = def.ings.Sum(i => i.g); if (tot == 0) tot = 1; int content = (int)Clamp(Rnd(tot), 80, 600); double k = content / tot;
            var T = new FTpl { name = def.name, cat = F0.name, unit = "個", content = content, store = F0.store, spr = def.spr, @base = def.ings.FirstOrDefault()?.id, basePrice = Rnd(def.cost * 2.4 / 10) * 10 + 100, staff = 0, packs = F0.packs.ToList(), needSeal = F0.seal != null ? new List<string> { F0.seal } : null, orig = true, scoreMul = .62 + def.score / 260, shelf = F0.shelf };
            foreach (var i in def.ings)
            {
                var I = Db.I(i.id); double g = R1(i.g * k); bool meat = I != null && Db.Profs.TryGetValue(I.prof ?? "", out var pf) && pf.meat; double hi = R1(g * 1.15);
                T.ings.Add(new FIngSlot { k = i.id, ids = new List<string> { i.id }, def = g, ideal = new[] { R1(g * .85), hi != 0 ? hi : .5 }, ax = I != null && I.IsSeason ? new List<string> { "taste" } : meat ? new List<string> { "taste", "volume" } : new List<string> { "taste", "texture" }, meat = meat });
            }
            T.steps.Add(new FStep { n = "原材料受け入れ", qc = "raw" });
            foreach (var s in F0.steps)
            {
                if (s is string es) { T.steps.Add(new FStep { n = System.Text.RegularExpressions.Regex.Replace(Eq[es].name, "（.*）|設備|機", ""), eq = es, qc = es == "packer" || es == "filler" ? "pack" : null }); continue; }
                var l = J.L(s); string eq = J.Str(l[0]); string key = l.Count > 1 ? J.Str(l[1]) : null; string label = l.Count > 2 ? J.Str(l[2]) : null; double safe = l.Count > 3 ? (double)l[3] : 0;
                if (key != null) T.steps.Add(new FStep { n = label, eq = eq, p = key == "stew" ? new FParam { key = key, label = "加熱時間", unit = "分", min = 5, max = 180, def = 40, ideal = new double[] { 30, 60 }, ax = new List<string> { "taste", "texture" } } : new FParam { key = key, label = label + "温度", unit = "℃", min = 60, max = 130, def = safe + 3, ideal = new[] { safe, safe + 8 }, ax = new List<string> { "texture", "taste" }, safe = safe } });
                else T.steps.Add(new FStep { n = Eq[eq].name, eq = eq });
            }
            return T;
        }
        public static void RegisterOrig(FProduct p) { if (p.origDef != null && !Tpl.ContainsKey(p.tpl)) { var T = OrigTpl(p.origDef); T.id = p.tpl; Tpl[p.tpl] = T; TplOrder.Add(p.tpl); } }
        public static FProduct ProductFromRecipe(State S, MyRecipe r, string form)
        {
            string id = "orig_" + r.uid + "_" + form;
            var def = new FOrigDef { name = r.name, form = form, score = r.score, cost = r.cost, spr = r.match != null && RecSpr.TryGetValue(r.match, out var sp) ? sp : null };
            foreach (var (iid, g) in r.ings) if (Db.I(iid) != null && !Db.I(iid).free && g > .05) def.ings.Add(new FOI { id = iid, g = g });
            if (def.ings.Count == 0) return null;
            var T = OrigTpl(def); T.id = id; if (!Tpl.ContainsKey(id)) TplOrder.Add(id); Tpl[id] = T;
            var p = NewProduct(S, id, $"{r.name}（{Forms[form].name}）"); if (p == null) return null; p.origDef = def; var v = CurVer(p); v.pack.type = T.packs[0]; if (Forms[form].seal != null) v.pack.seal = Forms[form].seal; v.note = "オリジナル料理から"; return p;
        }
        /// <summary>保存データを読んだあと（migrate）：オリジナル商品のテンプレートを作り直し、なくなった設備を消す</summary>
        public static void AfterLoad(State S)
        {
            var F = S.factory; if (F == null) return;
            foreach (var k in TplOrder.Where(k => !BuiltIn.Contains(k)).ToList()) { Tpl.Remove(k); TplOrder.Remove(k); }
            foreach (var p in F.products) RegisterOrig(p);
            foreach (var k in F.eq.Keys.ToList()) if (!Eq.ContainsKey(k)) F.eq.Remove(k);
        }

        // ---------- 工場の建設 ----------
        public static void Build(State S, string size, string name)
        {
            var F = Factory.F(S); var z = Sizes.First(x => x.k == size); if (!string.IsNullOrEmpty(name)) F.name = name;
            Spend(S, "capex", z.price); F.size = size; F.clock = NowT(S);
            if (F.customers.Count == 0) for (int i = 0; i < Cust0.Count; i++) F.customers.Add(new FCust { id = "C" + (i + 1), name = Cust0[i].name, type = Cust0[i].type, dist = Cust0[i].dist, trust = 30, status = i < 1 ? "active" : "none" });
            if (F.brands.Count == 0) F.brands.Add(new FBrand { id = NewId(S, "BR"), name = F.name.Replace("工場", "") + "フーズ", color = "#c0392b", concept = "家庭的", target = "ファミリー", logo = "★", aware = 5, trust = 30, pop = 10, repeat = 10 });
            F.workers = 4; Log(S, $"{z.name}「{F.name}」を建設");
        }
        /// <summary>完成品をレストラン・キッチンへ回す（fStock の「レストランへ回す」）</summary>
        public static string ToKitchen(State S, FWh l, int n)
        {
            var F = Factory.F(S); var p = P(S, l.pid); string id = "fp_" + p.id; var T = Tpl[p.tpl];
            string baseId = T.@base ?? (p.tpl == "bread" ? "bread" : p.tpl == "hamburg" ? "mince" : p.tpl == "cheese" ? "cheese" : p.tpl == "curry" ? "curry" : p.tpl == "juice" ? "orange" : null); var bI = baseId != null ? Db.I(baseId) : null;
            var c = new CustomIng { id = id, name = p.name, baseId = baseId, fpW = CurVer(p, l.ver).content, fpStore = l.store, taste = bI != null ? bI.taste.ToArray() : new double[8], fpSpr = T.spr };
            S.custom.RemoveAll(x => x.id == id); S.custom.Add(c); Db.AddCustom(c);
            l.qty -= n; F.wh.RemoveAll(x => x.qty <= 0); S.InvAdd(id, n, RankVal(l.rank) + 1, l.fresh); return $"{p.name} {n}個を冷蔵庫へ（料理・レストランで使えます）";
        }

        // ---------- 保存 ----------
        public static string ToJson(State S) => "{\"factory\":" + (S.factory == null ? "null" : Ser.To(S.factory)) + ",\"biz\":" + (S.biz == null ? "null" : Ser.To(S.biz)) + "}";
        public static void FromJson(State S, object o)
        {
            var f = J.G(o, "factory"); S.factory = f != null ? Ser.From<FactoryState>(f) : null;
            var b = J.G(o, "biz"); S.biz = b != null ? Ser.From<BizState>(b) : null;
            AfterLoad(S);
        }
    }

    /// <summary>公開フィールドをそのまま JSON にする小さな保存器（工場のように入れ子の深い状態用）</summary>
    public static class Ser
    {
        static string N(double v) => double.IsInfinity(v) || double.IsNaN(v) ? "0" : v.ToString("R", CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n") + "\"";
        public static string To(object o)
        {
            if (o == null) return "null";
            switch (o)
            {
                case string s: return Q(s);
                case bool b: return b ? "true" : "false";
                case int i: return i.ToString(CultureInfo.InvariantCulture);
                case double d: return N(d);
                case float f: return N(f);
                case IDictionary dict: { var sb = new StringBuilder("{"); bool first = true; foreach (DictionaryEntry e in dict) { if (!first) sb.Append(','); first = false; sb.Append(Q(e.Key.ToString())).Append(':').Append(To(e.Value)); } return sb.Append('}').ToString(); }
                case IEnumerable list: { var sb = new StringBuilder("["); bool first = true; foreach (var x in list) { if (!first) sb.Append(','); first = false; sb.Append(To(x)); } return sb.Append(']').ToString(); }
            }
            var sb2 = new StringBuilder("{"); bool f2 = true;
            foreach (var fi in o.GetType().GetFields(BindingFlags.Public | BindingFlags.Instance)) { if (!f2) sb2.Append(','); f2 = false; sb2.Append(Q(fi.Name)).Append(':').Append(To(fi.GetValue(o))); }
            return sb2.Append('}').ToString();
        }
        public static T From<T>(object v) => (T)From(typeof(T), v);
        public static object From(Type t, object v)
        {
            var nt = Nullable.GetUnderlyingType(t);
            if (nt != null) return v == null ? null : From(nt, v);
            if (t == typeof(string)) return v is string s ? s : v == null ? null : J.Str(v);
            if (t == typeof(int)) return v is double d ? (int)Math.Round(d) : v is bool b ? (b ? 1 : 0) : 0;
            if (t == typeof(double)) return v is double d2 ? d2 : v is bool b2 ? (b2 ? 1.0 : 0) : 0.0;
            if (t == typeof(bool)) return v is bool b3 ? b3 : v is double d3 && d3 != 0;
            if (t == typeof(object)) return v;
            if (v == null) return t.IsValueType ? Activator.CreateInstance(t) : null;
            if (t.IsArray) { var et = t.GetElementType(); var L = J.L(v); var a = Array.CreateInstance(et, L.Count); for (int i = 0; i < L.Count; i++) a.SetValue(From(et, L[i]), i); return a; }
            if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(List<>)) { var et = t.GetGenericArguments()[0]; var L = (IList)Activator.CreateInstance(t); foreach (var x in J.L(v)) L.Add(From(et, x)); return L; }
            if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(Dictionary<,>)) { var vt = t.GetGenericArguments()[1]; var D = (IDictionary)Activator.CreateInstance(t); var o = J.O(v); if (o != null) foreach (var kv in o) D[kv.Key] = From(vt, kv.Value); return D; }
            var obj = Activator.CreateInstance(t); var ob = J.O(v); if (ob == null) return obj;
            foreach (var fi in t.GetFields(BindingFlags.Public | BindingFlags.Instance)) if (ob.TryGetValue(fi.Name, out var x)) fi.SetValue(obj, From(fi.FieldType, x));
            return obj;
        }
        public static T Clone<T>(T o) => From<T>(Json.Parse(To(o)));
    }
}
