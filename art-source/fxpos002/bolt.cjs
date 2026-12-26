'use strict';

const assert = require('node:assert/strict');

// These two native textures are horizontal streaks. The other replacements
// have their own poses (Spine lotus, rotating blades, falling ice, or orbs).
function isArrowStreak(cardId) {
  return cardId === 'EP04' || cardId === 'P03';
}

function faceArrowMotion(sprite, dx, dz) {
  // SpriteMaterial.rotation is applied in the camera plane. The game uses
  // an orthographic camera, so translating it cannot affect the tangent.
  const view = camera.matrixWorldInverse.elements;
  const right = view[0] * dx + view[8] * dz;
  const up = view[1] * dx + view[9] * dz;
  if (Number.isFinite(right) && Number.isFinite(up) && right * right + up * up > 1e-12) {
    sprite.material.rotation = Math.atan2(up, right);
  }
}

const spawn = 'sprite.material.rotation=-shot.angle;sprite.renderOrder=24;';
const movement = 's.sprite.position.set(s.px,y,s.pz);';
const edits = [
  [
    ' function spawnShot(e){const def=spec.projectiles[e.cardId];',
    '\n' + isArrowStreak.toString() + '\n' + faceArrowMotion.toString() +
      '\n function spawnShot(e){const def=spec.projectiles[e.cardId];'
  ],
  [
    spawn,
    'if(isArrowStreak(e.cardId)){sprite.position.set(e.x,3,e.z);' +
      'faceArrowMotion(sprite,shot.tx-shot.x,shot.tz-shot.z);}' +
      'else{sprite.material.rotation=-shot.angle;}sprite.renderOrder=24;'
  ],
  [
    movement,
    'if(isArrowStreak(s.cardId)){faceArrowMotion(s.sprite,s.px-s.sprite.position.x,s.pz-s.sprite.position.z);}' +
      movement
  ]
];

function replaceOnce(source, from, to) {
  assert.equal(source.split(from).length, 2, 'Expected one hex projectile renderer anchor: ' + from.slice(0, 60));
  return source.replace(from, () => to);
}

function apply(runtime) {
  assert(!runtime.includes('function faceArrowMotion('), 'Arrow motion patch already installed');
  return edits.reduce((source, [before, after]) => replaceOnce(source, before, after), runtime);
}

function strip(runtime) {
  return edits.reduceRight((source, [before, after]) => replaceOnce(source, after, before), runtime);
}

module.exports = {apply, strip};
