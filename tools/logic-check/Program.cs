using System.Collections.Generic;
// Unity 版の計算がブラウザ版と同じか確かめる（expected.json はブラウザ版で作った答え）
using System;
using System.IO;
using System.Linq;
using CookingLife;

class Program
{
    // ブラウザ版の JSON は true/false を bool で、数を double で持つ
    static int bad = 0;
    static void Eq(string what, object a, object b) { if (!Equals(a, b)) { if (bad++ < 15) Console.WriteLine($"ちがう {what}: Unity={a} ブラウザ={b}"); } }
    static int Main()
    {
        var here = AppContext.BaseDirectory;
        var root = Path.GetFullPath(Path.Combine(here, "../../../../.."));
        UnityEngine.Resources.Root = Path.Combine(root, "unity/Assets/Resources");
        Db.Load();
        var exp = Json.Parse(File.ReadAllText(Path.Combine(root, "tools/logic-check/expected.json")));
        State.New("home");
        var S = State.S;
        // はじめの食材
        var pan = J.L(J.G(exp, "pantry"));
        Eq("はじめの食材の数", S.inv.Count, pan.Count);
        for (int i = 0; i < Math.Min(pan.Count, S.inv.Count); i++) { var p = J.L(pan[i]); Eq("はじめの食材", S.inv[i].id + "/" + S.inv[i].amt + "/" + S.inv[i].loc, J.Str(p[0]) + "/" + J.Str(p[1]) + "/" + J.Str(p[4])); }
        // 店の品
        int n = 0;
        foreach (var kv in J.O(J.G(exp, "offers")))
        {
            var k = kv.Key.Split(':'); S.day = int.Parse(k[0]); S.dishes = int.Parse(k[1]);
            var sh = Db.ShopOf(k[2]);
            Eq("店が開いている " + kv.Key, S.ShopOpen(sh), true);
            var mine = S.Offers(sh); var want = J.L(kv.Value);
            Eq("品の数 " + kv.Key, mine.Count, want.Count);
            for (int i = 0; i < Math.Min(mine.Count, want.Count); i++)
            {
                var w = J.L(want[i]); var o = mine[i];
                Eq($"{kv.Key} {o.I.id}", $"{o.I.id} q{o.q} 鮮度{o.fresh} ¥{o.price}", $"{J.Str(w[0])} q{J.Str(w[1])} 鮮度{J.Str(w[2])} ¥{J.Str(w[3])}");
                n++;
            }
        }
        foreach (var kv in J.O(J.G(exp, "weather"))) { S.day = int.Parse(kv.Key); Eq("天気 " + kv.Key, S.Weather, kv.Value); }
        // 鮮度
        S.day = 1; S.inv.Clear();
        S.InvAdd("beef", 200, 3, 100); S.InvAdd("onion", 2, 2, 100, "room"); S.InvAdd("carrot", 1, 2, 100, "room"); S.InvAdd("salmon", 100, 3, 100, "freezer");
        for (int i = 0; i < 3; i++) S.DecayDay();
        var dec = J.L(J.G(exp, "decay"));
        for (int i = 0; i < dec.Count; i++) { var d = J.L(dec[i]); Eq("鮮度 " + J.Str(d[0]), Math.Round(S.inv[i].fresh, 3), (double)d[1]); }
        foreach (var kv in J.O(J.G(exp, "storage"))) Eq("容量 " + kv.Key, S.StorageUse(kv.Key), (double)kv.Value);
        // セーブして読みなおす
        S.money = 12345; S.dishes = 2; State.Save();
        var before = string.Join("|", S.inv.Select(l => $"{l.id},{l.amt},{l.q},{Math.Round(l.fresh, 3)},{l.loc},{l.frozen}"));
        State.Load();
        var after = string.Join("|", State.S.inv.Select(l => $"{l.id},{l.amt},{l.q},{Math.Round(l.fresh, 3)},{l.loc},{l.frozen}"));
        Eq("セーブ→読みこみ 在庫", after, before); Eq("セーブ→読みこみ お金", State.S.money, 12345); Eq("セーブ→読みこみ 料理数", State.S.dishes, 2);
        // 買う→使う
        S = State.S; S.inv.Clear(); S.InvAdd("egg", 6, 2, 90); S.InvAdd("egg", 6, 2, 60);
        var t = S.InvTake("egg", 8);
        Eq("使う量", t.got, 8.0); Eq("古いほうから使う（残り）", Math.Round(S.inv.Single().fresh), 90.0); Eq("残り", S.inv.Single().amt, 4.0);
        // 切る
        int nc = 0;
        foreach (var kv in J.O(J.G(exp, "cuts")))
        {
            var id = kv.Key; var I = Db.I(id); S.board.Clear();
            double g = I.unit == "g" ? (I.buyQty > 0 ? I.buyQty : 100) : I.unitW;
            foreach (var pp in Kitchen.MakePieces(id, g, 3, 90)) { pp.x = 0; pp.y = 0; S.board.Add(pp); }
            var p = S.board[0];
            var sp0 = Kitchen.PieceSprite(p);
            Eq("置いたときの絵 " + id, sp0?.key, J.G(kv.Value, "first") as string);
            if (!p.pile && p.form == "solid")
            {
                var r1 = Kitchen.Split(p, 'x', .5);
                if (r1 != null) { Kitchen.Split(r1[0], 'y', .3); var r3 = Kitchen.Split(r1[1], 'x', .2); if (r3 != null) Kitchen.Split(r3[1], 'x', .1); }
                var small = S.board.Where(q => q.w < g * .3).ToList();
                if (small.Count >= 2) Kitchen.Gather(small.Take(2).ToList());
            }
            var want = J.L(J.G(kv.Value, "pieces"));
            Eq("切ったあとの数 " + id, S.board.Count, want.Count);
            string R(double v) => Math.Round(v, 3).ToString(System.Globalization.CultureInfo.InvariantCulture);
            string Arr(double[] a) => a == null ? "null" : string.Join(",", a.Select(R));
            string ArrJ(object o) => o is System.Collections.Generic.List<object> l ? string.Join(",", l.Select(v => R((double)v))) : "null";
            for (int i = 0; i < Math.Min(want.Count, S.board.Count); i++)
            {
                var q = S.board[i]; var w = J.L(want[i]); var sp = Kitchen.PieceSprite(q);
                string chunk = Db.ChunkIng.TryGetValue(q.ing, out var ck) && sp != null && sp.key.StartsWith(ck + "_") ? "*" : sp == null ? "*" : sp.key + (sp.src != null ? "@src" : "");
                if ((string)w[12] != "*" && chunk == "*" && sp == null) chunk = "(なし)";
                string mine = $"{q.ing} w{R(q.w)} dims{Arr(q.dims)} f{R(q.fw)}x{R(q.fh)} at{R(q.x)},{R(q.y)} {Kitchen.CutStyle(q)} ring{q.ringish} src{Arr(q.src)} pile{q.pile} n{q.n} spr{chunk}";
                string theirs = $"{J.Str(w[0])} w{R((double)w[1])} dims{ArrJ(w[2])} f{R((double)w[3])}x{R((double)w[4])} at{R((double)w[5])},{R((double)w[6])} {J.Str(w[7])} ring{((bool)w[8])} src{ArrJ(w[9])} pile{((bool)w[10])} n{J.Str(w[11])} spr{J.Str(w[12])}";
                Eq($"切ったピース {id}#{i}", mine, theirs); nc++;
            }
        }
        Console.WriteLine($"切ったピース {nc} 個をくらべました");
        // まな板と下ごしらえ済みの保存も、セーブ→読みこみで変わらない
        S.board.Clear(); foreach (var pp in Kitchen.MakePieces("onion", 200, 3, 90)) S.board.Add(pp);
        Kitchen.Split(S.board[0], 'x', .4); S.board[0].peel = .5; S.debris.Add(new Debris { key = "p_onion_skin", x = 10, y = 20, w = 90 });
        S.inv.Add(new Lot { uid = 999, id = "carrot", amt = 1, q = 3, fresh = 80, loc = "fridge", day = 1, dish = S.board[1].Clone(), dishName = "にんじん（角切り）" });
        S.AddXP("knife", 70); S.sharp = 77.5;
        var b1 = string.Join("|", S.board.Select(Kitchen.ToJson)) + S.debris.Count + Kitchen.ToJson(S.inv.Last().dish) + S.Skill("knife") + S.sharp;
        State.Save(); State.Load(); S = State.S;
        var b2 = string.Join("|", S.board.Select(Kitchen.ToJson)) + S.debris.Count + (S.inv.LastOrDefault(l => l.dish != null) is Lot dl ? Kitchen.ToJson(dl.dish) : "") + S.Skill("knife") + S.sharp;
        Eq("まな板のセーブ→読みこみ", b2, b1);
        Eq("包丁 Lv", Db.Lvl(S.Skill("knife")), 2);
        // フライパン
        {
            string R(double v) => Math.Round(v, 3).ToString(System.Globalization.CultureInfo.InvariantCulture);
            string Snap(Piece p) => string.Join("/", new[] { p.core, p.maxCore, p.brB, p.brT, p.mxB, p.mxT, p.w, p.moist, p.dryB, p.dryT, p.soft, p.glaze, p.stick }.Select(R)) + "/" + string.Join(",", p.ext.Select(R)) + "/" + string.Join(" ", p.comp.Keys.OrderBy(k => k, StringComparer.Ordinal).Select(k => k + ":" + R(p.comp[k])));
            string PanSnapOf(PanState P) => $"{R(P.T)}/{R(P.pool.w)}/{R(P.pool.water)}/{string.Join(" ", P.fats.Keys.OrderBy(k => k, StringComparer.Ordinal).Select(k => k + ":" + R(P.fats[k])))}/{string.Join(",", P.pool.ext.Select(R))}/{R(P.burnt)}/{P.heat}/{P.lid}";
            string PanSnap() { var P = Cook.Pan; return $"{R(P.T)}/{R(P.pool.w)}/{R(P.pool.water)}/{string.Join(" ", P.fats.Keys.OrderBy(k => k, StringComparer.Ordinal).Select(k => k + ":" + R(P.fats[k])))}/{string.Join(",", P.pool.ext.Select(R))}/{R(P.burnt)}"; }
            string SnapJ(object o) { var l = J.L(o); string Rv(object v) => R((double)v); return string.Join("/", l.Take(13).Select(Rv)) + "/" + string.Join(",", J.L(l[13]).Select(Rv)) + "/" + J.Str(l[14]); }
            string PanJ(object o) { var l = J.L(o); return $"{R((double)l[0])}/{R((double)l[1])}/{R((double)l[2])}/{J.Str(l[3])}/{string.Join(",", J.L(l[4]).Select(v => R((double)v)))}/{R((double)l[5])}"; }
            var scen = new (string name, string id, double g, string fat, double fg, int heat)[] { ("steak", "beef", 200, "oil", 8, 7), ("egg", "egg", 60, "butter", 10, 5), ("salmon", "salmon", 100, "nonstick", 0, 6), ("onion", "onion", 200, "oil", 12, 8) };
            int np = 0;
            foreach (var sc in scen)
            {
                var want = J.L(J.G(J.G(exp, "pan"), sc.name)); if (want.Count == 0) { Eq("フライパンの答えがない " + sc.name, 0, 1); continue; }
                S.pan = new PanState(); S.panTool = "nonstick"; var P = S.pan; P.heat = sc.heat; S.board.Clear();
                for (int i = 0; i < 240; i++) Cook.PanStep(.25);
                if (sc.fg > 0) P.fats[sc.fat] = sc.fg;
                for (int i = 0; i < 40; i++) Cook.PanStep(.25);
                var ps = Kitchen.MakePieces(sc.id, sc.g, 3, 90);
                if (sc.id == "egg") Cook.CrackEgg(ps[0], .3);
                if (sc.id == "onion") { S.board.AddRange(ps); ps[0].x = 0; ps[0].y = 0; var cur = ps[0]; for (int k = 0; k < 8; k++) { var r = Kitchen.Split(cur, 'x', 1.0 / (9 - k)); cur = r[1]; } ps = S.board.ToList(); S.board.Clear(); }
                foreach (var p in ps) Cook.AddToPan(p);
                int wi = 0;
                Eq($"{sc.name} 入れた直後のフライパン", PanSnap(), PanJ(want[wi++]));
                void Check(string when)
                {
                    var pl = J.L(want[wi++]);
                    Eq($"{sc.name} {when} の数", P.pieces.Count, pl.Count);
                    for (int i = 0; i < Math.Min(pl.Count, P.pieces.Count); i++) { Eq($"{sc.name} {when} #{i}", Snap(P.pieces[i]), SnapJ(pl[i])); np++; }
                    Eq($"{sc.name} {when} フライパン", PanSnap(), PanJ(want[wi++]));
                }
                for (int i = 0; i < 360; i++) Cook.PanStep(.25);
                Check("90秒後");
                foreach (var p in P.pieces) if (sc.id != "egg") Cook.Flip(p);
                if (sc.name == "onion") P.lid = true;
                for (int i = 0; i < 360; i++) Cook.PanStep(.25);
                Check("裏返して90秒後");
                if (sc.name == "steak") { S.InvAdd("soy", 500, 2, 100); S.InvAdd("sugar", 1000, 2, 100); Cook.AddSeasoning("soy", 6, "pan", null); Cook.AddSeasoning("sugar", 3, "pan", null); }
                for (int i = 0; i < 200; i++) Cook.PanStep(.25);
                Check("さらに50秒後");
                { var back = Cook.PanFrom(Json.Parse(Cook.PanJson(P))); Eq($"{sc.name} セーブして読みもどしたフライパン", string.Join("|", back.pieces.Select(Snap)) + PanSnapOf(back), string.Join("|", P.pieces.Select(Snap)) + PanSnapOf(P)); }
                var dn = J.L(want[wi++]);
                for (int i = 0; i < Math.Min(dn.Count, P.pieces.Count); i++) Eq($"{sc.name} 焼け具合の言葉 #{i}", Cook.DoneText(P.pieces[i]), J.Str(dn[i]));
            }
            Console.WriteLine($"フライパンで焼いたピース {np} 回分をくらべました");
        }
        // ボウル
        {
            string R(double v) => Math.Round(v, 3).ToString(System.Globalization.CultureInfo.InvariantCulture);
            string BS()
            {
                var B = S.bowl;
                var ps = B.pieces.Select(p => string.Join("/", new[] { p.form, Kitchen.PieceName(p), R(p.w), R(p.uni), R(p.air), R(p.elastic), R(p.core), R(p.maxCore), R(p.coat), R(p.hist.TryGetValue("mix", out var hm) ? hm : 0),
                    string.Join(" ", p.comp.Keys.OrderBy(k => k, StringComparer.Ordinal).Select(k => k + ":" + R(p.comp[k]))) }));
                return string.Join("|", ps) + "#" + R(B.pool.w) + "#" + R(B.pool.water);
            }
            string BJ(object o) { var l = J.L(o); return string.Join("|", J.L(l[0]).Select(J.Str)) + "#" + R((double)l[1]) + "#" + R((double)l[2]); }
            var bsc = new (string name, (string id, double g, bool crack)[] ings, (string id, double g)[] seas, int n, double drev, double sp, bool kn)[]
            {
                ("egg", new[] { ("egg", 2.0, true), ("milk", 100.0, false) }, new[] { ("sugar", 10.0) }, 20, .1, .5, false),
                ("hamburg", new[] { ("mince", 200.0, false) }, new[] { ("salt", 2.0), ("pepper", .5) }, 40, .05, .2, true),
                ("marinade", new[] { ("beef", 150.0, false) }, new[] { ("soy", 15.0), ("mirin", 10.0) }, 10, .1, .2, false),
                ("cream", new[] { ("cream", 200.0, false) }, new[] { ("sugar", 15.0) }, 60, .08, .6, false),
            };
            int nb = 0;
            foreach (var sc in bsc)
            {
                var want = J.L(J.G(J.G(exp, "bowl"), sc.name)); if (want.Count == 0) { Eq("ボウルの答えがない " + sc.name, 0, 1); continue; }
                S.bowl = new BowlState(); int wi = 0;
                foreach (var (id, g, crack) in sc.ings) foreach (var p in Kitchen.MakePieces(id, g, 3, 90)) { if (crack) Cook.CrackEgg(p, .3); Cook.AddToBowl(p); }
                foreach (var (id, g) in sc.seas) { S.InvAdd(id, 1000, 2, 100); Cook.AddSeasoning(id, g, "bowl", null); }
                Eq($"ボウル {sc.name} 入れた直後", BS(), BJ(want[wi++]));
                for (int i = 0; i < sc.n; i++) { Cook.BowlMix(sc.drev, sc.sp, sc.kn); if (i == 4) Eq($"ボウル {sc.name} 5回混ぜた", BS(), BJ(want[wi++])); }
                Eq($"ボウル {sc.name} 混ぜ終わり", BS(), BJ(want[wi++]));
                var back = Cook.BowlFrom(Json.Parse(Cook.BowlJson(S.bowl))); var keep = S.bowl; S.bowl = back; string bb2 = BS(); S.bowl = keep;
                Eq($"ボウル {sc.name} セーブして読みもどし", bb2, BS());
                nb++;
            }
            Console.WriteLine($"ボウルで混ぜる手順 {nb} 通りをくらべました");
        }
        // 鍋
        {
            string R(double v) => Math.Round(v, 3).ToString(System.Globalization.CultureInfo.InvariantCulture);
            string Cs(System.Collections.Generic.Dictionary<string, double> c) => string.Join(" ", c.Keys.OrderBy(k => k, StringComparer.Ordinal).Select(k => k + ":" + R(c[k])));
            string QP(Piece p) => string.Join("/", new[] { p.ing, p.form, R(p.w), R(p.core), R(p.maxCore), R(p.soft), R(p.moist), R(p.brB), R(p.brT), R(p.coat), R(p.crisp), R(p.ex), R(p.absorb), R(p.cookR), p.riceQ == null ? "null" : R(p.riceQ.Value), R(p.rinsed), string.Join(",", p.ext.Select(R)), Cs(p.comp) });
            string QS() { var Q = S.pot; return string.Join("|", Q.pieces.Select(QP)) + "#" + string.Join("/", new[] { R(Q.T), R(Q.pool.w), R(Q.pool.water), R(Q.oil), Q.boilMode, R(Q.scorch), string.Join(",", Q.pool.ext.Select(R)), Cs(Q.pool.comp) }); }
            void Run(int n) { for (int i = 0; i < n; i++) { Cook.PotStep(.25); Cook.RiceStep(.25); S.kt += .25; } }
            void Seas(string id, double g) { S.InvAdd(id, 2000, 2, 100); Cook.AddSeasoning(id, g, "pot", null); }
            var potExp = J.G(exp, "pot"); int nq = 0;
            void Cmp(string name, int i, string got) { var w = J.L(J.G(potExp, name)); Eq($"鍋 {name} #{i}", got, w.Count > i ? J.Str(w[i]) : "(なし)"); nq++; }
            void Fresh() { S.pot = new PotState(); S.bowl = new BowlState(); S.kt = 0; }
            Fresh(); S.pot.heat = 10; Seas("water", 1000); Seas("salt", 10); Run(1200);
            foreach (var p in Kitchen.MakePieces("potato", 150, 3, 90)) Cook.AddToPot(p);
            Cmp("potato", 0, QS()); Run(1200); Cmp("potato", 1, QS()); Run(1200); Cmp("potato", 2, QS());
            Fresh(); S.pot.heat = 10; Seas("water", 1000); Seas("salt", 10); Run(1200);
            foreach (var p in Kitchen.MakePieces("pasta", 100, 3, 90)) Cook.AddToPot(p);
            Cmp("pasta", 0, QS()); Run(800); Cmp("pasta", 1, QS()); Run(800); Cmp("pasta", 2, QS());
            Fresh(); S.pot.heat = 7; Seas("oil", 500); Run(1600);
            foreach (var p in Kitchen.MakePieces("chicken", 100, 3, 90)) Cook.AddToPot(p);
            Seas("katakuri", 10);
            Cmp("fry", 0, QS()); Run(300); Cmp("fry", 1, QS()); Run(300); Cmp("fry", 2, QS());
            Fresh();
            foreach (var p in Kitchen.MakePieces("kome", 150, 3, 90)) Cook.AddToBowl(p);
            S.InvAdd("water", 2000, 2, 100); Cook.AddSeasoning("water", 300, "bowl", null);
            for (int i = 0; i < 30; i++) Cook.BowlMix(.1, .2, false);
            var kp = S.bowl.pieces.First(p => p.ing == "kome"); S.bowl = new BowlState();
            Cook.AddToPot(kp); Seas("water", 200); S.pot.lid = true; S.pot.heat = 7;
            Cmp("rice", 0, QS()); Run(2000); Cmp("rice", 1, QS()); Run(2000); Cmp("rice", 2, QS()); S.pot.heat = 0; Run(2000); Cmp("rice", 3, QS());
            var back = Cook.PotFrom(Json.Parse(Cook.PotJson(S.pot))); var keepQ = S.pot; string a1 = QS(); S.pot = back; string a2 = QS(); S.pot = keepQ;
            Eq("鍋 セーブして読みもどし", a2, a1);
            Console.WriteLine($"鍋の様子 {nq} 回分をくらべました");
        }
        // 皿
        {
            string R(double v) => Math.Round(v, 3).ToString(System.Globalization.CultureInfo.InvariantCulture);
            string LS() { var L = S.plate; return string.Join("|", L.pieces.Select(p => string.Join("/", p.ing, R(p.w), R(p.core), R(p.mxT), R(p.mxB)))) + "#" + R(L.pool.w) + "#" + R(L.pool.water) + "#" + R(L.pool.T) + "#" + string.Join(" ", L.pool.comp.Keys.OrderBy(k => k, StringComparer.Ordinal).Select(k => k + ":" + R(L.pool.comp[k]))) + "#" + R(Cook.DishTemp(L)); }
            var want = J.L(J.G(exp, "plate")); int wi = 0;
            void C(string n) => Eq("皿 " + n, LS(), want.Count > wi ? J.Str(want[wi++]) : "(なし)");
            S.pan = new PanState(); S.pot = new PotState(); S.plate = new PlateState(); S.kt = 0; S.panTool = "nonstick";
            { var P = S.pan; P.heat = 7; for (int i = 0; i < 240; i++) Cook.PanStep(.25); P.fats["oil"] = 8; foreach (var p in Kitchen.MakePieces("beef", 200, 3, 90)) Cook.AddToPan(p); for (int i = 0; i < 400; i++) Cook.PanStep(.25); S.InvAdd("soy", 500, 2, 100); Cook.AddSeasoning("soy", 6, "pan", null); for (int i = 0; i < 40; i++) Cook.PanStep(.25); }
            Cook.PanToPlate(null); C("フライパンから盛った直後"); for (int i = 0; i < 480; i++) Cook.PlateStep(.25); C("2分後");
            S.pan = new PanState(); S.pot = new PotState(); S.plate = new PlateState(); S.kt = 0;
            { var Q = S.pot; Q.heat = 10; S.InvAdd("water", 2000, 2, 100); Cook.AddSeasoning("water", 600, "pot", null); S.InvAdd("consomme", 100, 2, 100); Cook.AddSeasoning("consomme", 5, "pot", null); for (int i = 0; i < 1200; i++) Cook.PotStep(.25); foreach (var p in Kitchen.MakePieces("potato", 150, 3, 90)) Cook.AddToPot(p); for (int i = 0; i < 1600; i++) Cook.PotStep(.25);
              S.plate.type = "deep"; double tot = Q.pool.w + Q.pieces.Sum(p => p.w); Cook.Ladle(tot, true); }
            C("鍋から全部盛った直後"); for (int i = 0; i < 480; i++) Cook.PlateStep(.25); C("鍋 2分後");
            var back = Cook.PlateFrom(Json.Parse(Cook.PlateJson(S.plate))); var keep = S.plate; string a1 = LS(); S.plate = back; string a2 = LS(); S.plate = keep;
            Eq("皿 セーブして読みもどし", a2, a1);
            Console.WriteLine("皿に盛る・さめる をくらべました");
        }

        {
            // 評価
            string R(double v) => (Math.Floor(v * 1000 + .5) / 1000).ToString(System.Globalization.CultureInfo.InvariantCulture);
            var wantE = J.G(exp, "eval");
            string Ev() { var L = S.plate; for (int i = 0; i < L.pieces.Count; i++) { var p = L.pieces[i]; p.x = (i % 3 - 1) * 40; p.y = Math.Floor(i / 3.0) * 30 - 20; p.rot = 0; }
                var e = Eval.Evaluate(L.pieces, L.pool, L);
                return string.Join("#", e.total, R(e.taste), R(e.texture), R(e.aroma), R(e.look), R(e.tech), R(e.creat), e.cls, e.match, R(e.matchScore), e.name, string.Join("、", e.notes), string.Join("／", e.unsafeL), R(e.temp), R(e.cost), string.Join(",", e.c.Select(R))); }
            void Ev0() { S.pan = new PanState(); S.pot = new PotState(); S.plate = new PlateState(); S.bowl = new BowlState(); S.kt = 0; S.panTool = "nonstick"; S.hotLog.Clear(); S.seasonEv.Clear(); S.board.Clear(); }
            void Pans(int n) { for (int i = 0; i < n; i++) Cook.PanStep(.25); }
            void Sea(string id, double g, string st) { S.InvAdd(id, 2000, 2, 100); Cook.AddSeasoning(id, g, st, null); }
            void CE(string n) => Eq("評価 " + n, Ev(), J.Str(J.G(wantE, n)));
            foreach (var k in S.skills.Keys.ToList()) S.skills[k] = 0;   // 評価は腕前Lv1でそろえる（browser.js と同じ）
            Ev0(); { var P = S.pan; P.heat = 7; Pans(240); P.fats["oil"] = 8; foreach (var p in Kitchen.MakePieces("beef", 200, 3, 90)) Cook.AddToPan(p); Sea("salt", 1.5, "pan"); Pans(400); foreach (var p in P.pieces) Cook.Flip(p); Pans(300); Sea("soy", 6, "pan"); Pans(40); } Cook.PanToPlate(null); CE("steak");
            Ev0(); { var P = S.pan; P.heat = 5; Pans(240); P.fats["butter"] = 10; Pans(40); var ps = Kitchen.MakePieces("egg", 60, 3, 90); Cook.CrackEgg(ps[0], .3); foreach (var p in ps) Cook.AddToPan(p); Pans(300); } Cook.PanToPlate(null); Sea("salt", .5, "plate"); CE("egg");
            Ev0(); { var Q = S.pot; Q.heat = 10; Sea("water", 600, "pot"); Sea("consomme", 5, "pot"); for (int i = 0; i < 1200; i++) Cook.PotStep(.25); foreach (var p in Kitchen.MakePieces("potato", 150, 3, 90)) Cook.AddToPot(p); for (int i = 0; i < 1600; i++) Cook.PotStep(.25); Sea("salt", 2, "pot"); for (int i = 0; i < 40; i++) Cook.PotStep(.25);
              S.plate.type = "deep"; double tot = Q.pool.w + Q.pieces.Sum(p => p.w); Cook.Ladle(tot, true); } CE("soup");
            Ev0(); { foreach (var id in new[] { "cabbage", "tomato" }) foreach (var p in Kitchen.MakePieces(id, id == "cabbage" ? 200 : 1, 3, 90)) { p.washed = true; Cook.AddToPlate(p); } Sea("oliveoil", 10, "plate"); Sea("salt", 1, "plate"); } CE("salad");
            Ev0(); { var P = S.pan; P.heat = 8; Pans(240); P.fats["oil"] = 5; Pans(40); foreach (var p in Kitchen.MakePieces("b_tongue", 150, 3, 90)) Cook.AddToPan(p); Sea("salt", .8, "pan"); Pans(240); foreach (var p in P.pieces) Cook.Flip(p); Pans(200); } Cook.PanToPlate(null); CE("tongue");
            Ev0(); { foreach (var p in Kitchen.MakePieces("mince", 200, 3, 90)) Cook.AddToBowl(p); Sea("salt", 2, "bowl"); Sea("pepper", .5, "bowl"); for (int i = 0; i < 40; i++) Cook.BowlMix(.05, .2, true);
              var m = S.bowl.pieces[0]; S.bowl.pieces.Clear(); var P = S.pan; P.heat = 6; Pans(240); P.fats["oil"] = 6; Pans(40); Cook.AddToPan(m); Pans(800); foreach (var p in P.pieces) Cook.Flip(p); Pans(800); } Cook.PanToPlate(null); CE("hamburg");
            Ev0(); { foreach (var p in Kitchen.MakePieces("salmon", 100, 3, 90)) Cook.AddToPlate(p); } CE("rawsalmon");
            Ev0(); { var P = S.pan; P.heat = 7; Pans(240); P.fats["oil"] = 6; Pans(40); foreach (var p in Kitchen.MakePieces("mince", 60, 3, 90)) Cook.AddToPan(p); Pans(300); Sea("doubanjiang", 5, "pan"); foreach (var p in Kitchen.MakePieces("tofu", 150, 3, 90)) Cook.AddToPan(p); Pans(400); } S.plate.type = "deep"; Cook.PanToPlate(null); CE("mapo");
            Ev0(); { Sea("shiratama", 60, "bowl"); Sea("water", 15, "bowl"); for (int i = 0; i < 60; i++) Cook.BowlMix(.3, .2, true); var m = S.bowl.pieces[0]; S.bowl.pieces.Clear(); var Q = S.pot; Q.heat = 8; Sea("water", 500, "pot"); Cook.AddToPot(m); for (int i = 0; i < 1200; i++) Cook.PotStep(.25);
              foreach (var p in Q.pieces.ToList()) { Q.pieces.Remove(p); Cook.AddToPlate(p); } Sea("soy", 6, "plate"); Sea("sugar", 10, "plate"); } CE("mitarashi"); S.plate.decoPipe = true; S.plate.decoTop = 1; S.plate.decoDust = true; CE("mitarashiDeco");
            foreach (var (nm, fl, mk) in new[] { ("crepe", 30.0, 50.0), ("pancake", 60.0, 50.0) })
            {
                Ev0(); { var ps = Kitchen.MakePieces("egg", 60, 3, 90); Cook.CrackEgg(ps[0], .3); foreach (var p in ps) Cook.AddToBowl(p); Sea("flour", fl, "bowl"); Sea("milk", mk, "bowl"); Sea("sugar", 8, "bowl"); for (int i = 0; i < 60; i++) Cook.BowlMix(.3, .5, false);
                  var m = S.bowl.pieces.First(q => q.look == "mix"); S.bowl.pieces.Clear(); var P = S.pan; P.heat = 5; Pans(240); P.fats["butter"] = 5; Pans(40); Cook.AddToPan(m); Pans(500); foreach (var p in P.pieces) Cook.Flip(p); Pans(400); } Cook.PanToPlate(null); CE(nm);
            }
            Console.WriteLine("料理の評価（8品・スイーツ・クレープ／パンケーキ）をくらべました");
            {   // スイーツのレシピ判定・まな板に置けない食材
                string[] ids = { "macaron", "choux", "rollcake", "muffin", "fruittart", "montblanc", "mitarashi", "dorayaki", "ichigodaifuku", "warabimochi", "ohagi", "matchayokan", "cookie", "sponge", "shortcake", "meringue", "pancake", "crepe", "pudding", "cheesetart", "roll", "anpan", "melonpan", "croissant", "shokupan", "sausagebread", "chocobread", "currypan" };
                var parts = new List<string>();
                foreach (var id in ids)
                {
                    var r = Db.RecipeOf[id]; var f = new Features();
                    foreach (var nd in r.need) { var i = nd.ids[0]; f.ingG[i] = nd.g; if (!string.IsNullOrEmpty(nd.m)) f.meth[i] = new HashSet<string> { nd.m.Split('|')[0] }; }
                    f.airMax = .8; f.tempered = true; f.proofMax = .8; f.glutenMax = .8; var m = Eval.MatchRecipe(f); parts.Add(id + ">" + m.r.id + ":" + R(m.s));
                }
                Eq("スイーツのレシピ判定", string.Join(" ", parts), J.Str(J.G(exp, "sweetMatch")));
                Eq("まな板に置けない食材", string.Join(",", Db.Ing.Keys.Where(IngFit.NoBoard).OrderBy(k => k, StringComparer.Ordinal)), J.Str(J.G(exp, "noBoard")));
                Console.WriteLine("スイーツのレシピ判定（20品）・まな板に置けない食材をくらべました");
            }
            // オーブン
            var wantO = J.G(exp, "oven");
            string OS() { var O = S.oven; return R(O.T) + "#" + string.Join("|", O.pieces.Select(p => string.Join("/", p.ing, R(p.w), R(p.core), R(p.maxCore), R(p.brB), R(p.brT), R(p.moist), R(p.proof), R(p.spring), p.baked ? "true" : "false", p.melted ? "true" : "false"))); }
            void Sim(int n) { for (int i = 0; i < n; i++) Cook.Simulate(.25); }
            void CO(string n, int i, string v) => Eq($"オーブン {n} {i}", v, J.Str(J.L(J.G(wantO, n))[i]));
            Ev0(); S.oven = new OvenState(); { var O = S.oven; O.set = 200; O.on = true; Sim(1200); foreach (var p in Kitchen.MakePieces("beef", 300, 3, 90)) Cook.AddToOven(p); CO("beef", 0, OS()); Sim(1200); CO("beef", 1, OS()); Sim(1200); CO("beef", 2, OS());
              foreach (var p in O.pieces.ToList()) { O.pieces.Remove(p); Cook.AddToPlate(p); } Eq("オーブン 評価 ローストビーフ", Ev(), J.Str(J.G(wantO, "beefEval"))); }
            Ev0(); S.oven = new OvenState(); { foreach (var p in Kitchen.MakePieces("bflour", 200, 3, 90)) Cook.AddToBowl(p); Sea("water", 130, "bowl"); Sea("yeast", 3, "bowl"); Sea("salt", 3, "bowl"); for (int i = 0; i < 60; i++) Cook.BowlMix(.05, .2, true);
              var m = S.bowl.pieces[0]; S.bowl.pieces.Clear(); m.core = 28; S.board.Add(m); m.x = 0; m.y = 0; Sim(4800); CO("bread", 0, "proof " + R(m.proof) + " " + R(m.core) + " " + R(m.elastic));
              S.board.Clear(); var O = S.oven; O.set = 190; O.on = true; Sim(1200); Cook.AddToOven(m); Sim(2000); CO("bread", 1, OS());
              O.pieces.Clear(); Cook.AddToPlate(m); Eq("オーブン 評価 パン", Ev(), J.Str(J.G(wantO, "breadEval"))); }
            Ev0(); S.oven = new OvenState(); { var O = S.oven; O.set = 220; O.on = true; Sim(1000); foreach (var id in new[] { "potato", "cheese" }) foreach (var p in Kitchen.MakePieces(id, id == "potato" ? 1 : 30, 3, 90)) Cook.AddToOven(p); Sim(1600); CO("cheese", 0, OS()); }
            var ob = Cook.OvenFrom(Json.Parse(Cook.OvenJson(S.oven))); var keepO = S.oven; string o1 = OS(); S.oven = ob; string o2 = OS(); S.oven = keepO; Eq("オーブン セーブして読みもどし", o2, o1);
            Console.WriteLine("オーブン（ローストビーフ・パン・チーズ）をくらべました");
            // レシピ保存・工程の記録
            S.log.Clear(); S.LogStep("卵を割る"); S.LogStep("卵を割る"); S.LogStep("卵を割る"); S.LogStep("皿に盛る");
            Eq("工程 まとめ", string.Join("/", S.log), "卵を割る（×3）/皿に盛る");
            var mr = new MyRecipe { uid = 5, name = "テスト\"料理", cls = "定番料理", match = "steak", score = 77, day = 3, plateType = "round", taste = 20.5, cost = 812, W = 260 };
            mr.ings.Add(("beef", 200)); mr.ings.Add(("salt", 1.5)); mr.steps.AddRange(S.log); mr.cuts.Add(("牛肉", "角切り")); mr.seasonings.Add(new SeasonEv { id = "salt", g = 1.5, st = "pan", T = 180, when = "during" });
            string j1 = mr.ToJson(), j2 = MyRecipe.FromJson(Json.Parse(j1)).ToJson(); Eq("レシピ セーブして読みもどし", j2, j1);
            Console.WriteLine("レシピ保存と工程の記録をたしかめました");
            // 寿司
            var wantSu = J.G(exp, "sushi");
            void CS(string n, string v) => Eq($"寿司 {n}", v, J.Str(J.G(wantSu, n)));
            Piece Shari0(double g) { var sh = Kitchen.MakePieces("rice", g, 3, 90)[0]; sh.comp["vinegar"] = g * .08; sh.w += g * .08; sh.riceQ = .85; sh.core = 30; sh.x = 0; sh.y = 0; S.sushi.pieces.Add(sh); return sh; }
            Piece Neta(string id, double g, double th) { var p = Kitchen.MakePieces(id, g, 3, 95)[0]; p.dims = new[] { 40, 20, th }; p.fw = 40; p.fh = 20; S.sushi.pieces.Add(p); return p; }
            void ToPlateS() { foreach (var p in S.sushi.pieces.Where(q => q.sushi != null && q.sushi.stage != "ball" && q.sushi.stage != "rolling" && q.sushi.stage != "log").ToList()) { S.sushi.pieces.Remove(p); Cook.AddToPlate(p); } }
            string SuSnap() => string.Join("|", S.plate.pieces.Select(p => string.Join("/", Kitchen.PieceName(p), R(p.w), p.sushi.stage, R(p.sushi.dens), p.sushi.taps, R(p.sushi.topG), R(p.sushi.aburi), R(p.sushi.tight), R(p.sushi.cutQ), R(p.brT))));
            void Su0() { Ev0(); S.sushi = new SushiState(); S.spec.Clear(); S.skills["knife"] = 0; S.sharp = 80; }
            Su0(); { var sh = Shari0(150); var bb = SushiCook.TakeShari(sh, 18, 2); var sb1 = bb[0]; var sb2 = bb[1]; sb1.sushi.dens = .6; sb1.sushi.taps = 5; sb2.sushi.dens = .3; sb2.sushi.taps = 2;
              var stn = Neta("tuna", 15, 7); SushiCook.MakeSushi("nigiri", new List<Piece> { sb1, stn }); var sa = Neta("salmon", 16, 6); SushiCook.MakeSushi("nigiri", new List<Piece> { sb2, sa }); SushiCook.Aburi(new List<Piece> { sb2 }); SushiCook.Aburi(new List<Piece> { sb2 });
              CS("leftover", R(sh.w) + "/" + sh.n); ToPlateS(); CS("nigiri", SuSnap()); CS("nigiriEval", Ev()); }
            Su0(); { var sh = Shari0(120); var nori = Kitchen.MakePieces("nori", 3, 3, 95)[0]; S.sushi.pieces.Add(nori); var ky = Neta("kyuri", 20, 8); var roll = SushiCook.StartRoll(new List<Piece> { sh, nori, ky });
              for (int i = 0; i < 3; i++) SushiCook.RollSwipe(roll, 40, 1000);
              SushiCook.CutRoll(roll, 6); foreach (var q in S.sushi.pieces) { q.x = 0; q.y = 0; }
              ToPlateS(); CS("maki", SuSnap()); CS("makiEval", Ev()); }
            Su0(); { var sh = Shari0(80); var sa = Neta("salmon", 30, 5); SushiCook.MakeOshi(new List<Piece> { sh, sa }); ToPlateS(); CS("oshi", SuSnap()); CS("oshiEval", Ev()); }
            var sj = Kitchen.ToJson(S.plate.pieces[0]); Eq("寿司 セーブして読みもどし", Kitchen.ToJson(Kitchen.FromJson(Json.Parse(sj))).Replace("\"id\":" + S.plate.pieces[0].id, ""), sj.Replace("\"id\":" + S.plate.pieces[0].id, ""));
            Console.WriteLine("寿司（握り・炙り・細巻き・押し寿司）をくらべました");
            // 点心・手打ち麺
            var wantD = J.G(exp, "dough");
            void CD(string n, string v) => Eq($"点心・麺 {n}", v, J.Str(J.G(wantD, n)));
            string DSnap(IEnumerable<Piece> L) => string.Join("|", L.Select(p => string.Join("/", Kitchen.PieceName(p), R(p.w), R(p.core), R(p.maxCore), R(p.soft), R(p.brB), R(p.brT), R(p.koshi), R(p.even ?? -1), p.n, p.dump != null ? string.Join(":", p.dump.type, R(p.dump.fill), R(p.dump.wrap), p.dump.pleats, R(p.dump.seal), p.dump.burst ? "true" : "false") : "")));
            Ev0(); S.spec.Clear();
            { foreach (var p in Kitchen.MakePieces("flour", 100, 3, 90)) Cook.AddToBowl(p); Sea("water", 45, "bowl"); Sea("salt", 1, "bowl"); for (int i = 0; i < 60; i++) Cook.BowlMix(.05, .2, true);
              var m = S.bowl.pieces[0]; S.bowl.pieces.Clear(); m.x = 0; m.y = 0; S.board.Add(m); for (int i = 0; i < 500; i++) Cook.Simulate(2);
              CD("rest", R(m.restT) + " " + R(m.elastic) + " " + (Cook.IsDough(m) ? "true" : "false"));
              DumpCook.RollDough(m); m.even = .7; CD("sheet", string.Join("/", Kitchen.PieceName(m), R(m.fw), R(m.w), R(m.dims[2])));
              var q = DumpCook.Noodle(m, 4); CD("noodle", DSnap(new[] { q }));
              S.board.Clear(); Sea("water", 1200, "pot"); S.pot.heat = 9; for (int i = 0; i < 1200; i++) Cook.Simulate(.5); Cook.AddToPot(q); for (int i = 0; i < 400; i++) Cook.Simulate(.5);
              CD("boiled", DSnap(S.pot.pieces)); foreach (var x in S.pot.pieces.ToList()) { S.pot.pieces.Remove(x); Cook.AddToPlate(x); } CD("noodleEval", Ev()); }
            Ev0(); S.spec.Clear();
            { var wraps = new List<Piece>(); for (int i = 0; i < 4; i++) { var w = Kitchen.MakePieces("gyozakawa", 6, 3, 95)[0]; w.x = i * 30; w.y = 0; S.board.Add(w); wraps.Add(w); }
              var mince = Kitchen.MakePieces("mince", 60, 3, 95)[0]; mince.x = 0; mince.y = 50; S.board.Add(mince);
              var made = DumpCook.Make("board", new List<Piece>(wraps) { mince }, "gyoza", 12);
              foreach (var q in made) for (int k = 0; k < (q == made[0] ? 3 : 6); k++) DumpCook.Pleat(q);
              CD("wrapped", DSnap(S.board));
              S.board.Clear(); var P = S.pan; P.heat = 6; Pans(200); P.fats["oil"] = 6; foreach (var q in made.Skip(1)) Cook.AddToPan(q); for (int i = 0; i < 2400; i++) Cook.Simulate(.25);
              CD("fried", DSnap(P.pieces)); foreach (var x in P.pieces.ToList()) { P.pieces.Remove(x); Cook.AddToPlate(x); } CD("gyozaEval", Ev()); }
            Console.WriteLine("点心・手打ち麺（麺を打って茹でる・焼き餃子）をくらべました");
            // 中華鍋・発酵器・豆腐
            var wantW = J.G(exp, "wok");
            void CW(string n, string v) => Eq($"中華鍋など {n}", v, J.Str(J.G(wantW, n)));
            Ev0(); S.spec.Clear(); S.layoutOwned.Clear(); S.layoutOwned.Add("proofer");
            { foreach (var p in Kitchen.MakePieces("bflour", 200, 3, 90)) Cook.AddToBowl(p); Sea("water", 130, "bowl"); Sea("yeast", 3, "bowl"); for (int i = 0; i < 30; i++) Cook.BowlMix(.05, .2, true);
              S.bowl.proofer = true; for (int i = 0; i < 600; i++) Cook.Simulate(2); var m = S.bowl.pieces[0]; CW("proofer", R(m.core) + " " + R(m.proof)); }
            Ev0(); S.spec.Clear();
            { foreach (var p in Kitchen.MakePieces("tofu", 150, 3, 90)) Cook.AddToPot(p); for (int i = 0; i < 3; i++) Cook.PotStir(1); CW("tofu", string.Join(",", S.pot.pieces.Select(p => R(p.broken))));
              foreach (var x in S.pot.pieces.ToList()) { S.pot.pieces.Remove(x); Cook.AddToPlate(x); } CW("tofuEval", Ev()); }
            Ev0(); S.spec.Clear(); S.panTool = "wok";
            { var P = S.pan; P.heat = 9; Pans(600); P.fats["oil"] = 10; foreach (var p in Kitchen.MakePieces("cabbage", 100, 3, 90)) Cook.AddToPan(p); for (int i = 0; i < 400; i++) Cook.Simulate(.25);
              CW("heat", R(P.T) + " " + R(S.spec.TryGetValue("wokheat", out var wh) ? wh : 0) + " " + string.Join(",", P.pieces.Select(p => R(p.core) + "/" + R(p.brB)))); }
            // レストランで提供
            foreach (var x in S.pan.pieces.ToList()) { S.pan.pieces.Remove(x); Cook.AddToPlate(x); }
            S.rest = new RestState { open = true }; S.rep = 2.5; S.money = 0;
            { var rc = new MyRecipe { uid = 999, name = "テスト炒め", cost = 100 }; rc.ings.Add(("cabbage", 100)); rc.ings.Add(("tofu", 50)); S.recipes.Insert(0, rc); }
            { var L = S.plate; var res = new List<string>(); double now = 1e6; for (int i = 0; i < L.pieces.Count; i++) { var p = L.pieces[i]; p.x = (i % 3 - 1) * 40; p.y = Math.Floor(i / 3.0) * 30 - 20; p.rot = 0; }
              Dictionary<string, double> Pf(params (string, double)[] a) => a.ToDictionary(t => t.Item1, t => t.Item2);
              var cs = new[] { new Customer { name = "A", order = new Order { type = "req", q = 1, price = 1100 } }, new Customer { name = "B", pref = Pf(("spicy", .7)), order = new Order { type = "ing", id = "cabbage", price = 1000 } },
                new Customer { name = "ミオ", cid = "mio", pref = Pf(("veg", 1), ("rich", -.3)), order = new Order { type = "menu", rid = 999, name = "テスト炒め", price = 900 } }, new Customer { name = "黒川", cid = "kurokawa", vip = true, pref = Pf(("strict", 1)), order = new Order { type = "req", q = 2, price = 2400 } },
                new Customer { name = "C", pref = Pf(("portion", 380), ("soft", 1), ("salty", -.4)), order = new Order { type = "req", q = 9, price = 1100 } } };
              foreach (var c in cs) { c.arrive = now; c.patience = 1e9; S.rest.cust.Add(c); var ev = Eval.Evaluate(L.pieces, L.pool, L); Rest.Serve(S, c, ev, now); res.Add(S.money + "/" + R(S.rep)); }
              var wantR = J.G(exp, "rest");
              Eq("レストラン 提供", string.Join(",", res), J.Str(J.G(wantR, "serve")));
              Eq("レストラン 常連", string.Join(",", S.rest.regulars.Select(kv => kv.Key + ":" + kv.Value.visits + ":" + R(kv.Value.aff) + ":" + string.Join("|", kv.Value.hist.Select(h => h.sat)))), J.Str(J.G(wantR, "reg")));
              Eq("レストラン 本日", S.rest.daySales + "/" + S.rest.dayCount + "/" + S.rest.total, J.Str(J.G(wantR, "day")));
              var back = Rest.FromJson(Json.Parse(Rest.ToJson(S.rest))); Eq("レストラン 保存", Rest.ToJson(back), Rest.ToJson(S.rest)); }
            S.recipes.RemoveAt(0); S.rest = new RestState();
            Console.WriteLine("レストランの提供（注文への適合・好み・お会計・評判・常連）をくらべました");
            // スタッフ（同じ乱数で）
            {
                var wStf = J.G(exp, "staff"); long seed = 12345; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                S.staff.Clear(); S.applicants.Clear();   // 名前のかぶりよけが同じになるように
                var st = new[] { "ad", "school", "scout" }.Select((k, i) => { var a = StaffSys.MakeApplicant(S, k); a.id = 11 + i; return a; }).ToList();
                Eq("スタッフ 応募者", string.Join(",", st.Select(a => string.Join("/", a.name, a.age, string.Join(":", StaffSys.Keys.Select(k => a.sk[k])), R(a.growth), a.trait, a.wage, a.hope))), J.Str(J.G(wStf, "app")));
                foreach (var a in st) StaffSys.HrInit(a);
                string Sh(Staff a) => string.Join(" ", a.shift.Select(x => x == null ? "休" : x[0] + "-" + x[1]));
                Eq("スタッフ 人事", string.Join(",", st.Select(a => string.Join("/", a.payRate, a.track, a.want, Sh(a), StaffSys.DayPay(a, 9.5), StaffSys.WantPay(a), R(StaffSys.PaySat(a))))), J.Str(J.G(wStf, "hr")));
                Eq("スタッフ 相性", R(StaffSys.Compat(st[0], st[1])) + "/" + R(StaffSys.Compat(st[2], st[1])), J.Str(J.G(wStf, "cp")));
                S.staff = st; S.inv.Clear(); S.money = 100000; S.rep = 3; S.rest = new RestState(); S.rest.menu.Add(new RestMenu { rid = 777, name = "テスト", price = 900, cost = 200 });
                var rc = new MyRecipe { uid = 777, name = "テスト", score = 70, cost = 200 }; rc.ings.Add(("cabbage", 150)); rc.ings.Add(("salt", 1)); S.recipes.Insert(0, rc);
                S.restAuto = new RestAutoState { autoBuy = true }; int day0 = S.day; S.day = (int)J.D(wStf, "day"); S.hrToday.Clear(); S.hrTodayDay = S.day; foreach (var a in st) S.hrToday[a.id] = new Att();
                st[1].title = "料理長"; st[2].track = "hall";
                Eq("スタッフ 曜日と天気", Rest.Weekday(S) + "/" + S.Weather, J.D(wStf, "wd") + "/" + J.Str(J.G(wStf, "wthr")));
                var sim = typeof(StaffSys).GetMethod("SimHour", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static);
                sim.Invoke(null, new object[] { S, 720 }); sim.Invoke(null, new object[] { S, 900 });
                var A = S.restAuto; var iss = new List<string>(); if (A.issIng > 0) iss.Add($"\"ing\":{A.issIng}"); if (A.issStaff > 0) iss.Add($"\"staff\":{A.issStaff}"); if (A.issBusy > 0) iss.Add($"\"busy\":{A.issBusy}");
                int moneyB = int.Parse(J.Str(J.G(wStf, "sim")).Split('/')[0]); if (Math.Abs(S.money - moneyB) > 2) Eq("スタッフ 自動営業 所持金", S.money.ToString(), moneyB.ToString());   // ブラウザ版は仕入れ代の1円未満も持つので、少しだけずれてよい
                Eq("スタッフ 自動営業", string.Join("/", "-", S.rest.daySales, S.rest.dayCount, R(S.rep), "{" + string.Join(",", iss) + "}", string.Join(";", st.Select(a => a.served + ":" + R(a.eval) + ":" + R(a.Mastery(777))))), string.Join("/", new[] { "-" }.Concat(J.Str(J.G(wStf, "sim")).Split('/').Skip(1))));
                StaffSys.AutoShift(S); Eq("スタッフ シフト自動作成", string.Join(",", st.Select(Sh)), J.Str(J.G(wStf, "ash")));
                {
                    var b = new Branch { id = "st9", name = "2号店", menu = S.rest.menu.Select(Ser.Clone).ToList() }; S.branches.Add(b);
                    st[0].store = "st9"; st[1].store = "st9"; st[1].title = "店長"; int m1 = S.money;
                    var simB = typeof(StaffSys).GetMethod("SimBranchHour", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static);
                    foreach (var mm in new[] { 720, 1140, 1000 }) simB.Invoke(null, new object[] { S, b, mm });
                    StaffSys.AutoShift(S, "st9");
                    Eq("スタッフ 支店の自動営業", string.Join("/", S.money - m1, R(b.daySales), b.dayCount, R(b.rep), b.issBusy, b.issStaff, R(b.qsum), b.qn, R(b.total), string.Join(";", st.Select(a => a.served + ":" + R(a.eval))), string.Join(",", st.Select(Sh))), J.Str(J.G(wStf, "branch")));
                    S.branches.Clear(); foreach (var a in st) a.store = "main"; S.biz = null;
                }
                S.day = day0; S.staff.Clear(); S.recipes.RemoveAt(0); S.rest = new RestState(); Rest.Random01 = old01;
                Console.WriteLine("スタッフ（応募者・人事・給与・相性・自動営業・シフト）をくらべました");
            }
            // カフェ・バー
            {
                var wC = J.G(exp, "cafe"); S.spec.Clear(); S.cafe = new CafeState(); var c = S.cafe;
                string DEv(Drink d) { var e = Cafe.Evaluate(S, d); return string.Join("#", e.total, R(e.taste), R(e.texture), R(e.aroma), R(e.look), R(e.tech), R(e.creat), e.cls, e.match, e.name, R(d.ml), R(d.T), d.info, R(e.cost), string.Join(",", e.c.Select(R))); }
                void CC(string n, string v) => Eq($"カフェ {n}", v, J.Str(J.G(wC, n)));
                c.mode = "coffee"; var co = c.co; co.roastG = 20; co.heat = 7; co.roasting = true;
                for (int i = 0; i < 1400; i++) { Cafe.Tick(c, .1, .1, false, false); if (i % 30 == 0) Cafe.Gesture(c, .05, false, .5); }
                Cafe.Act(S, c, "roast"); CC("beans", R(c.co.beans.g) + "/" + R(c.co.beans.roast) + "/" + R(c.co.beans.even));
                c.co.grind = 4; for (int i = 0; i < 200 && c.co.ground == null; i++) Cafe.Gesture(c, .1, false, i % 3 != 0 ? 1 : 1.5);
                CC("ground", R(c.co.ground.g) + "/" + R(c.co.ground.fines));
                c.co.stage = "brew"; c.co.kettle = 92; for (int i = 0; i < 140; i++) Cafe.Tick(c, .1, .1, true, false); for (int i = 0; i < 1200; i++) Cafe.Tick(c, .1, .1, false, false);
                for (int i = 0; i < 20; i++) Cafe.Tick(c, .1, .1, true, false); for (int i = 0; i < 600; i++) Cafe.Tick(c, .1, .1, false, false);
                CC("coffee", DEv(Cafe.FinishCoffee(c)));
                c.mode = "tea"; var te = c.te; te.leaf = "tea_black"; te.g = 3; te.temp = 96; te.water = 200; te.t = 0; te.ex = 0; te.steeping = true; te.milk = 40;
                for (int i = 0; i < 1900; i++) { Cafe.Tick(c, .1, .1, false, false); if (i % 100 == 0) Cafe.Gesture(c, .1, false, .3); }
                CC("tea", DEv(Cafe.FinishTea(c)));
                c.mode = "bar"; c.bar = new BarState { comp = new Dictionary<string, double> { { "gin", 45 }, { "tonic", 90 }, { "lime", 25 } }, ice = 4 }; for (int i = 0; i < 20; i++) Cafe.Gesture(c, .2, false, .3); CC("gt", DEv(Cafe.FinishCocktail(c)));
                c.bar = new BarState { comp = new Dictionary<string, double> { { "rum", 45 }, { "lime", 20 }, { "sugar", 8 }, { "mint", 3 } }, ice = 4 }; for (int i = 0; i < 10; i++) Cafe.Gesture(c, .05, true, 1.5); CC("daiq", DEv(Cafe.FinishCocktail(c)));
                c.mode = "juice"; c.bl = new BlendState { comp = new Dictionary<string, double> { { "strawberry", 95 }, { "milk", 100 } }, ice = 3 }; for (int i = 0; i < 12; i++) Cafe.Gesture(c, .5, false, 1); CC("juice", DEv(Cafe.FinishJuice(c)));
                CC("spec", "{" + string.Join(",", S.spec.Select(kv => $"\"{kv.Key}\":{R(kv.Value)}")) + "}");
                var back = Cafe.FromJson(Json.Parse(Cafe.ToJson(c))); Eq("カフェ 保存", Cafe.ToJson(back), Cafe.ToJson(c));
                S.cafe = new CafeState(); Console.WriteLine("カフェ・バー（焙煎・粉砕・抽出・紅茶・カクテル・スムージーと評価）をくらべました");
            }
            // 料理コンテスト
            {
                long seed = 777; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                int m0 = S.money, w0 = S.wins; double rep0 = S.rep; bool own0 = S.restOwned; S.restOwned = true; S.rep = 2; var res = new List<string>();
                DishEval Mk(double ta, double tx, double ar, double lo, double te, double cr, string cls, double egg, double c0, double q)
                { var f = new Features(); if (egg > 0) f.ingG["egg"] = egg; return new DishEval { name = "テスト", cls = cls, taste = ta, texture = tx, aroma = ar, look = lo, tech = te, creat = cr, f = f, c = new[] { c0, 0, 0, 0, 0, 0, 0, 0.0 }, avgQ = q }; }
                var cases = new (string, DishEval)[] { ("home", Mk(25, 15, 11, 12, 10, 2, "定番料理", 0, .5, 3)), ("creative", Mk(22, 14, 10, 13, 11, 4.5, "定番料理", 0, .5, 3)), ("egg", Mk(27, 18, 12, 13, 13, 3, "アレンジ料理", 120, .3, 3)), ("luxury", Mk(28, 17, 13, 14, 14, 3, "定番料理", 0, .3, 4.6)) };
                foreach (var (id, ev) in cases) { S.contest = id; Contest.Judge(S, ev); res.Add($"{S.money - m0}/{S.wins - w0}/{R(S.rep)}"); }
                Eq("コンテスト", string.Join("|", res), J.Str(J.G(exp, "contest")));
                S.money = m0; S.wins = w0; S.rep = rep0; S.restOwned = own0; Rest.Random01 = old01; Console.WriteLine("料理コンテスト（審査・順位・賞金・評判）をくらべました");
            }
            // 農場・食材採集
            {
                long seed = 4242; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                int day0 = S.day, m0 = S.money, min0 = S.min; var inv0 = S.inv.ToList(); var spec0 = new Dictionary<string, double>(S.spec);
                S.money = 50000; S.farm = new FarmState(); var F = S.farm; var log = new List<string>();
                string Snap() => string.Join(",", F.plots.Select(p => p.crop != null ? $"{p.crop}:{R(p.grow)}:{R(p.care)}:{p.pest}" : "-"));
                string Lots(Func<Lot, bool> f) => string.Join("/", S.inv.Where(f).Select(l => l.id + R(l.amt) + "q" + l.q));
                S.day = 40; S.min = 540;
                Farm.Act(S, "plant", 0, "tomato"); Farm.Act(S, "plant", 1, "basil"); Farm.Act(S, "plant", 2, "carrot"); Farm.Act(S, "expand", 0); Farm.Act(S, "plant", 4, "strawberry");
                for (int d = 0; d < 9; d++)
                {
                    if (d % 3 != 2) Farm.Act(S, "waterall", 0); if (d == 1) Farm.Act(S, "fert", 0);
                    for (int i = 0; i < F.plots.Count; i++) if (F.plots[i].pest != 0 && d % 2 == 1) Farm.Act(S, "pest", i);
                    Farm.Day(S); S.day++; log.Add(Snap());
                    for (int i = 0; i < F.plots.Count; i++) { var p = F.plots[i]; if (p.crop != null && p.grow >= Farm.CropOf(p.crop).days) { Farm.Act(S, "harvest", i); log.Add("H" + i + ":" + Lots(l => Farm.CropOf(l.id) != null)); } }
                }
                log.Add(S.money.ToString()); log.Add(S.min.ToString()); log.Add(R(S.spec.TryGetValue("farm", out var fx) ? fx : 0));
                Eq("農場", string.Join("|", log), J.Str(J.G(exp, "farm")));
                S.forage = null; var fl = new List<string>();
                foreach (var loc in new[] { "mountain", "shore", "forest" })
                {
                    var sp = Farm.Spots(S, loc); fl.Add(string.Join(",", sp.Select(q => q.item ?? "-")));
                    foreach (var q in sp.Concat(new[] { sp[0] }).ToList()) Farm.Tap(S, loc, (q.x * 100 + 1) / 100, (q.y * 100 - 1) / 100);
                    Farm.Tap(S, loc, .02, .02);
                }
                var fg = new[] { "fukinoto", "shiitake", "basil", "mint", "wakame", "asari", "strawberry" };
                fl.Add(S.forage.stamina.ToString()); fl.Add(Lots(l => fg.Contains(l.id) && l.day == S.day));
                Eq("食材採集", string.Join("|", fl), J.Str(J.G(exp, "forage")));
                var fb = Farm.FarmFromJson(Json.Parse(Farm.ToJson(F))); Eq("農場 保存", Farm.ToJson(fb), Farm.ToJson(F));
                var gb = Farm.ForageFromJson(Json.Parse(Farm.ToJson(S.forage))); Eq("採集 保存", Farm.ToJson(gb), Farm.ToJson(S.forage));
                S.farm = new FarmState(); S.forage = null; S.day = day0; S.money = m0; S.min = min0; S.inv.Clear(); S.inv.AddRange(inv0); S.spec.Clear(); foreach (var kv in spec0) S.spec[kv.Key] = kv.Value; Rest.Random01 = old01;
                Console.WriteLine("農場（植える・水やり・肥料・害虫・成長・収穫）と食材採集（印の中身・見つけたもの）をくらべました");
            }
            // 釣り場
            {
                long seed = 99; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                int day0 = S.day, min0 = S.min, d0 = S.dishes; var inv0 = S.inv.ToList(); var spec0 = new Dictionary<string, double>(S.spec);
                S.day = 100; S.min = 540; S.bait = 6; S.dishes = 5; var F = new FishState(); var log = new List<string>(); var fishes = new[] { "aji", "saba", "tai", "ayu" };
                foreach (var (spot, early) in new[] { ("pier", false), ("rocks", false), ("rocks", true), ("pier", false), ("river", false) })
                {
                    F.spot = spot; F.state = "idle"; Fish.Press(S, F, true); Fish.Press(S, F, false); if (F.state != "wait") { log.Add("x"); continue; }
                    if (early) { Fish.Tick(S, F, .05); Fish.Press(S, F, true); Fish.Press(S, F, false); log.Add("E" + F.state); continue; }
                    int nn = 0; while (F.state == "wait" && nn++ < 400) Fish.Tick(S, F, .05);
                    Fish.Tick(S, F, .05); Fish.Press(S, F, true); Fish.Press(S, F, false);
                    nn = 0; while (F.state == "reel" && nn++ < 3000) { if (F.tension < .7) { if (!F.reel) Fish.Press(S, F, true); } else if (F.reel) Fish.Press(S, F, false); Fish.Tick(S, F, .05); }
                    Fish.Press(S, F, false); log.Add($"{F.fish}:{F.w}:{F.state}:{F.result}:{R(F.prog)}:{R(F.tension)}");
                }
                log.Add(S.bait.ToString()); log.Add(S.min.ToString()); log.Add(string.Join("/", S.inv.Where(l => fishes.Contains(l.id) && l.day == S.day).Select(l => l.id + "q" + l.q))); log.Add(R(S.spec.TryGetValue("fishing", out var fx) ? fx : 0));
                Eq("釣り場", string.Join("|", log), J.Str(J.G(exp, "fish")));
                S.day = day0; S.min = min0; S.dishes = d0; S.bait = 0; S.inv.Clear(); S.inv.AddRange(inv0); S.spec.Clear(); foreach (var kv in spec0) S.spec[kv.Key] = kv.Value; Rest.Random01 = old01;
                Console.WriteLine("釣り場（キャスト・アタリ・早すぎ・リールとテンション・釣果）をくらべました");
            }
            // 部位研究・解体
            {
                long seed = 2024; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                var inv0 = S.inv.ToList(); var spec0 = new Dictionary<string, double>(S.spec); var sk0 = new Dictionary<string, double>(S.skills); int m0 = S.money, min0 = S.min, day0 = S.day; var tools0 = new HashSet<string>(S.tools);
                S.inv.Clear(); S.spec.Clear(); foreach (var k in S.skills.Keys.ToList()) S.skills[k] = 0; S.money = 100000; S.min = 540; S.day = 50; S.tools.Add("agingfridge"); S.tools.Add("analyzer"); S.research = new ResearchState(); S.custom.Clear();
                var log = new List<string>();
                Lot Lt(string id) => S.inv.Where(l => l.id == id).OrderByDescending(l => l.uid).FirstOrDefault();
                string Invs() => string.Join(";", S.inv.Select(l => string.Join(",", l.id, R(l.amt), l.q, R(l.fresh), l.ind != null ? $"{l.ind.no}/{l.ind.breed}/{R(l.ind.fatMul)}/{R(l.ind.tenderMul)}/{l.ind.sex}" : "-", l.rem != null ? R(Parts.RemWeight(l.rem)) + ":" + l.rem.parts.Count : "", l.age != null ? $"{l.age.days}:{R(l.age.lost)}:{(l.age.spoiled ? "true" : "false")}" : "")).OrderBy(x => x, StringComparer.Ordinal));
                string Rec((string err, ButchRec r, List<string> m) x) => x.err != null ? "E:" + x.err : string.Join(",", x.r.total, x.r.meat, x.r.target, R(x.r.yield), x.r.waste, x.r.toxic, x.r.remain, x.r.mins, string.Join("/", x.r.outs.Select(o => $"{o.n}:{o.g}:{o.t}")));
                List<string> NonWaste(Lot l) => Parts.LotState(l).parts.Keys.Where(k => !Parts.IsWasteKey(k)).ToList();
                S.InvAdd("beef_loin", 2, 4, 95); var b = Lt("beef_loin");
                log.Add(Rec(Parts.AutoButcher(S, b.uid, new[] { "b_sirloin", "b_fillet" })));
                b = S.inv.First(l => l.rem != null); log.Add(Rec(Parts.AutoButcher(S, b.uid, b.rem.parts.Keys.Where(k => !Parts.IsWasteKey(k)).ToList())));
                log.Add(Rec(Parts.AutoButcher(S, Lt("beef_loin").uid, new[] { "WASTE" })));
                Parts.SubSplit(S, Lt("b_fillet").uid, "b_chateau"); Parts.SubSplit(S, Lt("b_fillet").uid, "b_chateau");
                S.InvAdd("salmon_whole", 1, 3, 90); b = Lt("salmon_whole"); log.Add(Rec(Parts.AutoButcher(S, b.uid, NonWaste(b))));
                S.InvAdd("tuna_belly", 1, 5, 98); b = Lt("tuna_belly"); log.Add(Rec(Parts.AutoButcher(S, b.uid, NonWaste(b), "店長", (5, 3))));
                log.Add(Invs());
                var sir = Lt("b_sirloin"); Parts.StartAge(sir, "dry", 14); var ak = Lt("t_akami"); Parts.StartAge(ak, "fish", 3); var chu = Lt("t_chutoro"); Parts.StartAge(chu, "fish", 2);
                string Fa(AgeRec r) => string.Join(",", r.name, r.outG, r.lost, r.trim, r.spoiled ? "true" : "false");
                for (int d = 0; d < 5; d++) { S.DecayDay(); S.day++; } log.Add(Fa(Parts.FinishAge(S, ak).rec));
                for (int d = 0; d < 20; d++) { S.DecayDay(); S.day++; } log.Add(Fa(Parts.FinishAge(S, sir).rec)); log.Add(Fa(Parts.FinishAge(S, chu).rec));
                foreach (var c in S.custom) { var I = Db.I(c.id); log.Add(c.id + ":" + I.name + ":" + string.Join("/", I.taste.Select(R)) + ":" + R(I.agedTender) + ":{" + string.Join(",", I.mixComp.Select(kv => $"\"{kv.Key}\":{R(kv.Value)}")) + "}"); }
                log.Add(Invs());
                var ap = Parts.ApprText(Lt("t_otoro"), .2); log.Add(string.Join(",", ap.look, ap.smell, ap.touch, ap.use, R(ap.fat), R(ap.ten), R(ap.col), R(ap.fr)));
                var tp = Parts.TrueProps(Lt("b_ribloin")); log.Add(string.Join(",", R(tp.fat), R(tp.water), R(tp.protein), R(tp.coll), R(tp.tender), R(tp.umami), tp.sp));
                var agc = S.custom.FirstOrDefault(c => c.id.Contains("sirloin")); if (agc != null && Lt(agc.id) != null) { var tp2 = Parts.TrueProps(Lt(agc.id)); log.Add(string.Join(",", R(tp2.fat), R(tp2.tender), R(tp2.umami))); }
                log.Add(S.min.ToString()); log.Add("{" + string.Join(",", S.spec.Select(kv => $"\"{kv.Key}\":{R(kv.Value)}")) + "}"); log.Add(R(S.skills["knife"])); log.Add(S.research.butchery.Count.ToString());
                Eq("部位研究・解体", string.Join("|", log), J.Str(J.G(exp, "parts")));
                var rb = Parts.FromJson(Json.Parse(Parts.ToJson(S.research))); Eq("研究ノート 保存", Parts.ToJson(rb), Parts.ToJson(S.research));
                foreach (var l in S.inv) { var l2 = new Lot(); Parts.LotExtraFrom(l2, Json.Parse("{" + Parts.LotExtra(l).TrimStart(',') + "}")); Eq("在庫の部位情報 保存", Parts.LotExtra(l2), Parts.LotExtra(l)); }
                S.inv.Clear(); S.inv.AddRange(inv0); S.spec.Clear(); foreach (var kv in spec0) S.spec[kv.Key] = kv.Value; foreach (var kv in sk0) S.skills[kv.Key] = kv.Value; S.money = m0; S.min = min0; S.day = day0; S.tools.Clear(); S.tools.UnionWith(tools0); S.research = new ResearchState(); S.custom.Clear(); Rest.Random01 = old01;
                Console.WriteLine("部位研究・解体（個体・解体・子部位・熟成・目利き・成分）をくらべました");
            }
            // 牧場・養殖場
            {
                long seed = 777; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                var inv0 = S.inv.ToList(); var spec0 = new Dictionary<string, double>(S.spec); int m0 = S.money, min0 = S.min, day0 = S.day, uid0 = S.uidc; var staff0 = S.staff.ToList();
                S.inv.Clear(); S.spec.Clear(); S.money = 10000000; S.min = 540; S.day = 40; S.uidc = 1000; S.staff.Clear(); S.ranch = new RanchState(); S.aqua = new AquaState(); S.prod.Clear(); S.processing.Clear(); S.custom.Clear();
                var log = new List<string>(); var R0 = S.ranch;
                foreach (var h in new[] { "cowshed", "henhouse", "sheepfold", "pigsty" }) R0.fac[h] = new RFac { lv = 1 }; foreach (var k in new[] { "pasture", "autowater", "milker", "beehive" }) R0.fac[k] = new RFac { lv = 1 };
                R0.feed["hay"] = 150; R0.feed["mix"] = 150; R0.feed["layer"] = 60;
                Animal BuyA(string sp, string bk, string sx, bool ad) { Ranch.BuyAnimal(S, sp, bk, sx, ad); return R0.animals[R0.animals.Count - 1]; }
                var cow = BuyA("cattle", "holstein", "♀", true); var wag = BuyA("cattle", "kuroge", "♂", true); var h1 = BuyA("chicken", "boris", "♀", true); var h2 = BuyA("chicken", "cochin", "♀", true); var rooster = BuyA("chicken", "boris", "♂", true); var sheep = BuyA("sheep", "suffolk", "♀", true); var pigF = BuyA("pig", "duroc", "♀", false); var pigM = BuyA("pig", "duroc", "♂", true);
                pigM.lastFeed = "grain"; R0.feed["grain"] = 80; wag.lastFeed = "mix";
                var A0 = S.aqua; AqFac BuyF(string k) { Ranch.BuyFac(S, k); return A0.facs[A0.facs.Count - 1]; }
                var pond = BuyF("pond"); var cage = BuyF("cage"); var raft = BuyF("raft"); pond.up["heater"] = 1; A0.feed["fishpellet"] = 400;
                Ranch.Stock(S, pond, "trout", 180); Ranch.Stock(S, cage, "madai", 240); Ranch.Stock(S, raft, "oyster", 2400);
                h1.preg = new Preg { due = S.day + Ranch.Sp["chicken"].gest, sire = rooster.id, breed = h1.breed, gm = rooster.gm };
                string ASum() => string.Join(";", R0.animals.Select(a => string.Join(",", a.id, a.sp, a.sex, a.age, Math.Round(a.w * 1000, MidpointRounding.AwayFromZero), R(a.health), R(a.stress), Math.Round(a.milkPend, MidpointRounding.AwayFromZero), a.eggPend, a.sick?.name ?? "", a.preg != null ? a.preg.due.ToString() : "", R(a.wool), R(a.cost),
                    a.hist.Count > 0 ? $"{a.hist[^1].day}/{R(a.hist[^1].w)}/{a.hist[^1].h}/{a.hist[^1].feed}/{a.hist[^1].fed}/{a.hist[^1].graze}" : "")));
                string FSum() => string.Join(";", A0.facs.Select(f => string.Join(",", f.type, R(f.T.Value), R(f.wq), R(f.o2), f.lot != null ? string.Join(":", f.lot.no, f.lot.count, R(f.lot.w), R(f.lot.health), R(f.lot.cost), R(f.lot.qAcc), Ranch.Harvestable(f.lot), Ranch.Stage(f.lot), f.lot.hist.Count > 0 ? string.Join("/", f.lot.hist[^1].Select(R)) : "") : "-")));
                for (int d = 0; d < 20; d++)
                {
                    if (d % 3 != 2) Ranch.CareAll(S); if (d == 2) Ranch.GrazeAll(S); if (d == 1) Ranch.CollectMilk(S, false); if (d == 3) Ranch.CollectEggs(S, false); if (d == 5) Ranch.PetAll(S); if (d == 6) Ranch.Omakase(S); if (d == 8) Ranch.Collect(S);
                    if (d % 2 == 0) foreach (var f in A0.facs) if (f.lot != null && Ranch.Aq[f.lot.sp].feed != null && f.lot.fedDay != S.day) Ranch.AqFeed(S, f, true, out _); if (d % 4 == 1) foreach (var f in A0.facs) Ranch.AqWater(S, f);
                    var n1 = Ranch.Day(S); var n2 = Ranch.AquaDay(S); log.Add((n1.Count + n2.Count).ToString());
                    if (d == 9 || d == 19) { log.Add(ASum()); log.Add(FSum()); }
                    S.day++;
                }
                log.Add(Math.Round(R0.honey, MidpointRounding.AwayFromZero).ToString()); Ranch.CollectHoney(S, false);
                var mrA = Ranch.Slaughter(S, pigM); log.Add(string.Join(",", string.Join("/", mrA.outs), mrA.sale, mrA.fee, mrA.q, mrA.ind.grade, R(mrA.ind.fatMul), R(mrA.ind.tenderMul), mrA.ind.cost));
                var mr2 = Ranch.Slaughter(S, wag); log.Add(string.Join(",", string.Join("/", mr2.outs), mr2.sale, mr2.fee, mr2.q, mr2.ind.grade, R(mr2.ind.fatMul), R(mr2.ind.tenderMul)));
                Ranch.ShearAll(S);
                foreach (var f in A0.facs.ToList()) if (f.lot != null) { int hv = Ranch.Harvestable(f.lot); log.Add(f.type + ":" + hv); if (hv > 0) log.Add(Ranch.AqHarvest(S, f, Math.Min(hv, 30), f.type == "cage" ? "sell" : "inv")); }
                var ml = S.inv.FirstOrDefault(l => Db.I(l.id) != null && Db.I(l.id).milkFat > 0 && l.amt >= 100);
                if (ml != null) { var g = Math.Round(ml.amt * (.09 + Db.I(ml.id).milkFat / 120), MidpointRounding.AwayFromZero); Ranch.MakeDairy(S, ml, "ch_7"); var c = S.custom[S.custom.Count - 1]; var I = Db.I(c.id); log.Add(c.id + ":" + I.name + ":" + string.Join("/", I.taste.Select(R)) + ":" + g); S.day += 6; Ranch.PickProcessing(S); }
                log.Add(string.Join(";", S.inv.Select(l => string.Join(",", l.id, R(l.amt), l.q, R(l.fresh), l.loc, l.ind != null ? string.Join("/", l.ind.no, l.ind.grade, R(l.ind.fatMul), R(l.ind.tenderMul), R(l.ind.yolk), R(l.ind.wMul)) : "-")).OrderBy(x => x, StringComparer.Ordinal)));
                log.Add(S.money.ToString()); log.Add(S.min.ToString()); log.Add("{" + string.Join(",", S.spec.Select(kv => $"\"{kv.Key}\":{R(kv.Value)}")) + "}"); log.Add(S.uidc.ToString());
                log.Add(string.Join(";", S.prod.Select(h => string.Join(",", h.day, h.kind, h.name, h.qty ?? "", h.q, h.cost.HasValue ? h.cost.Value.ToString() : "", h.feed ?? "", h.info ?? ""))));
                Eq("牧場・養殖場", string.Join("|", log), J.Str(J.G(exp, "ranch")));
                var js = Ranch.ToJson(S); var S2 = new State(); Ranch.FromJson(S2, Json.Parse(js)); Eq("牧場・養殖場 保存", Ranch.ToJson(S2), js);
                S.inv.Clear(); S.inv.AddRange(inv0); S.spec.Clear(); foreach (var kv in spec0) S.spec[kv.Key] = kv.Value; S.money = m0; S.min = min0; S.day = day0; S.uidc = uid0; S.staff.Clear(); S.staff.AddRange(staff0);
                S.ranch = new RanchState(); S.aqua = new AquaState(); S.prod.Clear(); S.processing.Clear(); S.custom.Clear(); Rest.Random01 = old01;
                Console.WriteLine("牧場・養殖場（20日の飼育・繁殖・搾乳・集卵・食肉加工・養殖・収穫・チーズ）をくらべました");
            }
            // 食品工場
            {
                long seed = 4242; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                var inv0 = S.inv.ToList(); int m0 = S.money, min0 = S.min, day0 = S.day, uid0 = S.uidc; var staff0 = S.staff.ToList(); var rec0 = S.recipes.ToList(); var pn0 = S.prodNotes;
                S.inv.Clear(); S.money = 100000000; S.min = 540; S.day = 40; S.uidc = 3000; S.staff.Clear(); S.factory = null; S.biz = new BizState(); S.prodNotes = new List<string>(); S.custom.Clear();
                var log = new List<string>(); string Rr(double v) => R(v);
                var F = Factory.F(S); F.unlocked = true; Factory.Build(S, "m", null);
                F.customers[1].status = "active"; F.customers[4].status = "active";
                foreach (var k in new[] { "mixer", "fermenter", "former", "oven", "cooler", "packer", "qc", "mincer", "blastfreezer", "shipping" }) { Factory.Spend(S, "capex", Factory.Eq[k].price); F.eq[k] = new FEq(); }
                F.eq["oven"].lv = 2; F.eq["mixer"].lv = 3; F.eq["packer"].lv = 2;
                var p1 = Factory.NewProduct(S, "bread"); var p2 = Factory.NewProduct(S, "hamburg"); Factory.CurVer(p2).@params["heat"] = 170;
                string EStr(Factory.Eval e) => string.Join("/", e.ax.Values.Select(Rr));
                var e0 = Factory.EvalVer(S, p2, Factory.CurVer(p2)); log.Add(string.Join(",", e0.score, e0.safe ? "true" : "false", e0.cost, e0.shelf, EStr(e0)));
                Factory.CloneVer(S, p2, "加熱を上げた"); Factory.CurVer(p2).@params["heat"] = 205; Factory.CurVer(p2).ings[0].g = 115; Factory.CurVer(p2).final = true; Factory.CurVer(p1).final = true; p1.design.logo = "国産小麦";
                p1.versions[0].pack.type = "box";
                foreach (var p in new[] { p1, p2 }) foreach (var v in p.versions) { var e = Factory.EvalVer(S, p, v); log.Add(string.Join(",", p.id, v.v, e.score, e.safe ? "true" : "false", e.cost, e.shelf, EStr(e))); }
                var rc = new MyRecipe { uid = 77, name = "テスト煮込み", score = 80, cost = 300 }; rc.ings.Add(("beef", 120)); rc.ings.Add(("onion", 80)); rc.ings.Add(("salt", 2)); rc.ings.Add(("water", 100));
                var p3 = Factory.ProductFromRecipe(S, rc, "retort"); { var e = Factory.EvalVer(S, p3, Factory.CurVer(p3)); var T3 = Factory.Tpl[p3.tpl]; log.Add(string.Join(",", p3.id, p3.tpl, T3.content, T3.basePrice, e.score, e.safe ? "true" : "false", e.cost, e.shelf, string.Join("/", T3.steps.Select(st => st.n + (st.p != null ? ":" + st.p.key + R(st.p.def) : ""))))); }
                foreach (var (id, a) in new[] { ("bflour", 100000.0), ("water", 0), ("milk", 10000), ("yeast", 1500), ("sugar", 5000), ("salt", 800), ("butter", 5000), ("mince", 30000), ("onion", 8000), ("egg", 300), ("pepper", 200) }) if (a != 0) Factory.RawAdd(S, id, a, id == "butter" ? 4 : 3, null);
                F.procure["salt"] = new FProc { on = true, min = 1500, qty = 5000, sup = "premium" };
                F.jobs.Add(new FJob { id = Factory.NewId(S, "J"), pid = p1.id, ver = 1, mode = "reserve", qty = 120, day = S.day, status = "waiting" });
                F.jobs.Add(new FJob { id = Factory.NewId(S, "J"), pid = p2.id, ver = 2, mode = "reserve", qty = 300, day = S.day, status = "waiting", prio = "high", due = S.day + 3 });
                p1.auto = new FAuto { on = true, min = 40, qty = 50 };
                Factory.Spend(S, "capex", Factory.Veh["small"].price); F.vehicles.Add(new FVehicle { id = Factory.NewId(S, "V"), type = "small", cond = 1 }); Factory.Spend(S, "capex", Factory.Veh["freezer"].price); F.vehicles.Add(new FVehicle { id = Factory.NewId(S, "V"), type = "freezer", cond = .9 });
                int wdk = Rest.Weekday(S); F.sched[wdk == 6 ? 0 : wdk + 1].Add(new FSched { pid = "maint", qty = 0 });
                for (int d = 0; d < 7; d++)
                {
                    S.min = 900; Factory.Tick(S, false); S.min = 1200; Factory.Tick(S, false);
                    var offer = F.orders.FirstOrDefault(o => o.status == "offer"); if (offer != null) offer.status = "accepted";
                    foreach (var o in F.orders.Where(o => o.status == "accepted").ToList()) { var e = d % 2 == 1 ? Factory.ExtShip(S, o) : Factory.ShipOrder(S, o, Factory.AutoVeh(S, o)); log.Add(d + ":" + o.id + ":" + (e ?? "ok")); }
                    if (d == 3 && F.batches.Count > 0) log.Add("recall:" + (Factory.RecallLot(S, F.batches[F.batches.Count - 1].id) ?? "ok"));
                    if (d == 2) { var of = F.oem.FirstOrDefault(o => o.status == "offer"); if (of != null) { Factory.AcceptOem(S, of); log.Add("oem:" + of.id + ":" + of.tpl); } }
                    var fm = Factory.BeforeEndDay(S); S.day++; S.min = 540; Factory.AfterEndDay(S, fm); Factory.SettleArAp(S);
                    log.Add(S.money.ToString());
                }
                string O(int? v) => v.HasValue ? v.Value.ToString() : "";
                log.Add(string.Join(";", F.batches.Select(b => string.Join(",", b.id, b.pid, b.ver, b.made, b.produced, b.accepted, b.rejected, b.rework, b.rank, b.score, b.safe ? "true" : "false", R(b.q), b.cost, O(b.exp), O(b.alert), O(b.recalled), string.Join("/", b.recs.Select(x => x.ok)), string.Join("/", b.lots.Select(l => l.lot + ":" + Rr(l.amt)))))));
                log.Add(string.Join(";", F.wh.Select(l => string.Join(",", l.lot, l.pid, l.qty, l.rank, l.made, Rr(l.fresh), O(l.exp)))));
                log.Add(string.Join(";", F.quarantine.Select(q => string.Join(",", q.lot, q.rej, q.rework, q.@unsafe ? "true" : "false", q.rank, q.why ?? ""))));
                log.Add(string.Join(";", F.orders.Select(o => string.Join(",", o.id, o.cust, o.pid, o.qty, o.price, o.due, o.status, o.delivered, o.revenue))));
                log.Add(string.Join(";", F.deliveries.Select(d => string.Join(",", d.id, d.order, d.qty, d.cost, d.status, R(d.arrive), string.Join("/", d.events)))));
                log.Add(string.Join(";", F.jobs.Select(j => string.Join(",", j.id, j.pid, j.mode, j.qty, j.done, j.status, j.block ?? "", j.auto ? 1 : 0))));
                log.Add(string.Join(";", F.lines.Select(L => string.Join(",", L.id, L.status, L.msg, L.batch != null ? L.batch.id + ":" + Rr(L.batch.prog) + ":" + Rr(L.batch.mins) : "-"))));
                log.Add(string.Join(";", F.raw.Keys.Select(id => id + ":" + Rr(Factory.RawAmt(S, id)))));
                log.Add(string.Join(";", F.customers.Select(c => string.Join(",", c.id, Rr(c.trust), R(c.sales)))));
                log.Add(string.Join(";", F.brands.Select(b => string.Join(",", b.id, Rr(b.aware), Rr(b.trust), Rr(b.pop), R(b.sales)))));
                log.Add(string.Join(";", F.oem.Select(o => string.Join(",", o.id, o.co, o.tpl, o.qty, o.due, o.reward, o.status))));
                log.Add(string.Join(";", F.fin.Select(kv => kv.Key + ":" + Rr(kv.Value))));
                log.Add(string.Join(";", F.daily.Select(d => string.Join(",", d.day, R(d.sales), R(d.cost)))));
                log.Add(string.Join(";", S.biz.ar.Select(a => string.Join(",", R(a.amt), a.due, O(a.paid))))); log.Add(Rr(S.biz.profit)); log.Add(F.seq.ToString()); log.Add(S.uidc.ToString()); log.Add(S.money.ToString());
                log.Add(string.Join(";", F.log.Select(l => l.day + " " + l.t)));
                log.Add(string.Join(";", S.prodNotes));
                log.Add(string.Join(";", F.products.Select(p => string.Join(",", p.id, p.made, p.sold, Rr(p.pop)))));
                Eq("食品工場", string.Join("|", log), J.Str(J.G(exp, "factory")));
                var js = Factory.ToJson(S); var S2 = new State(); Factory.FromJson(S2, Json.Parse(js)); Eq("食品工場 保存", Factory.ToJson(S2), js);
                foreach (var k in Factory.TplOrder.Where(k => k.StartsWith("orig_")).ToList()) { Factory.Tpl.Remove(k); Factory.TplOrder.Remove(k); }
                S.inv.Clear(); S.inv.AddRange(inv0); S.money = m0; S.min = min0; S.day = day0; S.uidc = uid0; S.staff.Clear(); S.staff.AddRange(staff0); S.factory = null; S.biz = null; S.prodNotes = pn0; S.custom.Clear(); Rest.Random01 = old01;
                Console.WriteLine("食品工場（建設・商品開発・評価・製造ライン・品質・倉庫・出荷・受注・リコール・OEM・料理の商品化）をくらべました");
            }
            // 市場・会社経営
            {
                long seed = 5151; var old01 = Rest.Random01; Rest.Random01 = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647.0; };
                var inv0 = S.inv.ToList(); int m0 = S.money, min0 = S.min, day0 = S.day, uid0 = S.uidc; var staff0 = S.staff.ToList(); var rec0 = S.recipes.ToList(); int rt0 = S.rest.total; bool ro0 = S.restOwned;
                S.inv.Clear(); S.money = 5000000; S.min = 540; S.day = 41; S.uidc = 5000; S.staff.Clear(); S.factory = null; S.biz = null; S.mkt = null; S.corp = null; S.personal = null;
                S.recipes.Clear(); S.recipes.Add(new MyRecipe { uid = 1, name = "テスト唐揚げ", score = 82, cost = 150 }); S.rest.total = 3000000; S.restOwned = false;
                var log = new List<string>(); string Rr(double v) => Math.Round(v, 3).ToString(System.Globalization.CultureInfo.InvariantCulture);
                string Bo(bool b) => b ? "true" : "false";
                void Dish(int n) { for (int i = 0; i < n; i++) S.inv.Add(new Lot { uid = ++S.uidc, id = "chicken", amt = 1, q = 3, fresh = 100 - i, loc = "fridge", day = S.day, dish = new Piece { w = 180 }, dishName = "テスト唐揚げ" }); }
                string ListIt(Lot l, string mk, int qty, double price, string policy, bool carry) { var e = Market.List(S, l, mk, qty, price, Market.Brands(S)[0].id, policy, carry); return e == null ? "ok" : "full"; }
                void Contract(string mk) { var M0 = Market.MK(S); int f = Market.Ranks[1].fee; S.money -= f; Factory.Book(S, "小売・販売", -f, "市場契約費", "cost"); M0.contracts[mk] = new MkContract { rank = 1, since = S.day }; }
                var M = Market.MK(S); Market.EnsureBrand(S); Corp.BZ(S);
                S.InvAdd("tomato", 2000, 3, 95); S.InvAdd("egg", 30, 3, 90); Dish(6);
                Contract("std"); Contract("event"); Market.RankUp(S, "std");
                log.Add(ListIt(S.inv.First(l => l.dish != null), "std", 4, 0, "keep", true));
                log.Add(ListIt(S.inv.First(l => l.id == "tomato"), "event", 3, 300, "return", false));
                log.Add(ListIt(S.inv.First(l => l.id == "egg"), "std", 10, 0, "discard", true));
                Market.Ad(S, "sns", Market.Brands(S)[0].id, 5, null, null, null); Market.StartPromo(S, "sale", Market.Brands(S)[0].id, "std", 15, 3);
                foreach (var L in M.list) { var f = Market.Forecast(S, L); log.Add(string.Join(",", L.id, Rr(f.n), f.lo, f.hi, Rr(f.rev), Rr(f.profit), f.left, f.acc)); }
                for (int d = 0; d < 34; d++)
                {
                    if (d % 3 == 1) { Dish(5); log.Add("list" + d + ":" + ListIt(S.inv.First(l => l.dish != null), d % 2 == 1 ? "std" : "event", 5, 0, d % 2 == 1 ? "keep" : "return", d % 3 == 0)); S.InvAdd("tomato", 600, 3, 95); log.Add(ListIt(S.inv.First(l => l.id == "tomato"), "std", 3, 0, "keep", true)); }
                    foreach (var mm in new[] { 700, 1000, 1300 }) { S.min = mm; Market.Tick(S, false); }
                    if (d == 2) log.Add("found:" + (Corp.FoundCompany(S, "株式会社テスト", "T", "株式会社", "自宅", "あなた", new List<string>(), 2000000, 200000) ?? "null"));
                    if (d == 3) foreach (var (k, v) in new[] { ("invest", 100000), ("lendToCorp", 50000), ("repayOwner", 20000), ("dividend", 10), ("lendToOwner", 30000), ("sellAsset", 5000) }) log.Add(k + ":" + (Corp.Transfer(S, k, v) ?? "ok"));
                    if (d == 4)
                        foreach (var (b, o) in new[] { ("megumi", new Corp.LoanReq { who = "corp", purpose = "equip", amt = 1000000, months = 36, type = "fixed", plan = "good" }), ("cho", new Corp.LoanReq { who = "corp", purpose = "op", amt = 500000, months = 12, type = "var", plan = "ok", collateral = true, guarantee = true }), ("sakura", new Corp.LoanReq { who = "personal", purpose = "op", amt = 300000, months = 12, type = "fixed", plan = "good", collateral = true, guarantee = true }), ("megumi", new Corp.LoanReq { who = "corp", purpose = "op", amt = 50000000, months = 60, type = "fixed", plan = "none" }) })
                        { var sc = Corp.Borrow(S, b, o); log.Add(string.Join(",", "loan", b, Bo(sc.ok), Rr(sc.rate), Rr(sc.monthly), sc.score, sc.need, sc.why)); }
                    if (d == 5) log.Add("inv:" + (Corp.OutsideInvest(S, 10, 1500000) ?? "ok"));
                    if (d == 8) { var L = M.list.FirstOrDefault(l => l.qty > 0); if (L != null) { Market.ReturnLot(S, L); log.Add("ret:" + L.id); } }
                    if (d == 12) { Market.StartPromo(S, "coupon", Market.Brands(S)[0].id, null, 0, 4); Market.StartPromo(S, "sample", Market.Brands(S)[0].id, "std", 0, 2); Market.Ad(S, "tv", Market.Brands(S)[0].id, 2, "std", null, null); }
                    if (d == 20) { var B0 = Corp.BZ(S); log.Add("pre:" + (Corp.Prepay(S, B0.loans[0], 100000, false) ?? "ok")); log.Add("ref:" + (Corp.Refinance(S, B0.loans[B0.loans.Count - 1], "sakura") ?? "ok")); }
                    Market.Day(S); S.day++; S.min = 540; Corp.MonthlyClose(S);
                    log.Add(S.money.ToString());
                }
                var B = Corp.BZ(S); var C = S.corp; var P = S.personal;
                log.Add(string.Join(";", M.list.Select(L => string.Join(",", L.id, L.mk, L.key, L.name, L.genre, L.q, Rr(L.cost), Rr(L.@ref), Rr(L.price), Rr(L.fresh), Rr(L.decay), L.qty, L.sold, L.policy))));
                log.Add(string.Join(";", M.stats.OrderBy(kv => int.Parse(kv.Key)).Select(kv => kv.Key + "=" + string.Join("/", kv.Value.Select(x => string.Join(",", x.Key, x.Value.n, Rr(x.Value.rev), Rr(x.Value.fee), Rr(x.Value.cost), Rr(x.Value.price), x.Value.q))))));
                log.Add(string.Join(";", M.rev.Select(kv => string.Join(",", kv.Key, kv.Value.n, Rr(kv.Value.sum), Rr(kv.Value.buzz), string.Join("/", kv.Value.recent.Select(x => x.day + x.mk + x.age + x.star + x.text))))));
                log.Add(string.Join(";", M.hist.Select(h => h.day + h.t)));
                log.Add(string.Join(";", Market.Brands(S).Select(b => string.Join(",", b.id, b.name, Rr(b.aware), Rr(b.trust), Rr(b.pop), Rr(b.sales), string.Join("/", (b.region ?? new Dictionary<string, double>()).Select(kv => kv.Key + Rr(kv.Value))), string.Join("/", (b.genre ?? new Dictionary<string, double>()).Select(kv => kv.Key + Rr(kv.Value)))))));
                log.Add(M.npcs.Sum(n => n.bought).ToString()); log.Add(string.Join(";", M.npcs.Take(6).Select(n => string.Join(",", n.age, n.budget, n.like, n.dislike, n.taste, Rr(n.ps), Rr(n.qc), n.purpose, n.bought, string.Join("/", n.trust.Select(kv => kv.Key + Rr(kv.Value))), string.Join("/", n.last.Select(kv => kv.Key + kv.Value))))));
                log.Add(string.Join(";", M.ads.Select(a => string.Join(",", a.id, a.media, a.from, a.until, a.mk ?? "", a.age ?? "", Rr(a.cost))))); log.Add(string.Join(";", M.promos.Select(p => string.Join(",", p.id, p.type, p.mk ?? "", Rr(p.v), p.from, p.until, p.@base.HasValue ? Rr(p.@base.Value) : ""))));
                log.Add(string.Join(";", Market.GenComp(S, "std").Select(c => string.Join(",", c.name, Rr(c.price), c.q, Rr(c.@ref), c.seller))));
                log.Add(string.Join(",", Rr(B.sales), Rr(B.taxPaid), Rr(B.credit.Value), B.mdays)); log.Add(string.Join(";", B.ledger.Take(80).Select(l => string.Join(",", l.day, l.div, Rr(l.amt), l.note, l.kind))));
                log.Add(string.Join(";", B.months.Select(m => string.Join(",", m.day, Rr(m.rev), Rr(m.cogs), Rr(m.labor), Rr(m.sell), Rr(m.cost), Rr(m.interest), Rr(m.tax), Rr(m.op), Rr(m.net), string.Join("/", m.divs.Keys))))); log.Add(string.Join(";", B.month.Select(kv => kv.Key + ":" + string.Join("/", new[] { "rev", "cogs", "labor", "sell", "cost" }.Select(x => Rr(Corp.G(kv.Value, x)))))));
                log.Add(string.Join(";", B.loans.Concat(P != null ? P.loans : new List<CLoan>()).Select(l => string.Join(",", l.id, l.bank, l.who, Rr(l.amt), Rr(l.bal), Rr(l.rate), l.type, l.months, Rr(l.monthly), l.paid, l.late))));
                log.Add(C != null ? string.Join(",", C.name, Rr(C.cap), Rr(C.retained), Rr(C.ownerLoan), Rr(C.loanToOwner), Rr(C.salary), string.Join("/", C.shares.Select(x => x.name + Rr(x.pct)))) : ""); log.Add(P != null ? string.Join(",", Rr(P.money), Rr(P.taxPaid)) : "");
                log.Add(S.money.ToString()); log.Add(S.uidc.ToString()); log.Add(string.Join(";", S.inv.Select(l => string.Join(",", l.id, Rr(l.amt), l.q, Rr(l.fresh), l.dish != null ? l.dishName : ""))));
                Eq("市場・会社経営", string.Join("|", log), J.Str(J.G(exp, "market")));
                var mj = Market.ToJson(S); var cj = Corp.ToJson(S); var S2 = new State(); Market.FromJson(S2, Json.Parse(mj)); Corp.FromJson(S2, Json.Parse(cj)); Eq("市場・会社経営 保存", Market.ToJson(S2) + Corp.ToJson(S2), mj + cj);
                S.inv.Clear(); S.inv.AddRange(inv0); S.money = m0; S.min = min0; S.day = day0; S.uidc = uid0; S.staff.Clear(); S.staff.AddRange(staff0); S.recipes.Clear(); S.recipes.AddRange(rec0); S.factory = null; S.biz = null; S.mkt = null; S.corp = null; S.personal = null; S.rest.total = rt0; S.restOwned = ro0; Rest.Random01 = old01;
                Console.WriteLine("市場・会社経営（出品・NPCの購入・予測・口コミ・広告・販促・法人化・お金の移動・融資・月次決算・税金）をくらべました");
            }
            // 一日の締め（市場・会社・工場つき）が最後まで動くか
            {
                var inv0 = S.inv.ToList(); int m0 = S.money, min0 = S.min, day0 = S.day, uid0 = S.uidc;
                try
                {
                    S.money = 3000000; Market.MK(S); Market.Contract(S, "std"); S.InvAdd("tomato", 1000, 3, 95); Market.List(S, S.inv.First(l => l.id == "tomato"), "std", 2, 0, Market.EnsureBrand(S)[0].id, "keep", true);
                    S.branches.Add(new Branch { id = "stX", name = "2号店" }); S.rest.total = 3000000; Corp.FoundCompany(S, "テスト", "T", "株式会社", "自宅", "あなた", null, 1000000, 100000);
                    int nMsg = 0; for (int d = 0; d < 32; d++) { S.min = 1200; Market.Tick(S, false); nMsg += StaffSys.EndDay(S).msgs.Count; }
                    Console.WriteLine($"一日の締め（市場・会社つき）32日分：動きました（お知らせ{nMsg}件・月次決算{Corp.BZ(S).months.Count}回）");
                }
                catch (Exception e) { bad++; Console.WriteLine("ちがう：一日の締めで止まった " + e); }
                S.inv.Clear(); S.inv.AddRange(inv0); S.money = m0; S.min = min0; S.day = day0; S.uidc = uid0; S.factory = null; S.biz = null; S.mkt = null; S.corp = null; S.personal = null; S.rest.total = 0; S.branches.Clear();
            }
            S.panTool = "nonstick"; S.layoutOwned.Clear();
            Console.WriteLine("中華鍋・発酵器・豆腐の崩れをくらべました");
            {   // 厨房レイアウト
                var L0 = S.layout; var sc = new List<string>(); string F((int dist, int crowd, double eff, List<string> missing) s) => string.Join(",", s.dist, s.crowd, R(s.eff), string.Join("/", s.missing));
                S.layout = null; sc.Add(F(Layout.Score(S)));
                S.layout = new LayoutState { cells = new Dictionary<string, string> { ["0,0"] = "fridge", ["1,0"] = "sink", ["2,0"] = "counter", ["3,0"] = "stove", ["4,0"] = "plate", ["1,1"] = "oven", ["0,1"] = "proofer", ["2,1"] = "smoker" } }; sc.Add(F(Layout.Score(S)));
                S.layout = new LayoutState { w = 10, h = 6, cells = new Dictionary<string, string> { ["0,0"] = "fridge", ["9,5"] = "sink", ["5,2"] = "counter", ["5,3"] = "stove", ["4,3"] = "stove", ["6,3"] = "oven", ["5,4"] = "oven" } }; sc.Add(F(Layout.Score(S)));
                Eq("厨房レイアウトの動線効率", string.Join("|", sc), J.Str(J.G(exp, "layout"))); S.layout = L0;
                Console.WriteLine("厨房レイアウト（動線距離・混雑・効率）をくらべました");
            }
            {
                int d0 = S.dishes, m0 = S.money, day0 = S.day; bool ro0 = S.restOwned; var q0 = S.quest; var qs = new List<string>();
                foreach (var (dd, ro, ds) in new[] { (1, false, 0), (2, true, 10), (7, true, 3), (30, false, 6), (123, true, 9) }) { S.restOwned = ro; S.dishes = ds; qs.Add(dd + ":" + string.Join(",", Quest.Pick(S, dd))); }
                S.day = 5; S.quest = null; S.money = 0; S.restOwned = true; S.dishes = 10; Quest.Get(S);
                foreach (var it in S.quest.list) { var d = Quest.DefOf(it.id); if (d.ev != "list") Quest.Ev(S, d.ev, d.n); }
                qs.Add(string.Join(",", S.quest.list.Select(x => x.id + "=" + Quest.Prog(S, x)))); qs.Add(string.Join("", S.quest.list.Select((x, i) => Quest.Claim(S, i) != null ? "1" : "0"))); qs.Add(S.money.ToString());
                Eq("今日の依頼", string.Join("|", qs), J.Str(J.G(exp, "quest")));
                {   // ショーケース（sweets2.js）
                    var sv2 = S.cafe.showcase; int m1 = S.money, d1 = S.rest.daySales;
                    S.cafe.showcase = new List<CaseItem> { new CaseItem { name = "a", match = "mitarashi", score = 64, price = 800 }, new CaseItem { name = "b", match = "dorayaki", score = 91, price = 1050 } };
                    var pays = new[] { Showcase.Sell(S, null), Showcase.Sell(S, null), Showcase.Sell(S, null) };
                    string sc = string.Join(",", new[] { 0, 40, 64, 99 }.Select(Showcase.Price)) + "|" + string.Join(",", pays) + "|" + (S.money - m1) + "|" + string.Join(",", new[] { "mitarashi", "dorayaki", "shortcake", "crepe", "karaage" }.Select(id => (Showcase.IsSweet(id) ? "1" : "0") + (Showcase.IsWagashi(id) ? "1" : "0")));
                    Eq("ショーケース", sc, J.Str(J.G(exp, "showcase")));
                    S.cafe.showcase = sv2; S.money = m1; S.rest.daySales = d1;
                }
                {   // 今ある食材で作れる料理（conv.js）
                    var si = S.inv; var sd = S.discovered;
                    S.inv = new List<Lot>(); int u = 9000;
                    foreach (var (id, amt, fresh) in new[] { ("egg", 6.0, 100.0), ("rice", 400, 100), ("onion", 2, 100), ("chicken", 300, 100), ("soy", 500, 100), ("sugar", 500, 100), ("salt", 500, 100), ("oil", 500, 100), ("flour", 200, 100), ("milk", 500, 100), ("butter", 100, 20), ("pork", 300, 100) }) S.inv.Add(new Lot { uid = u++, id = id, amt = amt, fresh = fresh, loc = "fridge", q = 2, day = 1 });
                    S.discovered = new Dictionary<string, double> { { "oyakodon", 70 }, { "tamagoyaki", 55 } };
                    var L = CanCook.List(S, null);
                    Eq("今ある食材で作れる料理", string.Join(",", L.now.Select(x => x.r.id)) + "|" + string.Join(",", L.one.Select(x => x.r.id + ":" + x.miss[0])), J.Str(J.G(exp, "cancook")));
                    S.inv = si; S.discovered = sd;
                }
                {   // お弁当（bento.js）
                    var C = new[] { new Dictionary<string, double> { { "chicken", 160 }, { "soy", 10 }, { "oil", 5 } }, new Dictionary<string, double> { { "broccoli", 90 }, { "salt", 1 } }, new Dictionary<string, double> { { "rice", 150 } }, new Dictionary<string, double> { { "egg", 100 }, { "sugar", 5 } }, new Dictionary<string, double> { { "tomato", 80 } }, new Dictionary<string, double> { { "salmon", 70 } }, new Dictionary<string, double> { { "nori", 3 }, { "rice", 120 } }, new Dictionary<string, double> { { "umeboshi", 10 } } };
                    Bento.Cand It(int k, int sc) => new Bento.Cand { comp = C[k], score = sc, w = C[k].Values.Sum() };
                    var sets = new[] { new[] { (0, 72), (1, 68), (2, 60) }, new[] { (3, 55), (4, 80) }, new[] { (5, 90), (6, 61), (7, 60), (1, 40) }, new[] { (2, 60), (7, 60) } };
                    var bx = new[] { "m", "s", "l", "m" };
                    var rs = sets.Select((st, i) => { var r = Bento.Calc(st.Select(z => It(z.Item1, z.Item2)).ToList(), bx[i]); return string.Join(":", r.total, r.combo, r.color, r.amount, string.Join("/", r.types), Bento.Price(r.total, r.W)); });
                    var rp = S.rep; S.rep = 3; var os = new List<string>(); for (int d = 1; d <= 12; d++) { var o = Bento.MakeOrder(S, d); os.Add(o != null ? o.n + "@" + o.due + o.who + o.kind : "-"); } for (int d = 60; d <= 75; d++) { var o = Bento.MakeOrder(S, d); os.Add(o != null ? o.n + o.kind : "-"); } S.rep = rp;
                    var sh = new BentoState { shelf = new List<BentoBox> { new BentoBox { box = "m", price = 1000, W = 520, hues = new List<int> { 0, 2, 6 }, types = new List<string> { "main" } }, new BentoBox { box = "s", price = 800, W = 300, hues = new List<int> { 0, 0 }, types = new List<string> { "staple" } }, new BentoBox { box = "l", price = 1500, W = 720, hues = new List<int> { 1, 2, 3 }, types = new List<string>() } } };
                    var dp = string.Join(",", new[] { "office", "school", "hanami", "undokai" }.Select(k => { var P = Bento.DeliverPlan(sh, new BentoOrder { n = 2, kind = k }); return string.Join("", P.idx) + ":" + P.pay + ":" + P.fit; }));
                    Eq("お弁当", string.Join(",", C.Select(c => string.Join("/", Bento.Types(c)) + "#" + Bento.Hue(c))) + "|" + string.Join(",", rs) + "|" + string.Join(",", os) + "|" + dp, J.Str(J.G(exp, "bento")));
                }
                S.dishes = d0; S.money = m0; S.day = day0; S.restOwned = ro0; S.quest = q0;
                Console.WriteLine("今日の依頼（選び方・進み具合・ごほうび）をくらべました");
            }
            {
                int d0 = S.dishes, m0 = S.money, day0 = S.day, w0 = S.wins; var a0 = S.ach; bool ro1 = S.restOwned; var As = new List<string>();
                foreach (var (ds, mo, dy, wi, best, fish, farm, qf, ms) in new[] { (0, 0, 1, 0, 0, 0, 0, 0, 0), (12, 50000, 5, 0, 82, 10, 3, 0, 0), (120, 1200000, 31, 1, 96, 2, 10, 10, 60000) })
                { S.restOwned = ds >= 100; S.dishes = ds; S.money = mo; S.day = dy; S.wins = wi; S.ach = new AchState { best = best, fish = fish, farm = farm, qfull = qf, maxSales = ms }; int mm = S.money; var nw = Ach.Check(S, true); As.Add(string.Join(",", nw.Select(a => a.id)) + "=" + (S.money - mm)); }
                Eq("実績の解除", string.Join("|", As), J.Str(J.G(exp, "ach")));
                S.dishes = d0; S.money = m0; S.day = day0; S.wins = w0; S.ach = a0; S.restOwned = ro1;
                Console.WriteLine("実績の解除（条件・ごほうび）をくらべました");
            }
            {
                int day0 = S.day, m0 = S.money; var e0 = S.evt; var es = new List<string>();
                for (int d = 1; d <= 125; d++) { var e = SeasonEvent.On(d); if (e != null) es.Add(d + e.id + SeasonEvent.Left(d)); var s = SeasonEvent.Soon(d); if (s.e != null && d % 7 == 0) es.Add("s" + d + s.e.id + s.k); }
                S.day = 39; S.evt = null; S.money = 0; var sup = Db.Shops.First(x => x.id == "super");
                es.Add(string.Join(",", new[] { "cabbage", "egg", "pork" }.Select(i => R(S.PriceMul(Db.Ing[i], sup)))));
                string B(bool b) => b ? "true" : "false";
                es.Add(B(SeasonEvent.Dish(S, new DishEval { match = "yakisoba", total = 59, cls = "中華" }) != null)); es.Add(B(SeasonEvent.Dish(S, new DishEval { match = "yakisoba", total = 60, cls = "中華" }) != null)); es.Add(B(SeasonEvent.Dish(S, new DishEval { match = "yakisoba", total = 90, cls = "中華" }) != null)); es.Add(S.money.ToString());
                Eq("季節のイベント", string.Join("|", es), J.Str(J.G(exp, "evt")));
                S.day = day0; S.money = m0; S.evt = e0;
                Console.WriteLine("季節のイベント（日にち・割引・ごほうび）をくらべました");
            }
            {
                int d0 = S.dishes; var r0 = S.recipes.ToList(); var a0 = S.ach; var g0 = S.goal; bool ro0 = S.restOwned; var m0 = S.rest.menu.ToList(); var st0 = S.staff.ToList(); var gs = new List<int>();
                foreach (var (ds, rc, best, ro, mn, sv2, st) in new[] { (0, 0, 0, false, 0, 0, 0), (5, 0, 0, false, 0, 0, 0), (7, 1, 72, false, 0, 0, 0), (9, 2, 80, true, 1, 4, 0), (9, 2, 80, true, 1, 10, 2) })
                {
                    S.dishes = ds; S.recipes.Clear(); for (int k = 0; k < rc; k++) S.recipes.Add(new MyRecipe()); S.ach = new AchState { best = best }; S.restOwned = ro;
                    S.rest.menu.Clear(); for (int k = 0; k < mn; k++) S.rest.menu.Add(new RestMenu()); S.goal = new GoalState { serve = sv2 }; S.staff.Clear(); for (int k = 0; k < st; k++) S.staff.Add(new Staff()); gs.Add(Goal.Index(S));
                }
                Eq("次の目標", string.Join(",", gs), J.Str(J.G(exp, "goal")));
                S.dishes = d0; S.recipes.Clear(); S.recipes.AddRange(r0); S.ach = a0; S.goal = g0; S.restOwned = ro0; S.rest.menu.Clear(); S.rest.menu.AddRange(m0); S.staff.Clear(); S.staff.AddRange(st0);
                Console.WriteLine("次の目標（進み方）をくらべました");
            }
            {
                var B0 = S.board.ToList(); var seq = new List<string>();
                foreach (var (id, g, sq) in new[] { ("onion", 0.0, "vv"), ("carrot", 0.0, "vv"), ("beef", 250.0, "vvv"), ("tofu", 0.0, "vvv"), ("salmon", 100.0, "vvv"), ("strawberry", 0.0, "vvv"), ("onion", 0.0, "hh"), ("carrot", 0.0, "hhv"), ("beef", 250.0, "hhv"), ("cabbage", 300.0, "hh"), ("salmon", 100.0, "hh") })
                {
                    S.board.Clear(); var I = Db.I(id); foreach (var q in Kitchen.MakePieces(id, g > 0 ? g : I.unitW, 2, 100)) { q.x = 0; q.y = 0; S.board.Add(q); }
                    var st = new List<string>();
                    foreach (var d in sq)
                    {
                        var q = S.board.First(x => x.ing == id); Kitchen.EzStepForTest(q, d.ToString()); var L = S.board.Where(x => x.ing == id).ToList();
                        st.Add(L.Count > 6 || L.Any(x => x.pile) ? "grp:" + Kitchen.CutStyle(L.FirstOrDefault(x => x.pile) ?? L[0]) + ":" + Math.Round(L.Sum(x => x.w), MidpointRounding.AwayFromZero)
                            : string.Join("+", L.Select(x => Kitchen.CutStyle(x) + ":" + Math.Round(x.w, MidpointRounding.AwayFromZero)).OrderBy(z => z, StringComparer.Ordinal)));
                    }
                    seq.Add(id + ":" + sq + "=" + string.Join(">", st));
                }
                Eq("かんたんに切る", string.Join(" | ", seq), J.Str(J.G(exp, "ezcut")));
                S.board.Clear(); S.board.AddRange(B0);
                Console.WriteLine("かんたんに切る（野菜・肉）をくらべました");
            }
            {
                var B0 = S.board.ToList(); var lo = S.layoutOwned.ToList(); double sh0 = S.sharp; int st0 = S.facStove; var seq = new List<string>();
                S.layoutOwned.Add("fproc"); S.layoutOwned.Add("peeler");
                foreach (var (id, g, act) in new[] { ("onion", 0.0, "v"), ("carrot", 0.0, "h"), ("beef", 250.0, "v"), ("tofu", 0.0, "v"), ("potato", 0.0, "p"), ("carrot", 0.0, "pv") })
                {
                    S.board.Clear(); var I = Db.I(id); foreach (var q in Kitchen.MakePieces(id, g > 0 ? g : I.unitW, 2, 100)) { q.x = 0; q.y = 0; S.board.Add(q); }
                    foreach (var c in act) { var sel = S.board.ToList(); if (c == 'p') Equip2.Peel(sel); else Equip2.Proc(sel, c.ToString()); }
                    var L = S.board.Where(x => x.ing == id).ToList();
                    seq.Add($"{id}:{act}={(L.Count > 6 || L.Any(x => x.pile) ? "grp" : L.Count.ToString())}:{Kitchen.CutStyle(L.FirstOrDefault(x => x.pile) ?? L[0])}:{Math.Round(L.Sum(x => x.w), MidpointRounding.AwayFromZero)}:{(L[0].peel == null ? "-" : R(L[0].peel.Value).ToString())}");
                }
                string pt0 = S.panTool; S.panTool = "nonstick"; S.facStove = 2; var P = Cook.Pan; int h0 = P.heat; double T0 = P.T; P.heat = 6; P.T = 22; for (int i = 0; i < 10; i++) Cook.PanStep(1); seq.Add("pan:" + R(P.T)); P.heat = h0; P.T = T0;
                {
                    var pa0 = S.pan; var po0 = S.pot; var pa20 = S.pan2; var po20 = S.pot2; int sp0 = S.s2Pan, so0 = S.s2Pot; var min0 = S.min; S.facStove = 0; S.layoutOwned.Add("stove2");
                    S.pan = new PanState(); S.pot = new PotState(); S.pan2 = null; S.pot2 = null; S.s2Pan = 1; S.s2Pot = 1;
                    S.pan.heat = 7; Equip2.Swap("pan"); S.pan.heat = 4; S.pot.pool.water = 500; S.pot.pool.w = 500; S.pot.heat = 9; Equip2.Swap("pot"); S.pot.pool.water = 300; S.pot.pool.w = 300; S.pot.heat = 3;
                    for (int i = 0; i < 40; i++) Cook.Simulate(1);
                    seq.Add("s2:" + string.Join(",", new[] { S.pan.T, S.pan2.T, S.pot.T, S.pot2.T }.Select(R)) + ":" + Equip2.Cur("pan") + Equip2.Cur("pot"));
                    S.pan = pa0; S.pot = po0; S.pan2 = pa20; S.pot2 = po20; S.s2Pan = sp0; S.s2Pot = so0; S.min = min0; S.layoutOwned.Remove("stove2");
                }
                S.panTool = pt0; S.facStove = st0; S.sharp = sh0; S.board.Clear(); S.board.AddRange(B0); S.layoutOwned.Clear(); foreach (var x in lo) S.layoutOwned.Add(x);
                Eq("料理を速くする機材", string.Join(" | ", seq), J.Str(J.G(exp, "equip2")));
                Console.WriteLine("フードプロセッサー・皮むき機・コンロの火力をくらべました");
            }
            {
                // セーブスロット：スロット2に保存→スロット3にコピー→スロット1は前のまま
                int slot0 = State.Slot; var keep = State.S; State.SetSlot(1); State.Save(); int m1 = State.S.money;
                State.SetSlot(2); State.S.money = m1 + 777; State.Save(); State.CopySlot(3);
                State.SetSlot(1); State.Load(); int a1 = State.S.money; State.SetSlot(3); State.Load(); int a3 = State.S.money;
                bool d2 = State.SlotDesc(2) != null && State.SlotDesc(2).Contains("日目"); State.ClearSlot(3); bool gone = !State.HasSlot(3);
                Eq("セーブスロット", $"{a1 == m1}|{a3 == m1 + 777}|{d2}|{gone}", "True|True|True|True");
                State.S = keep; keep.money = m1; State.SetSlot(slot0);
                Console.WriteLine("セーブスロット（保存・読み込み・コピー・削除）を確かめました");
            }
            {
                // セーブの引っ越し：ファイル・文字で書き出して別の枠に読み込む
                int slot0 = State.Slot; var keep = State.S; State.SetSlot(1); int m1 = keep.money;
                var file = SaveMove.FileText(1); var txt = SaveMove.CopyText(1);
                var e1 = SaveMove.Check(file, out var raw1, out var d1); var e2 = SaveMove.Check(txt, out var raw2, out var d2);
                State.ClearSlot(2); SaveMove.Put(2, raw1); State.ClearSlot(3); SaveMove.Put(3, raw2);
                State.SetSlot(2); State.Load(); int a2 = State.S.money; State.SetSlot(3); State.Load(); int a3 = State.S.money;
                var bad = new[] { SaveMove.Check("CLB1.abc", out _, out _), SaveMove.Check("{\"app\":\"cookinglife\",\"kind\":\"browser\"}", out _, out _), SaveMove.Check(txt.Substring(0, txt.Length / 2), out _, out _), SaveMove.Check("hello", out _, out _), SaveMove.Check("", out _, out _) };
                Eq("セーブの引っ越し", $"{e1 == null}|{e2 == null}|{a2 == m1}|{a3 == m1}|{d1 == d2}|{bad.All(b => b != null)}", "True|True|True|True|True|True");
                State.ClearSlot(2); State.ClearSlot(3); State.S = keep; State.SetSlot(slot0);
                Console.WriteLine("セーブの引っ越し（書き出し・読み込み・壊れたデータ）を確かめました：" + string.Join("／", bad));
            }
            {   // ひき肉・すり身
                var exps = J.Str(J.G(exp, "grind")).Split('|'); var bp = S.board.ToList(); double sk = S.Skill("knife"); var mz = S.research.minces.ToList(); var res = new List<string>();
                foreach (var (e, kn) in new[] { (exps[0], 0.0), (exps[1], 900.0) })
                {
                    var ids = e.Split(',')[0].Split('+'); S.board.Clear(); S.skills["knife"] = kn;
                    var ps = ids.Select((id, i) => { var p = Kitchen.MakePieces(id, 180 - i * 60, 4 - i, 96 - i * 6)[0]; p.x = 10 - i * 40; p.y = i * 20; p.ext[4] = 1.5 * i; return p; }).ToList(); S.board.AddRange(ps);
                    var o = Parts.Grind(S, ps); var m = S.research.minces[0];
                    res.Add(string.Join(",", string.Join("+", ids), o.ing, o.name, R(o.w), o.q, R(o.fresh), string.Join(";", o.origin.Select(kv => kv.Key + ":" + R(kv.Value))), string.Join(";", o.ext.Select(R)), o.ground ? "true" : "false", m.g, m.fat, m.loss, S.board.Count));
                }
                Eq("ひき肉・すり身", string.Join("|", res), string.Join("|", exps));
                S.board.Clear(); S.board.AddRange(bp); S.skills["knife"] = sk; S.research.minces.Clear(); S.research.minces.AddRange(mz);
                Console.WriteLine("ひき肉・すり身（配合・脂・うま味・名前・記録）をくらべました");
            }
            {   // 新しい保存データ（レイアウト・テンプレート・ひき肉・オリジナル調味料）が保存→読み込みで残るか
                Layout.L(S).cells["4,4"] = "smoker"; S.layout.w = 10;
                S.templates.Add(new PlateTpl { name = "T1", type = "deep", items = { new TplItem { ing = "egg", x = 12.5, y = -3, rot = .7 } }, sauces = { new TplSauce { w = 3, pts = { new[] { 1.0, 2.0 } } } } });
                var gp = Kitchen.MakePieces("mince", 100, 3, 90)[0]; gp.ground = true; gp.origin = new Dictionary<string, double> { ["b_sirloin"] = 80, ["pork"] = 20 }; S.board.Add(gp);
                S.research.minces.Insert(0, new MinceRec { day = 3, name = "ひき肉（テスト）", g = 100, fat = 25, loss = 3 });
                var sc0 = new CustomIng { id = "c_test", baseId = "soy", name = "特製だれ", taste = new double[] { 1, 2, 0, 0, 3, 0, 0, 1 }, sauceCol = "#7a3b1c", water = .6, shelf = 21 }; S.custom.Add(sc0); Db.AddCustom(sc0); S.InvAdd("c_test", 50, 3, 100, "fridge");
                State.Save(); State.Load(); S = State.S;
                var g2 = S.board.Last(); var cI = Db.I("c_test");
                string got = string.Join("/", S.layout.w, S.layout.cells["4,4"], S.templates.Last().name, S.templates.Last().type, S.templates.Last().items[0].x, S.templates.Last().sauces[0].pts[0][1], g2.ground, R(g2.origin["pork"]), S.research.minces[0].name, cI?.name, cI?.cat, cI?.kind, cI?.liq, S.InvAmt("c_test"));
                Eq("新しい保存データ", got, "10/smoker/T1/deep/12.5/2/True/20/ひき肉（テスト）/特製だれ/オリジナル調味料/season/#7a3b1c/50");
                S.layout = null; S.templates.Clear(); S.board.Remove(g2); S.research.minces.RemoveAt(0); S.custom.RemoveAll(c => c.id == "c_test"); S.inv.RemoveAll(l => l.id == "c_test"); State.Save();
                Console.WriteLine("新しい保存データ（レイアウト・テンプレート・ひき肉・オリジナル調味料）の保存と読み込みを確かめました");
            }
            {   // ログインボーナス
                var inv0 = S.inv.ToList(); int m0 = S.money, day0 = S.day; var lg0 = S.login; S.inv.Clear(); S.money = 0; S.login = null; var log = new List<string>();
                foreach (var dd in new[] { 1, 61 }) { S.day = dd; for (int i = 0; i < 7; i++) { LoginBonus.L(S).last = "x"; int d = LoginBonus.Claim(S); log.Add(d + ":" + S.money + ":" + LoginBonus.Label(S, d)); } }
                log.Add(string.Join(";", S.inv.Select(l => string.Join(",", l.id, R(l.amt), l.q, R(l.fresh))))); log.Add($"[{S.login.step},{S.login.total}]");
                Eq("ログインボーナス", string.Join("|", log), J.Str(J.G(exp, "login")));
                S.inv.Clear(); S.inv.AddRange(inv0); S.money = m0; S.day = day0; S.login = lg0;
                Console.WriteLine("ログインボーナス（7日分×2回・季節のセット）をくらべました");
            }
        }
        Console.WriteLine(bad == 0 ? $"OK：店の品 {n} 件・天気・鮮度・容量・セーブ・在庫の出し入れが、すべてブラウザ版と同じでした" : $"ちがうところが {bad} 件ありました");
        return bad == 0 ? 0 : 1;
    }
}
