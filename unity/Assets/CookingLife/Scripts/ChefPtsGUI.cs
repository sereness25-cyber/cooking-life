// 料理人ステータスの「能力」（ブラウザ版 chefpts.js の cpHTML）
using System;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        float ChefPtsGUI(float x, float y, float w)
        {
            var S = State.S; int lv = ChefPts.Lv(S), free = ChefPts.Free(S); double xp = ChefPts.XP(S), nx = ChefPts.NextXP(lv), pv = ChefPts.NextXP(lv - 1);
            y += 4; Ui.Text(new Rect(x, y, w, 30), free > 0 ? $"能力（{free}）" : "能力", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
            Ui.Text(new Rect(x, y, w, 22), $"料理人レベル Lv{lv}", 15, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 22;
            Ui.Text(new Rect(x, y, w, 18), $"腕前の経験値の合計 {Math.Round(xp)}・次のレベルまで {Math.Max(0, Math.Round(nx - xp))}", 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 20;
            var bar = new Rect(x, y, w, 7); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(x, y, w * Mathf.Clamp01((float)((xp - pv) / Math.Max(1, nx - pv))), 7), Ui.Accent); y += 14;
            Ui.Text(new Rect(x, y, w, 22), free > 0 ? $"能力ポイント {free} を振り分けられます（＋で1ずつ）" : $"能力ポイント 0（料理人レベルが上がると {ChefPts.PerLv} もらえます）", 13, free > 0 ? Ui.Gold2 : Ui.Ink, TextAnchor.MiddleLeft, false); y += 26;
            foreach (var d in ChefPts.Def)
            {
                int n = ChefPts.Pt(S, d.k); var r = new Rect(x, y, w, 58); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                Ui.Text(new Rect(r.x + 10, r.y + 4, w - 90, 22), $"{d.name}  {n}/{ChefPts.Max}", 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(r.x + 10, r.y + 26, w - 90, 18), $"{d.per} {(n > 0 ? ChefPts.Fx(d.k, n) : "（まだなし）")}{(n < ChefPts.Max ? "・次 " + ChefPts.Fx(d.k, n + 1) : "・最大")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                var g = new Rect(r.x + 10, r.y + 47, w - 90, 5); Ui.Fill(g, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(g.x, g.y, g.width * n / ChefPts.Max, 5), Ui.Accent);
                bool can = free > 0 && n < ChefPts.Max;
                if (Ui.Button(new Rect(r.xMax - 64, r.y + 9, 54, 40), "+", 20, can, can)) { if (ChefPts.Add(S, d.k)) State.Save(); }
                y += 64;
            }
            const string note = "腕前（上の4つ）は使うと上がって補助機能が増えます。能力は、自分で選んで伸ばせます。振り分けたポイントは戻せません。";
            float h = Ui.TextH(note, w, 11) + 4; Ui.Text(new Rect(x, y, w, h), note, 11, Ui.Muted); y += h + 10;
            return y;
        }
    }
}
