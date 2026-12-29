// まかない（ブラウザ版 makanai.js の mkSheet・mkPick・ホームのボタン）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        bool mkHelp = true;
        float MakanaiHub(float x, float y, float w)
        {
            var S = State.S; double h = Makanai.St(S).hunger;
            var r = new Rect(x, y, w, 56); Color line = h >= 90 ? Ui.Hex("#e0603a") : h >= 70 ? Ui.Hex("#e0a93a") : CardLine;
            if (Ui.Button(r, "", 14)) MakanaiSheet();
            Ui.Box(r, Ui.Hex("#22170c"), line, h >= 70 ? 2f : 1.2f);
            Ui.Text(new Rect(x + 12, y + 4, w - 24, 22), "まかない", 15, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 24, w - 24, 16), $"空腹度 {Math.Round(h)}（{Makanai.Word(h)}）{(S.staff.Count > 0 ? "・スタッフにも出せる" : "")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            var bar = new Rect(x + 12, y + 44, w - 24, 6); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)(h / 100), 6), h >= 90 ? Ui.Hex("#e0603a") : Ui.Accent);
            return y + 64;
        }
        void MakanaiSheet()
        {
            var S = State.S; Makanai.Tick(S); if (Makanai.St(S).log.Count > 0) mkHelp = false;
            Sheet("まかない", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width; var M = Makanai.St(S); double h = M.hunger;
                Ui.Text(new Rect(x, y, w, 18), "冷蔵庫の料理を、自分やスタッフが食べる", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
                Ui.Text(new Rect(x, y, w, 26), $"空腹度 {Math.Round(h)}　{Makanai.Word(h)}", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                var bar = new Rect(x, y, w, 8); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(x, y, w * (float)(h / 100), 8), h >= 90 ? Ui.Hex("#e0603a") : h >= 70 ? Ui.Hex("#e0a93a") : Ui.Hex("#7cbf6a")); y += 14;
                string hs = h >= 90 ? "ペコペコで、手元がぶれて点数も下がります。何か食べよう" : h >= 70 ? "おなかがすいて、料理の点数が少し下がります" : "時間がたつとおなかがすきます。70 を超えると点数が下がります";
                float th = Ui.TextH(hs, w, 12) + 2; Ui.Text(new Rect(x, y, w, th), hs, 12, Ui.Muted); y += th + 8;
                if (Ui.Button(new Rect(x, y, w, 32), (mkHelp ? "▼" : "▶") + " まかないとは", 13)) mkHelp = !mkHelp; y += 36;
                if (mkHelp)
                {
                    const string help = "1. 冷蔵庫の料理を、自分やスタッフが食べます\n2. 自分が食べると空腹度が下がります（おいしいほど多く）\n3. スタッフに出すと疲れが減って、やる気が上がります（1人1日1回。好きなジャンルならもっと上がる）\n4. 鮮度が落ちてきた料理（鮮度50未満）を使うと「むだを減らした」になります";
                    float hh = Ui.TextH(help, w, 12) + 4; Ui.Text(new Rect(x, y, w, hh), help, 12, Ui.Ink); y += hh + 8;
                }
                var dishes = S.inv.Where(l => l.dish != null).OrderBy(l => l.fresh).ToList();
                Ui.Text(new Rect(x, y, w, 24), $"冷蔵庫の料理（{dishes.Count}）  鮮度が低い順", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                if (dishes.Count == 0)
                {
                    const string em = "冷蔵庫に料理がありません。キッチンで料理を作って「冷蔵庫に保存」すると、まかないにできます。";
                    float eh = Ui.TextH(em, w, 12) + 4; Ui.Text(new Rect(x, y, w, eh), em, 12, Ui.Muted); y += eh + 4;
                    if (Ui.Button(new Rect(x + w / 2 - 70, y, 140, 38), "キッチンへ", 14, true)) { CloseSheet(); Go("kitchen"); return y - rr.y; }
                    y += 46;
                }
                foreach (var l in dishes)
                {
                    int fr = (int)Math.Round(l.fresh); bool bad = fr < 25; string g = Makanai.Genre(l);
                    var r = new Rect(x, y, w, 84); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(x + 10, y + 4, w - 20, 22), l.dishName, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 24, w - 20, 16), $"{Makanai.Score(l)}点{(g != null ? "・" + g : "")}・鮮度{fr}{(bad ? "（傷んでいる）" : fr < 50 ? "　むだを減らせる" : "")}", 11, fr < 50 && !bad ? Ui.Ok : Ui.Muted, TextAnchor.MiddleLeft, false);
                    float bw = S.staff.Count > 0 ? (w - 28) / 2 : w - 20;
                    if (Ui.Button(new Rect(x + 10, y + 44, bw, 34), "自分が食べる", 13, true, !bad)) { Toast(Makanai.EatSelf(S, l)); State.Save(); return y - rr.y; }
                    if (S.staff.Count > 0 && Ui.Button(new Rect(x + 18 + bw, y + 44, bw, 34), "スタッフに出す", 13, false, !bad)) { MakanaiPick(l); return y - rr.y; }
                    y += 90;
                }
                if (S.staff.Count > 0)
                {
                    y += 6; Ui.Text(new Rect(x, y, w, 24), "スタッフの好み", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                    foreach (var s in S.staff)
                    {
                        Ui.Text(new Rect(x, y, w, 20), s.name, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(x, y + 18, w, 16), $"好物：{Makanai.Like(S, s)}・疲れ{Math.Round(s.fatigue)}・やる気{Math.Round(s.motiv)}{(Makanai.AteToday(S, s) ? "・今日は食べた" : "")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 40;
                    }
                }
                y += 6; Ui.Text(new Rect(x, y, w, 24), $"記録  むだを減らした {M.saved}回", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                if (M.log.Count == 0) { Ui.Text(new Rect(x, y, w, 18), "まだ記録がありません", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22; }
                foreach (var e in M.log.Take(12)) { Ui.Text(new Rect(x, y, w, 18), $"{e.day}日目　{e.who}：{e.dish}{(e.fav ? "（好物）" : "")}{(e.waste ? "　むだを減らした" : "")}", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 20; }
                return y - rr.y + 10;
            });
        }
        void MakanaiPick(Lot l)
        {
            var S = State.S; string g = Makanai.Genre(l);
            Sheet($"{l.dishName}を誰に出す？", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width;
                foreach (var s in S.staff)
                {
                    bool done = Makanai.AteToday(S, s), fav = g != null && g == Makanai.Like(S, s);
                    var r = new Rect(x, y, w, 60); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(x + 10, y + 6, w - 110, 22), s.name + (fav ? "  好物" : ""), 14, fav ? Ui.Ok : Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 30, w - 110, 18), $"好物：{Makanai.Like(S, s)}・疲れ{Math.Round(s.fatigue)}・やる気{Math.Round(s.motiv)}{(done ? "・今日はもう食べた" : "")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(r.xMax - 90, y + 12, 80, 36), "出す", 14, true, !done) && S.inv.Contains(l)) { Toast(Makanai.Feed(S, l, s)); State.Save(); MakanaiSheet(); return y - rr.y; }
                    y += 66;
                }
                if (Ui.Button(new Rect(x, y, w, 38), "もどる", 14)) { MakanaiSheet(); return y - rr.y; }
                return y - rr.y + 46;
            });
        }
    }
}
