// 冷蔵庫・在庫（ブラウザ版の renderInv と同じ中身）
// 冷蔵庫・冷凍庫・常温棚を切りかえて見る。食材を押すと、場所の移動・廃棄ができる
// （加工＝塩漬け・ピクルス・干物・燻製は、キッチンを作ったあとで入れる）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string invLoc = "fridge", invQ = "";

        void InvGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float y = TopBar("冷蔵庫・在庫");
            float x = 10, w = Ui.W - 20;
            y += Iv3Card(S, x, y + 6, w) + 4;
            y += CanCookButton(x, y + 4, w);   // 今ある食材で作れる料理（conv.js）
            float tw = (w - 12) / 3;
            for (int i = 0; i < 3; i++)
            {
                var (id, name, _) = State.Locs[i];
                int n = S.inv.Count(l => l.loc == id); int wn = S.inv.Count(l => l.loc == id && (l.fresh < 25 || Iv3Soon(l)));
                var tr = new Rect(x + i * (tw + 6), y + 8, tw, 40);
                if (Tab(tr, $"{name}（{n}）", invLoc == id, 15)) { invLoc = id; scroll = Vector2.zero; }
                if (wn > 0) { var br = new Rect(tr.xMax - 20, tr.y - 6, 20, 18); Ui.Box(br, Ui.Hex("#e5533d"), new Color(0, 0, 0, 0), 0); Ui.Text(br, wn.ToString(), 11, Color.white, TextAnchor.MiddleCenter, false); }
            }
            y += 56;
            // 容量
            double use = S.StorageUse(invLoc), cap = State.Cap(invLoc);
            float k = (float)Math.Min(1, use / cap);
            var bar = new Rect(x, y + 4, w - 130, 12);
            Ui.Fill(bar, Ui.Hex("#160e09"));
            Ui.Fill(new Rect(bar.x, bar.y, bar.width * k, bar.height), use > cap ? Ui.Hot : k > .8f ? Ui.Accent : Ui.Ok);
            Ui.Text(new Rect(x + w - 124, y - 4, 124, 28), $"{use / 1000:0.0} / {cap / 1000:0}kg", 14, use > cap ? Ui.Hot : Ui.Muted, TextAnchor.MiddleRight, false);
            y += 26;
            var nq = Field(new Rect(x, y, w, 38), invQ, "食材名で探す");
            if (nq != invQ) { invQ = nq; scroll = Vector2.zero; }
            y += 46;
            var lots = S.inv.Where(l => l.loc == invLoc).Where(l => { var I = Db.I(l.id); return I != null && Match(invQ, l.Name, I.cat, I.id); })
                            .OrderBy(l => l.fresh).ToList();
            Scroll(new Rect(0, y, Ui.W, Ui.H - y), () =>
            {
                float yy = 2, rh = 72;
                if (lots.Count == 0)
                {
                    Ui.Text(new Rect(x, 20, w, 60), S.inv.Any(l => l.loc == invLoc) ? "あてはまる食材がありません" : $"{State.LocName(invLoc)}は空です。\n食材ショップで買うと、ここに入ります。", 15, Ui.Muted, TextAnchor.UpperCenter);
                    return 100;
                }
                foreach (var l in lots)
                {
                    var r = new Rect(x, yy, w, rh - 6);
                    if (r.yMax >= scroll.y - 10 && r.y <= scroll.y + viewH + 10) LotRow(r, l);
                    yy += rh;
                }
                Ui.Text(new Rect(x, yy + 4, w, 40), "鮮度は一日ごとに下がります。冷凍すると、ほぼ止まります。\n古いものから順に料理に使われます。", 12, Ui.Muted, TextAnchor.UpperCenter);
                return yy + 60;
            });
        }

        static Color FreshCol(double f) => f < 25 ? Ui.Hot : f < 55 ? Ui.Accent : Ui.Ok;

        static string Amount(Lot l, Ing I) => l.dish != null ? $"下ごしらえ済み {Math.Round(l.dish.w)}g" : I.ByWeight ? $"{Math.Round(l.amt)}{I.unit}" : $"{Math.Round(l.amt, 1)}{I.unit}（約{Math.Round(I.Grams(l.amt))}g）";

        void LotRow(Rect r, Lot l)
        {
            var I = Db.I(l.id);
            Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            LotIcon(new Rect(r.x + 8, r.y + 8, 50, 50), l);
            float tx = r.x + 66, tw = r.width - 66 - 110;
            Ui.Text(new Rect(tx, r.y + 6, tw, 26), l.Name + (l.frozen ? "  <size=11><color=#9cc3d8>冷凍</color></size>" : ""), 16, Ui.Ink, TextAnchor.MiddleLeft, false);
            string tag = l.rem != null ? $"・<color=#8bf>未解体の残り {Math.Round(Parts.RemWeight(l.rem))}g</color>" : l.age != null ? $"・<color=#9cd>熟成{l.age.days}/{l.age.plan}日</color>" : I.anat != null ? "・<color=#7cc483>解体できる</color>" : "";
            Ui.Text(new Rect(tx, r.y + 34, tw, 26), $"{Amount(l, I)}・<color=#f2b552>{Stars(l.q)}</color>{tag}・{Iv3Tag(l)}", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            // 鮮度
            var fb = new Rect(r.xMax - 102, r.y + 40, 90, 8);
            Ui.Fill(fb, Ui.Hex("#160e09")); Ui.Fill(new Rect(fb.x, fb.y, fb.width * (float)(l.fresh / 100), fb.height), FreshCol(l.fresh));
            Ui.Text(new Rect(r.xMax - 110, r.y + 8, 98, 28), $"鮮度 {Math.Round(l.fresh)}", 13, FreshCol(l.fresh), TextAnchor.MiddleRight, false);
            if (Ui.Hit(r)) LotSheet(l);
        }

        void LotSheet(Lot l)
        {
            var I = Db.I(l.id);
            Sheet(l.Name, area =>
            {
                var S = State.S;
                if (!S.inv.Contains(l)) { CloseSheet(); return 0; }
                float x = area.x, w = area.width, y = 0;
                LotIcon(new Rect(x, y, 96, 96), l);
                string info = $"{(l.dish != null ? "下ごしらえした食材（3日ほどで傷みます）" : I.cat)}\n量　{Amount(l, I)}\n品質　<color=#f2b552>{Stars(l.q)}</color>\n鮮度　<color=#{ColorUtility.ToHtmlStringRGB(FreshCol(l.fresh))}>{Math.Round(l.fresh)}</color>\n保存場所　{State.LocName(l.loc)}（向いているのは{State.LocName(I.store)}）";
                Ui.Text(new Rect(x + 110, y, w - 110, 130), info, 14, Ui.Ink);
                y += 136;
                // 「移す」「する」は、部位の一覧より上に出す（下に隠れないように。キッチンの欄と同じ形）
                bool wrong = l.loc == "room" && I.store == "fridge";
                var pr = new Rect(x, y, w, 8 + 16 + 64 + 16 + 40 + 8 + (wrong ? 22 : 0));
                Ui.Box(pr, new Color(.12f, .07f, .03f, .92f), Ui.Hex("#e2b765"), 1.5f);
                float px = pr.x + 8, pw = pr.width - 16, py = pr.y + 6;
                Ui.Text(new Rect(px, py, pw, 16), "移す（場所を押す）", 11, Ui.Hex("#cfae7a"), TextAnchor.MiddleLeft, false); py += 18;
                var others = State.Locs.Where(c => c.id != l.loc).ToList();
                float tw = (pw - 6 * (others.Count - 1)) / others.Count;
                for (int i = 0; i < others.Count; i++)
                {
                    var (id, name, sn) = others[i]; var tr = new Rect(px + i * (tw + 6), py, tw, 60);
                    bool hit = Ui.Button(tr, "", 10);
                    var ic = Img.Get("facil", id == "fridge" ? "fridge" : id == "freezer" ? "chiller" : "table");
                    if (ic != null) Ui.Fit(new Rect(tr.x + 6, tr.y + 4, tr.width - 12, 34), ic);
                    Ui.Text(new Rect(tr.x, tr.y + 39, tr.width, 19), name + (id == "freezer" ? "（長持ち）" : ""), 13, Ui.Hex("#fbe3b0"), TextAnchor.MiddleCenter, false);
                    if (hit)
                    {
                        bool thaw = l.frozen && id != "freezer";
                        l.loc = id; if (thaw) l.frozen = false;
                        // 同じ場所に同じものがあればまとめる
                        var same = l.dish != null || Parts.Held(l) || l.age != null ? null : S.inv.FirstOrDefault(o => o != l && o.dish == null && !Parts.Held(o) && o.age == null && o.id == l.id && o.q == l.q && o.loc == l.loc && o.frozen == l.frozen && Math.Abs(o.fresh - l.fresh) < 3);
                        if (same != null) { same.fresh = (same.fresh * same.amt + l.fresh * l.amt) / (same.amt + l.amt); same.amt += l.amt; S.inv.Remove(l); }
                        State.Save(); CloseSheet();
                        Toast(thaw ? $"{l.Name}を解凍して{name}へ移しました（食感が少し落ちます）" : $"{l.Name}を{name}へ移しました");
                        return 0;
                    }
                }
                py += 64;
                if (wrong) { Ui.Text(new Rect(px, py, pw, 20), "常温に置くと、冷蔵の約3.5倍の速さで鮮度が落ちます。", 12, Ui.Hot, TextAnchor.MiddleLeft, false); py += 22; }
                Ui.Text(new Rect(px, py, pw, 16), "する", 11, Ui.Hex("#cfae7a"), TextAnchor.MiddleLeft, false); py += 18;
                if (Ui.Button(new Rect(px, py, pw, 36), "廃棄する", 14))
                    Ask($"{l.Name}を廃棄しますか？", "廃棄", () => { S.inv.Remove(l); S.waste++; State.Save(); CloseSheet(); Toast($"{l.Name}を廃棄しました"); });
                y = pr.yMax + 10;
                y += LotPartsUI(x, y, w, l);
                return y + 8;
            });
        }
    }
}
