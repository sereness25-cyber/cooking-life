// カフェ・バーの画面（ブラウザ版 renderCafe・cafeControls・drawCafe・drinkResult）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        Rect cafeSceneR; bool cafeHold, cafePour, cafeBlend, holdPourBtn, holdBlendBtn; Vector2 cafeLast; float cafeLastT; float cafeLastAng = float.NaN; Vector2 cafeLastDir; float cafeAcc;
        Drink lastDrink; DishEval lastDrinkEv; bool drinkSaved;

        /// <summary>カフェの時間を進める（Update から）</summary>
        void CafeUpdate()
        {
            var S = State.S; if (S == null || screen != "cafe") return;
            float dtr = Mathf.Min(.1f, Time.deltaTime);
            var m = Cafe.Tick(S.cafe, dtr * cookSpeed, dtr, cafePour || holdPourBtn, cafeBlend || holdBlendBtn);
            if (m != null) Toast(m);
            cafeAcc += dtr; if (cafeAcc > 5) { cafeAcc = 0; State.Save(); }
        }

        void CafeGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var c = S.cafe;
            float y = TopBar("カフェ・バー"), x = 8, w = Ui.W - 16;
            string spec = string.Join("・", Cafe.Modes.Select(m => { var k = Cafe.SpecOf(m.id); return $"{State.SpecDisplay(k)} Lv{S.SpecLv(k)}"; }));
            Ui.Text(new Rect(x, y + 2, w, 20), "専門技術：" + spec, 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24;
            y += ContestBanner(x, y, w);
            if (S.rest.open) y += Tickets(x, y, w);
            float tw = (w - 12) / 4;
            for (int i = 0; i < 4; i++) { var md = Cafe.Modes[i]; if (Tab(new Rect(x + i * (tw + 4), y, tw, 38), md.name, c.mode == md.id, FitFont(md.name, tw - 6, 13))) { c.mode = md.id; State.Save(); } }
            y += 44;
            float sh = Mathf.Min(290, Ui.H * .3f);
            cafeSceneR = new Rect(0, y, Ui.W, sh);
            CafeDraw(c); CafeInput(c);
            y += sh + 4;
            Ui.Text(new Rect(x, y, w, 40), CafeHud(c), 12, Ui.Gold2, TextAnchor.MiddleCenter); y += 42;
            Scroll(new Rect(0, y, Ui.W, Ui.H - y), () => { float h = CafeControls(c); return h + CaseGUI(h); });
            if (Event.current.type == EventType.MouseUp) { holdPourBtn = false; holdBlendBtn = false; }
        }

        string CafeHud(CafeState c)
        {
            if (c.mode == "coffee")
            {
                var co = c.co;
                if (co.stage == "roast") return $"焙煎度 {Cafe.RoastName(co.roast)}（{Math.Round(co.roast * 100)}）・ムラ {Math.Round((1 - co.even) * 100)}%・なぞって豆を混ぜる";
                if (co.stage == "grind") return $"挽き {Math.Round(co.gprog * 100)}%・円を描いてミルを回す";
                return $"注湯 {Math.Round(co.poured)}ml・ドリッパー内 {Math.Round(co.bed)}ml・抽出時間 {Math.Round(co.t)}秒\n" + (co.poured > 0 ? "抽出率の目安：" + (co.ey < .17 ? "未抽出（酸っぱい）" : co.ey <= .23 ? "適正" : "過抽出（苦い）") : "絵を押している間お湯を注ぐ");
            }
            if (c.mode == "tea") { var te = c.te; return $"{Db.I(te.leaf)?.name} {te.g}g・湯 {te.water}ml・{te.temp}℃\n蒸らし {Math.Round(te.t)}秒・濃さ {Math.Round(te.ex * 100)}%"; }
            if (c.mode == "bar") { var b = c.bar; return $"合計 {Math.Round(b.comp.Values.Sum())}ml・氷 {b.ice}個・シェイク {b.shake}・ステア {Math.Round(b.stir, 1)}{(b.comp.ContainsKey("mint") ? $"・ミントを潰す {Math.Round(b.muddle * 100)}%" : "")}\n左右に激しく振る＝シェイク／ゆっくり円＝ステア"; }
            return $"ブレンド {Math.Round(Math.Min(1, c.bl.prog) * 100)}%\n円を描くかボタン長押しで撹拌";
        }

        static Color MixC(Color a, Color b, float t) => Color.Lerp(a, b, Mathf.Clamp01(t));
        static Color C255(float r, float g, float b, float a = 1) => new Color(r / 255f, g / 255f, b / 255f, a);
        static Color DrinkColor(Drink d)
        {
            if (d.kind == "coffee") return MixC(C255(60, 32, 18), C255(196, 150, 110), (float)Math.Min(.9, d.G("milk") / Math.Max(1, d.ml) * 2.2));
            if (d.kind == "tea") return d.leaf == "tea_green" ? C255(168, 178, 90) : MixC(C255(150, 60, 26), C255(205, 160, 120), (float)Math.Min(.9, d.G("milk") / Math.Max(1, d.ml) * 2.5));
            var cc = CompCol(d.comp); return d.kind == "cocktail" ? MixC(cc, C255(230, 238, 240), .35f) : cc;
        }
        static Color BeanCol(double r) => r < .3 ? MixC(C255(150, 168, 110), C255(200, 170, 90), (float)(r / .3)) : r < .6 ? MixC(C255(200, 170, 90), C255(140, 82, 40), (float)((r - .3) / .3)) : r < 1 ? MixC(C255(140, 82, 40), C255(50, 28, 18), (float)((r - .6) / .4)) : C255(25, 18, 15);

        /// <summary>カバー表示した絵の、絵の上の座標を画面の座標にする</summary>
        static Vector2 CoverP(Rect r, Texture2D t, float ix, float iy)
        {
            float sc = Mathf.Max(r.width / t.width, r.height / t.height);
            return new Vector2(r.x + (r.width - t.width * sc) / 2 + ix * sc, r.y + (r.height - t.height * sc) / 2 + iy * sc);
        }
        static float CoverS(Rect r, Texture2D t) => Mathf.Max(r.width / t.width, r.height / t.height);

        void CafeDraw(CafeState c)
        {
            var R = cafeSceneR; float W = R.width, H = R.height, t = Time.realtimeSinceStartup;
            Ui.Fill(R, Ui.Hex("#1a110a"));
            GUI.BeginGroup(R); var r0 = new Rect(0, 0, W, H);
            if (c.mode == "coffee" && c.co.stage == "roast")
            {
                var co = c.co; var im = Img.Get("cafe2", "roast");
                if (im != null)
                {
                    Ui.Cover(r0, im); float sc = CoverS(r0, im);
                    var f0 = CoverP(r0, im, 280, 470); var f1 = CoverP(r0, im, 690, 520);
                    if (!co.roasting) Ui.Fill(new Rect(f0.x, f0.y, f1.x - f0.x, f1.y - f0.y), new Color(.05f, .02f, 0, .78f));
                    else Ellipse(new Vector2((f0.x + f1.x) / 2, f1.y), (f1.x - f0.x) * .6f, 60 * sc + 30, new Color(1, .55f, .15f, .15f + co.heat / 10f * .35f + Mathf.Sin(t * 9) * .05f));
                    var cc = CoverP(r0, im, 473, 352);
                    Color dc = co.roastG <= 0 ? Ui.Hex("#3e3832") : BeanCol(co.roast);
                    dc.a = co.roastG <= 0 ? .85f : .55f + .4f * Mathf.Min(1, (float)co.roastG / 60);
                    Ellipse(cc, 228 * sc, 48 * sc, dc);
                    if (co.even < .5) for (int i = 0; i < 40; i++) { float a = i * 2.4f, rr = Mathf.Sqrt((i * 37 % 100) / 100f); Ellipse(cc + new Vector2(Mathf.Cos(a) * rr * 220 * sc, Mathf.Sin(a) * rr * 44 * sc), 5 * sc, 3.4f * sc, i % 2 == 0 ? new Color(.9f, .78f, .47f, (1 - (float)co.even) * .4f) : new Color(.12f, .06f, .03f, (1 - (float)co.even) * .4f)); }
                }
            }
            else if (c.mode == "coffee" && c.co.stage == "grind")
            {
                var co = c.co; var mill = Img.Spr("cafe_grind");
                if (mill != null)   // ユーザーの絵（cafe2.js と同じ）
                {
                    float ms = Mathf.Max(r0.width / mill.width, r0.height / mill.height), mw = mill.width * ms, mh = mill.height * ms, mx = r0.x + (r0.width - mw) / 2, my = r0.y + (r0.height - mh) / 2;
                    GUI.BeginGroup(r0); GUI.DrawTexture(new Rect(mx - r0.x, my - r0.y, mw, mh), mill); GUI.EndGroup();
                    float axX = mx + .5841f * mw, knX = mx + .8488f * mw, knY = my + .1613f * mh, rx = knX - axX;
                    float ang2 = (float)(co.gprog * Math.Max(2, (co.beans != null ? co.beans.g : 20) / 2.5)) * Mathf.PI * 2;
                    var gp = new Vector2(axX + Mathf.Cos(ang2) * rx, knY + Mathf.Sin(ang2) * rx * .3f);
                    Ellipse(gp, 20, 20, new Color(1, .82f, .43f, .25f)); Ellipse(gp, 10, 10, new Color(1, .86f, .5f, .45f));
                    if (co.beans != null || co.gprog > 0) { float bw = W * .5f, bx = r0.x + W / 2 - bw / 2, by = r0.yMax - 22; Ui.Fill(new Rect(bx - 6, by - 6, bw + 12, 18), new Color(0, 0, 0, .45f)); Ui.Fill(new Rect(bx, by, bw, 6), new Color(1, 1, 1, .15f)); Ui.Fill(new Rect(bx, by, Mathf.Max(6, bw * Mathf.Clamp01((float)co.gprog)), 6), Ui.Gold2); }
                    goto grindDone;
                }
                { var bg = Img.Get("cafe", "scene"); if (bg != null) GUI.DrawTexture(r0, bg); Ui.Fill(r0, new Color(.08f, .05f, .02f, .55f)); }
                var gr = Img.Get("cafe", "grinder"); float gh = H * .78f;
                if (gr != null) { float gw = gh * gr.width / gr.height; GUI.DrawTexture(new Rect(W / 2 - gw / 2, H * .1f, gw, gh), gr); }
                float ang = (float)(co.gprog * Math.Max(2, (co.beans != null ? co.beans.g : 20) / 2.5)) * Mathf.PI * 2;
                var hc = new Vector2(W / 2, H * .16f); var hp = hc + new Vector2(Mathf.Cos(ang) * 60, Mathf.Sin(ang) * 18);
                for (int i = 0; i <= 10; i++) Ellipse(Vector2.Lerp(hc, hp, i / 10f), 3, 3, Ui.Hex("#c9ced1"));
                Ellipse(hp, 9, 9, Ui.Hex("#2a1a12"));
                if (co.gprog > 0) Ellipse(new Vector2(W / 2, H * .9f), 34 * (float)co.gprog + 4, 9, Ui.Hex("#4a2c1a"));
                grindDone:;
            }
            else if (c.mode == "coffee")
            {
                var co = c.co; var bg = Img.Get("cafe", "scene"); if (bg != null) GUI.DrawTexture(r0, bg);
                float dx = W * .52f, dy = H * .44f;
                if (cafePour || holdPourBtn) { for (int i = 0; i <= 12; i++) { float u = i / 12f; var p = new Vector2(Mathf.Lerp(W * .64f, dx, u), Mathf.Lerp(H * .2f, dy - H * .1f, u) - Mathf.Sin(u * Mathf.PI) * H * .02f); Ellipse(p, 2, 2, new Color(.88f, .93f, .96f, .85f)); } }
                if (co.ground != null) { float lv = Mathf.Clamp01((float)co.bed / 300); Ellipse(new Vector2(dx, dy - H * .085f), W * (.1f + lv * .04f), H * .022f, new Color(.27f, .14f, .06f, .55f + lv * .35f)); }
                if (co.bed > 1) Ui.Fill(new Rect(dx - 1.5f, H * .63f, 3, H * .05f + Mathf.Sin(t * 20) * 3), new Color(.27f, .14f, .06f, .9f));
                if (co.poured > 0) { float f = Mathf.Clamp01((float)co.poured / 350); var col = MixC(C255(120, 70, 30), C255(40, 20, 10), f); col.a = .5f + f * .4f; Ellipse(new Vector2(W * .52f, H * .675f), W * .085f, H * .016f, col); }
            }
            else if (c.mode == "tea")
            {
                var te = c.te; var im = Img.Get("cafe2", "tea"); if (im != null) Ui.Cover(r0, im);
                var col = te.leaf == "tea_green" ? MixC(C255(220, 230, 200), C255(150, 168, 70), (float)te.ex) : MixC(C255(235, 225, 210), C255(150, 60, 26), (float)te.ex);
                if (te.water > 0)
                {
                    col.a = .8f; Ellipse(new Vector2(W / 2, H * .6f), 70, 34, col);
                    for (int i = 0; i < te.g * 6; i++) { float a = i * 2.3f + t * (te.steeping ? .6f : 0), rr = (i * 53 % 100) / 100f * 56; Ellipse(new Vector2(W / 2 + Mathf.Cos(a) * rr, H * .6f + Mathf.Sin(a) * rr * .45f), 4, 2, te.leaf == "tea_green" ? Ui.Hex("#4a6a22") : Ui.Hex("#3a1a0a")); }
                }
            }
            else if (c.mode == "bar")
            {
                var b = c.bar; var im = Img.Get("cafe2", "bar"); if (im != null) Ui.Cover(r0, im);
                double ml = b.comp.Values.Sum(); float jit = barJit > 0 ? Mathf.Sin(t * 60) * 6 * barJit : 0; barJit = Mathf.Max(0, barJit - Time.deltaTime * 3);
                // 絵の上に影や箱を重ねない：入れた飲み物の色だけをグラスの中に（cafe2.js）
                if (im != null && ml > 0)
                {
                    float cs = Mathf.Max(W / im.width, H / im.height) * im.width / 784f, ox = (W - im.width * Mathf.Max(W / im.width, H / im.height)) / 2, oy = (H - im.height * Mathf.Max(W / im.width, H / im.height)) / 2;
                    float lv = Mathf.Clamp((float)ml / 200, .2f, 1); var col = CompCol(b.comp); col.a = .45f;
                    for (int k = 0; k < 14; k++) { float u = k / 13f; float yy = 262 - 95 * lv * (1 - u); if (yy < 170) continue; float half = (yy - 278) / (156 - 278) * 117; Ui.Fill(new Rect(ox + (565 - half * .85f) * cs + jit, oy + yy * cs, half * 1.7f * cs, 95 * lv / 13 * cs + 1), col); }
                }
            }
            else
            {
                var bl = c.bl; var im = Img.Get("cafe2", "juice"); if (im != null) Ui.Cover(r0, im);
                double bs = bl.comp.Values.Sum(); var jar = new Rect(W / 2 - 50, H * .12f, 100, H * .66f);
                Ui.Fill(jar, new Color(.86f, .92f, .94f, .14f));
                if (bs > 0)
                {
                    float lv = Mathf.Clamp((float)bs / 450, .08f, .95f); var col = CompCol(bl.comp); col.a = .25f + Mathf.Min(1, (float)bl.prog) * .7f;
                    Ui.Fill(new Rect(jar.x + 2, jar.yMax - jar.height * lv, jar.width - 4, jar.height * lv - 2), col);
                    if (bl.prog < .9) foreach (var kv in bl.comp) { var I = Db.I(kv.Key); if (I == null || I.cat != "果物") continue; for (int i = 0; i < 6 * (1 - bl.prog); i++) { float sp = (cafeBlend || holdBlendBtn) ? t * 8 : 0; float u = Mathf.Repeat(i * .37f + kv.Key.Length * .11f + sp * .1f, 1), v = Mathf.Repeat(i * .61f + sp * .07f, 1); Ellipse(new Vector2(jar.x + 10 + u * (jar.width - 20), jar.yMax - v * jar.height * lv), 6 - (float)bl.prog * 4, 6 - (float)bl.prog * 4, Ui.Hex(I.col ?? "#cc6666")); } }
                }
                Ui.Box(jar, new Color(0, 0, 0, 0), new Color(1, 1, 1, .35f), 1.5f);
            }
            GUI.EndGroup();
        }
        float barJit;

        void CafeInput(CafeState c)
        {
            var e = Event.current; var R = cafeSceneR; float now = Time.realtimeSinceStartup * 1000;
            if (e.type == EventType.MouseDown && R.Contains(e.mousePosition))
            {
                cafeHold = true; cafeLast = e.mousePosition; cafeLastT = now; cafeLastAng = float.NaN; cafeLastDir = Vector2.zero;
                if (c.mode == "coffee" && c.co.stage == "brew" && c.co.ground != null) cafePour = true;
                if (c.mode == "juice") cafeBlend = false;
                e.Use(); return;
            }
            if (!cafeHold) return;
            if (e.type == EventType.MouseDrag)
            {
                var p = e.mousePosition; var d = p - cafeLast; float sp = d.magnitude / Mathf.Max(1, now - cafeLastT);
                float ang = Mathf.Atan2(p.y - R.center.y, p.x - R.center.x); double drev = 0;
                if (!float.IsNaN(cafeLastAng)) { float da = ang - cafeLastAng; if (da > Mathf.PI) da -= 2 * Mathf.PI; if (da < -Mathf.PI) da += 2 * Mathf.PI; drev = Mathf.Abs(da) / (2 * Mathf.PI); }
                cafeLastAng = ang; bool rev = false;
                if (cafeLastDir != Vector2.zero && d.magnitude > 3 && Vector2.Dot(d, cafeLastDir) < -4) rev = true;
                if (d.magnitude > 3) cafeLastDir = d;
                int sh0 = c.bar.shake;
                var m = Cafe.Gesture(c, drev, rev, sp); if (m != null) Toast(m);
                if (c.bar.shake != sh0) barJit = 1;
                cafeLast = p; cafeLastT = now; e.Use(); return;
            }
            if (e.type == EventType.MouseUp) { cafeHold = false; cafePour = false; e.Use(); State.Save(); }
        }

        /// <summary>押している間 true になるボタン</summary>
        bool HoldButton(Rect r, string label, bool on)
        {
            var e = Event.current; bool down = on;
            if (e.type == EventType.MouseDown && r.Contains(e.mousePosition) && !Ui.Block) { down = true; e.Use(); }
            Ui.Box(r, down ? Ui.Accent : Ui.Btn, Ui.Gold, 1.5f);
            Ui.Text(r, label, 15, down ? Ui.Bg : Ui.Ink, TextAnchor.MiddleCenter, false);
            return down;
        }

        // カフェをわかりやすく（cafe3.js）
        float Cf3Next(State S, CafeState c, float x, float y, float w, Action<string> act)
        {
            double Inv(string id) => S.InvAmt(id);
            string t, d, b = null, a = null;
            void Shop(string id, string nm) { var I = Db.I(id); string sp = I != null && I.shops.Count > 0 ? I.shops[0] : "super"; t = $"{nm}を買おう"; d = $"{nm}がありません。{(sp == "cafe" ? "カフェ用品店" : sp == "liquor" ? "酒屋" : "スーパー")}で買えます。"; b = "お店へ"; a = "shop:" + sp; }
            if (c.mode == "coffee")
            {
                var co = c.co;
                if (co.stage == "roast")
                {
                    if (co.roasting) { t = "豆を焙煎中"; d = $"今は「{Cafe.RoastName(co.roast)}」。絵をドラッグして豆を混ぜるとムラが減ります。好きな焙煎度（中煎りがおすすめ）になったら止めます。"; b = "焙煎を止めて冷ます"; a = "c:roast"; }
                    else if (co.roastG > 0) { t = "焙煎を始めよう"; d = $"生豆 {Math.Round(co.roastG)}g が入っています。火力を決めて焙煎を始めます。"; b = "焙煎スタート"; a = "c:roast"; }
                    else if (co.beans != null) { t = "豆を挽こう"; d = $"焙煎した豆が {Math.Round(co.beans.g)}g あります。次は粉砕です。"; b = "2. 粉砕へ"; a = "cs:grind"; }
                    else if (co.ground != null) { t = "コーヒーを淹れよう"; d = "挽いた粉があります。次は抽出です。"; b = "3. 抽出へ"; a = "cs:brew"; }
                    else if (Inv("coffee_green") < 20) Shop("coffee_green", "コーヒー生豆");
                    else { t = "生豆を入れよう"; d = "まず生豆を焙煎機に入れます（20gずつ）。1杯なら20gでOK。"; b = "20g入れる"; a = "c:addbean"; }
                }
                else if (co.stage == "grind")
                {
                    if (co.ground != null) { t = "コーヒーを淹れよう"; d = $"粉 {Math.Round(co.ground.g)}g ができました。次は抽出です。"; b = "3. 抽出へ"; a = "cs:brew"; }
                    else if (co.beans != null) { t = "豆を挽こう"; d = $"挽き目を選んでから、絵の上を指でぐるぐる回してミルを回します（{Math.Round(co.gprog * 100)}%）。速く回しすぎると微粉が増えます。"; }
                    else { t = "先に焙煎しよう"; d = "挽く豆がありません。焙煎から始めます。"; b = "1. 焙煎へ"; a = "cs:roast"; }
                }
                else if (co.ground == null) { t = "先に豆を挽こう"; d = "淹れる粉がありません。"; b = co.beans != null ? "2. 粉砕へ" : "1. 焙煎へ"; a = co.beans != null ? "cs:grind" : "cs:roast"; }
                else { int target = (int)Math.Round(co.ground.g * 15.5), poured = (int)Math.Round(co.poured);
                    if (poured < target * .9) { t = "お湯を注ごう"; d = $"「長押しで注ぐ」を押している間、お湯が出ます。目安 {target}ml（今 {poured}ml）。何回かに分けて注ぐのがコツ。"; }
                    else { t = "完成させよう"; d = $"{poured}ml 注ぎました。お好みで牛乳・砂糖を入れて、完成ボタンを押します。"; b = "完成"; a = "c:brewdone"; } }
            }
            else if (c.mode == "tea")
            {
                var te = c.te; string nm = Db.I(te.leaf)?.name ?? te.leaf;
                if (te.steeping) { int sec = (int)Math.Round(te.t); t = "蒸らし中"; d = $"{sec / 60}分{sec % 60}秒。{nm}は{(te.leaf == "tea_green" ? "1〜2分" : "3〜4分")}が目安。ちょうどよくなったら茶葉を引き上げて完成です。"; b = "茶葉を引き上げる"; a = "c:lift"; }
                else if (Inv(te.leaf) < te.g) Shop(te.leaf, nm);
                else { t = "お茶を淹れよう"; d = $"{nm}を選んで、茶葉の量と湯温を決めます（紅茶95〜100℃・緑茶70〜80℃）。決まったらお湯を注ぎます。"; b = "お湯を注いで蒸らす"; a = "c:steep"; }
            }
            else if (c.mode == "bar")
            {
                var br = c.bar; bool any = new[] { "gin", "rum", "vodka", "whisky" }.Any(id => Inv(id) > 0);
                if (br.comp.Count == 0 && !any) Shop("gin", "お酒（ジン・ラム・ウォッカなど）");
                else if (br.comp.Count == 0) { t = "お酒を入れよう"; d = "ベースのお酒を15〜45ml、割り材（トニック・ソーダなど）を入れます。例：ジン45ml＋トニック90ml＋ライム。"; }
                else if (br.ice == 0) { t = "氷を入れよう"; d = "冷たいカクテルには氷を入れます。シェイクやステアも絵の上でできます。"; b = "氷を入れる"; a = "c:ice"; }
                else { t = "グラスに注ごう"; d = "味が決まったら、グラスに注いで完成です。"; b = "グラスに注いで完成"; a = "c:pour"; }
            }
            else
            {
                var bl = c.bl; bool fruit = Db.IngList.Any(I => I.cat == "果物" && Inv(I.id) > 0);
                if (bl.comp.Count == 0 && !fruit) Shop("strawberry", "果物");
                else if (bl.comp.Count == 0) { t = "果物を入れよう"; d = "果物を選んでジャーに入れます。牛乳・ヨーグルト・はちみつを足すとスムージーになります。"; }
                else if (bl.prog < 1) { t = "ブレンドしよう"; d = $"「長押しでブレンド」を押している間、ミキサーが回ります（{Math.Round(bl.prog * 100)}%）。"; }
                else { t = "グラスに注ごう"; d = "なめらかになりました。グラスに注いで完成です。"; b = "グラスに注いで完成"; a = "c:pourJ"; }
            }
            float bw = b != null ? w * .38f : 0, dw = w - bw - (b != null ? 34 : 24); float dh = Ui.TextH(d, dw, 12) + 4; float hgt = Mathf.Max(18 + 24 + dh + 12, b != null ? 70 : 0);
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            Ui.Text(new Rect(x + 12, y + 6, dw, 18), "次にやること", 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 24, dw, 24), t, FitFont(t, dw, 16), Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 48, dw, dh), d, 12, Ui.Muted);
            if (b != null && Ui.Button(new Rect(x + w - bw - 10, y + (hgt - 52) / 2, bw, 52), b, FitFont(b, bw, 14), true))
            {
                var k = a.Split(':');
                if (k[0] == "shop") { shopId = k[1]; Go("shop"); }
                else if (k[0] == "cs") c.co.stage = k[1];
                else act(k[1]);
            }
            return y + hgt + 8;
        }
        float CafeControls(CafeState c)
        {
            var S = State.S; float x = 10, w = Ui.W - 20, y = 4;
            int Inv(string id) => (int)Math.Round(S.InvAmt(id));
            void Act(string a) { var (d, m) = Cafe.Act(S, c, a); if (m != null) Toast(m); State.Save(); if (d != null) DrinkResult(d); }
            void Row(string label, ref int v, int min, int max, int step, string unit, bool enabled = true)
            {
                Ui.Text(new Rect(x, y, 120, 40), label, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                if (Ui.Button(new Rect(x + 124, y, 56, 40), "－", 16, false, enabled && v > min)) v = Math.Max(min, v - step);
                Ui.Text(new Rect(x + 184, y, w - 184 - 62, 40), v + unit, 16, Ui.Gold2, TextAnchor.MiddleCenter, false);
                if (Ui.Button(new Rect(x + w - 56, y, 56, 40), "＋", 16, false, enabled && v < max)) v = Math.Min(max, v + step);
                y += 46;
            }
            y = Cf3Next(S, c, x, y, w, Act);
            if (c.mode == "coffee")
            {
                var co = c.co; float b3 = (w - 12) / 3; var stages = new[] { ("roast", "1. 焙煎"), ("grind", "2. 粉砕"), ("brew", "3. 抽出") };
                for (int i = 0; i < 3; i++) if (Tab(new Rect(x + i * (b3 + 6), y, b3, 40), stages[i].Item2, co.stage == stages[i].Item1, 14)) co.stage = stages[i].Item1;
                y += 48;
                if (co.stage == "roast")
                {
                    y += ItemRow(x, y, w, "コーヒー生豆", $"在庫 {Inv("coffee_green")}g（専門店で購入）・焙煎中 {Math.Round(co.roastG)}g", br => Ui.Button(br, "20g入れる", 14, false, Inv("coffee_green") >= 20 && !co.roasting) && Do(() => Act("addbean")));
                    Row("火力", ref co.heat, 1, 10, 1, "");
                    if (Ui.Button(new Rect(x, y, w, 46), co.roasting ? "焙煎を止めて冷ます" : "焙煎スタート", 15, !co.roasting, co.roastG > 0)) Act("roast");
                    y += 52;
                    if (co.beans != null) { Ui.Text(new Rect(x, y, w, 22), $"焙煎済み：{Math.Round(co.beans.g)}g・{Cafe.RoastName(co.beans.roast)}・ムラ{Math.Round((1 - co.beans.even) * 100)}%", 13, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26; }
                }
                else if (co.stage == "grind")
                {
                    Row("挽き目", ref co.grind, 1, 10, 1, co.grind <= 3 ? "（細挽き）" : co.grind <= 6 ? "（中挽き）" : "（粗挽き）", co.gprog <= 0);
                    string t = co.beans != null ? $"豆 {Math.Round(co.beans.g)}g。絵の上で円を描いてミルを回す。速く回しすぎると微粉が増える。" : "先に焙煎してください";
                    float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 6;
                }
                else
                {
                    Row("お湯の温度", ref co.kettle, 80, 98, 1, "℃");
                    string t = co.ground != null ? $"粉 {Math.Round(co.ground.g)}g。目安：粉の15〜16倍のお湯（約{Math.Round(co.ground.g * 15.5)}ml）を、何回かに分けて注ぐ。" : "先に豆を挽いてください";
                    float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 6;
                    holdPourBtn = HoldButton(new Rect(x, y, w, 46), "長押しで注ぐ", holdPourBtn) && co.ground != null; y += 52;
                    float b2 = (w - 6) / 2;
                    if (Ui.Button(new Rect(x, y, b2, 40), "牛乳 +60ml", 14, false, Inv("milk") > 0)) Act("milk");
                    if (Ui.Button(new Rect(x + b2 + 6, y, b2, 40), "砂糖 +5g", 14, false, Inv("sugar") > 0)) Act("sugarC");
                    y += 46;
                    if (Ui.Button(new Rect(x, y, w, 48), "抽出完了", 16, true, co.poured > 30)) Act("brewdone");
                    y += 54;
                }
            }
            else if (c.mode == "tea")
            {
                var te = c.te; float b2 = (w - 6) / 2; var leaves = new[] { "tea_black", "tea_green" };
                for (int i = 0; i < 2; i++) { var l = leaves[i]; if (Tab(new Rect(x + i * (b2 + 6), y, b2, 40), $"{Db.I(l)?.name}（{Inv(l)}g）", te.leaf == l, 13) && !te.steeping) te.leaf = l; }
                y += 48;
                Row("茶葉", ref te.g, 1, 8, 1, "g", !te.steeping);
                Row("湯温", ref te.temp, 60, 100, 1, "℃", !te.steeping);
                if (Ui.Button(new Rect(x, y, b2, 44), "お湯200mlを注いで蒸らす", FitFont("お湯200mlを注いで蒸らす", b2 - 8, 14), true, !te.steeping && Inv(te.leaf) >= te.g)) Act("steep");
                if (Ui.Button(new Rect(x + b2 + 6, y, b2, 44), "茶葉を引き上げる", 14, false, te.steeping)) Act("lift");
                y += 50;
                if (Ui.Button(new Rect(x, y, b2, 40), "牛乳 +40ml", 14, false, Inv("milk") > 0)) Act("milkT");
                if (Ui.Button(new Rect(x + b2 + 6, y, b2, 40), "砂糖 +5g", 14, false, Inv("sugar") > 0)) Act("sugarT");
                y += 46;
                string t = "目安：紅茶は95〜100℃で3〜4分、緑茶は70〜80℃で1〜2分（ゲーム内時間）。蒸らし中に絵の上をなぞると早く進む。";
                float th = Ui.TextH(t, w, 12) + 4; Ui.Text(new Rect(x, y, w, th), t, 12, Ui.Muted); y += th + 6;
            }
            else if (c.mode == "bar")
            {
                var b = c.bar;
                var always = new[] { "gin", "rum", "vodka", "tonic", "soda" };
                var liq = new[] { "gin", "rum", "vodka", "whisky", "cassis", "peachliq", "tonic", "soda", "gingerale", "cola" }
                    .Concat(Db.IngList.Where(I => I.kind == "drink" && (I.cat == "酒類" || I.cat == "飲料材料") && I.unit == "ml" && S.InvAmt(I.id) > 0).Select(I => I.id))
                    .Distinct().Where(id => Db.I(id) != null && (S.InvAmt(id) > 0 || always.Contains(id))).ToList();
                if (S.InvAmt("cream") > 0) liq.Add("cream");
                foreach (var id in liq)
                {
                    var I = Db.I(id); var r = new Rect(x, y, w, 48); Ui.Box(r, Ui.Hex("#2a1c12"), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .4f), 1f);
                    Ui.Fill(new Rect(r.x + 6, r.y + 8, 32, 32), Ui.Hex(I.col ?? "#dddddd"));
                    Ui.Text(new Rect(r.x + 46, r.y + 2, w - 200, 24), I.name, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 46, r.y + 24, w - 200, 20), $"在庫{Inv(id)}ml・投入{Math.Round(b.comp.TryGetValue(id, out var v) ? v : 0)}ml", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    if (Ui.Button(new Rect(r.xMax - 144, r.y + 6, 66, 36), "+15", 14, false, Inv(id) > 0)) { Cafe.AddBar(S, c, id, 15); State.Save(); }
                    if (Ui.Button(new Rect(r.xMax - 72, r.y + 6, 66, 36), "+45", 14, false, Inv(id) > 0)) { Cafe.AddBar(S, c, id, 45); State.Save(); }
                    y += 52;
                }
                var acts = new (string a, string label, bool ok)[] { ("lime", "ライムを搾る", Inv("lime") > 0), ("lemon", "レモンを搾る", Inv("lemon") > 0), ("orangeB", "オレンジを搾る", Inv("orange") > 0), ("sugarB", "砂糖 小さじ", Inv("sugar") > 0), ("mint", "ミント 3g", Inv("mint") >= 3), ("ice", "氷 +3", true) };
                float b3 = (w - 12) / 3;
                for (int i = 0; i < acts.Length; i++) if (Ui.Button(new Rect(x + (i % 3) * (b3 + 6), y + (i / 3) * 46, b3, 40), acts[i].label, FitFont(acts[i].label, b3 - 6, 13), false, acts[i].ok)) Act(acts[i].a);
                y += 92;
                float b2 = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, b2, 48), "捨てる", 14)) Act("reset");
                if (Ui.Button(new Rect(x + b2 + 6, y, b2, 48), "カクテルを作る", 16, true)) Act("pour");
                y += 54;
            }
            else
            {
                var bl = c.bl; float b3 = (w - 12) / 3;
                var fr = new[] { "strawberry", "banana", "orange", "lemon" }.Concat(Db.IngList.Where(I => I.cat == "果物" && S.InvAmt(I.id) > 0).Select(I => I.id)).Distinct().Where(id => Db.I(id) != null).ToList();
                for (int i = 0; i < fr.Count; i++) { var id = fr[i]; string lb = $"{Db.I(id).name}（{Inv(id)}）"; if (Ui.Button(new Rect(x + (i % 3) * (b3 + 6), y + (i / 3) * 46, b3, 40), lb, FitFont(lb, b3 - 6, 13), false, Inv(id) > 0)) { Cafe.AddFruit(S, c, id); State.Save(); } }
                y += (fr.Count + 2) / 3 * 46 + 4;
                var ad = new (string id, int ml)[] { ("milk", 100), ("yogurt", 80), ("honey", 7), ("sugar", 5), ("water", 50), ("soda", 100), ("matcha", 2), ("cocoa", 8) };
                for (int i = 0; i < ad.Length; i++) { var (id, ml) = ad[i]; string lb = $"{Db.I(id)?.name ?? id} +{ml}"; if (Ui.Button(new Rect(x + (i % 3) * (b3 + 6), y + (i / 3) * 46, b3, 40), lb, FitFont(lb, b3 - 6, 13), false, id == "water" || Inv(id) > 0)) { Cafe.AddLiquid(S, c, id, ml); State.Save(); } }
                if (Ui.Button(new Rect(x + (ad.Length % 3) * (b3 + 6), y + (ad.Length / 3) * 46, b3, 40), "氷 +3", 13)) Act("iceJ");
                y += (ad.Length + 3) / 3 * 46 + 4;
                string jt = "ジャー：" + (bl.comp.Count > 0 ? string.Join("・", bl.comp.Select(kv => $"{Db.I(kv.Key)?.name ?? kv.Key}{Math.Round(kv.Value)}g")) : "空") + (bl.ice > 0 ? $"・氷{bl.ice}個" : "");
                float jh = Ui.TextH(jt, w, 13) + 4; Ui.Text(new Rect(x, y, w, jh), jt, 13, Ui.Muted); y += jh + 6;
                holdBlendBtn = HoldButton(new Rect(x, y, w, 46), "長押しでブレンド", holdBlendBtn); y += 52;
                float b2 = (w - 6) / 2;
                if (Ui.Button(new Rect(x, y, b2, 48), "捨てる", 14)) Act("resetJ");
                if (Ui.Button(new Rect(x + b2 + 6, y, b2, 48), "ジュース・スムージーを作る", FitFont("ジュース・スムージーを作る", b2 - 8, 15), true, bl.comp.Count > 0)) Act("pourJ");
                y += 54;
            }
            return y + 20;
        }

        /// <summary>ドリンクの完成画面（ブラウザ版 drinkResult）</summary>
        void DrinkResult(Drink d)
        {
            var S = State.S; var ev = Cafe.Evaluate(S, d);
            var msgs = new List<string>(); var m = S.AddSpec(d.spec, Math.Round(ev.total / 6.0, MidpointRounding.AwayFromZero)); if (m != null) msgs.Add(m);
            S.drinks++;
            if (ev.match != null) { if (!S.discovered.ContainsKey(ev.match)) msgs.Add($"新しいドリンクを発見！「{ev.name}」"); S.discovered[ev.match] = Math.Max(S.discovered.TryGetValue(ev.match, out var o) ? o : 0, ev.total); }
            State.Save(); if (msgs.Count > 0) Toast(string.Join("\n", msgs));
            lastDrink = d; lastDrinkEv = ev; drinkSaved = false; dishName = ev.name;
            Sheet("ドリンク完成", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Color cc = ev.match != null ? Ui.Hex("#7cc483") : Ui.Gold;
                var pr = new Rect(x, y + 6, 150, 30); Ui.Box(pr, new Color(cc.r, cc.g, cc.b, .18f), cc, 1.2f); Ui.Text(pr, ev.cls, 15, cc, TextAnchor.MiddleCenter, false);
                Ui.Text(new Rect(x + w - 130, y - 6, 130, 54), $"<b>{ev.total}</b><size=18>/100</size>", 44, Ui.Gold2, TextAnchor.MiddleRight, false);
                y += 52;
                // グラスの絵
                var box = new Rect(x, y, w, 150); var wood = Img.Get("kitchen", "k_wood"); if (wood != null) Ui.Cover(box, wood); else Ui.Fill(box, Ui.Hex("#3a2416"));
                Ui.Fill(box, new Color(.08f, .05f, .02f, .35f)); DrawVessel(new Vector2(box.center.x, box.y + box.height * .55f), box.height * .36f, d);
                y += 158;
                Ui.Text(new Rect(x, y, w, 20), "名前", 12, Ui.Muted); y += 22;
                dishName = Field(new Rect(x, y, w, 42), dishName, ev.name); y += 50;
                var sub = new (string n, double v, double mx)[] { ("味", ev.taste, 30), ("温度・口当たり", ev.texture, 20), ("香り", ev.aroma, 15), ("見た目", ev.look, 15), ("技術", ev.tech, 15), ("独創性", ev.creat, 5) };
                foreach (var (n, v, mx) in sub)
                {
                    Ui.Text(new Rect(x, y, 120, 24), n, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    var bar = new Rect(x + 124, y + 8, w - 124 - 70, 10); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)Math.Max(0, Math.Min(1, v / mx)), bar.height), Ui.Gold);
                    Ui.Text(new Rect(x + w - 66, y, 66, 24), $"{Math.Round(v, 1)}/{mx}", 13, Ui.Gold2, TextAnchor.MiddleRight, false); y += 28;
                }
                string info = $"{d.info}・{Math.Round(d.ml)}ml・{Math.Round(d.T)}℃・原価 {State.Yen(ev.cost)}";
                float ih = Ui.TextH(info, w, 13) + 4; Ui.Text(new Rect(x, y, w, ih), info, 13, Ui.Muted); y += ih + 8;
                string nm = string.IsNullOrWhiteSpace(dishName) ? ev.name : dishName.Trim();
                if (Ui.Button(new Rect(x, y, w, 46), drinkSaved ? "レシピを保存しました" : "レシピとして保存", 15, false, !drinkSaved)) { SaveDrinkRecipe(d, ev, nm); drinkSaved = true; }
                y += 52;
                if (S.rest.open)
                    foreach (var cu in S.rest.cust.ToList())
                    {
                        if (Ui.Button(new Rect(x, y, w, 46), $"{cu.name}に提供（{cu.order.text}）", 14, true)) { ev.name = nm; CloseSheet(); var res = Rest.Serve(S, cu, ev, RestNow); State.Save(); ShowServe(res); return y; }
                        y += 52;
                    }
                if (S.contest == "drink" && Ui.Button(new Rect(x, y, w, 46), "出品する", 15, true)) { ev.name = nm; CloseSheet(); SubmitContest(ev); return y; }
                if (S.contest == "drink") y += 52;
                if (Ui.Button(new Rect(x, y, w, 48), "飲んで片付ける", 15)) CloseSheet();
                return y + 56;
            });
        }
        void DrawVessel(Vector2 c, float sz, Drink d)
        {
            var col = DrinkColor(d); bool hot = d.kind == "coffee" || d.kind == "tea";
            Ellipse(c + new Vector2(6, sz * 1.02f), sz * .9f, sz * .16f, new Color(0, 0, 0, .3f));
            if (hot)
            {
                Ellipse(c + new Vector2(0, sz * .98f), sz * .95f, sz * .2f, Ui.Hex("#f2f0ec"));
                Ui.Fill(new Rect(c.x - sz * .55f, c.y - sz * .2f, sz * 1.1f, sz * 1.05f), Ui.Hex("#fbfaf7"));
                Ellipse(c + new Vector2(sz * .66f, sz * .3f), sz * .2f, sz * .26f, Ui.Hex("#fbfaf7")); Ellipse(c + new Vector2(sz * .66f, sz * .3f), sz * .1f, sz * .15f, Ui.Hex("#5a4636"));
                Ellipse(c + new Vector2(0, -sz * .2f), sz * .55f, sz * .14f, Ui.Hex("#fbfaf7"));
                Ellipse(c + new Vector2(0, -sz * .18f), sz * .5f, sz * .12f, col);
            }
            else
            {
                float gw = d.kind == "cocktail" && d.method == "shake" && !d.Has("soda") ? sz * .9f : sz * .6f, top = c.y - sz * .7f, bot = c.y + sz * .9f, lvl = top + sz * .25f;
                Ui.Fill(new Rect(c.x - gw / 2, top, gw, bot - top), new Color(.86f, .92f, .94f, .12f));
                var lc = col; lc.a = d.kind == "cocktail" ? .6f : .92f; Ui.Fill(new Rect(c.x - gw * .45f, lvl, gw * .9f, bot - 4 - lvl), lc);
                int ice = (int)Math.Round(d.G("ice") / 25); for (int i = 0; i < Math.Min(ice, 6); i++) Ui.Fill(new Rect(c.x - gw * .35f + (i % 3) * gw * .24f, lvl + 6 + (i / 3) * sz * .3f, sz * .22f, sz * .22f), new Color(.94f, .98f, 1, .45f));
                if (d.Has("mint")) for (int i = 0; i < 4; i++) Ellipse(new Vector2(c.x - gw * .2f + i * gw * .13f, lvl - 4), 7, 3.5f, Ui.Hex("#3faa52"));
                if (d.Has("lime") || d.Has("lemon")) { Ellipse(new Vector2(c.x + gw * .48f, top + 4), sz * .16f, sz * .16f, d.Has("lime") ? Ui.Hex("#8cc04a") : Ui.Hex("#f2dc4a")); Ellipse(new Vector2(c.x + gw * .48f, top + 4), sz * .12f, sz * .12f, new Color(1, 1, .9f, .7f)); }
                Ui.Box(new Rect(c.x - gw / 2, top, gw, bot - top), new Color(0, 0, 0, 0), new Color(1, 1, 1, .35f), 1.5f);
            }
        }
        void SaveDrinkRecipe(Drink d, DishEval ev, string name)
        {
            var S = State.S;
            var r = new MyRecipe { uid = Kitchen.NewId(), name = name, cls = ev.cls, match = ev.match, score = ev.total, day = S.day, plateType = "glass",
                taste = ev.taste, texture = ev.texture, aroma = ev.aroma, look = ev.look, tech = ev.tech, creat = ev.creat,
                cost = Math.Round(ev.cost, MidpointRounding.AwayFromZero), W = Math.Round(d.ml, MidpointRounding.AwayFromZero), drink = d.kind, c = ev.c.ToArray(), temp = d.T };
            foreach (var kv in d.comp) r.ings.Add((kv.Key, kv.Value));
            r.steps.Add(d.info);
            S.recipes.Insert(0, r); if (S.recipes.Count > 60) S.recipes.RemoveAt(S.recipes.Count - 1);
            State.Save(); Toast($"レシピ「{name}」を保存した");
        }
    }
}
