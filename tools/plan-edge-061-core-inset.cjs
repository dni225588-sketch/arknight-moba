'use strict';
// Offline contour offset. This writes only an isolated experimental plan.
const fs=require('fs'),crypto=require('crypto'),c=require('../isolated-geometry-deps/node_modules/clipper-lib'),m=require('../reports/sanctuary/'+(process.env.EDGE_061_GRASS==='1'?'edge-061-grass-candidate-map.json':'edge-061-candidate-map.json'));
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),w=m.walls23.find(x=>x.id==='sr-wall-061'),scale=10000,path=w.points.map(v=>({X:Math.round(v.x*scale),Y:Math.round(v.z*scale)}));
const offset=new c.ClipperOffset(2,.25*scale);offset.AddPath(path,c.JoinType.jtMiter,c.EndType.etClosedPolygon);const pieces=new c.Paths();offset.Execute(pieces,-.68*scale);if(pieces.length!==1||pieces[0].length<3)throw Error('offset is not a single closed body');
const points=pieces[0].map(p=>({x:p.X/scale,z:p.Y/scale}));const out={mapHash:hash(m),wallHash:hash(w.points),offset:.68,points,status:'EXPERIMENTAL; render/collision containment and native facade require independent review'};
fs.writeFileSync('reports/sanctuary/'+(process.env.EDGE_061_GRASS==='1'?'edge-061-grass-core-inset-plan.json':'edge-061-core-inset-plan.json'),JSON.stringify(out,null,2));console.log(JSON.stringify({mapHash:out.mapHash,wallHash:out.wallHash,vertices:points.length,area:Math.abs(c.Clipper.Area(pieces[0]))/scale/scale}));
