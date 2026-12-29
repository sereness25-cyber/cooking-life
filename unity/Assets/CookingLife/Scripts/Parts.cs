// 部位研究・解体（ブラウザ版 parts.js の個体・解体・熟成・目利き・科学分析・研究ノートと、ranch.js の buildAnat の上書き）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    /// <summary>個体（ブラウザ版 ind）</summary>
    public class Ind { public string no, breed, grade, origin, sex, feed; public double fatMul = 1, tenderMul = 1, wMul, yolk; public int day, days, cost; public bool farm; }
    /// <summary>未解体の残り（ブラウザ版 l.rem）</summary>
    public class AnatSt { public Dictionary<string, double> parts = new Dictionary<string, double>(); public double start; public bool clean; public List<string> taken = new List<string>(); }
    /// <summary>熟成中（ブラウザ版 l.age）</summary>
    public class AgeSt { public string type; public int plan, days; public double startAmt, lost; public bool spoiled; }
    public class AnatDef { public string id, name, sp, proc, license; public double w; public List<string> map = new List<string>(); public Dictionary<char, string> key = new Dictionary<char, string>(); public Dictionary<char, double> th = new Dictionary<char, double>(); }
    public class AgeT { public string id, name, need, note; public int[] days; public string[] sp; public double loss, trim, umami, aroma, tender; public int peak; }
    public class Lab { public double fat, water, protein, coll, shear, glu, imp, ph, grain; public double? kval; }
    public class PartRec { public int n, day, labDay; public double[] est; public Lab lab; }   // est = fat, ten, col, fr
    public class ButchRec { public int day, total, meat, target, waste, toxic, remain, mins; public double yield; public string item, id, who; public int remUid; public Ind ind; public List<(string n, int g, string t)> outs = new List<(string, int, string)>(); }
    public class MinceRec { public int day, g, fat, loss; public string name; }
    public class AgeRec { public int day, days, start, outG, lost, trim; public string name, type; public bool spoiled; }
    public class DishRec { public int day, total; public string name, parts; public double tex, taste; }
    public class LabRec { public int day; public string id, name, ind; public Lab res; }
    public class ResearchState
    {
        public Dictionary<string, PartRec> parts = new Dictionary<string, PartRec>();
        public List<ButchRec> butchery = new List<ButchRec>(); public List<DishRec> dishes = new List<DishRec>(); public List<AgeRec> aging = new List<AgeRec>(); public List<MinceRec> minces = new List<MinceRec>(); public List<LabRec> labs = new List<LabRec>();
    }
    public class Appr { public string look, smell, touch, use; public double fat, ten, col, fr; }

    public static class Parts
    {
        public static readonly Dictionary<string, Part> Def = new Dictionary<string, Part>();      // ブラウザ版 PARTS（食材になっていない部位も入る）
        public static readonly List<string> Order = new List<string>();
        public static readonly Dictionary<string, AnatDef> Anat = new Dictionary<string, AnatDef>();
        public static readonly Dictionary<string, double[]> Base = new Dictionary<string, double[]>();
        public static readonly Dictionary<string, (string child, double f)[]> Subp = new Dictionary<string, (string, double)[]>
        { { "b_fillet", new[] { ("b_chateau", .22) } }, { "b_ribloin", new[] { ("b_ribcap", .25) } }, { "t_otoro", new[] { ("t_jabara", .4) } } };
        public static readonly Dictionary<string, AgeT> AgeTs = new Dictionary<string, AgeT>
        {
            { "dry", new AgeT { id = "dry", name = "ドライエイジング", days = new[] { 14, 21, 28, 40 }, need = "agingfridge", sp = new[] { "beef", "pork", "game" }, loss = .007, trim = .15, umami = .028, aroma = .05, tender = .009, note = "乾かして水分を抜くので、うま味と熟成の香りがぎゅっと増えます。表面は削り取る必要があります" } },
            { "wet", new AgeT { id = "wet", name = "ウェットエイジング", days = new[] { 7, 14, 21 }, sp = new[] { "beef", "pork", "game" }, loss = .001, trim = .02, umami = .016, aroma = .01, tender = .008, note = "真空パックで冷蔵します。量があまり減らず、やわらかくなります" } },
            { "fish", new AgeT { id = "fish", name = "魚の熟成（寝かせ）", days = new[] { 2, 3, 5 }, sp = new[] { "tuna", "fish", "salmon" }, loss = .01, trim = .03, umami = .09, aroma = 0, tender = .02, note = "寝かせるとうま味が増えます。寝かせすぎると傷みます", peak = 3 } },
        };
        public static readonly (string k, string n)[] RsSp = { ("beef", "牛"), ("beefO", "牛ホルモン"), ("pork", "豚"), ("porkO", "豚ホルモン"), ("chicken", "鶏"), ("chickenO", "鶏ホルモン"), ("game", "ジビエ"), ("tuna", "マグロ"), ("salmon", "鮭"), ("fish", "魚"), ("fugu", "ふぐ"), ("crab", "カニ"), ("squid", "イカ"), ("scallop", "ホタテ"), ("byp", "副産物") };
        static readonly Dictionary<string, (string n, string g, double f, double t)[]> Breeds = new Dictionary<string, (string, string, double, double)[]>
        {
            { "beef", new[] { ("ホルスタイン（国産牛）", "C2", .75, .92), ("アンガス牛（輸入）", "—", .85, .97), ("交雑牛", "B3", 1, 1), ("黒毛和牛", "A4", 1.25, 1.06), ("黒毛和牛", "A5", 1.42, 1.1) } },
            { "pork", new[] { ("輸入豚", "—", .9, .95), ("三元豚", "上", 1, 1), ("三元豚", "極上", 1.05, 1.03), ("鹿児島黒豚", "特選", 1.12, 1.06), ("イベリコ豚", "ベジョータ", 1.3, 1.05) } },
            { "chicken", new[] { ("ブロイラー", "—", 1, 1), ("ブロイラー", "—", 1, 1), ("銘柄鶏", "—", .95, 1.02), ("地鶏（比内地鶏）", "—", .9, .9), ("地鶏（名古屋コーチン）", "—", .92, .92) } },
            { "fish", new[] { ("養殖", "—", 1.15, 1), ("養殖", "—", 1.1, 1), ("天然", "—", .95, 1.02), ("天然", "活け締め", 1, 1.05), ("天然", "神経締め", 1, 1.08) } },
        };
        static readonly Dictionary<string, string[]> Origins = new Dictionary<string, string[]>
        {
            { "beef", new[] { "北海道", "宮崎", "鹿児島", "岩手", "豪州", "米国" } }, { "pork", new[] { "鹿児島", "千葉", "茨城", "群馬", "スペイン", "カナダ" } },
            { "chicken", new[] { "宮崎", "鹿児島", "秋田", "愛知", "岩手" } }, { "fish", new[] { "大間", "銚子", "三陸", "石巻", "下関", "長崎", "北海道" } },
        };
        public static Ind NextInd;   // ブラウザ版 PTX.nextInd（在庫に入れるときに付ける個体）

        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double R() => Rest.Random01();
        static double Rd(double v) => Math.Round(v, MidpointRounding.AwayFromZero);
        /// <summary>まな板の生の肉・魚の部位か（ブラウザ版 isMeatPart）</summary>
        public static bool IsMeatPart(Piece q)
        {
            if (q.ground || q.form != "solid" && q.form != "paste") return false; double m = 0;
            foreach (var kv in q.comp) { var I = Db.I(kv.Key); if (I != null && Db.ProfOf(kv.Key).meat && I.kind != "paste") m += kv.Value; }
            return m > q.w * .8 && q.maxCore < 40;
        }
        public static bool IsFishSel(List<Piece> sel) => sel.All(q => q.comp.Keys.All(k => Db.I(k)?.prof == "fish"));
        /// <summary>選んだ部位を、配合を記録したままひき肉・すり身にする（ブラウザ版 grindSelected）。できたものを返す</summary>
        public static Piece Grind(State S, List<Piece> sel0)
        {
            var sel = sel0.Where(IsMeatPart).ToList(); if (sel.Count == 0) return null;
            bool fish = IsFishSel(sel);
            var origin = new Dictionary<string, double>(); double w = 0, qs = 0, fr = 100, x = 0, y = 0; var ext = new double[8];
            foreach (var p in sel) { foreach (var kv in p.comp) origin[kv.Key] = (origin.TryGetValue(kv.Key, out var v) ? v : 0) + kv.Value; w += p.w; qs += p.q * p.w; fr = Math.Min(fr, p.fresh); x += p.x; y += p.y; for (int i = 0; i < 8; i++) ext[i] += p.ext[i]; }
            double loss = fish ? .08 : .03 + Math.Max(0, .03 - Db.Lvl(S.Skill("knife")) * .003);
            double g = w * (1 - loss); foreach (var k in origin.Keys.ToList()) origin[k] *= 1 - loss;
            var outP = Kitchen.MakePieces(fish ? "surimi" : "mince", g, (int)Rd(qs / w), fr)[0];
            outP.comp = new Dictionary<string, double> { [fish ? "surimi" : "mince"] = g }; outP.origin = origin; outP.ground = true; outP.x = x / sel.Count; outP.y = y / sel.Count;
            for (int i = 0; i < 8; i++) outP.ext[i] = ext[i] * (1 - loss);
            double fat = 0, um = 0; foreach (var kv in origin) { var pd = Db.I(kv.Key)?.part; if (pd != null) { fat += pd.fat * kv.Value; um += (pd.umami != 0 ? pd.umami : 1) * kv.Value; } }
            fat /= g; um /= g; var bt = Db.I(outP.ing).taste; outP.ext[6] += bt[6] * g * (fat / .2 - 1) * .6; outP.ext[4] += bt[4] * g * (um - 1);
            var top = origin.OrderByDescending(kv => kv.Value).Take(3).Select(kv => $"{PartOf(kv.Key)?.lb ?? Db.I(kv.Key)?.name}{Rd(kv.Value / g * 100)}%");
            outP.name = $"{(fish ? "すり身" : "ひき肉")}（{string.Join("・", top)}）";
            foreach (var p in sel) S.board.Remove(p);
            Kitchen.Place(outP); S.board.Add(outP); S.boardDirty = true;   // ブラウザ版 addPieceTo('board') → placePiece
            S.research.minces.Insert(0, new MinceRec { day = S.day, name = outP.name, g = (int)Rd(g), fat = (int)Rd(fat * 100), loss = (int)Rd(w * loss) }); if (S.research.minces.Count > 40) S.research.minces.RemoveRange(40, S.research.minces.Count - 40);
            return outP;
        }
        static double R1(double v) => Math.Round(v * 10, MidpointRounding.AwayFromZero) / 10;

        public static void Load(object o)
        {
            Def.Clear(); Order.Clear(); Anat.Clear(); Base.Clear();
            foreach (var x in J.L(J.G(o, "parts")))
            {
                var p = new Part { sp = J.S(x, "sp"), lb = J.S(x, "lb"), fat = J.D(x, "fat"), tender = J.D(x, "tender"), coll = J.D(x, "coll"), umami = J.D(x, "umami"), grain = J.D(x, "grain"), crunchy = J.D(x, "crunchy"), byp = J.B(x, "byp"), toxic = J.B(x, "toxic") };
                var id = J.S(x, "id"); Def[id] = p; Order.Add(id);
            }
            foreach (var x in J.L(J.G(o, "anat")))
            {
                var a = new AnatDef { id = J.S(x, "id"), name = J.S(x, "name"), sp = J.S(x, "sp"), proc = J.S(x, "proc", null), license = J.S(x, "license", null), w = J.D(x, "w") };
                foreach (var r in J.L(J.G(x, "map"))) a.map.Add(J.Str(r));
                if (J.O(J.G(x, "key")) != null) foreach (var kv in J.O(J.G(x, "key"))) a.key[kv.Key[0]] = J.Str(kv.Value);
                if (J.O(J.G(x, "th")) != null) foreach (var kv in J.O(J.G(x, "th"))) a.th[kv.Key[0]] = kv.Value is double d ? d : 1;
                Anat[a.id] = a;
            }
            if (J.O(J.G(o, "psp")) != null) foreach (var kv in J.O(J.G(o, "psp"))) Base[kv.Key] = J.L(J.G(kv.Value, "base")).Select(v => v is double d ? d : 0).ToArray();
        }

        public static bool IsAnat(string id) => Db.I(id)?.anat != null;
        public static Part PartOf(string id) => Def.TryGetValue(id, out var p) ? p : null;
        public static bool IsMeatKey(string k) => k != null && k != "WASTE" && k != "TOXIC" && !(PartOf(k)?.toxic ?? false) && !(PartOf(k)?.byp ?? false) && k != "ara" && !k.StartsWith("gara_") && !k.StartsWith("w_");
        public static bool IsWasteKey(string k) => k == "WASTE" || k == "TOXIC" || (PartOf(k)?.toxic ?? false);
        public static string PartLabel(string k) => k == "WASTE" ? "廃棄（皮・筋・内臓）" : (PartOf(k)?.toxic ?? false) ? $"{PartOf(k).lb}（有毒・廃棄）" : k == "ara" ? "中骨・アラ" : Db.I(k)?.name ?? PartOf(k)?.lb ?? k;
        public static string SpName(string sp) => sp switch { "beef" => "牛", "pork" => "豚", "chicken" => "鶏", "tuna" => "マグロ", "salmon" => "鮭", "fugu" => "ふぐ", "crab" => "カニ", "squid" => "イカ", "scallop" => "ホタテ", _ => sp };
        public static string SuitOf(Part pd)
        {
            if (pd.toxic) return "食べられません（猛毒）"; if (pd.byp) return "だし・スープ・脂"; if (pd.crunchy != 0) return "炒め・焼き・和え物（コリコリ）"; if (pd.coll > .55) return "煮込み・スープ";
            if (new[] { "tuna", "fish", "salmon", "fugu", "squid", "scallop" }.Contains(pd.sp) && pd.tender > .7) return "刺身・寿司・焼き";
            if (pd.tender > .78 && pd.fat > .2) return "ステーキ・焼肉"; if (pd.tender > .75) return "ロースト・カツ・低温調理"; if (pd.fat > .35) return "角煮・焼肉・炒め"; return "薄切り・炒め・ひき肉";
        }
        public static string IndText(Ind i, bool full = true) => i == null ? "" : $"{i.breed}{(i.grade != null && i.grade != "—" ? " " + i.grade : "")}・{i.origin}" + (full ? $"・{i.no}" : "");

        // ---- 個体 ----
        public static Ind MakeInd(State S, string id, int q)
        {
            var I = Db.I(id); string sp = I?.anat != null && Anat.TryGetValue(I.anat, out var A) ? A.sp : PartOf(id)?.sp ?? "beef";
            string grp = sp == "beef" || sp == "beefO" || sp == "game" ? "beef" : sp == "pork" || sp == "porkO" ? "pork" : sp == "chicken" || sp == "chickenO" ? "chicken" : "fish";
            var L = Breeds[grp]; int bi = (int)Clamp(Rd((q == 0 ? 2 : q) - 1 + (R() - .5) * 1.2), 0, L.Length - 1); var b = L[bi]; var O = Origins[grp];
            string no = $"{(grp == "fish" ? "F" : grp == "beef" ? "B" : grp == "pork" ? "P" : "C")}{S.day:000}-{(int)(R() * 9000 + 1000)}";
            var ind = new Ind { no = no, breed = b.n, grade = b.g, origin = O[(int)(R() * O.Length)], day = S.day };
            ind.fatMul = R1(b.f * (.9 + R() * .2) * 100) / 100; ind.tenderMul = Math.Round(b.t * (.95 + R() * .1) * 100, MidpointRounding.AwayFromZero) / 100; ind.sex = R() < .5 ? "♀" : "♂";
            return ind;
        }
        /// <summary>在庫に入れたあとに個体をつける（ブラウザ版 parts.js の invAdd の上書き）</summary>
        public static void AfterAdd(State S, Lot l, string id, int q)
        {
            var I = Db.I(id); if (l == null || l.ind != null || I == null) return;
            if (NextInd != null || ((I.anat != null || I.part != null) && !(I.part?.byp ?? false) && I.cat != "だし素材・副産物")) l.ind = NextInd ?? MakeInd(S, id, q);
        }
        public static bool Held(Lot l) => l.rem != null || l.subTaken != null;

        // ---- 解体 ----
        public class Built { public List<string> cells = new List<string>(); public List<double> W = new List<double>(); public double total; }
        public static Built BuildAnat(string id, Ind ind)
        {
            var A = Anat[id]; var map = A.map.ToList(); var key = new Dictionary<char, string>(A.key);
            if (A.proc == "tuna")
            {
                int Wd = 34, Hd = 12; double fm = ind != null ? ind.fatMul : 1; map = new List<string>();
                for (int y = 0; y < Hd; y++)
                {
                    var sb = new StringBuilder();
                    for (int x = 0; x < Wd; x++)
                    {
                        if (y == Hd - 1) { sb.Append(x < 2 || x > Wd - 3 ? ' ' : 'K'); continue; }
                        if (x == 0) { sb.Append('B'); continue; } if (x == 1) { sb.Append('N'); continue; }
                        if (y <= 1 && x > 4 && x < 20) { sb.Append('X'); continue; }
                        double fat = (.03 + Math.Pow(y / (double)(Hd - 1), 2.2) * .5 + (x / (double)Wd) * .06) * fm;
                        sb.Append(fat > .34 ? 'O' : fat > .16 ? 'C' : 'A');
                    }
                    map.Add(sb.ToString());
                }
            }
            if (A.proc == "salmon" && ind != null) map = map.Select(r => { int i = r.IndexOf("WWWWWWWW"); return i < 0 ? r : r.Substring(0, i) + (ind.sex == "♀" ? "IIIIIIII" : "QQQQWWWW") + r.Substring(i + 8); }).ToList();
            if (A.proc == "fugu" && ind != null && ind.sex == "♂") map = map.Select(r => { int i = r.IndexOf("OOO"); return i < 0 ? r : r.Substring(0, i) + "SSS" + r.Substring(i + 3); }).ToList();
            var bt = new Built(); double tot = 0; int cols = map[0].Length;
            foreach (var row in map) for (int x = 0; x < cols; x++)
            {
                char ch = x < row.Length ? row[x] : ' '; if (ch == ' ' || !key.TryGetValue(ch, out var k) || k == null) continue;
                bt.cells.Add(k); double w = A.th.TryGetValue(ch, out var t) ? t : 1; bt.W.Add(w); tot += w;
            }
            double total = Db.I(id).unitW * (ind != null ? Clamp(.94 + R() * .12, .88, 1.12) : 1);
            for (int i = 0; i < bt.W.Count; i++) bt.W[i] *= total / tot;
            bt.total = total;
            if (ind != null && ind.wMul > 0) { double f = Db.I(id).unitW * ind.wMul / bt.total; for (int i = 0; i < bt.W.Count; i++) bt.W[i] *= f; bt.total *= f; }
            return bt;
        }
        public static AnatSt AnatState(string id, Ind ind)
        {
            var bt = BuildAnat(id, ind); var st = new AnatSt { start = bt.total };
            for (int i = 0; i < bt.cells.Count; i++) st.parts[bt.cells[i]] = (st.parts.TryGetValue(bt.cells[i], out var v) ? v : 0) + bt.W[i];
            return st;
        }
        static (int uid, AnatSt st) prev;
        /// <summary>解体前の状態（まだ解体していない丸ごとは、最初に見たときに重さを決めて覚えておく）</summary>
        public static AnatSt LotState(Lot l) { if (l.rem != null) return l.rem; if (prev.st == null || prev.uid != l.uid) prev = (l.uid, AnatState(l.id, l.ind)); return prev.st; }
        public static double RemWeight(AnatSt st) => st.parts.Values.Sum();
        public static (int knife, int kaitai) Skill(State S) => (Db.Lvl(S.Skill("knife")), S.SpecLv("kaitai"));
        public static double LossRate((int knife, int kaitai) sk) => Clamp(.05 - sk.knife * .003 - sk.kaitai * .005, .008, .05);
        public static int Minutes(AnatSt st, IEnumerable<string> keys, (int knife, int kaitai) sk)
        {
            var ks = keys.ToList(); double g = ks.Sum(k => st.parts.TryGetValue(k, out var v) ? v : 0);
            return (int)Math.Max(3, Rd((4 + ks.Count * 2.5 + g / 1000 * 5 + (st.clean ? 0 : st.start / 1000 * 3)) * Clamp(1.35 - sk.knife * .04 - sk.kaitai * .05, .5, 1.35)));
        }
        static AnatSt Copy(AnatSt s) => new AnatSt { parts = new Dictionary<string, double>(s.parts), start = s.start, clean = s.clean, taken = s.taken.ToList() };

        /// <summary>選んだ部位を自動で解体する（ブラウザ版 autoButcher）。err を返すか記録を返す</summary>
        public static (string err, ButchRec rec, List<string> msgs) AutoButcher(State S, int uid, IEnumerable<string> keys0, string who = null, (int knife, int kaitai)? skIn = null)
        {
            var msgs = new List<string>();
            var l = S.inv.FirstOrDefault(x => x.uid == uid); if (l == null || Db.I(l.id)?.anat == null) return ("元の食材が見つかりません", null, msgs);
            var I = Db.I(l.id); if (I.license != null && !S.tools.Contains(I.license)) return ("免許が必要です", null, msgs);
            var st = Copy(LotState(l)); var keys = keys0.Distinct().ToList(); if (keys.Count == 0) return ("部位が選ばれていません", null, msgs);
            foreach (var k in keys) { if (IsWasteKey(k)) return ("廃棄部位は選べません", null, msgs); if (!(st.parts.TryGetValue(k, out var v) && v > 0)) return ($"{PartLabel(k)}はもう持っています", null, msgs); }
            var sk = skIn ?? Skill(S);
            double before = RemWeight(st), loss = LossRate(sk), waste = 0, toxic = 0, meat = 0, target = 0; var outs = new List<(string k, double g, string t)>();
            if (!st.clean) { foreach (var k in st.parts.Keys.ToList()) if (IsWasteKey(k)) { if (k == "WASTE") waste += st.parts[k]; else toxic += st.parts[k]; st.parts.Remove(k); } st.clean = true; }
            int q = (int)Clamp(l.q + (sk.kaitai >= 6 ? 1 : 0), 1, 5);
            foreach (var k in keys) { double g = st.parts[k]; st.parts.Remove(k); target += g; bool isMeat = IsMeatKey(k); double lost = isMeat ? g * loss : 0; double gi = Rd(g - lost); waste += g - gi; outs.Add((k, gi, isMeat ? "part" : "byp")); if (isMeat) meat += gi; st.taken.Add(k); }
            double remain = RemWeight(st); int remUid = 0;
            NextInd = l.ind; foreach (var (k, g, _) in outs) if (g > 0 && Db.I(k) != null) { S.InvAdd(k, g, q, l.fresh, "fridge"); S.seen.Add(k); } NextInd = null;
            if (l.rem == null)
            {
                if (l.amt > 1) { l.amt -= 1; if (remain > .5) { remUid = ++S.uidc; S.inv.Add(new Lot { uid = remUid, id = l.id, amt = 1, q = l.q, fresh = l.fresh, loc = l.loc, day = l.day, ind = l.ind, rem = st }); } }
                else if (remain > .5) { l.rem = st; remUid = l.uid; } else S.inv.Remove(l);
            }
            else if (remain > .5) { l.rem = st; remUid = l.uid; } else S.inv.Remove(l);
            prev = (0, null);
            int mins = Minutes(st, keys, sk); S.min += mins;
            var rec = new ButchRec { day = S.day, item = I.name, id = l.id, total = (int)Rd(before), meat = (int)Rd(meat), target = (int)Rd(target), yield = target > 0 ? Math.Round(meat / target * 1000, MidpointRounding.AwayFromZero) / 10 : 0, waste = (int)Rd(waste), toxic = (int)Rd(toxic), remain = (int)Rd(remain), remUid = remUid, mins = mins, who = who ?? "あなた", ind = l.ind };
            foreach (var (k, g, t) in outs) rec.outs.Add((Db.I(k)?.name ?? k, (int)g, t));
            S.research.butchery.Insert(0, rec); if (S.research.butchery.Count > 40) S.research.butchery.RemoveRange(40, S.research.butchery.Count - 40);
            if (who == null) { var m1 = S.AddXP("knife", 6 + keys.Count * 2); var m2 = S.AddSpec("kaitai", 6 + keys.Count * 2); if (m1 != null) msgs.Add(m1); if (m2 != null) msgs.Add(m2); foreach (var s in S.staff) s.kaitai += 1; }
            S.wasteDay += waste / 1000;
            return (null, rec, msgs);
        }
        /// <summary>親の部位から子の部位を取る（ヒレ → シャトーブリアンなど。ブラウザ版 subSplit）</summary>
        public static string SubSplit(State S, int uid, string child)
        {
            var l = S.inv.FirstOrDefault(x => x.uid == uid); if (l == null || !Subp.TryGetValue(l.id, out var defs)) return null;
            var def = defs.FirstOrDefault(d => d.child == child); if (def.child == null) return null;
            if (l.subTaken != null && l.subTaken.Contains(child)) return "この部位はすでに取り出しています";
            double g = l.amt * def.f, lost = g * LossRate(Skill(S)) * .5; l.amt -= g; l.subTaken = (l.subTaken ?? new List<string>()).Concat(new[] { child }).ToList();
            NextInd = l.ind; S.InvAdd(child, Rd(g - lost), l.q, l.fresh, "fridge"); NextInd = null; S.seen.Add(child); S.min += 5; var m = S.AddSpec("kaitai", 3);
            return $"{Db.I(l.id).name}から{Db.I(child).name} {Rd(g - lost)}g を取り出した" + (m != null ? "\n" + m : "");
        }

        // ---- 熟成 ----
        public static Part LotPart(Lot l)
        {
            var I = Db.I(l.id); if (I == null) return null; if (I.part != null) return PartOf(l.id) ?? I.part;
            if (I.mixComp != null && I.mixComp.Count > 0) { var k = I.mixComp.OrderByDescending(kv => kv.Value).First().Key; return PartOf(k); }
            return null;
        }
        public static List<string> Ageable(Lot l)
        {
            var I = Db.I(l.id); var pd = PartOf(l.id) ?? (I?.mixComp != null && I.mixComp.Count > 0 ? PartOf(I.mixComp.Keys.First()) : null);
            if (pd == null || pd.byp || pd.toxic) return new List<string>();
            return AgeTs.Where(kv => kv.Value.sp.Contains(pd.sp)).Select(kv => kv.Key).ToList();
        }
        public static void StartAge(Lot l, string type, int plan) { l.age = new AgeSt { type = type, plan = plan, days = 0, startAmt = l.amt, lost = 0 }; l.loc = "fridge"; }
        /// <summary>一日の終わりの熟成（ブラウザ版 decayDay の上書き。before は鮮度を下げる前の値）</summary>
        public static void AgeDay(State S, Dictionary<Lot, double> before)
        {
            foreach (var kv in before)
            {
                var l = kv.Key; double f0 = kv.Value; var T = AgeTs[l.age.type]; l.age.days++;
                bool inFr = l.loc == "fridge";
                l.fresh = inFr ? Math.Max(0, f0 - (l.age.type == "fish" ? 4 : .4)) : l.fresh;
                l.amt *= 1 - T.loss; l.age.lost += l.amt * T.loss;
                double over = l.age.days - l.age.plan * 1.5; if (over > 0 && R() < .08 * over) { l.fresh = Math.Min(l.fresh, 8); l.age.spoiled = true; }
                if (!inFr) l.age.spoiled = true;
            }
        }
        /// <summary>熟成を終えてトリミングする（ブラウザ版 finishAge）</summary>
        public static (AgeRec rec, List<string> msgs) FinishAge(State S, Lot l)
        {
            var T = AgeTs[l.age.type]; var I = Db.I(l.id); int d = l.age.days; var msgs = new List<string>();
            double eff = l.age.type == "fish" ? Math.Max(0, d <= T.peak ? d : T.peak - (d - T.peak) * .8) : d;
            string id = $"ag_{l.id}_{l.age.type}{d}";
            if (Db.I(id) == null)
            {
                var taste = I.taste.ToArray(); taste[4] *= 1 + T.umami * eff; taste[7] *= 1 + T.aroma * eff; taste[6] *= 1 + .006 * eff;
                string tail = l.age.type == "fish" ? $"寝かせ{d}日" : $"{T.name.Replace("エイジング", "")}{d}日";
                var c = new CustomIng { id = id, baseId = l.id, name = $"{I.name}（{tail}）", taste = taste, agedTender = Math.Min(.3, T.tender * eff), mixComp = I.mixComp != null ? new Dictionary<string, double>(I.mixComp) : new Dictionary<string, double> { { l.id, 1 } } };
                S.custom.Add(c); Db.AddCustom(c);
            }
            double trim = l.amt * T.trim * (l.age.type == "dry" ? Clamp(d / 28.0, .5, 1.3) : 1), outG = l.amt - trim;
            var rec = new AgeRec { day = S.day, name = Db.I(id).name, type = T.name, days = d, start = (int)Rd(l.age.startAmt), outG = (int)Rd(outG), lost = (int)Rd(l.age.lost), trim = (int)Rd(trim), spoiled = l.age.spoiled };
            S.research.aging.Insert(0, rec); if (S.research.aging.Count > 40) S.research.aging.RemoveRange(40, S.research.aging.Count - 40);
            S.inv.Remove(l);
            if (l.age.spoiled) { msgs.Add($"熟成に失敗しました。カビが生えて傷んでいました（{rec.name}を捨てました）"); return (rec, msgs); }
            NextInd = l.ind; S.InvAdd(id, Rd(outG), l.q, Math.Max(40, l.fresh), "fridge"); NextInd = null;
            var m = S.AddSpec("kaitai", 4 + Rd(d / 4.0)); if (m != null) msgs.Add(m); S.seen.Add(id);
            msgs.Insert(0, $"{rec.name} {rec.outG}g（トリミング {rec.trim}g）");
            return (rec, msgs);
        }

        // ---- 目利き・科学分析 ----
        public class Props { public double fat, water, protein, coll, tender, umami, grain, fresh; public string sp; }
        public static Props TrueProps(Lot l)
        {
            var I = Db.I(l.id); var pd = LotPart(l); var ind = l.ind ?? new Ind();
            double fat = Clamp(pd.fat * ind.fatMul, 0, .9), water = Clamp(.76 - fat * .62, .2, .82), aged = I.agedTender, tender = Clamp(pd.tender * ind.tenderMul + aged, 0, 1.15);
            var bs = Base.TryGetValue(pd.sp ?? "beef", out var b) ? b : Base["beef"];
            double um = (I.taste[4] == 0 ? 1 : I.taste[4]) / (bs[4] == 0 ? 1 : bs[4]);
            return new Props { fat = fat, water = water, protein = Clamp(1 - fat - water - .01, .02, .4), coll = pd.coll, tender = tender, umami = um, grain = pd.grain, fresh = l.fresh, sp = pd.sp };
        }
        public static Appr ApprText(Lot l, double err)
        {
            var t = TrueProps(l); double J(double v) => Clamp(v + (R() - .5) * err, 0, 1.2);
            double fat = J(t.fat), ten = J(t.tender), col = J(t.coll), fr = Clamp(t.fresh + (R() - .5) * err * 60, 0, 100);
            bool fish = new[] { "tuna", "salmon", "fish", "fugu" }.Contains(t.sp);
            string look = fish ? (fr > 80 ? "身に透明感とツヤがあり、血合いが鮮やか" : fr > 55 ? "ややツヤが落ちている" : "身がくすみ、血合いが黒ずんでいる") : (fat > .32 ? "細かいサシが全体に入っている（霜降り）" : fat > .18 ? "適度なサシ" : "赤身が中心でサシは少ない") + (fr > 70 ? "・色が鮮やか" : fr > 45 ? "・色がやや暗い" : "・ドリップが出て変色");
            string smell = fr > 75 ? "臭みはなく、ほのかに甘い香り" : fr > 50 ? "わずかに酸味のある匂い" : "酸っぱい匂い・アンモニア臭";
            string touch = (ten > .8 ? "指が沈むほど柔らかい" : ten > .55 ? "ほどよい弾力" : "筋が多く硬い") + (col > .5 ? "・コラーゲン（筋・膜）が多い" : "") + (fish && fr > 80 ? "・身が締まっている" : "");
            string use = col > .55 ? "煮込み・スープ向き（長時間加熱で柔らかくなる）" : ten > .8 && fat > .2 ? "ステーキ・焼肉・すき焼き向き" : ten > .75 ? (fish ? "刺身・寿司向き" : "ロースト・低温調理向き") : "薄切り・炒め物・ひき肉向き";
            return new Appr { look = look, smell = smell, touch = touch, use = use, fat = fat, ten = ten, col = col, fr = fr };
        }
        public static double ApprErr(State S) => Clamp(.42 - (S.SpecLv("kantei") + Db.Lvl(S.Skill("taste")) * .5) * .05, .04, .42);
        /// <summary>鑑定する（ブラウザ版 appraiseModal の計算部分）</summary>
        public static (Appr a, double err, string msg) Appraise(State S, Lot l)
        {
            double err = ApprErr(S); var a = ApprText(l, err); S.min += 5;
            if (!S.research.parts.TryGetValue(l.id, out var r)) S.research.parts[l.id] = r = new PartRec();
            r.n++; r.est = new[] { a.fat, a.ten, a.col, a.fr }; r.day = S.day;
            return (a, err, S.AddSpec("kantei", 5));
        }
        /// <summary>科学分析（ブラウザ版 analyzeModal の計算部分）</summary>
        public static (string err, Lab res, string msg) Analyze(State S, Lot l)
        {
            if (!S.tools.Contains("analyzer")) return ("味覚分析機が必要です（「調理器具・設備」で買えます）", null, null);
            if (S.money < 500) return ("所持金が足りません", null, null);
            S.money -= 500; S.min += 15;
            var I = Db.I(l.id); var t = TrueProps(l); bool fish = new[] { "tuna", "salmon", "fish", "fugu", "squid", "scallop", "crab" }.Contains(t.sp);
            var res = new Lab { fat = R1(t.fat * 100), water = R1(t.water * 100), protein = R1(t.protein * 100), coll = R1(t.coll * 2.4 * 10) / 10, shear = R1(70 + (8 - 70) * Clamp(t.tender, 0, 1.1)), glu = Rd(8 + t.umami * 14),
                imp = Rd((fish ? 180 : 110) * t.umami * (fish ? Clamp(1.2 - (100 - t.fresh) / 60, .3, 1.2) : 1)), ph = R1((fish ? 6.2 : 5.6) + (100 - t.fresh) / 120), kval = fish ? Rd(Clamp(100 - t.fresh, 2, 90) * .6) : (double?)null, grain = t.grain };
            if (!S.research.parts.TryGetValue(l.id, out var r)) S.research.parts[l.id] = r = new PartRec();
            r.lab = res; r.labDay = S.day;
            S.research.labs.Insert(0, new LabRec { day = S.day, id = l.id, name = I.name, res = res, ind = l.ind != null ? $"{l.ind.breed} {l.ind.grade}" : "" }); if (S.research.labs.Count > 60) S.research.labs.RemoveRange(60, S.research.labs.Count - 60);
            return (null, res, S.AddSpec("kantei", 8));
        }

        /// <summary>完成した料理に使った部位を記録する（ブラウザ版 finishDish の上書き）</summary>
        public static string LogDish(State S, DishEval ev)
        {
            var ents = (ev.f?.parts ?? new Dictionary<string, double>()).Where(kv => PartOf(kv.Key) != null && !PartOf(kv.Key).byp).OrderByDescending(kv => kv.Value).ToList();
            if (ents.Count == 0) return null;
            string txt = string.Join("・", ents.Take(3).Select(kv => $"{Db.I(kv.Key)?.name ?? PartOf(kv.Key).lb} {Rd(kv.Value)}g"));
            S.research.dishes.Insert(0, new DishRec { day = S.day, name = ev.match != null && ev.cls != "創作料理" && Db.RecipeOf.TryGetValue(ev.match, out var rc) ? rc.name : ev.name, total = ev.total, tex = R1(ev.texture), taste = R1(ev.taste), parts = txt });
            if (S.research.dishes.Count > 120) S.research.dishes.RemoveRange(120, S.research.dishes.Count - 120);
            return txt;
        }

        // ---- 保存 ----
        static string N(double v) => v.ToString("R", CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
        public static string IndJson(Ind i) => i == null ? "null" : $"{{\"no\":{Q(i.no)},\"breed\":{Q(i.breed)},\"grade\":{Q(i.grade)},\"origin\":{Q(i.origin)},\"sex\":{Q(i.sex)},\"feed\":{Q(i.feed)},\"fatMul\":{N(i.fatMul)},\"tenderMul\":{N(i.tenderMul)},\"wMul\":{N(i.wMul)},\"yolk\":{N(i.yolk)},\"days\":{i.days},\"cost\":{i.cost},\"day\":{i.day},\"farm\":{(i.farm ? "true" : "false")}}}";
        public static Ind IndFrom(object o) => o == null || J.O(o) == null ? null : new Ind { no = J.S(o, "no", null), breed = J.S(o, "breed", null), grade = J.S(o, "grade", null), origin = J.S(o, "origin", null), sex = J.S(o, "sex", null), feed = J.S(o, "feed", null), fatMul = J.D(o, "fatMul", 1), tenderMul = J.D(o, "tenderMul", 1), wMul = J.D(o, "wMul"), yolk = J.D(o, "yolk"), days = J.I(o, "days"), cost = J.I(o, "cost"), day = J.I(o, "day"), farm = J.B(o, "farm") };
        static string Dict(Dictionary<string, double> d) => "{" + string.Join(",", d.Select(kv => Q(kv.Key) + ":" + N(kv.Value))) + "}";
        static Dictionary<string, double> DictFrom(object o) { var d = new Dictionary<string, double>(); if (J.O(o) != null) foreach (var kv in J.O(o)) d[kv.Key] = kv.Value is double v ? v : 0; return d; }
        static string Strs(IEnumerable<string> l) => "[" + string.Join(",", l.Select(Q)) + "]";
        public static string RemJson(AnatSt s) => s == null ? "null" : $"{{\"parts\":{Dict(s.parts)},\"start\":{N(s.start)},\"clean\":{(s.clean ? "true" : "false")},\"taken\":{Strs(s.taken)}}}";
        public static AnatSt RemFrom(object o) => o == null || J.O(o) == null ? null : new AnatSt { parts = DictFrom(J.G(o, "parts")), start = J.D(o, "start"), clean = J.B(o, "clean"), taken = J.L(J.G(o, "taken")).Select(J.Str).ToList() };
        public static string AgeJson(AgeSt a) => a == null ? "null" : $"{{\"type\":{Q(a.type)},\"plan\":{a.plan},\"days\":{a.days},\"startAmt\":{N(a.startAmt)},\"lost\":{N(a.lost)},\"spoiled\":{(a.spoiled ? "true" : "false")}}}";
        public static AgeSt AgeFrom(object o) => o == null || J.O(o) == null ? null : new AgeSt { type = J.S(o, "type"), plan = J.I(o, "plan"), days = J.I(o, "days"), startAmt = J.D(o, "startAmt"), lost = J.D(o, "lost"), spoiled = J.B(o, "spoiled") };
        /// <summary>在庫1つぶんの追加の項目（個体・残り・子部位・熟成）</summary>
        public static string LotExtra(Lot l) => (l.ind != null ? ",\"ind\":" + IndJson(l.ind) : "") + (l.rem != null ? ",\"rem\":" + RemJson(l.rem) : "") + (l.subTaken != null ? ",\"subTaken\":" + Strs(l.subTaken) : "") + (l.age != null ? ",\"age\":" + AgeJson(l.age) : "");
        public static void LotExtraFrom(Lot l, object x) { l.ind = IndFrom(J.G(x, "ind")); l.rem = RemFrom(J.G(x, "rem")); var st = J.G(x, "subTaken"); l.subTaken = st != null ? J.L(st).Select(J.Str).ToList() : null; l.age = AgeFrom(J.G(x, "age")); }

        static string LabJson(Lab r) => r == null ? "null" : $"{{\"fat\":{N(r.fat)},\"water\":{N(r.water)},\"protein\":{N(r.protein)},\"coll\":{N(r.coll)},\"shear\":{N(r.shear)},\"glu\":{N(r.glu)},\"imp\":{N(r.imp)},\"ph\":{N(r.ph)},\"kval\":{(r.kval.HasValue ? N(r.kval.Value) : "null")},\"grain\":{N(r.grain)}}}";
        static Lab LabFrom(object o) => o == null || J.O(o) == null ? null : new Lab { fat = J.D(o, "fat"), water = J.D(o, "water"), protein = J.D(o, "protein"), coll = J.D(o, "coll"), shear = J.D(o, "shear"), glu = J.D(o, "glu"), imp = J.D(o, "imp"), ph = J.D(o, "ph"), kval = J.G(o, "kval") is double kv ? kv : (double?)null, grain = J.D(o, "grain") };
        public static string ToJson(ResearchState R)
        {
            var sb = new StringBuilder("{\"parts\":{");
            sb.Append(string.Join(",", R.parts.Select(kv => Q(kv.Key) + $":{{\"n\":{kv.Value.n},\"day\":{kv.Value.day},\"labDay\":{kv.Value.labDay},\"est\":{(kv.Value.est == null ? "null" : "[" + string.Join(",", kv.Value.est.Select(N)) + "]")},\"lab\":{LabJson(kv.Value.lab)}}}")));
            sb.Append("},\"butchery\":[").Append(string.Join(",", R.butchery.Select(b => $"{{\"day\":{b.day},\"item\":{Q(b.item)},\"id\":{Q(b.id)},\"total\":{b.total},\"meat\":{b.meat},\"target\":{b.target},\"yield\":{N(b.yield)},\"waste\":{b.waste},\"toxic\":{b.toxic},\"remain\":{b.remain},\"remUid\":{b.remUid},\"mins\":{b.mins},\"who\":{Q(b.who)},\"ind\":{IndJson(b.ind)},\"out\":[" + string.Join(",", b.outs.Select(o => $"[{Q(o.n)},{o.g},{Q(o.t)}]")) + "]}")));
            sb.Append("],\"dishes\":[").Append(string.Join(",", R.dishes.Select(d => $"{{\"day\":{d.day},\"name\":{Q(d.name)},\"total\":{d.total},\"tex\":{N(d.tex)},\"taste\":{N(d.taste)},\"parts\":{Q(d.parts)}}}")));
            sb.Append("],\"aging\":[").Append(string.Join(",", R.aging.Select(a => $"{{\"day\":{a.day},\"name\":{Q(a.name)},\"type\":{Q(a.type)},\"days\":{a.days},\"start\":{a.start},\"out\":{a.outG},\"lost\":{a.lost},\"trim\":{a.trim},\"spoiled\":{(a.spoiled ? "true" : "false")}}}")));
            sb.Append("],\"minces\":[").Append(string.Join(",", R.minces.Select(m => $"{{\"day\":{m.day},\"name\":{Q(m.name)},\"g\":{m.g},\"fat\":{m.fat},\"loss\":{m.loss}}}")));
            sb.Append("],\"labs\":[").Append(string.Join(",", R.labs.Select(a => $"{{\"day\":{a.day},\"id\":{Q(a.id)},\"name\":{Q(a.name)},\"ind\":{Q(a.ind)},\"res\":{LabJson(a.res)}}}")));
            return sb.Append("]}").ToString();
        }
        public static ResearchState FromJson(object o)
        {
            var R = new ResearchState(); if (o == null) return R;
            if (J.O(J.G(o, "parts")) != null) foreach (var kv in J.O(J.G(o, "parts"))) { var e = J.L(J.G(kv.Value, "est")); R.parts[kv.Key] = new PartRec { n = J.I(kv.Value, "n"), day = J.I(kv.Value, "day"), labDay = J.I(kv.Value, "labDay"), est = e.Count == 4 ? e.Select(v => (double)v).ToArray() : null, lab = LabFrom(J.G(kv.Value, "lab")) }; }
            foreach (var x in J.L(J.G(o, "butchery"))) { var b = new ButchRec { day = J.I(x, "day"), item = J.S(x, "item"), id = J.S(x, "id"), total = J.I(x, "total"), meat = J.I(x, "meat"), target = J.I(x, "target"), yield = J.D(x, "yield"), waste = J.I(x, "waste"), toxic = J.I(x, "toxic"), remain = J.I(x, "remain"), remUid = J.I(x, "remUid"), mins = J.I(x, "mins"), who = J.S(x, "who"), ind = IndFrom(J.G(x, "ind")) }; foreach (var y in J.L(J.G(x, "out"))) { var a = J.L(y); b.outs.Add((J.Str(a[0]), (int)(double)a[1], J.Str(a[2]))); } R.butchery.Add(b); }
            foreach (var x in J.L(J.G(o, "dishes"))) R.dishes.Add(new DishRec { day = J.I(x, "day"), name = J.S(x, "name"), total = J.I(x, "total"), tex = J.D(x, "tex"), taste = J.D(x, "taste"), parts = J.S(x, "parts", "") });
            foreach (var x in J.L(J.G(o, "aging"))) R.aging.Add(new AgeRec { day = J.I(x, "day"), name = J.S(x, "name"), type = J.S(x, "type"), days = J.I(x, "days"), start = J.I(x, "start"), outG = J.I(x, "out"), lost = J.I(x, "lost"), trim = J.I(x, "trim"), spoiled = J.B(x, "spoiled") });
            foreach (var x in J.L(J.G(o, "minces"))) R.minces.Add(new MinceRec { day = J.I(x, "day"), name = J.S(x, "name"), g = J.I(x, "g"), fat = J.I(x, "fat"), loss = J.I(x, "loss") });
            foreach (var x in J.L(J.G(o, "labs"))) R.labs.Add(new LabRec { day = J.I(x, "day"), id = J.S(x, "id"), name = J.S(x, "name"), ind = J.S(x, "ind", ""), res = LabFrom(J.G(x, "res")) });
            return R;
        }
    }

    /// <summary>自分で作った食材（熟成したもの。ブラウザ版 S.custom）。元の食材を写して、名前・味・柔らかさを変える</summary>
    public class CustomIng { public string id, baseId, name, alias, sauceCol; public double[] taste; public double agedTender; public Dictionary<string, double> mixComp; public double? water, shelf; public double fpW; public string fpStore, fpSpr; }   // fpW>0：工場の自社製品（fp_）
}
