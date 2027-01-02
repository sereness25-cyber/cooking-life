// 手順を見ながら作る（ブラウザ版 rstep.js）：レシピを選んでいると、上の「次にやること」がそのレシピの手順になる。
// できたら自動で済にして次へ。わからない手順は右の「次へ」で進める。手順が見られるのは解放されたレシピとマイレシピだけ
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        int rsStep = 0, rsAuto = -1; GuideRef rsFor;   // いまの手順（rsFor のガイドのもの。ガイドが変わったら最初から）
        List<string> RsSteps(State S)
        {
            var g = S.guide; if (g == null) return null;
            if (g.type == "builtin") { if (!Db.RecipeOf.TryGetValue(g.bid ?? "", out var r) || r.steps.Count == 0) return null; if (!ShopLv.RecipeOpen(S, r.id) && !C1.On) return null; return r.steps; }
            if (g.type == "mine") { var m = S.recipes.FirstOrDefault(x => x.uid == g.id); if (m == null || m.steps.Count == 0) return null; return m.steps.Take(14).ToList(); }
            return null;
        }
        /// <summary>手順の文と、いまのキッチンの様子から「できたか」（true／false／null＝わからない）。rstep.js rsDone と同じ</summary>
        static bool? RsDone(State S, string t)
        {
            var all = S.board.Concat(S.bowl.pieces).Concat(S.pan.pieces).Concat(S.pot.pieces).Concat(S.oven.pieces).Concat(S.plate.pieces).ToList();
            bool Hist(string m, double sec) => all.Any(p => p.hist.TryGetValue(m, out var v) && v >= sec);
            bool M(string re) => Regex.IsMatch(t, re);
            if (M("盛")) return S.plate.pieces.Count > 0 || S.plate.pool.w > 1;
            if (M("握|ネタをのせ|シャリ")) return null;
            if (M("沸騰|沸か")) return S.pot.T >= 97 || Hist("boil", 5);
            if (M("予熱|熱し")) return S.pan.heat > 0 || S.pan.T > 60 || S.pot.heat > 0;
            if (M("割")) return all.Any(p => p.ing == "egg" && (p.cracked || p.form != "egg"));
            if (M("揚げ")) return Hist("fry", 20);
            if (M("オーブン")) return S.oven.pieces.Count > 0 || Hist("oven", 20);
            if (M("鍋を振|炒め|焼")) return Hist("pan", 20) || Hist("oven", 20);
            if (M("煮|茹で|ゆで")) return Hist("boil", 30);
            if (M("フライパン")) return S.pan.pieces.Count > 0 || Hist("pan", 5);
            if (M("鍋")) return S.pot.pieces.Count > 0 || Hist("boil", 5);
            if (M("こね|混ぜ|和え|ボウル")) return S.bowl.pieces.Count > 0 || Hist("mix", 1) || all.Any(p => p.look == "mix");
            if (M("切|刻|みじん|おろ")) return all.Any(p => p.cut || p.ground);
            return null;
        }
        (List<string> steps, int n, int cur)? RsNow(State S)
        {
            var st = RsSteps(S); if (st == null) return null; int N = st.Count;
            if (!ReferenceEquals(rsFor, S.guide)) { rsFor = S.guide; rsStep = 0; rsAuto = -1; }
            int auto = 0; for (int i = N - 1; i >= 0; i--) if (RsDone(S, st[i]) == true) { auto = i + 1; break; }
            if (S.plate.done != null) auto = N;
            if (rsAuto < 0) rsStep = Math.Max(rsStep, auto);
            else if (auto > rsAuto && auto > rsStep) { rsStep = auto; Toast(auto < N ? $"できた！ 次は「{st[auto]}」" : "手順は全部できました。「完成！」で仕上げよう"); }
            rsAuto = auto;
            return (st, N, Math.Min(N, rsStep));
        }
        /// <summary>レシピの手順の帯。レシピがないときは -1（ふだんの「次にやること」を出す）</summary>
        float RsNext(State S, float x, float y, float w)
        {
            var R0 = RsNow(S); if (R0 == null) return -1; var R = R0.Value; bool open = kt3Open, fin = R.cur >= R.n;
            var warn = Kt3Step(S); string t = fin ? "手順は全部できました。「完成！」で仕上げよう" : R.steps[R.cur];
            float bw = 46, tx = x + 58, dw = w - 58 - bw * 2 - 20;
            float th = Mathf.Max(22, Ui.TextH(t, dw, 13) + 2), wh = warn.warn ? 16 : 0;
            float listH = 0; if (open) foreach (var s in R.steps) listH += Ui.TextH(s, w - 40, 12) + 4;
            float hgt = Mathf.Max(42, th + wh + 10) + (open ? listH + 6 : 0);
            Ui.Box(new Rect(x, y, w, hgt), Ui.Hex("#2e2114"), Ui.Gold, 1.5f);
            var nb = new Rect(x + 6, y + 5, 46, 32); Ui.Box(nb, Ui.Hex("#f2b552"), Ui.Hex("#ffe2a0"), 1);
            Ui.Text(new Rect(nb.x, nb.y + 1, nb.width, 16), $"{Math.Min(R.cur + 1, R.n)}/{R.n}", 13, Ui.Hex("#2a1a0c"), TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(nb.x, nb.y + 16, nb.width, 14), "手順", 9, Ui.Hex("#2a1a0c"), TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(tx, y + 5, dw, th), t + (open ? "  <size=9>▲</size>" : "  <size=9>▼</size>"), 13, Ui.Ink);
            if (warn.warn) Ui.Text(new Rect(tx, y + 5 + th, dw, 16), warn.t, 11, Ui.Hex("#ff9a86"), TextAnchor.MiddleLeft, false);
            float bx = x + w - bw * 2 - 12;
            GUI.enabled = R.cur > 0; bool prev = Ui.Button(new Rect(bx, y + 6, bw, 32), "前へ", 12); GUI.enabled = !fin; bool next = Ui.Button(new Rect(bx + bw + 4, y + 6, bw, 32), "次へ", 12); GUI.enabled = true;
            if (prev) rsStep = Math.Max(0, R.cur - 1); else if (next) rsStep = Math.Min(R.n, R.cur + 1);
            else if (Ui.Hit(new Rect(x, y, bx - x - 4, hgt))) kt3Open = !kt3Open;
            if (open)
            {
                float ly = y + Mathf.Max(42, th + wh + 10);
                for (int i = 0; i < R.n; i++)
                {
                    bool done = i < R.cur, now = i == R.cur; float h = Ui.TextH(R.steps[i], w - 40, 12) + 4;
                    var c = new Rect(x + 8, ly + 1, 20, 18); Ui.Box(c, done ? Ui.Hex("#4c7a2c") : now ? Ui.Hex("#f2b552") : Ui.Hex("#3a2c1c"), done ? Ui.Hex("#7fb35a") : now ? Ui.Hex("#ffe2a0") : Ui.Hex("#6a5232"), 1);
                    Ui.Text(c, done ? "済" : (i + 1).ToString(), 10, now ? Ui.Hex("#2a1a0c") : Color.white, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(x + 32, ly, w - 40, h), R.steps[i], 12, done ? Ui.Hex("#9fd07a") : now ? Ui.Ink : Ui.Muted);
                    ly += h;
                }
            }
            return hgt + 6;
        }
    }
}
