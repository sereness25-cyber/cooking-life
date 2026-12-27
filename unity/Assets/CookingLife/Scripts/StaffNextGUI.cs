// スタッフをわかりやすく（ブラウザ版 staff3.js）：ようす・次にやること・腕前の棒・おすすめの応募者
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        List<int> sf3New = new List<int>();   // さっき応募してきた人（新着の印）
        static readonly (string k, string n)[] Sf3Sk = { ("knife", "包丁"), ("heat", "火加減"), ("taste", "味覚"), ("plate", "盛り付け") };
        static double Sf3Rate(Staff s, bool hired) => hired ? s.payRate : Math.Max(950, Math.Round(s.wage / 8 / 10, MidpointRounding.AwayFromZero) * 10);
        static bool Sf3Working(State S, Staff s) { var sh = s.shift[Rest.Weekday(S)]; S.hrToday.TryGetValue(s.id, out var t); return sh != null && (t == null || (!t.off && !t.absent)); }
        static double Sf3Pay(State S) => S.staff.Where(s => Sf3Working(S, s)).Sum(s => StaffSys.DayPay(s, StaffSys.Hrs(s.shift[Rest.Weekday(S)])));
        /// <summary>給与の書き方：実際の払い方（時給×働いた時間）に合わせる</summary>
        static string Sf3PayText(Staff s, bool hired)
        {
            if (hired && s.payType != "hour") return $"月給{State.Yen((int)s.payRate)}";
            double r = Sf3Rate(s, hired); return $"時給{State.Yen((int)r)}（1日11時間で約{State.Yen((int)Math.Round(r * 8 + r * 1.25 * 3))}）";
        }
        static int Sf3BestApplicant(State S)
        {
            if (S.applicants.Count < 2) return -1;
            double V(Staff s) => (s.Sk("knife") + s.Sk("heat") + s.Sk("taste") + s.Sk("plate")) / 4.0 / Sf3Rate(s, false) * (StaffSys.GrowKnown(s) ? s.growth : 1);
            return S.applicants.OrderByDescending(V).First().id;
        }
        float Sf3Bars(Staff s, float x, float y, float w)
        {
            float cw = (w - 18) / 4;
            for (int i = 0; i < 4; i++)
            {
                var (k, n) = Sf3Sk[i]; int v = s.Sk(k); float cx = x + i * (cw + 6);
                Ui.Text(new Rect(cx, y, cw - 20, 14), n, 10, Ui.Hex("#bba27a"), TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(cx + cw - 22, y, 22, 14), v.ToString(), 11, Ui.Ink, TextAnchor.MiddleRight, false);
                var bar = new Rect(cx, y + 16, cw, 5); Ui.Fill(bar, Ui.Hex("#160e09")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * Mathf.Clamp01(v / 10f), bar.height), Ui.Gold);
            }
            return 26;
        }
        float Sf3Card(State S, float x, float y, float w)
        {
            var L = S.staff; string t, d, b; Action act; bool hasApp = S.applicants.Count > 0;
            var tired = L.FirstOrDefault(s => Sf3Working(S, s) && s.fatigue >= 80);
            var low = L.FirstOrDefault(s => s.motiv < 40);
            var rec = S.recipes.Where(r => r.drink == null).ToList();
            var noTeach = L.FirstOrDefault(s => s.role != "hall" && rec.Count > 0 && !s.mastery.Values.Any(v => v > 0));
            double pay = Sf3Pay(S);
            if (L.Count == 0 && hasApp) { t = "スタッフを雇おう"; d = "スタッフは下処理・洗い物・味見を手伝い、レストランでは料理を作ったり、自動営業をしてくれます。下の「応募者」から選んで採用しよう。"; b = null; act = null; }
            else if (L.Count == 0) { t = "スタッフを雇おう"; d = "まだ応募者がいません。求人広告（3,000円）を出すと3人来ます。料理学校への依頼は無料で1日1回。"; b = "求人広告を出す"; act = () => { if (S.money < 3000) { Toast("所持金が足りません"); return; } S.money -= 3000; for (int j = 0; j < 3; j++) S.applicants.Add(StaffSys.MakeApplicant(S, "ad")); State.Save(); }; }
            else if (tired != null) { t = $"{tired.name}が疲れています"; d = $"疲れ {Math.Round(tired.fatigue)}。疲れたまま働くと失敗が増え、やる気も下がります。今日は休ませると回復します（今日の給料はかかりません）。"; b = "今日は休ませる"; act = () => { S.hrToday[tired.id] = new Att { off = true }; State.Save(); Toast($"{tired.name}を今日は休ませた"); }; }
            else if (low != null) { t = $"{low.name}のやる気が下がっています"; d = "やる気が低いと、欠勤や遅刻が増えます。給与を上げる・休みを増やす・研修をする、などで上がります。"; b = "育成・人事を見る"; act = () => StaffSheet(low); }
            else if (noTeach != null) { t = $"{noTeach.name}にレシピを指導しよう"; d = "マイレシピを指導すると、そのスタッフがレストランで同じ料理を作れるようになります（上手になるほど早く、おいしく）。"; b = "指導する"; act = () => StaffSheet(noTeach); }
            else if (S.money < pay * 3) { t = "給料の支払いに注意"; d = $"今日の給料は約 {State.Yen((int)pay)}。所持金が少なくなっています。レストランで稼ぐか、シフトを減らしましょう。"; b = "レストランへ"; act = () => Go("rest"); }
            else { t = "スタッフは順調です"; d = "給料は一日の終わりに払います。研修やレシピ指導をすると、もっと上手になります。"; b = "レストランへ"; act = () => Go("rest"); }
            float bw = b != null ? w * .34f : 0, dw = w - bw - (b != null ? 34 : 24), dh = Ui.TextH(d, dw, 12) + 4;
            float hgt = 54 + 18 + 22 + dh + 10;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            int work = L.Count(s => Sf3Working(S, s)); int fat = L.Count > 0 ? (int)Math.Round(L.Average(s => s.fatigue)) : 0;
            var kp = new[] { ("在籍", $"{L.Count}人", Ui.Ink), ("今日出勤", $"{work}人", Ui.Ink), ("今日の給料", State.Yen((int)pay), Ui.Ink), ("平均の疲れ", fat.ToString(), fat >= 70 ? Ui.Hex("#f2b552") : Ui.Ink) };
            float kw = (w - 24 - 12) / 4;
            for (int i = 0; i < 4; i++) { var kr = new Rect(x + 12 + i * (kw + 4), y + 8, kw, 40); Ui.Box(kr, new Color(0, 0, 0, .22f), new Color(0, 0, 0, 0), 0); Ui.Text(new Rect(kr.x, kr.y + 2, kw, 16), kp[i].Item1, 10, Ui.Hex("#bba27a"), TextAnchor.MiddleCenter, false); Ui.Text(new Rect(kr.x, kr.y + 18, kw, 20), kp[i].Item2, FitFont(kp[i].Item2, kw - 4, 14), kp[i].Item3, TextAnchor.MiddleCenter, false); }
            float ty = y + 54;
            Ui.Text(new Rect(x + 12, ty, dw, 18), "次にやること", 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 18, dw, 22), t, FitFont(t, dw, 15), Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 40, dw, dh), d, 12, Ui.Muted);
            if (b != null && Ui.Button(new Rect(x + w - bw - 10, ty + 8, bw, 50), b, FitFont(b, bw, 13), true)) act();
            return hgt + 10;
        }
    }
}
