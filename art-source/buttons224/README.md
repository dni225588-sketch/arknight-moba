# UI-224 · 按钮音效与携带技能

当前独立预览使用 UI-223 u9 为输入。双击 `tools/启动新版UI.cmd` 或在仓库根目录运行 `node tools/play-ui221.cjs u11`。如需对照，关闭预览控制台后用 `node tools/play-ui221.cjs u9`。

## 接入点

- `voices.js` 用 Web Audio 的采样率生成七种原创短音。每个音色首次使用时渲染一次，缓存随页面释放。战斗按键使用最短的音色，瞬时并发上限为五个声音。
- `buttons.js` 在游戏和地图工作室代理按钮、可点击卡片和表单交互。普通按钮监听 click，部分按下即生效的操作监听 pointerdown 或 pointerup，按按钮和指针消除浏览器合成的后续 click。摇杆、文字输入、禁用按钮不发声。原有禁选选人、锁定、开场与取消音效保留独立控制。
- `install.cjs` 将控制器挂在启动页面，与原有游戏共享 AudioContext。常规设置中的按钮音效默认开启，音量 55%。可单独调节、关闭，偏好使用本地键 ark-button-sound224。移动端和电脑端共用同一设置行。
- `summoners.cjs` 使用原创矢量路径生成七个可选携带技能。构建时按内容哈希登记为 SVG，替换 SUPPORT_ICONS 中的对应项。保留恢复、回城与专属干员覆盖。技能参数、核心、地图和旧文件不变。

## 复测

完整保留 u9 后可在仓库根目录重建。构建参数必须是未使用的编号，例如 u12。构建不会更新 current。复测现有 u11 时只运行下面的三个测试和元数据检查。

```powershell
node tools/build-buttons224.cjs u12
node tools/test-buttons224.cjs u11
node tools/test-buttons224-match.cjs u11
node tools/test-buttons224-icons.cjs u11
npm run workflow:check
```

检查 `reports/ui221/u11` 下的 buttons、buttons-match 和 icons。音频证据为浏览器中按钮音效实际音量节点的旁路回录，不经过系统扬声器或麦克风。Edge 通过本地路由读取真实构建。横屏触控为模拟，1V1 使用训练营和快速演习部署，5V5 使用禁选。没有进行外网或实体手机测试。

