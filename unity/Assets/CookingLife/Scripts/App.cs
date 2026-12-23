// 起動と画面の切りかえ
// シーンに何も置かなくても、▶ を押すと自動で起動する。画面は縦（スマホ）
using System;
using UnityEngine;

namespace CookingLife
{
    public partial class App : MonoBehaviour
    {
        public static App I;
        public string screen = "title";
        Vector2 scroll;
        float contentH;
        // 確認の窓（null なら出ていない）
        string askText, askOk; Action askDo;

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
            State.Load();
        }

        public void Go(string s) { screen = s; scroll = Vector2.zero; }

        public void Ask(string text, string ok, Action doIt) { askText = text; askOk = ok; askDo = doIt; }

        // ---- 指でなぞってスクロール（なぞったときはボタンを押したことにしない）----
        Vector2 downPos; bool dragging;
        void DragScroll()
        {
            var e = Event.current;
            if (e.type == EventType.MouseDown) { downPos = e.mousePosition; dragging = false; }
            else if (e.type == EventType.MouseDrag)
            {
                if (!dragging && (e.mousePosition - downPos).sqrMagnitude > 64) dragging = true;
                if (dragging) { scroll.y = Mathf.Clamp(scroll.y - e.delta.y, 0, Mathf.Max(0, contentH - Ui.H)); e.Use(); }
            }
            else if (e.type == EventType.MouseUp && dragging) { dragging = false; GUIUtility.hotControl = 0; e.Use(); }
        }

        /// <summary>縦にスクロールする中身を描く（draw は高さを返す）</summary>
        void Scroll(Func<float> draw)
        {
            var view = new Rect(0, 0, Ui.W, Ui.H);
            scroll = GUI.BeginScrollView(view, scroll, new Rect(0, 0, Ui.W - 1, Mathf.Max(contentH, Ui.H)), false, false, GUIStyle.none, GUIStyle.none);
            contentH = draw();
            GUI.EndScrollView();
        }

        void OnGUI()
        {
            Ui.Begin();
            Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), Ui.Bg);
            Ui.Block = askText != null;
            if (askText == null) DragScroll();
            switch (screen)
            {
                case "title": Scroll(TitleGUI); break;
                case "hub": Scroll(HubGUI); break;
                default: SoonGUI(); break;
            }
            Ui.Block = false;
            if (askText != null) AskGUI();
        }

        void AskGUI()
        {
            Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), new Color(0, 0, 0, 0.6f));
            float w = Mathf.Min(460, Ui.W - 32), th = Ui.TextH(askText, w - 40, 17), h = th + 110;
            var r = new Rect((Ui.W - w) / 2, (Ui.H - h) / 2, w, h);
            Ui.Box(r, Ui.Bg2, Ui.Gold, 2);
            Ui.Text(new Rect(r.x + 20, r.y + 20, w - 40, th), askText, 17, Ui.Ink);
            if (Ui.Button(new Rect(r.x + 20, r.yMax - 66, (w - 50) / 2, 46), "やめる", 16)) askText = null;
            if (Ui.Button(new Rect(r.x + 30 + (w - 50) / 2, r.yMax - 66, (w - 50) / 2, 46), askOk, 16, true)) { var d = askDo; askText = null; d?.Invoke(); }
        }

        // ================= タイトル =================
        float TitleGUI()
        {
            float x = 16, w = Ui.W - 32, y = 18;
            var hero = Img.Get("title", "hero");
            if (hero != null) { float hh = w * hero.height / hero.width; GUI.DrawTexture(new Rect(x, y, w, hh), hero); y += hh + 8; }
            Ui.Text(new Rect(x, y, w, 80), "食材を買い、洗い、皮をむき、切り、混ぜ、焼き、煮込み、\n味を調えて盛り付ける。あなたの操作で食材の状態が変わり、料理が変わる。", 14, Ui.Muted, TextAnchor.UpperCenter);
            y += 64;
            bool has = State.HasSave;
            if (has)
            {
                if (Ui.Button(new Rect(x + 40, y, w - 80, 58), "続きから", 22, true)) { State.Load(); Go("hub"); }
                y += 74;
            }
            Ui.Fill(new Rect(x, y + 12, w, 1), Ui.Gold);
            var lab = has ? "新しく始める（上書き）" : "スタート環境を選ぶ";
            Ui.Fill(new Rect(x + w / 2 - 110, y, 220, 24), Ui.Bg);
            Ui.Text(new Rect(x, y, w, 24), lab, 14, Ui.Gold2, TextAnchor.MiddleCenter);
            y += 36;
            foreach (var e in Env.All)
            {
                var r = new Rect(x, y, w, 96);
                Ui.Box(r, Ui.Bg2, Ui.Gold, 1.5f);
                var ph = Img.Get("title", e.tag);
                var pr = new Rect(r.x + 2, r.y + 2, 130, r.height - 4);
                Ui.Cover(pr, ph);
                Ui.Fill(new Rect(pr.x + 6, pr.y + 6, 26, 26), Ui.Accent);
                Ui.Text(new Rect(pr.x + 6, pr.y + 6, 26, 26), e.tag, 15, Ui.Hex("#3a1d05"), TextAnchor.MiddleCenter, false, false);
                Ui.Text(new Rect(pr.xMax + 12, r.y + 12, r.width - 160, 26), e.name, 19, Ui.Gold2);
                Ui.Text(new Rect(pr.xMax + 12, r.y + 42, r.width - 160, 50), e.desc, 13, Ui.Ink);
                if (Ui.Hit(r))
                {
                    Action start = () => { State.New(e.id); Go("hub"); };
                    if (has) Ask("セーブデータを上書きして新しく始めますか？", "始める", start); else start();
                }
                y += 106;
            }
            Ui.Text(new Rect(x, y + 4, w, 50), "どの環境から始めても、すべての遊び方に後から手が届きます。\nセーブはこの端末に自動保存されます。", 12, Ui.Muted, TextAnchor.UpperCenter);
            Ui.Text(new Rect(x, y + 50, w, 20), "Unity版 " + Version, 11, Ui.Muted, TextAnchor.UpperCenter);
            return y + 90;
        }

        public static string Version
        {
            get { var t = Resources.Load<TextAsset>("CookingLife/version"); return t != null ? t.text.Trim() : ""; }
        }

        // ================= どこへ行く？（行き先画面） =================
        static readonly (string id, string name, string desc)[] HubMain =
        {
            ("kitchen", "キッチン", "自由に料理を作る・研究する"), ("cafe", "カフェ・バー", "コーヒー焙煎・紅茶・カクテル"),
            ("rest", "レストラン", "開業すると営業できる"), ("shop", "食材ショップ", "食材を買う"),
            ("inv", "冷蔵庫・在庫", "保存・冷凍・加工"), ("recipes", "レシピ図鑑", "マイレシピ・定番料理"),
        };
        static readonly (string id, string name, string desc)[] HubProd =
        {
            ("farm", "農場", "野菜を育てる"), ("ranch", "牧場", "牛・豚・鶏・羊・ヤギ"), ("aqua", "養殖場", "魚・エビ・貝・海藻"),
            ("fish", "釣り場", "堤防/磯/清流"), ("forage", "食材採集", "山・海・森"),
        };
        static readonly (string id, string name, string desc)[] HubMng =
        {
            ("staff", "スタッフ", "採用・育成"), ("tools", "調理器具・設備", "包丁・フライパン"), ("layout", "厨房レイアウト", "動線効率"),
            ("status", "料理人ステータス", "包丁・火・味"), ("research", "部位研究・解体", "部位比較・熟成"), ("dex", "食材図鑑", "発見した食材"),
            ("contest", "料理コンテスト", "任意参加・賞金あり"),
        };

        float HubGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return 0; }
            float x = 12, w = Ui.W - 24, y = 10;
            var logo = Img.Get("hub2", "logo");
            if (logo != null) { Ui.Fit(new Rect(x, y, w, 86), logo); y += 92; }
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
            if (Ui.Button(new Rect(x, y, bw, 40), "一日を終える", 15)) Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => { S.day++; S.min = 540; State.Save(); });
            if (Ui.Button(new Rect(x + bw + 8, y, bw, 40), "タイトルへ", 15)) Go("title");
            y += 52;

            y = Section(x, y, w, "i_secMain", "メイン");
            float mw = (w - 8) / 2;
            for (int i = 0; i < HubMain.Length; i++) BigCard(new Rect(x + (i % 2) * (mw + 8), y + (i / 2) * 118, mw, 110), HubMain[i]);
            y += 3 * 118 + 6;
            y = Section(x, y, w, "i_secProd", "生産・調達");
            float sw5 = (w - 4 * 6) / 5;
            for (int i = 0; i < HubProd.Length; i++) SmallCard(new Rect(x + i * (sw5 + 6), y, sw5, 150), HubProd[i]);
            y += 160;
            y = Section(x, y, w, "i_secMng", "育成・管理");
            float sw4 = (w - 3 * 6) / 4;
            for (int i = 0; i < 4; i++) SmallCard(new Rect(x + i * (sw4 + 6), y, sw4, 136), HubMng[i]);
            y += 144;
            float sw3 = (w - 2 * 6) / 3;
            for (int i = 4; i < 7; i++) SmallCard(new Rect(x + (i - 4) * (sw3 + 6), y, sw3, 112), HubMng[i]);
            y += 120;
            var orn = Img.Get("hub2", "orn");
            if (orn != null) { Ui.Fit(new Rect(x + w * 0.2f, y, w * 0.6f, 40), orn); y += 46; }
            return y + 20;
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
            Ui.Fill(r, Ui.Gold);
            var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3);
            Ui.Cover(ir, Img.Get("hub2", "p_" + c.id));
            Ui.Grad(new Rect(ir.x, ir.y, ir.width * 0.75f, ir.height), new Color(0.13f, 0.08f, 0.05f, 0.85f), new Color(0.13f, 0.08f, 0.05f, 0.55f));
            var ic = Img.Get("hub2", "i_" + c.id);
            if (ic != null) Ui.Fit(new Rect(ir.x + 6, ir.y + 8, 34, 34), ic);
            Ui.Text(new Rect(ir.x + 44, ir.y + 10, ir.width - 50, 30), c.name, 18, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(ir.x + 10, ir.y + 48, ir.width * 0.62f, 56), c.desc, 12, Ui.Ink);
            if (Ui.Hit(r)) Go("soon:" + c.id + ":" + c.name);
        }

        void SmallCard(Rect r, (string id, string name, string desc) c)
        {
            Ui.Fill(r, Ui.Gold);
            var ir = new Rect(r.x + 1.5f, r.y + 1.5f, r.width - 3, r.height - 3);
            Ui.Grad(ir, Ui.Hex("#4a321f"), Ui.Hex("#22160e"));
            var ph = Img.Get("hub2", "p_" + c.id);
            float ph_h = ir.height * 0.45f;
            if (ph != null) Ui.Cover(new Rect(ir.x, ir.yMax - ph_h, ir.width, ph_h), ph);
            var ic = Img.Get("hub2", "i_" + c.id);
            if (ic != null) Ui.Fit(new Rect(ir.x + 4, ir.y + 4, 22, 22), ic);
            Ui.Text(new Rect(ir.x + 26, ir.y + 2, ir.width - 28, 28), c.name, c.name.Length > 5 ? 11 : 13, Ui.Gold2, TextAnchor.MiddleLeft, true);
            Ui.Text(new Rect(ir.x + 5, ir.y + 32, ir.width - 8, ir.height - ph_h - 34), c.desc, 10, Ui.Ink);
            if (Ui.Hit(r)) Go("soon:" + c.id + ":" + c.name);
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
            Ui.Text(new Rect(x, top.yMax + 40, w, 80), "この画面は Unity 版ではまだ準備中です。\nブラウザ版では遊べます。順番に作っていきます。", 16, Ui.Ink, TextAnchor.UpperCenter);
            if (Ui.Button(new Rect(x + 60, top.yMax + 140, w - 120, 54), "もどる", 18, true)) Go("hub");
        }
    }
}
