// 調理器具・設備（ブラウザ版 renderTools）と、厨房設備の購入（ブラウザ版 厨房レイアウトの「設備の購入」）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        void Buy(string name, int price, Action got)
        {
            var S = State.S; if (S.money < price) { Toast("所持金が足りません"); return; }
            S.money -= price; got(); State.Save(); Toast($"{name}を購入");
        }

        float ItemRow(float x, float y, float w, string title, string sub, Func<Rect, bool> button, bool gold = false)
        {
            float sh = Ui.TextH(sub, w - 150, 12) + 4, h = Mathf.Max(64, 34 + sh);
            var r = new Rect(x, y, w, h);
            if (gold) Ui.Box(r, Ui.Hex("#33200f"), Ui.Hex("#c99a4a"), 2); else Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            Ui.Text(new Rect(r.x + 10, r.y + 6, w - 150, 26), title, 16, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(r.x + 10, r.y + 32, w - 150, sh), sub, 12, Ui.Muted);
            button(new Rect(r.xMax - 132, r.y + (h - 40) / 2, 122, 40));
            return h + 6;
        }

        float ItemRowPop(float x, float y, float w, string title, string sub, Func<Rect, bool> button, bool gold = false)
        {
            // 一覧は名前と値段のボタンだけの1行。名前を押すと説明がポップアップで出る（compact.js）
            float h = 50; var r = new Rect(x, y, w, h);
            if (gold) Ui.Box(r, Ui.Hex("#33200f"), Ui.Hex("#c99a4a"), 2); else Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            string tl = title + (string.IsNullOrEmpty(sub) ? "" : "  ›");
            Ui.Text(new Rect(r.x + 12, r.y, w - 150, h), tl, FitFont(tl, w - 150, 15), Ui.Ink, TextAnchor.MiddleLeft, false);
            bool pressed = button(new Rect(r.xMax - 132, r.y + 6, 122, 38));
            if (!pressed && !string.IsNullOrEmpty(sub) && Ui.Hit(new Rect(r.x, r.y, w - 140, h)))
                Sheet(title, rr =>
                {
                    float sh = Ui.TextH(sub, rr.width, 14) + 4;
                    Ui.Text(new Rect(rr.x, rr.y, rr.width, sh), sub, 14, Ui.Ink);
                    if (button(new Rect(rr.xMax - 170, rr.y + sh + 10, 170, 44))) CloseSheet();
                    return sh + 64;
                });
            return h + 6;
        }

        /// <summary>「調理器具」「設備の拡張」を切りかえるタブ（ブラウザ版 tools2.js）</summary>
        float ToolTabs(float x, float y, float w, string cur)
        {
            y += FaBanner(y);   // 看板の絵（ユーザーの絵）
            float bw = (w - 8) / 2;
            var items = new[] { ("tools", "調理器具", "包丁・フライパン・計測器"), ("layout", "設備の拡張", "保管庫・作業台・オーブン など") };
            for (int i = 0; i < 2; i++)
            {
                var r = new Rect(x + i * (bw + 8), y, bw, 56); bool on = items[i].Item1 == cur;
                Ui.Box(r, on ? Ui.Hex("#eeb85a") : new Color(0, 0, 0, .2f), on ? Ui.Hex("#ffe2a0") : new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .45f), 1.5f);
                var tic = Img.Get("facil", i == 0 ? "knife" : "shop"); float ix = tic != null ? 46 : 0;
                if (tic != null) GUI.DrawTexture(new Rect(r.x + 6, r.y + 6, 40, 44), tic, ScaleMode.ScaleToFit);
                Ui.Text(new Rect(r.x + ix, r.y + 6, r.width - ix, 24), items[i].Item2, 15, on ? Ui.Hex("#2a1a0c") : Ui.Ink, TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(r.x + ix, r.y + 30, r.width - ix, 20), items[i].Item3, FitFont(items[i].Item3, r.width - ix - 4, 10), on ? Ui.Hex("#4a3418") : Ui.Muted, TextAnchor.MiddleCenter, false);
                if (!on && Ui.Hit(r)) Go(items[i].Item1);
            }
            return y + 66;
        }
        void ToolsGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("調理器具・設備");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 0;
                y = ToolTabs(x, y, w, "tools");
                y += FaHeading(x, y, w, "フライパン");
                foreach (var p in Db.Pans)
                {
                    string sub = $"{p.note}。火加減の伝わり方：{(p.resp > .05 ? "速い" : p.resp > .03 ? "ふつう" : "ゆっくり")}・熱のたまりやすさ：{(p.cap > 2 ? "高い" : p.cap > 1.2 ? "ふつう" : "低い")}";
                    var pid = p.id;
                    y += ItemRowPop(x, y, w, p.name, sub, br => S.pans.Contains(pid)
                        ? (S.panTool == pid ? FaDone(br, "使用中") : Tab(br, "使う", false, 14)) && Do(() => { S.panTool = pid; State.Save(); Toast($"{p.name}を使う"); })
                        : FaBuyBtn(br, p.price) && Do(() => Buy(p.name, p.price, () => S.pans.Add(pid))), true);
                }
                y += 8;
                y += FaHeading(x, y, w, "包丁");
                foreach (var k in Db.Knives)
                {
                    var kid = k.id;
                    y += ItemRowPop(x, y, w, k.name, k.note ?? "", br => S.knives.Contains(kid)
                        ? (S.knife == kid ? FaDone(br, "使用中") : Tab(br, "使う", false, 14)) && Do(() => { S.knife = kid; State.Save(); })
                        : FaBuyBtn(br, k.price) && Do(() => Buy(k.name, k.price, () => { S.knives.Add(kid); S.knife = kid; S.sharp = 100; })), true);
                }
                {
                    string sub = $"使うほど切れ味が落ちます。砥石で自分で研ぐか、研ぎ屋さんに頼むとすぐもどります（{State.Yen(1200)}）";
                    float sh = Ui.TextH(sub, w - 20, 12) + 4; var r = new Rect(x, y, w, 84 + sh);
                    Ui.Box(r, Ui.Hex("#33200f"), Ui.Hex("#c99a4a"), 2);
                    Ui.Text(new Rect(r.x + 10, r.y + 6, w - 20, 26), $"切れ味 {Math.Round(S.sharp)}%", 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 32, w - 20, sh), sub, 12, Ui.Muted);
                    float bw = (w - 26) / 2;
                    if (Ui.Button(new Rect(r.x + 10, r.yMax - 46, bw, 40), S.tools.Contains("whetstone") ? "砥石で研ぐ" : "砥石がありません", 14, false, S.tools.Contains("whetstone")))
                    { S.sharp = Math.Min(100, S.sharp + 35); var m = S.AddXP("knife", 4); State.Save(); Toast(m ?? $"研いだ（切れ味 {Math.Round(S.sharp)}%）"); }
                    if (Ui.Button(new Rect(r.x + 16 + bw, r.yMax - 46, bw, 40), "研ぎ屋に出す", 14)) Buy("研ぎ直し", 1200, () => S.sharp = 100);
                    y += r.height + 14;
                }
                y += FaHeading(x, y, w, "計測器・設備");
                foreach (var g in Db.Gears)
                {
                    var gid = g.id;
                    y += ItemRowPop(x, y, w, g.name, g.note ?? "", br => S.tools.Contains(gid)
                        ? FaDone(br, "所有")
                        : FaBuyBtn(br, g.price) && Do(() => { if (gid == "license_fugu" && S.SpecLv("washoku") < 2) { Toast("受けられる条件：和食・魚の下処理が Lv2 以上"); return; } Buy(g.name, g.price, () => S.tools.Add(gid)); if (gid == "license_fugu" && S.tools.Contains(gid)) Toast("ふぐ処理師免許を取得した！ふぐを仕入れて、さばいて、お客さんに出せるようになりました"); }), true);
                }
                return y + 20;
            });
        }

        // 設備の拡張（ブラウザ版 facil.js）。マス目に並べるのはやめて、お金でレベルアップする
        static readonly (string id, string name, int max, int[] price)[] FacUp = {
            ("storage", "保管庫を大きくする", 4, new[] { 20000, 40000, 80000, 150000 }),
            ("counter", "作業台を広げる", 2, new[] { 30000, 80000 }),
            ("flow", "動線を整える", 2, new[] { 25000, 60000 }),
            ("stove", "コンロの火力を上げる", 2, new[] { 20000, 50000 }) };
        static readonly (string id, string name, int price, string eff)[] FacBuy = {
            ("dishwasher", "食洗機", 15000, "スタッフが料理を作ったときの疲れ −40%"),
            ("proofer", "発酵器", 8000, "ボウルでパン生地を35℃で発酵させられます"),
            ("smoker", "燻製器", 12000, "冷蔵庫の「加工」で燻製が作れます"),
            ("sousvide", "低温調理器", 25000, "鍋に「低温調理 63℃」ボタンがつきます。お湯を63℃に保って、お肉をしっとり仕上げます"),
            ("chiller", "ブラストチラー", 30000, "作り置きの料理の鮮度が、半分の速さでしか落ちなくなります"),
            ("icemaker", "製氷機", 10000, "透明な氷が作れます。冷たいドリンク（カクテル・ジュース）の見た目と口当たりの点が +3 になります"),
            ("pizzaoven", "ピザ窯", 40000, "オーブンを450℃まで上げられます（ふつうは250℃まで）"),
            ("ricecooker", "業務用炊飯器", 18000, "鍋でご飯が1.6倍の速さで炊けます"),
            ("vacuum", "真空包装機", 22000, "冷蔵庫・冷凍庫の食材の鮮度の落ち方 −40%"),
            ("fproc", "フードプロセッサー", 28000, "まな板で選んだ食材を、ボタン1つでみじん切り（野菜）・角切り（肉・魚など）・薄切りにできます（包丁の切れ味は落ちません）"),
            ("peeler", "皮むき機", 32000, "まな板で選んだ野菜の皮を、ボタン1つでむけます"),
            ("heatlamp", "保温ランプ", 15000, "お皿に盛った料理が冷めにくくなります（冷める速さが3分の1）"),
            ("stove2", "コンロを増やす（2台目）", 45000, "フライパンと鍋をもう1つずつ使えます（フライパン・鍋の画面の「コンロ1｜コンロ2」で切りかえます。見ていない方も、火は通り続けます）"),
            ("dessert", "デザート台", 35000, "皿の画面で、生クリームなどを指で「絞る」・果物を「のせる」・粉砂糖などを「ふる」飾りつけができます（見た目の点が上がります）") };
        static string FacEff(string id, int lv) => id == "stove" ? $"フライパン・鍋の温まる速さ {100 + lv * 30}%" : id == "storage" ? $"冷蔵庫・冷凍庫・常温棚に入る量 ×{1 + lv * .5:0.0}" : id == "counter" ? $"スタッフが同時に作れる料理 {2 + lv * 2}品" : $"スタッフの調理の速さ {100 + lv * 10}%";
        static int FacLv(State S, string id) => id == "stove" ? S.facStove : id == "storage" ? S.facStorage : id == "counter" ? S.facCounter : S.facFlow;
        void LayoutGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("調理器具・設備");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 0;
                y = ToolTabs(x, y, w, "layout");
                string exp = "お金を払って設備をよくします。よくするほど、たくさんしまえるようになり、スタッフの料理も上手になります。";
                float eh = Ui.TextH(exp, w, 12) + 4; Ui.Text(new Rect(x, y, w, eh), exp, 12, Ui.Muted); y += eh + 8;
                y += FaHeading(x, y, w, "レベルアップ");
                foreach (var f in FacUp)
                {
                    var ff = f; int lv = FacLv(S, f.id); bool mx = lv >= f.max;
                    string sub = $"いま：{FacEff(f.id, lv)}" + (mx ? "" : $"\n<color=#9be06a>→ 次：{FacEff(f.id, lv + 1)}</color>");
                    y += FaRow(x, y, w, f.id, f.name, lv, f.max, sub, mx ? 0 : f.price[lv], mx, () => Buy(ff.name, ff.price[lv], () => { if (ff.id == "stove") S.facStove++; else if (ff.id == "storage") S.facStorage++; else if (ff.id == "counter") S.facCounter++; else S.facFlow++; }));
                }
                y += 6; y += FaHeading(x, y, w, "設備を買う");
                foreach (var e in FacBuy)
                {
                    var ee = e;
                    y += FaRow(x, y, w, e.id, e.name, 0, 0, e.eff, e.price, S.layoutOwned.Contains(e.id), () => Buy(ee.name, ee.price, () => S.layoutOwned.Add(ee.id)));
                }
                return y + 20;
            });
        }
        string layTool = "counter";
        static bool Do(Action a) { a(); return true; }
    }
}
