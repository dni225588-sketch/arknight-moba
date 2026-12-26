'use strict';
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { browserCoreRange } = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
const manifest = require('../docs/releases/MAP-ART-001-b4-source.json');
const game = path.join(root, manifest.game);
const read = file => fs.readFileSync(file, 'utf8');
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const runtime = read(path.join(game, 'assets', manifest.runtime));
const configText = read(path.join(game, 'lan-config.json'));
const config = JSON.parse(configText);
const catalog = require('../art-source/hex007/live-cards.json');
const cards = catalog.cards.filter(c => ['covenant', 'alliance', 'collectible', 'pact'].includes(c.category) || /^(?:A\d|UP\d)/.test(c.id));
const { bodyStart, bodyEnd } = browserCoreRange(runtime);
const embedded = new Module(path.join(game, 'balance-audit-embedded.cjs'));
embedded.filename = embedded.id;
embedded.paths = Module._nodeModulePaths(game);
embedded._compile(runtime.slice(bodyStart, bodyEnd), embedded.filename);
const core = require(path.join(game, 'lan-core.cjs'));
const results = [];
const inputHashes = {};
function suite(engine, Match) {
  const api = { Match };
  const close = (a,b) => Math.abs(a-b) < 1e-6;
  function record(ids, name, fn, source = 'targeted') {
    try {
      const detail = fn();
      results.push({ engine, ids, name, source, status: detail?.ok === false ? 'discrepancy' : 'pass', ...(detail ? {detail} : {}) });
    } catch (e) {
      results.push({ engine, ids, name, source, status: 'assertion-failed', error: e.stack });
    }
  }
  // Re-run selected current, unchanged historical assertions on each actual core. Extract only
  // the fixture functions and test statements; historical scripts write their own release receipts.
  function existing(file, helperFrom, helperTo, map, extras = '') {
    const text = read(path.join(root, file));
    inputHashes[file] = digest(text);
    const start = text.indexOf(helperFrom), end = text.indexOf(helperTo,start);
    assert(start >= 0 && end > start, file+' fixture boundaries');
    const statements = text.split(/\r?\n/).filter(line => /^\s*test\('/.test(line));
    const kept = [];
    for (const [prefix, ids] of Object.entries(map)) {
      const matches = statements.filter(line => line.trimStart().startsWith("test('"+prefix));
      assert.equal(matches.length,1,file+' '+prefix);
      kept.push(matches[0]);
    }
    const run = new Function('Match','api','config','assert','catalog','test',
      "'use strict';\n"+text.slice(start,end)+'\n'+extras+'\n'+kept.join('\n'));
    run(Match, api, config, assert, catalog, (name,fn) => {
      const key = Object.keys(map).find(prefix => name.startsWith(prefix));
      record(map[key].split(' '),name,fn,file);
    });
  }
  existing('art-source/hex006/core-tests.cjs','function make(', 'try{', {
    'UC04 every':'UC04','hammer both':'UC06','UC02 andUC03':'UC02 UC03',
    'C05 intercepts':'C05','C02 only':'C02','A01 grants':'A01','C01 healing':'C01',
    'A02 nested':'A02','C03 roots':'C03','A03 after':'A03',
    'A04 genuine':'A04','A05 creates':'A05','UP01III shares':'UP01-IV',
    'UP05 follows Talulah':'UP05-IV','UP04 failed':'UP04-I'
  });
  existing('art-source/hex006/combat-tests.cjs','function make(', '\ntry{', {
    'rejection picks':'UC10','four base rejections':'UC10','rejection applied':'UC10',
    'knight uses':'UC12','knight winds':'UC12','owner death suspends':'UC12'
  },'const EPS=1e-6; function D(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}');
  existing('art-source/hex007/knight-discipline-tests.cjs','const near=', '\ntry{', {
    '0/49/50':'UC05','real shop purchase':'UC05','nativeM3 inherits':'UC05'
  });
  existing('art-source/hex007/half-diamond-tests.cjs','function close(', 'function legacyMatrix(', {
    'one team first':'UC09','level rounding':'UC09','current HP/MP':'UC09',
    'normal experience':'UC09','dead heroes':'UC09','nonheroes and neutral':'UC09'
  });
  const cfg = {...config, solids: [], map: {...config.map, camps:[], crabs:[], towersA:[], towersE:[]}};
  function make(hero='typhon',seed='audit-b4') {
    const m = new Match(cfg, [{id:'a',team:'A',hero},{id:'h',team:'A',hero:hero==='saria'?'typhon':'saria'},
      {id:'b',team:'E',hero:'zuole'},{id:'e',team:'E',hero:'exusiai'}], {fillAI:false,mode:'hex',seed});
    m.hexInit206({mode:'hex',seed});
    m.t=30;
    for(const [i,p] of m.players.entries()){
      p.x=i%2*2; p.z=i<2?0:3; p.hp=p.maxHp;p.mp=p.maxMp;p.bot=false;p.connected=true;
    }
    return m;
  }
  const tiers=['I','II','III','IV','V'];
  const frames=(m,n)=>{for(let i=0;i<n;i++) m.tick(.05);};
  for(const [i,suffix] of tiers.entries()) {
    const id='UP03-'+suffix;
    record([id],'direct and upgrade currency '+suffix,()=>{
      const expected=[500,900,1400,2100,3000][i], m=make(), [a,h]=m.players;
      const g=a.gold, g2=h.gold;
      m.hexGrant206(a,id);
      for(const prev of tiers.slice(0,i+1)) m.hexGrant206(h,'UP03-'+prev);
      return {ok:close(a.gold-g,expected)&&close(h.gold-g2,expected),direct:a.gold-g,upgrade:h.gold-g2,expected};
    });
    if(i<4) {
      const guard='UP01-'+suffix;
      record([guard],'health/armor/resistance and damage packet '+suffix,()=>{
        const m=make(),[a,h,b]=m.players, stats=p=>[p.maxHp,p.armor,p.mr];
        const start=stats(a);m.hexGrant206(a,guard);
        const ratio=stats(a).map((v,j)=>v/start[j]);
        const own=a.hp,ally=h.hp;
        m.damage(b,h,100,false,true);
        return {ok:ratio.every(v=>close(v,i===0?1.08:1.15))&&close(own-a.hp,i<2?0:20)&&close(ally-h.hp,i<2?100:80),ratio,damageSplit:[own-a.hp,ally-h.hp]};
      });
      const swift='UP05-'+suffix, chance=[.15,.25,.35,.50][i];
      function swiftRoll(r,retry,hero='saria') {
        const m=make(hero),[p,a,b,e]=m.players;m.hexGrant206(p,swift);
        b.x=55;b.z=50;e.x=53;e.z=50;
        p.skillLv=[0,1,0];p.hp=p.maxHp*.5;p.skillCd=[0,0,0];p.mp=p.maxMp;
        m.hexRandom206=()=>r;
        const refunds=[];
        const original=m.hexEmit206;
        m.hexEmit206=function(player,kind,detail){
          if(player===p&&kind==='cooldownRefund') refunds.push({...detail,t:this.t});
          return original.call(this,player,kind,detail);
        };
        const cmd={type:'skill',i:1,p:{x:a.x,z:a.z}};
        m.intent(p.id,cmd);
        assert(p.skillCd[1]>0,'original skill cast');
        const begin=structuredClone(p.hex206.casts[1]),cd=p.skillCd[1];
        if(retry) m.intent(p.id,cmd);
        const pending=!!p.hex206.casts[1];
        frames(m,12);
        const atPointSix=p.skillCd[1];
        frames(m,Math.ceil((cd+1)/.05)-12);
        return {count:refunds.length,begin,pending,cd,atPointSix,final:p.skillCd[1],refunds};
      }
      record([swift],'remaining cooldown refund chance '+suffix,()=>{
        const below=swiftRoll(chance-.001,false),above=swiftRoll(chance+.001,false);
        return {ok:below.count===1&&above.count===0,below,above,chance};
      });
      if(i===3) for(const hero of ['saria','dusk']) {
        record(['UP05-I','UP05-II','UP05-III','UP05-IV'],'repeat input during cooldown retains pending valid cast for '+hero,()=>{
          const control=swiftRoll(0,false,hero),retry=swiftRoll(0,true,hero);
          return {ok:control.count===1&&retry.count===1,control,retry,forcedRoll:0};
        });
      }
    }
    if(i<3) {
      const id='UP04-'+suffix,chance=[.10,.18,.26][i];
      record([id],'revive boundary '+suffix,()=>{
        const outcomes=[];
        for(const roll of [chance-.001,chance+.001]){
          const m=make(),[a,,b]=m.players;m.hexGrant206(a,id);m.hexRandom206=()=>roll;
          m.damage(b,a,1e5,false,true);outcomes.push([a.alive,a.hp/a.maxHp]);
        }
        return {ok:outcomes[0][0]&&close(outcomes[0][1],.3)&&!outcomes[1][0],outcomes,chance};
      });
    }
  }
  record(['UP02-V'],'near/far ally preserves half health',()=>{
    const m=make(),[a,h]=m.players,b=[a.maxHp,a.ad];
    a.hp=a.maxHp/2;m.hexGrant206(a,'UP02-V');
    const near=[a.maxHp/b[0],a.ad/b[1]];
    h.x=30;frames(m,3);
    const far=[a.maxHp/b[0],a.ad/b[1],a.hp/a.maxHp];h.x=1;frames(m,3);
    return {ok:close(near[0],1)&&close(far[0],1.4)&&close(far[1],1.35)&&Math.abs(far[2]-.5)<.02,near,far,back:a.hp/a.maxHp};
  });
  for(const [id,percent] of [['UC01',.6],['NC02',.06]]){
    record([id],'normal stat calculation '+id,()=>{
      const m=make(),[a]=m.players,raw=a.as,base=m.base149k(a).as;
      m.hexGrant206(a,id);a.hp=a.maxHp*.3;m.stats(a);
      return {ok:close(a.as,raw+base*percent),observed:a.as,expected:raw+base*percent};
    });
  }
  record(['NC03'],'spent personal shield cannot use later allied shield to restore resistances',()=>{
    const m=make(),[a,h,b]=m.players,armor=a.armor;
    m.hexGrant206(a,'NC03');frames(m,1);
    const active=a.armor;
    m.damage(b,a,a.shield+30,false,true);m.stats(a);
    const spent=[a.shield,a.armor];
    m.shield23(h,a,40,3);m.stats(a);
    return {ok:close(active,armor+15)&&close(spent[0],0)&&close(a.armor,armor),base:armor,active,spent,alliedShield:[a.shield,a.armor]};
  });
  record(['NC01'],'random ranged offer is a usable selection',()=>{
    for(let seed=0;seed<120;seed++){
      const m=make('typhon','nc01-'+seed),[a,,b]=m.players,o=a.hex206.offer;
      if(!o.cards.includes('NC01'))continue;
      const before=a.ad,oldRound=a.hex206.round,melee=b.ad;
      assert(m.intent(a.id,{type:'hexSelect206',round:o.round,token:o.token,cardId:'NC01'}));
      m.hexGrant206(b,'NC01');
      return {ok:a.ad>before,seed,offer:o.cards,before,after:a.ad,slotsSpent:a.hex206.round-oldRound,meleeMultiplier:b.ad/melee};
    }
    throw Error('No natural ranged NC01 offer in deterministic sample');
  });
  record(['UC11'],'normal actual death and respawn wait versus matched opponent kill',()=>{
    const waits=[],hp=[];
    for(const own of [false,true]){const m=make(),[a,,b]=m.players;if(own)m.hexGrant206(a,'UC11');hp.push(a.maxHp);m.damage(b,a,1e5,false,true);assert(!a.alive);waits.push(a.respawn);}
    return {ok:close(hp[1]/hp[0],.75)&&close(waits[1]/waits[0],.5),hp,waits};
  });
  record(['UC08'],'one second team healing vs matched no-card baseline',()=>{
    const hp=[], max=[];
    for(const own of [false,true]){const m=make(),[a,h]=m.players;if(own)m.hexGrant206(a,'UC08');h.hp=h.maxHp/2;max.push(h.maxHp);const before=h.hp;frames(m,20);hp.push(h.hp-before);}
    return {ok:Math.abs((hp[1]-hp[0])/max[0]-.01)<.002,healed:hp,maxHp:max[0]};
  });
  record(['UC07'],'one XP award is boosted once across level-up checks',()=>{
    const m=make(),[a]=m.players;
    m.hexGrant206(a,'UC07');a.xp+=50;m.levelUp(a);
    const xp=a.xp;m.levelUp(a);
    return {ok:close(xp,60)&&close(a.xp,60),xp,secondCheck:a.xp};
  });
  for(const id of ['UP01-I','UP01-II','UP01-III','UP01-IV','UP02-V','UC04']){
    record([id],'extra maximum HP remains usable against a one-point hit',()=>{
      const m=make(),[a,h,b]=m.players;
      h.x=30;
      m.hexGrant206(a,id);
      if(id==='UC04'){
        const farm=m.add({id:'last-hit',kind:'minion',team:'E',x:0,z:1,maxHp:5,hp:5,ad:0,armor:0,mr:0,range:0,noBounty149f:true});
        m.damage(a,farm,100,false,true);
      }
      const full=a.maxHp;a.hp=full;
      m.damage(b,a,1,false,true);
      const damage=full-a.hp;
      a.hp=a.maxHp;const prev=a.hp;frames(m,2);
      return {ok:close(damage,1)&&Math.abs(prev-a.hp)<1e-4,full,damage,nextTickLoss:prev-a.hp};
    });
  }
  record(['C04'],'actual native Kaltsit Mon3tr basic attack shields both participants',()=>{
    const m=make('kaltsit'),[a,,b]=m.players;
    frames(m,1);const pet=m.kaltsitPet201(a);assert(pet,'M3 spawned');
    m.hexGrant206(a,'C04');b.x=pet.x+.2;b.z=pet.z;
    assert(m.intent(a.id,{type:'attack',target:b.id,kaltsitPetOrder201:true}));
    const before=b.hp;frames(m,28);
    const hits=m.events.filter(e=>e.type==='hit'&&e.from===pet.id&&e.to===b.id).length;
    const shields=m.events.filter(e=>e.type==='hex206'&&e.cardId==='C04'&&e.kind==='shield').length;
    assert(hits>0&&before>b.hp,'require confirmed native pet hit');
    return {ok:shields>=2,hits,damage:before-b.hp,shields,holderShield:a.shield||0,petShield:pet.shield||0};
  });
  function shadowProbe(){
    const m=make('wisdel'),[p,,b]=m.players;
    p.skillLv=[1,0,0];p.mp=p.maxMp;frames(m,1);m.hexGrant206(p,'C04');
    assert(m.intent(p.id,{type:'skill',i:0,p:{x:p.x,z:p.z}}));
    const summon=m.ewShadows195(p)[0];assert(summon?.alive);
    const before=summon.maxHp,owner=p.maxHp;m.hexGrant206(b,'UC02');
    const after=summon.maxHp, ownerAfter=p.maxHp;
    m.intent(p.id,{type:'attack',target:b.id});frames(m,50);
    const hits=m.events.filter(e=>e.type==='hit'&&e.from===summon.id&&e.to===b.id).length;
    const shields=m.events.filter(e=>e.type==='hex206'&&e.cardId==='C04'&&e.kind==='shield').length;
    assert(hits>0,'actual shadow basic hit');
    const enemy=m.players[3],healthBefore=summon.hp,eventBefore=m.eventSeq;
    enemy.x=summon.x+.2;enemy.z=summon.z;enemy.cd=0;
    const targetOrder=m.intent(enemy.id,{type:'attack',target:summon.id,target199:summon.id})??null;
    const locked=enemy.target;frames(m,26);
    const hostileHits=m.events.filter(v=>v.id>eventBefore&&v.type==='hit'&&v.from===enemy.id&&v.to===summon.id).map(v=>v.n);
    return {hits,shields,before,after,owner,ownerAfter,targetOrder,locked,hostileHits,hostileHealthLoss:healthBefore-summon.hp};
  }
  record(['C04'],'actual Wisdel shadow basic hit shields owner and summon',()=>{
    const r=shadowProbe();return {...r,ok:r.shields>=2};
  });
  record(['UC02'],'enemy Great Silence reduces an existing native Wisdel shadow maximum HP',()=>{
    const r=shadowProbe();return {...r,ok:close(r.after,r.before*.8)};
  });
}
suite('server',core.Match);
suite('offline-embedded',embedded.exports.Match);
const observations={
  A01:['补刀积满12层，四次经济奖励及满层急速','同盟约两人共同参与击杀的距离和冷却'],
  A02:['三次普攻命中上下文触发碎冰与契约，衍生击杀只算一次','真实客户端连续输入普攻及队友移速联动'],
  A03:['真实伤害跨阈值后累积层数及获得独立盾','每个分摊、转赠、免死的组合'],
  A04:['塞雷娅有效范围治疗触发契约并传递战鼓','满层流沙命中区及全角色不同施法阶段'],
  A05:['原生击杀事件触发小节，实体数量上限及到期清理','全队助攻联动与满层乐部的伤害'],
  C01:['脱战后的有限5跳及小兵不会打断','每种敌方召唤、衍生来源的脱战归属'],
  C02:['由敌方干员造成的生命阈值穿越','干员的全套免死与护盾组合'],
  C03:['持续近身、可见目标及最多2人束缚','实际地图所有墙角与人数排序'],
  C04:['凯尔希原生M3、维什戴尔Q召出的魂影均实际普攻命中，双方都没有获得卡面护盾','夕的小自在及不同召唤技能未作实战触发断言'],
  C05:['友方原生守护触发免死，以及泉水排除与次数','全干员名单的发牌资格、全部能施盾的角色'],
  UC01:['仅持有者30%生命时达到60基础攻速点','连续生命曲线每个中间点'],
  UC02:['敌方英雄降血、团队重复选取，敌方已有维什戴尔魂影未降血','其余每种原生召唤物及不同创建顺序'],
  UC03:['远程英雄获35%攻击加成、同队重复持有不会复乘','所有远程小兵种类、全部装备交互'],
  UC04:['击杀加获得时血攻快照的20%，首层额外当前生命在下一次更新遭截断','极高层数与对局时长压力'],
  UC05:['0/49/50/99/100金币档、真实消费和入账、M3无重复继承','所有商店商品及每一条连击分支'],
  UC06:['本人折扣、敌方涨价、双方都有铁锤的叠合及实购实卖收益','全装备合成树与所有UI报价'],
  UC07:['真实升级结算中一笔50经验→60，再结算仍为60','英雄、野怪与共享兵线每条经验来源'],
  UC08:['同队干员正常对局1秒回复量对照','所有兵线、宠物、重伤、不可治疗及持续时长组合'],
  UC09:['首次作用全队敌方干员、1–18级扣级、阵亡、保留血蓝经验、排除非干员与同名重复','每个角色分支及不同效果同时取得时的所有顺序'],
  UC10:['单敌永久身份、4类分支、阵亡目标复生时单次冻结','抽取概率分布统计和所有角色自动施法兼容性'],
  UC11:['同级相同来源正常死亡，最大生命75%、复活时间50%','强制处决、不屈、排异等同时触发的组合'],
  UC12:['真实骑士实体、跟随、接敌攻击、失去视野、回撤、主人复活及骑士永久死亡','实际端动画、音效与网络重连'],
  NC01:['自然发牌、真实选卡；近战攻击提高15%，提丰消耗1次选择且没有攻击加成','抽到概率在全体英雄中的分布'],
  NC02:['持有者增加6基础攻速点','全部装备及高阶攻速上限组合'],
  NC03:['本盾获得与打破；队友后来提供普通盾会错误重启15双抗','所有护盾叠加与过期顺序'],
  UP01:['各阶生命双抗，III/IV伤害分摊及IV反弹；核对满血受伤/空跑后的生命','荒野、泉水、护盾吸收与多分摊者的所有组合'],
  UP02:['队友走远时生命与攻击倍率，进出12单位的实际血量比例与满血重算','所有瞬移、复活、隐身与召唤物位置组合'],
  UP03:['五阶各自直选立即到账，从低阶逐级升级的总入账','所有断线及同时选取时序'],
  UP04:['三档成功/失败判定边界、30%生命、失败不吃成功冷却及保留原技能','自然随机抽样频率及死亡被不同系统同时拦截'],
  UP05:['各档判定边界，真实技能静置或冷却中补按、跟踪至完整冷却；另测塔露拉R','全部干员技能的瞬发、持续及多段时间点']
};
function summarizeCard(c){
  const rows=results.filter(v=>v.ids.includes(c.id));
  const [tested,untested]=observations[c.id]||observations[c.id.split('-')[0]];
  const status=rows.some(v=>v.status==='assertion-failed')?'测试条件待核实'
    :rows.some(v=>v.status==='discrepancy')?'发现异常':'所列场景通过';
  return {id:c.id,name:c.name,status,tested,untested,cases:rows.filter(v=>v.engine==='server').map(v=>v.name)};
}
const report={
  candidate:manifest.game,runtime:manifest.runtime,hashes:{
    runtime:digest(runtime),core:digest(fs.readFileSync(path.join(game,'lan-core.cjs'))),config:digest(configText),referencedTests:inputHashes},
  limits:'B4 server Match and actual embedded Match. Deterministic combat/ranked boundaries; no desktop/mobile rendering or remote session. Grants are controlled unless the test explicitly exercises card acquisition.',
  coverage:cards.map(summarizeCard),
  results
};
const output=path.join(root,'reports/bal001/passives-r2.json');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
const counts={};
for(const row of results)counts[row.status]=(counts[row.status]||0)+1;
console.log(JSON.stringify({output,counts,cards:cards.length,uncovered:report.coverage.filter(c=>!c.cases.length),issues:results.filter(x=>x.status!=='pass'&&x.engine==='server').map(x=>[x.ids,x.name,x.detail||x.error?.split('\n')[0]])},null,2));
if(counts['assertion-failed']||counts.discrepancy)process.exitCode=1;
