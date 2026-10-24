'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sha256,linkedRuntime,uniqueIndex,syntax,commitFiles}=require('./jian186-patch-utils.cjs');
const root=path.resolve(__dirname,'..'),begin='/* WANG_BOARD189_BEGIN */',end='/* WANG_BOARD189_END */';
function block(){return begin+'\n(function installWangBoard189(){\n'+['native.js','board.js'].map(n=>fs.readFileSync(path.join(root,'art-source/wang189',n),'utf8')).join('\n')+'\n})();\n'+end;}
function patch(source){
 const content=block();let next;
 if(source.includes(begin)){const a=uniqueIndex(source,begin),b=uniqueIndex(source,end)+end.length;next=source.slice(0,a)+content+source.slice(b);}
 else {assert(source.includes('function opBoard167(b)')&&source.includes('function opWangFx167('),'Wang167 production hooks missing');const hook='\ninitClient23();',i=uniqueIndex(source,hook);next=source.slice(0,i)+'\n'+content+'\n'+source.slice(i);}
 return syntax(next,'wang-board189.js');
}
function run(game=path.join(root,'game')){
 game=path.resolve(game);const htmlFile=path.join(game,'moba_single.html'),manifestFile=path.join(game,'assets-manifest.json');
 const htmlBytes=fs.readFileSync(htmlFile),manifestBytes=fs.readFileSync(manifestFile),html=htmlBytes.toString('utf8'),old=linkedRuntime(html),oldFile=path.join(game,'assets',old),oldBytes=fs.readFileSync(oldFile);
 const next=Buffer.from(patch(oldBytes.toString('utf8'))),hash=sha256(next),name='runtime-05-'+hash.slice(0,20)+'.js';
 const manifest=JSON.parse(manifestBytes),entry=manifest[old];assert(entry,'Runtime manifest entry missing');delete manifest[old];manifest[name]={...entry,bytes:next.length};
 assert(fs.readFileSync(htmlFile).equals(htmlBytes)&&fs.readFileSync(manifestFile).equals(manifestBytes)&&fs.readFileSync(oldFile).equals(oldBytes),'Concurrent runtime update detected; retry against its latest linked source');
 commitFiles([[path.join(game,'assets',name),next],[htmlFile,html.replaceAll(old,name)],[manifestFile,JSON.stringify(manifest)]],name===old?[]:[oldFile]);
 const report={passed:true,game,beforeRuntime:old,beforeSHA256:sha256(oldBytes),runtime:name,runtimeSHA256:hash,bytes:next.length,idempotent:patch(next.toString('utf8'))===next.toString('utf8'),changes:['Wang R native projection and complete layer budget','authoritative warning and golden persistent board','bounded lifetime and resource cleanup']};
 console.log(JSON.stringify(report));return report;
}
if(require.main===module)run(process.argv.find(x=>x.startsWith('--game='))?.slice(7));
module.exports={patch,block,run};
