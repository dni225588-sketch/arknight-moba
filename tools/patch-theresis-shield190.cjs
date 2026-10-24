'use strict';
// A pure, bounded balance patch. Never reinstall an older complete Match/core.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const U=require('./jian186-patch-utils.cjs');
const root=path.resolve(__dirname,'..');
const OLD_SHIELD='shield:[.18,.21,.24,.27,.30]',NEW_SHIELD='shield:[.18,.21,.24,.27,.50]';
const OLD_DESC='18/21/24/27/30%最大生命护盾',NEW_DESC='18/21/24/27/50%最大生命护盾';
const OLD_HUD='eShield=[18,21,24,27,30][rank]',NEW_HUD='eShield=[18,21,24,27,50][rank]';
function once(source,before,after,label){
  if(before===after){U.uniqueIndex(source,before,label);return source;}
  const oldCount=source.split(before).length-1,newCount=source.split(after).length-1;
  assert(oldCount===1&&newCount===0||oldCount===0&&newCount===1,label+': expected exactly one known old or new value');
  return oldCount?source.replace(before,after):source;
}
function bounded(source,label,transform){
  const start='/* '+label+'_BEGIN */',end='/* '+label+'_END */';
  const a=U.uniqueIndex(source,start,label+' begin')+start.length,b=U.uniqueIndex(source,end,label+' end');
  assert(b>a,label+': invalid block order');
  return source.slice(0,a)+transform(source.slice(a,b))+source.slice(b);
}
function patchCore(source){
  return U.syntax(bounded(source,'THERESIS_HERO',body=>{
    assert(body.includes('function installTheresis('),'Unexpected Theresis installer');
    return once(body,OLD_SHIELD,NEW_SHIELD,'Theresis rank-five E shield');
  }),'theresis-shield190-server.cjs');
}
function patchHeroJSON(raw){
  const hero=JSON.parse(raw),skill=hero.skills?.[1];
  assert(hero.key==='theresis'&&skill?.key==='KeyE','Expected Theresis E description');
  const next=once(skill.desc,OLD_DESC,NEW_DESC,'Theresis E description');
  return once(raw,JSON.stringify(skill.desc),JSON.stringify(next),'Theresis E encoded description');
}
function patchConfig(raw){
  const heroes=U.jsonProperty(raw,0,'heroes');assert(heroes,'Missing heroes config');
  const hero=U.jsonProperty(raw,heroes.start,'theresis');assert(hero,'Missing Theresis config');
  const next=raw.slice(0,hero.start)+patchHeroJSON(raw.slice(hero.start,hero.end))+raw.slice(hero.end);
  JSON.parse(next);return next;
}
function patchRuntime(source){
  const range=require('./add-theresis.cjs').browserCoreRange(source);
  const at=U.uniqueIndex(source,'/* THERESIS_HERO_BEGIN */');
  assert(at>range.bodyStart&&at<range.bodyEnd,'Theresis installer must remain inside CORE23');
  let next=patchCore(source);
  next=bounded(next,'THERESIS_CLIENT_20261023',block=>{
    const head='HEROES.theresis=',tail=';AVATARS.theresis=';
    const a=U.uniqueIndex(block,head)+head.length,b=U.uniqueIndex(block,tail);
    assert(b>a,'Unexpected Theresis client registration');
    return block.slice(0,a)+patchHeroJSON(block.slice(a,b))+block.slice(b);
  });
  next=bounded(next,'THERESIS_VISUALS_20261023',block=>once(block,OLD_HUD,NEW_HUD,'Theresis ranked E HUD'));
  return U.syntax(next,'theresis-shield190-runtime.js');
}
function patchManifest(raw,oldName,nextName,bytes){
  const manifest=JSON.parse(raw);assert(manifest[oldName],'Linked runtime missing from manifest');
  assert(nextName===oldName||!manifest[nextName],'New runtime already exists in current manifest');
  const entry=U.jsonProperty(raw,0,oldName),value=raw.slice(entry.start,entry.end),size=U.jsonProperty(value,0,'bytes');
  assert(size,'Runtime size missing from manifest');
  const newValue=value.slice(0,size.start)+String(bytes)+value.slice(size.end);
  const next=raw.slice(0,entry.keyAt)+JSON.stringify(nextName)+raw.slice(entry.keyAt+JSON.stringify(oldName).length,entry.start)+newValue+raw.slice(entry.end);
  JSON.parse(next);return next;
}
function prepare(game=path.join(root,'game')){
  game=path.resolve(game);
  const paths={html:path.join(game,'moba_single.html'),manifest:path.join(game,'assets-manifest.json'),config:path.join(game,'lan-config.json'),core:path.join(game,'lan-core.cjs')};
  const before=Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,fs.readFileSync(p)]));
  const oldName=U.linkedRuntime(before.html.toString('utf8')),oldFile=path.join(game,'assets',oldName),runtime=fs.readFileSync(oldFile);
  const nextRuntime=Buffer.from(patchRuntime(runtime.toString('utf8')),'utf8'),hash=U.sha256(nextRuntime),name='runtime-05-'+hash.slice(0,20)+'.js';
  const next={core:Buffer.from(patchCore(before.core.toString('utf8')),'utf8'),config:Buffer.from(patchConfig(before.config.toString('utf8')),'utf8'),html:Buffer.from(before.html.toString('utf8').replaceAll(oldName,name),'utf8'),manifest:Buffer.from(patchManifest(before.manifest.toString('utf8'),oldName,name,nextRuntime.length),'utf8')};
  const changes=[...Object.entries(next).map(([key,data])=>[paths[key],data]),[path.join(game,'assets',name),nextRuntime]];
  const tracked=[...Object.keys(paths).map(k=>[paths[k],before[k]]),[oldFile,runtime]];
  const report={passed:true,scope:'Only Theresis rank-five E shield 30% to 50% maxHP, static skill description and ranked HUD. Ranks 1-4, other E behavior and all other modules preserved.',game,beforeRuntime:oldName,beforeRuntimeSHA256:U.sha256(runtime),runtime:name,runtimeSHA256:hash,coreSHA256:U.sha256(next.core),configSHA256:U.sha256(next.config),htmlSHA256:U.sha256(next.html),manifestSHA256:U.sha256(next.manifest),shieldRatios:[.18,.21,.24,.27,.50],idempotent:patchRuntime(nextRuntime.toString('utf8'))===nextRuntime.toString('utf8')&&patchCore(next.core.toString('utf8'))===next.core.toString('utf8')&&patchConfig(next.config.toString('utf8'))===next.config.toString('utf8')};
  assert(report.idempotent,'Theresis balance patch must be byte-idempotent');
  return {changes,removals:oldName===name?[]:[oldFile],tracked,report};
}
function run(game,apply=false){const plan=prepare(game);if(apply){for(const[file,expected]of plan.tracked)assert(fs.readFileSync(file).equals(expected),'Concurrent source update detected: '+file);plan.report.changedFiles=U.commitFiles(plan.changes,plan.removals);}console.log(JSON.stringify({mode:apply?'applied':'check-only',...plan.report}));return plan.report;}
if(require.main===module)run(process.argv.find(x=>x.startsWith('--game='))?.slice(7),process.argv.includes('--apply'));
module.exports={OLD_SHIELD,NEW_SHIELD,OLD_DESC,NEW_DESC,OLD_HUD,NEW_HUD,patchCore,patchConfig,patchRuntime,patchManifest,prepare,run};
