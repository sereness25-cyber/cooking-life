// 食材ショップをわかりやすく（ブラウザ版 shop3.js）：買い物のようす・料理から買う
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string sh3Last;
        Offer Sh3Best(State S, Ing I)
        {
            if (I == null || I.free || !S.IngAvail(I)) return null;
            var open = Db.Shops.Where(sh => I.shops.Contains(sh.id) && S.ShopOpen(sh)).ToList(); if (open.Count == 0) return null;
            var cur = open.FirstOrDefault(sh => sh.id == shopId);
            var L = (cur != null ? new List<Shop> { cur } : open).Select(sh => S.Offers(sh).FirstOrDefault(o => o.I.id == I.id)).Where(o => o != null).OrderBy(o => o.price).ToList();
            return L.FirstOrDefault();
        }
        (List<string> miss, List<(Offer o, int n)> buy, bool ng, int cost) Sh3Need(State S, Recipe r)
        {
            var miss = new List<string>(); var buy = new List<(Offer, int)>(); bool ng = false;
            foreach (var n in r.need)
            {
                var ids = n.ids.Where(i => Db.I(i) != null).ToList(); if (ids.Count == 0 || ids.Any(i => Db.I(i).free)) continue;
                double g = n.g > 0 ? n.g : 1; if (ids.Any(i => Db.I(i).Grams(S.InvAmt(i)) >= g * .999)) continue;
                var opts = ids.Select(i => Sh3Best(S, Db.I(i))).Where(o => o != null).OrderBy(o => o.price).ToList();
                if (opts.Count == 0) { ng = true; miss.Add(Db.I(ids[0]).name); continue; }
                var o = opts[0]; double per = o.I.Grams(o.I.buyQty); int k = Math.Max(1, (int)Math.Ceiling((g - o.I.Grams(S.InvAmt(o.I.id))) / Math.Max(1, per)));
                buy.Add((o, k)); miss.Add(o.I.name);
            }
            return (miss, buy, ng, buy.Sum(b => b.Item1.price * b.Item2));
        }
        string sh3g;   // 料理から買う：ジャンル（null は すべて）
        void Sh3RecSheet()
        {
            var S = State.S;
            var all = Db.Recipes.Select(r => (r, d: Sh3Need(S, r), known: S.discovered.ContainsKey(r.id))).Where(x => !x.d.ng)
                .OrderBy(x => x.known ? 0 : 1).ThenBy(x => x.d.buy.Count).ThenBy(x => x.d.cost).ToList();
            var L = all;   // 絞りこんでから先頭60品を出す（ブラウザ版と同じ）
            Sheet("料理から買う", rr =>
            {
                float y = rr.y, x = rr.x, w = rr.width;
                string h = "作りたい料理を選ぶと、足りない食材をカートに入れます（その料理に最低限いる分。今の店で売っていなければ、いちばん安い店のもの）。";
                float hh = Ui.TextH(h, w, 13); Ui.Text(new Rect(x, y, w, hh), h, 13, Ui.Muted); y += hh + 8;
                {   // すべて／スイーツ／和菓子（ブラウザ版 shop3.js の data-s3g）
                    string[] gs = { "すべて", "スイーツ", "和菓子" }; float gw = (w - 10) / 3;
                    for (int g = 0; g < gs.Length; g++)
                        if (Tab(new Rect(x + g * (gw + 5), y, gw, 34), gs[g], (sh3g ?? "すべて") == gs[g], 13)) sh3g = gs[g] == "すべて" ? null : gs[g];
                    y += 42;
                }
                int shown = 0;
                foreach (var it in L)
                {
                    if (sh3g == "スイーツ" ? !SweetGenres.Contains(it.r.genre) : sh3g != null && it.r.genre != sh3g) continue;
                    if (shown >= 60) break;
                    shown++;
                    var b = new Rect(x, y, w, 58); bool ok = it.d.buy.Count == 0;
                    Ui.Box(b, Ui.Hex("#2a1c12"), ok ? new Color(.43f, .75f, .45f, .7f) : new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.5f);
                    Ui.Text(new Rect(b.x + 10, b.y + 4, w - 110, 24), it.r.name + (it.known ? "  <size=11><color=#9fd3f2>作ったことあり</color></size>" : ""), 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    string s = ok ? "材料は全部そろっています" : "足りない：" + string.Join("・", it.d.miss);
                    Ui.Text(new Rect(b.x + 10, b.y + 30, w - 110, 22), s, FitFont(s, w - 110, 12), Ui.Muted, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(b.xMax - 96, b.y, 86, 58), ok ? "OK" : State.Yen(it.d.cost), 14, ok ? Ui.Ok : Ui.Hex("#f2b552"), TextAnchor.MiddleRight, false);
                    if (Ui.Hit(b))
                    {
                        var r = it.r; var d = Sh3Need(S, r);
                        if (d.buy.Count == 0) { CloseSheet(); Ask($"{r.name}の材料は全部そろっています。キッチンで作りますか？", "キッチンへ", () => StartGuide(new GuideRef { type = "builtin", bid = r.id })); }
                        else { foreach (var bb in d.buy) { cart.TryGetValue(bb.o.Key, out var c); SetCart(bb.o, Math.Max(c.n, bb.n)); } sh3Last = r.id; CloseSheet(); Toast($"{r.name}の材料 {d.buy.Count}品をカートに入れた"); }
                    }
                    y += 64;
                }
                if (shown == 0) { Ui.Text(new Rect(x, y, w, 30), "あてはまる料理がありません", 14, Ui.Muted); y += 34; }
                return y - rr.y + 10;
            });
        }
        float Sh3Card(State S, float x, float y, float w)
        {
            var items = cart.Values.Where(c => c.n > 0).ToList(); int sum = items.Sum(c => c.o.price * c.n);
            var add = new Dictionary<string, double> { { "fridge", 0 }, { "freezer", 0 }, { "room", 0 } };
            foreach (var c in items) { string k = add.ContainsKey(c.o.I.store ?? "") ? c.o.I.store : "room"; add[k] += c.o.I.Grams(c.o.I.buyQty * c.n); }
            var over = State.Locs.Where(l => add[l.id] > 0 && S.StorageUse(l.id) + add[l.id] > State.Cap(l.id)).Select(l => l.name).ToList();
            string t, d; bool warn = false;
            if (sum > S.money) { t = $"所持金が {State.Yen(sum - S.money)} 足りません"; d = "カートから減らすか、安い店（八百屋など）で買いましょう。"; warn = true; }
            else if (over.Count > 0) { t = $"{string.Join("・", over)}に入りきりません"; d = "買うと容量オーバーになります。冷蔵庫を片づけるか、「設備の拡張」で広げましょう。"; warn = true; }
            else if (items.Count > 0) { t = $"カートに {items.Count}品・{State.Yen(sum)}"; d = $"買ったあとの残り {State.Yen(S.money - sum)}。下の「購入する」で買えます。" + (sh3Last != null && Db.RecipeOf.TryGetValue(sh3Last, out var lr) ? $"（{lr.name}の材料）" : ""); }
            else { t = "何を買うか決めよう"; d = "「料理から買う」で作りたい料理を選ぶと、足りない食材をまとめてカートに入れます。"; }
            float bw = w * .36f, dw = w - bw - 34, dh = Ui.TextH(d, dw, 12) + 2;
            float top = Math.Max(18 + 22 + dh, 100), hgt = 10 + top + 44 + 8;
            var r = new Rect(x, y, w, hgt); Ui.Box(r, Ui.Hex("#2e2114"), Ui.Gold, 2);
            Ui.Text(new Rect(x + 12, y + 8, dw, 18), "買い物のようす", 11, Ui.Gold2, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 26, dw, 22), t, FitFont(t, dw, 15), warn ? Ui.Hex("#ffb09e") : Ui.Ink, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(x + 12, y + 48, dw, dh), d, 12, Ui.Muted);
            if (Ui.Button(new Rect(x + w - bw - 10, y + 10, bw, 44), "料理から買う", 14, true)) Sh3RecSheet();
            if (Ui.Button(new Rect(x + w - bw - 10, y + 60, bw, 40), "冷蔵庫を見る", 13)) Go("inv");
            float sy = y + 10 + top, sw = (w - 24 - 12) / 3;
            for (int i = 0; i < 3; i++)
            {
                var (id, name, _) = State.Locs[i]; double u = S.StorageUse(id) + add[id], cap = State.Cap(id); float k = (float)Math.Min(1, u / cap);
                var sr = new Rect(x + 12 + i * (sw + 6), sy, sw, 40); Ui.Box(sr, new Color(0, 0, 0, .22f), new Color(0, 0, 0, 0), 0);
                Ui.Text(new Rect(sr.x + 6, sr.y + 2, sw - 12, 16), name, 10, Ui.Hex("#bba27a"), TextAnchor.MiddleLeft, false);
                var bar = new Rect(sr.x + 6, sr.y + 19, sw - 12, 4); Ui.Fill(bar, Ui.Hex("#160e09")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * k, bar.height), u > cap ? Ui.Hot : k > .85f ? Ui.Accent : Ui.Ok);
                Ui.Text(new Rect(sr.x + 6, sr.y + 23, sw - 12, 16), $"{u / 1000:0.0}/{cap / 1000:0}kg", 11, u > cap ? Ui.Hot : Ui.Muted, TextAnchor.MiddleLeft, false);
            }
            return hgt + 8;
        }
    }
}
