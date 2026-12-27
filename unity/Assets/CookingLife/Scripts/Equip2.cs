// 料理を速く・楽にする機材（ブラウザ版 equip2.js）：コンロの火力・フードプロセッサー・皮むき機・保温ランプ（数値は仮）
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static class Equip2
    {
        /// <summary>コンロの火力（Lv1 で 1.3倍、Lv2 で 1.6倍の速さで温まる）</summary>
        public static double StoveMul() => 1 + (State.S != null ? State.S.facStove : 0) * .3;
        public static bool Has(string id) => State.S != null && State.S.layoutOwned.Contains(id);
        public static bool CanProc(Piece p) => Kitchen.EzKind(p) != null || p.ezG != null;

        /// <summary>フードプロセッサー：なぞる回数ぶん自動で切る（縦＝みじん切り・角切り、横＝薄切り）。包丁は減らない</summary>
        public static string Proc(List<Piece> sel, string dir)
        {
            var S = State.S; var B = Kitchen.Board; double sharp0 = S.sharp; var names = new List<string>();
            foreach (var p0 in sel.Where(CanProc).ToList())
            {
                if (!B.Contains(p0)) continue;
                var cur = p0;
                for (int i = 0; i < 4; i++)
                {
                    string k = cur.ezK ?? Kitchen.EzKind(cur); if (k == null) break;
                    bool same = cur.ezG != null && (cur.ezD ?? "v") == dir; if (cur.ezG != null && !same) break;
                    int n = same ? cur.ezN : 0, max = dir == "h" ? 1 : k == "veg" ? 2 : 3; if (n >= max) break;
                    var (made, _) = Kitchen.EzStep(cur, dir); if (made == null) break;
                    var nx = B.FirstOrDefault(q => q.ezG != null && q.ezN == n + 1 && q.ing == p0.ing && (q.ezD ?? "v") == dir); if (nx == null) break; cur = nx;
                }
                if (cur != p0 || cur.ezN > 0) { var cs = Kitchen.CutStyle(cur); names.Add($"{Db.I(p0.ing)?.name}を{(cs != "" ? cs : "切った")}"); }
            }
            S.sharp = sharp0; Snd.P("chop");
            return names.Count > 0 ? "フードプロセッサーで " + string.Join("・", names) : "これ以上は細かくできません";
        }

        /// <summary>皮むき機：選んだ食材の皮をまとめてむく</summary>
        public static string Peel(List<Piece> sel)
        {
            var ps = sel.Where(p => p.peel != null && p.peel < 1).ToList();
            if (ps.Count == 0) return "皮をむける食材を選んでください";
            foreach (var p in ps) { var I = p.I; p.Scale(1 - (I != null && I.peel > 0 ? I.peel : .05) * (1 - p.peel.Value) * 1.1); p.peel = 1; }
            string nm = string.Join("・", ps.Select(p => Db.I(p.ing)?.name));
            State.S.LogStep($"皮むき機で{nm}の皮をむく"); Snd.P("chop");
            return $"皮むき機で {nm} の皮をむいた";
        }

        // ---------------- コンロ2台目（ブラウザ版 stove2.js） ----------------
        // State.S.pan / pot が「今見ているコンロ」。もう一方は pan2 / pot2 にしまっておき、切りかえるときに入れかえる
        public static bool Stove2On() => Has("stove2");
        public static int Cur(string kind) => kind == "pan" ? Math.Max(1, State.S.s2Pan) : Math.Max(1, State.S.s2Pot);
        public static PanState AltPan() { var S = State.S; if (S.pan2 == null) S.pan2 = new PanState(); return S.pan2; }
        public static PotState AltPot() { var S = State.S; if (S.pot2 == null) S.pot2 = new PotState(); return S.pot2; }
        public static void Swap(string kind)
        {
            var S = State.S;
            if (kind == "pan") { var a = AltPan(); S.pan2 = S.pan; S.pan = a; S.s2Pan = Cur("pan") == 1 ? 2 : 1; }
            else { var a = AltPot(); S.pot2 = S.pot; S.pot = a; S.s2Pot = Cur("pot") == 1 ? 2 : 1; }
        }
        static bool Busy(PanState X) => X != null && (X.pieces.Count > 0 || X.heat > 0 || X.pool.w > 1 || X.T > 30);
        static bool Busy(PotState X) => X != null && (X.pieces.Count > 0 || X.heat > 0 || X.pool.w > 1 || X.T > 30);
        /// <summary>しまってある方のコンロも火を通す（毎フレーム、入れかえて同じ計算をする）</summary>
        public static void Stove2Tick(double dt, Action<string, double> note)
        {
            var S = State.S; if (S == null || !Stove2On()) return;
            if (Busy(S.pan2)) { Swap("pan"); try { Cook.PanStep(dt); } finally { Swap("pan"); } }
            if (Busy(S.pot2))
            {
                Swap("pot");
                try { note(Cook.PotStep(dt), 120); Cook.SvHold(dt); note(Cook.RiceStep(S.layoutOwned.Contains("ricecooker") ? dt * 1.6 : dt), 1); }
                finally { Swap("pot"); }
            }
        }
        /// <summary>もう一方のコンロの様子（「38℃・1品・火」など）</summary>
        public static string OtherText(string kind)
        {
            int n; double T; bool fire;
            if (kind == "pan") { var X = AltPan(); n = X.pieces.Count; T = X.T; fire = X.heat > 0; }
            else { var X = AltPot(); n = X.pieces.Count; T = X.T; fire = X.heat > 0; }
            return n > 0 || fire ? $"{Math.Round(T)}℃・{n}品" + (fire ? "・火" : "") : "空";
        }
        public static int OtherCount(string kind) { var S = State.S; return kind == "pan" ? (S.pan2?.pieces.Count ?? 0) : (S.pot2?.pieces.Count ?? 0); }
    }
}
