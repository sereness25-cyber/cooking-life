// 能力ポイントの振り分け（ブラウザ版 chefpts.js）
// 腕前の経験値の合計で料理人レベルが上がり、1つ上がるごとに能力ポイント 3（仮）。5つの能力に自分で振り分ける（1つ20まで・振り直しなし）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class ChefPtsState { public Dictionary<string, int> alloc = new Dictionary<string, int>(); }

    public static class ChefPts
    {
        public const int Max = 20, PerLv = 3;
        public static readonly (string k, string name, string per)[] Def =
        {
            ("knife", "包丁さばき", "切れ味の減り"), ("heat", "火の扱い", "食感の点"), ("taste", "味の感覚", "味の点"),
            ("plate", "盛り付けセンス", "見た目の点"), ("speed", "手早さ", "キッチンで時計が進む速さ")
        };
        static ChefPtsState St(State S) { if (S.chefPts == null) S.chefPts = new ChefPtsState(); if (S.chefPts.alloc == null) S.chefPts.alloc = new Dictionary<string, int>(); return S.chefPts; }
        public static double XP(State S) => S.skills.Values.Sum();
        public static int Lv(double xp) => 1 + (int)Math.Floor(Math.Sqrt(Math.Max(0, xp) / 30));
        public static int Lv(State S) => Lv(XP(S));
        public static double NextXP(int lv) => 30.0 * lv * lv;
        public static int Pt(State S, string k) => S == null ? 0 : Math.Min(Max, St(S).alloc.TryGetValue(k, out var v) ? v : 0);
        public static int Free(State S) => (Lv(S) - 1) * PerLv - St(S).alloc.Values.Sum();
        public static bool Add(State S, string k) { if (Free(S) <= 0 || Pt(S, k) >= Max) return false; St(S).alloc[k] = Pt(S, k) + 1; return true; }
        public static string Fx(string k, int n) => k == "knife" ? $"-{n * 3}%" : k == "speed" ? $"-{n * 2}%" : $"+{Math.Round(n * .3, 1)}";
        /// <summary>切れ味の減りにかける数（包丁さばき）</summary>
        public static double KnifeMul => 1 - Math.Min(.6, Pt(State.S, "knife") * .03);
        /// <summary>キッチンの時計の進みにかける数（手早さ）</summary>
        public static double ClockMul => 1 - Math.Min(.4, Pt(State.S, "speed") * .02);
        /// <summary>料理の点数に足す（火の扱い・味の感覚・盛り付けセンス）</summary>
        public static void Apply(DishEval ev)
        {
            var S = State.S; if (S == null || ev == null || ev.cls == "調理失敗") return;
            double a = Pt(S, "heat") * .3, b = Pt(S, "taste") * .3, c = Pt(S, "plate") * .3, d = a + b + c; if (d <= 0) return;
            ev.texture += a; ev.taste += b; ev.look += c;
            ev.total = Math.Min(100, (int)Math.Round(ev.total + d, MidpointRounding.AwayFromZero));
        }
    }
}
