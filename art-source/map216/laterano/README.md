# 拉特兰 · 圣城之巅

这是圣堂遗迹 5V5 的独立美术版本。地图选择、寻路、塔位、野怪、视野和碰撞均由游戏原有数据提供。只有选择 `laterano216` 时才加载这套场景。旧版入口继续读取 `.local/crown216/current.json`。

## 本地预览

在项目目录运行 `node tools/play-laterano216.cjs current`。新入口只监听本机 19836，游戏存档与预览设置按版本放在 `.local/laterano216/sessions/`。关闭命令窗口即可停止该预览。原《云冠圣庭》仍可通过 `node tools/play-crown216.cjs current` 在 19826 端口运行。

新版设置中的地图美术可以在圣城之巅、云冠圣庭、圣堂遗迹及白庭竞技场之间切换。选择后点重新载入。启动器每次都会为本次网址指定对应的外观。

## 制作与检查

- `skyline.js` 绘制下层城区、钟楼、天台与边缘拱券。
- `sanctum.js` 绘制双方泉水后的圣堂、光环及长廊。
- `gardens.js` 贴合 46 块原有墙脚，为庭院加上倒角、花坛与柏树。
- `paving.js` 和 `canal.js` 复用游戏地面贴图，绘制石板街、日晷与水岸。
- `pits.js` 在两处首领墙内生成律典圣堂和晨钟礼拜堂。`rose.js` 绘制两块玫瑰窗地坪。旧版的荒石拱与台座在其他外观中保留。
- `laterano.js` 只在显式选择本外观时挂载场景。

构建从校验过的云冠圣庭 c12 快照读取输入。未变化的静态资源以只读用途共享硬链接。请在美术源文件中改动，避免直接写入生成目录。构建时使用新的 l 加正整数版本号，已有版本不能覆盖。该构建命令只更新拉特兰的本地预览指针。

```powershell
node tools/build-laterano216.cjs l5
node tools/test-laterano216.cjs
node tools/test-laterano216-browser.cjs --switch --gates --towers --tower-audit --pit-audit
node tools/test-laterano216-browser.cjs --mobile --gates --towers --tower-audit --pit-audit
node tools/test-laterano216-isolation.cjs
node tools/capture-laterano216.cjs 4608
node tools/detail-laterano216.cjs
node tools/detail-laterano216-pits.cjs --prior
node tools/detail-laterano216-pits.cjs
node tools/test-laterano216-pits.cjs
```

浏览器测试通过本机文件拦截运行。隔离检查校验两套文件和外观切换记录，模拟启动器的网络与进程操作。全部报告和原始截图位于 `reports/laterano216/<版本>/`。

龙坑检查对照 l2 同机位截图和完整地图配置，按三角面逐边检查立体建筑是否超出墙脚。训练场的 `--pit-audit` 只在常规实拍完成后临时缩短两只首领的刷新倒计时，便于观察首领与建筑的遮挡。地图配置与正式对局计时不变。
