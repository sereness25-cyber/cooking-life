// ゲームの状態とセーブ（PlayerPrefs に JSON で保存）。ブラウザ版の S にあたる
// 在庫・店の値段・鮮度の計算はブラウザ版（sim.js / screens.js）と同じ式
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using UnityEngine;

namespace CookingLife
{
    /// <summary>在庫の1かたまり（同じ食材・品質・場所・だいたい同じ鮮度でまとめる）</summary>
    /// <summary>いま見ているレシピガイド（ブラウザ版 S.guide）。type は "mine"（マイレシピ uid）か "builtin"（定番料理 id）</summary>
    /// <summary>効果音を鳴らす口（ブラウザ版 sfx）。Unity では App が Play をつなぐ。確認ツールでは何もしない</summary>
    public static class Snd { public static Action<string> Play; public static void P(string type) { Play?.Invoke(type); } }

    /// <summary>盛り付けテンプレート（ブラウザ版 S.templates）</summary>
    public class PlateTpl { public string name, type; public List<TplItem> items = new List<TplItem>(); public List<TplSauce> sauces = new List<TplSauce>(); }
    public class TplItem { public string ing; public double x, y, rot; }
    public class TplSauce { public double w; public List<double[]> pts = new List<double[]>(); }
    /// <summary>はじめての案内の進み具合（ブラウザ版 S.tut）</summary>
    public class TutState { public bool on, done, bought; public int step, d0, day0; }
    public class GuideRef { public string type, bid; public int id, n; }   // n：何人分（0 は1人分。batch.js）

    public class Lot
    {
        public int uid; public string id; public double amt, fresh; public int q; public string loc; public int day; public bool frozen;
        public Ind ind; public AnatSt rem; public List<string> subTaken; public AgeSt age;   // 個体・未解体の残り・取り出した子部位・熟成（parts.js）
        public Piece dish; public string dishName; public int dishScore = -1;   // 切ったものなどを保存したとき（ブラウザ版の dish）。null なら ふつうの食材
        public double Grams => dish != null ? dish.w : (Db.I(id)?.Grams(amt) ?? amt);
        public string Name => dish != null ? dishName : Db.I(id)?.name ?? id;
    }

    /// <summary>店に並んでいる品（日によって値段・品質・鮮度が変わる）</summary>
    public class Offer
    {
        public Ing I; public Shop shop; public int q, fresh, price;
        public string Key => shop.id + ":" + I.id;
    }

    public class State
    {
        public const string SaveKey = "cookinglife.unity.save.v1";
        public static State S;

        public string env = "home";
        public int day = 1, min = 540, money, dishes, uidc = 1, waste;
        public bool restOwned;
        public RestState rest = new RestState();
        public RestAutoState restAuto = new RestAutoState();
        public CafeState cafe = new CafeState(); public int drinks;
        public string contest; public int wins; public double shopXp;
        public RanchState ranch = new RanchState(); public AquaState aqua = new AquaState(); public List<ProdRec> prod = new List<ProdRec>(); public List<Proc> processing = new List<Proc>(); public List<string> prodNotes = new List<string>();   // 牧場・養殖場（ranch.js）
        public ResearchState research = new ResearchState(); public List<CustomIng> custom = new List<CustomIng>(); public double wasteDay;
        public FactoryState factory; public BizState biz; public MarketState mkt; public CorpState corp; public PersonalState personal; public bool welfare; public LoginState login = new LoginState(); public ChefPtsState chefPts; public MakanaiState makanai; public RcState rcook; public RankState rank; public BentoState bento; public DiaryState diary; public PlanState plan; public GuideRef guide; public TutState tut; public QuestState quest; public AchState ach; public EvtState evt; public GoalState goal; public LayoutState layout; public List<PlateTpl> templates = new List<PlateTpl>(); public List<Branch> branches = new List<Branch>(); public List<string> autoShiftStores = new List<string>();   // 市場（market.js）・会社（corp.js）・福利厚生（hr.js）
           // 食品工場（factory*.js）・事業の記録（S.biz）   // 部位研究・熟成で作った食材
        public FarmState farm = new FarmState(); public ForageState forage; public int bait;   // 農場・食材採集・釣りのエサ   // 農場・食材採集   // 料理コンテスト（出場中の大会・優勝回数）   // カフェ・バー（ブラウザ版 S.cafe・S.drinks）
        public List<Staff> staff = new List<Staff>(), applicants = new List<Staff>();   // スタッフと応募者（ブラウザ版 S.staff・S.applicants）
        public Dictionary<int, Att> hrToday = new Dictionary<int, Att>(); public int hrTodayDay, schoolDay, staffIdc; public bool autoShiftMain;
        public double rep = 2.5;
        public List<Lot> inv = new List<Lot>();
        public HashSet<string> seen = new HashSet<string>();
        public Dictionary<string, double> skills = new Dictionary<string, double> { { "knife", 0 }, { "heat", 0 }, { "taste", 0 }, { "plate", 0 } };
        public string knife = "santoku"; public double sharp = 80; public List<string> knives = new List<string> { "santoku" };
        // キッチン（いまはまな板だけ）
        public List<Piece> board = new List<Piece>();
        public bool c1;   // C-1グランプリ用の台所（セーブしない）
        public bool boardDirty;
        public int facStorage, facCounter, facFlow, facStove;   // 設備の拡張のレベル（ブラウザ版 S.facil：保管庫・作業台・動線）
        public HashSet<string> layoutOwned = new HashSet<string>();   // 買った厨房設備（ブラウザ版 S.layoutOwned：発酵器・燻製器・食洗機）
        public List<Debris> debris = new List<Debris>();
        public PanState pan = new PanState();
        public PanState pan2; public PotState pot2; public int s2Pan = 1, s2Pot = 1;   // コンロ2台目：しまってある方のフライパン・鍋と、今見ているコンロの番号（Equip2.cs）
        public BowlState bowl = new BowlState();
        public PotState pot = new PotState();
        public PlateState plate = new PlateState();
        public OvenState oven = new OvenState();
        public SushiState sushi = new SushiState();
        public string panTool = "nonstick"; public List<string> pans = new List<string> { "nonstick" };
        public double kt, minF = 540;   // キッチンの経過時間（秒）と、分の端数まで持った時刻
        // 評価に使う記録（ブラウザ版 K().log の addHot と K().seasonEv）・見つけた料理（S.discovered）
        public List<HotLog> hotLog = new List<HotLog>();
        public List<string> log = new List<string>();          // 工程（ブラウザ版 K().log の文）
        public List<MyRecipe> recipes = new List<MyRecipe>();  // マイレシピ（ブラウザ版 S.recipes）
        /// <summary>工程を記録する（同じ文が続いたら「×回数」にまとめる）</summary>
        public void LogStep(string t)
        {
            if (log.Count > 0) { var last = log[log.Count - 1]; var m = System.Text.RegularExpressions.Regex.Match(last, "^(.*)（×(\\d+)）$"); string body = m.Success ? m.Groups[1].Value : last; int n = m.Success ? int.Parse(m.Groups[2].Value) : 1; if (body == t) { log[log.Count - 1] = $"{t}（×{n + 1}）"; return; } }
            log.Add(t); if (log.Count > 300) log.RemoveAt(0);
        }
        public List<SeasonEv> seasonEv = new List<SeasonEv>();
        public Dictionary<string, double> discovered = new Dictionary<string, double>();
        public Dictionary<string, double> spec = new Dictionary<string, double>();   // 専門技術の経験値（ブラウザ版 S.spec）
        static readonly Dictionary<string, string> SpecName = new Dictionary<string, string> { { "bread", "製パン" }, { "pastry", "製菓" }, { "coffee", "コーヒー" }, { "tea", "紅茶・日本茶" }, { "cocktail", "カクテル" }, { "juice", "ジュース・スムージー" }, { "world", "世界の料理" }, { "washoku", "和食・魚の下処理" }, { "farm", "農業" }, { "fishing", "釣り" }, { "kaitai", "解体・部位" }, { "kantei", "目利き・鑑定" }, { "ranch", "牧場・畜産" }, { "aqua", "養殖" },
            { "nigiri", "寿司握り" }, { "kiritsuke", "魚の切り付け" }, { "maki", "巻き寿司" }, { "shari", "炊飯・シャリ作り" }, { "wok", "中華鍋操作" }, { "wokheat", "中華火力管理" }, { "dimsum", "点心技術" }, { "seimen", "製麺技術" } };
        public static IEnumerable<string> SpecKeys => SpecName.Keys;
        public static string SpecDisplay(string k) => SpecName.TryGetValue(k, out var n) ? n : k;
        public int SpecLv(string k) => Db.Lvl(spec.TryGetValue(k, out var v) ? v : 0);
        /// <summary>専門技術の経験値を足す。レベルが上がったらお知らせの文を返す</summary>
        public string AddSpec(string k, double n)
        {
            Quest.Ev(this, "spec:" + k); Ach.Spec(this, k);   // 今日の依頼・実績
            int b = SpecLv(k); spec[k] = (spec.TryGetValue(k, out var v) ? v : 0) + n; int a = SpecLv(k);
            return a > b ? $"専門技術「{(SpecName.TryGetValue(k, out var nm) ? nm : k)}」が Lv{a} に上がった！" : null;
        }
        public HashSet<string> tools = new HashSet<string>();   // 持っている設備・免許（ブラウザ版の S.tools のうち はい/いいえ のもの）

        public static readonly string[] Week = { "月", "火", "水", "木", "金", "土", "日" };
        public static readonly string[] Seasons = { "春", "夏", "秋", "冬" };
        static readonly string[] Weathers = { "晴れ", "晴れ", "くもり", "雨", "晴れ", "くもり" };
        public static readonly (string id, string name, string shortName)[] Locs = { ("fridge", "冷蔵庫", "冷蔵"), ("freezer", "冷凍庫", "冷凍"), ("room", "常温棚", "常温") };
        public static string LocName(string l) { foreach (var x in Locs) if (x.id == l) return x.name; return l; }

        public string WeekDay => Week[(day - 1) % 7];
        public string Season => Seasons[((day - 1) / 30) % 4];
        public string Weather => Weathers[HashStr("w" + day) % 6u];
        public string Clock => $"{(min / 60) % 24:00}:{min % 60:00}";

        /// <summary>ブラウザ版の hashStr と同じ（天気・値段などが同じになる）</summary>
        public static uint HashStr(string s)
        {
            uint h = 2166136261;
            foreach (char c in s) { h ^= c; h *= 16777619; }
            return h;
        }

        public double Skill(string k) => skills.TryGetValue(k, out var v) ? v : 0;
        /// <summary>経験値を足す。レベルが上がったらお知らせの文を返す</summary>
        public string AddXP(string k, double n)
        {
            int before = Db.Lvl(Skill(k)), cb = ChefPts.Lv(this); skills[k] = Skill(k) + n; int after = Db.Lvl(skills[k]), ca = ChefPts.Lv(this);
            string cm = ca > cb ? $"料理人レベルが Lv{ca} に上がった！　能力ポイント +{(ca - cb) * ChefPts.PerLv}（料理人ステータスで振り分けよう）" : null;
            if (after <= before) return cm;
            string u = Db.Unlocks.TryGetValue(k, out var m) && m.TryGetValue(after, out var x) ? "　使えるようになった：" + x : "";
            return $"{(Db.SkillName.TryGetValue(k, out var nm) ? nm : k)}が Lv{after} に上がった！{u}" + (cm != null ? "\n" + cm : "");
        }

        // ================= 在庫 =================
        public double InvAmt(string id) { double a = 0; foreach (var l in inv) if (l.id == id && l.dish == null && (l.rem == null || l.subTaken != null)) a += l.amt; return a; }   // 未解体の残りは数えない（子部位を取ったものは数える）

        public Lot InvAdd(string id, double amt, int q, double fresh, string loc = null)
        {
            var I = Db.I(id); loc = loc ?? I?.store ?? "fridge";
            int uid = ++uidc;   // ブラウザ版と同じく、まとめるときも番号を1つ使う
            var same = inv.FirstOrDefault(x => x.dish == null && !Parts.Held(x) && x.id == id && x.q == q && x.loc == loc && Math.Abs(x.fresh - fresh) < 3);
            if (same != null) { same.fresh = (same.fresh * same.amt + fresh * amt) / (same.amt + amt); same.amt += amt; Parts.AfterAdd(this, same, id, q); return same; }
            var l = new Lot { uid = uid, id = id, amt = amt, q = q, fresh = fresh, loc = loc, day = day };
            inv.Add(l); seen.Add(id); Parts.AfterAdd(this, l, id, q); return l;
        }

        /// <summary>古いものから使う。取れた量と、平均の品質・鮮度を返す</summary>
        public (double got, double q, double fresh) InvTake(string id, double amt)
        {
            double need = amt, qs = 0, fs = 0, got = 0;
            foreach (var l in inv.Where(x => x.id == id && x.dish == null && x.rem == null).OrderBy(x => x.fresh).ToList())
            {
                if (need <= 1e-6) break;
                var t = Math.Min(l.amt, need); l.amt -= t; need -= t; got += t; qs += l.q * t; fs += l.fresh * t;
            }
            inv.RemoveAll(x => x.dish == null && x.amt <= 1e-6);
            return got > 0 ? (got, qs / got, fs / got) : (0, 0, 0);
        }

        public double StorageUse(string loc)
        {
            double a = 0;
            foreach (var l in inv) if (l.loc == loc) a += l.Grams - (l.rem != null ? (Db.I(l.id)?.unitW ?? 0) - Parts.RemWeight(l.rem) : 0);
            return a;
        }
        public static double Cap(string loc) => ((Db.Cap.TryGetValue(loc, out var c) ? c : loc == "room" ? 15000 : loc == "fridge" ? 9000 : 4000) + (loc == "fridge" && S != null && S.tools.Contains("bigfridge") ? 12000 : 0)) * (1 + (S != null ? S.facStorage : 0) * .5);   // 大型冷蔵庫（parts.js の applyCap）

        /// <summary>一日たつと鮮度が下がる（冷凍はほぼ止まる、冷蔵向きを常温に置くと早く落ちる）</summary>
        public void DecayDay()
        {
            var ageBefore = inv.Where(l => l.age != null).ToDictionary(l => l, l => l.fresh);
            foreach (var l in inv)
            {
                var I = Db.I(l.id); double shelf = l.dish != null ? 3 : I != null && I.shelf > 0 ? I.shelf : 30, mult = 1;
                if (l.loc == "freezer") mult = .06; else if (l.loc == "room" && I?.store == "fridge") mult = 3.5; else if (l.loc == "fridge" && I?.store == "room") mult = .8;
                double kk = 1; if (l.dish != null && layoutOwned.Contains("chiller")) kk *= .5; if (l.dish == null && (l.loc == "fridge" || l.loc == "freezer") && layoutOwned.Contains("vacuum")) kk *= .6;   // ブラストチラー・真空包装機（facil.js）
                l.fresh = Math.Max(0, l.fresh - 100 / shelf * mult * (l.dish != null ? 1 : .9) * kk);
                if (l.loc == "freezer") l.frozen = true;
            }
            Parts.AgeDay(this, ageBefore);
        }

        // ================= 店 =================
        public bool ShopOpen(Shop s) => s.need <= 0 || dishes >= s.need || (s.id == "luxury" && money > 150000);
        public bool IngAvail(Ing I) => (I.license == null || tools.Contains(I.license)) && !(I.tier >= 1 && dishes < 1) && I.tier < 9 && ShopLv.IngOpen(this, I.id);   // 免許がいる食材（ふぐなど）は免許を取るまで売っていない

        public double PriceMul(Ing I, Shop shop)
        {
            double r = (HashStr(I.id + ":" + day) % 1000) / 1000.0;
            double m = 1 + (r - .5) * .3;
            if (I.cat == "野菜" && (Season == "夏" || Season == "秋")) m *= .9;
            if (I.cat == "野菜" && Season == "冬") m *= 1.1;
            return m * shop.mul * SeasonEvent.PriceMul(this, I.id);   // 季節のイベントの割引
        }

        public List<Offer> Offers(Shop sh)
        {
            var L = new List<Offer>();
            foreach (var I in Db.IngList)
            {
                if (!I.shops.Contains(sh.id) || !IngAvail(I) || I.free) continue;
                int q = sh.q0 + (int)(HashStr(I.id + sh.id + day) % (uint)(sh.q1 - sh.q0 + 1));
                int fresh = (int)Math.Round(sh.f0 + (sh.f1 - sh.f0) * ((HashStr(I.id + day + sh.id) % 100) / 100.0), MidpointRounding.AwayFromZero);   // JS の Math.round と同じ丸め
                L.Add(new Offer { I = I, shop = sh, q = I.IsSeason ? Math.Max(2, q - 1) : q, fresh = fresh, price = (int)Math.Round(I.price * PriceMul(I, sh), MidpointRounding.AwayFromZero) });
            }
            return L;
        }

        // ================= はじめる・セーブ =================
        // セーブスロット（3つ）。スロット1は前からのセーブと同じ場所
        public const int SlotN = 3; public static int Slot = 1;
        const string SlotPref = "cookinglife.unity.slot";
        public static string SlotKey(int n) => n == 1 ? SaveKey : SaveKey + ".s" + n;
        public static string Key => SlotKey(Slot);
        public static void InitSlot() { int.TryParse(PlayerPrefs.GetString(SlotPref, "1"), out int n); Slot = Math.Min(SlotN, Math.Max(1, n)); }
        public static void SetSlot(int n) { Slot = n; PlayerPrefs.SetString(SlotPref, n.ToString()); PlayerPrefs.Save(); }
        public static bool HasSlot(int n) => PlayerPrefs.HasKey(SlotKey(n)) && PlayerPrefs.GetString(SlotKey(n), "") != "";
        public static bool AnySave => Enumerable.Range(1, SlotN).Any(HasSlot);
        public static void ClearSlot(int n) { PlayerPrefs.SetString(SlotKey(n), ""); PlayerPrefs.Save(); }
        public static void CopySlot(int to) { Save(); PlayerPrefs.SetString(SlotKey(to), PlayerPrefs.GetString(Key, "")); PlayerPrefs.Save(); }
        /// <summary>枠の中身の要約（何日目・所持金・スタート環境・最後のセーブ）。空きなら null</summary>
        public static string SlotDesc(int n)
        {
            if (!HasSlot(n)) return null; var o = Json.Parse(PlayerPrefs.GetString(SlotKey(n))); if (J.O(o) == null) return "読み込めないデータ";
            var env = Db.Envs.FirstOrDefault(e => e.id == J.S(o, "env", "home"));
            var at = J.S(o, "savedAt", "");
            return $"{J.I(o, "day", 1)}日目・{Yen(J.I(o, "money"))}" + (env != null ? "・" + env.name : "") + (at != "" ? "\n最後のセーブ " + at : "");
        }
        public static bool HasSave => HasSlot(Slot);

        public static void New(string envId)
        {
            var e = Db.EnvOf(envId);
            S = new State { env = e.id, money = e.money, restOwned = e.rest };
            StaffSys.RefreshApplicants(S);
            foreach (var t in e.tools) S.tools.Add(t);
            S.knife = e.knife ?? "santoku"; S.sharp = e.sharp; if (e.knives.Count > 0) S.knives = new List<string>(e.knives);
            if (e.id == "lab") S.skills["taste"] = 180;
            S.panTool = e.pan ?? "nonstick"; if (e.pans.Count > 0) S.pans = new List<string>(e.pans);
            foreach (var (id, amt) in e.pantry) if (Db.I(id) != null) S.InvAdd(id, amt, 2, 100);
            Save();
        }

        static string N(double v) => v.ToString("0.###", CultureInfo.InvariantCulture);
        static string NR(double v) => v.ToString("R", CultureInfo.InvariantCulture);
        static string Q(string s) => "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";

        public static void Save()
        {
            if (S == null || S.c1) return;   // C-1グランプリ中はセーブしない
            var sb = new StringBuilder("{");
            sb.Append($"\"savedAt\":{Q(DateTime.Now.ToString("M/d HH:mm"))},");
            sb.Append($"\"env\":{Q(S.env)},\"day\":{S.day},\"min\":{S.min},\"money\":{S.money},\"dishes\":{S.dishes},\"uidc\":{S.uidc},\"waste\":{S.waste},");
            sb.Append($"\"restOwned\":{(S.restOwned ? "true" : "false")},\"rep\":{N(S.rep)},\"rest\":{Rest.ToJson(S.rest)},\"cafe\":{Cafe.ToJson(S.cafe)},\"drinks\":{S.drinks},\"contest\":{(S.contest == null ? "null" : Q(S.contest))},\"wins\":{S.wins},\"shopLv\":{{\"xp\":{N(S.shopXp)}}},\"farm\":{Farm.ToJson(S.farm)},\"research\":{Parts.ToJson(S.research)},\"prodAll\":{Ranch.ToJson(S)},\"facAll\":{Factory.ToJson(S)},\"mkt\":{Market.ToJson(S)},\"corpAll\":{Corp.ToJson(S)},\"welfare\":{(S.welfare ? "true" : "false")},\"branches\":{Ser.To(S.branches)},\"autoShiftStores\":{Ser.To(S.autoShiftStores)},\"login\":{Ser.To(S.login)},\"bento\":{Ser.To(S.bento)},\"chefPts\":{Ser.To(S.chefPts)},\"makanai\":{Ser.To(S.makanai)},\"rcook\":{Ser.To(S.rcook)},\"rank\":{Ser.To(S.rank)},\"diary\":{Ser.To(S.diary)},\"plan\":{Ser.To(S.plan)},\"guide\":{Ser.To(S.guide)},\"tut\":{Ser.To(S.tut)},\"quest\":{Ser.To(S.quest)},\"ach\":{Ser.To(S.ach)},\"evt\":{Ser.To(S.evt)},\"goal\":{Ser.To(S.goal)},\"layout\":{Ser.To(S.layout)},\"templates\":{Ser.To(S.templates)},\"wasteDay\":{NR(S.wasteDay)},\"custom\":[{string.Join(",", S.custom.Select(c => $"{{\"id\":{Q(c.id)},\"base\":{Q(c.baseId)},\"name\":{Q(c.name)},\"agedTender\":{NR(c.agedTender)},\"alias\":{Q(c.alias)},\"water\":{(c.water.HasValue ? NR(c.water.Value) : "null")},\"shelf\":{(c.shelf.HasValue ? NR(c.shelf.Value) : "null")},\"taste\":[{string.Join(",", c.taste.Select(NR))}],\"mixComp\":{(c.mixComp == null ? "null" : "{" + string.Join(",", c.mixComp.Select(kv => Q(kv.Key) + ":" + NR(kv.Value))) + "}")},\"fpW\":{NR(c.fpW)},\"fpStore\":{Q(c.fpStore)},\"fpSpr\":{Q(c.fpSpr)},\"sauceCol\":{Q(c.sauceCol)}}}"))}],\"bait\":{S.bait},\"forage\":{Farm.ToJson(S.forage)},\"restAuto\":{{\"on\":{(S.restAuto.on ? "true" : "false")},\"autoBuy\":{(S.restAuto.autoBuy ? "true" : "false")},\"open\":{S.restAuto.open},\"close\":{S.restAuto.close}}},\"staff\":[{string.Join(",", S.staff.Select(StaffSys.ToJson))}],\"applicants\":[{string.Join(",", S.applicants.Select(StaffSys.ToJson))}],\"schoolDay\":{S.schoolDay},\"staffIdc\":{S.staffIdc},\"autoShiftMain\":{(S.autoShiftMain ? "true" : "false")},\"inv\":[");
            sb.Append(string.Join(",", S.inv.Select(LotToJson)));
            sb.Append("],\"seen\":[").Append(string.Join(",", S.seen.Select(Q))).Append("],\"tools\":[").Append(string.Join(",", S.tools.Select(Q))).Append("],");
            sb.Append("\"skills\":{").Append(string.Join(",", S.skills.Select(kv => Q(kv.Key) + ":" + N(kv.Value)))).Append("},");
            sb.Append($"\"knife\":{Q(S.knife)},\"sharp\":{N(S.sharp)},\"knives\":[{string.Join(",", S.knives.Select(Q))}],\"boardDirty\":{(S.boardDirty ? "true" : "false")},\"layoutOwned\":[{string.Join(",", S.layoutOwned.Select(Q))}],\"facil\":{{\"storage\":{S.facStorage},\"counter\":{S.facCounter},\"flow\":{S.facFlow},\"stove\":{S.facStove}}},");
            sb.Append("\"board\":[").Append(string.Join(",", S.board.Select(Kitchen.ToJson))).Append("],");
            sb.Append($"\"bowl\":{Cook.BowlJson(S.bowl)},");
            sb.Append($"\"pot\":{Cook.PotJson(S.pot)},");
            if (S.pan2 != null) sb.Append($"\"pan2\":{Cook.PanJson(S.pan2)},");
            if (S.pot2 != null) sb.Append($"\"pot2\":{Cook.PotJson(S.pot2)},");
            sb.Append($"\"s2\":{{\"pan\":{S.s2Pan},\"pot\":{S.s2Pot}}},");
            sb.Append($"\"plate\":{Cook.PlateJson(S.plate)},");
            sb.Append($"\"oven\":{Cook.OvenJson(S.oven)},");
            sb.Append($"\"sushi\":{SushiCook.StateJson(S.sushi)},");
            sb.Append($"\"pan\":{Cook.PanJson(S.pan)},\"panTool\":{Q(S.panTool)},\"pans\":[{string.Join(",", S.pans.Select(Q))}],\"kt\":{N(S.kt)},");
            sb.Append("\"log\":[").Append(string.Join(",", S.log.Select(Q))).Append("],");
            sb.Append("\"recipes\":[").Append(string.Join(",", S.recipes.Select(r => r.ToJson()))).Append("],");
            sb.Append("\"hotLog\":[").Append(string.Join(",", S.hotLog.Select(h => $"{{\"T\":{N(h.T)},\"protein\":{(h.protein ? "true" : "false")}}}"))).Append("],");
            sb.Append("\"seasonEv\":[").Append(string.Join(",", S.seasonEv.Select(e => $"{{\"id\":{Q(e.id)},\"g\":{N(e.g)},\"st\":{Q(e.st)},\"T\":{N(e.T)},\"when\":{Q(e.when)}}}"))).Append("],");
            sb.Append("\"spec\":{").Append(string.Join(",", S.spec.Select(kv => Q(kv.Key) + ":" + N(kv.Value)))).Append("},");
            sb.Append("\"discovered\":{").Append(string.Join(",", S.discovered.Select(kv => Q(kv.Key) + ":" + N(kv.Value)))).Append("},");
            sb.Append("\"debris\":[").Append(string.Join(",", S.debris.Select(d => $"{{\"key\":{Q(d.key)},\"x\":{N(d.x)},\"y\":{N(d.y)},\"w\":{N(d.w)}}}"))).Append("]}");
            PlayerPrefs.SetString(Key, sb.ToString());
            PlayerPrefs.Save();
        }

        /// <summary>在庫の1ロットを JSON にする／もどす（市場に預けた料理の保存にも使う）</summary>
        public static string LotToJson(Lot l) => $"{{\"uid\":{l.uid},\"id\":{Q(l.id)},\"amt\":{N(l.amt)},\"q\":{l.q},\"fresh\":{N(l.fresh)},\"loc\":{Q(l.loc)},\"day\":{l.day},\"frozen\":{(l.frozen ? "true" : "false")}" + (l.dish != null ? $",\"dishName\":{Q(l.dishName)},\"dishScore\":{l.dishScore},\"dish\":{Kitchen.ToJson(l.dish)}" : "") + Parts.LotExtra(l) + "}";
        public static Lot LotFromJson(object x)
        {
            var l = new Lot { uid = J.I(x, "uid"), id = J.S(x, "id"), amt = J.D(x, "amt"), q = J.I(x, "q", 2), fresh = J.D(x, "fresh", 100), loc = J.S(x, "loc", "fridge"), day = J.I(x, "day", 1), frozen = J.B(x, "frozen"), dishName = J.S(x, "dishName", null), dishScore = J.I(x, "dishScore", -1), dish = J.O(J.G(x, "dish")) != null ? Kitchen.FromJson(J.G(x, "dish")) : null };
            Parts.LotExtraFrom(l, x); return l;
        }

        public static bool Load()
        {
            if (!HasSave) return false;
            var o = Json.Parse(PlayerPrefs.GetString(Key));
            if (J.O(o) == null) return false;
            S = new State
            {
                env = J.S(o, "env", "home"), day = J.I(o, "day", 1), min = J.I(o, "min", 540), money = J.I(o, "money"), dishes = J.I(o, "dishes"),
                uidc = J.I(o, "uidc", 1), waste = J.I(o, "waste"), restOwned = J.B(o, "restOwned"), rep = J.D(o, "rep", 2.5)
            };
            foreach (var x in J.L(J.G(o, "custom")))   // 熟成で作った食材は在庫より先に登録する
            {
                var c = new CustomIng { id = J.S(x, "id"), baseId = J.S(x, "base"), name = J.S(x, "name"), agedTender = J.D(x, "agedTender"), taste = J.L(J.G(x, "taste")).Select(v => v is double d ? d : 0).ToArray(), mixComp = J.O(J.G(x, "mixComp")) != null ? new Dictionary<string, double>() : null, alias = J.S(x, "alias", null), water = J.G(x, "water") is double cw ? cw : (double?)null, shelf = J.G(x, "shelf") is double cs ? cs : (double?)null, fpW = J.D(x, "fpW"), fpStore = J.S(x, "fpStore", null), fpSpr = J.S(x, "fpSpr", null), sauceCol = J.S(x, "sauceCol", null) };
                if (J.O(J.G(x, "mixComp")) != null) foreach (var kv in J.O(J.G(x, "mixComp"))) c.mixComp[kv.Key] = kv.Value is double d2 ? d2 : 0;
                S.custom.Add(c); Db.AddCustom(c);
            }
            foreach (var x in J.L(J.G(o, "inv")))
            {
                S.inv.Add(LotFromJson(x));
            }
            foreach (var x in J.L(J.G(o, "seen"))) S.seen.Add(J.Str(x));
            if (J.G(o, "tools") != null) foreach (var x in J.L(J.G(o, "tools"))) S.tools.Add(J.Str(x));
            else foreach (var t in Db.EnvOf(S.env).tools) S.tools.Add(t);
            if (J.O(J.G(o, "skills")) != null) foreach (var kv in J.O(J.G(o, "skills"))) S.skills[kv.Key] = kv.Value is double d ? d : 0;
            var env0 = Db.EnvOf(S.env);
            S.knife = J.S(o, "knife", env0.knife ?? "santoku"); S.sharp = J.D(o, "sharp", env0.sharp);
            if (J.G(o, "knives") != null) S.knives = J.L(J.G(o, "knives")).Select(J.Str).ToList(); else if (env0.knives.Count > 0) S.knives = new List<string>(env0.knives);
            S.rest = Rest.FromJson(J.G(o, "rest")); S.cafe = Cafe.FromJson(J.G(o, "cafe")); S.drinks = J.I(o, "drinks"); S.contest = J.S(o, "contest", null); S.wins = J.I(o, "wins"); S.shopXp = J.D(J.G(o, "shopLv"), "xp"); S.farm = Farm.FarmFromJson(J.G(o, "farm")); S.research = Parts.FromJson(J.G(o, "research")); Ranch.FromJson(S, J.G(o, "prodAll")); Factory.FromJson(S, J.G(o, "facAll")); Market.FromJson(S, J.G(o, "mkt")); Corp.FromJson(S, J.G(o, "corpAll")); S.welfare = J.B(o, "welfare"); S.layout = J.G(o, "layout") != null ? Ser.From<LayoutState>(J.G(o, "layout")) : null; S.templates = J.G(o, "templates") != null ? Ser.From<List<PlateTpl>>(J.G(o, "templates")) ?? new List<PlateTpl>() : new List<PlateTpl>(); S.goal = J.G(o, "goal") != null ? Ser.From<GoalState>(J.G(o, "goal")) : null; S.evt = J.G(o, "evt") != null ? Ser.From<EvtState>(J.G(o, "evt")) : null; S.ach = J.G(o, "ach") != null ? Ser.From<AchState>(J.G(o, "ach")) : null; S.quest = J.G(o, "quest") != null ? Ser.From<QuestState>(J.G(o, "quest")) : null; S.tut = J.G(o, "tut") != null ? Ser.From<TutState>(J.G(o, "tut")) : null; S.guide = J.G(o, "guide") != null ? Ser.From<GuideRef>(J.G(o, "guide")) : null; S.login = J.G(o, "login") != null ? Ser.From<LoginState>(J.G(o, "login")) ?? new LoginState() : new LoginState(); S.bento = J.G(o, "bento") != null ? Ser.From<BentoState>(J.G(o, "bento")) : null; S.chefPts = J.G(o, "chefPts") != null ? Ser.From<ChefPtsState>(J.G(o, "chefPts")) : null; S.makanai = J.G(o, "makanai") != null ? Ser.From<MakanaiState>(J.G(o, "makanai")) : null; S.rcook = J.G(o, "rcook") != null ? Ser.From<RcState>(J.G(o, "rcook")) : null; S.rank = J.G(o, "rank") != null ? Ser.From<RankState>(J.G(o, "rank")) : null; S.diary = J.G(o, "diary") != null ? Ser.From<DiaryState>(J.G(o, "diary")) : null; S.plan = J.G(o, "plan") != null ? Ser.From<PlanState>(J.G(o, "plan")) : null; if (J.G(o, "branches") != null) S.branches = Ser.From<List<Branch>>(J.G(o, "branches")) ?? new List<Branch>(); if (J.G(o, "autoShiftStores") != null) S.autoShiftStores = Ser.From<List<string>>(J.G(o, "autoShiftStores")) ?? new List<string>(); S.wasteDay = J.D(o, "wasteDay"); S.bait = J.I(o, "bait"); S.forage = Farm.ForageFromJson(J.G(o, "forage"));
            { var ra = J.G(o, "restAuto"); if (J.O(ra) != null) S.restAuto = new RestAutoState { on = J.B(ra, "on"), autoBuy = J.D(ra, "autoBuy", 1) > 0, open = J.I(ra, "open", 660), close = J.I(ra, "close", 1260) }; }
            foreach (var x in J.L(J.G(o, "staff"))) S.staff.Add(StaffSys.FromJson(x));
            foreach (var x in J.L(J.G(o, "applicants"))) S.applicants.Add(StaffSys.FromJson(x));
            S.schoolDay = J.I(o, "schoolDay"); S.staffIdc = Math.Max(J.I(o, "staffIdc"), S.staff.Concat(S.applicants).Select(x => x.id).DefaultIfEmpty(0).Max()); S.autoShiftMain = J.B(o, "autoShiftMain");
            S.boardDirty = J.B(o, "boardDirty"); foreach (var x in J.L(J.G(o, "layoutOwned"))) S.layoutOwned.Add(J.Str(x));
            { var fc = J.G(o, "facil"); if (fc != null) { S.facStorage = J.I(fc, "storage"); S.facCounter = J.I(fc, "counter"); S.facFlow = J.I(fc, "flow"); S.facStove = J.I(fc, "stove"); } }
            S.pan = Cook.PanFrom(J.G(o, "pan")); S.bowl = Cook.BowlFrom(J.G(o, "bowl")); S.pot = Cook.PotFrom(J.G(o, "pot")); { var a2 = J.G(o, "pan2"); if (a2 != null) S.pan2 = Cook.PanFrom(a2); var b2 = J.G(o, "pot2"); if (b2 != null) S.pot2 = Cook.PotFrom(b2); var s2 = J.G(o, "s2"); if (s2 != null) { S.s2Pan = Math.Max(1, J.I(s2, "pan")); S.s2Pot = Math.Max(1, J.I(s2, "pot")); } } S.plate = Cook.PlateFrom(J.G(o, "plate")); S.oven = Cook.OvenFrom(J.G(o, "oven")); S.sushi = SushiCook.StateFrom(J.G(o, "sushi")); S.kt = J.D(o, "kt"); S.minF = S.min;
            S.panTool = J.S(o, "panTool", env0.pan ?? "nonstick");
            foreach (var x in J.L(J.G(o, "log"))) if (x is string ls) S.log.Add(ls);
            foreach (var x in J.L(J.G(o, "recipes"))) S.recipes.Add(MyRecipe.FromJson(x));
            foreach (var x in J.L(J.G(o, "hotLog"))) S.hotLog.Add(new HotLog { T = J.D(x, "T"), protein = J.B(x, "protein") });
            foreach (var x in J.L(J.G(o, "seasonEv"))) S.seasonEv.Add(new SeasonEv { id = J.S(x, "id"), g = J.D(x, "g"), st = J.S(x, "st"), T = J.D(x, "T"), when = J.S(x, "when") });
            if (J.O(J.G(o, "spec")) != null) foreach (var kv in J.O(J.G(o, "spec"))) S.spec[kv.Key] = kv.Value is double sd ? sd : 0;
            if (J.O(J.G(o, "discovered")) != null) foreach (var kv in J.O(J.G(o, "discovered"))) S.discovered[kv.Key] = kv.Value is double d ? d : 0;
            if (J.G(o, "pans") != null) S.pans = J.L(J.G(o, "pans")).Select(J.Str).ToList(); else if (env0.pans.Count > 0) S.pans = new List<string>(env0.pans);
            foreach (var x in J.L(J.G(o, "board"))) S.board.Add(Kitchen.FromJson(x));
            foreach (var x in J.L(J.G(o, "debris"))) S.debris.Add(new Debris { key = J.S(x, "key"), x = J.D(x, "x"), y = J.D(x, "y"), w = J.D(x, "w", 90) });
            if (S.inv.Count == 0 && !J.O(o).ContainsKey("inv")) { var e = Db.EnvOf(S.env); foreach (var (id, amt) in e.pantry) if (Db.I(id) != null) S.InvAdd(id, amt, 2, 100); }   // 0.1.0 のセーブには在庫がない
            return true;
        }

        public static string Yen(int v) => "¥" + v.ToString("N0", CultureInfo.InvariantCulture);
        public static string Yen(double v) => Yen((int)Math.Round(v));
    }
}
