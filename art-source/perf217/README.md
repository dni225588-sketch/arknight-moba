# PERF-217 电脑地图预览

云冠圣庭 c14 基于 c12，拉特兰·圣城之巅 l6 基于 l4。两个入口各自维护，不更换已发布客户端。源收据记录父版本、清单、维护源指纹和独立运行文件。

## 改动

- `patch.cjs` 只处理已核对的父层。将两套地图的静态高地、回廊、花园及河道建筑纳入原有视野裁剪。动态物体、透明面、分材质组和带形变的网格保持原有处理。
- `partition.js` 以三角形所有顶点计算格子边界，使用连续索引数组。仅适用于已定型且不再移动的静态物件。
- `cull.js` 保留可见索引中未变化的前段，只上传从首处变化起的区间。保留待上传区间，兼容 Three r150 的阴影全量恢复及跳过绘制。
- `combat.cjs` 让逻各斯 R 的两层预热材质沿用实战扇形裁剪。`towers.cjs` 预热两方哨卫外衣。沿用现有预热时限、资源上限及退出清理，不改伤害、视野判定和音效。

## 复测

在有两个父预览及其清单的仓库根目录执行。脚本会校验父版本并拒绝覆盖不同字节的同名候选。构建本身不切换快捷入口。

```text
node tools/build-map217.cjs crown216 c14
node tools/build-map217.cjs laterano216 l6
node art-source/perf217/test.cjs .local/crown216/c14.json
node art-source/perf217/test.cjs .local/laterano216/l6.json
node --test art-source/perf217/combat.test.cjs art-source/perf217/towers.test.cjs tools/test-warm214-map.cjs
```

先用空闲的本地端口复查未注入测试逻辑的正常快速演习与退局，再在同一显卡上逐项测量。每次使用新的记录名。下列四个基准命令至少各运行两遍再汇总。每次的记录位于 `reports/perf217`。

```text
node tools/smoke-map217.cjs crown216 c14 check-c14
node tools/smoke-map217.cjs laterano216 l6 check-l6
node tools/bench-map217.cjs docs/releases/MAP-216-c12-source.json crown216 before-c12-01
node tools/bench-map217.cjs docs/releases/PERF-217-c14-source.json crown216 after-c14-01
node tools/bench-map217.cjs docs/releases/MAP-216-l4-source.json laterano216 before-l4-01
node tools/bench-map217.cjs docs/releases/PERF-217-l6-source.json laterano216 after-l6-01
node tools/compare-map217.cjs
```

基准只在临时页面内固定阵容、随机种子及首次交战位置。按开局 6 秒、WASD 走动 7 秒、中路十人交战 8 秒采样。汇总同时列出每轮原值、各轮峰值中位数和合并帧分位数。驱动缓存、AI 时序和系统负载会影响测量。三角形计数仅涵盖主渲染器。诊断探针及试验版记录不计入性能对照。
