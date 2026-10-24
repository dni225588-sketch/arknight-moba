'use strict';
// Produces a separate, reviewable candidate. Integration owns the linked runtime,
// author visuals, content hash and manifest update as one atomic step.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),Q=require('../art-source/theresis192/q-visuals.js');
module.exports=Q;
if(require.main===module){
 const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3),src=arg('in'),dest=arg('out');assert(src&&dest,'--in=<runtime> --out=<separate-candidate> required');
 const input=path.resolve(src),output=path.resolve(dest);assert.notEqual(input,output,'This tool must not overwrite its input');
 const source=fs.readFileSync(input,'utf8'),candidate=Q.buildRuntime(source);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,candidate);
 console.log(JSON.stringify({changed:candidate!==source,input,output,bytes:Buffer.byteLength(candidate),sha256:crypto.createHash('sha256').update(candidate).digest('hex'),waveFactor:Q.waveFactor,releaseFactor:Q.releaseFactor}));
}
