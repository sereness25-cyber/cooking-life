// 牧場・養殖場の画面（ブラウザ版 ranchui2.js の renderRanch・r2House・r2Animal、ranch.js / produi.js の各ポップアップ、produi.js の renderAqua・aqCard）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        readonly HashSet<string> rnOpen = new HashSet<string>(); bool rnOpenInit, rn3More; int aqOpen;
        static readonly Dictionary<string, float[]> Rn2Barn = new Dictionary<string, float[]> { { "cowshed", new float[] { 20, 345, 285, 522, 182, 445 } }, { "pigsty", new float[] { 285, 372, 465, 522, 390, 462 } }, { "henhouse", new float[] { 465, 372, 650, 522, 562, 462 } }, { "sheepfold", new float[] { 650, 355, 836, 522, 738, 458 } } };
        static readonly Dictionary<string, string> Rn2Port = new Dictionary<string, string> { { "holstein", "p_holstein" }, { "jersey", "p_holstein" }, { "kuroge", "p_wagyu" }, { "angus", "p_wagyu" }, { "akaushi", "p_wagyu" } };
        static readonly Dictionary<string, float[][]> AqSlot = new Dictionary<string, float[][]>
        {
            { "pond", new[] { new float[] { 30, 425, 235, 578, 62, 530, 205, 570 } } }, { "ras", new[] { new float[] { 248, 425, 395, 578, 250, 530, 385, 570 } } },
            { "shrimppond", new[] { new float[] { 30, 600, 235, 778, 62, 718, 218, 772 } } }, { "cage", new[] { new float[] { 430, 372, 615, 502, 458, 460, 595, 498 }, new float[] { 628, 372, 818, 502, 650, 460, 795, 498 } } },
            { "raft", new[] { new float[] { 445, 515, 632, 640, 472, 590, 605, 628 } } }, { "rope", new[] { new float[] { 638, 512, 828, 656, 637, 606, 825, 650 } } }, { "net", new[] { new float[] { 445, 642, 632, 782, 475, 725, 605, 770 } } },
        };
        static Color HCol(double h) => h > 70 ? Ui.Hex("#7cc47c") : h > 45 ? Ui.Hex("#e8b04a") : Ui.Hex("#e2584a");
        static void MiniBar(Rect r, double v, double mx, Color c) { Ui.Fill(r, new Color(0, 0, 0, .35f)); Ui.Fill(new Rect(r.x, r.y, r.width * Mathf.Clamp01((float)(v / Math.Max(1e-6, mx))), r.height), c); }
        static Rect PctBox(Rect sc, float[] b, float W, float H, float ox, float oy, int o = 0) => new Rect(sc.x + (b[o] - ox) / W * sc.width, sc.y + (b[o + 1] - oy) / H * sc.height, (b[o + 2] - b[o]) / W * sc.width, (b[o + 3] - b[o + 1]) / H * sc.height);
        bool IconBtn(Rect r, string grp, string icon, string label, bool gold = false, bool enabled = true, int size = 14)
        {
            bool hit = Ui.Button(r, "", size, gold, enabled);
            var t = Img.Get(grp, icon); float ix = r.x + 8;
            if (t != null) { float ih = r.height - 14, iw = ih * t.width / t.height; GUI.DrawTexture(new Rect(ix, r.y + 7, iw, ih), t, ScaleMode.ScaleToFit); ix += iw + 6; }
            Ui.Text(new Rect(ix, r.y, r.xMax - ix - 4, r.height), label, FitFont(label, r.xMax - ix - 4, size), enabled ? (gold ? Ui.Bg : Ui.Ink) : Ui.Muted, TextAnchor.MiddleCenter, false, !gold);
            return hit;
        }
        void RDo(string m) { State.Save(); if (!string.IsNullOrEmpty(m)) Toast(m); }

        // ================= 牧場 =================
        void RanchGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var Rs = S.ranch; var A = Rs.animals;
            if (!rnOpenInit) { rnOpenInit = true; var first = Ranch.Houses.FirstOrDefault(h => Rs.fac.ContainsKey(h)); if (first != null) rnOpen.Add(first); }
            float top = TopBar("牧場");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 6;
                double milk = A.Sum(a => a.milkPend); int egg = A.Sum(a => a.eggPend);
                var head = Img.Get("ranch2", "head"); var hr = new Rect(x, y, w, w * 160 / 570f);
                if (head != null) GUI.DrawTexture(hr, head, ScaleMode.StretchToFill); else Ui.Fill(hr, Ui.Hex("#5a7a3a"));
                Ui.Text(new Rect(hr.x + 10, hr.yMax - 30, w - 20, 26), $"牧場 Lv.{S.SpecLv("ranch")}・{S.Season}・{S.Weather}", 13, Ui.Gold2, TextAnchor.MiddleLeft, false);
                y = hr.yMax + 6;
                float b3 = (w - 12) / 3;
                if (IconBtn(new Rect(x, y, b3, 46), "ranch2", "i_cart", "飼料を買う")) FeedBuySheet("ranch");
                if (IconBtn(new Rect(x + b3 + 6, y, b3, 46), "ranch2", "i_tools", "設備")) RanchFacSheet();
                if (IconBtn(new Rect(x + (b3 + 6) * 2, y, b3, 46), "ranch2", "i_cow", "動物を買う", true)) BuyAnimalSheet();
                y += 54;
                y = Rn3Next(S, x, y, w);
                // 牧場の絵
                var scT = Img.Get("ranch2", "scene"); var sc = new Rect(x, y, w, w * 398 / 822f);
                if (scT != null) GUI.DrawTexture(sc, scT, ScaleMode.StretchToFill); else Ui.Fill(sc, Ui.Hex("#79a849"));
                Ui.Box(sc, new Color(0, 0, 0, 0), Ui.Gold, 2);
                var eq = new[] { "autowater", "autofeeder", "milker", "eggbelt", "hygiene", "feedstore", "vetroom", "beehive" }.Where(k => Rs.fac.ContainsKey(k)).Select(k => Ranch.Fac[k].name.Split('（')[0]).ToList();
                string chip = eq.Count > 0 ? string.Join("・", eq.Take(2)) + (eq.Count > 2 ? $" 他{eq.Count - 2}" : "") : "設備を入れる";
                var cr = PctBox(sc, new float[] { 40, 298, 255, 342 }, 822, 398, 14, 290); Ui.Box(cr, new Color(.1f, .07f, .04f, .75f), Ui.Gold, 1); Ui.Text(cr, chip, FitFont(chip, cr.width, 12), Ui.Gold2, TextAnchor.MiddleCenter, false);
                if (Ui.Hit(cr)) RanchFacSheet();
                var pr = PctBox(sc, new float[] { 55, 528, 190, 570 }, 822, 398, 14, 290); string pl = "放牧場" + (Ranch.Has(S, "pasture") ? (A.Any(a => a.grazeDay == S.day) ? "（放牧中）" : "") : "（未建設）");
                Ui.Box(pr, new Color(.1f, .2f, .05f, .75f), Ui.Ok, 1); Ui.Text(pr, pl, FitFont(pl, pr.width, 12), Ui.Ink, TextAnchor.MiddleCenter, false);
                if (Ui.Hit(pr)) { if (Ranch.Has(S, "pasture")) RDo(Ranch.GrazeAll(S)); else RanchFacSheet(); }
                foreach (var kv in Rn2Barn)
                {
                    var h = kv.Key; var b = kv.Value; var br = PctBox(sc, b, 822, 398, 14, 290); bool own = Rs.fac.ContainsKey(h);
                    if (!own) { Ui.Fill(br, new Color(0, 0, 0, .45f)); Ui.Text(br, $"未建設\n{State.Yen(Ranch.Fac[h].price)}", 12, Ui.Ink, TextAnchor.MiddleCenter); }
                    else
                    {
                        bool warn = A.Any(a => Ranch.Sp[a.sp].house == h && (a.fedDay != S.day || a.sick != null));
                        var lr = new Rect(sc.x + (b[4] - 14) / 822 * sc.width - 30, sc.y + (b[5] - 290) / 398 * sc.height - 11, 60, 22);
                        Ui.Box(lr, new Color(.1f, .07f, .04f, .8f), warn ? Ui.Hot : Ui.Gold, 1); Ui.Text(lr, $"{Ranch.HouseCount(S, h)}/{Ranch.HouseCap(S, h)}{(warn ? " !" : "")}", 12, warn ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleCenter, false);
                    }
                    if (Ui.Hit(br)) { if (own) rnOpen.Add(h); else BuildHouse(h); }
                }
                y = sc.yMax + 8;
                Ui.Text(new Rect(x + 2, y, w, 24), "小屋", 15, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                foreach (var h in Ranch.Houses.Where(h => Rs.fac.ContainsKey(h)).Concat(Ranch.Houses.Where(h => !Rs.fac.ContainsKey(h)))) y = HouseSection(S, h, x, y, w);
                y += 6;
                // まとめて世話
                var lL = Img.Get("ranch2", "i_laurL"); var lR = Img.Get("ranch2", "i_laurR");
                if (lL != null) GUI.DrawTexture(new Rect(x, y, 36, 52), lL, ScaleMode.ScaleToFit); if (lR != null) GUI.DrawTexture(new Rect(x + w - 36, y, 36, 52), lR, ScaleMode.ScaleToFit);
                if (IconBtn(new Rect(x + 42, y, w - 84, 52), "ranch2", "i_hand", "まとめて世話（餌・水・掃除）", true, A.Count > 0, 16)) RDo(Ranch.CareAll(S));
                y += 54; if (A.Count == 0) { Rn3Why(new Rect(x, y, w, 16), "動物がいません"); y += 18; } y += 6;
                if (IconBtn(new Rect(x, y, b3, 48), "ranch2", "i_grass", "放牧に出す", false, Ranch.Has(S, "pasture"))) RDo(Ranch.GrazeAll(S));
                if (IconBtn(new Rect(x + b3 + 6, y, b3, 48), "ranch2", "i_can", milk > 0 ? $"搾乳 {Ranch.Num(Ranch.R1(milk / 1000))}L" : "搾乳")) RDo(milk > 0 ? Ranch.CollectMilk(S, false) : MilkWhyAll(S));
                if (IconBtn(new Rect(x + (b3 + 6) * 2, y, b3, 48), "ranch2", "i_egg", egg > 0 ? $"集卵 {egg}個" : "集卵")) RDo(egg > 0 ? Ranch.CollectEggs(S, false) : EggWhyAll(S));
                y += 50;
                { string wg = !Ranch.Has(S, "pasture") ? "放牧場がありません" : A.Count == 0 ? "動物がいません" : "", wm = milk > 0 ? "" : A.Any(a => !string.IsNullOrEmpty(MilkWhy(S, a))) ? "今は搾れません" : "乳の出る動物がいません", we = egg > 0 ? "" : A.Any(a => !string.IsNullOrEmpty(EggWhy(S, a))) ? "まだ卵がありません" : "卵を産む動物がいません";
                  Rn3Why(new Rect(x, y, b3, 16), wg); Rn3Why(new Rect(x + b3 + 6, y, b3, 16), wm); Rn3Why(new Rect(x + (b3 + 6) * 2, y, b3, 16), we); y += 22; }
                bool meatOk = A.Any(a => MeatWhy(a) == "");
                if (Ui.Button(new Rect(x, y, w, 44), "家畜を食肉加工する（肉をとる）", 15, false, meatOk)) MeatSheet();
                y += 46; if (!meatOk) { Rn3Why(new Rect(x, y, w, 16), A.Count > 0 ? "まだ育っていません" : "動物がいません"); y += 18; } y += 4;
                var dimg = Img.Get("ranch2", "i_dairy"); float dbw = w * .42f;
                bool dairyOk = S.inv.Any(l => Db.I(l.id) is var di && di != null && di.milkFat > 0 && l.amt >= 100);
                if (IconBtn(new Rect(x, y, dbw, 48), "ranch2", "i_cheese", "乳製品をつくる", false, dairyOk)) DairySheet();
                if (dimg != null) GUI.DrawTexture(new Rect(x + dbw + 8, y, w - dbw - 8, 48), dimg, ScaleMode.ScaleToFit);
                y += 50; if (!dairyOk) { Rn3Why(new Rect(x, y, dbw, 16), "乳がありません（搾乳してから）"); y += 18; } y += 4;
                var subs = new List<(string, Action, bool)> { ("なでる", () => RDo(Ranch.PetAll(S)), true), ("繁殖", BreedSheet, true), ("個体図鑑", () => BookSheet(false), true) };
                if (Rs.fac.ContainsKey("beehive")) subs.Add(($"採蜜 {Math.Round(Rs.honey)}g", () => RDo(Ranch.CollectHoney(S, false)), Rs.honey >= 1));
                subs.Add(("おまかせ（1時間）", () => RDo(Ranch.Omakase(S)), true));
                if (Ui.Button(new Rect(x, y, w, 38), (rn3More ? "▾ " : "▸ ") + "その他（なでる・繁殖・個体図鑑・おまかせ）", 13)) rn3More = !rn3More;
                y += 44;
                if (rn3More)
                {
                    float sw2 = (w - (subs.Count - 1) * 5) / subs.Count;
                    for (int i = 0; i < subs.Count; i++) if (Ui.Button(new Rect(x + i * (sw2 + 5), y, sw2, 40), subs[i].Item1, FitFont(subs[i].Item1, sw2, 13), false, subs[i].Item3)) subs[i].Item2();
                    y += 48;
                }
                string stock = "飼料在庫：" + (string.Join("・", Rs.feed.Where(kv => kv.Value > .05).Select(kv => $"{Ranch.Feeds[kv.Key].name} {Ranch.Num(Ranch.R1(kv.Value))}kg")) is var fs && fs != "" ? fs : "なし") + $"（{Ranch.Num(Ranch.R1(Ranch.FeedStock(Rs.feed)))}/{Ranch.FeedCap(S)}kg）\n餌・水は毎日。1日を終えると成長・生産が進みます。";
                float sh = Ui.TextH(stock, w - 60, 12) + 4; Ui.Text(new Rect(x, y, w - 60, sh), stock, 12, Ui.Muted);
                var wh = Img.Get("ranch2", "i_wheat"); if (wh != null) GUI.DrawTexture(new Rect(x + w - 52, y, 50, Mathf.Max(40, sh)), wh, ScaleMode.ScaleToFit);
                y += Mathf.Max(sh, 44) + 6;
                y = StaffPanel(S, "ranch", x, y, w);
                y = ProdHist(S, new[] { "milk", "egg", "meat", "death" }, x, y, w);
                return y + 20;
            });
        }
        static string MilkWhy(State S, Animal a) { var T = Ranch.Sp[a.sp]; var B = T.B(a.breed); if (!T.milk || B.milk == 0 || a.sex != "♀") return null; int st = Ranch.StageOf(a); if (st < 3) return $"搾乳は生産期から（あと{T.stages[3] - a.age}日）"; if (!(a.milkPend > 0)) return "今日の乳はもう搾りました（1日を終えると、またたまります）"; return ""; }
        static string EggWhy(State S, Animal a) { var T = Ranch.Sp[a.sp]; if (!T.egg || a.sex != "♀") return null; if (Ranch.StageOf(a) < 2) return $"産卵は成熟期から（あと{T.stages[2] - a.age}日）"; if (!(a.eggPend > 0)) return "まだ卵を産んでいない（1日を終えると産む）"; return ""; }
        static string MeatWhy(Animal a) { var T = Ranch.Sp[a.sp]; if (T.quail) return null; int ms = T.meatStage != 0 ? T.meatStage : 2; if (Ranch.StageOf(a) < ms) return $"食肉加工は成熟期から（あと{T.stages[ms] - a.age}日）"; return ""; }
        static string MilkWhyAll(State S) => S.ranch.animals.Select(a => MilkWhy(S, a)).FirstOrDefault(m => !string.IsNullOrEmpty(m)) ?? "搾乳できる動物（乳牛・羊・ヤギのメス）がいません。「動物を買う」で成獣のメスを買うとすぐ搾れます";
        static string EggWhyAll(State S) => S.ranch.animals.Select(a => EggWhy(S, a)).FirstOrDefault(m => !string.IsNullOrEmpty(m)) ?? "卵を産む鶏・うずらのメスがいません";
        /// <summary>1頭だけ搾乳・集卵する（ブラウザ版 onlyOne）</summary>
        static string OnlyOne(State S, Animal a, Func<string> fn)
        {
            var keep = S.ranch.animals.Select(x => (x, x.milkPend, x.eggPend)).ToList(); foreach (var (x, _, _) in keep) if (x != a) { x.milkPend = 0; x.eggPend = 0; }
            var m = fn(); foreach (var (x, mm, e) in keep) if (x != a) { x.milkPend = mm; x.eggPend = e; } return m;
        }
        // 牧場をわかりやすく（ranch3.js）
        static string Rn3Prod(string h) => h == "cowshed" ? "牛乳・牛肉" : h == "pigsty" ? "豚肉" : h == "henhouse" ? "卵・鶏肉・鴨肉" : "羊乳・ヤギ乳・羊毛・肉";
        static void Rn3Why(Rect r, string t) { if (!string.IsNullOrEmpty(t)) Ui.Text(r, t, FitFont(t, r.width, 11), Ui.Hex("#e8cfa0"), TextAnchor.MiddleCenter, false); }
        float Rn3Next(State S, float x, float y, float w)
        {
            var Rs = S.ranch; var A = Rs.animals; string[] order = { "henhouse", "pigsty", "sheepfold", "cowshed" };
            int n; string t, d, b; Action act;
            int hungry = A.Count(a => a.fedDay != S.day), thirsty = Ranch.Has(S, "autowater") ? 0 : A.Count(a => a.waterDay != S.day);
            int dirty = order.Count(h => Rs.fac.TryGetValue(h, out var F) && F.clean != S.day && F.dirt > 20);
            double milk = A.Sum(a => a.milkPend); int egg = A.Sum(a => a.eggPend);
            if (!order.Any(h => Rs.fac.ContainsKey(h))) { var D = Ranch.Fac["henhouse"]; n = 1; t = "小屋を建てよう"; d = $"動物を飼うには小屋が必要です。いちばん安いのは家禽舎（鶏・うずら）{State.Yen(D.price)}。"; b = $"家禽舎を建てる {State.Yen(D.price)}"; act = () => BuildHouse("henhouse"); }
            else if (Ranch.FeedStock(Rs.feed) < 1) { n = 2; t = "飼料を買おう"; d = "動物は毎日エサを食べます。先に飼料を買っておきましょう。"; b = "飼料を買う"; act = () => FeedBuySheet("ranch"); }
            else if (A.Count == 0) { n = 3; t = "動物を買おう"; d = "建てた小屋に入る動物を買います。成獣のメスを買うと、すぐ卵や乳がとれます。"; b = "動物を買う"; act = BuyAnimalSheet; }
            else if (hungry > 0 || thirsty > 0 || dirty > 0) { n = 4; t = "今日の世話をしよう"; d = string.Join("・", new[] { hungry > 0 ? $"おなかがすいている {hungry}匹" : "", thirsty > 0 ? $"水がほしい {thirsty}匹" : "", dirty > 0 ? $"汚れた小屋 {dirty}" : "" }.Where(z => z != "")) + "。ボタン1つで、餌・水・掃除をまとめてします。"; b = "まとめて世話する"; act = () => RDo(Ranch.CareAll(S)); }
            else if (milk > 0) { n = 5; t = "乳を搾ろう"; d = $"搾れる乳が {Ranch.Num(Ranch.R1(milk / 1000))}L あります。"; b = "搾乳する"; act = () => RDo(Ranch.CollectMilk(S, false)); }
            else if (egg > 0) { n = 5; t = "卵を集めよう"; d = $"卵が {egg}個 あります。"; b = "卵を集める"; act = () => RDo(Ranch.CollectEggs(S, false)); }
            else { n = 6; t = "今日の世話は完了！"; d = "1日を終えると、動物が育ち、卵や乳がたまります。明日また世話をしましょう。"; b = "1日を終える"; act = () => Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => EndDayNow()); }
            float bw = w * .4f, dw = w - bw - 30; float dh = Ui.TextH(d = NextD(d), dw, 12) + 4; float hgt = 46 + 20 + 26 + dh + 12;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            string[] names = { "小屋", "飼料", "動物", "世話", "とる", "1日" }; float sw = (w - 20) / 6;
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
            Ui.Text(new Rect(x + 12, ty + 18, dw, 24), t, 17, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 44, dw, dh), d, 12, Ui.Muted);
            if (Ui.Button(new Rect(x + w - bw - 10, ty + 8, bw, 56), b, FitFont(b, bw, 14), true)) act();
            return y + hgt + 8;
        }
        float Rn3HouseStat(State S, string h, RFac F, List<Animal> L, float x, float y, float w)
        {
            if (L.Count == 0)
            {
                Ui.Text(new Rect(x + 10, y, 120, 22), "動物がいません", 12, Ui.Hex("#ffc88a"), TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + 130, y, 110, 24), "動物を買う", 12)) BuyAnimalSheet();
                y += 28;
            }
            else
            {
                int fed = L.Count(a => a.fedDay == S.day), wat = Ranch.Has(S, "autowater") ? L.Count : L.Count(a => a.waterDay == S.day); int cl = 100 - (int)Math.Round(F.dirt);
                float cw = (w - 20) / 3;
                void Bar(int i, string nm, float v, string lab, Color c) { float bx = x + 10 + i * cw; Ui.Text(new Rect(bx, y, 50, 18), nm, 11, Ui.Muted, TextAnchor.MiddleLeft, false); MiniBar(new Rect(bx + 50, y + 6, cw - 96, 7), v, 1, c); Ui.Text(new Rect(bx + cw - 44, y, 40, 18), lab, 10, Ui.Muted, TextAnchor.MiddleLeft, false); }
                Bar(0, "おなか", (float)fed / L.Count, $"{fed}/{L.Count}", Ui.Hex("#e8a64a"));
                Bar(1, "水", (float)wat / L.Count, $"{wat}/{L.Count}", Ui.Hex("#5aa8e0"));
                Bar(2, "きれいさ", cl / 100f, $"{cl}%", cl < 50 ? Ui.Hex("#d06a4a") : Ui.Hex("#7cc050"));
                y += 22;
                bool done = fed == L.Count && wat == L.Count && (F.clean == S.day || cl >= 80);
                var tr = new Rect(x + 10, y, 120, 20); Ui.Box(tr, done ? Ui.Hex("#2f4a1e") : Ui.Hex("#4a2e1a"), new Color(0, 0, 0, 0), 0);
                Ui.Text(tr, done ? "今日の世話 済み" : "今日の世話 まだ", 11, done ? Ui.Hex("#b8e890") : Ui.Hex("#ffc88a"), TextAnchor.MiddleCenter, false);
                y += 24;
            }
            Ui.Text(new Rect(x + 10, y, w - 20, 18), "とれるもの：" + Rn3Prod(h), 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            return y + 24;
        }
        void BuildHouse(string h)
        {
            var S = State.S; var D = Ranch.Fac[h]; if (S.money < D.price) { Toast("所持金が足りません"); return; }
            Ask($"{D.name}を {State.Yen(D.price)} で建てますか？", "建てる", () => { if (S.money < D.price) { Toast("所持金が足りません"); return; } S.money -= D.price; S.ranch.fac[h] = new RFac { lv = 1 }; rnOpen.Add(h); RDo($"{D.name}を建てた"); });
        }
        float HouseSection(State S, string h, float x, float y, float w)
        {
            var Rs = S.ranch; var D = Ranch.Fac[h]; string name = D.name.Split('（')[0];
            if (!Rs.fac.TryGetValue(h, out var F))
            {
                var r0 = new Rect(x, y, w, 50); Ui.Box(r0, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                Ui.Text(new Rect(x + 10, y, w - 150, 50), $"{name}  <size=12><color=#b9a88f>未建設</color></size>", 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + w - 140, y + 7, 132, 36), $"建てる {State.Yen(D.price)}", 13)) BuildHouse(h);
                Ui.Text(new Rect(x + 10, y + 50, w - 20, 18), "とれるもの：" + Rn3Prod(h), 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                return y + 74;
            }
            var L = Rs.animals.Where(a => Ranch.Sp[a.sp].house == h).ToList(); bool open = rnOpen.Contains(h);
            var hr = new Rect(x, y, w, 50); Ui.Box(hr, Ui.Hex("#3a2a1a"), Ui.Gold, 1.2f);
            var ic = Img.Get("ranch2", h == "cowshed" ? "i_cow" : h == "pigsty" ? "i_pig" : null); if (ic != null) GUI.DrawTexture(new Rect(x + 6, y + 8, 44, 34), ic, ScaleMode.ScaleToFit);
            float tx = x + (ic != null ? 56 : 10);
            Ui.Text(new Rect(tx, y + 2, w * .5f, 26), name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(tx, y + 26, w * .5f, 20), $"Lv{F.lv} {L.Count}/{Ranch.HouseCap(S, h)}・汚れ{Math.Round(F.dirt)}%", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + w - 30, y, 24, 50), open ? "▲" : "▼", 13, Ui.Gold2, TextAnchor.MiddleCenter, false);
            if (open)
            {
                if (Ui.Button(new Rect(x + w - 210, y + 8, 80, 34), "掃除", 13, false, F.clean != S.day)) { F.clean = S.day; F.dirt = Math.Max(0, F.dirt - 40); S.min += 20; S.AddSpec("ranch", 2); RDo("畜舎を掃除した"); }
                string up = $"増築 {State.Yen(D.up * F.lv)}";
                if (Ui.Button(new Rect(x + w - 126, y + 8, 94, 34), up, FitFont(up, 94, 12)))
                {
                    int c = D.up * F.lv; if (F.lv >= 4) Toast("これ以上増築できません"); else if (S.money < c) Toast("所持金が足りません"); else { S.money -= c; F.lv++; RDo($"{D.name}を増築（定員{Ranch.HouseCap(S, h)}）"); }
                }
            }
            if (Ui.Hit(new Rect(x, y, open ? w - 214 : w, 50))) { if (open) rnOpen.Remove(h); else rnOpen.Add(h); }
            y += 54;
            y = Rn3HouseStat(S, h, F, L, x, y, w);
            if (!open) return y;
            if (L.Count == 0) { Ui.Text(new Rect(x + 8, y, w, 26), "動物がいません（「動物を買う」から）", 13, Ui.Muted, TextAnchor.MiddleLeft, false); return y + 32; }
            foreach (var a in L) y = AnimalRow(S, a, x, y, w);
            return y + 4;
        }
        float AnimalRow(State S, Animal a, float x, float y, float w)
        {
            var T = Ranch.Sp[a.sp]; var B = T.B(a.breed); int st = Ranch.StageOf(a); var Rs = S.ranch;
            var acts = new List<(string k, string label, string why)>();
            var mw = MilkWhy(S, a); var ew = EggWhy(S, a); var tw = MeatWhy(a);
            if (mw != null) acts.Add(("milk", "搾乳" + (mw == "" ? $" {Ranch.Num(Ranch.R1(a.milkPend / 1000))}L" : ""), mw));
            if (ew != null) acts.Add(("egg", "卵をとる" + (ew == "" ? $" {a.eggPend}個" : ""), ew));
            if (tw != null) acts.Add(("meat", "肉にする", tw));
            float hgt = 96 + (acts.Count > 0 ? 40 : 0);
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
            var pr = new Rect(x + 6, y + 8, 64, 66); Ui.Box(pr, Ui.Hex("#f3e3c4"), Ui.Gold, 1);
            var pt = Rn2Port.TryGetValue(a.breed, out var pk) ? Img.Get("ranch2", pk) : null;
            if (pt != null) GUI.DrawTexture(new Rect(pr.x + 2, pr.y + 2, pr.width - 4, pr.height - 4), pt, ScaleMode.ScaleToFit); else Ui.Text(pr, T.name.Split('・')[0], 14, Ui.Bg, TextAnchor.MiddleCenter, true, false);
            float tx = x + 78, tw2 = w - 78 - 66;
            Ui.Text(new Rect(tx, y + 4, tw2, 22), $"<b>{Ranch.Name(a)}</b> <size=11>{a.sex}・{Ranch.StageN[st]}・{a.age}日目</size>", 14, Ui.Ink, TextAnchor.MiddleLeft, false);
            var tags = new List<string>(); if (a.fedDay != S.day) tags.Add("<color=#e8b04a>空腹</color>"); if (a.waterDay != S.day && !Ranch.Has(S, "autowater")) tags.Add("<color=#e8b04a>水</color>"); if (a.grazeDay == S.day) tags.Add("<color=#7cc483>放牧中</color>"); if (a.sick != null) tags.Add($"<color=#e45a3d>{a.sick.name}</color>"); if (a.preg != null) tags.Add($"<color=#7cc483>妊娠{a.preg.due - S.day}日</color>");
            Ui.Text(new Rect(tx, y + 26, tw2, 20), $"{Ranch.WFmt(a.w)}  {string.Join(" ", tags)}", 12, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(tx, y + 46, 40, 16), "健康", 11, Ui.Muted, TextAnchor.MiddleLeft, false); MiniBar(new Rect(tx + 34, y + 51, tw2 * .3f, 6), a.health, 100, HCol(a.health));
            Ui.Text(new Rect(tx + 40 + tw2 * .3f, y + 46, 60, 16), "ストレス", 11, Ui.Muted, TextAnchor.MiddleLeft, false); MiniBar(new Rect(tx + 92 + tw2 * .3f, y + 51, tw2 * .25f, 6), a.stress, 100, Ui.Hex("#f0a0b0"));
            Ui.Text(new Rect(tx, y + 64, 40, 16), "体重", 11, Ui.Muted, TextAnchor.MiddleLeft, false); MiniBar(new Rect(tx + 34, y + 69, tw2 * .6f, 6), a.w, B.maxW, Ui.Hex("#f2c063"));
            Ui.Text(new Rect(tx + 40 + tw2 * .6f, y + 62, 50, 18), $"{Math.Round(a.w / B.maxW * 100)}%", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            bool clicked = false;
            if (Ui.Button(new Rect(x + w - 60, y + 8, 54, 36), "餌", 14, false, a.fedDay != S.day)) { clicked = true; var m = Ranch.FeedAnimal(S, a, false, out var ok); if (ok) { S.min += 3; S.AddSpec("ranch", 1); } RDo(m); }
            if (Ui.Button(new Rect(x + w - 60, y + 50, 54, 36), "水", 14, false, a.waterDay != S.day && !Ranch.Has(S, "autowater"))) { clicked = true; a.waterDay = S.day; S.min += 2; RDo(null); }
            if (acts.Count > 0)
            {
                float aw = (w - 16 - (acts.Count - 1) * 6) / acts.Count;
                for (int i = 0; i < acts.Count; i++)
                {
                    var (k, label, why) = acts[i]; var br = new Rect(x + 8 + i * (aw + 6), y + 92, aw, 36);
                    if (Ui.Button(br, label, FitFont(label, aw, 13), false, true))
                    {
                        clicked = true;
                        if (why != "") Toast(why);
                        else if (k == "milk") RDo(OnlyOne(S, a, () => Ranch.CollectMilk(S, false)));
                        else if (k == "egg") RDo(OnlyOne(S, a, () => Ranch.CollectEggs(S, false)));
                        else MeatConfirm(a);
                    }
                    if (why != "") Ui.Fill(br, new Color(0, 0, 0, .35f));
                }
            }
            if (!clicked && Ui.Hit(new Rect(x, y, w - 66, 88))) AnimalSheet(a);
            return y + hgt + 6;
        }
        float StaffPanel(State S, string kind, float x, float y, float w)
        {
            Ui.Text(new Rect(x, y, w, 28), "スタッフ", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
            string t = (kind == "ranch" ? "餌やり・給水・清掃・搾乳・集卵・健康確認" : "給餌・水質確認・水換え・設備点検・健康管理") + "を一日の終わりに自動で行います（スタッフ画面で担当を設定）。";
            float th = Ui.TextH(t, w, 12) + 4; Ui.Text(new Rect(x, y, w, th), t, 12, Ui.Muted); y += th + 4;
            var L = S.staff.Where(s => s.assign == kind).ToList();
            if (L.Count == 0) { Ui.Text(new Rect(x, y, w, 22), "担当スタッフなし", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26; }
            foreach (var s in L) { Ui.Text(new Rect(x + 6, y, w, 22), $"{s.name}　<size=12><color=#b9a88f>飼育技術 {Ranch.R1(s.husb != 0 ? s.husb : 4)}・疲労 {Math.Round(s.fatigue)}</color></size>", 14, Ui.Ink, TextAnchor.MiddleLeft, false); y += 24; }
            if (Ui.Button(new Rect(x, y + 2, 160, 38), "スタッフ画面へ", 13)) Go("staff");
            return y + 50;
        }
        float ProdHist(State S, string[] kinds, float x, float y, float w)
        {
            Ui.Text(new Rect(x, y, w, 28), "生産記録", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
            var H = S.prod.Where(h => kinds.Contains(h.kind)).Take(15).ToList();
            if (H.Count == 0) { Ui.Text(new Rect(x, y, w, 22), "まだ記録がありません", 13, Ui.Muted, TextAnchor.MiddleLeft, false); return y + 28; }
            foreach (var h in H)
            {
                string t1 = $"{h.day}日目　{h.name}　{h.qty}" + (h.q > 0 ? $"　<color=#f2b552>{Stars(h.q)}</color>" : "");
                string t2 = (h.cost.HasValue ? $"原価/単位 {State.Yen(h.cost.Value)}" : "") + (string.Join("・", new[] { h.feed, h.info }.Where(s => !string.IsNullOrEmpty(s))) is var inf && inf != "" ? (h.cost.HasValue ? "・" : "") + inf : "");
                float h2 = t2 == "" ? 0 : Ui.TextH(t2, w - 12, 11) + 2;
                Ui.Text(new Rect(x + 4, y, w - 8, 22), t1, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                if (h2 > 0) Ui.Text(new Rect(x + 4, y + 22, w - 12, h2), t2, 11, Ui.Muted);
                y += 24 + h2; Ui.Fill(new Rect(x, y, w, 1), new Color(1, 1, 1, .08f)); y += 3;
            }
            string n = "エサや育て方を変えたグループどうしを比べて、料理の結果（研究ノートの「料理×部位」）と見くらべてみよう。"; float nh = Ui.TextH(n, w, 11) + 4; Ui.Text(new Rect(x, y + 2, w, nh), n, 11, Ui.Muted);
            return y + nh + 8;
        }

        void FeedBuySheet(string kind)
        {
            Sheet(kind == "ranch" ? "飼料を買う" : "養殖用の餌を買う", a =>
            {
                var S = State.S; float x = a.x, w = a.width, y = 0;
                var store = kind == "ranch" ? S.ranch.feed : S.aqua.feed; double cap = kind == "ranch" ? Ranch.FeedCap(S) : 600;
                Ui.Text(new Rect(x, y, w, 22), $"在庫 {Ranch.Num(Ranch.R1(Ranch.FeedStock(store)))} / {cap}kg・所持金 {State.Yen(S.money)}", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28;
                foreach (var F in Ranch.Feeds.Values.Where(F => kind == "ranch" ? F.forSp.Any(s => Ranch.Sp.ContainsKey(s)) : F.forSp.Any(s => !Ranch.Sp.ContainsKey(s))))
                {
                    string sub = $"{F.note}・在庫 {Ranch.Num(Ranch.R1(store.TryGetValue(F.id, out var v) ? v : 0))}kg";
                    float sh = Ui.TextH(sub, w - 20, 11) + 2; var r = new Rect(x, y, w, 66 + sh + 22); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(x + 10, y + 4, w - 20, 24), $"{F.name}  <size=12><color=#ffe2a6>{State.Yen(F.price)}/kg</color></size>", 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 28, w - 20, sh), sub, 11, Ui.Muted);
                    var nm = new[] { "エネ", "タンパク", "脂質", "繊維", "ミネラル" }; var cols = new[] { "#f2c063", "#e88888", "#ffdd88", "#88cc88", "#88bbff" }; float nw = (w - 20) / 5;
                    for (int i = 0; i < 5; i++) { Ui.Text(new Rect(x + 10 + i * nw, y + 30 + sh, nw, 14), nm[i], 10, Ui.Muted, TextAnchor.MiddleLeft, false); MiniBar(new Rect(x + 10 + i * nw, y + 46 + sh, nw - 8, 5), F.n[i], 1.2, Ui.Hex(cols[i])); }
                    float bw = (w - 20 - 12) / 3; int j = 0;
                    foreach (var n in new[] { 10, 50, 100 })
                    {
                        var fid = F.id; int nn = n;
                        if (Ui.Button(new Rect(x + 10 + j * (bw + 6), r.yMax - 36, bw, 30), $"{n}kg", 13))
                        {
                            int c = F.price * nn;
                            if (Ranch.FeedStock(store) + nn > cap) Toast("保管量の上限です（飼料倉庫で増やせる）"); else if (S.money < c) Toast("所持金が足りません");
                            else { S.money -= c; store[fid] = (store.TryGetValue(fid, out var v0) ? v0 : 0) + nn; RDo($"{F.name} {nn}kg を購入"); }
                        }
                        j++;
                    }
                    y += r.height + 6;
                }
                if (Ui.Button(new Rect(x, y, w, 46), "閉じる", 15)) CloseSheet();
                return y + 54;
            });
        }
        void RanchFacSheet()
        {
            Sheet("牧場の設備", a =>
            {
                var S = State.S; float x = a.x, w = a.width, y = 0;
                foreach (var D in Ranch.Fac.Values.Where(D => D.opt))
                {
                    var k = D.id;
                    y += ItemRow(x, y, w, D.name, D.note, br => S.ranch.fac.ContainsKey(k)
                        ? (k == "beehive" && S.ranch.fac[k].lv < 4 ? Ui.Button(br, $"巣箱+1 {State.Yen(25000 * S.ranch.fac[k].lv)}", 12) && Do(() => { int c = 25000 * S.ranch.fac[k].lv; if (S.money < c) Toast("所持金が足りません"); else { S.money -= c; S.ranch.fac[k].lv++; RDo("巣箱を増やした"); } }) : Tab(br, "導入済み", true, 13, false))
                        : Ui.Button(br, State.Yen(D.price), 13) && Do(() => { if (S.money < D.price) { Toast("所持金が足りません"); return; } S.money -= D.price; S.ranch.fac[k] = new RFac { lv = 1 }; RDo($"{D.name}を導入した"); }));
                }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15)) CloseSheet();
                return y + 58;
            });
        }
        void BuyAnimalSheet()
        {
            Sheet("動物を買う", a =>
            {
                var S = State.S; float x = a.x, w = a.width, y = 0;
                string intro = "「若」は育成期（安いが育つまで待つ）、「成」は生産期の成獣（すぐ搾乳・集卵・食肉加工ができる）。品種ごとに成長速度・体格・乳量・肉質が違い、同じ品種でも個体差があります。";
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                Ui.Text(new Rect(x, y, w, 20), $"所持金 {State.Yen(S.money)}", 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;
                foreach (var T in Ranch.Sp.Values)
                {
                    bool ok = S.ranch.fac.ContainsKey(T.house); int room = ok ? Ranch.HouseCap(S, T.house) - Ranch.HouseCount(S, T.house) : 0;
                    Ui.Text(new Rect(x, y, w, 26), $"{T.name}  <size=12><color=#b9a88f>{(ok ? $"空き{room}" : $"要：{Ranch.Fac[T.house].name}")}</color></size>", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                    foreach (var B in T.breeds)
                    {
                        string sub = $"成長{new string('★', (int)Math.Round(B.gr * 3, MidpointRounding.AwayFromZero))}・最大{Ranch.WFmt(B.maxW)}" + (B.milk != 0 ? $"・乳量{Math.Round(B.milk * 100)}%" : "") + (B.egg != 0 ? $"・産卵率{Math.Round(B.egg * 100)}%・卵黄{Math.Round(B.yolk * 100)}" : "") + $"・肉の脂{Math.Round(B.fat * 100)}";
                        float sh = Ui.TextH(sub, w - 20, 11) + 2; var r = new Rect(x, y, w, 30 + sh + 84); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                        Ui.Text(new Rect(x + 10, y + 4, w - 20, 24), B.name, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(x + 10, y + 28, w - 20, sh), sub, 11, Ui.Muted);
                        float bw = (w - 26) / 2; int i = 0;
                        foreach (var ad in new[] { false, true }) foreach (var sx in new[] { "♀", "♂" })
                        {
                            int price = ad ? (int)Math.Round(B.price * 1.6, MidpointRounding.AwayFromZero) : B.price; var br = new Rect(x + 10 + (i % 2) * (bw + 6), y + 32 + sh + (i / 2) * 40, bw, 34);
                            string sp = T.id, bk = B.id, sxx = sx; bool add = ad;
                            if (Ui.Button(br, $"{(ad ? "成" : "若")}{sx} {State.Yen(price)}", 13, ad, room > 0)) RDo(Ranch.BuyAnimal(S, sp, bk, sxx, add));
                            i++;
                        }
                        y += r.height + 6;
                    }
                }
                if (Ui.Button(new Rect(x, y, w, 46), "閉じる", 15)) CloseSheet();
                return y + 54;
            });
        }
        void AnimalSheet(Animal a)
        {
            Sheet("個体情報", ar =>
            {
                var S = State.S; if (!S.ranch.animals.Contains(a)) { CloseSheet(); return 0; }
                float x = ar.x, w = ar.width, y = 0; var T = Ranch.Sp[a.sp]; var B = T.B(a.breed); int st = Ranch.StageOf(a); double fm = Ranch.FeedMatch(a.lastFeed ?? T.feed, Ranch.Need[a.sp]);
                Ui.Text(new Rect(x, y, w, 28), $"{Ranch.Name(a)}  <size=12><color=#b9a88f>ID R{a.id:0000}・第{a.gen}世代</color></size>", 17, Ui.Ink, TextAnchor.MiddleLeft, false); y += 32;
                var rows = new List<(string, string)> { ("種類・品種", $"{T.name}・{B.name}・{a.sex}"), ("成長段階", $"{Ranch.StageN[st]}（{a.age}日齢）"), ("体重", $"{Ranch.WFmt(a.w)} / 品種平均最大 {Ranch.WFmt(B.maxW)}"),
                    ("健康", $"{Math.Round(a.health)}" + (a.sick != null ? $"・<color=#e45a3d>{a.sick.name}</color>" : "")), ("ストレス", $"{Math.Round(a.stress)}"),
                    ("個体差", $"成長{Math.Round(a.gm * 100)}%・生産{Math.Round(a.pm * 100)}%" + (T.milk ? $"・乳質{Math.Round(a.mq * 100)}%" : "")),
                    ("飼料", $"{Ranch.Feeds[a.lastFeed ?? T.feed].name}（栄養の合い方 {Math.Round(fm * 100)}%）"), ("累計飼料費", State.Yen((int)Math.Round(a.cost)) + (a.buyCost > 0 ? $"＋購入 {State.Yen((int)a.buyCost)}" : "")) };
                foreach (var (n, v) in rows) { float vh = Mathf.Max(22, Ui.TextH(v, w - 120, 13) + 4); Ui.Text(new Rect(x, y, 110, 22), n, 13, Ui.Muted, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + 116, y + 1, w - 120, vh), v, 13, Ui.Ink); y += vh + 2; }
                if (a.hist.Count > 1)
                {
                    var cr = new Rect(x, y + 4, w, 70); Ui.Fill(cr, new Color(0, 0, 0, .2f));
                    double mx = a.hist.Max(h => h.w), mn = a.hist.Min(h => h.w);
                    Vector2 P(int i, double v01) => new Vector2(cr.x + i / (float)(a.hist.Count - 1) * cr.width, cr.yMax - 4 - (float)v01 * (cr.height - 8));
                    for (int i = 1; i < a.hist.Count; i++) { Line(P(i - 1, (a.hist[i - 1].w - mn) / Math.Max(1e-6, mx - mn)), P(i, (a.hist[i].w - mn) / Math.Max(1e-6, mx - mn)), 2, Ui.Hex("#f2c063")); Line(P(i - 1, a.hist[i - 1].h / 100.0), P(i, a.hist[i].h / 100.0), 1.5f, Ui.Hex("#7cc47c")); }
                    y += 78; Ui.Text(new Rect(x, y, w, 18), $"黄：体重　緑：健康（直近{a.hist.Count}日）", 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
                }
                Ui.Text(new Rect(x, y, w, 20), "飼料を変える", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
                var feeds = Ranch.Feeds.Values.Where(F => F.forSp.Contains(a.sp)).ToList(); float fw = (w - 6) / 2;
                for (int i = 0; i < feeds.Count; i++) { var F = feeds[i]; string lb = F.name.Split('（')[0]; if (Tab(new Rect(x + (i % 2) * (fw + 6), y + (i / 2) * 42, fw, 36), lb, (a.lastFeed ?? T.feed) == F.id, FitFont(lb, fw, 13))) { a.lastFeed = F.id; State.Save(); } }
                y += (feeds.Count + 1) / 2 * 42 + 6;
                var mates = S.ranch.animals.Where(m => m.sp == a.sp && m.sex != a.sex && Ranch.StageOf(m) >= 2 && m.health > 55 && m != a).ToList();
                bool canBreed = st >= 2 && st <= 3 && a.health > 60 && a.preg == null && mates.Count > 0 && a.sex == "♀";
                var acts = new List<(string, Action, bool)>();
                if (a.sick != null) { int c = Ranch.Has(S, "vetroom") ? 2500 : 5000; acts.Add(($"獣医に診せる {State.Yen(c)}", () => { if (S.money < c) { Toast("所持金が足りません"); return; } S.money -= c; a.cost += c; a.sick = null; a.health = Math.Min(100, a.health + 20); Ranch.Log(S, new ProdRec { kind = "vet", name = Ranch.Name(a), cost = c }); RDo("治療してもらった"); }, true)); }
                if (canBreed) acts.Add(("繁殖させる", () => RDo(Ranch.Breed(S, a)), false));
                if (T.wool && a.wool >= 3) acts.Add(("毛を刈る", () => { int v = (int)Math.Round(a.wool * 800, MidpointRounding.AwayFromZero); S.money += v; a.wool = 0; Ranch.Log(S, new ProdRec { kind = "meat", name = $"羊毛（{Ranch.Name(a)}）", qty = "1頭分", info = $"販売 {State.Yen(v)}" }); RDo($"羊毛を刈って販売 {State.Yen(v)}"); }, false));
                if (st >= (T.meatStage != 0 ? T.meatStage : 2) && !T.quail) acts.Add(("食肉加工に出す", () => MeatConfirm(a), true));
                float aw = (w - 6) / 2;
                for (int i = 0; i < acts.Count; i++) if (Ui.Button(new Rect(x + (i % 2) * (aw + 6), y + (i / 2) * 46, aw, 40), acts[i].Item1, FitFont(acts[i].Item1, aw, 14), acts[i].Item3)) acts[i].Item2();
                y += (acts.Count + 1) / 2 * 46 + 4;
                Ui.Text(new Rect(x, y, 80, 36), "名前", 13, Ui.Muted, TextAnchor.MiddleLeft, false);
                var nn = Field(new Rect(x + 84, y, w - 84, 36), a.nick, "名前をつける"); if (nn != (a.nick ?? "")) { a.nick = nn.Length > 12 ? nn.Substring(0, 12) : nn; if (a.nick == "") a.nick = null; State.Save(); }
                y += 44;
                if (Ui.Button(new Rect(x, y, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 54;
            });
        }
        void MeatConfirm(Animal a)
        {
            Ask($"{Ranch.Name(a)}を食肉加工場へ送りますか？（衛生処理・枝肉加工は専門施設が行います）", "加工に出す", () =>
            {
                var S = State.S; if (!S.ranch.animals.Contains(a)) return; var r = Ranch.Slaughter(S, a); State.Save();
                Sheet("食肉加工 完了", ar =>
                {
                    float x = ar.x, w = ar.width, y = 0;
                    string t = $"<b>{r.ind.breed} {r.ind.grade}</b>\n<size=12><color=#b9a88f>個体番号 {r.ind.no}・飼育{r.ind.days}日・{r.ind.feed}・脂{Ranch.Num(r.ind.fatMul)}・柔らかさ{Ranch.Num(r.ind.tenderMul)}・品質{Stars(r.q)}</color></size>\n冷蔵庫へ：{string.Join("、", r.outs)}\n" +
                        (r.sale > 0 ? $"残りの枝肉を卸売り：<b>{State.Yen(r.sale)}</b>（加工料 {State.Yen(r.fee)}）" : $"加工料 {State.Yen(r.fee)}") + "\n<size=12><color=#b9a88f>ブロックは在庫の「解体する」で部位に分けられます。個体情報は部位まで引き継がれます。</color></size>";
                    float th = Ui.TextH(t, w, 14) + 6; Ui.Text(new Rect(x, y, w, th), t, 14, Ui.Ink); y += th + 8;
                    if (Ui.Button(new Rect(x, y, w, 46), "OK", 16, true)) CloseSheet();
                    return y + 54;
                });
            });
        }
        void AnimalListSheet(string title, string intro, Func<Animal, bool> filter, Func<State, Animal, string> sub, string btn, Action<Animal> act)
        {
            Sheet(title, ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0;
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                var L = S.ranch.animals.Where(filter).ToList();
                if (L.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "いません", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30; }
                foreach (var a in L) { var aa = a; y += ItemRow(x, y, w, $"{Ranch.Name(a)} {a.sex}", sub(S, a), br => Ui.Button(br, btn, 13) && Do(() => act(aa))); }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }
        void BookSheet(bool sickOnly) => AnimalListSheet(sickOnly ? "病気の動物" : "個体図鑑", "動物をタップすると、くわしい様子が見られます（品種・その子の特ちょう・育て方の記録・エサの変更・繁殖・治療・出荷）。", a => !sickOnly || a.sick != null,
            (S, a) => $"{Ranch.Sp[a.sp].name}・{Ranch.StageN[Ranch.StageOf(a)]}・{a.age}日・{Ranch.WFmt(a.w)}・健康{Math.Round(a.health)}" + (a.sick != null ? $"・{a.sick.name}" : ""), "詳細", AnimalSheet);
        void MeatSheet() => AnimalListSheet("食肉加工に出す", "大人になった動物を、お肉の加工場に出します。どの子をどう育てたかは、お肉になっても記録に残ります。品種のふつうの体重の8割以上あると、お肉の質がよくなります。",
            a => Ranch.StageOf(a) >= (Ranch.Sp[a.sp].meatStage != 0 ? Ranch.Sp[a.sp].meatStage : 2) && !Ranch.Sp[a.sp].quail,
            (S, a) => { var B = Ranch.Sp[a.sp].B(a.breed); return $"{Ranch.StageN[Ranch.StageOf(a)]}・{Ranch.WFmt(a.w)}（{Math.Round(a.w / B.maxW * 100)}%）・健康{Math.Round(a.health)}・{Ranch.Feeds[a.lastFeed ?? Ranch.Sp[a.sp].feed].name.Split('（')[0]}"; }, "詳細", AnimalSheet);
        void BreedSheet()
        {
            Sheet("繁殖", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0;
                string intro = "大人になったメス（健康60以上）と、同じ種類のオスがいると、子どもが生まれます。子どもは両親の特ちょうを受けつぎます。";
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                var fem = S.ranch.animals.Where(a => a.sex == "♀" && Ranch.StageOf(a) >= 2 && Ranch.StageOf(a) <= 3 && a.preg == null && !Ranch.Sp[a.sp].quail).ToList();
                if (fem.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "繁殖できるメスがいません", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30; }
                foreach (var a in fem)
                {
                    var T = Ranch.Sp[a.sp]; var mates = Ranch.Mates(S, a); int room = Ranch.HouseCap(S, T.house) - Ranch.HouseCount(S, T.house); var aa = a;
                    y += ItemRow(x, y, w, Ranch.Name(a), $"健康{Math.Round(a.health)}・{(mates.Count > 0 ? "相手：" + string.Join("、", mates.Select(Ranch.Name)) : "オスがいません")}・空き{room}", br => Ui.Button(br, "繁殖", 13, false, mates.Count > 0 && a.health > 60 && room > 0) && Do(() => RDo(Ranch.Breed(S, aa))));
                }
                foreach (var a in S.ranch.animals.Where(a => a.preg != null)) { Ui.Text(new Rect(x, y, w, 20), $"{Ranch.Name(a)}：あと{a.preg.due - S.day}日で誕生", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22; }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }
        void DairySheet()
        {
            Sheet("乳製品をつくる", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0;
                string intro = "自家製の乳から加工。乳脂肪や品種の個性が完成品に引き継がれます。熟成チーズはあなただけの名前の食材になります。";
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                var lots = S.inv.Where(l => Db.I(l.id) != null && Db.I(l.id).milkFat > 0 && l.amt >= 100).ToList();
                if (lots.Count == 0) { Ui.Text(new Rect(x, y, w, 40), "自家製の乳（100ml以上）がありません。搾乳すると冷蔵庫に入ります。", 13, Ui.Ink); y += 46; }
                foreach (var l in lots)
                {
                    Ui.Text(new Rect(x, y, w, 24), $"<b>{Db.I(l.id).name}</b> {Math.Round(l.amt)}ml・<color=#f2b552>{Stars(l.q)}</color>{(l.ind != null ? "・" + l.ind.grade : "")}", 13, Ui.Ink, TextAnchor.MiddleLeft, false); y += 26;
                    float bw = (w - 12) / 3; int i = 0;
                    foreach (var P in Ranch.Dairy)
                    {
                        var ll = l; string k = P.k; var br = new Rect(x + (i % 3) * (bw + 6), y + (i / 3) * 52, bw, 46);
                        if (Ui.Button(br, "", 12)) { RDo(Ranch.MakeDairy(S, ll, k)); }
                        Ui.Text(new Rect(br.x, br.y + 2, br.width, 24), P.n, FitFont(P.n, bw, 13), Ui.Ink, TextAnchor.MiddleCenter, false);
                        Ui.Text(new Rect(br.x, br.y + 24, br.width, 18), $"{Math.Round(P.f(l))}g・{P.d}日", 11, Ui.Muted, TextAnchor.MiddleCenter, false);
                        i++;
                    }
                    y += 2 * 52 + 8;
                }
                if (S.processing.Count > 0)
                {
                    Ui.Text(new Rect(x, y, w, 24), "加工中", 15, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                    foreach (var p in S.processing) { Ui.Text(new Rect(x + 4, y, w, 20), $"{Db.I(p.outId)?.name ?? p.outId} {p.amt}g・{(p.ready <= S.day ? "明日完成" : $"{p.ready - S.day + 1}日後")}", 12, Ui.Ink, TextAnchor.MiddleLeft, false); y += 22; }
                }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }

        // ================= 養殖場 =================
        void AquaGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var A = S.aqua; int lv = Ranch.AqLevel(S);
            float top = TopBar("養殖場");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 6;
                var head = Img.Get("prod", "aq_head"); var hr = new Rect(x, y, w, w * 180 / 850f);
                if (head != null) GUI.DrawTexture(hr, head, ScaleMode.StretchToFill); else Ui.Fill(hr, Ui.Hex("#2a5a7a"));
                var lr = PctBox(hr, new float[] { 236, 120, 618, 172 }, 850, 180, 0, 0); string lt = $"施設レベル {lv}：{Ranch.LvName[lv]}";
                Ui.Text(lr, lt, FitFont(lt, lr.width, 14), Ui.Gold2, TextAnchor.MiddleCenter, false);
                y = hr.yMax + 4;
                Ui.Text(new Rect(x, y, w, 20), $"{S.Season}・海水温{Ranch.SeaT[S.Season]}℃・淡水{Ranch.PondT[S.Season]}℃・養殖Lv{S.SpecLv("aqua")}", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
                float b2 = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, b2, 44), "餌を買う", 15)) FeedBuySheet("aqua");
                if (Ui.Button(new Rect(x + b2 + 8, y, b2, 44), "設備ショップ", 15, true)) AquaShopSheet();
                y += 52;
                y = Aq3Next(S, x, y, w);
                // 養殖場の絵（設備は自動で配置）
                var scT = Img.Get("prod", "aq_scene"); var sc = new Rect(x, y, w, w * 479 / 826f);
                if (scT != null) GUI.DrawTexture(sc, scT, ScaleMode.StretchToFill); else Ui.Fill(sc, Ui.Hex("#3a7a9a"));
                Ui.Box(sc, new Color(0, 0, 0, 0), Ui.Gold, 2);
                var used = new Dictionary<string, int>(); var more = new Dictionary<int, int>();
                var slots = new List<(float[] r, AqFac f, int i)>();
                for (int i = 0; i < A.facs.Count; i++)
                {
                    var f = A.facs[i]; if (!AqSlot.TryGetValue(f.type, out var L)) continue; int k = used.TryGetValue(f.type, out var u) ? u : 0; used[f.type] = k + 1;
                    if (k < L.Length) slots.Add((L[k], f, i)); else { var s0 = slots.First(s => s.f.type == f.type); more[s0.i] = (more.TryGetValue(s0.i, out var m) ? m : 0) + 1; }
                }
                foreach (var kv in AqSlot) for (int k = 0; k < kv.Value.Length; k++)
                {
                    int u = used.TryGetValue(kv.Key, out var uu) ? uu : 0; if (!(k >= u && (k == 0 || u > 0))) continue;
                    var rr = PctBox(sc, kv.Value[k], 826, 479, 12, 318); Ui.Fill(rr, new Color(0, 0, 0, .35f));
                    Ui.Text(rr, $"{Ranch.AqF[kv.Key].name.Split('（')[0]}\n<size=10>未設置 ＋</size>", 12, Ui.Ink, TextAnchor.MiddleCenter);
                    if (Ui.Hit(rr)) AquaShopSheet();
                }
                foreach (var (r, f, i) in slots)
                {
                    var l = f.lot; int hv = l != null ? Ranch.Harvestable(l) : 0; var rr = PctBox(sc, r, 826, 479, 12, 318); var lb = PctBox(sc, r, 826, 479, 12, 318, 4);
                    string lt2 = (l != null ? Ranch.Aq[l.sp].name.Split('（')[0] : $"{Ranch.AqF[f.type].name.Split('（')[0]}（空）") + (more.TryGetValue(i, out var mm) ? $" +{mm}" : "");
                    Ui.Box(lb, new Color(.08f, .12f, .18f, .8f), l != null ? Ui.Gold : CardLine, 1); Ui.Text(lb, lt2, FitFont(lt2, lb.width, 12), Ui.Ink, TextAnchor.MiddleCenter, false);
                    if (hv > 0) { var hb = new Rect(rr.xMax - 40, rr.y + 4, 36, 30); Ui.Box(hb, Ui.Accent, Ui.Gold2, 1); Ui.Text(hb, "収穫\n可", 10, Ui.Bg, TextAnchor.MiddleCenter, true, false); }
                    if (l != null && l.health < 50) Ui.Text(new Rect(rr.x + 4, rr.y + 2, 24, 24), "!", 18, Ui.Hot, TextAnchor.MiddleCenter, false);
                    if (Ui.Hit(rr) || Ui.Hit(lb)) aqOpen = i;
                }
                // 下のタブ
                var tabs = new List<(string, Action)> { (new[] { "", "管理小屋", "管理棟", "管理センター", "総合研究棟" }[lv], null), ("ふ化場" + (A.extra.Contains("hatchery") ? "" : "（未）"), AquaShopSheet) };
                for (int i = 0; i < A.facs.Count; i++) if (A.facs[i].type == "tidal") { var f = A.facs[i]; int ii = i; tabs.Add(("干潟" + (f.lot != null ? "・" + Ranch.Aq[f.lot.sp].name + (Ranch.Harvestable(f.lot) > 0 ? "（収穫可）" : "") : "（空）"), () => aqOpen = ii)); }
                float tw = (sc.width - 12 - (tabs.Count - 1) * 4) / tabs.Count;
                for (int i = 0; i < tabs.Count; i++) { var tr = new Rect(sc.x + 6 + i * (tw + 4), sc.yMax - 30, tw, 24); Ui.Box(tr, new Color(.1f, .07f, .04f, .8f), Ui.Gold, 1); Ui.Text(tr, tabs[i].Item1, FitFont(tabs[i].Item1, tw, 11), Ui.Gold2, TextAnchor.MiddleCenter, false); if (tabs[i].Item2 != null && Ui.Hit(tr)) tabs[i].Item2(); }
                y = sc.yMax + 8;
                bool anyFeed = A.facs.Any(f => f.lot != null && Ranch.Aq[f.lot.sp].feed != null), needFeed = A.facs.Any(f => f.lot != null && Ranch.Aq[f.lot.sp].feed != null && f.lot.fedDay != S.day), needWater = A.facs.Any(f => f.wqDay != S.day);
                if (Ui.Button(new Rect(x, y, b2, 48), "まとめて給餌", 15, true, needFeed))
                {
                    int n = 0; foreach (var f in A.facs) if (f.lot != null && Ranch.Aq[f.lot.sp].feed != null && f.lot.fedDay != S.day && Ranch.AqFeed(S, f, true, out _)) n++;
                    S.min += 5 + n * 3; S.AddSpec("aqua", n); RDo($"まとめて給餌（{n}設備）");
                }
                if (Ui.Button(new Rect(x + b2 + 8, y, b2, 48), "まとめて水換え・点検", 14, false, needWater)) { foreach (var f in A.facs) if (f.wqDay != S.day) Ranch.AqWater(S, f); RDo("すべての設備で水換え・点検をした"); }
                y += 50;
                Rn3Why(new Rect(x, y, b2, 16), !anyFeed ? "餌のいる魚がいません" : !needFeed ? "今日はもうエサをあげました" : "");
                Rn3Why(new Rect(x + b2 + 8, y, b2, 16), A.facs.Count == 0 ? "設備がありません" : !needWater ? "今日はもう点検しました" : "");
                y += 22;
                string note = "餌在庫：" + (string.Join("・", A.feed.Where(kv => kv.Value > .05).Select(kv => $"{Ranch.Feeds[kv.Key].name.Split('（')[0]} {Ranch.Num(Ranch.R1(kv.Value))}kg")) is var fs && fs != "" ? fs : "なし") + "。設備は買うと自動で置かれます。\n日がたつと育ちます。エサ・水温・水のきれいさ・酸素・入れる数で、育ち方が変わります。";
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 6;
                if (A.facs.Count == 0) { var r0 = new Rect(x, y, w, 60); Ui.Box(r0, Ui.Hex("#1f2a33"), CardLine, 1.2f); Ui.Text(new Rect(x + 10, y, w - 20, 60), "まだ設備がありません。「設備ショップ」で購入すると、上の養殖場に自動で配置されます。", 13, Ui.Ink, TextAnchor.MiddleLeft); y += 66; }
                for (int i = 0; i < A.facs.Count; i++) y = AqCard(S, A.facs[i], i, x, y, w);
                y = StaffPanel(S, "aqua", x, y, w);
                y = ProdHist(S, new[] { "aqua" }, x, y, w);
                var wave = Img.Get("prod", "aq_wave"); if (wave != null) { GUI.DrawTexture(new Rect(x, y, w, w * 150 / 850f), wave, ScaleMode.StretchToFill); y += w * 150 / 850f; }
                return y + 20;
            });
        }
        // 養殖場をわかりやすく（aqua3.js）
        static void Aq3Tag(Rect r, string t, bool ok) { Ui.Box(r, ok ? Ui.Hex("#2f4a1e") : Ui.Hex("#4a2e1a"), new Color(0, 0, 0, 0), 0); Ui.Text(r, t, FitFont(t, r.width, 11), ok ? Ui.Hex("#b8e890") : Ui.Hex("#ffc88a"), TextAnchor.MiddleCenter, false); }
        float Aq3Next(State S, float x, float y, float w)
        {
            var A = S.aqua; var F = Enumerable.Range(0, A.facs.Count).ToList(); int n; string t, d, b; Action act;
            string FName(int i) => Ranch.AqF[A.facs[i].type].name.Split('（')[0];
            var lots = F.Where(i => A.facs[i].lot != null).ToList(); var empty = F.Where(i => A.facs[i].lot == null).ToList();
            string NeedFeed(int i) { var l = A.facs[i].lot; var S0 = Ranch.Aq[l.sp]; if (S0.feed == null) return null; var fid = l.lastFeed ?? S0.feed; return (A.feed.TryGetValue(fid, out var v) ? v : 0) < Ranch.Ration(l) ? fid : null; }
            var nf = lots.Select(NeedFeed).Where(z => z != null).ToList();
            int hungry = lots.Count(i => Ranch.Aq[A.facs[i].lot.sp].feed != null && A.facs[i].lot.fedDay != S.day), dirty = F.Count(i => A.facs[i].wqDay != S.day);
            var hv = lots.Where(i => Ranch.Harvestable(A.facs[i].lot) > 0).ToList();
            if (F.Count == 0) { n = 1; t = "設備を買おう"; d = "まずは育てる場所から。淡水池（¥60,000）ならニジマス・コイ・鮎、海藻ロープ棚（¥30,000）なら餌のいらないワカメ・昆布が育てられます。"; b = "設備ショップ"; act = AquaShopSheet; }
            else if (lots.Count == 0) { n = 2; t = "種苗を入れよう"; d = $"{FName(empty[0])}が空いています。稚魚や海藻の種（種苗）を入れると、育ちはじめます。"; b = "種苗を入れる"; var f0 = A.facs[empty[0]]; act = () => StockSheet(f0); }
            else if (nf.Count > 0) { n = 3; t = "餌を買おう"; d = $"{Ranch.Feeds[nf[0]].name}が足りません。魚は毎日餌を食べます。"; b = "餌を買う"; act = () => FeedBuySheet("aqua"); }
            else if (hungry > 0 || dirty > 0) { n = 4; t = "今日の世話をしよう"; d = string.Join("・", new[] { hungry > 0 ? $"エサをまだあげていない設備 {hungry}" : "", dirty > 0 ? $"水換え・点検をまだしていない設備 {dirty}" : "" }.Where(z => z != "")) + "。ボタン1つで、エサやりと水換え・点検をまとめてできます。"; b = "まとめて世話する";
                act = () => { int k = 0; foreach (var f in A.facs) if (f.lot != null && Ranch.Aq[f.lot.sp].feed != null && f.lot.fedDay != S.day && Ranch.AqFeed(S, f, true, out _)) k++; foreach (var f in A.facs) if (f.wqDay != S.day) Ranch.AqWater(S, f); S.min += 5 + k * 3; S.AddSpec("aqua", k); RDo($"まとめて世話をした（エサやり{k}・水換え）"); }; }
            else if (hv.Count > 0) { n = 5; var f0 = A.facs[hv[0]]; var S0 = Ranch.Aq[f0.lot.sp]; t = "収穫しよう"; d = $"{S0.name}が {Ranch.Harvestable(f0.lot)}{Ranch.UnitN(S0)} 出荷できる大きさです" + (hv.Count > 1 ? $"（ほか{hv.Count - 1}設備）" : "") + "。"; b = "収穫する"; act = () => HarvestSheet(f0); }
            else if (empty.Count > 0) { n = 2; t = "空いている設備がある"; d = $"{FName(empty[0])}が空いています。種苗を入れると、そのぶん多く育てられます。"; b = "種苗を入れる"; var f0 = A.facs[empty[0]]; act = () => StockSheet(f0); }
            else { n = 6; t = "今日の世話は完了！"; d = "1日を終えると育ちます。出荷できる大きさになったら収穫しましょう。"; b = "1日を終える"; act = () => Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => EndDayNow()); }
            float bw = w * .4f, dw = w - bw - 30; float dh = Ui.TextH(d = NextD(d), dw, 12) + 4; float hgt = 46 + 20 + 26 + dh + 12;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            string[] names = { "設備", "種苗", "餌", "世話", "収穫", "1日" }; float sw = (w - 20) / 6;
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
            Ui.Text(new Rect(x + 12, ty + 18, dw, 24), t, 17, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 44, dw, dh), d, 12, Ui.Muted);
            if (Ui.Button(new Rect(x + w - bw - 10, ty + 8, bw, 56), b, FitFont(b, bw, 14), true)) act();
            return y + hgt + 8;
        }
        float AqCard(State S, AqFac f, int i, float x, float y, float w)
        {
            var D = Ranch.AqF[f.type]; var l = f.lot; bool open = aqOpen == i; int cap = Ranch.Cap(f);
            string ups = string.Join("・", f.up.Where(kv => kv.Value > 0).Select(kv => Ranch.AqUp[kv.Key].name.Replace("装置", "") + (kv.Value > 1 ? kv.Value.ToString() : "")));
            var hr = new Rect(x, y, w, 50); Ui.Box(hr, Ui.Hex("#1f2a33"), open ? Ui.Gold : CardLine, 1.2f);
            if (l == null)
            {
                Ui.Text(new Rect(x + 10, y + 2, w - 140, 26), D.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + 10, y + 26, w - 140, 20), $"#{i + 1}・空き", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + w - 150, y, 140, 50), ups == "" ? "設備なし" : ups, 11, Ui.Gold2, TextAnchor.MiddleRight, true);
                if (Ui.Hit(hr)) aqOpen = open ? -1 : i;
                y += 54;
                Aq3Tag(new Rect(x + 8, y, 90, 22), "空いています", false);
                if (Ui.Button(new Rect(x + 104, y, 120, 24), "種苗を入れる", 12)) StockSheet(f);
                y += 30; if (!open) return y;
                float bw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, bw, 44), "種苗を入れる", 15, true)) StockSheet(f);
                if (Ui.Button(new Rect(x + bw + 8, y, bw, 44), "設備強化", 15)) FacUpSheet(f);
                y += 50; string n0 = $"{D.note}・容量{cap:N0}・水温{(f.T.HasValue ? Ranch.Num(f.T.Value) : "—")}℃"; float nh0 = Ui.TextH(n0, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh0), n0, 12, Ui.Muted);
                return y + nh0 + 8;
            }
            var S0 = Ranch.Aq[l.sp]; int hv = Ranch.Harvestable(l); double tf = Ranch.TempF(l.sp, f.T ?? 20); double dens = l.count / (double)cap; string u = Ranch.UnitN(S0);
            Ui.Text(new Rect(x + 10, y + 2, w - 170, 26), S0.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 10, y + 26, w - 170, 20), $"{D.name} #{i + 1}・ロット{l.no}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            var pl = new Rect(x + w - 166, y + 10, 140, 30); string pt = Ranch.Stage(l) + (hv > 0 ? $"・出荷可{hv}{u}" : "");
            Ui.Box(pl, hv > 0 ? new Color(.2f, .4f, .2f, .9f) : new Color(.1f, .1f, .1f, .6f), hv > 0 ? Ui.Ok : CardLine, 1); Ui.Text(pl, pt, FitFont(pt, 140, 12), Ui.Ink, TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(x + w - 24, y, 20, 50), open ? "▲" : "▼", 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
            if (Ui.Hit(hr)) aqOpen = open ? -1 : i;
            y += 54;
            { bool fed = S0.feed == null || l.fedDay == S.day, wq = f.wqDay == S.day; float tx = x + 8;
              Aq3Tag(new Rect(tx, y, 96, 22), S0.feed == null ? "エサ いらない" : fed ? "エサ あげた" : "エサ まだ", fed); tx += 102;
              Aq3Tag(new Rect(tx, y, 96, 22), wq ? "水換え 済み" : "水換え まだ", wq); tx += 102;
              if (hv > 0 && Ui.Button(new Rect(tx, y, 90, 24), "収穫する", 12, true)) HarvestSheet(f); }
            y += 30; if (!open) return y;
            // 絵と数値
            var art = new Rect(x, y, 96, 96); Ui.Box(art, Ui.Hex("#13202a"), CardLine, 1);
            if (l.sp == "eel") { var t = Img.Get("prod", "aq_eel"); if (t != null) GUI.DrawTexture(art, t, ScaleMode.ScaleToFit); }
            else { var spr = Ranch.Art.TryGetValue(l.sp, out var sn) ? sn : Db.I(S0.outId)?.spr; var t = spr != null ? Img.Spr(spr) : null; if (t != null) GUI.DrawTexture(new Rect(art.x + 8, art.y + 8, 80, 80), t, ScaleMode.ScaleToFit); else IngIcon(new Rect(art.x + 8, art.y + 8, 80, 80), S0.outId); }
            float sx = x + 104, sw = w - 104;
            var rows = new List<(string, string, double, double, Color?)>
            {
                ("飼育数", $"{l.count:N0}{u} / {cap:N0}" + (dens > 1 ? " <color=#e45a3d>過密</color>" : ""), 0, 0, null),
                ("サイズ", $"{Ranch.WFmt(l.w / 1000)}（目標{Ranch.WFmt(S0.tw / 1000)}）", l.w, S0.tw, Ui.Hex("#f2c063")),
                ("健康", $"{Math.Round(l.health)}" + (l.dead > 0 ? $"（死亡{l.dead}）" : ""), l.health, 100, HCol(l.health)),
                ("水温", $"<color={(f.T == null || tf > .7 ? "#f6ead6" : tf > .4 ? "#e8b04a" : "#ff7a6a")}>{(f.T.HasValue ? Ranch.Num(f.T.Value) : "—")}℃</color> 適温{S0.temp[0]}〜{S0.temp[1]}℃", 0, 0, null),
                ("水質", $"{Math.Round(f.wq)}", f.wq, 100, HCol(f.wq)), ("酸素", $"{Math.Round(f.o2)}", f.o2, 100, Ui.Hex("#88bbff")),
                ("餌", S0.feed != null ? Ranch.Feeds[l.lastFeed ?? S0.feed].name.Split('（')[0] + (l.fedDay == S.day ? "（今日済）" : "<color=#e8b04a>（未給餌）</color>") : S0.type == "weed" ? "エサはいりません（光と海の栄養で育ちます）" : "エサはいりません（海の小さな生き物を食べて育ちます）", 0, 0, null),
                ("原価", $"{State.Yen((int)Math.Round(l.cost))}（1{u} {State.Yen((int)Math.Round(l.cost / Math.Max(1, l.count + l.sold)))}）", 0, 0, null),
            };
            float ry = y;
            foreach (var (n, v, bv, bm, bc) in rows)
            {
                Ui.Text(new Rect(sx, ry, 56, 20), n, 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                float vx = sx + 58; if (bc.HasValue) { MiniBar(new Rect(vx, ry + 7, 60, 6), bv, bm, bc.Value); vx += 66; }
                Ui.Text(new Rect(vx, ry, sx + sw - vx, 20), v, 12, Ui.Ink, TextAnchor.MiddleLeft, false); ry += 21;
            }
            y = Mathf.Max(y + 100, ry) + 4;
            var acts = new List<(string, Action, bool, bool)>();
            if (S0.feed != null) { acts.Add(("給餌", () => { if (Ranch.AqFeed(S, f, false, out var m)) RDo($"{S0.name}に給餌した"); else RDo(m); }, l.fedDay != S.day, true)); acts.Add(("餌を変える", () => FeedSelSheet(f), true, false)); }
            acts.Add(("水換え・点検", () => { Ranch.AqWater(S, f); RDo("水換え・設備点検をした"); }, f.wqDay != S.day, false));
            acts.Add(("設備強化", () => FacUpSheet(f), true, false)); acts.Add(("履歴", () => LotHistSheet(f), true, false));
            if (S.aqua.extra.Contains("hatchery") && S0.breed != 0 && hv >= 10) acts.Add(("採卵・種苗", () => RDo(Ranch.AqBreed(S, f)), true, false));
            acts.Add(("収穫" + (hv > 0 ? $" {hv}{u}" : ""), () => HarvestSheet(f), hv > 0, true));
            float aw = (w - 12) / 3;
            for (int k = 0; k < acts.Count; k++) if (Ui.Button(new Rect(x + (k % 3) * (aw + 6), y + (k / 3) * 46, aw, 40), acts[k].Item1, FitFont(acts[k].Item1, aw, 14), acts[k].Item4, acts[k].Item3)) acts[k].Item2();
            return y + (acts.Count + 2) / 3 * 46 + 8;
        }
        void AquaShopSheet()
        {
            Sheet("養殖設備ショップ", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0;
                string intro = $"購入した設備は養殖場に自動で配置されます。設備が増えると養殖場の規模が大きくなります。所持金 {State.Yen(S.money)}";
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                foreach (var D in Ranch.AqF.Values) { var k = D.id; y += ItemRow(x, y, w, $"{D.name}  <size=11>容量{D.cap:N0}・{(D.water == "fresh" ? "淡水" : D.water == "sea" ? "海水" : "淡水/海水")}</size>", $"{D.note}・所有{S.aqua.facs.Count(f => f.type == k)}", br => Ui.Button(br, State.Yen(D.price), 13) && Do(() => RDo(Ranch.BuyFac(S, k)))); }
                foreach (var D in Ranch.AqExtra.Values) { var k = D.id; y += ItemRow(x, y, w, D.name, D.note, br => S.aqua.extra.Contains(k) ? Tab(br, "導入済み", true, 13, false) : Ui.Button(br, State.Yen(D.price), 13) && Do(() => { if (S.money < D.price) { Toast("所持金が足りません"); return; } S.money -= D.price; S.aqua.extra.Add(k); RDo($"{D.name}を導入"); })); }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }
        void FacUpSheet(AqFac f)
        {
            Sheet($"{Ranch.AqF[f.type].name}を強化", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0;
                foreach (var U in Ranch.AqUp.Values.Where(U => !(U.id == "autofeed" && new[] { "raft", "tidal", "rope", "net" }.Contains(f.type))))
                {
                    var k = U.id; int lv = f.Up(k); int c = U.price * (lv + 1);
                    y += ItemRow(x, y, w, U.name + (lv > 0 ? $" Lv{lv}" : ""), U.note, br => lv >= Ranch.UpMax(k) ? Tab(br, "最大", true, 13, false) : Ui.Button(br, State.Yen(c), 13) && Do(() => { if (S.money < c) { Toast("所持金が足りません"); return; } S.money -= c; f.up[k] = lv + 1; RDo($"{U.name}を導入"); }));
                }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }
        void StockSheet(AqFac f)
        {
            Sheet($"{Ranch.AqF[f.type].name}に種苗を入れる", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0; int cap = Ranch.Cap(f);
                Ui.Text(new Rect(x, y, w, 22), $"容量 {cap:N0}。適正密度を超えると成長低下・病気が増えます。", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26;
                foreach (var S0 in Ranch.Aq.Values.Where(s => s.fac.Contains(f.type)))
                {
                    int own = S.aqua.seedStock.TryGetValue(S0.id, out var o) ? o : 0; bool off = S0.seasons != null && !S0.seasons.Contains(S.Season);
                    string sub = $"{S0.days}日前後・適温{S0.temp[0]}〜{S0.temp[1]}℃・{S0.note}" + (off ? "・<color=#e8b04a>今は時期外れ</color>" : "") + (own > 0 ? $"・自家種苗{own}" : "");
                    float sh = Ui.TextH(sub, w - 20, 11) + 2; var r = new Rect(x, y, w, 30 + sh + 44); Ui.Box(r, Ui.Hex("#1f2a33"), CardLine, 1.2f);
                    Ui.Text(new Rect(x + 10, y + 4, w - 20, 24), S0.name, 14, Ui.Ink, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + 10, y + 28, w - 20, sh), sub, 11, Ui.Muted);
                    float bw = (w - 32) / 3; int i = 0;
                    foreach (var rt in new[] { .3, .6, .8 })
                    {
                        int n = (int)Math.Max(1, Math.Round(cap * rt, MidpointRounding.AwayFromZero)); int c = Math.Max(0, n - own) * S0.seed; string k = S0.id;
                        string lb = $"{n:N0} {State.Yen(c)}";
                        if (Ui.Button(new Rect(x + 10 + i * (bw + 6), r.yMax - 40, bw, 34), lb, FitFont(lb, bw, 13))) { var m = Ranch.Stock(S, f, k, n); if (f.lot != null) CloseSheet(); RDo(m); }
                        i++;
                    }
                    y += r.height + 6;
                }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }
        void HarvestSheet(AqFac f)
        {
            Sheet("収穫", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0; var l = f.lot; if (l == null) { CloseSheet(); return 0; }
                var S0 = Ranch.Aq[l.sp]; int hv = Ranch.Harvestable(l); string u = Ranch.UnitN(S0);
                string t = $"{S0.name}：出荷可能 {hv}{u}（全{l.count}）。残りはそのまま育て続けられます。\n収穫すると処理して食材在庫へ（丸ごと・ブロックは在庫の「解体する」で部位へ）。市場に出荷して売ることもできます。";
                float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Ink); y += th + 8;
                var opts = new[] { 10, 30, 50, hv }.Where(n => n <= hv && n > 0).Distinct().ToList();
                foreach (var mode in new[] { "inv", "sell" })
                {
                    Ui.Text(new Rect(x, y, w, 22), mode == "inv" ? "在庫へ" : "市場に出荷", 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;
                    float bw = (w - (opts.Count - 1) * 6) / Math.Max(1, opts.Count);
                    for (int i = 0; i < opts.Count; i++)
                    {
                        int n = opts[i]; string md = mode; string lb = (n == hv ? "全数 " : "") + $"{n}{u}";
                        if (Ui.Button(new Rect(x + i * (bw + 6), y, bw, 40), lb, FitFont(lb, bw, 14), md == "inv"))
                        {
                            CloseSheet(); var r = Ranch.AqHarvest(S, f, n, md); State.Save();
                            if (r != null) Toast("収穫：" + r + (md == "inv" && new[] { "room", "fridge", "freezer" }.Any(k => S.StorageUse(k) > State.Cap(k)) ? "\n冷蔵庫が容量オーバー気味です（冷凍・業務用冷蔵庫・出荷を検討）" : ""));
                        }
                    }
                    y += 48;
                }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "やめる", 15)) CloseSheet();
                return y + 58;
            });
        }
        void FeedSelSheet(AqFac f)
        {
            Sheet("餌を選ぶ", ar =>
            {
                var S = State.S; float x = ar.x, w = ar.width, y = 0; var l = f.lot; if (l == null) { CloseSheet(); return 0; } var S0 = Ranch.Aq[l.sp];
                foreach (var F in Ranch.Feeds.Values.Where(F => F.forSp.Contains(S0.type) || F.forSp.Contains(l.sp) || (S0.need != null && F.forSp.Contains(S0.need))))
                {
                    var fid = F.id;
                    y += ItemRow(x, y, w, F.name, $"{F.note}・合い方 {Math.Round(Ranch.FeedMatch(F.id, Ranch.Need[S0.need]) * 100)}%・在庫{Ranch.Num(Ranch.R1(S.aqua.feed.TryGetValue(F.id, out var v) ? v : 0))}kg", br => Tab(br, "これにする", (l.lastFeed ?? S0.feed) == fid, 13) && Do(() => { l.lastFeed = fid; CloseSheet(); State.Save(); }));
                }
                if (Ui.Button(new Rect(x, y + 4, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 58;
            });
        }
        void LotHistSheet(AqFac f)
        {
            Sheet("飼育履歴", ar =>
            {
                float x = ar.x, w = ar.width, y = 0; var l = f.lot; if (l == null) { CloseSheet(); return 0; }
                Ui.Text(new Rect(x, y, w, 24), $"{Ranch.Aq[l.sp].name} ロット{l.no}", 15, Ui.Ink, TextAnchor.MiddleLeft, false); y += 28;
                var hd = new[] { "日", "平均", "健康", "水温", "水質", "酸素", "給餌", "数" }; float cw = w / hd.Length;
                for (int i = 0; i < hd.Length; i++) Ui.Text(new Rect(x + i * cw, y, cw, 20), hd[i], 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
                y += 22;
                if (l.hist.Count == 0) { Ui.Text(new Rect(x, y, w, 22), "一日を終えると記録されます", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26; }
                foreach (var h in Enumerable.Reverse(l.hist))
                {
                    var v = new[] { $"{h[0]}", Ranch.WFmt(h[1] / 1000), $"{h[2]}", $"{h[3]}℃", $"{h[4]}", $"{h[5]}", h[6] != 0 ? "○" : "—", $"{h[7]}" };
                    for (int i = 0; i < v.Length; i++) Ui.Text(new Rect(x + i * cw, y, cw, 20), v[i], 11, Ui.Ink, TextAnchor.MiddleCenter, false);
                    y += 21;
                }
                if (Ui.Button(new Rect(x, y + 6, w, 46), "閉じる", 15, true)) CloseSheet();
                return y + 60;
            });
        }
    }
}
