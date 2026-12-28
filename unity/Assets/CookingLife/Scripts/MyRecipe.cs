// 保存したレシピのデータ（ブラウザ版 S.recipes）
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace CookingLife
{
    /// <summary>保存したレシピ（ブラウザ版 S.recipes の1件）</summary>
    public class MyRecipe
    {
        public int uid, score, day; public string name, cls, match, plateType;
        public double taste, texture, aroma, look, tech, creat, cost, W;
        public double ms = -1;   // 保存したときのレシピ一致度（ブラウザ版 r.ms、前のデータは -1）
        public List<(string id, double g)> ings = new List<(string, double)>();
        public List<string> steps = new List<string>();
        public string byStaff;   // スタッフが考えたまかない
        public string drink; public double[] c; public double temp;   // ドリンクのとき（種類・味・温度）
        /// <summary>材料の顔ぶれ（ブラウザ版 r.sig：調味料と水をのぞいた食材 id を並べたもの）</summary>
        public List<string> Sig => ings.Select(i => i.id).Where(id => drink != null || (id != "water" && Db.I(id)?.kind != "season")).Distinct().OrderBy(id => id, System.StringComparer.Ordinal).ToList();
        public List<(string ing, string cut)> cuts = new List<(string, string)>();
        public List<SeasonEv> seasonings = new List<SeasonEv>();

        static string N(double v) => v.ToString("0.###", CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", "\\n") + "\"";
        public string ToJson() =>
            $"{{\"uid\":{uid},\"ms\":{N(ms)},\"score\":{score},\"day\":{day},\"name\":{Q(name)},\"cls\":{Q(cls)},\"match\":{Q(match)},\"plateType\":{Q(plateType)},\"byStaff\":{Q(byStaff)},\"drink\":{Q(drink)},\"temp\":{N(temp)},\"c\":{(c == null ? "null" : "[" + string.Join(",", c.Select(N)) + "]")}," +
            $"\"sub\":[{N(taste)},{N(texture)},{N(aroma)},{N(look)},{N(tech)},{N(creat)}],\"cost\":{N(cost)},\"W\":{N(W)}," +
            $"\"ings\":[{string.Join(",", ings.Select(i => $"[{Q(i.id)},{N(i.g)}]"))}],\"steps\":[{string.Join(",", steps.Select(Q))}]," +
            $"\"cuts\":[{string.Join(",", cuts.Select(c => $"[{Q(c.ing)},{Q(c.cut)}]"))}]," +
            $"\"seasonings\":[{string.Join(",", seasonings.Select(s => $"{{\"id\":{Q(s.id)},\"g\":{N(s.g)},\"st\":{Q(s.st)},\"T\":{N(s.T)},\"when\":{Q(s.when)}}}"))}]}}";
        /// <summary>完成画面で料理のイラストが出たレシピなら、その料理の id（ブラウザ版 rcpArtRid）</summary>
        public string ArtRid => match == null || cls == "調理失敗" ? null : ms >= 0 ? (ms >= .7 ? match : null) : cls == "創作料理" ? null : match;
        public static MyRecipe FromJson(object o)
        {
            var r = new MyRecipe { ms = J.D(o, "ms", -1), uid = J.I(o, "uid"), score = J.I(o, "score"), day = J.I(o, "day"), name = J.S(o, "name"), cls = J.S(o, "cls"), match = J.S(o, "match", null), plateType = J.S(o, "plateType", null), byStaff = J.S(o, "byStaff", null), drink = J.S(o, "drink", null), temp = J.D(o, "temp"), cost = J.D(o, "cost"), W = J.D(o, "W") };
            var sub = J.L(J.G(o, "sub")); double S(int i) => i < sub.Count && sub[i] is double d ? d : 0;
            var cc = J.L(J.G(o, "c")); if (cc.Count == 8) r.c = cc.Select(x => x is double dv ? dv : 0).ToArray();
            r.taste = S(0); r.texture = S(1); r.aroma = S(2); r.look = S(3); r.tech = S(4); r.creat = S(5);
            foreach (var x in J.L(J.G(o, "ings"))) { var l = J.L(x); if (l.Count >= 2) r.ings.Add((J.Str(l[0]), l[1] is double d ? d : 0)); }
            foreach (var x in J.L(J.G(o, "steps"))) r.steps.Add(J.Str(x));
            foreach (var x in J.L(J.G(o, "cuts"))) { var l = J.L(x); if (l.Count >= 2) r.cuts.Add((J.Str(l[0]), J.Str(l[1]))); }
            foreach (var x in J.L(J.G(o, "seasonings"))) r.seasonings.Add(new SeasonEv { id = J.S(x, "id"), g = J.D(x, "g"), st = J.S(x, "st"), T = J.D(x, "T"), when = J.S(x, "when") });
            return r;
        }
    }
}
