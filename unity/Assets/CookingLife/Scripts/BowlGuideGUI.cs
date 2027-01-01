// ボウルをわかりやすく（ブラウザ版 bowlguide.js）
// 「ボウルでできるもの」の一覧・今のボウルの様子・できたら次の手順。材料の量は仮
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        class BowlDef { public string name, inn, how, next, note; public (string id, double n)[] items; }
        static readonly BowlDef[] BowlDefs =
        {
            new BowlDef { name = "卵液", inn = "卵", how = "円を描いて混ぜる", next = "フライパンへ入れて焼くと、卵焼きやスクランブルエッグになるよ", items = new[] { ("egg", 2.0) } },
            new BowlDef { name = "プリン液", inn = "卵・牛乳・砂糖", how = "円を描いて混ぜる", next = "オーブンで焼くか鍋で蒸すと、カスタードプリンになるよ", items = new[] { ("egg", 2.0), ("milk", 200.0), ("sugar", 30.0) } },
            new BowlDef { name = "ホイップクリーム", inn = "生クリーム（砂糖）", how = "速く回して泡立てる", next = "ケーキに盛り付けよう（ショートケーキなど）", items = new[] { ("cream", 200.0), ("sugar", 15.0) } },
            new BowlDef { name = "ハンバーグだね", inn = "ひき肉・みじん切りの玉ねぎ（卵）", how = "左右に往復してこねる", next = "「分割して成形」を押して形を作り、フライパンで焼こう", items = new[] { ("mince", 200.0), ("egg", 1.0) }, note = "玉ねぎはまな板でみじん切りにしてから入れてね" },
            new BowlDef { name = "パン生地", inn = "強力粉・ドライイースト・水", how = "左右に往復してこねる", next = "しばらく置いて発酵させてから、オーブンで焼こう", items = new[] { ("bflour", 200.0), ("yeast", 3.0), ("water", 130.0) } },
            new BowlDef { name = "ケーキ生地", inn = "小麦粉・卵・砂糖", how = "円を描いて混ぜる", next = "オーブンで焼くと、スポンジケーキになるよ", items = new[] { ("egg", 2.0), ("flour", 60.0), ("sugar", 60.0) } },
            new BowlDef { name = "クッキー生地", inn = "小麦粉・バター・砂糖", how = "左右に往復してこねる", next = "「分割して成形」で形を作って、オーブンで焼こう", items = new[] { ("flour", 100.0), ("butter", 50.0), ("sugar", 40.0) } },
            new BowlDef { name = "合わせ調味料", inn = "調味料だけ（醤油・みりん・砂糖など）", how = "円を描いて混ぜる", next = "料理にかけたり、「オリジナル調味料として保存」できるよ", items = new[] { ("soy", 15.0), ("mirin", 15.0), ("sugar", 5.0) } },
            new BowlDef { name = "酢飯", inn = "ご飯・酢（砂糖・塩）", how = "円を描いて混ぜる（混ぜすぎない）", next = "寿司台で、にぎり寿司や巻き寿司を作ろう", items = new[] { ("rice", 200.0), ("vinegar", 20.0), ("sugar", 5.0), ("salt", 2.0) } },
            new BowlDef { name = "米をとぐ", inn = "米・水", how = "円を描いて混ぜる", next = "鍋に移して水を入れ、炊いてご飯にしよう", items = new[] { ("kome", 300.0), ("water", 400.0) } },
        };
        static bool BowlHave((string id, double n) x) { var I = Db.I(x.id); return I != null && (I.free || State.S.InvAmt(x.id) >= x.n); }
        static string IngNm(string id) => Db.I(id)?.name ?? id;
        void BowlPut(BowlDef d)
        {
            var S = State.S; var miss = d.items.Where(x => !BowlHave(x)).ToList();
            if (miss.Count > 0) { Toast("足りない材料：" + string.Join("・", miss.Select(m => IngNm(m.id)))); return; }
            CloseSheet(); station = "bowl"; sel.Clear();
            foreach (var (id, n) in d.items)
            {
                var I = Db.I(id);
                if (I.IsSeason) Cook.AddSeasoning(id, n, "bowl", null);
                else
                {
                    var before = new HashSet<int>(S.board.Select(p => p.id));
                    Kitchen.TakeToBoard(id, n);
                    foreach (var p in S.board.Where(p => !before.Contains(p.id)).ToList()) { S.board.Remove(p); p.rot = 0; Cook.AddToBowl(p); }
                }
            }
            foreach (var p in S.bowl.pieces.Where(p => p.ing == "egg" && p.form == "egg").ToList()) Cook.CrackEgg(p, .3);
            // 割った卵が目玉焼きの絵に見えないよう、液体はまだ混ざっていない1つの液にしておく
            Cook.BowlMix(0.001, 0, false); var mx = S.bowl.pieces.FirstOrDefault(p => p.look == "mix"); if (mx != null) { mx.uni = 0; mx.air = 0; }
            State.Save();
            Toast($"{d.name}の材料をボウルに入れた。{d.how}と{d.name}になるよ" + (d.note != null ? "（" + d.note + "）" : ""));
        }
        int bowlOpen = -1;   // 押して「次に」を開いている行
        void BowlGuideSheet()
        {
            bowlOpen = -1;
            Sheet("ボウルでできるもの", r =>
            {
                float y = r.y, w = r.width, x = r.x;
                Ui.Text(new Rect(x, y, w, 18), "名前を押すと、次にすることが出ます", 11, Ui.Muted, TextAnchor.MiddleLeft, false); y += 22;
                for (int i = 0; i < BowlDefs.Length; i++)
                {
                    var d = BowlDefs[i]; bool ok = d.items.All(BowlHave); var miss = d.items.Where(it => !BowlHave(it)).Select(it => IngNm(it.id)).ToList();
                    float tw = w - 24 - 122;
                    string head = d.name + (ok ? "　<size=11><color=#7fd18a>材料あり</color></size>" : $"　<size=11><color=#ff7a6b>足りない：{string.Join("・", miss)}</color></size>");
                    string sub = $"{d.inn} → <b>{d.how}</b>";
                    float sh = Ui.TextH(sub, tw, 11);
                    string nx = "次に：" + d.next + (d.note != null ? "\n" + d.note : "");
                    float nh = bowlOpen == i ? Ui.TextH(nx, w - 20, 11) + 4 : 0;
                    float h = Mathf.Max(48, 22 + sh + 8) + nh;
                    var rr = new Rect(x, y, w, h);
                    Ui.Box(rr, new Color(.12f, .08f, .05f, .95f), ok ? Ui.Gold : Ui.Hex("#5a4630"), 1f);
                    Ui.Text(new Rect(rr.x + 10, rr.y + 4, tw, 20), head, 14, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(rr.x + 10, rr.y + 24, tw, sh), sub, 11, Ui.Hex("#d8c4a6"), TextAnchor.UpperLeft, true);
                    if (nh > 0) Ui.Text(new Rect(rr.x + 10, rr.y + h - nh - 2, w - 20, nh), nx, 11, Ui.Hex("#f0dcc0"), TextAnchor.UpperLeft, true);
                    var br = new Rect(rr.xMax - 118, rr.y + 6, 110, 36);
                    if (ok) { if (Ui.Button(br, "材料を出す", 13, true)) BowlPut(d); }
                    else { Ui.Box(br, new Color(0, 0, 0, .2f), Ui.Hex("#5a4630"), 1f); Ui.Text(br, "材料を出す", 12, Ui.Muted, TextAnchor.MiddleCenter, false); }
                    if (GUI.Button(new Rect(rr.x, rr.y, tw + 10, h), GUIContent.none, GUIStyle.none)) bowlOpen = bowlOpen == i ? -1 : i;
                    y += h + 5;
                }
                return y - r.y;
            });
        }
        /// <summary>今のボウルの様子：一行目とヒント</summary>
        (string line, string hint) BowlStatus()
        {
            var rg = RiceGuide("bowl"); if (rg != null) return rg.Value;
            var B = State.S.bowl;
            if (B.pieces.Count == 0 && B.pool.w <= 0) return ("ボウルは空です", "「ボウルでできるもの」から材料を出すか、まな板から「移す」の「ボウル」で入れよう");
            bool egg = B.pieces.Any(p => p.ing == "egg" && p.form == "egg");
            if (B.pieces.Any(p => p.ing == "kome") && B.pool.w > 1) return ("米をといでいます", "ぐるぐるなぞってとごう。とげたら鍋に移して炊こう");
            var mix = B.pieces.FirstOrDefault(p => p.look == "mix" && !p.shaped);
            if (mix == null && B.pieces.Any(p => p.hist.TryGetValue("mix", out var hm) && hm > .5)) return ("具を混ぜ合わせました", "具は形のまま混ざります。液やペースト（卵・マヨネーズなど）が多いときだけ、なじんで1つになるよ");
            if (mix == null) return ("まだ混ぜていません", egg ? "卵は下になぞると割れるよ。割ったら、ぐるぐるなぞって混ぜよう" : "ぐるぐるなぞると混ざるよ");
            double G(string k) => mix.comp.TryGetValue(k, out var v) ? v : 0;
            string Bar(double v) { int n = Math.Min(5, (int)Math.Floor(Math.Max(0, Math.Min(1, v)) * 5 + 1e-9)); return new string('■', n) + new string('□', 5 - n); }
            string nm = Kitchen.PieceName(mix); double W = mix.w, uni = mix.uni;
            bool whip = G("cream") / W > .5, dough = Cook.IsDough(mix);
            double air = Math.Min(1, mix.air / .55), el = Math.Min(1, mix.elastic / 1.2);
            string line, how;
            if (egg) { line = $"{nm}：混ざり具合 {Bar(uni)}"; how = "卵は下になぞると割れるよ"; }
            else if (uni < .85) { line = $"{nm}：混ざり具合 {Bar(uni)}"; how = "ぐるぐるなぞって、もう少し混ぜよう"; }
            else if (whip && air < 1) { line = $"{nm}：泡立て {Bar(air)}"; how = "速くぐるぐるなぞると泡立つよ"; }
            else if (dough && el < 1) { line = $"{nm}：こね {Bar(el)}"; how = "左右に往復してなぞると、こねられるよ"; }
            else { line = $"{nm}：できた！"; how = null; }
            var nx = new List<string>();
            if (whip && air >= 1) nx.Add("絞ったり、ケーキに使えるよ");
            if (nm == "卵液" && G("milk") <= 0) nx.Add("牛乳と砂糖を入れると、プリン液になるよ");
            if (nm == "卵液" && G("flour") + G("bflour") <= 0) nx.Add("小麦粉と砂糖を入れると、ケーキ生地になるよ");
            if (nm == "ひき肉だね") nx.Add("みじん切りの玉ねぎを入れると、ハンバーグだねになるよ");
            double fl = G("flour") + G("bflour"); if (fl > 0 && fl / W <= .22) nx.Add("粉をもっと入れると、生地になるよ");
            if (nm == "パン生地") nx.Add("こねられた！ このまま置いておくと発酵するよ");
            if (nm.EndsWith("のミックス")) nx.Add("「ボウルでできるもの」で、何を入れると何になるか見られるよ");
            return (line, how ?? nx.FirstOrDefault() ?? "「移す」の「フライパン」「移す」の「オーブン」などへ移そう");
        }
        readonly HashSet<string> bowlTold = new HashSet<string>();
        /// <summary>ボウルの上に今の様子を出し、できたら次の手順を知らせる。使った高さを返す</summary>
        float BowlStatusGUI(float x, float y, float w)
        {
            var (line, hint) = BowlStatus();
            if (line.EndsWith("は空です")) hint = ""; else hint = (hint ?? "").Split('／')[0];
            float hh = hint == "" ? 0 : Ui.TextH(hint, w - 160, 12), h = 26 + hh + 6;
            Ui.Text(new Rect(x, y, w - 156, 24), line, 14, Ui.Hex("#ffd27a"), TextAnchor.MiddleLeft, false);
            if (hint != "") Ui.Text(new Rect(x, y + 24, w - 156, hh), hint, 12, Ui.Hex("#f0dcc0"), TextAnchor.UpperLeft, true);
            if (Ui.Button(new Rect(x + w - 150, y + 2, 150, 36), "ボウルでできるもの", 12, true)) BowlGuideSheet();
            var mix = State.S.bowl.pieces.FirstOrDefault(p => p.look == "mix" && !p.shaped);
            if (mix != null && Event.current.type == EventType.Repaint)
            {
                string nm = Kitchen.PieceName(mix); var d = BowlDefs.FirstOrDefault(b => b.name == nm);
                bool ready = mix.uni >= .85 && (nm != "ホイップクリーム" || mix.air > .55);
                if (d != null && ready && bowlTold.Add(mix.id + ":" + nm)) { Toast($"{nm}ができた！ {d.next}"); Snd.P("ding"); }
            }
            return Mathf.Max(h, 42);
        }
    }
}
