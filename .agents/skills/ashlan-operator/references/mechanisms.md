# 机制接入与测试

以下路径以 `AM-Unity` 为基准，命令从仓库根目录执行。

## 先找相近机制

| 需求 | 定义文件 | 行为与验证入口 |
| --- | --- | --- |
| 施法消耗后立即执行若干效果 | `saria.json`、`hsguma.json`、`ascln.json` | `StandardCasts.js` 依照 `effects` 数组顺序执行。通用入口完成扣费和冷却。塞雷娅 R 的双阶段施法单独走 `Calcification.js`。 |
| 等间隔连击，末段换伤害包 | `chen.json` | `Chen.js` 在起手时记录方向、属性和段数，每段重新选目标。同步 `AshRules/Sim/DuelChen.cs`、`TrainingMatch.cs` 与 Formation 特效。 |
| 固定总伤害与加权末段 | `zuole.json` | `StandardCasts.multiSlash` 建立状态，核心推进技能，`SkillKit.split` 按权重拆分。末段由 `final` 事件驱动。 |
| 非等间隔、成组落点 | `dusk.json`、`swire2.json` | `Dusk.js` 按 `segmentOffsets` 结算，`Swire.js` 复用 `SkillKit.placement`。 |
| 形态与共享冷却 | `amiya.json`、`mon3tr.json` | `AmiyaForms.js`、`Mon3tr.js`。切换后校验普攻、技能替换、资源、快照、死亡回收。阿米娅保持原来的启用状态。 |
| 支配、分身、试炼 | `duke234.json`、`theresis.json` | `BloodCourt.js`、`BloodTrial.js`、`Theresis.js`、`TrialCore.cs`。保存原身份，处理目标死亡、技能复制限制、回身与临时免疫。 |
| 召唤、宠物与弹药 | `kaltsit.json`、`wisdel.json`、`magallan.json` | `Kaltsit.js`、`Wisdel.js`、`RayMagallanLee.js`。校验所有权、上限、继承、视野、销毁、部分弹药与补充。 |
| 额外技能与多段再施放 | `talulah.json`、`crownslayer.json`、`silence2.json`、`skadi.json` | `Talulah.js`、`QiubaiHellagurChongyueCrownslayer.js`、`BeaconDrone.js`、`Skadi.js`。检查键位、自动升级、再次施法窗口和终段范围。 |
| Windows 本地与房间差异 | `eyja.json`、`nearl2.json`、`viviana.json` | `Resources/LocalMatch.js.txt`、`Skills/SpringRules.cs`、`HUD/BattleBuffs.cs`、`HUD/TooltipText.cs`。 |

## 新增一个模块

1. 确认一个通用效果能否直接复用。简单组合在定义中写 `"effects": ["timedBuff", "guard"]`，并提供 `timing.duration` 和 `sustain.damageReduction`。在干员的 `behaviors` 加入 `StandardCasts`。检查是否有更外层的旧 handler 提前结束了 `skill`。只在通用施法入口消费这组效果。
2. 新增可组合的瞬发效果时，在 `StandardCasts.js` 增加处理函数，并在 `Catalog.cjs` 的 `effectInputs` 声明必需字段。可复用的数值算法写入 `game/skills/shared/Runtime.js`，同步导出。按等级读取用 `SkillKit.rank(value, level)`，按 ID 查询用 `SkillKit.find(match.c, ownerId, id)`。稳定身份与运行时键位分开。序列用 `sequence`、`due`、`final`，低帧率时用有上限的循环追赶，不漏末段。伤害用既有攻击、治疗和控制入口，保留来源对象、技能槽和事件归属。
3. 确实需要独立状态机时，在 `game/skills/behaviors/` 建立单一职责的 JS 文件。用有意义的名称。对各项公共方法保留原实现，非目标角色立即委托。状态挂在对局、角色、施法或召唤物实例，禁止在共享配置里写计时器。清理与打断覆盖阵亡、复活、切换形态、施法取消、换局和回放。
4. 在 `game/lan-core.cjs` 合适的执行顺序处放置下面两行，文件名改成实际名称。构建器会把源代码内联进这段位置。每个文件只能装一次。可以使用立即调用的安装函数，若采用普通函数声明还须有显式调用。`behaviors` 是索引和检查清单，本身不会调用函数。
   ```js
   // <skill-source behaviors/Example.js>
   // </skill-source>
   ```
5. 不引入 Node 专有 API。客户端在隔离 VM 执行单文件 JS。检查 `TrialCore.cs` 的文本替换锚点、`PatriotRules.cs` 的独立脚本和 `LocalMatch.js.txt` 的模式覆盖，保持原调用顺序。修改客户端序列化、HUD、技能预览和训练时按根目录命名约定，旧回放缺字段要有兼容策略。

## 模式与显示

- `shared.modeOverrides.local` 先应用，非标准模式再叠 `nonStandard`。加载 SpringRules 的单机和房间最后叠 `unity`。检查真实入口的 `balanceP0` 与 `unitySkills256`。不要把某一个模式的差异写进全局默认值。
- 技能与天赋的覆盖数组按下标合并。未调整槽用 `{}`。普通数值曲线整组替换。正文直接从生效字段生成，机制改变时使用 [descVariants](../../ashlan-operator-text/references/templates.md#覆盖与验证)。禁止按中文句子替换数字。
- 非标准模式的耀骑士临光 R 历史投影保留 0.28，实际结算按 `nonStandardShield` 的 0.25。修改前核对对局模式。试炼专属加成只走相应的试炼分支，不改常规对局。
- 逐个检查说明、图标、状态、有效距离、范围、释放前摇、分段、音效和取消事件。体感、原生输入、动画与帧率需要 Unity 实机检查。手写范例、试炼说明和视觉常量须人工复核。

## 技能选中时的预览

- 从最终施放与判定函数找输入，先区分选点距离、位移上限、伤害区域、标记、吸附、实际宽度、体型补偿和等级曲线。角度在投影时统一为度，区分半角与全角。共用的值只保留一个可编辑来源。初值相等的独立效果要分别测试。
- 单机使用 `LocalMatch.js.txt` 的 `ashSkillProfile` 读取本局生效的英雄。训练时整行替换会改变本地座位的 `AimRevision`。同一版本复用 `SkillPreview` 生成的卡片，禁止逐帧序列化或修改大厅、录像的卡片。快照只传本方允许看的状态，保留旧快照缺字段时的回退。
- `Battle/Skills/SkillParameters.cs` 处理机制表和角度换算，所有战场距离用结算坐标原值并标注“单位”，`VisibleSkillGuide`、`ContextGuide` 选择形态、二段和蓄力。让黄字、地面轮廓、命中数、触屏拖动与辅助施放共用 `SkillFootprint` 或 `SkillPaths`。把数字交给 `SkillIndicatorText`，不要从中文描述反推或在 HUD 重写默认值。选中、松键、取消、再次释放都要测。
- 预判只看可见单位。按真实规则验证终点外延、障碍、首撞、友方和中立单位。对普攻强化、全图指定、部署和召回分别写提示。若没有可预判的目标，避免把未知结果标为确定命中。两个不同字段影响同一技能时，单独改一项，再组合修改，最后恢复并换局。

## 回归

- 参照 `skill-aim.test.cjs`、`skill-targeting-*.test.cjs` 和 `SkillPreviewSmoke.cs`，同时验证原值、非默认值和恢复值。必须用 Unity 2022.3.62f3c1 打开工程。

在干净的、可信的旧版本上记录基线。下方 `$baseline` 应指向该版本的 `AM-Unity` 目录，避免用已改工作区覆盖旧数据。脚本会执行被测目录的规则代码。新旧目录必须各有 `game`、Windows fixture 及相应的 Unity 资源和脚本。

```powershell
$record = Join-Path $env:TEMP 'ashlan-skill-baseline.json'
node AM-Unity/tools/build-skills.cjs --baseline $baseline
node AM-Unity/tools/skill-sweep.cjs --record $baseline > $record
node AM-Unity/tools/skill-sweep.cjs $record AM-Unity
node AM-Unity/tools/skill-sweep.cjs $record AM-Unity chen,zuole
```

`--baseline` 在只读模式下检查原有干员字段值、数组长度和两端各自的非干员数据，只适用于保留旧值的重构。全量对照逐级施放技能及形态技能，记录伤害、治疗、控制、事件、消耗、冷却与结束状态。天赋用普攻和受击等通用场景探测。它无法触发每种天赋条件，也无法覆盖整场 AI、所有装备与不同模式。新技能会造成基线条目变化，需增加预期断言并人工检查新增记录。不要用新结果覆盖旧基线来消除差异。

```powershell
node --test AM-Unity/tools/tests/skill-*.test.cjs
node AM-Unity/tools/tests/unity-fourth-skill.cjs
node AM-Unity/tools/tests/unity-presentation-2513.cjs
node AM-Unity/tools/tests/unity-trial-gates.cjs
```

- 参照 `skill-modules.test.cjs` 从源定义临时改字段并调用 `compileOperator`。复制当前对局的 `m.c.heroes` 再替换目标干员。避免污染全局和其他测试。
- 参照 `skill-effects.test.cjs` 检查普攻、低血量、持续效果和零值。参照 `skill-special.test.cjs` 检查召唤、支配、分身、试炼。参照 `skill-modes.test.cjs` 验证模式覆盖、两种 tick 和真实技能伤害。
- 针对新技能增加放空、合法命中、被控制、目标死亡、连续施放、死亡复活、冷却结束和状态清理场景。用实际技能等级下限与上限，至少检查一组中间等级。保留默认值和改参后的精确期望。运行主说明中的全量校验及与改动相关的 Unity 编译或实机测试。
