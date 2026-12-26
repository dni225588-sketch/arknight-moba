'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const patch=require('../art-source/network199/gladiia-channel.cjs');
const game=process.argv.find(x=>x.startsWith('--game='))?.slice(7)||path.resolve(__dirname,'../game');
const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
const name=html.match(/data-runtime-05="assets\/([^"]+)"/)[1],original=fs.readFileSync(path.join(game,'assets',name),'utf8'),patched=patch.patchRuntime(original);
function run(source,holdersOnly=false){
 const start=source.indexOf(patch.START),end=source.indexOf(patch.END,start),block=source.slice(start,end),events=[],textures=new Map(),p={id:'g',hero:'gladiia',team:'blue',x:2,z:3,alive:true};
 const ctx={GLADIIA171:{loops:new Map(),loopAudio:new Map()},GLADIIA_FX171:{extra:Object.fromEntries(['rLoop','rMesh','rCaster'].map(k=>[k,[{nativeGladiiaSkin171:true,texenv:{main:k}}]]))},textures32:textures,NATIVE10:{clock:0},GLADIIA_R_MESH_SCALE171:1,LAN:{id:'g',snapshot:{units:[p]},views:new Map()},battle:null,
 gladiiaVisible171:()=>true,gladiiaPoint171:u=>u,gladiiaLoopAudio171:()=>{},gladiiaStopLoopAudio171:()=>events.push('audio-stop'),gladiiaPose171:()=>{if(ctx.battle?.data?.findAnimation('Skill_3_Chant'))events.push('chant')},gladiiaStopRGroups171:()=>events.push('effects-stop'),nStop10:g=>{if(g)events.push('empty-stop')},
 gladiiaFx171:(p,key)=>{events.push('create:'+key);const loaded=!!textures.get(key)?.image?.width,holder=loaded&&holdersOnly&&key==='rMesh';return {systems:loaded&&!holder?[{}]:[],root:{},nativeOrdinaryHolders194:new Set(holder?[{}]:[])}}};
 vm.createContext(ctx);vm.runInContext(block+'\nthis.sync=gladiiaSyncLoops171;',ctx);
 const snapshot={units:[p],gladiiaZones171:[{owner:'g',team:'blue',x:2,z:3,phase:'channel',end:5}],time:0};
 ctx.sync(snapshot);const row=ctx.GLADIIA171.loops.get('g');assert(row);
 for(const k of ['rLoop','rMesh','rCaster'])textures.set(k,{image:{width:32}});
 ctx.battle={data:{findAnimation:()=>({duration:1})}};ctx.NATIVE10.clock=.3;snapshot.time=.3;ctx.sync(snapshot);
 return{ctx,events,snapshot,row};
}
const alreadyPatched=original.includes(patch.REPLACEMENT);
if(!alreadyPatched){const old=run(original);assert(!old.events.includes('chant'),'Original shows lost delayed pose');assert.equal(old.row.g.systems.length,0,'Original retains empty loop group');assert.equal(old.row.mesh.systems.length,0,'Original retains empty mesh group');}
const fixed=run(patched);assert(fixed.events.includes('chant'),'Delayed pose is retried');assert.equal(fixed.row.g.systems.length,1);assert.equal(fixed.row.mesh.systems.length,1);assert.equal(fixed.row.caster.systems.length,1);
const count=fixed.events.filter(x=>x.startsWith('create:')).length;fixed.ctx.NATIVE10.clock=.7;fixed.snapshot.time=.7;fixed.ctx.sync(fixed.snapshot);assert.equal(fixed.events.filter(x=>x.startsWith('create:')).length,count,'No duplicate live effects');assert.equal(fixed.events.filter(x=>x==='chant').length,1,'No repeated chant reset');
fixed.snapshot.gladiiaZones171=[];fixed.ctx.sync(fixed.snapshot);assert.equal(fixed.ctx.GLADIIA171.loops.size,0);assert(fixed.events.includes('effects-stop'));assert(fixed.events.includes('audio-stop'));
const holder=run(patched,true);assert.equal(holder.row.mesh.systems.length,0);assert.equal(holder.row.mesh.nativeOrdinaryHolders194.size,1,'Ordinary mesh holder stays valid without particle systems');holder.ctx.NATIVE10.clock=.7;holder.ctx.sync(holder.snapshot);assert.equal(holder.events.filter(x=>x==='create:rMesh').length,1,'Existing ordinary mesh is not replaced or stopped');
assert.equal(patch.patchRuntime(patched),patched,'Idempotent');
console.log(JSON.stringify({passed:true,alreadyPatched,originalReproduced:alreadyPatched?null:true,delayedTextureAndViewRecovered:true,noDuplicate:true,channelCleanup:true,runtime:name}));
