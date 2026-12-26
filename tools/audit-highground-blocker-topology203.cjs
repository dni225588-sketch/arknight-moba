'use strict';
// Independent polygon-union diagnostic at the shared 0.65-WU body radius.
// This is not a substitute for the runtime's complete navigation semantics.
const fs=require('fs'),crypto=require('crypto'),c=require('../isolated-geometry-deps/node_modules/clipper-lib'),S=10000;
function analyze(map){
 const walls=map.walls23.filter(w=>w.collision!==false&&w.blocking28!==false),paths=walls.map(w=>{const p=w.points.map(v=>({X:Math.round(v.x*S),Y:Math.round(v.z*S)}));if(!c.Clipper.Orientation(p))p.reverse();return p}),co=new c.ClipperOffset(2,.25);
 co.AddPaths(paths,c.JoinType.jtRound,c.EndType.etClosedPolygon);const union=[];co.Execute(union,.65*S);
 const positive=union.filter(c.Clipper.Orientation),components=positive.map(p=>({walls:walls.filter(w=>w.points.some(v=>c.Clipper.PointInPolygon({X:Math.round(v.x*S),Y:Math.round(v.z*S)},p)!==0)).map(w=>w.id).sort()})).sort((a,b)=>a.walls.join(',').localeCompare(b.walls.join(',')));
 return {positiveComponents:positive.length,holes:union.length-positive.length,components};
}
const before=analyze(JSON.parse(fs.readFileSync('reports/sanctuary/edge-facility-plus061-candidate-map.json'))),map=JSON.parse(fs.readFileSync(process.argv[2]||'reports/sanctuary/edge-footing-all-candidate-map.json')),after=analyze(map),sameMembers=JSON.stringify(before.components)===JSON.stringify(after.components);
const report={bodyRadius:.65,scale:S,candidateHash:crypto.createHash('sha256').update(JSON.stringify(map)).digest('hex'),before,after,sameMembers,sameComponentAndHoleCounts:before.positiveComponents===after.positiveComponents&&before.holes===after.holes,limitation:'Polygon union with round expansion; radius matches shared body rule, but grid solids, dynamic units, and authoritative movement still require runtime tests.'};
fs.writeFileSync(process.argv[3]||'reports/sanctuary/edge-footing-all-topology203.json',JSON.stringify(report,null,2));console.log(JSON.stringify({before:{components:before.positiveComponents,holes:before.holes},after:{components:after.positiveComponents,holes:after.holes},sameMembers}));
