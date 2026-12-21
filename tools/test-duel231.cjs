'use strict';
// MAP-231 | Exercise the two original simulation engines without running a server.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'),tag=process.argv[2]||'s2';
assert(/^(s[1-9][0-9]*)$/.test(tag));
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),hash=v=>W.sha(JSON.stringify(v));
const target=load(json(path.join(root,'.local/duel231',tag+'.json')));
const base=load(target.meta.inherited),id='prts-duel149h';
const report={schema:1,id:'MAP-231',passed:false,fingerprint:target.fp,tag:target.entry.tag,
  environment:'Node '+process.version+' / local deterministic fixtures without a host',runnerSHA256:W.fileHash(__filename),engines:{}};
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
  const map=entries.find(m=>m.id==='prts-duel149h');
  assert(map?.duel149h&&map.teamSize===1);
  // The duel was authored before the terrace and tower updates. Run the exact
  // late client migrations, in order, before comparing the resulting map.
  const parts=[
    ['function widenFountains165(map)','function fountainSlots165('],
    ['function fountainOutline166(f)','function installFountainRule'],
    ['function boostTowerMap170(map)','for(const map of [...MAP_CATALOG17,MAP,MAP_DEFAULT])boostTowerMap170']
  ].map(([start,end])=>{
    const pos=bundle.runtime.lastIndexOf(start),last=bundle.runtime.indexOf(end,pos);
    assert(pos>=0&&last>pos&&last-pos<4800,start);return bundle.runtime.slice(pos,last);
  }).join('\n');
  const migrate=new Function('map',parts+'\nwidenFountains165(map);upgradeFountains166(map);boostTowerMap170(map);');
  migrate(map);
  assert.equal(hash(map),hash(bundle.cfg.maps17[map.id].map),'Client and server duel definitions differ');
  assert.equal(hash(map.solids23),hash(bundle.cfg.maps17[map.id].solids),'Client and server collision differ');
  return {map,proof:{url,migrationSHA256:W.sha(parts),packedSHA256:W.sha(source),inlineSHA256:W.sha(inline),catalogSHA256:hash(entries),
    loadedIds:entries.map(m=>m.id),mapSHA256:hash(map),solidsSHA256:hash(map.solids23)}};
}
function profile(bundle,map,query) {
  // Evaluate the shipped profile resolver in isolation. No DOM, storage writes or browser.
  const source=block(bundle.runtime,'const MAP_ART184 = (() => {','function mapArt184()');
  const make=new Function('MAP','location','localStorage',source+'\nreturn MAP_ART184;');
  const p=make(map,{search:query,href:'http://localhost/'+query},{getItem(){return null;}});
  return {active:p.active,isNew:p.isNew(),options:Object.keys(p.profiles)};
}

function exercise(Core,map){
  const teams=['A','E'],dt=.05;
  const make=()=>new Core.Match({...target.cfg,map:structuredClone(map),solids:structuredClone(map.solids23)},
    teams.map(team=>({id:'observer'+team,hero:'chen',team,bot:false})),{fillAI:false});
  const m=make();
  assert.equal(m.teamSize149h,1);assert.equal(m.players.length,2);assert.equal(hash(m.map),hash(map));
  assert.equal(map.lanes.length,1);assert.equal(map.lanes[0].id,'mid');
  assert.equal(map.brushes.length,2);assert.equal(map.walls23.length,8);assert.equal(map.solids23.length,1170);
  assert.equal(m.units.filter(u=>u.kind==='tower').length,2);
  const center={x:0,z:0},nav=m.nav;
  const paths=[],vision=[];
  for(const p of [...map.brushes,...map.fountains28]){
    assert(nav.walkClear24(p.x,p.z),p.id||p.team);
    const way=nav.path(center,p);
    // The single-lane navigator returns grid cell centers. Require its exact
    // destination cell, then check the final segment to the requested point.
    assert(way?.length);
    assert.deepEqual(way.at(-1),nav.point(nav.cell(p)));
    assert(nav.walkLine24(way.at(-1),p));
    for(const node of way)assert(nav.walkClear24(node.x,node.z));
    if(p.id)assert(Core.BRUSH9.contains(p,way.at(-1)));
    paths.push({to:p.id||p.team,steps:way.length,destinationCell:nav.cell(p)});
  }
  for(const b of map.brushes){
    const unit={x:b.x,z:b.z,team:'E',kind:'hero'};
    assert.equal(Core.BRUSH9.at(map,unit).id,b.id);
    const visible=p=>Core.BRUSH9.visible(map,'A',unit,[{...p,r:30}],6);
    assert.equal(visible(center),false);assert.equal(visible(unit),true);
    vision.push({id:b.id,outside:false,inside:true});
  }
  for(const w of map.walls23.filter(w=>w.id.startsWith('duel-wing'))){
    const x=w.points.reduce((n,p)=>n+p.x,0)/4,z=w.points.reduce((n,p)=>n+p.z,0)/4;
    assert(!nav.walkClear24(x,z),w.id+' collision missing');
  }
  const ids=new Map(),clashes=new Set();let firstClash;
  for(let i=0;i<750;i++){
    m.tick(dt);
    for(const a of m.units)if(a.kind==='minion'&&a.alive){
      assert.equal(a.lane,'mid');assert(nav.walkClear24(a.x,a.z));
      if(!ids.has(a.id)){
        assert.deepEqual(a.route.map(p=>[p.x,p.z]),(a.team==='A'?map.lanes[0].points:[...map.lanes[0].points].reverse()).map(p=>[p.x,p.z]));
        ids.set(a.id,a.team);
      }
    }
    for(const e of m.events)if(e.type==='hit'&&ids.has(e.from)&&ids.has(e.to)&&ids.get(e.from)!==ids.get(e.to)){
      firstClash??=m.t;clashes.add(ids.get(e.from));
    }
  }
  assert.equal(clashes.size,2,'both sides must engage');
  // Isolated tower test. After normal spawn protection, move idle observers
  // into range and wait for the unmodified tower logic to attack.
  const t=make();
  for(let i=0;i<102;i++)t.tick(dt);
  const pairs=teams.map(team=>{
    const tower=t.units.find(u=>u.kind==='tower'&&u.team===team),victim=t.players.find(p=>p.team!==team);
    const angle=Math.atan2(-tower.z,-tower.x);
    Object.assign(victim,{x:tower.x+7*Math.cos(angle),z:tower.z+7*Math.sin(angle)});
    assert(t.structureTargetValid154(tower,victim));
    return {tower,victim,hp:victim.hp};
  });
  for(let i=0;i<10;i++)t.tick(dt);
  const hits=pairs.map(({tower,victim,hp})=>{
    const hit=t.events.find(e=>e.type==='structureHit154'&&e.from===tower.id&&e.to===victim.id);
    assert(hit&&victim.hp<hp,'Missing tower response '+tower.id);
    return {team:tower.team,tower:tower.id,damage:hp-victim.hp};
  });
  return {loadedMapSHA256:hash(m.map),paths,vision,minions:ids.size,firstClash,hits,passed:true};
}
try {
  assert.equal(base.meta.game,'.local/aim229/b4/game');
  for(const key of ['server','offline'])assert(target[key]===base[key],key);
  const client=catalog(target);assert.deepEqual(client.proof,catalog(base).proof);
  assert.equal(target.fp.configSHA256,base.fp.configSHA256);
  assert.equal(target.fp.mapSHA256,base.fp.mapSHA256);
  assert.equal(target.fp.solidsSHA256,base.fp.solidsSHA256);
  const map=target.cfg.maps17[id].map;
  assert.equal(hash(map),target.meta.mapArt.duelSHA256);
  assert.equal(hash(map.solids23),target.meta.mapArt.duelSolidsSHA256);
  report.client=client.proof;
  report.configSHA256=target.fp.configSHA256;
  report.fullInventoryVerified=true;
  for(const [source,digest] of Object.entries(target.meta.sourceBuildInputs))assert.equal(W.fileHash(path.join(root,source)),digest,source);
  for(const {map:m} of Object.values(target.cfg.maps17)){
    if(m.id===id){
      assert.equal(profile(target,m,'').active,'sanguine231');
      assert.equal(profile(target,m,'?mapArt184=laterano216').active,'laterano216');
      assert.equal(profile(target,m,'?mapArt184=legacy183').active,'legacy183');
    }else for(const query of ['','?mapArt184=sanguine231','?mapArt184=laterano216','?mapArt184=crown216','?mapArt184=legacy183']){
      assert.deepEqual(profile(target,m,query),profile(base,m,query));
    }
  }
  for(const key of ['server','offline']){
    const Core=compile(target.dir,key==='server'?'lan-core.cjs':'embedded-duel231.cjs',target[key]);
    const r=exercise(Core,key==='server'?map:client.map);
    report.engines[key]={...r,sha256:W.sha(target[key])};
    console.log(key,r.minions,r.firstClash,r.hits);
  }
  report.passed=true;
} catch(e){report.error=e.stack;throw e}
finally{
  const out=path.join(root,'reports/duel231',target.entry.tag);fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
}
