# EMOTE-001 权威表情状态

`core.cjs` 仅保存表情状态，不改动技能、伤害、移动、回城、视野、事件队列或玩家的战斗属性。`patch-core.cjs` 对最终服务端内核及 `CORE23` 浏览器内核提供成对、可逆的维护层。

- 请求为 `{type:"emote001",id:0}`；编号 0–5，也允许相同的一位数字字符串，其他值拒绝。
- 请求主体来自服务器认证的 `intent(playerId, command)` 第一个参数，忽略 command 中伪造的 from/target/player。
- 单次显示 2.5 秒，冷却 5 秒，均使用权威 `Match.t`。房间是否已开战由现有服务器 command 阶段门与客户端加载保护负责；内核本身没有大厅阶段字段，正常开战的 t=0 允许发送。
- 死亡、瞬间死亡后复活、断线或 AI 接管会清除当前表情，保留尚未结束的冷却；结果产生后清空状态。
- 状态位于每个 Match 的 WeakMap 中，只有现有玩家可创建记录。没有世界实体、定时器或跨局全局队列。
- 快照只为已在正常视野下可见的 hero 增加 `emote001`（`{id,seq,start,end}` 或显式 `null`）与 `emote001ReadyAt`（绝对时间或 `0`）。显式清空字段兼容现有只增量更新当前属性的同步格式。
- 不把表情写入 roster 或广播事件，不提供任何新的敌方坐标、目标或视野。回放/观战继续使用原有过滤与延迟快照。

测试（固定 Node 22）：

```text
node art-source/emote001/core.test.cjs --source=docs/releases/<最终候选>-source.json --out=reports/emote001/core-final.json
```

只有报告 `actualInstalledCandidateTested:true` 才表明实际冻结的候选中已安装同一维护层；基于旧源在内存组装的测试明确标识为 `assembledInMemory:true`。这些逻辑测试不代替真实 HTTP/SSE、视觉或安卓真机验收。
