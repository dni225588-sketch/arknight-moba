# PERF-222　离线团战、预热和骨骼绘制

本地电脑审核预览。默认版本、可用的试用入口、证据位置及未完成项见 `docs/project-state.json`。正式客户端和服务端均保持原状。独立的 1V1 与界面工作不依赖本补丁。

## 可逆构建

云冠从 c16 构建 c17，拉特兰从 l7 构建 l9。l8 仍是另一份独立预览。构建器绑定父指针与输入哈希，不能覆盖变化后的既有标签。完整库存、离线核心、地图和碰撞指纹必须通过。恢复父版时，先按逆序剥离本层，再仅对来自 l7 的分支剥离 PERF-219。

- `patch.cjs` 在预热独占第 30 层且无需更新阴影时仅刷新绘制对象和灯光的世界矩阵。保留原场景及灯光，层冲突和地图自身预热回原路径。取消、超时、异常均恢复状态。未放宽预热时限和持有上限。
- 粒子旋转采用独立四元数，直接由位置、旋转和缩放合成矩阵。原生粒子与维什戴尔专用特效都保留实例、着色器和动画采样。跳过无内容的桌面增益定位，战术面板刷新时省去未被使用的覆盖判定。仍保留头顶回退和触屏布局测量。
- `spine.cjs` 的着色器位置缓存仅作用于本机离线对局的指定渲染器。地址以实际着色器程序及上下文为准，丢失上下文或重编译时失效。场景动画不跳帧。共享矩阵计算等仍可能被其他路径调用，联机和真机须独立验证。
- 仅 l7 分支补入 `art-source/fx219` 的可逆粒子筛选、前景及失败清理，保持主场景、兵线和原有角色内容。预热诊断及普通计时严格分开。

## 复测

命令从仓库根目录运行。下方用当轮标签展示调用方法，已生成的证据不要重写。新样本使用全新名称，报告已绑定收据时在独立证据目录复测。正式发布仍按仓库门禁执行。

```powershell
npm run workflow:resume
npm run workflow:check
node tools/build-fx222.cjs crown216 c17
node tools/build-fx222.cjs laterano216 l9
node tools/verify-fx222.cjs c17
node tools/verify-fx222.cjs l9
node --test tools/test-warm214-lifecycle.cjs tools/test-warm214-map.cjs art-source/perf217/combat.test.cjs art-source/perf217/towers.test.cjs art-source/fx218/patch.test.cjs art-source/fx219/guard.test.cjs art-source/fx219/patch.test.cjs art-source/fx222/spine.test.cjs art-source/fx222/math.test.cjs art-source/fx222/warm.test.cjs
```

检查器分别输出两张图的指纹、文件等价、视角和双核心报告。Node 测试含同版 Three.js 参与的粒子矩阵精确比较、取消与异常恢复、Spine 库与模拟 GL 上下文。浏览器实测须另行执行。

```powershell
node tools/smoke-map217.cjs crown216 c17 fx222-c17-entry
node tools/smoke-map217.cjs laterano216 l9 fx222-l9-entry
node tools/bench-map217.cjs docs/releases/PERF-219-c16-source.json crown216 fx222-c16-a1
node tools/bench-map217.cjs docs/releases/PERF-222-c17-source.json crown216 fx222-c17-a1
node tools/bench-map217.cjs docs/releases/PERF-218-l7-source.json laterano216 fx222-l7-a1
node tools/bench-map217.cjs docs/releases/PERF-222-l9-source.json laterano216 fx222-l9-a1
node tools/compare-fx222.cjs
```

计时逐个运行、轮换版本，a1、a2、a3 等每版至少三轮且同图等次数。对比器核验普通测试载荷、固定阵容及每帧原始数据，读取 `reports/perf217/bench/fx222-<标签>-a<轮次>`。分析优先看原入口、累计长帧和持续 P95，绘制次数不能直接代表帧时间。

```powershell
node tools/trace-fx222.cjs docs/releases/PERF-218-l7-source.json laterano216 fx222-l7-probe
node tools/trace-fx222.cjs docs/releases/PERF-219-c16-source.json crown216 fx222-c16-probe
node tools/trace-fx222.cjs docs/releases/PERF-222-c17-source.json crown216 fx222-c17-probe
node tools/check-fx222.cjs docs/releases/PERF-222-c17-source.json crown216 fx222-c17-live
node tools/check-fx222.cjs docs/releases/PERF-222-l9-source.json laterano216 fx222-l9-live
```

诊断只在本地响应中注入观察代码。trace 统计贴图、阶段耗时与 CPU 采样。check 记录实际预热路径、Spine 查询、渲染状态复原及真实实例的固定背景读回。后者复用 PERF-219 透明渲染目标对照，不包含动态场景合成。两类探针的帧时间均排除，未复用上轮的通过状态。原始证据在 `reports/perf222` 和 `reports/perf217`，小收据在 `docs/acceptance`。

