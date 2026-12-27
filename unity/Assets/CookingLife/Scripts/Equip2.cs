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
    }
}
