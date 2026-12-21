'use strict';
const fs=require('fs'),W=require('./workflow.cjs'),assert=require('node:assert/strict'),{browserCoreRange}=require('./add-theresis.cjs');
const tag=process.argv[2];
if(tag!==undefined)assert(/^b[1-9]\d*$/.test(tag),'Expected bN candidate');
const c=tag?require('../.local/duke234/'+tag+'.json'):require('../docs/project-state.json').candidate;
const ctx=W.context(process.cwd(),c),{fp,meta}=ctx;
if(tag)assert.equal(c.tag,tag);
const get=f=>fs.readFileSync(c.game+'/'+f,'utf8'),rt=get('assets/'+meta.runtime),{bodyStart,bodyEnd}=browserCoreRange(rt);
assert.equal(W.sha(rt),fp.runtimeSHA256);
const routes={};
for(const [name,code]of Object.entries({server:get('lan-core.cjs'),offline:rt.slice(bodyStart,bodyEnd)})){
 const m={exports:{}};new Function('require','module',code)(require,m);const lib=m.exports;
 const cfg=JSON.parse(get('lan-config.json'));const tests=routes[name]=[];
 for(const [mapId,{map,solids}]of Object.entries(cfg.maps17)){
  const nav=new lib.Navigator(solids,map.halfX||84,map.duel149h);nav.setArena160?.(map);
  assert.deepEqual(map.lanes.map(l=>l.id),map.duel149h?['mid']:['top','mid','bot']);
  for(const source of map.fountains28)for(const lane of map.lanes){
   const target=lane.points[source.team==='A'?1:lane.points.length-2];
   const a=nav.resolve(source.x,source.z),b=nav.resolve(target.x,target.z);
   const p=nav.path(a,b);assert(p.length>0&&nav.walkLine24(p.at(-1),b),mapId+'/'+lane.id+'/'+source.team);
   for(const q of p)assert(nav.walkClear24(q.x,q.z));
   tests.push({mapId,side:source.team,lane:lane.id,a,b,steps:p.length});
  }
 }
}
assert.deepEqual(routes.server,routes.offline);
const report={task:'BOSS-234-01',passed:true,method:'Both fountains to lane exits. Sanguine single lane and both preserved three-lane maps. Actual navigator on server and embedded core.',fingerprint:fp,runtimeSHA256:fp.runtimeSHA256,routes,testSHA256:W.fileHash(__filename)};
fs.mkdirSync('reports/duke234/formal',{recursive:true});
const filename='reports/duke234/formal/routes'+(tag?'-'+tag:'')+'.json';
fs.writeFileSync(filename,JSON.stringify(report,null,2)+'\n',{flag:tag?'wx':'w'});console.log(routes.server.length);
