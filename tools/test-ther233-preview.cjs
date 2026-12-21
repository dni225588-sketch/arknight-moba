'use strict';
// Compare the installed indicator helpers to the measured projectile edges.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),W=require('./workflow.cjs');
const tag=process.argv[2],root=path.resolve(__dirname,'..');
assert(/^m[1-9]\d*$/.test(tag));
const ctx=W.context(root,require('../.local/ther233/'+tag+'.json'));
const runtime=fs.readFileSync(path.join(root,ctx.meta.game,'assets',ctx.meta.runtime),'utf8');
assert.equal(W.sha(runtime),ctx.fp.runtimeSHA256);
const slice=runtime.slice(runtime.indexOf('function theresisEligible233('),runtime.indexOf('// THER-233: only the two directional phases'));
assert(slice&&slice.length<5000);
const target={id:'u',x:12,z:0,kind:'hero',alive:true,team:'E'},me={id:'p',x:0,z:0,team:'A'};
const LAN={me,snapshot:{time:22,units:[me,target]}};
const {end,marks}=new Function('LAN','charX','charZ',slice+';return {end:theresisEnd233,marks:theresisMarks233}')(LAN,0,0);
const tests=[];
function check(label,i,expected){
  const range=i===0?22:18,t=end({x:3,z:0},range);
  assert.deepEqual(t,{x:range,z:0});
  const rows=marks(i,t,{width:i===0?3.2:1.1,shape:'line'}).map(u=>u.id);
  assert.deepEqual(rows,expected,label);tests.push({label,rows});
}
for(const [i,half] of [[0,1.6],[1,.55]]){
  target.z=half+.74;check('inside '+i,i,['u']);
  target.z=half+.76;check('outside '+i,i,[]);
  target.bodySize=1.1;check('larger body '+i,i,['u']);delete target.bodySize;
}
target.z=0;
LAN.snapshot.units.push({...target,x:5,id:'ally',team:'A'});
check('ally intercepts E orb',1,[]);
check('ally does not block Q',0,['u']);
LAN.snapshot.units.at(-1).team='E';
check('nearest orb target',1,['ally']);
check('piercing Q',0,['u','ally']);
target.visible=false;check('hidden',0,['ally']);
assert.deepEqual(marks(2,{x:0,z:0},{shape:'self'}),[]);
assert.deepEqual(marks(1,{x:0,z:0},{shape:'self'}),[]);
const report={task:'THER-233-01',tag,passed:true,tests,sourceSHA256:ctx.entry.sourceSHA256,runtimeSHA256:ctx.fp.runtimeSHA256,
  fingerprint:ctx.fp,harnessSHA256:W.fileHash(__filename),method:'Actual helpers, synthetic snapshot geometry, stationary targets. Not a moving-target hit guarantee.'};
fs.writeFileSync(path.join(root,'reports/ther233/geometry-'+tag+'.json'),JSON.stringify(report,null,2)+'\n');
console.log('Indicator helper cases passed',tests.length,'plus E1 and R');
