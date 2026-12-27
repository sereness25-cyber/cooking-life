// 「調理器具・設備」をユーザーの絵どおりの見た目に（ブラウザ版 fac5.js）
// 看板の絵・タブの包丁とお店・レベルアップの帯・設備の絵・コイン。絵は img/facil/
using System;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static string FaKey(string id) => id == "storage" ? "fridge" : id == "counter" ? "table" : id == "flow" ? "chef" : id;
        /// <summary>上の看板の絵。高さを返す</summary>
        float FaBanner(float y)
        {
            var t = Img.Get("facil", "banner"); if (t == null) return 0;
            float h = Ui.W * t.height / t.width; GUI.DrawTexture(new Rect(0, y, Ui.W, h), t, ScaleMode.StretchToFill); return h + 6;
        }
        /// <summary>帯の絵（レベルアップ）か、文字の札（設備を買う）</summary>
        float FaHeading(float x, float y, float w, string text)
        {
            var t = text == "レベルアップ" ? Img.Get("facil", "ribbon") : null;
            if (t != null) { float iw = Mathf.Min(w, 330), ih = iw * t.height / t.width; GUI.DrawTexture(new Rect(x + (w - iw) / 2, y, iw, ih), t, ScaleMode.StretchToFill); return ih + 8; }
            float pw = 200; var r = new Rect(x + (w - pw) / 2, y + 2, pw, 40); Ui.Box(r, Ui.Hex("#4a2b14"), Ui.Hex("#c99a4a"), 2); Ui.Text(r, text, 17, Ui.Hex("#fbe3b0"), TextAnchor.MiddleCenter, false); return 50;
        }
        /// <summary>金色の値段ボタン（コインの絵つき）</summary>
        bool FaBuyBtn(Rect br, int price)
        {
            bool hit = Ui.Button(br, "     " + State.Yen(price), 13, true);
            var coin = Img.Get("facil", "coin"); if (coin != null) GUI.DrawTexture(new Rect(br.x + 12, br.y + (br.height - 18) / 2, 18, 18), coin, ScaleMode.ScaleToFit);
            return hit;
        }
        /// <summary>緑の札（使用中・所有・導入済み）</summary>
        bool FaDone(Rect br, string text, bool click = false)
        {
            Ui.Box(br, new Color(.24f, .43f, .16f, .18f), Ui.Hex("#6fcf4a"), 1.5f); Ui.Text(br, text, 13, Ui.Hex("#9be06a"), TextAnchor.MiddleCenter, false);
            return click && Ui.Hit(br);
        }
        /// <summary>設備の1行：左に絵、まん中に名前・Lv・説明、右に値段（コイン）か「導入済み」</summary>
        float FaRow(float x, float y, float w, string id, string title, int lv, int max, string sub, int price, bool done, Action buy)
        {
            float iw = 64, tx = x + 12 + iw + 10, bw = 112, tw = w - (tx - x) - bw - 16;
            float th = Ui.TextH(title, tw, 16) + 2, sh = Ui.TextH(sub, tw, 12) + 4, h = Mathf.Max(iw + 24, 14 + th + (max > 0 ? 30 : 4) + sh + 10);
            var r = new Rect(x, y, w, h); Ui.Box(r, Ui.Hex("#33200f"), Ui.Hex("#c99a4a"), 2);
            var ic = Img.Get("facil", FaKey(id)); if (ic != null) GUI.DrawTexture(new Rect(x + 12, y + (h - iw) / 2, iw, iw), ic, ScaleMode.ScaleToFit);
            float yy = y + 10; Ui.Text(new Rect(tx, yy, tw, th), title, 16, Ui.Ink); yy += th + 2;
            if (max > 0)
            {
                var pr = new Rect(tx, yy, 62, 20); Ui.Box(pr, new Color(0, 0, 0, 0), Ui.Hex("#c99a4a"), 1.5f); Ui.Text(pr, $"Lv{lv}/{max}", 11, Ui.Hex("#f3d79a"), TextAnchor.MiddleCenter, false);
                for (int i = 0; i < max; i++) Ui.Fill(new Rect(tx + 68 + i * 26, yy + 7, 22, 6), i < lv ? Ui.Hex("#f2b552") : new Color(1, 1, 1, .12f));
                yy += 26;
            }
            Ui.Text(new Rect(tx, yy, tw, sh), sub, 12, Ui.Muted);
            var br = new Rect(r.xMax - bw - 10, y + (h - 40) / 2, bw, 40);
            if (done) { Ui.Box(br, new Color(.24f, .43f, .16f, .18f), Ui.Hex("#6fcf4a"), 1.5f); Ui.Text(br, max > 0 ? "最大" : "導入済み", 13, Ui.Hex("#9be06a"), TextAnchor.MiddleCenter, false); }
            else
            {
                if (Ui.Button(br, "     " + State.Yen(price), 13, true)) buy();
                var coin = Img.Get("facil", "coin"); if (coin != null) GUI.DrawTexture(new Rect(br.x + 12, br.y + 11, 18, 18), coin, ScaleMode.ScaleToFit);
            }
            return h + 8;
        }
    }
}
