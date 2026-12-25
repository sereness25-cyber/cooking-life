// 次の目標（ブラウザ版 start.js）。案内のあとに1つずつ出す。できたら次へ
using System;
using System.Linq;

namespace CookingLife
{
    public class GoalState { public int i, serve; }

    public static class Goal
    {
        public class Def { public string t, h, go, unit = ""; public Func<State, int> n; public int of; }
        public static readonly Def[] All =
        {
            new Def { t = "料理を5品作る", h = "キッチンで好きな料理を作って「完成！」。卵・ご飯・野菜だけでも料理になるよ", go = "kitchen", n = S => S.dishes, of = 5 },
            new Def { t = "レシピを保存する", h = "「完成！」の画面で「レシピを保存」を押すと、マイレシピに残るよ", go = "kitchen", n = S => S.recipes.Count, of = 1 },
            new Def { t = "70点以上の料理を作る", h = "レシピ図鑑で料理を選んで「ガイドで作る」を使うと、手順を見ながら作れるよ", go = "recipes", n = S => S.ach?.best ?? 0, of = 70, unit = "点" },
            new Def { t = "レストランを開く", h = "「レストラン」を開業すると、お客に料理を出して稼げるよ", go = "rest", n = S => S.restOwned ? 1 : 0, of = 1 },
            new Def { t = "メニューに料理を登録する", h = "「レストラン」で、保存したレシピに値段をつけてメニューにしよう", go = "rest", n = S => S.rest.menu.Count, of = 1 },
            new Def { t = "お客に10回料理を出す", h = "「レストラン」で開店して、注文された料理を作って出そう", go = "rest", n = S => S.goal?.serve ?? 0, of = 10, unit = "回" },
            new Def { t = "スタッフを1人雇う", h = "「スタッフ」で応募者を雇うと、お店を手伝ってくれるよ", go = "staff", n = S => S.staff.Count, of = 1, unit = "人" },
        };
        public static GoalState Get(State S) => S.goal ?? (S.goal = new GoalState());
        /// <summary>今の目標の番号（全部できたら All.Length）。できているものは飛ばす</summary>
        public static int Index(State S) { var G = Get(S); while (G.i < All.Length && All[G.i].n(S) >= All[G.i].of) G.i++; return G.i; }
        /// <summary>目標が進んだらメッセージを返す</summary>
        public static string Check(State S)
        {
            if (S == null || (S.tut != null && S.tut.on)) return null; int b = Get(S).i, a = Index(S);
            if (a <= b) return null;
            return a < All.Length ? $"目標達成！ 次の目標は「{All[a].t}」" : "目標をすべて達成！ あとは自由にお店を大きくしよう";
        }
        public static void Served(State S) => Get(S).serve++;
    }
}
