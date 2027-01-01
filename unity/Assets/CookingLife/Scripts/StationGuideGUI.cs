// 機材の使い方をわかりやすく（ブラウザ版 stationguide.js。ボウルは BowlGuideGUI.cs）
// 「○○でできること」の一覧・今の様子とヒント・できたら次の手順。量・温度・ヒントの目安は仮
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        class StDef { public string name, inn, how, next, note; public (string id, double n)[] items; }
        static readonly Dictionary<string, (string title, StDef[] defs)> StGuide = new Dictionary<string, (string, StDef[])>
        {
            ["board"] = ("まな板でできること", new[] {
                new StDef { name = "切る", inn = "食材", how = "食材をタップして選ぶと、下にその食材の切り方が出ます。押すとその切り方に切れます（野菜は千切り・みじん切りなど、肉や魚は角切り・薄切りなど）", next = "切ったら選んで「移す」の「フライパン」「移す」の「鍋」などで次の機材へ", note = null, items = new[] { ("carrot", 1.0) } },
                new StDef { name = "薄切り・輪切り・細切り", inn = "食材", how = "食材をタップして、下の「薄切り」（玉ねぎなどは「輪切り」、魚は「切り付け」）か「細切り」を押します", next = "炒め物やサラダに使えるよ", note = null, items = new[] { ("carrot", 1.0) } },
                new StDef { name = "みじん切り", inn = "玉ねぎなど", how = "縦・横に何回も細かく切る", next = "ハンバーグだねや炒め物に使えるよ（腕が上がると「自動:みじん」）", note = null, items = new[] { ("onion", 1.0) } },
                new StDef { name = "皮をむく", inn = "じゃがいも・にんじんなど", how = "上の「皮をむく」にして、食材の上をこすります", next = "むけたら切って、鍋でゆでたり煮たりしよう", note = null, items = new[] { ("potato", 1.0) } },
                new StDef { name = "野菜を洗う", inn = "野菜", how = "食材を選んで「洗う」", next = "洗うと、料理がきれいで安全になるよ", note = null, items = null },
                new StDef { name = "魚をおろす", inn = "丸ごとの魚", how = "冷蔵庫から出すと、解体の画面でおろせる", next = "切り身にしたら、焼いたり寿司にしたりできるよ", note = null, items = null } }),
            ["pan"] = ("フライパンでできること", new[] {
                new StDef { name = "目玉焼き", inn = "油・卵", how = "火をつけて、卵を焼く（白身が固まるまで）", next = "焼けたら「皿に盛る」→「完成！」", note = null, items = new[] { ("oil", 5.0), ("egg", 1.0) } },
                new StDef { name = "スクランブルエッグ", inn = "油・卵液（ボウルで作る）", how = "中をぐるぐるなぞって炒める", next = "ふんわり固まったら「皿に盛る」", note = null, items = null },
                new StDef { name = "ハンバーグ", inn = "成形したハンバーグだね", how = "焼いて、上になぞるで裏返す。フタをすると中まで火が通る", next = "両面が焼けて中まで火が通ったら「皿に盛る」", note = null, items = null },
                new StDef { name = "野菜炒め", inn = "切った野菜・油", how = "強めの火で、中をぐるぐるなぞって炒める／ふちを持って手前に引いてあおる", next = "火が通ったら、調味料で味をつけて「皿に盛る」", note = null, items = null },
                new StDef { name = "肉・魚を焼く", inn = "肉や魚の切り身・油", how = "両面を焼く（上になぞるで裏返す）", next = "中まで火が通ったら「皿に盛る」", note = null, items = null } }),
            ["pot"] = ("鍋でできること", new[] {
                new StDef { name = "ゆで卵", inn = "水・卵", how = "火をつけて、沸いたら卵を入れて待つ", next = "ゆでたら「取り出す」→ まな板で切ったり、皿に盛ったり", note = "材料を出すと、卵は水から入ります", items = new[] { ("water", 800.0), ("egg", 2.0) } },
                new StDef { name = "パスタをゆでる", inn = "水・塩・スパゲッティ", how = "沸いてからパスタを入れて、ときどき混ぜる", next = "ゆでたら「湯を切る」→ フライパンでソースとからめよう", note = "材料を出すと、水と塩が入ります。沸いたら「食材」からスパゲッティを入れてね", items = new[] { ("water", 1000.0), ("salt", 10.0) } },
                new StDef { name = "煮物・スープ", inn = "水・切った具・調味料", how = "火を弱めにして、ときどき「かき混ぜる」", next = "具がやわらかくなったら「量って盛る」", note = null, items = null },
                new StDef { name = "揚げ物", inn = "たっぷりの油・衣をつけた具", how = "油を170℃くらいにしてから具を入れる", next = "きつね色になったら「取り出す」", note = null, items = null },
                new StDef { name = "ご飯を炊く", inn = "研いだ米（ボウルで研ぐ）・水", how = "フタをして火にかける", next = "炊けたら「量って盛る」で茶碗へ。酢を混ぜると酢飯になるよ", note = null, items = null },
                new StDef { name = "蒸す", inn = "水・点心やプリン液", how = "「せいろ」→ 沸かして蒸す", next = "蒸せたら「取り出す」", note = null, items = null } }),
            ["oven"] = ("オーブンでできること", new[] {
                new StDef { name = "パン", inn = "発酵したパン生地", how = "「オーブンをつける」→ 200℃くらいで焼く", next = "こんがり焼けたら「皿に移す」", note = null, items = null },
                new StDef { name = "スポンジケーキ", inn = "ケーキ生地（ボウルで作る）", how = "ボウルで「型に入れる」→ 170℃くらいで焼く", next = "焼けたら、ホイップクリームでショートケーキにもできるよ", note = null, items = null },
                new StDef { name = "クッキー", inn = "成形したクッキー生地", how = "170〜180℃くらいで焼く", next = "焼き色がついたら「皿に移す」", note = null, items = null },
                new StDef { name = "プリン", inn = "プリン液（ボウルで作る）", how = "ボウルで「型に入れる」→ 低め（150℃くらい）でじっくり", next = "固まったら「皿に移す」", note = null, items = null } }),
            ["sushi"] = ("寿司台でできること", new[] {
                new StDef { name = "にぎり寿司", inn = "酢飯（ボウルで作る）・切った刺身", how = "「シャリを取る」→ 押し続けて握る →「ネタをのせる」", next = "できたら「移す」の「皿」で盛り付けへ", note = null, items = null },
                new StDef { name = "巻き寿司", inn = "海苔・酢飯・具", how = "「巻きすで巻く」→ 上になぞる →「切り分ける」", next = "切ったら盛り付けへ", note = null, items = null },
                new StDef { name = "軍艦・いなり・手巻き", inn = "酢飯・海苔や油揚げ・具", how = "「軍艦にする」「いなりにする」「手巻きにする」", next = "できたら盛り付けへ", note = null, items = null } }),
            ["plate"] = ("盛り付けでできること", new[] {
                new StDef { name = "盛り付ける", inn = "焼いたり煮たりした料理", how = "それぞれの機材で「皿に盛る」を押して移し、指でなぞって並べます", next = "並べたら「完成！」で仕上げる", note = null, items = null },
                new StDef { name = "皿をえらぶ", inn = "—", how = "「平皿」「深皿」「茶碗」「どんぶり」を押して切りかえ", next = "スープは深皿、ご飯は茶碗、丼ものはどんぶりが合うよ", note = null, items = null },
                new StDef { name = "ソースをかける", inn = "煮汁・ケチャップなど", how = "「ソース」にして、指でなぞってかけます", next = "見た目も点数に入るよ", note = null, items = null },
                new StDef { name = "完成！→提供する", inn = "盛り付けた料理", how = "「完成！」で料理に仕上げてから、「提供する」を押す", next = "点数が出るよ。条件がそろっていないと失敗した料理になるので気をつけよう", note = null, items = null } }),
        };
        static readonly string[] StNoodle = { "pasta", "udon", "soba", "ramen", "somen", "chukamen" };
        static bool StCooked(Piece p) => StNoodle.Contains(p.ing) ? p.soft >= .8 : p.maxCore >= 72;
        static double EggFry(Piece p) => Cl((p.mxB - 60) / 14, 0, 1) * Cl((p.maxCore - 25) / 37, 0, 1);
        static readonly Dictionary<string, string> StgName = new Dictionary<string, string> { ["board"] = "まな板", ["pan"] = "フライパン", ["pot"] = "鍋", ["oven"] = "オーブン", ["sushi"] = "寿司台", ["plate"] = "皿" };

        void StPut(string st, StDef d)
        {
            var S = State.S; var miss = d.items.Where(x => !BowlHave(x)).ToList();
            if (miss.Count > 0) { Toast("足りない材料：" + string.Join("・", miss.Select(m => IngNm(m.id)))); return; }
            CloseSheet(); station = st; sel.Clear();
            foreach (var (id, n) in d.items)
            {
                var I = Db.I(id);
                if (I.IsSeason) { Cook.AddSeasoning(id, n, st, null); continue; }
                var before = new HashSet<int>(S.board.Select(p => p.id));
                Kitchen.TakeToBoard(id, n);
                if (st == "board") continue;
                foreach (var p in S.board.Where(p => !before.Contains(p.id)).ToList())
                {
                    S.board.Remove(p); p.rot = 0;
                    if (st == "pan") { if (p.ing == "egg" && p.form == "egg") Cook.CrackEgg(p, .3); Cook.AddToPan(p); }
                    else if (st == "pot") Cook.AddToPot(p);
                    else if (st == "oven") Cook.AddToOven(p);
                    else if (st == "plate") Cook.AddToPlate(p);
                    else if (st == "sushi") SushiCook.AddToSushi(p);
                }
            }
            State.Save();
            Toast($"{d.name}の材料を{StgName[st]}に入れた。{(d.note ?? d.how).Replace("材料を出すと、", "")}");
        }
        int stOpen = -1;
        void StGuideSheet(string st)
        {
            if (!StGuide.TryGetValue(st, out var G)) return; stOpen = -1;
            Sheet(G.title, r =>
            {
                float y = r.y, w = r.width, x = r.x;
                Ui.Text(new Rect(x, y, w, 18), "名前を押すと、次にすることが出ます", 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
                for (int i = 0; i < G.defs.Length; i++)
                {
                    var d = G.defs[i]; var it = d.items ?? new (string, double)[0];
                    bool ok = it.Length > 0 && it.All(BowlHave); var miss = it.Where(q => !BowlHave(q)).Select(q => IngNm(q.id)).ToList();
                    float tw = it.Length > 0 ? w - 24 - 122 : w - 20;
                    string head = d.name + (it.Length == 0 ? "" : ok ? "　<size=11><color=#7fd18a>材料あり</color></size>" : $"　<size=11><color=#ff7a6b>足りない：{string.Join("・", miss)}</color></size>");
                    string sub = $"{d.inn} → <b>{d.how}</b>";
                    float sh = Ui.TextH(sub, tw, 11);
                    string nx = "次に：" + d.next + (d.note != null ? "\n" + d.note : "");
                    float nh = stOpen == i ? Ui.TextH(nx, w - 20, 11) + 4 : 0;
                    float h = Mathf.Max(48, 22 + sh + 8) + nh;
                    var rr = new Rect(x, y, w, h);
                    Ui.Box(rr, new Color(.12f, .08f, .05f, .95f), ok ? Ui.Gold : Ui.Hex("#5a4630"), 1f);
                    Ui.Text(new Rect(rr.x + 10, rr.y + 4, tw, 20), head, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(rr.x + 10, rr.y + 24, tw, sh), sub, 11, Ui.Hex("#d8c4a6"), TextAnchor.UpperLeft, true);
                    if (nh > 0) Ui.Text(new Rect(rr.x + 10, rr.y + h - nh - 2, w - 20, nh), nx, 11, Ui.Hex("#f0dcc0"), TextAnchor.UpperLeft, true);
                    if (it.Length > 0)
                    {
                        var br = new Rect(rr.xMax - 118, rr.y + 6, 110, 36);
                        if (ok) { if (Ui.Button(br, "材料を出す", 13, true)) StPut(st, d); }
                        else { Ui.Box(br, new Color(0, 0, 0, .2f), Ui.Hex("#5a4630"), 1f); Ui.Text(br, "材料を出す", 12, Ui.Muted, TextAnchor.MiddleCenter, false); }
                    }
                    if (GUI.Button(new Rect(rr.x, rr.y, tw + 10, h), GUIContent.none, GUIStyle.none)) stOpen = stOpen == i ? -1 : i;
                    y += h + 5;
                }
                return y - r.y;
            });
        }
        /// <summary>今の様子：一行目・ヒント・できたときの知らせ（なければ null）</summary>
        // ご飯のたき方の案内（takikomi.js の riceGuide）
        static string TkBar(double v) { int n = Math.Min(5, (int)Math.Floor(Math.Max(0, Math.Min(1, v)) * 5 + 1e-9)); return new string('■', n) + new string('□', 5 - n); }
        (string line, string hint)? RiceGuide(string st)
        {
            var S = State.S; List<Piece> ps = st == "board" ? S.board : st == "bowl" ? S.bowl.pieces : st == "pot" ? S.pot.pieces : null; if (ps == null) return null;
            var ks = ps.Where(p => p.ing == "kome").ToList(); if (ks.Count == 0) return null;
            double dry = ks.Sum(p => p.dry > 0 ? p.dry : p.w), rin = ks.Min(p => p.rinsed);
            if (st == "board") return ("ご飯：①米をボウルに移そう", "米をタップして「移す」→「ボウル」。ボウルで研ぐと、おいしく炊けるよ");
            if (st == "bowl")
            {
                bool gu = ps.Any(p => p.ing != "kome" && p.form != "liquid");
                if (rin >= 2.5) return ("ご飯：④炊こう（よく研げました）", gu ? "具も一緒に「炊飯器へ」で、炊き込みご飯になるよ" : "「炊飯器へ」を押すとかんたん。鍋で炊くなら、米をタップして「移す」→「鍋」（具や醤油を入れると炊き込みご飯）");
                var B = S.bowl; bool wat = B.pool.water > 1 && B.pool.comp.Keys.All(k => k == "water");
                if (!wat) return ("ご飯：②研ぐための水を入れよう", "下の「調味料」タブから水を入れよう");
                return ($"ご飯：③米を研ごう {TkBar(rin / 3)}", "ボウルの中を、指でぐるぐる円を描くようになぞろう");
            }
            var Q = S.pot; double need = Math.Round(dry * 1.35, MidpointRounding.AwayFromZero), have = Q.pool.water + ks.Sum(p => p.absorb);
            bool cooking = ks.Any(p => p.absorb > 1);
            if (!cooking && have < dry * 1.2) return ($"ご飯：⑤水を入れよう（今 {Math.Round(have, MidpointRounding.AwayFromZero)}ml／目安 {need}ml）", $"米 {Math.Round(dry, MidpointRounding.AwayFromZero)}g には、水 {need}ml くらい。「調味料」タブから入れよう。具や醤油を入れると炊き込みご飯になるよ");
            if (!Q.lid || Q.heat == 0) return ("ご飯：⑥フタをして火をつけよう", (Q.lid ? "" : "「フタをする」を押して、") + "下の「火力」を中火（5〜6）にしよう。フタをしないと、芯が残りやすいよ");
            double pr = ks.Min(p => Math.Min(1, p.cookR));
            return ($"ご飯：炊いています {TkBar(pr)}", "フタをしたまま待とう。水がなくなると炊きあがるよ");
        }
        (string line, string hint, string msg) StStatus(string st)
        {
            var rg = RiceGuide(st); if (rg != null) return (rg.Value.line, rg.Value.hint, null);
            if (st == "pot")
            {
                var rd = State.S.pot.pieces.FirstOrDefault(p => p.ing == "rice" && p.murashiDone && p.absorb > 0); if (rd != null) return ($"{Kitchen.PieceName(rd)}：蒸らせました（つやつや）", "「量って盛る」で茶碗に盛るか、「完成！」を押そう", null);
                var rc = State.S.pot.pieces.FirstOrDefault(p => p.ing == "rice" && p.cooked && !p.murashiDone && p.absorb > 0); if (rc != null) return ($"{Kitchen.PieceName(rc)}が炊けた！", "火を止めて、フタをしたまま5分おく（蒸らす）と、つやつやになるよ。「量って盛る」で茶碗へ", $"{Kitchen.PieceName(rc)}が炊けた！ 火を止めて蒸らそう");
            }
            return StStatus0(st);
        }
        (string line, string hint, string msg) StStatus0(string st)
        {
            var S = State.S; var h = new List<string>();
            List<Piece> ps = st == "board" ? S.board : st == "pan" ? S.pan.pieces : st == "pot" ? S.pot.pieces : st == "oven" ? S.oven.pieces : st == "sushi" ? S.sushi.pieces : st == "plate" ? S.plate.pieces : null;
            if (ps == null) return (null, null, null);
            string names = string.Join("・", ps.Take(2).Select(Kitchen.PieceName)) + (ps.Count > 2 ? $" ほか{ps.Count - 2}品" : "");
            string J2() => string.Join("／", h.Take(2));
            if (st == "board")
            {
                if (ps.Count == 0) return ("まな板は空です", "「冷蔵庫」から出すか、「まな板でできること」を見よう", null);
                if (ps.Any(p => !p.washed && new[] { "野菜", "香味野菜", "ハーブ" }.Contains(Db.I(p.ing)?.cat))) h.Add("野菜は、選んで「洗う」ときれいになるよ");
                if (ps.Any(p => p.form == "solid" && !p.cut && !p.pile)) h.Add("食材をタップして、下の「切り方」を押すと切れるよ"); else h.Add("切れたら、選んで「移す」の「フライパン」「移す」の「鍋」などへ");
                return ("今：" + names, J2(), null);
            }
            if (st == "pan")
            {
                var P = S.pan;
                if (ps.Count == 0 && P.pool.w < .5)
                {   // 空：①油 → ②火 → ③食材 の順に案内
                    if (P.Oil < .5 && P.heat == 0) return ("フライパン：①油を入れる", "「調味料」から油を入れよう。次に火をつけて温めるよ", null);
                    if (P.heat == 0) return ("フライパン：②火をつける", "「火力」を上げて、フライパンを温めよう", null);
                    if (P.T < 150) return ($"フライパン：②温めています（{Math.Round(P.T)}℃）", "温まるまで少し待とう（150℃くらい）", null);
                    return ($"フライパン：③食材を入れよう（{Math.Round(P.T)}℃）", "温まったよ。まな板などから食材を入れよう", null);
                }
                var egg = ps.FirstOrDefault(p => p.ing == "egg" && p.form == "liquid" && p.look != "mix");
                Func<Piece, double> prog = p => p.form == "liquid" && p.ing == "egg" ? EggFry(p) : StNoodle.Contains(p.ing) ? Math.Max(0, Math.Min(1, p.soft / .8)) : Math.Max(0, Math.Min(1, (p.maxCore - 20) / 52));
                var sl = ps.Where(p => p.form != "season").ToList(); double pr = sl.Count > 0 ? sl.Min(prog) : 0;
                bool burn = ps.Any(p => p.brB > 1 || p.brT > 1);
                string word = burn ? "焦げそう" : pr >= 1 ? "焼けた" : pr >= .7 ? "もう少し" : pr >= .25 ? "焼けてきた" : "生";
                int n5 = Math.Min(5, (int)Math.Floor(pr * 5 + 1e-9));
                string line = $"{(sl.Count > 1 ? Kitchen.PieceName(sl[0]) + " など" : names)}：焼き具合 {new string('■', n5)}{new string('□', 5 - n5)} {word}";
                if (P.heat == 0) h.Add("火がついていないよ。「火力」を上げよう"); else if (P.T < 100) h.Add("フライパンが温まるまで、少し待とう");
                if (burn) h.Add("焦げそう！ 火を弱めるか「皿に盛る」");
                else if (ps.Any(p => p.form == "solid" && p.brB > .45 && p.brT < .15)) { line += "（裏返しどき）"; h.Add("下が焼けてきたよ。上になぞると裏返せる"); }
                else if (egg != null && EggFry(egg) < 1) h.Add("白身が固まるまで待とう");
                if (h.Count == 0) h.Add("上になぞると裏返す・中をぐるぐるなぞると炒める・ふちを持って手前にシュッと引くとあおる");
                bool done = ps.Count > 0 && ps.All(p => p.form == "liquid" && p.ing == "egg" ? EggFry(p) >= 1 : StCooked(p));
                return (line, J2(), done ? "焼けた！「皿に盛る」を押そう" : null);
            }
            if (st == "pot")
            {
                var Q = S.pot; string m = Q.pool.water > 15 ? $"お湯 {Math.Round(Q.pool.water)}ml" : Q.oil > 120 ? $"揚げ油 {Math.Round(Q.oil)}g" : "";
                if (ps.Count == 0 && m == "" && Q.pool.w < 2) return ("鍋：①水を入れる", "「調味料」から水を入れよう（「できること」から材料を出してもいいよ）", null);
                if (ps.Count == 0 && Q.pool.water > 15 && Q.heat == 0) return ($"鍋：②火をつける（お湯 {Math.Round(Q.pool.water)}ml）", "「火力」を上げよう。じゃがいも・にんじんは、水から入れてもいいよ", null);
                Func<Piece, double> prog = p => StNoodle.Contains(p.ing) ? Math.Max(0, Math.Min(1, p.soft / .8)) : Math.Max(0, Math.Min(1, (p.maxCore - 20) / 52));
                var sl = ps.Where(p => p.form != "season").ToList(); double pr = sl.Count > 0 ? sl.Min(prog) : 0;
                bool over = ps.Any(p => StNoodle.Contains(p.ing) && p.soft > 1.4);
                string word = over ? "ゆですぎ" : pr >= 1 ? "火が通った" : pr >= .7 ? "もう少し" : pr >= .25 ? "煮えてきた" : "生";
                int n5 = Math.Min(5, (int)Math.Floor(pr * 5 + 1e-9));
                string line = sl.Count > 0 ? $"{(sl.Count > 1 ? Kitchen.PieceName(sl[0]) + " など" : names)}：{(ps.Any(p => StNoodle.Contains(p.ing)) ? "ゆで具合" : "煮え具合")} {new string('■', n5)}{new string('□', 5 - n5)} {word}" : "鍋：" + (m != "" ? m : "煮汁");
                if (Q.heat == 0) h.Add("火がついていないよ。「火力」を上げよう");
                string msg = null;
                if (Q.pool.water > 15)
                {
                    if (Q.pool.water < 200 && Q.heat > 0) { h.Add("お湯が減ってきたよ。「調味料」から水を足そう"); msg = "お湯が減ってきた！ 水を足そう"; }
                    if (Q.T < 97) h.Add("沸くまで待とう（100℃）。フタをすると早いよ");
                    else if (ps.Count == 0) { h.Add("沸いた！ パスタや葉物はここで入れよう"); msg = "お湯が沸いた！ パスタや葉物はここで入れよう"; }
                    if (over) h.Add("ゆですぎかも！ 早めに「湯を切る」");
                }
                else if (Q.oil > 120) { if (Q.T < 160) h.Add("170℃くらいになるまで待とう"); else if (ps.Count == 0) { h.Add("ちょうどいい温度。具を入れよう"); msg = "油が温まった！ 具を入れよう"; } }
                if (Q.scorch > 5) h.Add("焦げ付いてきた！ 火を弱めて「かき混ぜる」");
                if (ps.Count > 0 && ps.All(StCooked)) msg = Q.pool.water > 15 && ps.Any(p => p.ing == "pasta") ? "ゆであがった！「湯を切る」を押そう" : "火が通った！「取り出す」か「量って盛る」を押そう";
                if (h.Count == 0) h.Add("ぐるぐるなぞるとかき混ぜる");
                return (line, J2(), msg);
            }
            if (st == "oven")
            {
                var O = S.oven;
                if (ps.Count == 0)
                {   // 空：①温度を決めてつける → ②予熱 → ③入れる
                    if (!O.on) return ($"オーブン：①温度を決めてつける（設定 {O.set}℃）", "「設定温度」を動かして、「オーブンをつける」を押そう", null);
                    if (O.T < O.set - 15) return ($"オーブン：②予熱中（{Math.Round(O.T)}℃／{O.set}℃）", "温まるまで待とう", null);
                    return ("オーブン：③食材を入れよう", "温まったよ。生地や型に入れたものを「移す」の「オーブン」で入れよう", "予熱できた！ 食材を入れよう");
                }
                double pr = ps.Min(p => Math.Max(0, Math.Min(1, (p.maxCore - 20) / 70))); bool burn = ps.Any(p => p.brT > 1 || p.brB > 1);
                string word = burn ? "焦げそう" : pr >= 1 ? "焼けた" : pr >= .7 ? "もう少し" : pr >= .25 ? "焼けてきた" : "生";
                int n5 = Math.Min(5, (int)Math.Floor(pr * 5 + 1e-9));
                string line = $"{(ps.Count > 1 ? Kitchen.PieceName(ps[0]) + " など" : names)}：焼き具合 {new string('■', n5)}{new string('□', 5 - n5)} {word}";
                if (!O.on) h.Add("オーブンが止まっているよ。「オーブンをつける」を押そう"); else if (O.T < O.set - 15) h.Add("入れると少し温度が下がるよ。そのまま焼こう");
                bool done = ps.All(p => p.maxCore >= 90);
                if (burn) h.Add("焦げそう！「皿に移す」か「オーブンを止める」");
                if (h.Count == 0) h.Add("タップで選ぶ・なぞって動かす");
                return (line, J2(), burn ? "焦げそう！「皿に移す」か「オーブンを止める」" : done ? "焼けた！「皿に移す」を押そう" : null);
            }
            if (st == "sushi")
            {
                if (ps.Count == 0) return ("寿司台は空です", "酢飯（ボウルで作る）と、切り付けた刺身を「移す」の「寿司台」で入れよう", null);
                bool press = S.sushi.mode == "press";
                Func<Piece, string> stg = p => p.sushi?.stage;
                Func<double, string> bar5 = v => { int n = Math.Min(5, (int)Math.Floor(Math.Max(0, Math.Min(1, v)) * 5 + 1e-9)); return new string('■', n) + new string('□', 5 - n); };
                var roll = ps.FirstOrDefault(p => stg(p) == "rolling");
                if (roll != null) return ($"巻き寿司：巻いています {bar5(roll.sushi.roll)}", "巻きすを上になぞって巻こう（3回くらい）", null);
                if (ps.Any(p => stg(p) == "log")) return ("巻き寿司：巻けた！", "選んで「切り分ける」を押そう", null);
                var ball = ps.FirstOrDefault(p => stg(p) == "ball");
                if (ball != null)
                {
                    double d = ball.sushi.dens; int t = ball.sushi.taps;
                    string word = d < .48 ? "ゆるい" : d <= .76 ? "ちょうどいい" : d <= .95 ? "かため" : "つぶれた";
                    string bar = $"握り具合 {bar5(d / .62)} {word}";
                    if (d < .48) return ($"にぎり：②握ろう（{bar}）", press ? "シャリ玉を押し続けて握ろう" : "上の「握る」にして、シャリ玉を押し続けよう", null);
                    if (t < 5) return ($"にぎり：③形を整えよう（あと{5 - t}回）", press ? "シャリ玉を軽くタップして形を整えよう" : "「握る」にして、シャリ玉を軽くタップしよう", null);
                    if (!ps.Any(p => p.sushi == null && p.ing != "rice" && p.ing != "nori")) return ("にぎり：④ネタを用意しよう", "まな板で「切り方」を「薄切り・輪切り」にして魚をなぞって切り付け、「移す」の「寿司台」で入れよう", null);
                    return ("にぎり：④ネタをのせよう", press ? "「動かす」にして、シャリ玉とネタを両方タップして「ネタをのせる」" : "シャリ玉とネタを両方タップして選び、「ネタをのせる」", null);
                }
                var done = ps.Where(p => p.sushi != null && stg(p) != "ball" && stg(p) != "rolling" && stg(p) != "log").ToList();
                if (done.Count > 0) return ($"できた！ {Kitchen.PieceName(done[0])}" + (done.Count > 1 ? $" ほか{done.Count - 1}個" : ""), "「移す」の「皿」で盛り付けへ。続けて作るなら「シャリを取る」", null);
                if (!ps.Any(p => SushiCook.ShariOK(p))) return ("寿司台：酢飯がないよ", "ボウルでご飯と酢を混ぜて、「移す」の「寿司台」で入れよう", null);
                return ("にぎり：①シャリを取ろう", "「シャリを取る」で、にぎり1個分（15〜20g）を取ろう", null);
            }
            if (st == "plate")
            {
                var L = S.plate; if (ps.Count == 0 && L.pool.w < 1) return ("皿は空です", "各機材の「皿に盛る」で料理を移そう", null);
                double t = Math.Round(Cook.DishTemp(L)); bool cold = t < 45 && ps.Any(p => p.maxCore > 70);
                if (Cook.IsPlateDone(L)) return ("盛り付け：②「提供する」", cold ? "冷めてきた…早めに「提供する」" : $"{L.done.name}ができています。「提供する」で出そう", null);
                return ("盛り付け：仕上げて「完成！」", cold ? "冷めてきた…早めに「完成！」" : "味が足りなければ「調味料」から塩などをかけよう。できたら「完成！」", null);
            }
            return (null, null, null);
        }
        readonly Dictionary<string, string> stTold = new Dictionary<string, string>();
        float stTickT;
        /// <summary>機材の上に今の様子と「○○でできること」ボタン。使った高さを返す</summary>
        float StationStatusGUI(string st, float x, float y, float w)
        {
            if (!StGuide.ContainsKey(st)) return 0;
            var (line, hint, _) = StStatus(st); if (line == null) return 0;
            if (line.EndsWith("は空です")) hint = null; else if (hint != null) hint = hint.Split('／')[0];   // 文字を少なく（kitchen3.js）
            float bw = 150; float hh = string.IsNullOrEmpty(hint) ? 0 : Ui.TextH(hint, w - bw - 6, 12);
            Ui.Text(new Rect(x, y, w - bw - 6, 24), line, 14, Ui.Hex("#ffd27a"), TextAnchor.MiddleLeft, false);
            if (hh > 0) Ui.Text(new Rect(x, y + 24, w - bw - 6, hh), hint, 12, Ui.Hex("#f0dcc0"), TextAnchor.UpperLeft, true);
            if (Ui.Button(new Rect(x + w - bw, y + 2, bw, 36), StGuide[st].title, 11, true)) StGuideSheet(st);
            return Mathf.Max(26 + hh + 6, 42);
        }
        /// <summary>できたら次の手順を知らせる（キッチンにいるあいだ）</summary>
        void StationTick()
        {
            if (Time.unscaledTime < stTickT) return; stTickT = Time.unscaledTime + .8f;
            if (State.S == null || screen != "kitchen") return;
            foreach (var st in new[] { "pan", "pot", "oven" })
            {
                var (_, _, msg) = StStatus(st);
                var ps = st == "pan" ? State.S.pan.pieces : st == "pot" ? State.S.pot.pieces : State.S.oven.pieces;
                string key = string.Join(",", ps.Select(p => p.id)) + "|" + msg;
                if (msg != null) { if (!stTold.TryGetValue(st, out var k0) || k0 != key) { stTold[st] = key; Toast(station == st ? msg : $"{StgName[st]}：{msg}"); if (station == st) Snd.P("ding"); } }
                else stTold.Remove(st);
            }
        }
    }
}
