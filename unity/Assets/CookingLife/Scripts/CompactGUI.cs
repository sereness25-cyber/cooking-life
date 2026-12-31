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

        /// <summary>ホームの「次の目標」「今日の依頼」「今日のメモ」を小さな3つのボタンに。押すとポップアップで開く</summary>
        float TodayChips(float x, float y, float w)
        {
            var S = State.S; var chips = new List<(string label, string val, bool hot, Action open)>();
            int gi = Goal.Index(S);
            if (gi < Goal.All.Length) chips.Add(($"目標 {gi + 1}/{Goal.All.Length}", Goal.All[gi].t, true, () => Sheet("次の目標", rr => { nextOpen["hub"] = true; return GoalGUI(rr.x, rr.y, rr.width) - rr.y; })));
            var Q = Quest.Get(S); int done = Q.list.Count(it => it.got); bool claim = Q.list.Any(it => !it.got && Quest.Prog(S, it) >= Quest.DefOf(it.id).n);
            chips.Add(("今日の依頼", $"{done}/{Q.list.Count}" + (claim ? " 受取可" : ""), claim, () => Sheet("今日の依頼", rr => { hubQuestOpen = true; return QuestGUI(rr.x, rr.y, rr.width) - rr.y; })));
            var notes = HubNotes(S); bool soon = S.inv.Any(Iv3Soon);
            if (notes.Count > 0) chips.Add(("今日のメモ", $"{notes.Count}件" + (soon ? "・傷みそう" : ""), soon, () => Sheet("今日のメモ", rr => { hubNotesOpen = true; return HubNotesGUI(rr.x, rr.y, rr.width, true) - rr.y; })));
            if (S.tut == null || !S.tut.on) chips.Add(("長者番付", Ranking.ChipVal(S), true, RankSheet));   // 最終目標（ranking.js）
            float gap = 6, cw = (w - gap * (chips.Count - 1)) / chips.Count;
            for (int i = 0; i < chips.Count; i++)
            {
                var c = chips[i]; var r = new Rect(x + i * (cw + gap), y, cw, 50);
                if (Ui.Button(r, "", 13)) c.open();
                if (c.hot) Ui.Box(r, new Color(0, 0, 0, 0), Ui.Hex("#f2b552"), 1.5f);
                Ui.Text(new Rect(r.x + 10, r.y + 5, r.width - 16, 16), c.label, 10, Ui.Muted, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(r.x + 10, r.y + 22, r.width - 16, 22), c.val, FitFont(c.val, r.width - 16, 13), Ui.Ink, TextAnchor.MiddleLeft, false);
            }
            return y + 58;
        }
    }
}
