'use strict';
// PERF-004: fresh local diagnostic candidates only. Frozen releases are inputs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const W=require('./workflow.cjs'),R=require('./repository.cjs'),root=path.resolve(__dirname,'..');
const BASE='docs/releases/HEX-007-b1-source.json',BASEINV='docs/releases/HEX-007-b1-files.json';
const BASESHA='94f6d7a4e0348ba510af4ae5c30e52ec3e74725ae3b9e4acc6bf45fb2b30b26f';
const INVHASH='79c598938f54e3bde2c62940d4e5c5883ff59f6fc02316ac66dc04322b66f62e';
const read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),hash=p=>W.fileHash(path.join(root,p));
const write=(p,b)=>{fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),b,{flag:'wx'});};
function ordinaryParents(relative){
 let p=path.dirname(path.join(root,relative));
 while(p!==root){assert(p.startsWith(root+path.sep),'Candidate path escaped repository');if(fs.existsSync(p)){const st=fs.lstatSync(p);assert(st.isDirectory()&&!st.isSymbolicLink(),'Ordinary local candidate parent required: '+p);}p=path.dirname(p);}
}
function build({tag='b1',layers=['vision']}={}){
 assert.equal(Number(process.versions.node.split('.')[0]),22);assert(/^b[1-9][0-9]*$/.test(tag));
 assert(layers.length&&new Set(layers).size===layers.length&&layers.every(n=>['vision','map'].includes(n)));
 assert.equal(hash(BASE),BASESHA);assert.equal(hash(BASEINV),INVHASH);const b=json(BASE),inv=json(BASEINV);
 W.verifyGame(path.join(root,b.game),W.context(root,{version:b.version,source:BASE,inventory:BASEINV,sourceSHA256:BASESHA,inventorySHA256:INVHASH}),{full:true});
 const GAME='.local/performance206/game-'+tag,SOURCE='docs/releases/PERF-004-'+tag+'-source.json',INV='docs/releases/PERF-004-'+tag+'-files.json';
 ordinaryParents(GAME);ordinaryParents(SOURCE);ordinaryParents(INV);ordinaryParents('reports/mapperf206/assembly-'+tag+'.json');
 for(const p of [GAME,SOURCE,INV])assert(!fs.existsSync(path.join(root,p)),'Preserve existing candidate '+p);
 const authors=['tools/build-performance206.cjs','tools/start-performance206.cjs',...layers.map(n=>'art-source/performance206/'+n+'.cjs')];
 const inputs=Object.fromEntries(authors.map(p=>[p,hash(p)])),baseRuntime=read(b.game+'/assets/'+b.runtime).toString(),baseCore=read(b.game+'/lan-core.cjs').toString();
 let runtime=baseRuntime,core=baseCore;const modules=layers.map(n=>require('../art-source/performance206/'+n+'.cjs'));
 for(const layer of modules){const old=runtime;runtime=layer.patchRuntime(runtime);assert.equal(layer.stripRuntime(runtime),old);assert.equal(layer.patchRuntime(runtime),runtime);if(layer.patchCore){const oldCore=core;core=layer.patchCore(core);assert.equal(layer.stripCore(core),oldCore);}}
 let restored=runtime;for(const layer of modules.slice().reverse())restored=layer.stripRuntime(restored);assert.equal(restored,baseRuntime,'Exact runtime inverse');
 let restoredCore=core;for(const layer of modules.slice().reverse())if(layer.stripCore)restoredCore=layer.stripCore(restoredCore);assert.equal(restoredCore,baseCore,'Exact server-core inverse');
 const cap=core===baseCore?b.capability:'hex206-v1-'+W.sha(core).slice(0,16)+'-'+b.configSHA256.slice(0,16);
 let server=read(b.game+'/lan-server.cjs').toString();if(cap!==b.capability){assert.equal(runtime.split(b.capability).length,6);assert.equal(server.split(b.capability).length,2);runtime=runtime.split(b.capability).join(cap);server=server.replace(b.capability,cap);}
 let finalInverse=cap===b.capability?runtime:runtime.split(cap).join(b.capability);for(const layer of modules.slice().reverse())finalInverse=layer.stripRuntime(finalInverse);
 assert.equal(finalInverse,baseRuntime,'Final runtime identity and all layers reverse exactly');
 assert.equal(cap===b.capability?server:server.replace(cap,b.capability),read(b.game+'/lan-server.cjs').toString(),'Server identity inverse');
 const name='performance206-'+tag+'-'+W.sha(runtime).slice(0,16)+'.js',bootName='performance206-bootstrap-'+tag+'.js';
 const boot=read(b.game+'/assets/'+b.bootstrap).toString().replaceAll(b.runtime,name);
 let html=read(b.game+'/moba_single.html').toString().replaceAll(b.runtime,name).replaceAll(b.bootstrap,bootName);
 assert.equal(html.split('<title>').length,2);html=html.replace(/<title>[^<]*<\/title>/,'<title>性能优化预览 · 灰烬交汇 / PERF-004 · 未正式发布</title>');
 html=html.replace('</head>','<meta name="ark-preview-id" content="PERF-004">\n</head>');
 for(const s of [runtime,core,server,boot])new vm.Script(s);
 const manifest=json(b.game+'/assets-manifest.json');delete manifest[b.runtime];delete manifest[b.bootstrap];
 manifest[name]={mime:'text/javascript',bytes:Buffer.byteLength(runtime),sha256:W.sha(runtime)};
 manifest[bootName]={mime:'text/javascript',bytes:Buffer.byteLength(boot),sha256:W.sha(boot)};
 const overrides={'moba_single.html':html,'lan-core.cjs':core,'lan-server.cjs':server,'assets-manifest.json':JSON.stringify(manifest)+'\n'},files={};
 for(const p of R.rootFiles){const bytes=Buffer.from(overrides[p]??read(b.game+'/'+p));write(GAME+'/'+p,bytes);files[p]={bytes:bytes.length,sha256:W.sha(bytes)};}
 fs.mkdirSync(path.join(root,GAME,'assets'),{recursive:true});
 for(const p of Object.keys(manifest).sort()){
  const dest=path.join(root,GAME,'assets',p);if(p===name)write(GAME+'/assets/'+p,runtime);else if(p===bootName)write(GAME+'/assets/'+p,boot);else fs.linkSync(path.join(root,b.game,'assets',p),dest);
  files['assets/'+p]={bytes:fs.statSync(dest).size,sha256:manifest[p].sha256||inv.files['assets/'+p].sha256};
 }
 for(const p of ['lan-config.json','editor-map.js','PRTS地图编辑器.html'])assert.equal(files[p].sha256,inv.files[p].sha256);
 R.inspectGame(path.join(root,GAME));assert.deepEqual(Object.fromEntries(authors.map(p=>[p,hash(p)])),inputs);
 const inventory={schema:1,version:b.version,runtimeSHA256:W.sha(runtime),preview:true,previewId:'PERF-004',files};write(INV,JSON.stringify(inventory,null,2)+'\n');
 const m={...b,game:GAME,runtime:name,bootstrap:bootName,runtimeSHA256:W.sha(runtime),coreSHA256:W.sha(core),capability:cap,
  roots:Object.fromEntries(R.rootFiles.map(p=>[p,files[p]])),fileInventorySHA256:hash(INV),assetBytes:Object.values(manifest).reduce((s,x)=>s+x.bytes,0),
  preview:true,formalRelease:false,mutableDevelopment:true,previewId:'PERF-004',createdAt:new Date().toISOString(),
  inherited:{source:BASE,sourceSHA256:BASESHA,inventory:BASEINV,inventorySHA256:INVHASH,fingerprint:W.fingerprint(b)},
  sourceBuildInputs:{...b.sourceBuildInputs,...inputs},layers:[...b.layers,...authors.filter(p=>p.startsWith('art-source/')).map(name=>({name,sha256:inputs[name]}))]};
 for(const p of ['frozenAt','developmentSource','developmentSourceSHA256','developmentInventory','developmentInventorySHA256'])delete m[p];
 write(SOURCE,JSON.stringify(m,null,2)+'\n');const entry={version:m.version,source:SOURCE,inventory:INV,sourceSHA256:hash(SOURCE),inventorySHA256:hash(INV)};
 W.verifyGame(path.join(root,GAME),W.context(root,entry),{full:true});
 const report={schema:1,id:'PERF-004-'+tag+'-assembly',passed:true,preview:true,formalRelease:false,...entry,game:GAME,runtimeSHA256:m.runtimeSHA256,fingerprint:W.fingerprint(m),
  exactLayerInverse:true,finalIdentityAndLayerInverse:true,baseSourceUnchanged:hash(BASE)===BASESHA,sharedAssetsReadOnlyByContract:true,newAssetFiles:2,independentRootFiles:true,
  unchangedConfigMapAndSolids:true,layers:authors,sourceBuildInputs:inputs,packagesBuilt:false,cloudDeployed:false};
 write('reports/mapperf206/assembly-'+tag+'.json',JSON.stringify(report,null,2)+'\n');return report;
}
if(require.main===module){try{const a={};for(const x of process.argv.slice(2)){const m=/^--(tag|layers)=(.+)$/.exec(x);assert(m&&!Object.hasOwn(a,m[1]));a[m[1]]=m[1]==='layers'?m[2].split(','):m[2];}console.log(JSON.stringify(build(a)));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={build,BASE,BASEINV,BASESHA,INVHASH};
