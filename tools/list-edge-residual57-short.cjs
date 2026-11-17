'use strict';
// Static proposal list only: none of these are approved or applied. Runtime
// polygon/other-wall/movement checks and visual review remain mandatory.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const cfg=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json','utf8'));
const map=JSON.parse(fs.readFileSync('reports/sanctuary/edge-residual57-snapshot.json')),hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');

const candidates=[];
for(const w of map.walls23){const p=w.points;if(!Array.isArray(p))continue;for(let i=0;i<p.length-3;i++)for(let j=i+3;j<Math.min(p.length,i+5);j++){
 let prev=null,signX=0,signZ=0,valid=true;for(let k=i;k<j;k++){const dx=p[k+1].x-p[k].x,dz=p[k+1].z-p[k].z,axis=Math.abs(dx)>1e-7?'x':'z';if((Math.abs(dx)>1e-7&&Math.abs(dz)>1e-7)||axis===prev){valid=false;break;}prev=axis;const sx=Math.sign(dx),sz=Math.sign(dz);if(sx&&signX&&sx!==signX||sz&&signZ&&sz!==signZ){valid=false;break;}signX=sx||signX;signZ=sz||signZ;}
 if(!valid||!signX||!signZ)continue; if(j-i===3){const continues=(a,b)=>{if(!a||!b)return false;const dx=b.x-a.x,dz=b.z-a.z;return !(Math.abs(dx)>1e-7&&Math.abs(dz)>1e-7) && (dx?Math.sign(dx)===signX&&prev!=='x':Math.sign(dz)===signZ&&prev!=='z');};const after=continues(p[j],p[j+1]);const q=i>0?p[i-1]:null,dx=q?p[i].x-q.x:0,dz=q?p[i].z-q.z:0,prevAxis=Math.abs(p[i+1].x-p[i].x)>1e-7?'x':'z';const before=!!q&&!(Math.abs(dx)>1e-7&&Math.abs(dz)>1e-7)&&(dx?Math.sign(dx)===signX&&prevAxis!=='x':Math.sign(dz)===signZ&&prevAxis!=='z');if(!before&&!after)continue;}const a=p[i],b=p[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,offs=p.slice(i,j+1).map(v=>(v.x-a.x)*nx+(v.z-a.z)*nz),half=(Math.max(...offs)-Math.min(...offs))/2;
 if(half>.38)continue;candidates.push({wall:w.id,start:[a.x,a.z],end:[b.x,b.z],wallHash:hash(p),vertices:j-i+1,halfSpread:Math.round(half*1e6)/1e6});
}}
const result={map:'sanctuary-forest-185',mapHash:hash(map),applied:false,qualification:'preliminary monotone stair heuristic only; halfSpread is not bidirectional polygon boundary error',count:candidates.length,candidates};
fs.writeFileSync('reports/sanctuary/edge-residual57-short-candidates.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({count:candidates.length,mapHash:result.mapHash,applied:false,qualification:result.qualification}));
