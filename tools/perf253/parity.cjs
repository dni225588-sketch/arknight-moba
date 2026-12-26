'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),W=require('../workflow.cjs');
process.chdir(path.join(__dirname,'../..'));
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
function game(doc){
 const c=JSON.parse(fs.readFileSync(doc)),r=fs.readFileSync(c.game+'/assets/'+c.runtime,'utf8');
 assert.equal(W.sha(r),c.runtimeSHA256);return {r,c};
}
const {r:base,c:old}=game('docs/releases/2.5.2-source.json'),{r,c}=game('.local/perf253/'+tag+'-source.json');
assert.equal(W.sha(require('./patch.cjs')(base)),c.runtimeSHA256);
for(const k of ['configSHA256','coreSHA256','embeddedCoreSHA256','capability'])assert.equal(c[k],old[k]);
const ref=JSON.parse(fs.readFileSync('docs/releases/2.5.2-files.json')).files,updated=JSON.parse(fs.readFileSync('.local/perf253/'+tag+'-files.json')).files;
let assets=0;
for(const [k,v]of Object.entries(ref))if(k.startsWith('assets/')&&k!=='assets/'+old.runtime&&k!=='assets/'+old.bootstrap){assert.deepEqual(updated[k],v,k);assets++}
function extract(text){
 return [...text.matchAll(/function bind\(s,p,clock\)\{/g)].map(m=>{
  const at=text.indexOf('function update(s){const a=owned.get(s);',m.index);
  const end=text.indexOf('return{adopt,update,bind,adoptOrdinary',at);assert(end>at&&at>m.index);
  return new Function('owned','NATIVE10',`
   const defaults194={},clamp=n=>Math.max(0,Math.min(1,n)),scalar=(n,d)=>n??d;
   const gradient=(x,t,r)=>x.map(n=>n+r*t),stream=(x,t,r)=>x?gradient(x,t,r):[0,0,0,0];
   ${text.slice(text.lastIndexOf('function parameters(m)',m.index),text.indexOf('s.mat.uniformsNeedUpdate=true;return true;',m.index)+'s.mat.uniformsNeedUpdate=true;return true;'.length)}}
   ${text.slice(at,end)}
   return {update,bind}`);
 });
}
function test(factory,code,custom){
 const owned=new Map(),clock={clock:0},hooks=factory(owned,clock);
 const output=()=>({array:new Float32Array(12)});
 const uv=new Proxy({}, {get(obj,k){return obj[k]??={value:{set(...a){this.args=a},fromArray(a){this.args=[...a]}}}}});
 const s={mesh:{parent:{}},mat:{uniforms:uv},geo:{attributes:{nativeA194:output(),nativeB194:output(),tint10:output()}},particles:[{age:.29,life:.9},{age:.55,life:.54},{age:.12,life:.8,random:.71}]};
 const a={family:code%5,material:{shader:'a',mflt:{_Opacity:.7},mcol:{_MainColor:[1,.4,.3,.9]}},customOn:custom,custom:{enabled:custom,streams:[[1,2,-3,4],[3,4,5,6]],rendererStreams:[21,code,37,32,38]},startColor:[1,.4,.3,.9],colorOverLifetime:{enabled:true,gradient:[.8,.5,.1,.7]}};
 owned.set(s,a);hooks.bind(s);
 const states=[];
 for(let frame=1;frame<=4;frame++){
  clock.clock=frame*.03;
  if(frame===3)hooks.bind(s,{_Opacity:.25},.4);
  for(const p of s.particles)p.age+=.01;
  hooks.update(s);
  states.push(JSON.stringify({data:s.geo.attributes,values:uv}));
 }
 s.mesh.parent=null;assert(!hooks.update(s)&&!owned.has(s));
 return states;
}
const sources=extract(base),after=extract(r);assert.equal(sources.length,4);assert.equal(after.length,4);
let tests=0;
for(let i=0;i<4;i++)for(let k=30;k<=39;k++)for(const active of [true,false]){
 assert.deepEqual(test(sources[i],k,active),test(after[i],k,active));tests++;
}
const result={passed:true,runtimeSHA256:c.runtimeSHA256,base:old.runtimeSHA256,tests,assets,authorityIdentical:true};
fs.writeFileSync('reports/perf253/'+tag+'/parity.json',JSON.stringify(result,null,2));console.log(result);
