// 起動と画面の切りかえ
// シーンに何も置かなくても、▶ を押すと自動で起動する。画面は縦（スマホ）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App : MonoBehaviour
    {
        public static App I;
        public string screen = "title";
        Vector2 scroll;
        float contentH, viewH = 960;
        // 確認の窓（null なら出ていない）
        string askText, askOk; Action askDo;
        // 下から出るポップアップ（null なら出ていない）
        string sheetTitle; Func<Rect, float> sheetDraw; Vector2 sheetScroll; float sheetH;
        // 上に少し出るお知らせ
        string toastMsg; float toastUntil;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (I != null) return;
            var go = new GameObject("CookingLife");
            DontDestroyOnLoad(go);
            go.AddComponent<App>();
        }

        void Awake()
        {
            I = this;
            Application.targetFrameRate = 60;
            Screen.orientation = ScreenOrientation.Portrait;
            if (Camera.main == null)
            {
                var cam = new GameObject("Camera").AddComponent<Camera>();
                cam.clearFlags = CameraClearFlags.SolidColor;
                cam.backgroundColor = Ui.Hex("#160e09");
                cam.orthographic = true;
                DontDestroyOnLoad(cam.gameObject);
            }
            Db.Load();
            State.Load();
            SfxInit(); State.InitSlot();
        }

        public void Go(string s)
        {
            if (C1.On && s != "kitchen") { if (C1.panel == null) Ask("C-1グランプリをやめて、タイトルに戻りますか？（ここまでの点数は残りません）", "やめる", () => { C1.Quit(); Go("title"); }); return; }
            if (s != "kitchen") Undo.Clear();   // キッチンから出たら戻せない（買い物などが二重にならないように）
            if (!swBackNow && s != screen && screen != "title") { hist.Add(screen); if (hist.Count > 30) hist.RemoveAt(0); }   // 戻る用の履歴
            if (s == "title") hist.Clear();
            if (s != screen && screen != null) scrollMem[screen] = scroll;   // 戻ったときに同じ位置へ（swipeback.js）
            var keep = s != screen && (swBackNow || s == "hub") && scrollMem.TryGetValue(s, out var sv) ? sv : (s == screen ? scroll : Vector2.zero);
            screen = s; scroll = keep; sheetDraw = null;
        }

        // ---- 左はしから右へなぞると、ひとつ前の画面に戻る（ブラウザ版 swipeback.js）----
        readonly System.Collections.Generic.List<string> hist = new System.Collections.Generic.List<string>();
        readonly System.Collections.Generic.Dictionary<string, Vector2> scrollMem = new System.Collections.Generic.Dictionary<string, Vector2>();
        bool swBackNow; Vector2? swStart; float swDx, swDy;
        /// <summary>確認・ポップアップが開いていれば閉じる。なければひとつ前の画面へ</summary>
        public bool GoBack()
        {
            if (askText != null) { askText = null; return true; }
            if (sheetDraw != null) { CloseSheet(); return true; }
            if (screen == "title") return false;
            string to = null;
            while (hist.Count > 0 && (to == null || to == screen)) { to = hist[hist.Count - 1]; hist.RemoveAt(hist.Count - 1); }
            if (to == null || to == screen) { if (screen == "hub") return false; to = "hub"; }
            swBackNow = true; try { Go(to); } finally { swBackNow = false; }
            return true;
        }
        /// <summary>キッチンの台の場所（ここから始めたときは戻らない）</summary>
        Rect KitchenStageR()
        {
            switch (station) { case "pan": return panR; case "bowl": return bowlR; case "pot": return potR; case "plate": return plateR; case "oven": return ovenR; case "sushi": return suR; default: return boardR; }
        }
        /// <summary>画面を描く前に呼ぶ。なぞり終わりで戻ったら、その指の操作はほかに渡さない</summary>
        void SwipeBackInput()
        {
            var e = Event.current; if (screen == "title") { swStart = null; return; }
            if (e.type == EventType.MouseDown)
            {
                swStart = null;
                var m = e.mousePosition;
                if (m.x <= 24 && !(screen == "kitchen" && m.y >= KitchenStageR().y && m.y <= KitchenStageR().yMax)) { swStart = m; swDx = swDy = 0; }
            }
            else if (e.type == EventType.MouseDrag && swStart.HasValue)
            {
                swDx = e.mousePosition.x - swStart.Value.x; swDy = e.mousePosition.y - swStart.Value.y;
                if (Mathf.Abs(swDy) > 30 && Mathf.Abs(swDy) > swDx) swStart = null;   // たてになぞったらスクロールにまかせる
            }
            else if (e.type == EventType.MouseUp && swStart.HasValue)
            {
                swStart = null;
                if (swDx >= 70 && Mathf.Abs(swDy) < swDx * .6f && GoBack()) e.Use();
            }
        }
        /// <summary>なぞっているあいだの矢印</summary>
        void SwipeBackDraw()
        {
            if (!swStart.HasValue || swDx < 8) return;
            float t = Mathf.Min(1, swDx / 70f), s = 34 + 10 * t; var r = new Rect(Mathf.Min(swDx, 70) * .6f - 30 + (44 - s) / 2, swStart.Value.y - s / 2, s, s);
            Ui.Box(r, t >= 1 ? Ui.Gold : new Color(.12f, .08f, .05f, .9f), Ui.Gold, 1.5f);
            Ui.Text(r, "<", 22, t >= 1 ? Ui.Hex("#22160e") : Ui.Gold2, TextAnchor.MiddleCenter, false);
        }

        public void Ask(string text, string ok, Action doIt) { askText = text; askOk = ok; askDo = doIt; }
        List<string> welNames = new List<string>(); float welUntil;
        public void Toast(string msg)
        {
            // 「いらっしゃいませ！」が続いたときは、1つにまとめて名前を並べる（ブラウザ版 rest3.js）
            var m = msg == null ? null : System.Text.RegularExpressions.Regex.Match(msg, "^いらっしゃいませ！ (.+?)：");
            float now = Time.realtimeSinceStartup;
            if (m != null && m.Success)
            {
                if (welNames.Count > 0 && now < welUntil && now < toastUntil) { welNames.Add(m.Groups[1].Value); msg = $"いらっしゃいませ！ {string.Join("・", welNames)}（{welNames.Count}人）"; }
                else { welNames.Clear(); welNames.Add(m.Groups[1].Value); }
                welUntil = now + 2.4f;
            }
            else welNames.Clear();
            toastMsg = msg; toastUntil = now + 2.8f;
        }
        /// <summary>下からポップアップを出す。draw は中身の場所を受け取って、使った高さを返す</summary>
        /// <summary>ポップアップの最低の高さ（大きく出したいとき。Sheet を呼ぶと 0 に戻る）</summary>
        float sheetMin;
        public void Sheet(string title, Func<Rect, float> draw) { sheetTitle = title; sheetDraw = draw; sheetScroll = Vector2.zero; sheetMin = 0; sheetTopY = 0; }
        float sheetTopY;   // 0 より大きいとき、ポップアップの上の端（調味料は調理台の絵の下から）
        public void CloseSheet() { sheetDraw = null; }

        // ---- 指でなぞってスクロール（なぞったときはボタンを押したことにしない）----
        Vector2 downPos; bool dragging;
        void DragScroll()
        {
            var e = Event.current;
            if (e.type == EventType.MouseDown) { downPos = e.mousePosition; dragging = false; }
            else if (e.type == EventType.MouseDrag)
            {
                if (!dragging && (e.mousePosition - downPos).sqrMagnitude > 64) dragging = true;
                if (dragging) { scroll.y = Mathf.Clamp(scroll.y - e.delta.y, 0, Mathf.Max(0, contentH - viewH)); e.Use(); }
            }
            else if (e.type == EventType.MouseUp && dragging) { dragging = false; GUIUtility.hotControl = 0; e.Use(); }
        }

        /// <summary>縦にスクロールする中身を描く（draw は高さを返す）</summary>
        void Scroll(Func<float> draw) => Scroll(new Rect(0, 0, Ui.W, Ui.H), draw);
        /// <summary>view の中だけ縦にスクロールする（上下に固定の帯がある画面用）</summary>
        void Scroll(Rect view, Func<float> draw)
        {
            viewH = view.height;
            scroll.y = Mathf.Clamp(scroll.y, 0, Mathf.Max(0, contentH - viewH));
            scroll = GUI.BeginScrollView(view, scroll, new Rect(0, 0, view.width - 1, Mathf.Max(contentH, view.height)), false, false, GUIStyle.none, GUIStyle.none);
            contentH = draw();
            GUI.EndScrollView();
        }

        /// <summary>画面の上の帯（もどる・題名・所持金）。下の端の y を返す</summary>
        float TopBar(string title, string back = "hub")
        {
            var r = new Rect(0, 0, Ui.W, 58);
            Ui.Grad(r, Ui.Hex("#3a2716"), Ui.Hex("#22160e"));
            Ui.Fill(new Rect(0, r.yMax - 1.5f, Ui.W, 1.5f), Ui.Gold);
            if (C1.On) title = "C-1グランプリ";
            if (Ui.Button(new Rect(8, 9, 92, 40), C1.On ? "やめる" : "< もどる", 15)) Go(back); TutMark("back", new Rect(8, 9, 92, 40));
            Ui.Text(new Rect(108, 0, Ui.W - 216, 58), title, 21, Ui.Gold2, TextAnchor.MiddleCenter, false);
            if (State.S != null && !C1.On) Ui.Text(new Rect(Ui.W - 150, 0, 140, 58), State.Yen(State.S.money), 17, Ui.Accent, TextAnchor.MiddleRight, false);
            return r.yMax;
        }

        /// <summary>横にならべる切りかえボタン。押されたら true</summary>
        static bool Tab(Rect r, string label, bool on, int size = 14, bool enabled = true)
        {
            Ui.Fill(r, on ? Ui.Accent : new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .7f));
            var ir = new Rect(r.x + 1.2f, r.y + 1.2f, r.width - 2.4f, r.height - 2.4f);
            if (on) Ui.Grad(ir, Ui.Hex("#ffe2a0"), Ui.Hex("#de9330")); else Ui.Fill(ir, Ui.Hex("#2c1e13"));
            Ui.Text(r, label, size, on ? Ui.Hex("#3a1d05") : enabled ? Ui.Ink : Ui.Muted, TextAnchor.MiddleCenter, false, !on);
            return enabled && Ui.Hit(r);
        }

        /// <summary>品質の星（★の数）</summary>
        static string Stars(int q) => new string('★', Mathf.Clamp(q, 0, 5));

        /// <summary>食材の絵（なければ色の四角）</summary>
        /// <summary>在庫の絵：保存した料理は、その料理の絵（あれば）</summary>
        static void LotIcon(Rect r, Lot l)
        {
            if (l.dish != null) { var R = Db.Recipes.FirstOrDefault(q => q.name == l.dishName); var t = R?.art != null ? Img.Spr(R.art) : null; if (t != null) { Ui.Fill(r, new Color(1, 1, 1, .06f)); Ui.Fit(new Rect(r.x + 2, r.y + 2, r.width - 4, r.height - 4), t); return; } }
            IngIcon(r, l.id);
        }
        static void IngIcon(Rect r, string id)
        {
            Ui.Fill(r, new Color(1, 1, 1, .06f));
            var t = Db.Icon(id);
            if (t != null) { Ui.Fit(new Rect(r.x + 2, r.y + 2, r.width - 4, r.height - 4), t); return; }
            var I = Db.I(id); Ui.Fill(new Rect(r.x + 6, r.y + 6, r.width - 12, r.height - 12), Ui.Hex(I?.liq ?? I?.col ?? "#cccccc"));
        }

        /// <summary>ひらがな・カタカナを区別せずに探す（ブラウザ版の qHit と同じ考え）</summary>
        static string Kana(string t)
        {
            var sb = new System.Text.StringBuilder();
            foreach (var c in (t ?? "").ToLowerInvariant()) sb.Append(c >= '\u30a1' && c <= '\u30f6' ? (char)(c - 0x60) : c);
            return sb.ToString();
        }
        static bool Match(string q, params string[] fields)
        {
            q = Kana(q.Trim()); if (q == "") return true;
            foreach (var w in q.Split(new[] { ' ', '\u3000' }, StringSplitOptions.RemoveEmptyEntries))
            {
                bool hit = false; foreach (var f in fields) if (Kana(f).Contains(w)) { hit = true; break; }
                if (!hit) return false;
            }
            return true;
        }

        static GUIStyle _field;
        /// <summary>文字を入れる欄</summary>
        static string Field(Rect r, string v, string placeholder)
        {
            if (_field == null) { _field = new GUIStyle(GUI.skin.textField) { font = Ui.Font, fontSize = 16, alignment = TextAnchor.MiddleLeft, padding = new RectOffset(10, 10, 4, 4) }; }
            Ui.Box(r, Ui.Hex("#160e09"), Ui.Gold, 1.2f);
            var st = _field; st.normal.textColor = st.focused.textColor = st.hover.textColor = Ui.Ink;
            st.normal.background = st.focused.background = st.hover.background = null;
            var nv = GUI.TextField(r, v ?? "", 40, st);
            if (string.IsNullOrEmpty(nv)) Ui.Text(new Rect(r.x + 11, r.y, r.width - 20, r.height), placeholder, 14, Ui.Muted, TextAnchor.MiddleLeft, false, false);
            return nv;
        }

        void OnGUI()
        {
            Ui.Begin();
            Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), Ui.Bg);
            bool nav = NavShown; if (nav) Ui.H -= NavH;   // 下のメニューの分だけ画面をせまく
            Ui.Block = askText != null || sheetDraw != null || (C1.On && C1.panel != null);
            C1Tick(); ShopLvNotice();
            TutTargetUpdate();
            BentoTick(); { var mkm = Makanai.Tick(State.S); if (mkm != null) Toast(mkm); }
            SwipeBackInput();
            if (screen == "cafe" && Event.current.type == EventType.MouseDown) cafeHold = cafeSceneR.Contains(Event.current.mousePosition);
            if (!Ui.Block && screen != "kitchen" && screen != "fish" && screen != "title" && !(screen == "cafe" && cafeHold)) DragScroll();   // キッチンは なぞる操作をつかうので画面スクロールしない
            switch (screen)
            {
                case "title": scroll = Vector2.zero; TitleGUI(); break;   // タイトルは1画面に収めるので、上下に動かさない
                case "hub": Scroll(HubGUI); break;
                case "shop": ShopGUI(); break;
                case "inv": InvGUI(); break;
                case "kitchen": KitchenUndoGUI(); break;
                case "recipes": RecipesGUI(); break;
                case "tools": ToolsGUI(); break;
                case "layout": LayoutGUI(); break;
                case "rest": RestGUI(); break;
                case "staff": StaffGUI(); break;
                case "cafe": CafeGUI(); break;
                case "contest": ContestGUI(); break;
                case "status": StatusGUI(); break;
                case "dex": DexGUI(); break;
                case "farm": FarmGUI(); break;
                case "forage": ForageGUI(); break;
                case "fish": FishGUI(); break;
                case "research": ResearchGUI(); break;
                case "ranch": RanchGUI(); break;
                case "aqua": AquaGUI(); break;
                case "factory": FactoryGUI(); break;
                case "market": MarketGUI(); break;
                case "hq": HqGUI(); break;
                case "butcher": ButcherGUI(); break;
                default: SoonGUI(); break;
            }
            if (!Ui.Block && !C1.On) TutBarGUI();
            if (nav) NavGUI();
            Ui.Block = askText != null;
            C1Overlay();
            if (sheetDraw != null) SheetGUI();
            Ui.Block = false;
            if (askText != null) AskGUI();
            SwipeBackDraw();
            // 料理完成の画面が開いているあいだは知らせを待たせる（点数にかぶせない）。閉じたら出す
            if (toastMsg != null && sheetDraw != null && sheetTitle == "料理完成") toastUntil = Mathf.Max(toastUntil, Time.realtimeSinceStartup + 2.8f);
            else if (toastMsg != null && Time.realtimeSinceStartup < toastUntil)
            {
                float w = Mathf.Min(500, Ui.W - 24), th = Ui.TextH(toastMsg, w - 28, 15) + 22;
                var r = new Rect((Ui.W - w) / 2, 66, w, th);
                Ui.Box(r, new Color(.1f, .06f, .03f, .95f), Ui.Accent, 1.5f);
                Ui.Text(new Rect(r.x + 14, r.y + 11, w - 28, th - 22), toastMsg, 15, Ui.Ink, TextAnchor.MiddleCenter);
            }
        }

        Vector2 shDown; bool shDrag;
        void SheetGUI()
        {
            var e = Event.current;
            Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), new Color(0, 0, 0, sheetTopY > 0 ? .12f : .55f));
            if (sheetTopY > 0) sheetMin = Ui.H - sheetTopY;
            float maxH = sheetTopY > 0 ? Mathf.Max(240, Ui.H - sheetTopY) : Ui.H * .82f, h = Mathf.Max(Mathf.Min(maxH, sheetH + 70), Mathf.Min(maxH, sheetMin));
            var r = new Rect(0, Ui.H - h, Ui.W, h);
            // 外をさわったら閉じる
            if (e.type == EventType.MouseDown && !r.Contains(e.mousePosition) && askText == null) { sheetDraw = null; e.Use(); return; }
            Ui.Box(r, Ui.Bg2, Ui.Gold, 2);
            Ui.Fill(new Rect(Ui.W / 2 - 30, r.y + 7, 60, 4), Ui.Muted);
            Ui.Text(new Rect(16, r.y + 14, Ui.W - 110, 40), sheetTitle, 19, Ui.Gold2, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(Ui.W - 92, r.y + 14, 80, 38), "閉じる", 14)) { sheetDraw = null; return; }
            var view = new Rect(0, r.y + 60, Ui.W, h - 64);
            var draw = sheetDraw;
            // ポップアップの中も指でなぞってスクロール
            // （なぞってスクロールしたときは、指をはなしてもボタンを押したことにしない：調味料などがうっかり入らないように）
            if (e.type == EventType.MouseDown && view.Contains(e.mousePosition)) { shDown = e.mousePosition; shDrag = false; }
            if (e.type == EventType.MouseDrag && view.Contains(e.mousePosition))
            {
                if (!shDrag && (e.mousePosition - shDown).sqrMagnitude > 64) shDrag = true;
                if (shDrag) { if (sheetH > view.height) sheetScroll.y = Mathf.Clamp(sheetScroll.y - e.delta.y, 0, sheetH - view.height); e.Use(); }
            }
            if (e.type == EventType.MouseUp && shDrag) { shDrag = false; GUIUtility.hotControl = 0; e.Use(); }
            sheetScroll = GUI.BeginScrollView(view, sheetScroll, new Rect(0, 0, Ui.W - 1, Mathf.Max(sheetH, view.height)), false, false, GUIStyle.none, GUIStyle.none);
            sheetH = draw(new Rect(16, 0, Ui.W - 32, 0)) + 10;
            GUI.EndScrollView();
        }

        void AskGUI()
        {
            Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), new Color(0, 0, 0, 0.6f));
            float w = Mathf.Min(460, Ui.W - 32), th = Ui.TextH(askText, w - 40, 17), h = th + 110;
            var r = new Rect((Ui.W - w) / 2, (Ui.H - h) / 2, w, h);
            // 外（暗いところ）を押したら「やめる」と同じ（ユーザーの希望）
            if (Event.current.type == EventType.MouseDown && !r.Contains(Event.current.mousePosition) && !C1.On) { askText = null; Event.current.Use(); return; }
            Ui.Box(r, Ui.Bg2, Ui.Gold, 2);
            Ui.Text(new Rect(r.x + 20, r.y + 20, w - 40, th), askText, 17, Ui.Ink);
            if (Ui.Button(new Rect(r.x + 20, r.yMax - 66, (w - 50) / 2, 46), "やめる", 16)) askText = null;
            if (Ui.Button(new Rect(r.x + 30 + (w - 50) / 2, r.yMax - 66, (w - 50) / 2, 46), askOk, 16, true)) { var d = askDo; askText = null; d?.Invoke(); }
        }

        // ================= タイトル =================
        float TitleGUI()
        {
            float x = 16, w = Ui.W - 32, y = 18;
            bool has = State.AnySave;
            var hero = Img.Get("title", "hero");
            // 1画面に収める：画面が低いときは、上の絵とカードを低くする（文と並びはそのまま。ブラウザ版 c1gp.js の titleFit と同じ考え）
            float heroH = hero != null ? Mathf.Min(w * hero.height / hero.width, 210) : 0, th = 150;
            float fixedH = 18 + (hero != null ? 8 : 0) + 64 + (has ? 74 : 0) + 36 + 2 * 12 + 80 + 96 + 12;
            float over = fixedH + heroH + 2 * th - Ui.H;
            if (over > 0) { float cut = Mathf.Min(over, heroH - 110); heroH -= cut; over -= cut; }
            if (over > 0) th = Mathf.Max(96, th - over / 2);
            if (hero != null) { Ui.Cover(new Rect(x, y, w, heroH), hero, 0f); y += heroH + 8; }   // 上を見せて低めに（hubnav.js）
            Ui.Text(new Rect(x, y, w, 80), "食材を買い、洗い、皮をむき、切り、混ぜ、焼き、煮込み、\n味を調えて盛り付ける。あなたの操作で食材の状態が変わり、料理が変わる。", 14, Ui.Muted, TextAnchor.UpperCenter);
            y += 64;
            if (has)
            {
                if (Ui.Button(new Rect(x + 40, y, w - 80, 58), "続きから", 22, true)) SlotPickSheet(null);
                y += 74;
            }
            Ui.Fill(new Rect(x, y + 12, w, 1), Ui.Gold);
            var lab = has ? "新しく始める（枠を選べます）" : "スタート環境を選ぶ";
            Ui.Fill(new Rect(x + w / 2 - 110, y, 220, 24), Ui.Bg);
            Ui.Text(new Rect(x, y, w, 24), lab, 14, Ui.Gold2, TextAnchor.MiddleCenter);
            y += 36;
            // 4つの環境は2列×2段のタイル（絵を背景に、名前と説明を下に）
            float tw = (w - 10) / 2; int k = 0;
            foreach (var e in Db.Envs)
            {
                var r = new Rect(x + (k % 2) * (tw + 10), y + (k / 2) * (th + 12), tw, th); k++;
                Ui.Box(r, Ui.Bg2, Ui.Gold, 1.5f);
                var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3);
                Ui.Cover(ir, Img.Get("title", e.tag));
                Ui.Grad(new Rect(ir.x, ir.y + ir.height * 0.35f, ir.width, ir.height * 0.65f), new Color(0.1f, 0.06f, 0.03f, 0.1f), new Color(0.1f, 0.06f, 0.03f, 0.95f));
                Ui.Fill(new Rect(ir.x + 8, ir.y + 8, 26, 26), Ui.Accent);
                Ui.Text(new Rect(ir.x + 8, ir.y + 8, 26, 26), e.tag, 15, Ui.Hex("#3a1d05"), TextAnchor.MiddleCenter, false, false);
                bool tall = th >= 130;   // 低いカードは説明を出さずに名前だけ
                Ui.Text(new Rect(ir.x + 10, ir.yMax - (tall ? 76 : 36), ir.width - 20, 26), e.name, FitFont(e.name, ir.width - 20, 17), Ui.Gold2, TextAnchor.MiddleLeft, false);
                if (tall) Ui.Text(new Rect(ir.x + 10, ir.yMax - 50, ir.width - 20, 46), e.desc, 11, Ui.Ink);
                if (Ui.Hit(r)) SlotPickSheet(e.id);
            }
            y += ((k + 1) / 2) * (th + 12);
            Ui.Text(new Rect(x, y + 4, w, 50), "どこから始めても、あとからすべての遊び方ができます。\nセーブはこの端末に自動保存されます。", 12, Ui.Muted, TextAnchor.UpperCenter);
            Ui.Text(new Rect(x, y + 50, w, 20), "Unity版 " + Version, 11, Ui.Muted, TextAnchor.UpperCenter);
            y += 80; y += C1TitleButton(x, y, w);   // C-1グランプリはいちばん下
            return y + 20;
        }

        public static string Version
        {
            get { var t = Resources.Load<TextAsset>("CookingLife/version"); return t != null ? t.text.Trim() : ""; }
        }

        // ================= どこへ行く？（行き先画面） =================
        static readonly (string id, string name, string desc)[] HubMain =
        {
            ("kitchen", "キッチン", "自由に料理を作る・研究する"), ("cafe", "カフェ・バー", "コーヒー焙煎・紅茶・カクテル"),
            ("rest", "レストラン", "お店を開くと営業できます"), ("shop", "食材ショップ", "食材を買う"),
            ("inv", "冷蔵庫・在庫", "保存・冷凍・加工"), ("recipes", "レシピ図鑑", "マイレシピ・定番料理"),
        };
        static readonly (string id, string name, string desc)[] HubProd =
        {
            ("farm", "農場", "野菜を育てる"), ("ranch", "牧場", "牛・豚・鶏・羊・ヤギ"), ("aqua", "養殖場", "魚・エビ・貝・海藻"),
            ("fish", "釣り場", "堤防/磯/清流"), ("forage", "食材採集", "山・海・森"),
        };
        static readonly (string id, string name, string desc)[] HubMng =
        {
            ("staff", "スタッフ", "採用・育成"), ("tools", "調理器具・設備", "包丁・フライパン・設備の拡張"),
            ("status", "料理人ステータス", "包丁・火・味"), ("research", "部位研究・解体", "部位比較・熟成"), ("dex", "食材図鑑", "発見した食材"),
            ("contest", "料理コンテスト", "出るのは自由・賞金がもらえる"),
        };

        float HubGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return 0; }
            LoginBonusCheck();
            float x = 12, w = Ui.W - 24, y = 10;
            var logo = Img.Get("hub2", "logo");
            if (logo != null) { Ui.Fit(new Rect(x, y, w, 56), logo); y += 60; }   // ホームを1画面に収めるため小さめ（hubnav.js）
            // 状態の帯
            var chips = new[] { ($"{S.day}日目 {S.WeekDay}", $"{S.Season}・{S.Weather}"), (S.Clock, "時刻"), (State.Yen(S.money), "所持金") };
            int n = chips.Length + (S.restOwned ? 1 : 0); float cw = (w - (n - 1) * 6) / n;
            for (int i = 0; i < n; i++)
            {
                var r = new Rect(x + i * (cw + 6), y, cw, 50);
                Ui.Box(r, new Color(0.18f, 0.11f, 0.07f, 0.95f), Ui.Gold, 1.2f);
                string a = i < chips.Length ? chips[i].Item1 : new string('★', (int)Math.Round(S.rep)), b = i < chips.Length ? chips[i].Item2 : "評判";
                Ui.Text(new Rect(r.x, r.y + 5, r.width, 24), a, 15, Ui.Gold2, TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(r.x, r.y + 28, r.width, 18), b, 11, Ui.Muted, TextAnchor.MiddleCenter, false);
            }
            y += 58;
            float bw = (w - 8) / 2;
            TutMark("endday", new Rect(x, y, bw, 40));
            if (Ui.Button(new Rect(x, y, bw, 40), "一日を終える", 15)) Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => EndDayNow());
            {   // 実績・設定（称号・実績の行はここにまとめる：compact.js）
                var A = Ach.Get(S); int an = Ach.All.Count(a => A.got.ContainsKey(a.id)); float hw = (bw - 8) / 2;
                if (Ui.Button(new Rect(x + bw + 8, y, hw, 40), $"実績 {an}/{Ach.All.Length}", 13)) AchSheet();
                if (Ui.Button(new Rect(x + bw + 16 + hw, y, hw, 40), "設定", 15)) SettingsSheet();
            }
            y += 52;
            if (TutOn)
            {   // 案内中は、最初に使うものだけ
                var keep = HubMain.Where(c => c.id == "kitchen" || c.id == "shop" || c.id == "inv" || (c.id == "rest" && S.restOwned)).ToArray();
                float kw = (w - 8) / 2;
                for (int i = 0; i < keep.Length; i++) BigCard(new Rect(x + (i % 2) * (kw + 8), y + (i / 2) * 118, kw, 110), keep[i]);
                y += ((keep.Length + 1) / 2) * 118 + 6;
                Ui.Text(new Rect(x, y, w, 40), "案内が終わると、ほかの場所（カフェ・農場・スタッフなど）も表示されます", 12, Ui.Muted, TextAnchor.MiddleCenter, true);
                return y + 60;
            }
            y = TodayChips(x, y, w);   // 目標・依頼・メモは3つのボタン（押すとポップアップ：compact.js）
            y = EventGUI(x, y, w);
            y = MakanaiHub(x, y, w);   // まかない・空腹度（タブの上：makanai.js）

            // メイン｜生産・調達｜育成・管理 をタブで切りかえて、1画面に収める（hubnav.js）
            y = HubTabs(x, y, w);
            float mw = (w - 8) / 2, sw2 = (w - 8) / 2;
            if (hubTab == 0)
            {
                for (int i = 0; i < HubMain.Length; i++) BigCard(new Rect(x + (i % 2) * (mw + 8), y + (i / 2) * 118, mw, 110), HubMain[i]);
                y += 3 * 118 + 6;
                y = DiaryHubButtons(x, y, w);   // 献立・日記・お弁当はメインのすぐ下
            }
            else if (hubTab == 1)
            {
                // 生産・調達：3列＋2列
                float sw3p = (w - 2 * 8) / 3;
                for (int i = 0; i < HubProd.Length; i++)
                {
                    bool top = i < 3; var rr = top ? new Rect(x + i * (sw3p + 8), y, sw3p, 140) : new Rect(x + (i - 3) * (sw2 + 8), y + 148, sw2, 140);
                    SmallCard(rr, HubProd[i], false);
                }
                y += 296;
            }
            else
            {
                // 育成・管理：3列のそろったタイル
                float sw3 = (w - 2 * 8) / 3;
                for (int i = 0; i < HubMng.Length; i++) SmallCard(new Rect(x + (i % 3) * (sw3 + 8), y + (i / 3) * 106, sw3, 98), HubMng[i], false);
                y += (HubMng.Length + 2) / 3 * 106 + 6;
                y = BizCards(x, y, w);
                y = FactoryCard(x, y, w);
            }
            return y + 20;
        }

        int hubTab;
        static readonly string[] HubTabNames = { "メイン", "生産・調達", "育成・管理" };
        /// <summary>ホームのタブ（くぼみの中に3つ。選んでいるのは金色）</summary>
        float HubTabs(float x, float y, float w)
        {
            var well = new Rect(x, y, w, 46);
            Ui.Fill(well, Ui.Hex("#170e07")); Ui.Fill(new Rect(x, y, w, 3), new Color(0, 0, 0, 0.5f)); Ui.Fill(new Rect(x, well.yMax - 1, w, 1), new Color(1f, 0.86f, 0.62f, 0.12f));
            float tw = (w - 8 - 8) / 3;
            for (int i = 0; i < 3; i++)
            {
                var r = new Rect(x + 4 + i * (tw + 4), y + 4, tw, 38);
                if (i == hubTab) { if (Ui.Button(r, HubTabNames[i], 14, true)) { } }
                else
                {
                    Ui.Text(r, HubTabNames[i], 14, Ui.Muted, TextAnchor.MiddleCenter, false);
                    if (Ui.Hit(r)) hubTab = i;
                }
            }
            return y + 56;
        }

        // ---- 画面の下にいつも出ているメニュー（hubnav.js）。キッチンとタイトルでは出さない ----
        const float NavH = 64;
        bool NavShown => State.S != null && screen != "title" && screen != "kitchen";
        static readonly (string id, string name)[] NavItems = { ("hub", "ホーム"), ("kitchen", "キッチン"), ("shop", "ショップ"), ("inv", "冷蔵庫"), ("more", "ほか") };
        /// <summary>ホームを押したら、いつもホームの「メイン」のいちばん上に戻る（hubnav.js の hnHome）</summary>
        void HomeTop() { CloseSheet(); hubTab = 0; scrollMem.Remove("hub"); Go("hub"); scroll = Vector2.zero; }
        void NavGUI()
        {
            float y = Ui.H, w = Ui.W;
            Ui.Grad(new Rect(0, y, w, NavH), Ui.Hex("#2e1e11"), Ui.Hex("#1a1008"));
            Ui.Fill(new Rect(0, y, w, 1.5f), Ui.Hex("#8a6435")); Ui.Fill(new Rect(0, y - 6, w, 6), new Color(0, 0, 0, 0.25f));
            bool inMain = NavItems.Any(n => n.id == screen);
            float bw = (w - 12) / NavItems.Length;
            for (int i = 0; i < NavItems.Length; i++)
            {
                var n = NavItems[i]; var r = new Rect(6 + i * bw + 2, y + 8, bw - 4, NavH - 16);
                bool on = n.id == screen || (!inMain && n.id == "more");
                if (on) { if (Ui.Button(r, n.name, 13, true)) { if (n.id == "more") NavAllSheet(); else if (n.id == "hub") HomeTop(); } }
                else
                {
                    Ui.Text(r, n.name, 13, Ui.Muted, TextAnchor.MiddleCenter, false);
                    if (Ui.Hit(r)) { if (n.id == "more") NavAllSheet(); else if (n.id == "hub") HomeTop(); else Go(n.id); }
                }
            }
        }
        static readonly (string g, (string id, string name)[] L)[] NavAll =
        {
            ("メイン", new[] { ("kitchen", "キッチン"), ("cafe", "カフェ・バー"), ("rest", "レストラン"), ("shop", "食材ショップ"), ("inv", "冷蔵庫・在庫"), ("recipes", "レシピ図鑑") }),
            ("料理のまわり", new[] { ("@plan", "今日の献立"), ("@cancook", "作れる料理"), ("@bento", "お弁当"), ("@diary", "料理日記") }),
            ("生産・調達", new[] { ("farm", "農場"), ("ranch", "牧場"), ("aqua", "養殖場"), ("fish", "釣り場"), ("forage", "食材採集") }),
            ("育成・管理", new[] { ("staff", "スタッフ"), ("tools", "調理器具・設備"), ("status", "料理人ステータス"), ("market", "市場"), ("hq", "本社・経営"), ("factory", "食品工場"), ("research", "部位研究・解体"), ("dex", "食材図鑑"), ("contest", "料理コンテスト") })
        };
        void NavAllSheet()
        {
            Sheet("ほかの場所へ", rr =>
            {
                float x = rr.x, y = rr.y, w = rr.width, cw = (w - 12) / 3;
                foreach (var (g, L) in NavAll)
                {
                    Ui.Text(new Rect(x, y, w, 24), g, 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 28;
                    for (int i = 0; i < L.Length; i++)
                    {
                        var (id, name) = L[i]; var r = new Rect(x + (i % 3) * (cw + 6), y + (i / 3) * 52, cw, 44);
                        if (Ui.Button(r, name, FitFont(name, cw - 10, 13)))
                        {
                            CloseSheet();
                            if (id == "@plan") PlanSheet(); else if (id == "@cancook") CanCookSheet(); else if (id == "@bento") BentoSheet(); else if (id == "@diary") DiarySheet();
                            else Go(id);
                            return y - rr.y;
                        }
                    }
                    y += (L.Length + 2) / 3 * 52 + 6;
                }
                y += 8;
                if (Ui.Button(new Rect(x, y, w, 46), "タイトルに戻る", 14)) { State.Save(); CloseSheet(); Go("title"); return y - rr.y; }
                y += 52;
                return y - rr.y + 6;
            });
        }

        float Section(float x, float y, float w, string ic, string title)
        {
            var t = Img.Get("hub2", ic);
            if (t != null) Ui.Fit(new Rect(x, y, 30, 30), t);
            Ui.Text(new Rect(x + 36, y, 200, 30), title, 20, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Fill(new Rect(x + 36 + 20 * title.Length + 14, y + 15, w - (36 + 20 * title.Length + 14), 1), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, 0.6f));
            return y + 38;
        }

        void BigCard(Rect r, (string id, string name, string desc) c)
        {
            TutMark("card:" + c.id, r);
            var S = State.S;
            if (c.id == "shop") c.desc = $"{Db.Shops.Count(x => S.ShopOpen(x))}店で買い物できます";
            if (c.id == "inv") c.desc = $"保存・冷凍（{S.inv.Count}品）";
            if (c.id == "kitchen") c.desc = S.board.Count > 0 ? "まな板に食材があります" : "まな板で食材を切る";
            if (c.id == "contest" && S.contest != null) c.desc = "出場中";
            if (c.id == "rest" && S.restOwned) c.desc = S.rest.open ? $"営業中（お客さん{S.rest.cust.Count}人）" : $"客席{S.rest.seats}席・メニュー{S.rest.menu.Count}品";
            Ui.Fill(r, Ui.Gold);
            var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3);
            Ui.Fill(ir, new Color(0.13f, 0.08f, 0.05f, 1f));
            Ui.Cover(new Rect(ir.xMax - ir.width * 0.44f, ir.y, ir.width * 0.44f, ir.height), Img.Get("hub2", "p_" + c.id));   // 絵は右に寄せる
            Ui.GradH(new Rect(ir.xMax - ir.width * 0.44f, ir.y, ir.width * 0.3f, ir.height), new Color(0.13f, 0.08f, 0.05f, 1f), new Color(0.13f, 0.08f, 0.05f, 0f));   // 文字の後ろを暗く
            var ic = Img.Get("hub2", "i_" + c.id);
            if (ic != null) Ui.Fit(new Rect(ir.x + 6, ir.y + 8, 34, 34), ic);
            Ui.Text(new Rect(ir.x + 44, ir.y + 10, ir.width - 50, 30), c.name, 18, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(ir.x + 10, ir.y + 48, ir.width * 0.62f, 56), c.desc, 13, Ui.Ink);
            if (Ui.Hit(r)) Open(c.id, c.name);
        }

        /// <summary>行き先のカードを押したとき（できている画面へ。まだのものは「準備中」）</summary>
        void Open(string id, string name)
        {
            if (id == "shop" || id == "inv" || id == "kitchen" || id == "recipes" || id == "tools" || id == "layout" || id == "rest" || id == "staff" || id == "cafe" || id == "contest" || id == "status" || id == "dex" || id == "farm" || id == "forage" || id == "fish" || id == "research" || id == "ranch" || id == "aqua" || id == "factory") Go(id); else Go("soon:" + id + ":" + name);
        }

        /// <summary>食品工場の横長カード（factoryui.js の renderHub 上書き）</summary>
        float FactoryCard(float x, float y, float w)
        {
            var S = State.S; var F = Factory.F(S); if (F.size != null && facTick++ % 60 == 0) Factory.Tick(S, false);
            var conds = Factory.UnlockConds(S);
            string sub = !F.unlocked ? $"建てる条件 {conds.Count(c => c.v >= c.need)}/{conds.Length}" : F.size == null ? "建てられます" : $"{F.lines.Count(L => L.batch != null)}/{F.lines.Count}ライン稼働・注文{F.orders.Count(o => o.status == "offer" || o.status == "accepted")}";
            if (!F.unlocked)
            {
                // まだ使えないときは小さい1行
                var lr = new Rect(x, y, w, 40); Ui.Box(lr, new Color(.12f, .08f, .05f, .7f), Ui.Hex("#6b5230"), 1f);
                Ui.Text(new Rect(lr.x + 14, lr.y, lr.width * .6f, lr.height), "食品工場（まだ建てられません）", 14, Ui.Muted, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(lr.x, lr.y, lr.width - 14, lr.height), sub, 12, Ui.Muted, TextAnchor.MiddleRight, false);
                if (Ui.Hit(lr)) Go("factory");
                return y + 48;
            }
            var r = new Rect(x, y, w, 70); Ui.Fill(r, F.unlocked ? Ui.Gold : Ui.Hex("#6a5a44"));
            var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3); Ui.Grad(ir, Ui.Hex("#4a321f"), Ui.Hex("#22160e"));
            var hd = Img.Get("factory", "head"); if (hd != null) { Ui.Cover(new Rect(ir.xMax - ir.width * .4f, ir.y, ir.width * .4f, ir.height), hd); Ui.Grad(new Rect(ir.xMax - ir.width * .4f, ir.y, ir.width * .2f, ir.height), Ui.Hex("#2c1d12"), new Color(.17f, .11f, .07f, 0)); }
            var ic = Img.Get("factory", "fac"); if (ic != null) Ui.Fit(new Rect(ir.x + 8, ir.y + 10, 46, 46), ic);
            Ui.Text(new Rect(ir.x + 62, ir.y + 6, ir.width * .55f, 30), "食品工場" + (F.unlocked ? "" : "  <size=11>（まだ建てられません）</size>"), 17, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(ir.x + 62, ir.y + 36, ir.width * .55f, 24), sub, 12, Ui.Ink, TextAnchor.MiddleLeft, false);
            if (Ui.Hit(r)) Go("factory");
            return y + 78;
        }

        void SmallCard(Rect r, (string id, string name, string desc) c, bool side)
        {
            var S0 = State.S; if (c.id == "contest" && S0.contest != null) c.desc = "出場中";
            if (c.id == "ranch" && S0.ranch.animals.Count > 0) c.desc = $"{S0.ranch.animals.Count}頭羽を飼育中";
            if (c.id == "aqua" && S0.aqua.facs.Count > 0) { int rdy = S0.aqua.facs.Sum(f => f.lot != null ? Ranch.Harvestable(f.lot) : 0); c.desc = $"Lv{Ranch.AqLevel(S0)}・設備{S0.aqua.facs.Count}" + (rdy > 0 ? $"・出荷可{rdy}" : ""); }
            if (c.id == "tools") c.desc = $"包丁・フライパン・設備の拡張（保管庫Lv{S0.facStorage}）";
            if (c.id == "rest" && S0.restOwned) c.desc = S0.rest.open ? $"営業中（{S0.rest.cust.Count}人）" : $"客席{S0.rest.seats}席・メニュー{S0.rest.menu.Count}品";
            Ui.Fill(r, Ui.Gold);
            var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3);
            Ui.Grad(ir, Ui.Hex("#4a321f"), Ui.Hex("#22160e"));
            var ph = Img.Get("hub2", "p_" + c.id);
            var ic = Img.Get("hub2", "i_" + c.id);
            if (side)
            {
                // 育成・管理：絵は右下、文字は左（文字の後ろを暗く）
                float pw = Mathf.Min(ir.width * 0.4f, ir.height * 1.1f);
                if (ph != null) { var pr = new Rect(ir.xMax - pw, ir.y + ir.height * 0.25f, pw, ir.height * 0.75f); Ui.Fit(pr, ph); Ui.GradH(new Rect(pr.x, ir.y, pw * 0.4f, ir.height), Ui.Hex("#3a281a"), new Color(0.23f, 0.16f, 0.1f, 0f)); }
                if (ic != null) Ui.Fit(new Rect(ir.x + 8, ir.y + 8, 24, 24), ic);
                Ui.Text(new Rect(ir.x + 36, ir.y + 4, ir.width - 40, 32), c.name, 16, Ui.Gold2, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(ir.x + 10, ir.y + 40, ir.width - pw - 12, ir.height - 44), c.desc, 12, Ui.Ink);
            }
            else
            {
                // 生産・調達：名前と説明は上、絵は下
                float ph_h = ir.height * 0.42f;
                if (ph != null) Ui.Cover(new Rect(ir.x, ir.yMax - ph_h, ir.width, ph_h), ph);
                float tw = 22 + 4 + Ui.TextW(c.name, 16); float tx = ir.x + Mathf.Max(4, (ir.width - tw) / 2);
                if (ic != null) Ui.Fit(new Rect(tx, ir.y + 7, 22, 22), ic);
                Ui.Text(new Rect(tx + 26, ir.y + 2, ir.width - 30, 32), c.name, 16, Ui.Gold2, TextAnchor.MiddleLeft, false);
                Ui.Text(new Rect(ir.x + 6, ir.y + 34, ir.width - 12, ir.height - ph_h - 36), c.desc, 12, Ui.Ink, TextAnchor.UpperCenter);
            }
            if (Ui.Hit(r)) Open(c.id, c.name);
        }

        // ================= まだ作っていない画面 =================
        void SoonGUI()
        {
            var p = screen.Split(':'); string id = p.Length > 1 ? p[1] : "", name = p.Length > 2 ? p[2] : screen;
            float x = 16, w = Ui.W - 32;
            var ph = Img.Get("hub2", "p_" + id);
            var top = new Rect(0, 0, Ui.W, Ui.W * 0.6f);
            if (ph != null) { Ui.Cover(top, ph); Ui.Grad(new Rect(0, top.height * 0.4f, Ui.W, top.height * 0.6f + 1), new Color(0.13f, 0.08f, 0.05f, 0), Ui.Bg); }
            Ui.Text(new Rect(x, top.yMax - 20, w, 50), name, 30, Ui.Gold2, TextAnchor.MiddleCenter, false);
            Ui.Text(new Rect(x, top.yMax + 40, w, 80), "この画面はまだ準備中です。もうしばらくお待ちください。", 16, Ui.Ink, TextAnchor.UpperCenter);
            if (Ui.Button(new Rect(x + 60, top.yMax + 140, w - 120, 54), "もどる", 18, true)) Go("hub");
        }
    }
}
