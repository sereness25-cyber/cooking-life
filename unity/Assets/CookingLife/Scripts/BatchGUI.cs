// まとめて作る（ブラウザ版 batch.js の B）：多めにできた料理を何皿かに分けて、1皿ずつ出す・作り置き・ショーケース
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        const double BatchG = 300;   // 1人分の目安（g）
        const int BatchMax = 8;
        int batchN, batchLeft; double batchW; readonly List<string> batchLog = new List<string>(); readonly List<Customer> batchServed = new List<Customer>();
        static int BatchMaxN(double W) => Math.Min(BatchMax, (int)Math.Floor(W / (BatchG * .8)));
        string BatchName(DishEval ev) => string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim();

        /// <summary>「○人分に分ける」の欄（分ける前）</summary>
        float BatchOffer(DishEval ev, float x, float y0, float w)
        {
            var S = State.S; int maxN = BatchMaxN(ev.W); if (maxN < 2) return 0;
            int gn = GuideN(S); int n0 = Math.Min(maxN, Math.Max(2, gn > 1 ? gn : (int)Math.Round(ev.W / BatchG, MidpointRounding.AwayFromZero)));
            float y = y0; int cols = Math.Min(maxN - 1, 4), rows = (maxN - 1 + cols - 1) / cols;
            float h = 60 + rows * 52; var box = new Rect(x, y, w, h);
            Ui.Box(box, Ui.Hex("#2a1c12"), Ui.Gold, 1.6f);
            Ui.Text(new Rect(x + 10, y + 6, w - 20, 22), $"多めにできました（{Math.Round(ev.W)}g）", 15, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 10, y + 28, w - 20, 24), $"何皿かに分けると、1皿ずつお客さんに出したり作り置きできます（1人分 {BatchG}g が目安）", FitFont($"何皿かに分けると、1皿ずつお客さんに出したり作り置きできます（1人分 {BatchG}g が目安）", w - 20, 12), Ui.Muted, TextAnchor.MiddleLeft, false);
            float bw = (w - 20 - (cols - 1) * 6) / cols;
            for (int k = 2; k <= maxN; k++)
            {
                int i = k - 2; var r = new Rect(x + 10 + (i % cols) * (bw + 6), y + 56 + (i / cols) * 52, bw, 46);
                if (Ui.Button(r, $"{k}人分に分ける\n<size=10>1皿 {Math.Round(ev.W / k)}g</size>", 13, k == n0))
                { batchN = k; batchLeft = k; batchW = ev.W / k; batchLog.Clear(); batchServed.Clear(); Diary.To(State.S, $"{k}人分に分けた"); }
            }
            return h + 10;
        }
        /// <summary>分けたあとの欄：残りの皿と、1皿ずつの行き先</summary>
        float BatchPanel(DishEval ev, float x, float y0, float w)
        {
            var S = State.S; float y = y0; string name = BatchName(ev);
            Ui.Text(new Rect(x, y, w, 24), $"{batchN}人分に分けた", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;
            Ui.Text(new Rect(x, y, w, 20), $"1皿 {Math.Round(batchW)}g・どれも {ev.total}点。残り {batchLeft}皿", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
            // 皿の絵（1皿ずつ。レシピ一致70%以上なら料理の絵）
            var R = ev.match != null ? Db.RecipeOf[ev.match] : null;
            var tex = R != null && ev.cls != "調理失敗" && ev.matchScore >= .7 && R.art != null ? Img.Spr(R.art) : null;
            int cols = 4; float tw = (w - (cols - 1) * 6) / cols, th = tw * .75f; int used = batchN - batchLeft;
            for (int i = 0; i < batchN; i++)
            {
                var r = new Rect(x + (i % cols) * (tw + 6), y + (i / cols) * (th + 6), tw, th);
                Ui.Box(r, Ui.Hex("#1d140c"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1);
                var c0 = GUI.color; if (i < used) GUI.color = new Color(1, 1, 1, .25f);
                if (tex != null) { var d = Ui.Fit(new Rect(r.x + 4, r.y + 4, r.width - 8, r.height - 8), tex); GUI.DrawTexture(d, tex); }
                else Ui.Text(r, "1皿", 13, Ui.Muted, TextAnchor.MiddleCenter, false);
                GUI.color = c0;
                if (i < used) Ui.Text(new Rect(r.x, r.yMax - 18, r.width, 18), batchLog[i], 10, Ui.Gold2, TextAnchor.MiddleCenter, false);
            }
            y += ((batchN + cols - 1) / cols) * (th + 6) + 6;
            // 行き先
            if (S.rest.open && ev.unsafeL.Count == 0)
                foreach (var c in S.rest.cust.Where(c => !batchServed.Contains(c)).ToList())
                {
                    if (Ui.Button(new Rect(x, y, w, 44), $"{c.name}に1皿（{c.order.text}）", 14, true))
                    {
                        var e1 = ev.CloneFor(batchW, name); batchServed.Add(c); CloseSheet();
                        var res = Rest.Serve(S, c, e1, RestNow); Diary.Note(S, "serve", $"はじめてのお客さん：{c.name}"); BatchTaken(c.name);
                        if (batchLeft > 0) serveAfter = () => Sheet("料理完成", FinishSheet);
                        ShowServe(res); return y - y0;
                    }
                    y += 50;
                }
            if (Showcase.CanAdd(ev))
            {
                if (Ui.Button(new Rect(x, y, w, 44), "1皿ショーケースへ", 14))
                { if (Showcase.Add(S, ev, name)) { Toast($"「{name}」を1皿ショーケースに並べた"); BatchTaken("ショーケース"); } else Toast($"ショーケースがいっぱいです（{Showcase.Max}個まで）"); }
                y += 50;
            }
            float bw = (w - 8) / 2;
            if (Ui.Button(new Rect(x, y, bw, 44), "1皿 冷蔵庫へ", 14)) { BatchKeepOne(name); Toast($"{name}を1皿 冷蔵庫に保存した"); BatchTaken("冷蔵庫"); }
            if (batchN > 0 && Ui.Button(new Rect(x + bw + 8, y, bw, 44), $"残り{batchLeft}皿を冷蔵庫へ", 14))
            { int n = batchLeft; for (int i = 0; i < n; i++) { BatchKeepOne(name); BatchTaken("冷蔵庫", false); } Toast($"{name}を{n}皿 冷蔵庫に保存した"); }
            y += 50;
            if (batchN > 0 && Ui.Button(new Rect(x, y, bw, 44), "残りを試食して片付ける", 13)) { batchN = 0; CloseSheet(); ClearPlate(); Toast($"残りの{name}を味わった"); }
            if (batchN > 0 && Ui.Button(new Rect(x + bw + 8, y, bw, 44), "あとで（盛り付けに残す）", 13)) { batchN = 0; CloseSheet(); Toast("残りは盛り付けに残っています。「完成」でもう一度分けられます"); }
            y += 50;
            return y - y0;
        }
        /// <summary>1皿出した：皿の料理をその分へらす。最後の1皿なら片付ける</summary>
        void BatchTaken(string label, bool toastEnd = true)
        {
            var S = State.S; var L = S.plate; int k = batchLeft;
            batchLog.Add(label);
            if (k > 1) { double f = (k - 1.0) / k; foreach (var p in L.pieces) p.Scale(f); BatchScalePool(L.pool, f); if (L.sauceP != null) BatchScalePool(L.sauceP, f); }
            batchLeft--;
            if (batchLeft <= 0) { string nm = BatchName(lastEval); int n = batchN; batchN = 0; if (sheetDraw != null && sheetTitle == "料理完成") CloseSheet(); ClearPlate(); if (toastEnd) Toast($"{nm}を{n}皿、全部出し終えた"); }
            State.Save();
        }
        static void BatchScalePool(Pool pl, double f) { if (pl == null) return; pl.w *= f; pl.water *= f; foreach (var k in pl.comp.Keys.ToList()) pl.comp[k] *= f; for (int i = 0; i < pl.ext.Length; i++) pl.ext[i] *= f; }
        /// <summary>皿に残っている料理の1皿分（残りの 1/k）を、冷蔵庫の作り置きにする</summary>
        void BatchKeepOne(string name)
        {
            var S = State.S; var L = S.plate; int k = Math.Max(1, batchLeft); if (L.pieces.Count == 0 && L.pool.w < 1) return;
            var big = L.pieces.Count > 0 ? L.pieces.OrderByDescending(p => p.w).First().Clone() : Kitchen.BasePiece("water", 0, 2, 100);
            var comp = new Dictionary<string, double>();
            foreach (var p in L.pieces) foreach (var kv in p.comp) comp[kv.Key] = (comp.TryGetValue(kv.Key, out var v) ? v : 0) + kv.Value / k;
            foreach (var kv in L.pool.comp) comp[kv.Key] = (comp.TryGetValue(kv.Key, out var v2) ? v2 : 0) + kv.Value / k;
            double W = (L.pieces.Sum(p => p.w) + L.pool.w) / k;
            big.id = Kitchen.NewId(); big.comp = comp; big.w = W; if (L.pieces.Count > 1 || L.pool.w > 1) { big.pile = true; big.look = "mix"; big.form = "solid"; }
            big.name = name;
            S.inv.Add(new Lot { uid = Kitchen.NewId(), id = big.ing, amt = 1, q = big.q, fresh = Math.Min(big.fresh, 100), loc = "fridge", day = S.day, dish = big, dishName = name, dishScore = lastEval != null ? lastEval.total : -1 });
        }
    }
}
