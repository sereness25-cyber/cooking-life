// 画面を描く道具（Unity の IMGUI。シーンに何も置かなくても動く）
// 画面は縦画面（スマホ）。横 540×縦 960 以上の座標で描く（どの画面サイズでも同じ見た目に拡大・縮小。縦長の端末では縦が広くなる）。
using UnityEngine;

namespace CookingLife
{
    public static class Ui
    {
        public const float BaseW = 540f, BaseH = 960f;
        public static float Scale = 1f, W = BaseW, H = BaseH;
        public static Font Font;
        static GUIStyle _lbl;
        static Texture2D _white;

        // ブラウザ版と同じ色（こげ茶と金）
        public static readonly Color Bg = Hex("#22160e");
        public static readonly Color Bg2 = Hex("#2c1e13");
        public static readonly Color Gold = Hex("#b88a4a");
        public static readonly Color Gold2 = Hex("#ffe2a6");
        public static readonly Color Accent = Hex("#f2b552");
        public static readonly Color Ink = Hex("#f6ead6");
        public static readonly Color Muted = Hex("#b9a88f");
        public static readonly Color Ok = Hex("#7cc483");
        public static readonly Color Hot = Hex("#e45a3d");
        public static readonly Color Btn = Hex("#4a321f");

        public static Color Hex(string h)
        {
            h = h.TrimStart('#');
            float P(int i) => System.Convert.ToInt32(h.Substring(i, 2), 16) / 255f;
            return new Color(P(0), P(2), P(4), h.Length >= 8 ? P(6) : 1f);
        }

        public static Texture2D White
        {
            get
            {
                if (_white == null) { _white = new Texture2D(1, 1); _white.SetPixel(0, 0, Color.white); _white.Apply(); }
                return _white;
            }
        }

        /// <summary>毎フレームのはじめに呼ぶ（拡大率と文字の準備）</summary>
        public static void Begin()
        {
            if (Font == null) Font = Resources.Load<Font>("CookingLife/font/ZenKakuGothicNew-Bold");
            Scale = Mathf.Min(Screen.width / BaseW, Screen.height / BaseH);
            W = Screen.width / Scale;
            H = Screen.height / Scale;
            GUI.matrix = Matrix4x4.TRS(Vector3.zero, Quaternion.identity, new Vector3(Scale, Scale, 1));
        }

        public static GUIStyle Lbl
        {
            get
            {
                if (_lbl == null) { _lbl = new GUIStyle(GUI.skin.label) { font = Font, wordWrap = true, richText = true }; _lbl.normal.textColor = Color.white; }
                return _lbl;
            }
        }

        public static void Text(Rect r, string s, int size = 14, Color? col = null, TextAnchor a = TextAnchor.UpperLeft, bool wrap = true, bool shadow = true)
        {
            var st = Lbl; st.fontSize = size; st.alignment = a; st.wordWrap = wrap; st.clipping = TextClipping.Clip;
            var c = col ?? Ink;
            if (shadow)
            {
                // 影は色の指定をはずして黒で描く
                var sh = s.IndexOf("<color", System.StringComparison.Ordinal) >= 0 ? System.Text.RegularExpressions.Regex.Replace(s, "</?color[^>]*>", "") : s;
                st.normal.textColor = new Color(0, 0, 0, 0.75f * c.a); GUI.Label(new Rect(r.x + 1, r.y + 1.5f, r.width, r.height), sh, st);
            }
            st.normal.textColor = c;
            GUI.Label(r, s, st);
        }

        /// <summary>1行で書いたときの幅</summary>
        public static float TextW(string s, int size)
        {
            var st = Lbl; st.fontSize = size; st.wordWrap = false;
            return st.CalcSize(new GUIContent(s)).x;
        }

        /// <summary>左から右へのグラデーション</summary>
        public static void GradH(Rect r, Color left, Color right, int steps = 10)
        {
            float w = r.width / steps;
            for (int i = 0; i < steps; i++) Fill(new Rect(r.x + i * w, r.y, w + 0.6f, r.height), Color.Lerp(left, right, (i + 0.5f) / steps));
        }

        public static float TextH(string s, float w, int size)
        {
            var st = Lbl; st.fontSize = size; st.wordWrap = true;
            return st.CalcHeight(new GUIContent(s), w);
        }

        public static void Fill(Rect r, Color c)
        {
            var o = GUI.color; GUI.color = c; GUI.DrawTexture(r, White); GUI.color = o;
        }

        /// <summary>枠つきのパネル</summary>
        public static void Box(Rect r, Color bg, Color line, float w = 1.5f)
        {
            // 立体的に：中身のある板には、下に厚み（木の側面）と影、上の縁に光（depth.js と同じ考え方）
            bool slab = Depth && bg.a > 0.8f && r.height >= 40 && r.width >= 60;
            if (slab)
            {
                Fill(new Rect(r.x + 3, r.yMax + 2, r.width - 6, 8), new Color(0, 0, 0, 0.35f));
                Fill(new Rect(r.x + 1, r.yMax, r.width - 2, 5), SlabSide);
                Fill(new Rect(r.x + 2, r.yMax + 5, r.width - 4, 1), new Color(0.05f, 0.02f, 0.01f, 1));
            }
            if (bg.a <= 0.001f) { Fill(new Rect(r.x, r.y, r.width, w), line); Fill(new Rect(r.x, r.yMax - w, r.width, w), line); Fill(new Rect(r.x, r.y + w, w, r.height - 2 * w), line); Fill(new Rect(r.xMax - w, r.y + w, w, r.height - 2 * w), line); return; }   // 中が透明なら枠だけ（中身を枠の色でぬりつぶさない）
            Fill(r, line);
            Fill(new Rect(r.x + w, r.y + w, r.width - w * 2, r.height - w * 2), bg);
            if (slab)
            {
                Fill(new Rect(r.x + w, r.y + w, r.width - w * 2, 1), new Color(1f, 0.88f, 0.66f, 0.22f));
                Fill(new Rect(r.x + w, r.y + w + 1, r.width - w * 2, Mathf.Min(18, r.height * 0.3f)), new Color(1f, 0.86f, 0.62f, 0.05f));
                Fill(new Rect(r.x + w, r.yMax - w - 3, r.width - w * 2, 3), new Color(0, 0, 0, 0.25f));
            }
        }
        /// <summary>false にすると、板やボタンの厚みを描かない（平らな部品の中など）</summary>
        public static bool Depth = true;
        static readonly Color SlabSide = new Color(0.31f, 0.2f, 0.09f, 1);

        /// <summary>上から下へのグラデーションのパネル（ブラウザ版のボタンの見た目）</summary>
        public static void Grad(Rect r, Color top, Color bottom, int steps = 8)
        {
            float h = r.height / steps;
            for (int i = 0; i < steps; i++) Fill(new Rect(r.x, r.y + i * h, r.width, h + 0.6f), Color.Lerp(top, bottom, (i + 0.5f) / steps));
        }

        /// <summary>true のあいだ、ボタンは押せない（ポップアップの下の画面・ドラッグ中など）</summary>
        public static bool Block;

        public static bool Hit(Rect r)
        {
            if (Block) return false;
            return GUI.Button(r, GUIContent.none, GUIStyle.none);
        }

        public static bool Button(Rect r, string s, int size = 15, bool primary = false, bool enabled = true)
        {
            var on = enabled && !Block && r.Contains(Event.current.mousePosition);
            // 立体的なボタン：下に厚みがあり、押しているあいだは沈む（depth.js）
            float d = !Depth || r.height < 24 ? 0 : primary ? 5 : 4;
            bool down = on && d > 0 && Input.GetMouseButton(0);
            var face = new Rect(r.x, r.y + (down ? d : 0), r.width, r.height - d);
            if (d > 0)
            {
                if (!down) Fill(new Rect(r.x + 2, r.yMax, r.width - 4, 4), new Color(0, 0, 0, 0.35f));
                Fill(new Rect(r.x, r.yMax - d, r.width, d), primary ? Hex("#a8621a") : Hex("#5a3818"));
                Fill(new Rect(r.x + 1, r.yMax - 1, r.width - 2, 1), Hex("#0c0603"));
            }
            Fill(face, primary ? Hex("#ffe2a3") : Gold);
            var inner = new Rect(face.x + 1.5f, face.y + 1.5f, face.width - 3, face.height - 3);
            if (primary) Grad(inner, Hex("#ffe2a0"), Hex("#de9330"));
            else Grad(inner, Hex("#4a321fe6"), Hex("#261910eb"));
            if (d > 0)
            {
                Fill(new Rect(inner.x, inner.y, inner.width, 1.5f), primary ? new Color(1, 1, 1, 0.6f) : new Color(1f, 0.9f, 0.74f, 0.3f));
                Fill(new Rect(inner.x, inner.yMax - 2, inner.width, 2), primary ? new Color(0.6f, 0.3f, 0.04f, 0.4f) : new Color(0, 0, 0, 0.3f));
            }
            if (on) Fill(inner, new Color(1, 1, 1, 0.08f));
            if (!enabled) Fill(face, new Color(0, 0, 0, 0.5f));
            Text(face, s, size, primary ? Hex("#3a1d05") : Ink, TextAnchor.MiddleCenter, false, !primary);
            return enabled && Hit(r);
        }

        /// <summary>枠いっぱいに、はみ出す部分を切って描く</summary>
        public static void Cover(Rect r, Texture2D t, float alignY = 0.5f)
        {
            if (t == null) return;
            float sa = r.width / r.height, ta = (float)t.width / t.height;
            Rect uv;
            if (ta > sa) { float w = sa / ta; uv = new Rect((1 - w) / 2, 0, w, 1); }
            else { float h = ta / sa; uv = new Rect(0, (1 - h) * (1 - alignY), 1, h); }
            GUI.DrawTextureWithTexCoords(r, t, uv);
        }

        /// <summary>枠の中に全部入るように描く</summary>
        public static Rect Fit(Rect r, Texture2D t, bool bottom = false)
        {
            if (t == null) return r;
            float s = Mathf.Min(r.width / t.width, r.height / t.height);
            float w = t.width * s, h = t.height * s;
            var d = new Rect(r.x + (r.width - w) / 2, bottom ? r.yMax - h : r.y + (r.height - h) / 2, w, h);
            GUI.DrawTexture(d, t);
            return d;
        }
    }
}
