// 市場と本社・経営の画面（ブラウザ版 bizui.js の renderMarket・renderHQ）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string mkTab = "list", mkInfo = "asa", hqTab = "co";
        static string YenD(double v) => State.Yen((int)Math.Round(v, MidpointRounding.AwayFromZero));
        void BDone(string m = null) { State.Save(); if (!string.IsNullOrEmpty(m)) Toast(m); }
        float Pair(float x, float y, float w, string k, string v, Color? c = null)
        {
            float h = Mathf.Max(24, Ui.TextH(v, w * .6f, 13) + 4);
            Ui.Text(new Rect(x, y, w * .38f, h), k, 12, Ui.Muted, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + w * .38f, y, w * .62f, h), v, 13, c ?? Ui.Ink, TextAnchor.MiddleLeft);
            Ui.Fill(new Rect(x, y + h, w, 1), new Color(1, 1, 1, .06f)); return y + h + 1;
        }
        static List<(string, string)> MkOpts(bool all) { var l = new List<(string, string)>(); if (all) l.Add(("", "全市場")); l.AddRange(Market.Markets.Select(m => (m.k, m.name))); return l; }

        // ================= 市場 =================
        void MarketGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var M = Market.MK(S);
            float top = TopBar("市場");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                Ui.Text(new Rect(x, y, w, 20), "市場にあずけて売ってもらいます。お客さんが買うと売上になります", 12, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;
                { float bw = (w - 12) / 3;
                  if (Ui.Button(new Rect(x, y, bw, 42), "市場のしくみ ？", 13)) MkHelpSheet();
                  if (Ui.Button(new Rect(x + bw + 6, y, bw, 42), "おまかせ出品", 14)) MkAutoSheet();
                  if (Ui.Button(new Rect(x + 2 * (bw + 6), y, bw, 42), "＋ 出品する", 14, true)) MkListSheet(); }
                y += 50;
                y = MkGuide(S, x, y, w);
                foreach (var R in Market.Markets)
                {
                    M.contracts.TryGetValue(R.k, out var c); var rk = c != null ? Market.Ranks[c.rank] : null; int wk = Rest.Weekday(S); bool open = R.days.Contains(wk) && S.min >= R.open && S.min < R.close; var k = R.k;
                    string title = $"{R.name}  <size=11><color={(open ? "#7cc47c" : "#b9a88f")}>{(R.days.Length < 7 ? "土日のみ " : "")}{HM(R.open)}〜{HM(R.close)}{(open ? " 営業中" : "")}</color>  " + (c != null ? $"<color=#ffe2a6>{rk.name}・出品枠{M.list.Count(l => l.mk == k && l.qty > 0)}/{rk.slots}</color>" : "<color=#e45a3d>未契約</color>") + "</size>";
                    var btns = new List<(string, bool, bool, Action)>();
                    btns.Add(Market.Visited(S, k) ? B("今日はもう行った", () => { mkTab = "info"; mkInfo = k; }, true) : B("行く（30分）", () => { Market.Visit(S, k); S.min += 30; mkTab = "info"; mkInfo = k; BDone($"{R.name}を見に来た。最新の売れ筋が分かります"); }));
                    if (c != null) { if (c.rank < 3) btns.Add(B($"ランクアップ {State.Yen(Market.Ranks[c.rank + 1].fee)}", () => { var e = Market.RankUp(S, k); if (e != null) Toast(e); else BDone($"{Market.Ranks[c.rank].name}ランクになった（出品枠{Market.Ranks[c.rank].slots}）"); })); }
                    else btns.Add(B($"出品契約 {State.Yen(Market.Ranks[1].fee)}", () => { var e = Market.Contract(S, k); if (e != null) Toast(e); else BDone($"{R.name}と出品契約を結んだ"); }, true, true));
                    y = FRow(x, y, w, title, R.desc + (c != null ? $"・手数料{Math.Round(rk.comm * 100)}%・月額{State.Yen(rk.monthly)}" : ""), btns.ToArray());
                }
                var tabs = new[] { ("list", "出品中"), ("info", "市場情報"), ("sales", "販売実績"), ("rev", "口コミ"), ("ads", "広告"), ("promo", "販促"), ("brand", "ブランド") };
                float tw = (w - 3 * 6) / 4;
                for (int i = 0; i < tabs.Length; i++) { var t = tabs[i]; if (Tab(new Rect(x + (i % 4) * (tw + 6), y + (i / 4) * 40, tw, 34), t.Item2, mkTab == t.Item1, 13)) mkTab = t.Item1; }
                y += 86;
                switch (mkTab)
                {
                    case "list": y = MkList(S, x, y, w); break;
                    case "info": y = MkInfoT(S, x, y, w); break;
                    case "sales": y = MkSales(S, x, y, w); break;
                    case "rev": y = MkRevT(S, x, y, w); break;
                    case "ads": y = MkAds(S, x, y, w); break;
                    case "promo": y = MkPromoT(S, x, y, w); break;
                    default: y = MkBrand(S, x, y, w); break;
                }
                return y + 20;
            });
        }
        float MkList(State S, float x, float y, float w)
        {
            var M = Market.MK(S); var L0 = M.list.Where(l => l.qty > 0).ToList();
            var outs = M.list.Where(l => l.qty <= 0 && l.outDay == S.day && !l.pulled).ToList();
            foreach (var L in outs)
            {
                var gs = Market.Groups(S); var g = gs.FirstOrDefault(z => z.k == (L.src != null && L.src.lot != null ? "d:" + L.name : "i:" + (L.src != null ? L.src.id : "")));
                y = g != null ? FRow(x, y, w, L.name + "  <color=#7cc47c>売り切れ！</color>", $"{Market.Mk(L.mk).name}・{L.sold}個売れた", B("もう一度出品", () => MkList2Sheet(g.k), true, true))
                              : FRow(x, y, w, L.name + "  <color=#7cc47c>売り切れ！</color>", $"{Market.Mk(L.mk).name}・{L.sold}個売れた（在庫なし）");
            }
            if (L0.Count == 0 && outs.Count > 0) return y;
            if (L0.Count == 0) return FNote(x, y, w, "出品している商品はありません。「出品する」から、作った料理・自社製品・収穫物を市場に預けよう。お客さんが買うと売上になります。", 13, Ui.Ink);
            foreach (var L in L0)
            {
                var f = Market.Forecast(S, L); double pr = Market.EffPrice(S, L); var LL = L; var rv = Market.RevOf(S, L.key);
                string sub = $"{Market.Mk(L.mk).name}・{L.genre}・品質{L.q}・鮮度{Math.Round(L.fresh)}\n残り {L.qty}・販売済 {L.sold}\n価格 {YenD(L.price)}{(pr != L.price ? $" → 販促 {YenD(pr)}" : "")}（相場{YenD(L.@ref)}・原価{YenD(L.cost)}）\n今日の予測 {f.lo}〜{f.hi}個（予想売上{YenD(f.rev)}・利益{YenD(f.profit)}・売れ残り{f.left}）<size=11><color=#b9a88f> 精度{f.acc}%</color></size>\n売れ残り：{(L.policy == "keep" ? "継続出品" : L.policy == "return" ? "返品" : "廃棄")}" + (rv.n > 0 ? $"・口コミ ★{Math.Round(rv.sum / rv.n, 1)}（{rv.n}件）" : "");
                y = FRow(x, y, w, L.name, sub,
                    B("価格", () => MkPriceSheet(LL)),
                    B("売れ残り設定", () => { LL.policy = LL.policy == "keep" ? "return" : LL.policy == "return" ? "discard" : "keep"; BDone("売れ残りの扱いを変更"); }),
                    B("引き上げる", () => { Market.ReturnLot(S, LL); BDone("引き上げて冷蔵庫に戻した"); }));
            }
            return y;
        }
        void MkPriceSheet(MkListing L)
        {
            double v = L.price;
            Sheet("価格設定：" + L.name, r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0; var rk = Market.Ranks[Market.MK(S).contracts.TryGetValue(L.mk, out var c) ? c.rank : 1]; var comp = Market.GenComp(S, L.mk).Where(q => q.genre == L.genre).ToList();
                y = Pair(x, y, w, "原価", YenD(L.cost)); y = Pair(x, y, w, "推奨価格", YenD(L.@ref)); y = Pair(x, y, w, "競合価格", comp.Count > 0 ? $"{YenD(comp.Min(q => q.price))}〜{YenD(comp.Max(q => q.price))}" : "—"); y = Pair(x, y, w, "販売手数料", $"{Math.Round(rk.comm * 100)}%");
                y = Stepper(x, y + 6, w, "価格", YenD(v), d => v = Math.Max(10, v + (Math.Abs(d) >= 100 ? Math.Sign(d) * 100 : Math.Sign(d) * 10)));
                var T = Ser.Clone(L); T.price = v; var f = Market.Forecast(S, T); double margin = v * (1 - rk.comm) - L.cost;
                y = FNote(x, y, w, $"利益 {YenD(margin)}/個（利益率{(v != 0 ? Math.Round(margin / v * 100) : 0)}%）\n予想販売 {f.lo}〜{f.hi}個/日・予想利益 {YenD(f.profit)}\n10%値引きなら利益 {YenD(v * .9 * (1 - rk.comm) - L.cost)}/個", 13, Ui.Ink) + 6;
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "決定", 15, true)) { L.price = Math.Max(10, v); CloseSheet(); BDone("価格を変更した"); }
                return y + 52;
            });
        }
        void MkListSheet() { MkList2Sheet(); }
        void MkListSheetOld()
        {
            var S0 = State.S; var M0 = Market.MK(S0); var mks = M0.contracts.Keys.ToList();
            if (mks.Count == 0) { Toast("まず市場と出品契約を結んでください"); return; }
            var lots0 = S0.inv.Where(Market.Listable).ToList();
            if (lots0.Count == 0) { Toast("出品できるものがありません（作った料理を「冷蔵庫で保存」するか、工場の製品・とれた作物を用意しましょう）"); return; }
            Market.EnsureBrand(S0);
            string mk = mks[0], brand = Market.Brands(S0)[0].id, policy = "keep", deliv = "carry"; int uid = lots0[0].uid, qty = 1; double price = -1;
            Sheet("市場に出品する", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0; float hw = (w - 6) / 2;
                var lots = S.inv.Where(Market.Listable).ToList(); if (lots.Count == 0) { CloseSheet(); return 0; }
                var l = lots.FirstOrDefault(z => z.uid == uid) ?? lots[0]; uid = l.uid;
                Chooser(x, y, hw, "市場", mks.Select(k => (k, Market.Mk(k).name)).ToList(), mk, v => mk = v);
                y = Chooser(x + hw + 6, y, hw, "商品", lots.Select(z => (z.uid.ToString(), z.dish != null ? $"{z.dishName}（料理）" : $"{Db.I(z.id).name}（{Market.LotUnit(z).n}{Market.LotUnit(z).label}）")).ToList(), uid.ToString(), v => { uid = int.Parse(v); price = -1; qty = 1; });
                var d0 = Market.Draft(S, l, mk, qty, 0, brand); if (price < 0) price = d0.@ref;
                Stepper(x, y, hw, "数量", qty.ToString(), d => qty = Math.Max(1, qty + Math.Sign(d) * (Math.Abs(d) >= 100 ? 5 : 1)));
                y = Stepper(x + hw + 6, y, hw, "価格", YenD(price), d => price = Math.Max(10, price + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100 : 10)));
                Chooser(x, y, hw, "ブランド", Market.Brands(S).Select(b => (b.id, b.name)).ToList(), brand, v => brand = v);
                y = Chooser(x + hw + 6, y, hw, "売れ残り", new List<(string, string)> { ("keep", "継続出品"), ("return", "返品（冷蔵庫へ）"), ("discard", "廃棄") }, policy, v => policy = v);
                y = Chooser(x, y, w, "納品方法", new List<(string, string)> { ("carry", $"直接持ち込み（{Market.CarryMin}分・最新情報も見られる）"), ("ship", $"配送サービス（{State.Yen(Market.Ship)}）") }, deliv, v => deliv = v);
                var L = Market.Draft(S, l, mk, qty, price, brand); var f = Market.Forecast(S, L); var rk = Market.Ranks[Market.MK(S).contracts[mk].rank];
                y = FNote(x, y, w, $"{L.genre}・品質{L.q}・原価{YenD(L.cost)}/個・推奨{YenD(L.@ref)}・在庫{L.qty}\n予想販売 {f.lo}〜{f.hi}個/日・予想売上{YenD(f.rev)}・予想利益{YenD(f.profit)}・売れ残り{f.left}\n手数料{Math.Round(rk.comm * 100)}%・枠{Market.MK(S).list.Count(z => z.mk == mk && z.qty > 0)}/{rk.slots}", 13, Ui.Ink);
                y = FNote(x, y, w, "品物はいつでもあずけられます。売れるのは、市場が開いている時間だけです。", 11) + 6;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "出品", 15, true))
                {
                    int before = Market.MK(S).list.Count; var e = Market.List(S, l, mk, qty, price, brand, policy, deliv == "carry");
                    if (e != null) Toast(e); else { CloseSheet(); mkTab = "list"; BDone($"{Market.Mk(mk).name}に{Market.MK(S).list.Last().qty}個出品した"); }
                }
                return y + 52;
            });
        }
        float MkInfoT(State S, float x, float y, float w)
        {
            var M = Market.MK(S); string mk = mkInfo; var R = Market.Mk(mk); bool live = Market.Visited(S, mk);
            float tw = (w - 18) / 4; int i = 0;
            foreach (var m in Market.Markets) { if (Tab(new Rect(x + i * (tw + 6), y, tw, 34), m.name + (Market.Visited(S, m.k) ? "*" : ""), mk == m.k, 12)) mkInfo = m.k; i++; }
            y += 42;
            if (live)
            {
                var comp = Market.GenComp(S, mk);
                y = FNote(x, y, w, $"{S.day}日目に訪問した最新情報（無料）", 12);
                y = FHead(x, y, w, "客層");
                foreach (var a in Market.Ages) { Ui.Text(new Rect(x, y, 70, 22), a, 12, Ui.Muted, TextAnchor.MiddleLeft, false); FBar(new Rect(x + 72, y + 8, w * .5f, 7), R.mix[a], .5, Ui.Gold2); Ui.Text(new Rect(x + 80 + w * .5f, y, 60, 22), $"{Math.Round(R.mix[a] * 100)}%", 12, Ui.Ink, TextAnchor.MiddleLeft, false); y += 24; }
                y = FHead(x, y + 4, w, "ジャンル別の需要");
                foreach (var g in Market.Genres) { double v = R.likes[g]; Ui.Text(new Rect(x, y, 90, 22), g, 12, Ui.Muted, TextAnchor.MiddleLeft, false); FBar(new Rect(x + 92, y + 8, w * .45f, 7), v, 1.6, v > 1.15 ? Ui.Ok : Ui.Gold2); Ui.Text(new Rect(x + 100 + w * .45f, y, 60, 22), v > 1.2 ? "人気" : v < .8 ? "弱い" : "普通", 12, Ui.Ink, TextAnchor.MiddleLeft, false); y += 24; }
                y = FHead(x, y + 4, w, "競合商品と相場");
                var hd = new[] { "商品", "出品者", "ジャンル", "価格", "品質" }; var cwf = new[] { .26f, .24f, .2f, .17f, .13f }; float cx = x;
                for (int k = 0; k < hd.Length; k++) { Ui.Text(new Rect(cx, y, w * cwf[k], 20), hd[k], 11, Ui.Gold2, TextAnchor.MiddleLeft, false); cx += w * cwf[k]; }
                y += 22;
                foreach (var c in comp) { cx = x; var vals = new[] { c.name, c.seller, c.genre, YenD(c.price), c.q.ToString() }; for (int k = 0; k < vals.Length; k++) { Ui.Text(new Rect(cx, y, w * cwf[k], 22), vals[k], FitFont(vals[k], w * cwf[k], 12), Ui.Ink, TextAnchor.MiddleLeft, false); cx += w * cwf[k]; } y += 22; }
                double tr = 0; for (int m = R.open; m < R.close; m += 60) tr += Market.TrafficOf(S, mk, m);
                y = FHead(x, y + 4, w, "本日の客数予測"); y = FNote(x, y, w, $"約{Math.Round(tr)}人（{S.Weather}・{Week[Rest.Weekday(S)]}曜日・{S.Season}）", 13, Ui.Ink);
            }
            else y = FNote(x, y, w, $"今日は{R.name}に行っていないため、最新の売れ筋・競合・相場は見られません（配送のみの出品）。「行く」で確認できます。", 13, Ui.Ink);
            y = FHead(x, y + 6, w, "過去の販売データ（自分の商品）");
            var past = new Dictionary<string, int>();
            foreach (var kv in M.stats.OrderByDescending(k => int.Parse(k.Key)).Take(14)) foreach (var st in kv.Value) if (st.Value.mk == mk) { var L = M.list.FirstOrDefault(l => l.key == st.Key); string g = L != null ? L.genre : "?"; past[g] = (past.TryGetValue(g, out var n) ? n : 0) + st.Value.n; }
            if (past.Count == 0) y = FNote(x, y, w, "まだありません", 12);
            foreach (var kv in past) y = Pair(x, y, w, kv.Key, $"{kv.Value}個");
            return y;
        }
        float MkSales(State S, float x, float y, float w)
        {
            var M = Market.MK(S); var days = M.stats.OrderByDescending(k => int.Parse(k.Key)).Take(14).ToList();
            if (days.Count == 0) return FNote(x, y, w, "まだ売れていません", 13);
            foreach (var kv in days)
            {
                var v = kv.Value.Values.ToList(); double rev = v.Sum(s => s.rev), fee = v.Sum(s => s.fee), cost = v.Sum(s => s.cost);
                y = FRow(x, y, w, $"{kv.Key}日目  <size=12>売上{YenD(rev)}・手数料{YenD(fee)}・原価{YenD(cost)}・<color={(rev - fee - cost >= 0 ? "#7cc47c" : "#ff7a6a")}>粗利{YenD(rev - fee - cost)}</color></size>", string.Join("・", v.Select(s => $"{s.name}（{Market.Mk(s.mk).name}）{s.n}個")));
            }
            y = FHead(x, y, w, "記録");
            foreach (var h in M.hist.Take(10)) y = FNote(x, y, w, $"{h.day}日目 {h.t}", 12);
            return y;
        }
        float MkRevT(State S, float x, float y, float w)
        {
            var M = Market.MK(S); var keys = M.rev.Where(kv => kv.Value.n > 0).ToList();
            if (keys.Count == 0) return FNote(x, y, w, "口コミはまだありません。買ったお客さんの何人かが感想を書いてくれます。", 13);
            foreach (var kv in keys)
            {
                var r = kv.Value; var L = M.list.FirstOrDefault(l => l.key == kv.Key); string nm = L != null ? L.name : (kv.Key.Contains(":") ? kv.Key.Substring(kv.Key.IndexOf(':') + 1) : kv.Key);
                string tag = r.buzz > 2 ? "  <color=#7cc47c>話題になっている</color>" : r.buzz < -1 ? "  <color=#e45a3d>悪い評判が広がり中</color>" : "";
                y = FRow(x, y, w, $"{nm}  ★{Math.Round(r.sum / r.n, 1)}（{r.n}件）{tag}", string.Join("\n", r.recent.Take(4).Select(q => $"{new string('★', q.star)}{new string('☆', 5 - q.star)} {q.age}・{Market.Mk(q.mk).name}「{q.text}」")));
            }
            return y;
        }
        string adMedia = "sns", adRegion = "", adAge = "", adPref = ""; int adDays = 7;
        string prType = "sale", prMk = ""; int prV = 15, prDays = 3;
        float MkAds(State S, float x, float y, float w)
        {
            var M = Market.MK(S); var Bs = Market.EnsureBrand(S); var brand = Bs[0].id; float hw = (w - 6) / 2;
            y = FHead(x, y, w, "広告を出す");
            Chooser(x, y, hw, "媒体", Market.Media.Select(m => (m.k, $"{m.name}（{State.Yen(m.cost)}/日）")).ToList(), adMedia, v => adMedia = v);
            y = Stepper(x + hw + 6, y, hw, "期間（日）", adDays.ToString(), d => adDays = Mathf.Clamp(adDays + Math.Sign(d) * (Math.Abs(d) >= 100 ? 7 : 1), 1, 60));
            Chooser(x, y, hw, "地域", MkOpts(true), adRegion, v => adRegion = v);
            y = Chooser(x + hw + 6, y, hw, "年齢層", new List<(string, string)> { ("", "指定なし") }.Concat(Market.Ages.Select(a => (a, a))).ToList(), adAge, v => adAge = v);
            y = Chooser(x, y, w, "好み", new List<(string, string)> { ("", "指定なし") }.Concat(Market.Genres.Select(g => (g, g + "好き"))).ToList(), adPref, v => adPref = v);
            var md = Market.Media.First(m => m.k == adMedia);
            y = FNote(x, y, w, $"費用 {State.Yen(md.cost * adDays)}・知名度 +{Math.Round(md.power * 8 * Math.Sqrt(adDays), 1)}・客数 +{Math.Round(md.power * 100)}%（期間中）" + (md.age != null ? $"・{md.age}によく届く" : ""), 13, Ui.Ink) + 4;
            if (Ui.Button(new Rect(x, y, w, 42), "出稿する", 15, true)) { var e = Market.Ad(S, adMedia, Bs[0].id, adDays, adRegion == "" ? null : adRegion, adAge == "" ? null : adAge, adPref == "" ? null : adPref); if (e != null) Toast(e); else BDone($"{md.name}に広告を出した"); }
            y += 50; y = FHead(x, y, w, "出稿中・実績");
            if (M.ads.Count == 0) y = FNote(x, y, w, "出稿中の広告はありません", 13);
            foreach (var a in M.ads) { double s = Market.AdSales(S, a.from, a.until, a.brand); y = FRow(x, y, w, $"{Market.Media.First(m => m.k == a.media).name}・{Market.Brands(S).FirstOrDefault(b => b.id == a.brand)?.name}", $"{a.from}〜{a.until}日目・{(a.mk != null ? Market.Mk(a.mk).name : "全市場")}・{a.age ?? "全年齢"}・費用{YenD(a.cost)}・期間中の売上 {YenD(s)}（費用対効果 {(a.cost != 0 ? Math.Round(s / a.cost, 1) : 0)}倍）"); }
            return y;
        }
        float MkPromoT(State S, float x, float y, float w)
        {
            var M = Market.MK(S); var Bs = Market.EnsureBrand(S); float hw = (w - 6) / 2;
            y = FHead(x, y, w, "販促を実施");
            Chooser(x, y, hw, "施策", Market.Promo.Select(p => (p.k, p.name)).ToList(), prType, v => prType = v);
            y = Chooser(x + hw + 6, y, hw, "市場", MkOpts(true), prMk, v => prMk = v);
            Stepper(x, y, hw, "割引率など", prV.ToString(), d => prV = Mathf.Clamp(prV + Math.Sign(d) * (Math.Abs(d) >= 100 ? 10 : 1), 0, 70));
            y = Stepper(x + hw + 6, y, hw, "期間（日）", prDays.ToString(), d => prDays = Mathf.Clamp(prDays + Math.Sign(d) * (Math.Abs(d) >= 100 ? 5 : 1), 1, 30));
            y = FNote(x, y, w, Market.Promo.First(p => p.k == prType).note + (prType == "sample" ? $"・費用 {State.Yen(300 * prDays)}" : ""), 12) + 4;
            if (Ui.Button(new Rect(x, y, w, 42), "実施する", 15, true)) { var e = Market.StartPromo(S, prType, Bs[0].id, prMk == "" ? null : prMk, prV, prDays); if (e != null) Toast(e); else BDone($"{Market.PromoName(prType)}を始めた"); }
            y += 50; y = FHead(x, y, w, "実施中・結果");
            if (M.promos.Count == 0) y = FNote(x, y, w, "実施中の販促はありません", 13);
            foreach (var p in M.promos) y = FRow(x, y, w, $"{Market.PromoName(p.type)}{(p.type == "sale" || p.type == "clear" ? $" {p.v}%" : "")}・{Market.Brands(S).FirstOrDefault(b => b.id == p.brand)?.name ?? "全商品"}", $"{p.from}〜{p.until}日目・{(p.mk != null ? Market.Mk(p.mk).name : "全市場")}・期間中の売上{YenD(Market.AdSales(S, p.from, p.until, p.brand))}（実施前{(p.@base.HasValue ? YenD(p.@base.Value) : "—")}/日）");
            return y;
        }
        float MkBrand(State S, float x, float y, float w)
        {
            var Bs = Market.EnsureBrand(S);
            if (Ui.Button(new Rect(x, y, w, 40), "＋ ブランドを作る", 14, true)) FBrandEdit(null, CloseSheet);
            y += 48;
            foreach (var b in Bs)
            {
                var lr = new Rect(x, y, 40, 40); Ui.Fill(lr, FCol(b.color)); Ui.Text(lr, b.logo ?? "★", 16, Color.white, TextAnchor.MiddleCenter, false, false);
                Ui.Text(new Rect(x + 48, y, w - 48, 22), b.name, 16, Ui.Ink, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + 48, y + 20, w - 48, 20), $"{b.concept}・{b.target}", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 46;
                y = Pair(x, y, w, "知名度", $"{Math.Round(b.aware)}"); y = Pair(x, y, w, "信頼度", $"{Math.Round(b.trust)}"); y = Pair(x, y, w, "ブランド価値", YenD(Market.BrandValue(b)));
                y = Pair(x, y, w, "地域別知名度", b.region != null && b.region.Count > 0 ? string.Join("・", b.region.Select(kv => $"{(Market.Markets.Any(m => m.k == kv.Key) ? Market.Mk(kv.Key).name : kv.Key)} {Math.Round(kv.Value)}")) : "—");
                y = Pair(x, y, w, "ジャンル別評価", b.genre != null && b.genre.Count > 0 ? string.Join("・", b.genre.Select(kv => $"{kv.Key} {(kv.Value > 0 ? "+" : "")}{Math.Round(kv.Value)}")) : "—");
                y += 10;
            }
            return y;
        }

        // ================= 本社・経営 =================
        void HqGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var B = Corp.BZ(S); var C = S.corp; bool corp = Corp.IsCorp(S);
            float top = TopBar("本社・経営");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                Ui.Text(new Rect(x, y, w, 20), corp ? $"{C.form}・本社 {C.hq}・代表 {C.rep}" : "個人事業", 12, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 20;
                Ui.Text(new Rect(x, y, w, 32), corp ? $"{C.logo} {C.name}" : "本社・経営", FitFont(corp ? C.logo + " " + C.name : "本社・経営", w, 24), Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                Ui.Text(new Rect(x, y, w, 22), $"{(corp ? "会社の資金" : "所持金")} <b>{State.Yen(S.money)}</b>" + (corp ? $"　個人資産 <b>{YenD(S.personal.money)}</b>" : "") + $"　信用度 <b>{Math.Round(B.credit.Value)}</b>", 13, Ui.Ink, TextAnchor.MiddleLeft, false); y += 28;
                var tabs = new[] { ("co", "会社情報"), ("fin", "財務・会計"), ("bank", "銀行・融資"), ("hr", "人事・給与"), ("div", "事業部門"), ("store", "店舗・施設"), ("sub", "子会社・株式") };
                float tw = (w - 3 * 6) / 4;
                for (int i = 0; i < tabs.Length; i++) { var t = tabs[i]; if (Tab(new Rect(x + (i % 4) * (tw + 6), y + (i / 4) * 40, tw, 34), t.Item2, hqTab == t.Item1, 13)) hqTab = t.Item1; }
                y += 86;
                switch (hqTab)
                {
                    case "co": y = HqCo(S, x, y, w); break;
                    case "fin": y = HqFin(S, x, y, w); break;
                    case "bank": y = HqBank(S, x, y, w); break;
                    case "hr": y = HqHr(S, x, y, w); break;
                    case "div": y = HqDiv(S, x, y, w); break;
                    case "store": y = HqStore(S, x, y, w); break;
                    default: y = HqSub(S, x, y, w); break;
                }
                return y + 20;
            });
        }
        string coName = "株式会社クッキングライフ", coLogo = "CL", coForm = "株式会社", coHq = "自宅", coRep = "あなた", coOff = ""; double coCap = -1, coSal = 200000, trAmt = 100000;
        float HqCo(State S, float x, float y, float w)
        {
            float hw = (w - 6) / 2;
            if (!Corp.IsCorp(S))
            {
                var f = Corp.FoundCheck(S);
                y = FHead(x, y, w, "会社を作る（作らなくても遊べます）");
                y = FNote(x, y, w, "会社を作らなくても遊べます。会社にすると、自分のお金と会社のお金が分かれ、会社向けの借り入れや、会社どうしの取引、事業部の経営ができるようになります。会社にしたあとも、自分で料理できます。") + 4;
                foreach (var (n, v, need) in f.c) y = Pair(x, y, w, n, $"{YenD(v)} / {YenD(need)}{(v >= need ? "  <color=#7cc47c>達成</color>" : "")}");
                y = Pair(x, y, w, "設立費用", $"{YenD(Corp.FoundFee)}") + 6;
                if (coCap < 0) coCap = Math.Max(Corp.MinCap, Math.Round(S.money * .5 / 10000, MidpointRounding.AwayFromZero) * 10000);
                foreach (var (lab, get, set) in new (string, Func<string>, Action<string>)[] { ("会社名", () => coName, v => coName = v), ("ロゴ（文字）", () => coLogo, v => coLogo = v.Length > 4 ? v.Substring(0, 4) : v), ("本社所在地", () => coHq, v => coHq = v), ("代表者", () => coRep, v => coRep = v), ("役員（「、」で区切って入力）", () => coOff, v => coOff = v) })
                { Ui.Text(new Rect(x, y, 120, 36), lab, 12, Ui.Muted, TextAnchor.MiddleLeft, false); set(Field(new Rect(x + 120, y, w - 120, 36), get(), lab)); y += 42; }
                y = Chooser(x, y, w, "会社形態", new List<(string, string)> { ("株式会社", "株式会社"), ("合同会社", "合同会社") }, coForm, v => coForm = v);
                Stepper(x, y, hw, "資本金", YenD(coCap), d => coCap = Math.Max(Corp.MinCap, coCap + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000)));
                y = Stepper(x + hw + 6, y, hw, "役員報酬（月）", YenD(coSal), d => coSal = Math.Max(0, coSal + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000)));
                if (Ui.Button(new Rect(x, y, w, 44), "会社を設立する", 15, true, f.ok))
                {
                    var e = Corp.FoundCompany(S, coName, coLogo, coForm, coHq, coRep, coOff.Split(new[] { '、', ',' }, StringSplitOptions.RemoveEmptyEntries).ToList(), coCap, coSal);
                    if (e != null) Toast(e); else BDone($"{S.corp.name}を設立した！");
                }
                return y + 50;
            }
            var C = S.corp;
            y = Pair(x, y, w, "会社名", $"{C.logo} {C.name}（{C.form}）"); y = Pair(x, y, w, "設立", $"{C.founded}日目"); y = Pair(x, y, w, "本社", C.hq); y = Pair(x, y, w, "代表者", C.rep);
            y = Pair(x, y, w, "役員", C.officers.Count > 0 ? string.Join("・", C.officers) : "なし"); y = Pair(x, y, w, "資本金", YenD(C.cap)); y = Pair(x, y, w, "利益剰余金", YenD(C.retained));
            y = Pair(x, y, w, "役員報酬", YenD(C.salary) + "/月"); y = Pair(x, y, w, "会社への貸付", YenD(C.ownerLoan)); y = Pair(x, y, w, "会社からの借入", YenD(C.loanToOwner));
            y = FHead(x, y + 8, w, "個人 ↔ 会社のお金");
            y = FNote(x, y, w, "会社のお金を、自分のお金として自由には使えません。下のボタンで移します。", 11);
            y = Stepper(x, y, w, "金額", YenD(trAmt), d => trAmt = Math.Max(10000, trAmt + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000)));
            var trs = new[] { ("invest", "出資（個人→会社）"), ("lendToCorp", "会社に貸す"), ("repayOwner", "貸付を返してもらう"), ("lendToOwner", "会社から借りる"), ("dividend", "配当を受け取る"), ("sellAsset", "個人設備を会社に売る") };
            for (int i = 0; i < trs.Length; i++) { var t = trs[i]; if (Ui.Button(new Rect(x + (i % 2) * (hw + 6), y + (i / 2) * 44, hw, 38), t.Item2, FitFont(t.Item2, hw, 13))) { var e = Corp.Transfer(S, t.Item1, trAmt); if (e != null) Toast(e); else BDone("取引を記録した"); } }
            y += 3 * 44 + 6;
            y = Stepper(x, y, w, "役員報酬（月）", YenD(C.salary), d => { C.salary = Math.Max(0, C.salary + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000)); State.Save(); });
            return FNote(x, y, w, "役員報酬は月末に支払われます。", 11);
        }
        float HqFin(State S, float x, float y, float w)
        {
            var B = Corp.BZ(S); var cur = Corp.MonthTotal(B); var pl = Corp.PlOf(cur);
            double ar = B.ar.Where(a => a.paid == null).Sum(a => a.amt), ap = B.ap.Where(a => a.paid == null).Sum(a => a.amt), debt = B.loans.Sum(l => l.bal);
            y = FHead(x, y, w, $"今月（{B.mdays}/{Corp.Month}日）の損益");
            y = Pair(x, y, w, "売上高", YenD(pl.rev)); y = Pair(x, y, w, "売上原価", YenD(cur["cogs"])); y = Pair(x, y, w, "売上総利益", YenD(pl.gross)); y = Pair(x, y, w, "人件費", YenD(cur["labor"]));
            y = Pair(x, y, w, "販売費", YenD(cur["sell"])); y = Pair(x, y, w, "その他経費", YenD(cur["cost"])); y = Pair(x, y, w, "営業利益", YenD(pl.op), pl.op >= 0 ? Ui.Ok : Ui.Hot);
            y = FHead(x, y + 8, w, "資産・負債");
            bool corp = Corp.IsCorp(S);
            y = Pair(x, y, w, $"現金（{(corp ? "会社" : "個人")}）", State.Yen(S.money)); y = Pair(x, y, w, "まだ受け取っていないお金", YenD(ar)); y = Pair(x, y, w, "まだ払っていないお金", YenD(ap)); y = Pair(x, y, w, "借入金", YenD(debt));
            y = Pair(x, y, w, "累計の税金", YenD(B.taxPaid) + (corp ? $"（個人 {YenD(S.personal.taxPaid)}）" : ""));
            y = Pair(x, y, w, "税率", corp ? $"法人{Corp.TaxCorp * 100}%・役員報酬{Corp.TaxSalary * 100}%" : $"事業所得{Corp.TaxPersonal * 100}%");
            y = FNote(x, y + 4, w, "売れた日と、お金が入る日はちがいます。工場の納品などは、14日後にお金が入ります。30日ごとに月末のしめがあり、税金・借りたお金の返済・役員のお給料が払われます。", 11) + 4;
            y = FHead(x, y, w, "月次決算の履歴");
            if (B.months.Count == 0) y = FNote(x, y, w, "まだありません", 12);
            foreach (var m in B.months) y = FRow(x, y, w, $"{m.day}日目の締め", $"売上{YenD(m.rev)}・営業利益{YenD(m.op)}・利息{YenD(m.interest)}・税金{YenD(m.tax)}・純利益{YenD(m.net)}");
            y = FHead(x, y + 4, w, "取引の記録");
            foreach (var l in B.ledger.Take(30))
            {
                Ui.Text(new Rect(x, y, 40, 22), l.day.ToString(), 11, Ui.Muted, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + 40, y, w * .3f, 22), l.div, 10, Ui.Muted, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + 40 + w * .3f, y, w * .42f, 22), l.note, FitFont(l.note, w * .42f, 12), Ui.Ink, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + w * .72f, y, w * .28f, 22), YenD(l.amt), 12, l.amt >= 0 ? Ui.Ok : Ui.Hex("#ff9a8a"), TextAnchor.MiddleRight, false);
                y += 23;
            }
            return y;
        }
        float HqBank(State S, float x, float y, float w)
        {
            var Bz = Corp.BZ(S);
            foreach (var b in Corp.Banks) { var bb = b; y = FRow(x, y, w, b.name, $"{b.desc}・基準金利{b.@base * 100:0.0}%〜・上限{YenD(b.max)}", B("融資を相談", () => LoanSheet(bb.k), true, true)); }
            y = FHead(x, y + 4, w, "借入中");
            var all = Bz.loans.Select(l => (l, false)).Concat((S.personal?.loans ?? new List<CLoan>()).Select(l => (l, true))).Where(t => t.l.bal > 0).ToList();
            if (all.Count == 0) y = FNote(x, y, w, "借入はありません", 13);
            foreach (var (l, p) in all)
            {
                var ll = l; bool pp = p;
                y = FRow(x, y, w, $"{Corp.BankOf(l.bank).name}・{(p ? "個人" : Corp.IsCorp(S) ? "法人" : "事業")}・{(l.purpose == "equip" ? "設備資金" : "運転資金")}" + (l.late > 0 ? $"  <color=#e45a3d>延滞{l.late}</color>" : ""),
                    $"残高{YenD(l.bal)}／借入{YenD(l.amt)}・金利{l.rate * 100:0.00}%（{(l.type == "var" ? "変動" : "固定")}）・毎月{YenD(l.monthly)}・{l.paid}/{l.months}回{(l.collateral ? "・担保あり" : "")}{(l.guarantee ? "・個人保証" : "")}",
                    B("繰上返済", () => PrepaySheet(ll, pp)), B("借り換え", () => RefiSheet(ll)));
            }
            return y;
        }
        void LoanSheet(string bk)
        {
            var S0 = State.S; var o = new Corp.LoanReq { who = Corp.IsCorp(S0) ? "corp" : "personal" }; Corp.Screened res = null;
            Sheet($"{Corp.BankOf(bk).name}に融資を相談", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0; float hw = (w - 6) / 2;
                Chooser(x, y, hw, "借り手", Corp.IsCorp(S) ? new List<(string, string)> { ("corp", "法人（会社）"), ("personal", "個人") } : new List<(string, string)> { ("personal", "個人事業") }, o.who, v => { o.who = v; res = null; });
                y = Chooser(x + hw + 6, y, hw, "資金の用途", new List<(string, string)> { ("equip", "設備資金"), ("op", "運転資金") }, o.purpose, v => { o.purpose = v; res = null; });
                Stepper(x, y, hw, "借入金額", YenD(o.amt), d => { o.amt = Math.Max(100000, o.amt + Math.Sign(d) * (Math.Abs(d) >= 100 ? 1000000 : 100000)); res = null; });
                y = Chooser(x + hw + 6, y, hw, "返済期間", new List<(string, string)> { ("12", "12か月"), ("36", "36か月"), ("60", "60か月"), ("120", "120か月") }, o.months.ToString(), v => { o.months = int.Parse(v); res = null; });
                Chooser(x, y, hw, "金利", new List<(string, string)> { ("fixed", "固定金利"), ("var", "変動金利（低め・毎月変動）") }, o.type, v => { o.type = v; res = null; });
                y = Chooser(x + hw + 6, y, hw, "事業計画", new List<(string, string)> { ("good", "しっかりした計画書"), ("ok", "簡単な計画書"), ("none", "なし") }, o.plan, v => { o.plan = v; res = null; });
                if (Tab(new Rect(x, y, hw, 38), "担保を入れる", o.collateral, 13)) { o.collateral = !o.collateral; res = null; }
                if (Tab(new Rect(x + hw + 6, y, hw, 38), "個人保証をつける", o.guarantee, 13)) { o.guarantee = !o.guarantee; res = null; }
                y += 46;
                if (res != null) y = FNote(x, y, w, res.ok ? $"<color=#7cc47c>審査通過</color>（評価{res.score}/基準{res.need}）\n金利 {res.rate * 100:0.00}%・毎月の返済 {YenD(res.monthly)}" : $"<color=#e45a3d>審査不通過</color>（評価{res.score}/基準{res.need}）\n{res.why}", 13, Ui.Ink) + 4;
                float b3 = (w - 12) / 3;
                if (Ui.Button(new Rect(x, y, b3, 44), "やめる", 14)) CloseSheet();
                if (Ui.Button(new Rect(x + b3 + 6, y, b3, 44), "審査を受ける", 14)) { res = Corp.Screen(S, bk, o); S.min += 30; State.Save(); }
                if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 44), "借りる", 14, true, res != null && res.ok)) { var s = Corp.Borrow(S, bk, o); CloseSheet(); if (!s.ok) Toast(s.why); else BDone($"{YenD(o.amt)}を借りた（毎月{YenD(s.monthly)}を返済）"); }
                return y + 52;
            });
        }
        void PrepaySheet(CLoan l, bool personal)
        {
            double v = Math.Min(l.bal, 100000);
            Sheet("繰上返済", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                y = Stepper(x, y, w, $"返済額（残高{YenD(l.bal)}）", YenD(v), d => v = Math.Max(10000, Math.Min(l.bal, v + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000))));
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "返済する", 15, true)) { var e = Corp.Prepay(S, l, v, personal); if (e != null) Toast(e); else { CloseSheet(); BDone("繰上返済した"); } }
                return y + 52;
            });
        }
        void RefiSheet(CLoan l)
        {
            Sheet("借り換え先を選ぶ", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                foreach (var b in Corp.Banks.Where(b => b.k != l.bank)) { var bb = b; y = FRow(x, y, w, b.name, b.desc, B("借り換える", () => { var e = Corp.Refinance(S, l, bb.k); if (e != null) Toast(e); else { CloseSheet(); BDone("借り換えた"); } }, true, true)); }
                if (Ui.Button(new Rect(x, y + 4, w, 44), "やめる", 15)) CloseSheet();
                return y + 56;
            });
        }
        float HqHr(State S, float x, float y, float w)
        {
            double wage = S.staff.Sum(s => s.wage);
            y = Pair(x, y, w, "スタッフ", $"{S.staff.Count}人"); y = Pair(x, y, w, "昨日の人件費", YenD(wage));
            y = FRow(x, y + 4, w, "福利厚生", S.welfare ? "導入しています（人件費 +15%・やる気が上がります）" : "なし", B(S.welfare ? "やめる" : "導入する", () => { S.welfare = !S.welfare; BDone(S.welfare ? "福利厚生（社会保険・有給休暇）を導入" : "福利厚生をやめた"); }));
            y = FHead(x, y, w, "部門別の人件費（1日）");
            var by = new Dictionary<string, double>();
            foreach (var s in S.staff) { string k = s.assign == "ranch" ? "農業・畜産" : s.assign == "aqua" ? "水産・養殖" : s.assign == "factory" ? "食品製造" : StaffSys.StoreName(S, s.store); by[k] = (by.TryGetValue(k, out var v) ? v : 0) + s.wage; }
            if (by.Count == 0) y = FNote(x, y, w, "スタッフがいません", 12);
            foreach (var kv in by) y = Pair(x, y, w, kv.Key, YenD(kv.Value));
            y = FNote(x, y + 4, w, "給与形態・シフト・昇進・賞与は「スタッフ」画面の各スタッフから設定します。", 11) + 4;
            if (Ui.Button(new Rect(x, y, w, 40), "スタッフ画面へ", 14)) Go("staff");
            return y + 46;
        }
        float HqDiv(State S, float x, float y, float w)
        {
            var B = Corp.BZ(S); var last = B.months.Count > 0 ? B.months[0].divs : new Dictionary<string, Dictionary<string, double>>();
            foreach (var d in Corp.Divs)
            {
                var D = B.divs[d]; B.month.TryGetValue(d, out var m); var pl = Corp.PlOf(m); var pm = last.TryGetValue(d, out var lm) ? Corp.PlOf(lm) : ((double, double, double)?)null;
                double exp = Corp.G(m, "cogs") + Corp.G(m, "labor") + Corp.G(m, "sell") + Corp.G(m, "cost"); var dd = d;
                Ui.Text(new Rect(x, y, w - 90, 26), d, 16, D.closed ? Ui.Muted : Ui.Gold2, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + w - 90, y, 90, 26), D.closed ? "撤退" : D.policy, 13, D.closed ? Ui.Hot : D.policy == "拡大" ? Ui.Ok : Ui.Ink, TextAnchor.MiddleRight, false); y += 28;
                y = Pair(x, y, w, "今月の売上", YenD(pl.rev)); y = Pair(x, y, w, "経費", YenD(exp) + (D.budget != 0 ? $"（予算{YenD(D.budget)}{(exp > D.budget ? " <color=#ff7a6a>超過</color>" : "")}）" : ""));
                y = Pair(x, y, w, "営業利益", YenD(pl.op)); y = Pair(x, y, w, "先月", pm.HasValue ? $"売上{YenD(pm.Value.Item1)}・利益{YenD(pm.Value.Item3)}" : "—"); y = Pair(x, y, w, "研究開発・投資", YenD(D.rd));
                y = Chooser(x, y, w, "責任者", new List<(string, string)> { ("", "責任者なし") }.Concat(S.staff.Select(s => (s.id.ToString(), s.name))).ToList(), D.head.HasValue ? D.head.Value.ToString() : "", v => { D.head = v == "" ? (int?)null : int.Parse(v); State.Save(); });
                float pw = (w - 12) / 3; int i = 0;
                foreach (var p in new[] { "拡大", "維持", "縮小" }) { var pp = p; if (Tab(new Rect(x + i * (pw + 6), y, pw, 34), p, D.policy == p, 13)) { D.policy = pp; BDone($"{dd}の方針：{pp}"); } i++; }
                y += 40;
                if (Ui.Button(new Rect(x, y, pw, 38), "予算", 13)) MoneySheet("今月の経費予算", D.budget != 0 ? D.budget : 300000, 0, v => { D.budget = v; BDone("予算を設定"); });
                if (Ui.Button(new Rect(x + pw + 6, y, pw, 38), "研究開発・投資", 12)) MoneySheet("研究開発・設備投資の額", 200000, 10000, v =>
                {
                    if (S.money < v) { Toast("資金が足りません"); return; }
                    S.money -= (int)v; D.rd += v; Factory.Book(S, dd.Replace("事業部", ""), -v, "研究開発・設備投資", "cost");
                    if (dd.Contains("レストラン")) S.rep = Math.Max(0, Math.Min(5, S.rep + v / 2e6));
                    if (dd.Contains("ブランド")) foreach (var b in Market.Brands(S)) b.aware = Math.Max(0, Math.Min(100, b.aware + v / 1e5));
                    BDone("投資した");
                });
                if (Ui.Button(new Rect(x + (pw + 6) * 2, y, pw, 38), D.closed ? "再開" : "撤退", 13, !D.closed)) { D.closed = !D.closed; BDone(D.closed ? "この部門をやめる（記録は残ります）" : "部門を再開"); }
                y += 48;
            }
            return FNote(x, y, w, "自分の農場・牧場・養殖場でとれた食材は、冷蔵庫からレストランや工場（工場の「在庫管理」→「冷蔵庫から搬入」）に回せます。工場の製品は「レストランへ回す」でお店に出したり、市場に出品したりできます。", 11);
        }
        void MoneySheet(string title, double v0, double min, Action<double> ok)
        {
            double v = v0;
            Sheet(title, r =>
            {
                float x = r.x, w = r.width, y = 0;
                y = Stepper(x, y, w, "金額（円）", YenD(v), d => v = Math.Max(min, v + Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000)));
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "決定", 15, true)) { CloseSheet(); ok(v); }
                return y + 52;
            });
        }
        float HqStore(State S, float x, float y, float w)
        {
            var A = S.restAuto;
            y = FRow(x, y, w, "本店（レストラン）", S.restOwned ? $"評判{Math.Round(S.rep, 1)}・客席{S.rest.seats}・{(A.on ? $"自動営業 {HM(A.open)}〜{HM(A.close)}" : "自動営業オフ")}" : "未開業", B("設定", () => Go("rest")));
            foreach (var st in S.branches)
            {
                var b = st; string iss = string.Join("・", new[] { st.issStaff > 0 ? "スタッフ不足" : "", st.issBusy > 0 ? $"満席で{st.issBusy}人を断った" : "" }.Where(q => q != ""));
                y = FRow(x, y, w, $"{st.name}  <size=11><color=#b9a88f>客席{st.seats}・評判{Math.Round(st.rep, 1)}・{HM(st.open)}〜{HM(st.close)}</color></size>",
                    $"スタッフ{S.staff.Count(s => s.store == st.id)}人・メニュー{st.menu.Count}品\n本日 {YenD(st.daySales)}（{st.dayCount}人）・累計{YenD(st.total)}" + (iss != "" ? $"\n<color=#e8b04a>問題：{iss}</color>" : ""),
                    B("メニューを本店と同じに", () => { b.menu = S.rest.menu.Select(Ser.Clone).ToList(); BDone("メニューを更新"); }),
                    B("営業時間", () => HoursSheet(b)),
                    B("シフト自動作成", () => { StaffSys.AutoShift(S, b.id); if (!S.autoShiftStores.Contains(b.id)) S.autoShiftStores.Add(b.id); BDone("シフトを自動作成（以後毎日）"); }));
            }
            if (Ui.Button(new Rect(x, y + 4, w, 44), $"支店を出す（{State.Yen(StaffSys.BranchPrice)}）", 15, true)) NewBranchSheet();
            return FNote(x, y + 54, w, $"支店は、スタッフだけで営業します。スタッフ画面で「勤務店舗」を支店にすると、そこで働いてもらえます。家賃・光熱費 {State.Yen(StaffSys.BranchUpkeep)}/日。", 11);
        }
        void NewBranchSheet()
        {
            var S0 = State.S; string name = $"{S0.branches.Count + 2}号店";
            Sheet("支店を出す", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                Ui.Text(new Rect(x, y, 90, 36), "支店の名前", 12, Ui.Muted, TextAnchor.MiddleLeft, false); name = Field(new Rect(x + 90, y, w - 90, 36), name, "支店の名前"); y += 44;
                y = FNote(x, y, w, $"出店費用 {State.Yen(StaffSys.BranchPrice)}・家賃と光熱費 {State.Yen(StaffSys.BranchUpkeep)}/日。メニューは本店と同じものから始まります。", 12, Ui.Ink) + 6;
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "出店する", 15, true))
                {
                    if (!S.restOwned) { Toast("まず本店（レストラン）を開業してください"); return y + 52; }
                    if (S.money < StaffSys.BranchPrice) { Toast("資金が足りません"); return y + 52; }
                    string n = string.IsNullOrEmpty(name) ? $"{S.branches.Count + 2}号店" : name;
                    S.money -= StaffSys.BranchPrice; Factory.Book(S, "レストラン", -StaffSys.BranchPrice, "支店の出店", "cost");
                    S.branches.Add(new Branch { id = "st" + (++S.uidc), name = n, menu = S.rest.menu.Select(Ser.Clone).ToList() }); CloseSheet(); BDone($"{n}を開店！スタッフを配置しよう");
                }
                return y + 52;
            });
        }
        void HoursSheet(Branch b)
        {
            int open = b.open, close = b.close;
            Sheet($"営業時間：{b.name}", r =>
            {
                float x = r.x, w = r.width, y = 0; float hw = (w - 6) / 2;
                Stepper(x, y, hw, "開店", HM(open), d => open = Mathf.Clamp(open + Math.Sign(d) * 60, 0, close - 60), 1, 0);
                y = Stepper(x + hw + 6, y, hw, "閉店", HM(close), d => close = Mathf.Clamp(close + Math.Sign(d) * 60, open + 60, 1440), 1, 0);
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "変更", 15, true)) { b.open = open; b.close = close; CloseSheet(); BDone("営業時間を変更"); }
                return y + 52;
            });
        }
        float HqSub(State S, float x, float y, float w)
        {
            if (!Corp.IsCorp(S)) return FNote(x, y, w, "会社を設立すると、持株比率と子会社を管理できます。", 13);
            var C = S.corp;
            y = FHead(x, y, w, "株式（持株比率）");
            foreach (var s in C.shares) { Ui.Text(new Rect(x, y, w * .45f, 22), s.name + (s.you ? "（あなた）" : ""), 12, Ui.Ink, TextAnchor.MiddleLeft, false); FBar(new Rect(x + w * .46f, y + 8, w * .38f, 7), s.pct, 100, Ui.Gold2); Ui.Text(new Rect(x + w * .86f, y, w * .14f, 22), $"{s.pct}%", 12, Ui.Ink, TextAnchor.MiddleRight, false); y += 24; }
            if (Ui.Button(new Rect(x, y + 4, w, 40), "外部から出資を受ける", 14)) InvestSheet();
            y = FNote(x, y + 50, w, "株は「会社のどれだけを持っているか」を表します（株価や上場はありません）。", 11) + 4;
            y = FHead(x, y, w, "子会社");
            if (C.subs.Count == 0) y = FNote(x, y, w, "子会社はありません", 13);
            foreach (var sb in C.subs) { var ss = sb; y = FRow(x, y, w, sb.name, $"資本金{YenD(sb.cap)}・持株{sb.pct}%・資金{YenD(sb.cash)}・事業：{sb.div}", B("資金を移す", () => SubMoveSheet(ss))); }
            if (Ui.Button(new Rect(x, y + 4, w, 40), "子会社を設立", 14)) SubSheet();
            return y + 50;
        }
        void InvestSheet()
        {
            int pct = 10;
            Sheet("外部から出資を受ける", r =>
            {
                var S = State.S; var C = S.corp; float x = r.x, w = r.width, y = 0; var B = Corp.BZ(S);
                y = Stepper(x, y, w, "外部に渡す割合（1〜49%）", pct + "%", d => pct = Mathf.Clamp(pct + Math.Sign(d) * (Math.Abs(d) >= 100 ? 5 : 1), 1, 49));
                double amt = Math.Round(Math.Max(1e6, (B.months.Count > 0 ? B.months[0].net * 12 : C.cap) * 3) * pct / 100, MidpointRounding.AwayFromZero);
                y = FNote(x, y, w, $"{pct}%と引き換えに{YenD(amt)}の出資を受けます。", 13, Ui.Ink) + 6;
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "受ける", 15, true)) { var e = Corp.OutsideInvest(S, pct, amt); if (e != null) Toast(e); else { CloseSheet(); BDone("出資を受けた"); } }
                return y + 52;
            });
        }
        void SubSheet()
        {
            var S0 = State.S; string name = S0.corp.name + "フーズ", div = "食品製造事業部"; double cap = 1000000;
            Sheet("子会社を設立", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                Ui.Text(new Rect(x, y, 90, 36), "子会社名", 12, Ui.Muted, TextAnchor.MiddleLeft, false); name = Field(new Rect(x + 90, y, w - 90, 36), name, "子会社名"); y += 44;
                y = Stepper(x, y, w, "資本金（親会社から出資）", YenD(cap), d => cap = Math.Max(100000, cap + Math.Sign(d) * (Math.Abs(d) >= 100 ? 1000000 : 100000)));
                y = Chooser(x, y, w, "担当事業", Corp.Divs.Select(d => (d, d)).ToList(), div, v => div = v);
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "設立する", 15, true))
                {
                    if (S.money < cap) { Toast("資金が足りません"); return y + 52; }
                    S.money -= (int)cap; S.corp.subs.Add(new CSub { id = ++S.uidc, name = string.IsNullOrEmpty(name) ? "子会社" : name, cap = cap, pct = 100, cash = cap, div = div }); CloseSheet(); BDone($"子会社「{name}」を設立");
                }
                return y + 52;
            });
        }
        void SubMoveSheet(CSub sb)
        {
            double v = 100000;
            Sheet($"資金を移す：{sb.name}", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                y = Stepper(x, y, w, "親→子に移す金額（マイナスで子→親）", YenD(v), d => v += Math.Sign(d) * (Math.Abs(d) >= 100 ? 100000 : 10000));
                y = FNote(x, y, w, $"親会社 {State.Yen(S.money)}・子会社 {YenD(sb.cash)}", 12) + 4;
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "移す", 15, true))
                {
                    if (v == 0) return y + 52; if (v > 0 && S.money < v) { Toast("親会社の資金不足"); return y + 52; } if (v < 0 && sb.cash < -v) { Toast("子会社の資金不足"); return y + 52; }
                    S.money -= (int)v; sb.cash += v; CloseSheet(); BDone("資金を移した");
                }
                return y + 52;
            });
        }

        /// <summary>行き先画面の「市場」「本社・経営」カード（bizui.js の renderHub 上書き）</summary>
        float BizCards(float x, float y, float w)
        {
            var S = State.S; var M = S.mkt; int nList = M != null ? M.list.Count(l => l.qty > 0) : 0; double today = M != null && M.stats.TryGetValue(S.day.ToString(), out var st) ? st.Values.Sum(s => s.rev) : 0;
            var cards = new[] { ("market", "市場", "shop", M != null && M.contracts.Count > 0 ? $"出品{nList}点・本日の売上{YenD(today)}" : "料理を出品して、市場のお客さんに売る"), ("hq", "本社・経営", "secMng", (Corp.IsCorp(S) ? S.corp.name : "個人事業") + "・財務・融資・人事・事業部") };
            foreach (var (id, name, icon, sub) in cards)
            {
                var r = new Rect(x, y, w, 64); Ui.Fill(r, Ui.Gold); var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3); Ui.Grad(ir, Ui.Hex("#4a321f"), Ui.Hex("#22160e"));
                var ic = Img.Get("hub2", "i_" + icon); if (ic != null) Ui.Fit(new Rect(ir.x + 10, ir.y + 10, 40, 40), ic);
                Ui.Text(new Rect(ir.x + 60, ir.y + 4, ir.width - 70, 28), name, 17, Ui.Gold2, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(ir.x + 60, ir.y + 32, ir.width - 70, 24), sub, 12, Ui.Ink, TextAnchor.MiddleLeft, false);
                if (Ui.Hit(r)) Go(id);
                y += 72;
            }
            return y;
        }
    }
}
