# 灰烬交汇 · Unity 客户端

Windows 2.5.8 单机试炼支持危机合约和导出战报。双端十人联机版的入口及助手打包方式见[项目说明](../README.md)。

> 本文保留原完整仓库的操作说明。首次使用请按以下说明还原 Windows 插件，详见[独立工程说明](../README.md)。下文涉及的外部报告、完整发布工具和安装包仍在原仓库。

使用 Unity 2022.3.57f1c2。Windows x64 和 Android ARM64 共用 Unity 战场、操作界面和战斗适配层。单机和 Unity 直连由房主进程中的 V8 执行 AM-main 的原版对局规则，运行游戏无需启动 Node 或浏览器。

## 启动

**Windows 交战时画面卡住**　如果走 A 或放技能时整个窗口会停顿数秒，可退出游戏，双击与 `AshLAN.exe` 同目录的 `AshLAN-DX12.cmd`。它只为本次启动启用 Direct3D 12，保留画质、操作和录像设置。如果显卡不支持或出现显示异常，直接运行 `AshLAN.exe` 即可使用默认渲染方式。

**公网联机测试版**　Windows 运行 `Builds/Windows-Relay/AshLAN.exe`，安卓 ARM64 安装 `Builds/Android-Relay/AshLAN.apk`。双方进入「本机登录」后，打开「联机组队」的「公网房间」。加入房间时若连接免费中继失败，客机会在发送游戏数据前自动重试，最多尝试三次。详见[联机](#联机)。

原完整仓库的候选测试包位于 `Builds/Candidate/`。直接启动 `Windows/AshLAN.exe`，跨机器传递时请使用同目录的 Windows ZIP，解压后保留整个目录。Android 使用同一目录下带源码提交号的 ARM64 测试 APK。以 `candidate.json` 和 `SHA256SUMS.txt` 为本次包的验收依据。旧预览目录仅供历史对照。见[从干净检出重建并核验](../docs/unity-candidate.md)。

登录时输入代号，留空使用「博士」。勾选「记住代号」后，下次直接进入大厅。点右上角头像可以改代号、选择已解锁干员的头像、复制本机 ID。这个 ID 仅保存在本机，联机邀请使用房间号或房主地址。

| 大厅入口 | 操作 |
| --- | --- |
| 开始对战 | 在对战终端左列选择联机组队、自由选人、禁选对战、单挑对决或自定义。悬停只切换预览，点击选中模式后再按右侧按钮进入。 |
| 地图与规则、快速开战 | 点大厅对战摘要或终端的「修改规则」调整地图、阵营和选人规则。取消会还原之前的配置。「更多玩法」保留固定阵容等入口。快速开战使用当前配置。 |
| 常用干员 | 读取当前收藏，从这里进入图鉴管理。收藏在单人选人时优先展示，不锁定干员或席位。 |
| 联机组队、自定义 | 选择公网、局域网或网页互通，粘贴邀请后检查目标，再点「加入房间」。点「前往建房」可调整规则和阵营。自定义支持 1v1 和 5v5，可选本地或联机。 |
| 采购中心 | 在全屏目录内滚动浏览装备，按分类或文本筛选，查看局内价格和合成材料。从大厅打开只供查询，在配装方案内打开可以把装备加入草稿。 |
| 干员 | 在图鉴按职业、收藏、新干员或可选状态筛选，支持姓名、英文名和拼音搜索。打开档案可查看技能、天赋和装备。点「确认出战」才会保存默认干员。大厅切换立绘只改变预览，个人头像单独保存。 |
| 备战 | 先选携带槽再选技能。若另一槽已有该技能，两槽将互换。「保存备战」保存携带技能。支持配装的 Windows 客户端可编辑三套方案，切换前会提示处理未保存的修改。 |
| 训练中心、战斗录像、合约试炼、地图工坊 | 可从大厅底部或终端预览区上方打开。训练录像和普通录像分别管理。 |
| 设置、公告、欣赏 | 左上角可打开设置或公告，静音在「设置 → 声音设置」。左下角点头像切换出战干员，点「欣赏」隐藏界面，轻触画面恢复。点「操作指南」查看键位或练习触屏手势。 |

在「训练营」选择「专项练习」，从陈与假人开始。可以用右下角的触屏普攻键或 LOL 方案的 A 键练习走 A。放好假人后按住普攻，在出手前转向，观察命中后迈出的第一步。点「双人训练」进入以下模式。

- **机关直道**　蓝方陈，红方艾雅法拉。可选无兵线对练或带兵线推塔。本机按 Tab 或点「换边」，直连默认使用 TCP 48788，端口不可用时自动更换。请复制并分享房主界面显示的完整地址。按 M 会合、V 普攻、B 打开商店，1 和 2 使用携带技能。按住 Ctrl 和技能键升级，Ctrl+T 升级被动。触屏点技能上的加号，拖动技能后松手施放。[47 件训练装备](../reports/migration-baseline/csharp-items.md)支持价格排序、合成抵扣和出售。
- **C# 训练录像**　录制本机或房主的输入。正常退出后从录像库选择一局，在两队视角间切换或跳到尾声。带示例的候选包把网页与 Windows 同房的完整推塔记录放在第一项。个人训练录像保存在 `Application.persistentDataPath/duel-recordings`。
- **三路兵线推演**　在圣堂遗迹和潮痕遗迹观察自动出兵、交战、塔序与核心保护。选择路线与红蓝跟随方，或点小地图查看固定位置。支持暂停、1 至 8 倍速、推进一秒与单侧增援。切图会重新开始，返回训练菜单仍保留先前的假人场。该模式采用本机全图视角，不含干员、野怪、机器人或联网。[规则与证据](../reports/migration-baseline/csharp-arena.md)

查看[逐帧差分覆盖范围与限制](../reports/migration-baseline/csharp-preview.md)和[本机 C# 网页兼容房](../tools/csharp-room/README.md)。

- 首次打开工程前，在 `AM-Unity/` 下运行 `python native/unity-match/restore.py --platform windows`。双端开发使用 `--platform all --editor "$editor"`。随附 Android ARM64 插件。Windows DLL 在本机生成。
- 编辑器打开本目录和 `Assets/LanArena.unity`。Game 视图在编辑模式预览启动页，Scene 视图可继续编辑战场。点击 Play 进入启动流程。调试原版训练时选择 `LAN > Play training once`，仅本次运行直接进入训练。
- 在「开始对战 → 更多玩法」选择阵营和模式。开启训练后可在局内「设置」里放置假人、升级或加金币。单人演习的空位由 AI 补齐。
- 实战时将鼠标停在底栏的头像或血条上查看操作提示，停在技能图标上查看技能名称。点亮的「+」可升级技能。点金币打开装备商店，点「设置 → 战术 / 兵线」可升级技能或使用训练工具。
- **购买兵线**时，电脑点小地图下方的「购买兵线」或按 **L**，手机点商店旁的「购买兵线」。打开面板免费，点击可购卡片会立即消耗全队共享费用，增援随下一波支援所有路线。最低 50 费，入口变金色时即可购买。若想为高价兵线攒费，可关闭「允许本队 AI 使用共享费用」。
- 桌面点右上角的比分或按 Tab 查看战绩，手机点顶栏比分或「战绩」。点「返回战场」或「收起」继续操作。桌面可按 Esc 关闭面板或菜单。
- 电脑点底栏齿轮，手机点右上角「设置」。选择「离开对局」「解散房间」或「结束训练」，在弹窗中点击一次「确认离开」或「确认解散」即可退出。移出按钮、增加手指或切出窗口都会取消本次点击。点「继续对局」或按返回键可回到战场。单人局打开设置或退出确认时暂停，联机继续。原生联机房主确认离开会解散房间。正常结算后可直接返回大厅。
- 开启 BP 后先预选再确认，最后调整携带技能。特雷西斯和血魔大君分别通过试炼解锁，通关记录保存在本机。开启录像后，在正常离开对局时写入录像索引，再从录像库播放和拖动时间轴。

## 在 Unity 里编辑

主场景的 `灰烬交汇 · Game` 持有 `LanClient`、相机和场景地图引用。展开 `prts-duel149h` 可以看到地面、双方核心、防御塔、兵线和出生预览。选中 `Lanes` 下的路线可在 Scene 视图中查看路径点。

潮痕遗迹由 `TideField.cs` 在对局中加载，机关直道与圣堂遗迹的预制体位于 `Assets/Resources/Battlefields`。60 个干员形态和单位的预制体位于 `Assets/Resources/Operators`。每个角色通过 SpriteRenderer 和 Animator 显示八段 Unity AnimationClip，共 480 段。运行中的战场按对局快照采样精灵曲线，在两次快照间推进动作，录像则按回放时间采样。地形碰撞、建筑坐标和兵线路径的权威数据由对局内核读取，修改玩法几何使用地图工作室。

编辑器菜单 `LAN > Materialize battlefields in current scene` 和 `LAN > Materialize operator prefabs and animations` 可从现有资源补齐缺失的预制体。已有预制体会保留编辑内容。

### 地图工作台

通过 **LAN → 地图工作台** 定位三张地图，点击 **编辑圣堂遗迹预制体** 进入独立编辑。打开主场景时仍会保留原来的启动页和调试战场。

1. 在工作台点击分组名，Scene 视图会选中并聚焦对应节点。
2. 选择街灯、花钵、喷泉或圆殿，设置朝向和缩放，点击 **开启布点**。在 Scene 视图单击地表放置，按住 Alt 调整视角，Ctrl+Z 撤销，Esc 结束。
3. 保存预制体并返回主场景。运行 **LAN → 重建圣堂街区与投影** 更新地面阴影。该操作从工程同级的 `art-source/terrain5v5` 读取蒙版。手工布点保存在 `Relief/Handplaced`，重建时会保留。

| 圣堂预制体的 Relief 子节点 | 调整位置 |
| --- | --- |
| Handplaced | 在工作台放置，或用 Unity 的移动、旋转、缩放工具微调每个实例 |
| Skyline | `Assets/Editor/Maps/SanctuarySkyline.cs` 中的 Sites 决定各组拱廊、住宅、钟亭和温室的位置 |
| Paving | `SanctuaryPaving.cs` 生成三路镶嵌、塔座、双方基地徽章和营地石纹。12 处营地与龙坑共用 `Inlay-Boss-Sanctums` 网格。红蓝增益营地有相应颜色的内圈，野怪离开或阵亡后石纹仍在 |
| Procession | `SanctuaryProcession.cs` 布置双方的彩窗穹顶、日轮灯台和出生区白石拱廊 |
| Courtyard | `SanctuaryCourtyard.cs` 按照廊线和通路安排花圃，花木按四个象限合并 |
| Harbor | `SanctuaryHarbor.cs` 生成四边的滨水台阶和城外水面，范围在地面拾取网格外 |
| Canal | `SanctuaryCanal.cs` 生成中路浅滩水下日纹和两侧嵌金，流水由 Relief.shader 绘制 |
| DragonCourt | 工作台的「双岸龙坑」可聚焦两座拱廊和入口日轮柱。基础坑墙在 Guardian walls，坑底扇形石板在 Paving |
| Promenade | `SanctuaryDistricts.cs` 确定自动布点，`SanctuaryFurnishings.cs` 定义街灯、花钵和喷泉，`SanctuaryRotunda.cs` 定义白石圆殿 |
| Orchards、Brush、Riverbanks | `SanctuaryGardens.cs` 按橄榄树分布、草丛和水道蒙版生成低矮花木、草叶与岸石 |
| Landmarks | 使用既有的 Blender 预制体和 `landmarks.json`，独立重建方法见下文 |

街区生成的网格和共享预制体在 `Assets/CityLandmarks/Sanctuary`。重建会更新自动生成的物件，长期保留的自定义装饰请放在 Handplaced。上述装饰不添加碰撞体，也不会改变对局中的视野判定或野怪刷新点。

只调整上表中的 Paving、Procession、Courtyard、Harbor 或 Canal 时，保存并退出预制体编辑，选择 **LAN → 更新圣堂水岸、花园与铺装光影**。它同时更新 `GardenMask.png`、`Courses.png` 和 `Minimap.png`，不必重新生成地形。若在 Unity 内直接移动了自动生成的组件，重建前请将需要保留的自定义实例移到 Handplaced。

`SanctuaryCourses.cs` 沿兵线烘焙路缘和铺装坐标，再结合河道、墙体、草丛和营地蒙版生成 512 × 512 的小地图底图。仅当前圣堂布局使用这张底图，旧版录像沿用对应版本的地表。小地图上的浅色区域是当前视野，白框表示镜头范围。干员头像的金色外圈表示自己或回放跟随目标，青色表示队友，红色表示视野内的敌人。可确认的阵亡地点会短暂显示带白叉的暗色头像。圆点表示小兵，方块表示塔，菱形表示核心和大型中立目标。

[新版三路战术图和布局对照](../reports/sanctuary/layout/index.html) · [上一版野区与河道](../reports/sanctuary/battle-map/index.html) · [双月圣庭全景和分区实拍](../reports/sanctuary/ivory/README.md) · [早期大基地](../reports/sanctuary/twin-moon/README.md) · [早期实拍](../reports/sanctuary/map-art/README.md)

## 对局操作

首次进入默认使用键盘移动，原有玩家保留已保存的方案。在大厅「设置 → 操作设置」选择方案，或在对局底栏点「设置」切换键盘和鼠标移动。手机使用摇杆和技能手势。

| 操作 | LOL 鼠标方案 | PRTS 键盘方案 |
| --- | --- | --- |
| 移动 | 右键点地，按住右键可连续转向 | WASD、方向键或右键移动 |
| 普攻 | A 攻击射程内离鼠标最近的敌人，左、右键点敌人或按 V 也可普攻 | 左、右键点敌人或按 V |
| 技能及召唤师技能 | Q/W/E 和 D/F | Q/E/R 和 F/G |
| 塔露拉、重岳和弑君者的四个技能 | Q/W/E/R | Q/空格/E/R |
| 回城、商店 | B、P | T 或 Y、B |
| 打开或关闭兵线购买面板 | L | L |

角色头顶显示干员名和等级。自己的生命条为绿色，友军为青蓝色，敌方为红色。生命条每 500 点有一道长刻度，短刻度随生命上限调整。下方蓝条显示当前能量，没有能量上限的单位只显示生命条。战斗底栏显示生命和能量的当前值与上限。

命中后目标身上出现火花，血条浅色部分短暂保留刚损失的生命值。自己的物理伤害显示为金色，法术伤害为蓝色，暴击用橙色大字标出。护盾完全吸收伤害时，蓝色「格挡」数字表示吸收量。自己受到的伤害显示为红色。

在战场按回城键或点击底栏回城图标，原地引导 5 秒后回到泉水。再次按键可取消，移动、受击或受到控制会中断回城。光环和底栏倒计时显示剩余进度。

自动购买默认开启，出生和回到泉水时会用对局金币按出装购买装备或零件。可在商店查看下一件装备和所缺金币，关闭自动购买后下局仍保持关闭。

打开商店后，点击左侧装备图标按顺序加入出装，最多 6 件。选中右侧出装栏的位置可前移、后移、移除，或点击另一件装备替换。点「应用出装」后自动购买才会使用新顺序，点「恢复推荐」切回推荐方案。手动购买请点装备下方的价格按钮。战斗底栏的六格显示已购装备，点击主动装备可使用或开始瞄准。自定义出装在本局内生效。独立 C# 训练房仍使用简化商店。

Windows 客户端按 **F11** 切换无边框全屏和窗口模式。窗口可以拖动边框调整大小或最大化。

桌面端在「设置 → 操作设置」或实战底栏的「设置」中选择镜头模式。对局和训练中按 **F2** 即可切换，选择会自动保存。两种模式使用相同缩放，超宽窗口的水平视野以 16∶9 为上限。录像和三路兵线推演保留观战控制。

- **跟随角色（默认）**  镜头随干员移动。按住小地图左键可查看或拖动到其他位置，松开立即回到干员。
- **自由镜头**  将鼠标移到屏幕边缘、按住中键拖动战场，或左键点击和拖动小地图来移动镜头。轻按 **空格** 回到干员，按住空格持续跟随，松开后镜头停在松开时的位置。
- **快捷标记**  在战场、小地图或按 **M** 放大的小地图上指向目标，按住 **C** 或鼠标中键，移向左下黄色问号、上方红色感叹号或右下蓝色旗帜，松开即标记最初指向的位置。移回中心或按 **Esc** 取消。自由镜头下，中键按下后立即拖动可平移镜头，停留 0.2 秒打开轮盘。标记在战场和小地图上同步显示 5 秒。原生联机房间内，使用支持此功能的房主和客户端时，同队玩家共享标记。旧版网页房间仅本机显示。

- 两套方案中，右键点敌人会普攻。从空地按住右键在战场内移动鼠标可更新目的地。松开后角色继续前往最后的落点。移入技能栏、小地图，打开商店，或切出窗口都会结束本次拖动。右键点小地图只发送一次远距离移动。

Windows 编辑器的前台战斗目标为 120 FPS。切换到其他程序时，空闲菜单的目标降到 20 FPS，回到编辑器后恢复到 60 FPS。部署和联机房间保持原有的帧率设置。

Android 的左手摇杆可以与右手的普攻、技能或快捷标记同时使用。右手轻点「普攻」打一次，按住连续攻击，拖动选定目标。前摇和出手动作中都能转动左手摇杆，迈步时按最新方向移动。松开摇杆会停步。

右侧技能键上方会列出己方视野内的敌方干员。点头像后，金色锁标表示已选中，点另一个头像可切换，再点已选头像可解除。选中本身不会出手或追击。普攻优先打射程内的锁定目标。头像变暗时，目标仍在视野内，但暂时打不到，普攻照常选择其他目标。目标回到射程后，下一次普攻就会优先打他。丢失己方视野或目标阵亡会解除锁定。手动拖动普攻、点「补兵」或「推塔」仍按本次指令选敌，不会清掉头像锁。

普攻冷却最后 200 毫秒内可以提前点按一次。按钮内圈显示冷却进度，金色进度表示这次点按已排队。点「补兵」优先选择射程内剩余生命和护盾之和最少的小兵或野怪，点「推塔」只选建筑。

在「大厅 → 设置 → 操作设置」或战场右上角的「设置」中调整以下三项，修改会自动保存在本机。触屏教学中的摇杆和技能轮盘沿用相同设置。

| 触屏选项 | 默认 | 另一个选择 |
| --- | --- | --- |
| 移动摇杆 | 跟随，拖出圆盘后底座跟着手指移动 | 固定，底座始终停在原处 |
| 技能轮盘 | 标准 | 紧凑，较短的拖动即可瞄到最远处，技能按钮的点击范围不变 |
| 镜头滑动速度 | 标准 | 快速，空白处拖动相同距离时镜头移动量为标准的 1.4 倍 |

- **小地图标记**　在小地图或放大地图的目标处长按 0.3 秒。轻点仍可定位，直接拖动可查看地图，拖动中停下不会打开标记轮盘。
- **战场标记**　按住右侧「信号」，拖到战场目标处停留 0.3 秒。出现轮盘后，向左滑选黄色问号，向上滑选红色感叹号，向右滑选蓝色旗帜，松手发送。移回中心松手取消。
- **跨端同步**　使用支持快捷标记的 Windows 和 Android 客户端，在原生房间内加入同一队。双方发出的标记都会在战场和小地图上保留 5 秒。

桌面演习中，按住 Ctrl 再按对应的技能键可升级该技能。按 V 优先攻击鼠标指向的可见敌人，未选中时沿用自动选敌。需要目标、方向或落点的技能按键后进入瞄准，左键确认，右键取消并移动，Esc 只取消。左键点空地不会移动。自身技能、治疗、屏障、疾跑和乌尔比安回锚直接生效。打开面板和失去焦点也会清除瞄准。直线和扇形技能按角色脚下到鼠标的方向释放，地面技能取指针落点，指向性技能仍选取单位。

LOL 方案下，把鼠标移到战场并按 **A**，无需点击。每次出手只在画面内可见、射程内可攻击的敌方单位中选择身体离鼠标最近的目标。淡蓝色射程圈逐渐亮起，整圈点亮时普攻冷却已结束。金色脚圈、血条描边和上方箭头标出选中的单位。

- 轻按一次 A 只打一次。冷却最后 400 毫秒内可以提前按 A，等待期间继续移动。鼠标不动或右键走位时会记住原目标，未下达走位指令时可以移动鼠标改瞄。施放技能会取消等待。
- 按住 A 连续攻击，右键点地或拖动来走位。朝空地走位时优先保留原目标，直接指向其他敌人可切换。前摇中可以提前转向，出手后执行最后一次移动。松开 A 会停止连发，已开始的普攻仍会完成。
- 目标离开射程不会引发追击。需要追击时用左键直接点击敌人。

电脑和安卓共用普攻时序。新约能天使、莱伊、陈等干员的前摇上限为 100 毫秒，斯卡蒂、特雷西斯为 150 毫秒。出手后保留一小段发力动作，最长 150 毫秒。前摇和这段动作都会随攻速提高而缩短，出手、迈步都对齐战斗模拟帧。下一次普攻仍从本次起手开始计时。

走 A 时，开火后坐、挥剑和落锤会在起步前表现出来。以基础攻速的新约能天使为例，按下普攻约 100 毫秒后开火，约 250 毫秒时按最后收到的方向迈步。此时画面切换到走路动作，子弹仍沿原弹道飞行。原地攻击会正常收招。接技能、被眩晕或开始下一次普攻时，画面立即切换到对应动作。

操作新约能天使或莱伊时，普攻已就绪且目标在视野和射程内，按下普攻就能看到抬枪动作。枪口开火仍与弹体发射同步。

提丰和黑会在发射前拉弓或举弩。凯尔希的普攻治疗在生效前仍可被移动取消，生效后走位会中断收手动作。

双端都可以看自己血条下沿的金线判断普攻冷却。预输入的目标在出手前死亡、丢失视野或离开射程时，该次点按失效。已进入前摇的单次普攻若因目标死亡而未出手，会退回这次冷却。弹体发射后正常结算。

点地移动时会短暂显示青色落点，点敌追击时橙红标记跟随可见目标，视窗外的指令显示在小地图上。这些标记表示已收到输入，实际执行由战斗规则决定。

技能旁的加号用于升级。商店支持购买、出售、使用主动装备、回泉水自动出装和自定义出装序列。自定义序列填写装备 ID，以逗号或空格分隔。「战术」面板用于被动升级、队伍费用增援、窗口期收割者部署和特定干员操作。在小地图上仍可下达移动和技能指令，Tab 或「战绩」可查看双方击杀、死亡、助攻、补刀及装备。

地图工作室从当前所选地图派生副本，可以拖动图层控制点，或编辑图层 JSON 增删对象。保存时调用 AM-main 原地图校验器。自定义地图和录像分别位于 Unity 的 `Application.persistentDataPath/maps` 和 `replays` 下。编辑后的地图按新几何重绘。

录像库支持 0.25×、0.5×、1×、2×、4× 播放，前后跳转 10 秒，以及全图、蓝方和红方视野。镜头按钮可切换跟随当前可见的干员。全图视野下有击杀、推塔及地图目标的事件跳转。快进会补播越过帧的战斗事件，手动拖动或切换视野时只恢复当前持续状态。

### 5v5 战争迷雾

圣堂遗迹（堕落大教堂）与潮痕遗迹按地形共享队伍视野。干员能观察四周，视野沿兵线、河道和岔路开口伸展，在林缘和窄口收拢。原地转身不改变视野。以陈站在圣堂中路为例，无遮挡时沿石板路能看到约 31 个地图单位，朝两侧林缘可能只有 13 个单位。远程干员在原有 26 单位视距以内保留无遮挡时的有效普攻距离。防御塔、小兵和眼位沿用各自的视距。

墙体和草丛会截断视线。草外看不到草内和草后的目标，进草后可看见同一片草里的目标，也能向外看。队友、小兵或眼位可从另一侧补足视野。探测能在有效距离内看穿草丛，仍受墙体阻挡。技能和攻击产生的主动显形沿用原规则。

主画面与小地图共用一张迷雾贴图。靠近亮区的墙面与草叶会被照亮，墙后和草后的地面保留阴影。移动时地形明暗在两次视野刷新间平滑过渡。敌人能否被看见和选中仍由对局即时判定。房主向队友同步干员的 32 个方向视距，录像同时保存视距和地图遮挡墙列表。旧录像缺少这些数据时，沿用录制时的显示方式。

Windows 版启动时附加 `-sanctuaryLanePractice` 会直接进入圣堂单人训练。对局先按正常寻路把陈从泉水带到中桥，再把操作交给玩家。走进河草、绕过墙角或沿中路移动都可以观察视野变化。正常开局不使用这个入口。

Unity 批处理入口 `TerrainVisionSmoke.Run` 检查中路与侧翼等距离目标的可见性、墙面受光、进出草丛、探测、队友视野和过渡中断。附加 `-visionEvidence <目录>` 可输出圣堂场景截图和刷新耗时。Windows 版可用 `-sanctuaryMotionSmoke` 检查干员视野与地图遮挡数据，或用 `-sanctuaryLaneSmoke` 验证中桥训练并将游戏画面保存到日志同目录。

## 联机

**公网房间**　双方在「联机组队」选择「公网房间」。房主选好地图和规则后点「创建房间」，配置国内节点时也可选择「创建国内房间」。复制完整房间号发给好友。好友粘贴后点「加入房间」并准备，房主点「开始对局」或「开始禁选」。1v1 自动分配到对方阵营。多人地图上同队不能选择相同干员。保持房主在线，离房后旧号码失效。

**国内房间**　Windows 房主登录 [SakuraFrp](https://www.natfrp.com/) 启动器，开启「个人中继 · 樱花」。回连验证成功后会显示 8 开头的 14 位房号。新版安卓和 PC 可直接从房号确定国内节点和端口，首次加入和重连均无需查询普通中继。请双方一起更新，旧版个人房需要重建。已配置固定节点的房主仍可使用 9 开头的 8 位房号。队员无需安装樱花，也无需开启 UDP 直连。房号只发给受邀队员，游戏流量不提供端到端加密。

只在房主创建国内房间期间启动本机专用转发程序，离房即结束，保留隧道供下次使用。它占用一个免费隧道名额，使用账号流量。没有自动付费或续费逻辑。隧道不可用时，关闭「国内建房」并重新建房，将新号码发给好友。打包与本机配置见 [国内房间说明](../tools/room-relay/README.md)。

普通公网入口使用 [LocalTunnel](https://github.com/localtunnel/localtunnel) 公共服务，不需要安装额外工具或开放路由器端口。房主只在本机回环地址监听，主动连接公共节点。客机通过 WSS 访问临时地址，通道双方完成房间号校验后才转发游戏数据。房间号仅供短时邀请，切勿公开。中继可接触游戏流量，房主到中继使用普通 TCP，没有端到端加密。请使用游戏昵称，勿传敏感信息。

**可选 UDP 直连**　只和信任的好友联机时，房主与客机可在建房和加入之前同时开启「尝试 UDP 直连」。默认关闭。进房后仍可在大厅各自点「开启 UDP 直连」。大厅会显示中继延迟、对方是否开启和连接状态。双方都同意后才会尝试直连。建议等到出现「UDP 直连」再开始，失败时可继续用中继。客户端通过 [Cloudflare STUN](https://developers.cloudflare.com/realtime/turn/) 查询公网 IPv4 和端口，查询较慢时也会尝试 Google STUN。双方经原中继交换映射。此时对方和中继都能看到公网地址。游戏无需手动配置端口。运营商 NAT、代理和网络限制可能使打洞失败，建议以手机显示的通道为准。

验证成功后，双方通过 UDP 并行发送操作和快照，房主按序处理操作，重复包丢弃。直连加速会增加流量，原中继仍负责进房、席位、控制和可靠补发，需要保持在线。直连失败后，新版双方最多额外尝试两次，改用新端口并重新校验，期间保留中继。UDP 使用会话校验，不提供端到端加密。编辑器测试 `UnityRoomSmoke.VerifyDirect` 使用真实公网中继和本机回环 UDP，检查加速、同步和重连，不代表跨运营商打洞一定成功。

**手机公网性能**　房主和客机都更新后，公网连接按顺序传送基准帧，之后立即发送增量，无需等待客机通过中继回传确认。手机在后台解压、还原并解析视野，合并积压时仍保留必要的基准帧。移动指令每条 17 字节（不含网络协议开销）。旧版联机仍使用原协议。

**缩短等待**　进房时双方在交换随机数后同时发送校验信息，互相校验通过才发送游戏资料。大厅会提前异步载入战场预制体和已选干员的资源。双方更新后，开局地图数据使用压缩传输，非禁选房间在直连就绪后也会通过 UDP 发送开局信息。中继仍然保留完整副本。

手机客机在比分下方显示当前实测延迟较低的通道（UDP、国内中继或普通中继）、往返延迟、画面 FPS 和距上次显示新快照的时间。第一项偏高说明指令确认较慢，第三项频繁升高说明画面更新间隔较长。FPS 低也可能与手机负载有关。旧房主不支持测量时会显示 `-- ms`。高延迟时只调整预测和插值，伤害、碰撞和技能结算仍由房主决定。

**公网 5v5**　房主选择标有 5 v 5 的地图，使用一条已有的免费隧道即可开一间国内房。每队 5 人，含房主共 10 人。普通房优先按所选阵营入座，满队或同队干员重复时尝试另一方，双方都不可用时请重选干员。选择「5v5 固定阵容」时，各人须提前选好不同的指定席位。房间分蓝红两排显示席位和准备状态。等人数达到 10/10、所有客机就绪再开始，即为全真人对战。提前开局会用 AI 补齐空位。普通公网房还受节点分配的连接数限制，以大厅显示的房间上限为准。

公网房有 6 人及以上时，房主仍以 40 Hz 处理战斗，按发送字节数调节快照间隔，正常每两步发布一次，带宽紧张时最多等四步。这个策略无法保证公网延迟或精确限流。全员使用中继时，九名客机各自接收一份阵营快照，流量按实际使用扣除。

公网房间使用 TCP 快照，保留增量压缩、移动预测和插值。免费节点可能限流、断开或无法在部分网络访问，尤其是房主网络限制对外高端口连接时。建房失败可重建并分享新号码。房主仍在时，客机短暂断线会尝试恢复座位。网页联机和局域网不依赖此服务。

在编辑器中显式执行 `UnityRoomSmoke.VerifyInternet` 会临时建立一间真实公网房，测试移动、视野和断线恢复。常规离线回归不会创建公网房间。执行 `AshLan.RelayFiveSmoke.Verify` 在回环端口测试普通和固定阵容的 10 人中继、满房拒绝、分队视野、指令和重连。仅在专用隧道空闲时显式执行 `AshLan.RelayFiveSmoke.VerifyDomestic`，会消耗少量真实流量。5v5 测试包使用 `BuildLanClient.FiveWindows` 和 `BuildLanClient.FiveAndroid` 构建，分别写入 `Builds/Windows-5v5` 和 `Builds/Android-5v5`。

**局域网**　从「联机组队」进入「局域网」。房主创建房间后可复制地址，客人粘贴房主 IP 或主机名，点「加入房间」并准备。进入房间后可更换干员、携带技能和阵营。房主启动对局，负责模拟并向每个阵营发送其可见快照。默认 TCP 端口为 48787，若已占用或被操作系统保留，房主会自动使用其他可用端口。房主和客人都请保留复制地址中的端口号。比赛中的客人短暂掉线后由 AI 接管，客户端在 30 秒内尝试重新连接并恢复原座位。

**战斗频率**　普通 Unity 直连房主每 25 毫秒推进一次规则（40 Hz）。常规队伍快照每两个规则步发布一次（20 Hz）。有玩家操作时，在处理该操作的第一步结束后就发布。追赶多步时只发最新状态，胜负帧立即发布。单机和网页同房保持原步长。录像仍按对局时间每 100 毫秒采样，并保存结算帧。

**增量压缩**　房主按队伍计算视野后分别编码。双方协商支持增量时，第一帧和每第 20 帧为完整基准帧。客机确认基准帧后，房主才会用该帧的字节片段和新内容重建后续视野，发送前再做 DEFLATE 压缩。所有增量帧独立引用同一基准，漏收一个增量不会影响后续帧。重连、缺少对应基准、变化过大或对局结束时发送完整帧。旧客户端仍可使用完整快照或原有 JSON 格式。

**客机移动预测**　房主和客机都更新后，普通 Unity 直连对局中，方向键、摇杆和点地移动会先更新自己角色的画面和跟随镜头。房主在队伍快照的 `guestMotion` 中返回已处理的指令序号。客机从最新确认位置重算尚未确认的移动，平滑修正偏差。点地绕墙以房主实际寻路为准。超过 200 毫秒没收到新状态时停止外推，重连后从房主快照重新开始。旧房主没有该字段时继续使用原有插值。技能目标、命中、伤害、视野和回放均使用房主数据。

**技能和其他玩家**　新版客机对已学习、冷却就绪的普通 Q/E/R 操作先播放起手动作，最多预演动作的前四分之一。房主确认后接续已播放的进度，拒绝或超时则收回。取消、松开蓄力和关闭持续技能不触发新的起手。命中、扣蓝、冷却和音效仍等房主确认。其他英雄共用播放时钟。客机同时观察房主时间戳间隔和实际收包间隔，按较大值加 10 毫秒余量，将目标缓冲限制在 40–155 毫秒。遇到漏帧会增加缓冲，恢复稳定后每秒最多减小 35 毫秒。角色最多保存十个可见位置。同一时刻的修正只替换最后一个点。瞬移、死亡或长时间断流会重建轨迹。没有更新时停在最后一个已知位置。

**开局预热**　房主建房后，专用线程在等房期间用独立的随机数和临时阵容执行六个规则步，预热寻路、快照和压缩。开始实战时只复用静态通行方向，校验网格尺寸、墙体顶点和障碍后才启用。玩家状态、路线、随机数和录像不会从预热局带入实战。立即开局时，仍需等预热结束。Windows 压测的 `soak-spikes.csv` 记录前十二步和超预算步骤的逻辑、广播及录像耗时。

**团战快照与录像**　Windows 和 Android 房主在广播步复用本队的完整可见快照。录制回放的采样步与广播重合时，直接复用该步结束后的两份队伍视野。追赶多步时只复用最后一步，操作或座位变化会使缓存失效。完整回放中的全图视野不会发给客机。运行 `node --test tools/tests/room-broadcast.test.cjs` 可核对视野、录像和投影次数。编辑器回归日志 `REMOTE_CLOCK` 记录三种渲染帧率下，稳定、每五帧漏一帧、恢复到高频快照三个阶段的缓冲和卡顿次数。

**Android 联机**　安卓房主使用独立线程处理指令、战斗、广播和录像。安卓客机先按序还原压缩快照并确认基准帧，再把 UTF-8 和 JSON 解析交给后台。解析中的快照最多一份，等待区只保留最新一份。主线程在收包后和渲染前检查结果，每个显示帧最多应用一次，重连时丢弃旧结果。Windows 双进程测试可用 `-mobileGuestDecoder` 在客机验证这条解析路径。

**UDP 快照**　普通 Unity 直连使用 TCP 48787 建房、选人、发送操作和恢复座位。双方支持时再通过同端口 UDP 传输压缩快照。UDP 被阻止时仍可通过 TCP 游戏。每份快照按 960 字节分片，不等待旧快照重传。首帧、每第十帧、结算和超过 30 KiB 的快照走 TCP。房主连续五个序号未收到 UDP 分片组装回执后，恢复 TCP 连续发送并间歇探测 UDP。网页和独立 C# 训练房沿用原协议。

用编辑器批处理参数 `-executeMethod UnityRoomSmoke.VerifyRate` 复测。日志 `ROOM_COMPARISON` 对比 20 Hz 与 40 Hz 下陈的半秒位移、Q 技能冷却和回放伤害。`ROOM_DELTA_PASS` 在圣堂 5v5 对局的第 35 秒后采集双方共 480 份视野，逐份核对还原结果。字节数包含应用帧头和完整基准帧，假设每份基准立即确认，不含分片、回执、握手、重传和网络协议开销。

工程内置 [LiteNetLib 2.1.6](https://github.com/RevenantX/LiteNetLib/tree/a538dbc7c614c77684b717dae50a62aae1b9fbc8/LiteNetLib) 的本地 UPM 源码包，路径为 `Packages/com.revenantx.litenetlib-2.1.6.tgz`。包内保留上游源码、Unity 元数据和许可证，去掉了 .NET 工程文件。发行版的许可证在 `StreamingAssets/LiteNetLib-LICENSE.txt`。

在编辑器批处理模式运行 `-executeMethod BuildLanClient.VerifyClient` 可检查移动预测、技能起手、插值、双人重连和混合传输的 5v5 房间。日志中 `GUEST_MOTION_PASS` 和 `GUEST_PRESENTATION_PASS` 对应模拟输入及插值测试。Windows 双进程测试的客机日志中，`ASH_PAIR_PREDICT` 记录点地后的首帧位移，带中继的 `ASH_PAIR_TURN` 记录输入当帧的水平位移，`ASH_PAIR_CAST_PASS` 表示客机先显示 Q 动作并在之后收到冷却确认。`ASH_PAIR_TRANSPORT` 记录实收 UDP 帧数。日志里的 `frameMs` 是该帧时长，不能当作网络往返延迟。

**Unity 与网页**　在 AM-main 根目录运行 `npm start`。浏览器通过服务地址进入网页大厅，Unity 选「联机组队」中的「网页互通」，填写服务地址和 6 位房间号，或直接粘贴完整邀请。也可由 Unity 建房。手机使用电脑的局域网 IP，如 `http://192.168.1.20:8787`。这个模式使用网页对局服的 HTTP 指令、BP、心跳和 SSE 队伍快照。两端选好干员、准备后由房主开始，Unity 自动上报载入完成。

更新后重启网页对局服并刷新浏览器。新版 Unity 会请求渲染地图和压缩视野，连接旧服务器时自动回退。连续移动可合并尚未发出的同类目标，服务器用每位玩家自己的序号过滤迟到的旧方向，松开方向键时预留一个停止请求的位置。技能、攻击和购买仍按顺序处理。实测数据和复测方法见 [联机延时优化记录](../docs/Unity联机延时优化.md)。

## 脚本目录

| 功能 | 运行时 | Unity 编辑器 |
| --- | --- | --- |
| 战场、对局规则适配与训练 | `Assets/Scripts/Battle/` | |
| 地图、地形、地标与地图工作室 | `Assets/Scripts/Maps/` | `Assets/Editor/Maps/` |
| 干员动作与技能表现 | `Assets/Scripts/Actors/` | `Assets/Editor/Actors/` |
| 登录、大厅、选人、备战与设置 | `Assets/Scripts/Frontend/` | [InterfaceMarks.cs](Assets/Scripts/Frontend/Shared/InterfaceMarks.cs) 绘制单色图标。大厅优先显示 `Resources/FrontEnd/Posters/<干员 ID>`，未提供大图时使用 `FrontEnd/Portraits` 的现有立绘。 |
| 大厅、禁选与联机协议 | `Assets/Scripts/Networking/` | |
| 对局录像 | `Assets/Scripts/Replay/` | |
| 构建与对局资源同步 | | `Assets/Editor/Build/` |
| 烟测与验收入口 | `Assets/Scripts/Tests/` | `Assets/Editor/Tests/` |

### Battle 子目录

在 [Assets/Scripts/Battle](Assets/Scripts/Battle) 下按主要职责找脚本。同一个 `partial` 类可跨目录实现，追踪调用时可按方法名搜索。

| 需要排查的功能 | 目录 |
| --- | --- |
| 开局、对局推进、退出与移动 | [Match](Assets/Scripts/Battle/Match) 管理对局流程和原生桥接，[Movement](Assets/Scripts/Battle/Movement) 处理移动、客机预测和指令反馈 |
| 操作、施法与界面 | [Touch](Assets/Scripts/Battle/Touch) 处理触屏操作，[Skills](Assets/Scripts/Battle/Skills) 处理技能瞄准和施法，[HUD](Assets/Scripts/Battle/HUD) 显示局内信息 |
| 镜头、场景与音效 | [CameraAndMap](Assets/Scripts/Battle/CameraAndMap) 管理镜头和小地图，[Environment](Assets/Scripts/Battle/Environment) 负责战场与建筑，[UnitVisuals](Assets/Scripts/Battle/UnitVisuals) 负责单位表现，[Audio](Assets/Scripts/Battle/Audio) 管理音效和媒体资源 |
| 装备及玩法 | [Shop](Assets/Scripts/Battle/Shop) 管理商店与配装，[Training](Assets/Scripts/Battle/Training) 包含训练、兵线和单挑，[Hex](Assets/Scripts/Battle/Hex) 处理海克斯，[Trials](Assets/Scripts/Battle/Trials) 处理试炼与合约 |
| 水晶破碎与终场字幕 | [CrystalFinale](Assets/Scripts/Battle/CrystalFinale) 负责终场镜头、绘制、音效与跳过操作 |

### Actors 子目录

在 [Assets/Scripts/Actors](Assets/Scripts/Actors) 下，先看 `SkillEventRouter.cs` 如何分发事件，再按效果查找 `SkillPresentation` 的各个 `partial` 实现。

| 需要排查的功能 | 目录 |
| --- | --- |
| 角色动作和武器 | [Motion](Assets/Scripts/Actors/Motion) 处理干员和中立单位的动作，[Weapons](Assets/Scripts/Actors/Weapons) 处理武器表现 |
| 事件分发和共用特效 | [Core](Assets/Scripts/Actors/Core) 包含事件路由、技能库和特效池，[CombatEffects](Assets/Scripts/Actors/CombatEffects) 处理元素、装备和海克斯等效果 |
| 干员技能特效 | [Formation](Assets/Scripts/Actors/Formation)、[Ink](Assets/Scripts/Actors/Ink) 和 [Volley](Assets/Scripts/Actors/Volley) 各自包含一组技能的分发和绘制逻辑，其他干员的专属效果见 [OperatorEffects](Assets/Scripts/Actors/OperatorEffects) |

### Frontend 子目录

[Assets/Scripts/Frontend](Assets/Scripts/Frontend) 存放界面脚本，立绘和头像仍在 [Assets/Resources/FrontEnd](Assets/Resources/FrontEnd)。

| 需要排查的功能 | 目录 |
| --- | --- |
| 启动和大厅 | [Startup](Assets/Scripts/Frontend/Startup) 负责资源加载、登录和启动预览，[Hall](Assets/Scripts/Frontend/Hall) 负责大厅导航、对战终端和弹窗。[大厅资源](Assets/Resources/FrontEnd/Hall) 包括控件图集、区域索引和五组动态预览 |
| 选人和备战 | [Operators](Assets/Scripts/Frontend/Operators) 负责干员筛选、立绘和档案，[Loadout](Assets/Scripts/Frontend/Loadout) 负责携带技能和出装方案 |
| 房间和开局 | [Rooms](Assets/Scripts/Frontend/Rooms) 负责连接设置、房间席位和房主监控，[Deployment](Assets/Scripts/Frontend/Deployment) 负责模式、地图、禁选和对局加载 |
| 设置和公告 | [Settings](Assets/Scripts/Frontend/Settings) 包含偏好设置、键鼠方案、触控教学和按键编辑，[Notices](Assets/Scripts/Frontend/Notices) 包含平衡公告内容及阅读界面 |
| 共用界面元素 | [Shared](Assets/Scripts/Frontend/Shared) 包含面板、图标、绘制工具和界面音效 |

### Networking 子目录

[Assets/Scripts/Networking](Assets/Scripts/Networking) 按联机流程分组。查找同一项操作时，可以从客户端入口追到房主侧的处理逻辑。

| 需要排查的功能 | 目录 |
| --- | --- |
| 加入房间、准备与禁选 | [Client](Assets/Scripts/Networking/Client) 处理网页互通、席位操作和禁选流程 |
| 房主处理与房间状态 | [Rooms](Assets/Scripts/Networking/Rooms) 管理连接、席位校验、房间监控和 C# 单挑会话 |
| 消息格式与封包 | [Protocol](Assets/Scripts/Networking/Protocol) 定义对局数据结构，处理消息分帧和压缩 |
| 客机画面与快照 | [Snapshots](Assets/Scripts/Networking/Snapshots) 负责快照队列、视图转换和增量还原 |
| 直连与中继 | [Transport](Assets/Scripts/Networking/Transport) 处理 UDP 传输、直连和公网隧道 |

### 按现象找脚本和测试

先记下平台、对局模式和复现步骤。联机问题还要注明发生在房主端还是客机端。下表列出排查起点，最后一列是可参考的测试。

| 现象 | 先看哪里 | 相关测试 |
| --- | --- | --- |
| 手机点按或拖动无响应 | [触屏输入](Assets/Scripts/Battle/Touch/MobileBattleInput.cs) | [MobileBattleInputSmoke](Assets/Scripts/Tests/Controls/MobileBattleInputSmoke.cs) |
| 技能瞄准时范围显示异常 | [技能指示器](Assets/Scripts/Battle/Skills/SkillIndicators.cs) | [SkillIndicatorSmoke](Assets/Scripts/Tests/Controls/SkillIndicatorSmoke.cs) |
| 干员移动时动作异常 | [干员动作](Assets/Scripts/Actors/Motion/OperatorMotion.cs) | [OperatorMotionSmoke](Assets/Editor/Tests/Actors/OperatorMotionSmoke.cs) |
| 只在客机上看到移动跳变 | [客机移动表现](Assets/Scripts/Battle/Movement/GuestMotion.cs) | [GuestMotionSmoke](Assets/Scripts/Tests/Networking/GuestMotionSmoke.cs) |
| 录像写入失败 | [录像分块写入](Assets/Scripts/Replay/ReplayChunkWriter.cs) | [ReplayWriterSmoke](Assets/Scripts/Tests/Replay/ReplayWriterSmoke.cs) |

如果瞄准范围显示正常，但实际命中结果不对，请按模式排查。普通对局先查 [对局逻辑](../game/lan-core.cjs)，C# 训练和单挑模式先查 [AshRules/Sim](Assets/AshRules/Sim)。

### Tests 子目录

[Scripts/Tests](Assets/Scripts/Tests) 放运行时测试，[Editor/Tests](Assets/Editor/Tests) 放编辑器测试。两个目录按功能分类。查找命令行参数和 `-executeMethod` 入口时，可以先看两边的 `Entry` 目录。

| 功能 | 运行时 | 编辑器 |
| --- | --- | --- |
| 启动参数与回归入口 | [Entry](Assets/Scripts/Tests/Entry) | [Entry](Assets/Editor/Tests/Entry) |
| 对局流程与模拟 | [Match](Assets/Scripts/Tests/Match) | [Match](Assets/Editor/Tests/Match) |
| 输入、瞄准与战斗指令 | [Controls](Assets/Scripts/Tests/Controls) | [Controls](Assets/Editor/Tests/Controls) |
| 角色动作与技能特效 | [Actors](Assets/Scripts/Tests/Actors) | [Actors](Assets/Editor/Tests/Actors) |
| 地图、视野、音效与战斗界面 | [Battlefield](Assets/Scripts/Tests/Battlefield) | [Battlefield](Assets/Editor/Tests/Battlefield) |
| 大厅、选人与图鉴 | [FrontEnd](Assets/Scripts/Tests/FrontEnd) | [FrontEnd](Assets/Editor/Tests/FrontEnd) |
| 房间、联机与客机移动 | [Networking](Assets/Scripts/Tests/Networking) | [Networking](Assets/Editor/Tests/Networking) |
| 录像写入与回放 | [Replay](Assets/Scripts/Tests/Replay) | [Replay](Assets/Editor/Tests/Replay) |
| 商店与合成 | [Shop](Assets/Scripts/Tests/Shop) | [Shop](Assets/Editor/Tests/Shop) |
| 海克斯 | [Hex](Assets/Scripts/Tests/Hex) | — |
| C# 单挑规则 | [RulesDuel](Assets/Scripts/Tests/RulesDuel) | — |

## 源码与资源

- `Assets/Editor/Build/MatchResources.cs` 在编辑器和构建时，在同一仓库中从 `game/lan-core.cjs`、`game/lan-config.json`、`game/lan-server.cjs` 提取对局内核、配置、禁选和地图校验代码。修改这三处后可以通过菜单 `LAN > Sync AM-main battle data` 同步。独立复制整个 Unity 工程时，`Assets/Resources/Match` 中的四份基线资源随工程保留，可脱离网页仓库打开和构建。运行时使用随包资源。
- `Assets/Resources/LocalMatch.js.txt` 是对局、录像、地图和禁选的入口。`Assets/Scripts/Battle/Match/EmbeddedMatch.cs` 与 `native/unity-match/bridge.c` 负责 V8 调用。原生引擎取自 [PuerTS Unity v3.0.5](https://github.com/Tencent/puerts/releases/tag/Unity_v3.0.5)，对应许可证随包放在 StreamingAssets。
- `Assets/Scripts/Battle/` 下的 `Environment/Battlefield.cs`、`Audio/BattleMedia.cs` 和 `Match/LocalPlay.cs` 分别负责战场显示、媒体资源及对局推进与输入。42 名默认可选干员、试炼解锁和装备可见性均由配置派生。
- `Assets/Scripts/Battle/HUD/BattleDock.cs` 绘制底部半透明战斗栏。地图使用完整相机视口，战场点击会避开底栏。普通技能图标按 `Assets/Resources/SkillIcons/<干员 ID>_<槽位>.png` 存放，槽位从 0 开始。网页技能绑定更新后，可在仓库根目录运行 `node tools/export-unity-skill-icons.cjs` 同步干员技能、回城、回复和医疗探机图标。召唤师技能沿用 `FrontEnd` 下的图标。
- 本工程的 `Assets/Resources/Actors` 包含 60 张动作图集，涵盖干员、形态和召唤物。原完整仓库使用 `tools/export-unity-visuals.cjs` 解析网页资源绑定，`tools/bake-unity-actors.cjs` 采样动作。`tools/bake-unity-maps.cjs` 将三张地图的静态地表、场景装饰和双方建筑从当前场景烘焙为贴图。这些开发工具使用本机 Edge 和项目的 Playwright，成品只加载导出的 Unity 资源。
- 角色动作每段采样 24 帧。每行动作单独记录骨骼原点和相对尺寸，普攻按对局前摇、出手和后摇时间对齐。缺少独立施法姿势时复用该干员的其他技能或普攻。陈的第三技能在原骨骼隐藏角色的区间衔接挥击和收势。缺少受击动作时短暂着色。
- 从仓库根目录运行 `node tools/bake-unity-actors.cjs --actor=chen` 可重烘单个角色，省略参数会重烘全部图集。随后在 Unity 运行 **LAN → Refresh operator sprite tracks from atlases**，会按图集重置各预制体的精灵轨道，保留其他曲线和动画事件。Windows 客户端的 `-sanctuaryMotionSmoke` 参数可在圣堂训练中验证 Q 动作和命中。
- `tools/bake-unity-viviana-fx.cjs` 从原粒子渲染器采样薇薇安娜的 13 组特效，每组 16 帧。Unity 组合这些图集、范围指示与弹体，显示 Q 连斩、E 强化、R 蓄力与落点、护盾及启明。
- 其余 44 名干员的技能图集在 `Assets/Resources/SkillFX`。Unity 根据可见对局事件播放施法、命中和弹道，按需分帧加载资源。阿米娅支持术师、近卫和医疗三种形态，缺少单独粒子的阶段会用着色器补充。见[技能特效预览、烘焙与验证](../docs/unity-skill-fx/README.md)。
- `tools/export-unity-battle-audio.py` 从项目网页资源导出音效。详见[锏、缄默德克萨斯及通用音效路由](../docs/unity-battle-audio/README.md)。运行 `python tools/export-unity-battle-audio.py --check` 复核来源。

## 构建和验收

在仓库根目录设置 `$editor` 指向 Unity 2022.3.57f1c2 的 `Unity.exe`。请先关闭占用测试端口的旧房间。通过[一键构建](../docs/unity-candidate.md)生成候选包。下面的菜单命令用于开发期增量验证，普通编辑器构建写入 `Builds/Windows` 和 `Builds/Android`。

```powershell
python native/unity-match/restore.py --platform all --editor "$editor"
node tools/unity/verify-sources.cjs
& "$editor" -batchmode -quit -projectPath unity -buildTarget Win64 -executeMethod BuildLanClient.VerifiedWindows
& "$editor" -batchmode -nographics -quit -projectPath unity -buildTarget Android -executeMethod BuildLanClient.Android
node tools/test-unity-room.cjs "$editor"
```

`EmbeddedMatchSmoke` 覆盖默认干员出生、三图移动与首波兵线、学习技能、装备购买、试炼训练限制、录像往返、BP 禁选。`UnityRoomSmoke` 使用真实 TCP 客户端验证移动、阵营视野、断线重连后原座位仍能下达指令。`LanSmokeEntry.Play -nativeGameSmoke` 在编辑器 Play Mode 通过客户端入口施放技能并检查伤害事件。混合测试使用 Edge 中的当前网页和 Unity Play Mode，验证双方移动与普攻命中。

打包后的 Windows 客户端也支持独立验收。使用 `AshLAN.exe -nativeGameSmoke -logFile C:\Temp\ash-match.log` 启动后，客户端会进入训练、施放技能并自行退出。在日志中检查 `NATIVE_PLAYER_PASS`，同一目录会生成 `native-player.png` 战场相机截图。

动作回归覆盖前后摇、重复事件、打断、复活和回放回退。音效回归检查 129 个资源的加载、施法去重、命中节流、持续音效、取消和同时发声上限。录像回归跨越两个数据块，验证阵营视野以及 Q 命中与普攻命中事件的区别。圣堂另用历史第 3 版真实录像检查两队视角、地图版本与地形选择。

`-combatParitySmoke` 比较单机和真实 TCP 客人输入，`-csharpDuelSmoke` 验证独立 C# 双人房，`-soakSeconds 1800 -soakUntilWin` 运行带有九个本机客端和自动接管的长局。详见[验收命令和指标定义](../docs/unity-candidate.md)。

在 Windows 客户端使用 `-frontEndSmoke <截图目录> -riverSmoke -basicAttackSmoke` 检查陈走动中按 A、立刻反向移动的前摇、命中和收招。追加 `-rangedAttack` 切换到能天使并检查弹体飞行。将 `-basicAttackSmoke` 换为 `-walkAttackSmoke` 可验证双指长按、前摇转向和松开摇杆停步。

### 客户端界面验收

在 Windows 客户端使用 `-lobbySmoke <截图目录>`，追加以下任一参数执行对应流程。测试命令会在结束时关闭测试客户端。

- `-terminalSmoke` 验证立绘预览与出战隔离、静音、规则回退、采购中心滚动与材料、收藏、模式预览与确认、单挑返回和无效邀请。此流程不会连接房间。
- `-portSmoke -portPlans` 在测试目录校验配装草稿、装备限制、三套方案的保存与重读，以及启用后进入训练。参见[局外界面验收记录](../reviews/lobby/README.md)。
- `-lobbyOnly` 用本机回环连接验证房主、准备、禁选和通过对战终端加入局域网房间。
- `-skySmoke` 检查登录、大厅、资料、选择出战干员时保留玩家头像、设置分类、模式跳转、档案预览、备战、试炼和组队。
- `-hallFlowSmoke` 从对战选人进入本地 5v5，使用终局测试场景验证结算和返回。
- `-battleExitSmoke` 验证快速开战、局内面板、防误退、单人暂停、失焦取消和单击确认退出。
- `-trainingExitSmoke`、`-menuToolsSmoke`、`-monitorSmoke` 分别验证专项训练、工坊与回放、十人房间监控。
- `-deviceRoomSmoke` 仅在本机回环地址启动 5v5 测试房主。日志中的 `DEVICE_ROOM_PORT` 后是端口号。可用 `adb -s <测试设备> reverse tcp:48787 tcp:<端口号>` 将该设备的本机端口接入房主。在测试设备的「组队 → 局域网」输入 `127.0.0.1` 加入并准备。进入对局后验证取消和单击确认离开，房主客户端将检查比赛是否仍在运行。完成后可用 `adb -s <测试设备> reverse --remove tcp:48787` 移除本次转发。

### 圣堂 5v5 性能复测

[战斗性能与操作专项](../docs/Unity战斗性能与操作专项.md) 记录了输入、部署、快照、界面和地图的验收结果，以及从编成页开始的 5v5 对局帧时间。

在仓库根目录运行以下 PowerShell 命令。使用未被编辑器占用的工程或副本，`$editor` 指向 Unity 2022.3.57f1c2 的 Unity.exe。每个场景会各自保存日志与逐次采样的 `cpu.csv`。

```powershell
$project = (Resolve-Path unity).Path
foreach ($method in 'RunStandard', 'Run') {
    $out = (New-Item -ItemType Directory -Force ".local/performance/$method").FullName
    & $editor -batchmode -quit -projectPath $project -executeMethod "MatchPerformance.$method" -reliefEvidence $out -logFile "$out/unity.log" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Unity $method failed" }
    Select-String -Path "$out/unity.log" -Pattern 'MATCH_PERF'
}
node --test tools/tests/unity-fast-snapshot.test.cjs tools/tests/unity-neutral-visibility.test.cjs
```

两个场景都使用陈、随机种子 42205 和 50 毫秒规则步长。`RunStandard` 进入普通对局，推进到约 60 秒再采样。`Run` 通过训练指令刷新 16 个野怪。各预热 210 次，再测 420 次。`tick_total` 包含 V8 规则、快照解码、战场同步与一次动作更新。对比时先检查 `MATCH_PERF_PASS` 的单位数与事件数，再看平均耗时及 P95。测试不含 GPU、GUI 和等待显示的时间，不能直接换算成帧率。

堆增长在另一段 60 次更新中估算，跳过发生垃圾回收或堆用量减少的样本。该值受编辑器其他分配影响。新增战场字段时应同步核对 `LocalMatch.js.txt` 的本地字段及快照测试，联机与录像继续保留完整协议。

### 兵线动画和对局调度

Windows 编辑器、Windows 和 Android 客户端启用专用线程的本地对局由该线程创建、调用并关闭 V8。录像块也在该线程按顺序写入。每次最多有一份尚未显示的规则快照，提交指令后由主线程轮询结果。Unity 联机房主也使用该线程执行远端指令并在规则步完成后按队伍发布可见状态。前端、联机和录像的同步接口继续可用。

战场按实际显示帧在连续位置之间插值，跟随相机、头顶信息和鼠标选取共同使用显示位置。结算使用规则坐标。首次出现、进出视野、阵亡、复活、瞬移和回放跳转都直接对齐新位置。小兵的视觉缩放不改变碰撞半径。

本地开局按出场干员名单异步准备战斗音效，音频导入设置启用后台加载。兵线图集逐张异步加载。Windows 圣堂 5v5 同时预取六种常规野怪纹理，视野和出现时机仍由快照决定。

在仓库根目录可重新从项目自带的骨骼和纹理生成图集。第一条命令生成双方近战、远程和重兵，第二条生成召唤物和特殊单位。依赖项目的浏览器工具及 WebGL。每个图集配套同名的动作元数据，保留物理帧行、锚点和攻击时间。

```powershell
node tools/bake-unity-minions.cjs unity/Assets/Resources/Units
node tools/bake-unity-minions.cjs unity/Assets/Resources/Units --summons
```

在未打开的测试工程上，以前文相同的批处理方式分别执行 `ScheduledMatchSmoke.Run`、`UnitAppearanceSmoke.Run` 和 `BattlefieldHudSmoke.Run`。三组检查分别覆盖指令和快照顺序、录像收尾与镜头跟随，实际兵线与特殊单位的外观和动作，以及多人重叠时的姓名与血条布局。前文的 `MatchPerformance` 仍测同步路径的总工作量，不能用来判断异步调度后主线程等待了多久。

## 开发版基线

当前开发版本的网页和服务端哈希见[来源清单](../docs/releases/development.json)，Unity 的同步输入、完整配置和逐帧样本见[迁移基线](../reports/migration-baseline/README.md)。每份候选包还保留从成品提取的12 个 TextAsset、原生依赖和发布文件的 SHA-256。圣堂本地地图使用第 4 版，网页混合房沿用房主的地图。

## 5v5 地图

在「单人对战 → 地图与规则」的作战区域选「潮痕遗迹」或「圣堂遗迹」，然后进入演习。两张地图均支持三路推演。普通对局隐藏地表营地标记，训练仍显示标记。

**潮痕遗迹** 使用地图编号 `ash-tide-11`。运行时由 `Scripts/Battle/Environment/TideField.cs` 加载 `Resources/AshTide11` 下的地面、微光河道、月蓝草地、立体植物和晶簇。墙体、营地与兵线由对局配置决定，装饰没有额外碰撞体。更改布局后需同步检查地图投影、训练标记和遮罩。用 Unity 的 `-batchmode -force-d3d11 -executeMethod TideMapsSmoke.Run` 验证地图加载、野区标记、草丛、塔体、视野和回放。

**圣堂遗迹** 的白石庭院在 `Assets/Resources/Battlefields/sanctuary-forest-185.prefab` 中编辑。

| 要调整的内容 | 编辑位置 |
| --- | --- |
| 更换地表材质、选择碰撞网格 | `Relief/Ground` 下的 4 × 4 个地块 |
| 单独移动或替换一座回廊 | `Relief/Cloisters/Court-…`。各座有自己的网格，原点位于本院落中心，名称对应地图的墙体标识 |
| 显示或隐藏花圃 | `Relief/Flowerbeds` 下的四个象限，从 0 至 3 依次为西南、东南、西北、东北 |
| 调整低台、花圃、回廊占地、兵线、河流、营地、基地 | `art-source/terrain5v5/<地图 ID>/` 中的 `ridge`、`brush`、`arcade`、`lane`、`river`、`camp`、`base` 灰度 PNG，白色表示覆盖，图像上方是世界 +Z |
| 单独移动或隐藏教堂、祈愿亭、冰淇淋车和糕点亭 | 战场预制体的 `Relief/Landmarks`，每个节点是一件预制体实例 |
| 调整两张图的地标布点或复用建筑 | `art-source/terrain5v5/<地图 ID>/landmarks.json` 记录位置、朝向和比例，四件共享预制体位于 `Assets/CityLandmarks` |
| 调整台面高度、扩散步数和配色 | `art-source/terrain5v5/maps.json` |
| 查看白石砖、放射纹章和尖拱饰带的美术原稿 | `art-source/sanctuary/`。Unity 回廊材质使用 `Assets/Resources/Relief/CloisterTrim.png` |
| 调整建筑和兵线路径 | 预制体的 `Structures` 和 `Lanes`。移动对局点位时需同步修改规则源数据 |

修改蒙版后，在仓库根目录执行 `python tools/bake-relief.py`（需要 NumPy、SciPy、Pillow 和 opencv-python），再点击 Unity 的 **LAN → Rebuild 5v5 terrain meshes**。普通重建保留手绘蒙版。需要从地图规则重新生成全部蒙版时才加 `--refresh-masks`。移动整座庭院时修改对应蒙版，可以同步生成镶嵌、台缘和回廊。手工摆放后需长期保留的构件可放在自定义子节点下。

在 Unity 点击 **LAN → Rebuild 5v5 city landmarks** 可以按布点文件重建甜品摊与礼拜堂。重建会重新应用文件中的位置、朝向、比例，并按地面高度放置。手工新增的装饰可以使用不带 `Landmark-` 前缀的节点名。卡西米尔的甜品和礼拜堂模型分别由 `PatisserieModels.cs` 与 `ChapelModels.cs` 生成，圣堂遗迹使用下方的 Blender 资产。

兵线与基地的标高为 0。卡西米尔的河床和庭台分别为 −0.18 和 +0.78，圣堂遗迹为 −0.22 和 +0.94，台缘用扩散插值。角色、镜头和点击共用地表高度。攻击距离、通行和草丛视野继续使用既有 X/Z 规则。

### 5v5 野怪

在「单人对战 → 地图与规则」中选择「圣堂遗迹」或「潮痕遗迹」，切到「训练」，选择干员后点击「开始训练」。进场后从「设置」打开「战术面板」，保持「野区」勾选并点击「刷新野区」。靠近营地后可以看到野怪并点选攻击。普通对局依照原版计时和视野刷新。机关直道及独立 C# 训练没有野区。

两张 5v5 图各有 12 个普通营地、2 只鸭爵和 2 个河道首领。高普尼克、流泪小子、猎犬、重装守卫与两种源石虫分别使用原版动作。上河的万火归一有电、火、水、冰、土五种元素形态，下河首领会刷新为伊莎玛拉、岁兽或萨米。技能预警、命中、弹道与重生由对局快照和事件驱动。原版规则仍由内置 V8 执行。

野怪图集与动作数据在 `Assets/Resources/Neutrals`。开发时可在仓库根目录用 `node tools/bake-unity-neutrals.cjs` 从项目自带的 Spine 资源重新烘焙 15 套外观，需要本机 Edge 和 Playwright。可在命令后指定一个或多个资源名，例如 `dragonice bossSui`。工具通过本地拦截加载原版模型，保留元素火焰变色、多页贴图、脚底锚点和动作时长。JSON 的 `sourceRow` 表示实际图集行，多个逻辑动作可共用同一行。战斗中按需读取图集，无需启动浏览器。

Unity 批处理入口 `NeutralSmoke.Run` 检查三张地图、资源、首领换形和角色遮挡。大型首领挡住本地角色时会变为半透明。`NeutralCombatSmoke.Run` 从泉水出发，验证野怪选取、反击、击杀奖励、死亡和重生，再分别验证两座龙坑的弹道、施法和伤害。指定 `-reliefEvidence <输出目录>` 可保存各营地实景，附加 `-neutralFrames` 可按每秒 20 帧保存相机画面，画面不含界面层的血条和预警。运行 `node --test tools/tests/unity-neutral-visibility.test.cjs` 可检查录像的双方视野和全图视野。

### 圣堂遗迹 · 双月圣庭

Unity 本地和 Unity 房主对局使用 `sanctuary-forest-185` 的第 4 版布局（`unityJungle=4`）。白石铺装、草丛、龙坑、兵线、野怪和塔位由 `Assets/Resources/Match/TwinMoon.json` 驱动。每座基地的三个出口沿半径 73.61 的圆弧排列，高地塔居中，一塔和二塔沿己方出兵方向分别靠左、靠右。双方防御塔沿用原来的资源、尺寸和数值。

两条边路在转角处内收，外侧小径连接两片边草。沿路的月牙与菱形石纹来自 `layout185.flank`，这条路径同时用于树木避让和通行测试。每条边路两座外塔到弯道中点的距离差约 0.12 个世界单位。中路两侧各有一整片连续河草，同一片草内共享草丛视野，两侧互相独立。自己的干员进入草丛时变为半透明，离开时恢复。这个提示只表示身处草丛，敌方仍可通过探测或进入同一片草获得视野。两队打野可从蓝增益营地绕短墙前往变异源石虫，也可从中路高地旁的入口进入源石虫群哨。

蓝方边路门位于图纸 (85, 715) 与 (285, 915)，中路门位于 (216, 784)。红方取中心旋转对称。弧墙和地板跟随这三个门的位置变化。野区残拱和两侧植被以 `layout185.axis` 为轴线，`tools/bake-relief.py` 将轴线写入 `layout.json`，并按障碍之间的空间烘焙土径。

上河元素龙位于东北岸 `(-35.328, 72.7168)`，下河首领位于西南岸 `(35.328, -72.7168)`。两坑内半径 15，外半径 18，约 21.21 宽的入口朝向河心。全图有 12 个营地、24 片草丛和 32 组野区及边路墙体。地形重建优先保留 `orchard.json` 中净空足够的树位，再沿小径两侧补足到 94 棵。水面取自 `channel.png`，光影和水面范围合并在 `GardenMask.png` 中。

1. 调整布局时先修改仓库根目录下的 `tools/twin-moon-layout.cjs`。图纸原点是战术图地图框的左上角，中心为 (500, 500)。每个图纸单位对应 0.2944 个世界单位，图纸纵轴与世界 Z 轴反向。
2. 运行 `node tools/twin-moon-layout.cjs` 生成布局，再运行 Unity 的 **LAN → Sync AM-main battle data** 更新本地规则。同步工具同时重建默认地图和地图目录的碰撞点。修改了共享规则中的塔、基地或营地数据也要重新生成布局。
3. 在仓库根目录运行 `python tools/bake-relief.py --map sanctuary-forest-185 --refresh-masks`，刷新几何蒙版、地形和铺装。此选项会覆盖手绘蒙版。如果只是修改配色，可去掉 `--refresh-masks`。
4. 在 Unity 中依次运行 `ReliefAuthoring.Bake` 和 `CityLandmarkAuthoring.Bake`。批处理时可加 `-reliefMap sanctuary-forest-185`。运行 `ReliefSmoke.Run` 可核对地图预制体和规则坐标，使用 `-reliefEvidence` 指定截图目录。
5. 执行 `node --test tools/tests/sanctuary-dragon-court.test.cjs tools/tests/unity-walk-grid.test.cjs` 验证塔位、拆塔顺序、河道、野区通行及碰撞。墙体改变时要重新验证 `Assets/Resources/LocalMatch.js.txt` 中的导航签名。签名不符时引擎回退到逐点检测。

网页版和现有 Node LAN 服务器继续使用 `game/lan-config.json`。没有版本标记的房间及版本 1、2、3 录像使用与旧碰撞匹配的平面底图。版本 3 对应 `Resources/Legacy/Ivory.png`。旧的 `SanctuaryJungle.json` 和 `LaneTowers.json` 中的圣堂条目仅供回查。另一张 5v5 地图的塔位依然读取 `LaneTowers.json`，决斗场不受影响。

### 编辑圣堂地标

七种地标的可编辑 Blender 源文件在 `art-source/terrain5v5/blender/models/`，Unity 的 FBX 和预制体在 `Assets/CityLandmarks/BlenderModels/`。用圣堂遗迹的 `landmarks.json` 调整摆放。橄榄树与柏树位于 `Assets/Resources/Relief/sanctuary-forest-185/Wildlife`。原有四件动物模型保留在 `Assets/CityLandmarks/Sanctuary/Statues`，可作为静态装饰摆放。

单独修改一件模型时，打开对应的 `.blend`，编辑并保存，再从仓库根目录运行下列命令。示例导出日轮仪，其他模型可替换文件名。模型使用米制，正面朝 Blender 的 −Y；Unity 使用材质的视口色作为顶点色，并应用战场迷雾。已有实例随同名 FBX 更新；修改外轮廓后可用 **LAN → Rebuild 5v5 city landmarks** 更新接触阴影尺寸。

```powershell
& 'F:/steam/steamapps/common/Blender/blender.exe' --background art-source/terrain5v5/blender/models/SunStele.blend --python-exit-code 1 --python art-source/terrain5v5/blender/build_asset.py -- --export-open
```

网页版和 Node LAN 的龙坑与河草布局由 `art-source/verdant185/river-courts.cjs` 定义。修改 Unity 版的坑墙、首领刷新点、河岸碰撞或草丛时，请按上方「圣堂遗迹 · 双月圣庭」的步骤从 `tools/twin-moon-layout.cjs` 重新生成布局和地形。
