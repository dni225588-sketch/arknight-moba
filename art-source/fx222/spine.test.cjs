'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const {apply,strip}=require('./spine.cjs');
const root=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const anchor='const wangBodyDrawBase171=fxRenderer.drawSkeleton;';
const lib='assets/91ec70eca4973bb944622a24e9a64b37af7f48467fac960218c78909051bce0f.js';
const marker='/* PERF-222 SPINE LOCATIONS */';
const patch=apply(anchor);
for(const file of ['docs/releases/PERF-219-c16-source.json','docs/releases/PERF-218-l7-source.json']){
  test('PERF-222-01 Spine reversible on '+file,()=>{
    const p=JSON.parse(read(file)),input=read(p.game+'/assets/'+p.runtime);
    assert.equal(hash(input),p.runtimeSHA256);
    assert.equal(hash(read(p.game+'/'+lib)),path.basename(lib,'.js'));
    const result=apply(input);
    assert.equal(result.split(marker).length,2);
    assert.equal(strip(result),input);
    assert.equal(apply(result),result);
    assert.equal(strip(input),input);
  });
}
test('PERF-222-01 fail closed on corrupt or ambiguous source',()=>{
  assert.throws(()=>apply(''));
  assert.throws(()=>apply(anchor+anchor));
  assert.throws(()=>strip(patch+patch));
  assert.throws(()=>strip(patch.replace('locations.get(name)','locations.get(0)')));
});
const src=JSON.parse(read('docs/releases/PERF-219-c16-source.json'));
function fixture(mobile=false) {
  // Use the shipped library with synthetic WebGL calls. No rendering benchmark.
  const c=vm.createContext({window:{},MOBILE_BOOT177:mobile,LAN:{token:null},local23:{}});
  vm.runInContext(read(src.game+'/'+lib),c);
  const {Mesh,Shader}=c.spine.webgl;
  const calls={attributes:0,uniforms:0,enables:0,lost:false};
  const events=[];
  const gl={
    isContextLost(){return calls.lost;},
    getAttribLocation(p,k){calls.attributes++;return p?.[k]??-1;},
    getUniformLocation(p,k){calls.uniforms++;return p?.uniforms?.[k]??null;},
    FLOAT:5126,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963
  };
  for(const name of ['bindBuffer','vertexAttribPointer','enableVertexAttribArray','disableVertexAttribArray'])
    gl[name]=(...args)=>events.push([name,...args]);
  const context={gl};
  const shader=()=>Object.assign(Object.create(Shader.prototype),{context,program:{pos:0,uv:1,col:2,uniforms:{pos:{}}}});
  const mesh=Object.assign(Object.create(Mesh.prototype),{context,attributes:[{name:'pos',numElements:2},{name:'uv',numElements:2},{name:'col',numElements:4}],verticesBuffer:1,indicesBuffer:2,indicesLength:6,elementsPerVertex:8});
  const enabled=function(next){calls.enables++;return next;};
  const output=c.fxRenderer={batcher:{},batcherShader:shader(),enableRenderer:enabled};
  vm.runInContext(patch,c);
  return {c,calls,context,output,shader,mesh,events,enabled};
}
test('PERF-222-01 same Mesh.bind/unbind calls, including attribute zero and distinct uniform keys',()=>{
  const {output:r,calls,mesh,events,shader}=fixture(),sh=r.batcherShader;
  const native=shader(),draw=s=>{mesh.bind(s);mesh.unbind(s);};
  draw(native);
  const expected=events.splice(0);
  assert.equal(calls.attributes,6);
  assert.equal(r.enableRenderer(r.batcher),r.batcher);
  for(let i=0;i<3;i++){
    draw(sh);
    assert.deepEqual(events.splice(0),expected);
    assert.equal(sh.getAttributeLocation('pos'),0);
    assert.equal(sh.getUniformLocation('pos'),sh.program.uniforms.pos);
  }
  assert.equal(calls.attributes,9);
  assert.equal(calls.uniforms,1);
  assert.equal(calls.enables,1);
  assert(!Object.hasOwn(native,'getAttributeLocation'));
});
test('PERF-222-01 restore, new GL context, invalid program and dynamic shader swap',()=>{
  const {output:r,calls,shader,context}=fixture(),sh=r.batcherShader;
  r.enableRenderer(r.batcher);
  assert.equal(sh.getAttributeLocation('pos'),0);
  const old=sh.getUniformLocation('pos');
  sh.program={pos:3,uniforms:{pos:{}}};
  assert.equal(sh.getAttributeLocation('pos'),3);
  assert.notEqual(sh.getUniformLocation('pos'),old);
  context.gl={...context.gl};
  assert.equal(sh.getAttributeLocation('pos'),3);
  calls.lost=true;
  assert.equal(sh.getAttributeLocation('pos'),3);
  calls.lost=false;
  assert.equal(sh.getAttributeLocation('pos'),3);
  assert.equal(calls.attributes,5);
  sh.program=null;
  assert.throws(()=>sh.getAttributeLocation('pos'),/Couldn't find/);
  const alt=r.batcherShader=shader();
  r.enableRenderer(r.batcher);
  assert.equal(alt.getAttributeLocation('pos'),0);
  assert.equal(alt.getAttributeLocation('pos'),0);
  assert.equal(calls.attributes,7);
});
test('PERF-222-01 no failed lookup or thrown error is cached',()=>{
  const {output:r,calls}=fixture(),sh=r.batcherShader;
  r.enableRenderer(r.batcher);
  for(let i=0;i<2;i++){
    assert.throws(()=>sh.getAttributeLocation('none'),/Couldn't find/);
    assert.throws(()=>sh.getUniformLocation('none'),/Couldn't find/);
  }
  assert.equal(calls.attributes,2);
  assert.equal(calls.uniforms,2);
});
test('PERF-222-01 mobile, online, replay, inactive and non-batcher preserve native lookups',()=>{
  const mobile=fixture(true);
  assert.equal(mobile.output.enableRenderer,mobile.enabled);
  const {c,output:r,calls}=fixture(),sh=r.batcherShader;
  r.enableRenderer({});
  assert(!Object.hasOwn(sh,'getUniformLocation'));
  c.LAN.token='online';r.enableRenderer(r.batcher);
  assert(!Object.hasOwn(sh,'getAttributeLocation'));
  c.LAN.token=null;r.enableRenderer(r.batcher);
  for(const [target,key,val] of [[c.LAN,'token','online'],[c.window,'__REPLAY165',{active:true}],[c,'local23',null]]){
    const prev=target[key],n=calls.attributes;
    target[key]=val;
    sh.getAttributeLocation('pos');sh.getAttributeLocation('pos');
    assert.equal(calls.attributes,n+2);
    target[key]=prev;
  }
});
