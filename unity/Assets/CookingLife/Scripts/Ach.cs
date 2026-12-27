// 実績・称号（ブラウザ版 achieve.js）。20個。達成でお金。称号を1つ選んでホームに出す。称号の名前とごほうびは仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class AchState { public Dictionary<string, int> got = new Dictionary<string, int>(); public int best, fish, farm, qfull, maxSales, caseSold; public string title = ""; }

    public static class Ach
    {
        public class Def { public string id, t, d, ti; public int r; public Func<State, AchState, bool> ok; }
        public static readonly Def[] All =
        {
            new Def { id = "d1", t = "初めての料理", d = "料理を1品作る", ti = "見習い料理人", r = 1000, ok = (S, A) => S.dishes >= 1 },
            new Def { id = "d10", t = "料理10品", d = "料理を10品作る", ti = "一人前", r = 3000, ok = (S, A) => S.dishes >= 10 },
            new Def { id = "d100", t = "料理100品", d = "料理を100品作る", ti = "料理の鬼", r = 10000, ok = (S, A) => S.dishes >= 100 },
            new Def { id = "d500", t = "料理500品", d = "料理を500品作る", ti = "伝説の料理人", r = 30000, ok = (S, A) => S.dishes >= 500 },
            new Def { id = "s80", t = "80点の料理", d = "80点以上の料理を作る", ti = "腕利き", r = 3000, ok = (S, A) => A.best >= 80 },
            new Def { id = "s95", t = "95点の料理", d = "95点以上の料理を作る", ti = "神の舌", r = 30000, ok = (S, A) => A.best >= 95 },
            new Def { id = "r10", t = "料理を10種発見", d = "料理図鑑に10種登録する", ti = "探究者", r = 3000, ok = (S, A) => S.discovered.Count >= 10 },
            new Def { id = "r50", t = "料理を50種発見", d = "料理図鑑に50種登録する", ti = "料理博士", r = 10000, ok = (S, A) => S.discovered.Count >= 50 },
            new Def { id = "rest", t = "レストランを開く", d = "レストランを持つ", ti = "オーナー", r = 3000, ok = (S, A) => S.restOwned },
            new Def { id = "sales", t = "1日の売上 ¥50,000", d = "レストランの1日の売上が ¥50,000 以上", ti = "繁盛店", r = 10000, ok = (S, A) => A.maxSales >= 50000 },
            new Def { id = "rep4", t = "評判★4", d = "レストランの評判を★4にする", ti = "名店の主", r = 10000, ok = (S, A) => S.restOwned && S.rep >= 4 },
            new Def { id = "branch", t = "支店を出す", d = "支店を1店出す", ti = "チェーン経営者", r = 10000, ok = (S, A) => S.branches.Count > 0 },
            new Def { id = "staff5", t = "スタッフ5人", d = "スタッフを5人雇う", ti = "親方", r = 5000, ok = (S, A) => S.staff.Count >= 5 },
            new Def { id = "fish10", t = "魚を10匹釣る", d = "釣り場で10匹釣る", ti = "釣り人", r = 3000, ok = (S, A) => A.fish >= 10 },
            new Def { id = "farm10", t = "農場で10回収穫", d = "農場で10回収穫する", ti = "農家", r = 3000, ok = (S, A) => A.farm >= 10 },
            new Def { id = "ranch", t = "牧場か養殖場を持つ", d = "牧場の施設か養殖場を1つ持つ", ti = "牧場主", r = 5000, ok = (S, A) => (S.ranch != null && S.ranch.fac.Count > 0) || (S.aqua != null && S.aqua.facs.Count > 0) },
            new Def { id = "m1m", t = "所持金 ¥1,000,000", d = "所持金を ¥1,000,000 以上にする", ti = "大金持ち", r = 10000, ok = (S, A) => S.money >= 1000000 },
            new Def { id = "q10", t = "依頼の達人", d = "今日の依頼を3つ全部、10日達成する", ti = "依頼の達人", r = 10000, ok = (S, A) => A.qfull >= 10 },
            new Def { id = "win", t = "コンテスト優勝", d = "料理コンテストで優勝する", ti = "チャンピオン", r = 10000, ok = (S, A) => S.wins >= 1 },
            new Def { id = "day30", t = "30日目", d = "30日目になる", ti = "ベテラン", r = 5000, ok = (S, A) => S.day >= 30 },
            // スイーツ（sweets2.js）
            new Def { id = "sw1", t = "初めてのスイーツ", d = "スイーツを1種作る", ti = "甘党", r = 2000, ok = (S, A) => Showcase.SweetKinds(S) >= 1 },
            new Def { id = "sw10", t = "スイーツ10種", d = "スイーツを10種作る（レシピ図鑑に登録）", ti = "パティシエ", r = 10000, ok = (S, A) => Showcase.SweetKinds(S) >= 10 },
            new Def { id = "wg6", t = "和菓子6種", d = "和菓子を6種作る（レシピ図鑑に登録）", ti = "和菓子職人", r = 8000, ok = (S, A) => Showcase.WagashiKinds(S) >= 6 },
            new Def { id = "case20", t = "ショーケースで20個", d = "カフェのショーケースでスイーツを20個売る", ti = "カフェの看板", r = 5000, ok = (S, A) => A.caseSold >= 20 },
        };
        /// <summary>解除したときに知らせる（画面側が Toast をつなぐ）</summary>
        public static Action<string> Notify;
        public static AchState Get(State S) => S.ach ?? (S.ach = new AchState());
        /// <summary>条件を満たした実績を解除してごほうびを渡す</summary>
        public static List<Def> Check(State S, bool quiet = false)
        {
            var nw = new List<Def>(); if (S == null) return nw; var A = Get(S);
            A.maxSales = Math.Max(A.maxSales, S.rest?.daySales ?? 0);
            foreach (var a in All) if (!A.got.ContainsKey(a.id) && a.ok(S, A)) { A.got[a.id] = S.day; S.money += a.r; nw.Add(a); }
            if (nw.Count > 0 && !quiet)
            {
                Notify?.Invoke(nw.Count == 1 ? $"実績解除！「{nw[0].t}」 称号「{nw[0].ti}」・{State.Yen(nw[0].r)}" : $"実績を{nw.Count}個解除！ ごほうび {State.Yen(nw.Sum(a => a.r))}");
                Snd.P("ding");
            }
            return nw;
        }
        public static void Dish(State S, int total) { var A = Get(S); A.best = Math.Max(A.best, total); }
        public static void Spec(State S, string k) { if (k == "fishing") Get(S).fish++; if (k == "farm") Get(S).farm++; }
        public static string TitleName(State S) { var A = Get(S); return All.FirstOrDefault(x => x.id == A.title)?.ti ?? ""; }
    }
}
