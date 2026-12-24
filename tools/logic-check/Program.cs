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
        Console.WriteLine(bad == 0 ? $"OK：店の品 {n} 件・天気・鮮度・容量・セーブ・在庫の出し入れが、すべてブラウザ版と同じでした" : $"ちがうところが {bad} 件ありました");
        return bad == 0 ? 0 : 1;
    }
}
