// スタッフ（4）：仕事の腕（経理・人事・農場・牧場・釣り・採取）と担当の仕事、何日かかける研修、食材と時間を使うレシピ指導
// （ブラウザ版 staff4.js）。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static partial class StaffSys
    {
        public static readonly (string k, string n)[] Sk2 = { ("acct", "経理"), ("hr", "人事"), ("farm", "農場"), ("ranch", "牧場"), ("fish", "釣り"), ("forage", "採取") };
        public static readonly (string k, string n, string d)[] Asg = { (null, "キッチン", "お店で料理・接客"), ("farm", "農場", "水やり・収穫"), ("ranch", "牧場", "動物の世話"), ("aqua", "養殖場", "魚の世話"), ("fish", "釣り", "魚を釣ってくる"),
            ("forage", "採取", "山や海で集める"), ("factory", "工場", "製品をつくる"), ("acct", "経理", "支払いを見直す"), ("hr", "人事", "みんなの調子を整える") };
        static readonly string[] NewAsg = { "farm", "fish", "forage", "acct", "hr" };
        /// <summary>担当 → 使う仕事の腕</summary>
        public static string AsgSkill(string a) => a == "farm" ? "farm" : a == "ranch" || a == "aqua" ? "ranch" : a == "fish" ? "fish" : a == "forage" ? "forage" : a == "acct" ? "acct" : a == "hr" ? "hr" : null;
        public static string AsgName(string a) { if (a == "train") return "研修中"; foreach (var x in Asg) if (x.k == a) return x.n; return "キッチン"; }
        public static bool Training(Staff s) => s.trainK != null && s.assign == "train";
        /// <summary>研修から戻ったときの知らせ（1日を終える画面に出す）</summary>
        public static readonly List<string> Back = new List<string>();

        public static void Init4(Staff s)
        {
            if (s.sk2 == null || s.sk2.Count == 0)
            {
                var r = Farm.Mulberry(State.HashStr("sk2:" + s.id + ":" + s.name)); s.sk2 = new Dictionary<string, double>();
                foreach (var (k, _) in Sk2) if (k != "ranch") s.sk2[k] = 1 + Math.Floor(r() * 5);
            }
            if (s.husb == 0) s.husb = Math.Round(2 + R() * 5);
        }
        public static double Lv2(Staff s, string k) { Init4(s); return k == "ranch" ? Math.Max(1, s.husb) : s.sk2.TryGetValue(k, out var v) ? v : 1; }
        static void Add2(Staff s, string k, double v) { Init4(s); if (k == "ranch") s.husb = Math.Min(10, Math.Max(1, s.husb) + v); else s.sk2[k] = Math.Min(10, Lv2(s, k) + v); }
        public static bool IsCook(string k) => Keys.Contains(k);
        public static double CurLv(Staff s, string k) => IsCook(k) ? s.Sk(k) : Lv2(s, k);
        public static string KName(string k) { if (KeyName.TryGetValue(k, out var n)) return n; foreach (var x in Sk2) if (x.k == k) return x.n; return k; }

        static bool Working(State S, Staff s) { S.hrToday.TryGetValue(s.id, out var t); return s.shift[Rest.Weekday(S)] != null && (t == null || (!t.off && !t.absent)); }
        static List<Staff> Workers(State S, string a) => S.staff.Where(s => s.assign == a && !Training(s) && s.fatigue < 90 && Working(S, s)).ToList();
        static string Amt(string id, double a) { var I = Db.I(id); return $"{I?.name ?? id} {Rnd(a)}{I?.unit ?? "g"}"; }

        /// <summary>担当の仕事（1日を終えるとき）。知らせの文を返す</summary>
        public static List<string> Work(State S)
        {
            var o = new List<string>();
            foreach (var s in Workers(S, "farm"))
            {
                double lv = Lv2(s, "farm"); var F = S.farm; int w = 0, pe = 0; var got = new Dictionary<string, double>();
                for (int i = 0; i < F.plots.Count; i++)
                {
                    var p = F.plots[i]; if (p.crop == null) continue; var c = Farm.CropOf(p.crop); if (c == null) continue;
                    if (p.grow >= c.days)
                    {
                        int q = (int)Clamp(Rnd(1 + p.care / 25 + lv * .1 + (c.seasons.Contains(S.Season) ? .5 : -.5)), 1, 5);
                        double amt = Math.Max(1, Rnd((c.y0 + (c.y1 - c.y0) * R()) * (.7 + p.care / 200)));
                        S.InvAdd(p.crop, amt, q, 100); S.seen.Add(p.crop); got[p.crop] = (got.TryGetValue(p.crop, out var g0) ? g0 : 0) + amt; F.plots[i] = new Plot(); continue;
                    }
                    if (p.watered != S.day) { p.watered = S.day; w++; }
                    p.care = Math.Min(100, p.care + 2 + lv * .4);
                    if (p.pest > 0 && R() < .5 + lv * .06) { p.pest = 0; pe++; }
                }
                var parts = new List<string>(); if (w > 0) parts.Add($"水やり {w}区画"); if (pe > 0) parts.Add($"害虫とり {pe}区画"); if (got.Count > 0) parts.Add("収穫 " + string.Join("・", got.Select(kv => Amt(kv.Key, kv.Value))));
                o.Add($"{s.name}（農場）：" + (parts.Count > 0 ? string.Join("・", parts) : "畑に作物がありません"));
                s.fatigue = Math.Min(100, s.fatigue + 10); Add2(s, "farm", .06 * s.growth);
            }
            foreach (var s in Workers(S, "fish"))
            {
                double lv = Lv2(s, "fish"); var spots = new List<string> { "pier" }; if (lv >= 4) spots.Add("rocks"); spots.Add("river");
                int n = 1 + (int)Math.Floor(lv / 3) + (R() < (lv % 3) / 3 ? 1 : 0); var got = new List<string>();
                for (int i = 0; i < n; i++)
                {
                    if (R() > .55 + lv * .04) continue;
                    var FL = Fish.FishList(S, spots[(int)(R() * spots.Count)]); string f = FL[0].id; double r = R() * FL.Sum(t => t.p), acc = 0; foreach (var (id, p) in FL) { acc += p; if (r <= acc) { f = id; break; } }
                    double wt = Fish.Stats.TryGetValue(f, out var st) ? Rnd(st.s0 + (st.s1 - st.s0) * Math.Pow(R(), 1.6 - lv * .05)) : 200;
                    int q = (int)Clamp(Rnd(2.5 + lv * .2 + R()), 2, 5); S.InvAdd(f, Db.I(f)?.unit == "g" ? wt : 1, q, 100); S.seen.Add(f); got.Add($"{Db.I(f)?.name ?? f}（{wt}g）");
                }
                o.Add($"{s.name}（釣り）：" + (got.Count > 0 ? string.Join("・", got) : "今日は釣れませんでした"));
                s.fatigue = Math.Min(100, s.fatigue + 10); Add2(s, "fish", .06 * s.growth);
            }
            foreach (var s in Workers(S, "forage"))
            {
                double lv = Lv2(s, "forage"); if (Farm.Locs.Count == 0) break; var L = Farm.Locs[(int)(R() * Farm.Locs.Count)];
                var items = L.items.TryGetValue(S.Season, out var it) ? it : new List<string>(); int n = 2 + (int)Math.Floor(lv / 3); var got = new Dictionary<string, double>();
                for (int i = 0; i < n && items.Count > 0; i++)
                {
                    string id = items[(int)(R() * items.Count)]; var I = Db.I(id); if (I == null) continue;
                    double amt = I.unit == "g" ? (id == "asari" ? 150 : id == "wakame" ? 60 : 15) : 1 + (int)(R() * 3);
                    S.InvAdd(id, amt, 3 + (R() < .2 + lv * .04 ? 1 : 0), 100); S.seen.Add(id); got[id] = (got.TryGetValue(id, out var g0) ? g0 : 0) + amt;
                }
                o.Add($"{s.name}（採取・{L.name}）：" + (got.Count > 0 ? string.Join("・", got.Select(kv => Amt(kv.Key, kv.Value))) : "何も見つかりませんでした"));
                s.fatigue = Math.Min(100, s.fatigue + 10); Add2(s, "forage", .06 * s.growth);
            }
            foreach (var s in Workers(S, "acct"))
            {
                double lv = Lv2(s, "acct"); var E = Db.EnvOf(S.env);
                double cost = S.staff.Sum(x => x.wage) + (E != null ? E.upkeep : 0) + (S.restOwned && S.env != "rest" ? 1500 : 0);
                int back = (int)Rnd(cost * Math.Min(.15, lv * .015));
                if (back > 0) { S.money += back; o.Add($"{s.name}（経理）：支払いを見直して {State.Yen(back)} 浮きました"); } else o.Add($"{s.name}（経理）：今日は見直せる支払いがありませんでした");
                s.fatigue = Math.Min(100, s.fatigue + 8); Add2(s, "acct", .06 * s.growth);
            }
            foreach (var s in Workers(S, "hr"))
            {
                double lv = Lv2(s, "hr"); var L = S.staff.Where(x => x != s).ToList();
                foreach (var x in L) { x.motiv = Math.Min(100, x.motiv + .5 + lv * .25); x.fatigue = Math.Max(0, x.fatigue - lv * .8); }
                o.Add($"{s.name}（人事）：" + (L.Count > 0 ? $"{L.Count}人の調子を整えました（やる気が上がり、疲れが少し取れます）" : "ほかのスタッフがいません"));
                s.fatigue = Math.Min(100, s.fatigue + 8); Add2(s, "hr", .06 * s.growth);
            }
            foreach (var x in S.staff) if (NewAsg.Contains(x.assign) && !Workers(S, x.assign).Contains(x)) o.Add($"{x.name}（{AsgName(x.assign)}）：" + (x.fatigue >= 90 ? "疲れすぎていて、仕事ができませんでした" : "今日は休みでした"));
            return o;
        }
        /// <summary>人事の担当がいると、応募者の腕が少し良くなる</summary>
        public static void HrBonus(State S, Staff a)
        {
            Init4(a); var h = S.staff.Where(s => s.assign == "hr").Select(s => Lv2(s, "hr")).ToList(); double lv = h.Count > 0 ? h.Max() : 0; if (lv <= 0) return;
            foreach (var k in Keys) if (R() < lv * .06) a.sk[k] = Math.Min(10, a.Sk(k) + 1);
            foreach (var k in a.sk2.Keys.ToList()) if (R() < lv * .06) a.sk2[k] = Math.Min(10, a.sk2[k] + 1);
        }

        // ---------- 研修 ----------
        public static int TrainCost(double lv) => 2000 + (int)Math.Floor(lv) * 1500;
        public static int TrainDays(double lv) => 2 + (int)Math.Floor(lv / 4);
        public static string StartTrain(State S, Staff s, string k)
        {
            if (Training(s)) return $"{s.name}は研修中です";
            double lv = CurLv(s, k); if (lv >= 10) return "もう最高の腕前です";
            int cost = TrainCost(lv), days = TrainDays(lv); if (S.money < cost) return "所持金が足りません";
            S.money -= cost; s.trainK = k; s.trainUntil = S.day + days; s.trainPrev = s.assign; s.assign = "train";
            S.hrToday[s.id] = new Att { off = true }; s.log.Insert(0, $"{S.day}日目 研修へ（{KName(k)}）");
            return $"{s.name}が{days}日間の研修に出かけました";
        }
        static string FinishTrain(Staff s)
        {
            string k = s.trainK; double before = CurLv(s, k);
            if (IsCook(k)) { s.sk[k] = Math.Min(10, s.Sk(k) + 1); s.xp[k] = 0; } else Add2(s, k, 1);
            double after = CurLv(s, k); s.assign = s.trainPrev; s.trainK = null; s.trainPrev = null; s.trainUntil = 0;
            s.log.Insert(0, $"研修から戻った（{KName(k)} {Math.Floor(before)}→{Math.Floor(after)}）");
            return $"{s.name}が研修から戻りました（{KName(k)} {Math.Floor(before)} → {Math.Floor(after)}）";
        }
        /// <summary>出欠を決めたあと：研修が終わった人は戻し、研修中の人は休みにする</summary>
        static void TrainAfterRoll(State S)
        {
            foreach (var s in S.staff)
            {
                if (!Training(s)) continue;
                if (S.day >= s.trainUntil) { Back.Add(FinishTrain(s)); continue; }
                S.hrToday[s.id] = new Att { off = true };
            }
        }

        // ---------- レシピ指導 ----------
        public static List<(string id, double g, double amt)> Need(MyRecipe r) =>
            r.ings.Where(x => Db.I(x.id) != null && !Db.I(x.id).free && x.g > 0).Select(x => { var I = Db.I(x.id); return (x.id, x.g, I.ByWeight ? x.g : x.g / (I.unitW > 0 ? I.unitW : 1)); }).ToList();
        public static List<string> Miss(State S, MyRecipe r) => Need(r).Where(n => CanCook.Have(S, n.id) < n.g * .999).Select(n => Db.I(n.id).name).ToList();
        public static double TeachGain(Staff s, MyRecipe r)
        {
            double m = s.Mastery(r.uid); int n = Need(r).Count; double diff = 1 + Math.Max(0, n - 3) * .12 + Math.Min(10, r.steps.Count) * .04;
            return Math.Min(1 - m, .3 * s.growth * (1 + s.Sk("knife") * .03) * (1 - m * .6) / diff);
        }
        public static string Teach4(State S, Staff s, MyRecipe r)
        {
            if (Training(s)) return $"{s.name}は研修中です";
            if (s.fatigue > 85) return $"{s.name}は疲れています";
            if (s.Mastery(r.uid) >= 1) return "もう完全に覚えています";
            var miss = Miss(S, r); if (miss.Count > 0) return "食材が足りません：" + string.Join("・", miss.Take(4));
            foreach (var n in Need(r)) S.InvTake(n.id, n.amt);
            s.mastery[r.uid] = Math.Min(1, s.Mastery(r.uid) + TeachGain(s, r));
            s.fatigue = Math.Min(100, s.fatigue + 10); s.xp["heat"] += 6; s.xp["plate"] += 4; S.min += 60;
            return string.Join("\n", new[] { $"{s.name}に{r.name}を作って見せました（習熟度 {Rnd(s.mastery[r.uid] * 100)}%・1時間）" }.Concat(LevelUp(s)));
        }
    }
}
