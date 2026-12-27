// 冷蔵庫・在庫をわかりやすく（ブラウザ版 inv3.js）：ようす・次にやること・あと何日
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static double Iv3Rate(Lot l) { var I = Db.I(l.id); double shelf = l.dish != null ? 3 : (I != null && I.shelf > 0 ? I.shelf : 30); double m = 1; if (l.loc == "freezer") m = .06; else if (l.loc == "room" && I?.store == "fridge") m = 3.5; else if (l.loc == "fridge" && I?.store == "room") m = .8; return 100 / shelf * m * (l.dish != null ? 1 : .9); }
        static int Iv3Days(Lot l) => l.fresh < 25 ? 0 : Math.Max(1, (int)Math.Ceiling((l.fresh - 25) / Math.Max(.01, Iv3Rate(l))));
        static bool Iv3Wrong(Lot l) => l.dish == null && l.loc == "room" && Db.I(l.id)?.store == "fridge";
        static bool Iv3Soon(Lot l) => l.fresh >= 25 && l.loc != "freezer" && Iv3Days(l) <= 2;
        /// <summary>行に出す「あと約N日」などの札</summary>
        static string Iv3Tag(Lot l) { if (l.fresh < 25) return "<color=#ff7a66>傷んでいます</color>"; if (l.loc == "freezer") return "<color=#9fd3f2>冷凍中</color>"; int d = Iv3Days(l); string t = d <= 2 ? $"<color=#f2b552>あと約{d}日</color>" : $"あと約{d}日"; return Iv3Wrong(l) ? t + "・<color=#f2b552>冷蔵がおすすめ</color>" : t; }

        float Iv3Card(State S, float x, float y, float w)
        {
            var L = S.inv.Where(l => !(Db.I(l.id)?.free ?? false)).ToList();
            var bad = L.Where(l => l.fresh < 25).ToList(); var soon = L.Where(Iv3Soon).ToList(); var wrong = L.Where(Iv3Wrong).ToList();
            var full = State.Locs.Select(t => t.id).Where(k => S.StorageUse(k) / State.Cap(k) > .9).ToList();
            string Names(List<Lot> a) => string.Join("・", a.Take(2).Select(l => l.Name)) + (a.Count > 2 ? $" ほか{a.Count - 2}品" : "");
            string t, d, b, act; bool warn = false;
            if (bad.Count > 0) { t = $"傷んだ食材が {bad.Count}品あります"; d = $"{Names(bad)}。料理に使うと味が落ち、おなかをこわすこともあります。"; b = "まとめて捨てる"; act = "delbad"; warn = true; }
            else if (wrong.Count > 0) { t = "常温に置くと傷みやすい食材があります"; d = $"{Names(wrong)}は冷蔵の食材です。常温棚だと3倍以上の速さで傷みます。"; b = "冷蔵庫へ移す"; act = "fixloc"; warn = true; }
            else if (soon.Count > 0) { t = $"早めに使いたい食材が {soon.Count}品"; d = $"{Names(soon)}は、あと1〜2日で傷みます。今日使うか、冷凍庫へ移すと長持ちします。"; b = "まとめて冷凍"; act = "freeze"; }
            else if (full.Count > 0) { t = $"{string.Join("・", full.Select(State.LocName))}がいっぱいに近いです"; d = "入りきらない食材は買えません。「設備の拡張」で保管庫を大きくできます。"; b = "設備の拡張へ"; act = "layout"; }
            else if (L.Count(l => l.dish == null && Db.I(l.id)?.kind != "season") < 3) { t = "食材を買いに行こう"; d = "料理に使う食材が少なくなっています。食材ショップや市場で買えます。"; b = "食材ショップへ"; act = "shop"; }
            else { t = "冷蔵庫は順調です"; d = "傷みそうな食材はありません。食材をタップすると、移動・加工・廃棄ができます。"; b = "キッチンへ"; act = "kitchen"; }
            float bw = w * .34f, dw = w - bw - 34; float dh = Ui.TextH(d, dw, 12) + 4; float hgt = 54 + 18 + 22 + dh + 10;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            var kp = new[] { ("食材", $"{L.Count}品", Ui.Ink), ("早めに使う", $"{soon.Count}品", soon.Count > 0 ? Ui.Hex("#f2b552") : Ui.Ink), ("傷んだ", $"{bad.Count}品", bad.Count > 0 ? Ui.Hex("#ff7a66") : Ui.Ink), ("加工中", $"{S.processing.Count}件", Ui.Ink) };
            float kw = (w - 24 - 12) / 4;
            for (int i = 0; i < 4; i++) { var kr = new Rect(x + 12 + i * (kw + 4), y + 8, kw, 40); Ui.Box(kr, new Color(0, 0, 0, .22f), new Color(0, 0, 0, 0), 0); Ui.Text(new Rect(kr.x, kr.y + 2, kw, 16), kp[i].Item1, 10, Ui.Hex("#bba27a"), TextAnchor.MiddleCenter, false); Ui.Text(new Rect(kr.x, kr.y + 18, kw, 20), kp[i].Item2, 14, kp[i].Item3, TextAnchor.MiddleCenter, false); }
            float ty = y + 54;
            Ui.Text(new Rect(x + 12, ty, dw, 18), "次にやること", 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 18, dw, 22), t, FitFont(t, dw, 15), warn ? Ui.Hex("#ffb09e") : Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 40, dw, dh), d, 12, Ui.Muted);
            if (Ui.Button(new Rect(x + w - bw - 10, ty + 8, bw, 50), b, FitFont(b, bw, 13), true))
            {
                if (act == "kitchen") Go("kitchen"); else if (act == "shop") Go("shop"); else if (act == "layout") Go("layout");
                else if (act == "delbad") Ask($"傷んだ食材 {bad.Count}品を捨てますか？", "捨てる", () => { foreach (var l in bad) S.inv.Remove(l); State.Save(); Toast($"{bad.Count}品を捨てた"); });
                else if (act == "fixloc") { foreach (var l in wrong) l.loc = "fridge"; State.Save(); Toast($"{wrong.Count}品を冷蔵庫へ移した"); }
                else if (act == "freeze") { int n = 0, skip = 0; foreach (var l in soon) { if (S.StorageUse("freezer") + l.Grams > State.Cap("freezer")) { skip++; continue; } l.loc = "freezer"; n++; } State.Save(); Toast(n > 0 ? $"{n}品を冷凍庫へ移した" + (skip > 0 ? $"（{skip}品は入りきらない）" : "") : "冷凍庫に入りきりません"); }
            }
            return hgt + 8;
        }
    }
}
