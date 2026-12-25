// 季節のイベントの帯（ホーム）
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        float EventGUI(float x, float y, float w)
        {
            var S = State.S; var e = SeasonEvent.On(S.day); if (e == null) return y;
            string dish = Db.RecipeOf.TryGetValue(e.dish, out var rc) ? rc.name : e.dish; int left = SeasonEvent.Left(S.day);
            string names = string.Join("・", e.ings.Where(i => Db.Ing.ContainsKey(i)).Select(i => Db.Ing[i].name));
            string l1 = $"お題「{dish}」を{SeasonEvent.Min}点以上で作ると {State.Yen(SeasonEvent.Reward)}" + (SeasonEvent.Done(S, e) ? "（達成済み）" : "");
            string l2 = names + "が2割引" + (S.restOwned ? "・レストランのお客が2割増し" : "");
            float h1 = Ui.TextH(l1, w - 24, 13), h2 = Ui.TextH(l2, w - 24, 12), h = 36 + h1 + h2 + 10;
            var r = new Rect(x, y, w, h);
            Ui.Grad(r, Ui.Hex("#6e3a12"), Ui.Hex("#321a0a")); Ui.Box(r, new Color(0, 0, 0, 0), Ui.Hex("#e0a040"), 1.5f);
            Ui.Text(new Rect(x + 12, y + 6, w - 120, 26), e.name + " 開催中", 16, Ui.Hex("#ffd27a"), TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + w - 112, y + 6, 100, 26), left > 0 ? $"あと{left}日" : "今日まで", 12, Ui.Hex("#f0d8b0"), TextAnchor.MiddleRight, false);
            Ui.Text(new Rect(x + 12, y + 34, w - 24, h1), l1, 13, Ui.Ink, TextAnchor.UpperLeft, true);
            Ui.Text(new Rect(x + 12, y + 36 + h1, w - 24, h2), l2, 12, Ui.Muted, TextAnchor.UpperLeft, true);
            return y + h + 10;
        }
    }
}
