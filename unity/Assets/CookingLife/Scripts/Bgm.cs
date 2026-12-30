// BGM（音楽ファイルは使わず、曲のデータからその場で音を作る。ブラウザ版 bgm.js と同じ曲データ・同じ作り方）
using System;
using System.Collections.Generic;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        class BgmSong { public int bpm, key; public bool minor; public string lead, acc; public int drum; public float vol; public string[] chords; public string mel; }
        static readonly Dictionary<string, BgmSong> BgmSongs = new Dictionary<string, BgmSong>
        {
            ["title"] = new BgmSong { bpm = 84, key = 0, lead = "piano", acc = "pad", drum = 0, vol = 1, chords = new[] { "1", "5", "6", "4", "1", "5", "4", "5" },
                mel = "3-5-8---" + "7-6-5---" + "6-5-3-5-" + "6-------" + "3-5-8-9-" + "x-9-8-7-" + "8-6-4-6-" + "5---...." },
            ["home"] = new BgmSong { bpm = 100, key = 5, lead = "marimba", acc = "arp", drum = 1, vol = 1, chords = new[] { "1", "6", "4", "5", "1", "6", "2", "5" },
                mel = "1.3.5.3." + "6.5.3-.." + "4.6.8.6." + "5---...." + "3.5.8.5." + "6.8.6.5." + "4.3.2.4." + "2---c---" },
            ["kitchen"] = new BgmSong { bpm = 118, key = 2, lead = "pluck", acc = "stab", drum = 2, vol = .9f, chords = new[] { "1", "4", "5", "4", "1", "4", "2", "5" },
                mel = "1.3.5.35" + "6.4.1.46" + "5.7.9.75" + "6---4..." + "8.5.3.58" + "9.8.6.4." + "2.4.6.42" + "5-7-5-.." },
            ["rest"] = new BgmSong { bpm = 92, key = 0, lead = "epiano", acc = "pad7", drum = 1, vol = 1, chords = new[] { "1", "6", "2", "5", "1", "6", "2", "5" },
                mel = "7-5-3---" + "1-3-5-.." + "4-6-8-6-" + "7---5..." + "3-5-7-9-" + "8-6-5-3-" + "2-4-6-4-" + "5---...." },
            ["shop"] = new BgmSong { bpm = 108, key = 7, lead = "marimba", acc = "stab", drum = 1, vol = 1, chords = new[] { "1", "5", "6", "4", "1", "5", "6", "4" },
                mel = "5.5.6.5." + "9.9.8.7." + "8.6.3.6." + "4-6-8-.." + "5.5.6.5." + "7.9.x.9." + "8.6.5.3." + "4---...." },
            ["outdoor"] = new BgmSong { bpm = 84, key = 7, lead = "flute", acc = "arp", drum = 0, vol = 1, chords = new[] { "1", "4", "1", "5", "6", "4", "1", "5" },
                mel = "5---3---" + "4---6---" + "5---8---" + "7---5---" + "6---8---" + "6-5-4---" + "3---5---" + "2-------" },
            ["contest"] = new BgmSong { bpm = 126, key = 9, minor = true, lead = "pluck", acc = "stab", drum = 2, vol = .9f, chords = new[] { "1", "6", "7", "1", "4", "6", "7", "5M" },
                mel = "1.1.3.5." + "6.5.3.1." + "7.7.9.7." + "5---...." + "4.4.6.8." + "6.5.4.3." + "2.4.7.4." + "5-2-5-.." },
        };
        static string BgmSongFor(string sc)
        {
            if (C1.On) return "contest";
            switch (sc)
            {
                case "title": return "title";
                case "kitchen": return "kitchen";
                case "rest": case "cafe": return "rest";
                case "shop": case "market": case "butcher": return "shop";
                case "farm": case "fish": case "forage": case "ranch": case "aqua": return "outdoor";
                case "contest": return "contest";
                default: return "home";
            }
        }

        const int BSR = 22050;
        static int BR(double v) => (int)Math.Round(v, MidpointRounding.AwayFromZero);   // JS の Math.round と同じ
        static readonly int[] BMaj = { 0, 2, 4, 5, 7, 9, 11 }, BMin = { 0, 2, 3, 5, 7, 8, 10 };
        static int BDeg(int[] sc, int d) { int o = (int)Math.Floor(d / 7.0), i = ((d % 7) + 7) % 7; return sc[i] + 12 * o; }
        static int? BMel(char ch)
        {
            switch (ch) { case 'a': return -3; case 'b': return -2; case 'c': return -1; case '8': return 7; case '9': return 8; case 'x': return 9; case 'y': return 10; }
            if (ch >= '1' && ch <= '7') return ch - '1'; return null;
        }
        static int[] BChord(int[] sc, string c)
        {
            int d = c[0] - '1';
            if (c.Contains("M")) { int r = BDeg(sc, d); return new[] { r, r + 4, r + 7, r + 10 }; }
            return new[] { BDeg(sc, d), BDeg(sc, d + 2), BDeg(sc, d + 4), BDeg(sc, d + 6) };
        }
        /// <summary>曲を1回分の音にする（はみ出した音は頭につなげて、切れ目なくくり返せるようにする）</summary>
        static float[] BgmRender(string song)
        {
            var B = BgmSongs[song]; var sc = B.minor ? BMin : BMaj;
            double e8 = 60.0 / B.bpm / 2; int bars = B.chords.Length, len = BR(bars * 8 * e8 * BSR);
            var o = new float[len]; long seed = 12345;
            Func<double> rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647.0; };
            Func<int, double> hz = semi => 440 * Math.Pow(2, (semi - 9) / 12.0);
            void Note(double t0, double dur, int semi, string kind, double amp)
            {
                double f = hz(semi + B.key); int s0 = BR(t0 * BSR);
                double rel = kind == "pad" || kind == "flute" ? .35 : .12; int n = BR((dur + rel) * BSR); double ph = 0;
                for (int i = 0; i < n; i++)
                {
                    double t = i / (double)BSR, env, v; double tail = t > dur ? Math.Max(0, 1 - (t - dur) / rel) : 1;
                    if (kind == "pad") env = Math.Min(1, t / .25) * tail;
                    else if (kind == "flute") env = Math.Min(1, t / .06) * tail;
                    else { double dk = kind == "bass" ? 2.2 : kind == "marimba" ? 7 : kind == "pluck" ? 5 : 3; env = Math.Min(1, t / .005) * Math.Exp(-t * dk) * tail; }
                    double vib = kind == "flute" ? 1 + .004 * Math.Sin(2 * Math.PI * 5 * t) : 1;
                    ph += 2 * Math.PI * f * vib / BSR;
                    switch (kind)
                    {
                        case "piano": v = Math.Sin(ph) + .35 * Math.Sin(2 * ph) * Math.Exp(-t * 4) + .12 * Math.Sin(3 * ph) * Math.Exp(-t * 6); break;
                        case "epiano": v = Math.Sin(ph + .6 * Math.Sin(ph) * Math.Exp(-t * 3)); break;
                        case "marimba": v = Math.Sin(ph) + .25 * Math.Sin(4 * ph) * Math.Exp(-t * 30); break;
                        case "pluck": v = Math.Sin(ph) + .3 * Math.Sin(2 * ph) + .15 * Math.Sin(3 * ph) * Math.Exp(-t * 8); break;
                        case "bass": v = Math.Sin(ph) + .2 * Math.Sin(2 * ph); break;
                        case "flute": v = Math.Sin(ph) + .08 * Math.Sin(2 * ph); break;
                        default: v = Math.Sin(ph) * .7 + .3 * Math.Sin(ph * 1.003); break;
                    }
                    o[(s0 + i) % len] += (float)(v * env * amp);
                }
            }
            void Hit(double t0, bool kick)
            {
                int s0 = BR(t0 * BSR), n = BR((kick ? .18 : .05) * BSR); double ph = 0;
                for (int i = 0; i < n; i++)
                {
                    double t = i / (double)BSR, v;
                    if (kick) { ph += 2 * Math.PI * (50 + 90 * Math.Exp(-t * 30)) / BSR; v = Math.Sin(ph) * Math.Exp(-t * 18) * .5; }
                    else v = (rnd() * 2 - 1) * Math.Exp(-t * 70) * .12;
                    o[(s0 + i) % len] += (float)v;
                }
            }
            for (int b = 0; b < bars; b++)
            {
                var ch = BChord(sc, B.chords[b]); double tb = b * 8 * e8;
                Note(tb, e8 * 3.6, ch[0] - 24, "bass", .5); Note(tb + 4 * e8, e8 * 3.6, ch[0] - 24 + (b % 2 == 1 ? 7 : 0), "bass", .42);
                if (B.acc == "pad" || B.acc == "pad7") { int nt = B.acc == "pad7" ? 4 : 3; for (int k = 0; k < nt; k++) Note(tb, e8 * 7.6, ch[k] - 12, B.acc == "pad7" ? "epiano" : "pad", B.acc == "pad7" ? .14 : .13); }
                else if (B.acc == "arp") { int[] seq = { 0, 1, 2, 1, 0, 1, 2, 1 }; for (int i = 0; i < 8; i++) Note(tb + i * e8, e8 * .9, ch[seq[i]] - 12 + (i == 2 || i == 6 ? 12 : 0), "pluck", .12); }
                else if (B.acc == "stab") for (int i = 1; i < 8; i += 2) for (int k = 0; k < 3; k++) Note(tb + i * e8, e8 * .5, ch[k] - 12, "pluck", .08);
                if (B.drum > 0) for (int i = 0; i < 8; i++) { if (i % 4 == 0) Hit(tb + i * e8, true); if (B.drum == 2 || i % 2 == 1) Hit(tb + i * e8, false); }
            }
            var M = B.mel;
            for (int i = 0; i < M.Length; i++)
            {
                var nn = BMel(M[i]); if (nn == null) continue;
                int k = 1; while (i + k < M.Length && M[i + k] == '-') k++;
                Note(i * e8, k * e8 * .92, BDeg(sc, nn.Value), B.lead, B.lead == "flute" ? .26 : .3);
            }
            float pk = 0; foreach (var v in o) pk = Math.Max(pk, Math.Abs(v));
            float g = .9f / (pk > 0 ? pk : 1) * B.vol; for (int i = 0; i < len; i++) o[i] *= g;
            return o;
        }

        // ---- 流す（2つの AudioSource で、ふわっと入れかえる） ----
        public bool bgmOff;
        AudioSource bgmA, bgmB; string bgmCur; float bgmVolA, bgmVolB; const float BgmVol = .32f;
        readonly Dictionary<string, AudioClip> bgmClips = new Dictionary<string, AudioClip>();
        public void SetBgmOff(bool m) { bgmOff = m; PlayerPrefs.SetInt("cookinglife.bgm", m ? 0 : 1); PlayerPrefs.Save(); }
        void BgmTick()
        {
            if (bgmA == null)
            {
                bgmOff = PlayerPrefs.GetInt("cookinglife.bgm", 1) == 0;
                bgmA = gameObject.AddComponent<AudioSource>(); bgmB = gameObject.AddComponent<AudioSource>();
                foreach (var s in new[] { bgmA, bgmB }) { s.loop = true; s.playOnAwake = false; s.volume = 0; }
            }
            string want = muted || bgmOff ? null : BgmSongFor(screen);
            if (want != bgmCur)
            {
                bgmCur = want;
                // 今の曲を B に移して小さくしていき、新しい曲を A で大きくしていく
                var t = bgmA; bgmA = bgmB; bgmB = t; var tv = bgmVolA; bgmVolA = bgmVolB; bgmVolB = tv;
                if (want != null)
                {
                    if (!bgmClips.TryGetValue(want, out var c)) { var d = BgmRender(want); c = AudioClip.Create("bgm_" + want, d.Length, 1, BSR, false); c.SetData(d, 0); bgmClips[want] = c; }
                    bgmA.clip = c; bgmA.Play(); bgmVolA = 0;
                }
                else bgmA.Stop();
            }
            float dt = Time.unscaledDeltaTime;
            if (bgmCur != null) bgmVolA = Mathf.MoveTowards(bgmVolA, BgmVol, dt / 1.2f * BgmVol);
            bgmVolB = Mathf.MoveTowards(bgmVolB, 0, dt / .8f * BgmVol);
            bgmA.volume = bgmVolA; bgmB.volume = bgmVolB; if (bgmVolB <= 0 && bgmB.isPlaying) bgmB.Stop();
        }
    }
}
