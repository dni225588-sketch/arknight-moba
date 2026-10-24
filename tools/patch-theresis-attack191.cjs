'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),asset=path.join(root,'art-source/theresis191/attack-animation.js'),B='/* THERESIS_VISUALS_20261023_BEGIN */',E='/* THERESIS_VISUALS_20261023_END */';
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Unique '+label);return s.replace(a,b);}
function removeFunction(s,name,next){const a=s.indexOf(' function '+name+'('),b=s.indexOf(' function '+next+'(',a);assert(a>=0&&b>a,'Bounded '+name);return s.slice(0,a)+s.slice(b);}
function buildVisualBlock(input){
 const lf=input.includes('\r\n')?'\r\n':'\n',source=input.replace(/\r\n/g,'\n'),helpers=fs.readFileSync(asset,'utf8').replace(/\r\n/g,'\n').trimEnd();
 if(source.includes('/* THERESIS_ATTACK_ANIMATION191_BEGIN */')){
  const begin='/* THERESIS_ATTACK_ANIMATION191_BEGIN */',end='/* THERESIS_ATTACK_ANIMATION191_END */';
  const i=source.indexOf(begin),j=source.indexOf(end,i)+end.length;
  assert.equal(source.split(begin).length,2,'One existing attack191 helper');assert(j>end.length,'Complete attack191 helper');
  const installed=source.slice(i,j),v1=fs.readFileSync(path.join(root,'art-source/theresis191/previous/attack-animation-v1.js'),'utf8').replace(/\r\n/g,'\n').trimEnd();
  const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
  const newFrame='THERESIS_ANIMATION191.frameDelta=dt;if(LAN.active)clockStep191(dt);return frameBase.apply(this,arguments);';
  const oldFrame='THERESIS_ANIMATION191.frameDelta=dt;return frameBase.apply(this,arguments);';
  const oldTick='function tick(dt){if(!LAN.active)return;clockStep191(dt);',newTick='function tick(dt){if(!LAN.active)return;';
  let s=source;
  assert.equal(hash(v1),'3ee7bffd05510d0455bc0bca87680045b834777ba3faa0101ecf9de0c6718c4f','Saved v1 helper source hash');
  if(hash(installed)==='3ee7bffd05510d0455bc0bca87680045b834777ba3faa0101ecf9de0c6718c4f'){
   // Only the exact saved v1 helper and its exact installed hooks may upgrade.
   assert(s.includes(oldFrame),'Exact v1 frame hook required');assert(s.includes(oldTick),'Exact v1 entity clock hook required');
   s=s.slice(0,i)+helpers+s.slice(j);s=once(s,oldFrame,newFrame,'v1 to v2 frame hook');s=once(s,oldTick,newTick,'v1 to v2 entity hook');
  }else{
   assert.equal(hash(installed),hash(helpers),'Unknown attack191 helper hash; refusing partial upgrade');
   assert(s.includes(newFrame)&&!s.includes(oldTick),'Complete v2 clock hooks required');
  }
  assert(s.includes('tick(THERESIS_ANIMATION191.frameDelta);THERESIS_ANIMATION191.frameDelta=0;placeHud();'),'Entity handoff must consume its one frame token');
  return{out:s.replace(/\n/g,lf),changed:s!==source};
 }
 let s=source; s=removeFunction(s,'attackPoseTime','shadeDirection');s=removeFunction(s,'rawPose','swordAnchor');s=removeFunction(s,'paintPose','hud');
 s=once(s," const vertex=",helpers+"\n const vertex=",'helper insertion');
 s=once(s,'function clear(release=true){S.generation++;','function clear(release=true){S.generation++;resetAnimation191();','clear clock');
 s=once(s,'function onSnapshot(snap){if(snap.time<S.time-1)clear();S.snapshot=snap;S.time=snap.time;','function onSnapshot(snap){clockAnchor191(snap);S.snapshot=snap;','snapshot forward anchor');
 s=once(s,'function tick(dt){if(!LAN.active)return;S.time=Math.max(S.time,Math.min((LAN.snapshot?.time||S.time)+.1,S.time+Math.min(.05,dt)*(gameSpeed||1)));','function tick(dt){if(!LAN.active)return;','render dt clock');
 s=once(s,'const frameBase=lanFrame;lanFrame=function(dt,time){if(L.waiting||L.deployWaiting){LAN.lastRx=time;return;}return frameBase.apply(this,arguments);};','const frameBase=lanFrame;lanFrame=function(dt,time){if(L.waiting||L.deployWaiting){LAN.lastRx=time;return;}THERESIS_ANIMATION191.frameDelta=dt;if(LAN.active)clockStep191(dt);return frameBase.apply(this,arguments);};','frame delta handoff');
 s=once(s,'tick(.016);placeHud();','tick(THERESIS_ANIMATION191.frameDelta);THERESIS_ANIMATION191.frameDelta=0;placeHud();','real dt tick');
 s=once(s,'...cloneDiagnostics(),loaded:!!models.theresis','animation191:{...THERESIS_ANIMATION191,clock:S.time,snapshotTime:S.snapshot?.time},...cloneDiagnostics(),loaded:!!models.theresis','diagnostics');
 return{out:s.replace(/\n/g,lf),changed:true};
}
function buildRuntime(input){const begin=input.indexOf(B),end=input.indexOf(E,begin)+E.length;assert(begin>=0&&end>=E.length,'Theresis visuals bounds');const old=input.slice(begin,end),p=buildVisualBlock(old),out=input.slice(0,begin)+p.out+input.slice(end);return{...p,out,authorSHA256:crypto.createHash('sha256').update(fs.readFileSync(asset)).digest('hex')};}
module.exports={buildRuntime,buildVisualBlock};
if(require.main===module){const arg=process.argv.find(a=>a.startsWith('--in='));assert(arg,'Pure transform requires --in=<runtime-or-block> and --out=<new-file>');const dest=process.argv.find(a=>a.startsWith('--out='));assert(dest,'--out required; this tool never edits linked game assets');const input=path.resolve(arg.slice(5)),output=path.resolve(dest.slice(6));assert.notEqual(input,output,'Use a separate candidate file');const result=buildRuntime(fs.readFileSync(input,'utf8'));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,result.out);console.log(JSON.stringify({changed:result.changed,input,output,authorSHA256:result.authorSHA256,bytes:Buffer.byteLength(result.out)}));}
