// 点心と手打ち麺の画面部品：麺に切る・包む のポップアップと、点心・皮・生地・麺の描き方
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        void DuNote(string m) { if (DumpCook.LastNote != null) { m = (m != null ? m + "　" : "") + DumpCook.LastNote; DumpCook.LastNote = null; } if (m != null) Toast(m); }

        void NoodleSheet(Piece p)
        {
            Sheet("麺に切る", a =>
            {
                float x = a.x, w = a.width, y = 4, bw = (w - 6) / 2;
                var opts = new (string n, double mm)[] { ("極細", 1.5), ("細麺", 2.5), ("中太", 4), ("太麺", 6) };
                for (int i = 0; i < opts.Length; i++)
                {
                    var (n, mm) = opts[i];
                    if (Ui.Button(new Rect(x + (i % 2) * (bw + 6), y + (i / 2) * 56, bw, 50), $"{n} {mm}mm", 16, true))
                    { CloseSheet(); if (State.S.board.Contains(p)) { DumpCook.Noodle(p, mm); sel.Clear(); State.Save(); DuNote($"{n} {mm}mmの手打ち麺ができた"); } }
                }
                y += 118;
                Ui.Text(new Rect(x, y, w, 40), (p.restT > 900 ? "よく寝かせた生地なのでコシが出る" : "生地を15分以上寝かせるとコシが出る") + $"（こね {Math.Round(p.elastic, 2)}）", 13, Ui.Muted); y += 44;
                if (Ui.Button(new Rect(x, y, w, 46), "やめる", 15)) CloseSheet();
                return y + 54;
            });
        }

        string dumpType = "gyoza"; float dumpFill = 12;
        void DumpSheet(string st, List<Piece> ss)
        {
            dumpType = "gyoza"; dumpFill = 12;
            Sheet("包む", a =>
            {
                var wraps = ss.Where(q => q.wrap).ToList(); var fills = ss.Where(q => !q.wrap).ToList(); double fillW = fills.Sum(q => q.w);
                float x = a.x, w = a.width, y = 4;
                Ui.Text(new Rect(x, y, w, 24), $"皮 {wraps.Count}枚・具 {Math.Round(fillW)}g", 14, Ui.Muted); y += 30;
                var keys = DumpCook.Types.Keys.ToList(); float bw = (w - 12) / 3;
                for (int i = 0; i < keys.Count; i++)
                    if (Tab(new Rect(x + (i % 3) * (bw + 6), y + (i / 3) * 46, bw, 40), DumpCook.Types[keys[i]].name, dumpType == keys[i], 15)) { dumpType = keys[i]; dumpFill = (float)DumpCook.Types[keys[i]].fill; }
                y += 96;
                Ui.Text(new Rect(x, y, 140, 40), "1個あたりの具", 14, Ui.Ink, TextAnchor.MiddleLeft);
                dumpFill = Mathf.Round(GUI.HorizontalSlider(new Rect(x + 140, y + 12, w - 220, 30), dumpFill, 4, 45));
                Ui.Text(new Rect(x + w - 76, y, 76, 40), $"{dumpFill}g", 20, Ui.Gold2, TextAnchor.MiddleRight); y += 46;
                int n = Math.Min(wraps.Count, (int)Math.Floor(fillW / dumpFill));
                Ui.Text(new Rect(x, y, w, 40), $"{n}個できます。具が多すぎたり、ひだが少なすぎると、加熱中に破れます。", 13, Ui.Muted); y += 44;
                float b2 = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, b2, 48), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + b2 + 8, y, b2, 48), "包む", 16, true, n > 0))
                {
                    CloseSheet(); var made = DumpCook.Make(st, ss, dumpType, dumpFill); sel.Clear(); foreach (var q in made) sel.Add(q.id); State.Save();
                    DuNote(made.Count > 0 ? $"{DumpCook.Types[dumpType].name}を{made.Count}個包んだ。" + (st == "board" ? "タップしてひだを付けよう" : "まな板へ移して、タップでひだを付けよう") : "具が足りません");
                }
                return y + 56;
            });
        }

        /// <summary>点心・皮・伸ばした生地・手打ち麺（ブラウザ版 specialDraw の一部を簡単にしたもの）。描いたら true</summary>
        bool DrawDough(Piece p, Vector2 c, float scale)
        {
            float w = Mathf.Max(4, (float)p.fw * scale), h = Mathf.Max(4, (float)p.fh * scale);
            var R = new System.Random(p.seed);
            Color Br(Color b, double br) => Color.Lerp(b, new Color(.55f, .32f, .12f), Mathf.Clamp01((float)br * .75f));
            if (p.dump != null)
            {
                var d = p.dump; float cooked = Mathf.Clamp01((float)(p.maxCore - 60) / 30);
                var skin = Color.Lerp(new Color(.953f, .918f, .839f), new Color(.965f, .941f, .894f), cooked);
                var top = Br(skin, d.type == "gyoza" ? p.brT : Math.Max(p.brT, p.brB) * (d.type == "harumaki" ? 1 : .3));
                if (d.type == "gyoza" || d.type == "suigyoza")
                {
                    if (p.brB > .2) Ellipse(c + new Vector2(0, h * .1f), w * .5f, h * .42f, Br(skin, p.brB));
                    Ellipse(c + new Vector2(0, h * .05f), w * .5f, h * .4f, top);
                    int n = Math.Min(12, d.pleats);
                    for (int i = 0; i < n; i++) { float xx = -w * .35f + i * w * .7f / Math.Max(1, n - 1); Ui.Fill(new Rect(c.x + xx, c.y - h * .32f, 1.2f, h * .27f), new Color(.75f, .67f, .51f, .8f)); }
                }
                else if (d.type == "harumaki") { Ui.Fill(new Rect(c.x - w / 2 + h / 2, c.y - h / 2, w - h, h), Br(new Color(.937f, .886f, .769f), Math.Max(p.brB, p.brT))); var cc = Br(new Color(.937f, .886f, .769f), Math.Max(p.brB, p.brT)); Ellipse(c + new Vector2(-w / 2 + h / 2, 0), h / 2, h / 2, cc); Ellipse(c + new Vector2(w / 2 - h / 2, 0), h / 2, h / 2, cc); }
                else if (d.type == "shumai") { Ellipse(c, w / 2, h / 2, new Color(.91f, .84f, .67f)); Ellipse(c, w * .32f, h * .32f, Color.Lerp(new Color(.78f, .47f, .43f), new Color(.67f, .47f, .39f), cooked)); Ellipse(c, w * .08f, w * .08f, Ui.Hex("#e86a2a")); }
                else
                {
                    Ellipse(c, w / 2, h / 2, top); int n = Math.Min(18, d.pleats);
                    for (int i = 0; i < n; i++) { float a = i / (float)Math.Max(1, n) * 6.283f; Ellipse(c + new Vector2(Mathf.Cos(a) * w * .2f, Mathf.Sin(a) * h * .2f), 1.2f, 1.2f, new Color(.78f, .72f, .59f, .8f)); }
                }
                if (d.burst) Ellipse(c + new Vector2(w * .1f, 0), w * .15f, h * .13f, new Color(.59f, .31f, .24f, .85f));
                return true;
            }
            if (p.wrap)
            {
                var col = Br(new Color(.953f, .918f, .839f, .92f), p.brT);
                if (p.ing == "harumakikawa") Ui.Fill(new Rect(c.x - w / 2, c.y - h / 2, w, h), col); else Ellipse(c, w / 2, h / 2, col);
                return true;
            }
            if (p.sheet)
            {
                Ui.Fill(new Rect(c.x - w / 2 + 2, c.y - h / 2 + 3, w, h), new Color(0, 0, 0, .2f));
                Ui.Fill(new Rect(c.x - w / 2, c.y - h / 2, w, h), new Color(.957f, .925f, .839f));
                for (int i = 0; i < 30; i++) Ellipse(c + new Vector2(((float)R.NextDouble() - .5f) * w * .9f, ((float)R.NextDouble() - .5f) * h * .9f), 1.5f, 1.5f, new Color(1, 1, 1, .4f));
                return true;
            }
            if (p.ing == "teuchi")
            {
                float soft = Mathf.Clamp01((float)p.soft);
                var col = Br(Color.Lerp(new Color(.937f, .886f, .753f), new Color(.96f, .93f, .82f), soft), p.brT);
                int n = Math.Min(28, Math.Max(4, p.n / 3)); float th = Mathf.Max(1.2f, (float)p.dims[1] * scale);
                for (int i = 0; i < n; i++)
                {
                    float yy = c.y - h / 2 + (i + .5f) * h / n + ((float)R.NextDouble() - .5f) * 3;
                    float x0 = c.x - w / 2 + (float)R.NextDouble() * w * .08f, x1 = c.x + w / 2 - (float)R.NextDouble() * w * .08f;
                    Ui.Fill(new Rect(x0, yy, x1 - x0, th), col);
                }
                return true;
            }
            return false;
        }
    }
}
