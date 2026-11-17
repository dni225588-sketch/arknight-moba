'use strict';
const fs=require('node:fs'),path=require('node:path');
const input=path.join(__dirname,'../../../tools/audit-talulah202-multivision.cjs'),source=fs.readFileSync(input,'utf8'),marker='for(const [name,C] of Object.entries(engines))',at=source.indexOf(marker);if(at<0)throw Error('fixture not found');
const body=`
const {createTalulahFx202}=require('../art-source/talulah202/fx/events.cjs');
function make(log,map){return createTalulahFx202({map,adapter:{create(e){log.push(e);return e},update(){},destroy(){}}})}
for(const [name,C]of Object.entries(engines)){
 let {m,p,e,e2}=fixture(C);e2.x=-20;let log=[],fx=make(log,m.map);assert(m.skill(p,0,p));assert.notEqual(m.attack(p,e),false);for(let i=0;i<16;i++){step(m,1);fx.frame(m.snapshot('A'))}const q=m.events.find(v=>v.phase==='qHit'),launch=m.events.find(v=>v.type==='attack'&&v.attackLaunched188);assert(q&&launch&&q.attack188Id===launch.attack188Id);assert.deepEqual(log.filter(v=>['qBlade','qImpact','basicBlade','basicImpact'].includes(v.type)).map(v=>v.type),['qBlade','qImpact']);assert.equal(log.find(v=>v.type==='qBlade').created,launch.time);const before=log.length;fx.frame(m.snapshot('A'));assert.equal(log.length,before);fx.dispose();
 ({m,p,e,e2}=fixture(C));e2.x=-20;log=[];fx=make(log,m.map);assert(m.skill(p,0,p));assert.notEqual(m.attack(p,e),false);assert(m.skill(p,2,{x:40,z:0}));for(let i=0;i<10;i++){step(m,1);fx.frame(m.snapshot('A'))}assert(!log.some(v=>['qBlade','qImpact','basicBlade','basicImpact'].includes(v.type)),'cancelled windup emitted attack FX');fx.dispose();console.log('PASS '+name+' actual Q launch/impact/cancel/dedup FX');
}`;
new Function('require','__dirname',source.slice(0,at)+'\n'+body)(require('node:module').createRequire(input),path.dirname(input));
