'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-diagonal-navigator.cjs');let source=fs.readFileSync(file,'utf8');
source=source.replace('edge-diagonal-experiment.cjs','edge-diagonal-multi-experiment.cjs');
source=source.replace('for(let i=4;i<10;i++)','for(const i of [4,5,6,7,8,9,32,33,34,35,36,38,39,40,41])');
source=source.replace('for(let i=5;i<=6;i++)','for(const i of [5,6,30,31,34,35])');
const marker='console.log(JSON.stringify({passed:true,realNavigator:true,';assert.equal(source.split(marker).length,2);
const extra=`
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
function overlap(a,b){
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
  const p=a[i],q=a[(i+1)%a.length],u=b[j],v=b[(j+1)%b.length];
  if(cross(p,q,u)*cross(p,q,v)<-1e-10&&cross(u,v,p)*cross(u,v,q)<-1e-10)return true;
 }
 return a.some(p=>inside(p,b))||b.some(p=>inside(p,a));
}
let tested=0;const added=[];
for(const other of map.walls23){if(other.id===w.id||!Array.isArray(other.points)||other.points.length<3)continue;tested++;if(!overlap(ps,other.points)&&overlap(diagonal,other.points))added.push(other.id);}
assert.equal(added.length,0,'visual overlap introduced with other walls: '+added.join(','));
console.log(JSON.stringify({otherWallPolygonsTested:tested,newOverlaps:added,properCrossingsAndContainment:true}));
`;
source=source.replace(marker,extra+'\n'+marker);const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
