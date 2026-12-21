'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),sha=x=>require('node:crypto').createHash('sha256').update(x).digest('hex');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file)),meta=JSON.parse(read('docs/releases/MAP-ART-001-b2-source.json'));
const parent=read(meta.game+'/assets/'+meta.runtime).toString(), config=JSON.parse(read(meta.game+'/lan-config.json')),g=require('../art-source/mapart001/gardens.cjs'),current=g.transform(parent);
assert.equal(sha(parent),meta.runtimeSHA256); assert.equal(g.strip(current),parent);
function analyze(runtime,mobile,id) {
  function slice(begin,end,start=0){const a=runtime.indexOf(begin,start),b=runtime.indexOf(end,a+begin.length);assert(a>=0&&b>a);return runtime.slice(a,b)}
  const scope=vm.createContext({MAP:{...config.map,id},SOLIDS:config.solids,MOBILE_BOOT177:mobile});
  vm.runInContext(slice(' function inside(p,ps)',' function is(m)',runtime.lastIndexOf('const Arena160=(()=>{'))+'\nconst Arena160={inside,segment};\n'+slice('function mapArt001Sanctuary(map)','function mapArt001Stone(')+slice('function grassHash188(','function grassShared188()'),scope);
  const polygons=scope.grassPolygons188(), plan=scope.grassPlan188(),query=scope.grassSolidGrid188();
  let span=0,height=0,away=0;
  for(const p of plan.spots){
    assert(scope.inside(p,polygons[p.brush].points));
    for(const card of p.cards){span+=card.width;height+=card.height;
      for(const sign of [-1,1]){
        const tip={x:p.x+Math.cos(card.angle)*card.width*.5*sign,z:p.z-Math.sin(card.angle)*card.width*.5*sign};
        if(!scope.inside(tip,polygons[p.brush].points)||query(tip).some(s=>Math.hypot(tip.x-s.x,tip.z-s.z)<s.r-.00001))away++;
      }
    }
  }
  const cards=plan.spots.length*2;
  return {clumps:plan.spots.length,cards,triangles:cards*2,meanSpan:span/cards,meanHeight:height/cards,edgeOutside:away,nonemptyBrushes:plan.perBrush.filter(b=>b.clumps>0).length,totalBrushes:polygons.length,brushHash:plan.brushHash,solidHash:plan.solidHash};
}
const rows=[];
for(const id of [config.map.id,'custom-'+config.map.id])for(const mobile of [false,true]){
  const before=analyze(parent,mobile,id),after=analyze(current,mobile,id);
  assert.equal(before.edgeOutside,0);assert.equal(after.edgeOutside,0);
  if(id===config.map.id){assert(after.clumps>before.clumps);assert(after.meanSpan>before.meanSpan);assert.equal(after.nonemptyBrushes,before.nonemptyBrushes);assert.equal(after.brushHash,before.brushHash);assert.equal(after.solidHash,before.solidHash)}else assert.deepEqual(after,before);
  rows.push({id,mobile,before,after});
}
const report={passed:true,baseRuntimeSHA256:meta.runtimeSHA256,authorSHA256:sha(fs.readFileSync(require.resolve('../art-source/mapart001/gardens.cjs'))),scope:'Actual extracted grass placement, b2 map and solids. Native engine path, no renderer FPS measurement.',rows};
fs.writeFileSync(path.join(root,'reports/mapart001/garden-density-'+report.authorSHA256.slice(0,12)+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report));
