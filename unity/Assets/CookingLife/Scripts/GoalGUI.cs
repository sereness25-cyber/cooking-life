// 次の目標のカード（ホーム）
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        float goalAcc;
        void GoalTick()
        {
            var S = State.S; if (S == null || screen == "title") return;
            goalAcc += Time.unscaledDeltaTime; if (goalAcc < 1.5f) return; goalAcc = 0;
            var m = Goal.Check(S); if (m != null) { Toast(m); State.Save(); }
        }
        float GoalGUI(float x, float y, float w)
        {
            var S = State.S; int i = Goal.Index(S); if (i >= Goal.All.Length) return y;
            var g = Goal.All[i]; int n = Mathf.Min(g.of, g.n(S));
            float hh = Ui.TextH(g.h, w - 130, 12), h = 50 + hh + 26;
            var r = new Rect(x, y, w, h);
            Ui.Grad(r, Ui.Hex("#5a3a18"), Ui.Hex("#2a190c")); Ui.Box(r, new Color(0, 0, 0, 0), Ui.Hex("#ffd27a"), 2f);
            Ui.Text(new Rect(x + 12, y + 6, w - 130, 16), $"次の目標 {i + 1}/{Goal.All.Length}", 11, Ui.Hex("#ffd27a"), TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 22, w - 130, 26), g.t, 17, Ui.Hex("#fff3dc"), TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 48, w - 130, hh), g.h, 12, Ui.Hex("#e8d4b4"), TextAnchor.UpperLeft, true);
            Ui.Text(new Rect(x + 12, y + 52 + hh, w - 130, 18), $"いま {n}{g.unit} / {g.of}{g.unit}", 12, Ui.Hex("#ffd27a"), TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(x + w - 104, y + (h - 42) / 2, 92, 42), "行く", 15, true)) Go(g.go);
            return y + h + 10;
        }
    }
}
