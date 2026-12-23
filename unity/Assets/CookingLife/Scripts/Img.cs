// 画像を Resources/CookingLife/img から読む（ブラウザ版の画像を tools/export-unity-assets.js で書き出したもの）
// 例：Img.Get("hub2", "p_kitchen")  … ブラウザ版の HUB2_IMG.p_kitchen
//     Img.Spr("v_strawberry")       … ブラウザ版の SPRITE_MAP のスプライト
using System.Collections.Generic;
using UnityEngine;

namespace CookingLife
{
    public static class Img
    {
        static readonly Dictionary<string, Texture2D> Tex = new Dictionary<string, Texture2D>();

        public static Texture2D Get(string group, string key)
        {
            var k = "CookingLife/img/" + group + "/" + key;
            if (Tex.TryGetValue(k, out var t)) return t;
            t = Resources.Load<Texture2D>(k);
            if (t == null) Debug.LogWarning("画像が見つかりません: " + k);
            Tex[k] = t;
            return t;
        }

        public static Texture2D Spr(string key) => Get("spr", key);
    }
}
