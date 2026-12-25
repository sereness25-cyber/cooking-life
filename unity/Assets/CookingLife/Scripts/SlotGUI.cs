// セーブスロットの画面（タイトルの枠えらび・設定の切り替え／コピー／削除）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string[] slotDescs;
        void SlotRefresh() { slotDescs = Enumerable.Range(1, State.SlotN).Select(State.SlotDesc).ToArray(); }
        void SlotLoad(int n)
        {
            State.SetSlot(n); if (!State.Load()) { Toast("読み込めませんでした"); return; }
            CloseSheet(); Go("hub"); Toast($"スロット{n}を読み込みました");
        }
        /// <summary>タイトルの枠えらび。envId が null なら「続きから」</summary>
        void SlotPickSheet(string envId)
        {
            SlotRefresh(); var env = envId == null ? null : Db.Envs.First(e => e.id == envId);
            Sheet(env == null ? "続きから（スロットを選ぶ）" : $"{env.name}で始める（セーブする枠を選ぶ）", r =>
            {
                float y = r.y, w = r.width;
                for (int n = 1; n <= State.SlotN; n++)
                {
                    var d = slotDescs[n - 1]; bool used = d != null; int nn = n;
                    float th = Ui.TextH(d ?? "空き", w - 150, 12), h = Mathf.Max(60, 32 + th + 8);
                    var rr = new Rect(r.x, y, w, h);
                    Ui.Box(rr, new Color(.12f, .08f, .05f, .95f), Ui.Hex("#6b5232"), 1f);
                    Ui.Text(new Rect(rr.x + 12, rr.y + 6, w - 150, 24), $"スロット{n}", 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(rr.x + 12, rr.y + 30, w - 150, th), d ?? "空き", 12, Ui.Muted, TextAnchor.UpperLeft, true);
                    var br = new Rect(rr.xMax - 128, rr.y + (h - 40) / 2, 116, 40);
                    if (env == null)
                    {
                        if (!used) { Ui.Box(br, new Color(0, 0, 0, .2f), Ui.Hex("#5a4630"), 1f); Ui.Text(br, "読み込む", 13, Ui.Muted, TextAnchor.MiddleCenter, false); }
                        else if (Ui.Button(br, "読み込む", 14, true)) SlotLoad(nn);
                    }
                    else if (Ui.Button(br, used ? "上書き" : "ここに作る", 14, !used))
                    {
                        Action start = () => { CloseSheet(); State.SetSlot(nn); State.New(env.id); State.Save(); Go("hub"); TutStart(); Toast($"{env.name}で料理人生のはじまり（スロット{nn}）"); };
                        if (used) Ask($"スロット{nn}のデータを上書きして新しく始めますか？", "始める", start); else start();
                    }
                    y += h + 8;
                }
                return y - r.y;
            });
        }
        /// <summary>設定の「セーブスロット」</summary>
        void SlotManageSheet()
        {
            State.Save(); SlotRefresh();
            Sheet("セーブスロット", r =>
            {
                float y = r.y, w = r.width;
                Ui.Text(new Rect(r.x, y, w, 24), $"今のデータは自動でスロット{State.Slot}にセーブされています。", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30;
                for (int n = 1; n <= State.SlotN; n++)
                {
                    var d = slotDescs[n - 1]; bool used = d != null, cur = n == State.Slot; int nn = n;
                    float th = Ui.TextH(d ?? "空き", w - 24, 12), h = 32 + th + (cur ? 10 : 56) + 46;
                    var rr = new Rect(r.x, y, w, h);
                    Ui.Box(rr, new Color(.12f, .08f, .05f, .95f), cur ? Ui.Gold : Ui.Hex("#6b5232"), 1f);
                    Ui.Text(new Rect(rr.x + 12, rr.y + 6, w - 24, 24), $"スロット{n}" + (cur ? "（今遊んでいる）" : ""), 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(rr.x + 12, rr.y + 30, w - 24, th), d ?? "空き", 12, Ui.Muted, TextAnchor.UpperLeft, true);
                    {   // 引っ越し（書き出す／読み込む）
                        float by2 = rr.yMax - 46 - (cur ? 0 : 46), bx2 = rr.xMax - 12;
                        if (used) { bx2 -= 110; if (Ui.Button(new Rect(bx2, by2, 110, 38), "書き出す", 13)) SaveExportSheet(nn); bx2 -= 8; }
                        bx2 -= 110; if (Ui.Button(new Rect(bx2, by2, 110, 38), "読み込む", 13)) SaveImportSheet(nn);
                    }
                    if (!cur)
                    {
                        float bx = rr.xMax - 12, by = rr.yMax - 48;
                        if (used) { bx -= 80; if (Ui.Button(new Rect(bx, by, 80, 38), "消す", 13)) Ask($"スロット{nn}のデータを消しますか？（元に戻せません）", "消す", () => { State.ClearSlot(nn); SlotRefresh(); }); bx -= 8; }
                        bx -= 128; if (Ui.Button(new Rect(bx, by, 128, 38), "ここへコピー", 13))
                        {
                            Action cp = () => { State.CopySlot(nn); SlotRefresh(); Toast($"スロット{nn}にコピーしました"); };
                            if (used) Ask($"スロット{nn}のデータを上書きしてコピーしますか？", "コピー", cp); else cp();
                        }
                        bx -= 8;
                        if (used) { bx -= 100; if (Ui.Button(new Rect(bx, by, 100, 38), "切り替え", 13)) { State.Save(); SlotLoad(nn); } }
                    }
                    y += h + 8;
                }
                return y - r.y;
            });
        }
    }
}
