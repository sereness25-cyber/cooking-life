// キッチンをわかりやすく（ブラウザ版 kitchen3.js）：上に「次にやること」、次に使う場所のタブを光らせる
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        bool kt3Open;
        (int n, string t, string d, string b, string st, bool warn) Kt3Step(State S)
        {
            string Nm(string st) => Stations.First(s => s.id == st).name;
            List<Piece> Ps(string st) => st == "board" ? S.board : st == "bowl" ? S.bowl.pieces : st == "pan" ? S.pan.pieces : st == "pot" ? S.pot.pieces : st == "oven" ? S.oven.pieces : st == "sushi" ? S.sushi.pieces : S.plate.pieces;
            bool Has(string st) => Ps(st).Count > 0 || (st == "plate" && S.plate.pool.w > 1);
            bool Burn(string st) => st == "pan" ? S.pan.pieces.Any(p => Math.Max(p.brB, p.brT) > 1.05) || S.pan.T > 235 : st == "pot" ? (S.pot.scorch > 5 && S.pot.heat > 4) || S.pot.T > 240 : S.oven.pieces.Any(p => Math.Max(p.brB, p.brT) > 1.05);
            var heat = new[] { "pan", "pot", "oven" };
            foreach (var st in heat) if (Has(st) && Burn(st)) return (3, $"{Nm(st)}が焦げそうです！", "火を弱めるか、取り出しましょう。", $"{Nm(st)}を見る", st, true);
            foreach (var st in heat) { if (!Has(st)) continue; var (_, _, msg) = StStatus(st); if (msg != null) return (4, $"{Nm(st)}：{msg}", "「皿に盛る」で盛り付けへ移しましょう。", $"{Nm(st)}を見る", st, false); }
            if (Has("plate"))
            {
                var ck = heat.Where(Has).ToList(); int n = S.plate.pieces.Count;
                return ck.Count > 0 ? (4, "盛り付けを続けよう", $"お皿に {n}品。{string.Join("・", ck.Select(Nm))}にも料理が残っています。", "盛り付けを見る", "plate", false)
                                    : (5, "完成させよう", $"お皿に {n}品のっています。盛り付けたら「完成」を押すと、点数が出ます。", "盛り付けを見る", "plate", false);
            }
            foreach (var st in heat)
            {
                if (!Has(st)) continue; bool on = st == "oven" ? S.oven.on : st == "pan" ? S.pan.heat > 0 : S.pot.heat > 0; double T = st == "pan" ? S.pan.T : st == "pot" ? S.pot.T : S.oven.T;
                string d = on ? "火が通ったら「皿に盛る」で盛り付けへ移します。焼き具合は上に出ています。" : st == "oven" ? "温度を決めて、オーブンのスイッチを入れます。" : "「火力」を上げて加熱します。";
                return (3, on ? $"{Nm(st)}で加熱中（{Math.Round(T)}℃）" : st == "oven" ? "オーブンを入れよう" : $"{Nm(st)}に火をつけよう", d, $"{Nm(st)}を見る", st, false);
            }
            if (Has("bowl")) return (2, "ボウルで混ぜよう", $"ボウルに {S.bowl.pieces.Count}品。混ぜたり、こねたり、衣をつけたりできます。終わったら加熱する場所へ移します。", "ボウルを見る", "bowl", false);
            if (Has("sushi")) return (2, "寿司を握ろう", "寿司台で、酢飯とネタを合わせて握ります。", "寿司台を見る", "sushi", false);
            if (Has("board"))
            {
                var whole = S.board.FirstOrDefault(p => !p.cut && p.form == "solid" && !p.pile);
                var np = S.board.FirstOrDefault(p => !p.cut && p.form == "solid" && !p.pile && Kitchen.NeedPeel(p));
                if (np != null) return (2, $"{Kitchen.PieceName(np)}の皮をむこう", "「皮むき」を選んで、まな板の食材の上を指でこすります。皮をむくと、切れるようになります。", "まな板を見る", "board", false);
                if (whole != null) return (2, $"{Kitchen.PieceName(whole)}を切ろう", "「包丁」を選んで食材をタップし、下に出る「切り方」を押すと切れます。", "まな板を見る", "board", false);
                return (2, "加熱する場所へ移そう", "切った食材を選んで「移す」の「フライパン」「移す」の「鍋」などで移します。生のまま出すなら「移す」の「皿」へ。", "まな板を見る", "board", false);
            }
            if (S.rest.open && S.rest.cust.Count > 0) { var c = S.rest.cust[0]; return (1, $"{c.name}の注文：{c.order.text.Replace("「", "").Replace("」", "")}", "使う食材を、冷蔵庫から出しましょう。", S.guide == null ? "レシピを選ぶ" : null, "recipes", false); }
            if (S.guide != null) return (1, "食材を出そう", "レシピガイドの材料を、冷蔵庫から出します。", null, "board", false);
            return (1, "何を作るか決めよう", "冷蔵庫から食材を出すと、まな板にのります。作りたい料理があれば、レシピを選ぶと手順を案内します。", "レシピを選ぶ", "recipes", false);
        }

        float Kt3Next(State S, float x, float y, float w)
        {
            var s = Kt3Step(S); string[] names = { "食材", "下ごしらえ", "加熱", "盛り付け", "完成" }; bool open = kt3Open;
            bool showB = s.b != null && s.st != station;
            float bw = showB ? Mathf.Min(124, w * .3f) : 0, tx = x + 58, dw = w - 58 - bw - (showB ? 18 : 10);
            float stepsH = open ? 22 : 0, dh = open ? Ui.TextH(s.d, dw, 11) + 2 : 0; float hgt = stepsH + Mathf.Max(42, 24 + dh + 8);
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 1.5f);
            if (open)
            {
                float sw = (w - 16) / 5;
                for (int i = 0; i < 5; i++)
                {
                    var cr = new Rect(x + 8 + sw * i, y + 3, sw, 18); bool done = i + 1 < s.n, now = i + 1 == s.n;
                    Ui.Text(cr, (done ? "済 " : $"{i + 1} ") + names[i], 10, done ? Ui.Hex("#9fd07a") : now ? Ui.Hex("#ffd88a") : Ui.Muted, TextAnchor.MiddleCenter, false);
                    if (now) Ui.Fill(new Rect(cr.x + 6, cr.yMax - 1, cr.width - 12, 2), Ui.Hex("#f2b552"));
                }
            }
            float by = y + stepsH;
            var nb = new Rect(x + 6, by + 5, 46, 32); Ui.Box(nb, Ui.Hex("#f2b552"), Ui.Hex("#ffe2a0"), 1);
            Ui.Text(new Rect(nb.x, nb.y + 1, nb.width, 16), $"{s.n}/5", 13, Ui.Hex("#2a1a0c"), TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(nb.x, nb.y + 16, nb.width, 14), names[s.n - 1], FitFont(names[s.n - 1], nb.width - 2, 9), Ui.Hex("#2a1a0c"), TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(tx, by + 4, dw, 22), s.t + (open ? "  <size=9>▲</size>" : "  <size=9>▼</size>"), FitFont(s.t, dw - 14, 14), s.warn ? Ui.Hex("#ff9a86") : Ui.Ink, TextAnchor.MiddleLeft, false);
            if (open) Ui.Text(new Rect(tx, by + 26, dw, dh), s.d, 11, Ui.Muted);
            if (showB && Ui.Button(new Rect(x + w - bw - 6, by + (hgt - stepsH - 32) / 2, bw, 32), s.b, FitFont(s.b, bw, 12), true))
            {
                if (s.st == "recipes") Go("recipes"); else { station = s.st; sel.Clear(); ptrOn = false; }
            }
            else if (Ui.Hit(new Rect(x, y, w - bw - 10, hgt))) kt3Open = !kt3Open;
            return hgt + 6;
        }
    }
}
