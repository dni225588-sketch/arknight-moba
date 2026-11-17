'use strict';
// Test-only preservation of a later installed Viviana module during older
// installers' exact round-trip proofs. Never used to prepare an engine input.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const V=require('../art-source/viviana196/patch-core.cjs'),C=require('../art-source/viviana196/client-patch.js');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),evidence=[];
const anchors=['const MAP_CATALOG17=','const MODEL_HEIGHT153=','\ninitClient23();'];
function one(s,n){const at=s.indexOf(n);assert(at>=0&&s.indexOf(n,at+n.length)<0,'Unique exact Viviana proof boundary required: '+n);return at;}
function peelNotice(source){const begin='/* NOTICE195_BEGIN */',end='/* NOTICE195_END */';if(!source.includes(begin)){assert(!source.includes(end));return{bare:source,restore:s=>s,sha256:null};}
 const a=one(source,begin),b=one(source,end)+end.length;assert.equal(source[a-1],'\n');assert.equal(source[b],'\n');
 const text=source.slice(a-1,b),body=source.slice(a,b);
 assert.equal(sha(body),'2d3726d489dc4a6bc901c10a9a931ac53b6da306bda37ff8417be3a1c1402491','Only exact original 1955 release notice may be preserved by this proof adapter');
 const bare=source.slice(0,a-1)+source.slice(b),restore=s=>{const i=one(s,'\ninitClient23();');return s.slice(0,i)+text+s.slice(i);};
 assert.equal(restore(bare),source,'Release notice peel/restore must preserve every original byte');return{bare,restore,sha256:sha(body)};
}
function peelClient(source){let bare=source;const blocks=[];
 for(const[m,anchor]of C.MARKERS.map((m,i)=>[m,anchors[i]])){
  if(!bare.includes(m.begin)){assert(!bare.includes(m.end),'Orphan Viviana client boundary');continue;}
  const a=one(bare,m.begin),b=one(bare,m.end)+m.end.length;assert.equal(bare[a-1],'\n');assert.equal(bare[b],'\n');
  const text=bare.slice(a-1,b+1);bare=bare.slice(0,a-1)+bare.slice(b+1);blocks.push({anchor,text,sha256:sha(text)});
 }
 function restore(s){for(const b of blocks){const at=one(s,b.anchor);s=s.slice(0,at)+b.text+s.slice(at);}return s;}
 assert.equal(restore(bare),source,'Viviana client peel/restore must preserve every original byte');
 if(blocks.length){assert.equal(blocks.length,3,'All three original Viviana client blocks are required');const {HERO}=require('../heroes/viviana.cjs');assert.equal(C.patchRuntime(bare,{hero:HERO,assets:C.loadAssets(),externalAssets:true}),source,'All installed Viviana client blocks must equal exact authored strip/reapply');}
 return{bare,restore,blocks};
}
function core(source,operation){if(!source.includes(V.BEGIN))return operation(source);
 const bare=V.stripCore(source);assert.equal(V.patchCore(bare),source,'Known installed Viviana core and all five anchors must invert exactly before proof normalization');
 const out=V.patchCore(operation(bare));evidence.push({scope:'pure-core-installer-proof',sourceSHA256:sha(source),bareSHA256:sha(bare),resultSHA256:sha(out),exactVivianaInverse:true});return out;
}
function runtime(source,operation){if(!source.includes(V.BEGIN)&&!source.includes(C.MARKERS[0].begin))return operation(source);
 const c=peelClient(source),notice=peelNotice(c.bare),has=notice.bare.includes(V.BEGIN),bare=has?V.stripRuntime(notice.bare):notice.bare;
 if(has)assert.equal(V.patchRuntime(bare),notice.bare,'Known installed Viviana embedded core must invert exactly before proof normalization');
 let out=operation(bare);if(has)out=V.patchRuntime(out);out=notice.restore(out);out=c.restore(out);
 evidence.push({scope:'pure-runtime-installer-proof',sourceSHA256:sha(source),bareSHA256:sha(bare),resultSHA256:sha(out),exactVivianaInverse:has,retainedNotice195SHA256:notice.sha256,clientBlocks:c.blocks.map(({anchor,sha256})=>({anchor,sha256}))});return out;
}
function install({configSource=null}={}){
 // Original test modules and their assertions remain byte-identical. These two
 // proof adapter exports are scoped to this worker's isolated Node process.
 const BPath=require.resolve('./bounty1953-test-compat.cjs'),B=require(BPath);
 require.cache[BPath].exports={...B,core:(s,fn)=>core(s,x=>B.core(x,fn)),runtime:(s,fn)=>runtime(s,x=>B.runtime(x,fn))};
 const PPath=require.resolve('../art-source/bounty1953/patch.js'),P=require(PPath);
 require.cache[PPath].exports={...P,patchCore:s=>core(s,P.patchCore),patchRuntime:s=>runtime(s,P.patchRuntime)};
 const configs=[];for(const role of ['ew195','logos195']){const filename=require.resolve('../art-source/'+role+'/patch.js'),original=require(filename);configs.push({filename,original});require.cache[filename].exports={...original,patchConfig:function(s,...args){const out=original.patchConfig(s,...args);if(s!==configSource||out===s)return out;assert.equal(out+'\n',s,'Only a single final LF may differ in the exact installed config proof');evidence.push({scope:'pure-config-installer-proof',role,sourceSHA256:sha(s),originalReturnSHA256:sha(out),preservedSingleTerminalLF:true,resultSHA256:sha(s)});return s;}};}
 return()=>{require.cache[BPath].exports=B;require.cache[PPath].exports=P;for(const {filename,original}of configs)require.cache[filename].exports=original;};
}
module.exports={core,runtime,peelClient,install,evidence};
