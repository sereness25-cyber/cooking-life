// セーブの引っ越しの画面（設定 → セーブスロット → 書き出す／読み込む）
using System;
using System.IO;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static string ExportDir => Path.Combine(Application.persistentDataPath, "exports");
        void SaveExportSheet(int n)
        {
            string path = null;
            Sheet($"スロット{n}を書き出す", r =>
            {
                float y = r.y, w = r.width, x = r.x;
                Ui.Text(new Rect(x, y, w, 40), State.SlotDesc(n)?.Replace("\n", "・") ?? "空き", 13, Ui.Ink, TextAnchor.MiddleLeft, true); y += 48;
                if (Ui.Button(new Rect(x, y, w, 46), "ファイルに保存", 15, true))
                {
                    try { Directory.CreateDirectory(ExportDir); path = Path.Combine(ExportDir, SaveMove.FileName(n)); File.WriteAllText(path, SaveMove.FileText(n)); Toast("ファイルに保存しました"); }
                    catch (Exception e) { path = null; Toast("保存できませんでした：" + e.Message); }
                }
                y += 54;
                if (path != null)
                {
                    float th = Ui.TextH(path, w, 11);
                    Ui.Text(new Rect(x, y, w, 20), "保存した場所：", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 20;
                    Ui.Text(new Rect(x, y, w, th), path, 11, Ui.Gold2, TextAnchor.UpperLeft, true); y += th + 6;
                    if (Ui.Button(new Rect(x, y, 170, 38), "フォルダを開く", 13)) Application.OpenURL("file://" + ExportDir.Replace("\\", "/"));
                    y += 46;
                }
                if (Ui.Button(new Rect(x, y, w, 46), "文字をクリップボードにコピー", 15)) { GUIUtility.systemCopyBuffer = SaveMove.CopyText(n); Toast("コピーしました。メモやメッセージに貼り付けて送れます"); }
                y += 54;
                Ui.Text(new Rect(x, y, w, 40), "引っ越し先の Unity 版で「読み込む」を使ってください（ブラウザ版には読み込めません）", 11, Ui.Muted, TextAnchor.UpperLeft, true); y += 44;
                return y - r.y;
            });
        }
        void SaveImportSheet(int n)
        {
            string[] files = null; string err = null;
            try { if (Directory.Exists(ExportDir)) files = Directory.GetFiles(ExportDir, "*.json").OrderByDescending(File.GetLastWriteTime).ToArray(); } catch (Exception) { }
            void Try(string text)
            {
                err = SaveMove.Check(text, out var raw, out var desc);
                if (err != null) return;
                bool used = State.HasSlot(n);
                Ask($"「{desc}」のデータをスロット{n}に読み込みますか？" + (used ? "（今のスロットのデータは上書きされます）" : ""), "読み込む", () =>
                {
                    SaveMove.Put(n, raw); CloseSheet(); Toast($"スロット{n}に読み込みました");
                    if (n == State.Slot) Go("hub"); else SlotManageSheet();
                });
            }
            Sheet($"スロット{n}に読み込む", r =>
            {
                float y = r.y, w = r.width, x = r.x;
                if (Ui.Button(new Rect(x, y, w, 46), "クリップボードの文字から読み込む", 15, true)) Try(GUIUtility.systemCopyBuffer);
                y += 54;
                if (err != null) { float eh = Ui.TextH(err, w, 13); Ui.Text(new Rect(x, y, w, eh), err, 13, Ui.Hex("#ff7a6b"), TextAnchor.UpperLeft, true); y += eh + 8; }
                Ui.Text(new Rect(x, y, w, 24), "ファイルから読み込む", 14, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                float th = Ui.TextH(ExportDir, w, 11);
                Ui.Text(new Rect(x, y, w, th + 18), "このフォルダの .json を選べます（ほかの端末から持ってきたファイルもここに入れてください）：\n" + ExportDir, 11, Ui.Muted, TextAnchor.UpperLeft, true); y += th + 34;
                if (Ui.Button(new Rect(x, y, 170, 38), "フォルダを開く", 13)) { try { Directory.CreateDirectory(ExportDir); } catch (Exception) { } Application.OpenURL("file://" + ExportDir.Replace("\\", "/")); }
                if (Ui.Button(new Rect(x + 178, y, 120, 38), "一覧を更新", 13)) { CloseSheet(); SaveImportSheet(n); }
                y += 46;
                if (files == null || files.Length == 0) { Ui.Text(new Rect(x, y, w, 24), "ファイルがありません", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 28; }
                else foreach (var f in files.Take(20))
                {
                    var rr = new Rect(x, y, w, 46);
                    Ui.Box(rr, new Color(.12f, .08f, .05f, .95f), Ui.Hex("#6b5232"), 1f);
                    Ui.Text(new Rect(rr.x + 10, rr.y, w - 120, 46), Path.GetFileName(f), 12, Ui.Ink, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(rr.xMax - 100, rr.y + 5, 92, 36), "選ぶ", 13)) { try { Try(File.ReadAllText(f)); } catch (Exception e) { err = "ファイルを読めませんでした：" + e.Message; } }
                    y += 52;
                }
                return y - r.y;
            });
        }
    }
}
