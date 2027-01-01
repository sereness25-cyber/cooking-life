// 料理の完成画面（ブラウザ版 finishDish）：点数・6つの評価・ひとこと・気になった点・安全性
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        DishEval lastEval; string dishName; bool recipeSaved;
        Action serveAfter;   // 提供の結果の OK のあとにすること

        /// <summary>皿の料理を評価して、完成画面を出す</summary>
        void FinishDish()
        {
            if (C1Finish()) return;   // C-1グランプリは審査へ
            Undo.Clear();   // 完成させたら戻せない（ごほうびが二重にならないように）
            var S = State.S; var L = S.plate; sel.Clear();
            var ev = Eval.Evaluate(L.pieces, L.pool, L);
            if (ev == null) { Toast("皿に料理がありません"); return; }
            if (Cook.IsPlateDone(L))
            {   // 完成させた料理は、その名前で出す。失敗した料理は「調理失敗」で30点まで（Complete.cs・数値は仮）
                ev.name = L.done.name;
                if (L.done.failed) { ev.cls = "調理失敗"; ev.match = null; ev.total = Math.Min(30, (int)Math.Round(ev.total - ev.creat, MidpointRounding.AwayFromZero)); ev.creat = 0; }
            }
            var msgs = new List<string>(); var known = new HashSet<string>(S.discovered.Keys);
            if (!L.awarded)
            {
                L.awarded = true; S.dishes++;
                Quest.Ev(S, "dish"); if (ev.total >= 70) Quest.Ev(S, "dish70"); if (ev.total >= 85) Quest.Ev(S, "dish85"); Ach.Dish(S, ev.total); var em = SeasonEvent.Dish(S, ev); if (em != null) msgs.Add(em);   // 今日の依頼
                var usedParts = Parts.LogDish(S, ev); if (usedParts != null) msgs.Add("使用部位：" + usedParts);
                void Xp(string k, double n) { var m = S.AddXP(k, n); if (m != null) msgs.Add(m); }
                Xp("heat", Math.Round(ev.texture * 1.5 + ev.tech, MidpointRounding.AwayFromZero));
                Xp("plate", Math.Round(ev.look * 2.5, MidpointRounding.AwayFromZero));
                Xp("taste", Math.Round(ev.taste, MidpointRounding.AwayFromZero));
                if (ev.match != null && ev.cls != "調理失敗" && Db.RecipeOf[ev.match].spec != null && ev.cls != "創作料理") { var m = S.AddSpec(Db.RecipeOf[ev.match].spec, Math.Round(ev.total / 5.0, MidpointRounding.AwayFromZero)); if (m != null) msgs.Add(m); }
                if (ev.match != null && ev.cls != "調理失敗" && ev.cls != "創作料理")
                {
                    if (!S.discovered.ContainsKey(ev.match)) msgs.Insert(0, $"新しい料理を発見！「{Db.RecipeOf[ev.match].name}」が料理図鑑に登録された");
                    S.discovered[ev.match] = Math.Max(S.discovered.TryGetValue(ev.match, out var old) ? old : 0, ev.total);
                    if (Showcase.IsSweet(ev.match)) Quest.Ev(S, "sweet"); Quest.Ev(S, "dish:" + ev.match);   // スイーツの依頼（sweets2.js）
                }
                Diary.Record(S, ev, known);   // 料理日記（diary.js）
                var pm = Plan.Done(S, ev); if (pm != null) msgs.Add(pm);   // 今日の献立（plan.js）
                State.Save();
            }
            if (msgs.Count > 0) Toast(string.Join("　", msgs));
            lastEval = ev; dishName = ev.name; batchN = 0;
            Sheet("料理完成", FinishSheet);
        }

        /// <summary>皿を片付ける（ブラウザ版 clearPlate）。皿の種類はそのまま</summary>
        void ClearPlate()
        {
            var S = State.S; var t = S.plate.type; S.plate = new PlateState { type = t }; S.seasonEv.Clear(); S.hotLog.Clear(); S.log.Clear(); recipeSaved = false; sel.Clear(); State.Save();
        }

        float FinishSheet(Rect area)
        {
            var ev = lastEval; if (ev == null) return 0; var S = State.S;
            float x = area.x, w = area.width, y = 0;
            var R = ev.match != null ? Db.RecipeOf[ev.match] : null;
            // 分類・一致・点数
            Color cc = ev.cls == "調理失敗" ? Ui.Hex("#e45a3d") : ev.cls == "定番料理" ? Ui.Hex("#7cc483") : Ui.Gold;
            var pr = new Rect(x, y + 6, 116, 30); Ui.Box(pr, new Color(cc.r, cc.g, cc.b, .18f), cc, 1.2f); Ui.Text(pr, ev.cls, 15, cc, TextAnchor.MiddleCenter, false);
            if (R != null && ev.cls != "創作料理") Ui.Text(new Rect(x + 124, y + 6, w - 124 - 130, 30), $"一致：{R.name} {Math.Round(ev.matchScore * 100, MidpointRounding.AwayFromZero)}%", 13, Ui.Muted, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + w - 130, y - 6, 130, 54), $"<b>{ev.total}</b><size=18>/100</size>", 44, Ui.Gold2, TextAnchor.MiddleRight, false);
            y += 56;
            // レシピに70%以上一致したら、レシピの絵を大きく
            var tex = R != null && ev.cls != "調理失敗" && ev.matchScore >= .7 && R.art != null ? Img.Spr(R.art) : null;   // レシピ一致70%以上で、その料理の絵
            if (tex != null)
            {
                float h = Mathf.Min(w * .62f, 240); var box = new Rect(x, y, w, h);
                Ui.Box(box, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .6f), 1.2f);
                var dst = Ui.Fit(new Rect(box.x + 10, box.y + 8, box.width - 20, box.height - 40), tex); GUI.DrawTexture(dst, tex);
                string cap = ev.total >= 80 ? "最高の出来！" : ev.total >= 60 ? "とても美味しそう！" : "美味しそうに完成！";
                Ui.Text(new Rect(box.x, box.yMax - 32, box.width, 28), $"<b>{R.name}</b>　{cap}", 15, Ui.Ink, TextAnchor.MiddleCenter, false);
                y += h + 10;
            }
            // 料理名
            Ui.Text(new Rect(x, y, w, 20), "料理名（自由に命名できます）", 12, Ui.Muted); y += 22;
            dishName = Field(new Rect(x, y, w, 42), dishName, ev.name); y += 50;
            // 6つの評価
            var sub = new (string n, double v, double m)[] { ("味", ev.taste, 30), ("食感", ev.texture, 20), ("香り", ev.aroma, 15), ("見た目", ev.look, 15), ("調理技術", ev.tech, 15), ("独創性", ev.creat, 5) };
            foreach (var (n, v, m) in sub)
            {
                Ui.Text(new Rect(x, y, 80, 24), n, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                var bar = new Rect(x + 84, y + 8, w - 84 - 70, 10); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)(v / m), bar.height), Ui.Gold);
                Ui.Text(new Rect(x + w - 66, y, 66, 24), $"{Math.Round(v, 1)}/{m}", 13, Ui.Gold2, TextAnchor.MiddleRight, false);
                y += 28;
            }
            y += 6;
            // ひとこと・重さ・温度・原価
            string cm = "「" + string.Join("。", Eval.TasteComments(ev.c).Take(4)) + "」";
            string t1 = $"{cm}　<color=#9aa49e>{Math.Round(ev.W)}g・提供温度 {Math.Round(ev.temp)}℃・原価 {State.Yen(ev.cost)}</color>";
            float h1 = Ui.TextH(t1, w, 14) + 4; Ui.Text(new Rect(x, y, w, h1), t1, 14, Ui.Ink); y += h1 + 6;
            {   // よかった点・気になった点（プレイヤーに向けた文・箇条書き）
                var ns = Eval.NoteSay(ev.notes);
                void Block(string head, List<string> L, string col)
                {
                    if (L.Count == 0) return;
                    string t2 = $"<color={col}><b>{head}</b></color>\n" + string.Join("\n", L.Select(s0 => "・" + s0));
                    float h2 = Ui.TextH(t2, w, 13) + 4; Ui.Text(new Rect(x, y, w, h2), t2, 13, Ui.Muted); y += h2 + 6;
                }
                Block("よかった点", ns.good, "#7fc79a"); Block("気になった点", ns.bad, "#efe6d6");
            }
            string t3 = ev.unsafeL.Count > 0 ? "安全基準：" + string.Join("／", ev.unsafeL) + "（提供・出品できません）" : "安全性：問題ありません";
            float h3 = Ui.TextH(t3, w, 13) + 4; Ui.Text(new Rect(x, y, w, h3), t3, 13, ev.unsafeL.Count > 0 ? Ui.Hex("#e45a3d") : Ui.Muted); y += h3 + 12;
            // 多めにできたら、人数分に分ける（batch.js）
            if (batchN == 0) y += BatchOffer(ev, x, y, w);
            else { y += BatchPanel(ev, x, y, w); return y; }
            // ボタン
            float bw = (w - 8) / 2;
            if (Ui.Button(new Rect(x, y, w, 46), recipeSaved ? "レシピを保存しました" : "レシピとして保存", 15, false, !recipeSaved))
            { string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim(); SaveRecipe(ev, nm); recipeSaved = true; }
            y += 54;
            if (S.rest.open && S.rest.cust.Count > 0)
            {
                foreach (var c in S.rest.cust.ToList())
                {
                    if (Ui.Button(new Rect(x, y, w, 46), $"{c.name}に提供（{c.order.text}）", 14, true, ev.unsafeL.Count == 0))
                    { string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim(); ev.name = nm; CloseSheet(); var res = Rest.Serve(S, c, ev, RestNow); Diary.To(S, $"{c.name}に提供"); Diary.Note(S, "serve", $"はじめてのお客さん：{c.name}"); ClearPlate(); State.Save(); ShowServe(res); return y; }
                    y += 52;
                }
            }
            if (S.contest != null && S.contest != "drink")
            {
                if (Ui.Button(new Rect(x, y, w, 46), "出品する", 15, true, ev.unsafeL.Count == 0))
                { string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim(); ev.name = nm; Diary.To(S, "コンテストに出品"); CloseSheet(); ClearPlate(); SubmitContest(ev); return y; }
                y += 52;
            }
            if (Showcase.CanAdd(ev))   // カフェのショーケースに並べる（sweets2.js）
            {
                if (Ui.Button(new Rect(x, y, w, 46), $"ショーケースに並べる（{State.Yen(Showcase.Price(ev.total))}）", 15, true))
                {
                    string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim();
                    if (!Showcase.Add(S, ev, nm)) Toast($"ショーケースがいっぱいです（{Showcase.Max}個まで）");
                    else { Diary.To(S, "ショーケース"); CloseSheet(); ClearPlate(); Toast($"「{nm}」をカフェのショーケースに並べた（{State.Yen(Showcase.Price(ev.total))}）"); return y; }
                }
                y += 52;
            }
            if (Ui.Button(new Rect(x, y, w, 46), "冷蔵庫に保存（お弁当に使える）", 15, true))   // 作り置き（ブラウザ版 keepDish）
            { string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim(); batchLeft = 1; BatchKeepOne(nm); batchLeft = 0; Diary.To(S, "冷蔵庫へ"); CloseSheet(); ClearPlate(); Toast($"{nm}を冷蔵庫に保存した"); return y; }
            y += 52;
            if (Ui.Button(new Rect(x, y, bw, 50), "試食して片付ける", 15, true)) { string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim(); Diary.To(S, "試食"); CloseSheet(); ClearPlate(); Toast($"{nm}を味わった"); }
            if (Ui.Button(new Rect(x + bw + 8, y, bw, 50), "盛り付けに戻る", 15)) CloseSheet();
            y += 58;
            return y;
        }
    }
}
