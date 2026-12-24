// Unity の代わり（このチェックで使う分だけ）
using System.Collections.Generic;
using System.IO;
namespace UnityEngine
{
    public class Object { }
    public class TextAsset : Object { public string text; }
    public class Texture2D : Object { }
    public static class Debug { public static void Log(object o) => System.Console.WriteLine(o); public static void LogWarning(object o) { } public static void LogError(object o) => System.Console.WriteLine("ERROR " + o); }
    public static class Resources
    {
        public static string Root;
        public static T Load<T>(string path) where T : Object
        {
            if (typeof(T) == typeof(TextAsset)) { foreach (var ext in new[] { ".json", ".txt" }) { var f = Path.Combine(Root, path + ext); if (File.Exists(f)) return new TextAsset { text = File.ReadAllText(f) } as T; } return null; }
            return null;
        }
    }
    public static class PlayerPrefs
    {
        static readonly Dictionary<string, string> D = new Dictionary<string, string>();
        public static bool HasKey(string k) => D.ContainsKey(k);
        public static string GetString(string k, string d = "") => D.TryGetValue(k, out var v) ? v : d;
        public static void SetString(string k, string v) => D[k] = v;
        public static void Save() { }
    }
}
