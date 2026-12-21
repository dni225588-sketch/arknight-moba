'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const tag=process.argv[2]||'b3',root=path.resolve(__dirname,'..'),source=require('../docs/releases/MAP-ART-001-'+tag+'-source.json'),game=path.join(root,source.game);
const runtime=fs.readFileSync(path.join(game,'assets',source.runtime),'utf8'), map=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).map;
const sha=require('./workflow.cjs').sha;assert.equal(sha(runtime),source.runtimeSHA256);
function cut(a,b,offset=0){const i=runtime.indexOf(a,offset),j=runtime.indexOf(b,i+a.length);assert(i>=0&&j>i);return runtime.slice(i,j);}
const bindings=new Function('THREE',cut(' function inside(p,ps)',' function is(m)',runtime.lastIndexOf('const Arena160=(()=>{'))+'\nconst Arena160={inside,segment};\n'+
 cut('function forestArea185(','function forestCells185(')+cut('function forestInset185(','function forestMaterial185(')+cut('function churchBoundary186(','function mapArt001BuildToe(')+cut('function mapArt001BuildToe(','function mapArt001AttachToe(')+cut('function cityArea188(','function cityRect188(')+
 '\nreturn {clean:forestClean185,edge:p=>churchBoundary186(forestInset185(p,.35),p),bake:mapArt001ReadFoot,build:mapArt001BuildToe,partition:mapArt001PartitionToe,ids:Object.keys(mapArt001BakedFeet)}')(
 require(path.join(game,'assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js')));
const walls=bindings.ids.map(id=>{const p=bindings.clean(map.walls23.find(w=>w.id===id).points.map(({x,z})=>({x,z})));return {id,p,edge:bindings.edge(p)};});
const empty=()=>({positions:[],colors:[],indices:[]});
function run(mode){const batch=empty(),reports=[];const start=performance.now();for(const {id,p,edge} of walls){
 let result=mode==='prepared'?bindings.bake(id,p,batch):bindings.build(p,edge,.31,batch);
 if(!result?.applied)result=bindings.partition(p,edge,.31,batch);assert(result.applied);reports.push(result);}
 return {ms:performance.now()-start,hashes:[sha(Buffer.from(Float32Array.from(batch.positions).buffer)),sha(Buffer.from(Float32Array.from(batch.colors).buffer)),sha(Buffer.from(Uint32Array.from(batch.indices).buffer)),sha(JSON.stringify(reports))]};}
const raw=[],prepared=[];for(let i=0;i<6;i++){const order=i%2?['prepared','raw']:['raw','prepared'];const results=Object.fromEntries(order.map(k=>[k,run(k)]));assert.deepEqual(results.raw.hashes,results.prepared.hashes);if(i){raw.push(results.raw.ms);prepared.push(results.prepared.ms);}}
const altered=structuredClone(walls[0].p);altered[0].x+=.01;assert.equal(bindings.bake(walls[0].id,altered,empty()),null);
const median=a=>[...a].sort((x,y)=>x-y)[2],result={passed:true,runtimeSHA256:source.runtimeSHA256,wallCount:walls.length,geometryAndMetadataIdentical:true,changedContourUsesDynamicPath:true,rawMs:raw,preparedMs:prepared,rawMedianMs:median(raw),preparedMedianMs:median(prepared),environment:'Local desktop Node 22.14. Same candidate geometry, five timed passes after warm-up. CPU wall preparation only.'};
fs.writeFileSync(path.join(root,'reports/mapart001/wall-preparation-'+tag+'.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
