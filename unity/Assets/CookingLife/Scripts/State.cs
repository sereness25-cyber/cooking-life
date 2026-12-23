// ゲームの状態とセーブ（PlayerPrefs に JSON で保存）。ブラウザ版の S にあたる。まだ一部だけ
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using UnityEngine;

namespace CookingLife
{
    public class Env
    {
        public string id, name, tag, desc; public int money; public bool rest;
        public Env(string id, string name, string tag, string desc, int money, bool rest = false) { this.id = id; this.name = name; this.tag = tag; this.desc = desc; this.money = money; this.rest = rest; }
        // ブラウザ版の ENVS と同じ
        public static readonly Env[] All =
        {
            new Env("home", "自宅キッチン", "A", "基本の器具で、気ままに料理研究。維持費なし。", 30000),
            new Env("rest", "小さなレストラン", "B", "客席4席・コンロ1台。最初から営業できる。維持費 ¥2,500/日。", 20000, true),
            new Env("rental", "レンタルキッチン", "C", "高価な設備を借りて研究。使った日だけ ¥1,500。", 42000),
            new Env("lab", "料理研究室", "D", "高性能器具と味覚分析機。研究向け。維持費 ¥1,000/日。", 15000),
        };
        public static Env Of(string id) { foreach (var e in All) if (e.id == id) return e; return All[0]; }
    }

    public class State
    {
        public const string SaveKey = "cookinglife.unity.save.v1";
        public static State S;

        public string env = "home";
        public int day = 1, min = 540, money;
        public bool restOwned;
        public double rep = 2.5;

        public static readonly string[] Week = { "月", "火", "水", "木", "金", "土", "日" };
        public static readonly string[] Seasons = { "春", "夏", "秋", "冬" };
        static readonly string[] Weathers = { "晴れ", "晴れ", "くもり", "雨", "晴れ", "くもり" };
        public string WeekDay => Week[(day - 1) % 7];
        public string Season => Seasons[((day - 1) / 30) % 4];
        public string Weather => Weathers[HashStr("w" + day) % 6u];
        public string Clock => $"{(min / 60) % 24:00}:{min % 60:00}";

        /// <summary>ブラウザ版の hashStr と同じ（天気などが同じになる）</summary>
        public static uint HashStr(string s)
        {
            uint h = 2166136261;
            foreach (char c in s) { h ^= c; h *= 16777619; }
            return h;
        }

        public static bool HasSave => PlayerPrefs.HasKey(SaveKey) && PlayerPrefs.GetString(SaveKey, "") != "";

        public static void New(string envId)
        {
            var e = Env.Of(envId);
            S = new State { env = e.id, money = e.money, restOwned = e.rest };
            Save();
        }

        public static void Save()
        {
            if (S == null) return;
            var sb = new StringBuilder("{");
            sb.Append($"\"env\":\"{S.env}\",\"day\":{S.day},\"min\":{S.min},\"money\":{S.money},\"restOwned\":{(S.restOwned ? "true" : "false")},\"rep\":{S.rep.ToString(CultureInfo.InvariantCulture)}");
            sb.Append("}");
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
                env = J.S(o, "env", "home"), day = J.I(o, "day", 1), min = J.I(o, "min", 540), money = J.I(o, "money"),
                restOwned = J.B(o, "restOwned"), rep = J.D(o, "rep", 2.5)
            };
            return true;
        }

        public static string Yen(int v) => "¥" + v.ToString("N0", CultureInfo.InvariantCulture);
    }
}
