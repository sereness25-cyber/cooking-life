// 今日の依頼の画面（ホームの「一日を終える」の下）
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        bool hubQuestOpen;
        float QuestGUI(float x, float y, float w)
        {
            var S = State.S; var Q = Quest.Get(S);
            if (Quest.Notify == null) Quest.Notify = m => Toast(m);
            int done = Q.list.Count(it => it.got); bool canClaim = Q.list.Any(it => !it.got && Quest.Prog(S, it) >= Quest.DefOf(it.id).n);
            bool open = hubQuestOpen || canClaim;   // ふだんは1行だけ。受け取れるときは開いておく
            float rh = 52, h = open ? 36 + Q.list.Count * (rh + 6) + 4 : 40;
            var r = new Rect(x, y, w, h);
            Ui.Grad(r, Ui.Hex("#3a2716"), Ui.Hex("#22160e")); Ui.Box(r, new Color(0, 0, 0, 0), Ui.Hex("#8a6a3a"), 1.5f);
            Ui.Text(new Rect(x + 12, y + 6, 260, 26), $"今日の依頼 {done}/{Q.list.Count}" + (canClaim ? "  <size=12>受け取れる！</size>" : ""), 16, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + w - 232, y + 6, 220, 26), $"全部で {State.Yen(Quest.Bonus)}" + (Q.bonus ? "（受取済み）" : "") + (open ? "  ▲" : "  ▼"), 11, Ui.Muted, TextAnchor.MiddleRight, false);
            if (!canClaim && Ui.Hit(new Rect(x, y, w, 36))) hubQuestOpen = !hubQuestOpen;
            if (!open) return y + h + 10;
            float yy = y + 36;
            for (int i = 0; i < Q.list.Count; i++)
            {
                var it = Q.list[i]; var d = Quest.DefOf(it.id); int p = Quest.Prog(S, it); bool ok = p >= d.n;
                var rr = new Rect(x + 8, yy, w - 16, rh);
                Ui.Box(rr, new Color(.12f, .08f, .05f, .9f), Ui.Hex("#6b5232"), 1f);
                Ui.Text(new Rect(rr.x + 10, rr.y + 5, rr.width - 120, 22), d.t, 14, it.got ? Ui.Muted : Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(rr.x + 10, rr.y + 27, rr.width - 120, 20), $"{p}/{d.n}・ごほうび {State.Yen(d.r)}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                var br = new Rect(rr.xMax - 104, rr.y + 9, 94, 34);
                if (it.got) Ui.Text(br, "受取済み", 12, Ui.Muted, TextAnchor.MiddleCenter, false);
                else if (!ok) { Ui.Box(br, new Color(0, 0, 0, .2f), Ui.Hex("#5a4630"), 1f); Ui.Text(br, "受け取る", 12, Ui.Muted, TextAnchor.MiddleCenter, false); }
                else if (Ui.Button(br, "受け取る", 13, true)) { var m = Quest.Claim(S, i); if (m != null) { Toast(m); Snd.P("ding"); State.Save(); } }
                yy += rh + 6;
            }
            return y + h + 10;
        }
    }
}
