'use strict';
// A trial URL must never enter the generic hero quick-start before the real
// trial installer (which intentionally follows DEV101 initialization).
const fs=require('node:fs'),path=require('node:path');
const U=require('./jian186-patch-utils.cjs');
const ROOT=path.resolve(__dirname,'..');
const OLD='if(hsel&&HEROES[hsel]&&!demo&&!qq.has("lan")&&!LAN.token&&!LAN.active){selHeroKey=hsel;startLocal23(';
const NEXT='if(hsel&&HEROES[hsel]&&!demo&&!qq.has("lan")&&qq.get("theresisTrial")!=="1"&&!LAN.token&&!LAN.active){selHeroKey=hsel;startLocal23(';
function buildRuntime(source){
 let out=source;
 if(!out.includes(NEXT)){U.uniqueIndex(out,OLD,'generic hero URL quick-start');out=out.replace(OLD,NEXT);}
 else U.uniqueIndex(out,NEXT,'guarded hero URL quick-start');
 const begin='/* THERESIS_TRIAL_CLIENT_BEGIN */',end='/* THERESIS_TRIAL_CLIENT_END */';
 const at=U.uniqueIndex(out,begin),tail=U.uniqueIndex(out,end);
 if(tail<=at)throw Error('Trial client block order changed');
 // Preserve the already-authorized temporary Jian ban while updating only
 // this installer; no core, models, audio, combat or other hero block changes.
 const client=fs.readFileSync(path.join(ROOT,'heroes/theresis-trial-client.js'),'utf8').trim()
  .replaceAll("['weedy','texas2','amiya']","['weedy','texas2','amiya','jian']");
 out=out.slice(0,at)+client+out.slice(tail+end.length);
 U.syntax(out,'theresis trial entry189');return out;
}
function prepare(root=ROOT){
 const game=path.join(root,'game'),hp=path.join(game,'moba_single.html'),mp=path.join(game,'assets-manifest.json');
 const html=fs.readFileSync(hp,'utf8'),name=U.linkedRuntime(html),oldPath=path.join(game,'assets',name);
 const source=fs.readFileSync(oldPath,'utf8'),out=buildRuntime(source),hash=U.sha256(out),next='runtime-05-'+hash.slice(0,20)+'.js';
 const manifest=JSON.parse(fs.readFileSync(mp,'utf8')),entry=manifest[name];if(!entry)throw Error('Linked runtime missing from manifest');
 delete manifest[name];manifest[next]={...entry,bytes:Buffer.byteLength(out),mime:'text/javascript'};
 return{runtime:next,sha256:hash,bytes:Buffer.byteLength(out),changes:[[path.join(game,'assets',next),out],[hp,html.replaceAll(name,next)],[mp,JSON.stringify(manifest)+'\n']],removals:name===next?[]:[oldPath]};
}
if(require.main===module){const index=process.argv.indexOf('--root'),root=index>=0?path.resolve(process.argv[index+1]):ROOT,p=prepare(root);console.log(JSON.stringify({changed:U.commitFiles(p.changes,p.removals),runtime:p.runtime,sha256:p.sha256,bytes:p.bytes}));}
module.exports={OLD,NEXT,buildRuntime,prepare};
