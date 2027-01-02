// 食材ショップ（ブラウザ版の renderShop と同じ中身）
// 店を選ぶ → ＋−でカートに入れる → 「購入する」。値段・品質・鮮度は日によって変わる。「全店くらべる」で同じ食材を店ごとに比べられる
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        string shopId = "super", shopQ = "";
        bool shopAll;
        int shopSort;
        string shopGrp;   // 野菜・肉… の切りかえ（null は すべて）
        static readonly string[] ShopGrps = { "野菜", "肉", "魚介", "主食", "調味料", "その他" };
        static readonly System.Text.RegularExpressions.Regex GrMeat = new System.Text.RegularExpressions.Regex("肉|ホルモン|ジビエ|ブロック"),
            GrFish = new System.Text.RegularExpressions.Regex("魚|マグロ|鮭|ふぐ|カニ|イカ|ホタテ|介|海藻"),
            GrVeg = new System.Text.RegularExpressions.Regex("野菜|ハーブ|キノコ|果物|フルーツ|豆|種実"),
            GrStaple = new System.Text.RegularExpressions.Regex("米|麺|パン|粉|生地|皮");
        /// <summary>ブラウザ版 shopGrp と同じ分け方</summary>
        static string ShopGrpOf(Ing I)
        {
            if (I.IsSeason) return "調味料"; string c = I.cat ?? "";
            if (GrMeat.IsMatch(c)) return "肉"; if (GrFish.IsMatch(c)) return "魚介"; if (GrVeg.IsMatch(c)) return "野菜"; if (GrStaple.IsMatch(c)) return "主食"; return "その他";
        }
        static readonly string[] ShopSorts = { "おすすめ順", "名前順", "安い順", "高い順", "品質が高い順", "鮮度が高い順" };
        readonly Dictionary<string, (Offer o, int n)> cart = new Dictionary<string, (Offer, int)>();
        int cartDay;
        List<string> shopGrpsNow = new List<string>();

        static int CmpName(string a, string b)
        {
            try { return string.Compare(a, b, new CultureInfo("ja-JP"), CompareOptions.None); } catch { return string.CompareOrdinal(a, b); }
        }

        List<Offer> ShopList()
        {
            var S = State.S;
            var L = new List<Offer>();
            if (shopAll) { foreach (var sh in Db.Shops) if (S.ShopOpen(sh)) L.AddRange(S.Offers(sh)); }
            else { var sh = Db.ShopOf(shopId); if (sh != null) L.AddRange(S.Offers(sh)); }
            var gs = ShopGrps.Where(g => L.Any(o => ShopGrpOf(o.I) == g)).ToList();
            if (shopGrp != null && !gs.Contains(shopGrp)) shopGrp = null;
            shopGrpsNow = gs;
            L = L.Where(o => Match(shopQ, o.I.name, o.I.cat, o.I.id) && (shopGrp == null || ShopGrpOf(o.I) == shopGrp)).ToList();
            Comparison<Offer> c = null;
            switch (shopSort)
            {
                case 1: c = (a, b) => CmpName(a.I.name, b.I.name); break;
                case 2: c = (a, b) => a.price - b.price; break;
                case 3: c = (a, b) => b.price - a.price; break;
                case 4: c = (a, b) => b.q != a.q ? b.q - a.q : a.price - b.price; break;
                case 5: c = (a, b) => b.fresh - a.fresh; break;
                default: if (shopAll) c = (a, b) => { int k = CmpName(a.I.name, b.I.name); return k != 0 ? k : a.price - b.price; }; break;
            }
            if (c != null) { var arr = L.ToArray(); MergeSort(arr, c); L = arr.ToList(); }   // 同じ値のときは元の順番のまま
            return L;
        }

        static void MergeSort(Offer[] a, Comparison<Offer> c)
        {
            if (a.Length < 2) return;
            var l = a.Take(a.Length / 2).ToArray(); var r = a.Skip(a.Length / 2).ToArray();
            MergeSort(l, c); MergeSort(r, c);
            int i = 0, j = 0, k = 0;
            while (i < l.Length && j < r.Length) a[k++] = c(l[i], r[j]) <= 0 ? l[i++] : r[j++];
            while (i < l.Length) a[k++] = l[i++];
            while (j < r.Length) a[k++] = r[j++];
        }

        void ShopGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            if (cartDay != S.day) { cart.Clear(); cartDay = S.day; }   // 日がかわると値段がかわるのでカートは空に
            float y = TopBar("食材ショップ");
            float x = 10, w = Ui.W - 20;
            Ui.Text(new Rect(x, y + 4, w, 22), ShopLv.Text(S), 13, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 24;   // 店のレベル
            y += Sh3Card(S, x, y + 6, w) + 2;
            // 店のボタン（2段）＋全店くらべる
            var shops = Db.Shops;
            int cols = 4, rows = (shops.Count + 1 + cols - 1) / cols;
            float bw = (w - (cols - 1) * 6) / cols;
            for (int i = 0; i <= shops.Count; i++)
            {
                var r = new Rect(x + (i % cols) * (bw + 6), y + 8 + (i / cols) * 40, bw, 34);
                if (i == shops.Count) { if (Tab(r, "全店くらべる", shopAll, 13)) { shopAll = true; scroll = Vector2.zero; } continue; }
                var sh = shops[i]; bool open = S.ShopOpen(sh);
                string lab = sh.name.Replace("コーヒー・紅茶専門店", "コーヒー・紅茶").Replace("スパイス専門店", "スパイス店");
                if (Tab(r, open ? lab : lab + $"（あと{sh.need - S.dishes}品）", !shopAll && shopId == sh.id, lab.Length > 6 ? 12 : 13, open)) { shopId = sh.id; shopAll = false; scroll = Vector2.zero; }
                else if (!open && !Ui.Block && Event.current.type == EventType.MouseUp && r.Contains(Event.current.mousePosition))
                    Toast($"{sh.name}は、料理を{sh.need}品作ると開きます");
            }
            y += 8 + rows * 40 + 4;
            // 検索と並べかえ
            var nq = Field(new Rect(x, y, w - 136, 38), shopQ, "食材名・カテゴリで検索");
            if (nq != shopQ) { shopQ = nq; scroll = Vector2.zero; }
            if (Ui.Button(new Rect(x + w - 130, y, 130, 38), ShopSorts[shopSort], 13)) { shopSort = (shopSort + 1) % ShopSorts.Length; scroll = Vector2.zero; }
            y += 44;
            var list = ShopList();
            // 野菜・肉… の切りかえボタン
            if (shopGrpsNow.Count > 1)
            {
                var gl = new List<string> { "すべて" }; gl.AddRange(shopGrpsNow);
                float gw = (w - (gl.Count - 1) * 5) / gl.Count;
                for (int i = 0; i < gl.Count; i++)
                {
                    bool on = (shopGrp ?? "すべて") == gl[i];
                    if (Tab(new Rect(x + i * (gw + 5), y, gw, 34), gl[i], on, gl[i].Length > 2 ? 12 : 13)) { shopGrp = gl[i] == "すべて" ? null : gl[i]; scroll = Vector2.zero; list = ShopList(); }
                }
                y += 40;
            }
            var cur = Db.ShopOf(shopId);
            string note = shopAll ? "同じ食材でも、店によって値段・品質・鮮度がちがいます。" : (cur?.desc ?? "") + (S.dishes < 1 ? "（料理を1品作ると、スパイス・魚などが買えるようになります）" : "");
            float nh = Ui.TextH(note, w, 13);
            Ui.Text(new Rect(x, y, w, nh), note, 13, Ui.Muted);
            y += nh + 6;

            const float barH = 96;
            Scroll(new Rect(0, y, Ui.W, Ui.H - y - barH), () => ShopRows(list));
            CartBar(new Rect(0, Ui.H - barH, Ui.W, barH));
        }

        float ShopRows(List<Offer> list)
        {
            var S = State.S;
            float x = 10, w = Ui.W - 20, y = 2, rh = 74;
            if (list.Count == 0) { Ui.Text(new Rect(x, 20, w, 40), "あてはまる食材がありません", 15, Ui.Muted, TextAnchor.UpperCenter); return 80; }
            foreach (var o in list)
            {
                var r = new Rect(x, y, w, rh - 6);
                // 見えている所だけ描く（数が多いので）
                if (r.yMax >= scroll.y - 10 && r.y <= scroll.y + viewH + 10)
                {
                    cart.TryGetValue(o.Key, out var c);
                    Ui.Box(r, c.n > 0 ? Ui.Hex("#3a2716") : Ui.Hex("#2a1c12"), c.n > 0 ? Ui.Accent : new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .5f), 1.2f);
                    IngIcon(new Rect(r.x + 8, r.y + 8, 52, 52), o.I.id);
                    float tx = r.x + 68, tw = r.width - 68 - 196;
                    string nm = o.I.name + (shopAll ? "  <size=11><color=#f2b552>" + o.shop.name + "</color></size>" : "");
                    Ui.Text(new Rect(tx, r.y + 6, tw + 40, 26), nm, 16, Ui.Ink, TextAnchor.MiddleLeft, false);
                    string sub = $"{o.I.buyQty}{o.I.unit}  <color=#f2b552>{Stars(o.q)}</color>  鮮{o.fresh}";
                    Ui.Text(new Rect(tx, r.y + 34, tw + 40, 26), sub, 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.xMax - 206, r.y + 8, 84, 30), State.Yen(o.price), 15, Ui.Gold2, TextAnchor.MiddleRight, false);
                    Ui.Text(new Rect(r.xMax - 206, r.y + 36, 84, 22), $"在庫{Math.Round(S.InvAmt(o.I.id))}", 11, Ui.Muted, TextAnchor.MiddleRight, false);
                    if (Ui.Button(new Rect(r.xMax - 114, r.y + 15, 38, 38), "－", 18, false, c.n > 0)) SetCart(o, c.n - 1);
                    Ui.Text(new Rect(r.xMax - 76, r.y, 30, r.height), c.n.ToString(), 17, Ui.Ink, TextAnchor.MiddleCenter, false);
                    if (Ui.Button(new Rect(r.xMax - 46, r.y + 15, 38, 38), "＋", 18, c.n == 0)) SetCart(o, c.n + 1);
                }
                y += rh;
            }
            y = LockedIngs(S, x, y + 6, w);
            return y + 10;
        }
        /// <summary>この店で、店のレベルが足りなくてまだ買えない食材</summary>
        float LockedIngs(State S, float x, float y, float w)
        {
            if (shopAll) return y;
            int lv = ShopLv.Lv(S);
            var lk = Db.IngList.Where(I => I.shops.Contains(shopId) && !I.free && ShopLv.IngLv(I.id) > lv).OrderBy(I => ShopLv.IngLv(I.id)).ToList();
            if (lk.Count == 0) return y;
            string t = "<b>まだ買えない食材</b>（店のレベルが上がると買えます）\n" + string.Join("　", lk.Take(40).Select(I => $"{I.name} <size=10>Lv{ShopLv.IngLv(I.id)}</size>")) + (lk.Count > 40 ? $"　ほか{lk.Count - 40}種類" : "");
            float h = Ui.TextH(t, w - 20, 12) + 16;
            Ui.Box(new Rect(x, y, w, h), new Color(1, 1, 1, .03f), new Color(Ui.Gold.r, Ui.Gold.g, Ui.Gold.b, .35f), 1);
            Ui.Text(new Rect(x + 10, y + 8, w - 20, h - 16), t, 12, Ui.Muted);
            return y + h;
        }

        void SetCart(Offer o, int n) { if (n <= 0) cart.Remove(o.Key); else cart[o.Key] = (o, n); }

        void CartBar(Rect r)
        {
            var S = State.S;
            Ui.Fill(r, Ui.Gold); Ui.Grad(new Rect(r.x, r.y + 1.5f, r.width, r.height - 1.5f), Ui.Hex("#3a2716"), Ui.Hex("#1b110a"));
            var items = cart.Values.Where(c => c.n > 0).ToList();
            int sum = items.Sum(c => c.o.price * c.n);
            int left = S.money - sum;
            Ui.Text(new Rect(14, r.y + 6, Ui.W - 250, 28), "カート  " + State.Yen(sum), 17, left < 0 ? Ui.Hot : Ui.Gold2, TextAnchor.MiddleLeft, false);
            if (items.Count > 0) Ui.Text(new Rect(14, r.y + 34, Ui.W - 250, 22), left >= 0 ? "→ 残り " + State.Yen(left) : "→ " + State.Yen(-left) + " 足りない", 13, left < 0 ? Ui.Hot : Ui.Muted, TextAnchor.MiddleLeft, false);
            string lst = items.Count == 0 ? "空" : string.Join("、", items.Select(c => c.o.I.name + "×" + c.n));
            Ui.Text(new Rect(14, r.y + (items.Count > 0 ? 58 : 38), Ui.W - 250, 24), lst, 12, Ui.Muted, TextAnchor.UpperLeft, false);
            if (Ui.Button(new Rect(Ui.W - 228, r.y + 22, 92, 52), "空にする", 14, false, items.Count > 0)) cart.Clear();
            if (Ui.Button(new Rect(Ui.W - 128, r.y + 22, 116, 52), "購入する", 17, true, items.Count > 0 && left >= 0)) Buy();
        }

        void Buy()
        {
            var S = State.S;
            var items = cart.Values.Where(c => c.n > 0).ToList();
            int sum = items.Sum(c => c.o.price * c.n);
            if (items.Count == 0) { Toast("カートが空です"); return; }
            if (sum > S.money) { Toast("所持金が足りません"); return; }
            foreach (var c in items) S.InvAdd(c.o.I.id, c.o.I.buyQty * c.n, c.o.q, c.o.fresh);
            if (S.tut != null && S.tut.on && items.Any()) S.tut.bought = true;
            if (items.Any()) Quest.Ev(S, "buy", items.Count());   // 今日の依頼   // はじめての案内
            var over = State.Locs.Where(l => S.StorageUse(l.id) > State.Cap(l.id)).Select(l => l.name).ToList();
            S.money -= sum; S.min += 20; cart.Clear(); State.Save();
            Toast($"{State.Yen(sum)}分を買いました。合う場所に自動でしまいました" + (over.Count > 0 ? "（" + string.Join("・", over) + "が容量オーバー）" : ""));
        }
    }
}
