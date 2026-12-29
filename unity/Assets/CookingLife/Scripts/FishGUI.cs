// 釣り場の画面（ブラウザ版 cafefish.js の renderFishing・drawFishing と outdoor.js の drawFishing）
using System;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        readonly FishState fishS = new FishState();

        void FishUpdate()
        {
            var S = State.S; if (S == null || screen != "fish") return;
            var m = Fish.Tick(S, fishS, Mathf.Min(.1f, Time.deltaTime)); if (m != null) { Toast(m); State.Save(); }
        }
        void FishPress(bool down) { var m = Fish.Press(State.S, fishS, down); if (m != null) Toast(m); if (down) State.Save(); }

        void FishGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var F = fishS; var e = Event.current;
            float y = TopBar("釣り場"), x = 10, w = Ui.W - 20;
            Ui.Text(new Rect(x, y + 2, w - 220, 30), $"釣り Lv{S.SpecLv("fishing")}・{S.Weather}・エサ {S.bait}回分", 13, Ui.Gold2, TextAnchor.MiddleLeft, false);
            if (Ui.Button(new Rect(x + w - 214, y, 214, 36), $"エサを買う（10回 {State.Yen(400)}）", 13))
            { if (S.money < 400) Toast("所持金が足りません"); else { S.money -= 400; S.bait += 10; State.Save(); } }
            y += 42;
            float tw = (w - 12) / 3;
            for (int i = 0; i < Fish.Spots.Count && i < 3; i++)
            {
                var sp = Fish.Spots[i]; bool ok = sp.need <= 0 || S.dishes >= sp.need;
                if (Tab(new Rect(x + i * (tw + 6), y, tw, 40), sp.name, F.spot == sp.id, 15, ok) && (F.state == "idle" || F.state == "done")) { F.spot = sp.id; F.state = "idle"; }
            }
            y += 48;
            string desc = Fish.SpotOf(F.spot).desc + "。仕掛けを投げて、ウキが沈んだらすぐタップ。押している間、リールを巻きます。糸を引っぱりすぎると切れるので気をつけましょう。";
            float dh = Ui.TextH(desc, w, 12) + 4; Ui.Text(new Rect(x, y, w, dh), desc, 12, Ui.Muted); y += dh + 6;
            float sh = Mathf.Min(w * .62f, Ui.H - y - 150); var sc = new Rect(x, y, w, sh);
            FishDraw(S, F, sc);
            y += sh + 8;
            string msg = F.state == "reel" ? $"巻き上げ {Math.Round(F.prog * 100)}%・糸の張り {Math.Round(F.tension * 100)}%" : F.state == "wait" ? "ウキを見て待つ…" : "";
            Ui.Text(new Rect(x, y, w, 24), msg, 14, Ui.Ink, TextAnchor.MiddleCenter, false); y += 30;
            string lbl = F.state == "idle" ? "仕掛けを投げる" : F.state == "wait" ? "待つ…（早すぎると逃げられます）" : F.state == "bite" ? "今だ！アワセる" : F.state == "reel" ? "押してリールを巻く" : "もう一度投げる";
            var br = new Rect(x, y, w, 70);
            bool hot = F.state == "bite", held = F.reel;
            Ui.Box(br, hot ? Ui.Hot : held ? Ui.Accent : Ui.Btn, Ui.Gold, 2);
            var rod = Img.Get("cafe2", "rod"); if (rod != null) Ui.Fit(new Rect(br.x + 10, br.y + 8, 70, 54), rod);
            Ui.Text(new Rect(br.x + 80, br.y, br.width - 90, br.height), lbl, 19, held ? Ui.Bg : Ui.Ink, TextAnchor.MiddleCenter, false);
            if (!Ui.Block)
            {
                if (e.type == EventType.MouseDown && (br.Contains(e.mousePosition) || sc.Contains(e.mousePosition))) { FishPress(true); e.Use(); }
                else if (e.type == EventType.MouseUp) FishPress(false);
            }
        }

        void FishDraw(State S, FishState F, Rect R)
        {
            float W = R.width, H = R.height, t = Time.realtimeSinceStartup; bool rain = S.Weather == "雨";
            GUI.BeginGroup(R); var r0 = new Rect(0, 0, W, H);
            var pier = Img.Get("cafe2", "pier"); Vector2 tip; Vector2? flt = null;
            var spImg = F.spot == "rocks" ? Img.Spr("fish_rocks") : F.spot == "river" ? Img.Spr("fish_river") : null;   // ユーザーの絵（cafe2.js と同じ）
            if (spImg != null)
            {
                Ui.Cover(r0, spImg);
                if (rain || S.Weather == "くもり") Ui.Fill(r0, rain ? new Color(.16f, .2f, .24f, .42f) : new Color(.24f, .27f, .31f, .22f));
                bool rk = F.spot == "rocks"; tip = CoverP(r0, spImg, rk ? 388 : 398, rk ? 26 : 35); flt = CoverP(r0, spImg, rk ? 456 : 472, rk ? 266 : 290);
                if (F.state != "idle")   // 絵のウキを、となりの水で隠す
                {
                    float cs = Mathf.Max(W / spImg.width, H / spImg.height); var f0 = flt.Value; float fx = rk ? 456 : 472, fy = rk ? 266 : 290;
                    GUI.DrawTextureWithTexCoords(new Rect(f0.x - 16 * cs, f0.y - 26 * cs, 32 * cs, 40 * cs), spImg, new Rect((fx + 24) / spImg.width, 1 - (fy + 14) / spImg.height, 32f / spImg.width, 40f / spImg.height));
                }
            }
            else if (F.spot == "pier" && pier != null)
            {
                Ui.Cover(r0, pier);
                if (rain || S.Weather == "くもり") Ui.Fill(r0, rain ? new Color(.16f, .2f, .24f, .42f) : new Color(.24f, .27f, .31f, .22f));
                tip = CoverP(r0, pier, 366, 30);
            }
            else
            {
                Ui.Grad(new Rect(0, 0, W, H * .4f), rain ? Ui.Hex("#4a5560") : F.spot == "river" ? Ui.Hex("#8fbbd6") : Ui.Hex("#7fb3d9"), rain ? Ui.Hex("#7a858c") : Ui.Hex("#cfe4ef"));
                Ui.Grad(new Rect(0, H * .4f, W, H * .6f), F.spot == "river" ? Ui.Hex("#4f8a7a") : Ui.Hex("#2f6f93"), F.spot == "river" ? Ui.Hex("#2a5448") : Ui.Hex("#123a52"));
                for (int i = 0; i < 14; i++) { float yy = H * .45f + i * H * .04f; for (float xx = 0; xx < W; xx += 14) Ui.Fill(new Rect(xx, yy + Mathf.Sin(xx * .03f + t * 1.5f + i) * 2, 8, 1.2f), new Color(1, 1, 1, .18f)); }
                if (F.spot == "rocks") { for (int k = 0; k < 6; k++) Ellipse(new Vector2(W * (.04f + k * .05f), H * (.8f + (k % 2) * .06f)), W * .08f, H * .14f, Ui.Hex("#3a3a3a")); }
                else Ui.Fill(new Rect(0, H * .82f, W, H * .18f), Ui.Hex("#4c6a32"));
                float rx = W * .22f, ry = H * .76f;
                for (int i = 0; i <= 20; i++) Ellipse(Vector2.Lerp(new Vector2(rx - 40, ry + 40), new Vector2(rx + 60, ry - 120), i / 20f), 2.2f, 2.2f, Ui.Hex("#2a211b"));
                tip = new Vector2(rx + 60, ry - 120);
            }
            if (rain) for (int i = 0; i < 60; i++) { float xx = (i * 53 + t * 300) % W, yy = (i * 97 + t * 500) % H; Ui.Fill(new Rect(xx, yy, 1, 10), new Color(.86f, .9f, .94f, .35f)); }
            if (F.state != "idle")
            {
                float bx = flt?.x ?? W * .7f, by = (flt?.y ?? H * .52f) + (F.state == "bite" ? 10 + Mathf.Sin(t * 30) * 4 : F.state == "reel" ? 6 : Mathf.Sin(t * 2) * 2);
                float pullX = F.state == "reel" ? Mathf.Lerp(bx, tip.x + 30, (float)F.prog) : bx;
                var lc = F.state == "reel" ? new Color(1, 1 - (float)F.tension * .78f, 1 - (float)F.tension * .78f, .95f) : new Color(1, 1, 1, .85f);
                var ctrl = new Vector2((tip.x + pullX) / 2, tip.y + (F.state == "reel" ? (float)F.tension * 40 : 50));
                for (int i = 0; i <= 40; i++) { float u = i / 40f; var p = (1 - u) * (1 - u) * tip + 2 * (1 - u) * u * ctrl + u * u * new Vector2(pullX, by); Ui.Fill(new Rect(p.x - .6f, p.y - .6f, 1.4f, 1.4f), lc); }
                if (F.state != "reel" && F.state != "done") { Ellipse(new Vector2(bx, by - 4), 6, 6, Color.white); Ui.Fill(new Rect(bx - 6, by - 10, 12, 6), Ui.Hex("#e8432f")); }
                if (F.state == "bite") Ui.Text(new Rect(bx + 6, by - 20 - H * .14f, H * .2f, H * .16f), "！", (int)(H * .14f), Color.white, TextAnchor.MiddleLeft, false);
                if (F.state == "reel")
                {
                    Ellipse(new Vector2(pullX, by + 6), 18 + (float)F.w / 60, 6, new Color(.78f, .86f, .9f, .45f));
                    float bw = W * .46f, bx2 = W * .5f, by2 = H * .06f;
                    Ui.Fill(new Rect(bx2 - 8, by2 - 6, bw + 16, 48), new Color(0, 0, 0, .55f));
                    Ui.Fill(new Rect(bx2, by2, bw, 12), Ui.Hex("#333333")); Ui.Fill(new Rect(bx2, by2, bw * Mathf.Clamp01((float)F.tension), 12), F.tension > .8 ? Ui.Hot : F.tension > .55 ? Ui.Hex("#eba43b") : Ui.Ok);
                    Ui.Fill(new Rect(bx2, by2 + 22, bw, 12), Ui.Hex("#333333")); Ui.Fill(new Rect(bx2, by2 + 22, bw * (float)F.prog, 12), Ui.Hex("#73b4d8"));
                }
            }
            if (F.state == "done" && F.result == "catch")
            {
                IngIcon(new Rect(W * .55f - H * .25f, H * .1f, H * .5f, H * .4f), F.fish);
                Ui.Text(new Rect(0, H * .52f, W, 30), $"{Db.I(F.fish)?.name} {F.w}g", 18, Color.white, TextAnchor.MiddleCenter, false);
            }
            GUI.EndGroup();
        }
    }
}
