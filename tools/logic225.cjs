'use strict';
// REL-225-02: replay both branches and exercise 5v5 and 1v1 with the actual two engines.
// node tools/logic225.cjs [.local/rel225/candidate.json] [optional-new-evidence-suffix]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const Module = require('node:module');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const {checkEngine} = require('./test-map216.cjs');
const fx = require('../art-source/fx222/patch.cjs');
const root = path.resolve(__dirname,'..');
const abs = f => path.resolve(root,f);
const read = f => fs.readFileSync(abs(f),'utf8');
const json = f => JSON.parse(read(f));
const hash = f => W.fileHash(abs(f));
const digest = x => W.sha(JSON.stringify(x));
const pointer = process.argv[2] || '.local/rel225/candidate.json';
const suffix = process.argv[3] || '';
assert(/^(?:[a-z0-9_-]{1,32})?$/i.test(suffix));
const output = 'reports/rel225/logic'+(suffix?'-'+suffix:'')+'.json';
const report = {schema:1,id:'REL-225-02',passed:false,runnerSHA256:hash(__filename),
  checkedAt:new Date().toISOString(),environment:'Node '+process.version+' on '+process.platform,
  limitations:['No network, host, audio playback, GPU timing or visual claims.',
    '5v5 uses 70 s of idle lane play, isolated tower hits and 12 s with ten bots. Neutral spawn timers only.',
    '1v1 simulates 37.5 s of normal waves and a separate tower response test.']};
const release = {version:'2.1.0',build:'ark-moba-release-2100'};
const frozen = {
  c16:['.local/crown216/c16.json','8f2acb5695cb02d42ffbd7f97f90323d2ce79b98fef99f9c2da70510c3e44b6f'],
  c17:['.local/crown216/c17.json','0597cce050df20b6ecbda235002af4d71bcd6d12b56f544565c7951b2f187081'],
  u11:['.local/ui221/u11.json','de8e7ef72af7411552c1580e3d6d06bdf0a94d250d21cb9db0070cc37edd7411'],
  l9:['.local/laterano216/l9.json','5d1d74f7ff5c9504128521c5a929da952513a52d77ad77c4ce9787a8d0e9f993'],
  l7:['.local/laterano216/l7.json','9968dd3e9cef913aa42d0935c04328fa5c51b43beece8819209930cae17a5417']
};

function load(tag) {
  const entry=json(tag?frozen[tag][0]:pointer);
  if(tag) {
    assert.equal(entry.tag,tag);
    assert.equal(entry.sourceSHA256,frozen[tag][1]);
  } else {
    assert.equal(entry.game,'.local/rel225/game');
    assert.equal(entry.source,'docs/releases/'+release.version+'-source.json');
    assert.equal(entry.version,release.version);
  }
  const ctx=W.context(root,entry),{meta,fp,inventory}=ctx;
  assert.deepEqual(fp,entry.fingerprint);
  assert.equal(meta.game,entry.game);
  if(!tag)W.verifyGame(abs(meta.game),ctx,{full:true});
  const file=f=>{
    const data=read(meta.game+'/'+f);
    assert.equal(W.sha(data),inventory.files[f]?.sha256,'On-disk source drift in '+meta.game+'/'+f);
    return data;
  };
  const runtime=file('assets/'+meta.runtime);
  const {bodyStart,bodyEnd}=browserCoreRange(runtime);
  const offline=runtime.slice(bodyStart,bodyEnd);
  return {...ctx,dir:abs(meta.game),file,runtime,offline};
}

function verifyInputs(ctx) {
  const inputs=ctx.meta.sourceBuildInputs;
  assert(inputs&&Object.keys(inputs).length,'Missing maintenance inputs');
  for(const [f,sha] of Object.entries(inputs))assert.equal(hash(f),sha,'Maintenance source drift '+f);
  return Object.keys(inputs).length;
}
function inherit(ui,l9,l7) {
  assert.deepEqual(W.context(root,l9.meta.inherited).fp,l7.fp);
  const lineage=[];
  let c=ui;
  for(const name of ['UI-224-u11','UI-223-u9','UI-221-u6','MAP-220-d3','PERF-218-l7']){
    assert.equal(c.entry.source,'docs/releases/'+name+'-source.json');
    lineage.push({name,sourceSHA256:c.entry.sourceSHA256,inputs:verifyInputs(c)});
    if(name!=='PERF-218-l7')c=W.context(root,c.meta.inherited);
  }
  assert.equal(c.entry.sourceSHA256,l7.entry.sourceSHA256);
  verifyInputs(l9);
  assert.equal(W.sha(fx.apply(l7.runtime)),l9.fp.runtimeSHA256);
  assert.equal(W.sha(fx.strip(l9.runtime)),l7.fp.runtimeSHA256);
  return lineage;
}

function replaceExactly(text,a,b,n) {
  assert.equal(text.split(a).length-1,n,'Unexpected count for '+a);
  return text.replaceAll(a,b);
}
function identity(text,before,after,server=false) {
  text=replaceExactly(text,before.build,after.build,server?1:4);
  text=replaceExactly(text,before.capability,after.capability,server?1:5);
  if(!server)text=replaceExactly(text,before.version,after.version,1);
  return text;
}
function verifyMerge(target,ui,l9,l7) {
  const {fp,meta,runtime}=target;
  const lineage=inherit(ui,l9,l7);
  const c16=load('c16'),c17=load('c17');
  assert.deepEqual(W.context(root,c17.meta.inherited).fp,c16.fp);
  verifyInputs(c17);
  assert.equal(W.sha(fx.apply(c16.runtime)),c17.fp.runtimeSHA256);
  assert.equal(W.sha(fx.strip(c17.runtime)),c16.fp.runtimeSHA256);
  assert.deepEqual(W.context(root,meta.inherited).fp,ui.fp);
  assert.deepEqual(meta.performanceSources.map(p=>W.context(root,p).fp),[l9.fp,c17.fp]);
  assert.deepEqual(meta.summonerIcons,ui.meta.summonerIcons);
  assert.equal(meta.menuSong,ui.meta.menuSong);
  assert.deepEqual(meta.mapArt,ui.meta.mapArt);
  assert.equal(meta.embeddedCoreSHA256,W.sha(target.offline));
  assert.equal(meta.build,release.build);
  assert.equal(fp.capability,'wall213-v1-'+fp.coreSHA256.slice(0,16)+'-'+fp.configSHA256.slice(0,16));
  const before="(isDuel?'laterano216':'verdant184')";
  const after="(valid('laterano216')?'laterano216':'verdant184')";
  const expected=replaceExactly(identity(fx.apply(ui.runtime),ui.meta,meta),before,after,1);
  assert.equal(W.sha(expected),fp.runtimeSHA256,'Unexpected changes beyond release identity, map default and PERF-222');
  const original=identity(replaceExactly(runtime,after,before,1),meta,ui.meta);
  assert.equal(W.sha(fx.strip(original)),ui.fp.runtimeSHA256,'Cannot restore UI-224 u11');
  const oldCfg=ui.file('lan-config.json');
  const nextCfg=replaceExactly(replaceExactly(oldCfg,ui.meta.build,meta.build,1),ui.meta.version,meta.version,1);
  assert.equal(W.sha(nextCfg),fp.configSHA256,'Battle configuration changed');
  assert.equal(W.sha(identity(ui.file('lan-server.cjs'),ui.meta,meta,true)),W.sha(target.file('lan-server.cjs')));
  for(const branch of [ui,l9,l7,c17]){
    for (const key of ['coreSHA256','mapSHA256','solidsSHA256'])assert.equal(fp[key],branch.fp[key],key);
    assert.equal(W.sha(target.offline),W.sha(branch.offline),'Client core changed');
  }
  const restFiles=c=>{
    const files={...c.inventory.files};
    for(const p of ['assets-manifest.json','moba_single.html','assets/'+c.meta.runtime,'assets/'+c.meta.bootstrap,
      'lan-config.json','lan-server.cjs'])delete files[p];
    return files;
  };
  const same=restFiles(target);
  assert.deepEqual(same,restFiles(ui),'Unexpected asset changes');
  const restManifest=c=>{
    const all=JSON.parse(c.file('assets-manifest.json'));
    delete all[c.meta.runtime];delete all[c.meta.bootstrap];
    return all;
  };
  const manifest=restManifest(target);
  assert.deepEqual(manifest,restManifest(ui));
  const audio=Object.keys(manifest).filter(f=>manifest[f].mime.startsWith('audio/')).sort();
  assert(audio.includes(ui.meta.menuSong));
  const rewire=s=>s.replaceAll(ui.meta.runtime,meta.runtime).replaceAll(ui.meta.bootstrap,meta.bootstrap);
  assert.equal(W.sha(rewire(ui.file('assets/'+ui.meta.bootstrap))),W.sha(target.bootstrap));
  const html=target.file('moba_single.html');
  assert.equal(html.match(/data-runtime-05="([^"]+)"/)?.[1],'assets/'+meta.runtime);
  assert(html.includes('<meta name="ark-release-version" content="'+release.version+'">'));
  assert(!html.includes('ark-preview')&&!html.includes('审核预览')&&!html.includes('未正式发布'));
  const oldHTML=rewire(ui.file('moba_single.html'));
  const title=replaceExactly(oldHTML,'<title>灰烬交汇 · PRTS 终端（本地审核预览，未正式发布）</title><meta name="ark-preview" content="MAP-216">',
    '<title>灰烬交汇 · PRTS 终端 2.1.0</title>',1);
  const expectedHTML=replaceExactly(replaceExactly(title,ui.meta.version,release.version,2),'RELEASE-213','RELEASE-2100',1);
  assert.equal(W.sha(html),W.sha(expectedHTML),'Unplanned HTML changes');
  const registry=JSON.parse(runtime.match(/const SUPPORT_ICONS=(\{[^;]+\});/)[1]);
  const keys=Object.keys(ui.meta.summonerIcons);
  assert.deepEqual(keys.sort(),['barrier','exhaust','flash','ghost','heal','ignite','smite']);
  for(const k of keys){
    const f=ui.meta.summonerIcons[k];
    assert.equal(registry[k],f);
    assert.equal(f,'assets/'+same[f].sha256+'.svg');
  }
  return {passed:true,uiLineage:lineage,performance:l9.entry.source,performanceSHA256:l9.entry.sourceSHA256,
    crownPerformance:c17.entry.source,crownPerformanceSHA256:c17.entry.sourceSHA256,
    exactRuntimeReplay:true,exactRuntimeStrip:true,fullInventoryVerified:true,maintenanceInputs:verifyInputs(target),
    inventoryFiles:Object.keys(target.inventory.files).length,identicalFiles:Object.keys(same).length,
    identicalAudioFiles:audio.length,summonerIcons:keys,menuSong:ui.meta.menuSong,
    offlineSHA256:W.sha(target.offline),serverCoreSHA256:W.sha(target.server),serverSHA256:W.sha(target.file('lan-server.cjs'))};
}

// Load just the upstream pure catalog and duel tests. The original programs' entrypoints
// assume a local preview pointer and would otherwise overwrite historical receipts.
function section(s,a,b) {
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
  assert(i>=0&&i===s.lastIndexOf(a)&&j>i,a);
  return s.slice(i,j);
}
function fixtures(target){
  const laterano=read('tools/test-laterano216.cjs'),duel=read('tools/test-duel220.cjs');
  const from=(s)=>section(s,'function block(text,head,tail)','function profile(bundle,map,query)');
  const five=vm.compileFunction(from(laterano)+'\nreturn catalog;',['W','assert','hash'])(W,assert,digest);
  const one=vm.compileFunction(from(duel)+section(duel,'function exercise(Core,map)','\ntry {')+
    '\nreturn {catalog,exercise};',['W','assert','hash','target'])(W,assert,digest,target);
  return {five,one};
}
function profiles(target,ui) {
  const tests=[...Object.values(target.cfg.maps17).map(e=>e.map),{id:'custom-rel225',layout185:true}];
  const make=c=>new Function('MAP','location','localStorage',
    section(c.runtime,'const MAP_ART184 = (() => {','function mapArt184()')+'\nreturn MAP_ART184;');
  const old=make(ui),next=make(target);
  const results=[];
  for(const map of tests){
    const call=(f,saved=null,url=null)=>f(map,{search:url?'?mapArt184='+url:''},{getItem:()=>saved});
    const before=call(old),after=call(next),ids=Object.keys(after.profiles);
    const selected=['prts-duel149h','sanctuary-forest-185'].includes(map.id)?'laterano216':'verdant184';
    assert.deepEqual(after.profiles,before.profiles);
    assert.equal(after.active,selected,map.id+' default');
    assert(after.profiles[after.active]?.description);
    assert.equal(call(next,'unknown','unknown').active,selected);
    for(const id of ids){
      assert.equal(call(next,id).active,id);
      assert.equal(call(next,'legacy183',id).active,id);
      assert.equal(call(next,id,'unknown').active,id);
    }
    results.push({id:map.id,active:selected,previousDefault:before.active,options:ids});
  }
  return results;
}
function engines(target,ui) {
  const {five,one}=fixtures(target);
  const first=five(target),second=one.catalog(target),{cfg}=target;
  assert.deepEqual(first.proof,five(ui).proof);
  assert.deepEqual(second.proof,one.catalog(ui).proof);
  assert.equal(first.proof.mapSHA256,target.fp.mapSHA256);
  assert.equal(first.proof.solidsSHA256,target.fp.solidsSHA256);
  assert.equal(second.proof.mapSHA256,ui.meta.mapArt.duelSHA256);
  assert.equal(second.proof.solidsSHA256,ui.meta.mapArt.duelSolidsSHA256);
  const duel=cfg.maps17['prts-duel149h'].map;
  assert.equal(cfg.solids.length,7887);
  assert.equal(duel.solids23.length,1170);
  const runs={};
  for(const [key,code] of [['server',target.server],['offline',target.offline]]) {
    const f=path.join(target.dir,key==='server'?'lan-core.cjs':'embedded-rel225.cjs');
    const mod=new Module(f);mod.filename=f;mod.paths=Module._nodeModulePaths(target.dir);mod._compile(code,f);
    const r={};
    checkEngine(mod.exports,cfg,key==='offline'?first.map:cfg.map,r);
    assert(r.passed&&r.natural.seconds===70&&r.bots.seconds===12&&r.bots.players.length===10);
    assert.equal(r.loadedMapSHA256,target.fp.mapSHA256);
    const d=one.exercise(mod.exports,key==='offline'?second.map:duel);
    assert(d.passed&&d.hits.length===2&&d.vision.length===2&&d.paths.length===4);
    assert.equal(d.loadedMapSHA256,second.proof.mapSHA256);
    runs[key]={five:r,duel:d};
    console.log(key,'5v5',r.natural.waves.length,'waves',r.paths.wallSamples,'wall probes, 1v1',d.minions,'minions',d.hits.length,'tower hits');
  }
  for(const k of ['loadedMapSHA256','paths','bases','towers','outerTowerHits'])
    assert.deepEqual(runs.server.five[k],runs.offline.five[k],k);
  for(const k of ['waves','clashes','firstSpawn'])
    assert.deepEqual(runs.server.five.natural[k],runs.offline.five.natural[k],k);
  assert.deepEqual(runs.server.duel,runs.offline.duel);
  return {passed:true,solidCounts:{five:cfg.solids.length,duel:duel.solids23.length},
    five:first.proof,duel:second.proof,runs};
}
function geometry(entry,mapArtId) {
  const f=abs('art-source/perf217/test.cjs');
  const tag='rel225-'+mapArtId;
  const mounted=abs(pointer);
  // The same bundle actually ships both renderers. Adapt just the geometry fixture's
  // renderer selector and label; geometry, Three and runtime still come from disk.
  const io={readFileSync(file,...args){
    if(file===mounted)return JSON.stringify({...entry,tag,mapArtId});
    return fs.readFileSync(file,...args);
  }};
  let result;
  vm.compileFunction(read(f),['require','__dirname','process','console'],{filename:f})(
    id=>id==='node:fs'?io:require(id),path.dirname(f),{argv:['node',f,mounted]},
    {log:s=>{assert(!result);result=JSON.parse(s);}});
  assert(result?.passed&&result.testedViews===19&&result.runtimeSHA256===entry.fingerprint.runtimeSHA256);
  return result;
}
function check(){
  report.pointerSHA256=hash(pointer);
  report.fixtures=Object.fromEntries(['tools/test-map216.cjs','tools/test-laterano216.cjs',
    'tools/test-duel220.cjs','art-source/perf217/test.cjs','tools/add-theresis.cjs'].map(f=>[f,hash(f)]));
  const target=load(),ui=load('u11'),l9=load('l9'),l7=load('l7');
  Object.assign(report,{game:target.meta.game,version:release.version,runtimeSHA256:target.fp.runtimeSHA256,
    fingerprint:target.fp,source:target.entry.source,sourceSHA256:target.entry.sourceSHA256});
  for(const c of [target,ui]){
    c.bootstrap=c.file('assets/'+c.meta.bootstrap);
    c.cfg=JSON.parse(c.file('lan-config.json'));
  }
  target.server=target.file('lan-core.cjs');
  report.integrity=verifyMerge(target,ui,l9,l7);
  report.profiles=profiles(target,ui);
  report.engines=engines(target,ui);
  report.geometry=['laterano216','crown216'].map(id=>geometry(target.entry,id));
  assert.equal(hash(pointer),report.pointerSHA256);
  assert.equal(hash(target.meta.game+'/assets/'+target.meta.runtime),target.fp.runtimeSHA256);
  report.passed=true;
}
if(require.main===module){
  assert(!fs.existsSync(abs(output)),'Choose an unused report suffix');
  try {check();}
  catch(e){report.error=e.stack;console.error(e.stack);process.exitCode=1;}
  finally {
    fs.mkdirSync(path.dirname(abs(output)),{recursive:true});
    fs.writeFileSync(abs(output),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify({passed:report.passed,path:output,sha256:hash(output)}));
  }
}

