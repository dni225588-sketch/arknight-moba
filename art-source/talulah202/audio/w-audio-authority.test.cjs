'use strict';
// Verify against the actual server and embedded cores in memory only.
const fs = require('node:fs'), path = require('node:path');
const input = path.join(__dirname, '../../../tools/audit-talulah202-multivision.cjs');
const source = fs.readFileSync(input, 'utf8');
const marker = 'for(const [name,C] of Object.entries(engines))';
if (source.indexOf(marker) < 0) throw Error('Known independent match fixture missing');
const prefix = source.slice(0, source.indexOf(marker));
const body = `
const {makeTalulahAudio202}=require('../art-source/talulah202/audio/w-audio.cjs');
for(const [name,C] of Object.entries(engines)){
  const {m,p,e,e2}=fixture(C);e2.x=-20;e2.z=0;
  const calls=[],cancelled=[],a={request:(key,ev,opt)=>calls.push({key,ev,opt}),cancel:x=>cancelled.push(x)};
  const d=makeTalulahAudio202({clips:{bsnakeAttack:{},bsnakeImpact:{}}});
  assert(m.skill(p,1,p));let before=m.eventSeq;assert(m.skill(p,1,{x:e.x,z:e.z}));
  const snapshot=m.snapshot('A'),fresh=snapshot.events.filter(v=>v.id>before);
  const slash=fresh.find(v=>v.type==='talulah202'&&v.phase==='wSlash');assert(slash,'W recast missing');
  assert(fresh.some(v=>v.type==='hit'&&v.slot===1&&v.from===p.id&&v.to===e.id&&v.time===slash.time),'authoritative same-tick W hit missing');
  d.observe(snapshot,fresh,a);assert.deepEqual(calls.map(x=>x.key),['bsnakeAttack','bsnakeImpact']);
  d.observe(snapshot,fresh,a);assert.equal(calls.length,2,'duplicate snapshot replayed audio');
  d.reset();assert.equal(cancelled.length,1);
  console.log('PASS '+name+' actual W recast, landed hit, dedup and cleanup');
}`;
new Function('require', '__dirname', prefix + '\n' + body)(require('node:module').createRequire(input), path.dirname(input));
