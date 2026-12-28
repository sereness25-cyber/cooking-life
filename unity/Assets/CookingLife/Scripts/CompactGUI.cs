using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    /// <summary>全体をコンパクトに（ブラウザ版 compact.js）：案内カードをたたむ・キッチンの「その他」</summary>
    public partial class App
    {
        readonly Dictionary<string, bool> nextOpen = new Dictionary<string, bool>();
        /// <summary>案内カードを開いているか（はじめたばかり＝料理5品までは開いておく）</summary>
        bool NextIsOpen => nextOpen.TryGetValue(screen, out var o) ? o : (State.S?.dishes ?? 0) < 5;
        string NextD(string d) => NextIsOpen ? d : "";
        /// <summary>「次にやること ▾くわしく」。押すと説明を出す・しまう</summary>
        void NextLabel(Rect r, string text = "次にやること")
        {
            Ui.Text(r, text + (NextIsOpen ? "　<color=#c9b08a>▴ とじる</color>" : "　<color=#c9b08a>▾ くわしく</color>"), 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            if (Ui.Hit(new Rect(r.x - 4, r.y - 4, r.width + 8, r.height + 8))) nextOpen[screen] = !NextIsOpen;
        }

        /// <summary>キッチンの「その他」：献立・作れる料理・お弁当・日記・カフェ</summary>
        void MoreSheet()
        {
            var S = State.S;
            Sheet("その他", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width; var P = Plan.St(S); var B = Bento.St(S); var D = Diary.St(S);
                Ui.Text(new Rect(x, y, w, 20), "料理のまわりの便利な機能", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26;
                var it = new (string t, string s, Action a)[]
                {
                    ("今日の献立", P.items.Count > 0 ? $"{P.items.Count}品・あと{Plan.Left(S)}品" : "作りたい料理を決める", () => PlanSheet()),
                    ("今ある食材で作れる料理", "冷蔵庫の食材から探す", CanCookSheet),
                    ("お弁当", $"棚 {B.shelf.Count}/{Bento.Shelf}" + (B.order != null ? "・注文あり" : ""), BentoSheet),
                    ("料理日記", $"{D.list.Count}品", DiarySheet),
                    ("カフェ・バーへ", "コーヒー・紅茶・カクテル", () => { CloseSheet(); Go("cafe"); })
                };
                float cw = (w - 8) / 2;
                for (int i = 0; i < it.Length; i++)
                {
                    var r = new Rect(x + (i % 2) * (cw + 8), y + (i / 2) * 76, cw, 68);
                    if (Ui.Button(r, "", 14)) { it[i].a(); return y - rr.y; }
                    Ui.Text(new Rect(r.x + 12, r.y + 8, r.width - 20, 26), it[i].t, FitFont(it[i].t, r.width - 20, 15), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 12, r.y + 36, r.width - 20, 22), it[i].s, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                }
                y += (it.Length + 1) / 2 * 76;
                return y - rr.y + 10;
            });
        }
    }
}
