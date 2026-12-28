using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string ccF = "all";   // すべて／傷みそうな食材を使う
        /// <summary>図鑑・冷蔵庫の「今ある食材で作れる料理」ボタン</summary>
        float CanCookButton(float x, float y, float w)
        {
            if (Ui.Button(new Rect(x, y, w, 40), "今ある食材で作れる料理", 15)) CanCookSheet();
            return 46;
        }
        void CanCookSheet()
        {
            var S = State.S;
            Sheet("今ある食材で作れる料理", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width;
                string h = "冷蔵庫・食材棚にある食材で調べます（傷んだ食材は数えません）";
                float hh = Ui.TextH(h, w, 12); Ui.Text(new Rect(x, y, w, hh), h, 12, Ui.Muted); y += hh + 6;
                float tw = (w - 6) / 2;
                if (Tab(new Rect(x, y, tw, 34), "すべて", ccF == "all", 13)) ccF = "all";
                if (Tab(new Rect(x + tw + 6, y, tw, 34), "傷みそうな食材を使う", ccF == "soon", 13)) ccF = "soon";
                y += 42;
                var L = CanCook.List(S, Iv3Soon);
                var now = ccF == "soon" ? L.now.Where(i => i.soon.Count > 0).ToList() : L.now;
                var one = ccF == "soon" ? L.one.Where(i => i.soon.Count > 0).ToList() : L.one;
                Ui.Text(new Rect(x, y, w, 24), $"今すぐ作れる（{now.Count}品）", 15, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                if (now.Count == 0) { Ui.Text(new Rect(x, y, w, 40), "今ある食材だけで作れる料理はありません。下の「あと1品」を見てみよう。", 12, Ui.Muted); y += 44; }
                foreach (var it in now.Take(40)) y += CcRow(S, it, x, y, w);
                y += 6;
                Ui.Text(new Rect(x, y, w, 24), $"あと1品で作れる（{one.Count}品）", 15, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                if (one.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "ありません", 12, Ui.Muted); y += 28; }
                foreach (var it in one.Take(40)) y += CcRow(S, it, x, y, w);
                return y - rr.y + 10;
            });
        }
        float CcRow(State S, CanCook.Item it, float x, float y, float w)
        {
            var r = it.r; bool lk = !S.discovered.ContainsKey(r.id);
            const float H = 76; var b = new Rect(x, y, w, H);
            Ui.Box(b, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            DishPic(new Rect(b.x + 6, b.y + 8, 62, H - 16), r, lk);
            float bw = 112, tx = b.x + 74, tw = w - 74 - bw - 10;
            string nm = lk ? "？？？（まだ作っていない料理）" : r.name;
            Ui.Text(new Rect(tx, b.y + 4, tw, 22), nm, FitFont(nm, tw, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
            string sub = lk ? "ヒント：" + string.Join("＋", r.need.Take(2).Select(n => string.Join("/", n.ids.Select(IngName)))) : r.genre + (S.discovered.TryGetValue(r.id, out var best) && best > 0 ? $"・最高 {best}点" : "");
            if (it.soon.Count > 0) sub += $"\n<color=#f2c063>傷みそうな{string.Join("・", it.soon.Take(2))}を使う</color>";
            if (it.miss.Count > 0) sub += $"\n<color=#ef9a7a>足りない：{it.miss[0]}</color>";
            Ui.Text(new Rect(tx, b.y + 26, tw, H - 28), sub, 11, Ui.Muted);
            float by = it.miss.Count > 0 ? b.y + 6 : b.y + (H - 32) / 2;
            if (Ui.Button(new Rect(b.xMax - bw - 6, by, bw, 30), "ガイドで作る", 13, it.miss.Count == 0)) { CloseSheet(); StartGuide(new GuideRef { type = "builtin", bid = r.id }); }
            if (it.miss.Count > 0 && Ui.Button(new Rect(b.xMax - bw - 6, by + 34, bw, 30), "買う", 13))
            {
                var d = Sh3Need(S, r);
                if (d.buy.Count == 0) Toast(d.ng ? "今は買えるお店が開いていません" : "足りない食材がありません");
                else { foreach (var bb in d.buy) { cart.TryGetValue(bb.o.Key, out var c); SetCart(bb.o, Math.Max(c.n, bb.n)); } CloseSheet(); Toast($"{string.Join("・", d.miss)}をカートに入れた"); Go("shop"); }
            }
            return H + 6;
        }
    }
}

namespace CookingLife
{
    public partial class App
    {
        /// <summary>キッチンの画面を、元に戻すの記録ではさむ（押しはじめに今の形をとっておき、はなしたあと変わっていれば記録）</summary>
        void KitchenUndoGUI()
        {
            var S = State.S; var e = Event.current;
            var ur = new Rect(Ui.W - 226, 9, 78, 40);
            bool onUndo = ur.Contains(e.mousePosition);
            if (e.rawType == EventType.MouseDown && S != null && sheetDraw == null && askText == null && !onUndo) Undo.Begin(S);
            bool up = e.rawType == EventType.MouseUp;
            KitchenGUI();
            if (up && screen == "kitchen") Undo.Commit(State.S);
            if (screen == "kitchen" && Undo.Count > 0 && sheetDraw == null && askText == null)
            {
                if (Ui.Button(ur, "戻す", 15))
                {
                    var lb = Undo.Do(State.S);
                    if (lb != null) { sel.Clear(); ptrOn = false; State.Save(); Toast("元に戻した：" + lb); }
                }
            }
        }
    }
}
