'use strict';
// Authoritative geometry, not a client-side cosmetic switch. Every build starts
// from the immutable 256 WU snapshot so repeated integration cannot rescale it.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const gates = require('../../tools/close-sanctuary-gaps.cjs');
const OLD_ID = 'summoners-rift-14-1', ID = 'sanctuary-forest-185';
const FACTOR = 1.15, HALF = 147.2, SHIFT = 19.2;
const copy = x => JSON.parse(JSON.stringify(x));
const round = n => +n.toFixed(8);
const digest = x => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
const delta = (a, b) => ({ x: round(b.x - a.x), z: round(b.z - a.z) });
const shifted = (p, d) => ({ ...p, x: round(p.x + d.x), z: round(p.z + d.z) });
const baseTranslations = { A: { x: -SHIFT, z: -SHIFT }, E: { x: SHIFT, z: SHIFT } };
const baseTeam = p => p.x < -37 && p.z < -37 ? 'A' : p.x > 37 && p.z > 37 ? 'E' : null;
const movedPoint = p => baseTeam(p) ? shifted(p, baseTranslations[baseTeam(p)]) : ({ ...p, x: round(p.x * FACTOR), z: round(p.z * FACTOR) });
const center = points => ({ x: (Math.min(...points.map(p => p.x)) + Math.max(...points.map(p => p.x))) / 2,
  z: (Math.min(...points.map(p => p.z)) + Math.max(...points.map(p => p.z))) / 2 });
const area = points => Math.abs(points.reduce((n,p,i) => { const q=points[(i+1)%points.length];return n+p.x*q.z-q.x*p.z; },0)) / 2;
const length = points => points.slice(1).reduce((n,p,i) => n+Math.hypot(p.x-points[i].x,p.z-points[i].z),0);
function nearest(p, points) {
  let best;
  for (let i=0;i<points.length-1;i++) {
    const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(l2||1)));
    const q={x:a.x+t*dx,z:a.z+t*dz},d=Math.hypot(p.x-q.x,p.z-q.z);
    if(!best||d<best.distance)best={index:i,t,q,distance:d};
  }
  return best;
}
// Stretch only the centerline; retain the original perpendicular offset and
// endpoint extension. This also preserves the authored, nonuniform road edges.
function warpRibbon(p, oldPath, newPath) {
  const hit=nearest(p,oldPath),i=hit.index,a=oldPath[i],b=oldPath[i+1],c=newPath[i],d=newPath[i+1];
  const angle=Math.atan2(d.z-c.z,d.x-c.x)-Math.atan2(b.z-a.z,b.x-a.x),co=Math.cos(angle),si=Math.sin(angle);
  const x=p.x-hit.q.x,z=p.z-hit.q.z;
  return {...p,x:round(c.x+(d.x-c.x)*hit.t+x*co-z*si),z:round(c.z+(d.z-c.z)*hit.t+x*si+z*co)};
}
function polygonInside(p,ps){let yes=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;}
function wallTeam(w) {
  if(w.sanctuarySeal183)return w.team;
  const index=Number(String(w.id).split('-').pop());
  return index>=0&&index<=15?'A':index>=75&&index<=89?'E':null;
}
function perimeterPoint(p) {
  const team=baseTeam(p);if(team)return shifted(p,baseTranslations[team]);
  // Outer collision ribbons extend along their length, not through their depth.
  // Their perpendicular distances to the square frame stay identical.
  const x=Math.abs(p.x)>=100?p.x+Math.sign(p.x)*SHIFT:p.x*FACTOR;
  const z=Math.abs(p.z)>=100?p.z+Math.sign(p.z)*SHIFT:p.z*FACTOR;
  return {...p,x:round(x),z:round(z)};
}
function legacyMap(){const m=JSON.parse(fs.readFileSync(path.join(__dirname,'legacy-map184.json'),'utf8'));assert.equal(m.id,OLD_ID);assert.equal(m.halfX,128);assert.equal(m.halfZ,128);return m;}
// Runtime/editor catalogs store authored tower damage; the server snapshot has
// already applied the existing 1.7.0 bonus. Compare their normalized gameplay
// data without rewriting either old catalog.
function assertLegacy(map,label){const normalized=copy(map);for(const t of [...normalized.towersA,...normalized.towersE])if(!Number.isFinite(t.baseADBefore170)){t.baseADBefore170=Number(t.ad)||(t.inner?195:170);t.ad=Math.round(t.baseADBefore170*1.2);}assert.equal(digest(normalized),digest(legacyMap()),label+' legacy map differs from immutable baseline.');}

function build(source=legacyMap()) {
  assert.equal(source.id,OLD_ID,'Expansion must start from the preserved 256 WU map.');
  assert.equal(source.halfX,128);assert.equal(source.halfZ,128);
  const before=digest(source),m=copy(source),wallMoves=new Map();
  m.id=ID;m.sourceMapId157=ID;m.sourceMapId28=OLD_ID;m.name='圣堂遗迹 · 5V5（扩展版）';
  m.version='sanctuary-forest-1.8.5';m.brief17='扩展野区 · 白色圣城 · 5V5';m.rules17='5V5 · 三路 · 圣堂遗迹野区';
  m.half=m.halfX=m.halfZ=HALF;m.laneHalf=source.laneHalf===128?HALF:source.laneHalf;
  // Gameplay dimensions, structure statistics and actor sizes are unchanged.
  m.laneW=source.laneW;m.riverW=source.riverW;
  m.lanes=source.lanes.map(l=>({...copy(l),points:l.points.map(movedPoint)}));
  m.river23=source.river23.map(p=>({...p,x:round(p.x*FACTOR),z:round(p.z*FACTOR)}));
  const laneById=Object.fromEntries(source.lanes.map(l=>[l.id,l]));
  const newLaneById=Object.fromEntries(m.lanes.map(l=>[l.id,l]));
  const nearestLane=p=>source.lanes.reduce((a,b)=>nearest(p,a.points).distance<nearest(p,b.points).distance?a:b);
  const roadPoint=(p,lane)=>{const l=laneById[lane]||nearestLane(p);return warpRibbon(p,l.points,newLaneById[l.id].points);};
  const riverPoint=p=>warpRibbon(p,source.river23,m.river23);
  const objectives=source.objectives.map(movedPoint);
  m.walls23=source.walls23.map(w=>{
    const team=wallTeam(w),c=center(w.points),pit=source.pitEntrances163?.find(p=>p.wall===w.id);
    let d=team?baseTranslations[team]:delta(c,movedPoint(c));
    if(pit){const objective=source.objectives.reduce((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)<Math.hypot(b.x-c.x,b.z-c.z)?a:b);d=delta(objective,objectives[source.objectives.indexOf(objective)]);}
    const perimeter=['sr-wall-044','sr-wall-045'].includes(w.id),out=copy(w);
    out.points=w.points.map(p=>perimeter?perimeterPoint(p):shifted(p,d));
    if(out.centerline)out.centerline=out.centerline.map(p=>shifted(p,d));
    out.layout185={kind:perimeter?'perimeter':team?'highground':pit?'objective':'jungle',sourceId:w.id,delta:perimeter?null:copy(d),rigid:!perimeter};
    wallMoves.set(w.id,out.layout185);return out;
  });
  const fieldPoint=p=>{
    const team=baseTeam(p);if(team)return shifted(p,baseTranslations[team]);
    const owner=source.walls23.find(w=>!['sr-wall-044','sr-wall-045'].includes(w.id)&&polygonInside(p,w.points));
    return owner?shifted(p,wallMoves.get(owner.id).delta):movedPoint(p);
  };
  m.allyBase=shifted(source.allyBase,baseTranslations.A);m.enemyBase=shifted(source.enemyBase,baseTranslations.E);
  for(const key of ['towersA','towersE'])m[key]=source[key].map(p=>baseTeam(p)?movedPoint(p):roadPoint(p,p.lane));
  m.fountains28=source.fountains28.map(p=>shifted(p,baseTranslations[p.team]));
  m.landmarks28=source.landmarks28.map(fieldPoint);
  m.camps=source.camps.map(movedPoint);m.objectives=objectives;m.crabs=source.crabs.map(riverPoint);
  m.brushes=source.brushes.map(p=>{
    let q=fieldPoint(p);
    // Keep original grass footprint; attach riverbank/roadside grass to its bank.
    const r=nearest(p,source.river23),l=nearestLane(p);
    if(r.distance<source.riverW*.8)q=riverPoint(p);
    else if(nearest(p,l.points).distance<source.laneW*.8)q=roadPoint(p,l.id);
    const d=delta(p,q);return {...q,points28:p.points28?.map(v=>shifted(v,d))};
  });
  m.surfaces28=source.surfaces28.map(surface=>{
    const out=copy(surface);
    if(surface.kind==='base'){const team=center(surface.points).x<0?'A':'E';out.points=surface.points.map(p=>shifted(p,baseTranslations[team]));}
    else if(surface.kind==='river')out.points=surface.points.map(riverPoint);
    else if(surface.kind==='road'){
      const lane=source.lanes.reduce((best,l)=>{
        const score=surface.points.reduce((n,p)=>n+nearest(p,l.points).distance,0)/surface.points.length;
        return !best||score<best.score?{id:l.id,score}:best;
      },null).id;
      out.points=surface.points.map(p=>roadPoint(p,lane));out.layout185={lane,transverseScale:1};
    }else out.points=surface.points.map(fieldPoint);
    return out;
  });
  if(m.paving28){for(const key of ['underlay','tiles'])m.paving28[key]=source.paving28[key].map(tile=>{
    const points=tile.p.map(([x,z])=>({x,z})),c=center(points);
    let mapper;if(tile.g==='base')mapper=p=>shifted(p,baseTranslations[c.x<0?'A':'E']);
    else if(tile.g==='lane')mapper=p=>roadPoint(p);
    else {const targets=[...source.towersA,...source.towersE,source.allyBase,source.enemyBase,...source.landmarks28];const target=targets.reduce((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)<Math.hypot(b.x-c.x,b.z-c.z)?a:b);const q=baseTeam(target)?movedPoint(target):target.lane?roadPoint(target,target.lane):fieldPoint(target);const d=delta(target,q);mapper=p=>shifted(p,d);}
    return {...copy(tile),p:points.map(mapper).map(p=>[p.x,p.z])};
  });}
  for(const key of ['arenaDecor160','arenaDressing162','props'])m[key]=(source[key]||[]).map(fieldPoint);
  for(const key of ['pitEntrances163','pitWidenAgain163'])m[key]=(source[key]||[]).map(p=>{
    const d=wallMoves.get(p.wall)?.delta;if(!d)return copy(p);const out=copy(p);if(out.anchors)out.anchors=out.anchors.map(v=>shifted(v,d));return out;
  });
  m.solids23=gates.solidsForMap(m);m.solids149j=copy(m.solids23);
  m.layout185={version:1,id:ID,sourceId:OLD_ID,sourceMapSHA256:before,factor:FACTOR,half:HALF,
    baseTranslations:copy(baseTranslations),wallPolicy:'rigid-interior-groups-fixed-depth-perimeter',roadTransverseScale:1,riverTransverseScale:1,
    gameplayDimensionsUnchanged:true,generatedFromImmutableSnapshot:true,
    laneLengths:source.lanes.map(l=>({id:l.id,before:round(length(l.points)),after:round(length(newLaneById[l.id].points))})),
    baseAreas:source.surfaces28.filter(s=>s.kind==='base').map(s=>({id:s.id,before:round(area(s.points)),after:round(area(m.surfaces28.find(t=>t.id===s.id).points))})),
    pitEntrances:copy(m.pitEntrances163),counts:{walls:m.walls23.length,camps:m.camps.length,brushes:m.brushes.length,solids:m.solids23.length},
    anchors:{bases:[m.allyBase,m.enemyBase],fountains:copy(m.fountains28),camps:copy(m.camps),objectives:copy(m.objectives)}};
  assert.equal(digest(source),before,'Builder mutated source snapshot.');
  return m;
}

function applyToConfig(config){const result=copy(config),expanded=build();assert.deepEqual(result.maps17[OLD_ID].map,legacyMap(),'Live legacy map differs from saved 184 baseline.');result.maps17[ID]={map:expanded,solids:copy(expanded.solids23)};result.map=copy(expanded);result.solids=copy(expanded.solids23);return result;}
function replaceBinding(source,name,value){const span=gates.binding(source,name);return source.slice(0,span.start)+JSON.stringify(value)+source.slice(span.end);}
function patchCompatibility(source){
  const old="m.arena160=true;m.id='custom-'+id;m.sourceMapId157=id;";
  const fresh="m.arena160=true;const source185=(raw.sourceMapId157==='"+ID+"'||raw.id==='"+ID+"'||raw.id==='custom-"+ID+"')?'"+ID+"':id;m.id='custom-'+source185;m.sourceMapId157=source185;";
  source=source.split(old).join(fresh);
  source=source.replace(/const MAP_STUDIO_IDS157=\[([^\]]+)\];/g,(all,inside)=>inside.includes("'"+ID+"'")?all:"const MAP_STUDIO_IDS157=['"+ID+"',"+inside+"];" );
  for(const variable of ['id','requested']){const oldFilter='["summoners-rift-14-1","prts-duel149h"].includes('+variable+')';
  source=source.split(oldFilter).join('["'+ID+'","summoners-rift-14-1","prts-duel149h"].includes('+variable+')');}
  return source;
}
function patchRuntime(source){
  const span=gates.binding(source,'MAP_CATALOG17'),catalog=span.value;
  assertLegacy(catalog.find(m=>m.id===OLD_ID),'Runtime');
  source=replaceBinding(source,'MAP_CATALOG17',[build(),...catalog.filter(m=>m.id!==ID)]);
  source=patchCompatibility(source);
  const guard='/* VERDANT185_DEFAULT */';
  if(!source.includes(guard)){const anchor='function savedMap17(){';assert.equal(source.split(anchor).length,2);source=source.replace(anchor,anchor+guard+'try{if(!new URLSearchParams(location.search).has("map")&&!localStorage.getItem("ark-layout185-seen")){for(const key of ["ark-layout185-seen","ark-arena160-seen","ark-release28","ark-release23"])localStorage.setItem(key,"1");localStorage.setItem("ark-map17","'+ID+'");return "'+ID+'";}}catch{return "'+ID+'";}');}
  return source;
}
function patchServer(source){return patchCompatibility(source);}
function patchCore(source){return patchCompatibility(source);}
function patchEditor(source){
  const span=gates.binding(source,'STUDIO_CATALOG157');
  assertLegacy(span.value[OLD_ID],'Editor');
  source=replaceBinding(source,'STUDIO_CATALOG157',{[ID]:build(),...span.value,[ID]:build()});
  source=patchCompatibility(source);
  const opt='<option value="'+ID+'">圣堂遗迹 · 5V5（扩展版）</option>';
  source=source.replace(new RegExp('<option value="'+ID+'">[^<]*</option>','g'),opt);
  if(!source.includes(opt))source=source.replace(/<option value="summoners-rift-14-1">/g,opt+'<option value="summoners-rift-14-1">');
  const old="const source=raw=>isSRReference157(raw)?SR_ID157:MAP_STUDIO_IDS157.find(id=>id===(raw?.sourceMapId157||raw?.sourceMapId28||raw?.id))||null;";
  const fresh="const source=raw=>(raw?.sourceMapId157==='"+ID+"'||raw?.id==='"+ID+"'||raw?.id==='custom-"+ID+"')?'"+ID+"':isSRReference157(raw)?SR_ID157:MAP_STUDIO_IDS157.find(id=>id===(raw?.sourceMapId157||raw?.sourceMapId28||raw?.id))||null;";
  source=source.split(old).join(fresh);
  // The older SR-specific editor normalizer hardcodes the 256 map ID. Reuse
  // the same arena contract as offline and server so custom 185 maps roundtrip.
  const normalize='function normalize(raw,base){\n  if(isSRReference157(raw))return MapStudio25.normalize(raw,base);';
  const normalized='function normalize(raw,base){\n  if(Arena160.is(raw))return Arena160.normalize(raw,base);\n  if(isSRReference157(raw))return MapStudio25.normalize(raw,base);';
  if(!source.includes(normalized))source=source.split(normalize).join(normalized);
  return source;
}
module.exports={ID,OLD_ID,FACTOR,HALF,SHIFT,legacyMap,build,applyToConfig,patchRuntime,patchServer,patchCore,patchEditor,
  helpers:{copy,area,length,nearest,warpRibbon,polygonInside,digest},baseTranslations:copy(baseTranslations)};
