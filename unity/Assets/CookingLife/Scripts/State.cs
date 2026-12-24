// ゲームの状態とセーブ（PlayerPrefs に JSON で保存）。ブラウザ版の S にあたる
// 在庫・店の値段・鮮度の計算はブラウザ版（sim.js / screens.js）と同じ式
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using UnityEngine;

namespace CookingLife
{
    /// <summary>在庫の1かたまり（同じ食材・品質・場所・だいたい同じ鮮度でまとめる）</summary>
    public class Lot
    {
        public int uid; public string id; public double amt, fresh; public int q; public string loc; public int day; public bool frozen;
    }

    /// <summary>店に並んでいる品（日によって値段・品質・鮮度が変わる）</summary>
    public class Offer
    {
        public Ing I; public Shop shop; public int q, fresh, price;
        public string Key => shop.id + ":" + I.id;
    }

    public class State
    {
        public const string SaveKey = "cookinglife.unity.save.v1";
        public static State S;

        public string env = "home";
        public int day = 1, min = 540, money, dishes, uidc = 1, waste;
        public bool restOwned;
        public double rep = 2.5;
        public List<Lot> inv = new List<Lot>();
        public HashSet<string> seen = new HashSet<string>();
        public HashSet<string> tools = new HashSet<string>();   // 持っている設備・免許（ブラウザ版の S.tools のうち はい/いいえ のもの）

        public static readonly string[] Week = { "月", "火", "水", "木", "金", "土", "日" };
        public static readonly string[] Seasons = { "春", "夏", "秋", "冬" };
        static readonly string[] Weathers = { "晴れ", "晴れ", "くもり", "雨", "晴れ", "くもり" };
        public static readonly (string id, string name, string shortName)[] Locs = { ("fridge", "冷蔵庫", "冷蔵"), ("freezer", "冷凍庫", "冷凍"), ("room", "常温棚", "常温") };
        public static string LocName(string l) { foreach (var x in Locs) if (x.id == l) return x.name; return l; }

        public string WeekDay => Week[(day - 1) % 7];
        public string Season => Seasons[((day - 1) / 30) % 4];
        public string Weather => Weathers[HashStr("w" + day) % 6u];
        public string Clock => $"{(min / 60) % 24:00}:{min % 60:00}";

        /// <summary>ブラウザ版の hashStr と同じ（天気・値段などが同じになる）</summary>
        public static uint HashStr(string s)
        {
            uint h = 2166136261;
            foreach (char c in s) { h ^= c; h *= 16777619; }
            return h;
        }

        // ================= 在庫 =================
        public double InvAmt(string id) { double a = 0; foreach (var l in inv) if (l.id == id) a += l.amt; return a; }

        public Lot InvAdd(string id, double amt, int q, double fresh, string loc = null)
        {
            var I = Db.I(id); loc = loc ?? I?.store ?? "fridge";
            var same = inv.FirstOrDefault(x => x.id == id && x.q == q && x.loc == loc && Math.Abs(x.fresh - fresh) < 3);
            if (same != null) { same.fresh = (same.fresh * same.amt + fresh * amt) / (same.amt + amt); same.amt += amt; return same; }
            var l = new Lot { uid = ++uidc, id = id, amt = amt, q = q, fresh = fresh, loc = loc, day = day };
            inv.Add(l); seen.Add(id); return l;
        }

        /// <summary>古いものから使う。取れた量と、平均の品質・鮮度を返す</summary>
        public (double got, double q, double fresh) InvTake(string id, double amt)
        {
            double need = amt, qs = 0, fs = 0, got = 0;
            foreach (var l in inv.Where(x => x.id == id).OrderBy(x => x.fresh).ToList())
            {
                if (need <= 1e-6) break;
                var t = Math.Min(l.amt, need); l.amt -= t; need -= t; got += t; qs += l.q * t; fs += l.fresh * t;
            }
            inv.RemoveAll(x => x.amt <= 1e-6);
            return got > 0 ? (got, qs / got, fs / got) : (0, 0, 0);
        }

        public double StorageUse(string loc)
        {
            double a = 0;
            foreach (var l in inv) if (l.loc == loc) { var I = Db.I(l.id); if (I != null) a += I.Grams(l.amt); }
            return a;
        }
        public static double Cap(string loc) => Db.Cap.TryGetValue(loc, out var c) ? c : loc == "room" ? 15000 : loc == "fridge" ? 9000 : 4000;

        /// <summary>一日たつと鮮度が下がる（冷凍はほぼ止まる、冷蔵向きを常温に置くと早く落ちる）</summary>
        public void DecayDay()
        {
            foreach (var l in inv)
            {
                var I = Db.I(l.id); double shelf = I != null && I.shelf > 0 ? I.shelf : 30, mult = 1;
                if (l.loc == "freezer") mult = .06; else if (l.loc == "room" && I?.store == "fridge") mult = 3.5; else if (l.loc == "fridge" && I?.store == "room") mult = .8;
                l.fresh = Math.Max(0, l.fresh - 100 / shelf * mult * .9);
                if (l.loc == "freezer") l.frozen = true;
            }
        }

        // ================= 店 =================
        public bool ShopOpen(Shop s) => s.need <= 0 || dishes >= s.need || (s.id == "luxury" && money > 150000);
        public bool IngAvail(Ing I) => (I.license == null || tools.Contains(I.license)) && !(I.tier >= 1 && dishes < 1) && I.tier < 9;   // 免許がいる食材（ふぐなど）は免許を取るまで売っていない

        public double PriceMul(Ing I, Shop shop)
        {
            double r = (HashStr(I.id + ":" + day) % 1000) / 1000.0;
            double m = 1 + (r - .5) * .3;
            if (I.cat == "野菜" && (Season == "夏" || Season == "秋")) m *= .9;
            if (I.cat == "野菜" && Season == "冬") m *= 1.1;
            return m * shop.mul;
        }

        public List<Offer> Offers(Shop sh)
        {
            var L = new List<Offer>();
            foreach (var I in Db.IngList)
            {
                if (!I.shops.Contains(sh.id) || !IngAvail(I) || I.free) continue;
                int q = sh.q0 + (int)(HashStr(I.id + sh.id + day) % (uint)(sh.q1 - sh.q0 + 1));
                int fresh = (int)Math.Round(sh.f0 + (sh.f1 - sh.f0) * ((HashStr(I.id + day + sh.id) % 100) / 100.0), MidpointRounding.AwayFromZero);   // JS の Math.round と同じ丸め
                L.Add(new Offer { I = I, shop = sh, q = I.IsSeason ? Math.Max(2, q - 1) : q, fresh = fresh, price = (int)Math.Round(I.price * PriceMul(I, sh), MidpointRounding.AwayFromZero) });
            }
            return L;
        }

        // ================= はじめる・セーブ =================
        public static bool HasSave => PlayerPrefs.HasKey(SaveKey) && PlayerPrefs.GetString(SaveKey, "") != "";

        public static void New(string envId)
        {
            var e = Db.EnvOf(envId);
            S = new State { env = e.id, money = e.money, restOwned = e.rest };
            foreach (var t in e.tools) S.tools.Add(t);
            foreach (var (id, amt) in e.pantry) if (Db.I(id) != null) S.InvAdd(id, amt, 2, 100);
            Save();
        }

        static string N(double v) => v.ToString("0.###", CultureInfo.InvariantCulture);
        static string Q(string s) => "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";

        public static void Save()
        {
            if (S == null) return;
            var sb = new StringBuilder("{");
            sb.Append($"\"env\":{Q(S.env)},\"day\":{S.day},\"min\":{S.min},\"money\":{S.money},\"dishes\":{S.dishes},\"uidc\":{S.uidc},\"waste\":{S.waste},");
            sb.Append($"\"restOwned\":{(S.restOwned ? "true" : "false")},\"rep\":{N(S.rep)},\"inv\":[");
            sb.Append(string.Join(",", S.inv.Select(l => $"{{\"uid\":{l.uid},\"id\":{Q(l.id)},\"amt\":{N(l.amt)},\"q\":{l.q},\"fresh\":{N(l.fresh)},\"loc\":{Q(l.loc)},\"day\":{l.day},\"frozen\":{(l.frozen ? "true" : "false")}}}")));
            sb.Append("],\"seen\":[").Append(string.Join(",", S.seen.Select(Q))).Append("],\"tools\":[").Append(string.Join(",", S.tools.Select(Q))).Append("]}");
            PlayerPrefs.SetString(SaveKey, sb.ToString());
            PlayerPrefs.Save();
        }

        public static bool Load()
        {
            if (!HasSave) return false;
            var o = Json.Parse(PlayerPrefs.GetString(SaveKey));
            if (J.O(o) == null) return false;
            S = new State
            {
                env = J.S(o, "env", "home"), day = J.I(o, "day", 1), min = J.I(o, "min", 540), money = J.I(o, "money"), dishes = J.I(o, "dishes"),
                uidc = J.I(o, "uidc", 1), waste = J.I(o, "waste"), restOwned = J.B(o, "restOwned"), rep = J.D(o, "rep", 2.5)
            };
            foreach (var x in J.L(J.G(o, "inv")))
                S.inv.Add(new Lot { uid = J.I(x, "uid"), id = J.S(x, "id"), amt = J.D(x, "amt"), q = J.I(x, "q", 2), fresh = J.D(x, "fresh", 100), loc = J.S(x, "loc", "fridge"), day = J.I(x, "day", 1), frozen = J.B(x, "frozen") });
            foreach (var x in J.L(J.G(o, "seen"))) S.seen.Add(J.Str(x));
            if (J.G(o, "tools") != null) foreach (var x in J.L(J.G(o, "tools"))) S.tools.Add(J.Str(x));
            else foreach (var t in Db.EnvOf(S.env).tools) S.tools.Add(t);
            if (S.inv.Count == 0 && !J.O(o).ContainsKey("inv")) { var e = Db.EnvOf(S.env); foreach (var (id, amt) in e.pantry) if (Db.I(id) != null) S.InvAdd(id, amt, 2, 100); }   // 0.1.0 のセーブには在庫がない
            return true;
        }

        public static string Yen(int v) => "¥" + v.ToString("N0", CultureInfo.InvariantCulture);
        public static string Yen(double v) => Yen((int)Math.Round(v));
    }
}
