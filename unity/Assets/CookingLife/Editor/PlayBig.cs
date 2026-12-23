// ▶ を押したら、ゲーム画面を Unity の画面いっぱいに広げる（もう一度 ▶ で止めると元に戻る）。最初に1回、縦画面（スマホ）の設定もする
// メニュー「CookingLife → 遊ぶとき 画面いっぱいにする」で切りかえ
using UnityEditor;
using UnityEngine;

namespace CookingLife.EditorTools
{
    [InitializeOnLoad]
    static class PlayBig
    {
        const string Key = "CookingLife.PlayBig", Menu = "CookingLife/遊ぶとき 画面いっぱいにする";
        static bool On { get => EditorPrefs.GetBool(Key, true); set => EditorPrefs.SetBool(Key, value); }

        static PlayBig()
        {
            EditorApplication.delayCall += Portrait;

            EditorApplication.playModeStateChanged += s =>
            {
                if (s != PlayModeStateChange.EnteredPlayMode || !On) return;
                EditorApplication.delayCall += () =>
                {
                    var t = typeof(EditorWindow).Assembly.GetType("UnityEditor.GameView");
                    if (t == null) return;
                    var w = EditorWindow.GetWindow(t, false, null, true);
                    if (w == null) return; w.maximized = true;
                    EditorApplication.delayCall += () => EditorApplication.delayCall += () => Fit(w, t);   // 広がってから合わせる
                };
            };
        }

        /// <summary>縦画面にする（スマホの向きの設定と、Unity のゲーム画面の大きさ 1080×1920）。版ごとに1回</summary>
        static void Portrait()
        {
            const string K = "CookingLife.portrait1";
            if (EditorPrefs.GetBool(K, false)) return;
            try
            {
                PlayerSettings.productName = "COOKING LIFE";
                PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;
                PlayerSettings.allowedAutorotateToPortrait = true; PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
                PlayerSettings.allowedAutorotateToLandscapeLeft = false; PlayerSettings.allowedAutorotateToLandscapeRight = false;
            }
            catch { }
            try { SelectSize(1080, 1920, "COOKING LIFE 縦画面"); } catch (System.Exception e) { Debug.Log("ゲーム画面の大きさは手で 1080x1920 にしてください：" + e.Message); }
            EditorPrefs.SetBool(K, true);
        }

        /// <summary>Unity のゲーム画面の大きさを選ぶ（なければ追加する）</summary>
        static void SelectSize(int w, int h, string label)
        {
            var asm = typeof(EditorWindow).Assembly;
            var sizesT = asm.GetType("UnityEditor.GameViewSizes");
            var single = typeof(ScriptableSingleton<>).MakeGenericType(sizesT);
            var inst = single.GetProperty("instance").GetValue(null);
            var grpType = sizesT.GetProperty("currentGroupType").GetValue(inst);
            var grp = sizesT.GetMethod("GetGroup").Invoke(inst, new[] { grpType });
            var gt = grp.GetType();
            int count = (int)gt.GetMethod("GetTotalCount").Invoke(grp, null), idx = -1;
            for (int i = 0; i < count; i++)
            {
                var sz = gt.GetMethod("GetGameViewSize").Invoke(grp, new object[] { i });
                var st = sz.GetType();
                if ((int)st.GetProperty("width").GetValue(sz) == w && (int)st.GetProperty("height").GetValue(sz) == h) { idx = i; break; }
            }
            if (idx < 0)
            {
                var sizeT = asm.GetType("UnityEditor.GameViewSize");
                var kindT = asm.GetType("UnityEditor.GameViewSizeType");
                var ctor = sizeT.GetConstructor(new[] { kindT, typeof(int), typeof(int), typeof(string) });
                var size = ctor.Invoke(new object[] { System.Enum.Parse(kindT, "FixedResolution"), w, h, label });
                gt.GetMethod("AddCustomSize").Invoke(grp, new[] { size });
                idx = (int)gt.GetMethod("GetTotalCount").Invoke(grp, null) - 1;
            }
            var gvT = asm.GetType("UnityEditor.GameView");
            var gv = EditorWindow.GetWindow(gvT, false, null, false);
            var BF = System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public;
            var prop = gvT.GetProperty("selectedSizeIndex", BF);
            if (prop != null) prop.SetValue(gv, idx);
            else gvT.GetMethod("SizeSelectionCallback", BF)?.Invoke(gv, new object[] { idx, null });
            gv.Repaint();
        }

        /// <summary>縦長の画面がちょうど収まる大きさにする（見つからなければ何もしない）</summary>
        static void Fit(EditorWindow w, System.Type t)
        {
            try
            {
                var m = t.GetMethod("SnapZoom", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public);
                var min = t.GetProperty("minScale", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public);
                if (m != null && min != null) m.Invoke(w, new object[] { min.GetValue(w) });
                w.Repaint();
            }
            catch { }
        }

        [MenuItem(Menu)]
        static void Toggle() => On = !On;
        [MenuItem(Menu, true)]
        static bool ToggleCheck() { UnityEditor.Menu.SetChecked(Menu, On); return true; }
    }
}
