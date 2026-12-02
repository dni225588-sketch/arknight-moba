'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),A=require('./add-theresis.cjs'),root=path.resolve(__dirname,'..'),args={};
for(const x of process.argv.slice(2)){const m=/^--tag=(b[1-9][0-9]*)$/.exec(x);assert(m&&!args.tag);args.tag=m[1];}
const tag=args.tag||'b1',source='docs/releases/PERF-005-'+tag+'-source.json',read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p));
const m=json(source),b=json(m.inherited.source),body=s=>{const r=A.browserCoreRange(s);return s.slice(r.bodyStart,r.bodyEnd);};
const base=read(b.game+'/assets/'+b.runtime).toString(),target=read(m.game+'/assets/'+m.runtime).toString();
let expectedCore=read(b.game+'/lan-core.cjs').toString(),expectedBody=body(base);
const layers=m.layers.filter(x=>x.name.startsWith('art-source/perf005/')).map(x=>{assert.equal(W.fileHash(path.join(root,x.name)),x.sha256);return x;});
assert(layers.length);for(const l of layers){const api=require(path.join(root,l.name));if(api.patchCore){expectedCore=api.patchCore(expectedCore);expectedBody=api.patchCore(expectedBody);}}
assert.equal(read(m.game+'/lan-core.cjs').toString(),expectedCore);assert.equal(body(target),expectedBody);
assert.equal(W.sha(expectedCore),m.coreSHA256);assert.equal(W.sha(target),m.runtimeSHA256);
for(const k of ['configSHA256','mapSHA256','solidsSHA256'])assert.equal(m[k],b[k]);
const out='reports/perf005/actual-core-'+tag+'.json',report={schema:1,id:'PERF-005-actual-core-'+tag,passed:true,runtimeSHA256:m.runtimeSHA256,fingerprint:W.fingerprint(m),source:{path:source,sha256:W.fileHash(path.join(root,source))},
 parentRuntimeSHA256:b.runtimeSHA256,actualServerEqualsMaintainedTransform:true,actualEmbeddedEqualsMaintainedTransform:true,embeddedCoreSHA256:W.sha(expectedBody),layers,
 scope:'Bind actual assembled server/embedded bytes to the tested maintenance transforms. Each engine preserves its own parent; no general client/server parity assertion.',
 limitations:['Source binding complements behavioral tests; it does not independently prove gameplay, visuals, FPS, package or network acceptance.']};
assert(!fs.existsSync(path.join(root,out)));fs.writeFileSync(path.join(root,out),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:true,out}));
