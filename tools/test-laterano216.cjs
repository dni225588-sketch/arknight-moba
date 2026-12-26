'use strict';
// MAP-216 | Read-only checks of the actual game trees and their two Match engines.
// node tools/test-laterano216.cjs --baseline   (no report, no candidate required)
// node tools/test-laterano216.cjs              (checks current.json and writes integrity.json)
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const {checkEngine} = require('./test-map216.cjs');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(f, 'utf8');
const json = f => JSON.parse(read(f));
const hash = obj => W.sha(JSON.stringify(obj));
const pointer = path.join(root, '.local/laterano216/current.json');
const baseline = {
  version:'2.0.13', source:'docs/releases/2.0.13-source.json', inventory:'docs/releases/2.0.13-files.json',
  sourceSHA256:'a345de4f23f961e83badba29a354ef2ed0b341268dc003828a1373e11a857545',
  inventorySHA256:'4b1d00e57673759fc4bb2bfd38938d03b3477997d08e4e16a7f1eb02ef94b94c'
};
const baselineOnly = process.argv.includes('--baseline');
const info = baselineOnly ? null : json(pointer);
if (info) assert.match(info.tag,/^l[1-9][0-9]*$/);
const report = {
  schema:1, id:'MAP-216', tag:info?.tag || 'baseline-only', passed:false,
  timestamp:new Date().toISOString(), environment:'Node.js '+process.version+' / '+process.platform+' / headless, no host',
  runnerSHA256:W.fileHash(__filename), fixtureSHA256:W.fileHash(require.resolve('./test-map216.cjs')),
  engines:{}, limitations:[
    'Headless verification of the catalog, settings and match logic. Separate browser checks are required for rendering.',
    'The 70-second match uses two idle players. Epic and river spawns are verified by their initial timers only.',
    'Six tower hits use observers repositioned after the opening gate. A separate ten-bot match runs for 12 seconds.'
  ]
};
function load(entry) {
  const ctx=W.context(root,entry), {meta}=ctx;
  if(entry.game) assert.equal(meta.game,entry.game);
  const dir=W.verifyGame(path.join(root,meta.game),ctx,{full:true});
  const file = f => read(path.join(dir,f));
  const runtime=file('assets/'+meta.runtime), bootstrap=file('assets/'+meta.bootstrap);
  const linked=file('moba_single.html').match(/data-runtime-05="([^"]+)"/)?.[1];
  assert.equal(linked,'assets/'+meta.runtime);
  const {bodyStart,bodyEnd}=browserCoreRange(runtime);
  const server=file('lan-core.cjs'), offline=runtime.slice(bodyStart,bodyEnd);
  const cfg=JSON.parse(file('lan-config.json'));
  return {...ctx,dir,file,runtime,bootstrap,server,offline,cfg};
}
function compile(dir,name,source) {
  const file=path.join(dir,name), mod=new Module(file);
  mod.filename=file; mod.paths=Module._nodeModulePaths(dir);
  mod._compile(source,file);
  assert.equal(typeof mod.exports.Match,'function');
  return mod.exports;
}
function block(text,head,tail) {
  const from=text.indexOf(head),to=text.indexOf(tail,from+head.length);
  assert(from>=0&&to>from&&from===text.lastIndexOf(head),'Unexpected runtime anchor '+head);
  return text.slice(from,to);
}
function catalog(bundle) {
  // The packed catalog is not the final client map. Apply its real inline alignment
  // and selection declarations, stopping before any local custom-map registrations.
  const row=bundle.bootstrap.match(/\{"id":"[^"]+","name":"MAP_CATALOG17","url":"[^"]+","bytes":\d+\}/)?.[0];
  assert(row,'Missing map catalog in linked bootstrap');
  const {url,id,bytes}=JSON.parse(row);
  assert.match(url,/^assets\/android-data1954-[a-f0-9]+\.json$/);
  const source=bundle.file(url);
  assert.equal(Buffer.byteLength(source),bytes);
  const inline=block(bundle.runtime,'const MAP_CATALOG17=','const MAP_CATALOG17_VISIBLE=');
  let used=0;
  const entries=new Function('globalThis',inline+'\nreturn MAP_CATALOG17;')({
    __ARK_DATA1954:{take:key=>{assert.equal(key,id);used++;return JSON.parse(source);}}
  });
  assert.equal(used,1);
  const map=entries.find(m=>m.id==='sanctuary-forest-185');
  assert(map?.layout185&&map.arena160);
  assert.equal(hash(map),hash(bundle.cfg.map),'Client and server sanctuary definitions differ');
  assert.equal(hash(map.solids23),hash(bundle.cfg.solids),'Client and server collision differ');
  return {map,proof:{url,packedSHA256:W.sha(source),inlineSHA256:W.sha(inline),catalogSHA256:hash(entries),
    loadedIds:entries.map(m=>m.id),mapSHA256:hash(map),solidsSHA256:hash(map.solids23)}};
}
function profile(bundle,map,query) {
  // Evaluate the shipped profile resolver in isolation. No DOM, storage writes or browser.
  const source=block(bundle.runtime,'const MAP_ART184 = (() => {','function mapArt184()');
  const make=new Function('MAP','location','localStorage',source+'\nreturn MAP_ART184;');
  const p=make(map,{search:query,href:'http://localhost/'+query},{getItem(){return null;}});
  return {active:p.active,isNew:p.isNew(),options:Object.keys(p.profiles)};
}
function check() {
  const base=load(baseline);
  assert.equal(base.meta.game,'.local/release213/game');
  if(info) {
    assert.equal(info.game,'.local/laterano216/'+info.tag+'/game');
    assert.equal(info.preview,true);assert.equal(info.formalRelease,false);
    assert.equal(info.mapArtId,'laterano216');
  }
  const target=info?load(info):base;
  Object.assign(report,{game:target.meta.game,runtimeSHA256:target.fp.runtimeSHA256,
    fingerprint:target.fp,source:target.entry.source,sourceSHA256:target.entry.sourceSHA256,
    baseline:{...baseline,fingerprint:base.fp},mapSHA256:target.fp.mapSHA256,solidsSHA256:target.fp.solidsSHA256});
  const excluded = b=>new Set(['moba_single.html','assets-manifest.json','assets/'+b.meta.runtime,'assets/'+b.meta.bootstrap]);
  const retained = b=>Object.fromEntries(Object.entries(b.inventory.files).filter(([f])=>!excluded(b).has(f)));
  assert.deepEqual(retained(target),retained(base),'Non-presentation inventory changed');
  for(const field of ['coreSHA256','configSHA256','mapSHA256','solidsSHA256','capability'])assert.equal(target.fp[field],base.fp[field],field);
  if(info){
    assert.notEqual(target.fp.runtimeSHA256,base.fp.runtimeSHA256,'No appearance changes');
    assert.equal(target.meta.mapArt?.parent,'sanctuary-forest-185');
    assert.equal(target.meta.mapArt?.layoutChanged,false);
    assert.deepEqual(target.fp,info.fingerprint);
    for(const [key,value] of Object.entries(info.critical))assert.equal(target.inventory.files[key]?.sha256,value,'pointer '+key);
  }
  assert.equal(W.sha(target.server),W.sha(base.server));
  assert.equal(W.sha(target.offline),W.sha(base.offline));
  report.integrity={baselineFiles:Object.keys(base.inventory.files).length,candidateFiles:Object.keys(target.inventory.files).length,
    identicalFiles:Object.keys(retained(target)).length,fullInventoryVerified:true,
    lanServerSHA256:W.sha(target.file('lan-server.cjs')),coreSHA256:W.sha(target.server),
    embeddedCoreSHA256:W.sha(target.offline),originalEmbeddedCoreSHA256:W.sha(base.offline),
    catalogIds:Object.keys(target.cfg.maps17),configSHA256:target.fp.configSHA256};
  const client=catalog(target);
  if(info)assert.deepEqual(client.proof,catalog(base).proof,'Original client catalog changed');
  report.client=client.proof;
  const {cfg}=target;
  assert.equal(hash(cfg.maps17[cfg.map.id].map),hash(cfg.map));
  assert.equal(hash(cfg.maps17[cfg.map.id].solids),hash(cfg.solids));
  report.geometry={id:cfg.map.id,wallCount:cfg.map.walls23.length,brushCount:cfg.map.brushes.length,
    solidsCount:cfg.solids.length,lanes:cfg.map.lanes.map(l=>l.id),towers:cfg.map.towersA.length+cfg.map.towersE.length};
  report.profiles={};
  for(const {map} of Object.values(cfg.maps17)){
    const before=profile(base,map,''), after=profile(target,map,'');
    const added=info&&map.id===cfg.map.id;
    assert.equal(after.active,before.active,'Default appearance changed on '+map.id);
    const expected=before.options.concat(added?['crown216','laterano216']:[]).sort();
    assert.deepEqual([...after.options].sort(),expected,'Appearance list '+map.id);
    for(const id of before.options)assert.equal(profile(target,map,'?mapArt184='+id).active,id);
    const selected=profile(target,map,'?mapArt184=laterano216');
    assert.equal(selected.active,added?'laterano216':before.active);
    if(added)assert(selected.isNew);
    assert.equal(profile(target,map,'?mapArt184=crown216').active,added?'crown216':before.active);
    report.profiles[map.id]={default:after.active,options:after.options,lateranoRequest:selected.active};
  }
  for(const [name,source,map] of [['server',target.server,cfg.map],['offline',target.offline,client.map]]){
    const engine=compile(target.dir,name==='server'?'lan-core.cjs':'embedded-laterano216.cjs',source);
    const result=report.engines[name]={passed:false};
    checkEngine(engine,cfg,map,result);
    assert.equal(result.loadedMapSHA256,target.fp.mapSHA256,'Match changed map '+name);
    console.log(name,'PASS',result.paths.lanes.length,'lane paths,',result.natural.waves.length,'waves,',
      result.outerTowerHits.length,'outer tower hits,',result.bots.players.length,'bots');
  }
  for(const key of ['loadedMapSHA256','paths','bases','towers','outerTowerHits'])assert.deepEqual(report.engines.server[key],report.engines.offline[key],key);
  for(const key of ['waves','clashes','firstSpawn'])assert.deepEqual(report.engines.server.natural[key],report.engines.offline.natural[key],key);
  if(info)assert.deepEqual(json(pointer),info,'Candidate changed during test');
  report.passed=true;
}
try{check();}
catch(error){report.failure=error.stack;console.error(error.stack);process.exitCode=1;}
finally{
  if(info) {
    const out=path.join(root,'reports/laterano216',info.tag,'integrity.json');
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({passed:report.passed,tag:info.tag,report:path.relative(root,out),sha256:W.fileHash(out)}));
  }else console.log(JSON.stringify({baselineOnly:true,passed:report.passed,geometry:report.geometry}));
}
