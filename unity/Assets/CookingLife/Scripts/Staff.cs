// スタッフ（ブラウザ版 screens.js makeApplicant・outdoor.js staffAutoCook など・ui.js staffJob・hr.js 人事と自動営業）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    public class StaffBusy { public Customer c; public int rid; public double done; }
    public class Att { public bool off, absent; public int late; }

    public class Staff
    {
        public double kaitai;   // 解体の経験（ブラウザ版 s.kaitai）
        public Dictionary<string, double> sk2; public string trainK, trainPrev; public int trainUntil;   // 仕事の腕（staff4.js）と研修
        public string assign, frole; public double husb, fsk;   // 担当（牧場 ranch・養殖場 aqua）と飼育技術（ranch.js）
        public int id, age, days, served; public string name, trait, hope, kind, role = "all", title = "一般スタッフ", track = "cook", want = "一般スタッフ", store = "main", payType = "hour";
        public Dictionary<string, int> sk = new Dictionary<string, int>(); public Dictionary<string, double> xp = new Dictionary<string, double> { { "knife", 0 }, { "heat", 0 }, { "taste", 0 }, { "plate", 0 } };
        public int testSc = -1, testTm;   // 実技試験の結果（-1 はまだ）。成長の速さがわかる
        public double growth = 1, wage, fatigue, sat = 70, health = 90, motiv = 70, rel = 60, adapt = 30, eval = 60, payRate = 950;
        public int[][] shift = new int[7][]; public List<string> log = new List<string>(); public Dictionary<int, double> mastery = new Dictionary<int, double>();
        [NonSerialized] public StaffBusy busy;
        public int Sk(string k) => sk.TryGetValue(k, out var v) ? v : 1;
        public double Mastery(int rid) => mastery.TryGetValue(rid, out var v) ? v : 0;
    }

    /// <summary>自動営業の設定と今日の記録（ブラウザ版 S.rest.auto・issues・qsum）</summary>
    /// <summary>支店（hr.js の HR().stores）。スタッフによる自動営業だけの店</summary>
    public class Branch { public string id, name; public int seats = 8, open = 660, close = 1260, dayCount; public double rep = 2.5, total, daySales, qsum; public int qn, issStaff, issBusy, issIng; public double? clock; public List<RestMenu> menu = new List<RestMenu>(); }
    public class RestAutoState { public bool on, autoBuy = true; public int open = 660, close = 1260; public double? clock; public int issIng, issStaff, issBusy; public double qsum; public int qn; }

    public static partial class StaffSys
    {
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double R() => Rest.Random01();
        static double Rnd(double v) => Math.Round(v, MidpointRounding.AwayFromZero);
        public static readonly string[] Keys = { "knife", "heat", "taste", "plate" };
        public static readonly Dictionary<string, string> KeyName = new Dictionary<string, string> { { "knife", "包丁" }, { "heat", "火加減" }, { "taste", "味覚" }, { "plate", "盛り付け" } };
        static readonly string[] Names = { "ユウキ", "サクラ", "ハルト", "アオイ", "リク", "ミナト", "コハル", "ソウタ", "メイ", "カイ" };
        static readonly string[] Traits = { "手先が器用", "味覚が鋭い", "体力がある", "のんびり屋", "几帳面", "研究熱心" };
        static readonly string[] Hopes = { "昼に働きたい", "週5日働きたい", "和食を学びたい", "調理全般を経験したい" };
        public static readonly (string name, int bonus)[] Titles = { ("一般スタッフ", 0), ("リーダー", 1500), ("店長", 3000), ("料理長", 3000), ("部門責任者", 4000), ("統括マネージャー", 6000), ("工場長", 5000) };
        public static readonly Dictionary<string, string> Tracks = new Dictionary<string, string> { { "cook", "調理" }, { "hall", "接客" }, { "mgmt", "管理" } };
        public static readonly Dictionary<string, string> Roles = new Dictionary<string, string> { { "all", "なんでも" }, { "prep", "下処理" }, { "heat", "加熱" }, { "plate", "盛り付け" }, { "hall", "ホール" } };
        const double OtMul = 1.25; public const double Welfare = .15;

        public static Staff MakeApplicant(State S, string kind)
        {
            int bs = kind == "scout" ? 5 : kind == "school" ? 1 : 2;
            var s = new Staff { id = ++S.staffIdc, kind = kind };   // 食材の番号とは別に数える（料理の評価に影響しないように）
            foreach (var k in Keys) s.sk[k] = (int)Clamp(bs + Math.Floor(R() * 3) - (kind == "school" ? 0 : 1), 1, 10);
            int tot = s.sk.Values.Sum();
            s.name = Names[(int)(R() * Names.Length)]; s.age = 18 + (int)(R() * 30);
            s.growth = kind == "school" ? 1.8 : .9 + R() * .6; s.trait = Traits[(int)(R() * Traits.Length)];
            s.wage = Rnd((2500 + tot * 450) / 100.0) * 100; s.hope = Hopes[(int)(R() * 4)];
            // 名前がかぶらないように（在籍・応募者にいない名前から選ぶ）
            var used = new HashSet<string>(S.staff.Concat(S.applicants).Select(x => x.name));
            var free = Names.Where(n => !used.Contains(n)).ToArray();
            if (free.Length > 0) s.name = free[(int)(R() * free.Length)];
            // 時給は腕で決める（希望時給と同じ式：1000円＋腕の平均×110円）。wage は1日8時間ぶん
            s.wage = Rnd((1000 + Ability(s) * 110) / 10) * 10 * 8;
            HrBonus(S, s);
            return s;
        }
        public static void RefreshApplicants(State S) { S.applicants.Clear(); S.applicants.Add(MakeApplicant(S, "ad")); if (R() < .5) S.applicants.Add(MakeApplicant(S, "ad")); }

        /// <summary>採用したときに人事の項目をそろえる（ブラウザ版 hrInit）</summary>
        public static void HrInit(Staff s)
        {
            s.payType = "hour"; s.payRate = Math.Max(950, Rnd((s.wage > 0 ? s.wage : 6000) / 8 / 10) * 10);
            s.track = s.Sk("heat") + s.Sk("knife") >= s.Sk("plate") * 2 ? "cook" : "hall"; s.motiv = s.sat;
            s.shift = DefaultShift(s); s.want = R() < .4 ? "リーダー" : R() < .5 ? "料理長" : "一般スタッフ";
        }
        public static int[][] DefaultShift(Staff s) { int a = (s.id * 3) % 7, b = (s.id * 3 + 3) % 7; return Enumerable.Range(0, 7).Select(d => d == a || d == b ? null : new[] { 600, 1260 }).ToArray(); }
        public static double Hrs(int[] sh) => sh == null ? 0 : (sh[1] - sh[0]) / 60.0;
        public static double Ability(Staff s) => (s.Sk("knife") + s.Sk("heat") + s.Sk("taste") + s.Sk("plate")) / 4.0;
        static int TitleBonus(Staff s) { foreach (var t in Titles) if (t.name == s.title) return t.bonus; return 0; }
        public static double WantPay(Staff s) { double b = 1000 + Ability(s) * 110 + Math.Min(300, s.days * 2) + TitleBonus(s) / 8.0; return s.payType == "hour" ? Rnd(b / 10) * 10 : Rnd(b * 170 / 1000) * 1000; }
        public static double PaySat(Staff s) => Clamp(s.payRate / WantPay(s), .5, 1.4);
        public static double DayPay(Staff s, double h)
        {
            double ot = Math.Max(0, h - 8);
            double b = s.payType == "hour" ? s.payRate * (h - ot) + s.payRate * OtMul * ot : s.payRate / 30 + (s.payRate / 170) * OtMul * ot;
            return Rnd((b + (h > 0 ? TitleBonus(s) : TitleBonus(s) / 2.0)) * (1 + (State.S != null && State.S.welfare ? Welfare : 0)));
        }
        public static double Compat(Staff a, Staff b) => (State.HashStr(Math.Min(a.id, b.id) + ":" + Math.Max(a.id, b.id)) % 100) / 100.0;
        public static bool OnShiftNow(State S, Staff s, int minute)
        {
            var sh = s.shift[Rest.Weekday(S)]; if (sh == null || !S.hrToday.TryGetValue(s.id, out var t) || t.absent || t.off) return false;
            return minute >= sh[0] + t.late && minute < sh[1];
        }
        /// <summary>朝の出欠（ブラウザ版 rollAttendance）</summary>
        public static void RollAttendance(State S)
        {
            S.hrToday.Clear(); S.hrTodayDay = S.day;
            foreach (var s in S.staff)
            {
                var sh = s.shift[Rest.Weekday(S)]; if (sh == null) { S.hrToday[s.id] = new Att { off = true }; continue; }
                double pAbs = Clamp((100 - s.health) / 300 + (s.fatigue > 85 ? .15 : 0) + (s.motiv < 30 ? .08 : 0), 0, .5), pLate = Clamp(.03 + (s.motiv < 50 ? .05 : 0) + (s.fatigue > 70 ? .05 : 0), 0, .3);
                if (R() < pAbs) { S.hrToday[s.id] = new Att { absent = true }; Log(s, $"{S.day}日目 欠勤"); continue; }
                var a = new Att { late = R() < pLate ? 15 + (int)(R() * 60) : 0 }; S.hrToday[s.id] = a;
                if (a.late > 0) Log(s, $"{S.day}日目 {a.late}分遅刻");
            }
            TrainAfterRoll(S);
        }
        static void Log(Staff s, string t) { s.log.Insert(0, t); if (s.log.Count > 20) s.log.RemoveRange(20, s.log.Count - 20); }

        public static List<string> LevelUp(Staff s)
        {
            var m = new List<string>();
            foreach (var k in Keys) { double need = 40 + s.Sk(k) * 30 / (s.growth > 0 ? s.growth : 1); if (s.xp[k] >= need && s.Sk(k) < 10) { s.xp[k] -= need; s.sk[k]++; m.Add($"{s.name}の{KeyName[k]}が{s.sk[k]}に上がった"); } }
            return m;
        }

        /// <summary>キッチンでの手伝い（ブラウザ版 staffJob）。お知らせの文を返す</summary>
        public static string Job(State S, Staff s, string job, List<Piece> tastePieces, List<Pool> tastePools)
        {
            if (s.fatigue > 90) return $"{s.name}は疲れている…今日は休ませよう";
            string msg;
            if (job == "prep")
            {
                int n = 0;
                foreach (var p in S.board)
                {
                    var I = Db.I(p.ing); if (I == null) continue;
                    if ((I.cat == "野菜" || I.cat == "香味野菜" || I.cat == "ハーブ") && !p.washed) { p.washed = true; n++; }
                    if (p.peel != null && p.peel < 1) { double loss = (I.peel > 0 ? I.peel : .05) * (1 - p.peel.Value) * (1.4 - s.Sk("knife") * .06); p.Scale(1 - loss); p.peel = 1; n++; }
                }
                if (n == 0) return "まな板に、洗ったり皮をむいたりする食材がありません";
                msg = $"{s.name}が下処理をした（洗う・皮むき {n}件）"; s.xp["knife"] += n * 4; S.LogStep($"{s.name}が下処理");
            }
            else if (job == "clean") { S.boardDirty = false; if (S.pan.pieces.Count == 0) { S.pan.fats.Clear(); S.pan.pool = new Pool(); } msg = $"{s.name}がまな板・器具を洗った"; }
            else
            {
                var edible = tastePieces.Where(p => Eval.PieceSafe(p).Count == 0 || p.maxCore > 60).ToList(); var pools = tastePools.Where(p => p != null && p.w > 1).ToList();
                if (edible.Count == 0 && pools.Count == 0) return "味見できるものがありません";
                var tv = Eval.TasteOf(edible, pools); double n = Clamp(.36 - s.Sk("taste") * .033, .03, .4);
                var per = tv.c.Select(x => x * (1 + (R() - .5) * 2 * n)).ToArray();
                msg = $"{s.name}「{string.Join("。", Eval.TasteComments(per).Take(3))}」"; s.xp["taste"] += 5;
            }
            s.fatigue = Clamp(s.fatigue + 6, 0, 100);
            var lv = LevelUp(s); return string.Join("\n", new[] { msg }.Concat(lv));
        }

        public static string Train(State S, Staff s, string k)
        {
            if (S.money < 2000) return "所持金が足りません"; if (s.fatigue > 80) return $"{s.name}は疲れています";
            S.money -= 2000; s.xp[k] += 30 * s.growth; s.fatigue += 20;
            return string.Join("\n", new[] { $"{s.name}が研修を受けた" }.Concat(LevelUp(s)));
        }
        public static string Teach(State S, Staff s, MyRecipe r)
        {
            if (s.fatigue > 85) return $"{s.name}は疲れています";
            s.mastery[r.uid] = Math.Min(1, s.Mastery(r.uid) + .2 * s.growth * (1 + s.Sk("knife") * .03)); s.fatigue += 10; s.xp["heat"] += 6; s.xp["plate"] += 4; S.min += 30;
            return string.Join("\n", new[] { $"{s.name}に実演で指導した（習熟度 {Rnd(s.mastery[r.uid] * 100)}%）" }.Concat(LevelUp(s)));
        }
        /// <summary>実技試験（ブラウザ版 data-test）</summary>
        public static (int sc, int tm, string note) Test(Staff a)
        {
            int sum = a.Sk("knife") + a.Sk("heat") + a.Sk("taste") + a.Sk("plate");
            if (a.testSc < 0) { a.testSc = (int)Rnd(Clamp(30 + sum * 1.6 + (R() - .5) * 14, 5, 98)); a.testTm = (int)Rnd(30 - (a.Sk("knife") + a.Sk("heat")) + R() * 6); }
            int sc = a.testSc, tm = a.testTm;
            return (sc, tm, sc > 70 ? "手際がよく、味付けも安定している。" : sc > 50 ? "基本はできているが、火加減にムラがある。" : "包丁さばきがまだぎこちない。");
        }
        // 成長の速さ：料理学校卒はもともとわかる。ほかは実技試験でわかる
        public static bool GrowKnown(Staff s) => s.testSc >= 0 || s.kind == "school";
        public static string GrowLabel(double g) => g >= 1.6 ? "とても速い ◎" : g >= 1.25 ? "速い ○" : g >= 1.05 ? "ふつう" : "ゆっくり △";
        public static string GrowNote(double g) => g >= 1.6 ? "仕事をするとぐんぐん腕が上がる。" : g >= 1.25 ? "腕が上がるのが早いほう。" : g >= 1.05 ? "ふつうのペースで腕が上がる。" : "腕が上がるのはゆっくり。";

        static double NeedAmt(Ing I, double g) => I.ByWeight ? g : Math.Max(1, Rnd(g / (I.unitW > 0 ? I.unitW : 1)));
        /// <summary>注文票の「スタッフに任せる」（ブラウザ版 staffAutoCook）</summary>
        public static string AutoCook(State S, Customer c, double now)
        {
            if (c == null || c.order.type != "menu") return null;
            var r = S.recipes.FirstOrDefault(x => x.uid == c.order.rid); if (r == null) return "レシピが見つかりません";
            var free = S.staff.Where(s => s.role != "hall" && s.fatigue < 90 && s.busy == null).ToList();
            if (free.Count == 0) return "手の空いているスタッフがいません";
            int maxCook = 2 + S.facCounter * 2; if (S.staff.Count(s => s.busy != null) >= maxCook) return $"作業台がいっぱいです（同時に{maxCook}品まで。設備の拡張で広げられます）";
            var st = free.OrderByDescending(s => s.Mastery(r.uid)).First();
            var need = r.ings.Where(i => Db.I(i.id) != null && !Db.I(i.id).free && Db.I(i.id).kind != "season" && i.g > 5).ToList();
            foreach (var i in need) { var I = Db.I(i.id); if (S.InvAmt(i.id) < NeedAmt(I, i.g) * .9) return $"材料不足：{I.name}"; }
            foreach (var i in need) { var I = Db.I(i.id); S.InvTake(i.id, Math.Min(NeedAmt(I, i.g), S.InvAmt(i.id))); }
            st.busy = new StaffBusy { c = c, rid = r.uid, done = now + 45000 * (1.5 - Ability(st) * .07) / Layout.Score(S).eff };
            c.staffCooking = st.name; return $"{st.name}が「{r.name}」を作り始めた";
        }
        /// <summary>スタッフの料理が仕上がったら出す（ブラウザ版 staffCookTick）</summary>
        public static List<string> CookTick(State S, double now)
        {
            var msgs = new List<string>();
            foreach (var s in S.staff)
            {
                if (s.busy == null || now < s.busy.done) continue;
                var c = s.busy.c; var r = S.recipes.FirstOrDefault(x => x.uid == s.busy.rid); double m = s.Mastery(s.busy.rid); s.busy = null;
                if (r == null || !S.rest.cust.Contains(c)) continue;
                int total = (int)Rnd(Clamp(r.score * (.55 + .35 * m + Ability(s) * .02) + (R() - .5) * 10, 10, 98));
                double k = total / (double)Math.Max(1, r.score);
                var ev = new DishEval { total = total, taste = r.taste * k, texture = r.texture * k, aroma = r.aroma * k, look = r.look * k, tech = r.tech * k, creat = r.creat * k, cls = r.cls, match = r.match, name = r.name,
                    c = r.c ?? new[] { .3, 1, .2, .1, 1, .1, 1, .5 }, W = r.W, temp = r.temp != 0 ? r.temp : 65, f = new Features(), cost = r.cost, avgQ = 2, drink = r.drink != null, kind = r.drink };
                foreach (var i in r.ings) ev.f.ingG[i.id] = i.g;
                s.mastery[r.uid] = Math.Min(1, m + .05); s.xp["heat"] += 8; s.xp["plate"] += 5; s.fatigue += S.layoutOwned.Contains("dishwasher") ? 12 * .6 : 12; msgs.AddRange(LevelUp(s));
                msgs.Add($"{s.name}の「{r.name}」が完成（{total}点）→ {c.name}へ");
                var res = Rest.Serve(S, c, ev, now); msgs.Add($"{res.name}「{res.words}」お会計 {State.Yen(res.pay)}"); if (res.referral != null) msgs.Add(res.referral);
            }
            return msgs;
        }
        static double UnitCost(string id) { var I = Db.I(id); if (I == null || I.buyQty <= 0) return 0; double per = I.price / (double)I.buyQty; return I.ByWeight ? per : per / (I.unitW > 0 ? I.unitW : 1); }
        /// <summary>スタッフがまかないレシピを考える（ブラウザ版 staffRecipeEvent）</summary>
        public static List<string> RecipeEvent(State S)
        {
            var msgs = new List<string>();
            foreach (var s in S.staff)
            {
                if (R() > .12 + s.Sk("taste") * .01) continue;
                var pool = S.inv.Where(l => l.dish == null && Db.I(l.id) != null && Db.I(l.id).kind != "season" && Db.I(l.id).kind != "drink").Select(l => l.id).Distinct().ToList();
                if (pool.Count < 2) continue;
                string a = pool[(int)(R() * pool.Count)]; var rest = pool.Where(x => x != a).ToList(); string b = rest[(int)(R() * rest.Count)];
                string na = Db.I(a).name.Replace("薄切り", ""), nb = Db.I(b).name.Replace("薄切り", "");
                string name = $"{s.name}風 {na}と{nb}の{new[] { "ソテー", "煮込み", "グリル", "和え物" }[(int)(R() * 4)]}";
                int score = (int)Rnd(50 + s.Sk("taste") * 3 + R() * 10);
                var r = new MyRecipe { uid = Kitchen.NewId(), name = name, cls = "創作料理", score = score, taste = score * .3, texture = score * .2, aroma = score * .15, look = score * .15, tech = score * .15, creat = 4,
                    cost = Rnd(120 * UnitCost(a) + 80 * UnitCost(b)), W = 200, day = S.day, plateType = "flat", byStaff = s.name };
                r.ings.Add((a, 120)); r.ings.Add((b, 80)); r.ings.Add(("salt", 1.5));
                r.steps.Add($"{s.name}が考案したまかない料理"); r.steps.Add($"{Db.I(a).name}と{Db.I(b).name}を組み合わせる");
                S.recipes.Insert(0, r); if (S.recipes.Count > 60) S.recipes.RemoveAt(S.recipes.Count - 1);
                msgs.Add($"{s.name}が新しいレシピ「{name}」を考案した！（マイレシピに追加）");
            }
            return msgs;
        }

        // ---------- 自動営業（ブラウザ版 hr.js） ----------
        public static int NowT(State S) => S.day * 1440 + S.min;
        public const int BranchPrice = 3000000, BranchUpkeep = 8000;
        public static string StoreName(State S, string id) => id == "main" ? "本店" : (S.branches.FirstOrDefault(b => b.id == id)?.name ?? "?");
        static List<Staff> StoreStaff(State S, string id, int minute) => S.staff.Where(s => s.store == id && s.assign == null && OnShiftNow(S, s, minute)).ToList();
        public static (List<Staff> L, List<Staff> cooks, List<Staff> hall, int cap) Capacity(State S, int minute, string id = "main")
        {
            var L = StoreStaff(S, id, minute); var cooks = L.Where(s => s.track == "cook" || s.role == "heat" || s.role == "all").ToList(); var hall = L.Where(s => s.track == "hall" || s.role == "hall").ToList();
            return (L, cooks, hall, Math.Min(cooks.Count * 6, Math.Max(1, hall.Count) * 8 + (cooks.Count > 0 ? 2 : 0)));
        }
        /// <summary>在庫から材料を使う。足りなければスーパー価格の1.15倍で仕入れる（ブラウザ版 buyFor）。仕入れられなければ null</summary>
        static int? BuyFor(State S, MyRecipe r)
        {
            var A = S.restAuto; double cost = 0;
            foreach (var i in r.ings)
            {
                var I = Db.I(i.id); if (I == null || I.free) continue;
                double need = I.ByWeight ? i.g : i.g / (I.unitW > 0 ? I.unitW : 100), have = S.InvAmt(i.id), per = I.price / Math.Max(1e-6, I.buyQty > 0 ? I.buyQty : 1);
                if (have >= need) { S.InvTake(i.id, need); cost += per * need; continue; }
                if (!A.autoBuy || I.shops.Count == 0) return null;
                double lack = need - have; if (have > 0) S.InvTake(i.id, have); double c = per * lack * 1.15; if (S.money < c) return null; S.money -= (int)Math.Round(c); cost += c;
            }
            return (int)Rnd(cost);
        }
        /// <summary>支店の1時間（ブラウザ版 simStoreHour の支店のとき）</summary>
        static void SimBranchHour(State S, Branch st, int minute)
        {
            var menu = st.menu; if (menu.Count == 0) return;
            var C = Capacity(S, minute, st.id);
            if (C.cooks.Count == 0) { st.issStaff++; return; }
            double peak = (minute >= 690 && minute < 810) || (minute >= 1080 && minute < 1230) ? 1.8 : .7; int wk = Rest.Weekday(S);
            double demand = st.seats * .55 * peak * (wk >= 5 ? 1.3 : 1) * (S.Weather == "雨" ? .75 : 1) * (.55 + st.rep * .18);
            int n = (int)Rnd(demand * (.7 + R() * .6)); int served = Math.Min(n, C.cap); if (n > C.cap) st.issBusy += n - C.cap;
            bool mgr = S.staff.Any(s => s.store == st.id && s.title == "店長"), head = S.staff.Any(s => s.store == st.id && s.title == "料理長");
            for (int i = 0; i < served; i++)
            {
                var m = menu[(int)(R() * menu.Count)]; var r = S.recipes.FirstOrDefault(x => x.uid == m.rid); if (r == null) continue;
                int cost = (int)Rnd(r.cost * 1.1);
                var cook = C.cooks[i % C.cooks.Count]; double cond = cook.motiv / 100 * .4 + (100 - cook.fatigue) / 100 * .3 + cook.health / 100 * .3;
                double q = Clamp(r.score * (.55 + Ability(cook) * .03 + cook.Mastery(r.uid) * .25 + (head ? .05 : 0)) * (.8 + cond * .25), 5, 100);
                double svc = C.hall.Count > 0 ? Clamp(C.hall.Sum(s => s.Sk("plate") + s.motiv / 25) / C.hall.Count / 10, .3, 1.1) : .45;
                double happy = q / 100 * .7 + svc * .3 + (m.price < r.cost * 3 ? .05 : m.price > r.cost * 5 ? -.08 : 0);
                S.money += m.price; ShopLv.XP(S, m.price / 100.0); st.daySales += m.price; st.dayCount++; st.total += m.price;
                Factory.Book(S, "レストラン", m.price, $"{st.name}：{m.name}"); Factory.Book(S, "レストラン", -cost, "食材費", "cogs");
                st.rep = Clamp(st.rep + (happy - .62) * .02 * (mgr ? 1.2 : 1), 0, 5); cook.served++; cook.eval = Clamp(cook.eval * .98 + q * .02, 0, 100); cook.mastery[r.uid] = Math.Min(1, cook.Mastery(r.uid) + .005);
                st.qsum += q; st.qn++;
            }
        }
        static void SimHour(State S, int minute)
        {
            var R0 = S.rest; var menu = R0.menu; if (menu.Count == 0) return; var A = S.restAuto;
            var C = Capacity(S, minute);
            if (C.cooks.Count == 0) { A.issStaff++; return; }
            double peak = (minute >= 690 && minute < 810) || (minute >= 1080 && minute < 1230) ? 1.8 : .7; int wk = Rest.Weekday(S);
            double demand = R0.seats * .55 * peak * (wk >= 5 ? 1.3 : 1) * (S.Weather == "雨" ? .75 : 1) * (.55 + S.rep * .18);
            int n = (int)Rnd(demand * (.7 + R() * .6)); int served = Math.Min(n, C.cap); if (n > C.cap) A.issBusy += n - C.cap;
            bool mgr = S.staff.Any(s => s.store == "main" && s.title == "店長"), head = S.staff.Any(s => s.store == "main" && s.title == "料理長");
            for (int i = 0; i < served; i++)
            {
                var m = menu[(int)(R() * menu.Count)]; var r = S.recipes.FirstOrDefault(x => x.uid == m.rid); if (r == null) continue;
                var cost = BuyFor(S, r); if (cost == null) { A.issIng++; continue; }
                Factory.Book(S, "レストラン", -cost.Value, "食材費", "cogs");   // 売上は一日の締めで「レストラン売上」としてまとめてつける
                var cook = C.cooks[i % C.cooks.Count]; double cond = cook.motiv / 100 * .4 + (100 - cook.fatigue) / 100 * .3 + cook.health / 100 * .3;
                double q = Clamp(r.score * (.55 + Ability(cook) * .03 + cook.Mastery(r.uid) * .25 + (head ? .05 : 0)) * (.8 + cond * .25), 5, 100);
                double svc = C.hall.Count > 0 ? Clamp(C.hall.Sum(s => s.Sk("plate") + s.motiv / 25) / C.hall.Count / 10, .3, 1.1) : .45;
                double happy = q / 100 * .7 + svc * .3 + (m.price < r.cost * 3 ? .05 : m.price > r.cost * 5 ? -.08 : 0);
                S.money += m.price; ShopLv.XP(S, m.price / 100.0); R0.daySales += m.price; R0.dayCount++; R0.total += m.price;
                S.rep = Clamp(S.rep + (happy - .62) * .02 * (mgr ? 1.2 : 1), 0, 5); cook.served++; cook.eval = Clamp(cook.eval * .98 + q * .02, 0, 100); cook.mastery[r.uid] = Math.Min(1, cook.Mastery(r.uid) + .005);
                A.qsum += q; A.qn++;
            }
        }
        /// <summary>自動営業を、前に計算した時刻から今まで1時間ずつ進める（ブラウザ版 restAutoTick）</summary>
        public static void AutoTick(State S, bool final)
        {
            var A = S.restAuto; int T = NowT(S);
            if (S.restOwned && A.on)
            {
                if (A.clock == null) A.clock = T;
                double t = Math.Ceiling(A.clock.Value / 60) * 60; double end = final ? S.day * 1440 + A.close : T; int g = 0;
                while (t < end && g++ < 30) { int m = (int)(t % 1440); if ((int)Math.Floor(t / 1440) == S.day && m >= A.open && m < A.close) SimHour(S, m); t += 60; }
                A.clock = Math.Max(A.clock.Value, end);
            }
            foreach (var st in S.branches)
            {
                if (st.clock == null) st.clock = T;
                double t = Math.Ceiling(st.clock.Value / 60) * 60; double end = final ? S.day * 1440 + st.close : T; int g = 0;
                while (t < end && g++ < 30) { int m = (int)(t % 1440); if ((int)Math.Floor(t / 1440) == S.day && m >= st.open && m < st.close) SimBranchHour(S, st, m); t += 60; }
                st.clock = Math.Max(st.clock.Value, end);
            }
        }
        public static void AutoShift(State S, string id = "main")
        {
            int open, close; if (id == "main") { open = S.restAuto.open; close = S.restAuto.close; } else { var b = S.branches.FirstOrDefault(x => x.id == id); if (b == null) return; open = b.open; close = b.close; }
            var A = new { open, close }; var L = S.staff.Where(s => s.store == id).ToList(); if (L.Count == 0) return;
            int len = A.close - A.open; int half = (int)(Rnd(len / 2.0 / 30) * 30);
            for (int i = 0; i < L.Count; i++)
            {
                int ii = i;
                L[i].shift = Enumerable.Range(0, 7).Select(d =>
                {
                    if ((d + ii) % 7 == 0 || (d + ii) % 7 == 3) return null; bool wk = d >= 5;
                    if (len <= 9 * 60 || wk) return new[] { A.open, Math.Min(A.close, A.open + 9 * 60) };
                    return ii % 2 == 1 ? new[] { A.open + half - 60, A.close } : new[] { A.open, A.open + half + 60 };
                }).ToArray();
            }
        }

        /// <summary>一日の締め（ブラウザ版 endDay とその上書き：給与・疲労・退職・自動営業・維持費）。締めの表の行と、お知らせを返す</summary>
        public static (List<(string n, int v)> lines, List<string> msgs) EndDay(State S)
        {
            Undo.Clear();
            var lines = new List<(string, int)>(); var msgs = new List<string>();
            // 人事（hr.js）
            if (S.hrTodayDay != S.day) RollAttendance(S);
            var work4 = Work(S);   // 担当の仕事（staff4.js）
            var quit = new List<Staff>();
            foreach (var s in S.staff)
            {
                S.hrToday.TryGetValue(s.id, out var t); t = t ?? new Att(); var sh = s.shift[Rest.Weekday(S)];
                double worked = sh != null && !t.absent && !t.off ? Math.Max(0, Hrs(sh) - t.late / 60.0) : 0;
                s.wage = DayPay(s, worked);
                if (worked > 0) { s.fatigue = Clamp(s.fatigue + worked * 5 + Math.Max(0, worked - 8) * 6, 0, 100); s.days++; s.adapt = Clamp(s.adapt + 1, 0, 100); } else s.fatigue = Math.Max(0, s.fatigue - 35);
                s.health = Clamp(s.health + (s.fatigue > 80 ? -6 : s.fatigue > 60 ? -2 : 2), 0, 100);
                var mates = S.staff.Where(o => o != s && o.store == s.store).ToList(); s.rel = Clamp(mates.Count > 0 ? mates.Average(o => Compat(s, o)) * 100 : 60, 0, 100);
                s.motiv = Clamp(s.motiv * .9 + (PaySat(s) * 60 + s.rel * .2 + (100 - s.fatigue) * .15 + (S.welfare ? 6 : 0) + (s.title == s.want ? 6 : 0)) * .1, 0, 100); s.sat = s.motiv;
                if (s.motiv < 18 && R() < .25) quit.Add(s); else if (s.health < 15 && R() < .2) quit.Add(s);
            }
            foreach (var s in quit) { S.staff.Remove(s); msgs.Add($"{s.name}が{(s.health < 15 ? "体調不良で" : "不満から")}退職した"); }
            AutoTick(S, true);
            var csn = Corp.BeforeEndDay(S);   // 会社の帳簿（corp.js の endDay 上書き）
            if (S.mkt != null) Market.Day(S);   // 市場（market.js）
            if (S.mkt != null) { var (mn, mnet) = Market.DaySales(S, S.day); if (mn > 0) lines.Add(($"市場の売上（{mn}個・手数料を引いた分）", (int)Math.Round(mnet))); Market.LastLost = Market.DayLost(S, S.day); }   // market2.js
            double fm0 = Factory.BeforeEndDay(S);   // 食品工場（factory.js の endDay 上書き）
            // もとの締め
            Farm.Day(S);
            { var pn = Ranch.Day(S).Concat(Ranch.AquaDay(S)).ToList(); S.prodNotes = pn.Take(8).ToList(); if (pn.Count > 0) msgs.Add("牧場・養殖場：" + string.Join("／", pn.Take(8))); }   // ranch.js の farmDay の上書き
            var E = Db.EnvOf(S.env); int cost = 0;
            if (E != null && E.upkeep > 0) { cost += E.upkeep; lines.Add(("施設維持費", -E.upkeep)); }
            if (S.restOwned && S.env != "rest") { cost += 1500; lines.Add(("レストラン維持費", -1500)); }
            foreach (var s in S.staff) { int w = (int)s.wage; cost += w; lines.Add(($"{s.name}の給与", -w)); s.fatigue = Math.Max(0, s.fatigue - 60); s.days++; s.sat = Clamp(s.sat + (s.fatigue > 70 ? -6 : 2), 0, 100); }
            if (S.rest.daySales > 0) lines.Insert(0, ("レストラン売上", S.rest.daySales));
            S.money -= cost;
            S.pan.heat = 0; S.pot.heat = 0;
            S.DecayDay();
            { var done = Ranch.PickProcessing(S); if (done.Count > 0) msgs.Add("加工品が完成：" + string.Join("、", done)); }
            S.day++; S.wasteDay = 0; S.min = 540; S.minF = 540;
            Ach.Check(S);   // 実績（1日の売上を消す前に見る）
            S.rest.open = false; S.rest.cust.Clear(); S.rest.daySales = 0; S.rest.dayCount = 0;
            if (S.day % 2 == 0) RefreshApplicants(S);
            msgs.AddRange(RecipeEvent(S)); foreach (var s in S.staff) s.busy = null;
            msgs.AddRange(Factory.AfterEndDay(S, fm0));
            msgs.AddRange(Corp.AfterEndDay(S, csn));
            // 自動営業の記録を消す（bizui.js）・シフト自動作成と出欠（hr.js）
            var A = S.restAuto; A.issIng = A.issStaff = A.issBusy = 0; A.qsum = 0; A.qn = 0;
            foreach (var st in S.branches) { S.money -= BranchUpkeep; Factory.Book(S, "レストラン", -BranchUpkeep, $"{st.name} 家賃・光熱費", "cost"); st.daySales = 0; st.dayCount = 0; }   // 支店の家賃（hr.js）
            if (S.autoShiftMain || S.staff.Any(s => s.store == "main" && s.title == "店長")) AutoShift(S);
            foreach (var st in S.branches) if (S.autoShiftStores.Contains(st.id) || S.staff.Any(s => s.store == st.id && s.title == "店長")) AutoShift(S, st.id);
            RollAttendance(S); A.clock = null;
            msgs.InsertRange(0, work4.Concat(Back)); Back.Clear(); foreach (var st in S.branches) { st.clock = null; st.issStaff = st.issBusy = st.issIng = 0; }
            return (lines, msgs);
        }

        // ---------- 保存 ----------
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n") + "\"";
        static string N(double v) => v.ToString("R", CultureInfo.InvariantCulture);
        public static string ToJson(Staff s)
        {
            var sb = new StringBuilder("{");
            sb.Append($"\"assign\":{(s.assign == null ? "null" : "\"" + s.assign + "\"")},\"frole\":{(s.frole == null ? "null" : "\"" + s.frole + "\"")},\"fsk\":{N(s.fsk)},\"husb\":{s.husb.ToString(System.Globalization.CultureInfo.InvariantCulture)},\"kaitai\":{s.kaitai.ToString(System.Globalization.CultureInfo.InvariantCulture)},\"id\":{s.id},\"age\":{s.age},\"days\":{s.days},\"served\":{s.served},\"name\":{Q(s.name)},\"trait\":{Q(s.trait)},\"hope\":{Q(s.hope)},\"kind\":{Q(s.kind)},\"role\":{Q(s.role)},\"title\":{Q(s.title)},\"track\":{Q(s.track)},\"want\":{Q(s.want)},\"store\":{Q(s.store)},\"payType\":{Q(s.payType)},\"trainK\":{Q(s.trainK)},\"trainPrev\":{Q(s.trainPrev)},\"trainUntil\":{s.trainUntil},");
            if (s.sk2 != null) sb.Append($"\"sk2\":{{{string.Join(",", s.sk2.Select(kv => $"{Q(kv.Key)}:{N(kv.Value)}"))}}},");
            sb.Append($"\"sk\":{{{string.Join(",", s.sk.Select(kv => $"{Q(kv.Key)}:{kv.Value}"))}}},\"xp\":{{{string.Join(",", s.xp.Select(kv => $"{Q(kv.Key)}:{N(kv.Value)}"))}}},");
            sb.Append($"\"testSc\":{s.testSc},\"testTm\":{s.testTm},");
            sb.Append($"\"growth\":{N(s.growth)},\"wage\":{N(s.wage)},\"fatigue\":{N(s.fatigue)},\"sat\":{N(s.sat)},\"health\":{N(s.health)},\"motiv\":{N(s.motiv)},\"rel\":{N(s.rel)},\"adapt\":{N(s.adapt)},\"eval\":{N(s.eval)},\"payRate\":{N(s.payRate)},");
            sb.Append($"\"shift\":[{string.Join(",", s.shift.Select(x => x == null ? "null" : $"[{x[0]},{x[1]}]"))}],\"log\":[{string.Join(",", s.log.Select(Q))}],\"mastery\":{{{string.Join(",", s.mastery.Select(kv => $"\"{kv.Key}\":{N(kv.Value)}"))}}}}}");
            return sb.ToString();
        }
        public static Staff FromJson(object o)
        {
            var s = new Staff { assign = J.S(o, "assign", null), husb = J.D(o, "husb"), frole = J.S(o, "frole", null), fsk = J.D(o, "fsk"), kaitai = J.D(o, "kaitai"), id = J.I(o, "id"), age = J.I(o, "age"), days = J.I(o, "days"), served = J.I(o, "served"), name = J.S(o, "name"), trait = J.S(o, "trait"), hope = J.S(o, "hope"), kind = J.S(o, "kind", "ad"), role = J.S(o, "role", "all"),
                title = J.S(o, "title", "一般スタッフ"), track = J.S(o, "track", "cook"), want = J.S(o, "want", "一般スタッフ"), store = J.S(o, "store", "main"), payType = J.S(o, "payType", "hour"),
                growth = J.D(o, "growth", 1), testSc = (int)J.D(o, "testSc", -1), testTm = (int)J.D(o, "testTm"), wage = J.D(o, "wage"), fatigue = J.D(o, "fatigue"), sat = J.D(o, "sat", 70), health = J.D(o, "health", 90), motiv = J.D(o, "motiv", 70), rel = J.D(o, "rel", 60), adapt = J.D(o, "adapt", 30), eval = J.D(o, "eval", 60), payRate = J.D(o, "payRate", 950) };
            s.trainK = J.S(o, "trainK", null); s.trainPrev = J.S(o, "trainPrev", null); s.trainUntil = J.I(o, "trainUntil");
            var s2 = J.O(J.G(o, "sk2")); if (s2 != null) { s.sk2 = new Dictionary<string, double>(); foreach (var kv in s2) s.sk2[kv.Key] = J.D(s2, kv.Key); }
            var sk = J.O(J.G(o, "sk")); if (sk != null) foreach (var kv in sk) s.sk[kv.Key] = (int)J.D(sk, kv.Key);
            var xp = J.O(J.G(o, "xp")); if (xp != null) foreach (var kv in xp) s.xp[kv.Key] = J.D(xp, kv.Key);
            var sh = J.L(J.G(o, "shift")).ToList(); for (int d = 0; d < 7 && d < sh.Count; d++) { var a = J.L(sh[d]).ToList(); s.shift[d] = a.Count == 2 ? new[] { (int)(a[0] is double a0 ? a0 : 0), (int)(a[1] is double a1 ? a1 : 0) } : null; }
            foreach (var x in J.L(J.G(o, "log"))) s.log.Add(J.Str(x));
            var ms = J.O(J.G(o, "mastery")); if (ms != null) foreach (var kv in ms) if (int.TryParse(kv.Key, out var k)) s.mastery[k] = J.D(ms, kv.Key);
            return s;
        }
    }
}
