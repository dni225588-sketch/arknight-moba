# 灰烬交汇 MOBA

**当前正式版为 2.5.3。** 本分支提供可运行的源码快照，更新内容见[版本说明](docs/releases/2.5.3-notes.md)，交付范围见[正式交付收据](docs/releases/2.5.3.json)和[工程台账](docs/project-state.json)。

使用 Node.js 22，在仓库根目录运行以下命令，然后打开 <http://127.0.0.1:19053/moba_single.html>。

```sh
node tools/restore-release253.cjs --start
```

启动时会校验 149 项构建输入，按[正式库存](docs/releases/2.5.3-files.json)还原 3,974 个文件到 `.local/rel253/b1/game/`。其中 3,798 个文件复用仓库内的冻结快照，176 个来自本版增量。已有目录只做校验，不覆盖本地修改。

只做校验可运行 `node tools/restore-release253.cjs --verify-only`。历史版本 2.0.13 可用 `node tools/restore-release213.cjs --start` 启动，安装包见 [v2.0.13 发布页](https://github.com/dni225588-sketch/arknight-moba/releases/tag/v2.0.13)。

### 特雷西斯残影与血魔大君血液调整（试玩）

这份[独立候选](docs/releases/COMBAT256-b2-source.json)修正了特雷西斯 R 残影中的白色杂块。血魔大君每升一级增加 4 点血液上限和当前值，每秒回复上限的 2.5%，并降低了 Q、E、R 的血液消耗。正式安装包仍为上方的 2.5.3。

在本分支首次运行以下命令。已有 `.local/combat256/b2/game/` 时，直接执行最后一行即可。

```sh
node tools/restore-release253.cjs
node tools/combat256/build.cjs b2
node .local/combat256/b2/start.cjs
```

使用 `node tools/combat256/test-blood.cjs .local/combat256/b2/game` 检查离线和服务端血液机制。试验版的联机规则标识已变化，联机测试须使用同一候选的客户端和服务端。

### 历史海克斯预览

准备 **Node.js 22** 后，干净检出也可直接启动2.0.6海克斯预览，无需作者电脑上的旧目录、安装包或被忽略的本机报告：

```sh
npm run verify:hex206
npm run preview:hex206
```

浏览器打开 <http://127.0.0.1:19029/>。首次启动从仓库内 `frozen/hex206-preview/game/` 恢复已冻结的3692份文件到 `.local/hex207/game-b1/`；目标已存在时只核对全部文件，不覆盖不一致内容。`npm run verify:hex206` 只校验仓库快照的文件集合、字节数与SHA256，不写目录，也不产生新验收或发布批准。可用 `npm run preview:hex206 -- --port=19030` 指定其他端口。

2.0.6预览包含海克斯模式、浅灰配套界面及最新藏品修订。原可露希尔I–VI卡面、六次选择、独立模式入口以及联机模式选择保留；每持有50龙门币只给持有者增加5点攻速。它仍是预览身份，不能用文件校验、CI或打包通过代替画面、声音、安卓真机或正式发布验收。

## 开发续接入口

开始或恢复工作先读 [AGENTS.md](AGENTS.md)，运行 `npm run workflow:resume`。当前版本、维护源、任务、已确认要求和未验证项以 [工程台账](docs/project-state.json) 为准；六步流程和阶段门禁见 [固定工作流程](docs/workflow.md)。`workflow:check` 的 CI 通过只表示元数据一致，不能代替实际画面、声音、真机或发布验收。

## 启动

下面的 `npm start` 用于运行 `game/` 内的2.0.3历史基线和既有回归；当前正式版请使用上面的 `restore-release253.cjs --start`。2.0.3历史展示重建工具为 `node tools/build-presentation203.cjs`，对应预览为 `node tools/start-presentation203.cjs`，地址 <http://127.0.0.1:19004/>。展示维护层位于 `art-source/presentation203/`；2.0.2反馈维护层位于 `art-source/feedback201/`，`build:kaltsit`／`preview:kaltsit` 用于凯尔希原始接入工程，不要以历史工程覆盖当前正式包或新预览。各基线以固定文件和共享资源保留，重建不会覆盖历史发行包。

准备 Node.js 22 LTS 和 Git；CI 也使用 Node.js 22。维护者本机的 Node.js 24 曾在处理大型特效运行时数据时异常退出，因此构建与回归优先使用已验证的 22.x。在仓库目录执行：

```sh
npm start
```

无需安装第三方 npm 包。浏览器打开 <http://localhost:8787/>，点“联机大厅”默认连接内置云服务，可创建房间、通过房间码或公开列表加入，也可使用独立观战席。资源从本机加载，联机数据发往云端。

本地开发联机时在大厅选择“局域网”，同一局域网的协作者使用服务端打印的“好友连接”地址；保持服务端运行并允许相应端口。离线作战仍在游戏内提供。开发与自动化测试应使用隔离本地服务，避免把测试房间建在公网。

指定其他端口：

```sh
npm start -- --port 8788
```

按 `Ctrl+C` 停止。此启动方式把日志、地图工作室数据、平衡设置、界面设置和录像写入 `.local/`；它们不进入 Git。已有的 `ARK_*` 环境变量可覆盖对应位置。

本次云联机包不附带 Radmin 安装程序，使用内置云大厅无需 VPN；局域网入口继续保留。旧版本的第三方工具不会加入本仓库。

## 目录与修改

| 路径 | 用途 |
| --- | --- |
| `game/moba_single.html` | 浏览器游戏入口 |
| `game/lan-server.cjs` | HTTP 与局域网房间服务 |
| `game/lan-core.cjs` | 服务端对局逻辑 |
| `game/lan-config.json` | 地图、干员与平衡配置 |
| `game/PRTS地图编辑器.html` | 地图编辑器 |
| `game/editor-map.js` | 地图编辑器数据入口 |
| `game/assets/` | 当前运行包的脚本、图像、动画和音频 |
| `game/assets-manifest.json` | 资源文件名、类型与字节数 |
| `frozen/hex206-preview/game/` | 可从干净检出恢复的2.0.6冻结预览；原字节与HEX007库存一致 |
| `heroes/` | 干员规则、客户端注册、原版素材元数据和技能表现的维护源文件 |
| `art-source/` | 地图与技能美术模块、已纳入仓库的几何／贴图及来源记录 |
| `tools/` | 启动、构建、校验、内容补丁及专项验证脚本 |
| `native/` | PC 启动器、Android 原生壳与显式指定工具链的打包入口 |
| `docs/releases/` | 发行游戏文件哈希、安装包哈希与验证范围 |

这个基线含构建后的 `runtime-*.js`，以及干员、美术与平台原生维护源文件。完整的外部素材提取工程、原始录像／离线验收目录和平台签名密钥仍由维护者保管。修改游戏规则时，需要同时检查客户端与服务端表现；客户端、服务端和配置应来自同一版本。

干员变更优先从 `heroes/` 与对应的 `art-source/` 模块维护，再使用适用的补丁工具更新运行时及资源清单。历史版本脚本可能只接受特定输入基线；专项 GPU 截图需要本机浏览器，重新提取原素材还需要相应的源资源，不能将全部 `test-*` 脚本视为默认 CI。当前启动、构建与 CI 检查不需要这些外部资料。

当前移速方案由 `theresis-speed191.cjs` 只调整特雷西斯；`patch-speed191.cjs` 保留的是早期全局移速备选，默认集成使用前者。Q 图集的默认测试验证仓库内图片；如需额外复核原始帧，可执行 `node tools/test-theresis-q191.cjs --native-source=<原帧目录>`。音效测试同样可通过 `--native-source=<原始音频目录>` 增加原文件哈希核对。

协作时从 `main` 新建功能分支，通过 PR 合并。`main` 用作已验证的协作基线，PC／Android 安装包通过仓库 Releases 分发。旧地图与现有地图 ID 保留。

历史1.9.7优化维护模块位于 `art-source/optimization197/`，薇薇安娜维护源位于 `art-source/viviana196/`。`compose-*` 和 `patch-release*` 是按明确旧版输入运行的历史生成步骤，部分要求本地归档和验收报告；不要在当前 `game/` 或冻结预览上直接运行旧安装器。便携源码构建仍使用 `npm run build`，同时携带历史基线、维护源、流程台账及2.0.6冻结快照；提取后仍分别使用 `npm start` 或 `npm run preview:hex206`。修改后须重新生成运行时、更新文件哈希与UTF-8字节清单并重新验证，不能只改维护模块就宣称产品已更新。

协作者 PR #6 的兵线改动通过 `art-source/upstream/pr6/` 的有界适配器接入，客户端 CORE23 与服务端使用相同的碰撞、索敌和兵线导航代码；不以旧 PR 整份运行时覆盖本轮干员修复。启用 PR6 后，旧194小兵分离器只保留兼容标识，避免同时运行两套分离逻辑。`test-minion-separation194.cjs --legacy-reference` 是旧逻辑的独立回归；当前兵线由 PR6 专项及 server／CORE23 两套原始小兵测试验证。

`art-source/vfx194/` 保存原生粒子、普通网格、材质通道、骨骼与父级变换的适配源。模型附着特效使用原父级矩阵定位；游戏范围提示使用实际对局半径。画面核对需要覆盖双方的普攻、Q／E／R、技能完整阶段和结束清理；粒子数量、测试通过或近景截图不能单独证明正常游戏视角下的表现合格。

`art-source/summoners194/` 维护七种召唤师技能及恢复、回城九枚原生SVG图标，统一BP、选人、部署与PC／手机HUD。图标初始化在默认恢复图被捕获前替换，保留干员专属医疗探机和手机独立回城通路；旧图标资源继续保留。

`art-source/playerhud194/` 维护紧凑玩家信息区；后续 `art-source/ammo-hud1951/` 已将弹药状态统一放回角色头顶蓝条下方，其他资源与控制状态位置保留。不要只应用早期 HUD 模块覆盖后加的弹药布局。

电脑底栏在Q／E／R右侧显示已持有的主动装备、原背包数字快捷键和真实冷却；目标类装备点击后左键选点，右键或Esc取消，没有主动装备时收起。`controls194` 仅在局内隐藏地图标题子块，保留战斗时钟；电脑操作菜单移到左上角，退局恢复标题。`shop194` 保留金币增长时的搜索与滚动状态，并压紧低高度手机横屏的商店头尾区域，使装备详情和购买按钮都可用。

`art-source/jian193/`、`art-source/jian194/`、`art-source/texas194/`、`art-source/minions194/` 和 `art-source/combat194/` 保存所选原生阶段及来源记录。重新提取素材需要维护者本机客户端，运行游戏与默认 CI 不需要这些外部文件。`controls194` 提供仅训练营生效的逐干员前摇／保护调节；正式对局保持原始普攻时序。`config194` 将离线防御塔规则同步到本次发布的六层升温上限。

提交前执行：

```sh
npm run check
npm run test:regression
```

校验会检查必需文件、资源清单与字节数、服务端与工具脚本语法、超过 100 MiB 的文件、禁入文件类型，以及常见凭据特征；发现凭据特征时只打印文件路径。校验通过后，启动游戏并实际验证本次修改涉及的功能。

替换资源时同时更新资源清单；已按内容命名的资源修改后应使用新的文件名，并更新引用。请勿把 `node_modules`、本地日志、录像、报告、EXE/APK 或签名材料加入提交。

## 持续集成（CI）

GitHub Actions 配置位于 `.github/workflows/ci.yml`。推送 `main` 或创建、更新 PR 时，会在 Linux 和 Windows 的 Node.js 22 环境中自动执行，避免同一 PR 提交同时触发两份重复检查：

检查／构建与回归分别运行，回归分成三组并行。当前默认回归根据 `game/` 版本选择2.0.3的来源、指令／小兵、凯尔希、塔露拉、火雨及原生桥合同检查；旧版清单与夹具仍保留为历史工具。检查任务还会单独核对2.0.6 tracked快照并恢复它，执行个人金币攻速、敌方减益／降级和服务端／嵌入内核一致性与寻路检查。恢复不修改冻结内容，不读取缺失的本机报告来补通过，不授予正式发布、视觉或设备性能批准。

1. `npm run check`：校验资源清单、文件大小、引用、服务端及工具脚本语法和常见凭据特征。
2. `npm run test:regression`：运行仓库自带资源可完成的全部回归（清单以 `tools/ci-regression.cjs` 为准），覆盖干员规则、护盾、试炼及卡点寻路、普攻时钟、音效、载入立绘、手机布局、建房选人、高地兵线、手动目标、训练调节、泉水防守、原版小兵，以及粒子时钟、原版材质、普通特效网格、透明混合、网格顶点色和夏日艾雅法拉水弹。这些自动测试验证规则与接入合同，画面质量另需正常游戏视角的浏览器复核。
3. `npm run build`：生成便携运行目录，包含 `heroes/` 和 `art-source/`，补丁工具可找到维护源模块。
4. `node tools/ci-smoke.cjs`：检查构建后的客户端 JavaScript 语法，启动构建产物，验证状态接口、游戏入口及静态资源。

项目没有第三方 npm 依赖，因此 CI 无需运行 `npm install` 或 `npm ci`。启动测试使用临时端口和临时数据目录，结束后会关闭测试服务并清理数据。

在 GitHub 仓库的 **Actions → CI** 查看检查结果；PR 中也会展示检查状态。工作流合并到 `main` 后，还可以通过 **Run workflow** 手动触发。自动检查不代替浏览器内的移动、攻击与联机体验验证。

本地复现 CI（需要全新的 `dist/` 输出目录）：

```sh
npm run check
npm run test:regression
npm run build
node tools/ci-smoke.cjs
```

工作流采用只读仓库权限，并固定官方 Action 的提交版本；语法说明见 [GitHub Actions 官方文档](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)。

## 生成便携运行目录

```sh
npm run build
```

生成的 `dist/` 包含游戏、启动脚本和说明，在安装了 Node.js 的另一台电脑上进入 `dist/` 后也可执行 `npm start`。构建输出被 Git 忽略，构建过程不会生成安装程序。

## 更新运行基线

维护者可从已经验证的完整 `game` 目录导入；目标 `game/` 必须尚不存在，脚本不会覆盖现有源码：

```sh
npm run import -- "path/to/verified-release/game"
npm run check
```

导入仅接受约定的游戏入口和资源清单列出的资源，会排除 EXE/APK、签名及凭据文件，并同步删除资源清单中的禁入项。后续版本更新应先在独立分支或独立工作目录核对差异，再合并。

## 离线共享

维护者可以把已提交的仓库制作为 Git bundle，协作者可离线克隆并继续保留版本历史：

```sh
git clone path/to/ark-moba.bundle ark-moba
cd ark-moba
npm start
```

Git bundle 不包含尚未提交的修改，也不会自动建立 GitHub 远程仓库。远程仓库建立后，由维护者提供私有仓库地址并授予协作者访问权限。

## 素材与授权

仓库包含《明日方舟》相关及其他第三方素材，相关名称、角色、美术、动画和音频的权利归各自权利人所有。本仓库没有为这些素材授予开源许可，也不代表已获得公开分发或商业使用授权。项目代码的授权方式尚未指定；需要公开、转载或改变分发范围时，应先确认相应权利与授权。
