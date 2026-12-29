// Unity 本体のかわりに、画面に描く命令（四角・画像・文字）を記録する。Unity 版の画面を確かめるためだけのもの
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

namespace UnityEngine
{
    public class Object { public string name; public static void DontDestroyOnLoad(Object o) { } public static void Destroy(Object o) { } public static T FindObjectOfType<T>() where T : Object => null; }
    public static class ColorUtility { public static bool TryParseHtmlString(string h, out Color c) { c = Color.white; if (string.IsNullOrEmpty(h) || h[0] != '#') return false; h = h.Substring(1); if (h.Length == 3) h = "" + h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; try { float P(int i) => System.Convert.ToInt32(h.Substring(i, 2), 16) / 255f; c = new Color(P(0), P(2), P(4), h.Length >= 8 ? P(6) : 1); return true; } catch { return false; } } public static string ToHtmlStringRGB(Color c) { Color32 k = c; return k.r.ToString("X2") + k.g.ToString("X2") + k.b.ToString("X2"); } }
    public class Component : Object { public GameObject gameObject; public Transform transform = new Transform(); }
    public class Transform { public Vector3 position; }
    public class Behaviour : Component { public bool enabled = true; }
    public class MonoBehaviour : Behaviour { }
    public class GameObject : Object
    {
        public GameObject(string n = "") { name = n; }
        public T AddComponent<T>() where T : Component, new() { var c = new T(); c.gameObject = this; return c; }
        public T GetComponent<T>() where T : Component => null;
    }
    public enum CameraClearFlags { SolidColor, Skybox, Depth, Nothing }
    public class Camera : Behaviour { public static Camera main; public CameraClearFlags clearFlags; public Color backgroundColor; public bool orthographic; public float orthographicSize; }
    public class AudioListener : Behaviour { public static float volume = 1; }
    public class AudioClip : Object
    {
        public static AudioClip Create(string n, int len, int ch, int freq, bool stream) => new AudioClip { name = n };
        public bool SetData(float[] d, int off) => true; public float length;
    }
    public class AudioSource : Behaviour { public AudioClip clip; public float volume = 1, pitch = 1; public bool loop, playOnAwake, isPlaying; public void Play() { } public void Stop() { } public void PlayOneShot(AudioClip c, float v = 1) { } public void Pause() { } public void UnPause() { } }
    public class TextAsset : Object { public string text; public byte[] bytes; }
    public class Font : Object { }
    public class Sprite : Object { }
    public enum RuntimeInitializeLoadType { AfterSceneLoad, BeforeSceneLoad }
    [AttributeUsage(AttributeTargets.Method)] public class RuntimeInitializeOnLoadMethodAttribute : Attribute { public RuntimeInitializeOnLoadMethodAttribute(RuntimeInitializeLoadType t = RuntimeInitializeLoadType.AfterSceneLoad) { } }
    public static class Debug { public static void Log(object o) => Console.Error.WriteLine(o); public static void LogWarning(object o) => Console.Error.WriteLine("WARN " + o); public static void LogError(object o) => Console.Error.WriteLine("ERROR " + o); }

    public struct Vector2
    {
        public float x, y;
        public Vector2(float x, float y) { this.x = x; this.y = y; }
        public static Vector2 zero => new Vector2(0, 0); public static Vector2 one => new Vector2(1, 1);
        public static Vector2 up => new Vector2(0, 1); public static Vector2 right => new Vector2(1, 0);
        public float magnitude => (float)Math.Sqrt(x * x + y * y);
        public float sqrMagnitude => x * x + y * y;
        public Vector2 normalized { get { var m = magnitude; return m > 1e-5f ? new Vector2(x / m, y / m) : zero; } }
        public static Vector2 operator +(Vector2 a, Vector2 b) => new Vector2(a.x + b.x, a.y + b.y);
        public static Vector2 operator -(Vector2 a, Vector2 b) => new Vector2(a.x - b.x, a.y - b.y);
        public static Vector2 operator -(Vector2 a) => new Vector2(-a.x, -a.y);
        public static Vector2 operator *(Vector2 a, float d) => new Vector2(a.x * d, a.y * d);
        public static Vector2 operator *(float d, Vector2 a) => new Vector2(a.x * d, a.y * d);
        public static Vector2 operator /(Vector2 a, float d) => new Vector2(a.x / d, a.y / d);
        public static bool operator ==(Vector2 a, Vector2 b) => a.x == b.x && a.y == b.y;
        public static bool operator !=(Vector2 a, Vector2 b) => !(a == b);
        public override bool Equals(object o) => o is Vector2 v && v == this; public override int GetHashCode() => x.GetHashCode() ^ y.GetHashCode();
        public static float Distance(Vector2 a, Vector2 b) => (a - b).magnitude;
        public static float Dot(Vector2 a, Vector2 b) => a.x * b.x + a.y * b.y;
        public static Vector2 Lerp(Vector2 a, Vector2 b, float t) { t = Mathf.Clamp01(t); return a + (b - a) * t; }
        public static implicit operator Vector3(Vector2 v) => new Vector3(v.x, v.y, 0);
        public static implicit operator Vector2(Vector3 v) => new Vector2(v.x, v.y);
        public override string ToString() => $"({x}, {y})";
    }
    public struct Vector3
    {
        public float x, y, z;
        public Vector3(float x, float y, float z = 0) { this.x = x; this.y = y; this.z = z; }
        public static Vector3 zero => new Vector3(0, 0, 0); public static Vector3 one => new Vector3(1, 1, 1);
        public static Vector3 operator +(Vector3 a, Vector3 b) => new Vector3(a.x + b.x, a.y + b.y, a.z + b.z);
        public static Vector3 operator -(Vector3 a, Vector3 b) => new Vector3(a.x - b.x, a.y - b.y, a.z - b.z);
        public static Vector3 operator *(Vector3 a, float d) => new Vector3(a.x * d, a.y * d, a.z * d);
    }
    public struct Quaternion { public static Quaternion identity => new Quaternion(); public static Quaternion Euler(float x, float y, float z) => new Quaternion { z = z }; public float z; }
    public struct Matrix4x4
    {
        // 2D だけ：x' = a*x + c*y + e, y' = b*x + d*y + f
        public float a, b, c, d, e, f;
        public static Matrix4x4 identity => new Matrix4x4 { a = 1, d = 1 };
        public static Matrix4x4 TRS(Vector3 t, Quaternion q, Vector3 s)
        {
            double r = q.z * Math.PI / 180; float cs = (float)Math.Cos(r), sn = (float)Math.Sin(r);
            return new Matrix4x4 { a = cs * s.x, b = sn * s.x, c = -sn * s.y, d = cs * s.y, e = t.x, f = t.y };
        }
        public static Matrix4x4 Translate(Vector3 t) => TRS(t, Quaternion.identity, Vector3.one);
        public static Matrix4x4 Scale(Vector3 s) => TRS(Vector3.zero, Quaternion.identity, s);
        public static Matrix4x4 operator *(Matrix4x4 m, Matrix4x4 n) => new Matrix4x4
        {
            a = m.a * n.a + m.c * n.b, b = m.b * n.a + m.d * n.b,
            c = m.a * n.c + m.c * n.d, d = m.b * n.c + m.d * n.d,
            e = m.a * n.e + m.c * n.f + m.e, f = m.b * n.e + m.d * n.f + m.f
        };
        public Vector3 MultiplyPoint3x4(Vector3 p) => new Vector3(a * p.x + c * p.y + e, b * p.x + d * p.y + f, p.z);
        public Vector3 MultiplyPoint(Vector3 p) => MultiplyPoint3x4(p);
        public Matrix4x4 inverse { get { float det = a * d - b * c; if (Math.Abs(det) < 1e-9) return identity; float ia = d / det, ib = -b / det, ic = -c / det, id = a / det; return new Matrix4x4 { a = ia, b = ib, c = ic, d = id, e = -(ia * e + ic * f), f = -(ib * e + id * f) }; } }
    }
    public struct Rect
    {
        public float x, y, width, height;
        public Rect(float x, float y, float w, float h) { this.x = x; this.y = y; width = w; height = h; }
        public Rect(Vector2 p, Vector2 s) { x = p.x; y = p.y; width = s.x; height = s.y; }
        public float xMin { get => x; set { width += x - value; x = value; } }
        public float yMin { get => y; set { height += y - value; y = value; } }
        public float xMax { get => x + width; set => width = value - x; }
        public float yMax { get => y + height; set => height = value - y; }
        public Vector2 center { get => new Vector2(x + width / 2, y + height / 2); set { x = value.x - width / 2; y = value.y - height / 2; } }
        public Vector2 position { get => new Vector2(x, y); set { x = value.x; y = value.y; } }
        public Vector2 size { get => new Vector2(width, height); set { width = value.x; height = value.y; } }
        public Vector2 min => new Vector2(x, y); public Vector2 max => new Vector2(xMax, yMax);
        public bool Contains(Vector2 p) => p.x >= x && p.x < xMax && p.y >= y && p.y < yMax;
        public bool Contains(Vector3 p) => Contains(new Vector2(p.x, p.y));
        public bool Overlaps(Rect o) => o.xMax > x && o.x < xMax && o.yMax > y && o.y < yMax;
        public static Rect MinMaxRect(float x0, float y0, float x1, float y1) => new Rect(x0, y0, x1 - x0, y1 - y0);
        public static bool operator ==(Rect a, Rect b) => a.x == b.x && a.y == b.y && a.width == b.width && a.height == b.height;
        public static bool operator !=(Rect a, Rect b) => !(a == b);
        public override bool Equals(object o) => o is Rect r && r == this; public override int GetHashCode() => x.GetHashCode();
        public static Rect zero => new Rect();
    }
    public struct Color
    {
        public float r, g, b, a;
        public Color(float r, float g, float b, float a = 1) { this.r = r; this.g = g; this.b = b; this.a = a; }
        public static Color white => new Color(1, 1, 1); public static Color black => new Color(0, 0, 0);
        public static Color clear => new Color(0, 0, 0, 0); public static Color red => new Color(1, 0, 0);
        public static Color green => new Color(0, 1, 0); public static Color blue => new Color(0, 0, 1);
        public static Color yellow => new Color(1, .92f, .016f); public static Color gray => new Color(.5f, .5f, .5f); public static Color grey => gray;
        public static Color Lerp(Color x, Color y, float t) { t = Mathf.Clamp01(t); return new Color(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t, x.a + (y.a - x.a) * t); }
        public static Color LerpUnclamped(Color x, Color y, float t) => new Color(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t, x.a + (y.a - x.a) * t);
        public static Color operator *(Color x, Color y) => new Color(x.r * y.r, x.g * y.g, x.b * y.b, x.a * y.a);
        public static Color operator *(Color x, float d) => new Color(x.r * d, x.g * d, x.b * d, x.a * d);
        public static Color operator *(float d, Color x) => x * d;
        public static Color operator +(Color x, Color y) => new Color(x.r + y.r, x.g + y.g, x.b + y.b, x.a + y.a);
        public static Color operator -(Color x, Color y) => new Color(x.r - y.r, x.g - y.g, x.b - y.b, x.a - y.a);
        public static Color operator /(Color x, float d) => new Color(x.r / d, x.g / d, x.b / d, x.a / d);
        public static bool operator ==(Color x, Color y) => x.r == y.r && x.g == y.g && x.b == y.b && x.a == y.a;
        public static bool operator !=(Color x, Color y) => !(x == y);
        public override bool Equals(object o) => o is Color c && c == this; public override int GetHashCode() => r.GetHashCode();
        public static implicit operator Color(Color32 c) => new Color(c.r / 255f, c.g / 255f, c.b / 255f, c.a / 255f);
        public static void RGBToHSV(Color c, out float h, out float s, out float v) { float mx = Math.Max(c.r, Math.Max(c.g, c.b)), mn = Math.Min(c.r, Math.Min(c.g, c.b)); v = mx; s = mx > 0 ? (mx - mn) / mx : 0; float d = mx - mn; if (d <= 0) { h = 0; return; } if (mx == c.r) h = ((c.g - c.b) / d) % 6; else if (mx == c.g) h = (c.b - c.r) / d + 2; else h = (c.r - c.g) / d + 4; h /= 6; if (h < 0) h += 1; }
        public static Color HSVToRGB(float h, float s, float v) { h = (h % 1 + 1) % 1 * 6; int i = (int)Math.Floor(h); float f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)); switch (i % 6) { case 0: return new Color(v, t, p); case 1: return new Color(q, v, p); case 2: return new Color(p, v, t); case 3: return new Color(p, q, v); case 4: return new Color(t, p, v); default: return new Color(v, p, q); } }
        public float grayscale => .299f * r + .587f * g + .114f * b;
    }
    public struct Color32
    {
        public byte r, g, b, a;
        public Color32(byte r, byte g, byte b, byte a) { this.r = r; this.g = g; this.b = b; this.a = a; }
        public static implicit operator Color32(Color c) => new Color32((byte)(Mathf.Clamp01(c.r) * 255), (byte)(Mathf.Clamp01(c.g) * 255), (byte)(Mathf.Clamp01(c.b) * 255), (byte)(Mathf.Clamp01(c.a) * 255));
    }
    public static class Mathf
    {
        public const float PI = (float)Math.PI, Deg2Rad = PI / 180, Rad2Deg = 180 / PI, Infinity = float.PositiveInfinity, Epsilon = 1.401298E-45f;
        public static float Max(float a, float b) => a > b ? a : b; public static int Max(int a, int b) => a > b ? a : b;
        public static float Max(params float[] v) { float m = v[0]; foreach (var x in v) if (x > m) m = x; return m; }
        public static float Min(float a, float b) => a < b ? a : b; public static int Min(int a, int b) => a < b ? a : b;
        public static float Min(params float[] v) { float m = v[0]; foreach (var x in v) if (x < m) m = x; return m; }
        public static float Clamp(float v, float a, float b) => v < a ? a : v > b ? b : v; public static int Clamp(int v, int a, int b) => v < a ? a : v > b ? b : v;
        public static float Clamp01(float v) => Clamp(v, 0, 1);
        public static float Lerp(float a, float b, float t) => a + (b - a) * Clamp01(t);
        public static float LerpUnclamped(float a, float b, float t) => a + (b - a) * t;
        public static float InverseLerp(float a, float b, float v) => a != b ? Clamp01((v - a) / (b - a)) : 0;
        public static float MoveTowards(float c, float t, float d) => Math.Abs(t - c) <= d ? t : c + Math.Sign(t - c) * d;
        public static float SmoothStep(float a, float b, float t) { t = Clamp01(t); t = t * t * (3 - 2 * t); return a + (b - a) * t; }
        public static float Sin(float f) => (float)Math.Sin(f); public static float Cos(float f) => (float)Math.Cos(f); public static float Tan(float f) => (float)Math.Tan(f);
        public static float Atan(float f) => (float)Math.Atan(f); public static float Atan2(float y, float x) => (float)Math.Atan2(y, x); public static float Acos(float f) => (float)Math.Acos(f); public static float Asin(float f) => (float)Math.Asin(f);
        public static float Sqrt(float f) => (float)Math.Sqrt(f); public static float Abs(float f) => Math.Abs(f); public static int Abs(int f) => Math.Abs(f);
        public static float Pow(float a, float b) => (float)Math.Pow(a, b); public static float Exp(float f) => (float)Math.Exp(f); public static float Log(float f) => (float)Math.Log(f); public static float Log10(float f) => (float)Math.Log10(f);
        public static float Round(float f) => (float)Math.Round(f, MidpointRounding.ToEven); public static int RoundToInt(float f) => (int)Math.Round(f, MidpointRounding.ToEven);
        public static float Floor(float f) => (float)Math.Floor(f); public static int FloorToInt(float f) => (int)Math.Floor(f);
        public static float Ceil(float f) => (float)Math.Ceiling(f); public static int CeilToInt(float f) => (int)Math.Ceiling(f);
        public static float Sign(float f) => f >= 0 ? 1 : -1;
        public static float Repeat(float t, float l) => Clamp(t - Floor(t / l) * l, 0, l);
        public static float PingPong(float t, float l) { t = Repeat(t, l * 2); return l - Math.Abs(t - l); }
        public static bool Approximately(float a, float b) => Math.Abs(a - b) < 1e-6f;
        public static float DeltaAngle(float c, float t) { float d = Repeat(t - c, 360); if (d > 180) d -= 360; return d; }
        public static float PerlinNoise(float x, float y) => (float)(0.5 + 0.5 * Math.Sin(x * 12.9898 + y * 78.233));
    }
    public static class Random
    {
        static System.Random R = new System.Random(1);
        public static float value => (float)R.NextDouble();
        public static float Range(float a, float b) => a + (b - a) * (float)R.NextDouble();
        public static int Range(int a, int b) => b <= a ? a : R.Next(a, b);
        public static void InitState(int s) { R = new System.Random(s); }
        public static Vector2 insideUnitCircle { get { var a = value * 6.2832f; var r = (float)Math.Sqrt(value); return new Vector2((float)Math.Cos(a) * r, (float)Math.Sin(a) * r); } }
    }
    public static class Time
    {
        public static float T = 100;
        public static float realtimeSinceStartup => T; public static double realtimeSinceStartupAsDouble => T;
        public static float unscaledTime => T; public static float time => T;
        public static float deltaTime => 1 / 60f; public static float unscaledDeltaTime => 1 / 60f;
        public static int frameCount = 1; public static float timeScale = 1;
    }
    public enum ScreenOrientation { Portrait, LandscapeLeft, LandscapeRight, PortraitUpsideDown, AutoRotation }
    public static class Screen { public static int width = 390, height = 844; public static ScreenOrientation orientation; public static Rect safeArea => new Rect(0, 0, width, height); public static float dpi = 160; }
    public static class Application { public static int targetFrameRate; public static string persistentDataPath = "/tmp"; public static void OpenURL(string u) { } public static bool isMobilePlatform => true; public static string version = "0"; }
    public enum KeyCode { None, Escape, Return, Backspace, Space }
    public static class Input
    {
        public static bool Down;
        public static bool GetMouseButton(int b) => Down; public static bool GetMouseButtonDown(int b) => false; public static bool GetMouseButtonUp(int b) => false;
        public static bool GetKeyDown(KeyCode k) => false; public static bool GetKey(KeyCode k) => false; public static int touchCount => 0;
        public static Vector3 mousePosition => new Vector3(-9999, -9999, 0);
    }
    public static class PlayerPrefs
    {
        static readonly Dictionary<string, string> D = new Dictionary<string, string>();
        public static bool HasKey(string k) => D.ContainsKey(k);
        public static string GetString(string k, string d = "") => D.TryGetValue(k, out var v) ? v : d;
        public static void SetString(string k, string v) => D[k] = v;
        public static int GetInt(string k, int d = 0) => D.TryGetValue(k, out var v) && int.TryParse(v, out var i) ? i : d;
        public static void SetInt(string k, int v) => D[k] = v.ToString();
        public static void DeleteKey(string k) => D.Remove(k); public static void DeleteAll() => D.Clear();
        public static void Save() { }
    }
    public enum TextureFormat { RGBA32, ARGB32, RGB24, Alpha8 }
    public enum TextureWrapMode { Clamp, Repeat }
    public enum FilterMode { Point, Bilinear, Trilinear }
    public class Texture : Object { public int width, height; public TextureWrapMode wrapMode; public FilterMode filterMode; }
    public class Texture2D : Texture
    {
        public string path; public Color[] px; public int id; static int nid;
        public Texture2D(int w, int h) { width = w; height = h; id = ++nid; }
        public Texture2D(int w, int h, TextureFormat f, bool mip) : this(w, h) { }
        public Texture2D(int w, int h, TextureFormat f, bool mip, bool lin) : this(w, h) { }
        void Ensure() { if (px == null) { px = new Color[width * height]; } }
        public void SetPixel(int x, int y, Color c) { Ensure(); if (x >= 0 && y >= 0 && x < width && y < height) px[y * width + x] = c; }
        public Color GetPixel(int x, int y) { Ensure(); return px[Mathf.Clamp(y, 0, height - 1) * width + Mathf.Clamp(x, 0, width - 1)]; }
        public void SetPixels(Color[] c) { px = (Color[])c.Clone(); }
        public void SetPixels32(Color32[] c) { px = new Color[c.Length]; for (int i = 0; i < c.Length; i++) px[i] = c[i]; }
        public Color[] GetPixels() { Ensure(); return px; }
        public void Apply() { } public void Apply(bool a) { } public void Apply(bool a, bool b) { }
        public bool LoadImage(byte[] d) => false;
    }
    public static class Resources
    {
        public static string Root;
        public static T Load<T>(string p) where T : Object
        {
            if (typeof(T) == typeof(TextAsset)) { foreach (var ext in new[] { ".json", ".txt", ".bytes" }) { var f = Path.Combine(Root, p + ext); if (File.Exists(f)) return new TextAsset { text = File.ReadAllText(f) } as T; } return null; }
            if (typeof(T) == typeof(Font)) return new Font() as T;
            if (typeof(T) == typeof(Texture2D))
            {
                var f = Path.Combine(Root, p + ".png"); if (!File.Exists(f)) return null;
                using var s = File.OpenRead(f); var h = new byte[24]; s.Read(h, 0, 24);
                int w = (h[16] << 24) | (h[17] << 16) | (h[18] << 8) | h[19], ht = (h[20] << 24) | (h[21] << 16) | (h[22] << 8) | h[23];
                return new Texture2D(w, ht) { path = p + ".png" } as T;
            }
            return null;
        }
    }
    public enum TextAnchor { UpperLeft, UpperCenter, UpperRight, MiddleLeft, MiddleCenter, MiddleRight, LowerLeft, LowerCenter, LowerRight }
    public enum TextClipping { Overflow, Clip }
    public enum FontStyle { Normal, Bold, Italic, BoldAndItalic }
    public enum ImagePosition { ImageLeft, ImageAbove, ImageOnly, TextOnly }
    public enum ScaleMode { StretchToFill, ScaleAndCrop, ScaleToFit }
    public class RectOffset { public int left, right, top, bottom; public RectOffset() { } public RectOffset(int l, int r, int t, int b) { left = l; right = r; top = t; bottom = b; } public int horizontal => left + right; public int vertical => top + bottom; }
    public class GUIStyleState { public Color textColor = Color.white; public Texture2D background; }
    public class GUIContent
    {
        public string text; public Texture image; public string tooltip;
        public GUIContent() { } public GUIContent(string t) { text = t; } public GUIContent(Texture i) { image = i; } public GUIContent(string t, Texture i) { text = t; image = i; }
        public static GUIContent none => new GUIContent("");
    }
    public class GUIStyle
    {
        public Font font; public int fontSize = 13; public TextAnchor alignment; public bool wordWrap, richText; public TextClipping clipping; public FontStyle fontStyle;
        public GUIStyleState normal = new GUIStyleState(), hover = new GUIStyleState(), active = new GUIStyleState(), focused = new GUIStyleState(), onNormal = new GUIStyleState();
        public RectOffset padding = new RectOffset(), margin = new RectOffset(), border = new RectOffset(), overflow = new RectOffset();
        public ImagePosition imagePosition; public Vector2 contentOffset; public float fixedWidth, fixedHeight; public bool stretchWidth, stretchHeight;
        public GUIStyle() { }
        public GUIStyle(GUIStyle o) { if (o == null) return; font = o.font; fontSize = o.fontSize; alignment = o.alignment; wordWrap = o.wordWrap; richText = o.richText; clipping = o.clipping; normal = new GUIStyleState { textColor = o.normal.textColor }; padding = new RectOffset(o.padding.left, o.padding.right, o.padding.top, o.padding.bottom); }
        public static GUIStyle none => new GUIStyle();
        public float lineHeight => fontSize * GUI.LineK;
        public Vector2 CalcSize(GUIContent c) { var s = GUI.Strip(c.text ?? ""); float w = 0, mw = 0; int lines = 1; foreach (var ch in s) { if (ch == '\n') { lines++; mw = Math.Max(mw, w); w = 0; continue; } w += GUI.CharW(ch) * fontSize; } mw = Math.Max(mw, w); return new Vector2(mw + padding.horizontal, lines * lineHeight + padding.vertical); }
        public float CalcHeight(GUIContent c, float width) => GUI.WrapLines(GUI.Strip(c.text ?? ""), width - padding.horizontal, fontSize) * lineHeight + padding.vertical;
        public void CalcMinMaxWidth(GUIContent c, out float mn, out float mx) { mx = CalcSize(c).x; mn = fontSize; }
    }
    public class GUISkin { public GUIStyle label = new GUIStyle(), button = new GUIStyle(), box = new GUIStyle(), textField = new GUIStyle(), horizontalSlider = new GUIStyle(), horizontalSliderThumb = new GUIStyle(); public Font font; }
    public enum EventType { MouseDown, MouseUp, MouseDrag, MouseMove, KeyDown, KeyUp, ScrollWheel, Repaint, Layout, Used, Ignore }
    public class Event
    {
        public static Event current = new Event();
        public EventType type = EventType.Repaint; public EventType rawType => type; public Vector2 mousePosition = new Vector2(-9999, -9999), delta; public int button, clickCount, touchCount; public KeyCode keyCode; public char character;
        public bool shift, control, alt, command; public bool isMouse => type <= EventType.MouseMove; public bool isKey => type == EventType.KeyDown || type == EventType.KeyUp;
        public void Use() { type = EventType.Used; }
    }
    public static class GUIUtility
    {
        public static int hotControl, keyboardControl; public static string systemCopyBuffer = "";
        public static void RotateAroundPivot(float ang, Vector2 p) { var q = GUI.Offset(p); GUI.matrix = GUI.matrix * Matrix4x4.Translate(new Vector3(q.x, q.y)) * Matrix4x4.TRS(Vector3.zero, Quaternion.Euler(0, 0, ang), Vector3.one) * Matrix4x4.Translate(new Vector3(-q.x, -q.y)); }
        public static void ScaleAroundPivot(Vector2 s, Vector2 p) { var q = GUI.Offset(p); GUI.matrix = GUI.matrix * Matrix4x4.Translate(new Vector3(q.x, q.y)) * Matrix4x4.Scale(new Vector3(s.x, s.y, 1)) * Matrix4x4.Translate(new Vector3(-q.x, -q.y)); }
        public static Vector2 GUIToScreenPoint(Vector2 p) => GUI.Offset(p);
        public static Vector2 ScreenToGUIPoint(Vector2 p) => p;
        public static int GetControlID(FocusType f) => 1;
    }
    public enum FocusType { Passive, Keyboard }

    public static class GUI
    {
        public static Color color = Color.white, backgroundColor = Color.white, contentColor = Color.white;
        public static Matrix4x4 matrix = Matrix4x4.identity;
        public static bool enabled = true, changed; public static int depth;
        public static GUISkin skin = new GUISkin();
        public static float LineK = 1.42f;
        // 記録
        public static StringBuilder Out = new StringBuilder(); static bool first = true;
        struct Frame { public float ox, oy; public Rect clip; }
        static readonly List<Frame> St = new List<Frame> { new Frame { clip = new Rect(-1e5f, -1e5f, 2e5f, 2e5f) } };
        public static void Reset() { Out.Clear(); Gen.Clear(); first = true; St.RemoveRange(1, St.Count - 1); matrix = Matrix4x4.identity; color = Color.white; }
        public static Vector2 Offset(Vector2 p) { var f = St[St.Count - 1]; return new Vector2(p.x + f.ox, p.y + f.oy); }
        static string F(float v) => Math.Round(v, 2).ToString(System.Globalization.CultureInfo.InvariantCulture);
        static string C(Color c) => $"[{F(c.r)},{F(c.g)},{F(c.b)},{F(c.a)}]";
        static string Js(string s) { var b = new StringBuilder("\""); foreach (var ch in s) { if (ch == '"' || ch == '\\') b.Append('\\').Append(ch); else if (ch == '\n') b.Append("\\n"); else if (ch < 32) b.Append(' '); else b.Append(ch); } return b.Append('"').ToString(); }
        static void Emit(string kind, Rect r, string extra)
        {
            var f = St[St.Count - 1]; var m = matrix;
            if (r.x + f.ox > f.clip.xMax || r.xMax + f.ox < f.clip.x || r.y + f.oy > f.clip.yMax || r.yMax + f.oy < f.clip.y) return;
            Out.Append(first ? "" : ",\n"); first = false;
            Out.Append($"{{\"k\":\"{kind}\",\"r\":[{F(r.x + f.ox)},{F(r.y + f.oy)},{F(r.width)},{F(r.height)}],\"m\":[{F(m.a)},{F(m.b)},{F(m.c)},{F(m.d)},{F(m.e)},{F(m.f)}],\"cl\":[{F(f.clip.x)},{F(f.clip.y)},{F(f.clip.width)},{F(f.clip.height)}]{extra}}}");
        }
        static readonly Dictionary<int, string> Gen = new Dictionary<int, string>();
        public static string TexRef(Texture t)
        {
            if (!(t is Texture2D tx)) return "null";
            if (tx.path != null) return Js("img:" + tx.path);
            if (tx.px == null) return Js("white");
            if (!Gen.ContainsKey(tx.id))
            {
                var b = new StringBuilder(); b.Append(tx.width).Append('x').Append(tx.height).Append(':');
                for (int y = tx.height - 1; y >= 0; y--) for (int x = 0; x < tx.width; x++) { Color32 c = tx.px[y * tx.width + x]; b.Append(c.r.ToString("x2")).Append(c.g.ToString("x2")).Append(c.b.ToString("x2")).Append(c.a.ToString("x2")); }
                Gen[tx.id] = b.ToString(); Out.Append(first ? "" : ",\n"); first = false; Out.Append($"{{\"k\":\"gen\",\"id\":{tx.id},\"d\":\"{Gen[tx.id]}\"}}");
            }
            return Js("gen:" + tx.id);
        }
        public static void DrawTexture(Rect r, Texture t) => DrawTexture(r, t, ScaleMode.StretchToFill, true, 0);
        public static void DrawTexture(Rect r, Texture t, ScaleMode s) => DrawTexture(r, t, s, true, 0);
        public static void DrawTexture(Rect r, Texture t, ScaleMode s, bool a) => DrawTexture(r, t, s, a, 0);
        public static void DrawTexture(Rect r, Texture t, ScaleMode s, bool a, float asp)
        {
            if (t == null) return;
            if (s == ScaleMode.ScaleToFit && t.width > 0 && t.height > 0) { float k = Math.Min(r.width / t.width, r.height / t.height); float w = t.width * k, h = t.height * k; r = new Rect(r.x + (r.width - w) / 2, r.y + (r.height - h) / 2, w, h); }
            Rect uv = new Rect(0, 0, 1, 1);
            if (s == ScaleMode.ScaleAndCrop && t.width > 0 && t.height > 0) { float sa = r.width / r.height, ta = (float)t.width / t.height; uv = ta > sa ? new Rect((1 - sa / ta) / 2, 0, sa / ta, 1) : new Rect(0, (1 - ta / sa) / 2, 1, ta / sa); }
            var tr = TexRef(t); Emit("tex", r, $",\"t\":{tr},\"c\":{C(color)},\"uv\":[{F(uv.x)},{F(uv.y)},{F(uv.width)},{F(uv.height)}]");
        }
        public static void DrawTextureWithTexCoords(Rect r, Texture t, Rect uv) => DrawTextureWithTexCoords(r, t, uv, true);
        public static void DrawTextureWithTexCoords(Rect r, Texture t, Rect uv, bool a)
        {
            if (t == null) return; var tr = TexRef(t);
            Emit("tex", r, $",\"t\":{tr},\"c\":{C(color)},\"uv\":[{F(uv.x)},{F(uv.y)},{F(uv.width)},{F(uv.height)}]");
        }
        public static void Label(Rect r, string s) => Label(r, s, skin.label);
        public static void Label(Rect r, GUIContent c, GUIStyle st) => Label(r, c.text, st);
        public static void Label(Rect r, string s, GUIStyle st)
        {
            if (string.IsNullOrEmpty(s)) return; st = st ?? skin.label;
            var c = st.normal.textColor * color;
            Emit("text", r, $",\"s\":{Js(s)},\"z\":{st.fontSize},\"c\":{C(c)},\"a\":{(int)st.alignment},\"w\":{(st.wordWrap ? 1 : 0)},\"rt\":{(st.richText ? 1 : 0)}");
        }
        public static void Box(Rect r, string s) { }
        public static bool Button(Rect r, string s) { Label(r, s, skin.button); return false; }
        public static bool Button(Rect r, GUIContent c, GUIStyle st) => false;
        public static bool Button(Rect r, string s, GUIStyle st) { Label(r, s, st); return false; }
        public static bool RepeatButton(Rect r, GUIContent c, GUIStyle st) => false;
        public static float HorizontalSlider(Rect r, float v, float a, float b) => v;
        public static float HorizontalSlider(Rect r, float v, float a, float b, GUIStyle s, GUIStyle t) => v;
        public static string TextField(Rect r, string s) { Label(r, s, skin.label); return s; }
        public static string TextField(Rect r, string s, GUIStyle st) { Label(r, s, st); return s; }
        public static string TextField(Rect r, string s, int max, GUIStyle st) { Label(r, s, st); return s; }
        public static void SetNextControlName(string n) { } public static void FocusControl(string n) { } public static string GetNameOfFocusedControl() => "";
        static void Push(Rect r, float sx, float sy)
        {
            var f = St[St.Count - 1]; float ax = r.x + f.ox, ay = r.y + f.oy;
            var c = Rect.MinMaxRect(Math.Max(ax, f.clip.x), Math.Max(ay, f.clip.y), Math.Min(ax + r.width, f.clip.xMax), Math.Min(ay + r.height, f.clip.yMax));
            if (c.width < 0) c.width = 0; if (c.height < 0) c.height = 0;
            St.Add(new Frame { ox = ax - sx, oy = ay - sy, clip = c });
        }
        public static void BeginGroup(Rect r) => Push(r, 0, 0);
        public static void BeginGroup(Rect r, GUIStyle s) => Push(r, 0, 0);
        public static void EndGroup() { if (St.Count > 1) St.RemoveAt(St.Count - 1); }
        public static void BeginClip(Rect r) => Push(r, 0, 0); public static void EndClip() => EndGroup();
        public static Vector2 BeginScrollView(Rect r, Vector2 sc, Rect view) { Push(r, sc.x, sc.y); return sc; }
        public static Vector2 BeginScrollView(Rect r, Vector2 sc, Rect view, bool h, bool v) { Push(r, sc.x, sc.y); return sc; }
        public static Vector2 BeginScrollView(Rect r, Vector2 sc, Rect view, GUIStyle h, GUIStyle v) { Push(r, sc.x, sc.y); return sc; }
        public static Vector2 BeginScrollView(Rect r, Vector2 sc, Rect view, bool ah, bool av, GUIStyle h, GUIStyle v) { Push(r, sc.x, sc.y); return sc; }
        public static void EndScrollView() => EndGroup(); public static void EndScrollView(bool b) => EndGroup();
        // 文字の幅（ゴシックの太字を目安に）
        public static float CharW(char ch)
        {
            if (ch >= 0x3000 || (ch >= 0x2E80 && ch < 0xA000) || (ch >= 0xFF01 && ch <= 0xFF60) || (ch >= 0x2460 && ch <= 0x27BF) || ch == '…' || ch == '・' || ch == '※' || ch == '→' || ch == '←' || ch == '↑' || ch == '↓' || ch == '★' || ch == '☆' || ch == '○' || ch == '●' || ch == '■' || ch == '□' || ch == '◆' || ch == '▲' || ch == '▼' || ch == '×' || ch == '℃') return 1f;
            if (ch == ' ') return .3f; if (ch >= '0' && ch <= '9') return .58f; if (ch == '.' || ch == ',' || ch == ':' || ch == ';' || ch == '!' || ch == '|' || ch == 'i' || ch == 'l') return .3f;
            if (ch >= 'A' && ch <= 'Z') return .66f; return .56f;
        }
        public static string Strip(string s) => s.IndexOf('<') < 0 ? s : System.Text.RegularExpressions.Regex.Replace(s, "</?(color|b|i|size)[^>]*>", "");
        public static int WrapLines(string s, float w, int size)
        {
            int lines = 0;
            foreach (var para in s.Split('\n'))
            {
                lines++; float x = 0;
                foreach (var ch in para) { float cw = CharW(ch) * size; if (x + cw > w + .5f && x > 0) { lines++; x = 0; } x += cw; }
            }
            return Math.Max(1, lines);
        }
    }
}
