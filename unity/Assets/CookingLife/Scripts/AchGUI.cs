// 実績・称号の画面（ホームの称号の行と、一覧のシート）
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        float achAcc;
        /// <summary>1.5秒ごとに実績を見る</summary>
        void AchTick()
        {
            var S = State.S; if (S == null || screen == "title") return;
            achAcc += Time.unscaledDeltaTime; if (achAcc < 1.5f) return; achAcc = 0;
            if (Ach.Notify == null) Ach.Notify = m => Toast(m);
            if (Showcase.Notify == null) Showcase.Notify = m => Toast(m);
            if (Ach.Check(S).Count > 0) State.Save();
        }
        float AchRowGUI(float x, float y, float w)
        {
            var S = State.S; var A = Ach.Get(S); int n = Ach.All.Count(a => A.got.ContainsKey(a.id)); var t = Ach.TitleName(S);
            Ui.Text(new Rect(x + 2, y, w - 130, 36), "称号：" + (t == "" ? "なし" : t), 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(x + w - 120, y, 120, 36), $"実績 {n}/{Ach.All.Length}", 13)) AchSheet();
            return y + 44;
        }
        void AchSheet()
        {
            Sheet("実績・称号", r =>
            {
                var S = State.S; var A = Ach.Get(S); float y = r.y, w = r.width;
                int n = Ach.All.Count(a => A.got.ContainsKey(a.id));
                Ui.Text(new Rect(r.x, y, w, 40), $"{n}/{Ach.All.Length} 達成。達成した実績の称号を選ぶと、ホームに出ます（称号の名前とごほうびは仮）", 12, Ui.Muted, TextAnchor.MiddleLeft, true); y += 46;
                foreach (var a in Ach.All)
                {
                    bool g = A.got.TryGetValue(a.id, out int gd); bool cur = A.title == a.id;
                    var rr = new Rect(r.x, y, w, 58);
                    Ui.Box(rr, new Color(.12f, .08f, .05f, g ? .95f : .5f), g ? Ui.Gold : Ui.Hex("#5a4630"), 1f);
                    Ui.Text(new Rect(rr.x + 10, rr.y + 5, w - 140, 22), a.t + (g ? "" : "（未達成）"), 14, g ? Ui.Ink : Ui.Muted, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(rr.x + 10, rr.y + 27, w - 140, 28), $"{a.d}・称号「{a.ti}」・{State.Yen(a.r)}" + (g ? $"・{gd}日目に達成" : ""), 11, Ui.Muted, TextAnchor.UpperLeft, true);
                    if (g && Ui.Button(new Rect(rr.xMax - 118, rr.y + 11, 108, 36), cur ? "使用中" : "称号にする", 12, cur)) { A.title = cur ? "" : a.id; State.Save(); }
                    y += 64;
                }
                return y - r.y;
            });
        }
    }
}
