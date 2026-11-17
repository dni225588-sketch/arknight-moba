'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const map=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json')).maps17['sanctuary-forest-185'].map;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');assert.equal(hash(map),'466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4');
function dist(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)}
function maxBoundary(a,b){let max=0;for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length],steps=Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)/.025);for(let k=0;k<=steps;k++){const v={x:p.x+(q.x-p.x)*k/steps,z:p.z+(q.z-p.z)*k/steps};let d=Infinity;for(let j=0;j<b.length;j++)d=Math.min(d,dist(v,b[j],b[(j+1)%b.length]));max=Math.max(max,d)}}return max}
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
function self(p){for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){if(j===i+1||i===0&&j===p.length-1)continue;let a=p[i],b=p[(i+1)%p.length],c=p[j],d=p[(j+1)%p.length];if(cross(a,b,c)*cross(a,b,d)<-1e-10&&cross(c,d,a)*cross(c,d,b)<-1e-10)return true}return false}
function inside(p,a){let v=false;for(let i=0,j=a.length-1;i<a.length;j=i++){let x=a[i],y=a[j];if((x.z>p.z)!==(y.z>p.z)&&p.x<(y.x-x.x)*(p.z-x.z)/(y.z-x.z)+x.x)v=!v}return v}
function overlap(a,b){for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){const p=a[i],q=a[(i+1)%a.length],u=b[j],v=b[(j+1)%b.length];if(cross(p,q,u)*cross(p,q,v)<-1e-10&&cross(u,v,p)*cross(u,v,q)<-1e-10)return true}return a.some(p=>inside(p,b))||b.some(p=>inside(p,a))}
function reshape(p,rs){const out=[];let cursor=0;for(const [start,end] of rs){out.push(...p.slice(cursor,start+1));const a=p[start],b=p[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,off=p.slice(start,end+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz),shift=(Math.min(...off)+Math.max(...off))/2,h=.20;out.push({x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},{x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h});cursor=end}out.push(...p.slice(cursor));return out}
const report={mapHash:hash(map),walls:{}};
for(const id of ['sr-wall-035','sr-wall-036']){
 const w=map.walls23.find(w=>w.id===id),p=w.points,others=map.walls23.filter(v=>v!==w&&v.points?.length>=3),potential=[];
 for(let i=0;i<p.length-4;i++)for(let j=i+4;j<Math.min(p.length,i+11);j++){
 let prev=null,sx=0,sz=0,ok=true;for(let k=i;k<j;k++){const dx=p[k+1].x-p[k].x,dz=p[k+1].z-p[k].z,axis=Math.abs(dx)>1e-7?'x':'z';if((Math.abs(dx)>1e-7&&Math.abs(dz)>1e-7)||axis===prev){ok=false;break}prev=axis;const x=Math.sign(dx),z=Math.sign(dz);if(x&&sx&&x!==sx||z&&sz&&z!==sz){ok=false;break}sx=x||sx;sz=z||sz}if(ok&&sx&&sz)potential.push([i,j]);
 }
 potential.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));let selected=id==='sr-wall-035'?[[4,10],[32,37],[38,42]]:[];
 for(const candidate of potential){if(selected.some(([a,b])=>candidate[0]<b&&candidate[1]>a))continue;const test=[...selected,candidate].sort((a,b)=>a[0]-b[0]),poly=reshape(p,test);if(self(poly)||maxBoundary(p,poly)>.417||maxBoundary(poly,p)>.417||others.some(o=>!overlap(p,o.points)&&overlap(poly,o.points)))continue;selected=test;}
 const poly=reshape(p,selected);report.walls[id]={wallHash:hash(p),ranges:selected.map(([a,b])=>({start:[p[a].x,p[a].z],end:[p[b].x,p[b].z],indices:[a,b]})),vertices:p.length,visualVertices:poly.length,maxOriginal:maxBoundary(p,poly),maxNew:maxBoundary(poly,p),neighborsTested:others.length};
}
const polys=Object.entries(report.walls).map(([id,r])=>reshape(map.walls23.find(w=>w.id===id).points,r.ranges.map(v=>v.indices)));
assert(!overlap(polys[0],polys[1]),'combined preview walls overlap');report.combinedWallOverlap=false;
fs.writeFileSync('reports/sanctuary/edge-two-wall-plan.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
