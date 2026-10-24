'use strict';
// Four authoritative side-gate seals. Pure transforms are exported for the
// root-owned runtime integration; this CLI never writes runtime assets.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ID = 'summoners-rift-14-1';
const PREFIX = 'sanctuary-gate-seal183-';
const copy = value => JSON.parse(JSON.stringify(value));
const rectangle = (x0, x1, z0, z1) => [{ x:x0,z:z0 },{ x:x1,z:z0 },{ x:x1,z:z1 },{ x:x0,z:z1 }];
const plan = [
  ['a-east','A',[-45.6,-43.6,-85.3,-77.0],[[-44.6,-85.3],[-44.6,-77.0]],['sr-wall-015','sr-wall-013']],
  ['a-north','A',[-83.6,-75.3,-46.5,-44.5],[[-83.6,-45.5],[-75.3,-45.5]],['sr-wall-004','sr-wall-008']],
  ['e-west','E',[46.1,48.1,76.7,85.3],[[47.1,76.7],[47.1,85.3]],['sr-wall-076','sr-wall-075']],
  ['e-south','E',[76.25,85.8,43.7,45.7],[[76.25,44.7],[85.8,44.7]],['sr-wall-081','sr-wall-085']]
];
const SEALS = plan.map(([suffix,team,bounds,line,joins]) => ({
  id:PREFIX+suffix, points:rectangle(...bounds), height:2.6,
  collision:true, blocking28:true, sanctuarySeal183:true, team,
  centerline:line.map(([x,z])=>({x,z})), thickness:2,
  joins183:joins, style183:'white-courtyard-wall'
}));
const sealIds = new Set(SEALS.map(w=>w.id));

// Same perimeter sampling contract as Arena160.solids, shared by game/editor.
function solidsForMap(map) {
  const out=[],seen=new Set();
  for(const w of map.walls23||[]){
    if(w.collision===false||w.blocking28===false)continue;
    for(let i=0;i<w.points.length;i++){
      const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));
      for(let j=0;j<n;j++){
        const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),key=x+','+z;
        if(!seen.has(key)){seen.add(key);out.push({x,z,r:.22,sourceWall28:w.id});}
      }
    }
  }
  return out;
}

function transformMap(value, add) {
  const map=copy(value);
  assert.equal(map.id,ID,'Only the built-in 5v5 map may be changed');
  assert(Array.isArray(map.walls23),'Expected authoritative polygon walls');
  const previous=map.walls23.filter(w=>String(w.id||'').startsWith(PREFIX));
  assert(previous.every(w=>sealIds.has(w.id)),'Unknown future sanctuary seal must not be overwritten');
  map.walls23=map.walls23.filter(w=>!sealIds.has(w.id));
  if(add)map.walls23.push(...copy(SEALS));
  map.solids23=solidsForMap(map);
  map.solids149j=copy(map.solids23);
  return map;
}
const applyToMap=map=>transformMap(map,true);
const stripFromMap=map=>transformMap(map,false);

function transformConfig(value, add) {
  const config=copy(value),entry=config.maps17?.[ID];
  assert(entry?.map,'Expected built-in arena config');
  entry.map=transformMap(entry.map,add);entry.solids=copy(entry.map.solids23);
  if(config.map?.id===ID){config.map=transformMap(config.map,add);config.solids=copy(config.map.solids23);}
  return config;
}
const applyToConfig=config=>transformConfig(config,true);
const stripFromConfig=config=>transformConfig(config,false);

function binding(source,name) {
  const anchor='const '+name+'=';
  assert.equal(source.split(anchor).length,2,'Expected one '+name+' JSON binding');
  let start=source.indexOf(anchor)+anchor.length;
  while(/\s/.test(source[start]||''))start++;
  assert(['[','{'].includes(source[start]),name+' is not a JSON container');
  let depth=0,quoted=false,escape=false,end=-1;
  for(let i=start;i<source.length;i++){
    const c=source[i];
    if(quoted){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quoted=false;continue;}
    if(c==='"'){quoted=true;continue;}
    if(c==='['||c==='{')depth++;
    else if(c===']'||c==='}'){
      depth--;if(depth===0){end=i+1;break;}
    }
  }
  assert(end>start&&!quoted,'Unterminated '+name+' JSON');
  return{start,end,value:JSON.parse(source.slice(start,end))};
}

function transformRuntime(source,add) {
  const span=binding(source,'MAP_CATALOG17'),catalog=span.value;
  assert(Array.isArray(catalog)&&catalog.filter(m=>m.id===ID).length===1,'Expected one runtime arena map');
  const result=catalog.map(map=>map.id===ID?transformMap(map,add):map);
  return source.slice(0,span.start)+JSON.stringify(result)+source.slice(span.end);
}
const patchRuntime=source=>transformRuntime(source,true);
const stripRuntime=source=>transformRuntime(source,false);

function transformEditor(source,add) {
  const span=binding(source,'STUDIO_CATALOG157'),catalog=span.value;
  assert(catalog[ID]?.id===ID,'Expected built-in editor arena');
  const result={...catalog,[ID]:transformMap(catalog[ID],add)};
  return source.slice(0,span.start)+JSON.stringify(result)+source.slice(span.end);
}
const patchEditor=source=>transformEditor(source,true);
const stripEditor=source=>transformEditor(source,false);

function writeChanged(file,before,after) {
  if(before===after)return false;
  const temporary=file+'.sanctuary-gates183.tmp';
  fs.writeFileSync(temporary,after,{flag:'wx'});fs.renameSync(temporary,file);return true;
}

function main(args) {
  assert(args.length===1&&['--apply','--check'].includes(args[0]),'Use --apply or --check');
  const root=path.resolve(__dirname,'..'),configFile=path.join(root,'game','lan-config.json');
  const editorFile=path.join(root,'game','PRTS地图编辑器.html');
  const beforeConfig=fs.readFileSync(configFile,'utf8'),beforeEditor=fs.readFileSync(editorFile,'utf8');
  const end=beforeConfig.endsWith('\r\n')?'\r\n':beforeConfig.endsWith('\n')?'\n':'';
  const afterConfig=JSON.stringify(applyToConfig(JSON.parse(beforeConfig)))+end;
  const afterEditor=patchEditor(beforeEditor);
  const changed=[];
  if(args[0]==='--check'){
    assert.equal(afterConfig,beforeConfig,'Server config is missing exact gate seals');
    assert.equal(afterEditor,beforeEditor,'Editor baseline is missing exact gate seals');
  }else{
    if(writeChanged(configFile,beforeConfig,afterConfig))changed.push(configFile);
    if(writeChanged(editorFile,beforeEditor,afterEditor))changed.push(editorFile);
  }
  console.log(JSON.stringify({mode:args[0],changed,walls:SEALS,runtimeWritten:false,clientIntegration:'source = require("./close-sanctuary-gaps.cjs").patchRuntime(source)'},null,2));
}

module.exports={ID,PREFIX,SEALS:copy(SEALS),solidsForMap,applyToMap,stripFromMap,applyToConfig,stripFromConfig,patchRuntime,stripRuntime,patchEditor,stripEditor,binding};
if(require.main===module)main(process.argv.slice(2));
