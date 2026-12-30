// 釣り場（ブラウザ版 outdoor.js の fishPress・fishTick）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class FishSpot { public string id, name, desc; public int need; public List<(string id, double p)> fish = new List<(string, double)>(); }
    public class FishStat { public string id; public double pull, s0, s1; }
    /// <summary>釣りの今の様子（ブラウザ版 FS。保存しない）</summary>
    public class FishState { public string state = "idle", spot = "pier", fish, result; public double t, biteAt, biteT, w, prog, tension, pull; public bool reel; }

    public static class Fish
    {
        public static readonly List<FishSpot> Spots = new List<FishSpot>();
        public static readonly Dictionary<string, FishStat> Stats = new Dictionary<string, FishStat>();
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double R() => Rest.Random01();

        public static void Load(object o)
        {
            Spots.Clear(); Stats.Clear();
            foreach (var x in J.L(J.G(o, "spots")))
            {
                var s = new FishSpot { id = J.S(x, "id"), name = J.S(x, "name"), desc = J.S(x, "desc", ""), need = J.I(x, "need") };
                foreach (var f in J.L(J.G(x, "fish"))) { var a = J.L(f); s.fish.Add((J.Str(a[0]), (double)a[1])); }
                Spots.Add(s);
            }
            foreach (var x in J.L(J.G(o, "fishStat"))) { var sz = J.L(J.G(x, "size")); Stats[J.S(x, "id")] = new FishStat { id = J.S(x, "id"), pull = J.D(x, "pull"), s0 = (double)sz[0], s1 = (double)sz[1] }; }
        }
        public static FishSpot SpotOf(string id) => Spots.FirstOrDefault(s => s.id == id) ?? Spots[0];
        /// <summary>釣り場で今釣れる魚（鮎は夏〜秋だけ。data2.js fishList）</summary>
        public static List<(string id, double p)> FishList(State S, string spot) => SpotOf(spot).fish.Where(t => t.Item1 != "ayu" || S.Season == "夏" || S.Season == "秋").Select(t => (t.Item1, t.Item2)).ToList();

        /// <summary>ボタンや絵を押した・はなした（ブラウザ版 fishPress）。メッセージを返す</summary>
        public static string Press(State S, FishState F, bool down)
        {
            if (!down) { F.reel = false; return null; }
            switch (F.state)
            {
                case "idle":
                    if (S.bait <= 0) return "エサがありません";
                    S.bait--; F.state = "wait"; F.t = 0; F.biteAt = 1.5 + R() * (S.Weather == "くもり" ? 3 : S.Weather == "雨" ? 2.5 : 4.5); S.min += 10;
                    { var FL = FishList(S, F.spot); double tot = FL.Sum(t => t.p), r = R() * tot, acc = 0; F.fish = FL[0].id; foreach (var (f, p) in FL) { acc += p; if (r <= acc) { F.fish = f; break; } } }
                    { var st = Stats[F.fish]; F.w = Math.Round(st.s0 + (st.s1 - st.s0) * Math.Pow(R(), 1.6), MidpointRounding.AwayFromZero);
                      F.prog = 0; F.tension = 0; F.reel = false; F.pull = st.pull * (F.w / st.s1 * .6 + .6); }
                    return null;
                case "bite": F.state = "reel"; Snd.P("crack"); return null;
                case "wait": F.state = "idle"; return "早すぎた！エサを取られた";
                case "reel": F.reel = true; return null;
                case "done": F.state = "idle"; return null;
            }
            return null;
        }

        /// <summary>時間を進める（ブラウザ版 fishTick。描くところ以外）。メッセージを返す</summary>
        public static string Tick(State S, FishState F, double dt)
        {
            F.t += dt; string msg = null;
            if (F.state == "wait" && F.t > F.biteAt) { F.state = "bite"; F.biteT = 0; Snd.P("ding"); }
            if (F.state == "bite") { F.biteT += dt; if (F.biteT > .9 + S.SpecLv("fishing") * .05) { F.state = "idle"; msg = "逃げられた…"; } }
            if (F.state == "reel")
            {
                int lv = S.SpecLv("fishing"); double surge = Math.Max(0, Math.Sin(F.t * 2.3) * Math.Sin(F.t * .9 + 1)) * F.pull;
                if (F.reel) { F.prog += dt * (.14 + lv * .006) * (1 - surge * .6); F.tension += dt * (.35 + surge * 1.1); }
                else { F.tension -= dt * .55; F.prog -= dt * surge * .05; }
                F.tension = Clamp(F.tension, 0, 1.2); F.prog = Clamp(F.prog, 0, 1);
                if (F.tension >= 1) { F.state = "done"; F.result = "break"; msg = "糸が切れた！引っぱりすぎに気をつけよう"; }
                if (F.prog >= 1)
                {
                    F.state = "done"; F.result = "catch"; var I = Db.I(F.fish);
                    int q = (int)Clamp(Math.Round(3 + (F.w / Stats[F.fish].s1) * 1.5 + (1 - F.tension) * .5, MidpointRounding.AwayFromZero), 3, 5);
                    S.InvAdd(F.fish, Db.I(F.fish)?.unit == "g" ? F.w : 1, q, 100); S.seen.Add(F.fish);   // イカなど g の食材は重さの分
                    msg = $"{I.name}（{F.w}g・★{q}）を釣り上げた！"; Snd.P("ding"); var m = S.AddSpec("fishing", 6 + q * 2); if (m != null) msg += "\n" + m;
                }
                R();   // ブラウザ版は表示の更新に Math.random を1回つかう（同じ並びにするため）
            }
            return msg;
        }
    }
}
