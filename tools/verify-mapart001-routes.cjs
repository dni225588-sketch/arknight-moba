'use strict';
const fs=require('node:fs'), path=require('node:path'), Module=require('node:module'), assert=require('node:assert/strict');
const W=require('./workflow.cjs'), {browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'), tag=process.argv[2]||'b1';assert(/^b[1-9]\d*$/.test(tag));
const read=file=>fs.readFileSync(path.join(root,file),'utf8'), json=file=>JSON.parse(read(file));
const source='docs/releases/MAP-ART-001-'+tag+'-source.json', meta=json(source), base=json(meta.inherited.source);
const newText=read(meta.game+'/assets/'+meta.runtime), oldText=read(base.game+'/assets/'+base.runtime);
assert.equal(W.sha(newText),meta.runtimeSHA256);assert.equal(W.sha(oldText),base.runtimeSHA256);
function embedded(text){const range=browserCoreRange(text);return text.slice(range.bodyStart,range.bodyEnd);}
assert.equal(embedded(newText),embedded(oldText));assert.equal(read(meta.game+'/lan-core.cjs'),read(base.game+'/lan-core.cjs'));
const config=json(meta.game+'/lan-config.json');assert.equal(meta.configSHA256,base.configSHA256);assert.equal(W.sha(read(meta.game+'/lan-config.json')),base.configSHA256);
const file=path.join(root,meta.game,'embedded-art-test.cjs'), mod=new Module(file);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));mod._compile(embedded(newText),file);
const engines={embedded:mod.exports,server:require(path.join(root,meta.game,'lan-core.cjs'))},routes=[],seals=[];
const coord=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
for(const [engine,core] of Object.entries(engines)){
  const match=new core.Match(structuredClone(config),[{id:'ally',hero:'chen',team:'A'},{id:'enemy',hero:'chen',team:'E'}],{fillAI:false});
  const map=match.map, nav=match.nav;assert.equal(map.id,'sanctuary-forest-185');
  for(const lane of map.lanes) for(const fountain of map.fountains28){
    const ps=fountain.team==='A'?lane.points:lane.points.slice().reverse();
    const target=ps[Math.min(2,ps.length-1)], start=nav.resolve(fountain.x,fountain.z), end=nav.resolve(target.x,target.z);
    const points=nav.path(start,end);assert(points.length>0&&coord(points.at(-1),end)<.001);
    let prev=start;for(const p of points){assert(nav.walkLine24(prev,p),engine+lane.id);prev=p;}
    routes.push({engine,lane:lane.id,from:fountain.team,points:points.length});
  }
  for(const wall of map.walls23.filter(w=>w.sanctuarySeal183)){
    let samples=0;
    wall.points.forEach((p,index)=>{const q=wall.points[(index+1)%wall.points.length],n=Math.max(1,Math.ceil(coord(p,q)/.25));
      for(let i=0;i<=n;i++){assert(!nav.walkClear24(p.x+(q.x-p.x)*i/n,p.z+(q.z-p.z)*i/n));samples++;}
    });
    seals.push({engine,wall:wall.id,samples});
  }
}
assert.equal(routes.length,12);assert.equal(seals.length,8);
const report={schema:1,passed:true,runtimeSHA256:meta.runtimeSHA256,fingerprint:W.fingerprint(meta),parentRuntimeSHA256:base.runtimeSHA256,
  source,identicalEmbeddedSHA256:W.sha(embedded(newText)),identicalServerSHA256:base.coreSHA256,identicalConfigSHA256:base.configSHA256,
  retainedMapDefinitions:Object.keys(config.maps17),mapSHA256:meta.mapSHA256,solidsSHA256:meta.solidsSHA256,routes,seals,
  limitations:['Logical path and barrier sampling, not a manual movement test on each device or a proof that only three routes exist.']};
fs.writeFileSync(path.join(root,'reports/mapart001/routes-'+tag+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:true,routes:routes.length,seals:seals.length}));
