# UI-223 · PRTS 终端

这是本地独立预览。使用 `tools/启动新版UI.cmd`，或在仓库根目录执行 `node tools/play-ui221.cjs u9`。首次进入默认为 PRTS 终端，编成页可切换圣城精修、工业图鉴和 PRTS 竞技。用 `node tools/play-ui221.cjs u6` 可查看原版。切换构建前先关闭之前的预览控制台，同一端口一次只服务一个版本。

## 改动

- install.cjs 在已校验的 UI-221 u6 上安装界面和音乐，四份 prts 样式分别处理编成、禁选与部署、战斗、面板。common.css 处理音乐控件与地图列表。新主题偏好使用 ark-ui-theme223。
- 地图选择、作战房间与地图工作室隐藏卡西米尔竞技场入口。保留原始地图、规则和旧房间兼容。普通旧选图参数或旧偏好回退到圣城 5V5，1V1 仍为天律长廊。
- hall.js 在首次交互后播放《穹光回流》，音乐开关与电脑音量偏好保存为 ark-hall-music223。离开主界面时暂停或淡出，原有禁选和对局音乐继续使用各自的控制器。
- score.py 原创合成双声道音乐，72 BPM、48 小节、160 秒，无外部采样。游戏读取 return-of-light.ogg。用装有 NumPy 和 SciPy 的 Python、带 libvorbis 和 libmp3lame 的 FFmpeg 可重新渲染，另产出首尾淡化的试听 MP3。

## 重建和复测

在仓库根目录执行。生成音乐为可选步骤，输出目录中的 OGG 在试听通过后才用作构建输入。重建需要保留 u6 的完整文件树，并使用未占用的新编号。构建不会自动更新 current。

```powershell
py art-source/hall223/score.py .local/music223 ffmpeg
node tools/build-hall223.cjs u10
node tools/test-hall223.cjs u10
node tools/test-hall223-match.cjs u10
node tools/check-hall223-audio.cjs u10
npm run workflow:check
```

当前预览为 u9，单独复测时可将三个测试命令的编号改为 u9。测试通过本机 Edge 的请求路由读取构建文件。截图、日志和主界面音频回录在 `reports/ui221/u9`，验收范围见 `docs/acceptance/UI-223-u9.json`。模拟触屏、训练结算与建房界面检查不代表真机、整场对战或联网测试。
