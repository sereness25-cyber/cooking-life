using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class DiaryEntry { public int uid, d, t, score, W; public string name, cls, match, to = ""; }
    public class DiaryMemo { public int d, t; public string text; }
    public class DiaryState { public List<DiaryEntry> list = new List<DiaryEntry>(); public List<DiaryMemo> memo = new List<DiaryMemo>(); public Dictionary<string, int> flags = new Dictionary<string, int>(); }

    /// <summary>料理日記（ブラウザ版 diary.js）。完成させた料理と「はじめて」の思い出を日ごとに残す。料理は新しい200品まで</summary>
    public static class Diary
    {
        public const int Max = 200;
        public static DiaryState St(State S) { if (S.diary == null) S.diary = new DiaryState(); return S.diary; }
        public static int Cur;   // いま完成させた料理（行き先を書きこむ）
        public static void Note(State S, string flag, string text)
        {
            var D = St(S); if (flag != null && D.flags.ContainsKey(flag)) return; if (flag != null) D.flags[flag] = S.day;
            D.memo.Add(new DiaryMemo { d = S.day, t = S.min, text = text }); if (D.memo.Count > 100) D.memo.RemoveAt(0);
        }
        /// <summary>完成させたとき（はじめて評価したときだけ）。known = 完成させる前に見つけていた料理</summary>
        public static void Record(State S, DishEval ev, ICollection<string> known)
        {
            var D = St(S);
            var e = new DiaryEntry { uid = Kitchen.NewId(), d = S.day, t = S.min, name = ev.name, score = ev.total, cls = ev.cls, match = ev.match != null && ev.matchScore >= .7 ? ev.match : null, W = (int)Math.Round(ev.W, MidpointRounding.AwayFromZero) };
            D.list.Add(e); while (D.list.Count > Max) D.list.RemoveAt(0); Cur = e.uid;
            Note(S, "first", $"はじめての料理「{ev.name}」（{ev.total}点）");
            if (ev.total >= 80) Note(S, "s80", $"はじめて80点を出した！「{ev.name}」{ev.total}点");
            if (ev.total >= 90) Note(S, "s90", $"はじめて90点を出した！「{ev.name}」{ev.total}点");
            if (ev.match != null && !known.Contains(ev.match) && S.discovered.ContainsKey(ev.match)) Note(S, "rc:" + ev.match, $"新しい料理「{Db.RecipeOf[ev.match].name}」を見つけた");
        }
        /// <summary>いま完成させた料理の行き先</summary>
        public static void To(State S, string text)
        {
            var e = St(S).list.FirstOrDefault(x => x.uid == Cur); if (e == null) return;
            e.to = string.IsNullOrEmpty(e.to) ? text : e.to.Split('・').Length < 4 ? e.to + "・" + text : e.to;
        }
        /// <summary>日ごとの最高点（古い順、最後の14日）</summary>
        public static List<(int d, int best)> Best(State S)
        {
            var l = St(S).list.GroupBy(e => e.d).Select(g => (g.Key, g.Max(e => e.score))).OrderBy(x => x.Item1).ToList();
            return l.Count > 14 ? l.Skip(l.Count - 14).ToList() : l;
        }
    }
}
