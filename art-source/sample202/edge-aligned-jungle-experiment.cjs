'use strict';
// Inject ONLY into an isolated in-memory client fixture; never writes runtime assets.
// The server fixture must use the candidate map generated from the same manifest.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root='D:/CodexBuild/ark-moba-sync197',game='D:/CodexBuild/ark-moba-grass199-native-20261109/game';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const prefix=process.env.EDGE_ALIGNED_VARIANT==='facilityplus061morph'?'edge-facility-plus061-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityplus061'?'edge-facility-plus061-candidate':process.env.EDGE_ALIGNED_VARIANT==='061grass'?'edge-061-grass-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitycombo'?'edge-facility-last6-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityfacade'?'edge-facility-last4-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitypave'?'edge-facility-last4-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitylast6'?'edge-facility-last6-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityroad'?'edge-facility-last4-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitylast5'?'edge-facility-last5-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityfloor'?'edge-facility-last4-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitylast4'?'edge-facility-last4-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitylast3'?'edge-facility-last3-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitylast2'?'edge-facility-last2-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitylast'?'edge-facility-last-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityends'?'edge-facility-ends-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityinward'?'edge-facility-inward-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilityopen'?'edge-facility-open-candidate':process.env.EDGE_ALIGNED_VARIANT==='facilitysafe'?'edge-facility-safe-candidate':process.env.EDGE_ALIGNED_VARIANT==='064'?'edge-064-candidate':process.env.EDGE_ALIGNED_VARIANT==='facility'?'edge-facility-candidate':process.env.EDGE_ALIGNED_VARIANT==='055'?'edge-055-candidate':['061','061grass'].includes(process.env.EDGE_ALIGNED_VARIANT)?'edge-061-candidate':process.env.EDGE_ALIGNED_VARIANT==='filtered'?'edge-filtered-candidate':process.env.EDGE_ALIGNED_VARIANT==='global'?'edge-global-candidate':process.env.EDGE_ALIGNED_VARIANT==='visible'?'edge-visible-candidate':process.env.EDGE_ALIGNED_VARIANT==='round2'?'edge-round2-candidate':process.env.EDGE_ALIGNED_VARIANT==='combined'?'edge-combined-candidate':'edge-aligned-jungle-candidate';
const manifest=read(path.join(root,'reports/sanctuary',prefix+'-manifest.json'));
const before=read(path.join(game,'lan-config.json')).maps17[manifest.mapId].map;
const after=read(path.join(root,'reports/sanctuary',prefix+'-map.json'));
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
assert.equal(sha(before),manifest.oldMapHash);assert.equal(sha(after),manifest.newMapHash);
const changes=Object.fromEntries(manifest.wallIds.map(id=>[id,{before:before.walls23.find(w=>w.id===id).points,after:after.walls23.find(w=>w.id===id).points}]));
function patchRuntime(source){
 const needle='const MAP_CATALOG17_VISIBLE=MAP_CATALOG17.filter';assert.equal(source.split(needle).length,2);
 // All walls are checked before mutation, so a stale or partially modified client cannot start silently.
 const injected=`\n;(()=>{const spec=${JSON.stringify(changes)};const id=${JSON.stringify(manifest.mapId)};const m=MAP_CATALOG17.find(x=>x.id===id);if(!m||!Array.isArray(m.walls23))throw new Error('aligned-map fixture: map not found');const pairs=Object.entries(spec).map(([id,p])=>{const w=m.walls23.find(x=>x.id===id);if(!w||JSON.stringify(w.points)!==JSON.stringify(p.before))throw new Error('aligned-map fixture: mismatched source wall '+id);return [w,p.after]});for(const [w,p] of pairs)w.points=p;const out=[],seen=new Set;for(const w of m.walls23){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);out.push({x,z,r:.22,sourceWall28:w.id});}}}}m.solids23=out;m.solids149j=out.map(o=>({...o}));window.__EDGE_ALIGNED_FIXTURE202={mapId:id,wallCount:pairs.length,solids:out.length,hash:${JSON.stringify(manifest.newMapHash)}};})();\n`;
 // Capture the actual patched map before boot so browser QA can compare every
 // byte against the authoritative server map; the isolated fixture owns this.
 const instrumented=injected.replace('})();\n','window.__EDGE_ALIGNED_FIXTURE202.actualMapJSON=JSON.stringify(m);})();\n');
 assert.notEqual(instrumented,injected);
 source=source.replace(needle,instrumented+needle);
 if(['facilityfloor','facilityroad','facilitypave','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
  const floor=read(path.join(root,'reports/sanctuary',process.env.EDGE_ALIGNED_VARIANT==='facilityplus061morph'?'edge-highground-road-plus061-rdp-candidate.json':process.env.EDGE_ALIGNED_VARIANT==='facilityfloor'?'edge-highground-floor-rdp-candidate.json':'edge-highground-road-rdp-candidate.json'));
  assert.equal(floor.mapHash,manifest.newMapHash);
  assert(floor.results.every(x=>x.selfIntersections===0&&x.maxOriginalVertexDeviation<=.65));
  const polygons=Object.fromEntries(floor.results.map(x=>[x.id,x.points]));
  const anchor='const points = surface.points.map(canonical), core = canonical(bases[team]);';
  assert.equal(source.split(anchor).length,2);
  source=source.replace(anchor,'const points = ('+JSON.stringify(polygons)+'[surface.id]||surface.points).map(canonical), core = canonical(bases[team]);');
  const cityAnchor="const core = team ? map.enemyBase : map.allyBase;\n    ctx.save(); path(surface.points); ctx.clip();";
  assert.equal(source.split(cityAnchor).length,2);
  source=source.replace(cityAnchor,"const core = team ? map.enemyBase : map.allyBase;\n    ctx.save(); path(("+JSON.stringify(polygons)+")[surface.id]||surface.points); ctx.clip();");
  const pavingAnchor='for (const surface of bases) {\n    for (const triangle of triangulate(surface.points)) {';
  assert.equal(source.split(pavingAnchor).length,2);
  source=source.replace(pavingAnchor,'for (const surface of bases) {\n    for (const triangle of triangulate(('+JSON.stringify(polygons)+')[surface.id]||surface.points)) {');
  if(['facilityroad','facilitypave','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
   const roadTriAnchor='for (const triangle of triangulate(surface.points)) {\n      const tb = cityBox188(triangle);';
   assert.equal(source.split(roadTriAnchor).length,2);
   source=source.replace(roadTriAnchor,'for (const triangle of triangulate(('+JSON.stringify(polygons)+')[surface.id]||surface.points)) {\n      const tb = cityBox188(triangle);');
   const roadClip="const lane = map.lanes.find(l => l.id === laneId); if (!lane) continue;\n    ctx.save(); path(surface.points); ctx.clip();";
   assert.equal(source.split(roadClip).length,2);
   source=source.replace(roadClip,"const lane = map.lanes.find(l => l.id === laneId); if (!lane) continue;\n    ctx.save(); path(("+JSON.stringify(polygons)+")[surface.id]||surface.points); ctx.clip();");
  }
  if(['facilitypave','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
   const p=read(path.join(root,process.env.EDGE_ALIGNED_VARIANT==='facilityplus061morph'?(process.env.EDGE_MORPH_TARGETED==='1'?'reports/sanctuary/edge-highground-paving-union-targeted-candidate.json':'reports/sanctuary/edge-highground-paving-union-morph-candidate.json'):'reports/sanctuary/edge-highground-paving-selective-candidate.json'));
   assert.equal(p.mapHash,manifest.newMapHash);
   if(process.env.EDGE_MORPH_TARGETED==='1'){
    const mask='for(const t of [...(MAP.paving28?.underlay||[]),...(MAP.paving28?.tiles||[])])poly(t.p.map(p=>({x:p[0],z:p[1]})),\'#ff0000\');';
    assert(source.includes(mask));source=source.replaceAll(mask,"for(const t of [..."+JSON.stringify(p.underlay)+",..."+JSON.stringify(p.tiles)+"])poly(t.p.map(p=>({x:p[0],z:p[1]})),'#ff0000');");
   }
   const anchor='const pavement=MAP.paving28;if(pavement?.enabled!==false)';assert.equal(source.split(anchor).length,2);
   source=source.replace(anchor,'const pavement={...MAP.paving28,underlay:'+JSON.stringify(p.underlay)+',tiles:'+JSON.stringify(p.tiles)+'};if(pavement?.enabled!==false)');
  }
  const groundAnchor="road.poly(arenaOutline161(s.points,.4),.021,arenaStoneColor163(s.kind==='base'?'#c1b79c':'#ac987a'))";
  assert.equal(source.split(groundAnchor).length,2);
  source=source.replace(groundAnchor,"road.poly(arenaOutline161(("+JSON.stringify(polygons)+")[s.id]||s.points,.4),.021,arenaStoneColor163(s.kind==='base'?'#c1b79c':'#ac987a'))");
 }
 if(['facilityinward','facilityends','facilitylast','facilitylast2','facilitylast3','facilitylast4','facilityfloor','facilitylast5','facilityroad','facilitylast6','facilitypave','facilityfacade','facilitycombo','facilityplus061','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
  // Keep authored/legacy facility seeds and pad heights tied to the original
  // wall footprint, even though collision uses the revised outline.
  const spec=Object.fromEntries(Object.entries(changes).map(([id,p])=>[id,p.before]));
  source=source.replace(instrumented,instrumented+'\nwindow.__EDGE_ORIGINAL_POINTS202='+JSON.stringify(spec)+';\n');
  const a='const ps=w.points||[],xs=ps.map(p=>p.x),zs=ps.map(p=>p.z)',b='let ps=w.points.map(p=>({x:p.x,z:p.z}));const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z)';assert.equal(source.split(a).length,2);assert.equal(source.split(b).length,2);
  source=source.replace(a,'const ps=window.__EDGE_ORIGINAL_POINTS202?.[w.id]||w.points||[],xs=ps.map(p=>p.x),zs=ps.map(p=>p.z)').replace(b,'let ps=(window.__EDGE_ORIGINAL_POINTS202?.[w.id]||w.points).map(p=>({x:p.x,z:p.z}));const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z)');
  // Reconstructed 026 has a narrow corner. Prevent newly overlapping piers;
  // restore the original left pier as close as possible, but only via the
  // normal full-vertex-in-wall and pad-clearance gate used for native assets.
  const place='function place(m, t, role) {\n      if (!fitBounds(m, t)) return false;',end='    report.walls.push({ id: w.id, foundation, closedFootprint: true, originalPoints: ps.length,';
  assert.equal(source.split(place).length,2);assert.equal(source.split(end).length,2);
  source=source.replace(place,"function place(m, t, role) {\n      if(w.id==='sr-wall-026'&&role==='corner-buttress'&&localInstances.some(q=>q.role==='corner-buttress'&&Math.hypot(q.transform.x-t.x,q.transform.z-t.z)<2.2))return false;\n      if (!fitBounds(m, t)) return false;");
  if(['facilityfacade','facilitycombo','facilityplus061','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
   const localGuard="      if (!fitBounds(m, t)) return false;";
   assert.equal(source.split(localGuard).length,2);
   source=source.replace(localGuard,"      if(w.id==='sr-wall-039'&&role==='wall-bay'&&t.x>-41&&t.x<-39.5&&t.z<-18&&t.z>-25){for(const dx of [-.3]){const candidate={...t,x:t.x+dx};if(fitBounds(m,candidate)){t=candidate;break;}}}\n"+localGuard);
  }
  if(['facilitylast','facilitylast2','facilitylast3','facilitylast4','facilityfloor','facilitylast5','facilityroad','facilitylast6','facilitypave','facilityfacade','facilitycombo','facilityplus061','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
   const localGuard="      if (!fitBounds(m, t)) return false;";
   assert.equal(source.split(localGuard).length,2);
   source=source.replace(localGuard,"      if(w.id==='sr-wall-064'&&role==='corner-buttress'&&Math.hypot(t.x+63.65294,t.z-93.08682)<.08)return false;\n"+localGuard);
  }
  source=source.replace(end,`    if(w.id==='sr-wall-026'){
      const origin={x:50.937180536018516,z:-108.56344081036347};
      if(!localInstances.some(q=>q.role==='corner-buttress'&&Math.hypot(q.transform.x-origin.x,q.transform.z-origin.z)<2)){
        const offsets=[];for(let dx=-1.5;dx<=1.5;dx+=.25)for(let dz=-1.5;dz<=1.5;dz+=.25)offsets.push({dx,dz});offsets.sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz));
        let placed=false;for(const scale of [.72,.60,.48]){for(const v of offsets){if(place(PILLAR_A,{x:origin.x+v.dx,z:origin.z+v.dz,y:foundation-.02,yaw:-Math.PI/2,sx:scale,sy:3.45/PILLAR_A.bounds.size[1],sz:scale},'corner-buttress')){placed=true;break;}}if(placed)break;}
      }
    }
`+end);
 }
 if(['061','061grass','facilityplus061','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)){
  // The normal 061 inset can escape its new concave collision boundary. Build
  // its body from the actual collision polygon instead; keep strict probing.
  const anchor='if (!validCore(core)) core = forestInset185(ps, .85);';assert.equal(source.split(anchor).length,2);
  if(process.env.EDGE_061_CLIPPED_CORE==='1'){
   const fixed=read(path.join(root,'reports/sanctuary',['facilityplus061','facilityplus061morph'].includes(process.env.EDGE_ALIGNED_VARIANT)?'edge-facility-plus061-core-inset-plan.json':process.env.EDGE_ALIGNED_VARIANT==='061grass'?'edge-061-grass-core-inset-plan.json':'edge-061-core-inset-plan.json'));
   assert.equal(fixed.mapHash,manifest.newMapHash);
   source=source.replace(anchor,anchor+"\n    if(w.id==='sr-wall-061')core="+JSON.stringify(fixed.points)+";");
  }else source=source.replace(anchor,anchor+"\n    if(w.id==='sr-wall-061')core=forestInset185(ps,.35);");
  // This compact island cannot fit standard 0.94-wide source wall pieces;
  // use their original geometry/UV at a slimmer depth, still subjected to the
  // existing full-vertex containment and facility-pad exclusion checks.
  const panel='sz = .94 / m.bounds.size[2];';assert.equal(source.split(panel).length,2);
  source=source.replace(panel,"sz = (w.id==='sr-wall-061' ? .38 : .94) / m.bounds.size[2];");
  if(process.env.EDGE_061_MOVE_FACADE==='1'){
   const guard='function place(m, t, role) {\n      if (!fitBounds(m, t)) return false;';assert.equal(source.split(guard).length,2);
   source=source.replace(guard,"function place(m, t, role) {\n      if(w.id==='sr-wall-061'&&role==='wall-bay'){for(const d of [.3,.2,.1]){const candidate={...t,x:t.x+Math.sin(t.yaw)*d,z:t.z-Math.cos(t.yaw)*d};if(fitBounds(m,candidate)){t=candidate;break;}}}\n      if (!fitBounds(m, t)) return false;");
  }
  if(process.env.EDGE_061_MORE_FACADE==='1'){
   const gate="if (fitBounds(m, t)) {\n            done = place(m, t, 'wall-bay');";assert.equal(source.split(gate).length,2);
   source=source.replace(gate,"if (w.id==='sr-wall-061' || fitBounds(m, t)) {\n            done = place(m, t, 'wall-bay');");
   const guard='function place(m, t, role) {\n      if (!fitBounds(m, t)) return false;';assert.equal(source.split(guard).length,2);
   source=source.replace(guard,"function place(m, t, role) {\n      if(w.id==='sr-wall-061'&&role==='wall-bay'){let selected=null;for(const scale of [1,.85,.7,.55]){const candidate={...t,sx:t.sx*scale,sz:t.sz*.75};if(fitBounds(m,candidate)){selected=candidate;break;}}if(selected)t=selected;}\n      if (!fitBounds(m, t)) return false;");
  }
  if(process.env.EDGE_061_CUSTOM_PANEL==='1'){
   const marker='    report.walls.push({ id: w.id, foundation, closedFootprint: true, originalPoints: ps.length,';
   assert.equal(source.split(marker).length,2);
   source=source.replace(marker,"    if(w.id==='sr-wall-061'){for(const p of [[-116.9,112.8,-Math.PI/4,2],[-115.483,111.383,-Math.PI/4,2],[-115.2,114.6,Math.PI/4,2],[-113.783,116.017,Math.PI/4,2],[-117.5,114.3,Math.PI/2,1],[-113.2,118.75,Math.PI/2,1]])place(WALL_B,{x:p[0],z:p[1],y:foundation-.025,yaw:p[2],sx:p[3]/WALL_B.bounds.size[0],sy:2.86/WALL_B.bounds.size[1],sz:.38/WALL_B.bounds.size[2]},'wall-bay-custom');}\n"+marker);
  }
  if(process.env.EDGE_061_DENSE_PANELS==='1'){
   const threshold='if (len < 2.15) continue;';assert.equal(source.split(threshold).length,2);
   source=source.replace(threshold,"if (len < (w.id==='sr-wall-061' ? 1.0 : 2.15)) continue;");
   const size='Math.max(1.2, step + .025) / m.bounds.size[0]';assert.equal(source.split(size).length,2);
   source=source.replace(size,"Math.max(w.id==='sr-wall-061' ? .55 : 1.2, step + .025) / m.bounds.size[0]");
  }
 }
 return source;
}
module.exports={patchRuntime};
