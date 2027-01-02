// レシピ図鑑（ブラウザ版 renderRecipes）：マイレシピ（保存した料理）と料理図鑑（定番料理）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string rtab = "mine", rq = "", rsMine = "new", rsBook = "def";
        static readonly Dictionary<string, string> StName = new Dictionary<string, string> { { "board", "まな板" }, { "bowl", "ボウル" }, { "pan", "フライパン" }, { "pot", "鍋" }, { "plate", "皿" }, { "oven", "オーブン" } };
        static readonly Dictionary<string, string> MethName = new Dictionary<string, string> { { "pan", "焼く・炒める" }, { "boil", "煮る・茹でる" }, { "fry", "揚げる" }, { "raw", "生" }, { "mix", "混ぜる" } };
        static string IngName(string id) => Db.I(id)?.name ?? id;

        /// <summary>完成した料理をレシピとして保存（ブラウザ版 saveRecipe）</summary>
        void SaveRecipe(DishEval ev, string name)
        {
            var S = State.S; var L = S.plate;
            var r = new MyRecipe
            {
                uid = Kitchen.NewId(), name = name, cls = ev.cls, match = ev.match, ms = ev.matchScore, score = ev.total, day = S.day, plateType = L.type,
                taste = ev.taste, texture = ev.texture, aroma = ev.aroma, look = ev.look, tech = ev.tech, creat = ev.creat,
                cost = Math.Round(ev.cost, MidpointRounding.AwayFromZero), W = Math.Round(ev.W, MidpointRounding.AwayFromZero),
            };
            foreach (var kv in ev.f.ingG.Where(kv => kv.Value > .05).OrderByDescending(kv => kv.Value)) r.ings.Add((kv.Key, kv.Value));
            r.steps.AddRange(S.log.Skip(Math.Max(0, S.log.Count - 40)));
            var seen = new HashSet<string>();
            foreach (var p in L.pieces) { var c = Kitchen.CutStyle(p); var nm = IngName(p.ing); if (!string.IsNullOrEmpty(c)) { r.cuts.RemoveAll(x => x.ing == nm); r.cuts.Add((nm, c)); } }
            foreach (var s in S.seasonEv) r.seasonings.Add(new SeasonEv { id = s.id, g = Math.Round(s.g, 1), st = s.st, T = Math.Round(s.T, MidpointRounding.AwayFromZero), when = s.when });
            S.recipes.Insert(0, r); if (S.recipes.Count > 60) S.recipes.RemoveAt(S.recipes.Count - 1);
            State.Save(); Toast($"レシピ「{name}」を保存した");
        }

        void RecipesGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float y = TopBar("レシピ図鑑");
            Ui.Text(new Rect(10, y + 4, Ui.W - 20, 22), ShopLv.Text(S), 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;   // 店のレベル
            float x = 10, w = Ui.W - 20, tw = (w - 6) / 2;
            y += CanCookButton(x, y + 8, w);   // 今ある食材で作れる料理（conv.js）
            y += PlanButton(x, y + 8, w);   // 今日の献立（plan.js）
            if (Tab(new Rect(x, y + 8, tw, 40), $"マイレシピ（{S.recipes.Count}）", rtab == "mine", 14)) { rtab = "mine"; scroll = Vector2.zero; }
            if (Tab(new Rect(x + tw + 6, y + 8, tw, 40), $"料理図鑑（{Db.Recipes.Count(r => S.discovered.ContainsKey(r.id))}/{Db.Recipes.Count}）", rtab == "book", 14)) { rtab = "book"; scroll = Vector2.zero; }
            y += 56;
            var nq = Field(new Rect(x, y, w - 120, 38), rq, rtab == "mine" ? "料理名・食材で探す" : "料理名・ジャンル・食材で探す");
            if (nq != rq) { rq = nq; scroll = Vector2.zero; }
            string[] sorts = rtab == "mine" ? new[] { "new", "score", "name" } : new[] { "def", "found" };   // 図鑑では最高点を出さない（ユーザーの希望）
            string[] sortN = rtab == "mine" ? new[] { "新しい順", "点数順", "名前順" } : new[] { "ふつう", "発見済み" };
            string cur = rtab == "mine" ? rsMine : rsBook; int ci = Math.Max(0, Array.IndexOf(sorts, cur));
            if (Ui.Button(new Rect(x + w - 114, y, 114, 38), sortN[ci], 13)) { var nx = sorts[(ci + 1) % sorts.Length]; if (rtab == "mine") rsMine = nx; else rsBook = nx; scroll = Vector2.zero; }
            y += 46;
            if (rtab == "mine") MineList(y); else BookList(y);
        }

        void MineList(float top)
        {
            var S = State.S; float x = 10, w = Ui.W - 20;
            var list = S.recipes.Where(r => Match(rq, r.name, r.cls, string.Join(" ", r.ings.Select(i => IngName(i.id))))).ToList();
            if (rsMine == "score") list = list.OrderByDescending(r => r.score).ToList(); else if (rsMine == "name") list = list.OrderBy(r => r.name, StringComparer.Ordinal).ToList();
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float yy = 2, rh = 84;
                if (S.recipes.Count == 0) { Ui.Text(new Rect(x, 20, w, 90), "まだありません。料理を完成させて「レシピとして保存」すると、食材・分量・切り方・火加減・調味料・工程が記録されます。", 15, Ui.Muted, TextAnchor.UpperCenter); return 120; }
                if (list.Count == 0) { Ui.Text(new Rect(x, 20, w, 40), "該当するレシピがありません", 15, Ui.Muted, TextAnchor.UpperCenter); return 80; }
                foreach (var r in list)
                {
                    var rr = new Rect(x, yy, w, rh - 6);
                    if (rr.yMax >= scroll.y - 10 && rr.y <= scroll.y + viewH + 10)
                    {
                        Ui.Box(rr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                        var R = r.match != null && Db.RecipeOf.TryGetValue(r.match, out var rc) ? rc : null;
                        var art = r.ArtRid != null && R?.art != null ? Img.Spr(R.art) : null;   // 完成画面でイラストが出た料理はイラスト
                        var tex = art ?? (R?.spr != null && r.cls != "調理失敗" ? Img.Spr(R.spr) : null);
                        var ib = new Rect(rr.x + 6, rr.y + 6, 92, rr.height - 12); Ui.Fill(ib, new Color(1, 1, 1, .05f));
                        if (tex != null) Ui.Fit(ib, tex); else if (r.ings.Count > 0) IngIcon(new Rect(ib.center.x - 28, ib.center.y - 28, 56, 56), r.ings[0].id);
                        float tx = ib.xMax + 8, tww = rr.xMax - tx - 8;
                        Ui.Text(new Rect(tx, rr.y + 6, tww, 26), r.name, 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Color cc = r.cls == "定番料理" ? Ui.Hex("#7cc483") : r.cls == "調理失敗" ? Ui.Hex("#e45a3d") : Ui.Gold;
                        Ui.Text(new Rect(tx, rr.y + 34, tww, 22), $"<color=#{ColorUtility.ToHtmlStringRGB(cc)}>{r.cls}</color>  {r.score}点・原価{State.Yen(r.cost)}・{r.W}g・{r.day}日目", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(tx, rr.y + 54, tww, 20), string.Join("・", r.ings.Take(4).Select(i => IngName(i.id))), 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                        if (Ui.Hit(rr)) { var keep = r; Sheet(keep.name, a => MineDetail(a, keep)); }
                    }
                    yy += rh;
                }
                return yy + 20;
            });
        }

        float MineDetail(Rect a, MyRecipe r)
        {
            var S = State.S; float x = a.x, w = a.width, y = 4;
            void Line(string t, int size = 14, Color? c = null) { float h = Ui.TextH(t, w, size) + 4; Ui.Text(new Rect(x, y, w, h), t, size, c ?? Ui.Ink); y += h + 4; }
            Line($"{r.cls}・<b>{r.score}点</b>　{r.W}g・原価{State.Yen(r.cost)}・{r.day}日目", 14, Ui.Gold2);
            Line($"味 {Math.Round(r.taste, 1)}／食感 {Math.Round(r.texture, 1)}／香り {Math.Round(r.aroma, 1)}／見た目 {Math.Round(r.look, 1)}／技術 {Math.Round(r.tech, 1)}／独創性 {Math.Round(r.creat, 1)}", 12, Ui.Muted);
            y += 4; Line("<b>材料</b>", 15, Ui.Gold2);
            foreach (var (id, g) in r.ings)
            {
                var I = Db.I(id);
                Ui.Text(new Rect(x + 8, y, w - 100, 24), IngName(id), 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(x + w - 100, y, 96, 24), $"{Math.Round(g, 1)}{(I != null && I.unit == "ml" ? "ml" : "g")}", 14, Ui.Ink, TextAnchor.MiddleRight, false);
                Ui.Fill(new Rect(x, y + 24, w, 1), new Color(1, 1, 1, .08f)); y += 26;
            }
            y += 6;
            if (r.cuts.Count > 0) Line("切り方：" + string.Join("、", r.cuts.Select(c => $"{c.ing}（{c.cut}）")), 13);
            if (r.seasonings.Count > 0) Line("味付け：" + string.Join("、", r.seasonings.Select(s => $"{IngName(s.id)} {s.g}g（{(StName.TryGetValue(s.st, out var sn) ? sn : s.st)}{(s.st == "pan" || s.st == "pot" ? " " + s.T + "℃" : "")}）")), 13);
            Line("<b>工程</b>", 15, Ui.Gold2);
            if (r.steps.Count == 0) Line("（記録なし）", 13, Ui.Muted);
            for (int i = 0; i < r.steps.Count; i++) Line($"{i + 1}. {r.steps[i]}", 13);
            y += 8;
            if (Ui.Button(new Rect(x, y, w, 48), "ガイドで作る（キッチンに手順を表示）", 15, true)) StartGuide(new GuideRef { type = "mine", id = r.uid });
            y += 56;
            float bw = (w - 8) / 2;
            if (Ui.Button(new Rect(x, y, bw, 48), "削除", 15)) Ask($"レシピ「{r.name}」を削除しますか？", "削除する", () => { S.recipes.Remove(r); CloseSheet(); State.Save(); Toast("レシピを削除した"); });
            if (Ui.Button(new Rect(x + bw + 8, y, bw, 48), "閉じる", 15, true)) CloseSheet();
            return y + 56;
        }

        string bookG;   // レシピ図鑑のジャンル（null は すべて）
        public static readonly string[] SweetGenres = { "製菓", "和菓子", "製パン" };
        void BookList(float top)
        {
            var S = State.S; var D = S.discovered;
            var list = Db.Recipes.Where(r => Match(rq, D.ContainsKey(r.id) ? r.name : "", r.genre, string.Join(" ", r.need.SelectMany(n => n.ids).Select(IngName)))).ToList();
            if (bookG == "スイーツ") list = list.Where(r => SweetGenres.Contains(r.genre)).ToList();
            else if (bookG != null) list = list.Where(r => r.genre == bookG).ToList();
            if (rsBook == "found") list = list.OrderBy(r => D.ContainsKey(r.id) ? 0 : 1).ToList();
            else if (rsBook == "score") list = list.OrderByDescending(r => D.TryGetValue(r.id, out var v) ? v : -1).ToList();
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, gap = 8, cw = (w - gap) / 2, ch = 190, yy = 2;
                Ui.Text(new Rect(x, yy, w, 40), "定番料理を作ると図鑑に登録されます。自由に作った料理は「定番」「アレンジ」「創作」に分類されます。", 12, Ui.Muted); yy += 46;
                {   // ジャンルの絞りこみ（ブラウザ版 screens.js の #gf。「スイーツ」は製菓・和菓子・製パン）
                    string[] gs = { "すべて", "スイーツ", "和菓子", "製菓" }; float gw = (w - 15) / 4;
                    for (int g = 0; g < gs.Length; g++)
                        if (Tab(new Rect(x + g * (gw + 5), yy, gw, 34), gs[g], (bookG ?? "すべて") == gs[g], 13)) { bookG = gs[g] == "すべて" ? null : gs[g]; scroll = Vector2.zero; }
                    yy += 42;
                }
                for (int i = 0; i < list.Count; i++)
                {
                    var r = list[i]; var rr = new Rect(x + (i % 2) * (cw + gap), yy + (i / 2) * (ch + gap), cw, ch);
                    if (rr.yMax < scroll.y - 10 || rr.y > scroll.y + viewH + 10) continue;
                    bool lk = !ShopLv.RecipeOpen(S, r.id);   // シルエットと「？？？」は、解放されていないレシピ（ユーザーの希望）
                    Ui.Box(rr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    Ui.Text(new Rect(rr.x + 8, rr.y + 4, rr.width - 16, 18), r.genre, 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    if (!ShopLv.RecipeOpen(S, r.id)) Ui.Text(new Rect(rr.x + 8, rr.y + 4, rr.width - 16, 18), $"Lv{ShopLv.RecipeLv(r.id)}で解放", 11, Ui.Muted, TextAnchor.MiddleRight, false);   // 店のレベル
                    DishPic(new Rect(rr.x + 8, rr.y + 24, rr.width - 16, 90), r, lk);
                    Ui.Text(new Rect(rr.x + 6, rr.y + 118, rr.width - 12, 26), lk ? "？？？" : r.name, r.name.Length > 9 && !lk ? 13 : 15, Ui.Ink, TextAnchor.MiddleCenter, false);
                    string k = lk ? "ヒント：" + string.Join("＋", r.need.Take(2).Select(n => string.Join("/", n.ids.Select(IngName)))) : D.ContainsKey(r.id) ? "作ったことがあります" : "まだ作っていません";   // 最高点は出さない
                    Ui.Text(new Rect(rr.x + 6, rr.y + 146, rr.width - 12, 40), k, 11, lk ? Ui.Muted : Ui.Accent, TextAnchor.UpperCenter);
                    if (Ui.Hit(rr)) { var keep = r; Sheet(lk ? "？？？" : r.name, a => BookDetail(a, keep)); }
                }
                yy += (list.Count + 1) / 2 * (ch + gap) + 10;
                // ドリンク図鑑（ブラウザ版 drinkBookHTML）
                var dl = Cafe.Drinks.Where(d => Match(rq, D.ContainsKey(d.id) ? d.name : "", KindName(d.kind), "")).ToList();
                Ui.Text(new Rect(x, yy, w, 30), $"ドリンク図鑑（{Cafe.Drinks.Count(d => D.ContainsKey(d.id))}/{Cafe.Drinks.Length}）", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); yy += 36;
                float dh = 160;
                for (int i = 0; i < dl.Count; i++)
                {
                    var d = dl[i]; var rr = new Rect(x + (i % 2) * (cw + gap), yy + (i / 2) * (dh + gap), cw, dh);
                    if (rr.yMax < scroll.y - 10 || rr.y > scroll.y + viewH + 10) continue;
                    bool lk = !D.ContainsKey(d.id);
                    Ui.Box(rr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    Ui.Text(new Rect(rr.x + 8, rr.y + 4, rr.width - 16, 18), KindName(d.kind), 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    var tex = Db.DrinkSpr.TryGetValue(d.id, out var sk) ? Img.Spr(sk) : null; var pr = new Rect(rr.x + 8, rr.y + 24, rr.width - 16, 76);
                    if (tex == null) Ui.Fill(pr, new Color(1, 1, 1, .04f)); else { var c0 = GUI.color; if (lk) GUI.color = new Color(.05f, .03f, .02f, .85f); Ui.Fit(pr, tex); GUI.color = c0; }
                    Ui.Text(new Rect(rr.x + 6, rr.y + 104, rr.width - 12, 26), lk ? "？？？" : d.name, d.name.Length > 9 && !lk ? 13 : 15, Ui.Ink, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(rr.x + 6, rr.y + 132, rr.width - 12, 24), lk ? "まだ作っていません（カフェ・バーで作れます）" : $"最高 {D[d.id]}点", 11, lk ? Ui.Muted : Ui.Accent, TextAnchor.UpperCenter);
                }
                return yy + (dl.Count + 1) / 2 * (dh + gap) + 20;
            });
        }
        static string KindName(string k) => k == "coffee" ? "コーヒー" : k == "tea" ? "お茶" : k == "cocktail" ? "カクテル" : "ジュース";

        /// <summary>料理の完成見本の絵。未発見なら黒いかげ</summary>
        static void DishPic(Rect r, Recipe R, bool locked)
        {
            var tex = R.spr != null ? Img.Spr(R.spr) : null;
            if (tex == null) { Ui.Fill(r, new Color(1, 1, 1, .04f)); return; }
            var c0 = GUI.color; if (locked) GUI.color = new Color(.05f, .03f, .02f, .85f);
            Ui.Fit(r, tex); GUI.color = c0;
        }

        float BookDetail(Rect a, Recipe r)
        {
            var S = State.S; float x = a.x, w = a.width, y = 4; bool lk = !ShopLv.RecipeOpen(S, r.id);
            void Line(string t, int size = 14, Color? c = null) { float h = Ui.TextH(t, w, size) + 4; Ui.Text(new Rect(x, y, w, h), t, size, c ?? Ui.Ink); y += h + 4; }
            Line(r.genre, 13, Ui.Gold2);
            if (r.spr != null && Img.Spr(r.spr) != null)
            {
                DishPic(new Rect(x, y, w, Mathf.Min(200, w * .55f)), r, lk); y += Mathf.Min(200, w * .55f) + 4;
                Line(lk ? $"店のレベル Lv{ShopLv.RecipeLv(r.id)} でレシピが手に入ると、名前とできあがりの見本が見られます" : "完成見本", 11, Ui.Muted);
            }
            Line("必要：" + string.Join("、", r.need.Select(n => string.Join("か", n.ids.Select(IngName)) + (n.c != null ? $"（{Eval.CutLabel(n.c)}）" : "") + (n.m != null && MethName.TryGetValue(n.m, out var mn) ? $"（{mn}）" : ""))), 13);
            if (r.opt.Count > 0) Line("あると良い：" + string.Join("、", r.opt.Select(IngName)), 13, Ui.Muted);
            if (!ShopLv.RecipeOpen(State.S, r.id)) Line($"手順は、このレシピが手に入ると見られます（店のレベル Lv{ShopLv.RecipeLv(r.id)} で解放）", 13, Ui.Muted);   // レシピがないと手順は見られない（ユーザーの希望）
            else { for (int i = 0; i < r.steps.Count; i++) Line($"{i + 1}. {r.steps[i]}", 14);
            Line("作り方は目安です。分量・順序・火加減は自由に変えられます。", 12, Ui.Muted); }
            y += 6;
            float bw = (w - 8) / 2;
            if (!ShopLv.RecipeOpen(State.S, r.id)) Ui.Button(new Rect(x, y, bw, 48), $"店のレベル Lv{ShopLv.RecipeLv(r.id)}で解放", 13, false, false);
            else if (Ui.Button(new Rect(x, y, bw, 48), "ガイドで作る", 15)) StartGuide(new GuideRef { type = "builtin", bid = r.id });
            if (Ui.Button(new Rect(x + bw + 8, y, bw, 48), "閉じる", 15, true)) CloseSheet();
            return y + 56;
        }
    }
}
