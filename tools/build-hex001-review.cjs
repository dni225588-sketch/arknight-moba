'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'art-source/hex001'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=['collectibles-draft.json','projectiles-draft.json','covenants-draft.json','actives-draft.json'],sourceInputs={};
const cards=files.flatMap(n=>{const b=fs.readFileSync(path.join(dir,n));sourceInputs[n]=sha(b);const v=JSON.parse(b);assert.equal(v.length,5);return v;});
const card=id=>cards.find(c=>c.id===id),rule=(id,from,to)=>{const c=card(id);let count=0;c.rules=c.rules.map(t=>{if(t.includes(from)){count++;return t.replaceAll(from,to);}return t;});assert(count,'Missing reviewed wording: '+id+' '+from);};
rule('C01','连续5秒既未对敌方干员造成原始攻击/技能伤害、也未受到敌方干员及其召唤物的伤害','连续5秒既未对敌方干员造成任何归属自己的伤害、也未受到敌方干员及其召唤物/海克斯的伤害');
rule('C02','召唤物不继承本卡攻速。','不向召唤物再直接复制一份本卡攻速buff；角色原有的主人攻速继承/施放快照照常保留，不重复加成。');
card('C02').rules.push('敌方干员拥有的海克斯伤害同样可造成合法低血触发；低血护盾/免死等防御结算不受攻击方反递归规则屏蔽。');
rule('C03','半径3个世界单位','半径150码');rule('C03','半径3内','半径150码内');
rule('C04','真实存活召唤物原始普通攻击','原生存活召唤物（如M3、魂灵之影）的原始普通攻击');
card('C04').rules.push('抽卡资格只认角色本来具备的作战召唤能力；A05小节、S04诱饵、S02医疗探机等海克斯衍生单位不能触发本卡，获得它们也不会解锁本卡抽取资格。');
rule('C05','10个世界单位','500码');card('C05').rules.push('已布置的守护可识别敌方干员、原生召唤物或海克斯实际造成的物理/法术/真实致命伤害；前述泉水、处决及脚本死亡排除规则优先。');
rule('P03','距离均为本游戏距离单位而非方舟地块','距离按本稿设计码展示，原稿4世界单位换算为200设计码');rule('P03','4距离内','200码内');card('P03').adaptation=card('P03').adaptation.replaceAll('4距离','200设计码');
rule('P04','距离为本游戏单位','距离统一为设计码');rule('P04','半径2.2，','半径110码，');
rule('P05','距离为本游戏单位','距离统一为设计码');rule('P05','最大长度18、宽1.6、','最大长度900码、宽80码、');
card('P01').rules.push('返航护盾基础值上限220；这是海克斯衍生护盾，不能触发复还之手、坚守的进攻联动或任何新的海克斯触发链。');
card('A01').offering='只在前两次强化选择中出现；不回溯已经完成的补刀。';card('A01').rules.push(card('A01').offering);
card('A01').synergy[0]='600码内最近一名同盟约队友与你直接参与同一次敌方干员击败时，双方可各获得1层契约；双方60秒联动CD必须都就绪，同一事件每人只能配对一次。';
rule('A02','3秒内未完成','4.5秒内未完成');card('A02').description=card('A02').description.replace('3秒冻痕','4.5秒冻痕');
card('A04').offering='只在前两次强化选择中出现；每3次有效技能触发积累1层，最多10层。';
for(const key of ['description'])card('A04')[key]=card('A04')[key].replaceAll('4次','3次');
card('A04').rules=card('A04').rules.map(t=>t.replaceAll('每4次','每3次').replaceAll('这4次','这3次'));card('A04').synergy=card('A04').synergy.map(t=>t.replaceAll('4次契约','3次契约'));card('A04').rules.push(card('A04').offering);
card('A05').description='击杀4个小兵/野怪或附近参与一次干员击败，生成8秒定点小节，最多2个；战斗成长后可将一个升级为提供攻速的乐部。';
card('A05').rules[3]='小节是可击破的定点海克斯投影：在持有者100码内可行走、己方可见位置生成，存在8秒；生命60＋8×等级，双抗0，不接受治疗或护盾，不移动/不导航/不追击。每秒攻击一次450码内己方可见且不隔墙的目标，优先本人合法攻击目标，再干员、小兵、普通野怪；不攻击建筑和史诗野怪。';
card('A05').rules[6]='小节与乐部不阻挡、不提供视野/反隐/探草；持有者距离其超过650码时立即消散，不传送回主人身边。客户端复用至多2个投影对象，没有追踪寻路AI。';
card('A05').rules[7]+=' 所有小节伤害/击杀属于海克斯衍生，不能触发C04协同盾、A01补刀契约、A02冻痕、A04战鼓、A05自身叠层。正常金钱经验和击杀收益仍归主人，绝不再发第二份。';
card('A05').reviewQuestions=['是否接受可击破但不移动的定点小节？这样保留召唤玩法而不增加追踪寻路压力。'];
card('S01').rules[1]='施放距离以角色位置为起点；击退受墙体阻挡，不能推穿地形。不对建筑造成海克斯伤害；史诗野怪免疫位移，仍可承受一次正常物理伤害。';
card('S04').rules.push('二段需要至少0.25秒再施放间隔，并受束缚、缚地、禁位移及其他原有位移锁限制。完成时再次核对两端落点、600码距离和墙体阻挡；失败不交换、不返还CD。诱饵不算干员，不给任何击败或契约进度。');
card('S05').rules.push('8%易伤仅修正最终物理/法术伤害，不放大真伤、直接处决或生命流失。同类海克斯易伤取最高，角色原有不同机制仍走既有伤害管线；本卡没有额外施加减疗。');
const short={
 C01:'脱战5秒后，5秒内每秒回复1%最大生命，单跳最多20。CD18秒。',C02:'被干员打至35%以下生命，获得5秒30%基础攻速加成。CD20秒。',C03:'贴身缠斗1.25秒后，震荡束缚附近两名干员0.6秒并造成法伤。CD10秒。',C04:'原生召唤物普攻命中干员，为你和该召唤物各提供3秒协同盾。CD12秒。',C05:'原始治疗/护盾守护一名队友4秒，挡下一次致命伤并回复生命。每局最多3次。',
 P01:'普攻化为托生莲座；同目标连中3轮追加60＋40%攻击力法伤，返航带回短盾。CD6秒。',P02:'普攻化为酸液；附加少量法伤并叠腐蚀，最多降低目标6%护甲。',P03:'普攻化为追猎箭；每3轮命中追加两跳28%/18%攻击力弹射，不回到主目标。',P04:'普攻化为回旋飞镖；每4轮在落点留下1.2秒旋刃，造成3跳法伤与15%减速。',P05:'普攻化为悠悠球；每4轮拉回一道回收线，侧移调整方向，首次命中的干员被短暂束缚。',
 A01:'每6次补刀积1层契约；每3层兑现40金币，满12层获得8技能急速。',A02:'首击留下冻痕与减速，4.5秒内再命中两轮击碎，造成法伤并积契约。',A03:'承受干员生命伤害积契约；2秒内损失8%生命时获得成长护盾。CD20秒。',A04:'有效施法积战鼓：最多3层攻速。每3次触发积契约，满层再解锁短时流沙。',A05:'补刀或参与击败生成定点小节，最多2个；战斗成长后将一个升为提供攻速的乐部。'
};
for(const c of cards){assert(c.id&&c.name&&c.rules.length&&c.source?.url);assert(c.rarity>=1&&c.rarity<=4);c.fullDescription=c.description;if(short[c.id])c.description=short[c.id];c.status='draft';c.originalMechanicVerified=true;c.balanceStatus='not-playtested';}
assert.equal(new Set(cards.map(c=>c.id)).size,20);for(const type of ['collectible','projectile','covenant','active'])assert.equal(cards.filter(c=>c.category===type).length,5);
const catalog={meta:{id:'HEX-001',version:'v1',title:'海克斯强化 / 首批20项审核',subtitle:'四类各五张 · 原版可露希尔卡框 · I—IV首批方案',stage:'等待用户审核',userApproved:false,implemented:false,baseVersion:'2.0.4',rarities:['I','II','III','IV'],nativeFrames:'原版normal框与原版I-IV徽记组装；独立审核布局，不宣称原Unity界面的完整像素复刻。',sourceInputs,unitConvention:'本稿统一采用设计码：原稿1世界单位按50设计码换算；500设计码仅作为中等远程普攻距离的评审参照，尚未进行游戏内距离/平衡测试。',originalArt:'native-ui/closur/provenance.json'},categories:[{id:'collectible',name:'肉鸽藏品类'},{id:'projectile',name:'子弹替换类'},{id:'covenant',name:'卫戍协议盟约类'},{id:'active',name:'额外技能类'}],commonRules:[
 '本页是首批20张设计稿，所有数值、稀有度、互斥与发牌规则都可审核修改；未接入战斗、未打包、未部署。原作出处与MOBA自定义效果在每张详情中分开说明。',
 '类型与稀有度独立：四类各5张，首批仅用I—IV。I—IV采用原版可露希尔normal卡框及等级徽记；中央线稿是内容示意，不是已提取的技能/弹体特效。',
 '发牌初案：4轮、每轮3选1，少量刷新；同轮全员品质相同。仅向具备可用机制的干员提供卡片，不能向近战/治疗普攻发放远程弹体卡。成长较慢的远见与萨尔贡仅在前两轮出现。',
 '弹体替换槽最多1个，额外主动槽最多1个。同类新卡先提示二选一；替换清理旧二段/领域/计数，但保留旧槽尚余冷却，不能靠换卡刷新。藏品和盟约可以组合；同名卡不重复发放。',
 '额外主动暂拟PC共用X、手机独立按钮，允许重新绑定；不占用Q/空格/E/R、召唤师、装备或回城键。已查当前默认X无占用；Z为信标、T为回城，因此不沿用它们。此处仅是键位建议，尚无实际按键接入。',
 '所有主动的首段/二段沿用角色原有死亡、眩晕、压制、沉默和引导施法锁；额外技能不能取消原R的限制来偷放。带位移的技能还受束缚/禁位移限制。',
 '本批额外主动有蓝条时按牌面消耗法力，法力不足不可施放；没有蓝条的干员免除法力消耗，仍使用完整独立CD，不获得额外伤害或充能。CD不受普通技能急速影响。',
 '原始普攻/技能的伤害、暴击、被动、装备、原生召唤物继承和收益照常保留。海克斯附伤/弹射/持续区域/投影不再次触发攻击方命中、施法、复制、成长或另一张牌的新触发链；同一完整普攻的多段/多弹只贡献一次攻击编号。',
 '反递归不屏蔽防御方：敌方海克斯实际伤害仍正常触发低血反打、护盾、减伤、受伤天赋及合法的致命守护。既有死亡、复活、处决和视野规则优先；不新增全图或草丛透视。',
 '原生M3/魂灵之影与A05小节、S04诱饵、S02探机分开标记。海克斯衍生单位不解锁原生召唤卡资格，不复制主人的装备/被动；击杀和补刀正常收益归主人且只给一份。',
 '除明确列出的易伤外，所有本批海克斯附伤不暴击、不吸血、不触发攻击方连锁，不伤建筑；保留目标正常护盾/减伤/免疫。对史诗野怪仅在卡牌明确允许时生效。',
 '本稿距离统一用设计码：1原稿世界单位按50设计码换算，500设计码为中等远程普攻距离的示意参照。正式范围仍需落地图测试；本页没有假装已完成游戏数值、性能或真机验收。'
 ],cards};
fs.writeFileSync(path.join(dir,'catalog.json'),JSON.stringify(catalog,null,2)+'\n');
console.log(JSON.stringify({passed:true,cards:cards.length,categories:catalog.categories.map(c=>[c.id,cards.filter(x=>x.category===c.id).length]),rarities:Object.fromEntries([1,2,3,4].map(r=>[r,cards.filter(c=>c.rarity===r).length])),sha256:sha(fs.readFileSync(path.join(dir,'catalog.json')))}));
