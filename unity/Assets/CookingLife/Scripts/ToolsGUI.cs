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
                var L = Layout.L(S); var sc = Layout.Score(S);
                Ui.Text(new Rect(x, y, w, 26), $"動線効率 {Math.Round(sc.eff * 100)}%", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                string exp = "大型設備をマス目に配置します。冷蔵庫→シンク→調理台→コンロ→盛り付け台の距離が短いほど、スタッフの調理が速くなります。設備で囲みすぎると通路が狭くなり効率が落ちます。"
                    + (sc.missing.Count > 0 ? $"<color=#ff7a6b>不足：{string.Join("、", sc.missing)}</color>" : $"動線距離 {sc.dist}マス・混雑 {sc.crowd}");
                float eh = Ui.TextH(exp, w, 12) + 4; Ui.Text(new Rect(x, y, w, eh), exp, 12, Ui.Muted); y += eh + 6;
                // 置く道具
                var tools = Layout.Equip.Select(e => (e.id, e.name)).Concat(new[] { ("erase", "撤去") }).ToList();
                float bx = x;
                foreach (var (tid, tn) in tools)
                {
                    float bw = Mathf.Max(56, tn.Length * 14 + 16); if (bx + bw > x + w) { bx = x; y += 40; }
                    bool can = tid == "erase" || Layout.Owned(S, tid);
                    if (Tab(new Rect(bx, y, bw, 34), tn, layTool == tid, 12, can) && can) layTool = tid;
                    bx += bw + 4;
                }
                y += 42;
                // マス目
                float cs = Mathf.Min(64, (w - (L.w - 1) * 4) / L.w), gw = L.w * cs + (L.w - 1) * 4, gx = x + (w - gw) / 2;
                for (int yy = 0; yy < L.h; yy++) for (int xx = 0; xx < L.w; xx++)
                {
                    string k = $"{xx},{yy}"; L.cells.TryGetValue(k, out var t); var e = t != null ? Layout.E(t) : null;
                    var r = new Rect(gx + xx * (cs + 4), y + yy * (cs + 4), cs, cs);
                    if (e != null) { Ui.Fill(r, Ui.Hex(e.col)); Ui.Text(r, e.shortName, (int)(cs * .4f), Ui.Hex("#1a1410"), TextAnchor.MiddleCenter, false, false); }
                    else Ui.Box(r, new Color(1, 1, 1, .04f), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .35f), 1);
                    if (Ui.Hit(r)) { if (layTool == "erase") L.cells.Remove(k); else L.cells[k] = layTool; State.Save(); }
                }
                y += L.h * (cs + 4) + 6;
                Ui.Text(new Rect(x, y, w, 20), "マスをタップすると、選んだ設備を置きます（「撤去」で片付け）", 11, Ui.Muted, TextAnchor.MiddleCenter, false); y += 28;
                Ui.Text(new Rect(x, y, w, 30), "設備の購入", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                foreach (var e in Db.Equips)
                {
                    var eid = e.id; bool ready = eid == "proofer";
                    y += ItemRow(x, y, w, e.name, (e.note ?? "") + (ready ? "" : "（Unity 版では、まだ効果がありません）"), br => S.layoutOwned.Contains(eid)
                        ? Tab(br, "所有", true, 14, false)
                        : Ui.Button(br, $"{State.Yen(e.price)}で購入", 13) && Do(() => Buy(e.name, e.price, () => S.layoutOwned.Add(eid))));
                }
                y += 6; Ui.Text(new Rect(x, y, w, 30), "厨房の拡張", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                y += ItemRow(x, y, w, $"厨房を広げる（{L.w}×{L.h} → {Math.Min(12, L.w + 2)}×{Math.Min(8, L.h + 1)}）", "専門調理エリアを作れる広さに", br => L.w >= 12
                    ? Tab(br, "最大", true, 14, false)
                    : Ui.Button(br, State.Yen(Layout.GrowCost(S)), 13) && Do(() => { var m = Layout.Grow(S); Toast(m ?? "厨房を広げた"); State.Save(); }));
                return y + 20;
            });
        }
        string layTool = "counter";
        static bool Do(Action a) { a(); return true; }
    }
}
