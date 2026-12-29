// 食品工場の画面（ブラウザ版 factoryui.js・factoryui2.js・bizui.js の工場タブ・uikit.js の「タブはポップアップで」）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        int facTick; string fSel, fQcOpen, fTasteP, fNote = "", fName = "", fOrigForm = "frozen";
        int fJobQty = 200, fJobVer, fJobHours, fTasteV; string fJobP, fJobMode = "reserve", fJobPrio = "mid";
        static readonly (string k, string n)[] FTabs = { ("dev", "商品開発"), ("prod", "製造管理"), ("eq", "設備管理"), ("qc", "品質管理"), ("pack", "パッケージ"), ("brand", "ブランド"), ("stock", "在庫管理"), ("logi", "物流管理"), ("orders", "受注管理"), ("sales", "営業"), ("taste", "試食会"), ("staff", "スタッフ"), ("fin", "経営分析") };
        static readonly Dictionary<string, string> FTabSub = new Dictionary<string, string> { { "prod", "製造ライン" }, { "dev", "商品開発" }, { "eq", "設備管理" }, { "qc", "品質管理" }, { "pack", "パッケージ" }, { "brand", "ブランド" }, { "stock", "在庫管理" }, { "logi", "物流管理" }, { "orders", "受注管理" }, { "sales", "営業" }, { "taste", "試食会" }, { "staff", "スタッフ" }, { "fin", "経営分析" } };
        static readonly string[] FZoneImg = { "z_raw", "z_mfg", "z_keep", "z_mng", "z_wh" };
        static readonly string[] Week = { "日", "月", "火", "水", "木", "金", "土" };
        static readonly string[] FPalette = { "#f6e7c8", "#ffffff", "#fff3d6", "#f7d6d0", "#d9ecd2", "#d6e6f5", "#2c2c2c", "#5a2c10", "#c0392b", "#2c6e49", "#1f4e79", "#e8b04a", "#7d3c98", "#e67e22" };
        void FDone(string m = null) { State.Save(); if (!string.IsNullOrEmpty(m)) Toast(m); }
        static string Yen(double v) => State.Yen((int)Math.Round(v, MidpointRounding.AwayFromZero));
        static Color FCol(string hex) => Ui.Hex(hex ?? "#888888");

        // ---------- 小さな部品 ----------
        /// <summary>◀ 名前 ▶ で選ぶ</summary>
        static float Chooser(float x, float y, float w, string label, IList<(string v, string n)> opts, string cur, Action<string> set, bool enabled = true)
        {
            Ui.Text(new Rect(x, y, w, 18), label, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            int i = Math.Max(0, opts.ToList().FindIndex(o => o.v == cur)); string nm = opts.Count > 0 ? opts[i].n : "—";
            var r = new Rect(x, y + 18, w, 34); Ui.Box(r, Ui.Hex("#160e09"), Ui.Gold, 1);
            Ui.Text(new Rect(r.x + 30, r.y, r.width - 60, r.height), nm, Mathf.Min(14, (int)((r.width - 64) / Mathf.Max(1, nm.Length)) + 2), enabled ? Ui.Ink : Ui.Muted, TextAnchor.MiddleCenter, false);
            if (enabled && opts.Count > 1)
            {
                if (Ui.Button(new Rect(r.x + 2, r.y + 2, 28, 30), "<", 13)) set(opts[(i - 1 + opts.Count) % opts.Count].v);
                if (Ui.Button(new Rect(r.xMax - 30, r.y + 2, 28, 30), ">", 13)) set(opts[(i + 1) % opts.Count].v);
            }
            return y + 56;
        }
        /// <summary>− 値 ＋ で数を変える</summary>
        static float Stepper(float x, float y, float w, string label, string val, Action<int> step, int small = 10, int big = 100)
        {
            Ui.Text(new Rect(x, y, w, 18), label, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            var r = new Rect(x, y + 18, w, 34); Ui.Box(r, Ui.Hex("#160e09"), Ui.Gold, 1); float bw = Mathf.Min(40, w / 6);
            if (Ui.Button(new Rect(r.x + 2, r.y + 2, bw, 30), "−" + (big > 0 ? "" : ""), 12)) step(-small);
            if (big > 0 && Ui.Button(new Rect(r.x + 4 + bw, r.y + 2, bw, 30), "≪", 12)) step(-big);
            if (big > 0 && Ui.Button(new Rect(r.xMax - 4 - bw * 2, r.y + 2, bw, 30), "≫", 12)) step(big);
            if (Ui.Button(new Rect(r.xMax - 2 - bw, r.y + 2, bw, 30), "＋", 12)) step(small);
            Ui.Text(r, val, 14, Ui.Ink, TextAnchor.MiddleCenter, false);
            return y + 56;
        }
        static void FBar(Rect r, double v, double mx, Color c) { Ui.Fill(r, new Color(0, 0, 0, .35f)); Ui.Fill(new Rect(r.x, r.y, r.width * Mathf.Clamp01((float)(v / Math.Max(1e-6, mx))), r.height), c); }
        static float FHead(float x, float y, float w, string t) { Ui.Text(new Rect(x, y, w, 26), t, 16, Ui.Gold2, TextAnchor.MiddleLeft, false); return y + 28; }
        static float FNote(float x, float y, float w, string t, int size = 12, Color? c = null) { float h = Ui.TextH(t, w, size) + 4; Ui.Text(new Rect(x, y, w, h), t, size, c ?? Ui.Muted); return y + h; }
        /// <summary>文字の行＋右にボタン（いくつでも）</summary>
        float FRow(float x, float y, float w, string title, string sub, params (string label, bool on, bool gold, Action act)[] btns)
        {
            float bw = btns.Length == 0 ? 0 : btns.Length == 1 ? 112 : 96; float tw = w - 20 - (btns.Length > 2 ? 0 : bw * btns.Length + (btns.Length > 0 ? 6 : 0));
            float sh = string.IsNullOrEmpty(sub) ? 0 : Ui.TextH(sub, tw, 12) + 2; float th = Ui.TextH(title, tw, 14) + 2; float bh = btns.Length > 2 ? 40 : 0;
            float h = Mathf.Max(54, 10 + th + sh + bh + (btns.Length > 2 ? 4 : 0));
            var r = new Rect(x, y, w, h); Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            Ui.Text(new Rect(x + 10, y + 5, tw, th), title, 14, Ui.Ink);
            if (sh > 0) Ui.Text(new Rect(x + 10, y + 5 + th, tw, sh), sub, 12, Ui.Muted);
            if (btns.Length > 2)
            {
                float bw2 = (w - 20 - (btns.Length - 1) * 6) / btns.Length;
                for (int i = 0; i < btns.Length; i++) { var b = btns[i]; if (Ui.Button(new Rect(x + 10 + i * (bw2 + 6), r.yMax - 44, bw2, 38), b.label, FitFont(b.label, bw2, 13), b.gold, b.on)) b.act(); }
            }
            else for (int i = 0; i < btns.Length; i++) { var b = btns[i]; var br = new Rect(r.xMax - 8 - (btns.Length - i) * (bw + 6) + 6, y + (h - 38) / 2, bw, 38); if (Ui.Button(br, b.label, FitFont(b.label, bw, 13), b.gold, b.on)) b.act(); }
            return y + h + 6;
        }
        static (string, bool, bool, Action) B(string label, Action act, bool on = true, bool gold = false) => (label, on, gold, act);

        // ================= メイン =================
        // 食品工場をわかりやすく（factory4.js）
        float Fc4Next(State S, FactoryState F, float x, float y, float w, out string tab)
        {
            var fin = F.products.Where(p => p.versions.Any(v => v.final)).ToList(); int n; string t, d, b;
            var alert = F.lines.FirstOrDefault(L => L.status == "原材料不足" || L.status == "設備異常" || L.status == "品質異常" || L.status == "一時停止");
            int offers = F.orders.Count(o => o.status == "offer"), acc = F.orders.Count(o => o.status == "accepted"), stock = F.wh.Sum(l => l.qty);
            List<string> lack = fin.SelectMany(Factory.ProdEqs).Distinct().Where(k => !F.eq.ContainsKey(k)).ToList();
            FProduct p0 = fin.FirstOrDefault(); var sh = p0 != null ? Factory.Shortages(S, p0.versions.Last(v => v.final), 100) : new List<(string id, double a)>();
            bool anyRun = F.lines.Any(L => L.batch != null), anyJob = F.jobs.Any(j => j.status != "done" && j.status != "stopped" && (j.mode == "continuous" || j.done < j.qty));
            string IN(string id) => Db.I(id)?.name ?? id;
            if (F.products.Count == 0) { n = 1; t = "商品を開発しよう"; d = "工場で作る商品（パン・ソース・冷凍食品など）を決めます。「商品開発」でジャンルを選び、材料と分量を決めます。"; b = "商品開発を開く"; tab = "dev"; }
            else if (fin.Count == 0) { n = 2; t = "レシピを確定しよう"; d = $"「{F.products[0].name}」のレシピがまだ試作です。安全基準OKになったら「製品版として確定」を押すと、製造できるようになります。"; b = "商品開発を開く"; tab = "dev"; }
            else if (lack.Count > 0) { n = 3; t = "設備をそろえよう"; d = $"製造に必要な設備がありません：{string.Join("・", lack.Take(3).Select(k => Factory.Eq[k].name))}{(lack.Count > 3 ? " ほか" : "")}。「設備管理」で買えます。"; b = "設備管理を開く"; tab = "eq"; }
            else if (alert != null) { bool raw = alert.status == "原材料不足"; n = raw ? 4 : 5; t = $"ラインが止まっています（{alert.status}）"; d = raw ? "原材料が足りません。「在庫管理」で発注するか、冷蔵庫・農場などから搬入しましょう。" : "「製造管理」でラインの様子を確かめましょう。"; b = raw ? "在庫管理を開く" : "製造管理を開く"; tab = raw ? "stock" : "prod"; }
            else if (sh.Count > 0 && !anyRun) { n = 4; t = "原材料を用意しよう"; d = $"「{p0.name}」100個分には、{string.Join("・", sh.Take(3).Select(z => $"{IN(z.id)} {Math.Round(z.a, 1)}{Db.I(z.id)?.unit}"))} が足りません。「在庫管理」で発注できます。"; b = "在庫管理を開く"; tab = "stock"; }
            else if (!anyJob && !anyRun) { n = 5; t = "製造を指示しよう"; d = "「製造管理」で、作る商品と数を指示します。原材料と設備がそろっていれば、ラインが動き出します。"; b = "製造管理を開く"; tab = "prod"; }
            else if (offers > 0) { n = 6; t = "注文が来ています"; d = $"取引先から注文の打診が {offers}件。受けるかどうか決めましょう。"; b = "受注管理を開く"; tab = "orders"; }
            else if (acc > 0 && stock > 0) { n = 6; t = "注文の品を出荷しよう"; d = $"受けた注文が {acc}件。倉庫の在庫から出荷できます（配送車が必要）。"; b = "受注管理を開く"; tab = "orders"; }
            else if (stock > 0 && !F.customers.Any(c => c.status == "active") && F.contracts.Count == 0) { n = 6; t = "売り先を見つけよう"; d = $"倉庫に製品が {stock}個 あります。「営業」で取引先をまわると、注文が来るようになります。"; b = "営業を開く"; tab = "sales"; }
            else { n = 6; t = anyRun ? "製造中です" : "順調です"; d = anyRun ? "時間がたつと製造が進みます。できた製品は倉庫に入り、注文に合わせて出荷します。1日を終えると、注文や配送も進みます。" : "新しい商品の開発や、営業で売り先を広げましょう。"; b = "1日を終える"; tab = "endday"; }
            float bw = w * .4f, dw = w - bw - 30; float dh = Ui.TextH(d = NextD(d), dw, 12) + 4; float hgt = 46 + 20 + 26 + dh + 12;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            string[] names = { "開発", "確定", "設備", "原材料", "製造", "販売" }; float sw = (w - 20) / 6;
            for (int i = 0; i < 6; i++)
            {
                float cx = x + 10 + sw * i + sw / 2; var cr = new Rect(cx - 12, y + 8, 24, 24);
                Color bg = i + 1 < n ? Ui.Hex("#4c7a2c") : i + 1 == n ? Ui.Hex("#f2b552") : Ui.Hex("#3a2c1c");
                Ui.Box(cr, bg, i + 1 == n ? Ui.Hex("#ffe2a0") : Ui.Hex("#6a5232"), 1.5f);
                Ui.Text(cr, i + 1 < n ? "済" : (i + 1).ToString(), 11, i + 1 == n ? Ui.Hex("#2a1a0c") : Ui.Ink, TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(cx - sw / 2, y + 32, sw, 14), names[i], 10, i + 1 < n ? Ui.Hex("#9fd07a") : i + 1 == n ? Ui.Hex("#ffd88a") : Ui.Muted, TextAnchor.MiddleCenter, false);
            }
            float ty = y + 50;
            NextLabel(new Rect(x + 12, ty, dw, 18));
            Ui.Text(new Rect(x + 12, ty + 18, dw, 24), t, FitFont(t, dw, 17), Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 44, dw, dh), d, 12, Ui.Muted);
            string tb = tab;
            if (Ui.Button(new Rect(x + w - bw - 10, ty + 8, bw, 56), b, FitFont(b, bw, 14), true)) { if (tb == "endday") Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => EndDayNow()); else FTab(tb); }
            return y + hgt + 10;
        }
        void FactoryGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var F = Factory.F(S); if (facTick++ % 20 == 0) Factory.Tick(S, false);
            float top = TopBar("食品工場");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                if (F.size == null) return FactoryGate(S, x, y, w);
                Factory.EnsureLines(S);
                var run = F.lines.Where(L => L.batch != null).ToList(); var p0 = run.Count > 0 ? Factory.P(S, run[0].batch.pid) : null;
                int offers = F.orders.Count(o => o.status == "offer") + F.oem.Count(o => o.status == "offer");
                int alerts = F.lines.Count(L => L.status == "原材料不足" || L.status == "設備異常" || L.status == "品質異常" || L.status == "一時停止");
                var busyEq = new HashSet<string>(run.SelectMany(L => Factory.ProdEqs(Factory.P(S, L.batch.pid))));
                // 見出し
                var hr = new Rect(x, y, w, w * .46f); Ui.Fill(hr, Ui.Gold); var hi = new Rect(hr.x + 1.5f, hr.y + 1.5f, hr.width - 3, hr.height - 3);
                var head = Img.Get("factory", "head"); if (head != null) Ui.Cover(hi, head); else Ui.Fill(hi, Ui.Hex("#3a2a1a"));
                Ui.Grad(new Rect(hi.x, hi.y, hi.width * .8f, hi.height), new Color(.1f, .06f, .03f, .88f), new Color(.1f, .06f, .03f, .2f));
                var z = Factory.Sizes.First(s => s.k == F.size);
                Ui.Text(new Rect(hi.x + 12, hi.y + 8, hi.width - 20, 20), $"{z.name}・ライン{F.lines.Count}本・作業員{F.workers}人", 12, Ui.Gold2, TextAnchor.MiddleLeft, false);
                var fac = Img.Get("factory", "fac"); if (fac != null) Ui.Fit(new Rect(hi.x + 10, hi.y + 34, 58, 54), fac);
                Ui.Text(new Rect(hi.x + 74, hi.y + 32, hi.width - 84, 38), F.name, FitFont(F.name, hi.width - 84, 28), Ui.Gold2, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(hi.x + 74, hi.y + 70, hi.width - 84, 20), "× My Food Factory ×", 12, Ui.Ink, TextAnchor.MiddleLeft, false);
                var chips = new List<(string t, Color c, string go)> { (run.Count > 0 ? $"稼働中 {run.Count}/{F.lines.Count}" : "停止中", run.Count > 0 ? Ui.Ok : Ui.Hot, null), (p0 != null ? $"{p0.name} {Math.Round(run[0].batch.prog * 100)}%" : "製造なし", Ui.Gold2, null) };
                if (offers > 0) chips.Add(($"打診 {offers}", Ui.Hex("#e8b04a"), "orders")); if (alerts > 0) chips.Add(($"警告 {alerts}", Ui.Hot, "prod"));
                float cx = hi.x + 10, cy = hi.yMax - 40;
                foreach (var (t, c, go) in chips) { float cw = Mathf.Min(150, Ui.TextH(t, 999, 13) > 0 ? t.Length * 14 + 24 : 80); var cr = new Rect(cx, cy, cw, 30); Ui.Box(cr, new Color(.1f, .06f, .03f, .85f), c, 1.5f); Ui.Text(cr, t, FitFont(t, cw, 13), c, TextAnchor.MiddleCenter, false); if (go != null && Ui.Hit(cr)) FTab(go); cx += cw + 6; }
                y = hr.yMax + 10;
                string nextTab; y = Fc4Next(S, F, x, y, w, out nextTab);
                // ゾーン
                var pr = new Rect(x, y, w, 0); float zw = (w - 24 - 16) / 3, zh = zw * 1.0f; float py = y + 12;
                pr.height = 12 + zh * 2 + 8 + 70; Ui.Box(pr, Ui.Hex("#f3e7d2"), Ui.Gold, 2);
                var zones = new List<string>(Factory.Zones) { "倉庫" };
                for (int i = 0; i < 6; i++)
                {
                    var zr = new Rect(x + 12 + (i % 3) * (zw + 8), py + (i / 3) * (zh + 8), zw, zh);
                    if (i >= zones.Count) { var g = Img.Get("factory", "gear"); if (g != null) Ui.Fit(new Rect(zr.x + zw * .2f, zr.y + zh * .2f, zw * .6f, zh * .6f), g); continue; }
                    string zn = zones[i]; var L = F.eq.Keys.Where(k => Factory.Eq.TryGetValue(k, out var e) && e.zone == zn).ToList(); bool on = L.Any(busyEq.Contains);
                    Ui.Box(zr, on ? Ui.Hex("#e3f2d8") : Ui.Hex("#fbf5ea"), on ? Ui.Ok : Ui.Hex("#c9b48e"), 1.5f);
                    var zi = Img.Get("factory", FZoneImg[Math.Min(i, 4)]); if (zi != null) Ui.Fit(new Rect(zr.x + 8, zr.y + 6, zw - 16, zh * .42f), zi);
                    Ui.Text(new Rect(zr.x, zr.y + zh * .48f, zw, 22), zn, 15, Ui.Hex("#3a2412"), TextAnchor.MiddleCenter, false, false);
                    string sub = zn == "倉庫" ? $"容量無制限・在庫{F.wh.Sum(l => l.qty)}" : L.Count > 0 ? string.Join("・", L.Select(k => Factory.Eq[k].name.Split('（')[0])) : "（設備なし）";
                    Ui.Text(new Rect(zr.x + 4, zr.y + zh * .48f + 22, zw - 8, zh * .52f - 24), sub, 10, Ui.Hex("#7a6248"), TextAnchor.UpperCenter, true, false);
                    if (Ui.Hit(zr)) FTab(zn == "倉庫" ? "stock" : "eq");
                }
                float by = py + zh * 2 + 14; double prog = run.Count > 0 ? run.Average(L => L.batch.prog) : 0;
                FBar(new Rect(x + 16, by, w - 32, 8), prog, 1, Ui.Hex("#7c7c7c"));
                var tr = Img.Get("factory", "truck"); if (tr != null) Ui.Fit(new Rect(x + 16, by + 18, 46, 33), tr);
                Ui.Text(new Rect(x + 68, by + 18, w - 80, 33), $"{F.vehicles.Count}台・配送中{F.deliveries.Count(d => d.status == "shipping")}", 14, Ui.Hex("#3a2412"), TextAnchor.MiddleLeft, false, false);
                y = pr.yMax + 10;
                // 通知
                var lg = F.log.FirstOrDefault(); string lt = lg != null ? $"<color=#e8b04a>{lg.day}日目</color>  {lg.t}" : "通知はありません";
                float lh = Mathf.Max(40, Ui.TextH(lt, w - 24, 13) + 14); Ui.Box(new Rect(x, y, w, lh), Ui.Hex("#2a1c12"), Ui.Gold, 1.2f); Ui.Text(new Rect(x + 12, y, w - 24, lh), lt, 13, Ui.Ink, TextAnchor.MiddleLeft);
                if (Ui.Hit(new Rect(x, y, w, lh))) FTab("qc");
                y += lh + 14;
                Ui.Text(new Rect(x, y, w, 28), "工場の管理  <size=11><color=#b9a88f>光っているのが次に使うもの</color></size>", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                float tw = (w - 18) / 4, th = tw * .95f;
                var first = new[] { "prod", "stock", "orders", "sales", "dev", "eq" }; var tabs = FTabs.OrderBy(t0 => Array.IndexOf(first, t0.k) is var ix && ix >= 0 ? ix : 99).ToArray();
                for (int i = 0; i < tabs.Length; i++)
                {
                    var r = new Rect(x + (i % 4) * (tw + 6), y + (i / 4) * (th + 6), tw, th); bool now = tabs[i].k == nextTab;
                    Ui.Box(r, Ui.Hex("#2a1c12"), now ? Ui.Hex("#f2b552") : Ui.Gold, now ? 3f : 1.2f);
                    var ic = Img.Get("factory", "t_" + tabs[i].k); if (ic != null) Ui.Fit(new Rect(r.x + 8, r.y + 6, tw - 16, th * .58f), ic);
                    Ui.Text(new Rect(r.x, r.yMax - th * .34f, tw, th * .3f), tabs[i].n, FitFont(tabs[i].n, tw, 13), Ui.Ink, TextAnchor.MiddleCenter, false);
                    int badge = tabs[i].k == "orders" ? offers : tabs[i].k == "prod" ? alerts : 0;
                    if (badge > 0) { var br = new Rect(r.xMax - 22, r.y + 3, 19, 19); Ui.Box(br, Ui.Hot, new Color(0, 0, 0, 0), 0); Ui.Text(br, badge.ToString(), 11, Color.white, TextAnchor.MiddleCenter, false); }
                    if (Ui.Hit(r)) FTab(tabs[i].k);
                }
                y += ((FTabs.Length + 3) / 4) * (th + 6) + 6;
                var bread = Img.Get("factory", "bread"); if (bread != null) { Ui.Fit(new Rect(x + w * .15f, y, w * .7f, w * .7f * 180 / 380f), bread); y += w * .7f * 180 / 380f; }
                return y + 20;
            });
        }
        float FactoryGate(State S, float x, float y, float w)
        {
            var F = Factory.F(S);
            if (!F.unlocked)
            {
                y = FHead(x, y, w, "食品工場  <size=12><color=#b9a88f>まだ建てられません</color></size>");
                y = FNote(x, y, w, "料理とレストランでお店を大きくすると、食品工場を建てられるようになります。工場を使わなくても、これまでどおり遊べます。", 13, Ui.Ink) + 8;
                foreach (var (n, v, need, yen) in Factory.UnlockConds(S))
                {
                    string f(double a) => yen ? Yen(a) : "★" + Factory.R1(a);
                    y = FRow(x, y, w, n + (v >= need ? "  <color=#7cc47c>達成</color>" : ""), $"{f(Math.Max(0, v))} / {f(need)}");
                    FBar(new Rect(x + w - 110, y - 36, 96, 8), v, need, v >= need ? Ui.Ok : Ui.Gold2);
                }
                return FNote(x, y, w, "これまでのもうけは、毎日の所持金のふえた・へった分を足したものです。", 11) + 20;
            }
            y = FHead(x, y, w, "食品工場を建設する");
            y = FNote(x, y, w, "工場を建てられるようになりました。大きさを選んで建てましょう（設備や動かすお金は別にかかります）。", 13, Ui.Ink) + 6;
            Ui.Text(new Rect(x, y, 70, 36), "工場名", 13, Ui.Muted, TextAnchor.MiddleLeft, false);
            fName = Field(new Rect(x + 72, y, w - 72, 36), string.IsNullOrEmpty(fName) ? F.name : fName, "工場名"); if (fName.Length > 20) fName = fName.Substring(0, 20); y += 44;
            foreach (var z in Factory.Sizes)
            {
                var zz = z; y = FRow(x, y, w, z.name, $"製造ライン{z.lines}本・設備枠{z.slots}", B(Yen(z.price), () =>
                {
                    if (S.money < zz.price) { Toast("資金が足りません"); return; }
                    Ask($"{zz.name}を{Yen(zz.price)}で建設しますか？", "建設する", () => { Factory.Build(S, zz.k, fName); FDone("工場を建設した！まずは設備を購入しよう"); });
                }, S.money >= z.price, true));
            }
            return y + 20;
        }
        void FTab(string k)
        {
            var t = FTabs.First(x => x.k == k);
            Sheet(t.n + "  <size=11><color=#b9a88f>" + FTabSub[k] + "</color></size>", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                switch (k)
                {
                    case "dev": y = FDev(S, x, y, w); break; case "prod": y = FProd(S, x, y, w); break; case "eq": y = FEq(S, x, y, w); break;
                    case "qc": y = FQc(S, x, y, w); break; case "pack": y = FPack(S, x, y, w); break; case "brand": y = FBrandT(S, x, y, w); break;
                    case "stock": y = FStock(S, x, y, w); break; case "logi": y = FLogi(S, x, y, w); break; case "orders": y = FOrders(S, x, y, w); break;
                    case "sales": y = FSales(S, x, y, w); break; case "taste": y = FTaste(S, x, y, w); break; case "staff": y = FStaffT(S, x, y, w); break; case "fin": y = FFin(S, x, y, w); break;
                }
                if (Ui.Button(new Rect(x, y + 6, w, 44), "閉じる", 15)) CloseSheet();
                return y + 58;
            });
        }
        FProduct FPick(State S, float x, ref float y, float w)
        {
            var F = Factory.F(S); var p = Factory.P(S, fSel) ?? F.products.FirstOrDefault(); if (p == null) return null; fSel = p.id;
            float cx = x; float rowY = y;
            foreach (var q in F.products) { float bw = Mathf.Min(w, q.name.Length * 13 + 28); if (cx + bw > x + w) { cx = x; rowY += 40; } if (Tab(new Rect(cx, rowY, bw, 34), q.name, q.id == p.id, 13)) fSel = q.id; cx += bw + 6; }
            y = rowY + 42; return Factory.P(S, fSel);
        }

        // ---------- 商品開発 ----------
        float FDev(State S, float x, float y, float w)
        {
            var F = Factory.F(S); float bw = (w - 6) / 2;
            if (Ui.Button(new Rect(x, y, bw, 40), "新商品を開発（¥50,000）", 13, true)) FNewSheet();
            if (Ui.Button(new Rect(x + bw + 6, y, bw, 40), "オリジナル料理を商品化", 13)) FOrigSheet();
            y += 48;
            var p = FPick(S, x, ref y, w); if (p == null) return FNote(x, y, w, "まだ商品がありません", 13);
            var T = Factory.Tpl[p.tpl]; var ver = Factory.CurVer(p); var ev = Factory.EvalVer(S, p, ver); bool ed = !ver.final;
            Ui.Text(new Rect(x, y, w, 26), $"<b>{p.name}</b>  <size=12><color=#b9a88f>{T.cat}・{T.content}g基準</color></size>", 17, Ui.Ink, TextAnchor.MiddleLeft, false); y += 28;
            Ui.Text(new Rect(x, y, 60, 36), "名前", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            var nn = Field(new Rect(x + 50, y, w * .5f - 50, 36), p.name, "商品名"); if (nn != p.name && nn.Length > 0) { p.name = nn.Length > 24 ? nn.Substring(0, 24) : nn; State.Save(); }
            Chooser(x + w * .5f + 6, y - 18, w * .5f - 6, "ブランド", F.brands.Select(b => (b.id, b.name)).ToList(), p.brand, v => { p.brand = v; State.Save(); });
            y += 44;
            y = FdTop(S, p, ver, ev, x, y, w);   // 点数のしくみ・上げられるところ（fdev.js）
            y = FHead(x, y, w, "バージョン比較");
            var hd = new[] { "Ver", "状態", "味", "香り", "食感", "見た目", "量", "総合", "原価" }; float cw = w / hd.Length;
            for (int i = 0; i < hd.Length; i++) Ui.Text(new Rect(x + i * cw, y, cw, 20), hd[i], 11, Ui.Gold2, TextAnchor.MiddleCenter, false); y += 22;
            foreach (var v in p.versions)
            {
                var e = Factory.EvalVer(S, p, v); var rr = new Rect(x, y, w, 26); if (v.v == ver.v) Ui.Fill(rr, new Color(1, .8f, .4f, .15f));
                var vals = new[] { "v" + v.v, (v.final ? "確定" : "試作") + (e.safe ? "" : "!"), $"{Math.Round(e.ax["taste"] * 100)}", $"{Math.Round(e.ax["aroma"] * 100)}", $"{Math.Round(e.ax["texture"] * 100)}", $"{Math.Round(e.ax["look"] * 100)}", $"{Math.Round(e.ax["volume"] * 100)}", $"<b>{e.score}</b>", Yen(e.cost) };
                for (int i = 0; i < vals.Length; i++) Ui.Text(new Rect(x + i * cw, y, cw, 26), vals[i], 12, i == 1 && v.final ? Ui.Ok : Ui.Ink, TextAnchor.MiddleCenter, false);
                if (Ui.Hit(rr)) { p.cur = v.v; State.Save(); }
                y += 27;
            }
            y += 6; y = FHead(x, y, w, $"v{ver.v} のレシピ" + (ver.final ? "  <size=11><color=#b9a88f>製品として決まっています。変えるときは改良版を作りましょう</color></size>" : ""));
            for (int i = 0; i < T.ings.Count; i++)
            {
                var s = T.ings[i]; var vi = ver.ings[i]; var opts = s.ids.Where(id => Db.I(id) != null).Select(id => (id, Db.I(id).name)).ToList();
                var rr = new Rect(x, y, w, 78); Ui.Box(rr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .4f), 1);
                IngIcon(new Rect(x + 6, y + 12, 40, 40), vi.id);
                Chooser(x + 52, y + 2, w * .55f, "", opts, vi.id, v => { vi.id = v; State.Save(); }, ed);
                double mx = Math.Round(s.ideal[1] * 2 * ver.content / T.content); float g = GUI.HorizontalSlider(new Rect(x + 56 + w * .55f, y + 30, w * .45f - 130, 20), (float)vi.g, 0, (float)Math.Max(1, mx));
                if (ed && Math.Abs(g - vi.g) > 1e-4) { vi.g = s.ideal[1] < 10 ? Math.Round(g * 10) / 10 : Math.Round(g); State.Save(); }
                Ui.Text(new Rect(x + w - 70, y, 64, 64), $"{Factory.R1(vi.g)}{(Db.I(vi.id)?.unit == "ml" ? "ml" : "g")}", 13, Ui.Ink, TextAnchor.MiddleRight, false);
                double kk = ver.content / T.content;
                FdBand(new Rect(x + 52, y + 50, w - 52 - 74, 26), 0, Math.Max(1, mx), s.ideal[0] * kk, s.ideal[1] * kk, vi.g, s.ax);
                y += 84;
            }
            foreach (var s in T.steps.Where(s => s.p != null))
            {
                string lb = $"{s.n}：{s.p.label}" + (s.p.safe.HasValue ? $"（安全基準 {Factory.Num(s.p.safe.Value)}{s.p.unit}{(s.p.key == "freeze" ? "以下" : "以上")}）" : "");
                double v = ver.@params[s.p.key]; Ui.Text(new Rect(x, y, w - 70, 20), lb, 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                float nv = GUI.HorizontalSlider(new Rect(x, y + 24, w - 80, 20), (float)v, (float)s.p.min, (float)s.p.max); if (ed && Math.Abs(nv - v) > 1e-4) { ver.@params[s.p.key] = s.p.max - s.p.min <= 10 ? Math.Round(nv * 10) / 10 : Math.Round(nv); State.Save(); }
                Ui.Text(new Rect(x + w - 76, y + 16, 76, 28), $"{Factory.Num(ver.@params[s.p.key])}{s.p.unit}", 13, Ui.Ink, TextAnchor.MiddleRight, false);
                FdBand(new Rect(x, y + 44, w - 80, 26), s.p.min, s.p.max, s.p.ideal[0], s.p.ideal[1], ver.@params[s.p.key], s.p.ax); y += 76;
            }
            Ui.Text(new Rect(x, y, w, 20), "内容量", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            float c2 = GUI.HorizontalSlider(new Rect(x, y + 24, w - 80, 20), (float)ver.content, (float)Math.Round(T.content * .5), T.content * 2f); if (ed && Math.Abs(c2 - ver.content) > .5) { ver.content = Math.Round(c2); State.Save(); }
            Ui.Text(new Rect(x + w - 76, y + 16, 76, 28), $"{ver.content}g", 13, Ui.Ink, TextAnchor.MiddleRight, false); y += 48;
            Ui.Text(new Rect(x, y, w, 20), "お店で売るときの値段（どの版でも同じ）", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            float pr = GUI.HorizontalSlider(new Rect(x, y + 24, w - 90, 20), p.price, (float)Math.Round(T.basePrice * .4), T.basePrice * 4f); int npr = (int)(Math.Round(pr / 10) * 10); if (npr != p.price) { p.price = npr; State.Save(); }
            Ui.Text(new Rect(x + w - 86, y + 16, 86, 28), Yen(p.price), 13, Ui.Ink, TextAnchor.MiddleRight, false); y += 50;
            string et = $"<b>予測評価 {ev.score}点</b>（材料★3・設備Lv1のとき）・原価 {Yen(ev.cost)}/{T.unit}・お店に卸す値段の目安 {Yen(Math.Round(p.price * Factory.Wholesale))}・" + (ev.safe ? "<color=#7cc47c>安全基準OK</color>" : "<color=#e45a3d>安全基準NG</color>") +
                $"\n<size=11>{(ev.notes.Count > 0 ? string.Join("・", ev.notes) : "バランスの良いレシピです")}</size>\n<size=11>賞味期限の目安：製造から{ev.shelf}日（材料・作り方・包装で自動で決まります）</size>";
            float eh = Ui.TextH(et, w - 20, 13) + 14; Ui.Box(new Rect(x, y, w, eh), Ui.Hex("#1d140d"), Ui.Gold, 1); Ui.Text(new Rect(x + 10, y + 7, w - 20, eh - 10), et, 13, Ui.Ink); y += eh + 8;
            Ui.Text(new Rect(x, y, 100, 36), "改良のメモ", 12, Ui.Muted, TextAnchor.MiddleLeft, false); fNote = Field(new Rect(x + 90, y, w - 90, 36), fNote, "例：生地の水分量を変更"); y += 42;
            float b3 = (w - 12) / 3;
            if (Ui.Button(new Rect(x, y, b3, 42), "改良版を作る ¥20,000", 12)) { if (S.money < 20000) Toast("資金不足"); else { Factory.CloneVer(S, p, fNote); fNote = ""; FDone($"v{p.cur}を作りました（前の版と作った記録はそのまま残ります）"); } }
            if (Ui.Button(new Rect(x + b3 + 6, y, b3, 42), $"v{ver.v}を製品版に確定", 12, true, !ver.final && ev.safe)) { ver.final = true; FDone($"v{ver.v}を製品として決めました。工場で作れます"); }
            if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 42), "このバージョンで試食会", 12)) { fTasteP = p.id; fTasteV = ver.v; FTab("taste"); }
            return y + 50;
        }

        // ---- 商品開発をわかりやすく（fdev.js）----
        static readonly Dictionary<string, string> FdAx = new Dictionary<string, string> { { "taste", "味" }, { "aroma", "香り" }, { "texture", "食感" }, { "look", "見た目" }, { "volume", "量" } };
        static readonly (string k, int w)[] FdW = { ("taste", 35), ("texture", 25), ("aroma", 15), ("look", 15), ("volume", 10) };
        bool fdHowOpen;
        /// <summary>スライダーの下：ちょうどいい範囲（緑）と今の位置、ちょうどいい／少ない／多い、どの評価に効くか</summary>
        void FdBand(Rect r, double min, double max, double a, double b, double v, IEnumerable<string> ax)
        {
            Func<double, float> P = q => (float)Math.Max(0, Math.Min(1, (q - min) / Math.Max(1e-6, max - min)));
            var tr = new Rect(r.x, r.y, r.width, 6); Ui.Fill(tr, Ui.Hex("#170e07"));
            float pa = P(a), pb = P(b); Ui.Fill(new Rect(tr.x + tr.width * pa, tr.y, Math.Max(2, tr.width * (pb - pa)), 6), Ui.Hex("#6fbf45"));
            Ui.Fill(new Rect(tr.x + tr.width * P(v) - 2, tr.y - 3, 4, 12), Ui.Hex("#ffe2a0"));
            bool ok = v >= a && v <= b; string st = ok ? "ちょうどいい" : v < a ? "少ない" : "多い";
            var sr = new Rect(r.x, r.y + 9, 86, 17); Ui.Fill(sr, ok ? Ui.Hex("#2f5a1c") : Ui.Hex("#6a2a14"));
            Ui.Text(sr, st, 11, ok ? Ui.Hex("#c8f0a8") : Ui.Hex("#ffd0b8"), TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(r.x + 92, r.y + 9, r.width - 92, 17), string.Join("・", ax.Select(q => FdAx.TryGetValue(q, out var n) ? n : q)) + "に効く", 10, Ui.Muted, TextAnchor.MiddleLeft, false);
        }
        /// <summary>1つずつ、ちょうどいい範囲のまん中にしたら何点上がるか</summary>
        List<(string t, string sub, int g)> FdGains(State S, FProduct p, FVer ver)
        {
            var T = Factory.Tpl[p.tpl]; double k = ver.content / T.content; int b0 = Factory.EvalVer(S, p, ver).score; var o = new List<(string, string, int)>();
            for (int i = 0; i < T.ings.Count; i++)
            {
                var s = T.ings[i]; var vi = ver.ings[i]; double x0 = vi.g / k; if (x0 >= s.ideal[0] && x0 <= s.ideal[1]) continue;
                double old = vi.g; vi.g = Math.Round((s.ideal[0] + s.ideal[1]) / 2 * k * 10) / 10; int g = Factory.EvalVer(S, p, ver).score - b0; vi.g = old;
                string unit = Db.I(vi.id)?.unit == "ml" ? "ml" : "g";
                if (g > 0) o.Add(($"{Db.I(vi.id)?.name ?? s.k}を{(x0 < s.ideal[0] ? "増やす" : "減らす")}", $"ちょうどいい：{Factory.R1(s.ideal[0] * k)}〜{Factory.R1(s.ideal[1] * k)}{unit}", g));
            }
            foreach (var s in T.steps.Where(q => q.p != null))
            {
                double v = ver.@params[s.p.key]; if (v >= s.p.ideal[0] && v <= s.p.ideal[1]) continue;
                ver.@params[s.p.key] = Math.Round((s.p.ideal[0] + s.p.ideal[1]) / 2); int g = Factory.EvalVer(S, p, ver).score - b0; ver.@params[s.p.key] = v;
                bool temp = s.p.unit == "℃"; string dir = v < s.p.ideal[0] ? (temp ? "上げる" : "長くする") : (temp ? "下げる" : "短くする");
                if (g > 0) o.Add(($"{s.p.label}を{dir}", $"ちょうどいい：{Factory.Num(s.p.ideal[0])}〜{Factory.Num(s.p.ideal[1])}{s.p.unit}", g));
            }
            return o.OrderByDescending(q => q.Item3).ToList();
        }
        float FdTop(State S, FProduct p, FVer ver, Factory.Eval ev, float x, float y, float w)
        {
            Ui.Text(new Rect(x, y, 70, 40), "予測評価", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 66, y, 120, 40), $"{ev.score}<size=14>点</size>", 32, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + w - 220, y, 220, 40), ev.safe ? "安全基準OK" : "安全基準NG（直さないと作れない）", 12, ev.safe ? Ui.Ok : Ui.Hex("#e45a3d"), TextAnchor.MiddleRight, false);
            y += 44;
            foreach (var (k, wt) in FdW)
            {
                double v = ev.ax.TryGetValue(k, out var q) ? q : 0; int n = (int)Math.Round(v * 100);
                Ui.Text(new Rect(x, y, 80, 16), $"{FdAx[k]} <size=10><color=#9a8466>{wt}%</color></size>", 12, Ui.Ink, TextAnchor.MiddleLeft, false);
                var bar = new Rect(x + 82, y + 4, w - 82 - 34, 8); Ui.Fill(bar, Ui.Hex("#170e07"));
                Ui.Fill(new Rect(bar.x, bar.y, bar.width * Mathf.Min(1, (float)v), 8), n >= 90 ? Ui.Hex("#6fbf45") : n >= 75 ? Ui.Hex("#e0b040") : Ui.Hex("#d0603a"));
                Ui.Text(new Rect(x + w - 30, y, 30, 16), n.ToString(), 12, Ui.Ink, TextAnchor.MiddleRight, false);
                y += 19;
            }
            y += 6;
            var G = FdGains(S, p, ver);
            float gh = 30 + (G.Count == 0 ? 40 : Math.Min(4, G.Count) * 40);
            var gr = new Rect(x, y, w, gh); Ui.Box(gr, Ui.Hex("#2a1c10"), Ui.Hex("#e2b765"), 1.5f);
            Ui.Text(new Rect(x + 10, y + 4, w - 20, 22), G.Count > 0 ? "点を上げるには" : "レシピはちょうどいい範囲に入っています", 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
            float gy = y + 28;
            if (G.Count == 0) Ui.Text(new Rect(x + 10, gy, w - 20, 38), "このあとは、作るときに原材料の品質（★）・設備のレベル・工場スタッフの腕で点が上がります。", 12, Ui.Ink);
            foreach (var g in G.Take(4))
            {
                Ui.Text(new Rect(x + 10, gy, w - 90, 20), g.t, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + 10, gy + 19, w - 90, 17), g.sub, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + w - 80, gy, 70, 36), $"+{g.g}点", 15, Ui.Ok, TextAnchor.MiddleRight, false);
                gy += 40;
            }
            y += gh + 6;
            if (Ui.Button(new Rect(x, y, w, 34), (fdHowOpen ? "▴ " : "▾ ") + "いい商品を作るコツ", 13)) fdHowOpen = !fdHowOpen;
            y += 40;
            if (fdHowOpen)
            {
                string how = "1. 材料の量と工程（時間・温度）を、スライダーの下の緑の範囲に合わせます。外れるほど、その工程に関係する点（味・食感など）が下がります\n2. 評価の重さは 味35%・食感25%・香り15%・見た目15%・量10%。点への影響が大きい「味」「食感」から合わせましょう\n3. 安全基準（加熱の温度など）を満たさないと、製品にできません\n4. 包装を商品に合ったものにする・ブランドのロゴをつけると見た目が上がる\n5. 決めたら「製品版として確定」→試食会で本当の評判を確かめます。直したいときは「改良版」を作って比べましょう\n6. 実際に作るときは、原材料の品質（★）・設備のレベル・工場スタッフの腕でさらに上がります（予想は★3・設備Lv1のときの数字です）";
                float hh = Ui.TextH(how, w - 20, 12) + 12; Ui.Box(new Rect(x, y, w, hh), Ui.Hex("#1d140d"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1);
                Ui.Text(new Rect(x + 10, y + 6, w - 20, hh - 8), how, 12, Ui.Ink); y += hh + 8;
            }
            return y;
        }
        void FNewSheet()
        {
            Sheet("新商品のジャンル", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                foreach (var k in Factory.TplOrder.Where(k => !Factory.Tpl[k].orig).OrderBy(k => Factory.Tpl[k].cat, StringComparer.Ordinal))
                {
                    var T = Factory.Tpl[k]; bool lic = T.license != null && !Factory.HasLic(S, T.license); var kk = k;
                    y = FRow(x, y, w, $"{T.name}  <size=11><color=#ffe2a6>{T.cat}</color></size>{(lic ? "  <size=11><color=#e45a3d>要免許</color></size>" : "")}",
                        $"{T.cat}・{Factory.StoreN[T.store]}・必要設備：{string.Join("・", T.steps.Where(s => s.eq != null).Select(s => Factory.Eq[s.eq].name).Distinct())}",
                        B("開発する", () => { if (S.money < 50000) { Toast("資金不足"); return; } var np = Factory.NewProduct(S, kk); if (np == null) { Toast($"{Factory.Lic[T.license].name}が必要です（「設備管理」でとれます）"); return; } fSel = np.id; FDone($"「{np.name}」の開発を始めた"); FTab("dev"); }, true, true));
                }
                if (Ui.Button(new Rect(x, y + 4, w, 44), "閉じる", 15)) FTab("dev");
                return y + 56;
            });
        }
        void FOrigSheet()
        {
            Sheet("オリジナル料理を商品化", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                y = FNote(x, y, w, "料理の材料と分量をもとに、試作品のレシピを作ります。「商品開発」で分量・作り方・パッケージを整えて、試食会で感想を聞いてから、製品として決めましょう（開発費 ¥50,000）。") + 6;
                float fw = (w - 18) / 4; int i = 0;
                foreach (var f in Factory.Forms.Values) { if (Tab(new Rect(x + i * (fw + 6), y, fw, 36), f.name, fOrigForm == f.id, FitFont(f.name, fw, 13))) fOrigForm = f.id; i++; }
                y += 40; var F0 = Factory.Forms[fOrigForm]; y = FNote(x, y, w, $"{F0.name}：{Factory.StoreN[F0.store]}・賞味期限の目安{F0.shelf}日") + 6;
                var L = S.recipes.Where(rc => rc.drink == null && rc.ings.Count > 0).ToList();
                if (L.Count == 0) y = FNote(x, y, w, "保存したレシピがありません（料理を完成させて「レシピとして保存」しましょう）", 13, Ui.Ink);
                foreach (var rc in L)
                {
                    var rr = rc; y = FRow(x, y, w, $"{rc.name}（{rc.score}点）", string.Join("・", rc.ings.Take(5).Select(t => Db.I(t.id)?.name ?? t.id)),
                        B("試作を始める", () => { if (S.money < 50000) { Toast("資金不足"); return; } var p = Factory.ProductFromRecipe(S, rr, fOrigForm); if (p == null) { Toast("材料がわからないため、商品にできません"); return; } fSel = p.id; FDone($"「{p.name}」の試作を始めた"); FTab("dev"); }, true, true));
                }
                if (Ui.Button(new Rect(x, y + 4, w, 44), "閉じる", 15)) FTab("dev");
                return y + 56;
            });
        }

        // ---------- 製造管理 ----------
        float FProd(State S, float x, float y, float w)
        {
            var F = Factory.F(S); var fin = F.products.Where(p => p.versions.Any(v => v.final)).ToList();
            y = FHead(x, y, w, "製造ライン");
            foreach (var L in F.lines)
            {
                var b = L.batch; var p = b != null ? Factory.P(S, b.pid) : null; bool badS = L.status == "原材料不足" || L.status == "設備異常" || L.status == "品質異常" || L.status == "一時停止";
                y = FRow(x, y, w, $"{L.id}  <size=12><color={(L.status == "製造中" ? "#7cc47c" : badS ? "#e45a3d" : "#b9a88f")}>{L.status}</color></size>",
                    b != null ? $"{p.name} v{b.ver}・{b.qty}{Factory.Tpl[p.tpl].unit}・{Math.Round(b.prog * 100)}%・残り約{Math.Ceiling(b.mins * (1 - b.prog))}分" : (string.IsNullOrEmpty(L.msg) ? "仕事待ち" : L.msg));
            }
            y += 4; y = FHead(x, y, w, "製造を指示する");
            if (fin.Count == 0) y = FNote(x, y, w, "決まった製品がありません（「商品開発」で製品として決めましょう）", 13);
            else
            {
                var p = Factory.P(S, fJobP); if (p == null || !fin.Contains(p)) { p = fin[0]; fJobP = p.id; }
                var vers = p.versions.Where(v => v.final).ToList(); if (!vers.Any(v => v.v == fJobVer)) fJobVer = vers.Last().v;
                float hw = (w - 6) / 2;
                Chooser(x, y, hw, "商品", fin.Select(q => (q.id, q.name)).ToList(), p.id, v => fJobP = v);
                y = Chooser(x + hw + 6, y, hw, "バージョン", vers.Select(v => (v.v.ToString(), "v" + v.v)).ToList(), fJobVer.ToString(), v => fJobVer = int.Parse(v));
                Chooser(x, y, hw, "生産のしかた", new List<(string, string)> { ("reserve", "予約生産（数量指定）"), ("continuous", "連続生産") }, fJobMode, v => fJobMode = v);
                y = Chooser(x + hw + 6, y, hw, "優先度", Factory.Prio.Select(kv => (kv.Key, "優先度 " + kv.Value.n)).ToList(), fJobPrio, v => fJobPrio = v);
                Stepper(x, y, hw, "数量", fJobQty.ToString(), d => fJobQty = Math.Max(10, fJobQty + d));
                y = Stepper(x + hw + 6, y, hw, "開始（何時間後・0ですぐ）", fJobHours == 0 ? "すぐ" : $"{fJobHours}時間後", d => fJobHours = Math.Max(0, fJobHours + Math.Sign(d) * (Math.Abs(d) >= 100 ? 6 : 1)));
                if (Ui.Button(new Rect(x, y, w, 42), "指示する", 15, true))
                {
                    var j = new FJob { id = Factory.NewId(S, "J"), pid = p.id, ver = fJobVer, mode = fJobMode, qty = fJobQty, done = 0, day = S.day, status = "waiting", prio = fJobPrio };
                    if (fJobHours > 0) { j.startAt = Factory.NowT(S) + fJobHours * 60; j.status = "reserved"; }
                    F.jobs.Add(j); Factory.Tick(S, false); FDone("製造を指示した");
                }
                y += 46; y = FNote(x, y, w, "工場は24時間、自動で動きます。材料と設備がそろうと、作りはじめます。いっぺんに作れる数が足りないときは、優先度の高いものから作ります。", 11) + 6;
            }
            y = FHead(x, y, w, "製造指示");
            var jobs = F.jobs.Where(j => j.status != "done" || j.day >= S.day - 1).ToList(); jobs = jobs.Skip(Math.Max(0, jobs.Count - 20)).Reverse().ToList();
            if (jobs.Count == 0) y = FNote(x, y, w, "指示はありません", 13);
            foreach (var j in jobs)
            {
                var p = Factory.P(S, j.pid); if (p == null) continue; var T = Factory.Tpl[p.tpl]; var jj = j;
                string md = j.mode == "reserve" ? "予約" : j.mode == "continuous" ? "連続" : "予定"; string st = j.status == "waiting" ? "待機" : j.status == "running" ? "製造中" : j.status == "done" ? "完了" : j.status == "stopped" ? "停止" : j.status == "reserved" ? "予約中" : j.status;
                string sub = (j.mode == "continuous" ? $"累計 {j.done}{T.unit}" : $"生産予定 {j.qty}・完成 {j.done}・進捗 {Math.Round(j.done * 100.0 / Math.Max(1, j.qty))}%") + (j.due.HasValue ? $"・納期 {j.due}日目" : "") + (j.startAt.HasValue && j.startAt > Factory.NowT(S) ? $"・{Math.Ceiling((j.startAt.Value - Factory.NowT(S)) / 60)}時間後に開始" : "") + (!string.IsNullOrEmpty(j.block) ? $"\n<color=#e8b04a>{j.block}</color>" : "");
                var btns = new List<(string, bool, bool, Action)> { B("優先度 " + Factory.Prio[j.prio ?? "mid"].n, () => { var ks = Factory.Prio.Keys.ToList(); jj.prio = ks[(ks.IndexOf(jj.prio ?? "mid") + 1) % ks.Count]; FDone("優先度を変更"); }) };
                if (j.status != "done") btns.Add(B(j.status == "stopped" ? "再開" : "停止", () => { jj.status = jj.status == "stopped" ? "waiting" : "stopped"; FDone(); }));
                btns.Add(B("削除", () => { F.jobs.Remove(jj); FDone(); }));
                y = FRow(x, y, w, $"{p.name} v{(j.ver != 0 ? j.ver : Factory.CurVer(p).v)}  <size=11><color=#ffe2a6>{md}・{st}</color></size>", sub, btns.ToArray());
            }
            y += 4; y = FHead(x, y, w, "スケジュール生産（曜日ごと）");
            for (int i = 0; i < 7; i++)
            {
                int ii = i; var L = F.sched[i];
                string sub = L.Count > 0 ? string.Join("・", L.Select(it => it.pid == "maint" ? "設備メンテナンス" : $"{Factory.PName(Factory.P(S, it.pid))} {it.qty}")) : "—";
                var btns = new List<(string, bool, bool, Action)>();
                if (fin.Count > 0) btns.Add(B("＋追加", () => { L.Add(new FSched { pid = fJobP ?? fin[0].id, qty = Math.Max(10, fJobQty) }); FDone("上で選んだ商品と数量を追加した"); }));
                btns.Add(B("メンテ", () => { L.Add(new FSched { pid = "maint" }); FDone(); }));
                if (L.Count > 0) btns.Add(B("最後を消す", () => { L.RemoveAt(L.Count - 1); FDone(); }));
                y = FRow(x, y, w, $"{Week[i]}曜日", sub, btns.ToArray());
            }
            y += 4; y = FHead(x, y, w, "在庫連動の自動生産");
            if (fin.Count == 0) y = FNote(x, y, w, "確定した商品がありません", 13);
            foreach (var p in fin)
            {
                var a = p.auto ?? (p.auto = new FAuto { on = false }); int stock = F.wh.Where(l => l.pid == p.id).Sum(l => l.qty); var pp = p;
                Ui.Text(new Rect(x, y, w, 22), $"{p.name}  <size=11><color=#b9a88f>在庫{stock}</color></size>", 14, Ui.Ink, TextAnchor.MiddleLeft, false); y += 22;
                float hw = (w - 12) / 3;
                Stepper(x, y, hw, "最低在庫", a.min.ToString(), d => { a.min = Math.Max(0, a.min + d); State.Save(); });
                Stepper(x + hw + 6, y, hw, "自動で作る数", a.qty.ToString(), d => { a.qty = Math.Max(10, a.qty + d); State.Save(); });
                if (Tab(new Rect(x + (hw + 6) * 2, y + 18, hw, 34), a.on ? "自動補充ON" : "OFF", a.on, 13)) { a.on = !a.on; Factory.Tick(S, false); FDone(a.on ? "自動補充をONにした" : "自動補充をOFF"); }
                y += 60;
            }
            return y;
        }

        // ---------- 設備管理 ----------
        float FEq(State S, float x, float y, float w)
        {
            var F = Factory.F(S); int used = F.eq.Count, slots = Factory.Sizes.First(z => z.k == F.size).slots; int ni = Factory.Sizes.FindIndex(z => z.k == F.size) + 1;
            y = FHead(x, y, w, "許可・免許");
            foreach (var L in Factory.Lic.Values)
            {
                var LL = L; y = FRow(x, y, w, L.name, L.note, F.lic.ContainsKey(L.id) ? B("取得済み", () => { }, false) : B($"申請 {Yen(L.price)}", () =>
                {
                    if (Factory.EqLv(S, "hygiene") == 0) { Toast("衛生管理設備が必要です"); return; } if (S.money < LL.price) { Toast("資金不足"); return; }
                    Factory.Spend(S, "capex", LL.price); F.lic[LL.id] = S.day; Factory.Log(S, $"{LL.name}を取得"); FDone($"{LL.name}を取得した");
                }, true, true));
            }
            y = FNote(x, y, w, $"設備は買うと自動で置かれます。置ける数 {used}/{slots}。設備を強化するとラインが増えます（強化3段ごとに1本）。") + 4;
            if (ni < Factory.Sizes.Count)
            {
                var nz = Factory.Sizes[ni]; int c = nz.price - Factory.Sizes[ni - 1].price;
                if (Ui.Button(new Rect(x, y, w, 40), $"工場を{nz.name}に拡張（{Yen(c)}）", 14)) { if (S.money < c) Toast("資金不足"); else { Factory.Spend(S, "capex", c); F.size = nz.k; Factory.EnsureLines(S); FDone($"{nz.name}に拡張！ライン{nz.lines}本"); } }
                y += 46;
            }
            foreach (var zn in Factory.Zones)
            {
                y = FHead(x, y, w, zn);
                foreach (var e in Factory.Eq.Values.Where(e => e.zone == zn))
                {
                    F.eq.TryGetValue(e.id, out var o); var k = e.id;
                    string sub = (e.speed < 999 ? $"処理 {e.speed}/時" : e.note) + $"・電力{e.power}・維持費{Yen(e.upkeep)}/日" + (o != null ? $"・状態 {Math.Round(o.cond * 100)}%" : "");
                    var btns = new List<(string, bool, bool, Action)>();
                    if (o == null) btns.Add(B($"購入 {Yen(e.price)}", () => { if (S.money < e.price) { Toast("資金不足"); return; } Factory.Spend(S, "capex", e.price); F.eq[k] = new FEq(); Factory.Log(S, $"{e.name}を入れました（自動で置かれます）"); FDone($"{e.name}を導入した"); }, used < slots, true));
                    else
                    {
                        if (o.broken || o.cond < .95) { int rc = (int)Math.Round(e.price * (o.broken ? .08 : .02)); btns.Add(B($"{(o.broken ? "修理" : "点検")} {Yen(rc)}", () => { if (S.money < rc) { Toast("資金不足"); return; } Factory.Spend(S, "upkeep", rc); o.cond = 1; o.broken = false; FDone($"{e.name}を整備した"); })); }
                        if (o.lv < 3) { int uc = (int)Math.Round(e.price * .7 * o.lv); btns.Add(B($"強化 {Yen(uc)}", () => { if (S.money < uc) { Toast("資金不足"); return; } Factory.Spend(S, "capex", uc); o.lv++; o.cond = 1; Factory.EnsureLines(S); FDone($"{e.name}をLv{o.lv}に強化"); })); }
                        else btns.Add(B("最大", () => { }, false));
                    }
                    y = FRow(x, y, w, e.name + (o != null ? $" Lv{o.lv}" : "") + (o != null && o.broken ? "  <color=#e45a3d>故障</color>" : ""), sub, btns.ToArray());
                }
            }
            return y;
        }

        // ---------- 品質管理 ----------
        float FQc(State S, float x, float y, float w)
        {
            var F = Factory.F(S);
            y = FNote(x, y, w, "作るたびに、品質と安全を記録します。安全の基準に届かなかったものは分けておかれ、値下げしても売れません。" + (Factory.EqLv(S, "qc") != 0 ? "" : "<color=#e8b04a>品質管理設備がないため不良の見逃しが多めです。</color>") + (Factory.EqLv(S, "hygiene") != 0 ? "" : "<color=#e8b04a>衛生管理設備がありません。</color>")) + 4;
            y = FHead(x, y, w, "売らずに分けているもの・不良品");
            if (F.quarantine.Count == 0) y = FNote(x, y, w, "ありません", 13);
            for (int i = 0; i < F.quarantine.Count; i++)
            {
                var q = F.quarantine[i]; var btns = new List<(string, bool, bool, Action)>();
                if (q.rework > 0) btns.Add(B($"再加工 {Yen(q.rework * 30)}", () =>
                {
                    int c = q.rework * 30; if (S.money < c) { Toast("資金不足"); return; } Factory.Spend(S, "pack", c); var p = Factory.P(S, q.pid); var T = Factory.Tpl[p.tpl];
                    var rk = new[] { "S", "A", "B", "C" }; int ix = Array.IndexOf(rk, q.rank); string r = ix < 0 ? "A" : rk[Math.Min(3, ix + 1)];
                    F.wh.Add(new FWh { lot = q.lot + "R", pid = q.pid, ver = q.ver, qty = q.rework, rank = r, made = S.day, store = T.store, pack = Factory.CurVer(p, q.ver).pack.type, fresh = 95 }); q.rework = 0; if (q.rej == 0) F.quarantine.Remove(q); FDone("包装をやり直して倉庫へ");
                }));
                btns.Add(B("廃棄", () => { F.quarantine.Remove(q); FDone("廃棄した"); }));
                y = FRow(x, y, w, $"{Factory.PName(Factory.P(S, q.pid))} ロット{q.lot}  " + (q.@unsafe ? "<color=#e45a3d>安全基準NG</color>" : $"<color=#e8b04a>{q.rank}</color>"), $"不良 {q.rej}・再加工可 {q.rework}" + (q.why != null ? "・" + q.why : ""), btns.ToArray());
            }
            y = FHead(x, y, w, "作った記録（どの材料をいつ使ったか）");
            if (F.batches.Count == 0) y = FNote(x, y, w, "まだ製造していません", 13);
            foreach (var b in F.batches.Take(30))
            {
                var p = Factory.P(S, b.pid); bool open = fQcOpen == b.id; var bb = b;
                string badge = (b.safe ? (Factory.RankVal(b.rank) >= 3 ? $"<color=#7cc47c>{b.rank}</color>" : b.rank) : "<color=#e45a3d>不合格</color>") + (b.recalled != null ? "  <color=#e45a3d>リコール済</color>" : b.alert != null ? "  <color=#e8b04a>苦情あり</color>" : "") + (b.exp.HasValue ? $"  <size=11>賞味期限 {b.exp}日目</size>" : "");
                string sub = $"{b.made}日目・{b.line}・製造{b.produced}＝合格{b.accepted}＋不良{b.rejected}＋再加工待ち{b.rework}・原料★{Factory.Num(b.q)}・品質{b.score}点";
                if (open) sub += "\n" + string.Join("\n", b.recs.Select(r => $"{r.step}（{r.eq}{(r.temp != "" ? "・" + r.temp : "")}）：<color={(r.bad ? "#e8b04a" : "#7cc47c")}>{r.ok}</color>")) + $"\n担当：{b.staff}\n原材料ロット：" + string.Join("、", b.lots.Select(l => $"{Db.I(l.id)?.name ?? l.id} {Factory.R1(l.amt)}" + (l.src != null ? $"（{l.src.breed} {l.src.no}{(l.src.origin != null ? "・" + l.src.origin : "")}）" : "")));
                var btns = new List<(string, bool, bool, Action)> { B(open ? "閉じる" : "詳細", () => fQcOpen = open ? null : bb.id) };
                if (b.recalled == null) btns.Add(B("リコール", () => Ask($"ロット{bb.id}をリコールしますか？（売るのをやめて回収します。お金がかかり、ブランドの信頼が下がります）", "リコールする", () => { var e = Factory.RecallLot(S, bb.id); if (e != null) Toast(e); else FDone("リコールを実施した"); })));
                y = FRow(x, y, w, $"{Factory.PName(p)} v{b.ver}・ロット{b.id}  {badge}", sub, btns.ToArray());
            }
            return y;
        }

        // ---------- パッケージ ----------
        static readonly (string v, string n)[] FIll = { ("", "なし"), ("葉", "葉"), ("きらめき", "きらめき"), ("炎", "炎"), ("冷凍", "雪の結晶"), ("花", "花"), ("王冠", "王冠"), ("四つ葉", "四つ葉") };
        float FPackage(State S, FProduct p, FVer ver, Rect r)
        {
            var d = p.design; var B0 = Factory.F(S).brands.FirstOrDefault(b => b.id == p.brand); var T = Factory.Tpl[p.tpl];
            bool round = ver.pack.type == "can" || ver.pack.type == "bottle" || ver.pack.type == "pet" || ver.pack.type == "cup";
            var body = round ? new Rect(r.x + r.width * .12f, r.y, r.width * .76f, r.height) : r;
            Ui.Box(body, FCol(d.bg), FCol(d.accent), 3);
            var br = new Rect(body.x + 8, body.y + 8, body.width - 16, 24); Ui.Fill(br, FCol(B0 != null ? B0.color : d.accent)); Ui.Text(br, B0 != null ? (B0.logo ?? "") + " " + B0.name : "", 12, Color.white, TextAnchor.MiddleCenter, false, false);
            float ny = d.layout == "middle" ? body.y + body.height * .42f : d.layout == "bottom" ? body.yMax - 70 : body.y + 36;
            int fs = (int)(17 * d.size); Ui.Text(new Rect(body.x + 6, ny, body.width - 12, fs + 14), p.name, Mathf.Min(fs, FitFont(p.name, body.width - 12, fs)), FCol(d.fg), TextAnchor.MiddleCenter, false, false);
            var im = !string.IsNullOrEmpty(d.img) ? Img.Spr(d.img) : null; float iy = d.layout == "top" ? ny + fs + 16 : body.y + 40; float ih = body.height * .38f;
            if (d.layout == "middle") iy = body.y + 36; if (d.layout == "bottom") iy = body.y + 40;
            if (im != null) Ui.Fit(new Rect(body.x + body.width * .2f, iy, body.width * .6f, ih), im);
            if (!string.IsNullOrEmpty(d.illust)) Ui.Text(new Rect(body.x + 6, iy, body.width - 12, 18), "＊" + d.illust + "＊", 11, FCol(d.accent), TextAnchor.UpperRight, false, false);
            if (!string.IsNullOrEmpty(d.logo)) { var lr = new Rect(body.x + 10, body.yMax - 48, body.width - 20, 22); Ui.Box(lr, FCol(d.accent), FCol(d.accent), 1); Ui.Text(lr, d.logo, FitFont(d.logo, lr.width, 12), Color.white, TextAnchor.MiddleCenter, false, false); }
            Ui.Text(new Rect(body.x + 6, body.yMax - 24, body.width - 12, 20), $"内容量 {ver.content * ver.pack.n}g" + (ver.pack.n > 1 ? $"（{ver.pack.n}個入）" : ""), 10, FCol(d.fg), TextAnchor.MiddleCenter, false, false);
            return r.yMax;
        }
        float FPack(State S, float x, float y, float w)
        {
            var F = Factory.F(S); var p = FPick(S, x, ref y, w); if (p == null) return FNote(x, y, w, "商品がありません", 13);
            var ver = Factory.CurVer(p); var d = p.design; var T = Factory.Tpl[p.tpl]; bool ed = !ver.final;
            float pw = w * .45f; FPackage(S, p, ver, new Rect(x, y, pw, pw * 1.35f));
            var B0 = F.brands.FirstOrDefault(b => b.id == p.brand);
            string label = $"<b>名称</b> {T.name}\n<b>原材料名</b> {string.Join("、", ver.ings.Where(v => v.g > 0).OrderByDescending(v => v.g).Select(v => Db.I(v.id)?.name ?? v.id))}\n<b>内容量</b> {ver.content * ver.pack.n}g\n<b>保存方法</b> {Factory.StoreN[T.store]}{(T.store == "room" ? "（直射日光・高温多湿を避ける）" : T.store == "fridge" ? "（10℃以下）" : "（-18℃以下）")}\n<b>賞味期限</b> 製造日から{Factory.ShelfDays(p, ver)}日\n<b>包装</b> {Factory.Pack[ver.pack.type].name}・{Factory.Mat[ver.pack.mat].name}・{Factory.Seal[ver.pack.seal].name}\n<b>製造者</b> {(B0 != null ? B0.name : F.name)}";
            float lh = Mathf.Max(pw * 1.35f, Ui.TextH(label, w - pw - 22, 11) + 12); Ui.Box(new Rect(x + pw + 8, y, w - pw - 8, lh), Color.white, Ui.Hex("#555555"), 1); Ui.Text(new Rect(x + pw + 14, y + 6, w - pw - 20, lh - 10), label, 11, Ui.Hex("#222222"), TextAnchor.UpperLeft, true, false);
            y += lh + 10;
            y = FHead(x, y, w, $"容器・包装（v{ver.v}{(ver.final ? "：確定済みのため改良版で変更" : "")}）");
            float hw = (w - 6) / 2;
            Chooser(x, y, hw, "容器", Factory.Pack.Values.Select(k => (k.id, k.name + (T.packs.Contains(k.id) ? "" : "（不向き）"))).ToList(), ver.pack.type, v => { ver.pack.type = v; State.Save(); }, ed);
            y = Chooser(x + hw + 6, y, hw, "素材", Factory.Mat.Select(kv => (kv.Key, kv.Value.name)).ToList(), ver.pack.mat, v => { ver.pack.mat = v; State.Save(); }, ed);
            Chooser(x, y, hw, "密封", Factory.Seal.Select(kv => (kv.Key, kv.Value.name)).ToList(), ver.pack.seal, v => { ver.pack.seal = v; State.Save(); }, ed);
            y = Stepper(x + hw + 6, y, hw, "個包装数", ver.pack.n.ToString(), dd => { if (ed) { ver.pack.n = Math.Max(1, Math.Min(12, ver.pack.n + Math.Sign(dd))); State.Save(); } }, 1, 0);
            var pk = Factory.Pack[ver.pack.type];
            y = FNote(x, y, w, $"包装原価 {Yen(Factory.PackCost(ver))}/個・倉庫の場所 ×{Factory.Num(pk.vol)}・破損率 {(pk.brk * 100):0.0}%・保存性 ×{Factory.R1(pk.keep * Factory.Seal[ver.pack.seal].keep)}" + (pk.filler ? "・充填機が必要" : "")) + 8;
            y = FHead(x, y, w, "デザイン（自由に変更できます）");
            foreach (var (lab, get, set) in new (string, Func<string>, Action<string>)[] { ("背景色", () => d.bg, v => d.bg = v), ("文字色", () => d.fg, v => d.fg = v), ("アクセント", () => d.accent, v => d.accent = v) })
            {
                Ui.Text(new Rect(x, y, 80, 30), lab, 12, Ui.Muted, TextAnchor.MiddleLeft, false); float sw = (w - 84) / FPalette.Length;
                for (int i = 0; i < FPalette.Length; i++) { var sr = new Rect(x + 84 + i * sw, y + 2, sw - 3, 26); Ui.Box(sr, FCol(FPalette[i]), get() == FPalette[i] ? Ui.Gold2 : Ui.Hex("#444444"), get() == FPalette[i] ? 2.5f : 1); var c = FPalette[i]; if (Ui.Hit(sr)) { set(c); State.Save(); } }
                y += 34;
            }
            Chooser(x, y, hw, "フォント", new List<(string, string)> { ("serif", "明朝・高級"), ("round", "丸ゴシック・やさしい"), ("gothic", "ゴシック・シンプル") }, d.font, v => { d.font = v; State.Save(); });
            y = Chooser(x + hw + 6, y, hw, "配置", new List<(string, string)> { ("top", "商品名を上"), ("middle", "商品名を中央"), ("bottom", "商品名を下") }, d.layout, v => { d.layout = v; State.Save(); });
            var sprs = new List<string> { T.spr }.Concat(ver.ings.Select(v => Db.IngSpr.TryGetValue(v.id, out var s) ? s : null)).Where(s => s != null && Img.Spr(s) != null).Distinct().ToList();
            Chooser(x, y, hw, "商品画像", new List<(string, string)> { ("", "なし") }.Concat(sprs.Select(s => (s, s))).ToList(), d.img ?? "", v => { d.img = v; State.Save(); });
            y = Chooser(x + hw + 6, y, hw, "飾り", FIll.ToList(), d.illust ?? "", v => { d.illust = v; State.Save(); });
            Ui.Text(new Rect(x, y, w, 18), $"文字サイズ ×{Factory.Num(d.size)}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            float sz = GUI.HorizontalSlider(new Rect(x, y + 22, w, 20), (float)d.size, .6f, 1.6f); if (Math.Abs(sz - d.size) > .04) { d.size = Math.Round(sz * 10) / 10; State.Save(); }
            y += 46;
            Ui.Text(new Rect(x, y, 130, 36), "ロゴ・キャッチコピー", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            var lg = Field(new Rect(x + 130, y, w - 130, 36), d.logo ?? "", "例：国産牛100%"); if (lg != (d.logo ?? "")) { d.logo = lg.Length > 20 ? lg.Substring(0, 20) : lg; State.Save(); }
            return y + 44;
        }

        // ---------- ブランド ----------
        float FBrandT(State S, float x, float y, float w)
        {
            var F = Factory.F(S);
            if (Ui.Button(new Rect(x, y, w, 40), "ブランドを作る", 14, true)) FBrandEdit(null);
            y += 48;
            foreach (var Bd in F.brands)
            {
                var b = Bd; int items = F.products.Count(p => p.brand == b.id);
                var r = new Rect(x, y, w, 170); Ui.Box(r, Ui.Hex("#2a1c12"), Ui.Gold, 1.2f);
                var lr = new Rect(x + 10, y + 10, 44, 44); Ui.Fill(lr, FCol(b.color)); Ui.Text(lr, b.logo ?? "★", 18, Color.white, TextAnchor.MiddleCenter, false, false);
                Ui.Text(new Rect(x + 62, y + 8, w - 150, 26), b.name, 17, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + 62, y + 32, w - 150, 20), $"{b.concept}・対象：{b.target}・商品{items}", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + w - 80, y + 12, 70, 34), "編集", 13)) FBrandEdit(b);
                var stats = new[] { ("知名度", b.aware, Ui.Gold2), ("信頼度", b.trust, Ui.Ok), ("人気度", b.pop, Ui.Hex("#f0a0b0")) }; float sy = y + 60;
                foreach (var (n, v, c) in stats) { Ui.Text(new Rect(x + 12, sy, 60, 18), n, 12, Ui.Muted, TextAnchor.MiddleLeft, false); FBar(new Rect(x + 72, sy + 6, w * .35f, 7), v, 100, c); Ui.Text(new Rect(x + 80 + w * .35f, sy, 50, 18), $"{Math.Round(v)}", 12, Ui.Ink, TextAnchor.MiddleLeft, false); sy += 20; }
                Ui.Text(new Rect(x + w * .62f, y + 60, w * .36f, 60), $"リピーター率 {Math.Round(b.repeat)}%\n売上 {Yen(b.sales)}", 12, Ui.Ink);
                float bw = (w - 26) / 2;
                foreach (var (i, c, n) in new[] { (0, 200000, "宣伝（チラシ）"), (1, 1000000, "宣伝（CM）") })
                    if (Ui.Button(new Rect(x + 10 + i * (bw + 6), y + 124, bw, 38), $"{n} {Yen(c)}", 12)) { if (S.money < c) Toast("資金不足"); else { Factory.Spend(S, "ads", c); b.aware = Math.Min(100, Math.Max(0, b.aware + (c >= 1000000 ? 12 : 3) * (1 - b.aware / 120))); FDone($"{b.name}の宣伝をした（知名度アップ）"); } }
                y += 176;
            }
            return y;
        }
        void FBrandEdit(FBrand b0, Action back = null)
        {
            var o = b0 != null ? Ser.Clone(b0) : new FBrand { name = "", logo = "★", color = "#2c6e49", concept = "家庭的", target = "ファミリー", aware = 3, trust = 30, pop = 5, repeat = 10 };
            Sheet(b0 != null ? "ブランドを編集" : "新しいブランド", r =>
            {
                var S = State.S; var F = Factory.F(S); float x = r.x, w = r.width, y = 0;
                Ui.Text(new Rect(x, y, 80, 36), "名前", 12, Ui.Muted, TextAnchor.MiddleLeft, false); o.name = Field(new Rect(x + 80, y, w - 80, 36), o.name, "ブランド名"); if (o.name.Length > 20) o.name = o.name.Substring(0, 20); y += 42;
                Ui.Text(new Rect(x, y, 80, 36), "ロゴ（文字）", 12, Ui.Muted, TextAnchor.MiddleLeft, false); o.logo = Field(new Rect(x + 80, y, w - 80, 36), o.logo, "★"); if (o.logo.Length > 4) o.logo = o.logo.Substring(0, 4); y += 42;
                Ui.Text(new Rect(x, y, 80, 30), "カラー", 12, Ui.Muted, TextAnchor.MiddleLeft, false); float sw = (w - 84) / FPalette.Length;
                for (int i = 0; i < FPalette.Length; i++) { var sr = new Rect(x + 84 + i * sw, y + 2, sw - 3, 26); Ui.Box(sr, FCol(FPalette[i]), o.color == FPalette[i] ? Ui.Gold2 : Ui.Hex("#444444"), o.color == FPalette[i] ? 2.5f : 1); var c = FPalette[i]; if (Ui.Hit(sr)) o.color = c; }
                y += 36; float hw = (w - 6) / 2;
                Chooser(x, y, hw, "コンセプト", new[] { "高級", "手軽", "健康", "家庭的", "本格", "こだわり" }.Select(v => (v, v)).ToList(), o.concept, v => o.concept = v);
                y = Chooser(x + hw + 6, y, hw, "対象顧客", new[] { "ファミリー", "単身者", "高齢者", "若者", "富裕層", "飲食店" }.Select(v => (v, v)).ToList(), o.target, v => o.target = v);
                if (Ui.Button(new Rect(x, y + 4, hw, 44), "やめる", 15)) (back ?? (() => FTab("brand")))();
                if (Ui.Button(new Rect(x + hw + 6, y + 4, hw, 44), "保存", 15, true))
                {
                    if (string.IsNullOrEmpty(o.name)) o.name = "新ブランド";
                    if (b0 != null) { b0.name = o.name; b0.logo = o.logo; b0.color = o.color; b0.concept = o.concept; b0.target = o.target; } else { o.id = Factory.NewId(S, "BR"); F.brands.Add(o); }
                    FDone("ブランドを保存した"); (back ?? (() => FTab("brand")))();
                }
                return y + 56;
            });
        }

        // ---------- 在庫管理 ----------
        float FStock(State S, float x, float y, float w)
        {
            var F = Factory.F(S);
            var po = F.po.Where(o => o.done == null).ToList();
            if (po.Count > 0) { y = FHead(x, y, w, "発注中"); foreach (var o in po) y = FNote(x, y, w, $"{Db.I(o.id)?.name} {Factory.Num(o.amt)}{Db.I(o.id)?.unit}・{Factory.Sup[o.sup].name}・{Math.Max(0, Math.Ceiling((o.arrive - Factory.NowT(S)) / 60))}時間後に納品", 12, Ui.Ink); y += 6; }
            y = FHead(x, y, w, "原材料");
            y = FNote(x, y, w, "商品に使う材料です。業者に注文するか、冷蔵庫・牧場・農場・養殖場でとったものを運び入れられます（どこでとれたかも記録されます）。", 11) + 4;
            var used = F.products.SelectMany(p => p.versions.SelectMany(v => v.ings.Select(i => i.id))).Where(id => Db.I(id) != null && !Db.I(id).free).Distinct().ToList();
            if (used.Count == 0) y = FNote(x, y, w, "商品を開発すると必要な原材料が表示されます", 13);
            foreach (var id in used)
            {
                var I = Db.I(id); var L = F.raw.TryGetValue(id, out var rl) ? rl : new List<FRaw>(); double inv = S.inv.Where(l => l.id == id && l.dish == null && !Parts.Held(l)).Sum(l => l.amt); bool g = I.unit == "g" || I.unit == "ml";
                F.procure.TryGetValue(id, out var pc); var iid = id;
                var btns = new List<(string, bool, bool, Action)> { B(pc != null && pc.on ? $"自動 {Factory.Num(pc.min)}未満" : "自動仕入れ", () => FProcureSheet(iid)), B("発注", () => FOrderRawSheet(iid)) };
                if (inv > 0) btns.Add(B("冷蔵庫から搬入", () =>
                {
                    var lots = S.inv.Where(l => l.id == iid && l.dish == null && !Parts.Held(l)).ToList(); double n = 0;
                    foreach (var l in lots) { Factory.RawAdd(S, iid, l.amt, l.q, l.ind, l.fresh); n += l.amt; }
                    S.inv.RemoveAll(l => lots.Contains(l)); FDone($"{I.name} {Factory.R1(n)}{I.unit}を工場に運び入れました（どこでとれたかも記録されます）");
                }));
                y = FRow(x, y, w, $"{I.name}  <b>{Factory.R1(Factory.RawAmt(S, id))}{I.unit}</b>", $"{L.Count}ロット{(L.Any(l => l.src != null) ? "（自分のところでとれたもの）" : "")}・卸値 {Yen(Factory.RawPrice(id) * (g ? 1000 : 1))}/{(I.unit == "g" ? "kg" : I.unit == "ml" ? "L" : I.unit)}・在庫{Factory.R1(inv)}{I.unit}\n{Factory.SupplyHint(S, id)}", btns.ToArray());
            }
            y = FHead(x, y, w, "完成品倉庫");
            y = FNote(x, y, w, "倉庫にはいくらでも入ります。賞味期限が切れたものは、自動で分けておかれます。", 11) + 4;
            foreach (var t in new[] { "room", "fridge", "freezer" })
            {
                Ui.Text(new Rect(x, y, w, 22), $"{Factory.StoreN[t]}倉庫  <size=11><color=#b9a88f>使用 {Math.Round(Factory.WhUse(S, t))}</color></size>", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;
                var L = F.wh.Where(l => l.store == t).ToList(); if (L.Count == 0) y = FNote(x, y, w, "空", 12);
                foreach (var l in L) { var p = Factory.P(S, l.pid); var ll = l; y = FRow(x, y, w, $"{Factory.PName(p)} v{l.ver}・ロット{l.lot}  <color=#ffe2a6>{l.rank}</color>", $"{l.qty}{Factory.Tpl[p.tpl].unit}・{l.made}日目製造・鮮度{Math.Round(l.fresh)}" + (l.exp.HasValue ? $"・賞味期限 {l.exp}日目" : ""), B("レストランへ回す", () => FToKitchenSheet(ll))); }
            }
            y = FHead(x, y, w, "在庫の状態");
            y = FNote(x, y, w, $"原材料 {F.raw.Values.Sum(L => L.Count)}ロット・製造中 {F.lines.Where(L => L.batch != null).Sum(L => L.batch.qty)}・完成品 {F.wh.Sum(l => l.qty)}・出荷待ち {F.orders.Where(o => o.status == "accepted").Sum(o => o.qty)}（注文分）・配送中 {F.deliveries.Where(d => d.status == "shipping").Sum(d => d.qty)}・分けている品 {F.quarantine.Sum(q => q.rej + q.rework)}", 13, Ui.Ink);
            return y;
        }
        void FOrderRawSheet(string id)
        {
            var I = Db.I(id); bool g = I.unit == "g" || I.unit == "ml"; int per = g ? 1000 : 1;
            Sheet($"{I.name}を発注", r =>
            {
                var S = State.S; var F = Factory.F(S); float x = r.x, w = r.width, y = 0;
                y = FNote(x, y, w, $"一般食材卸から発注します（品質★3・すぐ届く）。在庫 {Factory.R1(Factory.RawAmt(S, id))}{I.unit}・所持金 {Yen(S.money)}", 13, Ui.Ink) + 6;
                foreach (var n in g ? new[] { 5, 20, 50, 100 } : new[] { 50, 100, 300, 1000 })
                {
                    double amt = n * per; int c = (int)Math.Round(Factory.RawPrice(id) * amt, MidpointRounding.AwayFromZero);
                    y = FRow(x, y, w, $"{n}{(I.unit == "g" ? "kg" : I.unit == "ml" ? "L" : I.unit)}", Yen(c), B("発注", () => { if (S.money < c) { Toast("資金不足"); return; } S.money -= c; F.fin["raw"] = (F.fin.TryGetValue("raw", out var v) ? v : 0) + c; Factory.RawAdd(S, id, amt, 3, null); FDone($"{I.name}を発注（{Yen(c)}）"); }, true, true));
                }
                if (Ui.Button(new Rect(x, y + 4, w, 44), "もどる", 15)) FTab("stock");
                return y + 56;
            });
        }
        void FProcureSheet(string id)
        {
            var I = Db.I(id); bool g = I.unit == "g" || I.unit == "ml"; var S0 = State.S; var F0 = Factory.F(S0);
            var c0 = F0.procure.TryGetValue(id, out var pc) ? Ser.Clone(pc) : new FProc { on = false, min = g ? 5000 : 50, qty = g ? 20000 : 200, sup = "general" };
            Sheet($"自動仕入れ：{I.name}", r =>
            {
                var S = State.S; var F = Factory.F(S); float x = r.x, w = r.width, y = 0; float hw = (w - 6) / 2; int st = g ? 1000 : 10;
                Stepper(x, y, hw, $"最低在庫（{I.unit}）", Factory.Num(c0.min), d => c0.min = Math.Max(0, c0.min + Math.Sign(d) * (Math.Abs(d) >= 100 ? st * 10 : st)));
                y = Stepper(x + hw + 6, y, hw, $"発注数量（{I.unit}）", Factory.Num(c0.qty), d => c0.qty = Math.Max(st, c0.qty + Math.Sign(d) * (Math.Abs(d) >= 100 ? st * 10 : st)));
                y = Chooser(x, y, w, "仕入れ先", Factory.Sup.Values.Select(s => (s.id, $"{s.name}（{(s.mul == 1 ? "標準価格" : "価格×" + Factory.Num(s.mul))}・品質★{s.q}・{s.lead}日で納品）")).ToList(), c0.sup, v => c0.sup = v);
                y = FNote(x, y, w, $"現在在庫 {Factory.R1(Factory.RawAmt(S, id))}{I.unit}・発注中 {Factory.Num(F.po.Where(o => o.id == id && o.done == null).Sum(o => o.amt))}{I.unit}。お金が足りないときは注文しません。") + 6;
                void Sv(bool on) { c0.on = on; F.procure[id] = c0; Factory.Tick(S, false); FDone(on ? "自動仕入れを設定した" : "自動仕入れOFF"); FTab("stock"); }
                if (Ui.Button(new Rect(x, y, hw, 44), "OFFにする", 14)) Sv(false);
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "ONで保存", 14, true)) Sv(true);
                return y + 52;
            });
        }
        void FToKitchenSheet(FWh l)
        {
            int n = Math.Min(l.qty, 20);
            Sheet("レストラン・キッチンへ回す", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0; var p = Factory.P(S, l.pid);
                y = FNote(x, y, w, $"{Factory.PName(p)}（最大{l.qty}）を冷蔵庫へ入れて、料理・レストランで使えるようにします。", 13, Ui.Ink) + 6;
                y = Stepper(x, y, w, "数", n.ToString(), d => n = Math.Max(1, Math.Min(l.qty, n + Math.Sign(d) * (Math.Abs(d) >= 100 ? 10 : 1))));
                if (Ui.Button(new Rect(x, y, w, 44), "冷蔵庫へ", 15, true)) { var m = Factory.ToKitchen(S, l, n); FDone(m); FTab("stock"); }
                if (Ui.Button(new Rect(x, y + 50, w, 44), "もどる", 15)) FTab("stock");
                return y + 100;
            });
        }

        // ---------- 物流管理 ----------
        float FLogi(State S, float x, float y, float w)
        {
            var F = Factory.F(S);
            y = FHead(x, y, w, "配送車両");
            if (F.vehicles.Count == 0) y = FNote(x, y, w, "車両がありません", 13);
            foreach (var v in F.vehicles)
            {
                var D = Factory.Veh[v.type]; var vv = v;
                y = FRow(x, y, w, $"{D.name} {v.id}", $"積載{D.cap}・{Factory.StoreN[D.temp]}対応・時速{D.speed}km・燃料{D.fuel}円/km・状態{Math.Round(v.cond * 100)}%・{(Factory.VehFree(S, v) ? "待機中" : "<b>配送中</b>")}",
                    v.cond < .9 ? new[] { B("整備 ¥30,000", () => { if (S.money < 30000) { Toast("資金不足"); return; } Factory.Spend(S, "upkeep", 30000); vv.cond = 1; FDone("整備した"); }) } : new (string, bool, bool, Action)[0]);
            }
            y = FHead(x, y, w, "車両を買う");
            foreach (var D in Factory.Veh.Values) { var DD = D; y = FRow(x, y, w, D.name, $"積載{D.cap}・{Factory.StoreN[D.temp]}対応・時速{D.speed}km・維持費{Yen(D.upkeep)}/日", B(Yen(D.price), () => { if (S.money < DD.price) { Toast("資金不足"); return; } Factory.Spend(S, "capex", DD.price); F.vehicles.Add(new FVehicle { id = Factory.NewId(S, "V"), type = DD.id, cond = 1 }); FDone($"{DD.name}を購入"); }, true, true)); }
            y = FHead(x, y, w, "配送状況");
            if (F.deliveries.Count == 0) y = FNote(x, y, w, "配送はありません", 13);
            foreach (var d in Enumerable.Reverse(F.deliveries))
            {
                var o = F.orders.FirstOrDefault(q => q.id == d.order); var p = o != null ? Factory.P(S, o.pid) : null; double now = Factory.NowT(S); double pr = Math.Max(0, Math.Min(1, (now - d.depart) / Math.Max(1, d.arrive - d.depart)));
                string st = d.status == "shipping" ? "輸送中" : d.status == "returning" ? "納品済・帰路" : "完了";
                y = FRow(x, y, w, $"{Factory.PName(p)} {d.qty} → {Factory.CustName(S, o?.cust)}  <size=11><color={(d.status == "shipping" ? "#ffe2a6" : "#7cc47c")}>{st}</color></size>", (d.status == "shipping" ? $"{Math.Round(pr * 100)}%・" : "") + $"配送費 {Yen(d.cost)}" + (d.events.Count > 0 ? "・" + string.Join("、", d.events) : ""));
            }
            return y;
        }

        // ---------- 受注管理 ----------
        float FOrders(State S, float x, float y, float w)
        {
            var F = Factory.F(S);
            y = FHead(x, y, w, "OEM受託製造");
            var oem = F.oem.Where(o => o.status == "offer" || o.status == "accepted" || (o.doneDay.HasValue && o.doneDay > S.day - 5)).ToList();
            if (oem.Count == 0) y = FNote(x, y, w, "ほかの会社からの製造の依頼（OEM）はありません（ときどき届きます）", 13);
            foreach (var o in oem)
            {
                var T = Factory.Tpl[o.tpl]; int stock = o.pid != null ? F.wh.Where(l => l.pid == o.pid).Sum(l => l.qty) : 0; var oo = o;
                string st = o.status == "offer" ? "依頼" : o.status == "accepted" ? "受注済" : o.status == "done" ? "納品済" : o.status == "failed" ? "不履行" : "期限切れ";
                var btns = o.status == "offer" ? new[] { B("受注", () => { Factory.AcceptOem(S, oo); Factory.Tick(S, false); FDone("OEMを受注（自動生産を開始）"); }, true, true), B("辞退", () => { oo.status = "expired"; FDone("辞退した"); }) }
                    : o.status == "accepted" ? new[] { B("納品", () => { var e = Factory.DeliverOem(S, oo); if (e != null) Toast(e); else FDone("OEM商品を納品した"); }, stock >= o.qty, true) } : new (string, bool, bool, Action)[0];
                y = FRow(x, y, w, $"{o.co}：{T.name} {o.qty}個  <size=11><color=#ffe2a6>{st}</color></size>", $"報酬{Yen(o.reward)}・納期{o.due}日目" + (o.status == "accepted" ? $"・完成在庫{stock}/{o.qty}" : "") + $"・必要設備：{string.Join("・", T.steps.Where(s => s.eq != null).Select(s => Factory.Eq.TryGetValue(s.eq, out var e) ? e.name : s.eq).Distinct())}", btns);
            }
            y = FHead(x, y, w, "注文");
            var act = F.orders.Where(o => o.status == "offer" || o.status == "accepted" || o.status == "shipping").ToList();
            if (act.Count == 0) y = FNote(x, y, w, "注文はありません（営業で取引先を増やすと注文が来ます）", 13);
            foreach (var o in act) y = FOrderRow(S, o, x, y, w);
            y = FHead(x, y, w, "定期契約");
            if (F.contracts.Count == 0) y = FNote(x, y, w, "契約はありません（「営業」から持ちかけましょう）", 13);
            foreach (var k in F.contracts) y = FRow(x, y, w, $"{Factory.CustName(S, k.cust)}：{Factory.PName(Factory.P(S, k.pid))}  <size=11><color=#ffe2a6>{(k.status == "active" ? "契約中" : k.status == "ended" ? "満了" : "解除")}</color></size>", $"{k.every}日ごと{k.qty}個・卸値{Yen(k.price)}・{k.start}〜{k.end}日目" + (k.violations > 0 ? $"・違反{k.violations}" : ""));
            y = FHead(x, y, w, "履歴");
            var hist = F.orders.Where(o => !(o.status == "offer" || o.status == "accepted" || o.status == "shipping")).ToList();
            if (hist.Count == 0) y = FNote(x, y, w, "なし", 13);
            foreach (var o in Enumerable.Reverse(hist.Skip(Math.Max(0, hist.Count - 15)))) y = FOrderRow(S, o, x, y, w);
            return y;
        }
        static readonly Dictionary<string, string> OrdSt = new Dictionary<string, string> { { "offer", "打診" }, { "accepted", "受注" }, { "shipping", "配送中" }, { "done", "納品済" }, { "late", "遅延納品" }, { "cancel", "キャンセル" }, { "expired", "期限切れ" }, { "declined", "辞退" } };
        float FOrderRow(State S, FOrder o, float x, float y, float w)
        {
            var F = Factory.F(S); var p = Factory.P(S, o.pid); var c = F.customers.FirstOrDefault(q => q.id == o.cust); if (p == null || c == null) return y; var ct = Factory.CType[c.type];
            int stock = F.wh.Where(l => l.pid == o.pid && Factory.RankVal(l.rank) >= Factory.RankVal(ct.rank)).Sum(l => l.qty); var oo = o;
            string sub = $"卸値 {Yen(o.price)}×{o.qty}＝{Yen(o.price * (double)o.qty)}・納期 {o.due}日目" + (o.due < S.day && o.status == "accepted" ? " <color=#ff7a6a><b>期限超過</b></color>" : "") + $"・{c.dist}km・{ct.rank}ランク以上・出荷可能在庫 {stock}" + (o.shipAt.HasValue ? $"・<b>出荷予約 {Math.Max(0, Math.Ceiling((o.shipAt.Value - Factory.NowT(S)) / 60))}時間後（{(o.shipBy == "ext" ? "外部" : "自社")}）</b>" : "");
            var btns = new List<(string, bool, bool, Action)>();
            if (o.status == "offer") { btns.Add(B("受ける", () => { oo.status = "accepted"; FDone("注文を受けた"); }, true, true)); btns.Add(B("断る", () => { oo.status = "declined"; FDone("辞退した"); })); }
            else if (o.status == "accepted")
            {
                btns.Add(B("生産指示", () => { var v = p.versions.Where(q => q.final).LastOrDefault(); if (v == null) { Toast("確定版がありません"); return; } F.jobs.Add(new FJob { id = Factory.NewId(S, "J"), pid = p.id, ver = v.v, mode = "reserve", qty = oo.qty, done = 0, day = S.day, due = oo.due, status = "waiting" }); Factory.Tick(S, false); FDone("納期つきの予約生産を指示した"); }));
                btns.Add(B("出荷", () => FShipSheet(oo), true, true));
                btns.Add(B("外部配送", () => { var e = Factory.ExtShip(S, oo); if (e != null) Toast(e); else FDone("外部配送で出荷した"); }));
                btns.Add(B("出荷予約", () => FShipResSheet(oo)));
            }
            return FRow(x, y, w, $"{c.name}：{p.name} {o.qty}{Factory.Tpl[p.tpl].unit}  <size=11><color={(o.status == "done" ? "#7cc47c" : o.status == "late" || o.status == "cancel" ? "#e45a3d" : "#ffe2a6")}>{OrdSt[o.status]}</color></size>" + (o.contract != null ? "  <size=11>定期</size>" : ""), sub, btns.ToArray());
        }
        void FShipSheet(FOrder o)
        {
            var S0 = State.S; var F0 = Factory.F(S0); var p0 = Factory.P(S0, o.pid); var T0 = Factory.Tpl[p0.tpl];
            var vs0 = F0.vehicles.Where(v => Factory.VehFree(S0, v) && Factory.TempOk[T0.store].Contains(Factory.Veh[v.type].temp)).ToList();
            if (vs0.Count == 0) { Toast($"{Factory.StoreN[T0.store]}を運べる車があいていません（「物流管理」で買えます）"); return; }
            var pick = new HashSet<string>(vs0.Select(v => v.id));
            Sheet($"出荷：{p0.name} {o.qty}", r =>
            {
                var S = State.S; var F = Factory.F(S); float x = r.x, w = r.width, y = 0;
                y = FNote(x, y, w, $"積む量 {Math.Round(o.qty * Factory.Pack[Factory.CurVer(p0).pack.type].vol)}・{Factory.StoreN[T0.store]}・距離{F.customers.First(c => c.id == o.cust).dist}km", 13, Ui.Ink) + 6;
                foreach (var v in vs0) { var id = v.id; if (Tab(new Rect(x, y, w, 40), $"{Factory.Veh[v.type].name}（{Factory.Veh[v.type].cap}）", pick.Contains(id), 14)) { if (!pick.Remove(id)) pick.Add(id); } y += 46; }
                float hw = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) FTab("orders");
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "出荷する", 15, true)) { var e = Factory.ShipOrder(S, o, pick.ToList()); if (e != null) Toast(e); else { FDone("出荷した"); FTab("orders"); } }
                return y + 52;
            });
        }
        void FShipResSheet(FOrder o)
        {
            int h = 6; bool ext = false;
            Sheet("出荷予約", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0;
                y = Stepper(x, y, w, "何時間後に出荷しますか？（ゲーム内時間）", $"{h}時間後", d => h = Math.Max(1, h + Math.Sign(d) * (Math.Abs(d) >= 100 ? 6 : 1)));
                float hw = (w - 6) / 2;
                if (Tab(new Rect(x, y, hw, 40), "自社配送", !ext, 14)) ext = false; if (Tab(new Rect(x + hw + 6, y, hw, 40), "外部配送業者に委託", ext, 13)) ext = true;
                y += 48;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) FTab("orders");
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "予約する", 15, true)) { o.shipAt = Factory.NowT(S) + h * 60; o.shipBy = ext ? "ext" : "own"; FDone($"{h}時間後に{(ext ? "外部配送" : "自社配送")}で出荷予約"); FTab("orders"); }
                return y + 52;
            });
        }

        // ---------- 営業 ----------
        float FSales(State S, float x, float y, float w)
        {
            var F = Factory.F(S); var fin = F.products.Where(p => p.versions.Any(v => v.final)).ToList();
            y = FNote(x, y, w, "お店や会社に営業して、売り先を広げます。品質・値段・ブランドの知名度・信頼で結果が変わります。営業担当のスタッフがいると、うまくいきやすくなります。") + 4;
            double SalesSk() { var L = S.staff.Where(s => s.assign == "factory" && s.frole == "sales").ToList(); return L.Count == 0 ? 0 : Math.Max(0, L.Max(s => s.fsk != 0 ? s.fsk : 3)); }
            foreach (var c in F.customers)
            {
                var ct = Factory.CType[c.type]; var cc = c;
                string sub = $"距離{c.dist}km・求める品質 {ct.rank}以上・価格感度 {(ct.price >= 1.1 ? "低（高く買う）" : ct.price <= .85 ? "高（安さ重視）" : "普通")}・信頼度 {Math.Round(c.trust)}" + (c.sales > 0 ? $"・累計{Yen(c.sales)}" : "");
                y = FRow(x, y, w, $"{c.name}  <size=11><color=#ffe2a6>{c.type}</color>  <color={(c.status == "active" ? "#7cc47c" : "#b9a88f")}>{(c.status == "active" ? "取引中" : "未取引")}</color></size>", sub,
                    c.status != "active" ? B("営業 ¥50,000", () =>
                    {
                        if (S.money < 50000) { Toast("資金不足"); return; } Factory.Spend(S, "ads", 50000); S.min += 60;
                        var Bd = F.brands.FirstOrDefault() ?? new FBrand(); double best = F.products.Count > 0 ? Math.Max(0, F.products.Max(p => Factory.EvalVer(S, p, Factory.CurVer(p)).score)) : 0;
                        double ch = Math.Max(.05, Math.Min(.9, .15 + Bd.aware / 150 + best / 300 + SalesSk() * .03 - (ct.rank == "A" ? .15 : 0)));
                        if (Rest.Random01() < ch) { cc.status = "active"; cc.trust = Math.Max(cc.trust, 40); FDone($"{cc.name}と取引開始！（成功率{Math.Round(ch * 100)}%）"); }
                        else { cc.trust = Math.Min(100, cc.trust + 3); FDone($"{cc.name}への営業はうまくいきませんでした（成功率{Math.Round(ch * 100)}%・印象はよくなりました）"); }
                    }, true, true) : B("定期契約を提案", () => FContractSheet(cc), fin.Count > 0));
            }
            return y;
        }
        void FContractSheet(FCust c)
        {
            var S0 = State.S; var F0 = Factory.F(S0); var fin = F0.products.Where(p => p.versions.Any(v => v.final)).ToList(); var ct = Factory.CType[c.type];
            string pid = fin[0].id; int every = 7, qty = (int)(Math.Round(200 * ct.size / 10, MidpointRounding.AwayFromZero) * 10), days = 90; int price = -1; string hint = null;
            int Val(State S) { var p = Factory.P(S, pid); var ev = Factory.EvalVer(S, p, Factory.CurVer(p)); var Bd = Factory.F(S).brands.FirstOrDefault(b => b.id == p.brand) ?? new FBrand(); return (int)Math.Round(p.price * Factory.Wholesale * ct.price * (.7 + ev.score / 200.0 + Bd.aware / 400 + c.trust / 500), MidpointRounding.AwayFromZero); }
            Sheet($"{c.name}へ定期契約を提案", r =>
            {
                var S = State.S; var F = Factory.F(S); float x = r.x, w = r.width, y = 0; float hw = (w - 6) / 2;
                if (price < 0) price = Val(S);
                Chooser(x, y, hw, "商品", fin.Select(p => (p.id, p.name)).ToList(), pid, v => { pid = v; price = -1; hint = null; });
                y = Chooser(x + hw + 6, y, hw, "納品間隔", new List<(string, string)> { ("7", "週1回"), ("3", "3日ごと"), ("14", "2週に1回") }, every.ToString(), v => every = int.Parse(v));
                Stepper(x, y, hw, "1回の数量", qty.ToString(), d => qty = Math.Max(10, qty + d));
                y = Stepper(x + hw + 6, y, hw, "卸値（1個）", Yen(price), d => price = Math.Max(5, price + Math.Sign(d) * (Math.Abs(d) >= 100 ? 50 : 5)));
                y = Chooser(x, y, w, "契約期間", new List<(string, string)> { ("30", "30日"), ("60", "60日"), ("90", "90日") }, days.ToString(), v => days = int.Parse(v));
                y = FNote(x, y, w, hint ?? $"相手が考えている値段の目安：{Yen(Val(S))}くらい。高すぎると断られ、安いほど受けてもらいやすくなります（信頼{Math.Round(c.trust)}）。", 12, Ui.Ink) + 6;
                if (Ui.Button(new Rect(x, y, hw, 44), "やめる", 15)) FTab("sales");
                if (Ui.Button(new Rect(x + hw + 6, y, hw, 44), "提案する", 15, true))
                {
                    int v = Val(S); double ratio = price / (double)v; double ch = Math.Max(0, Math.Min(.97, 1.6 - ratio * 1.1 + c.trust / 300)); S.min += 30;
                    if (Rest.Random01() < ch) { F.contracts.Add(new FContract { id = Factory.NewId(S, "K"), cust = c.id, pid = pid, qty = qty, every = every, price = price, start = S.day + 1, end = S.day + days, status = "active" }); FDone($"{c.name}と定期契約を締結！"); FTab("sales"); }
                    else if (ratio > 1) { int counter = (int)Math.Round(v * (1.02 + Rest.Random01() * .05), MidpointRounding.AwayFromZero); price = counter; hint = $"「その価格では難しいです。{Yen(counter)}ならどうでしょう」（再提案できます）"; }
                    else { FDone($"{c.name}は今回は見送りました"); FTab("sales"); }
                }
                return y + 52;
            });
        }

        // ---------- 試食会 ----------
        static readonly (string age, string sex)[] NpcAttr = { ("20代", "女性"), ("30代", "男性"), ("40代", "女性"), ("50代", "男性"), ("60代", "女性"), ("10代", "男性"), ("30代", "女性"), ("70代", "男性") };
        float FTaste(State S, float x, float y, float w)
        {
            var F = Factory.F(S); if (F.products.Count == 0) return FNote(x, y, w, "商品がありません", 13);
            var p = Factory.P(S, fTasteP ?? fSel) ?? F.products[0]; fTasteP = p.id; if (!p.versions.Any(v => v.v == fTasteV)) fTasteV = p.cur;
            float hw = (w - 6) / 2;
            Chooser(x, y, hw, "商品", F.products.Select(q => (q.id, q.name)).ToList(), p.id, v => { fTasteP = v; fTasteV = 0; });
            y = Chooser(x + hw + 6, y, hw, "バージョン", p.versions.Select(v => (v.v.ToString(), "v" + v.v + (v.final ? "（確定）" : "（試作）"))).ToList(), fTasteV.ToString(), v => fTasteV = int.Parse(v));
            foreach (var (k, n, d, num, fee) in new[] { ("factory", "工場の試食室", "6人・詳細な評価・改良前後の比較", 6, 10000), ("rest", "自分のレストラン", "12人・実際の来店客の反応", 12, 0), ("super", "スーパーの店頭", "30人・購入意欲・宣伝効果（知名度アップ）", 30, 30000) })
            {
                string sub = $"{d}・試作品{num}個分の原材料を使用・費用{Yen(fee)}" + (k == "rest" && !S.restOwned ? "・<b>レストラン未開業</b>" : "") + (k == "super" && !F.customers.Any(c => c.type == "スーパー" && c.status == "active") ? "・<b>取引中のスーパーが必要</b>" : "");
                var kk = k; int nn = num, ff = fee;
                y = FRow(x, y, w, n, sub, B("開催", () => FRunTasting(S, p, Factory.CurVer(p, fTasteV), kk, nn, ff), true, true));
            }
            y = FHead(x, y, w, "試食の記録");
            if (F.tastings.Count == 0) y = FNote(x, y, w, "まだ開催していません", 13);
            var an = new[] { "味", "香り", "食感", "見た目", "ボリューム", "価格満足度" };
            foreach (var t in F.tastings.Take(20))
                y = FRow(x, y, w, $"{t.day}日目 {Factory.PName(Factory.P(S, t.pid))} v{t.ver}・{t.place}・{t.n}人  <b>{t.avg}点</b>・購入意欲 {t.buy}%", string.Join("・", an.Select((nm, i) => nm + t.axes[i])) + "\n<color=#e8d6b4>" + string.Join(" ／ ", t.comments.Take(3)) + "</color>");
            return y;
        }
        void FRunTasting(State S, FProduct pp, FVer ver, string k, int num, int fee)
        {
            var F = Factory.F(S); var ev = Factory.EvalVer(S, pp, ver);
            if (!ev.safe) { Toast("安全基準を満たさない商品は試食できません"); return; }
            if (k == "rest" && !S.restOwned) { Toast("レストランが必要です"); return; }
            if (k == "super" && !F.customers.Any(c => c.type == "スーパー" && c.status == "active")) { Toast("取引しているスーパーが必要です（「営業」で探しましょう）"); return; }
            var sh = Factory.Shortages(S, ver, num); if (sh.Count > 0) { Toast($"試作品の材料が足りません：{string.Join("、", sh.Select(t => Db.I(t.id).name + " " + Factory.R1(t.a)))}（「在庫管理」で注文するか、運び入れましょう）"); return; }
            if (S.money < fee) { Toast("資金不足"); return; }
            double q = 0, g = 0; foreach (var (id, a) in Factory.BatchNeeds(ver, num)) { var r = Factory.RawTake(S, id, a); q += r.q * a; g += a; }
            Factory.Spend(S, "tasting", fee + Math.Round(Factory.UnitCost(pp, ver) * (double)num, MidpointRounding.AwayFromZero));
            var ev2 = Factory.EvalVer(S, pp, ver, g != 0 ? q / g : 3, 1); double value = Factory.Tpl[pp.tpl].basePrice * (.5 + ev2.score / 100.0);
            var res = new List<(int[] a, int tot, bool buy)>(); var cm = new List<string>(); var axk = new[] { "taste", "aroma", "texture", "look", "volume" }; var axn = new[] { "味", "香り", "食感", "見た目", "量", "値段" };
            for (int i = 0; i < num; i++)
            {
                double pref = (Rest.Random01() - .5) * .25; var a = axk.Select(x => (int)Math.Max(10, Math.Min(100, Math.Round((ev2.ax[x] + pref + (Rest.Random01() - .5) * .15) * 100, MidpointRounding.AwayFromZero)))).ToList();
                int ps2 = (int)Math.Max(5, Math.Min(100, Math.Round(70 + (value - pp.price) / value * 80 + (Rest.Random01() - .5) * 20, MidpointRounding.AwayFromZero))); a.Add(ps2);
                int tot = (int)Math.Round(a[0] * .3 + a[1] * .12 + a[2] * .2 + a[3] * .12 + a[4] * .08 + a[5] * .18, MidpointRounding.AwayFromZero); res.Add((a.ToArray(), tot, tot > 68 && ps2 > 45));
                var at = NpcAttr[i % NpcAttr.Length]; string worst = axn[a.IndexOf(a.Min())], best = axn[a.IndexOf(a.Max())];
                if (i < 6) cm.Add($"{at.age}{at.sex}「{best}が{(tot > 70 ? "とても" : "")}いい。{worst}は{(a.Min() < 55 ? "いまひとつ" : "まあまあ")}」");
            }
            var axes = Enumerable.Range(0, 6).Select(i => (int)Math.Round(res.Average(r => r.a[i]), MidpointRounding.AwayFromZero)).ToList(); int avg = (int)Math.Round(res.Average(r => r.tot), MidpointRounding.AwayFromZero); int buy = (int)Math.Round(res.Count(r => r.buy) * 100.0 / res.Count, MidpointRounding.AwayFromZero);
            if (ev2.notes.Count > 0) cm.Add("分析：" + string.Join("・", ev2.notes.Take(2)));
            F.tastings.Insert(0, new FTasting { day = S.day, pid = pp.id, ver = ver.v, place = k == "factory" ? "工場の試食室" : k == "rest" ? "レストラン" : "スーパー店頭", n = num, attrs = NpcAttr.Take(Math.Min(8, num)).Select(t => t.age + t.sex).ToList(), axes = axes, avg = avg, buy = buy, comments = cm, fee = fee });
            pp.pop = Math.Max(0, Math.Min(100, pp.pop + (avg - 60) / 10.0)); var Bd = F.brands.FirstOrDefault(b => b.id == pp.brand); if (Bd != null) { Bd.pop = Math.Max(0, Math.Min(100, Bd.pop + (avg - 60) / 15.0)); if (k == "super") Bd.aware = Math.Min(100, Bd.aware + 3); }
            S.min += k == "factory" ? 60 : 120; FDone($"試食会の結果：{avg}点・購入意欲{buy}%");
        }

        // ---------- スタッフ ----------
        float FStaffT(State S, float x, float y, float w)
        {
            var F = Factory.F(S); int need = (int)(F.lines.Count * Factory.WorkersPerLine + 2);
            y = FRow(x, y, w, $"工場作業員 {F.workers}人", $"日給 {Yen(Factory.WorkerWage)}/人・全ライン稼働の目安 {need}人", B("−1", () => { F.workers = Math.Max(0, F.workers - 1); FDone($"作業員 {F.workers}人"); }), B("＋1 雇う", () => { F.workers++; FDone($"作業員 {F.workers}人"); }, true, true), B("＋5", () => { F.workers += 5; FDone($"作業員 {F.workers}人"); }));
            y = FHead(x, y, w, "専任スタッフ（担当業務）");
            y = FNote(x, y, w, "スタッフ画面で担当を「工場」にすると、ここで仕事をまかせられます。仕事をするほど、工場の腕が上がります。", 11) + 4;
            var L = S.staff.Where(s => s.assign == "factory").ToList();
            if (L.Count == 0) y = FNote(x, y, w, "工場担当のスタッフはいません", 13);
            var roles = new List<(string, string)> { ("prod", "製造"), ("qc", "品質管理"), ("hygiene", "衛生管理"), ("wh", "倉庫・出荷"), ("sales", "営業"), ("dev", "商品開発") };
            foreach (var s in L)
            {
                var ss = s; Ui.Text(new Rect(x, y, w, 22), $"{s.name}  <size=11><color=#b9a88f>工場スキル {Factory.R1(s.fsk != 0 ? s.fsk : 3)}・製造{s.Sk("heat")}・品質管理{s.Sk("taste")}・作業速度{s.Sk("knife")}・疲労{Math.Round(s.fatigue)}</color></size>", 14, Ui.Ink, TextAnchor.MiddleLeft, false); y += 22;
                y = Chooser(x, y - 16, w, "", roles, s.frole ?? "prod", v => { ss.frole = v; State.Save(); });
            }
            if (Ui.Button(new Rect(x, y, w, 40), "スタッフ画面へ", 14)) { CloseSheet(); Go("staff"); }
            return y + 46;
        }

        // ---------- 経営分析 ----------
        float FFin(State S, float x, float y, float w)
        {
            var F = Factory.F(S); var f = F.fin; double G(string k) => f.TryGetValue(k, out var v) ? v : 0;
            var costs = new[] { ("原材料（発注）", G("raw")), ("包装資材", G("pack")), ("人件費", G("labor")), ("電気・水道", G("utilities")), ("設備・車両維持", G("upkeep")), ("配送費", G("logistics")), ("試食会", G("tasting")), ("商品開発", G("dev")), ("宣伝・営業", G("ads")) };
            double op = costs.Sum(c => c.Item2), profit = G("sales") - op;
            foreach (var (n, v, c) in new[] { ("売上", G("sales"), Ui.Ink), ("営業費用", op, Ui.Ink), ("営業利益", profit, profit >= 0 ? Ui.Ok : Ui.Hot), ("設備に使ったお金（別に計算）", G("capex"), Ui.Ink), ("作るのにかかったお金（これまでの合計）", G("cogs"), Ui.Ink) })
            { Ui.Text(new Rect(x, y, w * .55f, 24), n, 14, Ui.Muted, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + w * .5f, y, w * .5f, 24), Yen(v), 15, c, TextAnchor.MiddleRight, false); y += 26; }
            y += 6;
            foreach (var (n, v) in costs) { Ui.Text(new Rect(x + 8, y, w * .6f, 22), n, 12, Ui.Ink, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + w * .5f, y, w * .5f - 4, 22), Yen(v), 12, Ui.Ink, TextAnchor.MiddleRight, false); y += 22; Ui.Fill(new Rect(x, y, w, 1), new Color(1, 1, 1, .06f)); }
            y += 8; y = FHead(x, y, w, "日ごと（売上は金色、かかったお金は赤）");
            var D = F.daily.Skip(Math.Max(0, F.daily.Count - 20)).ToList();
            if (D.Count == 0) y = FNote(x, y, w, "一日を終えると記録されます", 13);
            else
            {
                double mx = Math.Max(1, D.Max(d => Math.Max(d.sales, d.cost))); var cr = new Rect(x, y, w, 110); Ui.Fill(cr, new Color(0, 0, 0, .2f)); float bw = w / D.Count;
                for (int i = 0; i < D.Count; i++)
                {
                    float hs = (float)(D[i].sales / mx) * 100, hc = (float)(D[i].cost / mx) * 100;
                    Ui.Fill(new Rect(x + i * bw + 2, cr.yMax - 4 - hs, bw / 2 - 2, hs), Ui.Hex("#f2c063")); Ui.Fill(new Rect(x + i * bw + bw / 2, cr.yMax - 4 - hc, bw / 2 - 2, hc), Ui.Hex("#e2584a"));
                }
                y += 116;
            }
            y = FHead(x, y, w, "商品別");
            foreach (var p in F.products) { var v = Factory.CurVer(p); y = FNote(x, y, w, $"{p.name}：製造{p.made}・販売{p.sold}・原価/個 {Yen(Factory.UnitCost(p, v))}・お店に卸す値段の目安 {Yen(Math.Round(p.price * Factory.Wholesale))}・人気{Math.Round(p.pop)}", 12, Ui.Ink) + 2; }
            y += 6; y = FHead(x, y, w, "取引先別売上");
            var cs = F.customers.Where(c => c.sales > 0).ToList(); if (cs.Count == 0) y = FNote(x, y, w, "まだありません", 13);
            foreach (var c in cs) y = FNote(x, y, w, $"{c.name}：{Yen(c.sales)}", 12, Ui.Ink) + 2;
            var ar = Factory.Biz(S).ar.Where(a => a.paid == null).Sum(a => a.amt); if (ar > 0) y = FNote(x, y + 6, w, $"売掛金（入金待ち）：{Yen(ar)}　工場の納品は14日後に入金されます。", 12, Ui.Gold2);
            return y;
        }
    }
}
