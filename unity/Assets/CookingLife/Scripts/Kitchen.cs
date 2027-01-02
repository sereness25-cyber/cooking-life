// キッチンの食材（ピース）と、まな板の上でのしごと（置く・切る・皮をむく・まとめる）
// ブラウザ版 sim.js の basePiece / makePieces / splitPiece / chopPile / gatherPieces / cutStyle、
// ui.js の takeIng / boardCut / 皮むき、spriteuse.js の pieceSprite（まな板で使う分）と同じ考え
// 大きさの単位は mm。まな板は横 440 × 縦 290（中心が 0,0）
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CookingLife
{
    public class Piece
    {
        public int id, seed, n = 1, q = 2, cuts, ax, ay = 1;
        public string ezG, ezK, ezD; public int ezN, ezT = -1; public bool kiri; public double kiriTh;   // かんたんに切る：組と、なぞった回数（保存しない）
        public string ing, form = "solid", look, name;
        public double w, fresh = 100, fw, fh, x, y, rot, var, core = 5, maxCore = 5;
        public double? peel;           // null = 皮むき不要。0〜1 = むけた割合
        public double[] dims = { 50, 50, 50 };
        public double[] src;           // 切ったとき、元の絵のどこか（0〜1 の左,上,右,下）。null は全体
        public bool scDone;   // 切り方を選んで切りおえた（もうほかの切り方では切れない。ユーザーの希望）
        public bool pile, washed, cut, ringish, peeledAtCut, contam, section, gutted, filleted, shaped, wrap, frozen;
        public string ringAxis;
        public Dictionary<string, double> comp = new Dictionary<string, double>();   // 中身（食材 → g）
        public bool ground; public Dictionary<string, double> origin;   // ひき肉・すり身にしたとき、元の部位の配合（parts.js grindSelected）
        // 火を通したときの状態（ブラウザ版と同じ名前）
        public double water0, moist = 1, mxB = 5, mxT = 5, dryB, dryT, brB, brT, soft, coat, stir, glaze, crisp, stick, shell;   // brB/brT = 裏/表の焼き色、mxB/mxT = 裏/表の最高温度
        public double[] ext = new double[8];   // 焼き色などで増えた味（甘・塩・酸・苦・うま・辛・コク・香り）
        public Dictionary<string, double> hist = new Dictionary<string, double>();   // 加熱した時間（pan / boil など）
        public bool cracked; public int flips;
        public double soak;   // 調味料の染み込み 0〜1（Soak.cs）
        public double dry, absorb, cookR, rinsed, murashi; public double? riceQ; public bool cooked, murashiDone, takikomi, rinseDone;   // 米を炊く（takikomi：具や調味料と一緒に炊いた＝炊き込みご飯）
        public double ex;   // 煮汁にうま味が出た割合
        public double uni = 1, air, elastic;   // ボウル：混ざり具合 0〜1・泡 0〜1・こね（グルテン）
        public double[] mixCol;   // 混ぜたものの色（ブラウザ版 mixCol）
        public bool crumble, againstGrain; public double crumbleProg;
        public Sushi sushi; public double mixN, mash, gloss;
        public double broken;   // 豆腐の崩れ
        public Ind ind; public double agedTender;   // 個体・熟成で柔らかくなった分（parts.js）
        [System.NonSerialized] public double jump;   // 中華鍋で舞っている（絵だけ）
        public Dump dump; public bool sheet; public double restT, koshi; public double? even;   // 点心・伸ばした生地・寝かせ・手打ち麺のコシとそろい   // 寿司（ブラウザ版 sushi.js）・シャリの混ぜすぎ・ツヤ
        public double proof, spring; public bool baked, melted, ramekin, scorch; public int tState;   // オーブン・発酵・チョコ（ブラウザ版 bake.js）   // 煮崩れ・繊維を断つ切り方・ひき肉がほぐれた度合い

        public Ing I => Db.I(ing);
        public Piece Clone()
        {
            var c = (Piece)MemberwiseClone();
            c.dims = (double[])dims.Clone(); c.src = src == null ? null : (double[])src.Clone(); c.comp = new Dictionary<string, double>(comp); c.origin = origin == null ? null : new Dictionary<string, double>(origin);
            c.ext = (double[])ext.Clone(); c.hist = new Dictionary<string, double>(hist); c.mixCol = mixCol == null ? null : (double[])mixCol.Clone(); c.sushi = sushi?.Clone(); c.dump = dump?.Clone();
            c.id = Kitchen.NewId(); c.seed = Kitchen.Rng.Next(1, 1000000000);
            return c;
        }
        public void Scale(double f) { w *= f; water0 *= f; coat *= f; foreach (var k in comp.Keys.ToList()) comp[k] *= f; for (int i = 0; i < 8; i++) ext[i] *= f; }
    }

    public static partial class Kitchen
    {
        public static readonly Random Rng = new Random();
        public static int NewId() => ++State.S.uidc;
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double Rand() => Rng.NextDouble();
        public static List<Piece> Board => State.S.board;

        public static readonly string[] RingLooks = { "onion", "carrot", "tomato", "negi" };

        // ================= ピースを作る =================
        public static Piece BasePiece(string id, double g, int q, double fresh)
        {
            var I = Db.I(id);
            double c = I.store == "fridge" ? 5 : 20;
            var p = new Piece
            {
                id = NewId(), ing = id, seed = Rng.Next(1, 1000000000), w = g, q = q, fresh = fresh, dims = (double[])I.dims.Clone(),
                fw = I.dims[0], fh = I.dims[1], core = c, maxCore = c, mxB = c, mxT = c, peel = I.peel > 0 ? 0 : (double?)null, water0 = g * I.water, moist = 1
            };
            p.comp[id] = g;
            return p;
        }

        public static Ind PendingInd;   // ブラウザ版 PTX.pendingInd
        public static List<Piece> MakePieces(string id, double g, int q, double fresh)
        {
            var I = Db.I(id); var o = new List<Piece>();
            if (id == "pork" && I.slice > 0)
            {
                int n = Math.Max(1, (int)Math.Round(g / I.slice, MidpointRounding.AwayFromZero));
                for (int i = 0; i < n; i++) { var pp = BasePiece(id, g / n, q, fresh); double k = Math.Sqrt((g / n) / I.slice); pp.dims = new[] { 180 * k, 40, 3 }; pp.fw = pp.dims[0]; pp.fh = 40; o.Add(pp); }
                return o;
            }
            var p = BasePiece(id, g, q, fresh);
            double defW = I.unit == "g" ? (I.buyQty > 0 ? I.buyQty : 100) : (I.unitW > 0 ? I.unitW : 100);
            if (id == "rice" || id == "kome") { if (id == "rice") p.core = p.mxB = p.mxT = p.maxCore = 60; p.form = "grain"; p.pile = true; p.n = (int)Math.Round(g * (id == "rice" ? 45 : 50)); p.dims = new double[] { 5, 3, 3 }; double a = Math.Sqrt(g * 1000 / (id == "rice" ? 22 : 20)); p.fw = a * 1.15; p.fh = a * .87; if (id == "kome") p.dry = g; }
            else if (I.kind == "paste") { p.form = "paste"; double k = Math.Pow(g / defW, 1 / 3.0); p.dims = I.dims.Select(d => d * k).ToArray(); p.fw = p.dims[0]; p.fh = p.dims[1]; }
            else if (id == "egg") { p.form = "egg"; p.washed = true; }
            else if (id == "pasta") { double k = Math.Sqrt(g / 100); p.dims = new[] { 250, 22 * k, 22 * k }; p.fw = 250; p.fh = 22 * k; p.washed = true; }
            else if (I.raw) { double k = Math.Sqrt(g / defW); p.dims = new[] { I.dims[0] * k, I.dims[1] * k, I.dims[2] }; p.fw = p.dims[0]; p.fh = p.dims[1]; p.washed = true; }
            else { double k = Math.Pow(g / defW, 1 / 3.0); p.dims = I.dims.Select(d => d * k).ToArray(); p.fw = p.dims[0]; p.fh = p.dims[1]; }
            if (I.IsSeason) p.washed = true;
            // ブラウザ版の pieceHook
            if (I.preCut != null) { double l = I.preCut[0], w2 = I.preCut[1], t = I.preCut[2], gp = I.preCut[3]; p.n = Math.Max(1, (int)Math.Round(g / gp, MidpointRounding.AwayFromZero)); p.pile = p.n > 1; p.cut = true; p.cuts = p.n; p.dims = new[] { l, w2, t }; double a0 = Math.Sqrt(p.n * l * w2 * .45 + l * w2 * .55); p.fw = Math.Max(l, a0 * 1.15); p.fh = Math.Max(w2, a0 * .87); }   // 切ってある肉（bake.js pieceHook）
            if (I.look == "clam") { p.pile = true; p.n = Math.Max(1, (int)Math.Round(g / 9)); p.dims = new double[] { 34, 28, 16 }; double a = Math.Sqrt(p.n * 34 * 28 * 1.3); p.fw = a * 1.1; p.fh = a * .9; p.washed = false; }
            if (I.wholeFish) { p.gutted = false; p.filleted = false; p.washed = false; }
            if (id == "gyozakawa" || id == "harumakikawa") { p.wrap = true; p.washed = true; }
            if (id == "ikura" || id == "tobiko") { p.pile = true; p.n = (int)Math.Round(g * 4); p.dims = new double[] { 5, 5, 5 }; double a = Math.Sqrt(g * 1000 / 8); p.fw = a; p.fh = a; }
            if (id == "tofu") p.washed = true;
            if (id == "ara") p.look = "ara";
            // parts.js の makePieces の上書き：熟成した食材の中身・柔らかさ、個体
            if (I.mixComp != null) { p.comp.Clear(); foreach (var kv in I.mixComp) p.comp[kv.Key] = kv.Value * p.w; }
            if (I.agedTender != 0) p.agedTender = I.agedTender;
            if (PendingInd != null && PendingInd.yolk > 0 && (id == "egg" || id == "uzura_egg")) { p.ind = PendingInd; p.ext[6] += I.taste[6] * p.w * (PendingInd.yolk - 1) * 1.2; p.ext[4] += I.taste[4] * p.w * (PendingInd.yolk - 1) * .6; }   // 自家製の卵の黄身（ranch.js）
            if (PendingInd != null && (I.part != null || I.mixComp != null)) { p.ind = PendingInd; if (I.fat != 0 && p.ind.fatMul != 1) p.ext[6] += I.taste[6] * p.w * (p.ind.fatMul - 1) * .8; }
            o.Add(p);
            return o;
        }

        /// <summary>在庫から出してまな板に置く（ブラウザ版 takeIng）。個・本などは1つずつ、g は指定の量</summary>
        public static string TakeToBoard(string id, double amt)
        {
            var S = State.S; var I = Db.I(id);
            bool frozen = S.inv.Any(l => l.id == id && l.frozen);
            var lot0 = S.inv.Where(l => l.id == id && l.dish == null).OrderBy(l => l.fresh).FirstOrDefault(); PendingInd = lot0?.ind;
            var t = S.InvTake(id, amt); if (t.got <= 0) { PendingInd = null; return null; }
            var ps = new List<Piece>();
            if (I.ByWeight) ps.AddRange(MakePieces(id, t.got, (int)Math.Round(t.q), t.fresh));
            else for (int i = 0; i < (int)Math.Round(t.got); i++) ps.AddRange(MakePieces(id, I.unitW * (.9 + Rand() * .2), (int)Math.Round(t.q), t.fresh));
            PendingInd = null;
            foreach (var p in ps) { if (frozen) { p.core = -5; p.frozen = true; } if (p.form == "liquid") continue; Place(p); Board.Add(p); }
            return $"{I.name}{(I.ByWeight ? " " + Math.Round(t.got) + I.unit : " " + Math.Round(t.got) + I.unit)}をまな板へ";
        }

        /// <summary>ほかのピースとなるべく重ならない場所に置く（ブラウザ版 placePiece）</summary>
        public static void Place(Piece p)
        {
            double bx = 0, by = 0, bd = -1e9;
            for (int t = 0; t < 40; t++)
            {
                double x = (Rand() - .5) * Math.Max(0, 420 - p.fw), y = (Rand() - .5) * Math.Max(0, 270 - p.fh);
                double d = 1e9; foreach (var q in Board) d = Math.Min(d, Math.Sqrt((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y)) - (Math.Max(q.fw, q.fh) + Math.Max(p.fw, p.fh)) / 2);
                if (d > bd) { bd = d; bx = x; by = y; }
            }
            p.x = bx; p.y = by; p.rot = 0;
        }

        // ================= 名前・切り方 =================
        public static string PieceName(Piece p)
        {
            if (p.ing == "rice" && p.takikomi) return "炊き込みご飯";
            if (p.sushi != null) { var su = p.sushi; var t = string.Join("・", su.tops.Select(i => Db.I(i)?.name ?? ""));
                switch (su.stage) { case "ball": return "シャリ玉"; case "nigiri": return $"{t}の握り"; case "gunkan": return $"{t}の軍艦"; case "rolling": return "巻いている途中"; case "log": return su.futo ? "太巻き（切る前）" : "細巻き（切る前）"; case "maki": return su.futo ? "太巻き" : "細巻き"; case "temaki": return "手巻き寿司"; case "inari": return "いなり寿司"; case "oshi": return "押し寿司"; default: return "寿司"; } }
            if (p.dump != null) return DumpCook.Types[p.dump.type].name + (p.dump.burst ? "（破れ）" : "");
            if (p.sheet) return "伸ばした生地";
            if (p.ing == "rice" && p.comp.TryGetValue("vinegar", out var vin) && vin > 0) return "シャリ（酢飯）";
            if (p.name != null) return p.name;
            if (p.form == "egg") return "卵（殻付き）";
            if (p.ing == "egg" && p.form == "liquid") return p.stir > 1 ? "いり卵" : "割った卵";
            if (p.ing == "kome") return p.absorb > 0 ? "炊いている米" : (p.rinsed >= 2.5 ? "研いだ米" : "米");
            return p.I?.name ?? "食材";
        }

        public static string CutStyle(Piece p)
        {
            if (p.kiri) return "切り付け";
            var I = p.I;
            if (p.form == "liquid" || p.form == "grain" || p.look == "mix") return "";
            if (!p.cut) return p.form == "paste" ? "" : (p.ing == "pork" && p.dims.Min() <= 7 ? "薄切り" : "丸ごと");   // 豚バラ薄切りは最初から薄切り。ブロック肉は丸ごと
            var d = p.dims.OrderBy(v => v).ToArray(); double a = d[0], b = d[1], c = d[2];
            if (c <= 6.5) return "みじん切り";
            if (a <= 3.6 && b <= 6) return "千切り";
            if (a <= 7 && b >= 16) return RingLooks.Contains(I?.look) && p.ringish ? "輪切り" : "薄切り";
            if (a <= 7) return "細切り";
            if (c / a <= 1.9) return a >= 26 ? "大きめの角切り" : "角切り";
            return "ぶつ切り";
        }

        // ================= 切る =================
        public static Piece[] Split(Piece p, char axis, double f)
        {
            f = Clamp(f, .03, .97);
            int idx = Board.IndexOf(p); if (idx < 0) return null;
            int di = axis == 'x' ? p.ax : p.ay;
            double span = axis == 'x' ? p.fw : p.fh;
            if (span * f < 1.2 || span * (1 - f) < 1.2) return null;
            Piece A = p.Clone(), B = p.Clone();
            A.Scale(f); B.Scale(1 - f);
            A.dims[di] = p.dims[di] * f; B.dims[di] = p.dims[di] * (1 - f);
            var sr = p.src ?? new double[] { 0, 0, 1, 1 };
            if (axis == 'x') { double m = sr[0] + (sr[2] - sr[0]) * f; A.src = new[] { sr[0], sr[1], m, sr[3] }; B.src = new[] { m, sr[1], sr[2], sr[3] }; }
            else { double m = sr[1] + (sr[3] - sr[1]) * f; A.src = new[] { sr[0], sr[1], sr[2], m }; B.src = new[] { sr[0], m, sr[2], sr[3] }; }
            A.peeledAtCut = B.peeledAtCut = (p.peel ?? 0) >= .85;
            const double gap = 2.5;
            if (axis == 'x') { A.fw = p.fw * f; B.fw = p.fw * (1 - f); double left = p.x - p.fw / 2; A.x = left + A.fw / 2 - gap; B.x = left + A.fw + B.fw / 2 + gap; }
            else { A.fh = p.fh * f; B.fh = p.fh * (1 - f); double top = p.y - p.fh / 2; A.y = top + A.fh / 2 - gap; B.y = top + A.fh + B.fh / 2 + gap; }
            foreach (var q in new[] { A, B })
            {
                q.cut = true; q.cuts = p.cuts + 1;
                if (p.maxCore > 42 && (p.I?.raw ?? false)) q.section = true;
                if (!p.cut && RingLooks.Contains(p.I?.look)) q.ringish = axis == 'x' ? (p.dims[p.ax] >= p.dims[p.ay]) : (p.dims[p.ay] > p.dims[p.ax]);
                else q.ringish = p.ringish && p.ringAxis == axis.ToString();
                q.ringAxis = p.ringAxis ?? axis.ToString();
                if (p.I?.part != null || Eval.PiecePart(p) != null) q.againstGrain = p.againstGrain || di == 0;   // 部位：繊維（向き 0）を断つように切ったか
            }
            Board.RemoveAt(idx); Board.InsertRange(idx, new[] { A, B });
            return new[] { A, B };
        }

        public static bool ChopPile(Piece p)
        {
            int i = 0; for (int k = 1; k < 3; k++) if (p.dims[k] > p.dims[i]) i = k;
            if (p.dims[i] < 1.6) return false;
            const double f = .62; p.dims[i] = Math.Max(1.4, p.dims[i] * f); p.n = (int)Math.Round(p.n / f);
            p.var = Clamp(p.var + .015 + Rand() * .02 - KnifeLv * .003, 0, 1); p.cut = true; p.cuts++;
            return true;
        }

        public static int KnifeLv => Db.Lvl(State.S.Skill("knife"));

        // ================= かんたんに切る（ブラウザ版 easycut.js） =================
        // 自由には切らない。野菜（野菜・香味野菜・ハーブ）：1回で千切り・2回でみじん切り。ほか：1回で半分・2回で3等分・3回で角切り。2回目からは切る前の形から切りなおす
        static readonly string[] EzVeg = { "野菜", "香味野菜", "ハーブ" };
        static readonly string[] EzFish = { "魚介類", "マグロ", "鮭", "魚（切り身）", "ふぐ", "カニ", "イカ", "ホタテ", "うなぎ" };   // 横に1回で「切り付け」（8mm）
        const double EzWear = .5;   // 1回なぞるごとに下がる切れ味
        class EzRun { public List<Piece> run; public double w; }   // 今の向きで切りはじめる前の切れ端と、組全体の重さ
        static readonly Dictionary<string, EzRun> EzOrig = new Dictionary<string, EzRun>();
        static bool ezNoGather;
        /// <summary>もう切れない（切りおえた）。三枚におろした身は、まだ切れる</summary>
        public static bool CutDone(Piece p) => p.scDone || (p.cut && !p.filleted);
        /// <summary>皮をむいてからでないと切れない野菜（玉ねぎ・にんじん・じゃがいもなど。ブラウザ版 selcut.js scNeedPeel）</summary>
        public static bool NeedPeel(Piece p) { var I = p.I; return I != null && I.peel > 0 && p.peel != null && p.peel < .9 && !p.cut && !I.wholeFish && !EzFish.Contains(I.cat) && p.ing != "shrimp"; }
        /// <summary>なぞって切るときに、もう切らないもの（なぞって切っている途中の組は続けて切れる）</summary>
        public static bool TraceDone(Piece p) => p.scDone || (p.cut && !p.filleted && p.ezG == null);
        public static string EzKind(Piece p)
        {
            var I = p.I; if (I == null || p.dump != null || p.sushi != null || p.wrap || (I.wholeFish && !p.filleted)) return null;
            if (p.pile) return p.ezG != null ? p.ezK : null;
            if (!(p.form == "solid" || (p.form == "paste" && p.shaped))) return null;
            return EzVeg.Contains(I.cat) ? "veg" : "meat";
        }
        static bool EzHit(Piece p, double x0, double y0, double x1, double y1)
        {
            double L = p.x - p.fw / 2, R = p.x + p.fw / 2, T = p.y - p.fh / 2, Bo = p.y + p.fh / 2;
            for (int i = 0; i <= 32; i++) { double t = i / 32.0, xx = x0 + (x1 - x0) * t, yy = y0 + (y1 - y0) * t; if (xx > L && xx < R && yy > T && yy < Bo) return true; }
            return false;
        }
        public static void EzStepForTest(Piece p, string dir = "v") => EzStep(p, dir);
        // 薄切り（横1回）・細切り（横2回）：長い向きに 4mm ずつ、細切りはさらに 9mm 幅に（ブラウザ版 ezSlice）
        static List<Piece> EzCutAxis(List<Piece> arr, char axis, double st)
        {
            var outp = new List<Piece>();
            foreach (var q in arr)
            {
                var cur = q; int guard = 0;
                while (cur != null && (axis == 'x' ? cur.fw : cur.fh) > st * 1.6 && guard++ < 80)
                {
                    double f = st / (axis == 'x' ? cur.fw : cur.fh);
                    var r = Split(cur, axis, f + (Rand() - .5) * .03 * (1 - KnifeLv / 10.0)); if (r == null) break;
                    outp.Add(r[0]); cur = r[1];
                }
                if (cur != null) outp.Add(cur);
            }
            return outp;
        }
        static void EzSlice(Piece p, bool fine)
        {
            var S = State.S; char ax = p.fw >= p.fh ? 'x' : 'y', mi = ax == 'x' ? 'y' : 'x';
            bool fish = !fine && EzFish.Contains(p.I?.cat);
            var list = EzCutAxis(new List<Piece> { p }, ax, fish ? 8 : 4); if (fine) list = EzCutAxis(list, mi, 9);
            if (fish) foreach (var q in list) { if (q.dims[2] < 12) { q.kiri = true; continue; } var d = q.dims; var nd = ax == 'x' ? new[] { d[1], d[2], d[0] } : new[] { d[0], d[2], d[1] }; q.dims = nd; q.fw = nd[0]; q.fh = nd[1]; q.kiri = true; }   // 切り付けは寝かせて置く（イカの胴のような薄いものは、そのまま：厚み12mm未満）
            S.sharp = Math.Max(5, S.sharp - list.Count * .05 * Db.KnifeOf(S.knife).wear); S.AddXP("knife", 1 + list.Count * .2);
            if (list.Count > 30 && !ezNoGather) { double kt = fish && list.Count > 0 ? list[0].dims.Min() : 0; var pg = Gather(list.Where(q => Board.Contains(q)).ToList()); if (pg != null && fish) { pg.kiri = true; pg.kiriTh = kt; } }   // 切り付けの山は「切り付け」のまま   // いくつかの切れ端をまとめて切るときは、山にしない
            foreach (var q in list) if ((q.I?.raw ?? false) && q.maxCore < 60) S.boardDirty = true;
            foreach (var q in list) if (!(q.I?.raw ?? false) && S.boardDirty) q.contam = true;
            S.LogStep($"{p.I?.name}を{(fine ? "細切り" : fish ? "切り付け" : "薄切り")}");
        }
        internal static (List<Piece>, string) EzStep(Piece p, string dir)
        {
            if (p.look != "mix" && !p.cut && IngFit.NoBoard(p.ing)) return (null, $"{Db.I(p.ing)?.name ?? "これ"}は、まな板では切りません");   // つぶれるだけにしない
            var S = State.S; double sharp0 = S.sharp;   // 切れ味は、なぞった回数で一定だけ下がる
            string kind = p.ezK ?? EzKind(p); bool same = p.ezG != null && (p.ezD ?? "v") == dir; int n = same ? p.ezN + 1 : 1;
            int max = dir == "h" ? 2 : kind == "veg" ? 2 : 3;
            if (n > max) return (null, dir == "h" ? "もう細切りになっています" : kind == "veg" ? "もうみじん切りになっています" : "もう角切りになっています");
            if (p.ezG != null && !same) return (null, (p.ezD ?? "v") == "v" ? "縦に切ったものは、横には切れません" : "横に切ったものは、縦には切れません");   // 向きを変えては切らない（縦から横も、横から縦も）
            // なぞった回数は、縦・横あわせて数える（縦3回のあとに横3回、のようには切れない）
            int T = p.ezG != null ? (p.ezT >= 0 ? p.ezT : p.ezN) : 0, maxT = kind == "veg" ? 2 : 3;
            if (T >= maxT) return (null, $"もうこれ以上は切れません（縦・横あわせて{maxT}回まで）");
            // 同じ向き：切りはじめる前の形から切りなおす（半分→3等分）。向きを変えた：今の切れ端を、それぞれその向きで切る（半分→それぞれ薄切り）
            string g = p.ezG ?? ("ez" + NewId()); var tg = new List<Piece> { p };
            if (p.ezG != null)
            {
                var grp = Board.Where(q => q.ezG == g).ToList(); double W = grp.Sum(q => q.w);
                if (EzOrig.TryGetValue(g, out var o) && grp.Count > 0 && Math.Abs(W - o.w) < o.w * .03)
                {
                    if (same || grp.Any(q => q.pile))   // 細かくなって山になったものは、向きを変えても切りはじめる前の形から
                    {
                        bool wa = grp.All(q => q.washed); double? pe = grp[0].peel != null ? grp.Min(q => q.peel ?? 0) : (double?)null;
                        foreach (var q in grp) Board.Remove(q);
                        tg = o.run.Select(q => { var c = q.Clone(); c.washed = wa; if (pe != null) c.peel = pe; Board.Add(c); return c; }).ToList();
                    }
                    else { o.run = grp.Select(q => q.Clone()).ToList(); tg = grp; }
                }
                else if (!same)
                {
                    if (p.pile) return (null, "もう細かくなっているので、切りなおせません");
                    g = "ez" + NewId(); EzOrig[g] = new EzRun { run = new List<Piece> { p.Clone() }, w = p.w };
                }
            }
            else EzOrig[g] = new EzRun { run = new List<Piece> { p.Clone() }, w = p.w };
            var before = new HashSet<Piece>(Board); var bas = tg[0];
            void CutOne(Piece bas)
            {
            char ax = bas.fw >= bas.fh ? 'x' : 'y';
            if (dir == "h") EzSlice(bas, n == 2);
            else if (kind == "veg") AutoCut(bas, n == 1 ? "jul" : "mince");
            else if (n == 1) Split(bas, ax, .5);
            else if (n == 2) { var r = Split(bas, ax, 1.0 / 3); if (r != null) Split(r[0].w > r[1].w ? r[0] : r[1], ax, .5); }
            else if (Math.Max(bas.fw, bas.fh) >= 60) AutoCut(bas, "cube");
            else
            {   // 小さいもの：縦に3つ、それぞれを横に3つ
                char mi = ax == 'x' ? 'y' : 'x'; var th = new List<Piece>();
                var r = Split(bas, ax, 1.0 / 3); if (r != null) { var big = r[0].w > r[1].w ? r[0] : r[1]; var r2 = Split(big, ax, .5); th.Add(r[0] == big ? r[1] : r[0]); if (r2 != null) th.AddRange(r2); else th.Add(big); } else th.Add(bas);
                foreach (var q in th) { var s1 = Split(q, mi, 1.0 / 3); if (s1 != null) Split(s1[0].w > s1[1].w ? s1[0] : s1[1], mi, .5); }
                S.LogStep($"{bas.I.name}を角切り");
            }
            }
            ezNoGather = tg.Count > 1; try { foreach (var q in tg) CutOne(q); } finally { ezNoGather = false; }
            var made = Board.Where(q => !before.Contains(q) || tg.Contains(q)).ToList();
            foreach (var q in made) { q.ezG = g; q.ezN = n; q.ezK = kind; q.ezD = dir; q.ezT = T + 1; }
            if (dir == "v" && kind == "meat" && n < 3) S.LogStep($"{bas.I.name}を{(n == 1 ? "半分" : "3等分")}に切る");
            var bigP = made.OrderByDescending(q => q.w).FirstOrDefault();
            string what = dir == "h" && n == 1 && EzFish.Contains(bas.I?.cat) ? "切り付け（にぎり・刺身用）にした" : dir == "v" && kind == "meat" && n < 3 ? (n == 1 ? "半分に切った" : "3等分にした") : $"{(bigP != null ? CutStyle(bigP) : "")}にした";
            string nxt = ezPick ? "" : n < max && T + 1 < maxT ? (dir == "h" ? "" : kind == "veg" ? "" : n == 1 ? "" : "") : "";
            S.sharp = Math.Max(5, sharp0 - EzWear * Db.KnifeOf(S.knife).wear * ChefPts.KnifeMul);
            return (made, bas.I.name + "を" + what + nxt);
        }
        // ---------- 切り方を先に選ぶ（ブラウザ版 easycut.js の EZ_STY・ezCutTo） ----------
        public class EzStyDef { public string k, name, dir; public int n; public string[] kinds; }
        public static readonly EzStyDef[] EzSty = {
            new EzStyDef { k = "jul", name = "千切り", dir = "v", n = 1, kinds = new[] { "veg" } },
            new EzStyDef { k = "mince", name = "みじん切り", dir = "v", n = 2, kinds = new[] { "veg" } },
            new EzStyDef { k = "half", name = "半分", dir = "v", n = 1, kinds = new[] { "meat" } },
            new EzStyDef { k = "third", name = "3等分", dir = "v", n = 2, kinds = new[] { "meat" } },
            new EzStyDef { k = "cube", name = "角切り", dir = "v", n = 3, kinds = new[] { "meat" } },
            new EzStyDef { k = "slice", name = "薄切り・輪切り", dir = "h", n = 1, kinds = new[] { "veg", "meat" } },
            new EzStyDef { k = "fine", name = "細切り", dir = "h", n = 2, kinds = new[] { "veg", "meat" } },
        };
        public static string EzSel;   // 選んでいる切り方（保存しない）
        static bool ezPick;
        class EzFirstRec { public Piece p; public double w; }
        static readonly Dictionary<string, EzFirstRec> EzFirst = new Dictionary<string, EzFirstRec>();   // 組 → いちばん最初（切る前）の食材
        public static EzStyDef EzStyle => EzSty.FirstOrDefault(s => s.k == EzSel);
        static readonly string[] ScRound = { "onion", "carrot", "tomato", "negi" };
        /// <summary>選んだ食材に合わせた切り方の名前（selcut.js scName）。魚は切り付け、丸い野菜は輪切り</summary>
        public static string ScName(EzStyDef st, List<Piece> ps)
        {
            if (st.k != "slice") return st.name;
            bool fish = ps.All(p => EzFish.Contains(p.I?.cat)), round = ps.All(p => ScRound.Contains(p.I?.look));
            return fish ? "切り付け" : round ? "輪切り" : ps.Any(p => ScRound.Contains(p.I?.look)) ? "薄切り・輪切り" : "薄切り";
        }
        /// <summary>選んだ食材をまとめて、その切り方に切る（selcut.js）。戻り値は出す一言</summary>
        public static string EzCutSelected(List<Piece> ps, EzStyDef st)
        {
            var S = State.S; var done = new HashSet<string>(); string msg = null; var parts = new List<Piece>(); int n = 0;
            foreach (var p in ps)
            {
                if (!Board.Contains(p)) continue;
                if (p.ezG != null) { if (done.Contains(p.ezG)) continue; done.Add(p.ezG); }
                var (made, m) = EzCutTo(p, st); if (m != null) msg = m; if (made != null) { n++; parts.AddRange(made); }
            }
            if (n == 0) return msg;
            Makanai.Shaky(parts); Snd.P("chop");
            foreach (var q in parts) if ((q.I?.raw ?? false) && q.maxCore < 60) S.boardDirty = true;
            foreach (var q in parts) if (!(q.I?.raw ?? false) && S.boardDirty) q.contam = true;
            return msg;
        }
        static string EzStyName(EzStyDef st, Piece p) => st.k == "slice" && p != null && EzFish.Contains(p.I?.cat) ? "切り付け" : st.name;
        static void EzClean(Piece q) { q.ezG = null; q.ezN = 0; q.ezK = null; q.ezD = null; q.ezT = -1; }
        internal static (List<Piece>, string) EzCutTo(Piece p, EzStyDef st)
        {
            string kind = p.ezK ?? EzKind(p); if (kind == null) return (null, null);
            if (!pred && st.kinds.Contains(kind) && !ArtOk(p, st)) return (null, $"{p.I?.name}の「{EzStyName(st, p)}」は、切ったあとの絵がまだないので切れません");   // 絵がない切り方では切らない（cutonlyart.js）
            if (!st.kinds.Contains(kind)) return (null, $"{p.I?.name}は「{st.name}」にできません（{string.Join("・", EzSty.Where(s => s.kinds.Contains(kind)).Select(s => EzStyName(s, p)))}）");
            Piece bas = p, first = null;
            if (p.ezG != null)
            {
                var grp = Board.Where(q => q.ezG == p.ezG).ToList(); double W = grp.Sum(q => q.w);
                if (EzFirst.TryGetValue(p.ezG, out var F) && grp.Count > 0 && Math.Abs(W - F.w) < F.w * .03)
                {   // 全部まな板にある：切る前の形から切りなおす
                    bool wa = grp.All(q => q.washed); double? pe = grp[0].peel != null ? grp.Min(q => q.peel ?? 0) : (double?)null;
                    foreach (var q in grp) Board.Remove(q);
                    bas = F.p.Clone(); bas.washed = wa; if (pe != null) bas.peel = pe; Board.Add(bas); first = F.p;
                }
                else if (p.pile) return (null, "一部をほかへ移したので、もう切りなおせません");
            }
            EzClean(bas); if (first == null) first = bas.Clone();
            double fw = bas.w; var before = new HashSet<Piece>(Board); double area0 = bas.fw * bas.fh;   // 切る前の、まな板の上の広さ
            (List<Piece>, string) res; ezPick = true;
            try
            {
                if (st.n > 1) { string g0 = "ez" + NewId(); EzOrig[g0] = new EzRun { run = new List<Piece> { bas.Clone() }, w = bas.w }; bas.ezG = g0; bas.ezN = st.n - 1; bas.ezK = kind; bas.ezD = st.dir; bas.ezT = st.n - 1; }
                res = EzStep(bas, st.dir);
            }
            finally { ezPick = false; }
            var made = Board.Where(q => !before.Contains(q) && q.ezG != null).ToList(); if (bas.ezG != null && Board.Contains(bas)) made.Add(bas);
            // その切り方の絵があるときは、切れ端をひと山にまとめて、その絵で見せる（ブラウザ版と同じ）
            if (made.Count > 1 && !made.Any(q => q.pile) && (made[0].kiri || (Db.CutSpr.TryGetValue(made[0].ing, out var cm0) && cm0.TryGetValue(CutStyle(made[0]), out var ck0) && Db.HasSpr(ck0))))   // 魚の切り付けは、絵がなくてもひと山に
            {
                var z = made[0]; bool zk = z.kiri; double zth = z.dims.Min(); var pg = Gather(made);
                if (pg != null) { pg.ezG = z.ezG; pg.ezN = z.ezN; pg.ezK = z.ezK; pg.ezD = z.ezD; pg.ezT = z.ezT; if (zk) { pg.kiri = true; pg.kiriTh = zth; } made = new List<Piece> { pg }; }
            }
            // 切ったあとの山は、切る前より大きく見せない
            foreach (var q in made) if (q.pile && area0 > 0 && q.fw * q.fh > area0 * .9) { double k = Math.Sqrt(area0 * .9 / (q.fw * q.fh)); q.fw *= k; q.fh *= k; }
            if (made.Count > 0) EzFirst[made[0].ezG] = new EzFirstRec { p = first, w = fw };
            return res;
        }
        /// <summary>自動で切る（ブラウザ版 autoCut）：slice 薄切り・cube 角切り・jul 千切り・mince みじん切り</summary>
        public static List<Piece> AutoCut(Piece p, string style)
        {
            var S = State.S; double step = style == "slice" ? 4 : style == "cube" ? Math.Max(15, (p.dims != null && p.dims.Length > 2 ? p.dims[2] : 0) / 1.6) :   // 角切りは厚みに合わせて、さいころの形に
                 style == "jul" ? 2.5 : 3;
            List<Piece> CutAxis(List<Piece> arr, char axis, double st)
            {
                var outp = new List<Piece>();
                foreach (var q in arr)
                {
                    var cur = q; int guard = 0;
                    while (cur != null && (axis == 'x' ? cur.fw : cur.fh) > st * 1.6 && guard++ < 80)
                    {
                        double f = st / (axis == 'x' ? cur.fw : cur.fh);
                        var r = Split(cur, axis, f + (Rand() - .5) * .03 * (1 - KnifeLv / 10.0)); if (r == null) break;
                        outp.Add(r[0]); cur = r[1];
                    }
                    if (cur != null) outp.Add(cur);
                }
                return outp;
            }
            char major = p.fw >= p.fh ? 'x' : 'y', minor = major == 'x' ? 'y' : 'x';
            if (p.ing == "cabbage") p.dims[2] = Math.Min(p.dims[2], 3);
            var list = CutAxis(new List<Piece> { p }, major, step);
            if (style != "slice") list = CutAxis(list, minor, step);
            S.sharp = Math.Max(5, S.sharp - list.Count * .05 * Db.KnifeOf(S.knife).wear);
            S.AddXP("knife", 1 + list.Count * .2);
            if (style == "mince" || list.Count > 30)
            {
                var g = Gather(list.Where(q => Board.Contains(q)).ToList());
                if (g != null && style == "mince") { int guard = 0; while (g.dims.Max() > 5 && guard++ < 30) ChopPile(g); }
            }
            foreach (var q in list) if ((q.I?.raw ?? false) && q.maxCore < 60) S.boardDirty = true;
            foreach (var q in list) if (!(q.I?.raw ?? false) && S.boardDirty) q.contam = true;
            S.LogStep($"{p.I?.name}を{(style == "slice" ? "薄切り" : style == "cube" ? "角切り" : style == "jul" ? "千切り" : "みじん切り")}");
            return list;
        }

        /// <summary>まな板の上をなぞって切る（ブラウザ版 boardCut）。始点・終点は mm、speed は mm/ミリ秒。切れた数を返す</summary>
        public static int BoardCut(double x0, double y0, double x1, double y1, double speed, out string msg)
        {
            msg = null; var S = State.S;
            double len = Math.Sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)); if (len < 15) return 0;
            bool vertical = Math.Abs(x1 - x0) < Math.Abs(y1 - y0);
            int n = 0; var parts = new List<Piece>();
            double shaky = (1 - KnifeLv / 10.0) * (speed > 1.6 ? 1.6 : 1);
            var ezHits = Board.Where(p => EzKind(p) != null && EzHit(p, x0, y0, x1, y1)).ToList();
            foreach (var p in Board.ToList())
            {
                if (ezHits.Contains(p)) continue;
                if (!((p.I?.wholeFish ?? false) && !p.filleted && !p.pile)) continue;   // 自由には切らない（丸ごとの魚だけ下の処理へ）
                if (p.form == "liquid" || (p.form == "paste" && !p.shaped) || p.wrap || p.dump != null || p.sushi != null) continue;
                double L = p.x - p.fw / 2, R = p.x + p.fw / 2, T = p.y - p.fh / 2, Bo = p.y + p.fh / 2;
                if ((p.I?.wholeFish ?? false) && !p.filleted && !p.pile)
                {
                    bool inX = Math.Max(x0, x1) > L && Math.Min(x0, x1) < R && Math.Max(y0, y1) > T && Math.Min(y0, y1) < Bo;
                    if (!inX) continue;
                    msg = "丸ごとの魚は、さばく画面で下ろします（Unity 版はまだ準備中）"; continue;
                }
                if (p.pile || p.form == "grain")
                {
                    bool hit = false;
                    for (int i = 0; i <= 24; i++) { double t = i / 24.0, xx = x0 + (x1 - x0) * t, yy = y0 + (y1 - y0) * t; if (xx > L && xx < R && yy > T && yy < Bo) { hit = true; break; } }
                    if (hit && p.form != "grain" && ChopPile(p)) n++;
                    continue;
                }
                if (vertical)
                {
                    if (Math.Min(y0, y1) > T + p.fh * .2 || Math.Max(y0, y1) < Bo - p.fh * .2) continue;
                    double t = (p.y - y0) / ((y1 - y0) == 0 ? 1e-6 : (y1 - y0)); double cx = x0 + (x1 - x0) * Clamp(t, 0, 1);
                    if (cx <= L + .8 || cx >= R - .8) continue;
                    cx += (Rand() - .5) * 3 * shaky;
                    if (p.ing == "cabbage" && !p.cut) p.dims[2] = 3;
                    var r = Split(p, 'x', (cx - L) / p.fw); if (r != null) { n++; parts.AddRange(r); }
                }
                else
                {
                    if (Math.Min(x0, x1) > L + p.fw * .2 || Math.Max(x0, x1) < R - p.fw * .2) continue;
                    double t = (p.x - x0) / ((x1 - x0) == 0 ? 1e-6 : (x1 - x0)); double cy = y0 + (y1 - y0) * Clamp(t, 0, 1);
                    if (cy <= T + .8 || cy >= Bo - .8) continue;
                    cy += (Rand() - .5) * 3 * shaky;
                    if (p.ing == "cabbage" && !p.cut) p.dims[2] = 3;
                    var r = Split(p, 'y', (cy - T) / p.fh); if (r != null) { n++; parts.AddRange(r); }
                }
            }
            var ezDone = new HashSet<string>(); int nEz = 0; var ezParts = new List<Piece>();
            foreach (var p in ezHits)
            {
                if (!Board.Contains(p)) continue;
                if (p.ezG != null) { if (ezDone.Contains(p.ezG)) continue; ezDone.Add(p.ezG); }
                if (EzStyle == null) { msg = "食材をタップして選んでから、下の「切り方」を押してね"; break; }
                var (made, m) = EzCutTo(p, EzStyle); if (m != null) msg = m; if (made != null) { nEz++; ezParts.AddRange(made); }
            }
            if (n == 0 && nEz == 0) return 0;
            Snd.P("chop");
            if (n == 0) { Makanai.Shaky(ezParts); foreach (var q in ezParts) if ((q.I?.raw ?? false) && q.maxCore < 60) S.boardDirty = true; foreach (var q in ezParts) if (!(q.I?.raw ?? false) && S.boardDirty) q.contam = true; return nEz; }
            var kn = Db.KnifeOf(S.knife);
            S.sharp = Math.Max(5, S.sharp - .12 * n * kn.wear * (parts.Count > 0 ? (parts[0].I?.hard ?? 1) : 1));
            if (S.sharp < 35)
            {
                foreach (var q in parts) q.var = Clamp(q.var + .08, 0, 1);
                msg = "包丁の切れ味が落ちて、切り口がつぶれています。包丁を研ぎましょう";
            }
            if (speed > 2.2 && KnifeLv < 4 && Rand() < .15) msg = "勢いがよすぎて危ないです！";
            // 生の肉・魚を切ったら、まな板が汚れる。汚れたまな板で切った野菜は菌がつく
            foreach (var q in parts) if ((q.I?.raw ?? false) && q.maxCore < 60) S.boardDirty = true;
            foreach (var q in parts) if (!(q.I?.raw ?? false) && S.boardDirty) q.contam = true;
            var lvUp = S.AddXP("knife", n); if (lvUp != null) msg = lvUp;
            if (Board.Count > 30)
            {
                foreach (var g in Board.Where(q => !q.pile && q.w < 14 && q.form == "solid").GroupBy(q => q.ing).ToList())
                    if (g.Count() > 4) Gather(g.ToList());
            }
            return n;
        }

        // ================= 皮をむく =================
        /// <summary>食材の上をこすった長さ（mm）ぶん皮がむける。むき終わったら名前を返す</summary>
        public static string Peel(Piece p, double distMM)
        {
            var I = p.I; if (p.peel == null) return null;
            double perim = Math.PI * (p.fw + p.fh) / 2;
            double before = p.peel.Value; p.peel = Clamp(before + distMM / (perim * 1.6) * Db.KnifeOf(State.S.knife).peel, 0, 1);
            double dp = p.peel.Value - before;
            if (dp > 0) { double loss = (I.peel > 0 ? I.peel : .05) * dp * (1.35 - KnifeLv * .04); p.Scale(1 - loss); State.S.AddXP("knife", dp * 3); }
            if (before < 1 && p.peel >= 1)
            {
                string sk = p.ing == "onion" || p.ing == "garlic" ? "p_onion_skin" : p.ing == "potato" ? "p_potato_skin" : null;
                if (sk != null) State.S.debris.Add(new Debris { key = sk, x = Clamp(p.x + p.fw * .9, -190, 190), y = Clamp(p.y + 20, -120, 120), w = 90 });
                return $"{I.name}の{(p.ing == "egg" ? "殻" : "皮")}をむいた";
            }
            return null;
        }

        // ================= まとめる・洗う =================
        /// <summary>いくつかのピースを1つにまとめた中身（ブラウザ版 mergeInto）。keepIng なら同じ食材の山</summary>
        public static Piece MergeInto(List<Piece> list, bool keepIng)
        {
            double W = list.Sum(p => p.w); if (W <= 0) W = 1;
            var m = BasePiece(list[0].ing, 0, 2, 100);
            m.comp = new Dictionary<string, double>(); m.w = 0; m.water0 = 0;
            double Wavg(Func<Piece, double> f) => list.Sum(p => f(p) * p.w) / W;
            foreach (var p in list)
            {
                foreach (var kv in p.comp) m.comp[kv.Key] = (m.comp.TryGetValue(kv.Key, out var v) ? v : 0) + kv.Value;
                for (int d = 0; d < 8; d++) m.ext[d] += p.ext[d];
                m.w += p.w; m.water0 += p.water0; m.coat += p.coat; m.shell += p.shell; m.contam |= p.contam;
                foreach (var h in p.hist) m.hist[h.Key] = Math.Max(m.hist.TryGetValue(h.Key, out var hv) ? hv : 0, h.Value);
            }
            m.moist = m.water0 > 0 ? list.Sum(p => p.moist * p.water0) / m.water0 : 1;
            m.core = Wavg(p => p.core); m.brB = Wavg(p => p.brB); m.brT = Wavg(p => p.brT); m.soft = Wavg(p => p.soft); m.dryB = Wavg(p => p.dryB); m.dryT = Wavg(p => p.dryT);
            m.air = Wavg(p => p.air); m.elastic = Wavg(p => p.elastic);
            m.stir = Wavg(p => p.stir); m.glaze = Wavg(p => p.glaze); m.crisp = Wavg(p => p.crisp); m.var = Wavg(p => p.var);
            m.q = (int)Math.Round(Wavg(p => p.q), MidpointRounding.AwayFromZero);   // ブラウザ版は小数のまま。Unity は整数で持つ
            m.maxCore = list.Min(p => p.maxCore); m.mxB = list.Min(p => p.mxB); m.mxT = list.Min(p => p.mxT);
            m.fresh = list.Min(p => p.fresh); m.washed = list.All(p => p.washed); m.peel = null;
            string dom = null; double dg = -1; foreach (var kv in m.comp) { var I = Db.I(kv.Key); if (I != null && !I.IsSeason && kv.Value > dg) { dg = kv.Value; dom = kv.Key; } }
            m.ing = keepIng ? list[0].ing : (dom ?? list[0].ing);
            m.x = list[0].x; m.y = list[0].y;
            if (!keepIng) { m.look = "mix"; m.mixCol = Cook.CompColD(m.comp); }
            return m;
        }

        public static Piece Gather(List<Piece> list) => Gather(list, Board);
        public static Piece Gather(List<Piece> list, List<Piece> L)
        {
            if (list.Count < 2) return null;
            var g = MergeInto(list, true);
            g.pile = true; g.n = list.Sum(p => p.n);
            double W = list.Sum(p => p.w); if (W <= 0) W = 1;
            g.dims = new double[3]; for (int i = 0; i < 3; i++) g.dims[i] = list.Sum(p => p.dims[i] * p.w) / W;
            var sizes = list.Select(p => p.w / Math.Max(1, p.n)).ToList(); double mean = sizes.Average();
            double sd = Math.Sqrt(sizes.Sum(s => (s - mean) * (s - mean)) / sizes.Count);
            g.var = Clamp(Math.Max(list.Max(p => p.var), sd / (mean == 0 ? 1 : mean) * .8), 0, 1);
            double area = list.Sum(p => p.fw * p.fh) * .75;
            g.fw = Math.Sqrt(area) * 1.15; g.fh = Math.Sqrt(area) * .87;
            g.x = list.Average(p => p.x); g.y = list.Average(p => p.y);
            g.cut = list.Any(p => p.cut); g.ringish = list[0].ringish; g.section = list.Any(p => p.section);
            foreach (var p in list) L.Remove(p);
            L.Add(g);
            return g;
        }

        public static readonly string[] WashCats = { "野菜", "香味野菜", "ハーブ", "果物", "キノコ" };

        // ================= 絵をえらぶ（ブラウザ版 pieceSprite のまな板で使う分） =================
        public class Spr { public string key; public double[] src; public bool pile, flip, clip; public int half = -1; public string over; public double overA; public bool done, egg, section; }

        /// <summary>豚足は「半分」「3等分」「角切り」のどれも「大きめの角切り」になるので、大きく切ったもの（半分）は骨つきのぶつ切りの絵にする（cutart.js）</summary>
        public static Spr PieceSprite(Piece p)
        {
            var r = PieceSprite0(p);
            if (r != null && r.key == "um29_tons_kaku" && p.dims != null && p.dims.Length > 0 && p.dims.Min() >= 45) r.key = "um29_tons_butsu";
            return r;
        }
        static Spr PieceSprite0(Piece p)
        {
            var I = p.I; if (I == null) return null;
            string IngSpr(string id) => Db.IngSpr.TryGetValue(id, out var k) ? k : null;
            // 卵・焼けたもの（ブラウザ版 pieceSprite の先頭と同じ）
            bool set = p.mxB > 74 && p.maxCore > 62; double brw = Math.Max(p.brB, p.brT);
            double H(string k) => p.hist.TryGetValue(k, out var v) ? v : 0; double C(string k) => p.comp.TryGetValue(k, out var v) ? v : 0;
            if (p.ing == "egg" && p.form == "liquid" && p.look != "mix") return new Spr { key = p.stir > .9 && set ? "n_scrambled" : set ? "n_medamayaki" : "n_egg_rawcrack", egg = true };
            if (p.look == "mix" && p.form == "liquid" && C("egg") > p.w * .35 && set) return new Spr { key = p.stir > .9 ? "n_scrambled" : "n_tamagoyaki", egg = true };
            if (p.look == "mix" && p.form == "paste" && C("mince") > 0 && p.shaped && p.maxCore > 55 && brw > .25) return new Spr { key = "n_hamburg", done = true };
            if (p.ing == "asari") return new Spr { key = p.maxCore > 68 ? "n_asari_open" : "n_asari", pile = true, done = true };
            if (p.ing == "beef" && !p.cut && !p.section)
            {
                if (brw > .3 && (H("pan") + H("oven")) > 20) return new Spr { key = p.maxCore < 55 ? "n_beef_rare" : p.maxCore < 65 ? "n_beef_medium" : "n_beef_well", done = true };
                if (p.maxCore < 40 && (C("salt") + C("pepper")) > .3) return new Spr { key = "n_beef_seasoned" };
            }
            if (p.ing == "salmon" && !p.cut && brw > .3) return new Spr { key = "n_salmon_grilled", done = true };
            if (p.ing == "mince" && p.ground && p.origin != null && !p.shaped && p.maxCore < 50 && p.origin.Keys.All(k => k == "pork" || k.StartsWith("p_"))) return new Spr { key = "up_hikiniku" };   // 豚だけをひいた肉
            if (p.ing == "surimi" && p.form != "liquid" && !p.shaped && p.maxCore < 50) return new Spr { key = "fish_mince" };   // まな板の上のすり身（魚のミンチ）
            if (p.ing == "chicken" && H("fry") > 20 && brw > .2) return new Spr { key = "n_fried", done = true };
            if (p.look == "mix" && p.form == "paste" && C("mince") > 0 && !p.pile) return new Spr { key = "mince", clip = true };
            if (p.look == "mix" && p.form == "paste" && C("surimi") > 0 && !p.pile) return new Spr { key = "fish_mince", clip = true };
            if (p.ing == "carrot" && !p.cut && (p.peel ?? 0) >= .85) return new Spr { key = "n_carrot_peeled" };
            if (p.form == "liquid") return null;
            if (p.pile && p.n > 1)
            {
                if ((I.wholeFish || p.look == "fillet") && CutStyle(p) == "みじん切り") return new Spr { key = "fish_mince", pile = true };
                if (I.wholeFish || p.look == "fillet") return new Spr { key = "f_flake" };
                Db.CutSpr.TryGetValue(p.ing, out var m);
                if (m != null) { var st = CutStyle(p); if (m.TryGetValue(st, out var k2) || m.TryGetValue("*", out k2)) return new Spr { key = k2, pile = true }; }
                // 切り付けの絵がないときは、ほかの切り方の絵か、その食材の絵を山の大きさで（四角にしない）
                if (p.kiri)
                {
                    if (m != null) foreach (var s2 in new[] { "薄切り", "ぶつ切り", "角切り" }) if (m.TryGetValue(s2, out var k3)) return new Spr { key = k3, pile = true };
                    if (Db.IngSpr.TryGetValue(p.ing, out var k4)) return new Spr { key = k4, pile = true };
                }
                return null;
            }
            if (p.ing == "egg" && p.form == "egg") return new Spr { key = p.cut ? "egg_boiled" : (p.peel ?? 0) >= 1 && Img.Spr("n_egg_peeled") != null ? "n_egg_peeled" : "n_egg_brown" };   // 殻をむいたゆで卵は白い卵（complete.js）
            if (p.ing == "pasta") return new Spr { key = "noodle_raw" };
            if (I.wholeFish && (p.filleted || p.look == "fillet"))   // おろした魚（spriteuse.js と同じ）
            {
                double mn = Math.Min(p.dims[0], Math.Min(p.dims[1], p.dims[2]));
                if (p.cut && p.cuts > 1) return new Spr { key = mn <= 9 ? "f_sashimi" : "f_cuts" };
                return new Spr { key = (p.peel ?? 0) >= .9 ? "f_fillet" : "f_fillet_skin" };
            }
            if (I.wholeFish && p.gutted) return new Spr { key = p.cut ? "f_cuts" : "f_gutted" };
            if (p.cut && !p.section && Db.CutSpr.TryGetValue(p.ing, out var cm) && cm.TryGetValue("*", out var star)) return new Spr { key = star };
            if (p.cut && !p.section)
            {
                double fmn = Math.Min(p.fw, p.fh), fmx = Math.Max(p.fw, p.fh); bool thin = fmn <= 9 || fmx / fmn > 2.6;
                bool peeled = (p.peel ?? 0) >= .85 || p.peeledAtCut;
                string whole = p.ing == "onion" && peeled ? "p_onion" : p.ing == "potato" && peeled ? "p_potato" : IngSpr(p.ing);
                if (p.ing == "onion" && peeled && p.cuts == 1 && !thin) return new Spr { key = "p_onion_half", flip = p.src != null && p.src[0] > .3 };
                if (p.ing == "potato" && peeled && p.cuts == 1 && !thin) return new Spr { key = "p_potato_half", half = p.src != null && p.src[0] > .3 ? 1 : 0 };
                if (thin && Db.HasSpr(whole) && p.src != null) return new Spr { key = whole, src = p.src };
                if (Db.ChunkIng.TryGetValue(p.ing, out var ck)) { var ks = Db.ChunkKeys(ck); if (ks.Count > 0) return new Spr { key = ks[Math.Abs(p.seed) % ks.Count] }; }
                if (Db.HasSpr(whole) && p.src != null) return new Spr { key = whole, src = p.src };
                return null;
            }
            if (I.wholeFish && (p.ing == "tai" || p.ing == "ayu")) return new Spr { key = Db.HasSpr(IngSpr(p.ing)) ? IngSpr(p.ing) : "mackerel" };
            if (p.ing == "rice") return null;
            if (p.ing == "pork") return new Spr { key = Db.HasSpr(IngSpr("pork")) ? IngSpr("pork") : "porkbelly" };
            if (p.ing == "shrimp" && (p.peel ?? 0) > .5) return null;
            if (p.peel != null && p.peel > .05 && (p.ing == "onion" || p.ing == "potato")) return new Spr { key = IngSpr(p.ing), over = p.ing == "onion" ? "p_onion" : "p_potato", overA = Clamp(p.peel.Value, 0, 1) };
            var k = IngSpr(p.ing); return Db.HasSpr(k) ? new Spr { key = k } : null;
        }

        // ================= セーブ用 =================
        static string N(double v) => double.IsNaN(v) || double.IsInfinity(v) ? "0" : v.ToString("R", CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
        static string B(bool b) => b ? "true" : "false";
        static string A(double[] a) => a == null ? "null" : "[" + string.Join(",", a.Select(N)) + "]";

        public static string ToJson(Piece p)
        {
            var sb = new StringBuilder("{");
            sb.Append($"\"id\":{p.id},\"seed\":{p.seed},\"n\":{p.n},\"q\":{p.q},\"cuts\":{p.cuts},\"ax\":{p.ax},\"ay\":{p.ay},");
            sb.Append($"\"ing\":{Q(p.ing)},\"form\":{Q(p.form)},\"look\":{Q(p.look)},\"name\":{Q(p.name)},\"ringAxis\":{Q(p.ringAxis)},");
            sb.Append($"\"w\":{N(p.w)},\"fresh\":{N(p.fresh)},\"fw\":{N(p.fw)},\"fh\":{N(p.fh)},\"x\":{N(p.x)},\"y\":{N(p.y)},\"rot\":{N(p.rot)},\"var\":{N(p.var)},\"core\":{N(p.core)},\"maxCore\":{N(p.maxCore)},");
            sb.Append($"\"peel\":{(p.peel == null ? "null" : N(p.peel.Value))},\"dims\":{A(p.dims)},\"src\":{A(p.src)},");
            sb.Append($"\"pile\":{B(p.pile)},\"washed\":{B(p.washed)},\"cut\":{B(p.cut)},\"ringish\":{B(p.ringish)},\"peeledAtCut\":{B(p.peeledAtCut)},\"contam\":{B(p.contam)},\"section\":{B(p.section)},\"gutted\":{B(p.gutted)},\"filleted\":{B(p.filleted)},\"shaped\":{B(p.shaped)},\"wrap\":{B(p.wrap)},\"frozen\":{B(p.frozen)},");
            if (p.kiri) sb.Append($"\"kiri\":true,\"kiriTh\":{N(p.kiriTh)},");
            sb.Append($"\"soak\":{N(p.soak)},\"water0\":{N(p.water0)},\"moist\":{N(p.moist)},\"mxB\":{N(p.mxB)},\"mxT\":{N(p.mxT)},\"dryB\":{N(p.dryB)},\"dryT\":{N(p.dryT)},\"brB\":{N(p.brB)},\"brT\":{N(p.brT)},\"soft\":{N(p.soft)},\"coat\":{N(p.coat)},\"stir\":{N(p.stir)},\"glaze\":{N(p.glaze)},\"crisp\":{N(p.crisp)},\"stick\":{N(p.stick)},\"shell\":{N(p.shell)},\"cracked\":{B(p.cracked)},\"flips\":{p.flips},\"uni\":{N(p.uni)},\"ex\":{N(p.ex)},\"dry\":{N(p.dry)},\"absorb\":{N(p.absorb)},\"cookR\":{N(p.cookR)},\"rinsed\":{N(p.rinsed)},\"murashi\":{N(p.murashi)},\"riceQ\":{(p.riceQ == null ? "null" : N(p.riceQ.Value))},\"cooked\":{B(p.cooked)},\"murashiDone\":{B(p.murashiDone)},\"takikomi\":{B(p.takikomi)},\"rinseDone\":{B(p.rinseDone)},\"air\":{N(p.air)},\"elastic\":{N(p.elastic)},\"ext\":{A(p.ext)},\"mixCol\":{A(p.mixCol)},\"crumble\":{B(p.crumble)},\"againstGrain\":{B(p.againstGrain)},\"crumbleProg\":{N(p.crumbleProg)},\"proof\":{N(p.proof)},\"spring\":{N(p.spring)},\"baked\":{B(p.baked)},\"melted\":{B(p.melted)},\"ramekin\":{B(p.ramekin)},\"scorch\":{B(p.scorch)},\"tState\":{p.tState},");
            sb.Append("\"hist\":{").Append(string.Join(",", p.hist.Select(kv => Q(kv.Key) + ":" + N(kv.Value)))).Append("},");
            sb.Append($"\"mixN\":{N(p.mixN)},\"mash\":{N(p.mash)},\"gloss\":{N(p.gloss)},");
            if (p.sushi != null) sb.Append("\"sushi\":").Append(p.sushi.ToJson()).Append(",");
            if (p.dump != null) sb.Append("\"dump\":").Append(p.dump.ToJson()).Append(",");
            sb.Append($"\"ind\":{Parts.IndJson(p.ind)},\"agedTender\":{N(p.agedTender)},");
            sb.Append($"\"broken\":{N(p.broken)},\"sheet\":{B(p.sheet)},\"restT\":{N(p.restT)},\"koshi\":{N(p.koshi)},\"even\":{(p.even == null ? "null" : N(p.even.Value))},");
            if (p.ground) sb.Append("\"ground\":true,");
            if (p.origin != null) sb.Append("\"origin\":{").Append(string.Join(",", p.origin.Select(kv => Q(kv.Key) + ":" + N(kv.Value)))).Append("},");
            sb.Append("\"comp\":{").Append(string.Join(",", p.comp.Select(kv => Q(kv.Key) + ":" + N(kv.Value)))).Append("}}");
            return sb.ToString();
        }

        public static Piece FromJson(object o)
        {
            double[] Arr(string k) { var l = J.G(o, k) as List<object>; return l == null ? null : l.Select(v => v is double d ? d : 0).ToArray(); }
            var p = new Piece
            {
                id = J.I(o, "id"), seed = J.I(o, "seed", 1), n = J.I(o, "n", 1), q = J.I(o, "q", 2), cuts = J.I(o, "cuts"), ax = J.I(o, "ax"), ay = J.I(o, "ay", 1),
                ing = J.S(o, "ing"), form = J.S(o, "form", "solid"), look = J.S(o, "look", null), name = J.S(o, "name", null), ringAxis = J.S(o, "ringAxis", null),
                w = J.D(o, "w"), fresh = J.D(o, "fresh", 100), fw = J.D(o, "fw"), fh = J.D(o, "fh"), x = J.D(o, "x"), y = J.D(o, "y"), rot = J.D(o, "rot"), var = J.D(o, "var"),
                core = J.D(o, "core", 5), maxCore = J.D(o, "maxCore", 5), peel = J.G(o, "peel") is double pv ? pv : (double?)null,
                dims = Arr("dims") ?? new double[] { 50, 50, 50 }, src = Arr("src"),
                pile = J.B(o, "pile"), washed = J.B(o, "washed"), cut = J.B(o, "cut"), ringish = J.B(o, "ringish"), peeledAtCut = J.B(o, "peeledAtCut"), contam = J.B(o, "contam"),
                section = J.B(o, "section"), gutted = J.B(o, "gutted"), filleted = J.B(o, "filleted"), shaped = J.B(o, "shaped"), wrap = J.B(o, "wrap"), frozen = J.B(o, "frozen"), kiri = J.B(o, "kiri"), kiriTh = J.D(o, "kiriTh"),
            };
            if (J.O(J.G(o, "comp")) != null) foreach (var kv in J.O(J.G(o, "comp"))) p.comp[kv.Key] = kv.Value is double d ? d : 0;
            if (J.O(J.G(o, "hist")) != null) foreach (var kv in J.O(J.G(o, "hist"))) p.hist[kv.Key] = kv.Value is double d ? d : 0;
            p.water0 = J.D(o, "water0", p.w * (p.I?.water ?? 0)); p.moist = J.D(o, "moist", 1); p.mxB = J.D(o, "mxB", p.core); p.mxT = J.D(o, "mxT", p.core);
            p.dryB = J.D(o, "dryB"); p.dryT = J.D(o, "dryT"); p.brB = J.D(o, "brB"); p.brT = J.D(o, "brT"); p.soft = J.D(o, "soft"); p.coat = J.D(o, "coat");
            p.stir = J.D(o, "stir"); p.soak = J.D(o, "soak"); p.glaze = J.D(o, "glaze"); p.crisp = J.D(o, "crisp"); p.stick = J.D(o, "stick"); p.shell = J.D(o, "shell"); p.cracked = J.B(o, "cracked"); p.flips = J.I(o, "flips");
            p.uni = J.D(o, "uni", 1); p.ex = J.D(o, "ex");
            p.dry = J.D(o, "dry"); p.absorb = J.D(o, "absorb"); p.cookR = J.D(o, "cookR"); p.rinsed = J.D(o, "rinsed"); p.murashi = J.D(o, "murashi");
            p.riceQ = J.G(o, "riceQ") is double rq ? rq : (double?)null; p.cooked = J.B(o, "cooked"); p.murashiDone = J.B(o, "murashiDone"); p.takikomi = J.B(o, "takikomi"); p.rinseDone = J.B(o, "rinseDone"); p.air = J.D(o, "air"); p.elastic = J.D(o, "elastic");
            var ex = Arr("ext"); if (ex != null && ex.Length == 8) p.ext = ex;
            var mc = Arr("mixCol"); if (mc != null && mc.Length == 3) p.mixCol = mc;
            p.crumble = J.B(o, "crumble"); p.hist.Remove("crumble"); p.againstGrain = J.B(o, "againstGrain"); p.crumbleProg = J.D(o, "crumbleProg");
            p.mixN = J.D(o, "mixN"); p.mash = J.D(o, "mash"); p.gloss = J.D(o, "gloss"); if (J.O(J.G(o, "sushi")) != null) p.sushi = Sushi.FromJson(J.G(o, "sushi"));
            if (J.O(J.G(o, "dump")) != null) p.dump = Dump.FromJson(J.G(o, "dump")); p.sheet = J.B(o, "sheet"); p.broken = J.D(o, "broken"); p.ind = Parts.IndFrom(J.G(o, "ind")); p.agedTender = J.D(o, "agedTender"); p.restT = J.D(o, "restT"); p.koshi = J.D(o, "koshi"); if (J.G(o, "even") is double ev) p.even = ev;
            p.proof = J.D(o, "proof"); p.spring = J.D(o, "spring"); p.baked = J.B(o, "baked"); p.melted = J.B(o, "melted"); p.ramekin = J.B(o, "ramekin"); p.scorch = J.B(o, "scorch"); p.tState = J.I(o, "tState");
            p.ground = J.B(o, "ground"); var og = J.O(J.G(o, "origin")); if (og != null) { p.origin = new Dictionary<string, double>(); foreach (var kv in og) p.origin[kv.Key] = kv.Value is double dv ? dv : 0; }
            return p;
        }
    }

    /// <summary>まな板の上の皮などのくず</summary>
    public class Debris { public string key; public double x, y, w; }
}
