// 炊飯器のボタンとポップアップ（ブラウザ版 ricecooker.js と同じ）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        int rcWi = 1; float rcG = 200;

        // st：board / bowl / plate / sushi。ボタンを描いた高さを返す
        float RcButtons(float x, float y, float w, string st)
        {
            var S = State.S; var r = RiceCook.R; float y0 = y;
            var L = st == "board" ? S.board : st == "bowl" ? S.bowl.pieces : null;
            if (L != null && RiceCook.Kome(L).Count > 0)
            { if (Ui.Button(new Rect(x, y, w, 40), "炊飯器へ", 14, true)) RcPutSheet(st); y += 46; }
            if (st == "plate" || st == "sushi" || st == "bowl")
            {
                if (r.done && r.w >= 1) { if (Ui.Button(new Rect(x, y, w, 40), $"炊飯器から盛る（{Math.Round(r.w)}g）", 14, true)) RcTakeSheet(st); y += 46; }
                else if (r.on) { Ui.Button(new Rect(x, y, w, 40), $"炊飯器：米{Math.Round(r.g)}g・あと{Math.Max(1, Math.Ceiling(RiceCook.Left / 60))}分", 14, false, false); y += 46; }
            }
            else if (r.on || (r.done && r.w >= 1))   // まな板でも、炊飯器に入っている米が見えるように
            { Ui.Text(new Rect(x, y, w, 30), r.on ? $"炊飯器：米{Math.Round(r.g)}gを炊いています・あと{Math.Max(1, Math.Ceiling(RiceCook.Left / 60))}分" : $"炊飯器：ご飯{Math.Round(r.w)}g（保温中）・盛り付けか寿司台で盛れます", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 34; }
            return y - y0;
        }

        void RcPutSheet(string st)
        {
            var S = State.S; var L = st == "board" ? S.board : S.bowl.pieces;
            var ks = RiceCook.Kome(L); if (ks.Count == 0) { Toast("米がありません。米を出してから炊飯器に入れよう"); return; }
            if (RiceCook.Busy) { Toast("炊飯器にご飯が入っています。先に「炊飯器から盛る」で取り出そう"); return; }
            double g = ks.Sum(p => p.dry > 0 ? p.dry : p.w), rin = ks.Min(p => p.rinsed); rcWi = 1;
            Sheet("炊飯器で炊く", a =>
            {
                float x = a.x, w = a.width, y = a.y;
                string t = $"米 {Math.Round(g)}g。" + $"{Cook.RinseWord(rin)}（炊き上がりのおいしさ {Math.Round(Cook.RinseQ(rin) * 100)}%）。" + (rin < 2.5 ? "ボウルで水を入れて、円を描いて3回研ぐと、おいしく炊けます。" : rin > 4.5 ? "研ぎすぎると米が割れるので、3回くらいがちょうどいいです。" : "");
                float th = Ui.TextH(t, w, 13); Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 8;
                if (st == "bowl")
                {
                    var gu = S.bowl.pieces.Where(p => p.ing != "kome" && p.form != "liquid").Select(Kitchen.PieceName).Take(3).ToList();
                    gu.AddRange(S.bowl.pool.comp.Where(kv => kv.Key != "water" && kv.Value > .05).Take(3).Select(kv => Db.I(kv.Key)?.name ?? kv.Key));
                    if (gu.Count > 0) { string t2 = $"具（{string.Join("・", gu)}）も一緒に入れて、炊き込みご飯にします。"; float t2h = Ui.TextH(t2, w, 13); Ui.Text(new Rect(x, y, w, t2h), t2, 13, Ui.Gold2); y += t2h + 8; }
                }
                Ui.Text(new Rect(x, y, w, 20), "水加減", 12, Ui.Muted, TextAnchor.MiddleLeft); y += 22;
                float bw = (w - 12) / 3;
                for (int i = 0; i < RiceCook.Water.Length; i++)
                    if (Ui.Button(new Rect(x + i * (bw + 6), y, bw, 52), $"{RiceCook.Water[i].name}\n<size=11>水 {Math.Round(g * RiceCook.Water[i].r)}ml</size>", 14, rcWi == i)) rcWi = i;
                y += 60;
                Ui.Text(new Rect(x, y, w, 36), $"炊けるまで約{Math.Round(RiceCook.Left0 / 60)}分。炊いている間も、ほかの料理ができます。", 12, Ui.Muted); y += 40;
                if (Ui.Button(new Rect(x + w - 130, y, 130, 44), "炊く", 16, true))
                {
                    CloseSheet(); RiceCook.Put(L, st == "bowl" ? S.bowl.pool : null, rcWi); sel.Clear(); State.Save();
                    Toast($"炊飯器のスイッチを入れました。約{Math.Round(RiceCook.Left / 60)}分で炊けます");
                }
                return y + 50 - a.y;
            });
        }

        void RcTakeSheet(string st)
        {
            var r = RiceCook.R; if (!r.done || r.w < 1) { Toast("炊飯器にご飯がありません"); return; }
            rcG = (float)Math.Min(200, Math.Round(r.w));
            string stn = st == "sushi" ? "寿司台" : st == "bowl" ? "ボウル" : "皿";
            Sheet(r.mixPs != null ? "炊飯器から盛る（炊き込みご飯）" : "炊飯器から盛る", a =>
            {
                float x = a.x, w = a.width, y = a.y; double tot = Math.Round(r.w);
                if (tot < 1) { CloseSheet(); return 0; }
                Ui.Text(new Rect(x, y, w, 24), $"炊飯器のご飯 {tot}g（保温中）", 13, Ui.Muted, TextAnchor.MiddleLeft); y += 28;
                rcG = Mathf.Round(GUI.HorizontalSlider(new Rect(x, y + 12, w - 90, 30), Mathf.Min(rcG, (float)tot), 10, (float)Math.Max(10, tot)));
                Ui.Text(new Rect(x + w - 84, y, 84, 40), $"{rcG}g", 22, Ui.Gold2, TextAnchor.MiddleRight); y += 48;
                if (Ui.Button(new Rect(x + w - 150, y, 150, 44), $"{stn}に盛る", 16, true))
                {
                    CloseSheet(); var ps = RiceCook.Take(rcG);
                    foreach (var p in ps) { if (st == "plate") Cook.AddToPlate(p); else if (st == "sushi") SushiCook.AddToSushi(p); else Cook.AddToBowl(p); }
                    State.Save(); Toast($"ご飯{Math.Round(ps.Where(p => p.ing == "rice").Sum(p => p.w))}gを{stn}に盛りました");
                }
                return y + 50 - a.y;
            });
        }
    }
}
