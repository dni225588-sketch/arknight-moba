# PERF-219　电脑端持续交战

本地离线预览。恢复入口、当前指针、试用入口、验收收据与未完成项以 `docs/project-state.json` 为准。未更新正式包和服务器。

## 改动边界

- 从云冠 c15 和拉特兰 l7 分别生成 c16、l8。云冠另保留当前轮开始时的默认 c14 作对照。构建只写新标签，源文件、库存与父指纹不符即停。
- `patch.cjs` 在颜色写入时直接计算插值，减少临时数组。绘制前临时跳过零实例且无子节点、无自定义绘制回调的粒子网格。只对正交视图下符合材质、着色器和实例朝向检查的平面启用一次绘制。前景复用本帧主画面的世界矩阵及渲染尺寸。异常退出也还原标记。
- 双面与单次绘制均在原有预热上限内准备。手机、联网和回放绕开临时筛选及前景复用。插值、工厂错误清理是共用代码，不能从电脑离线数据推断其他设备性能。
- `guard.cjs` 让维什戴尔挂件创建中断时释放已分配的材质和节点，成功后再挂载根对象。单元测试人工注入错误。尚无正常对局长期泄漏的结论。

## 构建和回归

在仓库根目录使用本机受控资产。请使用新标签承接任何字节变化。构建不切换 `current.json`。

```powershell
npm run workflow:resume
node tools/build-fx219.cjs crown216 c16
node tools/build-fx219.cjs laterano216 l8
node tools/verify-fx219.cjs c16
node tools/verify-fx219.cjs l8
node --test tools/test-warm214-lifecycle.cjs tools/test-warm214-map.cjs art-source/perf217/combat.test.cjs art-source/perf217/towers.test.cjs art-source/fx218/patch.test.cjs art-source/fx219/guard.test.cjs art-source/fx219/patch.test.cjs
```

两份 verify 报告分别验证构建与反向还原、完整文件库存、19 个几何视角、离线和服务端兵线及模拟启动。实际浏览器进退场另用 smoke，逐个运行，避免多实例干扰。重测时换未占用的样本名，保留历史证据。下列为本轮参数示例。

```powershell
node tools/smoke-map217.cjs crown216 c16 fx219-c16-entry
node tools/smoke-map217.cjs laterano216 l8 fx219-l8-entry
node tools/bench-map217.cjs docs/releases/PERF-217-c14-source.json crown216 fx219-c14-a1
node tools/bench-map217.cjs docs/releases/PERF-218-c15-source.json crown216 fx219-c15-a1
node tools/bench-map217.cjs docs/releases/PERF-219-c16-source.json crown216 fx219-c16-a1
node tools/bench-map217.cjs docs/releases/PERF-218-l7-source.json laterano216 fx219-l7-a1
node tools/bench-map217.cjs docs/releases/PERF-219-l8-source.json laterano216 fx219-l8-a1
node tools/compare-fx219.cjs
```

每版至少三轮且同图等轮数，版本交叉运行。对比器从 `reports/perf217/bench/fx219-<标签>-a<轮次>` 读取数据，核对观测代码、阵容、显卡、浏览器、分辨率及每帧记录。首秒按帧的起点切分。总长帧数只在相同轮次下比较。若已有收据引用结果，请在独立证据目录复测，避免改写报告。

## 诊断与严格像素比对

```powershell
node tools/trace-fx219.cjs docs/releases/PERF-218-c15-source.json crown216 fx219-c15-p1
node tools/survey-fx219.cjs docs/releases/PERF-218-c15-source.json crown216 fx219-c15-s1
node tools/pixel-fx219.cjs docs/releases/PERF-219-c16-source.json crown216 fx219-c16-p2
node tools/particle-pixels219.cjs docs/releases/PERF-219-c16-source.json crown216 fx219-c16-isolated
node tools/pixel-fx219.cjs docs/releases/PERF-219-l8-source.json laterano216 fx219-l8-p2
node tools/particle-pixels219.cjs docs/releases/PERF-219-l8-source.json laterano216 fx219-l8-isolated
```

以上脚本只在测试页面插入探针。原始耗时受采样、重复绘制或 GPU 回读干扰，禁止混入普通计时。像素对照在同一份候选内复现原绘制路径与优化路径，原绘制再画一次作控制。固定粒子层验证使用运行时的筛选函数和真实实例，渲染到无多重采样的透明 RGBA8 目标。它不验证地图合成、屏幕抗锯齿或全部技能。颜色插值由独立的 Float32 对照覆盖。

本轮每图 5 组粒子层对照逐像素相同。全场景对照两图均出现少量差异，原流程重复绘制同样有波动。全场景检查保持非零退出码，报告放在 `reports/perf219/pixels/`，不将其写成完全一致。原始证据与汇总位于 `reports/perf219/`，小收据见 `docs/acceptance/PERF-219-*.json`。

