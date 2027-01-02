// 料理の完成のしかた（ブラウザ版 complete.js）
//  機材で「完成！」→ 中身を盛り付けへ移して料理に仕上げる（盛り付けに先にあったものも一緒に）
//  レシピの条件がそろえば完成、足りなければ「失敗した料理」。盛り付けは「提供する」場所
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        PlateDone cmpShow; bool cmpMixed;
        static bool CmpHas(List<Piece> ps, Pool pool) => ps.Count > 0 || (pool != null && pool.w > 2);

        /// <summary>機材（または盛り付け）の「完成！」</summary>
        void CompleteAt(string st)
        {
            var S = State.S; var L = S.plate;
            if (C1.On) { FinishDish(); return; }   // C-1グランプリは、いままでどおり審査へ
            List<Piece> ps = null; Pool pool = null;
            switch (st)
            {
                case "pan": ps = S.pan.pieces; pool = S.pan.pool; break;
                case "pot": ps = S.pot.pieces; pool = S.pot.pool; break;
                case "oven": ps = S.oven.pieces; break;
                case "bowl": ps = S.bowl.pieces; pool = S.bowl.pool; break;
                case "board": ps = S.board; break;
            }
            string stName = st == "pan" ? "フライパン" : st == "pot" ? "鍋" : st == "oven" ? "オーブン" : st == "bowl" ? "ボウル" : st == "board" ? "まな板" : "お皿";
            if (st != "plate" && !CmpHas(ps, pool)) { Toast($"{stName}に料理がありません"); return; }
            if (st != "plate" && Cook.IsPlateDone(L)) { Toast("盛り付けに、完成した料理がまだあります。先に提供するか、冷蔵庫で保存しよう"); return; }
            bool mixed = st != "plate" && CmpHas(L.pieces, L.pool);
            if (st == "pan") Cook.PanToPlate(null);
            else if (st != "plate")
            {
                foreach (var p in ps.ToList()) { ps.Remove(p); p.rot = 0; Cook.AddToPlate(p); }
                if (pool != null && pool.w > .5)
                {   // 鍋：パスタなどをゆでたお湯は残す（ほとんど水のときだけ）。煮物・汁物の汁は一緒に盛る
                    bool plainWater = st == "pot" && (pool.w - pool.water) < pool.w * .015;
                    if (!(st == "pot" && S.pot.boilMode == "oil") && !plainWater)
                    { Cook.AddPool(L.pool, pool); if (st == "pot") S.pot.pool = new Pool(); else S.bowl.pool = new Pool(); }
                }
            }
            if (!CmpHas(L.pieces, L.pool)) { Toast("お皿に料理がありません"); return; }
            sel.Clear();
            var ev = Eval.Evaluate(L.pieces, L.pool, L);
            if (ev == null) { Toast("お皿に料理がありません"); return; }
            if (ev.slLocked != null) Toast($"「{Db.RecipeOf[ev.slLocked].name}」のレシピはまだありません。店のレベル Lv{ShopLv.RecipeLv(ev.slLocked)} で作れるようになります");   // 店のレベル（shoplv.js）
            // 失敗：生焼けなど安全でない／焦げ・出来が悪い／どのレシピにも近くない（いままでの創作料理）。アレンジ料理は完成
            string why = ev.unsafeL.Count > 0 ? "unsafe" : ev.cls == "調理失敗" ? "bad" : ev.cls == "創作料理" ? "norecipe" : null;
            bool ok = why == null;
            var d = new PlateDone { pw = L.pool.w, name = ok ? ev.name : "失敗した料理", rid = ok ? ev.match : null, failed = !ok, why = why, near = !ok && ev.match != null && Db.RecipeOf.TryGetValue(ev.match, out var nr) ? nr.name : null };
            d.ids.AddRange(L.pieces.Select(p => p.id));
            L.done = d;
            S.LogStep($"{d.name}を完成させる");
            station = "plate"; ptrOn = false; State.Save();
            cmpShow = d; cmpMixed = mixed;
            Sheet(d.failed ? "仕上げ" : "料理が完成しました", CmpSheet);
        }

        float CmpSheet(Rect area)
        {
            var d = cmpShow; if (d == null) return 0;
            float x = area.x, w = area.width, y = 0;
            Ui.Text(new Rect(x, y, w, 34), $"<b>{d.name}</b>", 22, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 40;
            var R = d.rid != null && Db.RecipeOf.TryGetValue(d.rid, out var rr) ? rr : null;
            var tex = R != null && R.art != null ? Img.Spr(R.art) : null;
            if (tex != null)
            {
                float h = Mathf.Min(w * .5f, 200); var box = new Rect(x, y, w, h);
                Ui.Box(box, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .6f), 1.2f);
                var dst = Ui.Fit(new Rect(box.x + 10, box.y + 8, box.width - 20, box.height - 16), tex); GUI.DrawTexture(dst, tex);
                y += h + 10;
            }
            string msg = d.failed ? (d.why == "unsafe" ? "火が通っていないものがあるので、失敗した料理になりました。" : d.why == "bad" ? "焦げたり、うまく作れていなかったりしたので、失敗した料理になりました。" : d.why == "norecipe" ? "どのレシピにも近くないので、失敗した料理になりました。" : "条件がそろわないまま仕上げたので、失敗した料理になりました。")
                + (d.why == "norecipe" && d.near != null ? $"いちばん近いのは「{d.near}」です。レシピの材料と作り方を見てみよう。" : "") + "提供はできますが、点数は低くなります。"
                : (cmpMixed ? "盛り付けにあったものと合わせて、" : "") + "料理ができあがりました。盛り付けで「提供する」を押すと、お客さんに出したり、点数を見たりできます。";
            Ui.Text(new Rect(x, y, w, 90), msg, 14, Ui.Ink); y += 96;
            float bw = (w - 8) / 2;
            if (Ui.Button(new Rect(x, y, bw, 46), "提供する", 16, true)) { CloseSheet(); FinishDish(); }
            if (Ui.Button(new Rect(x + bw + 8, y, bw, 46), "盛り付けを整える", 14)) CloseSheet();
            return y + 56;
        }

        /// <summary>機材の「完成！」ボタン</summary>
        void CmpBtn(Rect r, string st, bool has)
        {
            if (C1.On) return;
            if (Ui.Button(r, "完成！", 16, true, has)) CompleteAt(st);
        }
    }
}
