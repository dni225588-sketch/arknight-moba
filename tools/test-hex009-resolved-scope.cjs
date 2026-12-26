'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Module = require('node:module');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname,'..');
const arg = (name) => process.argv.find(s=>s.startsWith('--'+name+'='))?.slice(name.length+3);
assert(arg('game'),'Specify --game=<assembled candidate>');
const game = path.resolve(root,arg('game'));
const read = name=>fs.readFileSync(path.join(game,name));
const sha = bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const runtimeName = read('moba_single.html').toString().match(/data-runtime-05="([^"]+)"/)?.[1];
assert(runtimeName,'runtime referenced by actual entry');
const runtime = read(runtimeName);
const core = read('lan-core.cjs');
const configBytes = read('lan-config.json');
const config = JSON.parse(configBytes);
const text = runtime.toString();
const range = browserCoreRange(text);
const body = text.slice(range.bodyStart,range.bodyEnd);
const browser = new Module(path.join(game,'hex009-survivor-embedded.cjs'));
browser.filename=browser.id;
browser.paths=Module._nodeModulePaths(game);
browser._compile(body,browser.filename);
const engines={server:require(path.join(game,'lan-core.cjs')).Match,embedded:browser.exports.Match};
const report={runtimeSHA256:sha(runtime),engines:{},passed:false};
for(const [key,M] of Object.entries(engines)){
 const cfg={...config,solids:[],map:{...config.map,camps:[],crabs:[],towersA:[],towersE:[]}};
 function make(hero='typhon'){const m=new M(cfg,[{id:'a',team:'A',hero},{id:'h',team:'A',hero:'saria'},{id:'b',team:'E',hero:'zuole'}],{fillAI:false,mode:'hex'});m.t=30;m.wave=1e7;for(const [i,p]of m.players.entries())Object.assign(p,{x:i,z:0,bot:false,connected:true});return m;}
 const add=(m,id,k,team,owner)=>m.add({id,kind:k,team,owner,x:1,z:.1,maxHp:600,hp:300,ad:32,armor:8,mr:10,range:13,cd:100,atkCd:1,as:.9,speed:0,buffs:{},items:[],noBounty149f:true});
 const go=(m,n)=>{for(let i=0;i<n;i++)m.tick(.05);};
 const close=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b);
 const m=make(),[a,h,b]=m.players,friend=add(m,'allylane','minion','A'),pet=add(m,'allypet','summon','A',a.id),foe=add(m,'enemylane','minion','E'),tower=add(m,'towerfixture','tower','E');
 const attack=a.ad,enemyHealth=b.maxHp,before=[friend.ad,pet.ad,friend.hp,pet.hp,foe.maxHp,tower.maxHp];
 m.hexGrant206(h,'UC03');close(a.ad,1.35*attack);close(friend.ad,before[0]);close(pet.ad,before[1]);assert(!m.hexGrant206(friend,'UC08'));
 a.hp=a.maxHp*.5;const life=a.hp;m.hexGrant206(h,'UC08');go(m,3);assert(a.hp>life);close(friend.hp,before[2]);close(pet.hp,before[3]);
 m.hexGrant206(h,'UC02');close(b.maxHp,enemyHealth*.8);close(foe.maxHp,before[4]*.8);close(tower.maxHp,before[5]);close(friend.maxHp,600);go(m,5);close(foe.maxHp,before[4]*.8);
 const rm=make(),[tank,,enemy]=rm.players,attacker=add(rm,'reflect-minion','minion','E'),tw=add(rm,'reflect-tower','tower','E');
 rm.hexGrant206(tank,'UP01-IV');const mobHp=attacker.hp,twHp=tw.hp;rm.damage(attacker,tank,100,false,true);assert(attacker.hp<mobHp);rm.damage(tw,tank,100,false,true);close(tw.hp,twHp);
 const qm=make(),[q]=qm.players;qm.hexGrant206(q,'A05');for(let i=0;i<4;i++){const u=add(qm,'last'+i,'minion','E');u.hp=1;qm.damage(q,u,99,false,true);}const zone=qm.units.find(x=>x.hexSection206);assert(zone);
 qm.players[2].x=42;qm.players[2].z=42;const target=add(qm,'sand-creep','minion','E');target.x=zone.x;target.z=zone.z;target.stun=20;
 qm.hex206.zones.push({owner:q.id,x:target.x,z:target.z,r:3,end:qm.t+8,kind:'sand'});go(qm,26);assert(target.hexSand206);assert(qm.events.some(e=>e.kind==='sectionAttack'&&e.to===target.id));
 report.engines[key]={rangedOperatorBonus:a.ad/attack,alliedLaneAttack:friend.ad,alliedPetAttack:pet.ad,alliedLaneHeal:friend.hp-before[2],enemyLaneMaxHp:foe.maxHp,structureMaxHp:tower.maxHp,reflectedMinionLoss:mobHp-attacker.hp,sectionHitAndSandSlow:true};
}
report.passed=true;const out=path.resolve(root,arg('out')||'reports/hex009/b2/scope.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(report);