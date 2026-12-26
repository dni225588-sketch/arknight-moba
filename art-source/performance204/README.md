# performance204 性能审核候选

本轮只生成独立、可从正常菜单进入的性能预览，不修改正式 `game/`，不生成安装包或部署云端。候选内部仍为 2.0.3，战斗内核、服务端、能力协议、配置、地图及碰撞保持冻结字节；`performance204` 是任务与预览标识，不是已发布的 2.0.4。

构建顺序为冻结 2.0.3 全量校验 → `movement.patchRuntime` → `warmup.patchRuntime`。两个维护层须分别提供可逆、幂等的 `patchRuntime(source)` 与 `stripRuntime(source)`。构建器逆序剥离两层后必须逐字节还原整个 2.0.3 runtime，再按顺序重组，保留所有既有干员、展示、原版／补充特效及音效来源。模块未准备好或未验证时不能构建。

单次快照只读查询缓存试验的输出等价检查通过，但两次完整微基准未见稳定净收益，因此 `snapshot.cjs` 不进入候选 runtime。试验源与 `reports/perf002/snapshot.json` 仅保留为决策证据；减少扫描次数不能单独当作实际加速结论。

特效准备仅在电脑离线开局、部署遮罩仍可见时运行，准备预算为 6 秒；同步驱动调用无法中断，因此这不是硬实时上限。失败或取消后继续正常加载。它使用当局参与干员的现行原版粒子与普通网格工厂，并保留最多 48 个实际程序材质引用；原有原生缓存的 24 材质／8 MiB 上限不变。手机和联机不运行这项准备。Three r150 对普通离屏目标强制线性编码，因此前景和关闭泛光时的主画面使用隐藏的真实后缓冲；主画面泛光路径使用线性离屏目标，同时保留实际灯光／阴影变体。临时对象、层、可见性、矩阵、输出目标与灯光层均在退出路径恢复。专用工厂及预算内未完成的路径会明确列为未覆盖，准备成功本身不等于实战首次使用已复用，须另做硬件追踪验证。

主渲染器中由准备首次上传的原生贴图单独记录 GPU 所有权；取消或清场时调用其原生 `Texture.dispose` 释放驻留，保留 Texture、CPU 图像和原缓存对象以供下局重新上传。原本已驻留的贴图、渲染目标附件及仅在前景上下文上传的贴图不纳入该集合；`ownedGpuTextures` 只报告这项主渲染器所有权，不能当作总显存测量。

使用固定 Node22：

```powershell
& 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe' tools/build-performance204.cjs
& 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe' tools/start-performance204.cjs --port 19007
```

在本机打开 `http://127.0.0.1:19007/`，通过正常菜单选择干员、快速对局或训练。页面标题及编成菜单显示“性能审核预览／未正式发布”；提示随菜单隐藏，不覆盖局内视野。启动器只监听 loopback，不自动打开浏览器，设置／日志／录像写入 `.local/performance204/state`。

默认生成 `.local/performance204/game`。必须是不存在的新目录；若保留一次失败或旧预览，下一次使用 `--target=.local/performance204/game-<新标识>`，不要覆写或删除旧目录。已有正式版本路径和资源禁止作为写入目标。未变资源仅建立硬链接，不做数百 MB 全量复制；候选所有根文件、变化后的 runtime 与 loader 都是新文件。共享资源仅供读取，禁止就地编辑硬链接。

构建只更新 `docs/releases/2.0.4-preview-source.json`、`2.0.4-preview-files.json` 与 `reports/performance204/build.json`。它们记录八字段指纹、完整库存、继承来源及维护输入哈希，不改历史正式收据。内部版本仍为 2.0.3 的预览不能通过新版本正式发布门禁。根代理另行登记台账、测量真实硬件效果并决定后续身份调整；构建成功不等于卡顿已解决或画面／功能已验收。

复核候选全库存而不启动服务：

```powershell
& 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe' tools/build-performance204.cjs --verify
```

维护入口检查使用 `tools/test-performance204-build.cjs`。`--guards-only` 只检查参数、路径、真实已有目录／父链接拒绝和菜单预览标识；默认再做只读 plan，验证两层相对完整 2.0.3 runtime 的逆序剥离与顺序重组；候选生成后加 `--game=.local/performance204/game` 验证完整库存及构建器／启动器／测试器来源哈希。证据默认写到 `reports/perf002/build-contract-*.json`，已有报告不会覆盖，可用 `--out=reports/perf002/<新文件>.json`。测试只创建并保留极小的独立 guard fixture，不删除文件，不构建游戏或启动服务。
