# 灰烬交汇 · Unity 独立工程

**Unity Hub 打开 `AM-Unity/unity`。** 本目录自带 Unity 客户端所需的对局输入、地图素材和构建脚本。编辑器只读取 `AM-Unity` 下的数据。修改仓库顶层的网页版不会自动更新客户端。

## 2.5.10 双端联机版

电脑和安卓共用 5v5 规则、普攻时序和提丰的眩晕间隔。Windows 单机出战页可以进入特雷西斯、血魔大君的试炼，选择合约或粘贴行动码，结算后可把战报保存到系统图片目录下的“灰烬交汇/危机合约”。

### 操作设置

- 安卓可在大厅「操作」或「局内设置」中打开「自定义按键」。拖动按键调整位置，选中后用加减键按 5% 调整大小，范围为 75%～125%。可重置单键或恢复默认，点「保存」后在本机生效。联机对局不会暂停。
- PC 按 F2 切换自由镜头，鼠标贴住画面下边缘即可持续向下移动视角。

### 装备商店

- PC 顶部、触屏左侧可以选用途。商品、合成树、配装和背包用图标底部的色条标示品质，按装备原价分档。白色为 500 及以下，绿色为 501–999，蓝色为 1000–1999，紫色为 2000–2999，金色为 3000 及以上。抵扣和对局价格倍率不影响品质。点击搜索框旁的「筛选」可按属性、阶位或主动效果筛选。对局货币为源石锭。默认按金、紫、蓝、绿、白分区，分区标题依次用七边形、六边形、五边形、菱形、三角形标记品质，各区按原价从高到低排列。点分区标题可折叠或展开。「推荐」保留出装顺序，手动选「价格」可切换全局低价优先、高价优先和默认顺序。
- PC 悬停图标可查看名称、品质和原价。点商品图标在右侧查看合成树，点价格可直接购买。点材料可单独查看并购买，再点「上一级」返回。已抵扣的材料带有勾选标记，底部显示还需支付的金额。
- 点底部背包里的装备，可在右侧「可合成为」查看升级方向。选「装备详情」查看说明，切到「配装」后点商品图标编辑出装顺序。PC 备战配装页也能从合成树中选装备加入方案。

### 2.5.10 平衡调整

本工程使用 Unity 2022.3.57f1c2。Windows 离线构建入口为 `BuildLanClient.OfflineWindows`，输出目录为 `unity/Builds/Windows-Offline-2.5.10`。

| 项目 | 2.5.9 | 2.5.10 |
| --- | --- | --- |
| 左乐 Q 高 / 中 / 低血量总倍率 | 140 / 220 / 300% | 130 / 200 / 260% |
| 左乐 E 额外攻击力 | +140% | +120% |
| 左乐 R 满级扇形与额外伤害全中 | 504% + 144% | 532.8% + 151.2% |
| 防御塔和水晶无兵线时的额外减伤 | 0% | 85% |
| 5V5 防御塔生命 / 射程 | 3750 / 20 | 5625 / 21 |
| 1V1 和双试炼防御塔生命 / 射程 | 6000 / 17 | 9000 / 18 |
| 近战兵、远程兵初始生命 / 攻击 | 320 / 32 | 288 / 28 |
| 攻城兵初始生命 / 攻击 | 672 / 48 | 604.8 / 42 |
| 钵海收割者基础生命 / 攻击 | 2600 / 180 | 2340 / 158 |

- 左乐命中时恰好半血按中档计算。以开 E 前的攻击力为基准，低血量 E 接 Q 从 720% 降到 572%，E 接满级 R 全中从 1555.2% 降到 1504.8%。
- 四档费用兵线以及血魔大君试炼的专属兵同样降低基础生命、攻击。每 90 秒成长一次，第 20 档封顶。原始数值仅作为计算成长增量的基准，保留旧版每一档的取整差，后期仍有固定绝对差值。
- [查看全部 25 行前后对照](tools/balance/2.5.10.json)。首进公告和备战页回看共用同一份版本记录。
- 从本目录运行 `node tools/tests/unity-balance-2510.cjs`，再运行 `node tools/tests/crystal-wave.cjs`、`node tools/tests/unity-balance-r1.cjs` 和 `node tools/tests/unity-balance-r2.cjs`。这些规则测试不包含 Windows 图形和键鼠验收。

## 2.5.9 · Windows 单机

本版使用 Unity 2022.3.62f3c1。调用 `BuildLanClient.OfflineWindows` 后，在 `unity/Builds/Windows-Offline-2.5.9` 查看 Windows 成品。正式打包和上版对比从主仓库的 Windows 流程执行。

- 首次进入会显示这一版的平衡调整，可在备战页的「版本公告」回看自 2.5.6 起的记录。修改说明要先同步 `unity/balance` 的版本清单，再冻结源码。
- 训练与单挑模式的小兵从己方水晶出发，双端常规 5v5 沿用地图预设的兵线起点与避障规则。更新了大小龙的招式、精简击杀播报、耀骑士临光满层效果和玛恩纳特效。两名可选首领与试炼对手使用各自的基础属性。
- 常规对局结束后可查看评分及数据对比，试炼保留专属战报与保存。调整适用范围详见本版平衡榜。
- 规则回归可运行 `node tools/tests/crystal-wave.cjs`、`node tools/tests/unity-balance-r1.cjs` 和 `node tools/tests/unity-balance-r2.cjs`。

十人版按[公网房间说明](tools/room-relay/README.md)准备本机中继配置。执行 `BuildLanClient.TenWindows` 会在 `unity/Builds/Windows-5v5` 生成包含联机助手的客户端。执行 `BuildLanClient.TenAndroid` 生成 `unity/Builds/Android-5v5/AshLAN.apk`。Windows 请完整解压后启动 `AshLAN.exe`，游戏会按需调用助手。

本次更新在原有的 Windows 和 Android 联机客户端上合入了 `codex/unity-port254` 的单机玩法和战斗表现。工程仍使用 **Unity 2022.3.57f1c2**。两边的功能对比、验证方法与兼容范围见[合并记录](CHANGELOG.md)。

- Windows 单人对战可选「海克斯 5v5」。按 `H` 收起或打开面板，选卡时按 `1`、`2`、`3` 确认。
- 从「备战配置 → 装备 / 配装」管理本机方案。每名干员可保存三套，启用后在下一场本机对局中使用。
- 从「地图与规则 → 单挑外观」切换天律长廊、猩红长廊和机关直道。大君试炼固定使用猩红长廊。
- Windows 战斗中按 `J` 切换建筑射程，按 `F3` 切换帧率。原有两套操作方案、触屏和房间入口保留。

## 十人公网房间

Windows 房主进入「联机组队 → 公网房间」，选择 5v5 地图。用自己的樱花账号时开启「个人中继 · 樱花」，点击「创建 10 人国内房间」。房主将 8 开头的 14 位房号发给队员，PC 和安卓均可粘贴加入。旧版个人房须更新后重建。固定中继保留 9 开头的 8 位房号。十人含房主，普通中继的真人上限由服务分配。

打包十人版时，按[房主配置](tools/room-relay/README.md)准备辅助程序。每个构建目录都需要本机忽略的 `unity/Assets/Resources/AMRelay.txt`，只填写同一个公开域名和端口。Windows 十人版会打包房主助手和通过校验的 frpc。请勿将个人配置、密钥或隧道 ID 放进客户端。批处理用 `-executeMethod BuildLanClient.TenWindows` 和 `-executeMethod BuildLanClient.TenAndroid`，缺少有效节点时构建会停止。

## 第一次打开

1. 准备 Unity **2022.3.57f1c2**、Python 3.9 或更高版本和 64 位 MinGW-w64 GCC。确保 `gcc -dumpmachine` 显示 `x86_64-w64-mingw32`。
2. 关闭编辑器，从仓库根目录运行下列命令。首次还原会下载指定版本的 PuerTS 3.0.5，校验文件并编译 Windows 桥接库。若 GCC 不在 PATH 中，可在还原命令后追加 `--windows-compiler "路径\gcc.exe"`。

   ```powershell
   Set-Location AM-Unity
   python -B native/unity-match/restore.py --platform windows
   python -B native/unity-match/restore.py --verify-only --platform all
   ```

3. 在 Unity Hub 添加 `AM-Unity/unity`，等待导入完成。首次导入需要 Unity 包源和 OpenUPM，或本机已有对应缓存。打开 [LanArena.unity](unity/Assets/LanArena.unity)，点击 Play。
4. 从编辑器的 LAN 菜单选择 Build Windows client 或 Build Android client。生成物在 `unity/Builds`。Android 构建需要对应平台模块和工具链。

除上面第一条切换目录的命令外，本文的路径和命令均以 `AM-Unity/` 为起点。[客户端操作手册](unity/README.md) 还记录了原开发环境的发布工具和报告，其中部分链接依赖外部文件。

## 工程结构速查

**找角色先看 [Operators](unity/Assets/Resources/Operators) 里的预制体，找动作贴图看 [Actors](unity/Assets/Resources/Actors)。** 在 Unity 的 Project 窗口里从 `Assets` 开始找，在磁盘上则从 [unity/Assets](unity/Assets) 开始。下方链接都相对于本文件所在目录。

[角色与技能](#角色与技能) · [角色名字与编号](#角色名字与编号) · [地图与场景](#地图与场景) · [界面与玩法代码](#界面与玩法代码) · [日常版本管理](#日常版本管理)

### 角色与技能

以 **陈（`chen`）** 为例。在 Project 窗口搜索 `chen t:Prefab` 可找到她的预制体。找其他角色时，把文件名里的 `chen` 换成下表中的 ID。

| 想找什么 | 从哪里开始 | 具体看什么 |
| --- | --- | --- |
| 战场角色与动画 | [Resources/Operators](unity/Assets/Resources/Operators) | [chen.prefab](unity/Assets/Resources/Operators/chen.prefab) 挂载角色组件，[chen.anim](unity/Assets/Resources/Operators/chen.anim) 包含待机、移动、普攻、Q、E、R、倒地和展示八段动作 |
| 动作图集、时长与锚点 | [Resources/Actors](unity/Assets/Resources/Actors) | [chen.png](unity/Assets/Resources/Actors/chen.png) 是分帧图集，[chen.json](unity/Assets/Resources/Actors/chen.json) 记录各段动作的时长、锚点和缩放 |
| 角色头像与装备图标 | [BattleMedia.json](unity/Assets/Resources/BattleMedia.json) → [Icons](unity/Assets/Resources/Icons) | 在 `heroes` 中找 `"id":"chen"`，给对应的 `icon` 路径补上 `.png` 即可定位头像。装备按 `items` 查找 |
| 技能按钮图标 | [Resources/SkillIcons](unity/Assets/Resources/SkillIcons) | 槽位 0、1、2 依次对应 [Q 鞘击](unity/Assets/Resources/SkillIcons/chen_0.png)、[E 赤霄·拔刀](unity/Assets/Resources/SkillIcons/chen_1.png)、[R 赤霄·绝影](unity/Assets/Resources/SkillIcons/chen_2.png) |
| 技能特效 | [Resources/SkillFX](unity/Assets/Resources/SkillFX) | [chen_0_cast.png](unity/Assets/Resources/SkillFX/chen_0_cast.png) 用于施放，[chen_0_hit.png](unity/Assets/Resources/SkillFX/chen_0_hit.png) 用于命中。图集索引见 `index.json`，表现参数见 `styles.json`。薇薇安娜单独使用 [VivianaFX](unity/Assets/Resources/VivianaFX) |
| 动作与特效播放 | [Scripts/Actors](unity/Assets/Scripts/Actors) | [OperatorMotion.cs](unity/Assets/Scripts/Actors/Motion/OperatorMotion.cs) 决定动作与时机，[SkillEventRouter.cs](unity/Assets/Scripts/Actors/Core/SkillEventRouter.cs) 分发技能事件，[SkillPresentation.cs](unity/Assets/Scripts/Actors/Core/SkillPresentation.cs) 处理画面表现 |
| 战斗音效 | [BattleAudio.json](unity/Assets/Resources/BattleAudio.json) → [Audio](unity/Assets/Resources/Audio) | 按角色 ID 和施放、命中等事件查找音效路径，对应的文件扩展名为 `.wav` |
| 小兵、召唤物与野怪 | [Units](unity/Assets/Resources/Units) · [Neutrals](unity/Assets/Resources/Neutrals) | 前者包含小兵、无人机等，后者包含野怪和首领。单位外观的选择逻辑见 [FieldUnitArt.cs](unity/Assets/Scripts/Battle/UnitVisuals/FieldUnitArt.cs) |

**改角色数值或技能效果**时，普通对局先查 [game/lan-config.json](game/lan-config.json) 的 `heroes.chen.base`、`heroes.chen.talents` 和 `heroes.chen.skills`。例如初始生命值对应 `heroes.chen.base.hp`。实际技能结算还要看 [game/lan-core.cjs](game/lan-core.cjs)。改完按下文的同步步骤更新战斗数据。C# 训练模式有单独的技能实现，例如 [DuelChen.cs](unity/Assets/AshRules/Sim/DuelChen.cs)。

**修改动作图集后**，可在停止播放时运行 **LAN → Refresh operator sprite tracks from atlases**。该命令会按图集刷新全部角色的精灵轨道，手动改过的精灵帧会被覆盖。先保存改动，再检查 Git 差异。导入逻辑见 [OperatorAuthoring.cs](unity/Assets/Editor/Actors/OperatorAuthoring.cs)。

**战场干员大小**按脚底锚点到头顶的主体高度统一到 5.75 个世界单位。编辑器从待机和移动帧估算主体占单格的比例，保存到 [OperatorHeights.json](unity/Assets/Resources/OperatorHeights.json)。导入干员或刷新精灵轨道时会自动更新，也可单独运行 **LAN → Refresh operator body heights**。战场生成干员时按形态应用一次校正，保留各动作的取景缩放。更换图集后如果脚底偏离阴影，检查每段动作的 `pivotX`、`pivotY` 与精灵切片是否一致。

### 角色名字与编号

下表列出 45 名配置干员，点击 ID 可定位预制体。42 名可直接出战，特雷西斯和血魔大君通过试炼解锁，阿米娅可在本地试用。参见[新增干员、编成与联机操作](OperatorMigration.md)。

| 角色 | ID / 预制体 | 角色 | ID / 预制体 |
| --- | --- | --- | --- |
| 阿米娅 | [`amiya`](unity/Assets/Resources/Operators/amiya.prefab) | 玛恩纳 | [`mlynar`](unity/Assets/Resources/Operators/mlynar.prefab) |
| 阿斯卡伦 | [`ascln`](unity/Assets/Resources/Operators/ascln.prefab) | Mon3tr | [`mon3tr`](unity/Assets/Resources/Operators/mon3tr.prefab) |
| 风笛 | [`bagpipe`](unity/Assets/Resources/Operators/bagpipe.prefab) | 泥岩 | [`mudrock`](unity/Assets/Resources/Operators/mudrock.prefab) |
| 刻俄柏 | [`ceobe`](unity/Assets/Resources/Operators/ceobe.prefab) | 耀骑士临光 | [`nearl2`](unity/Assets/Resources/Operators/nearl2.prefab) |
| 陈 | [`chen`](unity/Assets/Resources/Operators/chen.prefab) | 赛雷娅 | [`saria`](unity/Assets/Resources/Operators/saria.prefab) |
| W | [`cqbw`](unity/Assets/Resources/Operators/cqbw.prefab) | 黑 | [`schwarz`](unity/Assets/Resources/Operators/schwarz.prefab) |
| 酒神 | [`dionysus`](unity/Assets/Resources/Operators/dionysus.prefab) | 淬羽赫默 | [`silence2`](unity/Assets/Resources/Operators/silence2.prefab) |
| 夕 | [`dusk`](unity/Assets/Resources/Operators/dusk.prefab) | 史尔特尔 | [`surtr`](unity/Assets/Resources/Operators/surtr.prefab) |
| 新约能天使 | [`exusiai`](unity/Assets/Resources/Operators/exusiai.prefab) | 琳琅诗怀雅 | [`swire2`](unity/Assets/Resources/Operators/swire2.prefab) |
| 艾雅法拉 | [`eyja`](unity/Assets/Resources/Operators/eyja.prefab) | 缄默德克萨斯 | [`texas2`](unity/Assets/Resources/Operators/texas2.prefab) |
| 澄闪 | [`gdglow`](unity/Assets/Resources/Operators/gdglow.prefab) | 特雷西斯 | [`theresis`](unity/Assets/Resources/Operators/theresis.prefab) |
| 歌蕾蒂娅 | [`gladiia`](unity/Assets/Resources/Operators/gladiia.prefab) | 提丰 | [`typhon`](unity/Assets/Resources/Operators/typhon.prefab) |
| 遥 | [`haruka`](unity/Assets/Resources/Operators/haruka.prefab) | 乌尔比安 | [`ulpian`](unity/Assets/Resources/Operators/ulpian.prefab) |
| 星熊 | [`hsguma`](unity/Assets/Resources/Operators/hsguma.prefab) | 薇薇安娜 | [`viviana`](unity/Assets/Resources/Operators/viviana.prefab) |
| 伊内丝 | [`ines`](unity/Assets/Resources/Operators/ines.prefab) | 望 | [`wang`](unity/Assets/Resources/Operators/wang.prefab) |
| 锏 | [`jian`](unity/Assets/Resources/Operators/jian.prefab) | 维什戴尔 | [`wisdel`](unity/Assets/Resources/Operators/wisdel.prefab) |
| 逻各斯 | [`logos`](unity/Assets/Resources/Operators/logos.prefab) | 左乐 | [`zuole`](unity/Assets/Resources/Operators/zuole.prefab) |
| 塔露拉 | [`talulah`](unity/Assets/Resources/Operators/talulah.prefab) | 凯尔希 | [`kaltsit`](unity/Assets/Resources/Operators/kaltsit.prefab) |
| 莱伊 | [`ray`](unity/Assets/Resources/Operators/ray.prefab) | 麦哲伦 | [`magallan`](unity/Assets/Resources/Operators/magallan.prefab) |
| 老鲤 | [`lee`](unity/Assets/Resources/Operators/lee.prefab) | 斯卡蒂 | [`skadi`](unity/Assets/Resources/Operators/skadi.prefab) |
| 血魔大君 | [`duke234`](unity/Assets/Resources/Operators/duke234.prefab) | 仇白 | [`qiubai`](unity/Assets/Resources/Operators/qiubai.prefab) |
| 赫拉格 | [`hellagur`](unity/Assets/Resources/Operators/hellagur.prefab) | 重岳 | [`chongyue`](unity/Assets/Resources/Operators/chongyue.prefab) |
| 弑君者 | [`crownslayer`](unity/Assets/Resources/Operators/crownslayer.prefab) | — | — |

### 地图与场景

主场景是 [LanArena.unity](unity/Assets/LanArena.unity)。三张地图共用这个场景。5v5 可选潮痕遗迹和圣堂遗迹，单挑使用机关直道。在编辑器中可通过 **LAN → 地图工作台** 定位地图。

| 地图 | 场景入口 | 布局与美术素材 |
| --- | --- | --- |
| 机关直道 | [prts-duel149h.prefab](unity/Assets/Resources/Battlefields/prts-duel149h.prefab) | [Arenas](unity/Assets/Resources/Arenas) 内以 `prts-duel149h` 开头的贴图与数据 |
| 潮痕遗迹 | [TideField.cs](unity/Assets/Scripts/Battle/Environment/TideField.cs) | [地表、夜海、草地和小地图](unity/Assets/Resources/AshTide11) · [地图配置](game/lan-config.json) |
| 圣堂遗迹 | [sanctuary-forest-185.prefab](unity/Assets/Resources/Battlefields/sanctuary-forest-185.prefab) | [地表与小地图](unity/Assets/Resources/Relief/sanctuary-forest-185) · [布局与蒙版](art-source/terrain5v5/sanctuary-forest-185) |

- **改装饰和地标**可从 [CityLandmarks](unity/Assets/CityLandmarks)、[Blender 源模型](art-source/terrain5v5/blender/models) 和 [地图编辑器脚本](unity/Assets/Editor/Maps) 入手。圣堂手工摆放的装饰放在预制体的 `Relief/Handplaced` 下，避免重建时丢失。
- **调整地图光效**时，在 [ArenaAtmosphere.cs](unity/Assets/Scripts/Maps/ArenaAtmosphere.cs) 改粒子的分布、数量和颜色，在 [ArenaAtmosphere.shader](unity/Assets/Resources/ArenaAtmosphere.shader) 改形状和运动。直道灯带见 [RunwayLights.shader](unity/Assets/Resources/RunwayLights.shader)，水光和云影见 [Relief.shader](unity/Assets/Resources/Relief/Relief.shader)。这些效果在进入对局时生成，随回放时间变化。用 Unity 的 `-batchmode -executeMethod ArenaAtmosphereSmoke.Run` 可检查暂停、跳转和迷雾遮挡，需启用图形设备。
- **改塔位、兵线和碰撞**要同步检查对局数据。圣堂布局见 [TwinMoon.json](unity/Assets/Resources/Match/TwinMoon.json)，其他地图的兵线塔位见 [LaneTowers.json](unity/Assets/Resources/Match/LaneTowers.json)。只移动预制体中的模型不会更新对局判定。
- **调整当前 5v5 圣堂野区**时，在 [LocalMatch.js.txt](unity/Assets/Resources/LocalMatch.js.txt) 的 `ashOpenJungle` 中改墙体，`ashGrandSanctuary` 中改草丛。碰撞轮廓变化后，同步更新 `ashCreateWalkGrid` 的布局签名。用 **LAN → Maps → Bake Reed Ford** 重建 [第 10 版地形与小地图](unity/Assets/Resources/Relief/GardenSanctuary)，再运行 `node --test tools/tests/sanctuary-navigation.test.cjs` 检查通路、草丛视野和贴墙移动。保留 `Tideworks` 和 `OpenSanctuary` 供第 8、9 版录像及共用模型使用。

### 界面与玩法代码

| 功能 | 代码或资源入口 |
| --- | --- |
| 登录、编成、操作设置 | [Scripts/Frontend](unity/Assets/Scripts/Frontend) 中的 [FrontEnd.cs](unity/Assets/Scripts/Frontend/Startup/FrontEnd.cs)、[RosterBrowser.cs](unity/Assets/Scripts/Frontend/Operators/RosterBrowser.cs)、[ControlScheme.cs](unity/Assets/Scripts/Frontend/Settings/ControlScheme.cs)。编成排序和职业文案在 [FrontEnd/Roster.json](unity/Assets/Resources/FrontEnd/Roster.json) |
| 战场画面、战斗栏、商店 | [Battlefield.cs](unity/Assets/Scripts/Battle/Environment/Battlefield.cs)、[BattleDock.cs](unity/Assets/Scripts/Battle/HUD/BattleDock.cs)、[ShopCatalog.cs](unity/Assets/Scripts/Battle/Shop/ShopCatalog.cs)。装备配置见 `game/lan-config.json` 的 `items` |
| 镜头、移动、技能瞄准和触屏 | [BattleCamera.cs](unity/Assets/Scripts/Battle/CameraAndMap/BattleCamera.cs)、[MovementInput.cs](unity/Assets/Scripts/Battle/Movement/MovementInput.cs)、[SmartCast.cs](unity/Assets/Scripts/Battle/Skills/SmartCast.cs)、[MobileBattleInput.cs](unity/Assets/Scripts/Battle/Touch/MobileBattleInput.cs) 和 [MobileBattleHud.cs](unity/Assets/Scripts/Battle/Touch/MobileBattleHud.cs) |
| 地形、小地图、地图工作室 | [Scripts/Maps](unity/Assets/Scripts/Maps) 中的 `ArenaRelief.cs`、`TacticalMap.cs` 和 `MapWorkshop.cs` |
| 普通对局与原生桥接 | [EmbeddedMatch.cs](unity/Assets/Scripts/Battle/Match/EmbeddedMatch.cs) 通过 [原生桥](native/unity-match/bridge.c) 调用 [LocalMatch.js.txt](unity/Assets/Resources/LocalMatch.js.txt)。Windows 和 Android 插件在 [Plugins](unity/Assets/Plugins) |
| C# 训练、1v1、三路兵线 | [AshRules/Sim](unity/Assets/AshRules/Sim) 中的 `TrainingMatch.cs`、`DuelMatch.cs` 和 `LaneMatch.cs`。读取规则配置见 [RuleCatalog.cs](unity/Assets/AshRules/Content/RuleCatalog.cs) |
| 大厅、禁选、直连与回放 | [Scripts/Networking](unity/Assets/Scripts/Networking) 中的 [LanClient.cs](unity/Assets/Scripts/Networking/Client/LanClient.cs)、[DraftRoom.cs](unity/Assets/Scripts/Networking/Client/DraftRoom.cs) 和 [NativeRoom.cs](unity/Assets/Scripts/Networking/Rooms/NativeRoom.cs)。录像读写在 [Scripts/Replay](unity/Assets/Scripts/Replay) |
| 数据同步、打包与测试 | [MatchResources.cs](unity/Assets/Editor/Build/MatchResources.cs) 同步对局资源，[BuildLanClient.cs](unity/Assets/Editor/Build/BuildLanClient.cs) 提供构建入口。测试分布在 [Editor/Tests](unity/Assets/Editor/Tests) 和 [Scripts/Tests](unity/Assets/Scripts/Tests) |

## 哪些文件需要一起保存

| 路径 | 用途 |
| --- | --- |
| `unity/Assets`、`unity/Packages`、`unity/ProjectSettings` | 资源、脚本、场景、插件、包版本与工程配置。保留所有 .meta 和 packages-lock.json |
| `game` | 编辑器读取 lan-core.cjs、lan-config.json、lan-server.cjs 来更新战斗数据。这里只保留这三个输入，网页版位于仓库顶层的 [game](../game) 目录 |
| `art-source` | 地图重建用的蒙版、布局、地标以及防御塔和核心素材 |
| `native/unity-match`、`.local/unity-match` | 插件构建工具、桥接源码和 Android 校验记录。Windows 校验记录随本机构建生成 |
| `tools/tests/fixtures` | 旧版回放兼容性测试样例 |

### 同步对局数据

修改干员技能、天赋或特殊机制时，先看[技能配置和生成流程](game/skills/README.md)与[干员制作 Skill](../.agents/skills/ashlan-operator/SKILL.md)。从仓库根目录执行 `node AM-Unity/tools/build-skills.cjs` 生成对局数据，再运行 `node AM-Unity/tools/build-skills.cjs --check` 核对客户端资源。

下表的 `game/` 指 [AM-Unity/game](game/)。[同步脚本](unity/Assets/Editor/Build/MatchResources.cs) 将结果写入 [Assets/Resources/Match](unity/Assets/Resources/Match/)。这个目录同时存放地图输入和生成文件。

| 要修改的内容 | 编辑的源文件 | 同步生成的文件 |
| --- | --- | --- |
| 干员技能、天赋和模式覆盖 | `game/skills/operators/*.json` | `game/lan-config.json` 的干员字段、`game/patriot/hero.json`、`Config.bytes` 的干员字段 |
| 对局内核与技能行为 | `game/lan-core.cjs` 标记区外的逻辑、`game/skills/shared/*.js`、`game/skills/behaviors/*.js` | `game/lan-core.cjs` 的标记区、`Core.bytes` |
| 规则配置、地图布局与塔体轮廓 | `game/lan-config.json` 和 Match 目录下的 `TwinMoon.json`、`LaneTowers.json`、`TowerFootprints254.json` 中对应的文件 | `Config.bytes` |
| 禁选逻辑 | `game/lan-server.cjs` 中的禁选代码 | `Draft.bytes` |
| 地图工作室逻辑 | `game/lan-server.cjs` 中的地图工作室代码 | `Studio.bytes` |

1. 修改对应源文件。直接编辑上述 `.bytes` 文件的改动可能在下次同步时被覆盖。
2. 在 Unity 中执行 **LAN → Sync AM-main battle data**。
3. 查看 Git 差异，核对受影响的输出，再一起提交源文件和实际变化的生成文件。例如只调整干员基础生命值时，重点检查 `lan-config.json` 和 `Config.bytes`。

## 导入验证

保存工作并关闭此工程的编辑器。从 `AM-Unity/` 执行下面的命令，把 `$editor` 替换为本机的 Unity 编辑器路径。测试覆盖对局、回放、输入和本机联机。

```powershell
$editor = 'C:\Program Files\Unity\Hub\Editor\2022.3.57f1c2\Editor\Unity.exe'
& $editor -batchmode -nographics -quit -projectPath "$PWD\unity" -executeMethod BuildLanClient.VerifyClient -logFile "$PWD\verify.log" | Out-Null
Get-Content .\verify.log | Select-String '_PASS|Exiting batchmode|error CS|Exception:'
```

## 日常版本管理

- 在 Unity 内移动或重命名资源，随资源一起提交对应的 `.meta`。保留 `Packages/packages-lock.json`。
- Windows DLL 及其本机构建记录由还原脚本生成，无需提交。随工程提供 Android ARM64 插件及校验记录。
- 在干净检出且尚未还原 Windows DLL 的工作区运行仓库顶层的 `npm run check`。该检查也会扫描 Git 忽略的 DLL。日常 Unity 开发可单独使用一个 Git 工作树。

### Unity C# 命名规范

新建脚本或新增成员时按下表命名。大驼峰（`PascalCase`）的首字母大写，小驼峰（`camelCase`）的首字母小写。两者从第二个单词起都将词首字母大写。

| 对象 | 写法 | 示例 |
| --- | --- | --- |
| 脚本目录、文件名 | 大驼峰，写清对象和职责 | `Networking/Rooms/RoomMonitor.cs` |
| 类、结构体、枚举和枚举成员 | 大驼峰 | `LanClient`、`HallPage`、`Home` |
| 方法 | 大驼峰，优先用动词开头 | `DrawHall`、`SaveProfile` |
| 公共属性、公共字段和常量 | 大驼峰 | `PlayerName`、`MaxPlayers` |
| 接口 | `I` 加大驼峰 | `IRoomClient` |
| 私有字段、局部变量和参数 | 小驼峰 | `playerName`、`roomCode`、`isReady` |

- 新名称不加下划线。参数和字段同名时，可用 `this.playerName = playerName;` 区分。
- 发布批次留在 Git 历史里。表示玩法的数字可以保留，例如 `5v5`。
- 挂到游戏对象上的 `MonoBehaviour` 主脚本与类同名。`partial` 分文件按职责命名，例如 [LanClient.cs](unity/Assets/Scripts/Networking/Client/LanClient.cs) 定义组件，[Hall.cs](unity/Assets/Scripts/Frontend/Hall/Hall.cs) 实现大厅界面。
- 为已有模块补充烟测时，沿用“模块名 + Smoke”的写法，例如 [OperatorMotion.cs](unity/Assets/Scripts/Actors/Motion/OperatorMotion.cs) 对应 [OperatorMotionSmoke.cs](unity/Assets/Editor/Tests/Actors/OperatorMotionSmoke.cs)。

**修改已有名称时先检查兼容性。** 保留 Unity 回调（如 `Awake`）、平台宏（如 `UNITY_STANDALONE_WIN`）和原生插件入口的约定名称。网络消息、JSON 和存档字段按原有格式读写。

例如，将 Unity 序列化字段 `player_name` 改成 `playerName`，可在新字段上加 `[FormerlySerializedAs("player_name")]` 保留旧值，并检查相关场景和预制体。

现有脚本可保留原名。确需改名时，先搜索旧文件名和路径，特别留意 [工具测试](tools/tests/) 中直接读取脚本的地方。文件与对应的 `.meta` 一起改名，保留 GUID，并同步更新引用和文档。

## 何时换方案

| 方案 | 适合的情况 |
| --- | --- |
| Git + 私有远程 | 合并后受版本管理的文件约 1.14 GiB，最大单文件约 33 MiB。个人或小团队可先沿用，提交和恢复流程简单 |
| [Git LFS](https://docs.github.com/zh/repositories/working-with-files/managing-large-files/about-git-large-file-storage) | 大贴图、模型、音频频繁变化时，用 LFS 存储这些二进制文件。团队成员需安装 LFS，并留意远程容量和流量。普通文本场景、预制体和 .meta 继续交给 Git |
| [Unity Version Control](https://docs.unity.com/en-us/unity-version-control/smart-locks) | 多人经常改同一批二进制素材，需要锁定文件。美术成员可配合 [Gluon](https://docs.unity.com/en-us/unity-version-control/gluon/gluon) 使用 |

参考 [Unity 资源元数据说明](https://docs.unity3d.com/cn/2022.3/Manual/AssetMetadata.html)。
