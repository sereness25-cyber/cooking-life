// 長者番付のポップアップ（ブラウザ版 ranking.js の rankModal）
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        void RankSheet()
        {
            Sheet("長者番付", r =>
            {
                var S = State.S; var R = Ranking.Get(S); var Y = Ranking.Year(S); int t = R.tier; float x = r.x, y = r.y, w = r.width;
                Ui.Text(new Rect(x, y, w, 18), "最終目標：世界の長者番付で1位", 12, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 20;
                Ui.Text(new Rect(x, y, w, 30), R.champ ? "世界一の料理長者" : Ranking.Tiers[t].title, 20, Ui.Ink, TextAnchor.MiddleLeft, false); y += 34;
                float sx = x;
                for (int i = 0; i < Ranking.Tiers.Length; i++)
                {
                    var T = Ranking.Tiers[i]; float tw = 26 + T.key.Length * 14; var tr = new Rect(sx, y, tw, 24);
                    bool done = i < t || R.champ, cur = i == t && !R.champ;
                    Ui.Box(tr, done ? Ui.Hex("#6b8f3a") : cur ? Ui.Hex("#ffd27a") : new Color(1, 1, 1, .08f), new Color(0, 0, 0, 0), 0);
                    Ui.Text(tr, T.key, 12, done ? Color.white : cur ? Ui.Hex("#3a2410") : Ui.Muted, TextAnchor.MiddleCenter, false);
                    sx += tw + 4; if (i < Ranking.Tiers.Length - 1) { Ui.Text(new Rect(sx, y, 10, 24), ">", 12, Ui.Muted, TextAnchor.MiddleCenter, false); sx += 14; }
                }
                y += 32;
                Ui.Text(new Rect(x, y, w, 24), $"あなたの1年間のもうけ：<b>{Ranking.Yen(Y.v)}</b>" + (Y.n < 4 ? $"<size=11>（月次決算{Y.n}回分）</size>" : ""), 14, Ui.Ink, TextAnchor.MiddleLeft, false); y += 30;
                var L = Ranking.List(S, t);
                for (int i = 0; i < L.Count; i++)
                {
                    var e = L[i]; var row = new Rect(x, y, w, 30);
                    if (e.me) Ui.Box(row, new Color(1f, .82f, .48f, .18f), new Color(0, 0, 0, 0), 0);
                    var c = e.me ? Ui.Hex("#ffd27a") : Ui.Ink;
                    Ui.Text(new Rect(x + 4, y, 44, 30), $"{i + 1}位", 13, c, TextAnchor.MiddleRight, false);
                    Ui.Text(new Rect(x + 58, y, w - 190, 30), e.n, FitFont(e.n, w - 190, 13), c, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w - 130, y, 124, 30), Ranking.Yen(e.v), 13, c, TextAnchor.MiddleRight, false);
                    Ui.Box(new Rect(x, y + 29, w, 1), Ui.Hex("#5a4020"), new Color(0, 0, 0, 0), 0);
                    y += 30;
                }
                y += 8;
                string note = "1年間のもうけは、直近4回分の月次決算（30日ごと）の純利益を足したものです。月次決算のときに1位になっていると、次のランキングに進みます。";
                float nh = Ui.TextH(note, w, 12); Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 10;
                return y - r.y;
            });
        }
    }
}
