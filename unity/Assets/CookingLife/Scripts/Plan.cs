using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class PlanItem { public string rid; public int n = 1, score; public bool done; }
    public class PlanState { public int day; public List<PlanItem> items = new List<PlanItem>(); }

    /// <summary>今日の献立（ブラウザ版 plan.js）。作りたい料理を入れておく。できた料理は次の日に消える</summary>
    public static class Plan
    {
        public const int Max = 12;
        public static PlanState St(State S)
        {
            if (S.plan == null) S.plan = new PlanState { day = S.day };
            if (S.plan.day != S.day) { S.plan.items.RemoveAll(x => x.done); S.plan.day = S.day; }
            return S.plan;
        }
        public static string Add(State S, string rid, int n = 1)
        {
            var P = St(S); if (!Db.RecipeOf.ContainsKey(rid)) return null; var nm = Db.RecipeOf[rid].name;
            if (P.items.Any(z => z.rid == rid && !z.done)) return $"「{nm}」はもう献立にあります";
            if (P.items.Count >= Max) return $"献立は{Max}品までです";
            P.items.Add(new PlanItem { rid = rid, n = n }); return $"「{nm}」を今日の献立に入れた";
        }
        public static int Left(State S) => St(S).items.Count(x => !x.done);
        /// <summary>完成させた料理が献立にあれば印をつける</summary>
        public static string Done(State S, DishEval ev)
        {
            if (ev.match == null || ev.matchScore < .7 || ev.cls == "調理失敗") return null;
            var P = St(S); var it = P.items.FirstOrDefault(z => z.rid == ev.match && !z.done); if (it == null) return null;
            it.done = true; it.score = ev.total; return $"献立の「{Db.RecipeOf[it.rid].name}」ができた（残り{Left(S)}品）";
        }
    }
}
