using UnityEngine;

namespace CookingLife
{
    // 選んでいる食材の印：下に光る輪、まわりに光る線、右上にチェック
    public partial class App
    {
        static Texture2D _selGlow, _selRing, _selDisc;
        static Texture2D SelTex(ref Texture2D t, System.Func<float, float> f)
        {
            if (t != null) return t;
            const int N = 128; t = new Texture2D(N, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var px = new Color32[N * N];
            for (int y = 0; y < N; y++) for (int x = 0; x < N; x++)
            {
                float dx = (x + .5f) / N * 2 - 1, dy = (y + .5f) / N * 2 - 1; float d = Mathf.Sqrt(dx * dx + dy * dy);
                px[y * N + x] = new Color32(255, 255, 255, (byte)(Mathf.Clamp01(f(d)) * 255));
            }
            t.SetPixels32(px); t.Apply(); return t;
        }
        static Texture2D SelGlowTex => SelTex(ref _selGlow, d => d >= 1 ? 0 : Mathf.Pow(1 - d, 1.6f));
        static Texture2D SelRingTex => SelTex(ref _selRing, d => 1 - Mathf.Abs(d - .9f) / .07f);
        static Texture2D SelDiscTex => SelTex(ref _selDisc, d => (1 - d) * 40);
        static float SelFm(Piece p)
        {
            var sp = Kitchen.PieceSprite(p);
            return sp != null && sp.pile ? (sp.key != null && sp.key.StartsWith("u") ? 1.4f : 1.15f) : 1f;
        }
        static float SelPulse => .55f + .45f * Mathf.Sin(Time.realtimeSinceStartup * Mathf.PI * 2 / 1.4f);

        // 食材の下に置く光（食材より先に描く）
        static void SelGlow(Vector2 c, float w, float h, Piece p)
        {
            float fm = SelFm(p), rx = Mathf.Max(18, w * fm / 2 + 8) * 1.2f, ry = Mathf.Max(14, h * fm / 2 + 8) * 1.2f;
            var o = GUI.color; GUI.color = new Color(1f, .84f, .35f, .45f * SelPulse + .25f);
            GUI.DrawTexture(new Rect(c.x - rx, c.y - ry, rx * 2, ry * 2), SelGlowTex); GUI.color = o;
        }

        // 食材のまわりの線と、右上のチェック（食材のあとに描く）
        static void SelMark(Vector2 c, float w, float h, Piece p)
        {
            float fm = SelFm(p), rx = Mathf.Max(18, (w - 10) * fm / 2 + 8), ry = Mathf.Max(14, (h - 10) * fm / 2 + 8);
            var o = GUI.color;
            GUI.color = new Color(1f, .78f, .24f, .7f + .3f * SelPulse);
            GUI.DrawTexture(new Rect(c.x - rx / .9f, c.y - ry / .9f, rx * 2 / .9f, ry * 2 / .9f), SelRingTex);
            var b = new Vector2(c.x + rx * .78f, c.y - ry * .78f); const float br = 11;
            GUI.color = Color.white; GUI.DrawTexture(new Rect(b.x - br - 2, b.y - br - 2, (br + 2) * 2, (br + 2) * 2), SelDiscTex);
            GUI.color = new Color(1f, .71f, .15f); GUI.DrawTexture(new Rect(b.x - br, b.y - br, br * 2, br * 2), SelDiscTex);
            GUI.color = new Color(.23f, .15f, 0f);
            var m = GUI.matrix;
            GUIUtility.RotateAroundPivot(45, b + new Vector2(-2.5f, 2f)); GUI.DrawTexture(new Rect(b.x - 2.5f - 3.5f, b.y + 2f - 1.3f, 7f, 2.6f), Ui.White); GUI.matrix = m;
            GUIUtility.RotateAroundPivot(-50, b + new Vector2(1.5f, -.5f)); GUI.DrawTexture(new Rect(b.x + 1.5f - 6f, b.y - .5f - 1.3f, 12f, 2.6f), Ui.White); GUI.matrix = m;
            GUI.color = o;
        }
    }
}
