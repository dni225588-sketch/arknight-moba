'use strict';

const ids = ['ray', 'magallan', 'lee'];
const base = {
  ray: {hp:1020,hpPer:76,ad:78,adPer:3.8,armor:24,armorPer:3,mr:26,mrPer:1.3,as:1.5,asPer:0,mp:0,mpPer:0,mpRegen:0,range:8.5},
  magallan: {hp:1040,hpPer:78,ad:59,adPer:2.8,armor:27,armorPer:3,mr:30,mrPer:1.3,as:.72,asPer:.018,mp:430,mpPer:45,mpRegen:9,range:10},
  lee: {hp:640,hpPer:100,ad:72,adPer:3.8,armor:32,armorPer:4.2,mr:30,mrPer:1.2,as:.78,asPer:.022,mp:450,mpPer:40,mpRegen:9,range:3.5}
};
const defs = {
  ray: ['莱伊','射手 / 打野','猎手本能','8发弹匣，有弹每秒1.5击，空匣每秒0.8击。停火每秒装填1发，每1%额外装备攻速转为0.6攻击力。',[
    ['巡哨伙伴',14,0,10,'circle','部署沙地兽巡逻10秒，以6单位半径提供真视。对其视野内敌人伤害提高20%，普攻射程延至12.5。再次使用召回，返身后可朝指定方向翻滚7单位。冷却14/12.5/11/9.5/8秒。'],
    ['广域警觉',12,0,10,'circle','伙伴扑咬视野内的敌人，优先干员，造成60/90/120/150/180＋60%额外攻击力物理伤害，减速40%持续2秒。5秒后或猎物死亡时带回射出的子弹，移速＋20%持续1.5秒。无伙伴可在最近10秒亲手击杀的普通野怪尸体上设置30秒诱饵。'],
    ['得见光芒',100,0,14,'line','连续普攻同目标，每层增伤6%/7%/8%，最多2层。开启装满弹匣，10秒内再指定敌人，瞄准1秒发射可被阻挡的子弹。常规射程14，伤害150/250/350＋额外攻击力；沙地兽视野内射程不限，伤害200/350/500＋150%额外攻击力并束缚1秒。随后10秒装填加倍，射速1.8/2/2.2。']
  ]],
  magallan: ['麦哲伦','辅助 / 法师','支援无人机·龙腾','部署无人机使自身和12单位内最近友方干员隐身1.5秒。每次成功控制敌方干员，为自身及12单位内当前生命最低的另一友方单位治疗20＋各自5%最大生命。',[
    ['多模式切换',1,0,0,'self','依次切换制冷、激光、武装。切换时回收全部无人机，沿返航路线定身0.2秒。制冷每5秒减速15%；激光随普攻追加30＋25%法强；武装自动轰击造成1%目标最大生命的物理溅射。'],
    ['专业无人机操作',3,50,12,'circle','向选点部署当前模块。每15秒补充1架，最多储备3架，最多同时部署2架。制冷和激光隐身10秒，武装隐身5秒。'],
    ['花啊，绽放吧！',15,80,16,'line','三模块独立冷却。制冷使减速改为定身，持续15秒后冷却15秒；激光短暂蓄力穿透，12单位内无人机同步射击并定身0.3秒，冷却6秒；武装隐身、攻速翻倍、扩大溅射，造成2%最大生命物伤并无视20%护甲，10秒后毁机，冷却20秒。']
  ]],
  lee: ['老鲤','战士 / 刺客','生财有道','脱战3秒后每秒回复1.5%最大生命。战中随等级提高10%至20%攻击力和15%至30%攻速。低于35%生命时提升20%移速并有15%概率闪避物理伤害，持续3秒，冷却20秒。',[
    ['驱凶辟邪',10,50,14,'line','沿前方发射三枚黄符，3秒后各造成60/90/120/150/180＋80%额外攻击力物伤和30%减速1.5秒。每次普攻目标增伤10%，最高50%。每8秒强化普攻接近3单位并贴符。全场最多保留自己3枚符。'],
    ['瞒天过海',16,60,9,'circle','选择9单位内落点，消失0.3秒后现身，击退附近敌人3单位，立即引爆其身上的黄符。'],
    ['贵客盈门',120,100,28,'circle','选取28单位内生命低于70%的另一名友方干员。吟唱3秒后传送到其身边，展开半径8、持续6秒的法阵。阵内普攻变为剑气，震退阵内敌人，间隔0.5秒。引爆阵内黄符后可重新贴符，间隔2秒。']
  ]]
};
function patchConfig(config) {
  for (const id of ids) {
    const [name,role,talent,passive,skills] = defs[id];
    const data = skills.map(([name,cd,mana,range,shape,desc],i)=>({
      key:['KeyQ','KeyE','KeyR'][i],label:'QER'[i],kind:id+'209'+i,name,cd,mana,range,shape,self:shape==='self',desc,
      radius: id==='lee'&&i===2?8:id==='ray'&&i===0?6:2,color:{ray:'#e4a465',magallan:'#83daf6',lee:'#ecc469'}[id]
    }));
    config.heroes[id]={...config.heroes[id],key:id,name,role,avatar:id,implemented:true,disabled:false,range:base[id].range,
      base:{level:1,...base[id]},skills:data,talents:[{id:id+'209',name:talent,desc:passive,innate:true,on:true}],desc:[passive,...skills.map(s=>s[5])],
      recommendedBuild149m:[...(config.heroes[{ray:'typhon',magallan:'logos',lee:'zuole'}[id]].recommendedBuild149m||[])]};
  }
  return config;
}
function once(source,anchor,replacement) {
  if(source.split(anchor).length!==2)throw Error('TRIO-209 战斗基线不匹配 '+anchor);
  return source.replace(anchor,()=>replacement);
}
function patchCore(source) {
  if(source.includes('/* TRIO209_BATTLE_BEGIN */'))return source;
  const skill='skill(p,i,point){if(!Number.isInteger(i)';
  source=once(source,skill,'skill(p,i,point){if(this.trioIs209(p))return this.trioSkill209(p,i,point);if(!Number.isInteger(i)');
  const basic='let n=this.artsAttack160(p)+(p.hero';
  source=once(source,basic,'if(this.trioIs209(p)&&!this.trioBasicReady209(p,u))return;'+basic);
  const shot="const flight40=tr13?";
  source=once(source,shot,"const flight40=['ray','magallan'].includes(p.hero)?Math.max(.08,dist(p,u)/55):tr13?");
  const range='function ranged(m,p){return (S(p).baseRange??m.baseRange149k(p))>9;}';
  source=once(source,range,"function ranged(m,p){return p.hero==='ray'||(S(p).baseRange??m.baseRange149k(p))>9;}");
  const eligible="||((m.baseRange149k?.(p)??p.range)<=9||p.range<=9))return null;";
  source=once(source,eligible,"||p.hero!=='ray'&&((m.baseRange149k?.(p)??p.range)<=9||p.range<=9))return null;");
  const priority="pool.sort((a,b)=>(a.kind==='hero'?-5:0)+dist(a,p)-(b.kind==='hero'?-5:0)-dist(b,p))";
  source=once(source,priority,"pool.sort((a,b)=>(a.kind==='hero'?-5:0)+dist(a,p)-(b.kind==='hero'?-5:0)-dist(b,p)+this.trioMarkPriority209(p,b)-this.trioMarkPriority209(p,a))");
  const fallback="u=this.enemies(p,p.range).filter(t=>t.team!=='N'||p.lane==='jungle'||t.target===p.id)[0]";
  source=once(source,fallback,"u=this.trioAutoPick209(p,this.enemies(p,p.range).filter(t=>t.team!=='N'||p.lane==='jungle'||t.target===p.id))");
  const ai='if(p.mp>60){for(const i of [2,1,0])';
  source=once(source,ai,'if(!this.trioIs209(p)&&p.mp>60){for(const i of [2,1,0])');
  const installers=['rules','ray','magallan','lee'].map(file=>require('./'+file+'.cjs').toString());
  return source+'\n/* TRIO209_BATTLE_BEGIN */\n('+installers[0]+')(Match,'+installers.slice(1).map(s=>'('+s+')').join(',')+');\n/* TRIO209_BATTLE_END */\n';
}
module.exports={patchCore,patchConfig};
