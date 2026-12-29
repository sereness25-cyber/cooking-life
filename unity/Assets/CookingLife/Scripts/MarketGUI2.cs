// 市場を使いやすく（ブラウザ版 market2.js）
// 出品の画面（絵のカード・＋−・もうけ最大の値段・どの市場がよいか）、おまかせ出品、次にすることの案内、市場のしくみ、売り切れ
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static Texture2D MkGroupTex(Market.MkGroup g)
        {
            if (g.dish)
            {
                var r = Db.Recipes.FirstOrDefault(x => x.name == g.name) ?? Db.Recipes.FirstOrDefault(x => !string.IsNullOrEmpty(x.name) && g.name.StartsWith(x.name));
                if (r != null && Factory.RecSpr.TryGetValue(r.id, out var k)) { var t = Img.Spr(k); if (t != null) return t; }
            }
            return Db.Icon(g.l.id);
        }

        /// <summary>次にすること（いまの状態から1つだけ）</summary>
        float MkGuide(State S, float x, float y, float w)
        {
            var M = Market.MK(S); var mks = M.contracts.Keys.ToList(); var live = M.list.Where(l => l.qty > 0).ToList();
            int dishes = Market.Groups(S).Count(g => g.dish); int wk = Rest.Weekday(S);
            var openNow = mks.Where(k => { var R = Market.Mk(k); return R.days.Contains(wk) && S.min >= R.open && S.min < R.close; }).ToList();
            string n, t, s;
            if (mks.Count == 0) { n = "1"; t = "まず市場と契約しよう"; s = "下の市場の「出品契約」から。まずは客の多い「通常市場」がおすすめ。"; }
            else if (live.Count == 0) { n = "2"; t = dishes > 0 ? $"冷蔵庫の料理 {dishes}品を出品しよう" : "売るものを用意しよう"; s = dishes > 0 ? "「おまかせ出品」で、もうかる市場と値段にまとめて出せます。" : "キッチンで料理を作って「冷蔵庫で保存」すると出品できます。"; }
            else if (openNow.Count > 0) { n = "3"; t = string.Join("・", openNow.Select(k => Market.Mk(k).name)) + "が営業中"; s = "時間がたつと売れていきます。売れたらお知らせします。"; }
            else
            {
                var nx = mks.Select(k => Market.Mk(k)).Where(R => R.days.Contains(wk) && S.min < R.open).OrderBy(R => R.open).FirstOrDefault();
                n = "3"; t = nx != null ? $"{nx.name}が {HM(nx.open)} に開きます" : "今日の営業は終わりました"; s = nx != null ? "開いたら売れはじめます。" : "売れ残りは、次の日も売られます（設定による）。";
            }
            float sh = Ui.TextH(s, w - 60, 12) + 2; float h = Mathf.Max(56, 30 + sh);
            var r = new Rect(x, y, w, h); Ui.Fill(r, new Color(.95f, .71f, .32f, .12f)); Ui.Fill(new Rect(x, y, 4, h), Ui.Gold2);
            Ui.Fill(new Rect(x + 12, y + h / 2 - 14, 28, 28), Ui.Gold2); Ui.Text(new Rect(x + 12, y + h / 2 - 14, 28, 28), n, 15, new Color(.16f, .1f, .05f), TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(x + 50, y + 6, w - 60, 22), t, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 50, y + 28, w - 60, sh), s, 12, Ui.Muted);
            return y + h + 10;
        }

        void MkHelpSheet()
        {
            Sheet("市場のしくみ", r =>
            {
                float x = r.x, w = r.width, y = 0;
                y = FNote(x, y, w, "1. 市場と契約する\n市場の「出品契約」から。契約料と、30日ごとに月額がかかります。", 14, Ui.Ink) + 6;
                y = FNote(x, y, w, "2. 出品する\n冷蔵庫の料理・食材・自社製品をあずけます。「おまかせ出品」なら、料理をまとめて出せます。", 14, Ui.Ink) + 6;
                y = FNote(x, y, w, "3. 営業時間に売れていく\n市場ごとに営業時間とお客さんがちがいます（朝市は野菜、夜市は肉料理など）。売れると手数料を引いたお金が入ります。", 14, Ui.Ink) + 6;
                y = FNote(x, y, w, "4. 売れ残り・鮮度\n料理は3日ほどで鮮度が切れて捨てられます。売れ残りは「次の日も売る／冷蔵庫へもどす／捨てる」をえらべます。", 14, Ui.Ink) + 10;
                y = FNote(x, y, w, "・値段は「もうけ最大」ボタンがかんたん。品質が高いほど、高くても売れます。\n・市場に「行く」と、その日の売れ筋や競合の値段が見られます。\n・広告で客数と知名度、販促で売れやすさが上がります。", 12) + 8;
                if (Ui.Button(new Rect(x, y, w, 44), "とじる", 15)) CloseSheet();
                return y + 52;
            });
        }

        /// <summary>出品の画面（ブラウザ版 mkListSheet）</summary>
        void MkList2Sheet(string pre = null)
        {
            var S0 = State.S; var M0 = Market.MK(S0); var mks = M0.contracts.Keys.ToList();
            if (mks.Count == 0) { Toast("まず市場と契約してください（市場の「出品契約」）"); return; }
            if (Market.Groups(S0).Count == 0) { Toast("出品できるものがありません。料理を作って「冷蔵庫で保存」しよう"); return; }
            Market.EnsureBrand(S0);
            string gk = null, mk = mks[0], deliv = "carry", policy = "keep", brand = Market.Brands(S0)[0].id; int qty = 1; double price = 0; bool more = false;
            Action<Market.MkGroup> pick = g =>
            {
                var S = State.S; gk = g.k; qty = g.dish ? g.n : Math.Min(g.n, 5); string bm = null; Market.Best bb = null;
                foreach (var k in mks) { if (Market.SlotsLeft(S, k) <= 0) continue; var b = Market.BestPrice(S, g, k, qty); if (bm == null || (b != null && (bb == null || b.profit > bb.profit))) { bm = k; bb = b; } }
                mk = bm ?? mks[0]; price = bb != null ? bb.price : g.@ref;
            };
            if (pre != null) { var G0 = Market.Groups(S0).FirstOrDefault(g => g.k == pre); if (G0 != null) pick(G0); }
            Sheet("市場に出品する", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0; var gs = Market.Groups(S); if (gs.Count == 0) { CloseSheet(); return 0; }
                var G = gs.FirstOrDefault(g => g.k == gk);
                Ui.Text(new Rect(x, y, w, 24), "① 売るものをえらぶ", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                int cols = Mathf.Max(3, (int)(w / 110)); float cw = (w - (cols - 1) * 6) / cols, ch = 96;
                for (int i = 0; i < gs.Count; i++)
                {
                    var g = gs[i]; var cr = new Rect(x + (i % cols) * (cw + 6), y + (i / cols) * (ch + 6), cw, ch);
                    bool on = g.k == gk; Ui.Fill(cr, on ? new Color(.95f, .71f, .32f, .22f) : new Color(1, 1, 1, .05f)); if (on) { Ui.Fill(new Rect(cr.x, cr.y, cr.width, 2), Ui.Gold2); Ui.Fill(new Rect(cr.x, cr.yMax - 2, cr.width, 2), Ui.Gold2); }
                    var tex = MkGroupTex(g); if (tex != null) Ui.Fit(new Rect(cr.x + 8, cr.y + 4, cr.width - 16, 46), tex);
                    Ui.Text(new Rect(cr.x + 2, cr.y + 52, cr.width - 4, 20), g.name, 12, Ui.Ink, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(cr.x + 2, cr.y + 72, cr.width - 4, 18), $"{Market.AmountText(g, g.n)}・品質{g.q}", 10, Ui.Muted, TextAnchor.MiddleCenter, false);
                    if (GUI.Button(cr, GUIContent.none, GUIStyle.none)) pick(g);
                }
                y += ((gs.Count + cols - 1) / cols) * (ch + 6) + 6;
                if (G == null) { y = FNote(x, y, w, "上から売るものをタップしてください。", 13); return y + 10; }
                Ui.Text(new Rect(x, y, w, 24), "② どの市場で売る？", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                var rows = mks.Select(k => (k, left: Market.SlotsLeft(S, k), b: Market.BestPrice(S, G, k, qty))).ToList();
                var top = rows.Where(q => q.left > 0 && q.b != null).OrderByDescending(q => q.b.profit).Select(q => q.k).FirstOrDefault();
                float mw = (w - 6) / 2;
                for (int i = 0; i < rows.Count; i++)
                {
                    var q = rows[i]; var mr = new Rect(x + (i % 2) * (mw + 6), y + (i / 2) * 58, mw, 52); bool on = q.k == mk;
                    Ui.Fill(mr, on ? new Color(.95f, .71f, .32f, .22f) : new Color(1, 1, 1, q.left > 0 ? .05f : .02f));
                    Ui.Text(new Rect(mr.x + 8, mr.y + 4, mr.width - 12, 22), Market.Mk(q.k).name + (top == q.k ? "  <color=#7cc47c>おすすめ</color>" : ""), 13, q.left > 0 ? Ui.Ink : Ui.Muted, TextAnchor.MiddleLeft);
                    Ui.Text(new Rect(mr.x + 8, mr.y + 26, mr.width - 12, 20), q.left <= 0 ? "出品枠がいっぱい" : q.b != null ? $"1日 {q.b.lo}〜{q.b.hi}個・もうけ {YenD(q.b.profit)}" : "ほとんど売れない", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (q.left > 0 && GUI.Button(mr, GUIContent.none, GUIStyle.none)) { mk = q.k; if (q.b != null) price = q.b.price; }
                }
                y += ((rows.Count + 1) / 2) * 58 + 4;
                Ui.Text(new Rect(x, y, w, 24), "③ いくつ・いくらで？", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                float bx = x + 56;
                Ui.Text(new Rect(x, y, 52, 40), "数", 13, Ui.Muted, TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(bx, y, 44, 40), "−", 16)) qty = Math.Max(1, qty - 1);
                Ui.Text(new Rect(bx + 48, y, 100, 40), Market.AmountText(G, qty), 15, Ui.Ink, TextAnchor.MiddleCenter, false);
                if (Ui.Button(new Rect(bx + 152, y, 44, 40), "＋", 16)) qty = Math.Min(G.n, qty + 1);
                if (Ui.Button(new Rect(bx + 202, y, Mathf.Min(110, w - 258), 40), $"全部（{G.n}）", 13)) qty = G.n;
                y += 46;
                Ui.Text(new Rect(x, y, 52, 40), "値段", 13, Ui.Muted, TextAnchor.MiddleLeft, false);
                float pw = (w - 56 - 4 * 4 - 100) / 4;
                if (Ui.Button(new Rect(bx, y, pw, 40), "−50", 13)) price = Math.Max(10, price - 50);
                if (Ui.Button(new Rect(bx + pw + 4, y, pw, 40), "−10", 13)) price = Math.Max(10, price - 10);
                Ui.Text(new Rect(bx + 2 * (pw + 4), y, 100, 40), YenD(price), 16, Ui.Ink, TextAnchor.MiddleCenter, false);
                if (Ui.Button(new Rect(bx + 2 * (pw + 4) + 104, y, pw, 40), "＋10", 13)) price += 10;
                if (Ui.Button(new Rect(bx + 3 * (pw + 4) + 104, y, pw, 40), "＋50", 13)) price += 50;
                y += 46;
                var best = Market.BestPrice(S, G, mk, qty); float hb = (w - 56 - 6) / 2;
                if (best != null && Ui.Button(new Rect(bx, y, hb, 40), $"もうけ最大 {YenD(best.price)}", 13, best.price == price)) price = best.price;
                if (Ui.Button(new Rect(best != null ? bx + hb + 6 : bx, y, hb, 40), $"相場 {YenD(G.@ref)}", 13)) price = G.@ref;
                y += 48;
                var f = Market.Forecast(S, Market.Preview(S, G, mk, price, qty)); var rk = Market.Ranks[Market.MK(S).contracts[mk].rank];
                double per = Math.Round(price * (1 - rk.comm) - G.cost);
                string fc = f.hi <= 0
                    ? (best != null ? $"この値段だと、ほとんど売れません。{YenD(best.price)} くらいなら 1日 {best.lo}〜{best.hi}個 売れそうです。" : "品質が低いので、この市場ではほとんど売れません。もっと上手に作るか、ほかの市場を試してみよう。")
                    : $"1日に だいたい {f.lo}〜{f.hi}個 売れそう\n売れた分の売上 {YenD(f.rev)}・もうけ {YenD(f.profit)}";
                fc += $"\n1つ売れると {YenD(price * (1 - rk.comm))} が入る（手数料{Math.Round(rk.comm * 100)}%）・材料代 {YenD(G.cost)} → 1つの{(per >= 0 ? "もうけ" : "赤字")} {YenD(Math.Abs(per))}" + (G.dish ? "・料理は3日ほどで鮮度が切れます" : "");
                float fh = Ui.TextH(fc, w - 20, 13) + 14; var fr = new Rect(x, y, w, fh);
                Ui.Fill(fr, f.hi <= 0 ? new Color(1, .48f, .42f, .12f) : new Color(.49f, .77f, .49f, .12f)); Ui.Text(new Rect(x + 10, y + 7, w - 20, fh - 14), fc, 13, Ui.Ink); y += fh + 8;
                if (Ui.Button(new Rect(x, y, w, 36), (more ? "▲" : "▼") + " くわしい設定（持ちこみ・売れ残り・ブランド）", 12)) more = !more;
                y += 42;
                if (more)
                {
                    y = Chooser(x, y, w, "届け方", new List<(string, string)> { ("carry", $"持ちこむ（{Market.CarryMin}分・無料）"), ("ship", $"配送（{State.Yen(Market.Ship)}・時間はかかりません）") }, deliv, v => deliv = v);
                    y = Chooser(x, y, w, "売れ残り", new List<(string, string)> { ("keep", "次の日も売る"), ("return", "冷蔵庫へもどす"), ("discard", "捨てる") }, policy, v => policy = v);
                    if (Market.Brands(S).Count > 1) y = Chooser(x, y, w, "ブランド", Market.Brands(S).Select(b => (b.id, b.name)).ToList(), brand, v => brand = v);
                }
                else y = FNote(x, y, w, $"いまは「{(deliv == "carry" ? $"持ちこむ（{Market.CarryMin}分）" : "配送")}」「{(policy == "keep" ? "売れ残りは次の日も売る" : policy == "return" ? "売れ残りは冷蔵庫へ" : "売れ残りは捨てる")}」", 11) + 4;
                if (Ui.Button(new Rect(x, y, w, 48), $"{Market.Mk(mk).name}に {Market.AmountText(G, qty)} 出品する", 16, true))
                {
                    if (deliv == "ship" && S.money < Market.Ship) Toast("所持金が足りません");
                    else { var e = Market.ListGroup(S, G, mk, qty, price, brand, policy, deliv == "carry", false); if (e != null) Toast(e); else { CloseSheet(); mkTab = "list"; BDone($"{Market.Mk(mk).name}に{G.name}を{Market.AmountText(G, qty)}出品した"); } }
                }
                return y + 56;
            });
        }

        /// <summary>おまかせ出品（冷蔵庫の料理をまとめて）</summary>
        void MkAutoSheet()
        {
            var S0 = State.S; if (Market.MK(S0).contracts.Count == 0) { Toast("まず市場と契約してください（市場の「出品契約」）"); return; }
            var (plan, skip) = Market.AutoPlan(S0);
            if (plan.Count == 0) { Toast(skip.Count > 0 ? $"売れそうな料理がありません（{string.Join("・", skip.Take(3))}）" : "冷蔵庫に料理がありません。料理を作って「冷蔵庫で保存」しよう"); return; }
            var mkset = plan.Select(p => p.mk).Distinct().ToList(); int mins = mkset.Count * Market.CarryMin;
            Sheet("おまかせ出品", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                y = FNote(x, y, w, "冷蔵庫の料理を、いちばんもうかる市場と値段で出品します。", 14, Ui.Ink) + 6;
                foreach (var p in plan)
                {
                    var tex = MkGroupTex(p.g); if (tex != null) Ui.Fit(new Rect(x, y + 2, 60, 44), tex);
                    Ui.Text(new Rect(x + 66, y, w - 66, 24), $"{p.g.name} ×{p.qty}", 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 66, y + 24, w - 66, 22), $"{Market.Mk(p.mk).name}・{YenD(p.price)}・1日 {p.lo}〜{p.hi}個・もうけ {YenD(p.profit)}", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    y += 52; Ui.Fill(new Rect(x, y - 2, w, 1), new Color(1, 1, 1, .06f));
                }
                if (skip.Count > 0) y = FNote(x, y + 4, w, "売れそうにないので出さない：" + string.Join("・", skip), 12);
                y = FNote(x, y + 4, w, $"{string.Join("・", mkset.Select(k => Market.Mk(k).name))}へ持ちこみます（{mins}分）。売れ残りは次の日も売ります。", 12) + 8;
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 46), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 46), $"{plan.Count}品を出品する", 15, true))
                {
                    int n = 0; foreach (var p in plan) { var g = Market.Groups(S).FirstOrDefault(z => z.k == p.g.k); if (g != null && Market.ListGroup(S, g, p.mk, p.qty, p.price, null, "keep", true, true) == null) n++; }
                    S.min += mins; CloseSheet(); mkTab = "list"; BDone($"{n}品をおまかせで出品した");
                }
                return y + 54;
            });
        }
    }
}
