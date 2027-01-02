# 字段选择与单位

## 基础属性

每名干员在 `operators/<ownerId>.json` 顶层维护完整的 `base` 和 `resourceKind`。从定义文件修改，再用 `node AM-Unity/tools/build-skills.cjs` 同步主机和 Unity。新干员沿用现有字段和单位，未提供加成时显式填 0。基础移速按设计填写，旧版未指定移速的干员继承值为 15.7。取值范围以 `Catalog.cjs` 的 `baseLimits` 为准，构建时同步到 `Balance149k.FIELDS`。

| 属性 | 一级值 | 每级加值 | 规则 |
| --- | --- | --- | --- |
| 生命上限 | `hp` | `hpPer` | 先计算一级值加成长乘以角色等级减一，再应用装备、天赋和状态 |
| 法力或血液上限 | `mp` | `mpPer` | 资源类型由 `resourceKind` 决定 |
| 攻击力 | `ad` | `adPer` | 使用攻击力数值 |
| 护甲 | `armor` | `armorPer` | 装备和技能修正单算 |
| 法术抗性 | `mr` | `mrPer` | 装备和技能修正单算 |
| 攻击速度 | `as` | `asPer` | 每秒攻击次数，莱伊有弹时计入成长，空匣和技能加速各用独立攻速 |
| 技艺强度、技能急速 | `ap`、`haste` | 无 | 公共属性结算各计入一次 |
| 回复、移速、普攻距离 | `mpRegen`、`speed`、`range` | 无 | 每秒资源回复、移速修正前的基础值、以“单位”表示的普攻射程 |
| 旧目录等级 | `level` | 无 | 只读兼容记录，沿用原值。左乐为 18，开局实际等级由对局设置 |

- 普通法力使用 `mana`。莱伊、赫拉格、重岳使用 `none`，法力及成长、回复固定为 0。血魔大君使用 `blood`，每秒回复取 `shared.bloodRegenRatio` 乘以血液上限，`mpRegen` 固定为 0。
- 新增无蓝干员需核对装备加蓝后的最终上限、资源条显示、回蓝和施法扣费。`resourceKind` 负责标明资源语义，属性结算还需处理装备和状态。参考 `RayMagallanLee.js`、`QiubaiHellagurChongyueCrownslayer.js` 的无蓝处理，测试蓝量装备穿脱前后。
- 通用普攻读 `base.range`。生成器自动投影到旧协议顶层 `range`。技能通过 `derive` 的 `{ "op": "base", "from": "range" }` 引用基础距离，例如提丰的近距离普攻。远距离和大招继续使用各自字段。
- `baseBindings` 将基础属性投影到既有机制表。目标写完整的共享路径，来源填基础字段名，整张基础表填 `"*"`。凯尔希本体、Mon3tr 医疗形态读取基础射程，召唤物和熔毁形态保留独立距离。不要在绑定目标再维护一份默认值。
- 多形态干员用 `formRanges` 列明各形态的普攻距离。阿米娅术师引用 `"base.range"`，近卫和医疗填独立数值。切换形态后分别测试。
- 仅当模式确有区别时才写 `shared.modeOverrides.<模式>.base` 的差异字段。酒神、薇薇安娜、弑君者需要分别核对默认和 Unity 覆盖值。
- 修改属性后运行 `node --test AM-Unity/tools/tests/operator-base.test.cjs`，核对一级、满级、装备或技能修正及恢复。不要把全局基础值和本局最终面板值混用。

### 避免混淆的同名值

| 要调整的效果 | 在仓库根目录运行 `node .agents/skills/ashlan-operator/scripts/lookup.cjs` 后接 | 必须单独验证 |
| --- | --- | --- |
| 近程普攻引用基础射程 | `base.range typhon` | `skills[0].nearRange` 跟随变化，远程和 R 各自独立 |
| 自身医疗形态普攻 | `普攻射程 mon3tr` | `mechanics170.medicalRange` 与自动索敌一起变化，熔毁距离不变 |
| 召唤部署距离 | `施法距离 kaltsit` | Q 的 `sharedBindings` 输出到 `mechanics201.pet.deployRange`，与宠物普攻 `shared.mechanics201.pet.range` 分开 |
| 切换普攻距离 | `形态射程 amiya` | 引用 `base.range` 的形态跟随，独立数值不跟随 |
| 逐级血蓝与资源 | `base duke234` 和 `血液回复 duke234` | `mp` 是上限，`mpPer` 是每级增加，`bloodRegenRatio` 是每秒回复比例 |
| 同名覆盖 | `生命上限 viviana` | 对照 `base.hp` 与 `shared.modeOverrides.unity.base.hp`，分别检查对应模式 |
| 模式下改变的技能 | `springRide eyja` 或 `'*' eyjaVolcano` | 联查原技能和模式数组的覆盖。用 `modeTarget` 定位生效路径，`scope` 核对模式，`effectiveSource` 提示最后实际采用的字段 |
| 治疗和成长 | `治疗量`、`治疗曲线`、`基础治疗` | 区分干员等级、技能等级和专属资源档位。对照回复对象、生命值分母、取值时刻与实际结算 |

新建干员时从一份同资源类型的完整 `base` 开始，每个值按设计填写。`level` 是兼容元数据，其余字段和上下限以当前分支 `baseLimits` 为准。不添加不存在的 `apPer`、`rangePer` 或独立的 `maxHp`。新增成长类型时同步扩展字段注册、等级结算、模式覆盖、面板与测试。

## 从定义到结算

在 `AM-Unity/game/skills/operators` 查找 `ownerId.json`。`behaviors` 列出关联的 JS 文件，`shared` 存整名干员共用的规则。`skills` 有三个常规槽，每个人的按键约定可能不同。`extra` 是额外技能列表，`extra202` 是现有第四技能对象，`forms.<form>` 存各形态的技能。`talents` 保留稳定的 `talentId` 和协议 `id`。

先搜索 `game/skills/Catalog.cjs` 导出的 `modules` 和项目里的使用点。读现有结算，确认同名字段的分母、成长来源、结算时机和作用对象都相同。命令行可直接查找例子。

```powershell
rg -n '"shieldHpRatio"|"baseShield"|"shieldAdRatio"' AM-Unity/game/skills/operators
rg -n 'shieldHpRatio|baseShield|shieldAdRatio' AM-Unity/game/skills/behaviors
node -e "const {modules}=require('./AM-Unity/game/skills/Catalog.cjs');for(const [k,v] of Object.entries(modules))console.log(k,[...v].join(', '))"
```

## 选择模块

| 需求 | 定义字段举例 | 单位与约束 |
| --- | --- | --- |
| 等级和解锁 | `maxRank`、`autoLevels` | 以真实等级数量为准。英雄等级阈值必须严格递增。不要从按键推测等级。 |
| 冷却 | `timing.cooldown`、`cooldowns`、`recharge` | 秒。固定值与逐级曲线择一。区分施法冷却、再施放窗口、充能间隔和被动内置冷却。 |
| 施法时序 | `timing.windup`、`duration`、`interval`、`recastWindow` | 秒。明确持续时间含不含前摇，循环的间隔必须大于零。开关技能沿用显式 `toggle`。 |
| 法力 | `cost.manaCost`、`manaRanks`、`manaRefund` | 每次消耗的点数，逐级消耗使用数组。持续扣费另标时间基准。免费用 0。 |
| 独立资源 | `cost.charges`、`initialCharges`、`ammo`、`ammoCap`、`blood`、`energyCost` | 次、发或资源点。区分初始量、上限、消耗、溢出、补充与死亡重置。 |
| 施法与命中 | `targeting.castRange`、`minRange`、`radius`、`width`、`maxTargets`、`shape`、`self` | 按战场坐标填写，文案统一写“单位”，不做比例换算。半径、线宽、命中容差和选择范围分开。另行处理排序、合法阵营和建筑例外。 |
| 角度 | `targeting.angleDegrees` 或 `angleRadians` | 明确全角或半角。陈 Q 结算读弧度，投影给旧客户端的角度用 `degrees` 派生。不能全表乘 180/π。 |
| 移动与弹道 | `movement.dashDistance`、`dashSpeed`、`stopDistance`、`projectile.projectileSpeed`、`projectileRadius`、`minFlightTime` | 距离、距离/秒、秒。常规普攻弹道可用 `shared.basicProjectile`。区分瞬移与位移，核对碰墙、穿透、目标死亡、飞行中断。 |
| 伤害 | `damage.baseDamage`、`attackDamageRatio`、`bonusAttackDamageRatio`、`abilityPowerRatio`、`damageType` | 点数和倍率。分别乘总攻击力、额外攻击力、源石技艺强度。`0.85` 表示 85%。明确施法快照或逐次读取。 |
| 分包 | `damage.physical`、`physicalAd`、`magic`、`magicAd`、`abilityPowerRatio` | 兼容陈的独立物理包和技艺包。分别结算命中、护盾、控制和天赋，确认首包击杀后是否继续。 |
| 目标生命 | `damage.targetMissingHealthRatio`、`sourceMissingHealthRatio` | 明确当前、最大、已损、施法前或命中前生命值，以及对野怪的上限。 |
| 治疗与护盾 | `sustain.baseHeal`、`baseShield`、`healAdRatio`、`shieldAdRatio`、`shieldHpRatio`、`shieldDuration` | 点数、倍率、秒。走原本的治疗、重伤和护盾管线。区分自身与受益方最大生命。 |
| 减伤和控制 | `sustain.damageReduction`、`control.slowRatio`、`slowDuration`、`stunDuration`、`rootDuration` | 减伤及减速用 0～1 比率。秒数与强度分开，核对免疫、韧性、来源与叠加顺序。 |
| 属性 | `modifiers.attackSpeedRatio`、`attackSpeedMultiplier`、`attackIntervalMultiplier`、`damageTakenMultiplier` | 加算 +25% 填 0.25。乘算 125% 填 1.25。攻速与攻击间隔不能互换。 |
| 计数与触发 | `stacks.maxStacks`、`triggerHits`、`attackPerStack`、`decayDelay`、`decayInterval` | 层、次数、每层增量、秒。确认命中和实际造成伤害、护盾吸收、多目标、同帧合并的区别。 |
| 多段 | `sequence.tickCount`、`windup`、`interval`、`duration`、`damage.finalWeight` | 首段在 windup，末段在 windup + (tickCount − 1) × interval。末段权重只适用于总量分配。错落时间用升序 `segmentOffsets`。 |
| 召唤 | `summon.summonCap`、`summonHealthRatio`、`summonRange`、`summonDuration` | 上限、继承倍率、距离、秒。独立模块负责归属、AI、击杀奖励、继承时机和清理。 |
| 布阵 | `placement.initial`、`placement.group` | 两组非空 `[x,z]` 偏移量。初始组只放一次，扩展组按间距生成，落点非法则停止且不扣后续费用。见诗怀雅 E。 |
| AI 和表现 | `ai.aiMinRange`、`aiFinishWindow`、`display.anim`、`color` | AI 判定、特效和结算独立。协议、锁定和 UI 范围读取同一个实际判定值。 |

`Ratio` 表示比例，`Multiplier` 表示包含基础的乘数。保留已有 `Percent` 约定，例如大君 R 的 `targetHealthPercent` 中 30 表示 30%，新字段优先用比率。逐级数组的第 0 项代表技能 1 级。不要把触发次数、分段表、弹药档位、英雄等级阈值当成技能等级数组。常规参数使用有限数值，缺省回退采用 `??`，避免吞掉 0 或 false。麦哲伦的 `cooldownReductionPerRank` 在急速结算后减固定秒数，普通施法路径的同名字段按比例缩短基础冷却，新机制应区分这两种算法。

## 投影与共享

- `castRange`、`manaCost`、`cooldown` 默认投影为 `range`、`mana`、`cd`。旧协议字段不同，用 `engineKeys`，例如 `{"abilityPowerRatio":"activeApRatio"}`。对新参数优先直接使用规范名称。
- 用 `sharedBindings` 将本技能模块值写到 `shared` 的已有父表中。只允许新增数值或数值数组叶子，禁止覆盖、重复写入和创建缺失的父表。例见凯尔希 Q 的 `{"mechanics201.pet.deployRange":"targeting.castRange"}`。E 的 `derive.range` 用 `{"op":"shared","from":"mechanics201.pet.deployRange"}` 读取同一距离。所有绑定在技能编译前解析，与槽位顺序无关。
- `scale` 通过正数 `factor` 换算全宽与半宽，`spreadRadians` 从多条弹道的方向角数组（度）求最大与最小的角差并转为弧度。例见塞雷娅 Q、爱国者切换姿态、W 的 R。乌尔比安 Q 的伤害全宽为 `width + 2 × 0.9`，标记全宽为 `2 × markDistance`。仅该结算使用的命中容差不能套用到其他弹道。
- `derive` 默认在本条技能的 `modules` 内取值。`{"cd":"timing.cooldowns.0"}` 保留旧 UI 所需的一级 CD。`mechanism.table` 与 `part` 定位旧机制表。`bind` 将模块字段投影到表内，`values` 保存专属参数，`links` 从表值回填客户端字段。`computed` 用受限操作 `count`、`sumHits`、`degrees`、`round` 生成派生值。可对照陈 R、夕 Q、诗怀雅 E。
- 锏 R 的 `derive.range` 用 `round` 将 `targeting.castRange` 保留两位小数给旧协议显示，实际位移和 AI 读取完整精度的 `effectiveRange`。
- `modules.references` 是从该干员编译结果起算的路径，编译时检查引用存在。它只声明依赖。陈的剑意在 `shared.mechanics152.passive`，乌尔比安的「血脉的哺养」已计入 `base`，不可再次叠加。阿米娅的形态专属技能引用 `mechanics1512.<q/e/r>.<form>`。
- 对无法复用的参数，先查 `special` 和 `mechanism.values` 中的同类项。确属单一机制才在相应定义新增，补上单位、校验、实际读取及至少一条变化断言。多处出现同一含义时提到共用组。在 `Catalog.cjs` 声明字段不等于运行时已经读取。

## 文案

数值修改时，同时核对[干员文案 Skill](../../ashlan-operator-text/SKILL.md)和[模板与模式核对](../../ashlan-operator-text/references/templates.md)。所有可调数字绑定生效字段，摘要只引用稳定 ID。运行 `node .agents/skills/ashlan-operator-text/scripts/check.cjs` 交叉检查。
