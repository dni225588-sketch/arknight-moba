'use strict';
// Restore immutable JSON right-hand sides only in a disposable presentation
// checkout. Every installed 197/198/199 code path and all engine bytes remain.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('./jian186-patch-utils.cjs'),R=require('./release197-source.cjs');
const root=path.resolve(__dirname,'..');
function cloneTree(source,target,link=false){fs.mkdirSync(target,{recursive:true});for(const entry of fs.readdirSync(source,{withFileTypes:true})){assert(!entry.isSymbolicLink());const a=path.join(source,entry.name),b=path.join(target,entry.name);if(entry.isDirectory())cloneTree(a,b,link);else if(link)fs.linkSync(a,b);else fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);}}
function prepare(){
 const target=fs.mkdtempSync(path.join(root,'.local/ci-presentation197-')),game=path.join(target,'game'),sourceGame=path.join(root,'game');
 for(const name of ['tools','art-source','heroes'])cloneTree(path.join(root,name),path.join(target,name));
 fs.mkdirSync(game);for(const entry of fs.readdirSync(sourceGame,{withFileTypes:true}))if(entry.isFile())fs.copyFileSync(path.join(sourceGame,entry.name),path.join(game,entry.name));
 cloneTree(path.join(sourceGame,'assets'),path.join(game,'assets'),true);
 const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),serial=R.serialLoader(game,html),loaderName=serial.name,groups=serial.groups,manifest=JSON.parse(fs.readFileSync(path.join(game,'assets-manifest.json'),'utf8'));
 let nextHtml=html;const runtimes=[];
 for(const group of groups){const file=path.join(game,group.runtime),input=fs.readFileSync(file,'utf8');let code=input;const replacements=[];
  for(const object of group.objects){if(object.name==='ASSETS_VIVIANA196')continue;const raw=fs.readFileSync(path.join(game,object.url),'utf8'),needle='globalThis.__ARK_DATA1954.take('+JSON.stringify(object.id)+')';assert.equal(Buffer.byteLength(raw),object.bytes);assert(object.url.includes(U.sha256(raw)));assert.equal(code.split(needle).length,2,'Single data expression '+object.id);JSON.parse(raw);code=code.replace(needle,()=>raw);replacements.push({needle,raw});}
  let inverse=code;for(const replacement of [...replacements].reverse()){assert.equal(inverse.split(replacement.raw).length,2,'Unique restored literal');inverse=inverse.replace(replacement.raw,()=>replacement.needle);}assert.equal(inverse,input,'Restoration changes only exact JSON expressions');
  const old=path.basename(group.runtime),name=old.replace(/-[a-f0-9]+\.js$/, '-'+U.sha256(code).slice(0,20)+'.js');assert.notEqual(old,name,'Every presentation runtime must differ only through its JSON restoration');fs.writeFileSync(path.join(game,'assets',name),code,{flag:'wx'});manifest[name]={...manifest[old],bytes:Buffer.byteLength(code)};delete manifest[old];nextHtml=nextHtml.replaceAll(old,name);runtimes.push({old,name,sourceSHA256:U.sha256(input),fixtureSHA256:U.sha256(code),dataObjects:replacements.length});
 }
 const tag=nextHtml.match(new RegExp('<script[^>]+src=["\']assets/'+loaderName.replaceAll('.','\\.')+'["\'][^>]*><\\/script>'))?.[0];assert(tag,'Original explicit loader tag');nextHtml=nextHtml.replace(tag,runtimes.map(runtime=>'<script src="assets/'+runtime.name+'"></script>').join('\n'));
 fs.writeFileSync(path.join(game,'moba_single.html'),nextHtml);fs.writeFileSync(path.join(game,'assets-manifest.json'),JSON.stringify(manifest)+'\n');
 for(const file of ['lan-core.cjs','lan-config.json','lan-server.cjs'])assert(fs.readFileSync(path.join(game,file)).equals(fs.readFileSync(path.join(sourceGame,file))));
 const config=JSON.parse(fs.readFileSync(path.join(sourceGame,'lan-config.json'),'utf8')),proof={kind:'explicit-inline-data-presentation-fixture',version:config.version,build:config.build,loader:loaderName,target,runtimes,codeUnchangedExceptJSONExpressions:true,productionWrites:false};fs.writeFileSync(path.join(target,'fixture197.json'),JSON.stringify(proof,null,2)+'\n');return proof;
}
if(require.main===module){fs.mkdirSync(path.join(root,'.local'),{recursive:true});console.log(JSON.stringify(prepare()));}module.exports={prepare};
