# 海克斯投掷物替换素材 · HEX-004

2026-11-16。用户要求寻找合适弹药替换素材。本轮已定位8组真实资源并保存小量选件；不是海克斯效果实现或完整Unity特效复刻。正式维护源仍是2.0.5。

统一清单：[catalog.json](../../art-source/hex004/catalog.json)。原20张卡片、五系列17阶盟约提案、六阶卡面与规则均保留；P06–P08只作为新增**素材候选**，不改变原20张卡数或代表已批准卡片。

| 候选 | 已找到 | 建议与工作量 |
| --- | --- | --- |
| 托生莲座 | 原始Spine三件、五个动作名、Move动态预览 | 特色造型；需新增弹道/命中，工作量中高 |
| 源石虫酸液 | 独立projectile、飞行/命中prefab、5贴图、2声音 | 腐蚀/液滴主题；优先试做 |
| 空弦·追猎箭 | S2独立projectile、两条拖尾、hit、mesh/粒子/动画、3声音 | 弹射箭；优先试做 |
| 白雪·凝武 | S2独立projectile、旋刃贴图、到达/命中配置、3声音 | 回旋/滞留主题；优先试做 |
| 伊桑·悠悠球 | 原攻击/命中/增益参数、atlas中两块29×29武器部件、4声音 | 需新增自由飞行/返程；原作不是该自由弹体 |
| 刻俄柏·飞斧 | 现有MOBA武器Sprite、原生轨迹来源、2声音 | 易辨识旋转投掷；优先试做 |
| 澄闪·电光核心 | 现有MOBA图元、4组匹配原生粒子与hit来源、2声音 | 追踪/蓄能主题；控制闪光大小 |
| 艾雅法拉·夏日水球 | 原生PS/TrailRenderer/命中来源、水泡纹理组件 | 冷色风格备选；声音本轮未核对 |

工作量是本次素材适配估计，不是实际性能或完成工期承诺。16段关联WAV已提取/复用，部分有明确声音事件；仅核对可解码/哈希，不记为已试听或技能时序验收。

## 原作与改编边界

- [托生莲座](https://prts.wiki/w/托生莲座)在原作是飞行接驳单位，不进行普通攻击。缩成普攻载体、命中附伤、返航护盾均是MOBA改编；不能杜撰原版射击/命中音效。
- [酸液源石虫](https://prts.wiki/w/酸液源石虫)有远程攻击与腐蚀防御特征；借用视觉不自动确定MOBA减防数值。
- [空弦](https://prts.wiki/w/空弦#技能)S2有邻近目标弹射，[白雪](https://prts.wiki/w/白雪#技能)S2有回旋大飞镖、减速与持续法伤。素材与原机制分开，不能随视觉带入原倍率/攻击次数。
- [伊桑](https://prts.wiki/w/伊桑)是范围攻击，信物明确为悠悠球；本稿返程线不是其原生自由弹体。
- [刻俄柏](https://prts.wiki/w/刻俄柏)、[澄闪](https://prts.wiki/w/澄闪)与[艾雅法拉](https://prts.wiki/w/艾雅法拉)用于核对角色身份。此处飞斧、电光Sprite与夏日水球的具体资源关系，以本地原客户端/既有来源清单为证；夏日水球不是纯烬艾雅法拉资源。

PRTS查阅日期2026-11-16；原包、对象名、pathID、原始对象哈希、导出文件哈希与依赖记录见各项清单。

## 有效来源入口

- 敌人：[enemy/source-manifest.json](../../art-source/hex004/enemy/source-manifest.json)、[material-findings.json](../../art-source/hex004/enemy/material-findings.json)。莲座模型来自本地 `refs/arts/enm_art_19.ab`；酸液实际弹体与敌人模型分开。酸液模型使用独立alpha纹理，不能直接把RGB atlas当透明图。
- 干员：[operators/native-v2/operator-summary.json](../../art-source/hex004/operators/native-v2/operator-summary.json)。`native-v2`是有效选件，父目录其他初次partial保留但不作为本次入口。伊桑武器部件的原RGB/alpha/atlas矩形记录在 `yoyo-atlas-parts.json`。
- 既有素材：[existing/source-links.json](../../art-source/hex004/existing/source-links.json)。区分现有MOBA Sprite和原生完整粒子，避免把一张贴图当成完整效果。

## 预览与导出

`tools/render-hex004-model.cjs`使用原始Spine3.8.99与现有带许可头的Spine库渲染莲座Move。静帧与循环预览保存在 `art-source/hex004/previews/`；没有新增飞行曲线/碰撞/命中特效。其余预览按“原纹理组件／原atlas部件／既有运行图元”标注。

```text
node tools/export-hex004-materials.cjs --out=<新的审核目录>
```

生成可离线查看的审核页、来源总表、选件库存及 `原始选件`。构建不依赖报告或完整AB包；已绑定的本地素材哈希不符时停止，不静默替换。输出不含旧partial或整个游戏副本，选件总量限制在20MiB以内。

后续先审核造型与候选，再接海克斯普攻入口。必须另验飞行、命中、声音、动画结束清理、视野、收益、递归触发和高攻速下的资源复用；本次没有宣称完成这些游戏验收。
