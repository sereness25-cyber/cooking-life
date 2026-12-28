// 今日の依頼（ブラウザ版 quest.js）。ゲームの1日ごとに3つ。達成でお金、3つ全部でおまけ。数値は仮
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public class QuestItem { public string id; public int prog; public bool got; }
    public class QuestState { public int day; public List<QuestItem> list = new List<QuestItem>(); public bool bonus; }

    public static class Quest
    {
        /// <summary>料理の腕4つの平均レベル（quest.js skillAvgLv と同じ）</summary>
        public static double SkillAvgLv(State S) => new[] { "knife", "heat", "taste", "plate" }.Sum(k => Db.Lvl(S.Skill(k))) / 4.0;
        public const int Bonus = 5000;
        public class Def { public string id, t, ev; public int n, r; public Func<State, bool> c; }
        public static readonly Def[] All =
        {
            new Def { id = "dish2", t = "料理を2品作る", ev = "dish", n = 2, r = 2000, c = S => true },
            new Def { id = "dish70", t = "70点以上の料理を作る", ev = "dish70", n = 1, r = 4000, c = S => SkillAvgLv(S) >= 6 },
            new Def { id = "dish85", t = "85点以上の料理を作る", ev = "dish85", n = 1, r = 8000, c = S => S.dishes >= 5 && SkillAvgLv(S) >= 9 },
            new Def { id = "buy3", t = "食材ショップで3品買う", ev = "buy", n = 3, r = 2000, c = S => true },
            new Def { id = "serve5", t = "レストランで5人に料理を出す", ev = "serve", n = 5, r = 5000, c = S => S.restOwned },
            new Def { id = "fish1", t = "釣り場で魚を1匹釣る", ev = "spec:fishing", n = 1, r = 3000, c = S => true },
            new Def { id = "farm1", t = "農場で収穫する", ev = "spec:farm", n = 1, r = 3000, c = S => S.farm != null && S.farm.plots.Any(p => p != null && p.crop != null) },
            new Def { id = "butch1", t = "肉や魚を解体する・ひき肉にする", ev = "spec:kaitai", n = 1, r = 4000, c = S => S.dishes >= 3 },
            new Def { id = "mkt1", t = "市場に出品する", ev = "list", n = 1, r = 3000, c = S => S.mkt != null && S.mkt.contracts.Count > 0 },
            // スイーツ（sweets2.js）
            new Def { id = "sweet1", t = "スイーツを1品作る", ev = "sweet", n = 1, r = 3000, c = S => S.dishes >= 2 },
            new Def { id = "mk_daifuku", t = "いちご大福を作る", ev = "dish:ichigodaifuku", n = 1, r = 5000, c = S => S.dishes >= 3 },
            new Def { id = "mk_dorayaki", t = "どら焼きを作る", ev = "dish:dorayaki", n = 1, r = 5000, c = S => S.dishes >= 3 },
            new Def { id = "mk_shortcake", t = "ショートケーキを作る", ev = "dish:shortcake", n = 1, r = 6000, c = S => S.dishes >= 5 },
            new Def { id = "case2", t = "ショーケースのスイーツを2個売る", ev = "casesell", n = 2, r = 4000, c = S => S.restOwned },
        };
        /// <summary>達成したときに知らせる（画面側が Toast をつなぐ）</summary>
        public static Action<string> Notify;
        public static Def DefOf(string id) => All.First(d => d.id == id);
        static uint Mix(uint h) { unchecked { h = (h ^ (h >> 16)) * 0x45d9f3bu; h = (h ^ (h >> 16)) * 0x45d9f3bu; return h ^ (h >> 16); } }
        /// <summary>その日の依頼を3つ選ぶ（日と依頼の名前から決まる。ブラウザ版と同じ）</summary>
        public static List<string> Pick(State S, int day) =>
            All.Where(d => d.c(S)).Select(d => (h: Mix(State.HashStr(d.id + ":" + day)), d.id)).OrderBy(x => x.h).Take(3).Select(x => x.id).ToList();
        public static QuestState Get(State S)
        {
            if (S.quest == null || S.quest.day != S.day) S.quest = new QuestState { day = S.day, list = Pick(S, S.day).Select(id => new QuestItem { id = id }).ToList() };
            return S.quest;
        }
        public static int Prog(State S, QuestItem it)
        {
            var d = DefOf(it.id);
            if (d.ev == "list") return Math.Min(d.n, S.mkt == null ? 0 : S.mkt.list.Count(x => x.day == S.day && !x.comp));
            return Math.Min(d.n, it.prog);
        }
        public static void Ev(State S, string ev, int k = 1)
        {
            if (S == null) return; var Q = Get(S); int done = 0;
            foreach (var it in Q.list)
            {
                var d = DefOf(it.id); if (d.ev != ev || it.got) continue;
                int before = Prog(S, it); it.prog += k; if (before < d.n && Prog(S, it) >= d.n) done++;
            }
            if (done > 0) Notify?.Invoke("依頼を達成！ ホームの「今日の依頼」で受け取ろう");
        }
        /// <summary>ごほうびを受け取る。受け取れないときは null</summary>
        public static string Claim(State S, int i)
        {
            var Q = Get(S); if (i < 0 || i >= Q.list.Count) return null; var it = Q.list[i]; var d = DefOf(it.id);
            if (it.got || Prog(S, it) < d.n) return null;
            it.got = true; S.money += d.r; var msg = $"依頼「{d.t}」のごほうび {State.Yen(d.r)}";
            if (!Q.bonus && Q.list.All(x => x.got)) { Q.bonus = true; Ach.Get(S).qfull++; S.money += Bonus; msg += $"。3つ全部達成のおまけ {State.Yen(Bonus)}！"; }
            return msg;
        }
    }
}
