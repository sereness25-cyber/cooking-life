// カフェの画面の「ショーケース」（ブラウザ版 sweets2.js の caseHTML・caseSheet）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        /// <summary>カフェの操作の下にショーケースを描く。使った高さを返す</summary>
        float CaseGUI(float y0)
        {
            var S = State.S; var L = Showcase.List(S); float x = 10, w = Ui.W - 20, y = y0 + 8;
            float tw = 78; int per = Mathf.Max(1, (int)((w - 20 + 4) / (tw + 4))); int rows = (L.Count + per - 1) / per;   // 並べきれないときは折り返す
            float h = L.Count > 0 ? 70 + rows * 80 : 110;
            var r = new Rect(x, y, w, h);
            Ui.Box(r, Ui.Hex("#2e1f12"), Ui.Hex("#c99a4c"), 1.5f);
            Ui.Text(new Rect(x + 10, y + 6, 140, 24), "<b>ショーケース</b>", 15, Ui.Hex("#ffd98a"), TextAnchor.MiddleLeft, false);
            if (L.Count > 0 && Ui.Button(new Rect(r.xMax - 82, y + 6, 72, 30), "下げる", 13)) CaseSheet();
            Ui.Text(new Rect(x + 10, y + 32, w - 20, 34), $"{L.Count}/{Showcase.Max}個・レストランのお客さんが料理や飲み物と一緒に買っていきます", 11, Ui.Hex("#cfb68c"), TextAnchor.UpperLeft);
            float iy = y + 66;
            if (L.Count == 0) Ui.Text(new Rect(x + 10, iy, w - 20, 40), "まだ何もありません。キッチンでスイーツを作り、完成画面の「ショーケースに並べる」で置けます。", 12, Ui.Hex("#d8c4a0"), TextAnchor.UpperLeft);
            else
            {
                for (int i = 0; i < L.Count; i++)
                {
                    var it = L[i]; var tr = new Rect(x + 10 + (i % per) * (tw + 4), iy + (i / per) * 80, tw, 76);
                    Ui.Box(tr, Ui.Hex("#2a1b0e"), Ui.Hex("#6b5030"), 1f);
                    var R = it.match != null && Db.RecipeOf.TryGetValue(it.match, out var rr) ? rr : null;
                    var tex = R != null && R.art != null ? Img.Spr(R.art) : null;
                    if (tex != null) Ui.Fit(new Rect(tr.x + 6, tr.y + 3, tr.width - 12, 38), tex);
                    Ui.Text(new Rect(tr.x, tr.y + 42, tr.width, 16), it.name, FitFont(it.name, tr.width - 4, 11), Ui.Hex("#fbe3b0"), TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(tr.x, tr.y + 58, tr.width, 15), $"{State.Yen(it.price)}・{it.score}点", 10, Ui.Hex("#cfb68c"), TextAnchor.MiddleCenter, false);
                }
            }
            return h + 16;
        }

        void CaseSheet()
        {
            Sheet("ショーケース", area =>
            {
                var S = State.S; var L = Showcase.List(S); float x = area.x, w = area.width, y = 0;
                Ui.Text(new Rect(x, y, w, 22), "下げたスイーツは片付けます（値段は仮）", 12, Ui.Muted); y += 26;
                if (L.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "ショーケースは空です", 14, Ui.Muted); return y + 30; }
                foreach (var it in L.ToList())
                {
                    var rr = new Rect(x, y, w, 52); Ui.Box(rr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    Ui.Text(new Rect(x + 10, y + 4, w - 110, 24), it.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 26, w - 110, 20), $"{State.Yen(it.price)}・{it.score}点・{it.day}日目に並べた", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(rr.xMax - 90, y + 9, 80, 34), "下げる", 13)) { L.Remove(it); State.Save(); Toast($"「{it.name}」を下げた"); return y; }
                    y += 58;
                }
                return y;
            });
        }
    }
}
