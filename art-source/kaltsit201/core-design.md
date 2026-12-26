# 凯尔希 201：2.0.0 内核接口审计与实现建议

本文件只读审计已发布2.0.0的规则代码，未改game、塔露拉或云端。采用用户最后一张黑底方案：医师治疗普攻、M3跟随／部署、Q结构加固、E战术协同、R熔毁；不混用前文W治疗／主动自爆／12秒复活／1.5倍R生命的旧稿。基线为game/lan-core.cjs SHA256 472b1de9be32b43b791aa1d4fe378ef89ac9cce8b9ebd052e376c66b7a4f0a70，runtime-05-906b53c071fbc92165e1.js。以下是建议接口，不代表数值已经定稿或功能已经实现。

## 结论

新增hero key为kaltsit；M3使用独立kind:summon、kaltsitPet201:true、owner指向真实英雄，永远不放players。现有mon3tr英雄原封保留。使用可重复安装保护的installKaltsit201(Match,spec)独立模块，在构建时把同一源嵌入server与CORE23。先制作小覆盖候选和双引擎测试，正式2.0.0、已发包及云端继续冻结。

## 已验证接口与直接复用的范围

| 接口 | 现状及接入边界 |
| --- | --- |
| Match.add / units / players | add只补hp、alive、face、anim；pet完整字段须自行初始化。players驱动金钱、升级、商店、技能冷却、阵容和复活，pet不能加入。 |
| costOwner149g | 已沿summon／construct.owner递归找真实同队hero，含循环保护。可复用宠物经济归属查找，但不能因此假定基础结算已全部给owner。 |
| heroOwner170 / recordHeroImpact170 / heroDeathSource170 / creditedHero170 | 支持summon→owner，保存干员伤害／控制参与和击杀快照。对干员击杀与助攻沿用；新pet代际有效性还需自行验证。 |
| Match.damage(source,target,n,magic,trueDmg,slot,fixed) | 应保留共享抗性、盾、致死拦截、装备反应、归属与事件链。slot=null是普通攻击，0/1/2是Q/E/R，3通常为额外proc。fixed并不是“跳过所有东西”。 |
| Match.heal(target,n,owner,kind) | 复用治疗量、源治疗增益、受疗增益、重伤和统计。kind=ability会进入治疗装备及旧支援逻辑；纯医师治疗不要伪装伤害事件。 |
| Navigator.path / walkClear24 / walkLine24 / inside149h / resolve | 用既有地图与碰撞寻路。resolve只是合法点修正，不能单独保证一段位移不穿墙。 |
| attackTiming194 / attackDefault199 | 已支持独立英雄前摇和保护窗／训练覆盖。医师普攻仍应遵守施放频率、前摇取消及保护，不能每tick直接heal。 |
| visible / visionSources / snapshot | pet默认不提供视野；需要显式增加有限vision source。snapshot先做阵营视野过滤，再添加pet字段，不得把隐藏pet坐标放进全局roster。 |
| pending13 / emit | 使用权威m.t、有限队列与递增事件id；每个延迟回调验证ownerLife、petGeneration、attack/cast sequence。不得捕获旧对象后无条件结算。 |
| server公网command白名单 | 当前只包含既有指令及talulahExtra。独立宠物指令须最小新增kaltsitCommand201；不能把调试权限一并放开。 |

依据：game/lan-core.cjs:142–179、387–398、2650–2740、3410–3465、6113–6277、6289–6482。可参考art-source/ew195/core.js里的实体代际、owner归属、显式finally上下文与投射物取消；不应照抄它把完整shadows坐标序列化到全局roster的做法。

## 必须避免的现成陷阱

1. 不能使用construct：共享damage对construct直接扣HP并早退，绕过正常护甲／魔抗、护盾、受击事件、死亡与奖励。
2. 不能令pet.kind=hero或hero=mon3tr来“继承装备”。这会进入原Mon3tr技能、治疗普攻、英雄天赋、装备、赏金与复活链。渲染模型通过role或asset字段选择，不借用英雄身份。
3. 普通攻击目标目前拒绝同队；autoAttack199、explicitAttack194和底层attack均有此校验。医师普攻需在最外kaltsit intent中截获target199和kaltsitHeal201，并走专属治疗前摇。不要临时改阵营或给旧attack传假敌人。
4. kind:summon虽有cd／stun／slow基础时钟，但不会进入hero／minion／neutral的AI分支；buff到期大多仅在hero循环里处理。pet移动、攻击、状态到期、消失和重建需要自己的单一时钟，勿再手动重复递减共享cd／stun。
5. 现有COMBAT_POLISH200实体分离radius仅识别hero、minion、camp、crab，summon半径=0。只发bodyRadius字段不会获得实体分离；必须明确它是否碰撞，或局部接入pet半径与墙边移动测试。
6. noBounty149f只阻止自身被击杀时给予战利品，不负责owner全部收益。基础minion cs／部分XP有killer.kind===hero条件；EW用了自有上下文和heroDeathSource170适配。凯尔希应建立自己的归属桥，不能写ewRewardOwner195等旧英雄私有字段。
7. 装备items160(pet)返回空；单纯pet.items=owner.items不等于全额装备特效。多个闭包还有kind===hero条件。不得为了看似工作临时把pet改成hero。

## 建议状态与字段

owner.kaltsit201仅保存规则状态：

- version:201；life:owner复活代际；petGeneration:每次重建递增；petId。
- petMode:follow／deployed／dead；rebuildAt；followAnchor／deployedAnchor。
- healOrder:{targetId,explicit,expires}；healAttack:{seq,life,petGeneration,targetId,start,launchAt,phase}。
- qUntil、qRank、qSerial；r:{serial,startedAt,endsAt,rank,initialBonus,creditedHeroKill:false}。
- lastOwnerRawStats（未按40%／60%分配的基准，只作内部计算）；equipmentContextVersion。

pet实体：

id=kaltsit201-pet-<ownerId>-<life>-<generation>；kind:summon；role:kaltsit-mon3tr；kaltsitPet201:true；owner；ownerLife201；petGeneration201；team；x/z/face；hp/maxHp；ad/ap/armor/mr/as/atkCd；range:4.5；speed；cd；buffs:{}；items:[]；alive；anim／animUntil；respawn:0；noBounty149f:true；target:null；path／dest／goal；mode；anchor；castSeq；attackSeq。

pet生命周期结束后从units移除，30秒时创建新id，不把旧实体设respawn=30让通用复活逻辑接管。owner死亡、离局、重建均使旧飞行物、冲锋、治疗与延迟伤害失效。死亡爆炸只在“被击败”真实转换一次触发；召回、owner死亡清理、切图、断线清理不能重复触发。owner断线按现有房间AI接管规则运行，不由客户端删除pet。

## 输入合同

建议与客户端协作方一致保留原lanCmd链，避免绕过回放、连接门禁及本地分支：

- Q/E普通点按：{type:skill,i:0|1,p:{x,z,kaltsitMode:tap}}。
- Q/E拖拽指挥：同上，kaltsitMode:deploy，x/z为目标位置；技能召回为kaltsitMode:recall。
- R：type:skill,i:2，不能借recall模式免费取消死亡惩罚。
- 长按普攻部署：{type:kaltsitCommand201,action:deploy,p:{x,z}}。
- 双击摇杆／自身召回：{type:kaltsitCommand201,action:recall}。
- 友军／自身治疗普攻：{type:attack,target199:id,p:{x,z},kaltsitHeal201:true}；客户端只发target199，不依赖autoAttack199；后续controls194补target也须被最外新模块先截获。

服务端只接受所属真实玩家；再次验证角色、存活、控制、魔力／CD／技能等级、枚举、有限坐标、地图边界、导航与owner/pet代际。部署上限10.5世界单位；不从鼠标距离猜tap还是deploy。point元数据只表示玩家意图，伤害、距离、护甲、攻击频率与宠物id全部由服务端计算。独立指令需游戏公网白名单、回放／人机／本地输入同步。

## 生命与抗性分配

owner.stats应先调用原stats获得“未分配”的完整基准，再做单次40%／60%分配；pet继承读取这个完整基准，不能读已缩为40%的owner数值后再乘80%，也不能每tick累计相乘。

当maxHp改变时按原当前血量比例转换：newHp=oldHp/oldMaxHp*newMaxHp，死亡保持0；禁止每tick补满或按newMax-oldMax免费加满血。owner由40%切60%的恢复也按此比例，符合截图等比恢复描述。升级／买卖装备／buff变更重新计算，所有比例只应用一次。

需主任务冻结spec的歧义：80%究竟指完整HP／双抗继承还是额外属性；pet离开10.5后owner是否仍40%；建议owner只按pet存活40%／退场60%切换，越界只移除pet来源双抗，避免跨边界刷生命。截图没有要求新R增加1.5倍生命，不能带入旧稿。

“跟随优先替主人受伤”需明确是自动伤害转移还是实体挡弹。自动转移必须在共享伤害链前只路由一次，保持原伤害类型、盾和抗性；AoE同时命中owner与pet需有攻击组去重，反伤及装备proc不得来回递归。转移上下文须try/finally恢复，不能用跨tick全局标志。若只做寻路站位挡弹，应在文案明确，不能默默宣称所有攻击都能挡。

## 攻击、技能与归属

医师射程10.5，pet普攻4.5，严格使用世界单位（525／50、225／50），避免通用SKILL_SCALE=.9再次缩窄。pet部署后按可见敌方干员>小兵>野怪>建筑排序，只攻击自身范围内合法目标；是否追击不混入旧版R“自动追踪”设定。跟随导航目标取owner附近可走点，禁止每tick瞬移到owner坐标、走直线穿墙或索敌隐藏单位。

治疗普攻可用attackTiming194读取前摇／保护与攻速；实际heal在命中时检查目标存活、同队、射程／视野及代际。调用heal(target,0.35*owner.ap,owner,ability)，跟随自动治疗pet时倍率0.175；自身治疗与显式选择遵从spec。需决定0AP的基础治疗、自动治疗优先级及手动友军是否覆盖自动pet优先。

pet普通伤害以pet为actor调用共享damage，owner仅作为归属；Q/E同理，附加受控item上下文。heroOwner170记录参与；干员死亡沿标准creditedHero170结算。非英雄经济适配须保证owner获得cs／金币／XP、红蓝buff／装备击杀效果各一次，不能再手动补发heroKill36或重复调用itemKill160。pet造成英雄伤害应明确触发owner塔仇恨，否则可无风险越塔。

Q/E冲锋每tick用上一位置→下一位置做扫掠，目标seen集合保证单次伤害／击退；每段位移必须受nav.walkLine24与边界限制。用现有控制耐性／来源接口，推到墙前停止，不能nav.resolve终点后跨越中间障碍。Q双抗不受40%分配；E在pet退场时不可施放且其冷却是否冻结按最终spec实现，不能只禁按钮。

R保存startedAt／endsAt，不每tick累减导致帧率依赖：bonus=max(0,initialBonus-floor(m.t-startedAt)*0.01)，20/25/30%每秒减1个百分点。持续20秒，pet基础攻击及Q/E标准技能包转真实伤害；装备额外包保留原类型，除非spec明确另定。有效敌方干员击杀以权威heroKill36／deathCredit判定，不能靠客户端或任意hit置成功；结束无击杀只扣pet的50%maxHp，不补入旧版owner40%反噬或2秒眩晕。必须明确“自身双强”作用于pet还是双方、是否助攻算成功、罚血能否致死及是否触发被击败爆炸。

## 装备继承必须显式定合同

建议把三件事分开：数值继承、进攻命中proc、受击／生命线／支援装备，而非复制items数组。

- pet.stats专用计算，不能调用全套hero stats导致装备被加两遍。
- owner装备仍是唯一真实库存；召唤物没有独立主动装备栏、金币、升级或商店。
- 如果“全额装备特效”完整覆盖：需在ITEM_SYSTEM160内部增加窄的actor/owner装备适配，并明确基础AD、近远程判定、proc起点、回疗接收者、护盾接收者、共享CD与叠层。只在pet自然普攻主命中触发一次onhit，技能包触发一次对应spell hit，额外proc继续受itemProcDepth160／额外包门禁保护。
- 不建议把owner.shop160整个赋给pet：其中同时装着进攻CD、重伤、受击盾、复活和伙伴状态，会让主人重伤／盾与pet串状态。需要明确共享进攻CD而分离受击状态。
- 直接itemOnhit160(owner,target)也有隐患：近远程、距离、闪电／分裂射程和吸血位置会按owner而不是pet计算。应使用显式pet actor上下文，不能用owner一次完整攻击替代pet攻击。
- 治疗pet的支援装备目前受hero(target)门槛限制，若要适用香炉／月石／盾增益，须精确扩为本英雄所属有效pet，而不能放宽所有summon。

若当前轮只支持白名单装备，必须在spec／说明中列出实际支持项并由主任务认可，不能静默称为全额继承。

## 视野、快照及生命周期

pet提供有限普通视野，检测范围为0；只使用己方真实visionSources，不获全图或穿草探测。跟随／部署切换不能留下旧视野源。snapshot只对已可见pet添加kaltsitPet201、owner、ownerLife201、generation、role、mode、标准数值。owner的kaltsit201仅给当前可见单位或自家玩家必要HUD字段，不在全局roster挂隐藏pet坐标、target或path。

pet行为事件建议type:kaltsit201，from=实际actor id，owner=英雄id，actor=pet id；事件带life、petGeneration、castId／attackId、权威起终点、目标、半径／角度、阶段与剩余时间。若from固定owner，owner藏草而pet可见时旧事件过滤会静默丢pet特效；不要靠放开所有from隐藏检查解决。独立filtered snapshot是客户端与延迟观战唯一输入，不发送live Match对象引用。

## 最小必测清单

同一模块分别在真实server和CORE23运行：射程10.5／4.5与五级上限；点按／拖拽／召回合同与非法坐标；跟随／部署／死亡30秒重建；owner死亡及复活清理；40%／60%比例无刷血与80%只继承一次；手动治疗与攻速／前摇取消；Q/E墙边路径与多目标去重；R20秒衰减、真实伤害、成功与失败扣血；pet击杀／助攻／补刀／buff／装备奖励各一次；隐藏owner/隐藏pet双向视野与roster不泄漏；反复重建单位数／pending队列／特效资源不增长；原mon3tr与塔露拉回归。上线前新core/config指纹必须同时用于双方服务，拒绝旧2.0.0混局。
