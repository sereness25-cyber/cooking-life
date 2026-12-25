// セーブの引っ越し（書き出し・読み込み）。Unity 版どうしだけ。ファイルは JSON、文字コピーは "CLU1." ＋ base64
using System;
using System.Text;
using UnityEngine;

namespace CookingLife
{
    public static class SaveMove
    {
        const string TextHead = "CLU1.";
        static string B64(string s) => Convert.ToBase64String(Encoding.UTF8.GetBytes(s));
        static string UnB64(string s) => Encoding.UTF8.GetString(Convert.FromBase64String(s));
        static string Raw(int n) { if (n == State.Slot && State.S != null) State.Save(); return PlayerPrefs.GetString(State.SlotKey(n), ""); }
        /// <summary>ファイルの中身（JSON）</summary>
        public static string FileText(int n)
        {
            var raw = Raw(n); if (raw == "") return null; var o = Json.Parse(raw);
            return $"{{\"app\":\"cookinglife\",\"kind\":\"unity\",\"ver\":1,\"day\":{J.I(o, "day", 1)},\"money\":{J.I(o, "money")},\"save\":\"{B64(raw)}\"}}";
        }
        /// <summary>文字コピー用の中身</summary>
        public static string CopyText(int n) { var raw = Raw(n); return raw == "" ? null : TextHead + B64(raw); }
        public static string FileName(int n)
        {
            var o = Json.Parse(Raw(n)); return $"cookinglife-slot{n}-day{J.I(o, "day", 1)}-{DateTime.Now:yyyyMMdd-HHmm}.json";
        }
        /// <summary>読み込むデータを調べる。正しければ raw（セーブの JSON）と要約を返し、エラーは null。だめなら理由</summary>
        public static string Check(string text, out string raw, out string desc)
        {
            raw = null; desc = null; text = (text ?? "").Trim();
            if (text == "") return "データが空です";
            try
            {
                if (text.StartsWith("CLB1.")) return "ブラウザ版のデータです。Unity 版には読み込めません";
                if (text.StartsWith(TextHead)) raw = UnB64(text.Substring(TextHead.Length).Trim());
                else
                {
                    var w = Json.Parse(text); if (J.O(w) == null) return "COOKING LIFE のデータではありません";
                    var kind = J.S(w, "kind", ""); if (J.S(w, "app", "") != "cookinglife") return "COOKING LIFE のデータではありません";
                    if (kind == "browser") return "ブラウザ版のデータです。Unity 版には読み込めません";
                    raw = UnB64(J.S(w, "save", ""));
                }
            }
            catch (Exception) { raw = null; return "データが壊れているか、途中で切れています"; }
            var o = Json.Parse(raw);
            if (J.O(o) == null || J.G(o, "day") == null || J.G(o, "inv") == null) { raw = null; return "データが壊れているか、途中で切れています"; }
            desc = $"{J.I(o, "day", 1)}日目・{State.Yen(J.I(o, "money"))}";
            return null;
        }
        /// <summary>枠にデータを入れる（今遊んでいる枠なら読み込み直す）</summary>
        public static void Put(int n, string raw)
        {
            PlayerPrefs.SetString(State.SlotKey(n), raw); PlayerPrefs.Save();
            if (n == State.Slot && State.S != null) State.Load();
        }
    }
}
