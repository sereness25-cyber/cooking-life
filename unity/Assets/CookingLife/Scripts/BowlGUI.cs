// ボウルの画面（ブラウザ版のキッチンの「ボウル」と同じ遊び方）
//  円を描いてなぞる：混ぜる　　速く回す：泡立てる　　左右に往復：こねる　　殻つき卵を下へなぞる：割る　　タップ：選ぶ
//  牛乳・生クリーム・しょうゆなどは「調味料」から入れる（ボウルの底にたまり、混ぜると一つになる）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        Rect bowlR; float bws = 1; Vector2 bowlC;
        Vector2 stirLastDir; float stirLastT; float stirFx; float stirAngFx;

        List<Piece> BowlSelected() => State.S.bowl.pieces.Where(p => sel.Contains(p.id)).ToList();
        Vector2 BowlPx(double x, double y) => new Vector2(bowlC.x + (float)x * bws, bowlC.y + (float)y * bws);
        Vector2 BowlMM(Vector2 px) => (px - bowlC) / bws;

        void BowlGUI(float x, float y, float w)
        {
            var S = State.S; var B = S.bowl;
            sel.RemoveWhere(id => !B.pieces.Any(p => p.id == id));
            y += BowlStatusGUI(x, y, w);   // 今のボウルの様子・できるもの一覧
            float areaH = Ui.H * .36f;
            bws = Mathf.Min(Ui.W - 16, areaH) / 2 / 142f;
            bowlR = new Rect(0, y, Ui.W, areaH);
            bowlC = bowlR.center;
            BowlDraw();
            BowlInput();
            y = bowlR.yMax + 6;
            var ss = BowlSelected();
            float selH = 124;
            var sr = new Rect(x, y, w, selH);
            if (ss.Count == 0) { Ui.Box(sr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f); Ui.Text(sr, B.pieces.Count == 0 && B.pool.w <= 0 ? "下の「食材」から入れよう（切った食材は、まな板の「移す」から）\n牛乳・しょうゆなどは「調味料」から入れます" : "食材をタップすると、ここに情報とできることが出ます", 13, Ui.Muted, TextAnchor.MiddleCenter); }
            else { kmAt = sr; BowlSelPanel(bowlR, ss); }   // 選んだ食材の「移す・する」は調理台のすぐ下に出す（調理台の食材が隠れないように）
            y += ss.Count == 0 ? selH + 8 : kmUsedH + 8;
            var mix = B.pieces.FirstOrDefault(p => p.look == "mix");
            float b3 = (w - 18) / 4;   // 4つめは「完成！」（Complete.cs）
            IngSeaBtns(new Rect(x, y, b3, 48), "bowl");
            if (Ui.Button(new Rect(x + b3 + 6, y, b3, 48), B.pieces.Count > 0 && sel.Count == B.pieces.Count ? "選択を解除" : "全選択", 14, false, B.pieces.Count > 0))
            { if (sel.Count == B.pieces.Count) sel.Clear(); else foreach (var p in B.pieces) sel.Add(p.id); }
            if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 48), "分割して成形", 14, false, mix != null && mix.form == "paste")) ShapeSheet(mix);
            CmpBtn(new Rect(x + (b3 + 6) * 3, y, b3, 48), "bowl", B.pieces.Count > 0 || B.pool.w > 2);
            y += 54;
            if (mix != null && B.pieces.Count == 1 && mix.comp.Keys.All(c => Db.I(c)?.IsSeason ?? false))
            { if (Ui.Button(new Rect(x, y, w, 40), "オリジナル調味料として保存", 14, true)) SaveSauceSheet(mix); y += 46; }
            if (B.pool.w > .5 && B.pieces.Any(p => p.ing == "kome") && B.pool.comp.Keys.All(k => k == "water"))
            {
                var rk = B.pieces.First(p => p.ing == "kome");
                Ui.Text(new Rect(x, y, w - 130, 36), rk.rinseDone ? $"米：研ぎ終わり（{Math.Min(3, rk.rinsed):0.0}/3）・{Cook.RinseWord(rk.rinsed)}" : rk.rinsed > 4.5 ? "米：研ぎすぎです。米が割れてきたので、研ぎ汁を捨てよう" : $"米：研ぎ {Math.Min(3, rk.rinsed):0.0}/3（円を描くと研げる）", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + w - 124, y, 124, 36), "研ぎ汁を捨てる", 12)) { B.pool = new Pool(); foreach (var q in B.pieces) if (q.ing == "kome" && q.rinsed > 0) q.rinseDone = true; State.Save(); Toast("研ぎ汁を捨てました。" + Cook.RinseWord(B.pieces.FirstOrDefault(q => q.ing == "kome")?.rinsed ?? 0)); }
            }
            else if (B.pool.w > .5)
            { Ui.Text(new Rect(x, y, w, 20), $"底にたまっている液体 {Math.Round(B.pool.w, 1)}g（混ぜると一つになる）", 12, Ui.Muted, TextAnchor.MiddleCenter, false); y += 24; }
            // パン・お菓子（ブラウザ版 bowlExtraActions）
            bool yeast = B.pieces.Any(p => p.comp.ContainsKey("yeast") && p.comp["yeast"] > 0);
            bool moldOk = mix != null && (mix.comp.ContainsKey("egg") || mix.comp.ContainsKey("milk") || ((mix.comp.TryGetValue("bflour", out var bf) ? bf : 0) + (mix.comp.TryGetValue("flour", out var fl) ? fl : 0) > mix.w * .22 && !mix.comp.ContainsKey("mince")));
            var shari = B.pieces.FirstOrDefault(p => SushiCook.ShariOK(p));
            if (B.pieces.Any(p => p.ing == "rice"))
            {
                if (shari != null) Ui.Text(new Rect(x, y, w - 170, 40), $"シャリ {Math.Round(shari.core)}℃" + (State.S.SpecLv("shari") >= 2 ? $"・酢 {shari.comp["vinegar"] / shari.w * 100:0.0}%（適正5〜13%）" : "") + (shari.mash > 1 ? "・混ぜすぎ" : ""), 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + w - 164, y, 164, 40), "うちわであおぐ", 13)) { SushiCook.Fan(); State.Save(); SuNote("うちわであおいだ（シャリが冷めて、ツヤが出ます）"); }
                y += 46;
            }
            if (Soak.CanMarinate(B))   // ボウルのタレに食材を漬ける（ユーザーの希望）
            { if (Ui.Button(new Rect(x, y, w, 40), "漬け込む", 14, true)) MarinateSheet(); y += 46; }
            y += RcButtons(x, y, w, "bowl");   // 炊飯器へ・炊飯器から盛る
            if (yeast || moldOk)
            {
                float b2 = (w - 6) / 2;
                if (yeast && Ui.Button(new Rect(x, y, b2, 40), "発酵を待つ（30分）", 13)) FastForward(1800);
                if (yeast && Tab(new Rect(x + b2 + 6, y, b2, 40), B.proofer ? "発酵器から出す" : "発酵器に入れる", B.proofer, 13))
                {
                    if (!State.S.layoutOwned.Contains("proofer")) Toast("発酵器がありません（「設備の拡張」で買えます）");
                    else { B.proofer = !B.proofer; State.Save(); Toast(B.proofer ? "発酵器に入れた（35℃）" : "発酵器から出した"); }
                }
                if (yeast) y += 46;
                if (moldOk && Ui.Button(new Rect(x + (yeast ? 0 : b2 + 6), y, b2, 40), "型に入れる", 13))
                {
                    double d = Math.Max(90, Math.Min(220, Math.Sqrt(mix.w * 1000 / 35 / Math.PI) * 2)); mix.dims = new[] { d, d, 35 }; mix.fw = mix.fh = d; mix.shaped = true;
                    mix.name = "型に入れた" + Kitchen.PieceName(mix); State.Save(); Toast("型に流し入れた");
                }
            }
        }

        void MarinateSheet()
        {
            var B = State.S.bowl; var names = string.Join("・", B.pieces.Where(Soak.Target).Select(Kitchen.PieceName).Distinct());
            Sheet("漬け込む", r =>
            {
                float x = r.x, y = r.y, w = r.width;
                string t = $"{names}をタレに漬けます。長く漬けるほど、タレがついて味が染みます。薄く切った食材ほど早く染みます。\n選んだ時間だけ、ゲームの時間が進みます。";
                float th = Ui.TextH(t, w, 13); Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 10;
                var opts = new[] { (600, "10分"), (1800, "30分"), (3600, "1時間"), (10800, "3時間") }; float bw = (w - 8) / 2;
                for (int i = 0; i < opts.Length; i++)
                {
                    var (sec, lab) = opts[i];
                    if (Ui.Button(new Rect(x + (i % 2) * (bw + 8), y + (i / 2) * 50, bw, 44), lab, 15))
                    {
                        CloseSheet(); var tg = Soak.Marinate(State.S.bowl, sec); FastForward(sec);
                        State.S.LogStep($"{string.Join("・", tg.Select(Kitchen.PieceName).Distinct())}を{(sec >= 3600 ? sec / 3600 + "時間" : sec / 60 + "分")}漬け込む");
                        sel.Clear(); foreach (var p in tg) sel.Add(p.id); State.Save();
                    }
                }
                return y + 100 - r.y;
            });
        }

        /// <summary>時間を進める（ブラウザ版 fastForward）。火にかけている設備もその分進む</summary>
        void FastForward(double sec)
        {
            var S = State.S; bool hot = S.pan.heat > 0 || S.pot.heat > 0 || S.oven.on;
            for (double t = 0; t < sec; t += 2) Cook.Simulate(2);
            Toast($"{Math.Round(sec / 60)}分経過{(hot ? "（加熱中の設備もその分進みました）" : "")}"); State.Save();
        }

        void BowlSelPanel(Rect r, List<Piece> ss)
        {
            var S = State.S; var p = ss[0]; string info;
            if (ss.Count == 1)
            {
                info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g" + (p.pile ? $"  {p.n:N0}個" : "");
                var tags = new List<string>();
                if (p.look == "mix") tags.Add($"混ざり具合 {Math.Round(p.uni * 100)}%");
                if (p.look == "mix" && p.form == "liquid" && p.air > .02) tags.Add($"泡立ち {Math.Round(p.air * 100)}%");
                if (p.look == "mix" && p.form == "paste" && !p.shaped) tags.Add($"粘り {Math.Round(Math.Min(2, p.elastic) * 50)}%");
                if (p.shaped) tags.Add("成形済み");
                double mixed = p.hist.TryGetValue("mix", out var hm) ? hm : 0;
                if (p.look != "mix" && mixed > 0) tags.Add("下味がついた");
                if (p.shell > 0) tags.Add("<color=#e45a3d>殻混入</color>");
                if (tags.Count > 0) info += "\n" + string.Join("・", tags);
            }
            else info = $"<b>{ss.Count}品を選択</b>  {Math.Round(ss.Sum(q => q.w), 1)}g";
            var acts = new List<(string label, Action act)>
            {
                ("→フライパン", () => { foreach (var q in ss) { S.bowl.pieces.Remove(q); q.rot = 0; Cook.AddToPanAny(q); } sel.Clear(); Toast("フライパンへ移した" + (S.pan.heat == 0 ? "（火はまだついていません）" : "")); }),
            };
            if (ss.Count >= 2 && ss.All(q => q.ing == p.ing && q.look != "mix")) acts.Add(("まとめる", () => { var g = Kitchen.Gather(ss, S.bowl.pieces); sel.Clear(); if (g != null) sel.Add(g.id); }));
            if (ss.Count == 1 && p.look == "mix" && Cook.IsDough(p) && !p.sheet) acts.Add(("生地を伸ばす", () => DuNote(DumpCook.RollDough(p))));
            if (ss.Any(q => q.wrap) && ss.Any(q => !q.wrap)) acts.Add(("包む", () => DumpSheet("bowl", ss)));
            acts.Add(("→鍋", () => { foreach (var q in ss) { S.bowl.pieces.Remove(q); q.rot = 0; Cook.AddToPot(q); } sel.Clear(); Toast("鍋へ移した"); }));
            acts.Add(("→寿司台", () => { foreach (var q in ss) { S.bowl.pieces.Remove(q); q.rot = 0; SushiCook.AddToSushi(q); } sel.Clear(); Toast("寿司台へ移した"); }));
            acts.Add(("→オーブン", () => { string w0 = null; foreach (var q in ss) { S.bowl.pieces.Remove(q); q.rot = 0; w0 = Cook.AddToOven(q) ?? w0; } sel.Clear(); Toast(w0 ?? "オーブンへ移した"); }));
            acts.Add(("→皿", () => { foreach (var q in ss) { S.bowl.pieces.Remove(q); Cook.AddToPlate(q); } GoPlate("皿へ移した"); }));
            acts.Add(("→まな板", () => {
                var bad = ss.Where(q => q.form == "liquid").ToList();
                if (bad.Count > 0) Toast("液体はまな板に置けません");
                foreach (var q in ss.Except(bad)) { S.bowl.pieces.Remove(q); q.rot = 0; q.x = (Kitchen.Rng.NextDouble() - .5) * 200; q.y = (Kitchen.Rng.NextDouble() - .5) * 120; S.board.Add(q); }
                sel.Clear();
            }));
            acts.Add(("捨てる", () => Ask($"{(ss.Count == 1 ? Kitchen.PieceName(p) : ss.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss) S.bowl.pieces.Remove(q); S.waste += ss.Count; sel.Clear(); State.Save(); Toast($"{ss.Count}品を捨てた"); })));
            KmDraw(r, ss.Count, info, KmL(acts));
        }

        /// <summary>ボウルの調味料だけの混ぜ物に名前をつけて、調味料として在庫に入れる（ブラウザ版 saveSauceModal）</summary>
        void SaveSauceSheet(Piece m)
        {
            string nm = "特製だれ";
            Sheet("オリジナル調味料として保存", a =>
            {
                var S = State.S; float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 22), $"{Math.Round(m.w, 1)}g。保存すると調味料から使えます。", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28;
                nm = Field(new Rect(x, y, w, 42), nm, "名前"); y += 50;
                float hw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, hw, 46), "やめる", 15)) CloseSheet();
                if (Ui.Button(new Rect(x + hw + 8, y, hw, 46), "保存", 15, true) && S.bowl.pieces.Contains(m) && m.w > 0)
                {
                    string name = string.IsNullOrWhiteSpace(nm) ? "特製だれ" : nm.Trim();
                    string id = "c_" + S.day + "_" + (++S.uidc);
                    var v = Eval.TasteVec(m).Select(t => t / m.w).ToArray();
                    var col = Cook.CompColD(m.comp); string hex = "#" + string.Concat(col.Select(c => ((int)Math.Round(Math.Max(0, Math.Min(255, c)), MidpointRounding.AwayFromZero)).ToString("x2")));
                    var c0 = new CustomIng { id = id, baseId = "soy", name = name, taste = v, sauceCol = hex, water = m.w > 0 ? m.water0 * m.moist / m.w : .5, shelf = 21 };
                    S.custom.Add(c0); Db.AddCustom(c0); S.InvAdd(id, m.w, 3, 100, "fridge"); S.bowl.pieces.Clear(); sel.Clear();
                    CloseSheet(); State.Save(); Toast($"「{name}」を保存した");
                }
                return y + 54;
            });
        }
        void ShapeSheet(Piece m)
        {
            float n = 2; bool dent = true;
            Sheet($"{Kitchen.PieceName(m)}を成形", area =>
            {
                float x = area.x, w = area.width, y = 0;
                Ui.Text(new Rect(x, y, w, 24), $"{Math.Round(m.w, 1)}g を何個に分けますか？", 14, Ui.Muted); y += 30;
                n = Mathf.Round(GUI.HorizontalSlider(new Rect(x, y + 10, w, 30), n, 1, 8)); y += 40;
                Ui.Text(new Rect(x, y, w, 40), $"{n}個（各{Math.Round(m.w / n)}g）", 24, Ui.Gold2, TextAnchor.MiddleCenter, false); y += 46;
                if (Tab(new Rect(x, y, w, 40), dent ? "真ん中をくぼませる（中まで均一に火が通ります）：する" : "中央をくぼませる：しない", dent, 13)) dent = !dent;
                y += 50;
                if (Ui.Button(new Rect(x, y, w, 52), "成形する", 18, true)) { Cook.Shape(m, (int)n, dent); sel.Clear(); State.Save(); CloseSheet(); Toast($"{(int)n}個に成形した"); }
                return y + 58;
            });
        }

        void BowlDraw()
        {
            var B = State.S.bowl;
            var wood = Img.Get("kitchen", "k_wood");
            if (wood != null) GUI.DrawTextureWithTexCoords(bowlR, wood, new Rect(0, 0, 1, bowlR.height / bowlR.width * wood.width / wood.height));
            else Ui.Fill(bowlR, Ui.Hex("#3a2416"));
            var im = Img.Get("kitchen", "o_bowl");
            float bw = 2 * 140 * bws;
            if (im != null)
            {
                float bh = bw * im.height / im.width; var dst = new Rect(bowlC.x - bw / 2, bowlC.y - bh / 2, bw, bh);
                var o = GUI.color; GUI.color = new Color(0, 0, 0, .4f); GUI.DrawTexture(new Rect(dst.x, dst.y + 8, dst.width, dst.height), im); GUI.color = o;
                GUI.DrawTexture(dst, im);
            }
            else Ellipse(bowlC, bw / 2, bw / 2, Ui.Hex("#b9b2aa"));
            if (B.pool.w > .5)
            {
                var c = CompCol(B.pool.comp); c.a = .65f; float r = Mathf.Clamp(Mathf.Sqrt((float)B.pool.w) * 6, 10, 90) * bws;
                Ellipse(bowlC, r, r * .9f, c);
            }
            foreach (var p in B.pieces) if (p.form == "liquid" && p.look == "mix") { double r = Cl(30 + Math.Sqrt(p.w) * 6, 30, 104); p.fw = p.fh = r * 2; p.x = 0; p.y = 0; }
            // ご飯はボウルいっぱいの絵で（量で大きさが変わる。ブラウザ版 mockui.js と同じ）
            var riceTex = Img.Spr("ub_rice"); var rice = riceTex != null ? B.pieces.Where(p => p.ing == "rice" && p.form != "liquid").ToList() : new List<Piece>();
            if (rice.Count > 0)
            {
                double W = rice.Sum(p => p.w); float r = (float)Cl(45 + Math.Sqrt(W) * 3.4, 55, 108);
                foreach (var p in rice) { p.x = 0; p.y = 0; p.fw = p.fh = r * 2; }
                float rw = r * 2 * bws, rh = rw * riceTex.height / riceTex.width;
                GUI.DrawTexture(new Rect(bowlC.x - rw / 2, bowlC.y - rh / 2, rw, rh), riceTex, ScaleMode.StretchToFill, true);
            }
            foreach (var p in B.pieces)
            {
                var pc = BowlPx(p.x, p.y);
                if (rice.Contains(p)) { }
                else if (p.form == "liquid" && p.look == "mix")
                {
                    // 混ぜた液体：色のだ円（混ざり切っていないと、まだらに見える）
                    var col = CompCol(p.comp); float rr = (float)p.fw / 2 * bws;
                    double Cg(string k) => p.comp.TryGetValue(k, out var v) ? v : 0;
                    double fl = Cg("flour") + Cg("bflour") + Cg("katakuri");
                    var eggTex = fl / p.w <= .12 && (Cg("egg") / p.w > .35 || (Cg("egg") / p.w > .2 && Cg("milk") > 0)) ? Img.Spr("m_egg_top") : null;
                    if (eggTex != null)
                    {
                        // 溶き卵・プリン液：真上から見た溶き卵の絵（ブラウザ版 drawLiquidTex の m_egg_top）
                        GUI.DrawTexture(new Rect(pc.x - rr, pc.y - rr * .95f, rr * 2, rr * 1.9f), eggTex, ScaleMode.StretchToFill, true);
                        if (Cg("milk") > 0) Ellipse(pc, rr, rr * .95f, new Color(col.r, col.g, col.b, .3f));
                    }
                    else Ellipse(pc, rr, rr * .95f, col);
                    if (p.air > .05) Ellipse(pc + new Vector2(-rr * .2f, -rr * .25f), rr * .55f, rr * .4f, new Color(1, 1, 1, (float)p.air * .35f));
                    if (p.uni < .9) for (int i = 0; i < 5; i++) { float a = i * 1.26f + p.id; Ellipse(pc + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * rr * .45f, rr * .22f, rr * .16f, new Color(1, 1, 1, (float)(1 - p.uni) * .25f)); }
                }
                else DrawCooked(p, pc, bws);
                if (sel.Contains(p.id))
                {
                    float w = (float)p.fw * bws + 10, h = (float)p.fh * bws + 10; SelMark(pc, w, h, p);
                }
            }
            // 混ぜている手の動き（白い弧）
            if (stirFx > 0)
            {
                for (int i = 0; i < 10; i++)
                {
                    float a = stirAngFx + i * .22f; var pt = bowlC + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * 60 * bws;
                    Ellipse(pt, 3, 3, new Color(1, 1, 1, stirFx * .4f * (1 - i / 10f)));
                }
                if (Event.current.type == EventType.Repaint) stirFx = Mathf.Max(0, stirFx - Time.deltaTime * 2);
            }
        }

        Piece BowlPieceAt(Vector2 px)
        {
            var mm = BowlMM(px); var L = State.S.bowl.pieces; double pad = Math.Max(4, 12 / bws);
            for (int i = L.Count - 1; i >= 0; i--) { var p = L[i]; if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad) return p; }
            return null;
        }

        void BowlInput()
        {
            if (KmBlock()) return;   // 「移す・する」の欄の上は調理台の操作にしない
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            var S = State.S;
            if (e.type == EventType.MouseDown && bowlR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = stirLastT = Now; ptrHit = BowlPieceAt(e.mousePosition);
                ptrKind = ptrHit != null && ptrHit.form == "egg" ? "egg" : "stir"; stirLastAng = float.NaN; stirLastDir = Vector2.zero;
                e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                var d = e.mousePosition - ptrLast; float now = Now;
                if ((e.mousePosition - ptrStart).magnitude > 8) ptrMoved = true;
                if (ptrKind == "stir" && ptrMoved)
                {
                    float ang = Mathf.Atan2(e.mousePosition.y - bowlC.y, e.mousePosition.x - bowlC.x);
                    if (!float.IsNaN(stirLastAng))
                    {
                        float da = ang - stirLastAng; if (da > Mathf.PI) da -= 2 * Mathf.PI; if (da < -Mathf.PI) da += 2 * Mathf.PI;
                        double drev = Math.Abs(da) / (2 * Math.PI) * Cl((e.mousePosition - bowlC).magnitude / 30, 0, 1);
                        double sp = d.magnitude / Math.Max(1, now - stirLastT) / bws;
                        bool kn = false;
                        if (stirLastDir != Vector2.zero && d.magnitude > 2 && Vector2.Dot(d, stirLastDir) < -2) kn = true;
                        if (d.magnitude > 2) stirLastDir = d;
                        stirFx = 1; stirAngFx = ang;
                        var m = Cook.BowlMix(drev, sp, kn); if (m != null) Toast(m);
                    }
                    stirLastAng = ang;
                }
                stirLastT = now; ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0; ptrLast = e.mousePosition;
                if (!ptrMoved && dt < 450) { if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear(); }
                else if (ptrKind == "egg")
                {
                    float dy = (ptrLast.y - ptrStart.y) / bws; float sp = dy / Math.Max(1, dt);
                    if (dy > 15)
                    {
                        var r = Cook.CrackEgg(ptrHit, sp);
                        if (r == "weak") Toast("力が弱くてヒビが入らない。もう少し速くなぞる");
                        else { Snd.P("crack"); Toast(r == "shell" ? "強すぎて、殻が入ってしまいました！" : "きれいに割れた"); S.AddXP("knife", 1); }
                    }
                }
                State.Save(); e.Use();
            }
        }
    }
}
