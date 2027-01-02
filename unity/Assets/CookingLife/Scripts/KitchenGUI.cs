// キッチン画面（いまはまな板）。ブラウザ版のキッチンの「まな板」と同じ遊び方
//  包丁：食材の端から端までなぞると、そこで切れる（縦になぞると縦に、横になぞると横に）。積み重なった小さいものはなぞるたびに細かくなる
//  皮むき：食材の上をこする　　移動：食材をつかんで動かす　　タップ：選ぶ（選んだものに 洗う・まとめる・保存・捨てる）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string boardMode = "knife";
        string station = "board";
        readonly HashSet<int> sel = new HashSet<int>();
        // なぞっている最中
        bool ptrOn, ptrMoved; string ptrKind; Vector2 ptrStart, ptrLast; float ptrT0; Piece ptrHit; Vector2 ptrOff;
        Rect boardR; float bs = 1;   // まな板の場所と、1mm が何ピクセルか

        static readonly (string id, string name)[] Stations = { ("board", "まな板"), ("sushi", "寿司台"), ("bowl", "ボウル"), ("pan", "フライパン"), ("pot", "鍋"), ("oven", "オーブン"), ("plate", "盛り付け") };

        List<Piece> Selected() => State.S.board.Where(p => sel.Contains(p.id)).ToList();
        Vector2 ToPx(double x, double y) => new Vector2(boardR.center.x + (float)x * bs, boardR.center.y + (float)y * bs);
        Vector2 ToMM(Vector2 px) => new Vector2((px.x - boardR.center.x) / bs, (px.y - boardR.center.y) / bs);
        static float Now => Time.realtimeSinceStartup * 1000f;

        void KitchenGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float y = TopBar("キッチン");
            if (S.staff.Count > 0 && Ui.Button(new Rect(106, 9, 80, 40), "手伝い", 14)) StaffHelpSheet();
            float x = 8, w = Ui.W - 16;
            // 場所の切りかえ
            if (!C1.On) y += Kt3Next(S, x, y + 2, w) + 2; string kt3st = C1.On ? null : Kt3Step(S).st;   // C-1グランプリ中は「次にすること」の帯を出さない（せまくなるので）
            // 機材のタブの左に「カフェ」（カフェ・バーへすぐ行ける：nav3.js）
            // カフェ・お弁当・献立・日記は「その他」に1つにまとめる（compact.js）
            if (Ui.Button(new Rect(x, y + 3, 52, 34), "その他", 12)) MoreSheet();   // すき間を詰めて絵を大きく（hubnav.js）
            float tx0 = x + 56, tww = w - 56;
            int ns = Stations.Length; float tw = (tww - (ns - 1) * 4) / ns;
            for (int i = 0; i < Stations.Length; i++)
            {
                var r = new Rect(tx0 + i * (tw + 4), y + 3, tw, 34);
                if (Stations[i].id == kt3st && station != kt3st) { float a = .55f + .45f * Mathf.Sin(Time.realtimeSinceStartup * 4.5f); Ui.Box(new Rect(r.x - 3, r.y - 3, r.width + 6, r.height + 6), new Color(0, 0, 0, 0), new Color(.95f, .71f, .32f, a), 2.5f); }
                string id = Stations[i].id; TutMark("st:" + id, r);
                string label = Stations[i].name + ((id == "pan" && S.pan.heat > 0) || (id == "pot" && S.pot.heat > 0) || (id == "oven" && S.oven.on) ? "*" : "") + ((id == "pan" || id == "pot") && Equip2.Stove2On() && Equip2.OtherCount(id) > 0 ? "+" + (Equip2.Cur(id) == 1 ? "2" : "1") : "");   // もう一方のコンロで作っていると「+2」
                if (Tab(r, label, id == station, FitFont(label, tw, 13)))
                {
                    if (station != id) { station = id; sel.Clear(); ptrOn = false; }
                }
            }
            y += 41;
            y += C1Banner(x, y, w);
            y += ContestBanner(x, y, w);
            if (S.rest.open) y += Tickets(x, y, w);
            y += GuideBar(x, y, w);
            if (station != "bowl" && (station != "board" || RiceGuide("board") != null)) y += StationStatusGUI(station, x, y, w);   // 米があるときだけ、ご飯の案内を出す（takikomi.js）   // まな板は「今：…」を出さない（tidy.js。「できること」は道具の列に）   // 今の様子・○○でできること
            if (station == "pan") { PanGUI(x, y, w); S2Bar("pan", panR); return; }
            if (station == "bowl") { BowlGUI(x, y, w); return; }
            if (station == "pot") { PotGUI(x, y, w); S2Bar("pot", potR); return; }
            if (station == "plate") { PlateGUI(x, y, w); return; }
            if (station == "oven") { OvenGUI(x, y, w); return; }
            if (station == "sushi") { SushiGUI(x, y, w); return; }
            sel.RemoveWhere(id => !S.board.Any(p => p.id == id));
            string help = boardMode == "knife" ? "食材をタップして、下の「切り方」を押すと切れる" : boardMode == "peel" ? "食材の上をこすって皮をむく" : "食材をつかんで動かす・タップで選ぶ";
            // 切り方の説明は下の「包丁／皮むき／移動」で分かるので出さない（文字を少なく）
            // まな板（ブラウザ版と同じ 470×292 の絵に、440×290mm の場所）
            bs = Mathf.Min((Ui.W - 4) / 470f, (Ui.H * .40f) / 292f);
            float bw = 470 * bs, bh = 292 * bs;
            boardR = new Rect((Ui.W - bw) / 2, y, bw, bh);
            kmR = default;   // 選んだ食材の「移す・する」は、まな板の下に出す（まな板の食材が隠れないように）
            BoardDraw();
            BoardInput();
            y = boardR.yMax + 6;
            // 包丁の情報
            var kn = Db.KnifeOf(S.knife);
            if (S.sharp < 60 || S.boardDirty) { Ui.Text(new Rect(x, y, w, 20), (S.sharp < 60 ? $"{kn.name}・切れ味 {Math.Round(S.sharp)}%（研ぎどき）" : "") + (S.boardDirty ? "　<color=#e45a3d>まな板が汚れています</color>" : ""), 12, Ui.Muted, TextAnchor.MiddleCenter, false); y += 24; }
            // 道具のボタン
            float b3 = (w - 18) / 4;
            if (Tab(new Rect(x, y, b3, 42), "包丁", boardMode == "knife", 16)) { boardMode = "knife"; sel.Clear(); }
            if (Tab(new Rect(x + b3 + 6, y, b3, 42), "皮むき", boardMode == "peel", 16)) { boardMode = "peel"; sel.Clear(); }
            if (Tab(new Rect(x + (b3 + 6) * 2, y, b3, 42), "移動", boardMode == "move", 16)) { boardMode = "move"; sel.Clear(); }
            if (StGuide.ContainsKey("board") && Ui.Button(new Rect(x + (b3 + 6) * 3, y, b3, 42), "できること", 14, true)) StGuideSheet("board");
            y += 50;
            if (true)   // 「包丁」「皮むき」「移動」のどれでも出す
            {   // 食材を選んでから、切り方を選ぶ（ブラウザ版 selcut.js）
                var sl = Selected(); var cutP = sl.Where(q => !Kitchen.CutDone(q) && !Kitchen.NeedPeel(q) && (q.ezK ?? Kitchen.EzKind(q)) != null).ToList();   // 切ったものは、ほかの切り方で切りなおさない
                Ui.Text(new Rect(x, y, 56, 36), "切り方", 13, Ui.Gold2, TextAnchor.MiddleLeft, false);
                float ex = x + 58, ew = w - 58; string note = null; var list = new List<Kitchen.EzStyDef>();
                if (sl.Count == 0) note = S.board.Count > 0 ? "食材をタップして選ぶと、その食材の切り方が出ます" : "まな板に食材を出すと、ここに切り方が出ます";
                else if (cutP.Count == 0 && sl.Any(Kitchen.NeedPeel)) { var np = sl.Where(Kitchen.NeedPeel).Select(q => q.I?.name).Distinct().ToList(); note = (np.Count > 2 ? $"{np[0]}など{np.Count}種" : string.Join("・", np)) + "は、先に皮をむこう（「皮むき」を選んで、食材の上を指でこする）"; }
                else if (cutP.Count == 0) note = sl.Any(q => (q.I?.wholeFish ?? false) && !q.filleted) ? "丸ごとの魚は、横になぞると三枚におろせます" : "選んだ食材は、これ以上切れません";
                else
                {
                    var kinds = new HashSet<string>(cutP.Select(q => q.ezK ?? Kitchen.EzKind(q)));
                    list = Kitchen.EzSty.Where(st => st.k != "half" && st.k != "third" && kinds.All(k => st.kinds.Contains(k))).ToList();   // 半分・3等分は出さない
                    if (list.Count == 0) note = "野菜と、肉・魚などを一緒に選んでいます。1つずつ選んでね";
                    else { list = Kitchen.ArtStyles(cutP, list); if (list.Count == 0) { var nm0 = cutP.Select(q => q.I?.name).Where(n0 => n0 != null).Distinct().ToList(); note = (nm0.Count > 2 ? $"{nm0[0]}など{nm0.Count}種" : string.Join("・", nm0)) + "は、切ったあとの絵がまだないので、ここでは切れません"; } }   // 絵がない切り方は出さない
                }
                if (note != null) { Ui.Text(new Rect(ex, y, ew, 36), note, 12, Ui.Muted, TextAnchor.MiddleLeft, true); y += 42; }
                else
                {
                    var names = cutP.Select(q => q.I?.name).Where(nm => nm != null).Distinct().ToList();
                    string who = names.Count > 2 ? $"{names[0]}など{names.Count}種" : string.Join("・", names);
                    Ui.Text(new Rect(ex, y, ew, 20), who + " の切り方", 12, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 22;
                    int per = list.Count > 4 ? 3 : Math.Max(1, list.Count); float bw2 = (ew - (per - 1) * 4) / per;
                    for (int i = 0; i < list.Count; i++)
                    {
                        var st = list[i]; string nm = Kitchen.ScName(st, cutP); var r = new Rect(ex + (i % per) * (bw2 + 4), y + (i / per) * 40, bw2, 36);
                        if (Tab(r, nm, Kitchen.EzSel == st.k, FitFont(nm, bw2, 14))) { Kitchen.EzSel = st.k; var bef = new HashSet<Piece>(S.board); var m = Kitchen.EzCutSelected(cutP, st); foreach (var q in S.board) if (!bef.Contains(q) || cutP.Contains(q)) q.scDone = true; sel.Clear(); State.Save(); if (m != null) Toast(m); }
                    }
                    y += ((list.Count + per - 1) / per) * 40 + 6;
                }
            }
            // 選んでいるもの
            var ss = Selected();
            if (ss.Count == 0)
            {
                if (S.board.Count > 0) { Ui.Text(new Rect(x, y - 4, w, 18), "食材をタップすると「移す」「する」が出ます", 11, Ui.Muted, TextAnchor.MiddleCenter, false); y += 16; }   // 枠は出さず1行だけ（tidy.js）
            }
            else { kmAt = new Rect(x, y, w, 0); KmPanel(kmR, ss); y += kmUsedH + 8; }
            // 下のボタン
            float b2 = (w - 16) / 5;   // 5つめは「完成！」（Complete.cs）
            TutMark("drawer", new Rect(x, y, b2, 52));
            if (Ui.Button(new Rect(x, y, b2, 52), "食材を出す", 14, true)) DrawerSheet();
            if (Ui.Button(new Rect(x + b2 + 4, y, b2, 52), "調味料", 14, true, sel.Count > 0)) SeasonSheet("board");   // 食材を選んでいるときだけ   // 調味料もポップアップで（ユーザーの希望）
            if (Ui.Button(new Rect(x + (b2 + 4) * 2, y, b2, 52), S.board.Count > 0 && sel.Count == S.board.Count ? "選択を解除" : "全選択", 13, false, S.board.Count > 0))
            { if (sel.Count == S.board.Count) sel.Clear(); else foreach (var p in S.board) sel.Add(p.id); }
            if (Ui.Button(new Rect(x + (b2 + 4) * 3, y, b2, 52), "まな板を洗う", 13, S.boardDirty))
            { S.boardDirty = false; S.debris.Clear(); State.Save(); Toast("まな板を洗って、皮などのくずを捨てた"); }
            CmpBtn(new Rect(x + (b2 + 4) * 4, y, b2, 52), "board", S.board.Count > 0);
            y += 58; RcButtons(x, y, w, "board");   // まな板の米を炊飯器へ
        }

        Rect kmR;
        static readonly Dictionary<string, string> KmIcon = new Dictionary<string, string> { { "→まな板", "t_board" }, { "→寿司台", "sushi" }, { "→ボウル", "t_bowl" }, { "→フライパン", "t_pan" }, { "→鍋", "t_pot" }, { "→オーブン", "t_oven" }, { "→皿", "t_plate" } };
        static readonly string[] KmOrder = { "→まな板", "→寿司台", "→ボウル", "→フライパン", "→鍋", "→オーブン", "→皿" };
        /// <summary>選んだ食材の名前・重さ・切り方など（1行目は名前）</summary>
        string SelInfo(List<Piece> ss)
        {
            var S = State.S; var p = ss[0];
            string info;
            if (ss.Count == 1)
            {
                var I = p.I; var cs = Kitchen.CutStyle(p);
                info = $"<b>{Kitchen.PieceName(p)}</b>  {Math.Round(p.w, 1)}g" + (p.pile ? $"  {p.n:N0}個" : "") + (cs != "" ? $"  <color=#f2b552>{cs}</color>" : "");
                var tags = new List<string>();
                if (p.peel != null) tags.Add(p.peel >= 1 ? "<color=#7cc483>皮むき済</color>" : $"<color=#f2b552>皮 {Math.Round((1 - p.peel.Value) * 100)}%残</color>");
                if (Kitchen.WashCats.Contains(I?.cat)) tags.Add(p.washed ? "<color=#7cc483>洗浄済</color>" : "未洗浄");
                if (p.contam) tags.Add("<color=#e45a3d>交差汚染（生肉を切ったまな板）</color>");
                if (p.frozen) tags.Add("<color=#9cc3d8>冷凍</color>");
                if (p.pile && p.var > .25) tags.Add("大きさがバラバラ");
                if (tags.Count > 0) info += "\n" + string.Join("・", tags);
            }
            else info = $"<b>{ss.Count}品を選択</b>  {Math.Round(ss.Sum(q => q.w), 1)}g";
            return info;
        }
        /// <summary>選んだ食材でできること（「→」がついたものは移す）</summary>
        List<(string label, Action act, bool hot)> SelActs(List<Piece> ss)
        {
            var S = State.S; var p = ss[0];
            var acts = new List<(string label, Action act, bool hot)>();
            // 生地・点心（ブラウザ版 sushi.js の specialActs）
            if (ss.Count == 1 && p.look == "mix" && Cook.IsDough(p) && !p.sheet) acts.Add(("生地を伸ばす", () => DuNote(DumpCook.RollDough(p)), true));
            if (ss.Count == 1 && p.sheet) { acts.Add(("麺に切る", () => NoodleSheet(p), true)); acts.Add(("皮を型抜き", () => { int n = DumpCook.CutWrappers(p); sel.Clear(); DuNote($"皮を{n}枚型抜きした"); }, false)); }
            if (ss.Any(q => q.wrap) && ss.Any(q => !q.wrap)) acts.Add(("包む", () => DumpSheet("board", ss), true));
            if (ss.Any(q => q.dump != null) && S.SpecLv("dimsum") >= 3) acts.Add(("まとめて包む", () => { DumpCook.AutoPleat(ss); Toast("手早く包んだ"); }, false));
            if (ss.Count > 0 && ss.All(Parts.IsMeatPart))   // どの部位をどれだけ混ぜたかを記録して挽きます（parts.js）
            {
                bool fishG = Parts.IsFishSel(ss);
                acts.Add((fishG ? "すり身にする" : ss.Count > 1 ? "合わせてひき肉" : "ひき肉にする", () =>
                {
                    var g0 = ss.Sum(q => q.w); var o = Parts.Grind(S, ss); if (o == null) return; sel.Clear(); sel.Add(o.id);
                    var rec = S.research.minces[0]; S.AddXP("knife", 4); var sm = S.AddSpec("kaitai", 3);
                    S.LogStep($"{(fishG ? "すり身" : "ひき肉")}にする（{rec.name.Substring(rec.name.IndexOf('（') + 1).TrimEnd('）')}）");
                    Toast($"{o.name} {rec.g}g（脂肪 約{rec.fat}%・ロス {rec.loss}g）" + (sm != null ? "\n" + sm : ""));
                }, true));
            }
            if (ss.Any(q => !q.washed && Kitchen.WashCats.Contains(q.I?.cat))) acts.Add(("洗う", () => { foreach (var q in ss) { q.washed = true; q.contam = false; } Toast("食材を洗った"); }, false));
            // 料理を速く・楽にする機材（設備の拡張で買う。Equip2.cs）
            if (Equip2.Has("peeler") && ss.Any(q => q.peel != null && q.peel < 1)) acts.Add(("皮むき機", () => Toast(Equip2.Peel(ss)), false));
            if (Equip2.Has("fproc") && ss.Any(Equip2.CanProc))
            {
                bool veg = ss.Any(q => (q.ezK ?? Kitchen.EzKind(q)) == "veg");
                acts.Add((veg ? "プロセッサー：みじん切り" : "プロセッサー：角切り", () => { var m = Equip2.Proc(ss, "v"); sel.Clear(); Toast(m); }, true));
                acts.Add(("プロセッサー：薄切り", () => { var m = Equip2.Proc(ss, "h"); sel.Clear(); Toast(m); }, false));
            }
            if (ss.Count >= 2 && ss.All(q => q.ing == p.ing && q.look != "mix")) acts.Add(("まとめる", () => { var g = Kitchen.Gather(ss); sel.Clear(); if (g != null) sel.Add(g.id); }, false));
            if (ss.Count == 1 && (p.pile || p.form == "paste" || p.form == "grain") && p.w >= 2) acts.Add(("分ける", () => SplitSheet(p), false));
            if (ss.Any(q => q.form != "liquid" || q.cracked)) acts.Add(("→フライパン", () => { foreach (var q in ss) { S.board.Remove(q); q.rot = 0; Cook.AddToPan(q); } sel.Clear(); Toast("フライパンへ移した" + (S.pan.heat == 0 ? "（火はまだついていません）" : "")); }, false));
            acts.Add(("→ボウル", () => { foreach (var q in ss) { S.board.Remove(q); q.rot = 0; Cook.AddToBowl(q); } sel.Clear(); Toast("ボウルへ移した"); }, false));
            acts.Add(("→鍋", () => { foreach (var q in ss) { S.board.Remove(q); q.rot = 0; Cook.AddToPot(q); } sel.Clear(); Toast("鍋へ移した" + (S.pot.heat == 0 ? "（火はまだついていません）" : "")); }, false));
            acts.Add(("→寿司台", () => { foreach (var q in ss) { S.board.Remove(q); q.rot = 0; SushiCook.AddToSushi(q); } sel.Clear(); Toast("寿司台へ移した"); }, false));
            acts.Add(("→オーブン", () => { string w0 = null; foreach (var q in ss) { S.board.Remove(q); q.rot = 0; w0 = Cook.AddToOven(q) ?? w0; } sel.Clear(); Toast(w0 ?? "オーブンへ移した"); }, false));
            acts.Add(("→皿", () => { foreach (var q in ss) { S.board.Remove(q); Cook.AddToPlate(q); } GoPlate("皿へ移した"); }, false));
            acts.Add(("保存", () => StoreSel(ss), false));
            acts.Add(("捨てる", () => Ask($"{(ss.Count == 1 ? Kitchen.PieceName(p) : ss.Count + "品")}を捨てますか？", "捨てる", () => { foreach (var q in ss) S.board.Remove(q); S.waste += ss.Count; sel.Clear(); State.Save(); Toast($"{ss.Count}品を捨てた"); }), true));
            return acts;
        }
        int KmActRows(int n) => n <= 0 ? 0 : (n + 4) / 5;
        Rect KmRect(List<Piece> ss)
        {
            var A = SelActs(ss); int mv = A.Count(t => t.label.StartsWith("→")), ot = A.Count - mv;
            float h = 8 + 26 + 16 + 54 + (ot > 0 ? 16 + KmActRows(ot) * 36 : 0) + 6;
            h = Mathf.Min(h, boardR.height - 8);
            return new Rect(boardR.x + 6, boardR.yMax - h - 6, boardR.width - 12, h);
        }
        /// <summary>まな板の上に出す「移す・する」の欄（ブラウザ版 kmove.js）</summary>
        void KmPanel(Rect r, List<Piece> ss) => KmDraw(boardR, ss.Count, SelInfo(ss), SelActs(ss));
        int kmFrame = -9;
        /// <summary>「移す・する」の欄の上を押したときは、下の調理台の操作にしない（前の描画で出ていた欄）</summary>
        bool KmBlock() { var e = Event.current; return e.type == EventType.MouseDown && ((kmFrame >= Time.frameCount - 2 && kmR.width > 0 && kmR.Contains(e.mousePosition)) || (s2Frame >= Time.frameCount - 2 && s2R.width > 0 && s2R.Contains(e.mousePosition))); }
        Rect s2R; int s2Frame = -9;
        /// <summary>コンロ2台目：フライパン・鍋の絵の右上に「コンロ1｜コンロ2」と、もう一方の様子（ブラウザ版 stove2.js）</summary>
        void S2Bar(string kind, Rect host)
        {
            if (!Equip2.Stove2On()) { s2R = default; return; }
            float bw = 70, bh = 30, x0 = host.xMax - 8 - bw * 2, y0 = host.y + 8;
            s2R = new Rect(x0, y0, bw * 2, bh + 22); s2Frame = Time.frameCount;
            int cur = Equip2.Cur(kind);
            for (int n = 1; n <= 2; n++)
                if (Tab(new Rect(x0 + (n - 1) * bw, y0, bw, bh), "コンロ" + n, n == cur, 12) && n != cur) { Equip2.Swap(kind); sel.Clear(); Toast($"{(kind == "pan" ? "フライパン" : "鍋")}：コンロ{Equip2.Cur(kind)}にした"); }
            var tr = new Rect(x0 - 40, y0 + bh + 2, bw * 2 + 40, 18);
            Ui.Box(tr, new Color(.12f, .07f, .03f, .8f), new Color(0, 0, 0, 0), 0);
            Ui.Text(tr, $"コンロ{(cur == 1 ? 2 : 1)}：{Equip2.OtherText(kind)}", 11, Ui.Hex("#e3d1b0"), TextAnchor.MiddleCenter, false);
        }
        static List<(string label, Action act, bool hot)> KmL(List<(string label, Action act)> a) => a.Select(t => (t.label, t.act, false)).ToList();
        /// <summary>選んだ食材の「移す・する」の欄。調理台には重ねず、すぐ下（kmAt）に出す。どの機材でも同じ形（ブラウザ版 kmove.js）</summary>
        Rect kmAt; float kmUsedH;
        void KmDraw(Rect host, int n, string info, List<(string label, Action act, bool hot)> A)
        {
            var mv = KmOrder.Select(l => A.FirstOrDefault(t => t.label == l)).Where(t => t.label != null).ToList();
            var ot = A.Where(t => !t.label.StartsWith("→")).ToList();
            string skl = Soak.Line(Soak.All(State.S).Where(p => sel.Contains(p.id)));   // ついている調味料・染み込み具合
            float skH = skl != null ? Ui.TextH(skl, host.width - 24, 11) + 2 : 0;
            float h = 4 + 26 + skH + (mv.Count > 0 ? 4 + 46 : 0) + (ot.Count > 0 ? 4 + KmActRows(ot.Count) * 36 - 4 : 0) + 6;
            var at = kmAt.width > 0 ? kmAt : new Rect(host.x + 6, host.yMax + 6, host.width - 12, 0);
            var r = new Rect(at.x, at.y, at.width, h);
            kmR = r; kmFrame = Time.frameCount; kmUsedH = h; kmAt = default;
            Ui.Box(r, new Color(.12f, .07f, .03f, .94f), Ui.Hex("#e2b765"), 1.5f);
            float x = r.x + 6, w = r.width - 12, y = r.y + 4, lw = 34;
            Ui.Text(new Rect(x, y, w - 34, 26), $"<color=#ffd98a><b>選んだ {n}品</b></color>  " + (info ?? "").Replace("\n", "・"), 12, Ui.Ink, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(r.xMax - 32, y, 26, 26), "×", 14)) { sel.Clear(); return; }
            y += 30;
            if (skl != null) { Ui.Text(new Rect(x, y - 2, w, skH), skl, 11, Ui.Hex("#f2dcb4"), TextAnchor.UpperLeft); y += skH; }
            if (mv.Count > 0)
            {
                Ui.Text(new Rect(x, y, lw, 46), "移す", 11, Ui.Hex("#cfae7a"), TextAnchor.MiddleCenter, false);
                float tx = x + lw, tw = (w - lw - (mv.Count - 1) * 4) / mv.Count;
                for (int i = 0; i < mv.Count; i++)
                {
                    var it = mv[i]; var tr = new Rect(tx + i * (tw + 4), y, tw, 46); string nm = it.label.Substring(1);
                    if (it.label == "→フライパン") TutMark("topan", tr);
                    bool hit = Ui.Button(tr, "", 10);
                    var ic = KmIcon[it.label] == "sushi" ? Img.Spr("dd_s_maguro") : Img.Get("kitchen", KmIcon[it.label]);
                    if (ic != null) Ui.Fit(new Rect(tr.x + 4, tr.y + 3, tr.width - 8, 24), ic);
                    Ui.Text(new Rect(tr.x, tr.y + 28, tr.width, 16), nm, FitFont(nm, tr.width - 2, 11), Ui.Hex("#fbe3b0"), TextAnchor.MiddleCenter, false);
                    if (hit) { it.act(); State.Save(); return; }
                }
                y += 50;
            }
            if (ot.Count == 0) return;
            Ui.Text(new Rect(x, y, lw, 32), "する", 11, Ui.Hex("#cfae7a"), TextAnchor.MiddleCenter, false);
            for (int k = 0; k < ot.Count; k += 5)
            {
                var row = ot.Skip(k).Take(5).ToList(); float bx = x + lw, bw = (w - lw - (row.Count - 1) * 4) / row.Count;
                for (int c = 0; c < row.Count; c++)
                {
                    var it = row[c]; var br = new Rect(bx + c * (bw + 4), y, bw, 32);
                    if (Ui.Button(br, it.label, FitFont(it.label, bw - 4, 13), it.hot)) { it.act(); State.Save(); return; }
                }
                y += 36;
            }
        }

        /// <summary>保存：手をつけていない食材は在庫にもどす。切ったものなどは「下ごしらえ済み」として冷蔵庫へ（ブラウザ版 storeSel）</summary>
        void StoreSel(List<Piece> ss)
        {
            var S = State.S;
            foreach (var p in ss)
            {
                var I = p.I;
                bool pristine = !p.cut && p.maxCore < 30 && p.comp.Count == 1 && p.look != "mix" && (p.peel == null || p.peel == 0);
                if (pristine && I != null) S.InvAdd(p.ing, I.ByWeight ? p.w : 1, p.q, p.fresh);
                else S.inv.Add(new Lot { uid = Kitchen.NewId(), id = p.ing, amt = 1, q = p.q, fresh = Math.Min(p.fresh, 100), loc = "fridge", day = S.day, dish = p, dishName = Kitchen.PieceName(p) + (p.cut ? "（" + Kitchen.CutStyle(p) + "）" : "") });
                S.board.Remove(p);
            }
            sel.Clear(); State.Save(); Toast("冷蔵庫・食材棚へ保存した");
        }

        void SplitSheet(Piece p)
        {
            int max = (int)Math.Floor(p.w); float v = Mathf.Round(max / 2f);
            Sheet($"{Kitchen.PieceName(p)}を分ける", area =>
            {
                float x = area.x, w = area.width, y = 0;
                Ui.Text(new Rect(x, y, w, 24), $"全体 {Math.Round(p.w, 1)}g。取り分ける量を決めてください。", 14, Ui.Muted); y += 30;
                v = Mathf.Round(GUI.HorizontalSlider(new Rect(x, y + 10, w, 30), v, 1, Math.Max(1, max - 1))); y += 40;
                Ui.Text(new Rect(x, y, w, 40), v + "g", 26, Ui.Gold2, TextAnchor.MiddleCenter, false); y += 48;
                if (Ui.Button(new Rect(x, y, w, 50), "分ける", 17, true))
                {
                    double f = v / p.w; var a = p.Clone(); a.Scale(f); p.Scale(1 - f);
                    if (p.pile) { a.n = Math.Max(1, (int)Math.Round(p.n * f)); p.n = Math.Max(1, p.n - a.n); }
                    double k = Math.Sqrt(f); a.fw = p.fw * k; a.fh = p.fh * k; double k2 = Math.Sqrt(1 - f); p.fw *= k2; p.fh *= k2;
                    a.x = Math.Min(200, p.x + p.fw / 2 + a.fw / 2 + 6); State.S.board.Add(a);
                    State.Save(); CloseSheet();
                }
                return y + 56;
            });
        }

        // ---------------- 食材を出す ----------------
        string drQ = "";
        string drLoc, drCat;   // 食材を出す：冷蔵庫・冷凍庫・常温棚と、肉・魚介・野菜…（ingpick.js）
        static readonly (string k, string n)[] DrLocs = { ("fridge", "冷蔵庫"), ("freezer", "冷凍庫"), ("room", "常温棚") };
        static readonly string[] DrCats = { "肉", "魚介", "野菜", "主食", "その他", "料理" };
        static string DrLocOf(Lot l) { var c = l.loc ?? (l.dish != null ? "fridge" : Db.I(l.id)?.store) ?? "fridge"; return c == "freezer" || c == "room" ? c : "fridge"; }
        static string DrCatOf(Lot l)
        {
            if (l.dish != null) return "料理"; var c = Db.I(l.id)?.cat ?? "";
            if (System.Text.RegularExpressions.Regex.IsMatch(c, "肉|ホルモン|ジビエ|ブロック")) return "肉";
            if (System.Text.RegularExpressions.Regex.IsMatch(c, "魚|マグロ|鮭|ふぐ|カニ|イカ|ホタテ|介|海藻")) return "魚介";
            if (System.Text.RegularExpressions.Regex.IsMatch(c, "野菜|ハーブ|キノコ|果物|フルーツ|豆|種実")) return "野菜";
            if (System.Text.RegularExpressions.Regex.IsMatch(c, "米|麺|パン|粉|生地|皮")) return "主食";
            return "その他";
        }
        static string KfKana(string s) { var sb = new System.Text.StringBuilder(); foreach (var c in (s ?? "").ToLowerInvariant()) sb.Append(c >= 'ァ' && c <= 'ヶ' ? (char)(c - 0x60) : c); return sb.ToString(); }
        /// <summary>食材を出す先（"board" "bowl" "pan" "pot" "plate"）。まな板以外は、まな板を通して移す（ブラウザ版の食材パネル）</summary>
        string drTo = "board";
        static readonly Dictionary<string, string> DrName = new Dictionary<string, string> { { "board", "まな板" }, { "bowl", "ボウル" }, { "pan", "フライパン" }, { "pot", "鍋" }, { "plate", "盛り付け" } };
        /// <summary>ボウル・フライパン・鍋・盛り付けの「食材」「調味料」ボタン（1つ分の幅を半分ずつ）</summary>
        void IngSeaBtns(Rect r, string st)
        {
            float hw = (r.width - 4) / 2;
            if (Ui.Button(new Rect(r.x, r.y, hw, r.height), "食材", 14, true)) DrawerSheet(st);
            if (Ui.Button(new Rect(r.x + hw + 4, r.y, hw, r.height), "調味料", 13, true)) SeasonSheet(st);
        }
        /// <summary>まな板に出したばかりの食材を、出す先の機材へ移す</summary>
        void DrMove(int b0)
        {
            var S = State.S; if (drTo == "board" || S.board.Count <= b0) return;
            var ps = S.board.Skip(b0).ToList(); Action<Piece> add = drTo == "bowl" ? Cook.AddToBowl : drTo == "pan" ? Cook.AddToPanAny : drTo == "pot" ? (Action<Piece>)Cook.AddToPot : Cook.AddToPlate;
            foreach (var q in ps) { S.board.Remove(q); add(q); }
            State.Save(); Toast($"{DrName[drTo]}に入れた");
        }
        bool drFresh;   // 開いたばかり（「このレシピで使う」のタブから見せる）
        void DrawerSheet(string to = "board")
        {
            drTo = to; drFresh = true;
            Sheet($"食材を出す（{DrName[to]}へ）", area =>
            {
                var S = State.S;
                float x = area.x, w = area.width, y = 0;
                var lots = S.inv.Where(l => l.dish != null || (Db.I(l.id) != null && !Db.I(l.id).IsSeason && !(drTo == "board" && l.id != "kome" && IngFit.NoBoard(l.id)))).OrderBy(l => l.dish != null ? 1 : 0).ThenBy(l => Db.I(l.id)?.cat).ToList();   // まな板には、切らない食材（ご飯・卵・ひき肉など）は出さない
                if (lots.Count == 0) { Ui.Text(new Rect(x, 10, w, 60), "出せる食材がありません。\n食材ショップで買ってきましょう。", 15, Ui.Muted, TextAnchor.UpperCenter); return 80; }
                // 「このレシピで使う」（いちばん左）・冷蔵庫・冷凍庫・常温棚のタブ（ingpick.js）
                var gids = new HashSet<string>();
                if (S.guide != null) { try { foreach (var gi in GuideData(S).ings) foreach (var id in gi.ids ?? new string[0]) gids.Add(id); } catch { } }
                Func<Lot, string, bool> inTab = (l, k) => k == "recipe" ? (l.dish == null && gids.Contains(l.id)) : DrLocOf(l) == k;
                var locs = new List<(string k, string n)>(); if (lots.Any(l => inTab(l, "recipe"))) locs.Add(("recipe", "このレシピで使う")); locs.AddRange(DrLocs);
                if (drFresh) { drFresh = false; if (locs[0].k == "recipe") { drLoc = "recipe"; drCat = null; } }
                if (drLoc == null || !lots.Any(l => inTab(l, drLoc))) drLoc = locs.Select(t => t.k).FirstOrDefault(k => lots.Any(l => inTab(l, k))) ?? "fridge";
                { int nt = locs.Count; float tw = (w - 6 * (nt - 1)) / nt; int ti = 0;
                  foreach (var (k, n) in locs) { int c = lots.Count(l => inTab(l, k)); string lb = k == "recipe" ? $"<size=12>このレシピで使う</size>\n<size=11>{c}品</size>" : $"{n}\n<size=11>{c}品</size>"; if (Tab(new Rect(x + ti * (tw + 6), y, tw, 46), lb, drLoc == k, 15, c > 0)) { drLoc = k; drCat = null; } ti++; }
                  y += 54; }
                var allLots = lots;   // 名前で探すときは、どの場所の食材も探す
                lots = lots.Where(l => inTab(l, drLoc)).ToList();
                // 肉・魚介・野菜…
                { var cats = DrCats.Where(c => lots.Any(l => DrCatOf(l) == c)).ToList(); if (drCat != null && !cats.Contains(drCat)) drCat = null;
                  var all = new List<string> { "すべて" }; all.AddRange(cats); float cx = x;
                  foreach (var c in all)
                  {
                      string lb = c == "すべて" ? c : $"{c} <size=10>{lots.Count(l => DrCatOf(l) == c)}</size>"; float bw = Math.Max(58, Ui.TextH("あ", 100, 13) * 0 + c.Length * 15 + (c == "すべて" ? 22 : 34));
                      if (cx + bw > x + w) { cx = x; y += 42; }
                      if (Tab(new Rect(cx, y, bw, 36), lb, (drCat ?? "すべて") == c, 13)) drCat = c == "すべて" ? null : c;
                      cx += bw + 6;
                  }
                  y += 44; }
                if (drCat != null) lots = lots.Where(l => DrCatOf(l) == drCat).ToList();
                // 名前で探す（9品以上のとき）・ガイド中はレシピで使う食材を先頭に（ブラウザ版 kfind.js）
                if (lots.Count >= 9 || !string.IsNullOrEmpty(drQ))
                {
                    drQ = Field(new Rect(x, y, w, 40), drQ, "食材や料理の名前で探す（例：トマト・牛丼）"); y += 48;
                    string q = KfKana(drQ.Trim());
                    if (q.Length > 0)
                    {   // 食材の名前と、料理の名前（その料理で使う食材を出す。ブラウザ版 ingpick.js の ipFilter）
                        var rs = Db.Recipes.Where(r => r.name != null && KfKana(r.name).Contains(q)).ToList();
                        Func<Recipe, HashSet<string>> rIds = r => { var hs = new HashSet<string>(); foreach (var n in r.need) foreach (var i in (n.i ?? "").Split('|')) hs.Add(i); foreach (var o in r.opt) foreach (var i in (o ?? "").Split('|')) hs.Add(i); return hs; };
                        var ids = new HashSet<string>(); foreach (var r in rs) ids.UnionWith(rIds(r));
                        Func<Lot, HashSet<string>, bool> hit = (l, hs) => l.dish == null && (hs.Contains(l.id) || (Db.I(l.id)?.alias is string al && hs.Contains(al)));
                        lots = allLots.Where(l => KfKana(l.Name).Contains(q) || hit(l, ids)).ToList();
                        var rsHit = rs.Where(r => { var hs = rIds(r); return allLots.Any(l => hit(l, hs)); }).ToList();
                        if (rsHit.Count > 0) { string nt = string.Concat(rsHit.Take(3).Select(r => "「" + r.name + "」")) + (rsHit.Count > 3 ? $"など{rsHit.Count}品" : "") + "で使う食材も出しています"; Ui.Text(new Rect(x + 2, y, w, 22), nt, 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26; }
                        if (lots.Count == 0) { Ui.Text(new Rect(x, y, w, 30), "見つかりません", 14, Ui.Muted, TextAnchor.MiddleCenter); return y + 36; }
                    }
                }
                var useL = drLoc == "recipe" || !string.IsNullOrEmpty(drQ) ? new List<Lot>() : lots.Where(l => l.dish == null && gids.Contains(l.id)).ToList();
                int cols = 3; float cw = (w - (cols - 1) * 8) / cols, ch = 118;
                var secs = new List<(string title, List<Lot> ls)>();
                if (useL.Count > 0) { secs.Add(($"このレシピで使う（{useL.Count}）", useL)); var rest = lots.Where(l => !useL.Contains(l)).ToList(); if (rest.Count > 0) secs.Add(("ほかの食材", rest)); }
                else secs.Add((null, lots));
                foreach (var sec in secs)
                {
                if (sec.title != null) { Ui.Text(new Rect(x + 2, y, w, 22), sec.title, 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26; }
                var ls = sec.ls;
                for (int i = 0; i < ls.Count; i++)
                {
                    var l = ls[i]; var I = Db.I(l.id);
                    var r = new Rect(x + (i % cols) * (cw + 8), y + (i / cols) * (ch + 8), cw, ch);
                    Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .6f), 1.2f);
                    LotIcon(new Rect(r.x + (cw - 60) / 2, r.y + 6, 60, 52), l);
                    Ui.Text(new Rect(r.x + 4, r.y + 60, cw - 8, 22), l.Name, l.Name.Length > 7 ? 11 : 13, Ui.Ink, TextAnchor.MiddleCenter, false);
                    string amt = l.dish != null ? $"{Math.Round(l.dish.w)}g" : $"{Math.Round(l.amt)}{I.unit}";
                    Ui.Text(new Rect(r.x + 4, r.y + 82, cw - 8, 18), $"{amt}・<color=#{ColorUtility.ToHtmlStringRGB(FreshCol(l.fresh))}>鮮{Math.Round(l.fresh)}</color>{(l.loc == "freezer" ? "・冷凍" : "")}", 11, Ui.Muted, TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(r.x + 4, r.y + 98, cw - 8, 16), Stars(l.q), 11, Ui.Accent, TextAnchor.MiddleCenter, false);
                    TutMark("lot:" + l.id, r);
                    if (sec.title != null && useL.Contains(l)) Ui.Box(new Rect(r.x + 1, r.y + 1, r.width - 2, r.height - 2), new Color(0, 0, 0, 0), Ui.Hex("#e0a93a"), 2f);
                    if (Ui.Hit(r)) TakeLot(l);
                }
                y += ((ls.Count + cols - 1) / cols) * (ch + 8);
                }
                return y;
            });
            sheetMin = Ui.H * .82f;   // 大きなポップアップで出す（ユーザーの希望）
        }

        /// <summary>まな板で切らない食材（卵・麺・米・ひき肉…）は、まな板に置かず、入れる先を選ぶ（ブラウザ版 ingfit.js）</summary>
        void DrRoute(string id, int b0) { if (drTo != "board") DrMove(b0); else FitRoute(id, b0); }
        void FitRoute(string id, int b0)
        {
            var S = State.S; if (!IngFit.NoBoard(id) || id == "kome" || S.board.Count <= b0) return;   // 米はまな板にそのまま置く
            var ps = S.board.Skip(b0).Where(q => q.ing == id).ToList(); if (ps.Count == 0) return;
            string nm = Db.I(id)?.name ?? "食材";
            Sheet($"{nm}をどこに入れる？", ar =>
            {
                float x = ar.x, w = ar.width, y = 0;
                Ui.Text(new Rect(x, y, w, 40), $"{nm}は、まな板では切りません。使う機材を選んでください。", 13, Ui.Muted); y += 44;
                var dst = new (string label, Action<Piece> add)[] { ("鍋", Cook.AddToPot), ("フライパン", Cook.AddToPanAny), ("ボウル", Cook.AddToBowl), ("盛り付け", Cook.AddToPlate) };
                float bw = (w - 24) / 4;
                for (int i = 0; i < dst.Length; i++)
                {
                    var d = dst[i];
                    if (Ui.Button(new Rect(x + i * (bw + 8), y, bw, 50), d.label, 16, i == 0))
                    { foreach (var q in ps) { S.board.Remove(q); d.add(q); } State.Save(); CloseSheet(); Toast($"{nm}を{d.label}に入れた"); }
                }
                y += 58;
                if (Ui.Button(new Rect(x, y, w, 40), "あとで（まな板に置いておく）", 13)) CloseSheet();
                return y + 46;
            });
        }
        void TakeLot(Lot l)
        {
            var S = State.S;
            if (l.dish == null && !SlCanCook()) { SlNeedRecipe(); return; }   // レシピを選ばないと作れない（shoplv.js）
            if (l.dish != null)
            {
                var p = l.dish; p.id = Kitchen.NewId(); p.fresh = l.fresh; S.inv.Remove(l);
                int b0d = S.board.Count; p.x = 0; p.y = 0; S.board.Add(p); State.Save(); CloseSheet(); Toast($"{l.dishName}を取り出した"); DrMove(b0d); return;
            }
            var I = Db.I(l.id);
            if (I.anat != null) { CloseSheet(); OpenButcher(l.uid, "kitchen"); return; }   // 丸ごと・ブロックは解体の画面へ
            if (!I.ByWeight) { int b0 = S.board.Count; var m = Kitchen.TakeToBoard(l.id, 1); State.Save(); CloseSheet(); if (m != null) Toast(m); DrRoute(l.id, b0); return; }
            int max = (int)Math.Round(S.InvAmt(l.id));
            float v = Math.Min(max, I.buyQty <= 100 ? I.buyQty : I.id == "pasta" ? 100 : I.id == "rice" ? 200 : I.buyQty);
            Sheet($"{I.name}を取り出す", area =>
            {
                float x = area.x, w = area.width, y = 0;
                Ui.Text(new Rect(x, y, w, 24), $"在庫 {max}{I.unit}　→ {DrName[drTo]}へ", 14, Ui.Muted); y += 30;
                v = Mathf.Round(GUI.HorizontalSlider(new Rect(x, y + 10, w, 30), v, 1, Math.Max(1, max))); y += 40;
                Ui.Text(new Rect(x, y, w, 40), v + I.unit, 28, Ui.Gold2, TextAnchor.MiddleCenter, false); y += 46;
                var pres = new[] { 10, 50, 100, 150, 200, 300 }.Where(n => n <= max).ToList();
                int cnt = pres.Count + 1; float bw = (w - (cnt - 1) * 6) / cnt;
                for (int i = 0; i < cnt; i++)
                {
                    int val = i < pres.Count ? pres[i] : max;
                    if (Ui.Button(new Rect(x + i * (bw + 6), y, bw, 40), i < pres.Count ? val.ToString() : "全部", 14)) v = val;
                }
                y += 50;
                if (Ui.Button(new Rect(x, y, w, 52), "取り出す", 16, true)) { int b0 = S.board.Count; var m = Kitchen.TakeToBoard(l.id, v); State.Save(); CloseSheet(); if (m != null) Toast(m); DrRoute(l.id, b0); }
                return y + 58;
            });
        }

        // ---------------- まな板を描く ----------------
        void BoardDraw()
        {
            var S = State.S;
            // テーブル
            Ui.Fill(new Rect(0, boardR.y - 4, Ui.W, boardR.height + 8), Ui.Hex("#3a2716"));
            var bg = Img.Get("kitchen", "o_board");
            var c = boardR.center;
            var br = new Rect(c.x - 235 * bs, c.y - 146 * bs, 470 * bs, 292 * bs);
            if (bg != null) { var o = GUI.color; GUI.color = new Color(0, 0, 0, .45f); GUI.DrawTexture(new Rect(br.x, br.y + 8, br.width, br.height), bg); GUI.color = o; GUI.DrawTexture(br, bg); }
            else Ui.Box(br, Ui.Hex("#d9b98a"), Ui.Hex("#8a6a48"), 3);
            if (S.boardDirty)
            {
                var R = new System.Random(5);
                for (int i = 0; i < 9; i++)
                {
                    float ex = (float)(R.NextDouble() - .5) * 360 * bs, ey = (float)(R.NextDouble() - .5) * 220 * bs, rw = 30 * bs * (float)R.NextDouble() + 8, rh = 18 * bs * (float)R.NextDouble() + 6;
                    Ui.Fill(new Rect(c.x + ex - rw, c.y + ey - rh, rw * 2, rh * 2), new Color(.63f, .16f, .2f, .12f));
                }
            }
            foreach (var d in S.debris) DrawSpr(new Kitchen.Spr { key = d.key }, null, ToPx(d.x, d.y), (float)d.w * bs, (float)d.w * bs * .6f, false);
            // 選んでいるものの下の光
            foreach (var p in S.board) if (sel.Contains(p.id)) SelGlow(ToPx(p.x, p.y), (float)p.fw * bs + 10, (float)p.fh * bs + 10, p);
            foreach (var p in S.board) DrawPiece(p);
            // 選んでいるものの印
            foreach (var p in S.board) if (sel.Contains(p.id)) SelMark(ToPx(p.x, p.y), (float)p.fw * bs + 10, (float)p.fh * bs + 10, p);
            // 包丁の線
            // 包丁の線は出さない（ユーザーの希望）
            if (S.board.Count == 0) Ui.Text(boardR, "下の「食材を出す」で、まな板に食材を置きます", 15, new Color(.2f, .12f, .05f, .8f), TextAnchor.MiddleCenter, true, false);
        }

        static void Line(Vector2 a, Vector2 b, float width, Color col)
        {
            var d = b - a; float len = d.magnitude; if (len < 1) return;
            var m = GUI.matrix; float ang = Mathf.Atan2(d.y, d.x) * Mathf.Rad2Deg;
            GUIUtility.RotateAroundPivot(ang, a);
            Ui.Fill(new Rect(a.x, a.y - width / 2, len, width), col);
            GUI.matrix = m;
        }

        void DrawPiece(Piece p)
        {
            var I = p.I; var pc = ToPx(p.x, p.y);
            if (p.sushi != null || p.dump != null || p.sheet || p.wrap || p.ing == "teuchi") { DrawCooked(p, pc, bs); return; }
            float w = Mathf.Max(3, (float)p.fw * bs), h = Mathf.Max(3, (float)p.fh * bs);
            if (DrawRiceArt(p, pc, w, h)) return;
            var sp = Kitchen.PieceSprite(p);
            if (sp != null && Db.HasSpr(sp.key))
            {
                // ブラウザ版 spriteDraw → drawSpriteTinted と同じ大きさの決め方
                double fm = sp.pile ? (sp.key != null && sp.key.StartsWith("u") ? 1.4 : 1.15) : sp.clip ? 1 : 1.08;
                if (p.cut && sp.src == null && !sp.pile && !sp.clip && I != null && Db.IngSpr.TryGetValue(p.ing, out var wk) && Db.SprStraight.TryGetValue(wk, out var st0))
                    fm *= Math.Max(1, Math.Min(1.5, (I.dims[0] * 1.08 / ((double)st0[0] / st0[1])) / I.dims[1]));
                bool longOpt = !p.cut && !p.pile && !sp.pile && !sp.clip && sp.src == null;
                bool straight = !p.pile && !sp.pile && !sp.clip && Math.Max(p.fw, p.fh) / Math.Max(1, Math.Min(p.fw, p.fh)) > 1.8 && (!p.cut || sp.src != null);
                if (DrawSpr(sp, p, pc, w, h, straight, longOpt, (float)fm)) return;
            }
            // 絵がないもの：色の四角
            var col = Ui.Hex(I?.col ?? "#cccccc");
            Ui.Fill(new Rect(pc.x - w / 2 + 2, pc.y - h / 2 + 3, w, h), new Color(0, 0, 0, .28f));
            Ui.Fill(new Rect(pc.x - w / 2, pc.y - h / 2, w, h), col);
        }

        /// <summary>米とご飯のユーザーの絵（ブラウザ版 sushi.js の riceArt と同じ）：まな板・ボウルは炊く前の米、鍋は「入れた米 → 炊いている途中 → 炊き上がり」</summary>
        bool DrawRiceArt(Piece p, Vector2 pc, float w, float h)
        {
            string kk = null;
            if (p.ing == "kome" && (station == "board" || station == "bowl") && p.cookR <= .02 && p.absorb <= 0) kk = station == "board" ? "ue_kome_board" : "ue_kome_bowl";
            else if (p.ing == "kome" && station == "pot") kk = p.cookR > .02 || State.S.pot.T > 55 ? "ue_kome_boil" : "ue_kome_pot";
            else if (p.ing == "rice" && station == "pot") kk = "ue_rice_pot";
            if (kk == null || !Db.HasSpr(kk)) return false;
            // 鍋・ボウルの米は、入れ物の底の大きさに合わせる
            if (station == "pot")
            {
                // 鍋の食材は、その場所を中心に縦を縮めて描いている（PotGUI）。鍋の中心に、上から見た丸で描くと、縮んで鍋の内側と同じだ円になる
                // 鍋の口（内側 105）を基準に、段階で変える：入れた米は底に小さく平たく、炊いている途中は少し上、炊き上がりは口の近くまでふくらむ（ブラウザ版 RICE_POT_LV と同じ：大きさ・下へのずれ・平たさ）
                float sz = kk == "ue_kome_pot" ? .82f : kk == "ue_kome_boil" ? .9f : .95f, dy = kk == "ue_kome_pot" ? .235f : kk == "ue_kome_boil" ? .17f : .08f, fl = kk == "ue_kome_pot" ? .367f : kk == "ue_kome_boil" ? .62f : .8f;
                float R = 105 * qs; float cy = potC.y + R * dy; var c2 = new Vector2(potC.x, pc.y + (cy - pc.y) / PotKy);
                return DrawSpr(new Kitchen.Spr { key = kk, clip = true }, p, c2, R * 2 * sz, R * 2 * sz * fl, false, false, 1f);
            }
            if (station == "bowl") { float R = 102 * bws; return DrawSpr(new Kitchen.Spr { key = kk }, p, bowlC, R * 2, R * 2, false, false, 1f); }
            return DrawSpr(new Kitchen.Spr { key = kk }, p, pc, w, h, false, false, 1.1f);
        }

        /// <summary>スプライトを描く（ブラウザ版 drawSpriteTinted と同じ大きさ・切り出し）</summary>
        bool DrawSpr(Kitchen.Spr sp, Piece p, Vector2 c, float w, float h, bool straight, bool longOpt = false, float fitMul = 1.08f, List<Color> tints = null)
        {
            Texture2D tex = null; int[] box; float tw, th; bool rot90 = false; string silGroup = "spr_sil";
            if (straight && Db.SprStraight.TryGetValue(sp.key, out var st) && (tex = Img.Get("spr_st", sp.key)) != null)
            {
                box = new[] { 0, 0, st[0], st[1] }; tw = st[0]; th = st[1]; silGroup = "spr_st_sil";
                if (h > w && sp.src == null) { rot90 = true; var t0 = w; w = h; h = t0; }
            }
            else
            {
                straight = false; tex = Img.Spr(sp.key); if (tex == null) return false;
                var b = Db.SprBox[sp.key]; tw = b[4]; th = b[5];
                box = sp.half >= 0 ? new[] { 0, 0, b[4], b[5] } : new[] { b[0], b[1], b[2], b[3] };
            }
            float sx = box[0], sy = box[1], sw = box[2], sh = box[3];
            if (sp.src != null) { sx = box[0] + box[2] * (float)sp.src[0]; sy = box[1] + box[3] * (float)sp.src[1]; sw = Mathf.Max(1, box[2] * (float)(sp.src[2] - sp.src[0])); sh = Mathf.Max(1, box[3] * (float)(sp.src[3] - sp.src[1])); }
            if (sp.half >= 0) { sw = tw / 2; sx = sp.half == 1 ? tw / 2 : 0; }
            float dw, dh;
            if (straight)
            {
                float arF = tw / th;
                if (sp.src != null) { float fx = Mathf.Max(.02f, (float)(sp.src[2] - sp.src[0])), fy = (float)(sp.src[3] - sp.src[1]); dw = w; dh = (w / fx) / arF * fy; }
                else { dw = w * fitMul; dh = dw / arF; }
            }
            else if (sp.src != null || sp.clip) { dw = w; dh = h; }
            else
            {
                float ar = sw / sh; dw = w * fitMul; dh = dw / ar; if (dh > h * fitMul) { dh = h * fitMul; dw = dh * ar; }
                if (longOpt) { float L = Mathf.Max(w, h) * fitMul * .88f, m = Mathf.Max(dw, dh); if (m < L) { float k = L / m; dw *= k; dh *= k; } }
            }
            // 画像の左上原点 → Unity の UV（左下原点）
            var uv = new Rect(sx / tw, 1 - (sy + sh) / th, sw / tw, sh / th);
            if (sp.flip) uv = new Rect(uv.xMax, uv.y, -uv.width, uv.height);
            var m0 = GUI.matrix;
            if (rot90) GUIUtility.RotateAroundPivot(90, c);
            var dst = new Rect(c.x - dw / 2, c.y - dh / 2, dw, dh);
            var o = GUI.color;
            GUI.color = new Color(0, 0, 0, .35f);
            GUI.DrawTextureWithTexCoords(new Rect(dst.x + Mathf.Min(4, 1 + dw * .015f) * .5f, dst.y + Mathf.Min(5, 1 + dw * .015f), dst.width, dst.height), tex, uv);
            GUI.color = o;
            GUI.DrawTextureWithTexCoords(dst, tex, uv);
            // 焼き色など：形だけの白い絵に色をつけて重ねる（ブラウザ版の source-atop と同じ見え方）
            if (tints != null && tints.Count > 0)
            {
                var sil = Img.Get(silGroup, sp.key);
                if (sil != null) foreach (var t in tints) { if (t.a <= .004f) continue; GUI.color = t; GUI.DrawTextureWithTexCoords(dst, sil, uv); }
                GUI.color = o;
            }
            if (sp.over != null && Db.HasSpr(sp.over))
            {
                var ot = Img.Spr(sp.over); var ob = Db.SprBox[sp.over];
                if (ot != null) { GUI.color = new Color(1, 1, 1, (float)sp.overA); GUI.DrawTextureWithTexCoords(dst, ot, new Rect((float)ob[0] / ob[4], 1 - (float)(ob[1] + ob[3]) / ob[5], (float)ob[2] / ob[4], (float)ob[3] / ob[5])); GUI.color = o; }
            }
            GUI.matrix = m0;
            return true;
        }

        // ---------------- まな板をさわる ----------------
        Piece PieceAt(Vector2 px)
        {
            var mm = ToMM(px); var L = State.S.board;
            double pad = Math.Max(4, 14 / bs);
            for (int i = L.Count - 1; i >= 0; i--)
            {
                var p = L[i];
                if (Math.Abs(mm.x - p.x) <= p.fw / 2 + pad && Math.Abs(mm.y - p.y) <= p.fh / 2 + pad) return p;
            }
            return null;
        }

        bool knDrag;
        void BoardInput()
        {
            var e = Event.current; if (Ui.Block) { ptrOn = false; return; }
            var S = State.S;
            if (e.type == EventType.MouseDown && kmR.width > 0 && kmR.Contains(e.mousePosition)) return;   // 「移す・する」の欄の上は、まな板の操作にしない
            if (e.type == EventType.MouseDown && boardR.Contains(e.mousePosition))
            {
                ptrOn = true; ptrMoved = false; ptrStart = ptrLast = e.mousePosition; ptrT0 = Now; ptrHit = PieceAt(e.mousePosition);
                ptrKind = boardMode == "knife" ? "knife" : boardMode == "peel" ? (ptrHit != null ? "peel" : "none") : (ptrHit != null ? "drag" : "none");
                knDrag = ptrKind == "knife" && ptrHit != null && !((ptrHit.I?.wholeFish ?? false) && !ptrHit.filleted); if (knDrag) ptrKind = "drag";   // 「切る」のときも、食材の上からなら動かせる
                if (ptrKind == "drag") { var mm = ToMM(e.mousePosition); ptrOff = new Vector2((float)ptrHit.x - mm.x, (float)ptrHit.y - mm.y); }
                e.Use(); return;
            }
            if (!ptrOn) return;
            if (e.type == EventType.MouseDrag)
            {
                var d = e.mousePosition - ptrLast;
                if ((e.mousePosition - ptrStart).magnitude > (ptrKind == "knife" || knDrag ? 16 : 8)) ptrMoved = true;   // 包丁のときは、指が少し動いても「選ぶ」にする
                if (ptrKind == "drag" && ptrMoved)
                {
                    var mm = ToMM(e.mousePosition); var p = ptrHit;
                    p.x = Math.Max(-220 + p.fw / 2, Math.Min(220 - p.fw / 2, mm.x + ptrOff.x)); p.y = Math.Max(-145 + p.fh / 2, Math.Min(145 - p.fh / 2, mm.y + ptrOff.y));
                }
                else if (ptrKind == "peel" && ptrHit != null)
                {
                    if (ptrHit.peel == null) { Toast(ptrHit.ing == "egg" && ptrHit.form == "egg" ? "卵は、ゆでてから殻をむこう" : $"{ptrHit.I.name}は皮をむかなくても大丈夫です"); ptrKind = "none"; }
                    else { var m = Kitchen.Peel(ptrHit, d.magnitude / bs); if (m != null) Toast(m); }
                }
                ptrLast = e.mousePosition; e.Use(); return;
            }
            if (e.type == EventType.MouseUp)
            {
                ptrOn = false; float dt = Now - ptrT0; ptrLast = e.mousePosition;
                if (!ptrMoved && dt < (ptrKind == "knife" || knDrag ? 800 : 450))
                {
                    if (ptrHit != null && ptrHit.dump != null && boardMode != "move") { DuNote(DumpCook.Pleat(ptrHit)); sel.Clear(); sel.Add(ptrHit.id); }
                    else if (ptrHit != null) { if (!sel.Remove(ptrHit.id)) sel.Add(ptrHit.id); } else sel.Clear();
                }
                else if (ptrKind == "knife")
                {
                    var a = ToMM(ptrStart); var b = ToMM(ptrLast);
                    double len = (b - a).magnitude;
                    var done = S.board.Where(q => Kitchen.TraceDone(q) || Kitchen.NeedPeel(q)).ToList(); foreach (var q in done) S.board.Remove(q);   // 切りおえたものは、なぞっても切らない
                    int n; string msg; try { n = Kitchen.BoardCut(a.x, a.y, b.x, b.y, len / Math.Max(1, dt), out msg); } finally { S.board.InsertRange(0, done); }
                    if (msg != null) Toast(msg);
                    if (n > 0) { sel.Clear(); State.S.LogStep("食材を切る"); }
                }
                State.Save();
                e.Use();
            }
        }
    }
}
