// Unity 版の画面を1枚記録する。使い方: dotnet run --project tools/unity-view -- <場面> <出力.json>
using System;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEngine;
using CookingLife;

static class Program
{
    static App app;
    static object F(string n) => typeof(App).GetField(n, BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Instance).GetValue(app);
    static void SetF(string n, object v) => typeof(App).GetField(n, BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Instance).SetValue(app, v);
    static void Call(string n, params object[] a) => typeof(App).GetMethod(n, BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Instance, null, a.Select(x => x.GetType()).ToArray(), null).Invoke(app, a);
    static void Frame() { GUI.Reset(); Event.current = new Event(); Call("OnGUI"); Time.T += 0.02f; }

    static int Main(string[] args)
    {
        var root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../unity/Assets/Resources"));
        Resources.Root = root;
        Screen.width = 1080; Screen.height = 2340;
        var szv = Environment.GetEnvironmentVariable("UV_SIZE"); if (!string.IsNullOrEmpty(szv)) { var sp = szv.Split('x'); Screen.width = int.Parse(sp[0]); Screen.height = int.Parse(sp[1]); }   // 画面の大きさを変えて見る（例：UV_SIZE=1080x1920）
        string scene = args.Length > 0 ? args[0] : "hub", outp = args.Length > 1 ? args[1] : "/tmp/uv.json";
        app = new GameObject("CookingLife").AddComponent<App>();
        Call("Awake");
        State.New("home");
        var S = State.S;
        if (S.tut != null) S.tut.on = false;
        S.login.last = DateTime.Now.ToString("yyyy-MM-dd");
        app.Go("hub"); app.screen = "hub";
        Setup.Run(app, scene, S);
        for (int i = 0; i < 3; i++) Frame();
        File.WriteAllText(outp, "{\"w\":" + Screen.width + ",\"h\":" + Screen.height + ",\"ops\":[\n" + GUI.Out + "\n]}");
        Console.WriteLine("OK " + scene + " → " + outp);
        return 0;
    }
}
