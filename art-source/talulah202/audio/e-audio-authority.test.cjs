'use strict';
// Actual server and embedded authority events through the isolated client router.
const fs=require('node:fs'),path=require('node:path');
const input=path.join(__dirname,'../../../tools/audit-talulah202-multivision.cjs');const source=fs.readFileSync(input,'utf8'),marker='for(const [name,C] of Object.entries(engines))';const at=source.indexOf(marker);if(at<0)throw Error('fixture not found');
const body=`
const src=fs.readFileSync(path.join(__dirname,'../art-source/talulah202/runtime-preview/client-hook.js'),'utf8');const start=src.indexOf('function audioFrame(snap){'),end=src.indexOf('\\n\\n Promise.all(',start);assert(start>=0&&end>start);
for(const [name,C] of Object.entries(engines)){
 const {m,p,e,e2}=fixture(C);e2.x=-20;const log=[];const router=new Function('log',"const soundSeen=new Set(),soundQueue=[],soundBuffers=new Proxy({}, {get:()=>true}),soundGeneration=0,soundMap={wStart:['wShield'],wSlash:['wSlash'],qHit:['qImpact'],extraStart:['qSwing'],burn:['qImpact'],rChannel:['rCast'],rainWave:['rWave']};function playSound(key,e,pos){log.push({key,id:e.id,phase:e.phase,pos});return true};"+src.slice(start,end)+";return audioFrame")(log);
 assert(m.intent(p.id,{type:'talulahExtra',target:e.id}));for(let i=0;i<32;i++){step(m,1);router(m.snapshot('A'));}const burn=m.events.filter(x=>x.phase==='burn'&&x.to===e.id),ticks=m.events.filter(x=>x.type==='hit'&&x.slot===3&&x.to===e.id);assert.equal(burn.length,1);assert(ticks.length>=2,'expected dash hit and burn tick');const hits=log.filter(x=>x.phase==='burn');assert.equal(hits.length,1);assert.deepEqual(hits[0].pos,{x:e.x,z:e.z});console.log('PASS '+name+' authoritative E first burn only, target position and no tick replay');
}`;
new Function('require','__dirname',source.slice(0,at)+'\n'+body)(require('node:module').createRequire(input),path.dirname(input));

