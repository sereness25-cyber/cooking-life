// 寿司台の画面（ブラウザ版のキッチンの「寿司台」と同じ遊び方）
//  ボウルで ご飯＋酢 → 「移す」の「寿司台」 → 「シャリを取る」 → 「握る」で押し続けて握り、軽くタップで形を整える
//  → シャリ玉とネタを選んで「ネタをのせる」。海苔＋シャリ（＋具）を選んで「巻きすで巻く」→ 上へ3回なぞる →「切り分ける」
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        Rect suR, suMat; float ss = 1; Vector2 suC;

        List<Piece> SushiSelected() => State.S.sushi.pieces.Where(p => sel.Contains(p.id)).ToList();
        Vector2 SuPx(double x, double y) => new Vector2(suC.x + (float)x * ss, suC.y + (float)y * ss);
        Vector2 SuMM(Vector2 px) => new Vector2((px.x - suC.x) / ss, (px.y - suC.y) / ss);
        void SuNote(string m) { if (SushiCook.LastNote != null) { m = (m != null ? m + "　" : "") + SushiCook.LastNote; SushiCook.LastNote = null; } if (m != null) Toast(m); }

        void SushiGUI(float x, float y, float w)
        {
            var S = State.S; var X = S.sushi;
            sel.RemoveWhere(id => !X.pieces.Any(p => p.id == id));
            var ssel = SushiSelected();
            float b3 = (w - 12) / 3;
            if (Tab(new Rect(x, y, b3, 38), "動かす", X.mode == "move", 15)) X.mode = "move";
            if (Tab(new Rect(x + b3 + 6, y, b3, 38), "握る", X.mode == "press", 15)) X.mode = "press";
            if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 38), "シャリを取る", 14, true)) ShariSheet();
            y += 42;
            string help = X.mode == "press" ? "シャリ玉を押し続けて握る・軽くタップで形を整える・巻物は上になぞる" : "シャリ・ネタ・海苔を選んで操作（なぞって動かす）";
            var b = ssel.FirstOrDefault(p => p.sushi != null && (p.sushi.stage == "ball" || p.sushi.stage == "nigiri" || p.sushi.stage == "rolling"));
            if (b != null && b.sushi.stage != "rolling") { double d = b.sushi.dens; help = $"握り {(S.SpecLv("nigiri") >= 2 ? $"{Math.Round(d * 100)}（適正48〜76）" : d < .3 ? "ゆるい" : d < .8 ? "いい感じ" : "かたい")}・形 {Math.Min(5, b.sushi.taps)}/5"; }
            if (b != null && b.sushi.stage == "rolling") help = $"巻き {Math.Round(b.sushi.roll * 100)}%" + (S.SpecLv("maki") >= 2 ? $"・締め {Math.Round(b.sushi.tight * 100)}（適正45〜80）" : "") + "　上になぞって巻く";
            Ui.Text(new Rect(x, y, w, 20), help, 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
            y += 22;
            float areaH = Ui.H * .32f;
            suR = new Rect(0, y, Ui.W, areaH);
            ss = Mathf.Min((Ui.W - 10) / 456f, (areaH - 10) / 296f);
            suC = new Vector2(Ui.W / 2f, y + areaH / 2);
            SushiDraw();
            SushiInput();
            y = suR.yMax + 4;
            // 選んだもの
            float selH = 92; var sr = new Rect(x, y, w, selH);
            if (ssel.Count == 0) Ui.Box(sr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            if (ssel.Count == 0) Ui.Text(sr, X.pieces.Count == 0 ? "ボウルでご飯と酢を合わせてシャリを作り、ネタや海苔と一緒に「移す」の「寿司台」で置きます" : "シャリ・ネタ・海苔をタップして選びます", 13, Ui.Muted, TextAnchor.MiddleCenter);
            else { kmAt = sr; SushiSelPanel(suR, ssel); }   // 選んだ食材の「移す・する」は寿司台のすぐ下に出す
            y += ssel.Count == 0 ? selH + 6 : kmUsedH + 6;
            // 寿司の操作（ブラウザ版 sushiActions）
            var balls = ssel.Where(p => p.sushi != null && p.sushi.stage == "ball").ToList(); var others = ssel.Where(p => p.sushi == null).ToList();
            var acts = new List<(string, Action, bool)>();
            if (balls.Count == 1 && others.Count >= 1) acts.Add(("ネタをのせる", () => SuNote(SushiCook.MakeSushi("nigiri", ssel)), true));
            if (balls.Count == 1 && others.Any(p => p.ing == "nori")) { acts.Add(("軍艦にする", () => SuNote(SushiCook.MakeSushi("gunkan", ssel)), false)); acts.Add(("手巻きにする", () => SuNote(SushiCook.MakeSushi("temaki", ssel)), false)); }
            if (balls.Count == 1 && others.Any(p => p.ing == "aburaage")) acts.Add(("いなりにする", () => SuNote(SushiCook.MakeSushi("inari", ssel)), false));
            if (ssel.Any(p => p.ing == "nori") && ssel.Any(p => SushiCook.ShariOK(p) && p.sushi == null))
                acts.Add(("巻きすで巻く", () => { var r = SushiCook.StartRoll(ssel); if (r != null) { sel.Clear(); sel.Add(r.id); Toast("巻きすの上に並べた。上になぞって巻こう（3回）"); } }, true));
            if (ssel.Any(p => SushiCook.ShariOK(p) && p.sushi == null) && ssel.Any(p => !SushiCook.ShariOK(p) && p.sushi == null && p.ing != "nori"))
                acts.Add(("押し寿司にする", () => { var q = SushiCook.MakeOshi(ssel); if (q != null) { sel.Clear(); SuNote("型で押して押し寿司にした"); } }, false));
            var log = ssel.FirstOrDefault(p => p.sushi != null && p.sushi.stage == "log");
            if (log != null) acts.Add(("切り分ける", () => CutRollSheet(log), true));
            if (ssel.Any(p => p.sushi != null && p.sushi.tops.Count > 0)) acts.Add(("炙る", () => { SushiCook.Aburi(ssel); Toast("バーナーで炙った"); }, false));
            if (balls.Count > 0 && S.SpecLv("nigiri") >= 3) acts.Add(("自動で握る", () => { SushiCook.AutoNigiri(ssel); Toast("手際よく握った"); }, false));
            acts.Add((X.pieces.Count > 0 && sel.Count == X.pieces.Count ? "選択を解除" : "全選択", () => { if (sel.Count == X.pieces.Count) sel.Clear(); else foreach (var p in X.pieces) sel.Add(p.id); }, false));
            for (int i = 0; i < acts.Count; i++)
            {
                var (label, act, pri) = acts[i];
                var r = new Rect(x + (i % 3) * (b3 + 6), y + (i / 3) * 48, b3, 42);
                if (Ui.Button(r, label, FitFont(label, b3, 15), pri)) { act(); State.Save(); }
            }
        }

        void SushiSelPanel(Rect r, List<Piece> ss2)
        {
            var S = State.S; var p = ss2[0]; string info;
            if (ss2.Count == 1)
            {
                info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g";
                if (p.sushi != null && p.sushi.aburi > 0) info += "・炙り";
                if (p.sushi == null && SushiCook.ShariOK(p)) info += $"  シャリ {Math.Round(p.core)}℃" + (S.SpecLv("shari") >= 2 ? $"・酢 {p.comp["vinegar"] / p.w * 100:0.0}%" : "");
            }
            else info = $"<b>{ss2.Count}品を選択</b>  {Math.Round(ss2.Sum(q => q.w), 1)}g";
            void Out(Action<Piece> to) { foreach (var q in ss2) { S.sushi.pieces.Remove(q); q.rot = 0; to(q); } sel.Clear(); }
            var acts = new List<(string label, Action act)>
            {
                ("→皿", () => { Out(Cook.AddToPlate); GoPlate("皿へ移した"); }),
                ("→まな板", () => { Out(q => { q.x = (Kitchen.Rng.NextDouble() - .5) * 200; q.y = (Kitchen.Rng.NextDouble() - .5) * 120; S.board.Add(q); }); Toast("まな板へ移した"); }),
                ("→ボウル", () => { Out(Cook.AddToBowl); Toast("ボウルへ移した"); }),
                ("捨てる", () => Ask($"{(ss2.Count == 1 ? Kitchen.PieceName(p) : ss2.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss2) S.sushi.pieces.Remove(q); S.waste += ss2.Count; sel.Clear(); State.Save(); Toast($"{ss2.Count}品を捨てた"); })),
            };
            KmDraw(r, ss2.Count, info, KmL(acts));
        }

        // ---------- シャリを取る・切り分ける ----------
        float shariG = 18; int shariN = 1;
        void ShariSheet()
        {
            var X = State.S.sushi;
            var src = SushiSelected().FirstOrDefault(p => SushiCook.ShariOK(p) && p.sushi == null) ?? X.pieces.FirstOrDefault(p => SushiCook.ShariOK(p) && p.sushi == null);
            if (src == null) { Toast("寿司台にシャリ（酢飯）がありません。ボウルでご飯と酢を合わせて、寿司台へ移そう"); return; }
            shariG = Mathf.Min(18, Mathf.Floor((float)src.w)); shariN = 1;
            Sheet("シャリを取る", a =>
            {
                float x = a.x, w = a.width, y = 4;
                if (!X.pieces.Contains(src)) { CloseSheet(); return 0; }
                float mx = Mathf.Max(8, Mathf.Floor(Mathf.Min((float)src.w, 60)));
                Ui.Text(new Rect(x, y, w, 40), $"残り {Math.Round(src.w)}g。にぎりは15〜20g、軍艦は12〜15g、手巻きは30〜40gが目安。", 13, Ui.Muted); y += 44;
                shariG = Mathf.Round(GUI.HorizontalSlider(new Rect(x, y + 12, w - 90, 30), shariG, 8, mx));
                Ui.Text(new Rect(x + w - 84, y, 84, 40), $"{shariG}g", 22, Ui.Gold2, TextAnchor.MiddleRight); y += 48;
                Ui.Text(new Rect(x, y, 120, 44), "つくる数", 15, Ui.Ink, TextAnchor.MiddleLeft);
                if (Ui.Button(new Rect(x + 120, y, 50, 44), "−", 20)) shariN = Math.Max(1, shariN - 1);
                Ui.Text(new Rect(x + 174, y, 60, 44), $"{shariN}個", 18, Ui.Gold2, TextAnchor.MiddleCenter);
                if (Ui.Button(new Rect(x + 238, y, 50, 44), "＋", 20)) shariN = Math.Min(12, shariN + 1);
                y += 54;
                float bw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, bw, 48), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + bw + 8, y, bw, 48), "取る", 16, true))
                {
                    CloseSheet(); sel.Clear(); var made = SushiCook.TakeShari(src, shariG, shariN); foreach (var q in made) sel.Add(q.id);
                    State.Save(); SuNote(made.Count > 0 ? $"シャリ玉を{made.Count}個取った。「握る」で押して握ろう" : "シャリが足りません");
                }
                return y + 56;
            });
        }
        void CutRollSheet(Piece log)
        {
            Sheet($"{Kitchen.PieceName(log)}を切り分ける", a =>
            {
                float x = a.x, w = a.width, y = 4, bw = (w - 12) / 3;
                int[] ns = { 4, 6, 8 };
                for (int i = 0; i < 3; i++)
                    if (Ui.Button(new Rect(x + i * (bw + 6), y, bw, 50), $"{ns[i]}等分", 17, true)) { CloseSheet(); SushiCook.CutRoll(log, ns[i]); sel.Clear(); State.Save(); SuNote($"{ns[i]}等分に切った"); }
                y += 58;
                Ui.Text(new Rect(x, y, w, 24), $"包丁の切れ味 {Math.Round(State.S.sharp)}%（切れないと断面がつぶれる）", 13, Ui.Muted); y += 30;
                if (Ui.Button(new Rect(x, y, w, 46), "やめる", 15)) CloseSheet();
                return y + 54;
            });
        }

        // ---------- 描く ----------
        void SushiDraw()
        {
            var X = State.S.sushi;
            var wood = Img.Get("kitchen", "su_wood");
            if (wood != null) GUI.DrawTextureWithTexCoords(suR, wood, new Rect(0, 0, 1, suR.height / suR.width * wood.width / wood.height));
            else Ui.Fill(suR, Ui.Hex("#6b4a2c"));
            var bd = Img.Get("kitchen", "su_bd");
            if (bd != null) { float bh = Mathf.Min(Ui.W * bd.height / bd.width, suR.height * .28f); GUI.DrawTextureWithTexCoords(new Rect(suR.x, suR.y, suR.width, bh), bd, new Rect(0, 1 - bh / (Ui.W * bd.height / bd.width), 1, bh / (Ui.W * bd.height / bd.width))); }
            var mat = Img.Get("kitchen", "su_mat");
            suMat = new Rect(suC.x - 226 * ss, suC.y - 146 * ss, 452 * ss, 292 * ss);
            if (mat != null)
            {
                var c0 = GUI.color; GUI.color = new Color(0, 0, 0, .45f); GUI.DrawTexture(new Rect(suMat.x, suMat.y + 8 * ss, suMat.width, suMat.height), mat); GUI.color = c0;
                GUI.DrawTexture(suMat, mat);
            }
            else Ui.Fill(suMat, Ui.Hex("#c9a46a"));
            foreach (var p in X.pieces.OrderBy(q => q.y))
            {
                var pc = SuPx(p.x, p.y);
                DrawCooked(p, pc, ss);
                if (sel.Contains(p.id))
                {
                    float pw = (float)p.fw * ss + 10, ph = (float)p.fh * ss + 10; var rr = new Rect(pc.x - pw / 2, pc.y - ph / 2, pw, ph);
                    Ui.Fill(new Rect(rr.x, rr.y, rr.width, 2), Ui.Accent); Ui.Fill(new Rect(rr.x, rr.yMax - 2, rr.width, 2), Ui.Accent);
                    Ui.Fill(new Rect(rr.x, rr.y, 2, rr.height), Ui.Accent); Ui.Fill(new Rect(rr.xMax - 2, rr.y, 2, rr.height), Ui.Accent);
                }
            }
            // 押しているあいだ握る（ブラウザ版 pressTick）
            if (ptrOn && ptrKind == "press" && ptrHit != null && Event.current.type == EventType.Repaint) SushiCook.PressHold(ptrHit, Now - ptrT0, Mathf.Min(.1f, Time.unscaledDeltaTime));
        }

        static Color TopCol(string id) => Ui.Hex(Db.I(id)?.col ?? "#e0a080");
        /// <summary>寿司の形を描く（ブラウザ版 drawSushi を簡単にしたもの）</summary>
        /// <summary>握ったシャリ・にぎり・軍艦の絵（ブラウザ版 parts.js の sushiSprKey と同じ）</summary>
        static string SushiSprKey(Sushi s)
        {
            if (s.stage == "ball") return "ub_shari";
            var t = s.tops;
            if (s.stage == "gunkan" && t.Count >= 1) return t[0] == "tuna" || t[0] == "chutoro" ? "us_tuna_gunkan" : t[0] == "salmon" ? "us_salmon_gunkan" : null;
            if (s.stage != "nigiri" || t.Count != 1 || s.nori) return null;
            string f = t[0] == "i_dou" ? "squid" : t[0];
            if (s.aburi > .1) return f == "otoro" ? "us_otoro_aburi" : f == "salmon" ? "us_salmon_aburi" : f == "saba" ? "us_saba_aburi" : null;
            double th = s.topTh > 0 ? s.topTh : 7;
            var thin = new Dictionary<string, string> { { "tuna", "us_tuna_usu" }, { "otoro", "us_otoro_usu" }, { "squid", "us_squid_hoso" }, { "salmon", "us_salmon_sogi" }, { "saba", "us_saba_sogi" } };
            var thick = new Dictionary<string, string> { { "tuna", "us_tuna_atsu" }, { "otoro", "us_otoro_atsu" }, { "squid", "us_squid_tanzaku" }, { "salmon", "us_salmon_atsu" }, { "saba", "us_saba_atsu" } };
            if (th < 6 && thin.TryGetValue(f, out var a)) return a;
            if (th >= 11 && thick.TryGetValue(f, out var b)) return b;
            switch (t[0]) { case "otoro": return "ub_nigiri_otoro"; case "tuna": return "ub_nigiri_tuna"; case "squid": case "i_dou": return "ub_nigiri_squid"; case "salmon": return "ub_nigiri_salmon"; case "saba": return "ub_nigiri_saba"; }
            return null;
        }
        void DrawSushi(Piece p, Vector2 c, float scale)
        {
            var s = p.sushi; float w = Mathf.Max(4, (float)p.fw * scale), h = Mathf.Max(4, (float)p.fh * scale);
            // 握ったシャリ・にぎり寿司の絵（ブラウザ版 parts.js の sushiSprKey と同じ）
            string sk = SushiSprKey(s);
            var stex = sk != null ? Img.Spr(sk) : null;
            if (stex != null)
            {
                float kk = Mathf.Min(w / stex.width, h / stex.height) * 1.12f; float dw = stex.width * kk, dh = stex.height * kk;
                GUI.DrawTexture(new Rect(c.x - dw / 2, c.y - dh / 2, dw, dh), stex, ScaleMode.StretchToFill, true);
                return;
            }
            var rice = new Color(.98f, .976f, .957f); var noriC = Ui.Hex("#1d2a1a"); var spk = new Color(.86f, .84f, .78f, .7f);
            var R = new System.Random(p.seed);
            void Speck(float ww, float hh, int n, Color col, float r) { for (int i = 0; i < n; i++) { float a = (float)R.NextDouble() * 6.283f, rr = Mathf.Sqrt((float)R.NextDouble()) * .45f; Ellipse(c + new Vector2(Mathf.Cos(a) * rr * ww, Mathf.Sin(a) * rr * hh), r, r, col); } }
            void RiceBlob(float ww, float hh, double dens) { Ellipse(c, ww / 2, hh / 2, rice); Speck(ww, hh, Mathf.Min(40, (int)(ww * hh / 40)), spk, Mathf.Max(.8f, ww * .02f)); if (dens > .95) Ellipse(c, ww / 2, hh / 2, new Color(.78f, .76f, .7f, .35f)); }
            switch (s.stage)
            {
                case "ball": RiceBlob(w, h, s.dens); return;
                case "rolling":
                    {
                        Ui.Fill(new Rect(c.x - w * .55f, c.y - h * .6f, w * 1.1f, h * 1.2f), Ui.Hex("#c9b06a"));
                        for (int i = -6; i <= 6; i++) Ui.Fill(new Rect(c.x - w * .55f, c.y + i * h / 12, w * 1.1f, 1), new Color(.47f, .35f, .16f, .6f));
                        float r = (float)s.roll; var nr = new Rect(c.x - w / 2, c.y - h / 2 + h * r * .7f, w, h * (1 - r * .7f));
                        Ui.Fill(nr, noriC); Ui.Fill(new Rect(nr.x + 4, nr.y + 4, nr.width - 8, nr.height * .7f), new Color(rice.r, rice.g, rice.b, .95f));
                        for (int i = 0; i < s.tops.Count; i++) Ui.Fill(new Rect(c.x - w / 2 + 8, c.y - h * .05f + i * 5 + h * r * .3f, w - 16, 4), TopCol(s.tops[i]));
                        return;
                    }
                case "log":
                    Ui.Fill(new Rect(c.x - w / 2 + h * .4f, c.y - h / 2, w - h * .8f, h), Ui.Hex("#1a2416"));
                    Ellipse(new Vector2(c.x - w / 2 + h * .45f, c.y), h * .45f, h / 2, Ui.Hex("#1a2416")); Ellipse(new Vector2(c.x + w / 2 - h * .45f, c.y), h * .45f, h / 2, Ui.Hex("#1a2416"));
                    Ui.Fill(new Rect(c.x - w / 2 + h * .4f, c.y - h * .3f, w - h * .8f, h * .12f), new Color(.3f, .4f, .26f, .5f));
                    return;
                case "maki":
                    {
                        Ellipse(c, w / 2, h / 2, Ui.Hex("#1a2416")); Ellipse(c, w * .43f, h * .43f, rice); Speck(w * .8f, h * .8f, 14, spk, Mathf.Max(.6f, w * .02f));
                        int n = s.tops.Count;
                        for (int i = 0; i < n; i++) { float a = i / (float)Math.Max(1, n) * 6.283f, rr = n > 1 ? w * .13f : 0; Ellipse(c + new Vector2(Mathf.Cos(a) * rr, Mathf.Sin(a) * rr), w * (n > 2 ? .12f : .18f), h * (n > 2 ? .1f : .16f), TopCol(s.tops[i])); }
                        return;
                    }
                case "inari":
                    Ellipse(c, w / 2, h / 2, Ui.Hex("#c98a44")); Ellipse(c + new Vector2(-w * .1f, -h * .12f), w * .3f, h * .22f, new Color(1, .85f, .6f, .25f));
                    return;
                case "temaki":
                    Ellipse(c, w / 2, h * .42f, Ui.Hex("#1a2416")); Ellipse(c + new Vector2(w * .2f, 0), w * .2f, h * .36f, rice);
                    for (int i = 0; i < s.tops.Count; i++) Ellipse(c + new Vector2(w * .24f + (i % 2) * 4, -h * .18f + i * h * .14f), w * .11f, h * .12f, TopCol(s.tops[i]));
                    return;
                case "gunkan":
                    {
                        Ui.Fill(new Rect(c.x - w / 2, c.y - h / 2, w, h), noriC); Ellipse(c, w * .4f, h * .38f, rice);
                        string t = s.tops.Count > 0 ? s.tops[0] : null; var tc = t != null ? TopCol(t) : rice;
                        if (t == "ikura" || t == "tobiko") { for (int i = 0; i < 18; i++) { float a = (float)R.NextDouble() * 6.283f, rr = Mathf.Sqrt((float)R.NextDouble()) * w * .32f; Ellipse(c + new Vector2(Mathf.Cos(a) * rr, Mathf.Sin(a) * rr * .9f), Mathf.Max(1.2f, w * (t == "ikura" ? .08f : .04f)), Mathf.Max(1.2f, w * (t == "ikura" ? .08f : .04f)), tc); } }
                        else Ellipse(c, w * .39f, h * .36f, tc);
                        return;
                    }
            }
            // 握り・押し寿司
            RiceBlob(w * .92f, h * .9f, s.dens);
            var top = s.tops.Count > 0 ? TopCol(s.tops[0]) : rice;
            float ab = Mathf.Clamp01((float)s.aburi * .6f); top = Color.Lerp(top, new Color(.43f, .24f, .1f), ab);
            var tcn = c + new Vector2(0, -h * .06f);
            if (s.stage == "oshi") Ui.Fill(new Rect(tcn.x - w / 2, tcn.y - h * .41f, w, h * .82f), top); else Ellipse(tcn, w * .52f, h * .41f, top);
            var I = s.tops.Count > 0 ? Db.I(s.tops[0]) : null;
            if (I != null && (I.prof == "fish" || s.tops[0] == "wagyu"))
                for (int i = -3; i <= 3; i++) Ui.Fill(new Rect(tcn.x + i * w * .1f - w * .02f, tcn.y - h * .3f, Mathf.Max(.7f, w * .02f), h * .6f), new Color(1, .96f, .94f, s.tops[0] == "otoro" ? .45f : .22f));
            if (s.tops.Count > 0 && s.tops[0] == "egg") Ui.Fill(new Rect(tcn.x - w * .1f, tcn.y - h * .45f, w * .2f, h * .9f), noriC);
            if (s.aburi > .1) Speck(w, h * .8f, 16, new Color(.24f, .12f, .04f, Mathf.Clamp((float)s.aburi * .6f, 0, .7f)), Mathf.Max(.8f, w * .03f));
            if (s.tops.Count > 1) { var c2 = TopCol(s.tops[1]); for (int i = 0; i < 6; i++) Ellipse(tcn + new Vector2(((float)R.NextDouble() - .5f) * w * .3f, ((float)R.NextDouble() - .5f) * h * .3f), Mathf.Max(1, w * .05f), Mathf.Max(1, w * .05f), c2); }
            Ellipse(tcn + new Vector2(-w * .15f, -h * .2f), w * .25f, h * .06f, new Color(1, 1, 1, .22f));
        }

        Piece SushiPieceAt(Vector2 px)
        {
            var mm = SuMM(px); Piece best = null; double pad = Math.Max(4, 12 / ss);
            foreach (var p in State.S.sushi.pieces.OrderBy(q => q.y)) if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad) best = p;
            return best;
        }

        void SushiInput()
        {
            if (KmBlock()) return;   // 「移す・する」の欄の上は寿司台の操作にしない
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            var X = State.S.sushi;
            if (e.type == EventType.MouseDown && suR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = Now; ptrHit = SushiPieceAt(e.mousePosition);
                var hs = ptrHit?.sushi;
                ptrKind = hs != null && hs.stage == "rolling" ? "roll" : X.mode == "press" && hs != null && (hs.stage == "ball" || hs.stage == "nigiri") ? "press" : ptrHit != null ? "drag" : "none";
                if (ptrKind == "drag") { var mm = SuMM(e.mousePosition); ptrOff = new Vector2((float)ptrHit.x - mm.x, (float)ptrHit.y - mm.y); }
                e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                if ((e.mousePosition - ptrStart).magnitude > 8) ptrMoved = true;
                if (ptrKind == "drag" && ptrMoved)
                {
                    var mm = SuMM(e.mousePosition); var p = ptrHit;
                    p.x = Cl(mm.x + ptrOff.x, -220 + p.fw / 2, 220 - p.fw / 2); p.y = Cl(mm.y + ptrOff.y, -145 + p.fh / 2, 145 - p.fh / 2);
                }
                ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0;
                if (ptrKind == "press") { SuNote(SushiCook.PressUp(ptrHit, !ptrMoved && dt < 200)); sel.Clear(); sel.Add(ptrHit.id); }
                else if (ptrKind == "roll")
                {
                    double dy = (ptrStart.y - e.mousePosition.y) / ss;
                    if (dy >= 25) { SuNote(SushiCook.RollSwipe(ptrHit, dy, dt)); if (ptrHit.sushi.stage == "log") { sel.Clear(); sel.Add(ptrHit.id); } }
                    else if (!ptrMoved) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); }
                }
                else if (!ptrMoved && dt < 450) { if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear(); }
                State.Save(); e.Use();
            }
        }
    }
}
