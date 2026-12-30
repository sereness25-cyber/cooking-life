// C-1グランプリ（タイトル画面から遊ぶミニゲーム：ブラウザ版 c1gp.js）
// セーブとは別に遊ぶ。ランダムなお題3品を1品ずつ時間内に作り、審査員5人が100点ずつつける。3品の合計で順位を決める。数値は仮
// 食材は持たずに始めて、1品ごとに「食材選び」で種類と品質（★）を予算の中で選ぶ（制限時間の中。基本の調味料だけは最初からある）
// 隠し味・特別な食材をお皿の料理に使うと、審査員ひとりにつき +8点・+12点（お題で必要な食材のときはつかない）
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

        static readonly double[] QMul = { 0, .7, 1, 1.4, 1.9, 2.6 };   // ★ → 値段の倍率
        // 目利きの手がかり（g：良い品、m：ふつう、b：よくない品）。食材のなかまごと（ブラウザ版 C1_CUE と同じ）
        static readonly Dictionary<string, Dictionary<char, string[]>> Cue = new Dictionary<string, Dictionary<char, string[]>>
        {
            { "meat", new Dictionary<char, string[]> { { 'g', new[] { "赤身の色があざやか", "脂が白くつやつやしている", "身にハリと弾力がある", "ドリップがまったく出ていない" } }, { 'm', new[] { "色はふつう", "脂の色は少しクリーム色", "弾力はふつう" } }, { 'b', new[] { "色がくすんで黒っぽい", "パックの底にドリップがたまっている", "表面が少しべたつく" } } } },
            { "fish", new Dictionary<char, string[]> { { 'g', new[] { "身が透きとおってツヤがある", "身にハリがあり、押すと戻る", "においがほとんどしない", "色があざやかで、くすみがない" } }, { 'm', new[] { "ツヤはふつう", "身は少しやわらかい", "においはふつう" } }, { 'b', new[] { "身が白くにごっている", "生ぐさいにおいがする", "ドリップが出ている" } } } },
            { "veg", new Dictionary<char, string[]> { { 'g', new[] { "色がこくてツヤがある", "持つとずっしり重い", "切り口がみずみずしい", "ハリがあってピンとしている" } }, { 'm', new[] { "色はふつう", "重さはふつう", "少しだけ水分が抜けている" } }, { 'b', new[] { "しなびて元気がない", "切り口が茶色くなっている", "色がうすく、ところどころ傷がある" } } } },
            { "kinoko", new Dictionary<char, string[]> { { 'g', new[] { "かさが肉厚で、開きすぎていない", "かさの裏が白くてきれい", "軸が太くてしっかりしている" } }, { 'm', new[] { "かさの厚みはふつう", "かさの裏は少し色づいている", "軸はふつう" } }, { 'b', new[] { "かさが開ききっている", "かさの裏が茶色く変色している", "表面がしめっていてやわらかい" } } } },
            { "other", new Dictionary<char, string[]> { { 'g', new[] { "つくったばかりの新しい品", "香りがとても豊か", "色とツヤがとてもよい" } }, { 'm', new[] { "ふつうの品", "香りはふつう", "色はふつう" } }, { 'b', new[] { "日にちがたった古い品", "香りが弱い", "色がくすんでいる" } } } },
        };
        static string CueGroup(string id)
        {
            string c = Db.I(id)?.cat ?? "";
            bool Has(params string[] a) => a.Any(t => c.Contains(t));
            if (Has("肉", "ホルモン", "ジビエ", "丸ごと") && !c.Contains("加工")) return "meat";
            if (Has("魚", "マグロ", "鮭", "ふぐ", "カニ", "イカ", "ホタテ", "うなぎ", "貝")) return "fish";
            if (c.Contains("キノコ")) return "kinoko";
            if (Has("野菜", "果物", "ハーブ", "海藻")) return "veg";
            return "other";
        }
        /// <summary>★ごとの手がかり：★5＝良い2つ、★4＝良い1つとふつう1つ、★3＝ふつう2つ、★2＝ふつう1つとよくない1つ、★1＝よくない2つ</summary>
        static List<string> Cues(string id, int q)
        {
            var C = Cue[CueGroup(id)]; var kinds = new[] { "", "bb", "mb", "mm", "gm", "gg" }[q]; var used = new List<string>();
            foreach (var k in kinds) { var a = C[k].Where(t => !used.Contains(t)).ToArray(); used.Add(a[rnd.Next(a.Length)]); }
            if (rnd.Next(2) == 0) used.Reverse();
            return used;
        }
        public class Lot { public int q, fresh, price; public List<string> cues; }
        /// <summary>1つの食材の品3つ（A・B・C）：★はかぶらない。値段は★に比例して少しゆれる。ときどき掘り出し物・見かけ倒し</summary>
        static List<Lot> Lots(Recipe r, string id)
        {
            var qs = new List<int> { 1, 2, 3, 4, 5 }.OrderBy(_ => rnd.Next()).Take(3).ToList(); double b = BaseCost(r, id);
            double Jit() => .9 + rnd.NextDouble() * .2;
            var raw = qs.Select(q => (q, fresh: q >= 4 ? 94 + rnd.Next(7) : q == 3 ? 84 + rnd.Next(8) : 66 + rnd.Next(14), price: b * QMul[q] * Jit())).ToList();
            double roll = rnd.NextDouble(); int hi = raw.IndexOf(raw.OrderByDescending(x => x.q).First()), lo = raw.IndexOf(raw.OrderBy(x => x.q).First());
            if (roll < .25) raw[hi] = (raw[hi].q, raw[hi].fresh, b * QMul[Math.Max(1, raw[hi].q - 2)] * Jit());        // 掘り出し物
            else if (roll < .45) raw[lo] = (raw[lo].q, raw[lo].fresh, b * QMul[Math.Min(5, raw[lo].q + 2)] * Jit());   // 見かけ倒し
            return raw.Select(x => new Lot { q = x.q, fresh = x.fresh, price = Math.Max(10, (int)Math.Round(x.price / 10, MidpointRounding.AwayFromZero) * 10), cues = Cues(id, x.q) }).ToList();
        }
        public class Got { public string name; public int q, best; }
        public static List<Got> got = new List<Got>();
        public static string[] Hidden => IngBonus.Hidden; public static string[] Special => IngBonus.Special;
        public const int BonusHidden = IngBonus.Hidden8, BonusSpecial = IngBonus.Special12;
        public static (List<string> hid, List<string> sp, int pts) Bonus(PlateState L, string rid) => IngBonus.Calc(L.pieces, L.pool, rid);
        public static readonly Dictionary<string, string> Tag = new Dictionary<string, string> { { "need", "必要" }, { "opt", "お好み" }, { "hidden", "隠し味" }, { "special", "特別" } };
        public class PickItem { public string id, k; public List<Lot> lots; }
        public static List<PickItem> pick = new List<PickItem>();
        public static int budget, spent;
        public static Dictionary<string, int> picking = new Dictionary<string, int>();   // 食材選びで選んでいるもの（食材 → 品の番号 0〜2）
        public class Res { public string rid, name, why; public int[] s; public int tot; public List<string> hid = new List<string>(), sp = new List<string>(); public List<Got> got = new List<Got>(); }
        public static bool On;
        public static List<string> list = new List<string>();
        public static int i;
        public static List<Res> res = new List<Res>();
        public static float end;          // 終わりの時刻（Time.realtimeSinceStartup）。0 は止まっている
        public static string panel;       // "intro" "pick"（食材選び：時間は進む） "reveal" "final"、null はキッチン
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
            i = 0; res = new List<Res>(); end = 0; prevS = State.S; On = true; panel = "intro"; IngBonus.C1On = () => On;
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
            foreach (var (id, g) in Basic)   // 最初は基本の調味料だけ if (Db.I(id) != null && !S.inv.Any(l => l.id == id)) S.InvAdd(id, g, 3, 100);
            if (!S.discovered.ContainsKey(r.id)) S.discovered[r.id] = 0;   // ガイドに料理名を出す
            S.guide = new GuideRef { type = "builtin", bid = r.id };
            return S;
        }
        public static void Begin()
        {
            var r = Db.RecipeOf[list[i]]; State.S = Fresh(r);
            pick = PickList(r); budget = Budget(r); spent = 0; picking.Clear(); got = new List<Got>();
            end = Time.realtimeSinceStartup + Sec; panel = "pick";
        }
        static bool IsByW(Ing I) => I.unit == "g" || I.unit == "ml";
        /// <summary>選んだときに出す量（g・ml、または個数）。お題で必要な食材は多めに、ほかは少しだけ</summary>
        public static double Qty(Recipe r, string id)
        {
            var I = Db.I(id); bool byW = IsByW(I);
            var n = r.need.FirstOrDefault(x => x.ids.Contains(id));
            if (n != null) { double g = n.g > 0 ? n.g : 50; return byW ? Math.Round(Math.Max(g * 1.6, g + 60), MidpointRounding.AwayFromZero) : Math.Max(2, Math.Ceiling(g / Math.Max(1, I.unitW > 0 ? I.unitW : 50) * 1.4) + 1); }
            var PR = IngBonus.For(r.id);
            if (PR.hid.Contains(id)) return byW ? 15 : 1;
            if (PR.sp.Contains(id)) return byW ? 40 : 1;
            return byW ? Math.Min(120, Math.Max(10, I.buyQty > 0 ? I.buyQty : 100)) : Math.Min(2, Math.Max(1, I.buyQty > 0 ? I.buyQty : 1));
        }
        /// <summary>★2 の値段</summary>
        static double BaseCost(Recipe r, string id) { var I = Db.I(id); return Math.Max(10, I.price * Qty(r, id) / Math.Max(1, I.buyQty > 0 ? I.buyQty : 1)); }
        /// <summary>予算：必要な食材を★2の値段でそろえた額の1.7倍＋いちばん安い特別な食材の品1つ分</summary>
        static int Budget(Recipe r)
        {
            double b = pick.Where(x => x.k == "need").Sum(x => BaseCost(r, x.id));
            var sp = pick.Where(x => x.k == "special").Select(x => x.lots.Min(l => l.price)).ToList();
            return Math.Max(300, (int)Math.Ceiling((b * 1.7 + (sp.Count > 0 ? sp.Min() : 0)) / 100) * 100);
        }
        /// <summary>食材選びに並べるもの：お題で使う・入れてもよい・隠し味・特別な食材と、使わない食材をまぜる</summary>
        static List<PickItem> PickList(Recipe r)
        {
            var basic = new HashSet<string>(Basic.Select(b => b.id)); var need = new List<string>(); var opt = new List<string>();
            foreach (var n in r.need) { var id = n.ids.FirstOrDefault(x => Db.I(x) != null && !Db.I(x).free); if (id != null && !basic.Contains(id) && !need.Contains(id)) need.Add(id); }
            foreach (var id in r.opt) { var I = Db.I(id); if (I != null && !I.free && !basic.Contains(id) && !need.Contains(id) && !opt.Contains(id)) opt.Add(id); }
            var used = new HashSet<string>(need.Concat(opt)); var cats = new HashSet<string>(used.Select(id => Db.I(id).cat));
            List<string> Take(IEnumerable<string> src, int n) { var a = src.ToList(); var o = new List<string>(); while (o.Count < n && a.Count > 0) { int k = rnd.Next(a.Count); o.Add(a[k]); a.RemoveAt(k); } return o; }
            var PR = IngBonus.For(r.id);
            var hid = Take(PR.hid.Where(id => !used.Contains(id) && !basic.Contains(id)), 2);
            var sp = Take(PR.sp.Where(id => !used.Contains(id) && !hid.Contains(id)), 2);
            var pool = Db.IngList.Where(I => !I.free && I.price > 0 && I.price <= 1500 && I.part == null && !basic.Contains(I.id) && !used.Contains(I.id) && !Hidden.Contains(I.id) && !Special.Contains(I.id) && !PR.hid.Contains(I.id) && !PR.sp.Contains(I.id)).Select(I => I.id).ToList();
            var fake = Take(pool.Where(id => cats.Contains(Db.I(id).cat)), 5); fake.AddRange(Take(pool.Where(id => !cats.Contains(Db.I(id).cat) && !fake.Contains(id)), Math.Max(0, 8 - fake.Count)));
            var all = need.Select(id => new PickItem { id = id, k = "need" }).Concat(opt.Select(id => new PickItem { id = id, k = "opt" })).Concat(hid.Select(id => new PickItem { id = id, k = "hidden" }))
                .Concat(sp.Select(id => new PickItem { id = id, k = "special" })).Concat(fake.Select(id => new PickItem { id = id, k = "" })).ToList();
            for (int k = all.Count - 1; k > 0; k--) { int j = rnd.Next(k + 1); (all[k], all[j]) = (all[j], all[k]); }
            foreach (var x in all) x.lots = Lots(r, x.id);
            return all;
        }
        public static int PickingSum() => picking.Sum(kv => pick.First(x => x.id == kv.Key).lots[kv.Value].price);
        /// <summary>食材選びで★を押した。予算を超えるなら false</summary>
        public static bool Toggle(string id, int g)
        {
            bool had = picking.TryGetValue(id, out var old);
            if (had && old == g) { picking.Remove(id); return true; }
            picking[id] = g;
            if (budget - spent - PickingSum() >= 0) return true;
            if (had) picking[id] = old; else picking.Remove(id);
            return false;
        }
        /// <summary>食材選びを終えて、選んだ食材を用意する。用意した名前を返す</summary>
        public static List<string> PickDone()
        {
            var r = Db.RecipeOf[list[i]]; var S = State.S; var names = new List<string>();
            foreach (var kv in picking)
            {
                var I = Db.I(kv.Key); if (I == null || I.free) continue; var x = pick.First(y => y.id == kv.Key); var l = x.lots[kv.Value];
                spent += l.price; S.InvAdd(kv.Key, Qty(r, kv.Key), l.q, l.fresh); names.Add(I.name); got.Add(new Got { name = I.name, q = l.q, best = x.lots.Max(z => z.q) });
            }
            picking.Clear(); panel = null; return names;
        }
        /// <summary>毎フレーム：洗う・皮むきはいらない。時間切れなら true</summary>
        public static bool Tick()
        {
            if (!On || (panel != null && panel != "pick")) return false;
            var S = State.S;
            foreach (var p in S.board.Concat(S.bowl.pieces).Concat(S.pan.pieces).Concat(S.pot.pieces).Concat(S.plate.pieces)) { p.washed = true; if (p.peel != null) p.peel = 1; }
            return end > 0 && Left <= 0;
        }
        public static void Submit()
        {
            var S = State.S; var L = S.plate; string rid = list[i];
            DishEval ev = null; try { ev = Eval.Evaluate(L.pieces, L.pool, L); } catch (Exception) { ev = null; }
            var R = new Res { rid = rid, name = ev?.name ?? "", got = new List<Got>(got) }; int bonus = 0;
            if (ev != null) { var bo = Bonus(L, rid); R.hid = bo.hid; R.sp = bo.sp; bonus = bo.pts; }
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
                    double v = num / den * 100 * mul + bonus * Math.Max(mul, .6) + (rnd.NextDouble() - .5) * 6;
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
