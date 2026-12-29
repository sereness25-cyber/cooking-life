// 部位研究・解体の画面（ブラウザ版 parts.js の renderResearch・renderButcher・butcherResult・staffButcher・ageModal・appraiseModal・analyzeModal と在庫のボタン）
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace CookingLife
{
    public partial class App
    {
        int btUid; string btFrom = "inv"; readonly HashSet<string> btSel = new HashSet<string>(); int btSelUid;
        string rsTab = "parts", rsSp = "beef"; int cmpA, cmpB = 1;

        void OpenButcher(int uid, string from) { btUid = uid; btFrom = from; btSel.Clear(); btSelUid = uid; Go("butcher"); }

        /// <summary>在庫の詳細に出す、部位まわりの情報とボタン（ブラウザ版 invRow の上書き）。高さを返す</summary>
        float LotPartsUI(float x, float y0, float w, Lot l)
        {
            var S = State.S; var I = Db.I(l.id); if (l.dish != null || I == null) return 0; float y = y0;
            var info = new List<string>();
            if (l.rem != null) info.Add($"未解体の残り {Math.Round(Parts.RemWeight(l.rem))}g（取得済み：{(l.rem.taken.Count > 0 ? string.Join("・", l.rem.taken.Select(Parts.PartLabel)) : "なし")}）");
            if (l.ind != null) info.Add("個体：" + Parts.IndText(l.ind));
            if (info.Count > 0) { string t = string.Join("\n", info); float h = Ui.TextH(t, w, 12) + 4; Ui.Text(new Rect(x, y, w, h), t, 12, Ui.Muted); y += h + 4; }
            var acts = new List<(string label, Action a, bool primary)>();
            if (I.anat != null) acts.Add((l.rem != null ? "続きを解体" : "解体する", () => { CloseSheet(); OpenButcher(l.uid, "inv"); }, true));
            if (Parts.Subp.TryGetValue(l.id, out var subs)) foreach (var (c, _) in subs) if (l.subTaken == null || !l.subTaken.Contains(c)) { var cc = c; acts.Add(($"{Db.I(c).name.TrimStart('牛').Replace("大トロ", "")}を取る", () => { var m = Parts.SubSplit(S, l.uid, cc); State.Save(); if (m != null) Toast(m); }, false)); }
            if (Parts.LotPart(l) != null) acts.Add(("鑑定", () => AppraiseSheet(l), false));
            if (l.age != null) acts.Add(($"熟成{l.age.days}/{l.age.plan}日", () => AgeSheet(l), false));
            else if (Parts.Ageable(l).Count > 0) acts.Add(("熟成", () => AgeSheet(l), false));
            if (acts.Count == 0) return y - y0;
            float bw = (w - 8) / 2;
            for (int i = 0; i < acts.Count; i++) if (Ui.Button(new Rect(x + (i % 2) * (bw + 8), y + (i / 2) * 50, bw, 44), acts[i].label, FitFont(acts[i].label, bw - 8, 15), acts[i].primary)) acts[i].a();
            y += (acts.Count + 1) / 2 * 50 + 6;
            return y - y0;
        }

        void ButcherGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            var l = S.inv.FirstOrDefault(x => x.uid == btUid);
            float top = TopBar("解体");
            if (l == null || Db.I(l.id)?.anat == null)
            {
                Ui.Text(new Rect(16, top + 20, Ui.W - 32, 80), "解体できる丸ごと・ブロック食材がありません。精肉店・鮮魚店で購入しましょう。", 14, Ui.Muted);
                if (Ui.Button(new Rect(16, top + 110, Ui.W - 32, 48), "戻る", 15)) Go(btFrom);
                return;
            }
            var I = Db.I(l.id);
            if (I.license != null && !S.tools.Contains(I.license))
            {
                Ui.Text(new Rect(16, top + 20, Ui.W - 32, 80), $"{I.name}\nふぐをさばくには「ふぐ処理師免許」が必要です（「調理器具・設備」でとれます）。", 14, Ui.Hot);
                if (Ui.Button(new Rect(16, top + 110, Ui.W - 32, 48), "戻る", 15)) Go(btFrom);
                return;
            }
            if (btSelUid != l.uid) { btSel.Clear(); btSelUid = l.uid; }
            var st = Parts.LotState(l); var ind = l.ind; foreach (var k in btSel.ToList()) if (!(st.parts.TryGetValue(k, out var v0) && v0 > 0)) btSel.Remove(k);
            var sk = Parts.Skill(S); double loss = Parts.LossRate(sk), wt = Parts.RemWeight(st);
            var keys = st.parts.Where(kv => kv.Value > .5).Select(kv => kv.Key).ToList();
            var meatK = keys.Where(Parts.IsMeatKey).OrderByDescending(k => st.parts[k]).ToList(); var bypK = keys.Where(k => !Parts.IsMeatKey(k) && !Parts.IsWasteKey(k)).ToList(); var wasteK = keys.Where(Parts.IsWasteKey).ToList();
            double Est(string k) => Math.Round(st.parts[k] * (Parts.IsMeatKey(k) ? 1 - loss : 1), MidpointRounding.AwayFromZero);
            double selG = btSel.Sum(Est); int mins = btSel.Count > 0 ? Parts.Minutes(st, btSel, sk) : 0;
            float footH = 112;
            Scroll(new Rect(0, top, Ui.W, Ui.H - top - footH), () =>
            {
                float x = 10, w = Ui.W - 20, y = 6;
                IngIcon(new Rect(x, y, 84, 84), l.id);
                string head = $"<b>{I.name}</b>" + (l.rem != null ? "  <color=#f2b552>未解体の残り</color>" : "");
                Ui.Text(new Rect(x + 94, y, w - 94, 44), head, 16, Ui.Ink);
                string sub = (ind != null ? Parts.IndText(ind) + "\n" : "") + $"重量 {Math.Round(wt):N0}g" + (l.rem != null ? $"（元 {Math.Round(st.start):N0}g）" : "") + $"・品質<color=#f2b552>{Stars(l.q)}</color>・鮮度{Math.Round(l.fresh)}" + (l.rem == null && l.amt > 1 ? $"・在庫{l.amt}{I.unit}（1つずつ解体）" : "");
                float sh = Ui.TextH(sub, w - 94, 12) + 4; Ui.Text(new Rect(x + 94, y + 44, w - 94, sh), sub, 12, Ui.Muted);
                y += Mathf.Max(90, 48 + sh) + 4;
                if (st.taken.Count > 0) { string t = "取得済み：" + string.Join("・", st.taken.Select(Parts.PartLabel)); float th = Ui.TextH(t, w, 12) + 4; Ui.Text(new Rect(x, y, w, th), t, 12, Ui.Muted); y += th + 4; }
                float b3 = (w - 12) / 3;
                if (Ui.Button(new Rect(x, y, b3, 40), "肉・身を全部", 13)) { btSel.Clear(); foreach (var k in meatK) btSel.Add(k); }
                if (Ui.Button(new Rect(x + b3 + 6, y, b3, 40), "副産物も全部", 13)) { btSel.Clear(); foreach (var k in meatK.Concat(bypK)) btSel.Add(k); }
                if (Ui.Button(new Rect(x + (b3 + 6) * 2, y, b3, 40), "選択を外す", 13)) btSel.Clear();
                y += 48;
                void Row(string k)
                {
                    var pd = Parts.PartOf(k); bool on = btSel.Contains(k); var r = new Rect(x, y, w, 58);
                    Ui.Box(r, on ? Ui.Hex("#3a2a14") : Ui.Hex("#2a1c12"), on ? Ui.Accent : CardLine, on ? 2 : 1.2f);
                    Ui.Box(new Rect(r.x + 8, r.y + 18, 22, 22), on ? Ui.Accent : Ui.Hex("#1a110a"), Ui.Gold, 1.5f); if (on) Ui.Text(new Rect(r.x + 8, r.y + 18, 22, 22), "✓", 15, Ui.Bg, TextAnchor.MiddleCenter, false, false);
                    if (Db.I(k) != null) IngIcon(new Rect(r.x + 38, r.y + 8, 42, 42), k); else Ui.Fill(new Rect(r.x + 38, r.y + 8, 42, 42), Ui.Hex("#3a2a1d"));
                    string nm = pd?.lb ?? Parts.PartLabel(k);
                    string sb = Parts.PartLabel(k) + (pd != null && Parts.IsMeatKey(k) ? $"・脂{Math.Round(pd.fat * 100 * (ind != null ? ind.fatMul : 1))}%・{Parts.SuitOf(pd)}" : "") + (Parts.Subp.TryGetValue(k, out var sp) ? "・後で" + string.Join("・", sp.Select(d => Db.I(d.child)?.name.TrimStart('牛').Replace("大トロ", ""))) + "に分けられる" : "");
                    Ui.Text(new Rect(r.x + 88, r.y + 4, w - 180, 24), nm, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 88, r.y + 28, w - 180, 26), sb, 11, Ui.Muted, TextAnchor.UpperLeft, true);
                    Ui.Text(new Rect(r.xMax - 92, r.y, 84, 58), $"{Est(k):N0}g", 15, Ui.Gold2, TextAnchor.MiddleRight, false);
                    if (Ui.Hit(r)) { if (on) btSel.Remove(k); else btSel.Add(k); }
                    y += 62;
                }
                Ui.Text(new Rect(x, y, w, 26), "取り出す部位", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                if (meatK.Count == 0) { Ui.Text(new Rect(x, y, w, 24), "取れる部位は残っていません", 13, Ui.Muted); y += 28; }
                foreach (var k in meatK) Row(k);
                if (bypK.Count > 0) { Ui.Text(new Rect(x, y, w, 26), "副産物（だし・脂など）", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30; foreach (var k in bypK) Row(k); }
                if (wasteK.Count > 0) { string t = "最初の解体で自動的に取り除くもの：" + string.Join("・", wasteK.Select(k => $"{Parts.PartLabel(k)} 約{Math.Round(st.parts[k])}g")); float th = Ui.TextH(t, w, 12) + 4; Ui.Text(new Rect(x, y, w, th), t, 12, Ui.Muted); y += th + 4; }
                return y + 20;
            });
            // 下の帯
            var fr = new Rect(0, Ui.H - footH, Ui.W, footH); Ui.Fill(fr, Ui.Bg2); Ui.Fill(new Rect(0, fr.y, Ui.W, 1), Ui.Gold);
            Ui.Text(new Rect(10, fr.y + 4, Ui.W - 20, 20), $"選択 {btSel.Count}部位・かかる時間 約{mins}分・むだになる量 約{Math.Round(loss * 100)}%", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
            Ui.Text(new Rect(10, fr.y + 22, Ui.W - 20, 26), $"取得予定 {selG:N0}g", 17, Ui.Gold2, TextAnchor.MiddleLeft, false);
            float bw2 = S.staff.Count > 0 ? (Ui.W - 30) / 2 : Ui.W - 20;
            if (S.staff.Count > 0 && Ui.Button(new Rect(10, fr.y + 54, bw2, 50), "スタッフに任せる", 15)) StaffButcherSheet(l, btSel.Count > 0 ? btSel.ToList() : meatK.Concat(bypK).ToList());
            if (Ui.Button(new Rect(Ui.W - 10 - bw2, fr.y + 54, bw2, 50), "解体する", 17, true, btSel.Count > 0))
            {
                var (err, rec, msgs) = Parts.AutoButcher(S, l.uid, btSel.ToList());
                if (err != null) Toast(err); else { btSel.Clear(); State.Save(); if (msgs.Count > 0) Toast(string.Join("\n", msgs)); ButcherResult(rec); }
            }
        }

        void ButcherResult(ButchRec rec)
        {
            Sheet("解体完了", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 28), rec.item, 17, Ui.Ink, TextAnchor.MiddleLeft, false); y += 30;
                Ui.Text(new Rect(x, y, w, 20), $"{rec.who}・作業 {rec.mins}分", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 26;
                int got = rec.outs.Sum(o => o.g); float tot = Mathf.Max(1, rec.total);
                var rows = new (string n, float v, string t, Color c)[] { ("解体した量", 1, $"{rec.target + (rec.total - rec.target - rec.remain)}g", Ui.Gold), ("取得", (float)rec.yield / 100, $"{got}g", Ui.Gold), ("廃棄・端材", Mathf.Min(1, rec.waste / tot), $"{rec.waste}g", Ui.Hot), ("未解体の残り", rec.remain / tot, $"{rec.remain}g", Ui.Hex("#88bbff")) };
                foreach (var (n, v, t, c) in rows)
                {
                    Ui.Text(new Rect(x, y, 110, 24), n, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                    var bar = new Rect(x + 112, y + 8, w - 112 - 76, 9); Ui.Fill(bar, Ui.Hex("#3a2a1d")); Ui.Fill(new Rect(bar.x, bar.y, bar.width * Mathf.Clamp01(v), bar.height), c);
                    Ui.Text(new Rect(x + w - 72, y, 72, 24), t, 13, Ui.Gold2, TextAnchor.MiddleRight, false); y += 28;
                }
                Ui.Text(new Rect(x, y, w, 34), $"歩留まり <size=22><b>{rec.yield}%</b></size>" + (rec.toxic > 0 ? $"　<color=#e45a3d>有毒部位 {rec.toxic}g は施錠容器で廃棄</color>" : ""), 14, Ui.Ink, TextAnchor.MiddleLeft, false); y += 38;
                foreach (var (n, g, t) in rec.outs)
                {
                    Ui.Text(new Rect(x + 4, y, w - 150, 24), n, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w - 150, y, 70, 24), t == "byp" ? "副産物" : "部位", 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(x + w - 76, y, 72, 24), $"{g}g", 13, Ui.Gold2, TextAnchor.MiddleRight, false);
                    Ui.Fill(new Rect(x, y + 24, w, 1), new Color(1, 1, 1, .08f)); y += 26;
                }
                y += 6;
                string note = "冷蔵庫に自動でしまいました（どの個体のどの部位かもわかります）。" + (rec.remain > 0 ? "残りは「未解体の残り」として保存しています。" : "");
                float nh = Ui.TextH(note, w, 12) + 4; Ui.Text(new Rect(x, y, w, nh), note, 12, Ui.Muted); y += nh + 8;
                if (Ui.Button(new Rect(x, y, w, 48), rec.remain > 0 ? "続けて解体" : "OK", 16, true))
                { CloseSheet(); if (rec.remUid != 0) { btUid = rec.remUid; btSel.Clear(); btSelUid = rec.remUid; } else Go(btFrom); }
                return y + 56;
            });
        }

        void StaffButcherSheet(Lot l, List<string> keys)
        {
            Sheet("スタッフに解体を任せる", a =>
            {
                var S = State.S; float x = a.x, w = a.width, y = 0;
                string t = $"{keys.Count}部位を自動でさばきます。腕前によって、かかる時間とむだになる量が変わります。スタッフは疲れがたまります。";
                float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 6;
                foreach (var s in S.staff.ToList())
                {
                    int kn = s.sk.TryGetValue("knife", out var kv) ? kv : 1;
                    y += ItemRow(x, y, w, s.name, $"包丁{kn}・解体経験{Math.Round(s.kaitai)}・疲労{Math.Round(s.fatigue)}", br => Ui.Button(br, "任せる", 14, true, s.fatigue <= 80) && Do(() =>
                    {
                        var sk = (kn, (int)Math.Max(1, Math.Min(10, Math.Floor(s.kaitai / 10) + 1)));
                        var (err, rec, _) = Parts.AutoButcher(S, l.uid, keys, s.name, sk); CloseSheet(); if (err != null) { Toast(err); return; }
                        s.fatigue += 10 + keys.Count * 3; s.kaitai += 2 + keys.Count; State.Save(); btSel.Clear(); ButcherResult(rec);
                    }));
                }
                if (Ui.Button(new Rect(x, y, w, 46), "やめる", 15)) CloseSheet();
                return y + 54;
            });
        }

        void AgeSheet(Lot l)
        {
            var S = State.S; var I = Db.I(l.id);
            if (l.age != null)
            {
                var T = Parts.AgeTs[l.age.type];
                Sheet($"{I.name}：{T.name} {l.age.days}日目", a =>
                {
                    float x = a.x, w = a.width, y = 0;
                    string t = $"予定 {l.age.plan}日・目減り {Math.Round(l.age.lost)}g・鮮度 {Math.Round(l.fresh)}" + (l.age.spoiled ? "・<color=#e45a3d>異臭・カビあり</color>" : "") + "\n" + T.note;
                    float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Ink); y += th + 10;
                    float bw = (w - 8) / 2;
                    if (Ui.Button(new Rect(x, y, bw, 48), "閉じる", 15)) CloseSheet();
                    if (Ui.Button(new Rect(x + bw + 8, y, bw, 48), "熟成を終えてトリミング", FitFont("熟成を終えてトリミング", bw - 8, 15), true))
                    { CloseSheet(); var (_, msgs) = Parts.FinishAge(S, l); State.Save(); Toast(string.Join("\n", msgs)); }
                    return y + 56;
                });
                return;
            }
            var opts = Parts.Ageable(l);
            Sheet($"{I.name}を熟成させる", a =>
            {
                float x = a.x, w = a.width, y = 0;
                string t = $"{Math.Round(l.amt)}g を冷蔵で熟成させます。一日を終えるたびに進みます。予定の1.5倍より長く置くと、傷むことがあります。";
                float th = Ui.TextH(t, w, 13) + 4; Ui.Text(new Rect(x, y, w, th), t, 13, Ui.Muted); y += th + 8;
                foreach (var k in opts)
                {
                    var T = Parts.AgeTs[k]; bool ok = T.need == null || S.tools.Contains(T.need);
                    string note = T.note + (ok ? "" : $"（要：{Db.Gears.FirstOrDefault(g => g.id == T.need)?.name ?? T.need}）");
                    float nh = Ui.TextH(note, w - 20, 12) + 4; var r = new Rect(x, y, w, 36 + nh + 48); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 6, w - 20, 26), T.name, 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 32, w - 20, nh), note, 12, Ui.Muted);
                    float dw = (w - 20 - (T.days.Length - 1) * 6) / T.days.Length;
                    for (int i = 0; i < T.days.Length; i++)
                    {
                        int d = T.days[i]; string kk = k;
                        if (Ui.Button(new Rect(r.x + 10 + i * (dw + 6), r.yMax - 46, dw, 40), $"{d}日", 14, false, ok)) { Parts.StartAge(l, kk, d); CloseSheet(); State.Save(); Toast($"{Parts.AgeTs[kk].name}を開始（{d}日予定）"); }
                    }
                    y += r.height + 8;
                }
                if (Ui.Button(new Rect(x, y, w, 46), "やめる", 15)) CloseSheet();
                return y + 54;
            });
        }

        void AppraiseSheet(Lot l)
        {
            var S = State.S; var I = Db.I(l.id); var (ap, err, m) = Parts.Appraise(S, l); State.Save(); if (m != null) Toast(m);
            Sheet($"目利き・鑑定（Lv{S.SpecLv("kantei")}）", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 26), I.name, 16, Ui.Ink, TextAnchor.MiddleLeft, false); y += 28;
                if (l.ind != null) { Ui.Text(new Rect(x, y, w, 20), $"個体 {l.ind.no}・{l.ind.breed} {l.ind.grade}・{l.ind.origin}産", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 24; }
                foreach (var (n, v) in new[] { ("見た目", ap.look), ("匂い", ap.smell), ("触感", ap.touch), ("見立て", ap.use) })
                {
                    float vh = Ui.TextH(v, w - 20, 13) + 4; var r = new Rect(x, y, w, 30 + vh); Ui.Box(r, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                    Ui.Text(new Rect(r.x + 10, r.y + 4, w - 20, 22), n, 14, Ui.Gold2, TextAnchor.MiddleLeft, false);
                    Ui.Text(new Rect(r.x + 10, r.y + 26, w - 20, vh), v, 13, Ui.Ink); y += r.height + 6;
                }
                string est = $"見立て：脂肪 約{Math.Round(ap.fat * 100)}%・柔らかさ {Stars((int)Math.Max(1, Math.Min(5, Math.Round(ap.ten * 5, MidpointRounding.AwayFromZero))))}・鮮度 約{Math.Round(ap.fr)}（ずれ ±{Math.Round(err * 50)}%）";
                float eh = Ui.TextH(est, w, 12) + 4; Ui.Text(new Rect(x, y, w, eh), est, 12, Ui.Muted); y += eh + 8;
                float bw = (w - 8) / 2;
                if (Ui.Button(new Rect(x, y, bw, 48), $"科学分析へ（{State.Yen(500)}）", 14, false, S.tools.Contains("analyzer"))) AnalyzeSheet(l);
                if (Ui.Button(new Rect(x + bw + 8, y, bw, 48), "閉じる", 15, true)) CloseSheet();
                return y + 56;
            });
        }

        void AnalyzeSheet(Lot l)
        {
            var S = State.S; var I = Db.I(l.id); var (err, res, m) = Parts.Analyze(S, l); if (err != null) { Toast(err); return; }
            State.Save(); if (m != null) Toast(m);
            var rows = new List<(string, string)> { ("脂肪", res.fat + "%"), ("水分", res.water + "%"), ("たんぱく質", res.protein + "%"), ("コラーゲン", res.coll + "%"), ("硬さ", res.shear + " N"), ("グルタミン酸", res.glu + " mg/100g"), ("イノシン酸", res.imp + " mg/100g"), ("pH", res.ph.ToString()) };
            if (res.kval.HasValue) rows.Add(("鮮度の数値（低いほど新鮮）", res.kval + "%")); rows.Add(("繊維の強さ", Math.Round(res.grain * 100) + "%"));
            Sheet("科学分析レポート", a =>
            {
                float x = a.x, w = a.width, y = 0;
                Ui.Text(new Rect(x, y, w, 26), I.name, 16, Ui.Ink, TextAnchor.MiddleLeft, false); y += 30;
                foreach (var (n, v) in rows) { Ui.Text(new Rect(x + 4, y, w - 140, 26), n, 14, Ui.Ink, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(x + w - 150, y, 146, 26), v, 14, Ui.Gold2, TextAnchor.MiddleRight, false); Ui.Fill(new Rect(x, y + 26, w, 1), new Color(1, 1, 1, .08f)); y += 28; }
                Ui.Text(new Rect(x, y + 4, w, 20), "研究ノートの「部位比較」に記録しました。", 12, Ui.Muted, TextAnchor.MiddleLeft, false); y += 30;
                if (Ui.Button(new Rect(x, y, w, 48), "閉じる", 15, true)) CloseSheet();
                return y + 56;
            });
        }

        void ResearchGUI()
        {
            var S = State.S; if (S == null) { Go("title"); return; }
            float top = TopBar("部位研究・解体"), x = 10, w = Ui.W - 20;
            Ui.Text(new Rect(x, top + 2, w, 20), $"研究ノート・解体Lv{S.SpecLv("kaitai")}・目利きLv{S.SpecLv("kantei")}{(S.tools.Contains("license_fugu") ? "・ふぐ免許" : "")}", 12, Ui.Gold2, TextAnchor.MiddleLeft, false);
            var tabs = new[] { ("parts", "部位比較"), ("butcher", "解体する"), ("blog", "解体記録"), ("dish", "料理×部位"), ("aging", "熟成") };
            float tw = (w - 4 * 4) / 5;
            for (int i = 0; i < tabs.Length; i++) if (Tab(new Rect(x + i * (tw + 4), top + 26, tw, 38), tabs[i].Item2, rsTab == tabs[i].Item1, FitFont(tabs[i].Item2, tw - 4, 13))) { rsTab = tabs[i].Item1; scroll.y = 0; }
            float y0 = top + 70; var R = S.research;
            Scroll(new Rect(0, y0, Ui.W, Ui.H - y0), () =>
            {
                float y = 4;
                float Para(string t, int size = 12, Color? c = null) { float h = Ui.TextH(t, w, size) + 4; Ui.Text(new Rect(x, y, w, h), t, size, c ?? Ui.Muted); y += h + 6; return h; }
                if (rsTab == "parts")
                {
                    float bx = x;
                    foreach (var (k, n) in Parts.RsSp) { float bw = Mathf.Max(52, n.Length * 13 + 18); if (bx + bw > x + w) { bx = x; y += 40; } if (Tab(new Rect(bx, y, bw, 34), n, rsSp == k, 12)) { rsSp = k; cmpA = 0; cmpB = 1; } bx += bw + 5; }
                    y += 42;
                    Para("冷蔵庫の部位を「鑑定」するとおおよその値が、「科学分析」すると正確な値がここに残ります。部位ごとのちがいを比べて、料理に活かそう。");
                    var list = Parts.Order.Where(id => Parts.Def[id].sp == rsSp).ToList();
                    foreach (var id in list)
                    {
                        var p = Parts.Def[id]; var I = Db.I(id); R.parts.TryGetValue(id, out var r); var lab = r?.lab; var est = r?.est;
                        string fat = lab != null ? $"{lab.fat}%" : est != null ? $"約{Math.Round(est[0] * 100)}%" : "?";
                        string ten = lab != null ? $"{lab.shear}N" : est != null ? Stars((int)Math.Max(1, Math.Min(5, Math.Round(est[1] * 5, MidpointRounding.AwayFromZero)))) : "?";
                        string col = lab != null ? $"{lab.coll}%" : est != null ? (est[2] > .5 ? "多い" : est[2] > .25 ? "中" : "少") : "?";
                        string um = lab != null ? $"{lab.glu + lab.imp}mg" : est != null ? "—" : "?";
                        string price = I != null && I.price > 0 ? State.Yen((int)Math.Round(I.price * 100.0 / (I.buyQty > 0 ? I.buyQty : 100), MidpointRounding.AwayFromZero)) : "—";
                        var rr = new Rect(x, y, w, 74); Ui.Box(rr, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                        if (I != null) IngIcon(new Rect(rr.x + 8, rr.y + 8, 40, 40), id); else Ui.Text(new Rect(rr.x + 8, rr.y + 8, 40, 40), "毒", 16, Ui.Hot, TextAnchor.MiddleCenter, false);
                        Ui.Text(new Rect(rr.x + 56, rr.y + 4, w - 160, 24), p.lb + (r == null ? "  <size=11><color=#b9a88f>未鑑定</color></size>" : ""), 15, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(rr.xMax - 104, rr.y + 4, 96, 24), price + "/100g", 11, Ui.Muted, TextAnchor.MiddleRight, false);
                        Ui.Text(new Rect(rr.x + 56, rr.y + 28, w - 64, 20), $"脂肪 {fat}・柔らかさ {ten}・コラーゲン {col}・うま味 {um}", 12, Ui.Gold2, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(rr.x + 56, rr.y + 48, w - 64, 20), "向く調理：" + Parts.SuitOf(p), 11, Ui.Muted, TextAnchor.MiddleLeft, false);
                        y += 80;
                    }
                    // 2部位を比べる
                    var cl = list.Where(id => Db.I(id) != null).ToList();
                    if (cl.Count >= 2)
                    {
                        y += 6; Ui.Text(new Rect(x, y, w, 28), "2部位を比べる", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                        cmpA = Mathf.Clamp(cmpA, 0, cl.Count - 1); cmpB = Mathf.Clamp(cmpB, 0, cl.Count - 1);
                        float hw = (w - 8) / 2;
                        for (int s = 0; s < 2; s++)
                        {
                            var rr = new Rect(x + s * (hw + 8), y, hw, 44); int idx = s == 0 ? cmpA : cmpB;
                            if (Ui.Button(new Rect(rr.x, rr.y, 40, 44), "＜", 15)) { if (s == 0) cmpA = (cmpA + cl.Count - 1) % cl.Count; else cmpB = (cmpB + cl.Count - 1) % cl.Count; }
                            if (Ui.Button(new Rect(rr.xMax - 40, rr.y, 40, 44), "＞", 15)) { if (s == 0) cmpA = (cmpA + 1) % cl.Count; else cmpB = (cmpB + 1) % cl.Count; }
                            string lb = Parts.Def[cl[idx]].lb; Ui.Text(new Rect(rr.x + 42, rr.y, hw - 84, 44), lb, FitFont(lb, hw - 84, 14), s == 0 ? Ui.Hex("#f2c063") : Ui.Hex("#8fb8ff"), TextAnchor.MiddleCenter, false);
                        }
                        y += 52;
                        var A = Parts.Def[cl[cmpA]]; var B = Parts.Def[cl[cmpB]];
                        bool Known(string id) => R.parts.TryGetValue(id, out var r) && (r.lab != null || r.est != null);
                        if (!Known(cl[cmpA]) || !Known(cl[cmpB])) Para("比較するには両方の部位を一度鑑定してください（冷蔵庫・在庫→鑑定）。");
                        else
                        {
                            var rows = new (string n, double a, double b, double mx, bool pct)[] { ("脂肪", A.fat * 100, B.fat * 100, 50, true), ("柔らかさ", A.tender, B.tender, 1, false), ("コラーゲン", A.coll, B.coll, 1, false), ("うま味", A.umami, B.umami, 1.6, false), ("繊維の強さ", A.grain, B.grain, 1, false) };
                            foreach (var (n, va, vb, mx, pct) in rows)
                            {
                                Ui.Text(new Rect(x, y, 90, 24), n, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                                float bw = w - 90 - 90; var bar = new Rect(x + 90, y + 7, bw, 10); Ui.Fill(bar, Ui.Hex("#3a2a1d"));
                                Ui.Fill(new Rect(bar.x, bar.y, bw / 2 * Mathf.Clamp01((float)(va / mx)), 10), Ui.Hex("#f2c063")); Ui.Fill(new Rect(bar.x + bw / 2 + 1, bar.y, bw / 2 * Mathf.Clamp01((float)(vb / mx)), 10), Ui.Hex("#8fb8ff"));
                                Ui.Text(new Rect(x + w - 88, y, 88, 24), pct ? $"{Math.Round(va)}/{Math.Round(vb)}%" : $"{Math.Round(va, 1)}/{Math.Round(vb, 1)}", 12, Ui.Gold2, TextAnchor.MiddleRight, false); y += 28;
                            }
                            Para($"<color=#f2c063>■</color> {A.lb}（{Parts.SuitOf(A)}）　<color=#8fb8ff>■</color> {B.lb}（{Parts.SuitOf(B)}）");
                        }
                    }
                }
                else if (rsTab == "butcher")
                {
                    Para("丸ごとやブロックで買って自分でさばくと、部位ごとに買うより安く、骨や脂も手に入ります。精肉店や鮮魚店で買えます。", 13);
                    var lots = S.inv.Where(l => Db.I(l.id)?.anat != null).ToList();
                    if (lots.Count == 0) Para("解体できる食材がありません", 13);
                    foreach (var l in lots)
                    {
                        var I = Db.I(l.id); var lu = l.uid;
                        y += ItemRow(x, y, w, I.name + (l.rem != null ? $"（残り{Math.Round(Parts.RemWeight(l.rem))}g）" : $" ×{Math.Round(l.amt)}"), (l.ind != null ? Parts.IndText(l.ind) + "・" : "") + $"約{I.unitW}g・鮮度{Math.Round(l.fresh)}",
                            br => Ui.Button(br, l.rem != null ? "続きを解体" : "解体する", 14, true) && Do(() => OpenButcher(lu, "research")));
                    }
                    y += 6; Ui.Text(new Rect(x, y, w, 28), "仕入れ候補", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                    foreach (var A in Parts.Anat.Values)
                    {
                        var I = Db.I(A.id); if (I == null) continue;
                        string shops = string.Join("/", I.shops.Select(s => Db.ShopOf(s)?.name ?? s));
                        string parts = string.Join("・", A.key.Values.Where(k => Parts.PartOf(k) != null && !Parts.PartOf(k).byp && !Parts.PartOf(k).toxic).Select(k => Parts.PartOf(k).lb).Distinct());
                        string sub = $"{A.w}g・{(shops.Length > 0 ? shops : "牧場・養殖場")}・{parts}" + (A.license != null && !S.tools.Contains(A.license) ? "・<color=#e45a3d>要免許</color>" : "");
                        float sh = Ui.TextH(sub, w - 160, 11) + 4; var rr = new Rect(x, y, w, Mathf.Max(56, 32 + sh)); Ui.Box(rr, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                        IngIcon(new Rect(rr.x + 8, rr.y + 8, 36, 36), A.id);
                        Ui.Text(new Rect(rr.x + 52, rr.y + 4, w - 150, 24), I.name, 13, Ui.Ink, TextAnchor.MiddleLeft, false);
                        Ui.Text(new Rect(rr.x + 52, rr.y + 28, w - 160, sh), sub, 11, Ui.Muted);
                        Ui.Text(new Rect(rr.xMax - 96, rr.y + 4, 88, 24), State.Yen(I.price), 14, Ui.Gold2, TextAnchor.MiddleRight, false);
                        y += rr.height + 6;
                    }
                }
                else if (rsTab == "blog")
                {
                    if (R.butchery.Count == 0) Para("まだ解体していません。", 13);
                    foreach (var r in R.butchery)
                    {
                        string t1 = $"{r.day}日目　{r.item}　<color={(r.yield > 70 ? "#7cc483" : r.yield > 55 ? "#f2b552" : "#e45a3d")}>歩留まり {r.yield}%</color>";
                        string t2 = $"{r.who}・{r.mins}分・{r.total}g → 取得{r.meat}g" + (r.remain > 0 ? $"／残り{r.remain}g" : "") + $"／廃棄{r.waste}g" + (r.toxic > 0 ? $"／有毒{r.toxic}g" : "") + (r.ind != null ? $"・{r.ind.breed} {r.ind.grade}" : "") + "\n" + string.Join("、", r.outs.Select(o => $"{o.n} {o.g}g"));
                        float h2 = Ui.TextH(t2, w - 20, 12) + 4; var rr = new Rect(x, y, w, 34 + h2); Ui.Box(rr, Ui.Hex("#2a1c12"), CardLine, 1.2f);
                        Ui.Text(new Rect(rr.x + 10, rr.y + 4, w - 20, 26), t1, 14, Ui.Ink, TextAnchor.MiddleLeft, false); Ui.Text(new Rect(rr.x + 10, rr.y + 30, w - 20, h2), t2, 12, Ui.Muted);
                        y += rr.height + 6;
                    }
                }
                else if (rsTab == "dish")
                {
                    var by = R.dishes.GroupBy(d => d.name).ToList();
                    if (by.Count == 0) Para("部位を使った料理を完成させると、ここに記録されます。", 13);
                    else Para("同じ料理を部位を変えて作ると、どの部位が向いているか比べられます。", 13);
                    foreach (var g in by)
                    {
                        var L = g.ToList(); var best = L.Aggregate((a, b) => b.total > a.total ? b : a);
                        Ui.Text(new Rect(x, y, w, 28), $"{g.Key}  <size=12><color=#b9a88f>{L.Count}回・最高{best.total}点</color></size>", 16, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 30;
                        foreach (var d in L.Take(8))
                        {
                            var rr = new Rect(x, y, w, 46); Ui.Box(rr, d == best ? new Color(.95f, .75f, .39f, .12f) : Ui.Hex("#2a1c12"), CardLine, 1f);
                            Ui.Text(new Rect(rr.x + 8, rr.y + 2, w - 170, 22), $"{d.day}日目", 12, Ui.Muted, TextAnchor.MiddleLeft, false);
                            Ui.Text(new Rect(rr.x + 8, rr.y + 22, w - 170, 22), string.IsNullOrEmpty(d.parts) ? "—" : d.parts, 11, Ui.Ink, TextAnchor.MiddleLeft, false);
                            Ui.Text(new Rect(rr.xMax - 160, rr.y, 152, 46), $"総合 {d.total}・食感 {d.tex}・味 {d.taste}", 11, Ui.Gold2, TextAnchor.MiddleRight, false);
                            y += 50;
                        }
                        y += 6;
                    }
                }
                else
                {
                    Ui.Text(new Rect(x, y, w, 28), "熟成中", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                    var lots = S.inv.Where(l => l.age != null).ToList();
                    if (lots.Count == 0) Para("熟成中の食材はありません（冷蔵庫の食材の「熟成」から開始）", 13);
                    foreach (var l in lots)
                    {
                        var ll = l;
                        y += ItemRow(x, y, w, $"{Db.I(l.id).name}", $"{Parts.AgeTs[l.age.type].name}・{l.age.days}/{l.age.plan}日・{Math.Round(l.amt)}g（目減り{Math.Round(l.age.lost)}g）" + (l.age.spoiled ? "・<color=#e45a3d>異常あり</color>" : ""), br => Ui.Button(br, "確認", 14) && Do(() => AgeSheet(ll)));
                    }
                    y += 6; Ui.Text(new Rect(x, y, w, 28), "熟成記録", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                    if (R.aging.Count == 0) Para("まだ記録がありません", 13);
                    foreach (var a in R.aging) Para($"{a.day}日目　{a.name}{(a.spoiled ? "　<color=#e45a3d>失敗</color>" : "")}\n{a.type}{a.days}日・{a.start}g → {a.outG}g（目減り{a.lost}g・トリミング{a.trim}g）", 13, Ui.Ink);
                    y += 6; Ui.Text(new Rect(x, y, w, 28), "ひき肉・すり身の配合記録", 17, Ui.Gold2, TextAnchor.MiddleLeft, false); y += 32;
                    if (R.minces.Count == 0) Para("キッチンのまな板で肉を選んで「ひき肉にする」と記録されます", 13);
                    foreach (var m in R.minces) Para($"{m.day}日目　{m.name}\n{m.g}g・脂肪約{m.fat}%・ロス{m.loss}g", 13, Ui.Ink);
                }
                return y + 20;
            });
        }
    }
}
