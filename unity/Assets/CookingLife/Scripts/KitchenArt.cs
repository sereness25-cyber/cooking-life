// 切ったあとの絵がない切り方は出さない（ブラウザ版 cutonlyart.js）
// 選んだ食材の写しを、見えないところで実際に切ってみて、切ったあとの絵（CutSpr）が出るかを確かめる。まな板・切れ味・経験値・記録はもとに戻す
using System;
using System.Collections.Generic;
using System.Linq;

namespace CookingLife
{
    public static partial class Kitchen
    {
        static readonly Dictionary<string, bool> artC = new Dictionary<string, bool>();
        static bool pred;
        // いろいろな食材で使い回している「切り方だけの絵」は、その食材の絵として数えない
        static readonly HashSet<string> Generic = new HashSet<string> { "uc_mijin", "uc_sengiri", "uc_hosogiri", "uc_kakugiri", "uc_butsugiri", "uc_wagiri", "uc_sainome", "uc_kiritsuke", "uc_kaku_big", "uc_mijin_fine", "uc_koguchi", "uc_kizami" };
        static readonly Dictionary<string, string[]> ArtNames = new Dictionary<string, string[]>
        {
            { "jul", new[] { "千切り" } }, { "mince", new[] { "みじん切り" } }, { "cube", new[] { "角切り", "大きめの角切り", "ぶつ切り" } },
            { "slice", new[] { "薄切り", "輪切り", "切り付け", "小口切り" } }, { "fine", new[] { "細切り" } },
        };
        static Piece ArtBase(Piece p)
        {
            Piece b = p.ezG != null && EzFirst.TryGetValue(p.ezG, out var F) ? F.p.Clone() : p.Clone();
            EzClean(b); return b;
        }
        /// <summary>この切り方で切ると、その食材の「切ったあとの絵」が出るか</summary>
        public static bool ArtOk(Piece p, EzStyDef st)
        {
            var b = ArtBase(p);
            string key = string.Join("|", b.ing, st.k, Math.Round(b.w / 20), string.Join(",", b.dims.Select(d => Math.Round(d / 8))), b.cut ? 1 : 0, b.peel.HasValue ? Math.Round(b.peel.Value).ToString() : "-");
            if (artC.TryGetValue(key, out var hit)) return hit;
            Db.CutSpr.TryGetValue(b.ing, out var m0);
            var m = m0 == null ? new Dictionary<string, string>() : m0.Where(kv => !Generic.Contains(kv.Value)).ToDictionary(kv => kv.Key, kv => kv.Value);
            var keys = new HashSet<string>(m.Values);
            bool ok;
            if (keys.Count == 0 || (ArtNames.TryGetValue(st.k, out var want) && !want.Any(n => m.TryGetValue(n, out var k) && Db.HasSpr(k)))) ok = false;
            else
            {
                var S = State.S;
                var board0 = S.board; double sharp0 = S.sharp; var skills0 = new Dictionary<string, double>(S.skills); bool dirty0 = S.boardDirty;
                var log0 = new List<string>(S.log); int uid0 = S.uidc; var first0 = new Dictionary<string, EzFirstRec>(EzFirst); var orig0 = new Dictionary<string, EzRun>(EzOrig);
                var play0 = Snd.Play; Snd.Play = null; pred = true; ok = true;
                try
                {
                    b.id = NewId(); S.board = new List<Piece> { b };
                    EzCutTo(b, st);
                    ok = S.board.Count > 0 && S.board.All(r => { var sp = PieceSprite(r); return sp != null && keys.Contains(sp.key); });
                }
                catch (Exception) { ok = true; }   // 確かめられないときは出しておく
                finally
                {
                    pred = false; Snd.Play = play0;
                    S.board = board0; S.sharp = sharp0; S.skills = skills0; S.boardDirty = dirty0; S.log = log0; S.uidc = uid0;
                    EzFirst.Clear(); foreach (var kv in first0) EzFirst[kv.Key] = kv.Value;
                    EzOrig.Clear(); foreach (var kv in orig0) EzOrig[kv.Key] = kv.Value;
                }
            }
            artC[key] = ok; return ok;
        }
        /// <summary>まな板の「切り方」の列に出す切り方（選んだ食材のどれか1つでも絵が出れば出す）</summary>
        public static List<EzStyDef> ArtStyles(List<Piece> ps, List<EzStyDef> list) => list.Where(st => ps.Any(p => ArtOk(p, st))).ToList();
        static bool Predicting => pred;
    }
}
