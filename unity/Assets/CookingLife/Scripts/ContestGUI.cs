// 料理コンテスト・料理人ステータス・食材図鑑の画面（ブラウザ版 renderContest・contestJudge の結果・renderStatus・specHTML・renderDex2）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        static readonly Dictionary<string, string> SubName = new Dictionary<string, string> { { "taste", "味" }, { "texture", "食感" }, { "aroma", "香り" }, { "look", "見た目" }, { "tech", "技術" }, { "creat", "独創性" } };
        static readonly Color CardLine = new Color(.72f, .54f, .29f, .5f);

        /// <summary>キッチン・カフェの上に出す「出場中」の帯。高さを返す</summary>
        float ContestBanner(float x, float y, float w)
        {
            var S = State.S; var c = S.contest != null ? Contest.Of(S.contest) : null; if (c == null) return 0;
            string t = $"{c.name} 出場中。完成したら「出品する」" + (c.reqText != null ? $"　条件：{c.reqText}" : "");
            float h = Ui.TextH(t, w - 16, 12) + 10; var r = new Rect(x, y, w, h);
            Ui.Box(r, Ui.Hex("#2b2416"), Ui.Hex("#6f5222"), 1.2f); Ui.Text(new Rect(r.x + 8, r.y + 5, w - 16, h - 10), t, 12, Ui.Gold2);
            return h + 4;
        }

        void ContestGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("料理コンテスト");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                y += Ct3Card(S, x, y, w);
                foreach (var c in Db.Contests)
                {
                    bool ok = c.need <= 0 || S.dishes >= c.need;
                    var lines = new List<string> { c.desc + (c.reqText != null ? "・条件：" + c.reqText : "") + (c.qual ? "・食材の品質も見られます" : ""), $"参加費 {State.Yen(c.fee)}・優勝 {State.Yen(c.prize.Count > 0 ? c.prize[0] : 0)}" + Ct3Medal(c.id), "<color=#f2b552>重視：" + string.Join("・", Ct3Top(c)) + "</color>" + (c.reqText != null ? "　条件：" + c.reqText : ""), Ct3Prizes(c), "配点：" + string.Join(" ", c.w.Select(kv => $"{(SubName.TryGetValue(kv.Key, out var n) ? n : kv.Key)}×{kv.Value}")) };
                    string sub = string.Join("\n", lines);
                    // 一覧は名前・参加費・エントリーの1行。行を押すと、くわしい中身がポップアップで出る（compact.js）
                    var r = new Rect(x, y, w, 58); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(r.x + 12, r.y + 6, w - 150, 26), c.name + "  ›", FitFont(c.name + "  ›", w - 150, 15), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 12, r.y + 32, w - 150, 20), $"参加費 {State.Yen(c.fee)}・優勝 {State.Yen(c.prize.Count > 0 ? c.prize[0] : 0)}", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    var cc = c; bool okc = ok; string subc = sub;
                    if (S.contest == cc.id) Ui.Box(r, new Color(0, 0, 0, 0), Ui.Accent, 2);
                    string lab = S.contest == cc.id ? "出場中" : ok ? "エントリー" : $"料理{c.need}品で";
                    if (Ui.Button(new Rect(r.xMax - 128, r.y + 10, 118, 38), lab, 13, ok, ok && S.contest == null)) Ct3Entry(cc);
                    else if (Ui.Hit(new Rect(r.x, r.y, w - 136, r.height)))
                        Sheet(cc.name, rr =>
                        {
                            float hh = Ui.TextH(subc, rr.width, 13) + 4;
                            Ui.Text(new Rect(rr.x, rr.y, rr.width, hh), subc, 13, Ui.Ink);
                            bool can = okc && State.S.contest == null;
                            if (Ui.Button(new Rect(rr.x, rr.y + hh + 10, rr.width, 44), State.S.contest == cc.id ? "出場中" : okc ? "エントリー" : $"料理{cc.need}品作ると出られます", 15, okc, can)) { CloseSheet(); Ct3Entry(cc); }
                            return hh + 64;
                        });
                    y += r.height + 8;
                }
                y += 6; Ui.Text(new Rect(x, y, w, 30), "審査員", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                foreach (var j in Db.Judges)
                {
                    var r = new Rect(x, y, w, 56); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 20, 26), j.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 30, w - 20, 20), j.note, 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    y += 62;
                }
                return y + 20;
            });
        }

        /// <summary>出品して審査の結果を出す（ブラウザ版 contestJudge のモーダル）</summary>
        void SubmitContest(DishEval ev)
        {
            var S = State.S; var res = Contest.Judge(S, ev); State.Save(); if (res == null) return;
            ct3Hist.Add((res.c.id, res.c.name, res.rank));
            Sheet(res.c.name, a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 50), $"{res.rank}位{(res.rank == 1 ? " 優勝！" : "")}", 34, res.rank == 1 ? Ui.Accent : Ui.Gold2, TextAnchor.MiddleLeft, false); y += 54;
                string t = $"出品：{res.dish}（{res.cls}）"; float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 2;
                if (!res.req) { Ui.Text(new Rect(x, y, w, 22), "出場条件を満たしていない（減点）", 13, Ui.Hot); y += 24; }
                if (res.decoBonus > 0) { Ui.Text(new Rect(x, y, w, 22), $"デザート台の飾り（{res.decoBonus}種類）で見た目 +{res.decoBonus}", 13, Ui.Gold2); y += 24; }
                y += 6;
                foreach (var (j, s) in res.scores)
                {
                    var r = new Rect(x, y, w, 58); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 90, 26), j.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 30, w - 90, 20), j.note, 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.xMax - 80, r.y, 70, 58), s.ToString(), 28, Ui.Gold2, TextAnchor.MiddleRight, false);
                    y += 64;
                }
                y += Ct3Result(res, ev, x, y, w);
                string sm = $"平均 {res.avg}点・出場者8名" + (res.prize > 0 ? $"・賞金 {State.Yen(res.prize)}" : "");
                Ui.Text(new Rect(x, y, w, 24), sm, 15, Ui.Ink, TextAnchor.MiddleLeft, false); y += 32;
                if (Ui.Button(new Rect(x, y, w, 48), "OK", 16, true)) CloseSheet();
                return y + 56;
            });
        }

        void StatusGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("料理人ステータス");
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                foreach (var kv in Db.SkillName)
                {
                    double xp = S.Skill(kv.Key); int l = Db.Lvl(xp);
                    int nx = l < Db.XpT.Length ? Db.XpT[l] : Db.XpT[Db.XpT.Length - 1], pv = Db.XpT[l - 1];
                    var un = Db.Unlocks.TryGetValue(kv.Key, out var u) ? u.OrderBy(p => p.Key).ToList() : new List<KeyValuePair<int, string>>();
                    var r = new Rect(x, y, w, 56 + un.Count * 20); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 100, 26), kv.Value, 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.xMax - 90, r.y + 4, 80, 26), $"Lv{l}", 16, Ui.Gold2, TextAnchor.MiddleRight, false);
                    var bar = new Rect(r.x + 10, r.y + 34, w - 20, 6); Ui.Fill(bar, Ui.Hex("#3a2a1d"));
                    Ui.Fill(new Rect(bar.x, bar.y, bar.width * (l >= 10 ? 1 : Mathf.Clamp01((float)((xp - pv) / Math.Max(1, nx - pv)))), bar.height), Ui.Accent);
                    float yy = r.y + 46;
                    foreach (var p in un) { Ui.Text(new Rect(r.x + 10, yy, w - 20, 20), $"Lv{p.Key} {p.Value}", 12, l >= p.Key ? Ui.Ok : Ui.Muted, TextAnchor.MiddleLeft, false); yy += 20; }
                    y += r.height + 8;
                }
                y = ChefPtsGUI(x, y, w);
                y += 4; Ui.Text(new Rect(x, y, w, 30), "記録", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 34;
                int drinkN = Cafe.Drinks.Count(), drinkFound = Cafe.Drinks.Count(d => S.discovered.ContainsKey(d.id));
                var rows = new (string, string)[] { ("作った料理", $"{S.dishes}品"), ("作ったドリンク", $"{S.drinks}杯"), ("保存レシピ", $"{S.recipes.Count}"), ("発見した定番料理", $"{Db.Recipes.Count(r => S.discovered.ContainsKey(r.id))}/{Db.Recipes.Count}"), ("発見したドリンク", $"{drinkFound}/{drinkN}"), ("コンテスト優勝", $"{S.wins}回"), ("レストラン累計売上", State.Yen(S.rest.total)) };
                foreach (var (k, v) in rows)
                {
                    Ui.Fill(new Rect(x, y + 33, w, 1), new Color(1, 1, 1, .08f));
                    Ui.Text(new Rect(x + 4, y, w - 130, 34), k, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w - 150, y, 146, 34), v, 15, Ui.Gold2, TextAnchor.MiddleRight, false); y += 34;
                }
                y += 14; Ui.Text(new Rect(x, y, w, 30), "専門技術", 18, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                string sd = "料理のジャンルごとの腕前です。上がるほど、仕上がりがよくなります。どの分野も覚えられます。";
                float sdh = Ui.TextH(sd, w, 12) + 4; Ui.Text(new Rect(x, y, w, sdh), sd, 12, Ui.Muted); y += sdh + 6;
                float cw = (w - 8) / 2; int i = 0;
                foreach (var k in State.SpecKeys)
                {
                    double xp = S.spec.TryGetValue(k, out var v) ? v : 0; int l = Db.Lvl(xp);
                    int nx = l < Db.XpT.Length ? Db.XpT[l] : Db.XpT[Db.XpT.Length - 1], pv = Db.XpT[l - 1];
                    var r = new Rect(x + (i % 2) * (cw + 8), y + (i / 2) * 58, cw, 52); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    string n = State.SpecDisplay(k);
                    Ui.Text(new Rect(r.x + 8, r.y + 4, cw - 60, 26), n, FitFont(n, cw - 60, 14), Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.xMax - 56, r.y + 4, 48, 26), $"Lv{l}", 14, Ui.Gold2, TextAnchor.MiddleRight, false);
                    var bar = new Rect(r.x + 8, r.y + 36, cw - 16, 6); Ui.Fill(bar, Ui.Hex("#3a2a1d"));
                    Ui.Fill(new Rect(bar.x, bar.y, bar.width * (l >= 10 ? 1 : Mathf.Clamp01((float)((xp - pv) / Math.Max(1, nx - pv)))), bar.height), Ui.Hex("#6fb3d2"));
                    i++;
                }
                y += (i + 1) / 2 * 58 + 6;
                string note = "腕前が上がると、料理を助けてくれる機能が使えるようになります。使わずに、自分の手だけで料理してもかまいません。";
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh;
                return y + 20;
            });
        }

        string dexCat = "all";
        void DexGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("食材図鑑");
            var all = Db.IngList.Where(I => (I.id != "water" && I.id != "ara") || S.seen.Contains(I.id)).ToList();
            var cats = all.Select(I => I.cat).Distinct().ToList();
            Scroll(new Rect(0, top, Ui.W, Ui.H - top), () =>
            {
                float x = 10, w = Ui.W - 20, y = 8;
                int seenN = all.Count(I => S.seen.Contains(I.id));
                string intro = $"買ったり手に入れたりした食材がここに並びます（{seenN}/{all.Count}）。グラフは味の特ちょうです。下に、産地・旬・手に入れ方・しまい方が出ます。";
                float ih = Ui.TextH(intro, w, 13) + 4; Ui.Text(new Rect(x, y, w, ih), intro, 13, Ui.Muted); y += ih + 6;
                // 分類のボタン（折り返し）
                float bx = x; var tabs = new List<string> { "all" }; tabs.AddRange(cats);
                foreach (var c in tabs)
                {
                    string lb = c == "all" ? "すべて" : c; float bw = Mathf.Max(56, lb.Length * 14 + 20);
                    if (bx + bw > x + w) { bx = x; y += 42; }
                    if (Tab(new Rect(bx, y, bw, 36), lb, dexCat == c, 13)) { dexCat = c; scroll.y = 0; }
                    bx += bw + 6;
                }
                y += 46;
                var tk = new[] { "甘味", "塩味", "酸味", "苦味", "うま味", "辛味", "コク", "香り" };
                foreach (var I in all.Where(I => dexCat == "all" || I.cat == dexCat))
                {
                    bool s = S.seen.Contains(I.id);
                    string store = I.store == "room" ? "常温" : I.store == "freezer" ? "冷凍" : I.store == "fridge" ? "冷蔵" : "常温";
                    string head = I.cat + (s ? $"・{store}保存・目安{(I.shelf >= 365 ? "長期" : I.shelf + "日")}" : "");
                    string season = I.seasonBest != null ? "・旬：" + I.seasonBest : I.seasons.Count > 0 ? "・旬：" + string.Join("/", I.seasons) : "";
                    string info = s ? $"原産地：{I.origin ?? "国産"}{season}{(I.abv > 0 ? $"・度数{Math.Round(I.abv * 100)}%" : "")}\n入手：{I.obtain ?? "—"}" : $"入手：{I.obtain ?? "—"}";
                    float infoH = Ui.TextH(info, w - 20, 12) + 4;
                    float h = 60 + (s ? 8 * 15 + 6 : 0) + infoH + 6;
                    var r = new Rect(x, y, w, h); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    var ic = new Rect(r.x + 10, r.y + 10, 40, 40);
                    if (s) IngIcon(ic, I.id); else Ui.Fill(ic, Ui.Hex("#3a2a1d"));
                    Ui.Text(new Rect(r.x + 58, r.y + 6, w - 68, 26), s ? I.name : "？？？", 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 58, r.y + 32, w - 68, 20), head, 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    float yy = r.y + 60;
                    if (s)
                    {
                        double mx = Math.Max(.01, I.taste.Max());
                        for (int i = 0; i < 8; i++)
                        {
                            Ui.Text(new Rect(r.x + 10, yy, 50, 15), tk[i], 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                            var bar = new Rect(r.x + 62, yy + 4, w - 82, 7); Ui.Fill(bar, Ui.Hex("#3a2a1d"));
                            Ui.Fill(new Rect(bar.x, bar.y, bar.width * (float)(I.taste[i] / mx), bar.height), Ui.Gold); yy += 15;
                        }
                        yy += 6;
                    }
                    Ui.Text(new Rect(r.x + 10, yy, w - 20, infoH), info, 12, Ui.Muted);
                    y += h + 6;
                }
                return y + 20;
            });
        }
    }
}
