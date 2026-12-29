// ログインボーナスの画面（ブラウザ版 loginbonus.js の lbModal）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        bool lbAsked;
        /// <summary>ホームを開いたとき、今日まだなら「今日のボーナス」を出す</summary>
        void LoginBonusCheck()
        {
            var S = State.S; if (lbAsked || TutOn || sheetDraw != null || askText != null || !LoginBonus.CanClaim(S)) return;   // 案内中は出さない
            lbAsked = true; LoginBonusSheet();
        }
        void LoginBonusSheet()
        {
            Sheet("今日のボーナス", r =>
            {
                var S = State.S; var l = LoginBonus.L(S); float x = r.x, w = r.width, y = 0;
                string note = $"1日1回もらえます（ゲームの中ではなく、本当の日付です）。7日でひと回り。休んでも続きからです。これまで{l.total}回";
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 6;
                float cw = (w - 18) / 4, ch = 128;
                for (int i = 0; i < 7; i++)
                {
                    int col = i % 4, row = i / 4; float wd = i == 6 ? cw * 2 + 6 : cw;
                    var c = new Rect(x + col * (cw + 6), y + row * (ch + 6), wd, ch);
                    bool done = i < l.step, now = i == l.step;
                    Ui.Box(c, now ? new Color(.95f, .75f, .39f, .14f) : new Color(0, 0, 0, .2f), now ? Ui.Hex("#f2c063") : Ui.Hex("#5a4330"));
                    Ui.Text(new Rect(c.x, c.y + 4, c.width, 16), $"{i + 1}日目", 11, Ui.Muted, TextAnchor.MiddleCenter, false);
                    var ic = new Rect(c.x + c.width / 2 - 20, c.y + 22, 40, 40);
                    var its = LoginBonus.Items(S, i);
                    if (done) Ui.Text(ic, "済", 18, Ui.Hex("#7cc483"), TextAnchor.MiddleCenter, false);
                    else if (its.Count > 0) IngIcon(ic, its[0].id);
                    else Ui.Text(ic, "¥", 22, Ui.Hex("#f2c063"), TextAnchor.MiddleCenter, false);
                    Ui.Text(new Rect(c.x + 3, c.y + 66, c.width - 6, ch - 68), LoginBonus.Label(S, i), 10, done ? Ui.Muted : Ui.Ink, TextAnchor.UpperCenter);
                }
                y += (ch + 6) * 2 + 4;
                if (Ui.Button(new Rect(x, y, w, 46), LoginBonus.CanClaim(S) ? "受け取る" : "今日はもう受け取りました", 16, true, LoginBonus.CanClaim(S)))
                {
                    int d = LoginBonus.Claim(S); CloseSheet();
                    if (d >= 0) Toast($"{d + 1}日目のボーナス：{LoginBonus.Label(S, d)}を受け取った！");
                }
                return y + 54;
            });
        }
    }
}
