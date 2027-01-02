// フライパンの画面（ブラウザ版のキッチンの「フライパン」と同じ遊び方）
//  火力：スライダー 0〜10　　食材をタップ：選ぶ　　食材を上へはじく：裏返す　　食材をつかむ：動かす
//  何もないところを円を描くようになぞる：炒める（混ぜる）　　卵（殻つき）を下へなぞる：割り入れる
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        // 調理の速さ（ブラウザ版 UI.speed / UI.paused）
        int cookSpeed = 1; bool cookPaused; float saveAcc;
        Rect panR; float ps = 1; const float PanKy = .457f; Vector2 panC;
        float stirLastAng = float.NaN;
        float panPull; readonly List<(Vector2 p, float t)> tossPath = new List<(Vector2, float)>(); float tossCoolY = float.NaN, tossCoolT; int tossN;   // 指で振る（pantoss.js）

        void Update()
        {
            var S = State.S;
            RestUpdate(); StaffUpdate(); CafeUpdate(); FishUpdate(); SfxTick(); BgmTick(); TutTick(); AchTick(); GoalTick(); StationTick();
            if (S == null || screen != "kitchen" || cookPaused) return;
            float dtr = Mathf.Min(.1f, Time.deltaTime);
            double g = dtr * cookSpeed; int n = Math.Max(1, (int)Math.Ceiling(g / .25));
            for (int i = 0; i < n; i++) Cook.Simulate(g / n);
            saveAcc += dtr; if (saveAcc > 5) { saveAcc = 0; State.Save(); }
            if (Cook.Notice != null) { Toast(Cook.Notice); Cook.Notice = null; }
        }

        List<Piece> PanSelected() => State.S.pan.pieces.Where(p => sel.Contains(p.id)).ToList();
        Vector2 PanPx(double x, double y) => new Vector2(panC.x + (float)x * ps, panC.y + (float)y * ps * PanKy);
        Vector2 PanMM(Vector2 px) => new Vector2((px.x - panC.x) / ps, (px.y - panC.y) / ps / PanKy);

        void PanGUI(float x, float y, float w)
        {
            var S = State.S; var P = S.pan; var tool = Db.PanOf(S.panTool);
            sel.RemoveWhere(id => !P.pieces.Any(p => p.id == id));
            // 温度などの表示
            Ui.Text(new Rect(x, y, 110, 34), $"{Math.Round(P.T)}℃", 26, P.T > 230 ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleLeft);
            string info = $"油 {Math.Round(P.Oil, 1)}g" + (P.pool.w > .5 ? $"・煮汁 {Math.Round(P.pool.w, 1)}g" : "") + (P.lid ? "・フタ" : "");
            Ui.Text(new Rect(x + 110, y, w - 110 - 112, 34), info, 12, Ui.Ink, TextAnchor.MiddleLeft, false);
            // 速さ
            if (Ui.Button(new Rect(x + w - 108, y + 2, 50, 30), cookPaused ? "再開" : "停止", 12)) cookPaused = !cookPaused;
            if (Ui.Button(new Rect(x + w - 54, y + 2, 54, 30), "x" + cookSpeed, 13)) cookSpeed = cookSpeed == 1 ? 2 : cookSpeed == 2 ? 4 : 1;
            y += 36;
            Ui.Text(new Rect(x, y, w, 20), tool.wok ? $"中華鍋：中を上へすばやくなぞると、鍋をふれます{(S.SpecLv("wokheat") >= 2 ? "・適温230〜280℃" : "")}・ぐるぐるなぞると炒める" : "上になぞると裏返す・ぐるぐるで炒める・ふちを手前に引くとあおる・卵は下へなぞって割る", 12, Ui.Gold2, TextAnchor.MiddleCenter, false);
            y += 22;
            // フライパン（絵 524×328、1mm = 1.955px、中心は絵の (263,123)）
            float areaH = Ui.H * .30f;
            ps = Mathf.Min((Ui.W - 16) / 272f, areaH / (328 / 1.955f));
            panR = new Rect(0, y, Ui.W, areaH + 8);
            panC = new Vector2(Ui.W / 2f - (524 / 2f - 263) * ps / 1.955f, y + 123 * ps / 1.955f + 4);
            PanDraw();
            PanInput();
            TutMark("panArea", panR);
            y = panR.yMax + 4;
            // 火力
            Ui.Text(new Rect(x, y, 50, 34), "火力", 15, Ui.Ink, TextAnchor.MiddleLeft);
            int h0 = P.heat;
            TutMark("heat", new Rect(x + 50, y + 4, w - 170, 34));
            P.heat = Mathf.RoundToInt(GUI.HorizontalSlider(new Rect(x + 50, y + 10, w - 170, 30), P.heat, 0, 10));
            if (P.heat != h0 && S.minF > 0) { }
            Ui.Text(new Rect(x + w - 112, y, 112, 34), $"{P.heat} {Cook.HeatName(P.heat)}", 16, P.heat >= 9 ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleRight);
            y += 38;
            // 選んでいるもの
            var ss = PanSelected();
            float selH = 104;
            var sr = new Rect(x, y, w, selH);
            if (ss.Count == 0) { Ui.Box(sr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f); Ui.Text(sr, P.pieces.Count == 0 ? "まな板で食材を選んで「移す」の「フライパン」で入れます" : "食材をタップすると、焼け具合が見られます", 13, Ui.Muted, TextAnchor.MiddleCenter); }
            else { kmAt = sr; PanSelPanel(panR, ss); }   // 選んだ食材の「移す・する」は調理台のすぐ下に出す（調理台の食材が隠れないように）
            y += ss.Count == 0 ? selH + 6 : kmUsedH + 6;
            // ボタン
            float b4 = (w - 18) / 4;   // 4つめは「完成！」（Complete.cs）   // 「あおる」ボタンは消した（ふちを持って手前に引いてあおる。ユーザーの希望）
            IngSeaBtns(new Rect(x, y, b4, 44), "pan");
            if (Tab(new Rect(x + (b4 + 6), y, b4, 44), P.lid ? "フタを取る" : "フタをする", P.lid, 13)) { P.lid = !P.lid; State.Save(); }
            TutMark("toplate", new Rect(x + (b4 + 6) * 2, y, b4, 44));
            if (Ui.Button(new Rect(x + (b4 + 6) * 2, y, b4, 44), sel.Count > 0 ? "選んだのを盛る" : "皿に盛る", sel.Count > 0 ? 12 : 15, true, P.pieces.Count > 0 || P.pool.w > .5))
            { Cook.PanToPlate(PanSelected()); GoPlate("皿に盛った"); return; }
            CmpBtn(new Rect(x + (b4 + 6) * 3, y, b4, 44), "pan", P.pieces.Count > 0 || P.pool.w > 2);
            y += 50;
            float b3 = (w - 12) / 3;
            if (Ui.Button(new Rect(x, y, b3, 44), "全部裏返す", 14, false, P.pieces.Count > 0))
            { string m = null; foreach (var p in P.pieces) m = Cook.Flip(p) ?? m; if (m != null) Toast(m); State.Save(); }
            if (Ui.Button(new Rect(x + b3 + 6, y, b3, 44), P.pieces.Count > 0 && sel.Count == P.pieces.Count ? "選択を解除" : "全選択", 14, false, P.pieces.Count > 0))
            { if (sel.Count == P.pieces.Count) sel.Clear(); else foreach (var p in P.pieces) sel.Add(p.id); }
            if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 44), "フライパンを洗う", 13, false, P.pieces.Count == 0 && (P.Oil > 0 || P.pool.w > 0 || P.burnt > 0)))
            { P.fats.Clear(); P.pool = new Pool(); P.burnt = 0; State.Save(); Toast("フライパンを洗った"); }
        }

        void PanSelPanel(Rect r, List<Piece> ss)
        {
            var S = State.S; var p = ss[0]; string info;
            if (ss.Count == 1)
            {
                info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g" + (p.pile ? $"  {p.n:N0}個" : "") + $"  <color=#f2b552>{Cook.DoneText(p)}</color>";
                var tags = new List<string>();
                int lv = Db.Lvl(S.Skill("heat"));
                if (S.tools.Contains("thermo")) tags.Add($"中心 {Math.Round(p.core)}℃（最高{Math.Round(p.maxCore)}℃）");
                else if (lv >= 2) { int err = lv >= 6 ? 4 : 10; tags.Add($"中心 約{Math.Round(p.core / err, MidpointRounding.AwayFromZero) * err}℃"); }
                if (Math.Max(p.brB, p.brT) > .05) tags.Add($"焼き色 表{Cook.BrText(p.brT)}／裏{Cook.BrText(p.brB)}");
                if (p.stick > .5) tags.Add("<color=#e45a3d>くっついている</color>");
                if (p.shell > 0) tags.Add("<color=#e45a3d>殻混入</color>");
                if (tags.Count > 0) info += "\n" + string.Join("・", tags);
            }
            else info = $"<b>{ss.Count}品を選択</b>  {Math.Round(ss.Sum(q => q.w), 1)}g";
            var acts = new List<(string label, Action act)>
            {
                ("選んだのを裏返す", () => { string m = null; foreach (var q in ss) m = Cook.Flip(q) ?? m; if (m != null) Toast(m); }),
                ("→まな板", () => {
                    var bad = ss.Where(q => q.form == "liquid" && q.mxB < 76).ToList();
                    if (bad.Count > 0) Toast("まだ固まっていない液体はまな板に置けません");
                    foreach (var q in ss.Except(bad)) { S.pan.pieces.Remove(q); q.rot = 0; q.x = (Kitchen.Rng.NextDouble() - .5) * 200; q.y = (Kitchen.Rng.NextDouble() - .5) * 120; S.board.Add(q); }
                    sel.Clear(); if (bad.Count < ss.Count) Toast("まな板へ移した");
                }),
                ("→ボウル", () => { foreach (var q in ss) { S.pan.pieces.Remove(q); q.rot = 0; Cook.AddToBowl(q); } sel.Clear(); Toast("ボウルへ移した"); }),
                ("→鍋", () => { foreach (var q in ss) { S.pan.pieces.Remove(q); q.rot = 0; Cook.AddToPot(q); } sel.Clear(); Toast("鍋へ移した"); }),
                ("→オーブン", () => { string w0 = null; foreach (var q in ss) { S.pan.pieces.Remove(q); q.rot = 0; w0 = Cook.AddToOven(q) ?? w0; } sel.Clear(); Toast(w0 ?? "オーブンへ移した"); }),
                ("保存", () => { foreach (var q in ss) S.pan.pieces.Remove(q); S.board.AddRange(ss); StoreSel(ss); }),
                ("捨てる", () => Ask($"{(ss.Count == 1 ? Kitchen.PieceName(p) : ss.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss) S.pan.pieces.Remove(q); S.waste += ss.Count; sel.Clear(); State.Save(); Toast($"{ss.Count}品を捨てた"); })),
            };
            KmDraw(r, ss.Count, info, KmL(acts));
        }

        /// <summary>ボタンの幅に文字がおさまる大きさ（日本語は1文字 ≒ 文字の大きさ）</summary>
        static int FitFont(string label, float bw, int max) => Mathf.Clamp((int)((bw - 8) / Mathf.Max(1, label.Length)), 10, max);

        // ---------------- 調味料 ----------------
        void SeasonSheet(string st)
        {
            if (st == "board" && Selected().Count == 0) { Toast("先にまな板の食材をタップして選ぼう。選んだ食材に調味料をつけます"); return; }   // まな板は、選んでいるときだけ
            string q = "";
            Sheet(st == "pan" ? "調味料（フライパンへ）" : st == "bowl" ? "調味料（ボウルへ）" : st == "pot" ? "調味料・水・油（鍋へ）" : "調味料（まな板の選んだ食材へ）", area =>
            {
                var S = State.S; float x = area.x, w = area.width, y = 0;
                if (st == "board") y = SeaInfo(x, y, w);
                else if (st == "bowl" || st == "pot" || st == "pan") y = VesselSeaInfo(st, x, y, w);
                q = Field(new Rect(x, y, w, 40), q, "さがす（しょうゆ・しお…）"); y += 48;
                return SeasonRows(st, x, y, w, q);
            });
            // ポップアップは、調理台の絵の下から画面の下までの大きさにする（絵が隠れないように）
            var ar = st == "board" ? boardR : st == "pan" ? panR : st == "pot" ? potR : st == "bowl" ? bowlR : Rect.zero;
            if (ar.height > 0) sheetTopY = ar.yMax + 4;
        }

        /// <summary>ボウル・鍋・フライパンに、いま入っている調味料（水は数えない）。多い順</summary>
        public static List<KeyValuePair<string, double>> VesselSea(string st)
        {
            var S = State.S; Pool pool = st == "bowl" ? S.bowl.pool : st == "pot" ? S.pot.pool : st == "pan" ? S.pan.pool : null;
            var m = new Dictionary<string, double>();
            if (pool != null) foreach (var kv in pool.comp) if (kv.Key != "water" && kv.Value >= .05 && (Db.I(kv.Key)?.IsSeason ?? false)) m[kv.Key] = (m.TryGetValue(kv.Key, out var o) ? o : 0) + kv.Value;
            if (st == "pan") foreach (var kv in S.pan.fats) if (kv.Value >= .05 && Db.I(kv.Key) != null) m[kv.Key] = (m.TryGetValue(kv.Key, out var o) ? o : 0) + kv.Value;
            return m.OrderByDescending(kv => kv.Value).ToList();
        }
        /// <summary>ボウル・鍋・フライパンに入っている調味料の欄。下の端の y を返す</summary>
        float VesselSeaInfo(string st, float x, float y, float w)
        {
            var L = VesselSea(st); string nm = st == "bowl" ? "ボウル" : st == "pot" ? "鍋" : "フライパン";
            string body = L.Count == 0 ? "まだ入っていません" : string.Join("・", L.Select(kv => $"{Db.I(kv.Key).name} {Soak.Amt(kv.Key, kv.Value)}"));
            string txt = $"<color=#f2c063><size=12>{nm}に入っている調味料</size></color>\n<color=#e8d3ad><size=12>{body}</size></color>";
            float h = Ui.TextH(txt, w - 20, 13) + 16;
            Ui.Box(new Rect(x, y, w, h), new Color(.95f, .75f, .39f, .08f), new Color(.95f, .75f, .39f, .45f), 1);
            Ui.Text(new Rect(x + 10, y + 8, w - 20, h - 16), txt, 13, Ui.Ink);
            return y + h + 8;
        }

        /// <summary>まな板で選んだ食材と、ついている調味料・衣。下の端の y を返す</summary>
        float SeaInfo(float x, float y, float w)
        {
            var ps = Selected(); if (ps.Count == 0) return y;
            var grp = new Dictionary<string, (double w, Dictionary<string, double> sea, double coat, double sk)>(); var order = new List<string>();
            foreach (var p in ps)
            {
                string n = Kitchen.PieceName(p);
                if (!grp.ContainsKey(n)) { grp[n] = (0, new Dictionary<string, double>(), 0, 0); order.Add(n); }
                var G = grp[n]; G.w += p.w; G.coat += p.coat; G.sk += p.soak * p.w;
                foreach (var kv in p.comp) if (kv.Key != p.ing && (Db.I(kv.Key)?.IsSeason ?? false)) G.sea[kv.Key] = (G.sea.TryGetValue(kv.Key, out var o) ? o : 0) + kv.Value;
                grp[n] = G;
            }
            var lines = new List<string>();
            foreach (var n in order)
            {
                var G = grp[n]; var se = G.sea.Where(kv => kv.Value >= .05).ToList();
                lines.Add($"<b>{n} {Math.Round(G.w)}g</b>\n<color=#e8d3ad><size=11>{Soak.SeaText(se)}{(se.Count > 0 ? Soak.Word(G.sk / G.w) + "。" : "")}{(G.coat >= .5 ? $"（衣 {Math.Round(G.coat)}g）" : "")}</size></color>");
            }
            string txt = $"<color=#f2c063><size=12>選んだ食材（{ps.Count}品）</size></color>\n" + string.Join("\n", lines);
            float h = Ui.TextH(txt, w - 20, 13) + 16;
            Ui.Box(new Rect(x, y, w, h), new Color(.95f, .75f, .39f, .08f), new Color(.95f, .75f, .39f, .45f), 1);
            Ui.Text(new Rect(x + 10, y + 8, w - 20, h - 16), txt, 13, Ui.Ink);
            return y + h + 8;
        }

        /// <summary>調味料の一覧（ポップアップと、まな板の下の欄で使う）。下の端の y を返す</summary>
        float SeasonRows(string st, float x, float y, float w, string q)
        {
            var S = State.S;
            var ids = Db.Ing.Values.Where(I => I.IsSeason && (I.free || S.InvAmt(I.id) > 0) && Match(q, I.name, I.id, I.cat ?? "")).OrderBy(I => I.cat).ThenBy(I => I.id).ToList();
            if (ids.Count == 0) { Ui.Text(new Rect(x, y, w, 60), "使える調味料がありません。\n食材ショップで買えます。", 14, Ui.Muted, TextAnchor.UpperCenter); return y + 70; }
            foreach (var I in ids)
            {
                var r = new Rect(x, y, w, 58);
                Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1);
                IngIcon(new Rect(r.x + 4, r.y + 5, 48, 48), I.id);
                string have = I.free ? "使い放題" : $"残り {Math.Round(S.InvAmt(I.id))}{I.unit}";
                Ui.Text(new Rect(r.x + 56, r.y + 4, w - 56 - 216, 26), I.name, I.name.Length > 7 ? 12 : 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(r.x + 56, r.y + 30, w - 56 - 216, 22), have, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                var amts = new (string l, double g)[] { ("少々", I.tsp * .2), (I.spoonName ?? "小さじ1", I.tsp), (I.spoonName != null ? "x3" : "大さじ1", I.tsp * 3) };
                // 水・油は たくさん入れることがあるので、多めのボタン
                if (I.id == "water") amts = new[] { ("100ml", 100.0), ("300ml", 300.0), ("1L", 1000.0) };
                else if (I.form == "oil" && st != "bowl") amts = new[] { ("大さじ1", I.tsp * 3), ("100ml", 100.0), ("500ml", 500.0) };
                for (int k = 0; k < 3; k++)
                    if (Ui.Button(new Rect(r.xMax - 212 + k * 70, r.y + 9, 66, 40), amts[k].l, amts[k].l.Length > 3 ? 11 : 13))
                    {
                        var tg = st == "pan" ? null : Selected();
                        if (tg != null && tg.Count == 0) tg = State.S.board.ToList();
                        var m = Cook.AddSeasoning(I.id, amts[k].g, st, tg);
                        if (m != null) Toast(m); State.Save();
                    }
                y += 64;
            }
            return y;
        }

        // ---------------- フライパンを描く ----------------
        void PanDraw()
        {
            var S = State.S; var P = S.pan;
            var wood = Img.Get("kitchen", "k_wood");
            if (wood != null) { var cr = panR; GUI.DrawTextureWithTexCoords(cr, wood, new Rect(0, 0, 1, cr.height / cr.width * wood.width / wood.height)); }
            else Ui.Fill(panR, Ui.Hex("#3a2416"));
            float shake = P.shake > 0 ? -Mathf.Sin((float)P.shake * 12) * 8 * (float)P.shake : 0;
            if (!(ptrOn && ptrKind == "pantoss")) panPull *= .7f;
            shake += panPull;
            var c = panC + new Vector2(0, shake);
            // 炎
            if (P.heat > 0)
            {
                float t = Time.realtimeSinceStartup; int nf = 18; float rr = 60 * ps;
                for (int i = 0; i < nf; i++)
                {
                    float a = i / (float)nf * Mathf.PI * 2; float fl = (6 + P.heat * 1.6f) * ps * (.7f + .3f * Mathf.Sin(t * 13 + i * 2.1f));
                    var fp = new Vector2(c.x + Mathf.Cos(a) * rr, c.y + 62 * ps + Mathf.Sin(a) * rr * PanKy);
                    Ui.Fill(new Rect(fp.x - 2.5f * ps, fp.y - fl, 5 * ps, fl), new Color(.35f, .55f, 1f, .55f));
                }
            }
            var im = Img.Get("kitchen", "o_pan"); float f = ps / 1.955f;
            if (im != null)
            {
                var o = GUI.color; var dst = new Rect(c.x - 263 * f, c.y - 123 * f, 524 * f, 328 * f);
                GUI.color = new Color(0, 0, 0, .35f); GUI.DrawTexture(new Rect(dst.x, dst.y + 8, dst.width, dst.height), im); GUI.color = o;
                if (Cook.IsWok) GUI.color = new Color(.42f, .44f, .47f);   // 中華鍋：黒い鉄の色
                GUI.DrawTexture(dst, im); GUI.color = o;
            }
            // 熱で赤み・油・煮汁
            float glow = Mathf.Clamp01(((float)P.T - 160) / 140);
            if (glow > 0) Ellipse(c + new Vector2(0, 4 * ps), 120 * ps, 120 * ps * PanKy, new Color(120 / 255f, 50 / 255f, 20 / 255f, glow * .25f));
            double oil = P.Oil;
            if (oil > .3) { float rO = Mathf.Clamp(40 + (float)oil * 4, 40, 116) * ps; Ellipse(c + new Vector2(-10 * ps, 4 * ps), rO, rO * PanKy, new Color(230 / 255f, 200 / 255f, 110 / 255f, Mathf.Clamp((float)oil / 25, .08f, .3f))); }
            if (P.pool.w > .5)
            {
                var pc = CompCol(P.pool.comp); float rP = Mathf.Clamp(Mathf.Sqrt((float)P.pool.w) * 9, 14, 116) * ps;
                pc.a = Mathf.Clamp(.35f + (1 - (float)(P.pool.water / Math.Max(1, P.pool.w))) * .5f, .35f, .85f);
                Ellipse(c + new Vector2(0, 4 * ps), rP, rP * PanKy, pc);
            }
            // 食材（奥から順に）
            var m0 = GUI.matrix;
            foreach (var p in P.pieces.OrderBy(q => q.y))
            {
                var pc = PanPx(p.x, p.y) + new Vector2(0, shake);
                if (p.jump > 0) { pc.y -= Mathf.Sin((float)p.jump * Mathf.PI) * (float)Cook.TossH * ps; if (Event.current.type == EventType.Repaint) p.jump = Math.Max(0, p.jump - .04); }
                GUI.matrix = m0; GUIUtility.ScaleAroundPivot(new Vector2(1, PanKy), pc);
                DrawCooked(p, pc, ps);
                if (sel.Contains(p.id))
                {
                    float w = (float)p.fw * ps + 10, h = (float)p.fh * ps + 10; SelMark(pc, w, h, p);
                }
            }
            GUI.matrix = m0;
            // 湯気・煙（かんたんな表現）
            float tt = Time.realtimeSinceStartup;
            foreach (var p in P.pieces)
            {
                var pc = PanPx(p.x, p.y);
                bool steam = p.core > 70 || (P.T > 100 && p.moist > .4);
                bool smoke = Math.Max(p.brB, p.brT) > 1.1;
                if (steam || smoke)
                    for (int i = 0; i < 3; i++)
                    {
                        float ph = (tt * .6f + i / 3f + (p.id % 7) * .13f) % 1f;
                        float sx = pc.x + Mathf.Sin(ph * 6 + p.id) * 8 * ps, sy = pc.y - 6 - ph * 50 * ps;
                        Ellipse(new Vector2(sx, sy), (5 + ph * 12) * ps, (5 + ph * 12) * ps, smoke ? new Color(.25f, .22f, .2f, (1 - ph) * .35f) : new Color(1, 1, 1, (1 - ph) * .22f));
                    }
            }
            if (P.lid)
            {
                Ellipse(c + new Vector2(0, -10 * ps), 128 * ps, 128 * ps * PanKy, new Color(200 / 255f, 220 / 255f, 230 / 255f, .18f));
                Ellipse(c + new Vector2(0, -40 * ps), 14 * ps, 8 * ps, new Color(.13f, .13f, .13f, 1));
            }
            if (P.pieces.Count == 0 && P.heat == 0) Ui.Text(new Rect(panR.x, c.y + 40 * ps, panR.width, 30), "火力を上げて、油をひいてから食材を入れます", 14, Ui.Ink, TextAnchor.MiddleCenter);
        }

        static Texture2D circleTex;
        static void Ellipse(Vector2 c, float rx, float ry, Color col)
        {
            if (circleTex == null)
            {
                int n = 64; circleTex = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
                for (int yy = 0; yy < n; yy++) for (int xx = 0; xx < n; xx++)
                    { float d = new Vector2(xx + .5f - n / 2f, yy + .5f - n / 2f).magnitude / (n / 2f); circleTex.SetPixel(xx, yy, new Color(1, 1, 1, Mathf.Clamp01((1 - d) * n / 3f))); }
                circleTex.Apply();
            }
            var o = GUI.color; GUI.color = col; GUI.DrawTexture(new Rect(c.x - rx, c.y - ry, rx * 2, ry * 2), circleTex); GUI.color = o;
        }

        static Color Rgb(double[] c, float a = 1) => new Color((float)c[0] / 255f, (float)c[1] / 255f, (float)c[2] / 255f, a);
        static double[] Hx(string h) { var c = Ui.Hex(h ?? "#cccccc"); return new double[] { c.r * 255, c.g * 255, c.b * 255 }; }
        static double[] Mix(double[] a, double[] b, double t) => new[] { a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t };
        static double Cl(double v, double a, double b) => v < a ? a : v > b ? b : v;

        /// <summary>中身の色（ブラウザ版 compCol）</summary>
        static Color CompCol(Dictionary<string, double> comp)
        {
            double r = 0, g = 0, b = 0, ws = 0;
            foreach (var kv in comp)
            {
                var I = Db.I(kv.Key); if (I == null) continue;
                double st = kv.Key == "water" ? .04 : kv.Key == "salt" || kv.Key == "sugar" ? .05 : (kv.Key == "oil" || kv.Key == "oliveoil") ? .25 : I.IsSeason ? 2.5 : 1;
                var c = Hx(I.liq ?? I.col); double w = kv.Value * st; r += c[0] * w; g += c[1] * w; b += c[2] * w; ws += w;
            }
            return ws > 0 ? Rgb(new[] { r / ws, g / ws, b / ws }) : Rgb(new double[] { 200, 200, 200 });
        }

        /// <summary>焼き色（ブラウザ版 brownCol）</summary>
        static double[] BrownCol(double[] c, double br, Piece p)
        {
            if (br <= .02) return c;
            bool light = new[] { "egg", "potato", "rice", "pasta", "onion", "cabbage", "chicken", "salmon", "pork", "negi", "garlic" }.Contains(p?.I?.look);
            double[] gold = light ? new double[] { 214, 156, 66 } : new double[] { 150, 88, 42 };
            double t1 = Cl(br / .6, 0, 1), t2 = Cl((br - .6) / .5, 0, 1), t3 = Cl((br - 1.1) / .45, 0, 1);
            var o = Mix(c, gold, t1 * .92); o = Mix(o, new double[] { 98, 54, 24 }, t2 * .85); o = Mix(o, new double[] { 34, 25, 20 }, t3 * .95);
            return o;
        }

        /// <summary>火の通ったピースを描く（上から見た面）。焼き色・火の通った色を形の上に重ねる（ブラウザ版 spriteDraw の tints）</summary>
        void DrawCooked(Piece p, Vector2 pc, float scale)
        {
            if (p.sushi != null) { DrawSushi(p, pc, scale); return; }
            if (DrawDough(p, pc, scale)) return;
            var I = p.I; var pr = Db.ProfOf(p.ing);
            float w = Mathf.Max(3, (float)p.fw * scale), h = Mathf.Max(3, (float)p.fh * scale);
            if (DrawRiceArt(p, pc, w, h)) return;
            var sp = Kitchen.PieceSprite(p);
            double br = p.brT;
            var tints = new List<Color>();
            if (sp != null && (sp.done || sp.egg)) { double lim = sp.egg ? .8 : 1.15; if (Math.Max(p.brB, p.brT) > lim) tints.Add(Rgb(new double[] { 35, 25, 18 }, (float)Cl((Math.Max(p.brB, p.brT) - lim) * .9, 0, .85))); }
            else
            {
                double mx = p.mxT;
                if (pr.meat && I?.ckCol != null) tints.Add(Rgb(Hx(I.ckCol), (float)(Cl((Math.Max(mx * .6 + p.maxCore * .4, p.maxCore) - 42) / 30, 0, 1) * .55)));   // 焼けた色は薄めに重ねて、肉の模様と輪郭を残す
                else if (I?.ckCol != null && p.soft > .1) tints.Add(Rgb(Hx(I.ckCol), (float)(Cl(p.soft, 0, 1) * .45)));
                if (p.look == "mix" && p.comp.ContainsKey("mince")) tints.Add(Rgb(new double[] { 138, 100, 80 }, (float)(Cl((Math.Max(mx, p.maxCore) - 50) / 30, 0, 1) * .75)));
                foreach (var k in new[] { "soy", "ketchup", "curry", "miso" }) if (p.comp.TryGetValue(k, out var gg) && gg > 0) tints.Add(Rgb(Hx(Db.I(k)?.liq ?? Db.I(k)?.col), (float)Cl(gg / p.w * (k == "soy" ? 6 : 3.5), 0, .5)));
                if (br > .05) tints.Add(Rgb(BrownCol(new double[] { 200, 160, 110 }, br, p), (float)Cl(br * .85, 0, .93)));
            }
            // 生卵 → 目玉焼き：白身が固まり始めたら、目玉焼きの絵をだんだん重ねる（ブラウザ版 eggFry）
            if (sp != null && sp.key == "n_egg_rawcrack" && Db.HasSpr(sp.key) && Db.HasSpr("n_medamayaki"))
            {
                float fr = (float)(Cl((p.mxB - 60) / 14, 0, 1) * Cl((p.maxCore - 25) / 37, 0, 1));
                if (fr > .01f)
                {
                    DrawSpr(sp, p, pc, w, h, false, false, 1.08f, null);
                    var o0 = GUI.color; GUI.color = new Color(o0.r, o0.g, o0.b, o0.a * fr);
                    DrawSpr(new Kitchen.Spr { key = "n_medamayaki", egg = true }, p, pc, w, h, false, false, 1.08f, null);
                    GUI.color = o0; return;
                }
            }
            if (sp != null && Db.HasSpr(sp.key))
            {
                float fm = sp.pile ? (sp.key != null && sp.key.StartsWith("u") ? 1.4f : 1.15f) : sp.clip ? 1 : 1.08f;
                bool straight = !p.pile && !sp.pile && !sp.clip && Math.Max(p.fw, p.fh) / Math.Max(1, Math.Min(p.fw, p.fh)) > 1.8 && (!p.cut || sp.src != null);
                bool longOpt = !p.cut && !p.pile && !sp.pile && !sp.clip && sp.src == null;
                if (DrawSpr(sp, p, pc, w, h, straight, longOpt, fm, tints)) return;
            }
            // 絵のないもの・液体：色のだ円
            var col = p.form == "liquid" ? CompCol(p.comp) : Ui.Hex(I?.col ?? "#cccccc");
            var cc = new double[] { col.r * 255, col.g * 255, col.b * 255 };
            foreach (var t in tints) cc = Mix(cc, new double[] { t.r * 255, t.g * 255, t.b * 255 }, t.a);
            Ellipse(pc + new Vector2(1, 3), w / 2, h / 2, new Color(0, 0, 0, .25f));
            Ellipse(pc, w / 2, h / 2, Rgb(cc));
        }

        // ---------------- フライパンをさわる ----------------
        Piece PanPieceAt(Vector2 px)
        {
            var mm = PanMM(px); var L = State.S.pan.pieces;
            double pad = Math.Max(4, 12 / ps);
            Piece best = null;
            foreach (var p in L.OrderBy(q => q.y))
                if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad) best = p;
            return best;
        }

        void PanInput()
        {
            if (KmBlock()) return;   // 「移す・する」の欄の上は調理台の操作にしない
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            var S = State.S;
            if (e.type == EventType.MouseDown && panR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = Now; ptrHit = PanPieceAt(e.mousePosition);
                ptrKind = ptrHit != null && ptrHit.form == "egg" ? "egg" : "stir"; stirLastAng = float.NaN;   // 食材の上からでも、なぞると炒める（中華鍋は振る）。上にすばやくなぞると裏返す（ユーザーの希望）
                if (ptrHit == null && PanMM(e.mousePosition).magnitude > 106) { ptrKind = "pantoss"; tossPath.Clear(); tossPath.Add((e.mousePosition, Now)); tossCoolY = float.NaN; tossN = 0; }   // ふちを持つ
                if (ptrHit != null) { var mm = PanMM(e.mousePosition); ptrOff = new Vector2((float)ptrHit.x - mm.x, (float)ptrHit.y - mm.y); }
                e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                var d = e.mousePosition - ptrLast;
                if ((e.mousePosition - ptrStart).magnitude > 8) ptrMoved = true;
                if (ptrKind == "panpiece" && ptrMoved)
                {
                    float dt0 = Now - ptrT0; float tdy = e.mousePosition.y - ptrStart.y;
                    if (!(dt0 < 350 && tdy < -20))
                    {
                        var mm = PanMM(e.mousePosition); var p = ptrHit; p.x = mm.x + ptrOff.x; p.y = mm.y + ptrOff.y;
                        double r = Math.Sqrt(p.x * p.x + p.y * p.y), R = 118 - Math.Min(p.fw, p.fh) / 3; if (r > R) { p.x *= R / r; p.y *= R / r; }
                    }
                }
                else if (ptrKind == "pantoss")
                {
                    var mp = e.mousePosition; float now = Now; panPull = Mathf.Clamp(mp.y - ptrStart.y, -24, 44) * .7f;
                    tossPath.Add((mp, now)); if (tossPath.Count > 200) tossPath.RemoveAt(0);
                    if (!float.IsNaN(tossCoolY) && (mp.y < tossCoolY - 18 || now - tossCoolT > 450)) tossCoolY = float.NaN;
                    if (float.IsNaN(tossCoolY))
                    {
                        var old = tossPath[tossPath.Count - 1]; for (int i = tossPath.Count - 1; i >= 0; i--) { if (now - tossPath[i].t > 160) break; old = tossPath[i]; }
                        float pull = mp.y - old.p.y;
                        if (pull >= 30) { Cook.Toss(Cl(pull / Math.Max(40, now - old.t) / 1.4, .25, 1.5)); S.LogStep("フライパンをあおる"); tossN++; tossCoolY = mp.y; tossCoolT = now; tossPath.Clear(); tossPath.Add((mp, now)); }
                    }
                }
                else if (ptrKind == "stir")
                {
                    float ang = Mathf.Atan2((e.mousePosition.y - panC.y) / PanKy, e.mousePosition.x - panC.x);
                    if (!float.IsNaN(stirLastAng))
                    {
                        float da = ang - stirLastAng; if (da > Mathf.PI) da -= 2 * Mathf.PI; if (da < -Mathf.PI) da += 2 * Mathf.PI;
                        double drev = Math.Abs(da) / (2 * Math.PI) * Cl((e.mousePosition - panC).magnitude / 30, 0, 1);
                        var m = Cook.PanStir(drev); if (m != null) Toast(m);
                    }
                    stirLastAng = ang;
                }
                ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0; ptrLast = e.mousePosition;
                if (ptrKind == "pantoss") { panPull = 0; if (tossN == 0 && ptrMoved) Toast("フライパンのふちを持って、手前にシュッとすばやく引くと、あおれます"); else if (tossN > 0) State.Save(); e.Use(); return; }
                if (ptrKind == "stir" && Cook.IsWok && dt < 380 && ptrStart.y - ptrLast.y > 40 && Mathf.Abs(ptrLast.x - ptrStart.x) < 80) { Cook.WokToss(); State.Save(); e.Use(); return; }
                if (!ptrMoved && dt < 450) { if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear(); }
                else if (ptrKind == "stir" && ptrHit != null && !Cook.IsWok && dt < 350 && ptrLast.y - ptrStart.y < -20) { var m = Cook.Flip(ptrHit); if (m != null) Toast(m); }
                else if (ptrKind == "egg")
                {
                    float dy = (ptrLast.y - ptrStart.y) / ps / PanKy; float sp = dy / Math.Max(1, dt);
                    if (dy > 15)
                    {
                        var r = Cook.CrackEgg(ptrHit, sp);
                        if (r == "weak") Toast("力が弱くてヒビが入らない。もう少し速くなぞる");
                        else { Snd.P("crack"); Toast(r == "shell" ? "強すぎて、殻が入ってしまいました！" : "きれいに割れた"); var p = ptrHit; p.fw = 100; p.fh = 92; p.dims = new double[] { 100, 92, 9 }; S.AddXP("knife", 1); }
                    }
                }
                else if (ptrKind == "panpiece")
                {
                    float dy = ptrLast.y - ptrStart.y;
                    if (dt < 350 && dy < -20) { var m = Cook.Flip(ptrHit); if (m != null) Toast(m); }
                }
                State.Save(); e.Use();
            }
        }
    }
}
