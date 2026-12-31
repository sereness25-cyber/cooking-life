// 会社経営（ブラウザ版 corp.js）：会計帳簿・法人化・個人／法人資産・税金・銀行融資・簡易株式・事業部・売掛／買掛。数値はすべて仮設定
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class CShare { public string name; public double pct; public bool you; }
    public class CSub { public int id; public string name, div; public double cap, pct, cash; }
    public class CorpState
    {
        public int? founded; public string name, logo, form, hq, rep; public List<string> officers = new List<string>();
        public double cap, salary, retained, ownerLoan, loanToOwner; public List<CShare> shares = new List<CShare>(); public List<CSub> subs = new List<CSub>();
    }
    public class CLoan { public int id, day, months, paid, late; public string bank, who, purpose, type; public double amt, bal, rate, monthly; public bool collateral, guarantee; }
    public class PersonalState { public double money, taxPaid; public List<CLoan> loans = new List<CLoan>(); }
    public class CDiv { public int? head; public double budget, rd; public string policy = "維持"; public bool closed; }
    public class CMonth { public int day; public double rev, cogs, labor, sell, cost, interest, tax, op, net; public Dictionary<string, Dictionary<string, double>> divs = new Dictionary<string, Dictionary<string, double>>(); }

    public static class Corp
    {
        public const double FoundMoney = 1000000, FoundSales = 3000000, FoundFee = 250000, MinCap = 100000;
        public const double TaxPersonal = .15, TaxCorp = .25, TaxSalary = .1; public const int Month = 30;
        public class Bank { public string k, name, desc; public double @base, max, strict; }
        public static readonly List<Bank> Banks = new List<Bank>
        {
            new Bank { k = "cho", name = "ちょうりょう信用金庫", @base = .022, max = 3000000, strict = .35, desc = "地元の銀行。審査はやさしめですが、借りられる額は少なめです" },
            new Bank { k = "megumi", name = "めぐみ銀行", @base = .016, max = 30000000, strict = .55, desc = "利息が安く、審査はふつうです" },
            new Bank { k = "sakura", name = "さくらフードファイナンス", @base = .03, max = 100000000, strict = .45, desc = "食品のお店にくわしい会社。たくさん借りられますが、利息は高めです" },
        };
        public static Bank BankOf(string k) => Banks.First(b => b.k == k);
        public static readonly string[] Divs = { "レストラン事業部", "食品製造事業部", "農業・畜産事業部", "水産・養殖事業部", "小売・販売事業部", "ブランド事業部" };
        static int Rnd(double v) => (int)Math.Round(v, MidpointRounding.AwayFromZero);
        static double Clamp(double v, double a, double b) => Math.Max(a, Math.Min(b, v));
        static double R1(double v) => Math.Round(v * 10, MidpointRounding.AwayFromZero) / 10;

        /// <summary>帳簿の入れ物（ブラウザ版 BZ）</summary>
        public static BizState BZ(State S)
        {
            var B = Factory.Biz(S);
            if (B.divs == null) { B.divs = new Dictionary<string, CDiv>(); foreach (var d in Divs) B.divs[d] = new CDiv(); }
            if (B.credit == null) B.credit = 50;
            return B;
        }
        public static bool IsCorp(State S) => S != null && S.corp != null && S.corp.founded.HasValue && S.corp.founded.Value != 0;
        public static double G(Dictionary<string, double> m, string k) => m != null && m.TryGetValue(k, out var v) ? v : 0;
        public static (double rev, double gross, double op) PlOf(Dictionary<string, double> m) { double rev = G(m, "rev"), gross = rev - G(m, "cogs"); return (rev, gross, gross - G(m, "labor") - G(m, "sell") - G(m, "cost")); }
        public static Dictionary<string, double> MonthTotal(BizState B)
        {
            var tot = new Dictionary<string, double> { { "rev", 0 }, { "cogs", 0 }, { "labor", 0 }, { "sell", 0 }, { "cost", 0 } };
            foreach (var d in B.month.Values) foreach (var k in tot.Keys.ToList()) tot[k] += G(d, k);
            return tot;
        }
        public static string StaffDiv(State S) => S.restOwned ? "レストラン" : "小売・販売";

        // ---------- 一日の締めにつなぐところ（corp.js の endDay 上書き） ----------
        public class Snap { public Dictionary<string, double> f0; public double wage; }
        public static Snap BeforeEndDay(State S)
        {
            BZ(S); var F = S.factory;
            if (S.rest.daySales != 0) Factory.Book(S, "レストラン", S.rest.daySales, "レストラン売上");
            return new Snap { f0 = F != null ? new Dictionary<string, double>(F.fin) : null, wage = S.staff.Sum(s => s.wage) };
        }
        public static List<string> AfterEndDay(State S, Snap sn)
        {
            var F = S.factory;
            if (sn.wage != 0) Factory.Book(S, StaffDiv(S), -sn.wage, "スタッフ給与", "labor");
            if (F != null && sn.f0 != null)
            {
                double d(string k) => G(F.fin, k) - G(sn.f0, k);
                if (d("sales") != 0) Factory.Book(S, "食品製造", d("sales"), "工場の販売");
                double c = d("raw") + d("pack") + d("utilities") + d("upkeep"); if (c != 0) Factory.Book(S, "食品製造", -c, "製造経費", "cogs");
                if (d("labor") != 0) Factory.Book(S, "食品製造", -d("labor"), "工場作業員", "labor");
                if (d("logistics") != 0) Factory.Book(S, "食品製造", -d("logistics"), "配送費", "sell");
                if (d("ads") + d("tasting") + d("dev") != 0) Factory.Book(S, "ブランド", -(d("ads") + d("tasting") + d("dev")), "宣伝・試食・開発", "sell");
            }
            return MonthlyClose(S);
        }

        // ---------- 会社 ----------
        public static (List<(string n, double v, double need)> c, bool ok) FoundCheck(State S)
        {
            var B = BZ(S); var c = new List<(string, double, double)> { ("所持金", S.money, FoundMoney), ("累計売上", B.sales + S.rest.total, FoundSales) };
            return (c, c.All(x => x.Item2 >= x.Item3));
        }
        public static string FoundCompany(State S, string name, string logo, string form, string hq, string rep, List<string> officers, double cap0, double salary)
        {
            BZ(S); if (IsCorp(S)) return "すでに会社があります";
            int cap = Rnd(cap0); if (cap < MinCap) return $"資本金は{State.Yen((int)MinCap)}以上"; if (S.money < cap + FoundFee) return "所持金が足りません（資本金＋設立費用）";
            S.money -= (int)FoundFee; double personal = S.money - cap;
            S.corp = new CorpState { founded = S.day, name = name, logo = logo, form = form, hq = hq, rep = rep, officers = officers ?? new List<string>(), cap = cap, shares = new List<CShare> { new CShare { name = string.IsNullOrEmpty(rep) ? "あなた" : rep, pct = 100, you = true } }, salary = salary != 0 ? salary : 200000 };
            S.personal = new PersonalState { money = personal };
            S.money = cap;
            Factory.Book(S, "小売・販売", -FoundFee, "会社設立費用", "cost");
            Market.EnsureBrand(S); return null;
        }
        public static string Transfer(State S, string kind, double amt0)
        {
            if (!IsCorp(S)) return "会社がありません"; int amt = Rnd(amt0); if (!(amt > 0)) return "金額を入れてください"; var P = S.personal; var C = S.corp;
            switch (kind)
            {
                case "invest": if (P.money < amt) return "個人資産が足りません"; P.money -= amt; S.money += amt; C.cap += amt; return null;
                case "lendToCorp": if (P.money < amt) return "個人資産が足りません"; P.money -= amt; S.money += amt; C.ownerLoan += amt; return null;
                case "repayOwner": if (!(C.ownerLoan > 0)) return "会社への貸付はありません"; amt = (int)Math.Min(amt, C.ownerLoan); if (S.money < amt) return "会社の資金が足りません"; S.money -= amt; P.money += amt; C.ownerLoan -= amt; return null;
                case "lendToOwner": if (S.money < amt) return "会社の資金が足りません"; S.money -= amt; P.money += amt; C.loanToOwner += amt; return null;
                case "dividend":
                    {
                        double ret = C.retained; if (amt > ret) return $"配当できるのは、これまでの利益の残り（{State.Yen((int)Math.Max(0, ret))}）まで"; if (S.money < amt) return "会社の資金が足りません";
                        S.money -= amt; C.retained -= amt; double mine = C.shares.Where(s => s.you).Sum(s => s.pct) / 100; int net = Rnd(amt * mine * (1 - .2)); P.money += net; P.taxPaid += Rnd(amt * mine * .2); return null;
                    }
                case "sellAsset": if (S.money < amt) return "会社の資金が足りません"; S.money -= amt; P.money += amt; return null;
            }
            return "不明な取引";
        }
        static readonly string[] Investors = { "エンジェル投資家 高橋", "フードベンチャーズ", "地域ファンド" };
        public static string OutsideInvest(State S, double pct, double amt)
        {
            var C = S.corp; var me = C.shares.First(s => s.you); if (me.pct - pct < 51) return "会社をあなたが動かすため、株は51%以上持っている必要があります";
            me.pct -= pct; C.shares.Add(new CShare { name = Investors[(int)(Rest.Random01() * 3)], pct = pct }); S.money += (int)amt; C.cap += amt; return null;
        }

        // ---------- 月次決算：税金・役員報酬・返済・売掛／買掛 ----------
        public static List<string> MonthlyClose(State S)
        {
            var B = BZ(S); var msgs = new List<string>(); B.mdays++;
            Factory.SettleArAp(S);   // 期日が来た売掛金・買掛金は毎日入金・支払い
            if (B.mdays < Month) return msgs; B.mdays = 0;
            var tot = MonthTotal(B);
            if (IsCorp(S)) { var C = S.corp; double sal = C.salary; S.money -= (int)sal; tot["labor"] += sal; int itax = Rnd(sal * TaxSalary); S.personal.money += sal - itax; S.personal.taxPaid += itax; }
            double interest = 0; foreach (var L in B.loans.Where(l => l.bal > 0).ToList()) interest += LoanPay(S, L, false, msgs);
            if (S.personal != null) foreach (var L in S.personal.loans.Where(l => l.bal > 0).ToList()) LoanPay(S, L, true, msgs);
            var pl = PlOf(tot); double pre = pl.op - interest;
            double rate = IsCorp(S) ? TaxCorp : TaxPersonal; int tax = (int)Math.Max(0, Rnd(pre * rate));
            if (tax != 0) { S.money -= tax; B.taxPaid += tax; }
            if (IsCorp(S)) S.corp.retained += pre - tax;
            var divs = new Dictionary<string, Dictionary<string, double>>(); foreach (var kv in B.month) divs[kv.Key] = new Dictionary<string, double>(kv.Value);
            B.months.Insert(0, new CMonth { day = S.day, rev = tot["rev"], cogs = tot["cogs"], labor = tot["labor"], sell = tot["sell"], cost = tot["cost"], interest = interest, tax = tax, op = pl.op, net = pre - tax, divs = divs });
            if (B.months.Count > 24) B.months.RemoveRange(24, B.months.Count - 24);
            B.month = new Dictionary<string, Dictionary<string, double>>();
            B.credit = Clamp(B.credit.Value + (pre > 0 ? 2 : -3) + (S.money > 0 ? 1 : -5), 0, 100);
            foreach (var L in B.loans) if (L.type == "var" && L.bal > 0) L.rate = Clamp(R1((L.rate + (Rest.Random01() - .45) * .004) * 1000) / 1000, .005, .12);
            msgs.AddRange(Ranking.Check(S));   // 長者番付（ranking.js）
            msgs.Insert(0, $"月次決算：営業利益 {State.Yen(Rnd(pl.op))}・税金 {State.Yen(tax)}" + (interest != 0 ? $"・支払利息 {State.Yen(Rnd(interest))}" : ""));
            return msgs;
        }
        static double LoanPay(State S, CLoan L, bool personal, List<string> msgs)
        {
            double pay = Math.Min(L.bal * (1 + L.rate / 12), L.monthly); int interest = Rnd(L.bal * L.rate / 12); int prin = Rnd(pay - interest);
            double wallet = personal ? S.personal.money : S.money;
            if (wallet >= pay) { if (personal) S.personal.money -= Rnd(pay); else S.money -= Rnd(pay); L.bal = Math.Max(0, L.bal - prin); L.paid++; L.late = 0; }
            else
            {
                L.late++; L.bal += Rnd(L.bal * .015); var B = BZ(S); B.credit = Clamp(B.credit.Value - 12, 0, 100);
                msgs.Add($"注意：{BankOf(L.bank).name}への返済が遅れた（遅れ{L.late}回・遅れた分のお金が上乗せされます）");
                if (L.late >= 3) msgs.Add("返済の遅れが続いています。お金のやりくりを直さないと、会社がつぶれてしまいます");
            }
            return L.late != 0 ? 0 : interest;
        }

        // ---------- 銀行の審査 ----------
        public class LoanReq { public string who = "personal", purpose = "equip", type = "fixed", plan = "ok"; public double amt = 1000000; public int months = 36; public bool collateral, guarantee; }
        public class Screened { public bool ok; public double rate, monthly; public int score, need; public string why = ""; }
        public static Screened Screen(State S, string bankId, LoanReq o)
        {
            var B = BZ(S); var K = BankOf(bankId); var M = B.months.Take(3).ToList();
            double avgRev = M.Count > 0 ? M.Average(m => m.rev) : B.sales / Math.Max(1, S.day / 30.0); double avgNet = M.Count > 0 ? M.Average(m => m.net) : 0;
            int n = o.months;
            double r0 = K.@base + (100 - B.credit.Value) / 2000 + (o.type == "var" ? -.004 : 0) + (o.collateral ? -.006 : 0) + (o.guarantee ? -.003 : 0) + (o.purpose == "equip" ? -.002 : 0);
            double rate = Math.Max(.005, R1(r0 * 1000) / 1000);
            double monthly = Rnd(o.amt * (rate / 12) / (1 - Math.Pow(1 + rate / 12, -n)));
            double ability = avgNet > 0 ? monthly / avgNet : 9; double lev = (B.loans.Sum(l => l.bal) + o.amt) / Math.Max(1, avgRev * 12);
            double score = B.credit.Value / 100 * .35 + Clamp(1.2 - ability, 0, 1) * .3 + Clamp(1 - lev, 0, 1) * .15 + (o.plan == "good" ? .15 : o.plan == "ok" ? .08 : 0) + (o.collateral ? .1 : 0) + (o.guarantee ? .05 : 0) + (IsCorp(S) == (o.who == "corp") ? 0 : -.1);
            bool ok = o.amt <= K.max && score >= K.strict;
            string why = !ok ? (o.amt > K.max ? $"上限は{State.Yen((int)K.max)}です" : ability > 1.2 ? "毎月返すお金に対して、利益が足りないと言われました" : B.credit < 40 ? "まだ信用が足りないと言われました" : "これまでの実績がまだ足りないと言われました") : "";
            return new Screened { ok = ok, rate = rate, monthly = monthly, score = Rnd(score * 100), why = why, need = Rnd(K.strict * 100) };
        }
        public static Screened Borrow(State S, string bankId, LoanReq o)
        {
            var s = Screen(S, bankId, o); if (!s.ok) return s;
            var L = new CLoan { id = ++S.uidc, bank = bankId, who = o.who, purpose = o.purpose, amt = o.amt, bal = o.amt, rate = s.rate, type = o.type, months = o.months, monthly = s.monthly, collateral = o.collateral, guarantee = o.guarantee, day = S.day };
            if (o.who == "personal" && S.personal != null) { S.personal.loans.Add(L); S.personal.money += o.amt; } else { BZ(S).loans.Add(L); S.money += (int)o.amt; }
            return s;
        }
        public static string Prepay(State S, CLoan L, double amt, bool personal)
        {
            amt = Math.Min(amt, L.bal); double have = personal ? S.personal.money : S.money; if (have < amt) return "資金が足りません";
            if (personal) S.personal.money -= amt; else S.money -= (int)amt; L.bal -= amt; return null;
        }
        public static string Refinance(State S, CLoan L, string bankId)
        {
            var s = Screen(S, bankId, new LoanReq { amt = L.bal, months = Math.Max(6, L.months - L.paid), type = "fixed", who = L.who, purpose = L.purpose, collateral = L.collateral, guarantee = L.guarantee, plan = "ok" });
            if (!s.ok) return s.why; if (s.rate >= L.rate) return $"今より利息が安くなりません（{s.rate * 100:0.0}%）";
            L.bank = bankId; L.rate = s.rate; L.monthly = s.monthly; L.months = Math.Max(6, L.months - L.paid); L.paid = 0; return null;
        }

        // ---------- 保存 ----------
        public static string ToJson(State S) => "{\"corp\":" + (S.corp == null ? "null" : Ser.To(S.corp)) + ",\"personal\":" + (S.personal == null ? "null" : Ser.To(S.personal)) + "}";
        public static void FromJson(State S, object o)
        {
            if (o == null || J.O(o) == null) { S.corp = null; S.personal = null; return; }
            var c = J.G(o, "corp"); S.corp = c != null && J.O(c) != null ? Ser.From<CorpState>(c) : null;
            var p = J.G(o, "personal"); S.personal = p != null && J.O(p) != null ? Ser.From<PersonalState>(p) : null;
        }
    }
}
