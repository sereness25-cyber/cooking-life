// レストランの画面（ブラウザ版 renderRest・menuAddModal・priceModal・提供の結果・キッチンの注文票）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static double RestNow => Time.realtimeSinceStartupAsDouble * 1000;
        float restAcc; string priceText;

        /// <summary>営業中は、どの画面にいてもお客さんが来て、待ちきれないと帰る</summary>
        void RestUpdate()
        {
            var S = State.S; if (S == null || !S.rest.open) return;
            restAcc += Time.unscaledDeltaTime; if (restAcc < .3f) return; restAcc = 0;
            var msgs = Rest.Tick(S, RestNow);
            if (msgs.Count > 0) { Toast(string.Join("\n", msgs)); State.Save(); }
        }

        /// <summary>キッチン上の注文票（ブラウザ版 ticketsHTML）。使った高さを返す</summary>
        float Tickets(float x, float y, float w)
        {
            var S = State.S; var R = S.rest; float h = 46;
            if (R.cust.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "営業中：お客さんを待っています", 13, Ui.Muted, TextAnchor.MiddleCenter, false); return 28; }
            int n = R.cust.Count; float tw = Mathf.Min(180, (w - (n - 1) * 4) / n);
            for (int i = 0; i < n; i++)
            {
                var c = R.cust[i]; var r = new Rect(x + i * (tw + 4), y, tw, h);
                double left = Math.Max(0, Math.Min(1, 1 - (RestNow - c.arrive) / (c.patience * 1000)));
                Ui.Box(r, Ui.Hex("#f3e7cf"), c.vip ? Ui.Hot : Ui.Gold, 1.2f);
                Ui.Text(new Rect(r.x + 5, r.y + 2, r.width - 10, 18), c.name + (c.vip ? " VIP" : ""), 12, Ui.Hex("#3a2416"), TextAnchor.MiddleLeft, false);
                string ot = c.staffCooking != null ? $"{c.staffCooking}が調理中" : c.order.text;
                Ui.Text(new Rect(r.x + 5, r.y + 19, r.width - 10, 18), ot, FitFont(ot, r.width - 10, 12), c.staffCooking != null ? Ui.Hex("#3c6b41") : Ui.Hex("#6b5a44"), TextAnchor.MiddleLeft, false);
                Ui.Fill(new Rect(r.x + 4, r.yMax - 6, (r.width - 8) * (float)left, 3), left > .4 ? Ui.Hex("#5a9a5e") : Ui.Hot);
                if (Event.current.type == EventType.MouseDown && r.Contains(Event.current.mousePosition))
                {
                    var cc = c; Event.current.Use();
                    Sheet(cc.name, a => { float yy = 0;
                        Ui.Text(new Rect(a.x, yy, a.width, 28), $"注文：{cc.order.text}", 16, Ui.Ink, TextAnchor.MiddleLeft, false); yy += 32;
                        Ui.Text(new Rect(a.x, yy, a.width, 24), $"お代 {State.Yen(cc.order.price)}・あと {Math.Max(0, Math.Round(cc.patience - (RestNow - cc.arrive) / 1000))} 秒くらい待ってくれる", 13, Ui.Muted, TextAnchor.MiddleLeft, false); yy += 30;
                        Ui.Text(new Rect(a.x, yy, a.width, 44), "料理を盛り付けて「完成」にすると、提供するお客さんを選べます。", 13, Ui.Muted); yy += 48;
                        if (cc.staffCooking != null) { Ui.Text(new Rect(a.x, yy, a.width, 24), $"{cc.staffCooking}が調理中です", 14, Ui.Hex("#7cc483"), TextAnchor.MiddleLeft, false); yy += 28; }
                        else if (cc.order.type == "menu" && State.S.staff.Count > 0 && State.S.rest.cust.Contains(cc) && Ui.Button(new Rect(a.x, yy, a.width, 44), "スタッフに任せる", 15, true))
                        { var m = StaffSys.AutoCook(State.S, cc, RestNow); if (m != null) Toast(m); State.Save(); CloseSheet(); }
                        return yy + 52; });
                }
            }
            return h + 6;
        }

        void ShowServe(ServeResult r)
        {
            Sheet("提供", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 30), $"{r.name}「{r.words}」", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                if (r.why != "") { Ui.Text(new Rect(x, y, w, 22), r.why, 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24; }
                var rows = new (string n, double v, string t)[] { ("料理の完成度", r.total / 100.0, r.total.ToString()), ("注文に合っているか", r.fit, Math.Round(r.fit * 100).ToString()), ("好み", r.pf, Math.Round(r.pf * 100).ToString()), ("温度", r.tf, Math.Round(r.temp) + "℃"), ("満足度", r.sat, Math.Round(r.sat * 100).ToString()) };
                foreach (var (n, v, t) in rows)
                {
                    Ui.Text(new Rect(x, y, 110, 24), n, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    var bar = new Rect(x + 114, y + 8, w - 114 - 60, 10); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)v, bar.height), n == "満足度" ? Ui.Hex("#7cc483") : Ui.Gold);
                    Ui.Text(new Rect(x + w - 56, y, 56, 24), t, 13, Ui.Gold2, TextAnchor.MiddleRight, false); y += 28;
                }
                y += 6;
                Ui.Text(new Rect(x, y, w, 26), $"お会計 {State.Yen(r.pay)}{(r.pay > r.price ? "（チップ込み）" : "")}", 16, Ui.Ink, TextAnchor.MiddleLeft, false); y += 30;
                if (r.referral != null) { Ui.Text(new Rect(x, y, w, 40), r.referral, 13, Ui.Gold2); y += 42; }
                if (Ui.Button(new Rect(x, y, w, 46), "OK", 15, true)) { CloseSheet(); var aft = serveAfter; serveAfter = null; aft?.Invoke(); }   // まとめて作った料理：残りの皿の欄にもどる（batch.js）
                return y + 52;
            });
        }

        void RestGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var R = S.rest;
            float top = TopBar("レストラン");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                if (!S.restOwned)
                {
                    string t = "まだ店舗を持っていません。小さなレストラン（客席4席・コンロ1台）を開業できます。お店を開かずに、料理だけを楽しんでもかまいません。";
                    float th = Ui.TextH(t, w, 14) + 6; Ui.Text(new Rect(x, y, w, th), t, 14, Ui.Muted); y += th + 8;
                    if (Ui.Button(new Rect(x, y, w, 50), $"{State.Yen(120000)}で開業する", 16, true))
                    {
                        if (S.money < 120000) Toast("所持金が足りません（料理コンテストの賞金を狙おう）");
                        else { S.money -= 120000; S.restOwned = true; State.Save(); Toast("レストランを開業した！"); }
                    }
                    return y + 60;
                }
                {   // 客席・評判（★）と「営業を開始してキッチンへ」、お店の中の絵（rest2.js）
                    y = Rs3Bar(S, x, y, w);
                    float lw = (w - 10) * .45f; var sr = new Rect(x, y, lw, 64); Ui.Box(sr, new Color(0, 0, 0, .18f), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .55f), 2);
                    Ui.Text(new Rect(sr.x + 12, sr.y + 6, lw - 16, 26), $"客席　<b>{R.seats}席</b>", 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    double rp = Math.Round(Math.Max(0, Math.Min(5, S.rep)) * 2) / 2; string stars = ""; for (int i = 1; i <= 5; i++) stars += rp >= i ? "<color=#f2c063>★</color>" : rp >= i - .5 ? "<color=#c9a15a>★</color>" : "<color=#ffffff40>★</color>";
                    Ui.Text(new Rect(sr.x + 12, sr.y + 32, lw - 16, 26), $"評判　<b>{Math.Round(S.rep, 1)}</b> {stars}", 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    var gb = new Rect(x + lw + 10, y, w - lw - 10, 64);
                    TutMark("svc", gb);
                    if (Ui.Button(gb, R.open ? "営業を終了する" : "営業を開始して\nキッチンへ  ›", 15, !R.open))
                    {
                        if (!R.open) { if (R.menu.Count == 0) Toast("メニューが空なので、リクエスト注文だけ来ます"); R.open = true; R.nextSpawn = RestNow + 5000; State.Save(); Go("kitchen"); }
                        else { R.open = false; R.cust.Clear(); State.Save(); Toast("営業を終了した"); Rs3Report(S); }
                    }
                    y += 70;
                    if (Ui.Button(new Rect(x + lw + 10, y, w - lw - 10, 40), "カフェ・バーへ", 14)) Go("cafe");   // カフェ・バーへすぐ行ける（nav3.js）
                    y += 48;
                    var hall = Img.Spr("rest_hall");
                    if (hall != null) { float hh = Ui.W * hall.height / hall.width; var hr = new Rect(0, y, Ui.W, hh); GUI.DrawTexture(hr, hall); Rs3Hall(S, hr); y += hh + 8; }
                    y = Rs3Next(S, x, y, w);
                }
                {   // 自動営業（ブラウザ版 bizui.js）
                    var A = S.restAuto; var crew = S.staff.Where(s => s.store == "main").ToList(); int nowN = crew.Count(s => StaffSys.OnShiftNow(S, s, S.min));
                    bool prob = A.issIng > 0 || A.issStaff > 0 || A.issBusy > 0;
                    var br = new Rect(x, y, w, 76); Ui.Box(br, A.on ? Ui.Hex("#24331f") : Ui.Hex("#2a1c12"), A.on ? Ui.Hex("#7cc483") : Ui.Gold, 1.4f);
                    Ui.Text(new Rect(br.x + 10, br.y + 6, w - 200, 26), $"自動営業 {(A.on ? "ON" : "OFF")}{(prob ? "　<color=#e8b04a>問題あり</color>" : "")}", 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(br.x + 10, br.y + 34, w - 200, 36), $"{HM(A.open)}〜{HM(A.close)}・勤務中{nowN}人\n本日{State.Yen(R.daySales)}／{R.dayCount}人", 12, Ui.Muted);
                    if (Ui.Button(new Rect(br.xMax - 186, br.y + 18, 88, 40), A.on ? "止める" : "ONにする", 13, !A.on)) ToggleAuto();
                    if (Ui.Button(new Rect(br.xMax - 94, br.y + 18, 86, 40), "設定", 13)) RestAutoSheet();
                    y += 84;
                }
                // メニュー
                Ui.Text(new Rect(x, y, w, 28), "メニュー", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                string note = "保存したレシピに値段をつけて、メニューに入れます。お客さんは、メニューから選んだり、「辛くない料理」のようなお願いや、使ってほしい食材を言ったりして注文します。料理の出来と、お客さんの好みに合うかは、別々に見られます。";
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 6;
                if (R.menu.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "未登録（下のボタンでレシピから登録）", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28; }
                foreach (var m in R.menu.ToList())
                {
                    var r = new Rect(x, y, w, 58); Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 170, 26), m.name, FitFont(m.name, w - 170, 15), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 30, w - 170, 22), $"{State.Yen(m.price)}・原価 {State.Yen(m.cost)}（{Math.Round(m.cost / Math.Max(1, m.price) * 100)}%）", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    var mm = m;
                    if (Ui.Button(new Rect(r.xMax - 154, r.y + 9, 70, 40), "価格", 13)) PriceSheet(mm.name, mm.price, mm.cost, p => { mm.price = p; State.Save(); });
                    if (Ui.Button(new Rect(r.xMax - 78, r.y + 9, 70, 40), "外す", 13)) { R.menu.Remove(mm); State.Save(); }
                    y += 64;
                }
                if (Ui.Button(new Rect(x, y, w, 44), "レシピから登録", 15)) AddMenuSheet();
                y += 56;
                // 本日
                Ui.Text(new Rect(x, y, w, 28), "本日", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                Ui.Text(new Rect(x, y, w, 24), $"売上 {State.Yen(R.daySales)}・来客 {R.dayCount}人・累計売上 {State.Yen(R.total)}", 14, Ui.Ink, TextAnchor.MiddleLeft, false); y += 34;
                // 常連
                Ui.Text(new Rect(x, y, w, 28), "常連・お客さん", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                foreach (var c in Rest.Chars)
                {
                    R.regulars.TryGetValue(c.id, out var g);
                    string title = g != null ? $"{c.name}　<size=12>{c.role}・{c.age}歳</size>" : "？？？";
                    string sub = g == null ? "まだ来店していない" : $"来店{g.visits}回・親密度{new string('♥', Math.Min(5, Math.Max(0, (int)Math.Round(g.aff))))}・{(g.aff >= 2 ? "好み：" + c.hint : "好み：？？？（親密度2で判明）")}{(g.aff >= 5 ? "・友人を紹介してくれる" : "")}";
                    float sh = Ui.TextH(sub, w - 20, 12) + 4; var r = new Rect(x, y, w, 34 + sh);
                    Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .4f), 1f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 20, 26), title, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 30, w - 20, sh), sub, 12, Ui.Muted);
                    y += r.height + 6;
                }
                y += 8;
                // 拡張
                Ui.Text(new Rect(x, y, w, 28), "店舗の拡張", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                int cost = R.seats * 12000;
                {   // 今 → 広げたあと の絵（rest2.js）
                    var bi = Img.Spr("rest_before"); var ai = Img.Spr("rest_after");
                    if (bi != null && ai != null)
                    {
                        float aw = (w - 40) / 1.64f, bw2 = aw * .64f, ah = aw * ai.height / ai.width, bh = bw2 * bi.height / bi.width, hh = Mathf.Max(ah, bh);
                        var b1 = new Rect(x, y + (hh - bh) / 2, bw2, bh); var a1 = new Rect(x + bw2 + 40, y + (hh - ah) / 2, aw, ah);
                        GUI.DrawTexture(b1, bi); GUI.DrawTexture(a1, ai); Ui.Text(new Rect(x + bw2, y, 40, hh), "→", 26, Ui.Gold, TextAnchor.MiddleCenter, false);
                        var l1 = new Rect(b1.center.x - 46, b1.yMax - 28, 92, 22); Ui.Box(l1, Ui.Hex("#2a1c12"), Ui.Gold, 1.2f); Ui.Text(l1, $"客席 {R.seats}席", 12, Ui.Ink, TextAnchor.MiddleCenter, false);
                        if (R.seats < 12) { var l2 = new Rect(a1.center.x - 46, a1.yMax - 28, 92, 22); Ui.Box(l2, Ui.Hex("#2a1c12"), Ui.Gold, 1.2f); Ui.Text(l2, $"客席 {R.seats + 2}席", 12, Ui.Ink, TextAnchor.MiddleCenter, false); }
                        y += hh + 8;
                    }
                }
                y += ItemRow(x, y, w, "客席を2席増やす", $"現在{R.seats}席です。大きなお店に移らなくても、ずっと遊べます。", br => Ui.Button(br, R.seats >= 12 ? "満席" : State.Yen(cost), 13, false, R.seats < 12) && Do(() =>
                {
                    if (S.money < cost) Toast("所持金が足りません"); else { S.money -= cost; R.seats += 2; State.Save(); Toast($"客席が{R.seats}席になった"); }
                }));
                return y + 20;
            });
        }

        void AddMenuSheet()
        {
            var S = State.S; if (S.recipes.Count == 0) { Toast("保存したレシピがありません（料理を完成させて「レシピとして保存」）"); return; }
            Sheet("メニューに登録", a =>
            {
                float y = 0;
                foreach (var r in S.recipes.ToList())
                {
                    var rr = r;
                    y += ItemRow(a.x, y, a.width, r.name, $"{r.score}点・原価{State.Yen(r.cost)}", br => Ui.Button(br, "選ぶ", 14) && Do(() =>
                    {
                        if (S.rest.menu.Any(m => m.rid == rr.uid)) { Toast("すでにメニューにあります"); return; }
                        PriceSheet(rr.name, Rest.DefaultPrice(rr.cost), rr.cost, p =>
                        {
                            S.rest.menu.Add(new RestMenu { rid = rr.uid, name = rr.name, price = p, cost = rr.cost, match = rr.match, sig = rr.Sig });
                            State.Save(); Toast($"「{rr.name}」を{State.Yen(p)}でメニューに登録");
                        });
                    }));
                }
                return y;
            });
        }

        void PriceSheet(string name, int def, double cost, Action<int> done)
        {
            priceText = def.ToString();
            Sheet($"{name}の価格", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 24), $"原価 {State.Yen(cost)}。高すぎると満足度が下がります。", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30;
                priceText = Field(new Rect(x, y, w, 44), priceText, def.ToString()); y += 52;
                float b4 = (w - 18) / 4;
                int[] steps = { -100, -50, 50, 100 };
                for (int i = 0; i < 4; i++)
                {
                    int st = steps[i];
                    if (Ui.Button(new Rect(x + i * (b4 + 6), y, b4, 40), (st > 0 ? "+" : "") + st, 14))
                    { int.TryParse(priceText, out var v); if (v <= 0) v = def; priceText = Math.Max(100, v + st).ToString(); }
                }
                y += 48;
                if (Ui.Button(new Rect(x, y, w, 46), "決定", 15, true))
                {
                    int p = int.TryParse(priceText, out var v) && v > 0 ? v : def; p = Math.Max(100, p);
                    CloseSheet(); done(p);
                }
                return y + 54;
            });
        }
    }
}
