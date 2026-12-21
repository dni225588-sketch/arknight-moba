'use strict';
// OP250-01. Build from a verified 2.4.9 core. No mutation of previous releases.
const fs = require('node:fs');
const path = require('node:path');
function build(cfg) {
  function unit(key,name,title,role,attributes,talent,passive,skills,color) {
    const [hp,hpPer,mp,ad,adPer,armor,armorPer,mr,mrPer,as,asPer,speed]=attributes;
    const four=skills.length===4;
    const all=skills.map(([name,cd,mana,range,shape,desc,options],i)=>{
      const label=(four?['Q','空格','E','R']:['Q','E','R'])[i];
      const letter=label==='空格'?'W':label;
      const kind=key+letter+'250';
      return {key:letter==='W'?'Space':'Key'+letter,label,name,kind,color,shape,range,
        cd:cd[0],cdRanks250:cd,mana:Array.isArray(mana)?mana[0]:mana,
        ...(Array.isArray(mana)?{manaRanks250:mana}:{}),...(shape==='self'?{self:true}:{}),
        aggro170:shape==='target'?'target':'direction',desc,...options};
    });
    cfg.heroes[key]={key,name,title,role,implemented:true,disabled:false,range:8,
      base:{level:1,hp,hpPer,ad,adPer,armor,armorPer,mr,mrPer,as,asPer,mp,mpPer:mp?40:0,mpRegen:mp?7:0,speed,range:8},
      talents:[{id:key+'250',name:talent,innate:true,on:true,desc:passive}],
      skills:four?[all[0],all[1],all[3]]:all,
      ...(four?{extraSkill202:{...all[2],autoLevels:[1,5,9,13,17],command:'skill',i:3}}:{}),
      desc:[passive,...all.map(x=>x.desc)],battleModel:key,walkModel:key+'Walk',avatar:key,
      atkAnim:'Attack',atkEnd:.65,atkScale:1,sizeMul:1,barY:8.2};
  }
  unit('qiubai','仇白','落英问雪','战士|刺客',[1160,88,360,80,4,32,3.6,30,1.5,.79,.024,15.5],
    '落英','每4次普攻命中后，下次普攻射程增至10.5，额外造成20/35/50/65/80/95＋10%额外攻击力＋20%法强的法术伤害，减速15/17/19/21/23/25%持续1.5秒，施加6秒落英印记。',[
    ['留羽',[12,11,10,9,8],45,16,'line','剑气贯穿长16、宽2.4的直线，造成60/95/130/165/200＋60%攻击力＋35%法强的法术伤害。定身首名敌人0.75秒，标记前两人。命中回复15法力。',{width:2.4}],
    ['承影',[14,13,12,11,10],50,11.5,'target','直接命中消耗旧印记并刷新承影。突进至目标身后，造成50/80/110/140/170＋50%额外攻击力＋30%法强的物理伤害，非干员受60%。剑痕持续30秒。无印或满5道时归鞘，连线造成40/60/80/100/120＋40%额外攻击力物理伤害，每多命中一组增加25%。末段追加已损生命的3/3.3/3.6/3.9/4.2%乘剑痕数。'],
    ['问雪',[80,70,60],100,11,'self','10秒内射程11，移速提高20/25/30%，攻速从40/45/50%在4秒内升至80/100/120%，归鞘冷却降至3秒。下一击额外对前方至多3人造成20/40/60＋30%额外攻击力＋20%法强的法术伤害并标记。结束时对周围9范围造成200/300/400＋100%额外攻击力＋80%法强的法术伤害并标记。']
    ],'#83d9fa');
  unit('hellagur','赫拉格','星盈月亏','战士|坦克',[1220,92,0,76,3.8,35,3.8,31,1.5,.76,.022,16],
    '星盈月亏','每损失2%生命提高1.5%攻速，最多45%。普攻、新月或满月每组命中回复14＋3×（等级－1）＋3%自身已损生命。首次回复后4秒内减半，非干员再减半。',[
    ['新月',[10,9.5,9,8.5,8],0,9.5,'line','每普攻命中3次，下一次替换为双击，每击造成10/15/20/25/30＋55%攻击力＋自身已损生命2.5%的物理伤害。主动冲锋8单位，对长9.5、宽4的路径斩击一次，命中积累1次计数。',{width:4}],
    ['弦月',[16,15,14,13,12],0,8,'self','消耗1层充能获得额外新月，1秒内移速降低30%，格挡来自非建筑的普攻和物理伤害。格挡成功后6秒内下次新月或满月减速45/50/55/60/65%持续1秒。储存2层，两次施放间隔5/4.5/4/3.5/3秒，参与击败干员回复1层。'],
    ['满月',[50,45,40],0,11,'line','获得一次额外新月。向前斩击，每段造成15/30/45＋95%攻击力＋目标已损生命3%的物理伤害。每损失15%生命多斩一次，取近3秒最高档，最多4段。每段间隔0.15秒，连斩期间移速降低45%。',{width:4}]
    ],'#efbb72');
  unit('chongyue','重岳','千招百式在一息','战士',[1200,92,0,82,4,35,3.8,31,1.5,.8,.024,15.5],
    '止戈与蓄势','直接命中干员施加止戈，4秒内每层使重岳对其伤害提高1.5%，最多5层。受到干员物理或法术伤害的30%转为蓄势，上限为最大生命18%。脱战4秒后每秒损失12%。点击蓄势条强化下一招，消耗至多上限30%，获得等量护盾并对主目标追加消耗量40%的物理伤害。',[
    ['冲盈',[9,8.5,8,7.5,7],0,5.5,'line','短突进后向前出拳，长3、宽3，造成65/95/125/155/185＋85%额外攻击力的物理伤害。命中定身、眩晕或浮空干员返还50%充能时间，最多3秒。可储存2层，间隔4秒。强化护盾减半。',{width:3}],
    ['拂尘',[12,11,10,9,8],0,7,'cone','向前造成50/75/100/125/150＋55%攻击力的物理伤害，浮空0.45秒，击落时再造成50%攻击力的物理伤害。主目标贴墙时额外眩晕0.7秒。强化半径扩大至8.05，不追加伤害。',{angle:110}],
    ['我无',[14,13,12,11,10],0,8,'cone','4秒内移速降低10%，普攻改为90°双拳，每拳造成60%攻击力的物理伤害，命中干员减速10%持续1秒，每人最多叠2层止戈。再按或到期打出终结拳，造成目标已损生命6%的物理伤害，非干员减半。开招与收招共享一次强化。自动成长。',{angle:90}],
    ['归宗',[70,60,50],0,8,'line','不可阻挡地引导0.35秒并向落点擒抱首名干员，造成160/260/360＋110%额外攻击力的物理伤害，减速30/40/50%持续1秒。撞墙眩晕0.6秒。命中返还1层冲盈，空抓不消耗蓄势。',{width:3}]
    ],'#f3cf82');
  unit('crownslayer','弑君者','烟尘蔽目','刺客|辅助',[1080,84,350,78,3.9,29,3.3,30,1.4,.82,.025,16],
    '弑君者威名','敌方干员或大型野怪失去对你的视野0.3秒后，下次直接命中时首段物理伤害无视护甲，同次装备伤害无视33%护甲。回复20＋5×（等级－1）＋35%法强＋8%自身已损生命，每90额外攻击力使已损生命系数增加1%。每目标冷却6秒，每招最多回复一次。',[
    ['烟尘蔽目',[8,7.5,7,6.5,6],[30,35,40,45,50],10,'line','隐身0.5秒，加速25%持续3秒。5秒内前三次普攻、跳跃或吞咽苦厄命中附加24/28/32/36/40＋35%额外攻击力物理伤害，强化普攻加速30%。再按免费收刀，造成70/100/130/160/190＋80%额外攻击力的物理伤害，每层追加15/20/25/30/35＋15%攻击力。首名干员依消耗次数受到减速、定身或眩晕。',{width:2.2}],
    ['硝烟震爆',[16,15,14,13,12],50,10.5,'circle','跃向指定地点，对落点4.5范围造成80/85/90/95/100%攻击力＋65%额外攻击力的物理伤害。被控制打断则不结算。脱离敌方干员视野可刷新一次，脱战4秒后恢复资格。',{radius:4.5}],
    ['吞咽苦厄',[5,5,5,5,5],[20,25,30,35,40],12,'target','攻击可见目标，造成20/40/60/80/100＋75/85/95/105/115%攻击力＋35%额外攻击力的物理伤害并重置普攻。对方看不见你时可突进，反之仅限普攻距离。对建筑造成75%伤害，不能突进。自动成长。'],
    ['烽烟行刑场',[65,55,45],100,12,'self','消耗当前生命10%，0.5秒后在脚下布下5秒烟幕，每秒消耗当前生命2%。烟内隐身，造成伤害后显形0.75秒。再按引爆，造成200/350/500＋125%法强的法术伤害并使敌方干员失明2秒。草丛起手离草后可先迁移一次。']
    ],'#cb819a');
  return cfg;
}
function patch(core) {
  function swap(a,b) {
    if(core.indexOf(a)===-1||core.indexOf(a)!==core.lastIndexOf(a))throw Error('OP250 core anchor: '+a);
    core=core.replace(a,()=>b);
  }
  if(core.includes('/* OP250-01 BEGIN */'))throw Error('OP250 core already patched');
  swap("top:['gladiia','ulpian'", "top:['qiubai','hellagur','chongyue','gladiia','ulpian'");
  swap("jungle:['texas2','gladiia'", "jungle:['crownslayer','texas2','gladiia'");
  swap("support:['saria','haruka'", "support:['crownslayer','saria','haruka'");
  swap('skill(p,i,point){if(this.skadiIs210(p))','skill(p,i,point){if(this.opIs250(p))return this.opSkill250(p,i,point);if(this.skadiIs210(p))');
  swap('if(!this.skadiIs210(p)&&!this.trioIs209(p)&&p.mp>60)', 'if(!this.opIs250(p)&&!this.skadiIs210(p)&&!this.trioIs209(p)&&p.mp>60)');
  swap('try{if(splash)this.area(p,u,splash*','try{if(this.opIs250(p))this.opBasic250(p,u,n);else if(splash)this.area(p,u,splash*');
  swap('if(b.red){u.slow=1.5;n+=18;}','if(b.red){if(!this.opBlock250(p,u))u.slow=1.5;n+=18;}');
  swap('if(!u.alive)return;const ctx154=p.oldBasic154;', 'if(!u.alive||this.opBlock250(p,u,true))return;const ctx154=p.oldBasic154;');
  swap('absorbed171+=vivianaAbsorbed196;', 'absorbed171+=vivianaAbsorbed196;if(u.hero==="chongyue"&&this.fountainPulseTarget199!==u.id){const absorbed250=this.opAbsorb250(u,dmg);absorbed171+=absorbed250;dmg-=absorbed250;}');
  swap('const preHp11=u.hp;u.hp=Math.max(0,u.hp-dmg);','const preHp11=u.hp;u.hp=Math.max(0,u.hp-dmg);this.opDamage250(p,u,preHp11-u.hp,absorbed171,trueDmg);');
  return core+'\n/* OP250-01 BEGIN */\n'+fs.readFileSync(path.join(__dirname,'core250.js'),'utf8')+'\n/* OP250-01 END */\n';
}
module.exports={build,patch};

