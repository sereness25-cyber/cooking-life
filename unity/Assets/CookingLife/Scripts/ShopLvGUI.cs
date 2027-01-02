// 店のレベルのお知らせ（ブラウザ版 shoplv.js の slLevelUp）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        /// <summary>レベルが上がったお知らせ。ほかのポップアップが出ていないときに出す</summary>
        void ShopLvNotice()
        {
            ShopLv.Notify = Toast; ShopLv.Bypass = () => C1.On;
            if (ShopLv.Pending == null || askText != null || sheetDraw != null || screen == "title") return;
            var (b, a) = ShopLv.Pending.Value; ShopLv.Pending = null;
            var rs = ShopLv.NewRecipes(b, a); var ings = ShopLv.NewIngs(b, a);
            Sheet($"店のレベルが Lv{a} になりました", r =>
            {
                float x = r.x, y = 0, w = r.width;
                if (rs.Count > 0) { string t = "<b>新しく作れるレシピ</b>\n" + string.Join("・", rs.Select(q => q.name)); float h = Ui.TextH(t, w, 14) + 6; Ui.Text(new Rect(x, y, w, h), t, 14, Ui.Ink); y += h + 8; }
                if (ings.Count > 0) { string t = "<b>店で買えるようになった食材</b>\n" + string.Join("・", ings.Take(30).Select(q => q.name)) + (ings.Count > 30 ? $" ほか{ings.Count - 30}種類" : ""); float h = Ui.TextH(t, w, 14) + 6; Ui.Text(new Rect(x, y, w, h), t, 14, Ui.Ink); y += h + 8; }
                if (Ui.Button(new Rect(x, y, w, 44), "OK", 15, true)) CloseSheet();
                return y + 52;
            });
        }
        /// <summary>レシピを選ばないと作れない：解放されたレシピ（またはマイレシピ）を選んでいるときだけ食材を出せる</summary>
        bool SlCanCook()
        {
            var S = State.S; if (C1.On) return true;   // C-1グランプリは、いままでどおり
            var g = S.guide;
            if (g != null && g.type == "mine") return true;
            if (g != null && g.type == "builtin" && g.bid != null && Db.RecipeOf.ContainsKey(g.bid) && ShopLv.RecipeOpen(S, g.bid)) return true;
            if (S.tut != null && S.tut.on) { S.guide = new GuideRef { type = "builtin", bid = "medamayaki" }; return true; }   // 案内の間は目玉焼き
            return false;
        }
        void SlNeedRecipe()
        {
            CloseSheet();
            Ask("料理は、レシピを選んでから作ります。レシピを選ぶと、食材を出せるようになります。レシピは店のレベルが上がると増えます。", "レシピを選ぶ", () => { Set_rtabBook(); Go("recipes"); });
        }
        void Set_rtabBook() { rtab = "book"; }
    }
}
