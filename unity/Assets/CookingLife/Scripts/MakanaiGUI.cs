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
            Ui.Text(new Rect(x + 12, y + 24, w - 24, 16), $"空腹度 {Math.Round(h)}（{Makanai.Word(h)}）{(S.staff.Count > 0 ? "・スタッフにもふるまえます" : "")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
            var bar = new Rect(x + 12, y + 44, w - 24, 6); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)(h / 100), 6), h >= 90 ? Ui.Hex("#e0603a") : Ui.Accent);
            return y + 64;
        }
        void MakanaiSheet()
        {
            var S = State.S; Makanai.Tick(S); if (Makanai.St(S).log.Count > 0) mkHelp = false;
            Sheet("まかない", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width; var M = Makanai.St(S); double h = M.hunger;
                Ui.Text(new Rect(x, y, w, 18), "作った料理を、自分で食べたりスタッフにふるまったりできます", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
                Ui.Text(new Rect(x, y, w, 26), $"空腹度 {Math.Round(h)}　{Makanai.Word(h)}", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                var bar = new Rect(x, y, w, 8); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(x, y, w * (float)(h / 100), 8), h >= 90 ? Ui.Hex("#e0603a") : h >= 70 ? Ui.Hex("#e0a93a") : Ui.Hex("#7cbf6a")); y += 14;
                string hs = h >= 90 ? "とてもおなかがすいています！ 手元がふるえて、料理の点数も下がっています。すぐに何か食べましょう" : h >= 70 ? "おなかがすいてきました。このままだと料理の点数が少し下がります。何か食べましょう" : h >= 40 ? "時間がたつと、だんだんおなかがすいてきます。すきすぎると料理に集中できなくなるので、早めに食べましょう" : "しばらくは大丈夫です。時間がたつと、だんだんおなかがすいてきます";
                float th = Ui.TextH(hs, w, 12) + 2; Ui.Text(new Rect(x, y, w, th), hs, 12, Ui.Muted); y += th + 8;
                if (Ui.Button(new Rect(x, y, w, 32), (mkHelp ? "▼" : "▶") + " まかないって？", 13)) mkHelp = !mkHelp; y += 36;
                if (mkHelp)
                {
                    const string help = "1. 冷蔵庫にある料理を、まかない（お店のみんなのごはん）にできます\n2. 自分で食べると、おなかが満たされます。おいしい料理ほど、たっぷり満たされます\n3. スタッフにふるまうと、疲れがとれてやる気が出ます。好きな料理だと、とても喜んでくれます（ひとり1日1回まで）\n4. 鮮度が落ちてきた料理を使えば、捨てずにすみます。「むだを減らした！」になります";
                    float hh = Ui.TextH(help, w, 12) + 4; Ui.Text(new Rect(x, y, w, hh), help, 12, Ui.Ink); y += hh + 8;
                }
                var dishes = S.inv.Where(l => l.dish != null).OrderBy(l => l.fresh).ToList();
                Ui.Text(new Rect(x, y, w, 24), $"冷蔵庫の料理（{dishes.Count}）  早めに食べたいものから", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                if (dishes.Count == 0)
                {
                    const string em = "冷蔵庫に料理がありません。キッチンで料理を作って、完成したら「冷蔵庫に保存」を押すと、ここに並びます。";
                    float eh = Ui.TextH(em, w, 12) + 4; Ui.Text(new Rect(x, y, w, eh), em, 12, Ui.Muted); y += eh + 4;
                    if (Ui.Button(new Rect(x + w / 2 - 70, y, 140, 38), "キッチンへ", 14, true)) { CloseSheet(); Go("kitchen"); return y - rr.y; }
                    y += 46;
                }
                foreach (var l in dishes)
                {
                    int fr = (int)Math.Round(l.fresh); bool bad = fr < 25; string g = Makanai.Genre(l);
                    var r = new Rect(x, y, w, 84); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(x + 10, y + 4, w - 20, 22), l.dishName, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 24, w - 20, 16), $"{Makanai.Score(l)}点{(g != null ? "・" + g : "")}・鮮度{fr}{(bad ? "（傷んでいて食べられません）" : fr < 50 ? "　そろそろ食べたい" : "")}", 11, fr < 50 && !bad ? Ui.Ok : Ui.Muted, TextAnchor.MiddleLeft, false);
                    float bw = S.staff.Count > 0 ? (w - 28) / 2 : w - 20;
                    if (Ui.Button(new Rect(x + 10, y + 44, bw, 34), "自分で食べる", 13, true, !bad)) { Toast(Makanai.EatSelf(S, l)); State.Save(); return y - rr.y; }
                    if (S.staff.Count > 0 && Ui.Button(new Rect(x + 18 + bw, y + 44, bw, 34), "スタッフにふるまう", 13, false, !bad)) { MakanaiPick(l); return y - rr.y; }
                    y += 90;
                }
                if (S.staff.Count > 0)
                {
                    y += 6; Ui.Text(new Rect(x, y, w, 24), "スタッフのようす", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                    foreach (var s in S.staff)
                    {
                        Ui.Text(new Rect(x, y, w, 20), s.name, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(x, y + 18, w, 16), $"好きな料理：{Makanai.Like(S, s)}　疲れ {Math.Round(s.fatigue)}・やる気 {Math.Round(s.motiv)}{(Makanai.AteToday(S, s) ? "・今日はもう食べました" : "")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 40;
                    }
                }
                y += 6; Ui.Text(new Rect(x, y, w, 24), "これまでのまかない", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                if (M.log.Count == 0) { const string nl = "まだありません。料理を食べたり、ふるまったりすると、ここに残ります"; float nh = Ui.TextH(nl, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), nl, 12, Ui.Muted); y += nh + 4; }
                foreach (var e in M.log.Take(12)) { Ui.Text(new Rect(x, y, w, 18), $"{e.day}日目　{e.who}：{e.dish}{(e.fav ? "（好きな料理）" : "")}{(e.waste ? "（むだを減らした）" : "")}", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 20; }
                return y - rr.y + 10;
            });
        }
        void MakanaiPick(Lot l)
        {
            var S = State.S; string g = Makanai.Genre(l);
            Sheet($"{l.dishName}を誰にふるまう？", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width;
                foreach (var s in S.staff)
                {
                    bool done = Makanai.AteToday(S, s), fav = g != null && g == Makanai.Like(S, s);
                    var r = new Rect(x, y, w, 60); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(x + 10, y + 6, w - 110, 22), s.name + (fav ? "  好きな料理！" : ""), 14, fav ? Ui.Ok : Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + 10, y + 30, w - 110, 18), $"好きな料理：{Makanai.Like(S, s)}　疲れ {Math.Round(s.fatigue)}・やる気 {Math.Round(s.motiv)}{(done ? "・今日はもう食べました" : "")}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(r.xMax - 90, y + 12, 80, 36), "ふるまう", 14, true, !done) && S.inv.Contains(l)) { Toast(Makanai.Feed(S, l, s)); State.Save(); MakanaiSheet(); return y - rr.y; }
                    y += 66;
                }
                if (Ui.Button(new Rect(x, y, w, 38), "もどる", 14)) { MakanaiSheet(); return y - rr.y; }
                return y - rr.y + 46;
            });
        }
    }
}
