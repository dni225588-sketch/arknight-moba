# 塔露拉技能视觉样片

这是独立的阶段预览，未连接对局，也没有安装进游戏。运行 `node art-source/talulah202/preview/serve.cjs`，在浏览器打开终端输出的本机地址；关闭终端可停止服务。直接以 `file://` 打开会受浏览器资源读取限制。

可点击 Q/W/E/R 或按对应键循环查看不同阶段；范围按 `../spec.json` 的原型数值绘制。为了让两个模型在缩放视图中可辨，E 抵达后的屏幕人物间距做了演示调整，不等于战斗核心的精确落点；背景为示意铺装，不是正式地图。

塔露拉小人由本机官服 `chararts/char_4247_oxi.ab` 提取，来源和哈希见 `../assets/model/source-manifest.json`。友方薇薇安娜及敌方小兵来自现有已提取资源，见 `units/provenance.json`。

技能视觉使用黑蛇 `skill_01_hit`、`skill_02_hit_02`、`skill_03_start_reborn`、`skill_03_trail_hit` 的已验证贴图，并重新编排为屏幕效果，源文件和引用关系见 `fx/provenance.json`。范围边线、护盾轮廓、节奏、相机、触发映射和火雨编排为预览设计，不代表已还原原版粒子、材质和动画。全屏火雨/投射物的原始资源尚未完整核对。音效未接入；须在实际对局、手机和原版录像中进一步验证。

运行 `node tools/test-talulah-preview.cjs` 可在本机浏览器截取各技能阶段并输出报告；真实截图位于 `reports/talulah202/preview`。这些自动截图并不代表人工实机验收。
