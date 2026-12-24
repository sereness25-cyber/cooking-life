// Unity 版の計算がブラウザ版と同じか確かめる（expected.json はブラウザ版で作った答え）
using System;
using System.IO;
using System.Linq;
using CookingLife;

class Program
{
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
        Console.WriteLine(bad == 0 ? $"OK：店の品 {n} 件・天気・鮮度・容量・セーブ・在庫の出し入れが、すべてブラウザ版と同じでした" : $"ちがうところが {bad} 件ありました");
        return bad == 0 ? 0 : 1;
    }
}
