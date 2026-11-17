'use strict';
// Experimental, presentation-only patch. Map, collision and vision stay authoritative.
// Only applies the offline audited plan to exact per-wall vertices on the same map.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const plan=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-sync197/reports/sanctuary/edge-safe-jungle-plan.json'));
const map=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json')).maps17['sanctuary-forest-185'].map;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');assert.equal(plan.mapHash,hash(map));
const specs={};for(const id of Object.keys(plan.walls)){const p=map.walls23.find(w=>w.id===id).points;assert.equal(hash(p),plan.walls[id].wallHash);specs[id]={points:p,anchors:plan.walls[id].ranges.map(r=>[r.start,r.end])};}
const helper=`/* EDGE_SAFE_JUNGLE_PREVIEW */\nconst EDGE_SAFE_SPECS_202=${JSON.stringify(specs)};\nfunction edgeSafeJungle202(w, fallback){
 if(MAP.id!=='sanctuary-forest-185')return fallback;
 const spec=EDGE_SAFE_SPECS_202[w.id],ps=w.points;
 if(!spec||JSON.stringify(ps)!==JSON.stringify(spec.points))return fallback;
 const ranges=spec.anchors.map(([a,b])=>{const start=ps.findIndex(v=>v.x===a[0]&&v.z===a[1]),end=ps.findIndex(v=>v.x===b[0]&&v.z===b[1]);return [start,end]});
 if(ranges.some(([a,b])=>a<0||b<=a))return fallback;
 const out=[];let cursor=0;
 for(const [start,end] of ranges){if(start<cursor)return fallback;out.push(...ps.slice(cursor,start+1));const a=ps[start],b=ps[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.41)return fallback;const nx=-dz/len,nz=dx/len,offsets=ps.slice(start,end+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz),shift=(Math.min(...offsets)+Math.max(...offsets))/2,h=.20;out.push({x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},{x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h});cursor=end;}out.push(...ps.slice(cursor));if(typeof window!=='undefined'){window.__EDGE_SAFE_APPLIED202??=[];if(!window.__EDGE_SAFE_APPLIED202.includes(w.id))window.__EDGE_SAFE_APPLIED202.push(w.id)}return out;
}\n`;
function once(s,a,b){assert.equal(s.split(a).length,2,'Unique patch anchor required: '+a.slice(0,70));return s.replace(a,b)}
function patchRuntime(source){
 if(source.includes('/* EDGE_SAFE_JUNGLE_PREVIEW */'))return source;
 let s=source,a=s.indexOf('// VERDANT185_FOREST_BEGIN'),b=s.indexOf('// VERDANT185_FOREST_END',a);assert(a>=0&&b>a);
 let f=s.slice(a,b);f=once(f,'function forestWalls185(root) {',helper+'function forestWalls185(root) {');
 f=once(f,'    const rim = forestInset185(world, .12);','    const visualBase202 = edgeSafeJungle202(w, world);\n    const rim = forestInset185(visualBase202, .12);');
 f=once(f,'    ringWall(stone, world, world, .035, foundation - .18, darkStone);','    ringWall(stone, visualBase202, visualBase202, .035, foundation - .18, darkStone);');
 f=once(f,'    ringWall(stone, world, rim, foundation - .18, foundation, mul(stoneBase, .83));','    ringWall(stone, visualBase202, rim, foundation - .18, foundation, mul(stoneBase, .83));');
 f=once(f,'    if (typeof arenaWallAO162 === \'function\') arenaWallAO162(root, world, foundation);','    if (typeof arenaWallAO162 === \'function\') arenaWallAO162(root, visualBase202, foundation);');
 s=s.slice(0,a)+f+s.slice(b);a=s.indexOf('// CHURCH186_WALLS_BEGIN');b=s.indexOf('// CHURCH186_WALLS_END',a);assert(a>=0&&b>a);
 let c=s.slice(a,b);c=once(c,'    sides(ps, .035, foundation);','    const visualBase202 = edgeSafeJungle202(w, ps);\n    sides(visualBase202, .035, foundation);');
 c=once(c,'    for (const cell of forestCells185(ps, 2.4, 2.4, seed)) {','    for (const cell of forestCells185(visualBase202, 2.4, 2.4, seed)) {');s=s.slice(0,a)+c+s.slice(b);new vm.Script(s);return s;
}
module.exports={patchRuntime,specs,helper};
