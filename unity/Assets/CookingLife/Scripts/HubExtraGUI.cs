// ホームの「今日のメモ」と「設定」（ブラウザ版 screens.js の hubNotes・settingsModal）
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        bool hubNotesOpen;
        static List<string> HubNotes(State S)
        {
            var n = new List<string>();
            var sl = S.inv.Where(Iv3Soon).Select(l => l.Name).Distinct().ToList();   // もうすぐ傷む（plan.js）
            if (S.plan != null && S.plan.day == S.day && S.plan.items.Any(z => !z.done)) { var pl = S.plan.items.Where(z => !z.done).ToList(); n.Add($"今日の献立：あと{pl.Count}品（{string.Join("・", pl.Take(3).Select(z => Db.RecipeOf.TryGetValue(z.rid, out var rx) ? rx.name : ""))}）"); }
            if (sl.Count > 0) n.Add("<color=#f2c063>もうすぐ傷む（あと1〜2日）：</color>" + string.Join("、", sl.Take(6)) + (sl.Count > 6 ? $" ほか{sl.Count - 6}品" : ""));
            var soon = SeasonEvent.Soon(S.day); if (soon.e != null) n.Add($"<color=#f2c063>あと{soon.k}日で「{soon.e.name}」</color>：お題は「{(Db.RecipeOf.TryGetValue(soon.e.dish, out var rr) ? rr.name : soon.e.dish)}」");
            var bad = S.inv.Where(l => l.fresh < 25).ToList(); if (bad.Count > 0) n.Add("<color=#ff7a6b>傷みかけの食材：</color>" + string.Join("、", bad.Select(l => l.Name)));
            if (S.processing.Any(p => p.ready <= S.day)) n.Add("加工品が完成しています（冷蔵庫・在庫）");
            if (S.wasteDay > 0) n.Add($"今日の食品ロス：{State.Yen(S.wasteDay)}（累計 {S.waste}品）");
            if (S.recipes.Count == 0) n.Add("まずはキッチンで何か作ってみよう。卵1個と塩だけでも料理になります。");
            if (S.restOwned && S.rest.menu.Count == 0) n.Add("レストランのメニューが空です。レシピを保存してメニューに登録しよう。");
            int wk = Rest.Weekday(S); var today = Rest.Chars.Where(c => c.days.Contains(wk)).ToList();
            if (S.restOwned && today.Count > 0) n.Add("今日来店しやすいお客さん：" + string.Join("、", today.Select(c => c.name)));
            n.Add($"{S.Season}・{S.Weather}。{(S.Weather == "雨" ? "雨の日は客足が鈍い。" : S.WeekDay == "土" || S.WeekDay == "日" ? "週末は客足が多い。" : "")}食材の値段は日によって変わります。");
            return n;
        }
        /// <summary>ホームの下に「今日のメモ（n）」。押すと開く・閉じる</summary>
        float HubNotesGUI(float x, float y, float w, bool pop = false)
        {
            var notes = HubNotes(State.S); if (notes.Count == 0) return y;
            if (pop) y -= 46; else if (Ui.Button(new Rect(x, y, w, 40), $"今日のメモ（{notes.Count}）　{(hubNotesOpen ? "閉じる" : "開く")}", 14)) hubNotesOpen = !hubNotesOpen;
            y += 46; if (!hubNotesOpen) return y;
            float h0 = y; foreach (var t in notes) h0 += Ui.TextH(t, w - 24, 13) + 8;
            bool soonL = State.S.inv.Any(Iv3Soon), soonD = State.S.inv.Any(l => l.dish != null && Iv3Soon(l));
            if (soonL) h0 += 44;
            Ui.Box(new Rect(x, y, w, h0 - y + 12), new Color(0.18f, 0.11f, 0.07f, 0.95f), Ui.Gold, 1.2f); y += 8;
            foreach (var t in notes) { float th = Ui.TextH(t, w - 24, 13) + 4; Ui.Text(new Rect(x + 12, y, w - 24, th), t, 13, Ui.Ink); y += th + 4; }
            if (soonL)
            {   // もうすぐ傷む食材から探す・お弁当に詰める（plan.js）
                float bw = soonD ? (w - 32) / 2 : w - 24;
                if (Ui.Button(new Rect(x + 12, y + 2, bw, 36), "この食材で作れる料理を探す", 12)) { ccF = "soon"; CanCookSheet(); }
                if (soonD && Ui.Button(new Rect(x + 20 + bw, y + 2, bw, 36), "お弁当に詰める", 12)) BentoSheet();
                y += 44;
            }
            return y + 14;
        }
        void SettingsSheet()
        {
            Sheet("設定", r =>
            {
                var S = State.S; float x = r.x, w = r.width, y = 0; float bw = 120;
                void Row(string t, string sub, string btn, System.Action act, bool hot = false)
                {
                    Ui.Text(new Rect(x, y + 2, w - bw - 8, 22), t, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    if (sub != null) Ui.Text(new Rect(x, y + 24, w - bw - 8, 18), sub, 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(x + w - bw, y + 2, bw, 40), btn, 14, hot)) act();
                    y += 52;
                }
                Row("はじめての案内", "目玉焼きで1日の流れを教えます", S.tut != null && S.tut.on ? "やめる" : "始める", () => { if (S.tut != null && S.tut.on) { S.tut.on = false; State.Save(); } else { CloseSheet(); Go("hub"); TutStart(); } });
                Row("セーブスロット", $"今はスロット{State.Slot}。切り替え・コピー・削除", "開く", () => { CloseSheet(); SlotManageSheet(); });
                Row("サウンド", "効果音と BGM をまとめて ON/OFF します", muted ? "OFF" : "ON", () => SetMuted(!muted));
                Row("BGM", "場所ごとに曲が変わります", bgmOff ? "OFF" : "ON", () => SetBgmOff(!bgmOff));
                Row("今すぐセーブ", "この端末に保存されます（自動保存あり）", "セーブ", () => { State.Save(); Toast("セーブした"); });
                Row("今日のボーナス", LoginBonus.CanClaim(S) ? "まだ受け取っていません" : "今日はもう受け取りました", "見る", () => { CloseSheet(); LoginBonusSheet(); });
                Row("タイトルへ戻る", null, "戻る", () => { State.Save(); CloseSheet(); Go("title"); });
                Row("データを消して最初から", "セーブデータを削除します", "削除", () => { CloseSheet(); Ask("セーブデータを削除して最初から始めますか？", "削除する", () => { State.ClearSlot(State.Slot); State.S = null; Go("title"); }); });
                return y + 4;
            });
        }
    }
}
