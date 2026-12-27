// 鍋の画面（ブラウザ版のキッチンの「鍋」と同じ遊び方）
//  水を入れる → ゆでる・煮る　　油をたっぷり（120g より多く）入れる → 揚げる　　何も入れない → から炒り
//  米：ボウルで水を入れて研ぐ → 鍋へ移して水を入れ、フタをして炊く → 火を止めてフタのまま蒸らす
//  なぞる：かき混ぜる　　タップ：選ぶ
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        Rect potR; float qs = 1; const float PotKy = .6f; Vector2 potC; float potLY;

        List<Piece> PotSelected() => State.S.pot.pieces.Where(p => sel.Contains(p.id)).ToList();
        Vector2 PotPx(double x, double y) => new Vector2(potC.x + (float)x * qs * .9f, potC.y + potLY + (float)y * qs * .9f * PotKy);
        Vector2 PotMM(Vector2 px) => new Vector2((px.x - potC.x) / (qs * .9f), (px.y - potC.y - potLY) / (qs * .9f * PotKy));

        void PotGUI(float x, float y, float w)
        {
            var S = State.S; var Q = S.pot;
            sel.RemoveWhere(id => !Q.pieces.Any(p => p.id == id));
            Ui.Text(new Rect(x, y, 110, 34), $"{Math.Round(Q.T)}℃", 26, Q.T > 230 ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleLeft);
            string m = Q.pool.water > 15 ? $"水 {Math.Round(Q.pool.water)}ml" : Q.oil > 120 ? $"揚げ油 {Math.Round(Q.oil)}g" : Q.oil > 0 ? $"油 {Math.Round(Q.oil)}g" : "空";
            if (Q.pool.w - Q.pool.water > 2) m += $"・溶け込んだ具材 {Math.Round(Q.pool.w - Q.pool.water)}g";
            if (Q.lid) m += "・フタ"; if (Q.steamer) m += "・せいろ";
            Ui.Text(new Rect(x + 110, y, w - 110 - 112, 34), m, 12, Ui.Ink, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(x + w - 108, y + 2, 50, 30), cookPaused ? "再開" : "停止", 12)) cookPaused = !cookPaused;
            if (Ui.Button(new Rect(x + w - 54, y + 2, 54, 30), "x" + cookSpeed, 13)) cookSpeed = cookSpeed == 1 ? 2 : cookSpeed == 2 ? 4 : cookSpeed == 4 ? 8 : 1;
            y += 36;
            var rice = Q.pieces.FirstOrDefault(p => p.ing == "kome");
            string help = rice != null ? $"米：吸水 {Math.Round(rice.absorb / Math.Max(1, rice.dry) * 100)}%・炊け {Math.Round(Math.Min(1, rice.cookR) * 100)}%（フタをして炊く）" : "ぐるぐるなぞるとかき混ぜる・タップで選ぶ";
            Ui.Text(new Rect(x, y, w, 20), help, 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
            y += 22;
            float areaH = Ui.H * .30f;
            qs = Mathf.Min((Ui.W - 16) / 290f, areaH / (230 * PotKy + 140));
            potR = new Rect(0, y, Ui.W, areaH);
            float f = qs / 1.878f;
            potC = new Vector2(Ui.W / 2f, y + 90 * f + 6);
            double liq = Q.boilMode == "oil" ? Q.oil : Q.pool.w; double level = Cl(liq / 2600, 0, 1);
            potLY = (float)((140 - 12 - level * (140 - 24)) * qs * .35 + 4 * qs);
            PotDraw();
            PotInput();
            y = potR.yMax + 4;
            Ui.Text(new Rect(x, y, 50, 34), "火力", 15, Ui.Ink, TextAnchor.MiddleLeft);
            Q.heat = Mathf.RoundToInt(GUI.HorizontalSlider(new Rect(x + 50, y + 10, w - 170, 30), Q.heat, 0, 10));
            Ui.Text(new Rect(x + w - 112, y, 112, 34), $"{Q.heat} {Cook.HeatName(Q.heat)}", 16, Q.heat >= 9 ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleRight);
            y += 38;
            var ss = PotSelected();
            float selH = 100;
            var sr = new Rect(x, y, w, selH);
            Ui.Box(sr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            if (ss.Count == 0) Ui.Text(sr, Q.pieces.Count == 0 ? "「調味料」から水か油を入れて、まな板・ボウルから食材を移します" : "食材をタップすると、煮え具合が見られます", 13, Ui.Muted, TextAnchor.MiddleCenter);
            else PotSelPanel(sr, ss);
            y += selH + 6;
            float b4 = (w - 18) / 4;
            if (Ui.Button(new Rect(x, y, b4, 44), "調味料", 15, true)) SeasonSheet("pot");
            if (Ui.Button(new Rect(x + (b4 + 6), y, b4, 44), "かき混ぜる", 13, false, Q.pieces.Count > 0 || Q.pool.w > 0)) { Cook.PotStir(.6); State.Save(); }
            if (Tab(new Rect(x + (b4 + 6) * 2, y, b4, 44), Q.lid ? "フタを取る" : "フタをする", Q.lid, 13)) { Q.lid = !Q.lid; State.Save(); }
            if (Ui.Button(new Rect(x + (b4 + 6) * 3, y, b4, 44), Q.boilMode == "oil" ? "引き上げる" : "量って盛る", 13, true, Q.pieces.Count > 0 || Q.pool.w > 2)) LadleSheet();
            y += 50;
            float b3 = (w - 12) / 3;
            if (Q.pool.water > 15)
            { if (Ui.Button(new Rect(x, y, b3, 44), "湯を切る", 14)) { var wv = Q.pool.w; Q.pool = new Pool(); State.Save(); Toast($"湯を切った（{Math.Round(wv)}ml）"); } }
            else if (Q.oil > 0 && Q.pieces.Count == 0)
            { if (Ui.Button(new Rect(x, y, b3, 44), "油をあける", 13)) Ask("鍋の油を捨てますか？", "捨てる", () => { Q.oil = 0; Q.pool = new Pool(); State.Save(); Toast("油をあけた"); }); }
            if (Tab(new Rect(x + b3 + 6, y, b3, 44), Q.steamer ? "せいろを外す" : "せいろをのせる", Q.steamer, 13)) { Q.steamer = !Q.steamer; Toast(Q.steamer ? "せいろをのせた。湯を沸かしてフタをすると蒸せる" : "せいろを外した"); State.Save(); }
            if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 44), Q.pieces.Count > 0 && sel.Count == Q.pieces.Count ? "選択を解除" : "全選択", 14, false, Q.pieces.Count > 0))
            { if (sel.Count == Q.pieces.Count) sel.Clear(); else foreach (var p in Q.pieces) sel.Add(p.id); }
            if (S.layoutOwned.Contains("sousvide") && Q.pool.water > 15)   // 低温調理器（facil.js）
            { y += 50; if (Tab(new Rect(x, y, w, 44), Q.sv ? "低温調理を止める" : "低温調理 63℃", Q.sv, 14)) { Q.sv = !Q.sv; S.LogStep(Q.sv ? "低温調理（63℃）を始める" : "低温調理を止める"); State.Save(); } }
        }

        void PotSelPanel(Rect r, List<Piece> ss)
        {
            var S = State.S; var p = ss[0]; string info;
            if (ss.Count == 1)
            {
                info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g" + (p.pile ? $"  {p.n:N0}個" : "") + $"  <color=#f2b552>{Cook.DoneText(p)}</color>";
                var tags = new List<string>();
                int lv = Db.Lvl(S.Skill("heat"));
                if (S.tools.Contains("thermo")) tags.Add($"中心 {Math.Round(p.core)}℃（最高{Math.Round(p.maxCore)}℃）");
                else if (lv >= 2) { int err = lv >= 6 ? 4 : 10; tags.Add($"中心 約{Math.Round(p.core / err, MidpointRounding.AwayFromZero) * err}℃"); }
                if (Math.Max(p.brB, p.brT) > .05) tags.Add($"揚げ色 {Cook.BrText(Math.Max(p.brB, p.brT))}");
                if (p.crisp > .1) tags.Add($"カリッと {Math.Round(Math.Min(1, p.crisp) * 100)}%");
                if (p.ing == "rice" && p.riceQ != null) tags.Add(p.murashiDone ? "蒸らし済み" : "炊きたて");
                if (tags.Count > 0) info += "\n" + string.Join("・", tags);
            }
            else info = $"<b>{ss.Count}品を選択</b>  {Math.Round(ss.Sum(q => q.w), 1)}g";
            Ui.Text(new Rect(r.x + 10, r.y + 6, r.width - 20, 46), info, 13, Ui.Ink);
            void Out(Action<Piece> to) { foreach (var q in ss) { S.pot.pieces.Remove(q); q.rot = 0; to(q); } sel.Clear(); }
            var acts = new List<(string label, Action act)>
            {
                ("→まな板", () => { Out(q => { q.x = (Kitchen.Rng.NextDouble() - .5) * 200; q.y = (Kitchen.Rng.NextDouble() - .5) * 120; S.board.Add(q); }); Toast("まな板へ移した"); }),
                ("→ボウル", () => { Out(Cook.AddToBowl); Toast("ボウルへ移した"); }),
                ("→フライパン", () => { Out(Cook.AddToPanAny); Toast("フライパンへ移した"); }),
                ("捨てる", () => Ask($"{(ss.Count == 1 ? Kitchen.PieceName(p) : ss.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss) S.pot.pieces.Remove(q); S.waste += ss.Count; sel.Clear(); State.Save(); Toast($"{ss.Count}品を捨てた"); })),
            };
            float bw = (r.width - 20 - (acts.Count - 1) * 6) / acts.Count;
            for (int i = 0; i < acts.Count; i++)
                if (Ui.Button(new Rect(r.x + 10 + i * (bw + 6), r.yMax - 48, bw, 40), acts[i].label, acts[i].label.Length > 5 ? 12 : 14)) { acts[i].act(); State.Save(); }
        }

        void PotDraw()
        {
            var Q = State.S.pot;
            var wood = Img.Get("kitchen", "k_wood");
            if (wood != null) GUI.DrawTextureWithTexCoords(potR, wood, new Rect(0, 0, 1, potR.height / potR.width * wood.width / wood.height));
            else Ui.Fill(potR, Ui.Hex("#3a2416"));
            var c = potC; float f = qs / 1.878f;
            if (Q.heat > 0)
            {
                float t = Time.realtimeSinceStartup; int nf = 18; float rr = 70 * qs;
                for (int i = 0; i < nf; i++)
                {
                    float a = i / (float)nf * Mathf.PI * 2; float fl = (6 + Q.heat * 1.6f) * qs * (.7f + .3f * Mathf.Sin(t * 13 + i * 2.1f));
                    var fp = new Vector2(c.x + Mathf.Cos(a) * rr, c.y + 150 * qs + Mathf.Sin(a) * rr * PotKy);
                    Ui.Fill(new Rect(fp.x - 2.5f * qs, fp.y - fl, 5 * qs, fl), new Color(.35f, .55f, 1f, .55f));
                }
            }
            var im = Img.Get("kitchen", "o_pot");
            if (im != null)
            {
                var dst = new Rect(c.x - 284 * f, c.y - 90 * f, 570 * f, 466 * f);
                var o = GUI.color; GUI.color = new Color(0, 0, 0, .35f); GUI.DrawTexture(new Rect(dst.x, dst.y + 8, dst.width, dst.height), im); GUI.color = o;
                GUI.DrawTexture(dst, im);
            }
            // 中身の表面
            double water = Q.pool.water, liq = Q.boilMode == "oil" ? Q.oil : Q.pool.w; float IR = 105 * qs;
            var sc = c + new Vector2(0, potLY);
            if (liq > 5)
            {
                Color col; if (Q.boilMode == "oil") col = new Color(214 / 255f, 172 / 255f, 72 / 255f, .7f);
                else { col = CompCol(Q.pool.comp); col.a = Mathf.Clamp((1 - (float)(water / Math.Max(1, Q.pool.w))) * 3, .05f, .9f); Ellipse(sc, IR, IR * PotKy, new Color(.62f, .76f, .85f, .35f)); }
                Ellipse(sc, IR, IR * PotKy, col);
            }
            var m0 = GUI.matrix;
            foreach (var p in Q.pieces.OrderBy(q => q.y))
            {
                var pc = PotPx(p.x, p.y);
                GUI.matrix = m0; GUIUtility.ScaleAroundPivot(new Vector2(1, PotKy), pc);
                DrawCooked(p, pc, qs * .9f);
                if (sel.Contains(p.id))
                {
                    float w = (float)p.fw * qs * .9f + 10, h = (float)p.fh * qs * .9f + 10; var r = new Rect(pc.x - w / 2, pc.y - h / 2, w, h);
                    Ui.Fill(new Rect(r.x, r.y, r.width, 3), Ui.Accent); Ui.Fill(new Rect(r.x, r.yMax - 3, r.width, 3), Ui.Accent);
                    Ui.Fill(new Rect(r.x, r.y, 2, r.height), Ui.Accent); Ui.Fill(new Rect(r.xMax - 2, r.y, 2, r.height), Ui.Accent);
                }
            }
            GUI.matrix = m0;
            // 沸騰の泡
            if (liq > 5)
            {
                double boil = Q.boilMode == "oil" ? Q.pieces.Sum(p => p.moist > .3 && Q.T > 120 ? p.w : 0) / 60 : Cl((Q.T - 80) / 20, 0, 1) * (Q.heat / 10.0) * 3;
                int n = (int)Math.Round(Cl(boil, 0, 4) * 22); var R = new System.Random((int)(Time.realtimeSinceStartup * 6) + 3);
                for (int i = 0; i < n; i++) { double a = R.NextDouble() * 6.283, rr = Math.Sqrt(R.NextDouble()) * (IR / qs - 10); float br = (float)(1 + R.NextDouble() * 3) * qs; Ellipse(sc + new Vector2((float)(Math.Cos(a) * rr) * qs, (float)(Math.Sin(a) * rr) * qs * PotKy), br, br, new Color(1, 1, 1, .5f)); }
            }
            if ((Q.T > 85 && liq > 5) || (Q.boilMode == "oil" && Q.pieces.Count > 0 && Q.T > 120))
            {
                float tt = Time.realtimeSinceStartup;
                for (int i = 0; i < 4; i++) { float ph = (tt * .5f + i / 4f) % 1f; Ellipse(new Vector2(c.x + Mathf.Sin(ph * 5 + i * 2) * 50 * qs, c.y - 10 - ph * 70 * qs), (6 + ph * 16) * qs, (6 + ph * 16) * qs, new Color(1, 1, 1, (1 - ph) * .2f)); }
            }
            if (Q.lid)
            {
                Ellipse(c + new Vector2(0, -6 * qs), 118 * qs, 118 * qs * PotKy, new Color(.8f, .83f, .85f, .95f));
                Ellipse(c + new Vector2(-30 * qs, -30 * qs), 60 * qs, 40 * qs * PotKy, new Color(1, 1, 1, .35f));
                Ellipse(c + new Vector2(0, -16 * qs), 16 * qs, 8 * qs, new Color(.13f, .13f, .13f, 1));
            }
            if (Q.steamer && !Q.lid) Ui.Text(new Rect(potR.x, c.y - 30 * qs, potR.width, 24), "せいろ", 14, Ui.Ink, TextAnchor.MiddleCenter);
        }

        Piece PotPieceAt(Vector2 px)
        {
            var mm = PotMM(px); Piece best = null; double pad = Math.Max(4, 12 / qs);
            foreach (var p in State.S.pot.pieces.OrderBy(q => q.y)) if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad) best = p;
            return best;
        }

        void PotInput()
        {
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            if (e.type == EventType.MouseDown && potR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = Now; ptrHit = State.S.pot.lid ? null : PotPieceAt(e.mousePosition);
                ptrKind = "stir"; stirLastAng = float.NaN; e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                if ((e.mousePosition - ptrStart).magnitude > 8) ptrMoved = true;
                if (ptrMoved && !State.S.pot.lid)
                {
                    var cc = potC + new Vector2(0, potLY);
                    float ang = Mathf.Atan2((e.mousePosition.y - cc.y) / PotKy, e.mousePosition.x - cc.x);
                    if (!float.IsNaN(stirLastAng))
                    {
                        float da = ang - stirLastAng; if (da > Mathf.PI) da -= 2 * Mathf.PI; if (da < -Mathf.PI) da += 2 * Mathf.PI;
                        Cook.PotStir(Math.Abs(da) / (2 * Math.PI) * Cl((e.mousePosition - cc).magnitude / 30, 0, 1));
                    }
                    stirLastAng = ang;
                }
                ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0;
                if (!ptrMoved && dt < 450) { if (State.S.pot.lid) Toast("フタをしています"); else if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear(); }
                State.Save(); e.Use();
            }
        }
    }
}
