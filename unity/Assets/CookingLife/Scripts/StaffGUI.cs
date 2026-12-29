// スタッフの画面（ブラウザ版 renderStaff・staffRow・staffExtras と人事の箱）、キッチンの手伝い、自動営業の設定、一日の締め
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        float staffAcc;
        static string HM(int m) => $"{m / 60}:{m % 60:00}";

        string StaffSub(Staff s, bool hired) =>
            Sf3PayText(s, hired) + (hired ? $"・疲労{Math.Round(s.fatigue)}・満足{Math.Round(s.sat)}" : "・" + s.hope);
        string StaffTitle(Staff s) => $"{s.name}　<size=12>{s.age}歳・{s.trait}{(s.kind == "school" ? "・料理学校卒（成長◎）" : s.kind == "scout" ? "・スカウト" : "")}</size>";

        void StaffGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("スタッフ");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                y += Sf3Card(S, x, y, w);
                Ui.Text(new Rect(x, y, w, 28), "在籍スタッフ", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                if (S.staff.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "まだいません", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28; }
                foreach (var s in S.staff.ToList())
                {
                    var ss = s; string sub = StaffSub(s, true);
                    float sh = Ui.TextH(sub, w - 20, 12) + 4; var r = new Rect(x, y, w, 34 + sh + 30 + 48);
                    Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 20, 26), StaffTitle(s), 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 30, w - 20, sh), sub, 12, Ui.Muted);
                    Sf3Bars(s, r.x + 10, r.y + 32 + sh, w - 20);
                    float bw = (w - 26) / 2, by = r.yMax - 46;
                    if (Ui.Button(new Rect(r.x + 10, by, bw, 40), "育成・人事", 14, true)) StaffSheet(ss);
                    if (Ui.Button(new Rect(r.x + 16 + bw, by, bw, 40), "契約終了", 14)) Ask($"{ss.name}との契約を終了しますか？", "終了", () => { S.staff.Remove(ss); State.Save(); });
                    y += r.height + 6;
                }
                y += 8;
                Ui.Text(new Rect(x, y, w, 28), "応募者", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                float b3 = (w - 12) / 3;
                var rc = new (string k, string label, int cost)[] { ("ad", $"求人広告 {State.Yen(3000)}", 3000), ("school", $"料理学校 {State.Yen(0)}", 0), ("scout", $"スカウト {State.Yen(15000)}", 15000) };
                for (int i = 0; i < 3; i++)
                {
                    var (k, label, cost) = rc[i];
                    if (Ui.Button(new Rect(x + i * (b3 + 6), y, b3, 42), label, FitFont(label, b3 - 8, 13)))
                    {
                        if (k == "school" && S.schoolDay == S.day) Toast("料理学校への依頼は1日1回");
                        else if (S.money < cost) Toast("所持金が足りません");
                        else { S.money -= cost; if (k == "school") S.schoolDay = S.day; int n = k == "ad" ? 3 : 1; var add = new List<Staff>(); for (int j = 0; j < n; j++) { var na = StaffSys.MakeApplicant(S, k); add.Add(na); S.applicants.Add(na); } S.applicants.RemoveAll(add.Contains); S.applicants.InsertRange(0, add); sf3New = add.Select(q => q.id).ToList(); Toast(string.Join("・", add.Select(q => q.name)) + "が応募してきた"); State.Save(); }
                    }
                }
                y += 50;
                if (S.applicants.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "応募者なし", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28; }
                int bestApp = Sf3BestApplicant(S);
                foreach (var a in S.applicants.ToList())
                {
                    var aa = a; string sub = StaffSub(a, false);
                    float sh = Ui.TextH(sub, w - 20, 12) + 4; var r = new Rect(x, y, w, 34 + sh + 30 + 20 + 48);
                    Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .4f), 1f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 20, 26), (sf3New.Contains(a.id) ? "<color=#9be06a>[新着]</color> " : "") + (a.id == bestApp ? "<color=#f2b552>[おすすめ]</color> " : "") + StaffTitle(a), 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 30, w - 20, sh), sub, 12, Ui.Muted);
                    Sf3Bars(a, r.x + 10, r.y + 32 + sh, w - 20);
                    Ui.Text(new Rect(r.x + 10, r.yMax - 70, w - 20, 20), StaffSys.GrowKnown(a) ? $"成長の速さ：<color=#9be06a>{StaffSys.GrowLabel(a.growth)}</color>" : "成長の速さ：？（試験でわかる）", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    float bw = (w - 26) / 2, by = r.yMax - 46;
                    if (Ui.Button(new Rect(r.x + 10, by, bw, 40), "実技試験", 14))
                    {
                        var t = StaffSys.Test(aa);
                        Sheet($"{aa.name}の実技試験", ar => { float yy = 0;
                            Ui.Text(new Rect(ar.x, yy, ar.width, 24), "課題：野菜炒め", 14, Ui.Ink, TextAnchor.MiddleLeft, false); yy += 28;
                            Ui.Text(new Rect(ar.x, yy, ar.width, 26), $"完成度 {t.sc}点・調理時間 {t.tm}分", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); yy += 30;
                            Ui.Text(new Rect(ar.x, yy, ar.width, 40), t.note, 13, Ui.Muted); yy += 44;
                            Ui.Text(new Rect(ar.x, yy, ar.width, 26), $"成長の速さ：{StaffSys.GrowLabel(aa.growth)}", 15, Ui.Hex("#9be06a"), TextAnchor.MiddleLeft, false); yy += 28;
                            Ui.Text(new Rect(ar.x, yy, ar.width, 22), StaffSys.GrowNote(aa.growth), 12, Ui.Muted); return yy + 26; });
                        State.Save();
                    }
                    if (Ui.Button(new Rect(r.x + 16 + bw, by, bw, 40), "採用", 14, true))
                    { S.applicants.Remove(aa); StaffSys.HrInit(aa); S.staff.Add(aa); if (S.hrTodayDay == S.day) S.hrToday[aa.id] = new Att(); State.Save(); Toast($"{aa.name}を採用した（時給{State.Yen((int)aa.payRate)}）"); }
                    y += r.height + 6;
                }
                return y + 20;
            });
        }

        void Bar(float x, float y, float w, string label, double v, Color col)
        {
            Ui.Text(new Rect(x, y, 96, 22), label, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
            var bar = new Rect(x + 100, y + 7, w - 100 - 44, 9); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)Math.Max(0, Math.Min(1, v / 100)), bar.height), col);
            Ui.Text(new Rect(x + w - 40, y, 40, 22), Math.Round(v).ToString(), 13, Ui.Gold2, TextAnchor.MiddleRight, false);
        }

        /// <summary>1人のスタッフの育成と人事（ブラウザ版 staffExtras と人事の箱）</summary>
        void StaffSheet(Staff s)
        {
            var S = State.S;
            Sheet(s.name, a =>
            {
                if (!S.staff.Contains(s)) { CloseSheet(); return 0; }
                float x = a.x, w = a.width, y = 0;
                void Msg(string m) { if (!string.IsNullOrEmpty(m)) Toast(m); State.Save(); }
                // 役割
                Ui.Text(new Rect(x, y, w, 22), "役割", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                float b5 = (w - 16) / 5; int i = 0;
                foreach (var kv in StaffSys.Roles) { if (Tab(new Rect(x + i * (b5 + 4), y, b5, 38), kv.Value, s.role == kv.Key, 13)) { s.role = kv.Key; State.Save(); } i++; }
                y += 46;
                // 担当（ranch.js の staffExtras）
                if (s.husb == 0) { s.husb = Math.Round(2 + UnityEngine.Random.value * 5); State.Save(); }
                Ui.Text(new Rect(x, y, w, 22), $"担当（飼育技術 {Ranch.R1(s.husb)}）", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                float b3a = (w - 12) / 4; i = 0;
                foreach (var (ak, an) in new[] { ((string)null, "キッチン"), ("ranch", "牧場"), ("aqua", "養殖場"), ("factory", "工場") }) { if (Tab(new Rect(x + i * (b3a + 4), y, b3a, 38), an, s.assign == ak, 13)) { s.assign = ak; if (ak == "factory" && s.frole == null) s.frole = "prod"; State.Save(); Toast($"{s.name}を{an}担当にした"); } i++; }
                y += 46;
                // 研修
                Ui.Text(new Rect(x, y, w, 22), $"研修（{State.Yen(2000)}）", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                float b4 = (w - 12) / 4; i = 0;
                foreach (var k in StaffSys.Keys) { if (Ui.Button(new Rect(x + i * (b4 + 4), y, b4, 38), StaffSys.KeyName[k], 13)) Msg(StaffSys.Train(S, s, k)); i++; }
                y += 46;
                // レシピ指導
                var teach = S.recipes.Take(12).ToList();
                if (teach.Count > 0)
                {
                    Ui.Text(new Rect(x, y, w, 22), "レシピ指導（30分かかる）", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                    float b2 = (w - 6) / 2;
                    for (int j = 0; j < teach.Count; j++)
                    {
                        var r = teach[j]; string lb = $"{r.name} {Math.Round(s.Mastery(r.uid) * 100)}%";
                        if (Ui.Button(new Rect(x + (j % 2) * (b2 + 6), y + (j / 2) * 44, b2, 38), lb, FitFont(lb, b2 - 8, 12))) Msg(StaffSys.Teach(S, s, r));
                    }
                    y += (teach.Count + 1) / 2 * 44 + 4;
                }
                string comp = string.Join("・", S.staff.Where(o => o != s).Select(o => $"{o.name} {(StaffSys.Compat(s, o) > .6 ? "◎" : StaffSys.Compat(s, o) > .35 ? "○" : "△")}"));
                Ui.Text(new Rect(x, y, w, 22), "相性：" + (comp == "" ? "—" : comp), 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30;
                // 人事
                Ui.Text(new Rect(x, y, w, 26), $"人事　<size=13>{s.title}・{StaffSys.Tracks[s.track]}</size>", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                S.hrToday.TryGetValue(s.id, out var t);
                string today = t == null ? "出勤" : t.off ? "休日" : t.absent ? "欠勤" : t.late > 0 ? $"{t.late}分遅刻" : "出勤";
                string pay = $"{(s.payType == "hour" ? "時給" : "月給")} {State.Yen(s.payRate)}（希望 {State.Yen(StaffSys.WantPay(s))}・満足度{Math.Round(StaffSys.PaySat(s) * 100)}%）";
                Ui.Text(new Rect(x, y, w, 22), "給与：" + pay, 13, Ui.Ink, TextAnchor.MiddleLeft, false); y += 24;
                Ui.Text(new Rect(x, y, w, 22), $"今日：{today}・勤務店舗 {StaffSys.StoreName(S, s.store)}", 13, Ui.Ink, TextAnchor.MiddleLeft, false); y += 26;
                if (S.branches.Count > 0)
                {
                    var stores = new List<(string, string)> { ("main", "本店") }; stores.AddRange(S.branches.Select(b => (b.id, b.name)));
                    y = Chooser(x, y, w, "勤務店舗（支店に配置・応援）", stores, s.store, v => { if (v == s.store) return; s.store = v; s.adapt = Math.Max(0, s.adapt - 20); Msg($"{s.name}を{StaffSys.StoreName(S, v)}に配置（応援）"); });
                }
                Bar(x, y, w, "疲労", s.fatigue, Ui.Hex("#f0a0b0")); y += 24;
                Bar(x, y, w, "体調", s.health, s.health > 60 ? Ui.Hex("#7cc483") : s.health > 30 ? Ui.Hex("#e8b04a") : Ui.Hot); y += 24;
                Bar(x, y, w, "やる気", s.motiv, Ui.Hex("#f2c063")); y += 24;
                Bar(x, y, w, "人間関係", s.rel, Ui.Hex("#88bbff")); y += 26;
                string ev = $"職場への慣れ {Math.Round(s.adapt)}・評価{Math.Round(s.eval)}点・勤務{s.days}日・提供{s.served}皿・希望：{s.want}";
                float eh = Ui.TextH(ev, w, 12) + 4; Ui.Text(new Rect(x, y, w, eh), ev, 12, Ui.Muted); y += eh + 6;
                // シフト
                Ui.Text(new Rect(x, y, w, 22), "シフト（タップで出勤／休みを切りかえ・時間は下で変える）", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                float b7 = (w - 18) / 7;
                for (int d = 0; d < 7; d++)
                {
                    var sh = s.shift[d]; var r = new Rect(x + d * (b7 + 3), y, b7, 50);
                    if (Tab(r, "", sh != null, 12)) { s.shift[d] = sh != null ? null : new[] { 600, 1080 }; State.Save(); }
                    Ui.Text(new Rect(r.x, r.y + 3, r.width, 22), State.Week[d], 14, sh != null ? Ui.Bg : Ui.Ink, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(r.x, r.y + 25, r.width, 20), sh != null ? $"{sh[0] / 60}-{sh[1] / 60}" : "休", 11, sh != null ? Ui.Bg : Ui.Muted, TextAnchor.MiddleCenter, false);
                }
                y += 56;
                {
                    float bw = (w - 18) / 4;
                    void Shift(int which, int dm) { foreach (var sh in s.shift) if (sh != null) { sh[which] = Math.Max(0, Math.Min(1440, sh[which] + dm)); if (sh[1] <= sh[0]) sh[which] = which == 0 ? sh[1] - 60 : sh[0] + 60; } State.Save(); }
                    if (Ui.Button(new Rect(x, y, bw, 38), "始業 -1時間", 12)) Shift(0, -60);
                    if (Ui.Button(new Rect(x + bw + 6, y, bw, 38), "始業 +1時間", 12)) Shift(0, 60);
                    if (Ui.Button(new Rect(x + (bw + 6) * 2, y, bw, 38), "終業 -1時間", 12)) Shift(1, -60);
                    if (Ui.Button(new Rect(x + (bw + 6) * 3, y, bw, 38), "終業 +1時間", 12)) Shift(1, 60);
                    y += 46;
                }
                // 給与・肩書き
                float b3 = (w - 12) / 3;
                if (Ui.Button(new Rect(x, y, b3, 40), s.payType == "hour" ? "月給制にする" : "時給制にする", 13))
                { if (s.payType == "hour") { s.payType = "month"; s.payRate = Math.Round(s.payRate * 170 / 1000, MidpointRounding.AwayFromZero) * 1000; } else { s.payType = "hour"; s.payRate = Math.Round(s.payRate / 170 / 10, MidpointRounding.AwayFromZero) * 10; } Msg("給与形態を変更"); }
                if (Ui.Button(new Rect(x + b3 + 6, y, b3, 40), "昇給＋5%", 13)) { s.payRate = Math.Round(s.payRate * 1.05 / 10, MidpointRounding.AwayFromZero) * 10; s.motiv = Math.Min(100, s.motiv + 8); Msg("昇給した"); }
                if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 40), $"賞与 {State.Yen(30000)}", 13))
                { if (S.money < 30000) Toast("所持金が足りません"); else { S.money -= 30000; s.motiv = Math.Min(100, s.motiv + 30000 / 3000.0); Msg("賞与を支給した"); } }
                y += 48;
                Ui.Text(new Rect(x, y, w, 22), "肩書き", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                float b2t = (w - 6) / 2;
                for (int j = 0; j < 4; j++)
                {
                    var tt = StaffSys.Titles[j]; string lb = tt.name + (tt.bonus > 0 ? $"（+{State.Yen(tt.bonus)}/日）" : "");
                    if (Tab(new Rect(x + (j % 2) * (b2t + 6), y + (j / 2) * 44, b2t, 38), lb, s.title == tt.name, FitFont(lb, b2t - 8, 13)) && s.title != tt.name)
                    {
                        int old = Array.FindIndex(StaffSys.Titles, q => q.name == s.title), nw = j; s.title = tt.name;
                        s.motiv = Math.Max(0, Math.Min(100, s.motiv + (nw > old ? 12 : -18) + (s.title == s.want ? 8 : 0)));
                        s.log.Insert(0, $"{S.day}日目 {(nw > old ? "昇進" : "降格")}：{s.title}"); if (s.title == "店長") { if (s.store == "main") S.autoShiftMain = true; else if (!S.autoShiftStores.Contains(s.store)) S.autoShiftStores.Add(s.store); }
                        Msg($"{s.name}を{s.title}に{(nw > old ? "昇進" : "変更")}");
                    }
                }
                y += 92;
                Ui.Text(new Rect(x, y, w, 22), "キャリア", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                i = 0;
                foreach (var kv in StaffSys.Tracks) { if (Tab(new Rect(x + i * (b3 + 6), y, b3, 38), kv.Value, s.track == kv.Key, 13)) { s.track = kv.Key; Msg("キャリアを変更"); } i++; }
                y += 46;
                if (s.log.Count > 0) { string lg = string.Join("・", s.log.Take(3)); float lh = Ui.TextH(lg, w, 12) + 4; Ui.Text(new Rect(x, y, w, lh), lg, 12, Ui.Muted); y += lh + 4; }
                return y + 10;
            });
        }

        /// <summary>キッチンでスタッフに手伝ってもらう（ブラウザ版 道具タブの staffJob）</summary>
        void StaffHelpSheet()
        {
            var S = State.S;
            Sheet("スタッフに手伝ってもらう", a =>
            {
                float x = a.x, w = a.width, y = 0;
                foreach (var s in S.staff.ToList())
                {
                    var ss = s;
                    Ui.Text(new Rect(x, y, w, 24), $"{s.name}　<size=12>包丁{s.Sk("knife")} 火{s.Sk("heat")} 味{s.Sk("taste")} 盛{s.Sk("plate")}・疲労{Math.Round(s.fatigue)}{(s.busy != null ? "・調理中" : "")}</size>", 15, Ui.Ink, TextAnchor.MiddleLeft, false); y += 26;
                    float b3 = (w - 12) / 3;
                    var jobs = new[] { ("prep", "下処理"), ("taste", "味見"), ("clean", "洗い物") };
                    for (int i = 0; i < 3; i++)
                        if (Ui.Button(new Rect(x + i * (b3 + 6), y, b3, 40), jobs[i].Item2, 14))
                        {
                            var (pcs, pools) = StationContents();
                            var m = StaffSys.Job(S, ss, jobs[i].Item1, pcs, pools); if (m != null) Toast(m); State.Save();
                        }
                    y += 50;
                }
                return y;
            });
        }
        (List<Piece>, List<Pool>) StationContents()
        {
            var S = State.S;
            switch (station)
            {
                case "pan": return (S.pan.pieces, new List<Pool> { S.pan.pool });
                case "pot": return (S.pot.pieces, new List<Pool> { S.pot.pool });
                case "bowl": return (S.bowl.pieces, new List<Pool> { S.bowl.pool });
                case "plate": return (S.plate.pieces, new List<Pool> { S.plate.pool });
                case "oven": return (S.oven.pieces, new List<Pool>());
                default: return (S.board, new List<Pool>());
            }
        }

        /// <summary>自動営業の設定（ブラウザ版 restAutoSheet）</summary>
        void RestAutoSheet()
        {
            var S = State.S;
            Sheet("自動営業の設定", a =>
            {
                var A = S.restAuto; var R = S.rest; float x = a.x, w = a.width, y = 0;
                string note = "スタッフが注文をとって、料理を作って、出して、お会計までしてくれます。店長がいると評判が上がりやすく、料理長がいると味が安定します。あなたもいつでも「営業を開始してキッチンへ」から一緒に働けます。";
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 8;
                if (Ui.Button(new Rect(x, y, w, 44), A.on ? "自動営業を止める" : "自動営業をONにする", 15, !A.on)) ToggleAuto();
                y += 52;
                Ui.Text(new Rect(x, y, w, 24), $"営業時間 {HM(A.open)}〜{HM(A.close)}", 15, Ui.Ink, TextAnchor.MiddleLeft, false); y += 28;
                float b4 = (w - 18) / 4;
                if (Ui.Button(new Rect(x, y, b4, 38), "開店 -1時間", 12)) A.open = Math.Max(0, A.open - 60);
                if (Ui.Button(new Rect(x + b4 + 6, y, b4, 38), "開店 +1時間", 12)) A.open = Math.Min(A.close - 60, A.open + 60);
                if (Ui.Button(new Rect(x + (b4 + 6) * 2, y, b4, 38), "閉店 -1時間", 12)) A.close = Math.Max(A.open + 60, A.close - 60);
                if (Ui.Button(new Rect(x + (b4 + 6) * 3, y, b4, 38), "閉店 +1時間", 12)) A.close = Math.Min(1440, A.close + 60);
                y += 46;
                var crew = S.staff.Where(s => s.store == "main").ToList(); var now = crew.Where(s => StaffSys.OnShiftNow(S, s, S.min)).ToList();
                string info = $"勤務中：{(now.Count > 0 ? string.Join("・", now.Select(s => s.name)) : "なし")}（本店配属{crew.Count}人）\n本日：{State.Yen(R.daySales)}・{R.dayCount}人" + (A.qn > 0 ? $"・平均品質{Math.Round(A.qsum / A.qn)}" : "");
                float ih = Ui.TextH(info, w, 13) + 4; Ui.Text(new Rect(x, y, w, ih), info, 13, Ui.Ink); y += ih + 6;
                var iss = new List<string>(); if (A.issIng > 0) iss.Add($"食材不足で{A.issIng}皿出せず"); if (A.issStaff > 0) iss.Add("スタッフ不足の時間帯あり"); if (A.issBusy > 0) iss.Add($"手が回らず{A.issBusy}人を逃した");
                if (iss.Count > 0) { string t = "問題：" + string.Join("・", iss); float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Hex("#e8b04a")); y += th + 6; }
                if (Tab(new Rect(x, y, w, 42), A.autoBuy ? "食材の自動仕入れ：ON（在庫不足はスーパー価格×1.15）" : "食材の自動仕入れ：OFF", A.autoBuy, 13)) A.autoBuy = !A.autoBuy;
                y += 50;
                float b2 = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, b2, 44), "シフト自動作成", 14)) { StaffSys.AutoShift(S); S.autoShiftMain = true; Toast("シフトを自動作成した（以後毎日）"); }
                if (Ui.Button(new Rect(x + b2 + 6, y, b2, 44), "スタッフ画面へ", 14)) { CloseSheet(); Go("staff"); }
                State.Save();
                return y + 52;
            });
        }
        void ToggleAuto()
        {
            var S = State.S; var A = S.restAuto; A.on = !A.on;
            if (A.on && !S.staff.Any(s => s.store == "main")) Toast("本店で働くスタッフがいません（スタッフ画面で雇って、本店に入れましょう）");
            else if (A.on && S.rest.menu.Count == 0) Toast("メニューを登録してください");
            else Toast(A.on ? "自動営業をONにした" : "自動営業をOFFにした");
            A.clock = StaffSys.NowT(S); State.Save();
        }

        /// <summary>スタッフの調理と自動営業を進める（どの画面にいても）</summary>
        void StaffUpdate()
        {
            var S = State.S; if (S == null) return;
            staffAcc += Time.unscaledDeltaTime; if (staffAcc < .6f) return; staffAcc = 0;
            var msgs = new List<string>();
            if (S.rest.open) msgs.AddRange(StaffSys.CookTick(S, RestNow));
            if (S.restAuto.on) { if (S.hrTodayDay != S.day) StaffSys.RollAttendance(S); StaffSys.AutoTick(S, false); }
            if (S.mkt != null) { Market.OnSold = m => Toast(m); Market.Tick(S, false); }   // 市場の販売（market.js の frame 上書き）・売れたらお知らせ（market2.js）
            if (msgs.Count > 0) { Toast(string.Join("\n", msgs)); State.Save(); }
        }

        /// <summary>一日を終える（締めの表を出す）</summary>
        void EndDayNow()
        {
            var S = State.S; var (lines, msgs) = StaffSys.EndDay(S); State.Save();
            Sheet($"{S.day - 1}日目の締め", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 30), "おつかれさまでした", 19, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 36;
                if (lines.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "収支なし", 14, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28; }
                foreach (var (n, v) in lines)
                {
                    Ui.Text(new Rect(x, y, w - 130, 26), n, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w - 130, y, 130, 26), (v < 0 ? "−" : "+") + State.Yen(Math.Abs(v)), 14, v < 0 ? Ui.Hot : Ui.Hex("#7cc483"), TextAnchor.MiddleRight, false); y += 28;
                }
                if (Market.LastLost.Count > 0) { string ll = "市場で鮮度切れ：" + string.Join("・", Market.LastLost); float lh = Ui.TextH(ll, w, 12) + 4; Ui.Text(new Rect(x, y, w, lh), ll, 12, Ui.Muted); y += lh + 2; }
                y += 6;
                foreach (var m in msgs) { float mh = Ui.TextH(m, w, 13) + 4; Ui.Text(new Rect(x, y, w, mh), m, 13, Ui.Gold2); y += mh + 2; }
                string t = $"{S.day}日目 {S.WeekDay}曜日・{S.Weather}。所持金 {State.Yen(S.money)}" + (S.money < 0 ? "（赤字です。食材を工夫しよう）" : "") + "。食材の鮮度が少し下がりました。";
                float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 8;
                if (Ui.Button(new Rect(x, y, w, 46), "OK", 15, true)) CloseSheet();
                return y + 54;
            });
        }
    }
}
