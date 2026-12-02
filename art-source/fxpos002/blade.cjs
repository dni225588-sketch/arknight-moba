'use strict';

const assert = require('node:assert/strict');

// The server already distinguishes a charged impact from an ordinary one using
// its attack ID. Only change the presentation of the same attack.
function talulahChargedSwing002(unit, attackId, fresh) {
  if (unit.attack188?.id !== attackId) return false;
  if (unit.attack188.phase === 'windup' && unit.talulah202?.qCharges > 0) return true;
  return fresh.some(event => event.from === unit.id && event.attack188Id === attackId &&
    event.type === 'talulah202' && event.phase === 'qHit');
}

function updateTalulahWindup002(unit, pose, fresh) {
  if (pose.a.name === 'Skill_1' || !talulahChargedSwing002(unit, pose.attackId, fresh)) return;
  const charged = pose.v.skeleton.data.findAnimation('Skill_1');
  if (!charged) return;
  const entry = pose.v.state.setAnimation(0, charged.name, false);
  entry.mixDuration = .04;
  pose.a = charged;
  pose.point = walkContactMarker002(charged);
  pose.entry = entry;
  const hold = ATTACK_ANIMATION149X.holds.get(unit.id);
  if (hold?.attack188Id === pose.attackId) hold.animation = charged.name;
}

function walkContactMarker002(animation) {
  const marker = animation.timelines?.flatMap(timeline => timeline.events || [])
    .find(event => event.data?.name === 'OnAttack')?.time;
  return marker > 0 && marker < animation.duration ? marker : Math.max(.01, animation.duration * .35);
}

const poseHook = 'function walkPose188(u,event){';
const oldMarker = ` const marker=a.timelines?.filter(t=>t.events).flatMap(t=>t.events).find(e=>e.data?.name==='OnAttack')?.time;
 const point=marker>0&&marker<a.duration?marker:Math.max(.01,a.duration*.35);`;
const edits = [
  [poseHook, [talulahChargedSwing002, updateTalulahWindup002, walkContactMarker002]
    .map(fn => fn.toString()).join('\n') + '\nfunction walkPose188(u,event,fresh){'],
  ['let clip=attackClip149x(u);', `let clip=attackClip149x(u);
 if(u.hero==='talulah' && clip){
  const name=talulahChargedSwing002(u,event.attack188Id,fresh)?'Skill_1':
    u.talulah202?.wRemaining>0?'Skill_2_Attack':'Attack';
  const selected=clip.v.skeleton.data.findAnimation(name);
  if(selected)clip={v:clip.v,a:selected};
 }`],
  [oldMarker.replace(/\r?\n/g, '\r\n'), ' const point=walkContactMarker002(a);'],
  [")walkPose188(u,e);", ")walkPose188(u,e,fresh);"],
  ['else if(!p.pending)walkPoseTime188(p,Number(snap.time)||0);', `else if(!p.pending){
   if(u.hero==='talulah')updateTalulahWindup002(u,p,fresh);
   walkPoseTime188(p,Number(snap.time)||0);
  }`],
  // The overlay can still be showing the previous draw on a slow frame.
  // Record its rendered bone (also during clip transitions) and sample it until
  // the existing 140 ms contact window closes. No wall-clock expiry is needed.
  ["if(!['Attack','Skill_1','Skill_2_Attack'].includes(name)||!sk.scaleX||!sk.scaleY)return;",
    'if(!sk.scaleX||!sk.scaleY)return;'],
  ['sample.track=track;sample.name=name;sample.at=performance.now();',
    'sample.face=sk.scaleX<0?-1:1;'],
  ['const sk=model.skeleton,track=model.state?.getCurrent(0),name=track?.animation?.name;',
    'const sk=model.skeleton; /* last drawn sword pose */'],
  ['const track=view.state.getCurrent(0),sample=talulahBladeScreen001.seen.get(sk);',
    'const sample=talulahBladeScreen001.seen.get(sk);'],
  ['if(sample&&sample.name===latch.name&&track===sample.track&&performance.now()-sample.at<90&&NATIVE10.clock-latch.at<.14){',
    `if(!sample){h.g.root.visible=false;return true;}
  h.g.root.visible=true;
  if(!latch.acquired||NATIVE10.clock-latch.at<.14){
    latch.face=sample.face;`]
];

function replace(source, pairs) {
  for (const [before, after] of pairs) {
    assert.equal(source.split(before).length, 2, 'Unexpected Talulah hook ' + before.slice(0, 80));
    source = source.replace(before, () => after);
  }
  return source;
}

module.exports = {
  apply: source => replace(source, edits),
  strip: source => replace(source, edits.slice().reverse().map(([before, after]) => [after, before]))
};
