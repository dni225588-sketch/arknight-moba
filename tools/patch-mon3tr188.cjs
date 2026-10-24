'use strict';
// Bounded Mon3tr installer + client adapters. Import/buildRuntime are read-only;
// only an explicit --apply writes the current linked runtime/HTML/manifest.
const fs=require('node:fs'),path=require('node:path');
const U=require('./jian186-patch-utils.cjs'),ROOT=path.resolve(__dirname,'..');
const START='/* MON3TR188_CLIENT_BEGIN */',END='/* MON3TR188_CLIENT_END */';
function clientBlock(){return `${START}
// Medical recast is an immediate owner action, independent of deployment CD.
const m3CooldownBase188=tacticalCooldown;
tacticalCooldown=function(i){const u=m3Current170();if(i===1&&u?.mon3tr170?.mode==='medical'&&u.mon3tr170.body)return 0;return m3CooldownBase188(i);};
const m3BeginAimBase188=beginAim;
beginAim=function(i){const u=m3Current170();if(i===1&&u?.alive&&u.mon3tr170?.mode==='medical'&&u.mon3tr170.body){commitSkill(i,{x:charX,z:charZ});stopAim();return;}return m3BeginAimBase188(i);};
function m3Switching188(u){return !!u?.alive&&u.hero==='mon3tr'&&(u.mon3tr170?.transitionUntil188||0)>m3Clock170()+1e-8;}
// lanTick writes mode directly, bypassing setMode. Keep the battle skeleton
// while moving in meltdown, and preserve the finite native transition clip.
const m3FrameBase188=schwarzFrameMode149m;
schwarzFrameMode149m=function(u){if(u?.hero==='mon3tr'&&u.alive){if(m3Switching188(u)||mode==='skill'&&(m3ProtocolClient170.localUntil||0)>m3Clock170())return 'skill';if(u.mon3tr170?.mode==='meltdown'&&u.anim==='move')return 'idle';}return m3FrameBase188(u);};
const m3PlayBase188=m3NativePlay170;
m3NativePlay170=function(u,name,...a){if(m3Switching188(u)&&!['Skill_3_Begin','Skill_3_Back','Die'].includes(name))return;return m3PlayBase188(u,name,...a);};
const m3EnemyBase188=enemyPlay;
enemyPlay=function(v,next){if(m3Switching188(v?.net)&&v?.alive&&v.mode==='skill'){v.useWalk=false;return;}return m3EnemyBase188(v,next);};
const m3AttackStartBase188=attackStart149x;
attackStart149x=function(u,e){if(m3Switching188(u))return;return m3AttackStartBase188(u,e);};
window.__MON3TR188={switching:m3Switching188,range:4.5,transition:{enter:2/3,return:5/6}};
${END}
`;}
function installer(source){const start=U.uniqueIndex(source,'(function installMon3tr170(Match){');const marker='\n})(Match);',end=source.indexOf(marker,start);if(end<start)throw Error('Mon3tr installer end missing');return {start,end:end+marker.length,text:source.slice(start,end+marker.length)};}
function buildRuntime(source,config,core){
 const current=installer(source),prepared=installer(core);let out=source.slice(0,current.start)+prepared.text+source.slice(current.end);
 // One legacy per-tick range branch lives outside the bounded installer.
 out=out.replace("p.mon3tr170?.mode==='meltdown'?3.9:11.5","p.mon3tr170?.mode==='meltdown'?(this.c.heroes.mon3tr.mechanics170?.meltdownRange??4.5):11.5");
 const at=U.uniqueIndex(out,'const CONFIG_PATCH170=')+'const CONFIG_PATCH170='.length;
 const heroes=U.jsonProperty(out,at,'heroes');if(!heroes)throw Error('CONFIG_PATCH170.heroes missing');
 const hero=U.jsonProperty(out,heroes.start,'mon3tr');if(!hero)throw Error('CONFIG_PATCH170 Mon3tr missing');
 const entry=JSON.parse(out.slice(hero.start,hero.end)),cfg=config.heroes.mon3tr;
 entry.mechanics170={...entry.mechanics170,meltdownRange:cfg.mechanics170.meltdownRange};
 entry.desc=cfg.desc;entry.skills[2].desc=cfg.skills[2].desc;
 out=out.slice(0,hero.start)+JSON.stringify(entry)+out.slice(hero.end);
 const old=out.indexOf(START),block=clientBlock();
 if(old>=0){U.uniqueIndex(out,START);const end=U.uniqueIndex(out,END)+END.length;out=out.slice(0,old)+block.trimEnd()+out.slice(end);}
 else {const anchor=U.uniqueIndex(out,'window.__MON3TR170=');const end=out.indexOf('\n',anchor);if(end<0)throw Error('Mon3tr client end missing');out=out.slice(0,end+1)+block+out.slice(end+1);}
 U.syntax(out,'Mon3tr188 prepared runtime');return out;
}
function prepare(root=ROOT){
 const game=path.join(root,'game'),assets=path.join(game,'assets'),htmlPath=path.join(game,'moba_single.html'),manifestPath=path.join(game,'assets-manifest.json');
 const html=fs.readFileSync(htmlPath,'utf8'),old=U.linkedRuntime(html),manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 if(!manifest[old])throw Error('Current runtime absent from manifest');
 const config=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'),'utf8')),core=fs.readFileSync(path.join(game,'lan-core.cjs'),'utf8');
 const out=buildRuntime(fs.readFileSync(path.join(assets,old),'utf8'),config,core),sha=U.sha256(out),name='runtime-05-'+sha.slice(0,20)+'.js';
 const prior=manifest[old];delete manifest[old];manifest[name]={...prior,mime:'text/javascript',bytes:Buffer.byteLength(out)};
 return {runtime:old,next:name,sha256:sha,bytes:Buffer.byteLength(out),changes:[[path.join(assets,name),out],[htmlPath,html.replaceAll(old,name)],[manifestPath,JSON.stringify(manifest)+'\n']],removals:old===name?[]:[path.join(assets,old)]};
}
if(require.main===module){const p=prepare();if(process.argv.includes('--apply'))console.log({applied:U.commitFiles(p.changes,p.removals),runtime:p.next,bytes:p.bytes,sha256:p.sha256});else console.log({dryRun:true,runtime:p.runtime,next:p.next,bytes:p.bytes,sha256:p.sha256});}
module.exports={buildRuntime,prepare,clientBlock,installer};
