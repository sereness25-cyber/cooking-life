// 効果音（ブラウザ版 ui.js の audioInit・sfx・audioTick と同じ作り方の音を、その場で合成する）
using System;
using System.Collections.Generic;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        public bool muted;
        AudioSource sfxSrc, sizSrc; float sizVol;
        readonly Dictionary<string, AudioClip[]> clips = new Dictionary<string, AudioClip[]>();
        const int SR = 44100; static readonly System.Random srnd = new System.Random(7);
        static float Rf() => (float)srnd.NextDouble();

        void SfxInit()
        {
            muted = PlayerPrefs.GetInt("cookinglife.muted", 0) == 1;
            if (FindObjectOfType<AudioListener>() == null) gameObject.AddComponent<AudioListener>();
            sfxSrc = gameObject.AddComponent<AudioSource>(); sfxSrc.playOnAwake = false;
            var noise = new float[SR * 2]; for (int i = 0; i < noise.Length; i++) noise[i] = (Rf() * 2 - 1) * (Rf() < .02f ? 1 : .35f);
            // 鳴らす音（ばらつきのため数種類ずつ）
            clips["chop"] = Variants(4, k => Burst(noise, Biquad.Band(1800), .5f, .07f, .08f));
            clips["crack"] = Variants(3, k => Burst(noise, Biquad.Band(3000), .6f, .05f, .06f));
            clips["pour"] = Variants(3, k => Burst(noise, Biquad.Low(900), .12f, .25f, .26f));
            clips["pop"] = Variants(5, k => Tone(300 + Rf() * 300, 120, .05f, .06f, .07f, .08f));
            clips["ding"] = new[] { Tone(1320, 1320, .15f, 0, .8f, .8f) };
            // ジュージュー（ずっと鳴らして音量だけ変える）
            var hp = Biquad.High(2200); var loop = new float[noise.Length]; for (int i = 0; i < loop.Length; i++) loop[i] = hp.Run(noise[i]);
            var lc = AudioClip.Create("sizzle", loop.Length, 1, SR, false); lc.SetData(loop, 0);
            sizSrc = gameObject.AddComponent<AudioSource>(); sizSrc.clip = lc; sizSrc.loop = true; sizSrc.volume = 0; sizSrc.Play();
            Snd.Play = Sfx;
        }
        static AudioClip[] Variants(int n, Func<int, AudioClip> f) { var a = new AudioClip[n]; for (int i = 0; i < n; i++) a[i] = f(i); return a; }
        /// <summary>雑音をフィルターに通し、指定の音量から 1/500 まで指数で小さくする（setValueAtTime → exponentialRampToValueAtTime）</summary>
        static AudioClip Burst(float[] noise, Biquad f, float g0, float decay, float len)
        {
            int n = (int)(SR * len), off = (int)(Rf() * (noise.Length - n)); var d = new float[n];
            for (int i = 0; i < n; i++) { float t = i / (float)SR; float g = t < decay ? g0 * Mathf.Pow(.001f / g0, t / decay) : 0; d[i] = f.Run(noise[off + i]) * g; }
            var c = AudioClip.Create("sfx", n, 1, SR, false); c.SetData(d, 0); return c;
        }
        /// <summary>サイン波（周波数を f0 から f1 へ fTime 秒で指数的に変える）</summary>
        static AudioClip Tone(float f0, float f1, float g0, float fTime, float decay, float len)
        {
            int n = (int)(SR * len); var d = new float[n]; double ph = 0;
            for (int i = 0; i < n; i++)
            {
                float t = i / (float)SR; float fr = fTime > 0 ? (t < fTime ? f0 * Mathf.Pow(f1 / f0, t / fTime) : f1) : f0;
                ph += 2 * Math.PI * fr / SR; float g = t < decay ? g0 * Mathf.Pow(.001f / g0, t / decay) : 0; d[i] = (float)Math.Sin(ph) * g;
            }
            var c = AudioClip.Create("sfx", n, 1, SR, false); c.SetData(d, 0); return c;
        }
        public void Sfx(string type)
        {
            if (muted || sfxSrc == null || !clips.TryGetValue(type, out var a)) return;
            sfxSrc.PlayOneShot(a[srnd.Next(a.Length)]);
        }
        /// <summary>毎フレーム：フライパン・揚げ鍋のジュージューと、お湯のポコポコ（ブラウザ版 audioTick）</summary>
        void SfxTick()
        {
            if (sizSrc == null) return; var S = State.S; float siz = 0;
            if (S != null && screen == "kitchen" && !cookPaused)
            {
                var P = S.pan; double oil = P.Oil;
                foreach (var p in P.pieces) if (P.T > 110 && p.moist > .3) siz += (float)(p.w / 150 * Math.Max(0, Math.Min(1, (P.T - 110) / 100)) * (oil > 1 ? 1.4 : .8));
                var Q = S.pot;
                if (Q.boilMode == "oil") foreach (var p in Q.pieces) if (Q.T > 120 && p.moist > .3) siz += (float)(p.w / 120);
                if (Q.boilMode == "water" && Q.T > 97 && Rf() < .25f * Q.heat / 10f) Sfx("pop");
            }
            float target = muted ? 0 : Mathf.Clamp01(siz) * (station == "pan" || station == "pot" ? .22f : .08f);
            sizVol += (target - sizVol) * (1 - Mathf.Exp(-Time.deltaTime / .15f)); sizSrc.volume = sizVol;
        }
        public void SetMuted(bool m) { muted = m; PlayerPrefs.SetInt("cookinglife.muted", m ? 1 : 0); PlayerPrefs.Save(); }

        /// <summary>2次のフィルター（Web Audio の BiquadFilterNode と同じ式、Q は既定の 1）</summary>
        class Biquad
        {
            double b0, b1, b2, a1, a2, x1, x2, y1, y2;
            static Biquad Make(string type, double f, double q = 1)
            {
                double w = 2 * Math.PI * f / SR, cs = Math.Cos(w), al = Math.Sin(w) / (2 * q), a0; var o = new Biquad();
                if (type == "band") { o.b0 = al; o.b1 = 0; o.b2 = -al; }
                else if (type == "low") { o.b0 = (1 - cs) / 2; o.b1 = 1 - cs; o.b2 = (1 - cs) / 2; }
                else { o.b0 = (1 + cs) / 2; o.b1 = -(1 + cs); o.b2 = (1 + cs) / 2; }
                a0 = 1 + al; o.a1 = -2 * cs / a0; o.a2 = (1 - al) / a0; o.b0 /= a0; o.b1 /= a0; o.b2 /= a0; return o;
            }
            public static Biquad Band(double f) => Make("band", f); public static Biquad Low(double f) => Make("low", f, Math.Sqrt(.5)); public static Biquad High(double f) => Make("high", f, Math.Sqrt(.5));
            public float Run(float x) { double y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return (float)y; }
        }
    }
}
