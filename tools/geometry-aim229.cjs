'use strict';
// Exercise the actual browser geometry builder without loading the scene. Test
// the correspondence of the painted perimeter to its source segments, not
// combat balances or target selection. Smoke tests cover real projections.
const fs = require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),W=require('./workflow.cjs');
const tag=process.argv[2];
assert(/^b[1-9]\d*$/.test(tag));
const root=path.resolve(__dirname,'..');
const info=require('../.local/aim229/'+tag+'.json');
const base=W.context(root,require('../.local/tal228/t1.json')),next=W.context(root,info);
const heroes=require(path.join(root,next.meta.game,'lan-config.json')).heroes;
const report={task:'AIM-229-01',tag,passed:false,runtimeSHA256:next.fp.runtimeSHA256,
  fingerprint:next.fp,harnessSHA256:W.fileHash(__filename),parent:base.fp.runtimeSHA256,
  method:'Common updateIndicator and Wang square override. Synthetic camera and scene, no visibility, AI, hit logic or input test. Compare generated snapshot, raw segments and continuous paths.',
  heroes:Object.keys(heroes).length,trials:0,shapes:{}};
const output=path.join(root,'reports/aim229',tag+'-geometry.json');
function between(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i);
  assert(i>=0&&j>i);return s.slice(i,j);
}
class Vector {
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  project(){this.y=-this.z/100;this.x/=100;return this;}
}
const mesh=()=>({position:new Vector(),scale:new Vector(),material:{color:{setHex(){},copy(){}}},rotation:{},geometry:{dispose(){}}});
function setup(ctx){
  const m=ctx.meta,src=fs.readFileSync(path.join(root,m.game,'assets',m.runtime),'utf8');
  assert.equal(W.sha(src),m.runtimeSHA256);
  const code=between(src,'function indicatorSkill(','const tacticalAimLineGeo=')+
    between(src,'let tacticalConeKey=','window.__TACTICALUI=')+
    between(src,'/* AIM227_BEGIN */','/* AIM227_END */')+
    src.match(/const opAimBase167=updateIndicator;[^\r\n]+/)[0]+
    '\nfunction run229(){updateIndicator();drawAim227();return tacticalAimSnapshot;}';
  let pathPoints=[];
  const fills=[];
  const point=(x,y)=>{assert(Number.isFinite(x)&&Number.isFinite(y));pathPoints.push([x-100,y-100]);};
  const paint={
    beginPath(){pathPoints=[];},moveTo:point,lineTo:point,
    fill(){fills.push(pathPoints);},
    rect(){},closePath(){},stroke(){},translate(){},rotate(){},setLineDash(){},save(){},restore(){},fillRect(){}
  };
  const vertices=new Float32Array(1800);
  const env={
    HEROES:heroes,hero:{},LAN:{active:true},SKILL_VFX_DATA:Object.fromEntries(Object.entries(heroes).map(([k,h])=>[k,h.skills])),
    reach:n=>n,ATTACK_RANGE:9,face:1,charX:0,charZ:0,mapCanvas:{style:{}},MOBILE149O:{aim:null},camera:{},cssW:200,cssH:200,
    mouseWorld:{},jungleDashPoint:p=>p,indicatorGroup:{},rangeRing:mesh(),cursorDot:mesh(),tgtLine:mesh(),tgtCone:mesh(),tgtDisk:mesh(),
    tgtRing:mesh(),conePivot:mesh(),tacticalAimLines:mesh(),tacticalAimVertices:vertices,tacticalTargetMarks:[],
    tacticalAimLineGeo:{attributes:{position:{array:vertices}},setDrawRange(start,count){this.drawRange={start,count};}},
    linePos:new Float32Array(12),lineGeo:{attributes:{position:{}}},exuDash23:null,swireAim158:{visible:false},tacticalUI:{hint:{}},
    THREE:{Vector3:Vector,Color:class{},CircleGeometry:class{dispose(){}}},uctx:paint,MAP:{layout:'ark-three-lane'},enemies:[]
  };
  vm.runInNewContext(code,env);
  return function(key,i,x,z,lan){
    Object.assign(env,{hero:{key},aiming:i,mouseWorld:{x,z}});env.LAN.active=lan;fills.length=0;
    const state=env.run229();
    return {state:JSON.stringify(state),shape:state.shape||'default',vertices:vertices.slice(0,state.vertices*3),fills};
  };
}
const before=setup(base),after=setup(next);
function checkEdges(row){
  const v=row.vertices, count=row.shape==='square'?8:['cone','line'].includes(row.shape)?100:128;
  const perimeter=row.fills[0];assert(perimeter,'Missing filling path '+row.state);
  const near=(p,j)=>Math.hypot(p[0]-v[j],p[1]-v[j+2])<.001;
  for(let k=0;k<count*3;k+=6){
    assert(perimeter.some((p,i)=>{
      const q=perimeter[(i+1)%perimeter.length];
      return (near(p,k)&&near(q,k+3))||(near(p,k+3)&&near(q,k));
    }),'Missing perimeter segment '+k/6+' of '+row.state);
  }
}
for(const [k,h] of Object.entries(heroes))for(let i=0;i<h.skills.length;i++){
  for(const lan of [true,false])for(const [x,z] of [[0,0],[-3,2],[5,-4],[200,140],[-90,-200]]){
    const a=before(k,i,x,z,lan),b=after(k,i,x,z,lan);
    assert.equal(b.state,a.state);assert.deepEqual(b.vertices,a.vertices);
    checkEdges(b);
    report.trials++;
    report.shapes[b.shape]=(report.shapes[b.shape]||0)+1;
  }
}
report.passed=true;
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(report.trials,report.shapes);
