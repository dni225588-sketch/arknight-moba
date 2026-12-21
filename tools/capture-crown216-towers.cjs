'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { captureDetails } = require('./detail-crown216.cjs');
const { fileHash } = require('./workflow.cjs');
const root = path.resolve(__dirname,'..');
const read = file => JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const before = process.argv.includes('--before');
const candidate = read('.local/crown216/'+(before?'c6':'current')+'.json');
const map = read(candidate.game+'/lan-config.json').map;
const previous = read('.local/crown216/c6.json');
for (const key of ['configSHA256','mapSHA256','solidsSHA256','coreSHA256']) {
  assert.equal(candidate.fingerprint[key],previous.fingerprint[key]);
}
const views = [
  ['蓝方外塔','A','mid','outer',25,24,19],
  ['红方内塔','E','top','inner',27,243,19],
  ['蓝方高地塔','A','mid','inhibitor',50,4,30],
  ['红方外塔','E','mid','outer',56,2,28],
];
const cameras = views.map(([name,team,lane,tier,elevation,yaw,span])=>{
  const t=map['towers'+team].find(t=>t.tier28===tier && t.lane===lane);
  assert(t);
  return {file:name+'.png',target:[t.x,4.65,t.z],width:1680,height:1260,span,elevation,yaw};
});
const directory = path.join(root,'reports/crown216',candidate.tag,'tower-details');
captureDetails({info:candidate,directory,cameras,validateScene(scene) {
  if (before) return;
  assert.equal(scene.towers.length,22);
  for(const team of ['A','E']) {
    const owned=scene.towers.filter(t=>t.team===team);
    assert.equal(owned.length,11);
    assert.equal(owned.filter(t=>t.variant==='outer').length,3);
    assert.equal(owned.filter(t=>t.variant==='reinforced').length,8);
  }
  for(const t of scene.towers)assert(t.triangles.high<=24000&&t.triangles.low<=10000);
}}).then(report=>{
  assert.equal(report.shots.length,views.length);
  for (const shot of report.shots) assert.equal(fileHash(path.join(directory,shot.file)),shot.sha256);
}).catch(e=>{console.error(e.stack);process.exitCode=1;});
