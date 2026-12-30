// ご飯にのせる（丼）。ブラウザ版 ricetop.js と同じ
//  皿のご飯は、ご飯だけの山の絵（ub_rice）で描く。「ご飯にのせる」で、選んだ具（選んでいなければ全部の具）をご飯の上に並べる
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static bool RtIsRice(Piece p) => p != null && p.ing == "rice" && p.form != "liquid" && p.sushi == null;
        static double RtRiceR(Piece p, string type) => Cl(26 + Math.Sqrt(p.w) * 3.2, 36, Cook.PlateInner(type) * .8);
        static bool RtCan() { var L = State.S.plate; return L.pieces.Any(RtIsRice) && L.pieces.Any(q => !RtIsRice(q) && q.form != "liquid"); }

        void RtOnRice()
        {
            var S = State.S; var L = S.plate; var rice = L.pieces.Where(RtIsRice).OrderByDescending(p => p.w).FirstOrDefault();
            if (rice == null) { Toast("先にご飯を皿に盛ろう"); return; }
            var ts = L.pieces.Where(q => sel.Contains(q.id) && !RtIsRice(q) && q.form != "liquid").ToList();
            if (ts.Count == 0) ts = L.pieces.Where(q => !RtIsRice(q) && q.form != "liquid").ToList();
            if (ts.Count == 0) { Toast("ご飯にのせる具がありません。フライパンや鍋から盛ろう"); return; }
            double R = RtRiceR(rice, L.type) * .55; int n = ts.Count;
            for (int i = 0; i < n; i++)
            {
                var q = ts[i]; double a = i * 2.4, d = n == 1 ? 0 : R * Math.Sqrt((i + .5) / n);
                q.x = rice.x + Math.Cos(a) * d; q.y = rice.y + Math.Sin(a) * d; L.pieces.Remove(q); L.pieces.Add(q);
            }
            L.pieces.Remove(rice); L.pieces.Insert(0, rice);   // ご飯をいちばん下に
            S.LogStep("ご飯に具をのせる"); Toast("ご飯に具をのせました"); Snd.P("chop"); State.Save();
        }

        // 皿のご飯を山の絵で描く。描けたら true
        bool RtDrawRice(Piece p, Vector2 pc)
        {
            if (!RtIsRice(p)) return false; var tex = Img.Spr("ub_rice"); if (tex == null) return false;
            double r = RtRiceR(p, State.S.plate.type); p.fw = p.fh = r * 2;
            float w = (float)(r * 2) * ls, h = w * tex.height / tex.width;
            var o = GUI.color; GUI.color = new Color(0, 0, 0, .22f); GUI.DrawTexture(new Rect(pc.x - w / 2, pc.y - h / 2 + 3, w, h), tex, ScaleMode.StretchToFill, true); GUI.color = o;
            GUI.DrawTexture(new Rect(pc.x - w / 2, pc.y - h / 2, w, h), tex, ScaleMode.StretchToFill, true);
            return true;
        }
    }
}
