// 機材に合う食材だけを選べるように（ブラウザ版 ingfit.js）
// まな板：切るものだけ（卵・麺・米・ひき肉・缶詰・骨・皮などは出さない）。乗っていても切らない
using System.Linq;
using System.Text.RegularExpressions;

namespace CookingLife
{
    public static class IngFit
    {
        static readonly string[] NoBoardCat = { "卵", "麺類", "米", "発酵材料", "醸造材料", "生地・皮" };
        static readonly string[] NoBoardId = { "tunacan", "corn", "ikura", "tobiko", "uni", "k_miso", "daizu", "moyashi", "edamame" };
        static bool Bone(Ing I) => I.cat == "だし素材・副産物" && Regex.IsMatch(I.name ?? "", "骨|ガラ");
        public static bool NoBoard(string id)
        {
            var I = Db.I(id); if (I == null) return false;
            if (!string.IsNullOrEmpty(I.kind) && I.kind != "solid") return true;
            if (NoBoardCat.Contains(I.cat) || Bone(I) || NoBoardId.Contains(id)) return true;
            return Regex.IsMatch(I.name ?? "", "缶）?$|（乾燥）$");
        }
    }
}
