'use strict';
// Research-only local trim of one remaining dragon-pit staircase.  Never
// overwrites the v4 candidate or the installed game.
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict'),C=require('../isolated-geometry-deps/node_modules/clipper-lib');
const dir='reports/sanctuary/',read=f=>JSON.parse(fs.readFileSync(dir+f)),old=read('pit-smooth4-candidate-map.json'),map=structuredClone(old),w=map.walls23.find(w=>w.id==='sr-wall-038'),p=w.points;
assert.equal(p.length,95);const a=p[78],b=p[84],l=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l,d=1;
assert(Math.abs(a.x+57.86612173789366)<1e-6&&Math.abs(b.x+50.83927194252059)<1e-6);
w.points=[...p.slice(0,79),{x:a.x+nx*d,z:a.z+nz*d},{x:b.x+nx*d,z:b.z+nz*d},...p.slice(84)];
const s=1e4,path=ps=>ps.map(p=>({X:Math.round(p.x*s),Y:Math.round(p.z*s)}));assert.equal(C.Clipper.SimplifyPolygon(path(w.points),1).length,1);
function diff(a,b){const c=new C.Clipper(),o=new C.Paths();c.AddPath(path(a),0,true);c.AddPath(path(b),1,true);assert(c.Execute(2,o,1,1));return Math.abs(o.reduce((n,p)=>n+C.Clipper.Area(p),0))/s**2}const added=diff(w.points,p),removed=diff(p,w.points);assert(added<.0001);
function solids(m){const out=[],seen=new Set();for(const w of m.walls23||[]){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);out.push({x,z,r:.22,sourceWall28:w.id});}}}}return out;}
map.solids23=solids(map);map.solids149j=structuredClone(map.solids23);const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),manifest=read('pit-smooth4-candidate-manifest.json'),plan=read('pit-smooth4-candidate-061-core-inset-plan.json');
manifest.newMapHash=hash(map);manifest.solidsHash=hash(map.solids23);manifest.status='ISOLATED PIT V5 EXPERIMENT, NOT APPROVED';manifest.v5={id:w.id,points:[78,84],added,removed,offset:d};plan.mapHash=manifest.newMapHash;
for(const [suffix,data] of [['map',map],['manifest',manifest],['061-core-inset-plan',plan]])fs.writeFileSync(dir+'pit-smooth5-candidate-'+suffix+'.json',JSON.stringify(data));console.log(JSON.stringify({hash:manifest.newMapHash,added,removed,points:w.points.length}));
