# Unity 版の画面を絵にする（Unity 本体なし）

Unity 版の C#（`unity/Assets/CookingLife/Scripts`）を、Unity のかわりの小さな部品（`Stub.cs`）と一緒にビルドして動かします。
画面に描く命令（四角・画像・文字）を記録して、ブラウザで PNG にします。

```
dotnet build tools/unity-view
dotnet run --project tools/unity-view --no-build -- 場面 出力.json
node tools/unity-view/render.js 出力.json 出力.png [縦の切り取り(px)]
```

- 場面は `Setup.cs` にあります（hub・makanai・board-carrot・board-pork・board-peel・board-cut・status など。ほかは画面の名前）。
- 画面は 1080×2340（Unity の座標で 540×1170）。
- 文字の幅や行の高さは目安なので、Unity 本体と数ピクセルずれることがあります。動き（ボタンを押す・なぞる）は記録しません。
