'use strict';
// Independent read-only geometry audit. No gameplay or runtime files are written.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game';
const cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))),def=cfg.maps17['sanctuary-forest-185'],map=def.map;
const file=process.argv[2]||'reports/sanctuary/edge-safe-jungle-plan.json',plan=JSON.parse(fs.readFileSync(file));
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const dist=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);};
const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const touch=(a,b,c,d)=>{const A=orient(a,b,c),B=orient(a,b,d),C=orient(c,d,a),D=orient(c,d,b);return A*B< -1e-12&&C*D< -1e-12||Math.abs(A)<1e-9&&dist(c,a,b)<1e-8||Math.abs(B)<1e-9&&dist(d,a,b)<1e-8||Math.abs(C)<1e-9&&dist(a,c,d)<1e-8||Math.abs(D)<1e-9&&dist(b,c,d)<1e-8;};
const inside=(p,ps)=>{let yes=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;};
const closest=(p,poly)=>{let d=Infinity;for(let i=0;i<poly.length;i++)d=Math.min(d,dist(p,poly[i],poly[(i+1)%poly.length]));return d;};
const sample=(poly,step,fn)=>{for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/step));for(let k=0;k<n;k++)fn({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n},i);}};
const result={mapHash:sha(map),planHash:plan.mapHash,step:0.025,limit:0.70,errors:[],warnings:[],walls:[],qualification:'visual boundary sampling and actor walk buffer only; not proof of projectile, skill, brush projection or real-device rendering'};
if(result.mapHash!==plan.mapHash)result.errors.push('map hash mismatch');
const chosen=[];
for(const [id,row] of Object.entries(plan.walls||{})){
 const w=map.walls23.find(w=>w.id===id);if(!w){result.errors.push(id+': missing original');continue;}
 if(sha(w.points)!==row.wallHash){result.errors.push(id+': wall hash mismatch');continue;}
 const a=w.points,b=row.visualPoints;
 if(!Array.isArray(b)||b.length<3||b.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z))){result.errors.push(id+': invalid polygon');continue;}
 let self=0,zero=0;for(let i=0;i<b.length;i++){const p=b[i],q=b[(i+1)%b.length];if(Math.hypot(q.x-p.x,q.z-p.z)<1e-8)zero++;for(let j=i+1;j<b.length;j++){if(j===i+1||i===0&&j===b.length-1)continue;if(touch(p,q,b[j],b[(j+1)%b.length]))self++;}}
 let maxA=0,maxB=0,outsideOwn=0,countA=0,countB=0;
 sample(a,.025,p=>{maxA=Math.max(maxA,closest(p,b));countA++;});
 sample(b,.025,p=>{const d=closest(p,a);maxB=Math.max(maxB,d);if(!inside(p,a)&&d>=.65-1e-7)outsideOwn++;countB++;});
 if(self||zero)result.errors.push(id+': self-touch/cross '+self+', zero edges '+zero);
 if(maxA+.0125>result.limit||maxB+.0125>result.limit)result.errors.push(id+': distance bound with sampling margin exceeded');
 if(outsideOwn)result.errors.push(id+': '+outsideOwn+' visible-edge samples outside this wall actor buffer');
 result.walls.push({id,kind:w.layout185?.kind,originalSamples:countA,visualSamples:countB,maxOriginal:maxA,maxVisual:maxB,outsideOwn,self,zero});chosen.push({id,original:a,visual:b});
}
// Strictly record newly introduced crossing/touching with any other wall.  Even
// where boundaries already touched, record proximity for human review rather
// than assuming that overlapping geometry is safe.
const boundariesTouch=(a,b)=>{for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(touch(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]))return true;return inside(a[0],b)||inside(b[0],a);};
const ids=new Set();for(const c of chosen)for(const w of map.walls23){if(w.id===c.id)continue;const key=[c.id,w.id].sort().join('|');if(ids.has(key))continue;ids.add(key);const other=chosen.find(v=>v.id===w.id),old=boundariesTouch(c.original,w.points),now=boundariesTouch(c.visual,other?.visual||w.points);if(now&&!old)result.errors.push(key+': new wall touch/overlap');else if(now&&old)result.warnings.push(key+': pre-existing touching; inspect changed contact');}
result.passed=result.errors.length===0;console.log(JSON.stringify(result,null,2));if(!result.passed)process.exitCode=1;
