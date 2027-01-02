// 場面ごとの準備（どの画面を、どんな状態で開くか）
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using CookingLife;
static class Setup
{
    public static void Run(App app, string scene, State S)
    {
        const BindingFlags B = BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Instance;
        void Call(string n, params object[] a) => typeof(App).GetMethod(n, B).Invoke(app, a);
        object Get(string n) => typeof(App).GetField(n, B).GetValue(app);
        void Set(string n, object v) => typeof(App).GetField(n, B).SetValue(app, v);
        void Board(string ing, string mode, double amt = 1)
        {
            app.Go("kitchen"); Set("station", "board"); Set("boardMode", mode);
            S.InvAdd(ing, amt * 2, 2, 100); var tm = Kitchen.TakeToBoard(ing, amt); System.Console.Error.WriteLine("take " + ing + " " + tm + " board=" + S.board.Count);
            var sel = (HashSet<int>)Get("sel"); sel.Clear(); foreach (var p in S.board) sel.Add(p.id);
        }
        Piece Dish(string name, int score)
        {
            var p = new Piece { id = 99000 + score, ing = "carrot" };
            return p;
        }
        switch (scene)
        {
            case "hub": app.Go("hub"); break;
            case "pantoss":
                {   // フライパンを指で振る（pantoss.js）：跳んでいるところ
                    app.Go("kitchen"); Set("station", "pan");
                    foreach (var id in new[] { "carrot", "cabbage" }) { S.InvAdd(id, 2, 3, 100); Kitchen.TakeToBoard(id, 1); }
                    foreach (var q in S.board.ToList()) { S.board.Remove(q); q.x = 0; q.y = 0; S.pan.pieces.Add(q); }
                    Cook.Toss(1.2); foreach (var q in S.pan.pieces) q.jump = .5; Set("panPull", 20f);
                    System.Console.Error.WriteLine("TossH=" + Cook.TossH + " shake=" + S.pan.shake); break;
                }
            case "staff": case "staff0": case "staff1": case "staff2": case "staff3": case "staffwork":
                {   // スタッフ（staff4.js）：一覧・くわしく（タブ）・担当の仕事
                    S.money = 500000;
                    for (int i = 0; i < 4; i++) { var a = StaffSys.MakeApplicant(S, "scout"); StaffSys.HrInit(a); a.shift = Enumerable.Range(0, 7).Select(_ => new[] { 600, 1260 }).ToArray(); S.staff.Add(a); }
                    StaffSys.RollAttendance(S); foreach (var a in S.staff) S.hrToday[a.id] = new Att();
                    S.staff[1].assign = "fish"; S.staff[2].assign = "acct";
                    S.recipes.Insert(0, new MyRecipe { uid = 777, name = "テスト炒め", ings = new List<(string, double)> { ("tomato", 100), ("salt", 2) }, steps = new List<string> { "a", "b" } });
                    S.InvAdd("tomato", 5, 3, 100);
                    if (scene == "staffwork")
                    {
                        S.staff[0].assign = "farm"; S.staff[3].assign = "forage";
                        S.farm.plots[0] = new Plot { crop = "tomato", grow = 99, care = 50 }; S.farm.plots[1] = new Plot { crop = "tomato", grow = 2, care = 50, pest = 1 };
                        var res = StaffSys.EndDay(S); System.Console.Error.WriteLine("MSGS: " + string.Join(" / ", res.msgs));
                        System.Console.Error.WriteLine(StaffSys.StartTrain(S, S.staff[1], "knife") + " assign=" + S.staff[1].assign + " until=" + S.staff[1].trainUntil + " knife=" + S.staff[1].Sk("knife"));
                        for (int d = 0; d < 4; d++) { var r2 = StaffSys.EndDay(S); System.Console.Error.WriteLine($"day{S.day} assign={S.staff[1].assign} off={(S.hrToday.TryGetValue(S.staff[1].id, out var tt) && tt.off)} knife={S.staff[1].Sk("knife")} msgs={string.Join(" / ", r2.msgs.Where(m => m.Contains("研修")))}"); }
                        System.Console.Error.WriteLine("teach: " + StaffSys.Teach4(S, S.staff[0], S.recipes[0]) + " tomato=" + CanCook.Have(S, "tomato"));
                    }
                    app.Go("staff");
                    if (scene.Length == 6) { Set("sf4Tab", scene[5] - '0'); Call("StaffSheet", S.staff[1]); }
                    break;
                }
            case "ingbonus":
                {   // ふだんの料理の、隠し味・特別な食材のボーナス
                    app.Go("kitchen");
                    foreach (var (id, a) in new[] { ("tomato", 2.0), ("kyuri", 2.0), ("honey", 50.0), ("uni", 100.0) }) { S.InvAdd(id, a, 3, 100); Kitchen.TakeToBoard(id, Db.I(id).ByWeight ? 20 : 1); }
                    foreach (var q in S.board.ToList()) { S.board.Remove(q); S.plate.pieces.Add(q); }
                    var ev = Eval.Evaluate(S.plate.pieces, S.plate.pool, S.plate); System.Console.Error.WriteLine("total=" + ev.total + " notes=" + string.Join(" / ", ev.notes));
                    Call("FinishDish"); break;
                }
            case "c1title": app.Go("title"); break;
            case "ingpick": case "ingpick-room": case "ingpick-q":
                {   // 食材を出す：冷蔵庫・冷凍庫・常温棚のタブと種類（ingpick.js）
                    foreach (var id in new[] { "pork", "chicken", "salmon", "tomato", "kyuri", "cabbage", "onion", "potato", "rice" }) S.InvAdd(id, Db.I(id).ByWeight ? 300 : 2, 3, 100);
                    var fz = S.inv.FirstOrDefault(l => l.id == "salmon"); if (fz != null) fz.loc = "freezer";
                    app.Go("kitchen"); Set("station", "board"); if (scene == "ingpick-room") Set("drLoc", "room"); if (scene == "ingpick-q") { S.InvAdd("beef", 300, 3, 100); Set("drQ", "牛丼"); }
                    Call("DrawerSheet", "board"); break;
                }
            case "drawer-board": case "drawer-bowl": case "bowl-move":
                {
                    app.Go("title"); C1.Start(); C1.list[0] = "bibimbap"; C1.Begin(); app.Go("kitchen");
                    string st = scene == "drawer-board" ? "board" : "bowl"; Set("station", st);
                    if (scene == "bowl-move") { Set("drTo", "bowl"); int b0 = State.S.board.Count; Kitchen.TakeToBoard("rice", 150); Call("DrMove", b0); System.Console.Error.WriteLine("bowl=" + string.Join(",", State.S.bowl.pieces.Select(q => q.ing)) + " board=" + State.S.board.Count); }
                    else Call("DrawerSheet", st);
                    break;
                }
            case "c1intro": app.Go("title"); C1.Start(); break;
            case "c1pick": app.Go("title"); C1.Start(); C1.Begin(); Set("station", "board"); app.Go("kitchen");
                { var n0 = C1.pick.FirstOrDefault(q => q.k == "need"); if (n0 != null) C1.Toggle(n0.id, 2); var h0 = C1.pick.FirstOrDefault(q => q.k == "hidden"); if (h0 != null) C1.Toggle(h0.id, 0); } break;
            case "c1kit": app.Go("title"); C1.Start(); C1.Begin(); foreach (var q in C1.pick.Where(q => q.k == "need")) C1.Toggle(q.id, 0); C1.PickDone(); Set("station", "board"); app.Go("kitchen"); break;
            case "c1rev":
            case "c1final":
                app.Go("title"); C1.Start();
                for (int k = 0; k < (scene == "c1rev" ? 1 : 3); k++)
                {
                    C1.Begin(); foreach (var q in C1.pick.Where(q => q.k == "need" || q.k == "hidden" || q.k == "special")) C1.Toggle(q.id, 0); C1.PickDone();
                    var S1 = State.S; foreach (var id in S1.inv.Where(l => l.fresh < 100).Select(l => l.id).ToList()) Kitchen.TakeToBoard(id, Db.I(id).ByWeight ? 20 : 1);
                    foreach (var q in S1.board.ToList()) { S1.board.Remove(q); S1.plate.pieces.Add(q); }
                    C1.Submit(); C1.revealT = UnityEngine.Time.T - 20; if (scene == "c1final") C1.Next();
                }
                app.Go("kitchen"); break;
            case "makanai":
            case "makanai2":
                if (S.makanai == null) S.makanai = new MakanaiState();
                S.makanai.hunger = scene == "makanai" ? 80 : 95; S.makanai.t = -1;
                S.inv.Add(new Lot { uid = 9001, id = "carrot", amt = 1, fresh = 40, q = 3, day = 1, dish = Dish("肉じゃが", 72), dishName = "肉じゃが", dishScore = 72 });
                S.inv.Add(new Lot { uid = 9002, id = "carrot", amt = 1, fresh = 90, q = 3, day = 1, dish = Dish("オムライス", 80), dishName = "オムライス", dishScore = 80 });
                Call("MakanaiSheet"); break;
            case "board-carrot": Board("carrot", "knife"); break;
            case "board-pork": Board("p_loin", "knife", 200); break;
            case "board-peel": Board("onion", "peel"); break;
            case "board-none": app.Go("kitchen"); Set("station", "board"); Set("boardMode", "knife"); S.InvAdd("carrot", 2, 2, 100); Kitchen.TakeToBoard("carrot", 1); break;
            case "board-cut":
                Board("p_loin", "knife", 200);
                Kitchen.EzCutSelected(S.board.ToList(), Kitchen.EzSty.First(s => s.k == "cube"));
                ((HashSet<int>)Get("sel")).Clear(); break;
            case "cmp-pot": case "cmp-sheet": case "cmp-plate": case "cmp-fail":   // 料理の完成（complete.js）：鍋で完成 → お知らせ → 盛り付けで「提供する」
                {
                    app.Go("kitchen");
                    void Put(List<Piece> to, string id, double g, string m, double[] d) { foreach (var q in Kitchen.MakePieces(id, g, 2, 100)) { if (m == "raw") { q.maxCore = 20; q.core = 10; } else if (m != "") { q.hist[m] = 30; q.maxCore = 90; q.core = 80; } if (d != null) { q.cut = true; q.dims = (double[])d.Clone(); } q.x = 0; q.y = 0; to.Add(q); } }
                    if (scene == "cmp-fail") { Put(S.pan.pieces, "p_loin", 100, "raw", null); Set("station", "pan"); Call("CompleteAt", "pan"); }
                    else
                    {
                        Put(S.plate.pieces, "rice", 100, "", null);
                        Put(S.pot.pieces, "beef", 60, "boil", new double[] { 60, 30, 3 }); Put(S.pot.pieces, "onion", 30, "boil", new double[] { 40, 20, 3 }); Put(S.pot.pieces, "soy", 4, "", null);
                        Set("station", "pot");
                        if (scene != "cmp-pot") Call("CompleteAt", "pot");
                        if (scene == "cmp-plate") Call("CloseSheet");
                        System.Console.Error.WriteLine($"CMP done={S.plate.done?.name} failed={S.plate.done?.failed} isDone={Cook.IsPlateDone(S.plate)}");
                    }
                }
                break;
            case "rice-board": case "rice-bowl": case "rice-pot": case "rice-boil": case "rice-done": case "tk-put": case "tk-pot":   // ご飯の案内と炊き込みご飯（takikomi.js）
                {
                    app.Go("kitchen");
                    Piece Kome(double rin) { var q = Kitchen.MakePieces("kome", 150, 3, 100)[0]; q.rinsed = rin; return q; }
                    void Wat(Pool pl, string id, double g, double wat) => Cook.AddPool(pl, new Pool { comp = { [id] = g }, w = g, water = wat, T = 22 });
                    void Gu(List<Piece> to, string id, double g) { foreach (var q in Kitchen.MakePieces(id, g, 3, 100)) { q.cut = true; q.dims = new double[] { 15, 15, 8 }; to.Add(q); } }
                    if (scene == "rice-board") { S.board.Add(Kome(0)); Set("station", "board"); }
                    else if (scene == "rice-bowl") { S.bowl.pieces.Add(Kome(1.2)); Wat(S.bowl.pool, "water", 300, 300); Set("station", "bowl"); }
                    else if (scene == "rice-pot") { S.pot.pieces.Add(Kome(3)); Set("station", "pot"); }
                    else if (scene == "rice-boil") { var q = Kome(3); q.cookR = .3; q.absorb = 100; S.pot.pieces.Add(q); S.pot.T = 98; Set("station", "pot"); }
                    else if (scene == "rice-done") { S.pot.pieces.Add(Kitchen.MakePieces("rice", 300, 3, 100)[0]); Set("station", "pot"); }
                    else if (scene == "tk-put") { S.bowl.pieces.Add(Kome(3)); Gu(S.bowl.pieces, "maitake", 50); Wat(S.bowl.pool, "soy", 8, 5); Set("station", "bowl"); Call("RcPutSheet", "bowl"); }
                    else
                    {
                        var Q = S.pot; Q.pieces.Add(Kome(3)); Wat(Q.pool, "water", 200, 200); Wat(Q.pool, "soy", 8, 5); Wat(Q.pool, "mirin", 5, 3);
                        Gu(Q.pieces, "chicken", 40); Gu(Q.pieces, "carrot", 25); Gu(Q.pieces, "shimeji", 25); Q.lid = true; Q.heat = 6;
                        double t = 0; while (t < 2400 && Q.pieces.Any(x => x.ing == "kome")) { Cook.Simulate(.5); t += .5; }
                        Q.heat = 0; for (int i = 0; i < 310; i++) Cook.Simulate(1);
                        var r = Q.pieces.FirstOrDefault(x => x.ing == "rice");
                        System.Console.Error.WriteLine($"TK t={System.Math.Round(t / 60)} name={(r == null ? "-" : Kitchen.PieceName(r))} soy={(r == null ? 0 : r.comp.GetValueOrDefault("soy")):0.0} q={r?.riceQ:0.00} murashi={r?.murashiDone}");
                        Set("station", "pot"); Call("CompleteAt", "pot");
                        System.Console.Error.WriteLine($"TK done={S.plate.done?.name} failed={S.plate.done?.failed}");
                    }
                }
                break;
            case "egg-peel":   // ゆで卵の殻をむく（complete.js）：左＝ゆでた殻つき、右＝むいたもの
                {
                    app.Go("kitchen"); Set("station", "board"); Set("boardMode", "peel");
                    for (int i = 0; i < 2; i++) { var q = Kitchen.MakePieces("egg", 60, 2, 100)[0]; for (int k = 0; k < 60; k++) Cook.HeatPiece(q, 100, 100, "boil", 10); q.x = i == 0 ? -60 : 60; q.y = 0; if (i == 1) q.peel = 1; S.board.Add(q); System.Console.Error.WriteLine($"EGG peel={q.peel} core={q.maxCore:0}"); }
                }
                break;
            case "don":   // 丼の料理（donburi.js）：いくつか作って、ブラウザ版と同じ料理になるか
                {
                    var T = new (string name, (string id, double g, string m, double[] d)[] ps)[] {
                        ("カツ丼", new[] { ("p_loin", 100.0, "fry", (double[])null), ("panko", 8.0, "fry", null), ("egg", 40.0, "boil", null), ("rice", 150.0, "", null), ("soy", 4.0, "", null), ("onion", 20.0, "boil", new double[] { 40, 20, 3 }) }),
                        ("豚丼", new[] { ("p_bara", 70.0, "pan", new double[] { 60, 30, 3 }), ("rice", 150.0, "", null), ("soy", 5.0, "", null), ("sugar", 4.0, "", null) }),
                        ("鉄火丼", new[] { ("tuna", 60.0, "raw", new double[] { 60, 30, 3 }), ("rice", 150.0, "", null), ("soy", 3.0, "", null) }),
                        ("海鮮丼", new[] { ("salmon", 30.0, "raw", new double[] { 60, 30, 3 }), ("tai_se", 30.0, "raw", new double[] { 60, 30, 3 }), ("rice", 150.0, "", null), ("soy", 3.0, "", null) }),
                        ("麻婆丼", new[] { ("tofu", 80.0, "boil", new double[] { 18, 18, 18 }), ("mince", 30.0, "pan", null), ("rice", 150.0, "", null), ("doubanjiang", 3.0, "", null) }),
                        ("牛丼", new[] { ("beef", 60.0, "boil", new double[] { 60, 30, 3 }), ("onion", 30.0, "boil", new double[] { 40, 20, 3 }), ("rice", 100.0, "", null), ("soy", 4.0, "", null) }) };
                    foreach (var (nm, list) in T)
                    {
                        var ps = new List<Piece>();
                        foreach (var (id, g, m, d) in list) foreach (var q in Kitchen.MakePieces(id, g, 2, 100)) { if (m == "raw") { q.maxCore = 20; q.core = 10; } else if (m != "") { q.hist[m] = 30; q.maxCore = 90; q.core = 80; } if (d != null) { q.cut = true; q.dims = (double[])d.Clone(); } ps.Add(q); }
                        var ev = Eval.Evaluate(ps, null, null);
                        System.Console.Error.WriteLine($"DON {nm}: {ev.name} {ev.matchScore:0.000}");
                    }
                }
                break;
            case "rcut":   // 料理の材料の切り方（recipecut.js）：牛丼を薄切り・ぶつ切り・丸ごとで判定して、レシピの表示も見る
                {
                    foreach (var (nm, d) in new[] { ("薄切り", new double[] { 60, 30, 3 }), ("ぶつ切り", new double[] { 40, 25, 18 }), ("丸ごと", null) })
                    {
                        var ps = new List<Piece>(); foreach (var (id, g) in new[] { ("beef", 60.0), ("onion", 30.0), ("rice", 100.0), ("soy", 4.0) }) ps.AddRange(Kitchen.MakePieces(id, g, 3, 100));
                        foreach (var q in ps) { q.hist["boil"] = 30; q.maxCore = 90; q.core = 80; if (q.ing == "beef" && d != null) { q.cut = true; q.dims = (double[])d.Clone(); } if (q.ing == "onion") { q.cut = true; q.dims = new double[] { 60, 30, 4 }; } }
                        var ev = Eval.Evaluate(ps, null, null);
                        System.Console.Error.WriteLine($"RCUT {nm}: {ev.cls} {ev.name} {ev.matchScore:0.000} / {ev.notes.LastOrDefault()}");
                    }
                    foreach (var (nm, d) in new[] { ("丸ごと", (double[])null), ("ぶつ切り", new double[] { 40, 25, 18 }) })
                    {
                        var ps = Kitchen.MakePieces("beef", 200, 3, 100);
                        foreach (var q in ps) { q.hist["pan"] = 60; q.maxCore = 60; q.core = 58; if (d != null) { q.cut = true; q.dims = (double[])d.Clone(); } }
                        var ev = Eval.Evaluate(ps, null, null);
                        System.Console.Error.WriteLine($"RCUT steak {nm}: {ev.cls} {ev.name} {ev.matchScore:0.000} / {ev.notes.LastOrDefault()}");
                    }
                    foreach (var (nm, d) in new[] { ("ブロックのまま", (double[])null), ("大きめの角切り", new double[] { 30, 30, 30 }) })
                    {
                        var ps = new List<Piece>(); foreach (var (id, g) in new[] { ("p_bara", 300.0), ("soy", 8.0), ("sugar", 6.0) }) ps.AddRange(Kitchen.MakePieces(id, g, 3, 100));
                        foreach (var q in ps) { q.hist["boil"] = 600; q.maxCore = 95; q.core = 90; if (d != null && q.ing == "p_bara") { q.cut = true; q.dims = (double[])d.Clone(); } }
                        var ev = Eval.Evaluate(ps, null, null);
                        System.Console.Error.WriteLine($"RCUT kakuni {nm}: {ev.cls} {ev.name} {ev.matchScore:0.000} / {ev.notes.LastOrDefault()}");
                    }
                    app.Go("kitchen"); Set("station", "board");
                    var r = Db.RecipeOf["gyudon"]; S.discovered[r.id] = 1; S.guide = new GuideRef { type = "builtin", bid = r.id }; Call("GuideSheet");
                    break;
                }
            case "drawer-recipe":   // 食材を出す（レシピを選んでいるとき：「このレシピで使う」のタブ）
                app.Go("kitchen"); Set("station", "board");
                foreach (var id in new[] { "onion", "carrot", "potato", "beef", "pork", "tomato", "cabbage" }) S.InvAdd(id, 300, 3, 100);
                { var r = Db.Recipes.FirstOrDefault(x => x.name == "肉じゃが") ?? Db.Recipes.First(); S.guide = new GuideRef { type = "builtin", bid = r.id }; }
                Call("DrawerSheet", "board"); break;
            case "sea-board":   // まな板で選んだ食材に調味料（ポップアップは絵の下まで。上に「選んだ食材」）
                Board("p_loin", "knife", 200); S.InvAdd("salt", 100, 2, 100);
                Cook.AddSeasoning("salt", 1.2, "board", S.board.ToList());
                Set("boardR", new UnityEngine.Rect(8, 150, 524, 330));
                Call("SeasonSheet", "board"); break;
            case "bgm-check":   // BGM の音が、ブラウザ版と同じか（合計を出す）
                foreach (var k in new[] { "title", "home", "kitchen", "rest", "shop", "outdoor", "contest" })
                {
                    var d = (float[])typeof(App).GetMethod("BgmRender", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static).Invoke(null, new object[] { k });
                    double sum = 0; for (int i = 0; i < d.Length; i += 97) sum += System.Math.Abs(d[i]);
                    System.Console.Error.WriteLine("BGM " + k + " " + d.Length + " " + sum.ToString("F3"));
                }
                break;
            case "soak-pan":   // フライパンに移した食材を選ぶと、ついている調味料・染み込み具合が出る
                {
                    Board("p_loin", "knife", 200); S.InvAdd("salt", 100, 2, 100); S.InvAdd("soy", 100, 2, 100);
                    Cook.AddSeasoning("salt", 1.2, "board", S.board.ToList()); Cook.AddSeasoning("soy", 5, "board", S.board.ToList());
                    for (int i = 0; i < 600; i++) Cook.Simulate(1);
                    foreach (var p in S.board) S.pan.pieces.Add(p); S.board.Clear();
                    Set("station", "pan"); var sel = (HashSet<int>)Get("sel"); sel.Clear(); foreach (var p in S.pan.pieces) sel.Add(p.id);
                    System.Console.Error.WriteLine("SOAK " + Soak.Line(S.pan.pieces));
                    break;
                }
            case "ricetop0": case "ricetop1": case "ricetop2":   // 皿のご飯（山の絵）と、「ご飯にのせる」のあと
                {
                    app.Go("kitchen"); Set("station", "plate");
                    foreach (var q in Kitchen.MakePieces("rice", 200, 2, 100)) { q.x = -40; q.y = 10; S.plate.pieces.Add(q); }
                    foreach (var q in Kitchen.MakePieces("beef", 80, 2, 100)) { q.dims = new double[] { 90, 50, 4 }; q.fw = 90; q.fh = 50; q.x = 60; q.y = -40; q.core = q.maxCore = q.mxB = q.mxT = 85; S.plate.pieces.Add(q); }
                    ((HashSet<int>)Get("sel")).Clear();
                    if (scene == "ricetop1") Call("RtOnRice"); if (scene == "ricetop2") { Call("RtOnRice"); S.plate.type = "don"; }
                    System.Console.Error.WriteLine("RT " + string.Join(" ", S.plate.pieces.Select(q => q.ing + ":" + System.Math.Round(q.x) + "," + System.Math.Round(q.y))));
                    break;
                }
            case "rank": case "rank-hub":   // 長者番付（ranking.js）
                {
                    var BZ0 = Corp.BZ(S); BZ0.months.Clear();
                    BZ0.months.Add(new CMonth { net = 5000000 }); BZ0.months.Add(new CMonth { net = 4000000 });
                    S.rank = new RankState { tier = 1 }; app.Go("hub");
                    if (scene == "rank") Call("RankSheet");
                    break;
                }
            case "rc-bowl": case "rc-sheet": case "rc-plate": case "rc-take":   // 炊飯器（ricecooker.js）
                {
                    app.Go("kitchen");
                    if (scene == "rc-bowl" || scene == "rc-sheet")
                    {
                        Set("station", "bowl"); foreach (var q in Kitchen.MakePieces("kome", 300, 3, 100)) { q.rinsed = 3; S.bowl.pieces.Add(q); }
                        if (scene == "rc-sheet") Call("RcPutSheet", "bowl");
                        break;
                    }
                    var L = new List<Piece>(Kitchen.MakePieces("kome", 300, 3, 100)); foreach (var q in L) q.rinsed = 3;
                    RiceCook.Put(L, null, 2); for (int i = 0; i < 2500; i++) Cook.Simulate(1);
                    System.Console.Error.WriteLine($"RC done={RiceCook.R.done} w={RiceCook.R.w} qual={RiceCook.R.qual}");
                    Set("station", "plate"); if (scene == "rc-take") Call("RcTakeSheet", "plate");
                    break;
                }
            case "marinate":   // ボウルのタレに豚ロースを30分漬けたあと（漬け込むボタンと、選んだ食材の情報）
            case "marinate-sheet":
                {
                    app.Go("kitchen"); Set("station", "bowl"); S.InvAdd("soy", 200, 2, 100); S.InvAdd("mirin", 200, 2, 100);
                    foreach (var q in Kitchen.MakePieces("p_loin", 200, 2, 100)) { q.dims = new double[] { 200, 60, 4 }; S.bowl.pieces.Add(q); }
                    Cook.AddSeasoning("soy", 15, "bowl", null); Cook.AddSeasoning("mirin", 10, "bowl", null);
                    if (scene == "marinate-sheet") { Call("MarinateSheet"); break; }
                    var tg = Soak.Marinate(S.bowl, 1800); for (int i = 0; i < 900; i++) Cook.Simulate(2);
                    var sel = (HashSet<int>)Get("sel"); sel.Clear(); foreach (var p in tg) sel.Add(p.id);
                    System.Console.Error.WriteLine("MARI " + Soak.Line(tg) + " pool " + S.bowl.pool.w);
                    break;
                }
            case "rstep":   // 手順を見ながら作る：目玉焼き、卵をフライパンに出して割ったところ（手順を開いて）
                { S.guide = new GuideRef { type = "builtin", bid = "medamayaki" }; app.Go("kitchen"); Set("station", "pan"); Set("kt3Open", true); S.pan.heat = 5; Kitchen.TakeToBoard("egg", 1); var e = S.board.First(q => q.ing == "egg"); S.board.Remove(e); e.cracked = true; S.pan.pieces.Add(e); break; }
            case "shoplv-shop": app.Go("shop"); break;   // 店のレベル（shoplv.js）：店の画面の「まだ買えない食材」
            case "lk-detail":   // レシピがないと手順は見られない：豚の角煮（Lv11）の図鑑の中身
                { Set("rtab", "book"); app.Go("recipes"); var r = Db.RecipeOf["kakuni"]; app.Sheet("？？？", (System.Func<UnityEngine.Rect, float>)(a => (float)typeof(App).GetMethod("BookDetail", B).Invoke(app, new object[] { a, r }))); break; }
            case "shoplv-book": Set("rtab", "book"); app.Go("recipes"); break;   // レシピ図鑑の鍵
            case "shoplv-up": app.Go("hub"); ShopLv.XP(S, 150); break;   // レベルが上がったお知らせ
            case "status": S.skills["knife"] = 400; S.skills["heat"] = 200; app.Go("status"); break;
            default:
                if (scene.StartsWith("row:"))
                {   // row:食材（まな板で選んだところ。切り方の列を見る）
                    var I = Db.I(scene.Substring(4)); Board(scene.Substring(4), "knife", I != null && I.unit == "g" ? 200 : 1);
                    System.Console.Error.WriteLine("styles=" + string.Join(",", Kitchen.ArtStyles(S.board.ToList(), Kitchen.EzSty.ToList()).Select(s => s.k)));
                    break;
                }
                if (scene.StartsWith("cut:"))
                {   // cut:食材:切り方:0（切る前）/1（切ったあと）
                    var a = scene.Split(':'); var I = Db.I(a[1]);
                    Board(a[1], "knife", I != null && I.unit == "g" ? 200 : 1);
                    if (a[3] == "1") Kitchen.EzCutSelected(S.board.ToList(), Kitchen.EzSty.First(s => s.k == a[2]));
                    ((HashSet<int>)Get("sel")).Clear(); break;
                }
                app.Go(scene); break;
        }
    }
}
