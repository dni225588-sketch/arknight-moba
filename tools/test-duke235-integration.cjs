'use strict';
// Run the original scenarios on this candidate. Preserve the historical fixtures and their receipts.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const tag=process.argv[2],test=process.argv[3],root=path.resolve(__dirname,'..');
assert(/^b[2-9]\d$/.test(tag));
const c=require('../.local/duke234/'+tag+'.json');
const {meta,fp}=W.context(root,c);
assert.equal(meta.previewId,'BOSS-235-'+tag);
const fixtures={network:'test-duke234-network.cjs',control:'accept211-control.cjs',core:'test-duke234.cjs',column:'test-duke234-column.cjs'};
assert(fixtures[test]);
const dir=path.join(root,'reports/duke235',tag,'fixtures');fs.mkdirSync(dir,{recursive:true});
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const fixture=path.join(dir,fixtures[test]);
let code=read(fixtures[test]);
const swap=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)};
if(test==='network')swap("'docs/releases/BOSS-234-'+tag+'-source.json'","require('../.local/duke234/'+tag+'.json').source");
if(test==='control')swap("path.join(__dirname,'test-duke234-network.cjs')",JSON.stringify(path.join(dir,fixtures.network)));
if(test==='core')swap("assert.equal(m.events.filter(e=>e.action==='stun').length,1);","assert.deepEqual(m.events.filter(e=>e.action==='stun').map(e=>+e.duration.toFixed(2)),[0.35,+(0.7+rank*0.1).toFixed(2)]);");
if(test==='core')swap('reports/duke234/core-','reports/duke235/baseline-core-');
if(test==='column'){
 swap('tx:24,tz:0','tx:32,tz:0');swap(':[24,0]',':[32,0]');
}
code=code.replaceAll('reports/duke234','reports/duke235').replaceAll('BOSS-234','BOSS-235');
fs.writeFileSync(fixture,code);
new Function('require','__dirname','__filename',code)(require,__dirname,fixture);
