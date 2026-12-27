// オーブンの画面（ブラウザ版のキッチンの「オーブン」と同じ遊び方）
//  設定温度を決めて「オーブンをつける」→ 予熱 → 食材を入れて焼く。タップで選ぶ・ドラッグで動かす
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        Rect ovenR, ovenWin; float os = 1; const float OvenKy = .35f; Vector2 ovenC;

        List<Piece> OvenSelected() => State.S.oven.pieces.Where(p => sel.Contains(p.id)).ToList();
        Vector2 OvenPx(double x, double y) => new Vector2(ovenC.x + (float)x * os, ovenC.y + (float)y * os * OvenKy);
        Vector2 OvenMM(Vector2 px) => new Vector2((px.x - ovenC.x) / os, (px.y - ovenC.y) / (os * OvenKy));

        void OvenGUI(float x, float y, float w)
        {
            var S = State.S; var O = S.oven;
            sel.RemoveWhere(id => !O.pieces.Any(p => p.id == id));
            Ui.Text(new Rect(x, y, 110, 34), $"{Math.Round(O.T)}℃", 26, O.T > 240 ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleLeft);
            string m = O.on ? $"設定 {O.set}℃・{(O.T < O.set - 15 ? "予熱中" : "加熱中")}" : "停止中";
            Ui.Text(new Rect(x + 110, y, w - 110 - 112, 34), m, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(x + w - 108, y + 2, 50, 30), cookPaused ? "再開" : "停止", 12)) cookPaused = !cookPaused;
            if (Ui.Button(new Rect(x + w - 54, y + 2, 54, 30), "x" + cookSpeed, 13)) cookSpeed = cookSpeed == 1 ? 2 : cookSpeed == 2 ? 4 : cookSpeed == 4 ? 8 : 1;
            y += 36;
            Ui.Text(new Rect(x, y, w, 20), "タップで選ぶ・なぞって動かす", 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
            y += 22;
            float areaH = Ui.H * .30f;
            // ブラウザ版 geo('oven')：o_oven（802x550・1mm = 1.395px・中心 405,345）
            os = Mathf.Min((Ui.W - 12) / (802 / 1.395f), (areaH - 10) / (550 / 1.395f));
            ovenR = new Rect(0, y, Ui.W, areaH);
            float f = os / 1.395f;
            ovenC = new Vector2(Ui.W / 2f, y + areaH / 2 + (345 - 275) * f);
            OvenDraw(f);
            OvenInput();
            y = ovenR.yMax + 4;
            Ui.Text(new Rect(x, y, 80, 34), "設定温度", 15, Ui.Ink, TextAnchor.MiddleLeft);
            O.set = Math.Round(GUI.HorizontalSlider(new Rect(x + 84, y + 10, w - 190, 30), (float)O.set, 100, State.S != null && State.S.layoutOwned.Contains("pizzaoven") ? 450 : 250) / 10f) * 10;
            Ui.Text(new Rect(x + w - 100, y, 100, 34), $"{O.set}℃", 18, Ui.Gold2, TextAnchor.MiddleRight);
            y += 38;
            var ss = OvenSelected();
            float selH = 100;
            var sr = new Rect(x, y, w, selH);
            Ui.Box(sr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
            if (ss.Count == 0) Ui.Text(sr, O.pieces.Count == 0 ? "まな板・ボウル・フライパンで食材を選んで「→オーブン」で入れます" : "食材をタップすると、焼け具合が見られます", 13, Ui.Muted, TextAnchor.MiddleCenter);
            else OvenSelPanel(sr, ss);
            y += selH + 6;
            float b3 = (w - 12) / 3;
            if (Tab(new Rect(x, y, b3, 48), O.on ? "オーブンを止める" : "オーブンをつける", O.on, 14))
            { O.on = !O.on; if (O.on && O.set <= 0) O.set = 180; Toast(O.on ? $"オーブン {O.set}℃で{(O.T < O.set - 20 ? "予熱" : "加熱")}" : "オーブンを止めた"); State.Save(); }
            if (Ui.Button(new Rect(x + b3 + 6, y, b3, 48), O.pieces.Count > 0 && sel.Count == O.pieces.Count ? "選択を解除" : "全選択", 14, false, O.pieces.Count > 0))
            { if (sel.Count == O.pieces.Count) sel.Clear(); else foreach (var p in O.pieces) sel.Add(p.id); }
            if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 48), sel.Count > 0 ? "選んだものを皿へ" : "皿に移す", sel.Count > 0 ? 12 : 15, true, O.pieces.Count > 0))
            {
                var list = sel.Count > 0 ? OvenSelected() : O.pieces.ToList();
                foreach (var p in list) { O.pieces.Remove(p); p.rot = 0; Cook.AddToPlate(p); }
                GoPlate($"{list.Count}品を皿に移した");
            }
        }

        void OvenSelPanel(Rect r, List<Piece> ss)
        {
            var S = State.S; var p = ss[0]; string info;
            if (ss.Count == 1)
            {
                info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g  <color=#f2b552>{Cook.DoneText(p)}</color>";
                var tags = new List<string>();
                int lv = Db.Lvl(S.Skill("heat"));
                if (S.tools.Contains("thermo")) tags.Add($"中心 {Math.Round(p.core)}℃（最高{Math.Round(p.maxCore)}℃）");
                else if (lv >= 2) { int err = lv >= 6 ? 4 : 10; tags.Add($"中心 約{Math.Round(p.core / err, MidpointRounding.AwayFromZero) * err}℃"); }
                if (Math.Max(p.brB, p.brT) > .05) tags.Add($"焼き色 {Cook.BrText(Math.Max(p.brB, p.brT))}");
                if (p.baked) tags.Add("焼き上がり"); if (p.melted) tags.Add("チーズがとけた");
                if (p.proof > 0) tags.Add($"発酵 {Math.Round(p.proof * 100)}%");
                if (tags.Count > 0) info += "\n" + string.Join("・", tags);
            }
            else info = $"<b>{ss.Count}品を選択</b>  {Math.Round(ss.Sum(q => q.w), 1)}g";
            Ui.Text(new Rect(r.x + 10, r.y + 6, r.width - 20, 46), info, 13, Ui.Ink);
            void Out(Action<Piece> to) { foreach (var q in ss) { S.oven.pieces.Remove(q); q.rot = 0; to(q); } sel.Clear(); }
            var acts = new List<(string label, Action act)>
            {
                ("→まな板", () => { Out(q => { q.x = (Kitchen.Rng.NextDouble() - .5) * 200; q.y = (Kitchen.Rng.NextDouble() - .5) * 120; S.board.Add(q); }); Toast("まな板へ移した"); }),
                ("→フライパン", () => { Out(Cook.AddToPanAny); Toast("フライパンへ移した"); }),
                ("捨てる", () => Ask($"{(ss.Count == 1 ? Kitchen.PieceName(p) : ss.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss) S.oven.pieces.Remove(q); S.waste += ss.Count; sel.Clear(); State.Save(); Toast($"{ss.Count}品を捨てた"); })),
            };
            float bw = (r.width - 20 - (acts.Count - 1) * 6) / acts.Count;
            for (int i = 0; i < acts.Count; i++)
                if (Ui.Button(new Rect(r.x + 10 + i * (bw + 6), r.yMax - 48, bw, 40), acts[i].label, 13)) { acts[i].act(); State.Save(); }
        }

        void OvenDraw(float f)
        {
            var O = State.S.oven;
            var wood = Img.Get("kitchen", "k_wood");
            if (wood != null) GUI.DrawTextureWithTexCoords(ovenR, wood, new Rect(0, 0, 1, ovenR.height / ovenR.width * wood.width / wood.height));
            else Ui.Fill(ovenR, Ui.Hex("#3a2416"));
            var im = Img.Get("kitchen", "o_oven");
            var dst = new Rect(ovenC.x - 405 * f, ovenC.y - 345 * f, 802 * f, 550 * f);
            if (im != null)
            {
                var c0 = GUI.color; GUI.color = new Color(0, 0, 0, .45f); GUI.DrawTexture(new Rect(dst.x, dst.y + 8, dst.width, dst.height), im); GUI.color = c0;
                GUI.DrawTexture(dst, im);
            }
            else Ui.Fill(dst, Ui.Hex("#2c3033"));
            // 窓（ブラウザ版：80,205 から 650x275）
            ovenWin = new Rect(ovenC.x + (80 - 405) * f, ovenC.y + (205 - 345) * f, 650 * f, 275 * f);
            float glow = O.on ? Mathf.Clamp01((float)(O.T - 50) / 200) : Mathf.Clamp((float)(O.T - 60) / 300, 0, .4f);
            if (glow > 0)
            {
                var wc = ovenWin.center;
                for (int i = 0; i < 4; i++) { float k = 1 - i * .22f; Ellipse(wc, ovenWin.width * .6f * k, ovenWin.height * .7f * k, new Color(1, .47f, .16f, glow * .14f)); }
            }
            GUI.BeginGroup(ovenWin);
            var off = new Vector2(ovenWin.x, ovenWin.y);
            foreach (var p in O.pieces.OrderBy(q => q.y))
            {
                var pc = OvenPx(p.x, p.y) - off;
                DrawCooked(p, pc, os);
                if (sel.Contains(p.id))
                {
                    float pw = (float)p.fw * os + 10, ph = (float)p.fh * os * OvenKy + 10; var rr = new Rect(pc.x - pw / 2, pc.y - ph / 2, pw, ph);
                    Ui.Fill(new Rect(rr.x, rr.y, rr.width, 2), Ui.Accent); Ui.Fill(new Rect(rr.x, rr.yMax - 2, rr.width, 2), Ui.Accent);
                    Ui.Fill(new Rect(rr.x, rr.y, 2, rr.height), Ui.Accent); Ui.Fill(new Rect(rr.xMax - 2, rr.y, 2, rr.height), Ui.Accent);
                }
            }
            if (O.T > 120 && O.pieces.Count > 0)
            {
                float tt = Time.realtimeSinceStartup;
                for (int i = 0; i < 3; i++) { float ph = (tt * .5f + i / 3f) % 1f; Ellipse(new Vector2(ovenWin.width * (.3f + .2f * i) + Mathf.Sin(ph * 5 + i) * 20, ovenWin.height * (.8f - ph * .7f)), 10 + ph * 16, 10 + ph * 16, new Color(1, 1, 1, (1 - ph) * .15f)); }
            }
            GUI.EndGroup();
            // ガラスの反射
            Ui.Fill(new Rect(ovenWin.x + 6, ovenWin.y, 40 * f, ovenWin.height), new Color(1, 1, 1, .04f));
        }

        Piece OvenPieceAt(Vector2 px)
        {
            var mm = OvenMM(px); Piece best = null; double pad = Math.Max(4, 12 / os);
            foreach (var p in State.S.oven.pieces.OrderBy(q => q.y)) if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad / OvenKy) best = p;
            return best;
        }

        void OvenInput()
        {
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            if (e.type == EventType.MouseDown && ovenR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = Now; ptrHit = OvenPieceAt(e.mousePosition);
                ptrKind = ptrHit != null ? "drag" : "none";
                if (ptrHit != null) { var mm = OvenMM(e.mousePosition); ptrOff = new Vector2((float)ptrHit.x - mm.x, (float)ptrHit.y - mm.y); }
                e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                if ((e.mousePosition - ptrStart).magnitude > 8) ptrMoved = true;
                if (ptrKind == "drag" && ptrMoved)
                {
                    var mm = OvenMM(e.mousePosition); var p = ptrHit;
                    p.x = Cl(mm.x + ptrOff.x, -(420 - p.fw) / 2, (420 - p.fw) / 2); p.y = Cl(mm.y + ptrOff.y, -(270 - p.fh) / 2, (270 - p.fh) / 2);
                }
                ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0;
                if (!ptrMoved && dt < 450) { if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear(); }
                State.Save(); e.Use();
            }
        }
    }
}
