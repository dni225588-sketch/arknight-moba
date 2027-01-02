'use strict';
// Use the checked-in Unity catalog, snapshot bridge and actual room core for both suites.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'../..',name),'utf8').replace(/^\uFEFF/,'');
const local = name => read('unity/Assets/Resources/'+name);
const client = name => read('unity/Assets/Scripts/'+name);
const config = JSON.parse(local('Match/Config.bytes'));
const spring = client('Battle/Skills/SpringRules.cs').match(/Source=@"([\s\S]*?)"; } }/)[1].replaceAll('""','"');
const host = read('game/lan-server.cjs');
const draft = host.slice(host.indexOf('const createDraft149s=function'),host.indexOf('/* DRAFT_PREVIEW149X server */'))
    .replaceAll("require('./lan-core.cjs').TheresisTrial",'module.exports.TheresisTrial');
const math = Object.create(Math);
let seed;
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const g = new Function('module','Math',[read('game/lan-core.cjs'),draft,local('Match/Studio.bytes'),
    local('LocalMatch.js.txt'),spring,
    'return {ashEditMap,ashValidateMap,ashCatalog,ashOrder,ashRemoteOrder,ashBeginRoom,ashBeginSolo87,ashUnitySeatView,ashLocalTick,ashStartDraft,match:()=>battle,bp:()=>draft,AI_POOL167,AI_POOL_P0,SYSTEMS,api:module.exports}']
    .join('\n;\n'))({exports:{}},math);
const ids = JSON.parse(g.ashCatalog(config)).heroes.map(h=>h.id);
const unlocked = g.api.Match.theresisTrialRules.humanPool(config.heroes,[{theresisTrialUnlocked:true,dukeTrialUnlocked:true}]);
const sanctuary='sanctuary-forest-185', arena='ash-tide-11';
const close=(actual,expected,tolerance=1e-6)=>assert(Math.abs(actual-expected)<=tolerance,String(actual)+' ≠ '+expected);
const team=(side,heroes,summons)=>[...new Set([...heroes,'chen','bagpipe','logos','typhon','haruka','ines','zuole'])]
    .slice(0,5).map((hero,i)=>({id:side==='A'&&i===0?'local':side+i,name:hero,hero,team:side,summons,
        theresisTrialUnlocked:true,dukeTrialUnlocked:true}));
const aim = u => ({x:u.x,z:u.z,target:u.id});
function upgrade(m,p,level) {
    for(let n=p.level;n<=level;n++){
        if(n>p.level){p.xp=g.SYSTEMS.xpNeed(p.level);m.levelUp(p);}
        while(p.points>0)assert([2,0,1,3].some(i=>m.learn(p,i)),p.hero+' learn '+n);
    }
    assert.equal(p.level,level);m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;m.stats(p);
}
function open(id,{enemy='chen',map=sanctuary,solo=false,summons=['flash','heal'],allies=[],enemies=[],options={},catalog=config}={}){
    seed=79527;g.ashCatalog(catalog);
    const seats=[...team('A',[id,...allies],summons),...team('E',[enemy,...enemies],summons)];
    g[solo?'ashBeginSolo87':'ashBeginRoom']({map,grandSanctuary:true,team:'A',hero:id,summons,seats,...options});
    const m=g.match(),dt=solo?.05:.025,p=m.players.find(q=>q.id==='local'),u=m.players.find(q=>q.id==='E0');
    assert.equal(p.hero,id);
    const step=seconds=>{for(let i=0;i<Math.round(seconds/dt);i++)m.tick(dt);};
    const frame=()=>JSON.parse(g.ashUnitySeatView({team:'A',player:'local'}));
    const row=()=>frame().units.find(q=>q.id===p.id);
    const order=cmd=>assert.equal(g.ashOrder(cmd),'ok',id+' '+JSON.stringify(cmd));
    const skill=(i,target=u)=>order({type:'skill',i,p:aim(target),target:target.id});
    return {m,p,u,step,dt,skill,row,frame,order};
}
function duel(id,options={}){
    const x=open(id,options),{m,p,u,dt}=x;
    assert(m.c.balanceP0&&m.players.length===10&&m.players.every(q=>!q.bot));
    m.tick(dt);m.t=30;m.wave=9999;
    for(const q of [p,u])upgrade(m,q,options.level??6);
    for(const code of options.defense||[]){u.gold+=10000;assert(m.purchase(u,'arena_'+code));}
    p.x=p.z=u.z=0;u.x=options.distance??6;
    m.tick(dt);m.events.length=0;
    return x;
}

module.exports={local,ids,g,duel,open,unlocked,arena,aim,upgrade,config,team,sanctuary,close,client};
