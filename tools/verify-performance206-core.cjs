'use strict';
// Bind the controlled engine equality evidence to the bytes actually assembled.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),W=require('./workflow.cjs'),A=require('./add-theresis.cjs'),V=require('../art-source/performance206/vision.cjs');
const a={};for(const x of process.argv.slice(2)){const m=/^--(tag)=(b[1-9][0-9]*)$/.exec(x);assert(m&&!a.tag);a.tag=m[2];}
const tag=a.tag||'b2',source='docs/releases/PERF-004-'+tag+'-source.json',b=require('../docs/releases/HEX-007-b1-source.json');
const read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),sha=W.sha,m=json(source),test='reports/mapperf206/vision-equality-perf.json',v=json(test);
const oldRuntime=read(b.game+'/assets/'+b.runtime).toString(),runtime=read(m.game+'/assets/'+m.runtime).toString();
const body=s=>{const r=A.browserCoreRange(s);return s.slice(r.bodyStart,r.bodyEnd);};
assert(v.passed&&v.simulation.length===4&&v.simulation.every(x=>x.passed));
assert.equal(v.moduleSHA256,W.fileHash(path.join(root,'art-source/performance206/vision.cjs')));
assert.equal(v.fingerprint.runtimeSHA256,b.runtimeSHA256);assert.equal(v.fingerprint.coreSHA256,b.coreSHA256);
assert.equal(read(m.game+'/lan-core.cjs').toString(),V.patchCore(read(b.game+'/lan-core.cjs').toString()),'Actual server core exactly equals tested transformation');
assert.equal(body(runtime),V.patchCore(body(oldRuntime)),'Actual embedded core exactly equals tested transformation');
assert.equal(sha(runtime),m.runtimeSHA256);assert.equal(W.fileHash(path.join(root,m.game,'lan-core.cjs')),m.coreSHA256);
assert.equal(m.configSHA256,b.configSHA256);assert.equal(m.mapSHA256,b.mapSHA256);assert.equal(m.solidsSHA256,b.solidsSHA256);
const result={schema:1,id:'PERF-004-'+tag+'-actual-core-equivalence',passed:true,runtimeSHA256:m.runtimeSHA256,fingerprint:W.fingerprint(m),
 source:{path:source,sha256:W.fileHash(path.join(root,source))},testedParentRuntimeSHA256:b.runtimeSHA256,
 transformedServerCoreSHA256:m.coreSHA256,transformedEmbeddedCoreSHA256:sha(body(runtime)),
 referenceEvidence:{path:test,sha256:W.fileHash(path.join(root,test))},exactServerBytes:true,exactEmbeddedBytes:true,
 unchangedConfigMapAndSolids:true,scope:'Only the two PERF206 vision transformations; four controlled server/embedded normal/hex engine comparisons. No assertion that server and embedded cores equal each other.',
 limitations:['Source equivalence binds the existing controlled engine test to this actual candidate; it is not a full-character, full-match, mobile, GPU or WAN acceptance.']};
const out='reports/mapperf206/actual-core-'+tag+'.json';assert(!fs.existsSync(path.join(root,out)));fs.writeFileSync(path.join(root,out),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:true,out,runtimeSHA256:m.runtimeSHA256}));
