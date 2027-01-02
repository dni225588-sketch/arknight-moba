---
name: ashlan-operator-text
description: 在 arknight-moba 的 AM-Unity 制作或校对干员技能、天赋、形态、额外动作、档案摘要、增益与局内提示。将说明里的数字和条件绑定到真实结算字段，统一同义术语，验证不同模式与改值恢复。适用于新增干员与旧文案迁移。
---

# AshLAN 干员文案

从仓库根目录工作。新增干员或改机制时配合[干员制作 Skill](../ashlan-operator/SKILL.md)使用。先明确要描述谁、在哪种模式、哪个形态及哪一段。改文案保留原有结算和默认数值。发现设计与实现冲突时，列明配置、实测和待确认的玩法问题。

## 先查结算

1. 运行 `node .agents/skills/ashlan-operator/scripts/lookup.cjs '*' chenAbsoluteSlash`。将最后的参数换成稳定 ID。也可查 `普攻射程 mon3tr`、`施法距离 kaltsit` 或 `mechanics152.r.hits`。查阅 `file` 中的 `source`、编译后的 `targets` 和 `behaviors`。需要跨槽位或形态时，运行 `node .agents/skills/ashlan-operator/scripts/inspect.cjs . amiya --strict`。
2. 从 `AM-Unity/game/skills/behaviors/`、公共结算和模式脚本追到**最后使用的值**。记录施法门槛、对象、条件、等级索引、范围、命中容差、段数、伤害类型、系数分母、持续时间、中断、例外、消耗及冷却起点。区分触发时快照与实时读取。用单机与房间实际施放核对容易混淆的效果。
3. 只在 `AM-Unity/game/skills/operators/<ownerId>.json` 相应条目的 `desc` 维护正文。按[模板与模式规则](references/templates.md)引用数值。缺少结算来源时，先复用已有字段或抽取实际常量并接回行为代码。不要为了通过校验新增只给文字看的数字。

## 使用共同的表达

- 按触发条件、目标和范围、效果、结束与例外、消耗及冷却组织句子。短技能用一段。分段、再施放和变身可用换行。名称用「」标明。移除历史改动、版本号、实现术语及过时示例。
- 同一概念统一使用普通攻击、攻击速度、移动速度、最大生命值、已损失生命值、法力值、攻击力、额外攻击力、源石技艺强度、源石技艺抗性、源石技艺穿透、物理伤害、源石技艺伤害、真实伤害。名称、技能键和独立资源沿用游戏内称呼。混合属性的技能强度须说明公式。避免用“法强”指代不同的混合属性。
- 写明“每段造成”或“全部命中共造成”，区分增加百分比与变为原来的百分比、百分比与百分点。注明目标还是自身、当前还是最大、基础还是额外。眩晕、定身、击飞、减速、失明、不可选中与无敌分别描述。相同效果用相同说法，实际条件不同则保留差异。
- 结算直接赋值时写“普通攻击射程变为…”，加法写“普通攻击射程增加…”，保底距离写“普通攻击射程至少为…”。区分自身“移动速度降低”和对目标“使其减速”。即时返还写“剩余冷却时间缩短…秒”，充能恢复和改变下一轮冷却时间单独写明。统一使用“施放”“再次施放”“不消耗法力值”。
- 所有战场距离直接使用结算坐标值。射程、距离加成、半径、长宽、视野、位移、击退、间距和命中容差的数值后都写“单位”，包括黄字、装备提示和模式特例。速度写“每秒…单位”，角度用 °，射程比例用 %。不要换算成码或米。
- 明确半径、全宽、夹角、射程和位移上限。分别核对伤害、标记、光环、吸附与碰撞。选中技能的黄字与指示器沿用[预览规则](../ashlan-operator/references/mechanisms.md#技能选中时的预览)，不要从中文句子反解析数值。
- 所有可调数字都来自模板。固定动作顺序可写“首次、下一次、再次施放”。不得把可调次数改成中文数字，或删除重要条件来回避校验。列举说明可用动态公式，避免把一次测试结果写成固定规则。

## 交付前复测

```powershell
node AM-Unity/tools/build-skills.cjs
node AM-Unity/tools/build-skills.cjs --check
node .agents/skills/ashlan-operator-text/scripts/check.cjs
node --test AM-Unity/tools/tests/skill-text.test.cjs AM-Unity/tools/tests/skill-modes.test.cjs
node --test --test-concurrency=3 AM-Unity/tools/tests/*.test.cjs
git -c core.whitespace=cr-at-eol diff --check
```

`check.cjs` 可在最后加干员 ID，例如 `nearl2`，查看每个稳定 ID 的正文、引用和模式差异。生成物包括 `lan-config.json`、`lan-core.cjs`、爱国者定义和 Unity 的 `Match/Config.bytes` 与 `Match/Core.bytes`，不要直接编辑生成结果。

对改动项至少验证默认值、不同的合法值、允许的零值及恢复。查技能卡、天赋、摘要、黄字、状态提示和实际命中。跨模式调整要分别验证基础和覆盖值。改一局不应影响大厅、其他干员、回放或新局。真实场景只用 Unity 2022.3.62f3c1 或同版本训练客户端。交付时说明改了哪些误述、证据、尚未验证的分支和本次是否涉及数值调整。
