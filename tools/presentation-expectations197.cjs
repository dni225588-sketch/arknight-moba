'use strict';
// Exact authored-block expectations for retained legacy tests. This transforms
// expected strings only; it never replaces the runtime read by a test or an
// engine. The separate release test proves all whole-runtime patches invert.
const assert=require('node:assert/strict');
const rules=[...require('../art-source/optimization197/pc-load.cjs').rules,...['render','dom'].flatMap(n=>require('../art-source/optimization197/'+n+'.cjs').edits.map(([before,after])=>({before,after,count:1}))),...['fx-budget','logos-idle'].map(n=>({...require('../art-source/optimization197/'+n+'.cjs'),count:1}))];
function expected(source){let out=source;for(const{before,after,count}of rules){const markers=[...after.matchAll(/\/\* ([A-Z_0-9]+_BEGIN) \*\//g)].map(m=>m[0]);if((after.includes(before)&&out.includes(after))||markers.some(m=>out.includes(m))||!out.includes(before))continue;const n=out.split(before).length-1;assert(n<=count,'Unexpected authored fragment count');out=out.replaceAll(before,after);}return out;}
// JSON writers omit the release file's single terminal LF. Preserve it only
// when every preceding byte is identical; no JSON reserialization is hidden.
function terminalLF(source,result){return result+'\n'===source?source:result;}
module.exports={expected,terminalLF};
