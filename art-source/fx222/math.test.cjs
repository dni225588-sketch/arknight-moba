'use strict';
// PERF-222-02. Compare the actual particle matrix writers with their frozen
// parents, using Three from each game. No renderer or graphics context is needed.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {apply,strip}=require('./patch.cjs');
const root=path.resolve(__dirname,'../..');
const threeHash='72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272';
const hash=data=>createHash('sha256').update(data).digest('hex');

function section(src,start,end,include=false){
  const a=src.indexOf(start), b=src.indexOf(end,a+start.length);
  assert(a>=0 && src.lastIndexOf(start)===a && b>a && b-a<4000,'runtime anchors: '+start);
  return src.slice(a,b+(include?end.length:0));
}
const statement=(src,start)=>section(src,start,';',true);

function writers(src,THREE,patched){
  // Keep the actual initialization and both alternate stretch branches. Reuse
  // scratch objects across writes to catch stale rotation on near-zero velocity.
  const common=section(src,'const sz=a.size*(r.enabled.size?', 's.mesh.setMatrixAt(count,nTmp10.matrix);',true);
  const ew=section(src,'window.__NATIVE_PARTICLE194.position(s,a,point.position);','s.mesh.setMatrixAt(count++,point.matrix);',true);
  for(const [block,obj,quat,methods] of [
    [common,'nTmp10','rotParticle222',['setFromAxisAngle','setFromAxisAngle']],
    [ew,'point','ewRot222',['setFromEuler','setFromAxisAngle']]
  ]){
    const target=patched?quat:obj+'.quaternion';
    assert.deepEqual(block.split(target+'.').slice(1).map(v=>v.split('(')[0]),methods);
    if(patched) {
      assert(!block.includes(obj+'.quaternion')&&!block.includes(obj+'.updateMatrix('));
      assert(block.includes(obj+'.matrix.compose('+obj+'.position,'+quat+','+obj+'.scale)'));
    } else assert(block.includes(obj+'.updateMatrix()'));
  }
  const code=[
    section(src,'function fx3curve(c,f){','function fx3vel('),
    section(src,'function nCurve10(c,t,fallback=1){',src.includes('/* PERF-219 PARTICLE PASS */')?'/* PERF-219 PARTICLE PASS */':'function nKeys10('),
    section(src,'function position(s,p,out){','function trailValid(t){'),
    'const owned=new WeakMap(),window={__NATIVE_PARTICLE194:{position}};',
    statement(src,'const nPlane10='),statement(src,'const stretchedVelocity157='),
    statement(src,'const newFxHeroes157='),statement(src,'const point=new THREE.Object3D()'),
    patched?statement(src,'const rotParticle222='):'',
    '({native(s,a,count){const r=s.r,t=a.age/a.life,'+statement(src,'stretch1513=!r.mesh')+common+'},',
    'ew(s,a,count){const r=s.r,t=a.age/a.life;'+ew+'}})'
  ].join('\n');
  return vm.runInNewContext(code,{THREE},{filename:patched?'perf222-writers.js':'original-writers.js'});
}

function compare(THREE,oldWrite,newWrite,kind){
  let seed=0xa5222;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const signed=()=>random()*2-1, angle=()=>signed()*Math.PI*4;
  const vec=()=>new THREE.Vector3(signed()*30,signed()*30,signed()*30);
  const curve={t:[0,.25,1],v:[1,-.2,1.1]};
  const value=()=>({state:3,min:signed(),max:random()*3});
  const n=2048;
  const geometry=new THREE.BufferGeometry(),material=new THREE.MeshBasicMaterial();
  const meshes=[0,1].map(()=>new THREE.InstancedMesh(geometry,material,n+2));
  const [a,b]=meshes.map(m=>m.instanceMatrix.array);
  for(const arr of [a,b]){assert(arr instanceof Float32Array);arr.fill(NaN);}
  for(let i=0;i<n;i++){
    const mesh=!!(i&1), stretch=!!(i&2);
    const vel=[new THREE.Vector3(),new THREE.Vector3(0,0,2),new THREE.Vector3(1e-5,-1e-5,1),
      new THREE.Vector3(.00011,0,0),vec(),vec(),vec(),vec()][(i>>2)&7];
    const r={mesh,renderMode:stretch?1:0,enabled:{size:!(i&32)},sizeSeparate:true,
      sizeCurve:{state:1,max:2,curve},sizeSpeed:value(),nativeRotation3D:{enabled:!(i&64),x:value(),y:value()},
      nativeSize3D:{enabled:!(i&128),y:value(),z:value()},
      nativeSizeOverLife:{enabled:!(i&256),separateAxes:!!(i&512),x:value(),y:value(),z:value()},
      lengthScale:i%3?2*signed():undefined,velocityScale:i%5?signed():undefined};
    const scale=new THREE.Vector3(3*signed(),4*signed(),random()*2);
    const transform=new THREE.Matrix4();
    if(i&1024)transform.compose(vec(),new THREE.Quaternion().setFromEuler(new THREE.Euler(angle(),angle(),angle())),scale);
    const system={c:{hero:kind==='ew'?'wisdel':i%7?'chen':'logos',slot:2},r,transform,scale};
    const particle={age:random(),life:1,p:vec(),vel,rot:i%11?angle():0,size:i%13?random()*5:0,random:random()};
    oldWrite({...system,mesh:meshes[0]},particle,i+1);
    newWrite({...system,mesh:meshes[1]},particle,i+1);
  }
  // Compare all bits including the sign of zero. Unwritten slots or a bad
  // offset must fail even if both writers make the same mistake.
  const bitsA=new Uint32Array(a.buffer),bitsB=new Uint32Array(b.buffer);
  for(let i=0;i<a.length;i++){
    if(i<16||i>=a.length-16)assert(Number.isNaN(a[i])&&Number.isNaN(b[i]));
    else assert(Number.isFinite(a[i])&&Number.isFinite(b[i]));
    assert.equal(bitsA[i],bitsB[i],kind+' matrix '+(i>>4)+' element '+(i%16));
  }
}

for(const [id,tag] of [[219,'c16'],[218,'l7']]){
  test('PERF-222-02 '+tag+' particle rotations match Three r150 Float32 matrices',async t=>{
    const meta=require('../../docs/releases/PERF-'+id+'-'+tag+'-source.json');
    const assets=path.join(root,meta.game,'assets');
    const original=fs.readFileSync(path.join(assets,meta.runtime),'utf8');
    assert.equal(hash(original),meta.runtimeSHA256);
    const file=path.join(assets,threeHash+'.js');
    assert.equal(hash(fs.readFileSync(file)),threeHash);
    const THREE=require(file);
    assert.equal(THREE.REVISION,'150');
    const patched=apply(original);
    assert(strip(patched)===original,'strip must restore the parent exactly');
    const before=writers(original,THREE,false),after=writers(patched,THREE,true);
    for(const kind of ['native','ew']){
      await t.test(kind+' 2048 transformed instances',()=>compare(THREE,before[kind],after[kind],kind));
    }
  });
}
