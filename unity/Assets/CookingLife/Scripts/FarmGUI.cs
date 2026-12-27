// 農場と食材採集の画面（ブラウザ版 renderFarm・plotCard・drawFarm と、mockui.js の renderForage・drawForage）
using System;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        void FarmDo(string a, int i, string crop = null) { var m = Farm.Act(State.S, a, i, crop); State.Save(); if (m != null) Toast(m); }

        void FarmGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var F = S.farm;
            float top = TopBar("農場");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 6;
                Ui.Text(new Rect(x, y, w, 22), $"{S.Season}・{S.Weather}・農業 Lv{S.SpecLv("farm")}", 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                float bw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, bw, 44), "全部に水やり", 15, true)) FarmDo("waterall", -1);
                if (Ui.Button(new Rect(x + bw + 8, y, bw, 44), $"畑を広げる {State.Yen(F.plots.Count * 2000)}", 13, false, F.plots.Count < 12)) FarmDo("expand", -1);
                y += 50;
                y = Fm3Next(S, x, y, w);
                string intro = "毎日水をやって1日を終えると育ちます。旬の作物はよく育ち、水・肥料で手入れするほど品質（★）が上がります。" + (S.Weather == "雨" ? "今日は雨なので水やり不要。" : "") + "\n畑の絵をタップすると、その区画を操作できます。";
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                // 畑の絵
                int cols = Math.Min(4, F.plots.Count), rows = (F.plots.Count + 3) / 4;
                float sw = w, shh = sw * (rows * 1.15f) / (cols * 1.2f);
                var sc = new Rect(x, y, sw, shh);
                var grass = Img.Get("kitchen", "f_grass"); if (grass != null) Ui.Cover(sc, grass); else Ui.Grad(sc, Ui.Hex("#7fae3e"), Ui.Hex("#5b8a2c"));
                Ui.Box(sc, new Color(0, 0, 0, 0), Ui.Hex("#6f9a34"), 3);
                float cw = sw / cols, ch = shh / rows; var plotTex = Img.Get("kitchen", "f_plot"); var emptyTex = Img.Spr("fv_empty"); float t = Time.realtimeSinceStartup;
                for (int i = 0; i < F.plots.Count; i++)
                {
                    var p = F.plots[i]; float px0 = sc.x + (i % 4) * cw, py0 = sc.y + (i / 4) * ch, pad = 6;
                    var pr = new Rect(px0 + pad, py0 + pad, cw - pad * 2, ch - pad * 2);
                    if (Ui.Hit(pr)) { if (p.crop == null) { if (!fmSeeds.Add(i)) fmSeeds.Remove(i); } else if (p.grow >= Farm.CropOf(p.crop).days) FarmDo("harvest", i); }
                    // 育った区画はユーザーの絵、育つまでは芽（farm2.js）
                    var tile = p.crop != null ? Img.Spr("fv_" + p.crop) : null;
                    if (tile != null)
                    {
                        var C2 = Farm.CropOf(p.crop); float g2 = Mathf.Clamp01((float)(p.grow / C2.days));
                        if (g2 >= .5f)
                        {
                            float sc2 = Mathf.Min(pr.width / tile.width, pr.height / tile.height) * 1.08f; float tw2 = tile.width * sc2, th2 = tile.height * sc2;
                            var tr = new Rect(px0 + cw / 2 - tw2 / 2, py0 + ch / 2 - th2 / 2, tw2, th2);
                            if (g2 >= 1) Ui.Fill(new Rect(tr.x + 3, tr.y + 3, tr.width - 6, tr.height - 6), new Color(1, .86f, .47f, .35f + .15f * Mathf.Sin(t * 3)));
                            GUI.DrawTexture(tr, tile, ScaleMode.ScaleToFit);
                            if (g2 >= 1) { var lr = new Rect(px0 + cw / 2 - 34, pr.y + 2, 68, 20); Ui.Fill(lr, Ui.Gold2); Ui.Text(lr, "収穫OK", 12, new Color(.16f, .1f, .05f), TextAnchor.MiddleCenter, false); }
                        }
                        else
                        {
                            if (emptyTex != null) { float se = Mathf.Min(pr.width / emptyTex.width, pr.height / emptyTex.height) * 1.08f; GUI.DrawTexture(new Rect(px0 + cw / 2 - emptyTex.width * se / 2, py0 + ch / 2 - emptyTex.height * se / 2, emptyTex.width * se, emptyTex.height * se), emptyTex, ScaleMode.ScaleToFit); } else if (plotTex != null) GUI.DrawTexture(pr, plotTex, ScaleMode.StretchToFill); else Ui.Fill(pr, Ui.Hex("#6e4c30"));
                            if (Farm.Wet(S, p)) Ui.Fill(pr, new Color(.12f, .06f, .02f, .28f));
                            float ss = Mathf.Min(pr.width, pr.height) * (.45f + g2 * .7f); float cx2 = px0 + cw / 2, cy2 = py0 + ch * .62f;
                            Ui.Fill(new Rect(cx2 - Mathf.Max(1, ss * .045f), cy2 - ss * .55f, Mathf.Max(2, ss * .09f), ss * .55f), Ui.Hex("#4e8f2c"));
                            Ellipse(new Vector2(cx2 - ss * .26f, cy2 - ss * .62f), ss * .26f, ss * .12f, Ui.Hex("#7cc050"));
                            Ellipse(new Vector2(cx2 + ss * .26f, cy2 - ss * .62f), ss * .26f, ss * .12f, Ui.Hex("#8fd25a"));
                        }
                        if (p.pest != 0) for (int k = 0; k < 5; k++) Ellipse(new Vector2(pr.x + Mathf.Repeat(k * .37f + i * .13f, 1) * pr.width, pr.y + Mathf.Repeat(k * .61f + i * .29f, 1) * pr.height), 1.8f, 1.8f, Ui.Hex("#222222"));
                        continue;
                    }
                    if (emptyTex != null) { float se = Mathf.Min(pr.width / emptyTex.width, pr.height / emptyTex.height) * 1.08f; GUI.DrawTexture(new Rect(px0 + cw / 2 - emptyTex.width * se / 2, py0 + ch / 2 - emptyTex.height * se / 2, emptyTex.width * se, emptyTex.height * se), emptyTex, ScaleMode.ScaleToFit); } else if (plotTex != null) GUI.DrawTexture(pr, plotTex, ScaleMode.StretchToFill); else Ui.Fill(pr, Ui.Hex("#6e4c30"));
                    if (Farm.Wet(S, p)) Ui.Fill(pr, new Color(.12f, .06f, .02f, .28f));
                    if (p.crop == null) continue;
                    var C = Farm.CropOf(p.crop); float gr = Mathf.Clamp01((float)(p.grow / C.days));
                    var I = Db.I(p.crop); var fc = Ui.Hex(I?.col ?? "#cc4444");
                    for (int k = 0; k < 6; k++)
                    {
                        float qx = pr.x + (k % 3 + .5f) * pr.width / 3, qy = pr.y + (k / 3 + .7f) * pr.height / 2;
                        float hgt = (6 + gr * 26) * Mathf.Min(1, cw / 120);
                        Ui.Fill(new Rect(qx - 1, qy - hgt, 2, hgt), Ui.Hex("#3f7a2a"));
                        for (int l = 0; l < 2 + gr * 3; l++) Ellipse(new Vector2(qx + (l % 2 == 1 ? 6 : -6) * (.5f + gr), qy - hgt * (l + 1) / (3 + gr * 3)), 5 + gr * 5, 2.5f + gr * 2, gr > .2f ? Ui.Hex("#5aa03a") : Ui.Hex("#7cc050"));
                        if (gr >= 1)
                        {
                            if (p.crop == "tomato" || p.crop == "strawberry") Ellipse(new Vector2(qx + 5, qy - hgt * .5f), 5, 5, fc);
                            else if (p.crop == "shiitake") Ellipse(new Vector2(qx, qy - 4), 7, 4, fc);
                            else Ellipse(new Vector2(qx, qy - 2), 5, 3, fc);
                        }
                    }
                    if (p.pest != 0) for (int k = 0; k < 5; k++) Ellipse(new Vector2(pr.x + Mathf.Repeat(k * .37f + i * .13f, 1) * pr.width, pr.y + Mathf.Repeat(k * .61f + i * .29f, 1) * pr.height), 1.8f, 1.8f, Ui.Hex("#222222"));
                    if (gr >= 1) Ui.Text(new Rect(pr.x, pr.y + 2, pr.width, 18), "収穫できる", 11, Ui.Gold2, TextAnchor.MiddleCenter, false);
                }
                y += shh + 10;
                // 区画のカード
                for (int i = 0; i < F.plots.Count; i++)
                {
                    var p = F.plots[i]; int ii = i;
                    if (p.crop == null)
                    {
                        bool all = fmSeeds.Contains(i);
                        var list = Farm.Crops.OrderBy(c0 => c0.seasons.Contains(S.Season) ? 0 : 1).ToList(); if (!all) list = list.Take(3).ToList();
                        int n = list.Count; float cbw = (w - 20 - 12) / 3; float h = 40 + 18 + (n + 2) / 3 * 48 + 46;
                        var r = new Rect(x, y, w, h); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                        Ui.Text(new Rect(r.x + 10, r.y + 6, w - 20, 26), $"区画{i + 1}：空き", 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(r.x + 10, r.y + 34, w - 20, 18), all ? "種をえらぶ（旬が先）" : "旬のおすすめ", 11, Ui.Ok, TextAnchor.MiddleLeft, false);
                        if (Ui.Button(new Rect(r.x + 10, r.yMax - 44, w - 20, 38), all ? "閉じる" : $"ほかの種も見る（{Farm.Crops.Count}種）", 14, !all)) { if (all) fmSeeds.Remove(ii); else fmSeeds.Add(ii); }
                        for (int k = 0; k < n; k++)
                        {
                            var c = list[k]; var br = new Rect(r.x + 10 + (k % 3) * (cbw + 6), r.y + 56 + (k / 3) * 48, cbw, 42);
                            string lb = $"{Db.I(c.id)?.name} {State.Yen(c.seed)}";
                            bool inSeason = c.seasons.Contains(S.Season);
                            if (Ui.Button(br, "", 12, false, S.money >= c.seed)) { FarmDo("plant", ii, c.id); fmSeeds.Remove(ii); }
                            var ct = Img.Spr("fv_" + c.id); if (ct != null) Ui.Fit(new Rect(br.x + 3, br.y + 3, 34, 36), ct); else IngIcon(new Rect(br.x + 4, br.y + 7, 28, 28), c.id);
                            Ui.Text(new Rect(br.x + 34, br.y + 2, br.width - 36, 22), lb, FitFont(lb, br.width - 36, 12), Ui.Ink, TextAnchor.MiddleLeft, false);
                            Ui.Text(new Rect(br.x + 34, br.y + 21, br.width - 36, 18), $"{c.days}日・{(inSeason ? "旬" : "季節外れ")}", 10, inSeason ? Ui.Ok : Ui.Muted, TextAnchor.MiddleLeft, false);
                        }
                        y += h + 8;
                    }
                    else
                    {
                        var c = Farm.CropOf(p.crop); bool ready = p.grow >= c.days;
                        string st = $"成長 {Math.Min(100, Math.Round(p.grow / c.days * 100))}%・手入れ {Math.Round(p.care)}・" + (Farm.Wet(S, p) ? "水やり済" : "<color=#f2b552>水やりが必要</color>") + (p.pest != 0 ? "・<color=#e45a3d>害虫</color>" : "") + (c.seasons.Contains(S.Season) ? "・<color=#7cc47c>旬：" + string.Join("・", c.seasons) + "</color>" : "・旬：" + string.Join("・", c.seasons) + "（季節外れ）");
                        float sh = Ui.TextH(st, w - 70, 12) + 4; float h = 40 + sh + 50;
                        var r = new Rect(x, y, w, h); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                        IngIcon(new Rect(r.x + 10, r.y + 8, 40, 40), p.crop);
                        Ui.Text(new Rect(r.x + 58, r.y + 6, w - 70, 26), $"区画{i + 1}：{Db.I(p.crop)?.name}  " + (ready ? "<size=12><color=#f2b552>収穫できます</color></size>" : $"<size=12><color=#e8cfa0>あと約{Fm3Left(S, p)}日</color></size>"), 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(r.x + 58, r.y + 34, w - 70, sh), st, 12, Ui.Muted);
                        float by = r.yMax - 46, b3 = (w - 20 - 12) / 3;
                        if (ready) { if (Ui.Button(new Rect(r.x + 10, by, b3 * 2 + 6, 40), "収穫", 15, true)) FarmDo("harvest", ii); }
                        else
                        {
                            if (Ui.Button(new Rect(r.x + 10, by, b3, 40), "水やり", 14, false, p.watered != S.day)) FarmDo("water", ii);
                            if (Ui.Button(new Rect(r.x + 16 + b3, by, b3, 40), $"肥料 {State.Yen(200)}", FitFont("肥料 200円", b3, 14), false, p.fert != S.day)) FarmDo("fert", ii);
                        }
                        if (p.pest != 0 && Ui.Button(new Rect(r.x + 22 + b3 * 2, by, b3, 40), "害虫駆除", 14)) FarmDo("pest", ii);
                        y += h + 8;
                    }
                }
                return y + 20;
            });
        }

        // 農場をわかりやすく（farm3.js）
        readonly System.Collections.Generic.HashSet<int> fmSeeds = new System.Collections.Generic.HashSet<int>();
        static int Fm3Left(State S, Plot p) { var c = Farm.CropOf(p.crop); double r = (c.seasons.Contains(S.Season) ? 1.15 : .6) * (p.pest != 0 ? .7 : 1); return Math.Max(0, (int)Math.Ceiling((c.days - p.grow) / r - 1e-9)); }
        float Fm3Next(State S, float x, float y, float w)
        {
            var F = S.farm; var P = Enumerable.Range(0, F.plots.Count).ToList();
            bool Grown(int i) => F.plots[i].crop != null && F.plots[i].grow >= Farm.CropOf(F.plots[i].crop).days;
            var ready = P.Where(Grown).ToList(); var pest = P.Where(i => F.plots[i].crop != null && F.plots[i].pest != 0 && !Grown(i)).ToList();
            var dry = P.Where(i => F.plots[i].crop != null && !Farm.Wet(S, F.plots[i]) && !Grown(i)).ToList(); var empty = P.Where(i => F.plots[i].crop == null).ToList();
            int n; string t, d, b; Action act;
            if (ready.Count > 0) { n = 4; t = "収穫しよう"; d = $"{string.Join("・", ready.Select(i => Db.I(F.plots[i].crop)?.name).Distinct().Take(3))} が育ちました（{ready.Count}区画）。"; b = ready.Count > 1 ? $"まとめて収穫（{ready.Count}）" : "収穫する"; act = () => { foreach (var i in ready) FarmDo("harvest", i); }; }
            else if (pest.Count > 0) { n = 3; t = "害虫をとろう"; d = $"{pest.Count}区画に害虫がいます。放っておくと育ちが遅くなり、品質も下がります。"; b = "害虫をとる"; act = () => { foreach (var i in pest) FarmDo("pest", i); }; }
            else if (dry.Count > 0) { n = 2; t = "水をやろう"; d = $"{dry.Count}区画が水をほしがっています。水をやらないと、ほとんど育ちません。"; b = "全部に水やり"; act = () => FarmDo("waterall", -1); }
            else if (empty.Count > 0) { n = 1; t = "種をまこう"; d = $"空いている区画が {empty.Count} あります。今が旬なのは {string.Join("・", Farm.Crops.Where(c => c.seasons.Contains(S.Season)).Take(3).Select(c => Db.I(c.id)?.name))} など。旬の作物はよく育ちます。"; b = "種をえらぶ"; int e0 = empty[0]; act = () => fmSeeds.Add(e0); }
            else { var g = P.Where(i => F.plots[i].crop != null).OrderBy(i => Fm3Left(S, F.plots[i])).Select(i => F.plots[i]).FirstOrDefault(); n = 3; t = "今日の作業は完了！"; d = g != null ? $"1日を終えると育ちます。いちばん早いのは{Db.I(g.crop)?.name}で、あと約{Fm3Left(S, g)}日。毎日水をやりましょう。" : "1日を終えると育ちます。"; b = "1日を終える"; act = () => Ask($"{S.day}日目を終えて翌日へ進みますか？", "翌日へ", () => EndDayNow()); }
            float bw = w * .4f, dw = w - bw - 30; float dh = Ui.TextH(d, dw, 12) + 4; float hgt = 50 + 46 + dh + 10;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            string[] names = { "種まき", "水やり", "育てる", "収穫" }; float sw = (w - 20) / 4;
            for (int i = 0; i < 4; i++)
            {
                float cx = x + 10 + sw * i + sw / 2; var cr = new Rect(cx - 14, y + 8, 28, 28); bool now = i + 1 == n;
                Ui.Box(cr, now ? Ui.Hex("#f2b552") : Ui.Hex("#3a2c1c"), now ? Ui.Hex("#ffe2a0") : Ui.Hex("#6a5232"), 1.5f);
                Ui.Text(cr, (i + 1).ToString(), 12, now ? Ui.Hex("#2a1a0c") : Ui.Muted, TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(cx - sw / 2, y + 36, sw, 14), names[i], 11, now ? Ui.Hex("#ffd88a") : Ui.Muted, TextAnchor.MiddleCenter, false);
            }
            float ty = y + 54;
            Ui.Text(new Rect(x + 12, ty, dw, 18), "次にやること", 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 18, dw, 24), t, 17, Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, ty + 44, dw, dh), d, 12, Ui.Muted);
            if (Ui.Button(new Rect(x + w - bw - 10, ty + 8, bw, 56), b, FitFont(b, bw, 14), true)) act();
            return y + hgt + 8;
        }

        string fgLoc = "mountain";
        void ForageGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var st = Farm.FState(S); var L = Farm.Locs.First(l => l.id == fgLoc); var spots = Farm.Spots(S, fgLoc);
            float top = TopBar("食材採集");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 6;
                Ui.Text(new Rect(x, y, w, 22), $"{S.Season}の採集・体力 {st.stamina}", 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 26;
                float tw = (w - 12) / 3;
                for (int i = 0; i < Farm.Locs.Count; i++) { var l = Farm.Locs[i]; if (Tab(new Rect(x + i * (tw + 6), y, tw, 40), l.name, fgLoc == l.id, 15)) fgLoc = l.id; }
                y += 48;
                var items = L.items.TryGetValue(S.Season, out var it) ? it.Distinct().Select(id => Db.I(id)?.name).ToList() : new System.Collections.Generic.List<string>();
                string intro = $"景色の中の光る印をタップして探します（1回で体力1）。季節によって見つかるものが変わり、毎日入れ替わります。\n今の季節の{L.name}：{(items.Count > 0 ? string.Join("・", items) : "なし")}";
                float ih = Ui.TextH(intro, w, 12) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 12, Ui.Muted); y += ih + 6;
                string sceneKey = fgLoc == "mountain" ? "s_sato" : fgLoc == "shore" ? "s_shore" : "s_forest";
                var tex = Img.Get("kitchen", sceneKey);
                float sh = tex != null ? w * tex.height / tex.width : w * .62f; var sc = new Rect(x, y, w, sh);
                if (tex != null) GUI.DrawTexture(sc, tex, ScaleMode.StretchToFill); else Ui.Fill(sc, Ui.Hex("#3e5a34"));
                float t = Time.realtimeSinceStartup, rr = Mathf.Min(w, sh) * .062f;
                foreach (var sp in spots)
                {
                    var c = new Vector2(sc.x + (float)sp.x * w, sc.y + (float)sp.y * sh);
                    if (sp.found)
                    {
                        Ellipse(c, rr * 1.2f, rr * 1.2f, Ui.Hex("#8a6a3a")); Ellipse(c, rr * 1.08f, rr * 1.08f, new Color(.1f, .06f, .04f, .9f));
                        if (sp.item != null) IngIcon(new Rect(c.x - rr * .75f, c.y - rr * .75f, rr * 1.5f, rr * 1.5f), sp.item);
                        else Ui.Text(new Rect(c.x - rr, c.y - rr, rr * 2, rr * 2), "×", (int)(rr * 1.2f), Ui.Hex("#a08060"), TextAnchor.MiddleCenter, false, false);
                    }
                    else
                    {
                        float pulse = .5f + .5f * Mathf.Sin(t * 3 + (float)sp.x * 9), ro = rr * (1.15f + pulse * .15f);
                        Ellipse(c, ro + 2, ro + 2, new Color(1, .84f, .47f, .25f + pulse * .45f)); Ellipse(c, ro - 1.5f, ro - 1.5f, new Color(1, .84f, .47f, .08f));
                    }
                }
                var e = Event.current;
                if (e.type == EventType.MouseUp && !dragging && sc.Contains(e.mousePosition) && !Ui.Block)
                {
                    var m = Farm.Tap(S, fgLoc, (e.mousePosition.x - sc.x) / w, (e.mousePosition.y - sc.y) / sh); State.Save(); Toast(m); e.Use();
                }
                y += sh + 8;
                var basket = Img.Get("kitchen", fgLoc == "mountain" ? "o_basket_sato" : fgLoc == "shore" ? "o_basket_shore" : "o_basket_forest");
                if (basket != null) { float bh = 120; var br = Ui.Fit(new Rect(x, y, w, bh), basket); y += bh + 6; }
                return y + 20;
            });
        }
    }
}
