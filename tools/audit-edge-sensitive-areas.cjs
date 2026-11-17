'use strict';
// Read-only priority inventory; does not approve or alter any contour.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const cfg=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json','utf8'));
const map=cfg.maps17['sanctuary-forest-185'].map;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const segment=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);};
const inside=(p,ps)=>{let yes=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;};
const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const cross=(a,b,c,d)=>{const A=orient(a,b,c),B=orient(a,b,d),C=orient(c,d,a),D=orient(c,d,b);if(A*B<0&&C*D<0)return true;return Math.abs(A)<1e-8&&segment(c,a,b)<1e-7||Math.abs(B)<1e-8&&segment(d,a,b)<1e-7||Math.abs(C)<1e-8&&segment(a,c,d)<1e-7||Math.abs(D)<1e-8&&segment(b,c,d)<1e-7;};
const pointDist=(p,ps)=>inside(p,ps)?0:Math.min(...ps.map((a,i)=>segment(p,a,ps[(i+1)%ps.length])));
function polyDist(a,b){if(inside(a[0],b)||inside(b[0],a))return 0;let min=Infinity;for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length];for(let j=0;j<b.length;j++){const r=b[j],s=b[(j+1)%b.length];if(cross(p,q,r,s))return 0;min=Math.min(min,segment(p,r,s),segment(q,r,s),segment(r,p,q),segment(s,p,q));}}return min;}
const points=[...map.camps.map(x=>({...x,type:'camp'})),...map.objectives.map(x=>({...x,type:'objective'})),...map.towersA.map(x=>({...x,type:'tower'})),...map.towersE.map(x=>({...x,type:'tower'})),...map.fountains28.map(x=>({...x,type:'fountain'}))];
const walls=map.walls23.map(w=>{const ps=w.points,near=[];for(const p of points){if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;const d=pointDist(p,ps);if(d<=8)near.push({type:p.type,id:p.id||p.team,distance:+d.toFixed(3)});}for(const b of map.brushes){if(!b.points28?.length)continue;const d=polyDist(ps,b.points28);if(d<=1)near.push({type:'brush',id:b.id,distance:+d.toFixed(3)});}return{id:w.id,kind:w.layout185?.kind||'unknown',seal:!!w.sanctuarySeal183,pointCount:ps.length,near};});
const out={map:map.id,mapHash:hash(map),counts:{walls:walls.length,brushes:map.brushes.length,camps:map.camps.length,objectives:map.objectives.length,towers:map.towersA.length+map.towersE.length},thresholds:{point:8,brush:1},note:'Distances prioritize visual inspection only; proximity does not imply collision or gameplay changes. Solid/brush visual projection is not checked.',walls};
const dir=path.join(__dirname,'../reports/sanctuary');fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'edge-sensitive-inventory.json');fs.writeFileSync(file,JSON.stringify(out,null,2)+'\n');
const counts={};for(const w of walls)for(const t of new Set(w.near.map(n=>n.type)))counts[t]=(counts[t]||0)+1;
console.log(JSON.stringify({passed:true,mapHash:out.mapHash,counts:out.counts,nearbyWalls:counts,report:file}));
