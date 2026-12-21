# 血魔大君的试炼 · BOSS-234

2.1.1 本地预览 b15，继承 THER-233 m2 和 MAP-231 猩红长廊。双击 [血魔大君试炼预览.cmd](../../tools/血魔大君试炼预览.cmd)，用已解锁干员进入带有血魔大君头像的试炼。摧毁敌方水晶后以本地存档独立解锁，退出和失败均不解锁。特雷西斯保留原试炼、头像与存档。联机按本机声明的解锁状态校验席位，没有跨设备账号同步。

编队与 BP 按八职业筛选，分路和战斗标签继续用于原有决策。两位试炼 BOSS 分别归入近卫和术师。对局确认后先绘制部署卡和加载进度，再等资源与倒计时。基准在 reports/duke234/b13/transition 内，不能把首屏时间当作开战时间。

## b15 试炼与普攻

- 仅大君试炼的近战兵大君之触显示比例从 0.78 调至 0.48，血条随模型下移。E 的召唤物新生血裔是红色张口的单位，保留原比例。
- 大君方防御塔为八棘血池。保留原塔攻击、射程和递增伤害，命中后另附 4 秒坏血，每秒一次，最多 5 层。塔和干员分开计层，塔的伤害归属不转给大君。
- 两边草丛在 120 秒各生成一个 4500 生命的尖刺宝箱，每 120 秒只补空位。沿用特雷西斯试炼抢夺与奖励。已获视野的箱体清晰显示，草外隐蔽规则不变。
- 参考用户 00.29.05.01 录屏的贴地暗红血雾、短促血刺和黑芯亮边。普攻弹从手部发出，拦截多出的通用远程弹。海克斯替换优先。保留 R 血柱与已有声音。

[本轮验收收据](../../docs/acceptance/BOSS-234-b15.json) 区分正常入口、隔离对局定点探针、双核测试与软件混音。以下为 b15 专项命令，另用 b15 标签复跑下方的核心、资源、试炼、技能和音频测试。b13 的双端预览包未更新，b15 只提供本机预览。

```text
node tools/test-duke234-pool.cjs b15
node tools/test-duke234-chests.cjs b15
node tools/test-duke234-shot.cjs b15
node art-source/duke234/siege-browser.cjs b15 pc
node art-source/duke234/siege-browser.cjs b15 mobile
```

## 素材接入与复核

b7 起使用用户上传的 arknights_materials_sanguinarch_full.zip。原包 SHA-256 为 `55af21f9dfc1f757b74cf0b1edd72100b3d27dc02387bfa68938acd2c26cd211`。逐文件来源、原包路径、大小和哈希见 [素材清单](source/source.json)。五组 Spine 均保留骨骼、图集和包内合并透明贴图，使用客户端的骨骼加载器。原占位图仅供历史对照。修改时先读工程台账，并使用新标签构建。

| 对象 | 文件前缀 | 动作数 | 使用范围 |
| --- | --- | ---: | --- |
| 血魔大君 | enemy_1547_blord | 20 | 编队后 BP 待机、玩家与敌方 BOSS |
| 血珀 | enemy_1367_dseed | 5 | 单位死亡后生成 |
| 新生血裔 | enemy_1360_dfello | 6 | E 转化或召唤 |
| 大君之触 | enemy_1220_dzoms | 6 | 专属试炼大君方近战兵 |
| 大君之赐 | enemy_1221_dzomg | 6 | 专属试炼大君方远程和攻城兵 |

客户端逐一核对 43 个动作名和时长。普攻用 A_Attack，Q、E 分别用 A_Skill_1、A_Skill_2。R 取 B_Skill_2_3 的施法区间，约 0.35 秒对齐发射。自制血柱保留，b13 从附件使用六张通用遮罩重组血雾、刃光和命中效果。血珀增大并显示受击与破碎反馈，允许敌方选定和摧毁。专属兵线沿用原小兵的行动和退场处理。选人头像改用附件剧情原图的独立方形头肩视窗，两位 BOSS 的试炼入口分别读取各自头像。BOSS 无精二，BP 和部署采用睁眼剧情立绘 avg_npc_410_1_merged.png，分别适配构图。附件未确认可用的入队语音，当前没有专属选人配音。

清单含九段战斗音频，其中六段用于普攻、Q/E 共用起手及各自释放、血珀和新生血裔。R 沿用原自制音效，未替换背景音乐。b6 在无声设备上的音频时钟停滞，b7 增加通道超时回收。新一轮回听使用软件输出捕获，报告与波形位于 reports/duke234/b7/sound-check。默认设备、实体扬声器仍待验证。

## 玩法与暂定数值

- BOSS 本体裸装 1 级生命 1800、攻击 122、法强 48、护甲和法抗均为 52。18 级生命 3636、攻击 195.1、护甲 121.7、法抗 87.7。与特雷西斯同为高基础属性，偏向术士。
- 仅试炼敌方替换兵线。近战为大君之触，远程及攻城为大君之赐。生命 ×1.10，攻击 ×1.08，取整。原有节奏、兵种功能和收益不变。
- 血液上限 100，每秒恢复 1.5。击败双龙、干员、助攻、小兵、普通野怪分别回复 60、35、20、5、3。缺 1 点以最大生命的 0.5% 补足，不允许代偿致死。至少 20 血液免疫致命一击、清空血液并无敌 1 秒，冷却 150～90 秒。
- 普攻坏血持续 4 秒，最多 5 层。殷红敕令在半径 12 内生成可摧毁的血珀，上限 15，25 秒自然失血消散，不循环触发。
- Q 五级，原地血雾 5 秒，伤害递增，连续停留 2 秒触发一次眩晕。受可解除控制时从自身释放。
- E 五级，两次充能，有血珀时转化 2～6 个，无血珀额外消耗 15 血液召唤 1～3 只，同时最多 8 只。索敌按干员、兵线、双龙、普通野怪排序。被击败回复 2% 最大生命和 4 点血液，自然消失不触发。
- R 三级，按最低可见敌方干员生命百分比判断。24 范围内低于 30% / 35% / 40% 时可用，手动方向优先。血柱只命中首名干员。致死后原玩家进入正常复活，施法者接管临时身体，可使用普攻及已学习的前两个技能。临时身体恢复 40% / 55% / 70% 生命。5 秒或提前被击败后，在该处以原生命返回。只结算一次死亡。
- 其余细节见 [配置](hero.json) 与 [共享规则](battle.js)。未指定数值均是首轮平衡取值。

## b13 历史验收与边界

分帧、同帧、未命中、两名施法者及消散均有独立探针。地图及碰撞与 b7 一致。以下为本轮复核命令，已有报告请保留，重建请用新标签。

```text
npm run workflow:resume
npm run workflow:check
node tools/test-duke234-assets.cjs b13
node tools/test-duke234-column.cjs b13
node tools/test-duke234.cjs b13
node tools/test-duke234-roster.cjs b13
node tools/test-duke234-network.cjs b13
node tools/test-duke234-theresis.cjs b13
node art-source/duke234/sound-test.cjs b13
node art-source/duke234/trial-test.cjs .local/duke234/b13.json
node tools/test-duke234-amber.cjs b13
node tools/test-duke234-unlock.cjs b13
node tools/test-duke234-entries.cjs b13 pc
node tools/test-duke234-professions.cjs b13 pc
node tools/test-duke234-transition.cjs b13 pc quick
node tools/test-duke234-transition.cjs b13 pc bp
node art-source/duke234/amber-browser.cjs b13 pc
node art-source/duke234/trial-browser.cjs .local/duke234/b13.json pc
node art-source/duke234/hud-test.cjs b13 pc
node art-source/duke234/hud-test.cjs b13 pc bp
node art-source/duke234/visual-browser.cjs b13 pc
```

最后九项对 pc 和 mobile 分别执行。实际试炼从普通入口进入，核对猩红长廊加载标题和首波交战。BP 检查覆盖四套主题，手机锁定后干员池收起。技能及特效检查使用固定站位、等级和模拟单位死亡。记录见 [b13 验收收据](../../docs/acceptance/BOSS-234-b13.json)。首波交战时伤害、收益浮字仍可重叠，手机战绩栏可能遮住最远端小兵。联机只测本机回环，外部云状态请求受跨域限制。未测安卓真机、公网、硬件性能。本次仅限本地预览，未推送或部署。
