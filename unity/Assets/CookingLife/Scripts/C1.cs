// C-1グランプリ（タイトル画面から遊ぶミニゲーム：ブラウザ版 c1gp.js）
// セーブとは別に遊ぶ。ランダムなお題3品を1品ずつ時間内に作り、審査員5人が100点ずつつける。3品の合計で順位を決める。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public static class C1
    {
        public const int Sec = 300;   // 1品の制限時間（秒）
        public static readonly (string name, string note, Dictionary<string, double> bias)[] Judges =
        {
            ("審査員長 大森", "基本に忠実", new Dictionary<string, double> { { "taste", 1.3 }, { "tech", 1.2 } }),
            ("パティシエ 七瀬", "見た目を大切にします", new Dictionary<string, double> { { "look", 1.5 }, { "creat", 1.3 } }),
            ("料理研究家 斎藤", "食感と香りにうるさい", new Dictionary<string, double> { { "texture", 1.3 }, { "aroma", 1.3 } }),
            ("板前 黒田", "包丁と火の入れ方を見ます", new Dictionary<string, double> { { "tech", 1.4 }, { "texture", 1.2 } }),
            ("食べ歩きの達人 春川", "おいしさがいちばん", new Dictionary<string, double> { { "taste", 1.5 }, { "aroma", 1.1 } }),
        };
        public static readonly string[] Rivals = { "チーム紅蓮", "洋食屋ひだまり", "中華の龍", "割烹しずく", "ビストロ・ミモザ", "屋台の星", "町の定食屋", "パスタ工房", "若手料理人 タクミ" };
        static readonly string[] Genre = { "洋食", "和食", "中華", "イタリアン", "エスニック", "韓国料理", "ハワイアン", "フランス料理", "軽食" };
        static readonly (string id, double g)[] Basic = { ("salt", 500), ("pepper", 50), ("sugar", 500), ("soy", 300), ("oil", 500), ("butter", 100), ("mirin", 200), ("sake", 200) };

        public class Res { public string rid, name, why; public int[] s; public int tot; }
        public static bool On;
        public static List<string> list = new List<string>();
        public static int i;
        public static List<Res> res = new List<Res>();
        public static float end;          // 終わりの時刻（Time.realtimeSinceStartup）。0 は止まっている
        public static string panel;       // "intro" "reveal" "final"、null はキッチン
        public static float revealT;      // 審査の点を1人ずつ出しはじめた時刻
        public static State prevS;
        public static List<(string n, int t, bool me)> rank;
        public static int bestT; public static bool isBest;
        static readonly System.Random rnd = new System.Random();

        public static int Best => PlayerPrefs.GetInt("cookinglife.c1best", -1);
        public static float Left => end > 0 ? Mathf.Max(0, end - Time.realtimeSinceStartup) : 0;

        static List<Recipe> Pool() => Db.Recipes.Where(r => Genre.Contains(r.genre) && !r.partLevel && r.need.Count > 0 && r.need.Count <= 5 && r.need.All(n => n.ids.Any(x => Db.I(x) != null))).ToList();

        public static void Start()
        {
            var pool = Pool(); list = new List<string>();
            while (list.Count < 3 && pool.Count > 0) { int k = rnd.Next(pool.Count); list.Add(pool[k].id); pool.RemoveAt(k); }
            i = 0; res = new List<Res>(); end = 0; prevS = State.S; On = true; panel = "intro";
            State.S = Fresh(null);
        }
        /// <summary>まっさらな台所と、お題の食材（セーブしない）</summary>
        static State Fresh(Recipe r)
        {
            var e = Db.EnvOf("rental");
            var S = new State { env = e.id, money = 0, c1 = true };
            foreach (var t in e.tools) S.tools.Add(t);
            S.knife = e.knife ?? "gyuto"; S.sharp = e.sharp; if (e.knives.Count > 0) S.knives = new List<string>(e.knives);
            S.panTool = e.pan ?? "copper"; if (e.pans.Count > 0) S.pans = new List<string>(e.pans);
            if (r == null) return S;
            void Add(string id, double g)
            {
                var I = Db.I(id); if (I == null || I.free || S.inv.Any(l => l.id == id)) return;
                if (I.ByWeight) S.InvAdd(id, Math.Round(Math.Max(g * 1.6, g + 60)), 3, 100);
                else S.InvAdd(id, Math.Max(2, Math.Ceiling(g / Math.Max(1, I.unitW > 0 ? I.unitW : 50) * 1.4) + 1), 3, 100);
            }
            foreach (var n in r.need) { var id = n.ids.FirstOrDefault(x => Db.I(x) != null && !Db.I(x).free) ?? n.ids.FirstOrDefault(x => Db.I(x) != null); if (id != null) Add(id, n.g > 0 ? n.g : 50); }
            foreach (var id in r.opt) { var I = Db.I(id); if (I != null) Add(id, I.ByWeight ? 120 : 60); }
            foreach (var (id, g) in Basic) if (Db.I(id) != null && !S.inv.Any(l => l.id == id)) S.InvAdd(id, g, 3, 100);
            if (!S.discovered.ContainsKey(r.id)) S.discovered[r.id] = 0;   // ガイドに料理名を出す
            S.guide = new GuideRef { type = "builtin", bid = r.id };
            return S;
        }
        public static void Begin()
        {
            var r = Db.RecipeOf[list[i]]; State.S = Fresh(r);
            end = Time.realtimeSinceStartup + Sec; panel = null;
        }
        /// <summary>毎フレーム：洗う・皮むきはいらない。時間切れなら true</summary>
        public static bool Tick()
        {
            if (!On || panel != null) return false;
            var S = State.S;
            foreach (var p in S.board.Concat(S.bowl.pieces).Concat(S.pan.pieces).Concat(S.pot.pieces).Concat(S.plate.pieces)) { p.washed = true; if (p.peel != null) p.peel = 1; }
            return end > 0 && Left <= 0;
        }
        public static void Submit()
        {
            var S = State.S; var L = S.plate; string rid = list[i];
            DishEval ev = null; try { ev = Eval.Evaluate(L.pieces, L.pool, L); } catch (Exception) { ev = null; }
            var R = new Res { rid = rid, name = ev?.name ?? "" };
            if (ev == null) { R.s = new int[Judges.Length]; R.why = "お皿に料理がのっていませんでした"; }
            else
            {
                double mul = 1; string why = "";
                if (ev.cls == "調理失敗") { mul = .45; why = "うまく料理になっていませんでした"; }
                else if (ev.match != rid) { mul = .6; why = "お題とちがう料理" + (ev.match != null && Db.RecipeOf.TryGetValue(ev.match, out var mr) ? $"（{mr.name}）" : "") + "になっていました"; }
                if (ev.unsafeL.Count > 0) { mul *= .5; why = (why != "" ? why + "。" : "") + "安全に食べられない状態でした"; }
                var sub = new Dictionary<string, double> { { "taste", ev.taste }, { "texture", ev.texture }, { "aroma", ev.aroma }, { "look", ev.look }, { "tech", ev.tech }, { "creat", ev.creat } };
                var max = new Dictionary<string, double> { { "taste", 30 }, { "texture", 20 }, { "aroma", 15 }, { "look", 15 }, { "tech", 15 }, { "creat", 5 } };
                R.s = Judges.Select(j =>
                {
                    double num = 0, den = 0; foreach (var k in max.Keys) { double w = j.bias.TryGetValue(k, out var b) ? b : 1; num += sub[k] * w; den += max[k] * w; }
                    double v = num / den * 100 * mul + (rnd.NextDouble() - .5) * 6;
                    return (int)Math.Round(Math.Max(0, Math.Min(100, v)), MidpointRounding.AwayFromZero);
                }).ToArray();
                R.why = why;
            }
            R.tot = R.s.Sum();
            if (res.Count > i) res[i] = R; else res.Add(R);
            end = 0; panel = "reveal"; revealT = Time.realtimeSinceStartup;
        }
        public static void Next()
        {
            i++;
            if (i < list.Count) { Begin(); return; }
            int tot = res.Sum(r => r.tot);
            rank = Rivals.Select(n => (n, (int)Math.Round(Math.Max(450, Math.Min(1420, 960 + (rnd.NextDouble() - .5) * 380))), false)).ToList();
            rank.Add(("あなた", tot, true));
            rank = rank.OrderByDescending(x => x.t).ThenBy(x => x.me ? 0 : 1).ToList();
            bestT = Best; isBest = bestT < 0 || tot > bestT;
            if (isBest) { PlayerPrefs.SetInt("cookinglife.c1best", tot); PlayerPrefs.Save(); }
            panel = "final";
        }
        public static void Quit()
        {
            State.S = prevS; prevS = null; On = false; panel = null; end = 0;
        }
    }
}
