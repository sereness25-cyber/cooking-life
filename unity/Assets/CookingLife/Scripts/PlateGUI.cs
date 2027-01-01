// 盛り付けの画面（ブラウザ版のキッチンの「盛り付け」と同じ遊び方）
//  配置：食材をつかんで動かす・タップで選ぶ（平皿は汁だまりもつかんで動かせる）
//  ソース：皿の上をなぞると、えらんだソース（フライパンの煮汁・鍋の汁・ボウルのたれ・ケチャップ…）で線を描く
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        Rect plateR; float ls = 1; Vector2 plateC;
        string plateMode = "move"; string pipeSrcId; bool curPipe; string sauceSrcId; Sauce curSauce; Cook.SauceSrc curSrc; double sauceUsed;

        List<Piece> PlateSelected() => State.S.plate.pieces.Where(p => sel.Contains(p.id)).ToList();
        Vector2 PlatePx(double x, double y) => new Vector2(plateC.x + (float)x * ls, plateC.y + (float)y * ls);
        Vector2 PlateMM(Vector2 px) => (px - plateC) / ls;
        static readonly (string id, string name)[] PlateTypes = { ("flat", "平皿"), ("deep", "深皿"), ("bowl", "茶碗"), ("don", "どんぶり") };

        /// <summary>ほかの場所から皿へ移したあと、盛り付けへ切りかえる</summary>
        void GoPlate(string msg) { station = "plate"; sel.Clear(); ptrOn = false; State.Save(); Toast(msg); }

        void PlateGUI(float x, float y, float w)
        {
            var S = State.S; var L = S.plate;
            sel.RemoveWhere(id => !L.pieces.Any(p => p.id == id));
            // 皿の種類
            float t3 = 70;
            for (int i = 0; i < PlateTypes.Length; i++)
                if (Tab(new Rect(x + i * (t3 + 4), y, t3, 34), PlateTypes[i].name, L.type == PlateTypes[i].id, 14)) { L.type = PlateTypes[i].id; State.Save(); }
            double W = L.pieces.Sum(p => p.w) + L.pool.w + (L.sauceP?.w ?? 0);
            Ui.Text(new Rect(x + 3 * (t3 + 4) + 4, y, w - 3 * (t3 + 4) - 4, 34), W > 0 ? $"{Math.Round(W)}g・{Math.Round(Cook.DishTemp(L))}℃" : "空", 15, Ui.Gold2, TextAnchor.MiddleRight);
            y += 40;
            // 配置／ソース
            if (Tab(new Rect(x, y, 80, 34), "配置", plateMode == "move", 14)) plateMode = "move";
            if (Tab(new Rect(x + 84, y, 80, 34), "ソース", plateMode == "sauce", 14)) plateMode = "sauce";
            bool dz = Dessert.On; if (!dz && plateMode == "pipe") plateMode = "move";
            float lx = 170;
            if (dz) { lx = 254; if (Tab(new Rect(x + 168, y, 80, 34), "絞る", plateMode == "pipe", 14)) plateMode = "pipe"; }
            if (plateMode == "pipe")
            {
                var ps = Dessert.PipeSources(); var src = ps.FirstOrDefault(q => q.id == pipeSrcId) ?? ps.FirstOrDefault();
                string lab = src != null ? "絞る：" + Db.I(src.inv).name : "絞るものがありません";
                if (Ui.Button(new Rect(x + lx, y, w - lx, 34), lab + (ps.Count > 1 ? "（切りかえ）" : ""), 11, false, ps.Count > 1) && ps.Count > 1)
                { int i = ps.IndexOf(src); pipeSrcId = ps[(i + 1) % ps.Count].id; }
                else if (src != null) pipeSrcId = src.id;
            }
            else if (plateMode == "sauce")
            {
                var srcs = Cook.SauceSources(); var src = srcs.FirstOrDefault(q => q.id == sauceSrcId) ?? srcs.FirstOrDefault();
                string lab = src != null ? src.name : "ソースになるものがありません";
                if (Ui.Button(new Rect(x + lx, y, w - lx, 34), lab + (srcs.Count > 1 ? "（タップで切りかえ）" : ""), 11, false, srcs.Count > 1) && srcs.Count > 1)
                { int i = srcs.IndexOf(src); sauceSrcId = srcs[(i + 1) % srcs.Count].id; }
                else if (src != null) sauceSrcId = src.id;
            }
            else Ui.Text(new Rect(x + lx, y, w - lx, 34), L.type == "flat" && L.pool.w > 1 ? "食材や汁だまりをなぞって動かす" : "なぞって動かす・タップで選ぶ", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            y += 40;
            float areaH = Ui.H * .36f;
            ls = Mathf.Min(Ui.W - 16, areaH) / 2 / 148f;
            plateR = new Rect(0, y, Ui.W, areaH);
            plateC = plateR.center;
            PlateDraw();
            PlateInput();
            y = plateR.yMax + 6;
            var ss = PlateSelected();
            float selH = 100;
            var sr = new Rect(x, y, w, selH);
            if (ss.Count == 0) { Ui.Box(sr, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f); Ui.Text(RtCan() ? new Rect(sr.x + 8, sr.y, sr.width - 166, sr.height) : sr, L.pieces.Count == 0 && L.pool.w <= 1 ? "フライパン・鍋の「皿に盛る」や、各場所の「移す」の「皿」で盛り付けます" : "食材をタップすると、回す・まとめるなどができます", 13, Ui.Muted, TextAnchor.MiddleCenter);
                if (RtCan()) { var rb = new Rect(sr.xMax - 150, sr.y + 8, 140, 40); TutMark("onrice", rb); if (Ui.Button(rb, "ご飯にのせる", 14, true)) RtOnRice(); } }
            else { kmAt = sr; PlateSelPanel(plateR, ss); }   // 選んだ食材の「移す・する」は調理台のすぐ下に出す（調理台の食材が隠れないように）
            y += ss.Count == 0 ? selH + 8 : kmUsedH + 8;
            y += RcButtons(x, y, w, "plate");   // 炊飯器から盛る
            float b3 = (w - 12) / 3;
            IngSeaBtns(new Rect(x, y, b3, 50), "plate");
            if (Ui.Button(new Rect(x + b3 + 6, y, b3, 50), "皿を空にする", 14, false, L.pieces.Count > 0 || L.pool.w > 0 || L.sauces.Count > 0))
                Ask("皿の料理を捨てますか？", "捨てる", () => { var t = L.type; S.waste += L.pieces.Count; S.plate = new PlateState { type = t }; sel.Clear(); State.Save(); Toast("皿を空にした"); });
            TutMark("finish", new Rect(x + (b3 + 6) * 2, y, b3, 50));
            {   // 完成させる前は「完成！」、完成させたあとは「提供する」（Complete.cs）。C-1グランプリは、いままでどおり
                var fr = new Rect(x + (b3 + 6) * 2, y, b3, 50); bool hasP = L.pieces.Count > 0 || L.pool.w > 2;
                if (C1.On) { if (Ui.Button(fr, "完成！", 18, true, hasP)) FinishDish(); }
                else if (Cook.IsPlateDone(L)) { string lb = $"提供する（{L.done.name}）"; if (Ui.Button(fr, lb, FitFont(lb, b3 - 10, 16), true)) FinishDish(); }
                else if (Ui.Button(fr, "完成！", 18, true, hasP)) CompleteAt("plate");
            }
            if (dz)
            {   // デザート台：のせる・ふる
                float b4 = (w - 12) / 3;
                if (Ui.Button(new Rect(x, y + 56, b4, 38), "のせる", 14)) DzTopSheet();
                if (Ui.Button(new Rect(x + b4 + 6, y + 56, b4, 38), "粉をふる", 14)) DzDustSheet();
                if (Ui.Button(new Rect(x + (b4 + 6) * 2, y + 56, b4, 38), "お手本", 13)) TemplateSheet();
            }
            else if (Ui.Button(new Rect(x, y + 56, w, 38), "盛り付けのお手本（今の並べ方を保存して、あとで同じに並べられます）", 13)) TemplateSheet();
        }
        /// <summary>デザート台：果物などを1つのせる（ブラウザ版 dzTopSheet）</summary>
        void DzTopSheet()
        {
            var L = Dessert.Tops();
            Sheet("のせる（デザート台）", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width;
                Ui.Text(new Rect(x, y, w, 24), "皿の料理の上に、果物などを1つのせます。", 13, Ui.Muted); y += 30;
                if (L.Count == 0) { Ui.Text(new Rect(x, y, w, 44), "のせられる果物がありません（いちご・バナナ・栗の甘露煮など）", 13, Ui.Muted); y += 48; }
                foreach (var I in L)
                {
                    var b = new Rect(x, y, w, 50);
                    if (Ui.Button(b, $"{I.name}（在庫 {Math.Round(State.S.InvAmt(I.id))}{I.unit}）", 15)) { var m = Dessert.Top(I.id); CloseSheet(); State.Save(); if (m != null) Toast(m); }
                    y += 56;
                }
                return y - rr.y + 8;
            });
        }
        /// <summary>デザート台：粉をふる（ブラウザ版 dzDustSheet）</summary>
        void DzDustSheet()
        {
            Sheet("ふる（デザート台）", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width;
                Ui.Text(new Rect(x, y, w, 24), "皿の上に、茶こしで粉をふります（1g）。", 13, Ui.Muted); y += 30;
                foreach (var d in Dessert.Dust)
                {
                    double have = State.S.InvAmt(d.id);
                    if (Ui.Button(new Rect(x, y, w, 50), $"{d.name}（{(have >= .5 ? "在庫 " + Math.Round(have) + "g" : "在庫なし")}）", 15, false, have >= .5)) { var m = Dessert.DustOn(d.id, d.col); CloseSheet(); State.Save(); Toast(m); }
                    y += 56;
                }
                return y - rr.y + 8;
            });
        }
        /// <summary>盛り付けの配置を保存・適用する（ブラウザ版 templateModal）</summary>
        void TemplateSheet()
        {
            string nm = $"配置{State.S.templates.Count + 1}";
            Sheet("盛り付けのお手本", a =>
            {
                var S = State.S; var L = S.plate; float x = a.x, w = a.width, y = 0;
                string note = "今の盛り付けをお手本として保存できます。保存したお手本を使うと、同じ食材を同じ場所に並べなおします。";
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 6;
                var TN = new Dictionary<string, string> { { "flat", "平皿" }, { "deep", "深皿" }, { "bowl", "茶碗" }, { "don", "どんぶり" } };
                if (S.templates.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "まだありません", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30; }
                for (int i = 0; i < S.templates.Count; i++)
                {
                    var t = S.templates[i];
                    Ui.Text(new Rect(x, y, w - 170, 22), t.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x, y + 22, w - 170, 18), $"{t.items.Count}要素・{(TN.TryGetValue(t.type ?? "", out var tn) ? tn : t.type)}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(x + w - 164, y + 2, 80, 38), "使う", 13, true))
                    {
                        L.type = t.type; var used = new HashSet<int>();
                        foreach (var it in t.items) { var p = L.pieces.FirstOrDefault(q => q.ing == it.ing && !used.Contains(q.id)); if (p != null) { used.Add(p.id); p.x = it.x; p.y = it.y; p.rot = it.rot; } }
                        CloseSheet(); State.Save(); Toast("お手本どおりに並べなおしました");
                    }
                    var del = t; if (Ui.Button(new Rect(x + w - 80, y + 2, 80, 38), "削除", 13)) { S.templates.Remove(del); State.Save(); }
                    y += 48;
                }
                y += 4; nm = Field(new Rect(x, y, w - 128, 42), nm, "名前"); 
                if (Ui.Button(new Rect(x + w - 120, y, 120, 42), "今の並べ方を保存", 13, true, L.pieces.Count > 0))
                {
                    S.templates.Add(new PlateTpl { name = string.IsNullOrEmpty(nm) ? "配置" : nm, type = L.type, items = L.pieces.Select(p => new TplItem { ing = p.ing, x = p.x, y = p.y, rot = p.rot }).ToList(), sauces = L.sauces.Select(sc => new TplSauce { w = sc.w, pts = sc.pts.Select(q => (double[])q.Clone()).ToList() }).ToList() });
                    CloseSheet(); State.Save(); Toast("お手本を保存した");
                }
                y += 50; if (Ui.Button(new Rect(x, y, w, 44), "閉じる", 15)) CloseSheet();
                return y + 52;
            });
        }

        void PlateSelPanel(Rect r, List<Piece> ss)
        {
            var S = State.S; var p = ss[0]; string info;
            if (ss.Count == 1) info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g  <color=#f2b552>{Cook.DoneText(p)}</color>  {Math.Round(p.core)}℃";
            else info = $"<b>{ss.Count}品を選択</b>  {Math.Round(ss.Sum(q => q.w), 1)}g";
            var acts = new List<(string label, Action act)>
            {
                ("左に回す", () => { foreach (var q in ss) q.rot -= Math.PI / 12; }),
                ("右に回す", () => { foreach (var q in ss) q.rot += Math.PI / 12; }),
            };
            if (ss.Count >= 2 && ss.All(q => q.ing == p.ing && q.look != "mix")) acts.Add(("まとめる", () => { var g = Kitchen.Gather(ss, S.plate.pieces); sel.Clear(); if (g != null) sel.Add(g.id); }));
            if (RtCan() && ss.Any(q => !RtIsRice(q) && q.form != "liquid")) acts.Add(("ご飯にのせる", RtOnRice));
            acts.Add(("→まな板", () => { foreach (var q in ss.Where(q => q.form != "liquid")) { S.plate.pieces.Remove(q); q.rot = 0; q.x = (Kitchen.Rng.NextDouble() - .5) * 200; q.y = (Kitchen.Rng.NextDouble() - .5) * 120; S.board.Add(q); } sel.Clear(); }));
            acts.Add(("捨てる", () => Ask($"{(ss.Count == 1 ? Kitchen.PieceName(p) : ss.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss) S.plate.pieces.Remove(q); S.waste += ss.Count; sel.Clear(); State.Save(); Toast($"{ss.Count}品を捨てた"); })));
            KmDraw(r, ss.Count, info, KmL(acts));
        }

        /// <summary>鍋から盛る量をえらぶ</summary>
        void LadleSheet()
        {
            var Q = State.S.pot; double tot = Q.pool.w + Q.pieces.Sum(p => p.w);
            if (tot < 2) { Toast("鍋が空です"); return; }
            if (Q.boilMode == "oil") { Cook.LiftFried(PotSelected()); GoPlate("揚げ物を油から引き上げた"); return; }
            float g = (float)Math.Round(Math.Min(tot, 320)); bool withPool = !(Q.pool.water / Math.Max(1, Q.pool.w) > .5 && Q.pool.w > tot * .5 && Q.pieces.Any(p => p.ing == "pasta"));
            Sheet("鍋から盛り付ける", area =>
            {
                float x = area.x, w = area.width, y = 0;
                Ui.Text(new Rect(x, y, w, 24), $"鍋の中身 {Math.Round(tot)}g（汁 {Math.Round(Q.pool.w)}g・具 {Math.Round(tot - Q.pool.w)}g）", 13, Ui.Muted); y += 30;
                g = Mathf.Round(GUI.HorizontalSlider(new Rect(x, y + 10, w, 30), g, 10, (float)Math.Max(10, Math.Round(tot)))); y += 40;
                Ui.Text(new Rect(x, y, w, 40), g + "g", 26, Ui.Gold2, TextAnchor.MiddleCenter, false); y += 46;
                if (Tab(new Rect(x, y, w, 40), withPool ? "汁も一緒に盛る：する" : "汁も一緒に盛る：しない（具だけ）", withPool, 13)) withPool = !withPool;
                y += 50;
                if (Ui.Button(new Rect(x, y, w, 52), "盛る", 18, true)) { Cook.Ladle(g, withPool); CloseSheet(); GoPlate($"鍋から{g}g盛った"); }
                return y + 58;
            });
        }

        void PlateDraw()
        {
            var L = State.S.plate;
            var wood = Img.Get("kitchen", "k_wood");
            if (wood != null) GUI.DrawTextureWithTexCoords(plateR, wood, new Rect(0, 0, 1, plateR.height / plateR.width * wood.width / wood.height));
            else Ui.Fill(plateR, Ui.Hex("#3a2416"));
            string key = L.type == "deep" ? "o_deep" : L.type == "bowl" || L.type == "don" ? "o_chawan" : "o_plate"; float outer = L.type == "deep" ? 128 : L.type == "bowl" ? 72 : L.type == "don" ? 112 : 140;   // どんぶりは、絵がないあいだ茶碗の絵を大きくして使う
            float inner = (float)Cook.PlateInner(L.type);
            var im = Img.Get("kitchen", key);
            if (im != null)
            {
                float pw = 2 * outer * ls * 1.02f, ph = pw * im.height / im.width; var dst = new Rect(plateC.x - pw / 2, plateC.y - ph / 2, pw, ph);
                var o = GUI.color; GUI.color = new Color(0, 0, 0, .4f); GUI.DrawTexture(new Rect(dst.x, dst.y + 8, dst.width, dst.height), im); GUI.color = o;
                GUI.DrawTexture(dst, im);
            }
            else Ellipse(plateC, outer * ls, outer * ls, Color.white);
            if (L.pool.w > 1)
            {
                var c = CompCol(L.pool.comp); double thickish = (L.pool.w - L.pool.water) / L.pool.w;
                float r = Mathf.Min(inner * .96f, Mathf.Sqrt((float)L.pool.w * 1000 / (L.type == "flat" ? 6 : 14) / Mathf.PI));
                var pc = L.type == "flat" ? PlatePx(L.poolPos[0], L.poolPos[1]) : plateC;
                c.a = Mathf.Clamp(.35f + (float)thickish * 3, .35f, .95f);
                Ellipse(pc, r * ls, r * ls * .96f, c);
                Ellipse(pc + new Vector2(-r * .3f, -r * .35f) * ls, r * .35f * ls, r * .1f * ls, new Color(1, 1, 1, .18f));
            }
            foreach (var sc in L.sauces)
            {
                var col = Rgb(sc.c, .92f); float sw = (float)sc.w * ls;
                for (int i = 0; i < sc.pts.Count; i++)
                {
                    var a = PlatePx(sc.pts[i][0], sc.pts[i][1]);
                    Ellipse(a, sw / 2, sw / 2, col);
                    if (i > 0) Line(PlatePx(sc.pts[i - 1][0], sc.pts[i - 1][1]), a, sw, col);
                }
            }
            var m0 = GUI.matrix;
            foreach (var p in L.pieces.Where(RtIsRice).Concat(L.pieces.Where(q => !RtIsRice(q))))   // ご飯をいちばん下に描く
            {
                var pc = PlatePx(p.x, p.y);
                GUI.matrix = m0; if (Math.Abs(p.rot) > .001 && !RtIsRice(p)) GUIUtility.RotateAroundPivot((float)(p.rot * 180 / Math.PI), pc);
                if (!RtDrawRice(p, pc)) DrawCooked(p, pc, ls);
                if (sel.Contains(p.id))
                {
                    float w = (float)p.fw * ls + 10, h = (float)p.fh * ls + 10; SelMark(pc, w, h, p);
                }
            }
            GUI.matrix = m0;
            foreach (var sp in L.specks) { float rr = Mathf.Max(.7f, (float)sp.r * ls); Ellipse(PlatePx(sp.x, sp.y), rr, rr, Ui.Hex(sp.c)); }
            if (Cook.DishTemp(L) > 55 && (L.pieces.Count > 0 || L.pool.w > 1))
            {
                float tt = Time.realtimeSinceStartup;
                for (int i = 0; i < 3; i++) { float ph = (tt * .5f + i / 3f) % 1f; Ellipse(new Vector2(plateC.x + Mathf.Sin(ph * 5 + i * 2) * 40 * ls, plateC.y - 20 - ph * 70 * ls), (6 + ph * 14) * ls, (6 + ph * 14) * ls, new Color(1, 1, 1, (1 - ph) * .2f)); }
            }
        }

        Piece PlatePieceAt(Vector2 px)
        {
            var mm = PlateMM(px); var Lp = State.S.plate.pieces; double pad = Math.Max(4, 12 / ls);
            for (int i = Lp.Count - 1; i >= 0; i--) { var p = Lp[i]; if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad) return p; }
            return null;
        }

        void PlateInput()
        {
            if (KmBlock()) return;   // 「移す・する」の欄の上は調理台の操作にしない
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            var L = State.S.plate;
            if (e.type == EventType.MouseDown && plateR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = Now; ptrHit = PlatePieceAt(e.mousePosition);
                var mm = PlateMM(e.mousePosition);
                if (plateMode == "pipe")
                {
                    var ps = Dessert.PipeSources(); curSrc = ps.FirstOrDefault(q => q.id == pipeSrcId) ?? ps.FirstOrDefault();
                    if (curSrc == null) { Toast("絞るもの（生クリーム・チョコ・あんこなど）がありません"); ptrKind = "none"; }
                    else { ptrKind = "sauce"; pipeSrcId = curSrc.id; curSauce = Cook.StartSauce(curSrc, mm.x, mm.y); curSauce.w = 3.5; curPipe = true; sauceUsed = 0; }
                }
                else if (plateMode == "sauce")
                {
                    curPipe = false;
                    var srcs = Cook.SauceSources(); curSrc = srcs.FirstOrDefault(q => q.id == sauceSrcId) ?? srcs.FirstOrDefault();
                    if (curSrc == null) { Toast("ソースにできるもの（煮汁やケチャップなど）がありません"); ptrKind = "none"; }
                    else { ptrKind = "sauce"; sauceSrcId = curSrc.id; curSauce = Cook.StartSauce(curSrc, mm.x, mm.y); sauceUsed = 0; }
                }
                else ptrKind = ptrHit != null ? "drag" : (L.pool.w > 1 && L.type == "flat" ? "pooldrag" : "none");
                if (ptrHit != null) ptrOff = new Vector2((float)ptrHit.x - mm.x, (float)ptrHit.y - mm.y);
                e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                if ((e.mousePosition - ptrStart).magnitude > 8) ptrMoved = true;
                var mm = PlateMM(e.mousePosition);
                if (ptrKind == "drag" && ptrMoved) { var p = ptrHit; p.x = mm.x + ptrOff.x; p.y = mm.y + ptrOff.y; double r = Math.Sqrt(p.x * p.x + p.y * p.y); if (r > 150) { p.x *= 150 / r; p.y *= 150 / r; } }
                else if (ptrKind == "pooldrag" && ptrMoved) { double r = Math.Sqrt(mm.x * mm.x + mm.y * mm.y); L.poolPos = r > 70 ? new[] { mm.x * 70 / r, mm.y * 70 / r } : new double[] { mm.x, mm.y }; }
                else if (ptrKind == "sauce" && curSauce != null) sauceUsed += Cook.MoveSauce(curSauce, curSrc, mm.x, mm.y);
                ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0;
                if (ptrKind == "sauce") { if (curSauce != null && curSauce.pts.Count < 2) L.sauces.Remove(curSauce); else if (curPipe) { Dessert.AfterPipe(curSauce); if (sauceUsed > 0) Toast($"絞った（{Math.Round(sauceUsed, 1)}g）"); } else if (sauceUsed > 0) Toast($"ソースをかけた（{Math.Round(sauceUsed, 1)}g）"); curSauce = null; curPipe = false; }
                else if (!ptrMoved && dt < 450) { if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear(); }
                State.Save(); e.Use();
            }
        }
    }
}
