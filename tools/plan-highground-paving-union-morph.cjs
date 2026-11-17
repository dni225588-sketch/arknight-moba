'use strict';
// Isolated experiment: locally smooth the actual original paving union. This
// generates graphics only; no MAP, collision, or game file is changed.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const c=require('../isolated-geometry-deps/node_modules/clipper-lib');
const THREE=require('../game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js');
const input='reports/sanctuary/edge-facility-plus061-candidate-map.json',m=JSON.parse(fs.readFileSync(input));
const scale=1000,radius=Number(process.env.EDGE_MORPH_RADIUS||.6);assert(radius>0&&radius<=.6);
const point=([x,z])=>({X:Math.round(x*scale),Y:Math.round(z*scale)}),plain=p=>[p.X/scale,p.Y/scale];
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const targeted=process.env.EDGE_MORPH_TARGETED==='1';
const dist=(p,a,b)=>{const dx=b.X-a.X,dy=b.Y-a.Y,t=Math.max(0,Math.min(1,((p.X-a.X)*dx+(p.Y-a.Y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.X-a.X-t*dx,p.Y-a.Y-t*dy)};
function rdp(p,t){if(p.length<=2)return p;let k=0,d=0;for(let i=1;i<p.length-1;i++){const v=dist(p[i],p[0],p.at(-1));if(v>d){d=v;k=i}}if(d<=t)return[p[0],p.at(-1)];return[...rdp(p.slice(0,k+1),t).slice(0,-1),...rdp(p.slice(k),t)]}
function closed(p,t){if(p.length<4)return p;let k=1,d=0;for(let i=1;i<p.length;i++){const v=Math.hypot(p[i].X-p[0].X,p[i].Y-p[0].Y);if(v>d){k=i;d=v}}return[...rdp(p.slice(0,k+1),t).slice(0,-1),...rdp([...p.slice(k),p[0]],t).slice(0,-1)]}
function union(paths){const clip=new c.Clipper();clip.AddPaths(paths,c.PolyType.ptSubject,true);const out=new c.Paths();assert(clip.Execute(c.ClipType.ctUnion,out,c.PolyFillType.pftNonZero,c.PolyFillType.pftNonZero));return out;}
function offset(paths,delta){const o=new c.ClipperOffset(2,.1*scale);o.AddPaths(paths,c.JoinType.jtSquare,c.EndType.etClosedPolygon);const out=new c.Paths();o.Execute(out,delta*scale);return out;}
function difference(a,b){const clip=new c.Clipper();clip.AddPaths(a,c.PolyType.ptSubject,true);clip.AddPaths(b,c.PolyType.ptClip,true);const out=new c.Paths();assert(clip.Execute(c.ClipType.ctDifference,out,c.PolyFillType.pftNonZero,c.PolyFillType.pftNonZero));return out;}
function intersection(path,clipPaths){const clip=new c.Clipper();clip.AddPath(path,c.PolyType.ptSubject,true);clip.AddPaths(clipPaths,c.PolyType.ptClip,true);const out=new c.Paths();assert(clip.Execute(c.ClipType.ctIntersection,out,c.PolyFillType.pftNonZero,c.PolyFillType.pftNonZero));return out;}
function area(paths){return Math.abs(paths.reduce((a,p)=>a+c.Clipper.Area(p),0))/scale/scale;}
function toTree(paths){const clip=new c.Clipper();clip.AddPaths(paths,c.PolyType.ptSubject,true);const tree=new c.PolyTree();assert(clip.Execute(c.ClipType.ctUnion,tree,c.PolyFillType.pftNonZero,c.PolyFillType.pftNonZero));return tree;}
function triangles(paths,color,group){const result=[];function walk(node){for(const outer of node.Childs()){
 if(outer.IsHole()){walk(outer);continue;}const op=outer.Contour(),holes=outer.Childs().filter(x=>x.IsHole()).map(x=>x.Contour());
 const toVec=p=>p.map(q=>new THREE.Vector2(q.X/scale,q.Y/scale)),flat=[...op,...holes.flat()];
 for(const ids of THREE.ShapeUtils.triangulateShape(toVec(op),holes.map(toVec))){const p=ids.map(i=>plain(flat[i]));if(Math.abs(c.Clipper.Area(p.map(point)))<.5)continue;result.push({p,c:color,g:group});}
 for(const h of outer.Childs())walk(h);
 }}walk(toTree(paths));return result;}
const results={},groups={};
for(const g of ['base','lane']){
 const originals=m.paving28.underlay.filter(t=>t.g===g),colors=new Set(originals.map(t=>t.c));assert.equal(colors.size,1);
 const paths=originals.map(t=>t.p.map(point));for(const p of paths)if(!c.Clipper.Orientation(p))p.reverse();
 const original=union(paths),smoothed=targeted&&g==='base'?union(paths.map((p,i)=>[9,11].includes(i)?closed(p,Number(process.env.EDGE_TARGET_TOL||400)):p)):union(offset(offset(original,radius),-radius));
 assert.equal(smoothed.length,original.length,'Paving union topology changed '+g);
 const added=area(difference(smoothed,original)),removed=area(difference(original,smoothed));
 assert(added<35&&removed<(targeted?10:1),'Paving coverage shifted excessively '+g+' added='+added+' removed='+removed);
 groups[g]={original,smoothed,color:[...colors][0]};
 results[g]={pathsBefore:original.length,pathsAfter:smoothed.length,pointsBefore:original.reduce((n,p)=>n+p.length,0),pointsAfter:smoothed.reduce((n,p)=>n+p.length,0),addedArea:added,removedArea:removed};
}
const underlay=m.paving28.underlay.filter(t=>!groups[t.g]);
for(const [g,data] of Object.entries(groups))underlay.push(...triangles(data.smoothed,data.color,g));
const expectedUnderlay=Object.values(groups).reduce((n,x)=>n+area(x.smoothed),0),actualUnderlay=underlay.filter(t=>groups[t.g]).reduce((n,t)=>n+Math.abs(c.Clipper.Area(t.p.map(point)))/scale/scale,0);
assert(Math.abs(expectedUnderlay-actualUnderlay)<.1,'Triangulated underlay differs from smoothed union');
// Keep unchanged tiles byte-identical whenever they remain entirely inside.
const tiles=[];let clipped=0,removedTiles=0;for(const tile of m.paving28.tiles){const target=groups[tile.g];if(!target){tiles.push(tile);continue;}
 const p=tile.p.map(point);if(!c.Clipper.Orientation(p))p.reverse();const outside=area(difference([p],target.smoothed));
 if(outside<.00001){tiles.push(tile);continue;}clipped++;const pieces=intersection(p,target.smoothed);
 if(!pieces.length){removedTiles++;continue;}
 for(const piece of pieces){assert(c.Clipper.Area(piece)>0,'Tile intersection unexpectedly contains a hole');tiles.push({...tile,p:piece.map(plain)});}
}
const out={mapHash:hash(m),radius,status:'EXPERIMENT ONLY: not approved or deployed',underlay,tiles,stats:{groups:results,underlayBefore:m.paving28.underlay.length,underlayAfter:underlay.length,tilesBefore:m.paving28.tiles.length,tilesAfter:tiles.length,clipped,removedTiles,expectedUnderlay,actualUnderlay}};
fs.writeFileSync('reports/sanctuary/edge-highground-paving-union-'+(targeted?'targeted':'morph')+'-candidate.json',JSON.stringify(out));console.log(JSON.stringify({mapHash:out.mapHash,stats:out.stats}));
