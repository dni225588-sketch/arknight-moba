'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'), parent=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/MAP-ART-001-b2-source.json'))), game=path.join(root,parent.game), base=fs.readFileSync(path.join(game,'assets',parent.runtime),'utf8');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
assert.equal(sha(base),parent.runtimeSHA256);
const author=require('../art-source/mapart001/wall-fallback.cjs'), implemented=author.transform(base);assert.equal(author.strip(implemented),base);
const cut=(begin,stop,start=0)=>{const a=implemented.indexOf(begin,start),b=implemented.indexOf(stop,a+begin.length);assert(a>=0&&b>a);return implemented.slice(a,b)};
const box=vm.createContext({THREE:require(path.join(game,'assets','72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'))});
vm.runInContext(cut(' function inside(p,ps)',' function is(m)',implemented.lastIndexOf('const Arena160=(()=>{'))+'\nconst Arena160={inside,segment};\n'+
cut('function forestArea185(','function forestCells185(')+cut('function forestInset185(','function forestMaterial185(')+cut('function churchBoundary186(','function mapArt001BuildToe(')+cut('function mapArt001BuildToe(','function mapArt001AttachToe(')+cut('function cityArea188(','function cityRect188('),box);
const map=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).map, rows=JSON.parse(fs.readFileSync(path.join(root,'reports/mapart001/wall-rays-b2.json'))).fit;
const start=performance.now();const evidence=rows.map(({id,foot})=>{
  const poly=box.forestClean185(map.walls23.find(w=>w.id===id).points), edge=box.churchBoundary186(box.forestInset185(poly,.35),poly), batch={positions:[],colors:[],indices:[]};
  let result=box.mapArt001BuildToe(poly,edge,.31,batch);assert.equal(result.applied,foot.applied,id);
  if(!result.applied)result=box.mapArt001PartitionToe(poly,edge,.31,batch);
  assert(result.applied,id+':'+JSON.stringify(result));
  assert(batch.positions.every(Number.isFinite)&&batch.colors.every(Number.isFinite));
  assert(batch.indices.every(index=>Number.isInteger(index)&&index>=0&&index<batch.positions.length/3));
  if(result.partitioned)for(let i=0;i<batch.indices.length;i+=3){
    const points=batch.indices.slice(i,i+3).map(j=>({x:batch.positions[j*3],z:batch.positions[j*3+2]})), c={x:points.reduce((n,p)=>n+p.x,0)/3,z:points.reduce((n,p)=>n+p.z,0)/3};
    assert(box.inside(c,poly)||poly.some((p,j)=>box.segment(c,p,poly[(j+1)%poly.length])<.00001),'outside '+id);
  }
  return {id,...result};
});
const report={rows:evidence.length,partitioned:evidence.filter(e=>e.partitioned).length,faces:evidence.reduce((sum,e)=>sum+e.triangles,0),
  maximumSetback:evidence.reduce((best,e)=>e.maxSampledCrestSetback>best.maxSampledCrestSetback?e:best),elapsedMs:performance.now()-start,
  baseRuntimeSHA256:parent.runtimeSHA256,moduleSHA256:sha(fs.readFileSync(require.resolve('../art-source/mapart001/wall-fallback.cjs'))),evidence};
fs.writeFileSync(path.join(root,'reports/mapart001/wall-partitions-'+report.moduleSHA256.slice(0,12)+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({...report,evidence:undefined}));
