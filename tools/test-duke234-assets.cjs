'use strict';
// Run with a fresh preview tag. The attachment itself is checked at import time.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),tag=process.argv[2];
assert(/^b[1-9]\d*$/.test(tag),'Expected bN preview tag');
const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry),meta=ctx.meta;
const game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:true});
const runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);
const base=require('../docs/releases/BOSS-234-b7-source.json');
const stable=['solidsSHA256','mapSHA256'];
for(const k of stable){assert(meta[k],k);assert.equal(meta[k],base[k],k)}
const {browserCoreRange}=require('./add-theresis.cjs'),{engine}=require('./build-duke234.cjs');
const parent=require('../'+meta.baseSource),get=(m,n)=>fs.readFileSync(path.join(root,m.game,n),'utf8');
const embedded=js=>{const {bodyStart,bodyEnd}=browserCoreRange(js);return js.slice(bodyStart,bodyEnd)};
const authority=get(meta,'lan-core.cjs'),offline=embedded(runtime);
assert.equal(W.sha(authority),ctx.fp.coreSHA256);
assert.equal(W.sha(offline),meta.embeddedCoreSHA256);
assert.equal(engine(get(parent,'lan-core.cjs'))===authority,true,'authority reconstruction');
assert.equal(engine(embedded(get(parent,'assets/'+parent.runtime)))===offline,true,'offline reconstruction');
const config=JSON.parse(get(meta,'lan-config.json')),cfg7=JSON.parse(get(base,'lan-config.json'));
assert.equal(config.version,'2.1.1');assert.equal(config.build,meta.build);
assert.equal(config.heroes.duke234.lockedByDefault,true);
assert.deepEqual(config,{...cfg7,version:meta.version,build:meta.build,heroes:{...cfg7.heroes,duke234:{...cfg7.heroes.duke234,lockedByDefault:true,unlockKey:'dukeTrial234'}}});
const dir='art-source/duke234/source/',src=require('../'+dir+'source.json');
assert.equal(src.archiveSHA256,'55af21f9dfc1f757b74cf0b1edd72100b3d27dc02387bfa68938acd2c26cd211');
const manifest=require(path.join(game,'assets-manifest.json'));
const ids={duke234:'1547_blord',amber234:'1367_dseed',spawn234:'1360_dfello',touch:'1220_dzoms',gift:'1221_dzomg'};
assert.deepEqual(Object.keys(src.rigs).sort(),Object.keys(ids).sort());
for(const [role,id] of Object.entries(ids)){
  const file='enemy_'+id;
  assert.deepEqual(src.rigs[role],{atlas:file+'.atlas',skel:file+'.skel',png:file+'_merged.png'});
}
assert.notEqual(src.avatar,src.portrait);
const mime={'.png':'image/png','.atlas':'text/plain','.skel':'application/octet-stream','.wav':'audio/wav'};
const expected=[...Object.values(src.rigs).flatMap(r=>Object.values(r)),src.avatar,src.portrait,...Object.values(src.sfx),...Object.values(src.materials)];
assert.equal(expected.length,32);assert.deepEqual(expected.sort(),Object.keys(src.sources).sort());
for(const name of expected){
  const {sha256,bytes}=src.sources[name],ext=path.extname(name),file=sha256+ext;
  assert.equal(meta.sourceBuildInputs[dir+name],sha256,name);
  if(name===src.avatar){assert(!runtime.includes(file));continue;}
  assert.equal(W.fileHash(path.join(root,dir,name)),sha256,name);
  assert.equal(W.fileHash(path.join(game,'assets',file)),sha256,file);
  assert.equal(manifest[file].mime,mime[ext],name);
  assert.equal(manifest[file].bytes,bytes,name);
  assert.equal(manifest[file].sha256,sha256,name);
  assert(runtime.includes('assets/'+file),name);
}
for(const svg of Object.values(require('../art-source/duke234/visual-art.cjs'))){
  const file=W.sha(svg)+'.svg';
  assert(!runtime.includes(file)&&!manifest[file],'Legacy placeholder still referenced '+file);
}
const icon=JSON.parse(runtime.split('DUKE_ART234=')[1].split(';')[0]).avatar;
const svg=get(meta,icon);
assert.equal(icon,'assets/'+W.sha(svg)+'.svg');
assert(svg.includes('viewBox="412 0 190 190"'));
assert.equal(W.sha(Buffer.from(svg.split('base64,')[1].split('"')[0],'base64')),src.sources[src.portrait].sha256);
const result={icon,authorityReconstructed:true,offlineReconstructed:true,task:'BOSS-234-07',tag,runtimeSHA256:ctx.fp.runtimeSHA256,passed:true,fingerprint:ctx.fp,
  harnessSHA256:W.fileHash(__filename),verifiedFiles:Object.keys(ctx.inventory.files).length,archiveSHA256:src.archiveSHA256,
  verifiedSourceFiles:expected.length,shippedSourceFiles:expected.length-1,roles:ids,stableFromB7:stable,legacyPlaceholders:0};
const output=path.join(root,'reports/duke234','assets-'+tag+'.json');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(output,result.verifiedFiles,result.verifiedSourceFiles);
