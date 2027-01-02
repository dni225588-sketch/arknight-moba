# 文案模板与模式核对

## 找到正确来源

在仓库根目录运行 `node .agents/skills/ashlan-operator-text/scripts/check.cjs chenAbsoluteSlash`。第一行显示稳定 ID、文件和游戏内对应的条目，其后为默认文案、占位符和存在差异的 Windows 模式文案。用 `node .agents/skills/ashlan-operator/scripts/lookup.cjs '*' chenAbsoluteSlash` 反查可写字段与行为。没有参数时，文案检查器会重建到内存、逐字核对五份生成结果并检查两套模式差异，不会写文件。

先判断最后由哪个行为读取。沿 `AM-Unity/game/skills/behaviors`、`game/lan-core.cjs` 的安装顺序及 `unity/Assets/Resources/LocalMatch.js.txt` 和 `SpringRules.cs` 核对。不应只看技能键、旧文案、字段名或最早定义的函数。例如耀骑士临光的耀阳由 `NearlEquipment.js` 最终判定，伤害与减伤都读 `mechanics167.e.radius`，`auraRadius` 仍用于 AI 的施放决策。不要把后者写入光环说明。

| 要写的内容 | 可用来源与限制 |
| --- | --- |
| 本条模块参数 | `{{modules.damage.baseDamage}}` 通过机制的 `bind` 或引擎别名解析到生效字段。对照 `modules` 下的真实路径。 |
| 当前技能或天赋投影 | `{{entry.mana}}`、`{{entry.cooldowns}}`。按当前形态和条目读取。 |
| 干员或跨技能机制 | `{{owner.range}}`、`{{owner.mechanics152.passive.max}}`。先确认是否有形态射程、模式覆盖和跨技能引用。 |
| 全局规则 | `global` 下仅用已投影的常量、`global.features1512.beacon.respawnReduction` 和供 `names` 使用的角色表。新常量从结算接入 `Catalog.cjs` 和构建器，避免重复维护。 |
| 布尔与模式 | `{{entry.autoHeal\|if:站定自动治疗。:需要普通攻击指令。}}` 和 `{{mode.standard\|pick:owner.mechanics167.r.shield:owner.mechanics167.r.nonStandardShield\|percent}}`。表格中的竖线在 JSON 中直接写，不加反斜线。 |

`owner` 是配置，实时剩余时间、叠层数、已选目标和装备后属性应读取对局快照。说明卡上展示等级曲线或公式。不能用默认生命值换算一个固定护盾数值。普攻射程加成、施法距离、宽度及半径分别描述。血量用“目标最大生命值的…”，伤害增加用“提高…”，乘数用“变为原来的…”。公式中的不同加成在同一对括号内用逗号分隔。扇形写“半径…单位、夹角…°”，直线写“长…单位、宽…单位”，命中容差单列。法力技能结尾写“消耗…点法力值，冷却时间…秒”。充能、再次施放和特殊资源按实际扣除时间说明。

距离直接来自场上坐标。锏的锁定距离写 `{{entry.range|round2}}单位`，突进上限写 `{{entry.dashDistance|round2}}单位`，两者独立绑定。连续等级写 `{{entry.range|rangeRanks}}单位`。只在显示时舍入，保留结算精度。新增距离字段时检查 `Catalog.cjs` 的 `compileOperator.isDistanceField(ownerId, path)` 是否覆盖模板和源字段。不要把速度倍率、射程比例、角度或间隔误判为距离。

## 从模板生成

下面的节选取自陈的技能。字段名中的数字属于协议，正文中的可调数字来自字段。

```json
{
  "desc": "每{{owner.mechanics152.passive.interval}}秒自动积累{{owner.mechanics152.passive.naturalGain}}层剑意，最多储存{{owner.mechanics152.passive.max}}层。"
}
```

- 路径必须存在。按 `|` 顺序应用白名单运算。数字数组默认为由低到高的等级值，以斜线连接。只有首末值足够表达时使用 `range` 或 `arrow`，相同值可用 `compact`。显示精度按实际物理量选择，保留零值。
- `percent` 将比例乘以一百并在末尾加百分号。 `points` 只乘以一百，适合百分点。 `reduction` 按一减去乘数计算减幅。原始值已经是百分数时直接使用字段并在后面写 %。 `degrees` 将弧度转成角度并自带 °，存半角的度数字段用 `double` 后接 °。
- `times:路径`、`plus:路径`、`minus:路径`、`divide:路径` 用于同长曲线或标量。`maximum:路径` 取两项中较大的值，适用于结算保留最低弹量等情况。 `ranks:路径` 从初值按每级增量和本行 `maxRank` 展开。 `rangeRanks`、`cooldowns`、`scaledPercent` 分别读取 `entry.rangePerRank`、`entry.cooldownReductionPerRank`、`entry.ratioGrowth`。不要将最终冷却曲线再次缩短。
- 简单几何和计数可用 `bonusRange`、`paddedRadius`、`half`、`double`、`count`、`minusOne`、`plusOne`。与结算相符时才用 `ceil`、`floor` 或 `round2`。按 ID 列表显示名称用 `names`。兼容旧模板的 `previous` 等于 `minusOne`，`hundredth` 将输入除以一百，`multiple` 显示倍数，`percentEach` 为曲线中的每个值分别加百分号。新等级曲线用 `percent`。只有零值确实等于没有该效果时才用 `nonzero:前缀:后缀`。
- 条件句 `if:真文案:假文案`、`nonzero` 等要放在最后，不嵌套模板或硬写数字。 `pick:真路径:假路径` 选择值后还能继续计算，两条路径都要有效。未经审核的表达式、内联脚本、搜索替换中文、单独维护第二套摘要都不支持。
- 每个稳定 ID 在 `summary` 中恰好出现一次，例如 `{"skillId":"chenTalentChen152"}`。天赋在原条目使用 `talentId`，摘要一律用 `skillId`。检查 `talents`、`skills`、`extra`、`extra202`、`forms`，保留美术展示顺序。

## 覆盖与验证

普通模式先生成基础文案。Windows 对局依次应用 `local`、仅非标准时的 `nonStandard`、`unity`。普通曲线整组替换，技能和天赋按槽位叠加。当机制本身变化时参考 `eyja.json` 的 `descVariants`，按顺序选择首个有效的 `when`，如 `entry.springRide`。新分支必须有一个模式能触发，保留基础正文。用 `node .agents/skills/ashlan-operator/scripts/inspect.cjs . eyja --strict` 查看 `shared.modeOverrides.unity.skills[2].springRide` 和 `entries[].sourceRow.descVariants`。耀骑士临光非标准模式落地护盾取 `skills[2].mechanism.values.nonStandardShield`，旧协议副本 `modeOverrides.nonStandard.mechanics167.r.shield` 不决定该护盾。不要手写 `textBindings` 或修改生成物。模板和运算的唯一实现位于 `game/skills/Catalog.cjs`。

改任一数值后，在同一局打开原技能卡，比较卡片、天赋、状态提示、黄字、施法与目标血量变化。单机走已生效的角色数据，原生客机读取本版本同一渲染器生成的模式差异。验证不同形态、恢复、下一局、观战和录像的边界。没有对应 Unity 编辑器时注明仅完成代码侧验证。自动检查可以发现路径、术语、摘要与生成物错误，无法代替逐项核对命中和触发条件。

## 容易选错的字段

- 技能升级时提高的基础治疗量放在 `modules.sustain.baseHeal`。曲线长度等于 `maxRank`。若结算读该模块的默认投影，正文用 `回复{{modules.sustain.baseHeal}}点生命值。` 干员自身每升一级增加的量另查 `healPerLevel`。只增加模块和文案不会自动产生治疗，必须接到实际治疗逻辑并验证血量变化。
- 陈 R 的 `skills[2].modules.sequence.tickCount` 包含末段。限制为前摇加上段间隔乘以段数减一，不得超过持续时间。允许单段时写“若有多段斩击，末段前的每段…”，将末段效果单列，避免单段时暗示存在前置伤害。
- 阿米娅医疗 E 调 `forms.medic[1].modules.targeting.castRange`。不要同时修改术师、近卫或落点治疗半径。
