'use strict';
// CPU-only integration checks. Does not write game, open a browser or start a server.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const layout=require('../art-source/verdant185/layout.cjs'),gates=require('./close-sanctuary-gaps.cjs');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x)),checks=[];
function pass(label,fn){fn();checks.push(label);}
function closure(source,name){const start=source.indexOf('const '+name+'=');assert(start>=0,name+' absent');const end=source.indexOf('})();',start);assert(end>start,name+' terminator absent');return source.slice(start,end+5);}
const legacy=layout.legacyMap(),oldHash=layout.helpers.digest(legacy),map=layout.build();
pass('Public map title matches the approved sanctuary ruins theme',()=>{assert.equal(map.name,'圣堂遗迹 · 5V5（扩展版）');assert(!map.rules17.includes('森林'));});
pass('Immutable legacy and deterministic expansion',()=>{assert.equal(layout.helpers.digest(legacy),oldHash);assert.deepEqual(layout.build(),map);assert.equal(map.halfX*2,294.4);assert.equal(map.halfZ*2,294.4);assert.equal(map.laneW,legacy.laneW);assert.equal(map.riverW,legacy.riverW);});
pass('Rigid interior walls, highgrounds and unchanged tower attributes',()=>{
  for(const w of map.walls23.filter(w=>w.layout185.rigid)){const old=legacy.walls23.find(v=>v.id===w.id),d=w.layout185.delta;assert.equal(w.height,old.height);assert.equal(w.points.length,old.points.length);w.points.forEach((p,i)=>{assert(Math.abs(p.x-old.points[i].x-d.x)<2e-8);assert(Math.abs(p.z-old.points[i].z-d.z)<2e-8);});}
  for(const a of map.layout185.baseAreas)assert(Math.abs(a.before-a.after)<1e-5);
  for(const key of ['towersA','towersE'])map[key].forEach((t,i)=>{for(const attr of ['range','hp','ad','armor','mr','baseADBefore170'])assert.equal(t[attr],legacy[key][i][attr]);});
});
pass('Road and river warp retain perpendicular widths',()=>{
  for(const [oldPath,newPath]of [...legacy.lanes.map((l,i)=>[l.points,map.lanes[i].points]),[legacy.river23,map.river23]])for(let i=0;i<oldPath.length-1;i++){
    const a=oldPath[i],b=oldPath[i+1],c=newPath[i],d=newPath[i+1],len=Math.hypot(b.x-a.x,b.z-a.z),newLen=Math.hypot(d.x-c.x,d.z-c.z);if(len<.001)continue;
    const p={x:(a.x+b.x)/2-(b.z-a.z)/len*.1,z:(a.z+b.z)/2+(b.x-a.x)/len*.1},hit=layout.helpers.nearest(p,oldPath);if(hit.index!==i)continue;
    const q=layout.helpers.warpRibbon(p,oldPath,newPath),offset=Math.abs((d.x-c.x)*(q.z-c.z)-(d.z-c.z)*(q.x-c.x))/newLen;assert(Math.abs(offset-.1)<2e-8);
  }
});
const html=read('game/moba_single.html');const runtimePath=html.match(/src="(assets\/runtime-05-[^"]+\.js)"/)[1];
const sources={runtime:read('game/'+runtimePath),editor:read('game/PRTS地图编辑器.html'),server:read('game/lan-server.cjs'),core:read('game/lan-core.cjs')};
const patched={};
for(const [kind,source]of Object.entries(sources)){
  const method='patch'+kind[0].toUpperCase()+kind.slice(1);patched[kind]=layout[method](source);
  pass(kind+' patch is idempotent and parses',()=>{assert.equal(layout[method](patched[kind]),patched[kind]);if(kind==='editor'){for(const m of patched[kind].matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);}else new vm.Script(patched[kind]);});
  pass(kind+' arena normalizer roundtrips new and old map IDs',()=>{const api=vm.runInNewContext(closure(patched[kind],'Arena160')+';Arena160');for(const m of [legacy,map]){const out=plain(api.normalize(m,m));assert.equal(out.id,'custom-'+m.id);assert.equal(out.sourceMapId157,m.id);assert.deepEqual(out.walls23,m.walls23);assert.deepEqual(out.solids23,m.solids23);assert.equal(out.halfX,m.halfX);}});
  if(kind!=='core')pass(kind+' editor source identification and normalization agree',()=>{
    const source=patched[kind],ids=source.match(/const MAP_STUDIO_IDS157=\[[^\]]+\];/)[0],isSR="function isSRReference157(raw){return raw?.reference28?.kind==='lol-sr-2024'||raw?.sourceMapId157===SR_ID157||raw?.id===SR_ID157||raw?.id==='custom-'+SR_ID157;}";
    const api=vm.runInNewContext("const SR_ID157='summoners-rift-14-1';"+isSR+ids+closure(source,'Arena160')+closure(source,'MapStudio157')+';MapStudio157');
    for(const m of [legacy,map]){assert.equal(api.source(m),m.id);const result=plain(api.normalize(m,m));assert.equal(result.id,'custom-'+m.id);assert.equal(api.source(result),m.id);assert.equal(result.halfX,m.halfX);assert.deepEqual(result.solids23,m.solids23);}
  });
}
pass('Catalog preserves old maps exactly and adds one new authoritative map',()=>{
  for(const [kind,name]of [['runtime','MAP_CATALOG17'],['editor','STUDIO_CATALOG157']]){const before=gates.binding(sources[kind],name).value,after=gates.binding(patched[kind],name).value,old=Array.isArray(after)?after.find(m=>m.id===layout.OLD_ID):after[layout.OLD_ID],oldBefore=Array.isArray(before)?before.find(m=>m.id===layout.OLD_ID):before[layout.OLD_ID];assert.deepEqual(old,oldBefore);const expanded=Array.isArray(after)?after.filter(m=>m.id===layout.ID):[after[layout.ID]];assert.equal(expanded.length,1);assert.deepEqual(expanded[0],map);}
});
pass('Server config new default, old selectable, repeat safe',()=>{const before=JSON.parse(read('game/lan-config.json')),after=layout.applyToConfig(before);assert.deepEqual(after.maps17[layout.OLD_ID],before.maps17[layout.OLD_ID]);assert.deepEqual(layout.applyToConfig(after),after);assert.equal(after.map.id,layout.ID);assert.deepEqual(after.solids,map.solids23);assert.deepEqual(after.maps17[layout.ID].map,map);});
pass('Offline first-launch default survives reload and old choice persists',()=>{
  const s=patched.runtime,start=s.indexOf('function savedMap17(){'),end=s.indexOf('let chosenMap17=',start),store=new Map(),location={search:''};
  const api=vm.runInNewContext(s.slice(start,end)+';savedMap17',{URLSearchParams,location,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}});
  assert.equal(api(),layout.ID);assert.equal(api(),layout.ID);store.set('ark-map17',layout.OLD_ID);assert.equal(api(),layout.OLD_ID);
});
pass('Existing tower damage preprocessing is idempotent for new map',()=>{
  const s=patched.runtime,start=s.indexOf('function boostTowerMap170('),end=s.indexOf('for(const map of ',start),boost=vm.runInNewContext(s.slice(start,end)+';boostTowerMap170'),m=plain(map);boost(m);boost(m);assert.deepEqual(m.towersA,map.towersA);assert.deepEqual(m.towersE,map.towersE);
});
pass('Read-only layout API recognizes official/custom 185 without geometry mutation',()=>{
  const window={},m=plain(map);vm.runInNewContext(read('art-source/verdant185/layout-runtime.js'),{window,MAP:m});assert.equal(window.MAP_LAYOUT185.inspect().width,294.4);assert(window.MAP_LAYOUT185.isExpanded());assert(window.MAP_LAYOUT185.isExpanded({...map,id:'custom-'+layout.ID}));assert(!window.MAP_LAYOUT185.isExpanded(legacy));assert.deepEqual(m,map);
});
console.log(JSON.stringify({passed:true,count:checks.length,checks,map:map.id,legacySHA256:oldHash,newSHA256:layout.helpers.digest(map)},null,2));
