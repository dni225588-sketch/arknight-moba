# PERF-218 电脑离线首战预热

云冠圣庭从 c14 生成 c15，拉特兰·圣城之巅从 l6 生成 l7。两个候选均为独立本地预览。不要覆盖命名快照。未更新正式客户端、安卓或云端。

云冠十人首战峰值降低，但持续交战 P95 回退。默认入口留在 c14，另用 `tools/试用云冠圣庭首战优化.cmd` 进入 c15。两个版本使用同一端口，切换前关闭之前预览的控制台。拉特兰的默认本地入口是 l7。检查 `docs/acceptance/PERF-218-c15.json` 和 `docs/acceptance/PERF-218-l7.json` 查看分项结果。

## 运行路径

- 只在电脑离线的既有预热过程中，使用当局阵容及原始工厂。保留 6 秒截止时间与 48 份材质上限。原先仅在主画面或普通材质上准备的变体，可能在前景画布或加上裁剪时再次编译。
- 维什戴尔的召唤物起手、连线和弹道走原生粒子与线条路径。将临时实例从战斗列表移除，让线条获得两个不同端点。逻各斯使用 Q 施法挂件和 R 的真实扇形边界及裁剪。淬羽赫默无人机使用圆形裁剪。另覆盖塔露拉护盾外圈和公共回复粒子。
- 探测期间沿用原来的材质持有和卸载机制。取消或失败时释放已返回的探测实例。普通加载异常记录在 uncovered，超时交给外层预算处理。对任意损坏素材不能承诺完全回收。旧 EW 工厂在普通挂件构建的中途抛错时，可能先创建临时节点与组再退出，此情形仅在故障注入时发现。

## 验证步骤

在仓库根目录使用 Node。构建工具只生成命名候选，已有同名文件必须逐字节匹配。两张地图分别执行，下面以云冠为例。

```powershell
node tools/build-fx218.cjs crown216 c15
node tools/verify-fx218.cjs c15
node tools/trace-fx218.cjs docs/releases/PERF-218-c15-source.json crown216 c15-review
node tools/bench-map217.cjs docs/releases/PERF-218-c15-source.json crown216 fx218-c15-a4
node tools/smoke-map217.cjs crown216 c15 fx218-c15-review
```

1. 在两个候选都已生成后运行 `node --test tools/test-warm214-lifecycle.cjs tools/test-warm214-map.cjs art-source/perf217/combat.test.cjs art-source/perf217/towers.test.cjs art-source/fx218/patch.test.cjs`。逐字节恢复父版本并测试截止时间、取消、上限、实例释放和变体选择。
2. 串行执行显卡测试。每次用未占用的报告名。诊断在独立页面观察两个画布的 WebGL 程序日志查询，并在交战期间截图。查询用时包括驱动等待，不能等同于纯编译耗时。只计 skirmish 阶段，截图与诊断样本不得进入跑分。
3. 保留 PERF-217 同一计时脚本、阵容和交战脚本，报告沿用原目录 reports/perf217/bench。正式对照使用 fx218-版本标签-a轮次，父版本回执前缀为 PERF-217。用 `node tools/compare-fx218.cjs` 校验实际注入字节、原始帧、机器、版本及截图后生成 reports/perf218/comparison.json。收据固定哈希，归档后在独立副本内重测。
4. 开局 6 秒，按四个方向各走 1.75 秒。将 10 名 12 级干员放在中路，记录 8 秒交战。每轮先算最大帧间隔和 P95，再跨轮取中位数。initial 包含起始时间落在第一秒内的帧，remaining 为其余帧。超过阈值的帧数按全部轮次累加。
5. 再用 smoke-map217 检查本机入口，确认实际脚本哈希、关闭测试模式、进入快速演习、退出返回编组、预热持有计数归零。正常入口没有注入计时或诊断脚本。音频核验仅比较资源字节。正式发布仍需重新验收。

