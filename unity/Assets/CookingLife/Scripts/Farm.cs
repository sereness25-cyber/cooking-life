// 農場と食材採集（ブラウザ版 outdoor.js の farmState・farmAct・farmDay と、mockui.js の renderForage）
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace CookingLife
{
    public class Crop { public string id, note; public int days, seed; public double y0, y1; public List<string> seasons = new List<string>(); }
    public class ForageLoc { public string id, name; public Dictionary<string, List<string>> items = new Dictionary<string, List<string>>(); }
    public class Plot { public string crop; public double grow, care; public int planted, watered, fert; public int pest; }
    public class FarmState { public List<Plot> plots = Enumerable.Range(0, 4).Select(_ => new Plot()).ToList(); }
    public class ForageSpot { public double x, y; public string item; public bool found; }
    public class ForageState { public int day, stamina = 12; public Dictionary<string, List<ForageSpot>> spots = new Dictionary<string, List<ForageSpot>>(); }

    public static class Farm
    {
        public static readonly List<Crop> Crops = new List<Crop>();
        public static readonly List<ForageLoc> Locs = new List<ForageLoc>();
        public static Crop CropOf(string id) => Crops.FirstOrDefault(c => c.id == id);
        /// <summary>採集の景色の中の印の位置（ブラウザ版 FG_SCENE の pts）</summary>
        public static readonly Dictionary<string, double[][]> Pts = new Dictionary<string, double[][]>
        {
            { "mountain", new[] { new[] { .239, .526 }, new[] { .464, .395 }, new[] { .637, .573 }, new[] { .145, .782 }, new[] { .818, .752 } } },
            { "shore", new[] { new[] { .188, .425 }, new[] { .564, .545 }, new[] { .369, .674 }, new[] { .145, .786 }, new[] { .823, .678 } } },
            { "forest", new[] { new[] { .221, .439 }, new[] { .517, .507 }, new[] { .763, .408 }, new[] { .179, .719 }, new[] { .866, .723 } } },
        };
        static double Clamp(double v, double a, double b) => v < a ? a : v > b ? b : v;
        static double R() => Rest.Random01();

        public static void Load(object o)
        {
            Crops.Clear(); Locs.Clear();
            foreach (var x in J.L(J.G(o, "crops")))
            {
                var c = new Crop { id = J.S(x, "id"), note = J.S(x, "note", null), days = J.I(x, "days"), seed = J.I(x, "seed") };
                foreach (var s in J.L(J.G(x, "seasons"))) c.seasons.Add(J.Str(s));
                var y = J.L(J.G(x, "yield")); if (y.Count == 2) { c.y0 = (double)y[0]; c.y1 = (double)y[1]; }
                Crops.Add(c);
            }
            foreach (var x in J.L(J.G(o, "forage")))
            {
                var l = new ForageLoc { id = J.S(x, "id"), name = J.S(x, "name") };
                if (J.O(J.G(x, "items")) != null) foreach (var kv in J.O(J.G(x, "items"))) l.items[kv.Key] = J.L(kv.Value).Select(J.Str).ToList();
                Locs.Add(l);
            }
        }

        /// <summary>ブラウザ版 mulberry（同じ数の並びを出す）</summary>
        public static Func<double> Mulberry(uint seed0)
        {
            int seed = unchecked((int)seed0);
            return () =>
            {
                unchecked
                {
                    seed = seed + 0x6D2B79F5;
                    int t = (int)((uint)(seed ^ (int)((uint)seed >> 15)) * (uint)(1 | seed));
                    t = (t + (int)((uint)(t ^ (int)((uint)t >> 7)) * (uint)(61 | t))) ^ t;
                    return (uint)(t ^ (int)((uint)t >> 14)) / 4294967296.0;
                }
            };
        }

        public static bool Wet(State S, Plot p) => p.crop != null && (p.watered == S.day || S.Weather == "雨");

        /// <summary>畑の操作（ブラウザ版 farmAct）。メッセージを返す</summary>
        public static string Act(State S, string a, int i, string crop = null)
        {
            var F = S.farm; var p = i >= 0 && i < F.plots.Count ? F.plots[i] : null; string msg = null;
            switch (a)
            {
                case "plant":
                    { var c = CropOf(crop); if (S.money < c.seed) return "所持金が足りません"; S.money -= c.seed; F.plots[i] = new Plot { crop = crop, grow = 0, care = 50, planted = S.day }; msg = $"{Db.I(crop)?.name}を植えた"; S.min += 10; break; }
                case "water": p.watered = S.day; p.care = Math.Min(100, p.care + 4); S.min += 3; break;
                case "waterall":
                    foreach (var q in F.plots) if (q.crop != null && q.watered != S.day) { q.watered = S.day; q.care = Math.Min(100, q.care + 4); }
                    S.min += 10; msg = "水やりをした"; var m1 = S.AddSpec("farm", 1); if (m1 != null) msg += "\n" + m1; break;
                case "fert":
                    if (S.money < 200) return "所持金が足りません"; if (p.fert == S.day) return "今日はもう肥料をまきました";
                    S.money -= 200; p.fert = S.day; p.care = Math.Min(100, p.care + 10); msg = "肥料をまいた"; break;
                case "pest": p.pest = 0; p.care = Math.Max(0, p.care - 3); msg = "害虫を取り除いた"; S.min += 10; break;
                case "expand": { int cost = F.plots.Count * 2000; if (S.money < cost) return "所持金が足りません"; S.money -= cost; F.plots.Add(new Plot()); break; }
                case "harvest":
                    {
                        var c = CropOf(p.crop); var I = Db.I(p.crop);
                        int q = (int)Clamp(Math.Round(1 + p.care / 25 + S.SpecLv("farm") * .1 + (c.seasons.Contains(S.Season) ? .5 : -.5), MidpointRounding.AwayFromZero), 1, 5);
                        double amt = Math.Round((c.y0 + (c.y1 - c.y0) * R()) * (.7 + p.care / 200), MidpointRounding.AwayFromZero);
                        S.InvAdd(p.crop, Math.Max(1, amt), q, 100); S.seen.Add(p.crop);
                        msg = $"{I.name}を収穫！ {amt}{I.unit}・品質★{q}"; var m2 = S.AddSpec("farm", 8 + q * 2); if (m2 != null) msg += "\n" + m2;
                        F.plots[i] = new Plot(); S.min += 15; break;
                    }
            }
            return msg;
        }

        /// <summary>一日の終わりの成長（ブラウザ版 farmDay の畑の部分。牧場・養殖場はまだない）</summary>
        public static void Day(State S)
        {
            var sea = S.Season; bool rain = S.Weather == "雨";
            foreach (var p in S.farm.plots)
            {
                if (p.crop == null) continue; var c = CropOf(p.crop); if (c == null) continue;
                bool wet = rain || p.watered == S.day;
                p.grow += (wet ? 1 : .3) * (c.seasons.Contains(sea) ? 1.15 : .6) * (p.pest != 0 ? .7 : 1);
                if (!wet) p.care = Math.Max(0, p.care - 12);
                if (p.pest != 0) p.care = Math.Max(0, p.care - 8);
                if (p.pest == 0 && R() < .1) p.pest = 1;
            }
        }

        // ---- 食材採集 ----
        public static ForageState FState(State S) { if (S.forage == null || S.forage.day != S.day) S.forage = new ForageState { day = S.day }; return S.forage; }
        public static List<ForageSpot> Spots(State S, string loc)
        {
            var st = FState(S); var pts = Pts[loc];
            if (!st.spots.TryGetValue(loc, out var l) || l.Count != pts.Length)
            {
                var r = Mulberry(State.HashStr(loc + S.day)); var L = Locs.First(x => x.id == loc);
                var items = L.items.TryGetValue(S.Season, out var it) ? it : new List<string>();
                l = pts.Select(pt => { var sp = new ForageSpot { x = pt[0], y = pt[1] }; if (r() < .7 && items.Count > 0) sp.item = items[(int)(r() * items.Count)]; return sp; }).ToList();
                st.spots[loc] = l;
            }
            return l;
        }
        /// <summary>景色の中をタップしたとき（x, y は 0〜1）。メッセージを返す</summary>
        public static string Tap(State S, string loc, double x, double y)
        {
            var st = FState(S); var sp = Spots(S, loc).FirstOrDefault(q => Math.Sqrt(Math.Pow((q.x - x) * 1.35, 2) + Math.Pow(q.y - y, 2)) < .085);
            if (sp == null) return "光る印のあたりを探してみよう";
            if (sp.found) return "ここはもう探した";
            if (st.stamina <= 0) return "今日はもう疲れた。また明日";
            st.stamina--; S.min += 15; sp.found = true;
            if (sp.item == null) return "何もなかった…";
            var I = Db.I(sp.item);
            double amt = I.unit == "g" ? (sp.item == "asari" ? 150 : sp.item == "wakame" ? 60 : 15) : 1 + (int)(R() * 3);
            S.InvAdd(sp.item, amt, 3 + (R() < .3 ? 1 : 0), 100); S.seen.Add(sp.item);
            string msg = $"{I.name}を見つけた！（{amt}{I.unit}）"; var m = S.AddSpec("farm", 2); if (m != null) msg += "\n" + m;
            return msg;
        }

        // ---- 保存 ----
        static string N(double v) => v.ToString("R", System.Globalization.CultureInfo.InvariantCulture);
        static string Q(string s) => s == null ? "null" : "\"" + s.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
        public static string ToJson(FarmState F) => "{\"plots\":[" + string.Join(",", F.plots.Select(p => $"{{\"crop\":{Q(p.crop)},\"grow\":{N(p.grow)},\"care\":{N(p.care)},\"planted\":{p.planted},\"watered\":{p.watered},\"fert\":{p.fert},\"pest\":{p.pest}}}")) + "]}";
        public static FarmState FarmFromJson(object o)
        {
            var F = new FarmState(); var pl = J.L(J.G(o, "plots")); if (pl.Count == 0) return F;
            F.plots = pl.Select(x => new Plot { crop = J.S(x, "crop", null), grow = J.D(x, "grow"), care = J.D(x, "care"), planted = J.I(x, "planted"), watered = J.I(x, "watered"), fert = J.I(x, "fert"), pest = J.I(x, "pest") }).ToList();
            return F;
        }
        public static string ToJson(ForageState st) => st == null ? "null" : $"{{\"day\":{st.day},\"stamina\":{st.stamina},\"spots\":{{" + string.Join(",", st.spots.Select(kv => Q(kv.Key) + ":[" + string.Join(",", kv.Value.Select(s => $"{{\"x\":{N(s.x)},\"y\":{N(s.y)},\"item\":{Q(s.item)},\"found\":{(s.found ? "true" : "false")}}}")) + "]")) + "}}";
        public static ForageState ForageFromJson(object o)
        {
            if (o == null) return null; var st = new ForageState { day = J.I(o, "day"), stamina = J.I(o, "stamina", 12) };
            if (J.O(J.G(o, "spots")) != null) foreach (var kv in J.O(J.G(o, "spots"))) st.spots[kv.Key] = J.L(kv.Value).Select(x => new ForageSpot { x = J.D(x, "x"), y = J.D(x, "y"), item = J.S(x, "item", null), found = J.B(x, "found") }).ToList();
            return st;
        }
    }
}
