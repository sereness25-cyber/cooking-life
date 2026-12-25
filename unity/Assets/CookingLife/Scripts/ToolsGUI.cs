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

        float ItemRow(float x, float y, float w, string title, string sub, Func<Rect, bool> button)
        {
            float sh = Ui.TextH(sub, w - 150, 12) + 4, h = Mathf.Max(64, 34 + sh);
            var r = new Rect(x, y, w, h);
            Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            Ui.Text(new Rect(r.x + 10, r.y + 6, w - 150, 26), title, 16, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(r.x + 10, r.y + 32, w - 150, sh), sub, 12, Ui.Muted);
            button(new Rect(r.xMax - 132, r.y + (h - 40) / 2, 122, 40));
            return h + 6;
        }

        void ToolsGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("調理器具・設備");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                Ui.Text(new Rect(x, y, w, 30), "フライパン", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                foreach (var p in Db.Pans)
                {
                    string sub = $"{p.note}・熱応答{(p.resp > .05 ? "速い" : p.resp > .03 ? "普通" : "遅い")}・蓄熱{(p.cap > 2 ? "高" : p.cap > 1.2 ? "中" : "低")}";
                    var pid = p.id;
                    y += ItemRow(x, y, w, p.name, sub, br => S.pans.Contains(pid)
                        ? Tab(br, S.panTool == pid ? "使用中" : "使う", S.panTool == pid, 14) && Do(() => { S.panTool = pid; State.Save(); Toast($"{p.name}を使う"); })
                        : Ui.Button(br, $"{State.Yen(p.price)}で購入", 13) && Do(() => Buy(p.name, p.price, () => S.pans.Add(pid))));
                }
                y += 8;
                Ui.Text(new Rect(x, y, w, 30), "包丁", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                foreach (var k in Db.Knives)
                {
                    var kid = k.id;
                    y += ItemRow(x, y, w, k.name, k.note ?? "", br => S.knives.Contains(kid)
                        ? Tab(br, S.knife == kid ? "使用中" : "使う", S.knife == kid, 14) && Do(() => { S.knife = kid; State.Save(); })
                        : Ui.Button(br, $"{State.Yen(k.price)}で購入", 13) && Do(() => Buy(k.name, k.price, () => { S.knives.Add(kid); S.knife = kid; S.sharp = 100; })));
                }
                {
                    string sub = $"使うほど落ちる。砥石で研ぐ（手動）か、研ぎ屋に出す（{State.Yen(1200)}・すぐ）";
                    float sh = Ui.TextH(sub, w - 20, 12) + 4; var r = new Rect(x, y, w, 84 + sh);
                    Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 6, w - 20, 26), $"切れ味 {Math.Round(S.sharp)}%", 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 32, w - 20, sh), sub, 12, Ui.Muted);
                    float bw = (w - 26) / 2;
                    if (Ui.Button(new Rect(r.x + 10, r.yMax - 46, bw, 40), S.tools.Contains("whetstone") ? "砥石で研ぐ" : "砥石がありません", 14, false, S.tools.Contains("whetstone")))
                    { S.sharp = Math.Min(100, S.sharp + 35); var m = S.AddXP("knife", 4); State.Save(); Toast(m ?? $"研いだ（切れ味 {Math.Round(S.sharp)}%）"); }
                    if (Ui.Button(new Rect(r.x + 16 + bw, r.yMax - 46, bw, 40), "研ぎ屋に出す", 14)) Buy("研ぎ直し", 1200, () => S.sharp = 100);
                    y += r.height + 14;
                }
                Ui.Text(new Rect(x, y, w, 30), "計測器・設備", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                foreach (var g in Db.Gears)
                {
                    var gid = g.id;
                    y += ItemRow(x, y, w, g.name, g.note ?? "", br => S.tools.Contains(gid)
                        ? Tab(br, "所有", true, 14, false)
                        : Ui.Button(br, $"{State.Yen(g.price)}で購入", 13) && Do(() => { if (gid == "license_fugu" && S.SpecLv("washoku") < 2) { Toast("受験資格：和食・魚の下処理 Lv2 以上"); return; } Buy(g.name, g.price, () => S.tools.Add(gid)); if (gid == "license_fugu" && S.tools.Contains(gid)) Toast("ふぐ処理師免許を取得した！ふぐの仕入れ・解体・提供が可能に"); }));
                }
                return y + 20;
            });
        }

        void LayoutGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("厨房レイアウト");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                Ui.Text(new Rect(x, y, w, 44), "設備を買うと、キッチンで使えるようになります。\n（設備の並べかえ・動線は Unity 版ではまだ準備中です）", 13, Ui.Muted); y += 52;
                Ui.Text(new Rect(x, y, w, 30), "設備の購入", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                foreach (var e in Db.Equips)
                {
                    var eid = e.id; bool ready = eid == "proofer";
                    y += ItemRow(x, y, w, e.name, (e.note ?? "") + (ready ? "" : "（Unity 版では、まだ効果がありません）"), br => S.layoutOwned.Contains(eid)
                        ? Tab(br, "所有", true, 14, false)
                        : Ui.Button(br, $"{State.Yen(e.price)}で購入", 13) && Do(() => Buy(e.name, e.price, () => S.layoutOwned.Add(eid))));
                }
                return y + 20;
            });
        }
        static bool Do(Action a) { a(); return true; }
    }
}
