// 長者番付（ブラウザ版 ranking.js と同じ）。最終目標：収入ランキングで日本一・世界一になる
//  直近1年（月次決算4回分）の純利益で比べる。町→県→日本→世界の順に、1位になると次へ。ライバルは架空。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class RankState { public int tier; public bool champ; }

    public static class Ranking
    {
        public class Tier { public string key, title; public double top; public string[] names; }
        public static readonly Tier[] Tiers =
        {
            new Tier { key = "町", title = "町の長者番付", top = 3600000, names = new[] { "定食まるや", "パン工房こむぎ堂", "そば処やまと", "洋食キッチン星屋", "寿司よし乃", "カフェ木もれび", "焼肉たかみ", "中華ふく来", "ケーキのいちご舎", "八百屋の青葉" } },
            new Tier { key = "県", title = "県の長者番付", top = 60000000, names = new[] { "老舗料亭みやび", "北浜フーズ", "しらかば製菓", "うみかぜ水産", "あおば牧場グループ", "ひかり食品", "らんぷ亭チェーン", "つばめ珈琲", "ほしの醸造", "山の手ベーカリー" } },
            new Tier { key = "日本", title = "日本の長者番付", top = 2000000000, names = new[] { "大樹ダイニング", "ひのもと食彩", "はなみずき食品", "東雲ホールディングス", "みなと水産グループ", "金の穂製粉", "千代田レストランズ", "あかね乳業", "やまびこ外食", "翠星グループ" } },
            new Tier { key = "世界", title = "世界の長者番付", top = 80000000000, names = new[] { "グランシェフ・インターナショナル", "ノルディック・フーズ", "ゴールデンスプーン社", "オーシャンハーベスト", "ル・ソレイユ・グループ", "パシフィック・ダイン", "ロイヤルオーブン", "ミラノ・クチーナ", "シルクロード・フーズ", "アトラス食品" } },
        };
        static double JsRound(double v) => Math.Floor(v + .5);
        public static RankState Get(State S) => S.rank ?? (S.rank = new RankState());
        /// <summary>直近1年のもうけ（月次決算の純利益を最大4回分）と、その回数</summary>
        public static (double v, int n) Year(State S) { var ms = Corp.BZ(S).months.Take(4).ToList(); return (ms.Sum(m => m.net), ms.Count); }
        public static List<(string n, bool me, double v)> List(State S, int t)
        {
            var T = Tiers[t]; var L = T.names.Select((n, i) => (n, false, JsRound(T.top * Math.Pow(.72, i) / 10000) * 10000)).ToList();
            L.Add(("あなたのお店", true, JsRound(Year(S).v)));
            return L.Select((x, i) => (x, i)).OrderByDescending(a => a.x.Item3).ThenBy(a => a.x.Item2 ? 1 : 0).ThenBy(a => a.i).Select(a => a.x).ToList();
        }
        public static int Pos(State S, int t) => List(S, t).FindIndex(x => x.me) + 1;
        /// <summary>月次決算のあとに呼ぶ。1位なら次のランキングへ</summary>
        public static List<string> Check(State S)
        {
            var R = Get(S); var o = new List<string>(); if (Year(S).n < 1) return o;
            while (!R.champ && Pos(S, R.tier) == 1)
            {
                if (R.tier >= Tiers.Length - 1) { R.champ = true; o.Add("世界の長者番付で1位になりました！ あなたは世界一の料理長者です"); }
                else { o.Add($"{Tiers[R.tier].title}で1位になりました！ 次は「{Tiers[R.tier + 1].title}」です"); R.tier++; }
            }
            return o;
        }
        public static string Yen(double v) { string s = v < 0 ? "-" : ""; double a = Math.Abs(v); return s + (a >= 1e8 ? $"{JsRound(a / 1e7) / 10}億円" : a >= 1e4 ? $"{JsRound(a / 1e4)}万円" : $"{JsRound(a)}円"); }
        public static string ChipVal(State S) { var R = Get(S); return R.champ ? "世界1位" : $"{Tiers[R.tier].key} {Pos(S, R.tier)}位"; }
    }
}
