'use strict';

const assert = require('node:assert/strict');

// Capture the exact cast that produced the native flash. Its mount includes
// skin, displayed Spine model, facing, camera projection, and hold/freeze policy.
const helpers = `
const shotMountByAttack002 = new WeakMap();
let localShotMount002 = null;
function rememberShotMount002(mount) {
  if (mount.g.phase !== 'cast' || mount.c.slot !== -1) return;
  if (mount.cfg.mountField !== 'muzzlaTransform' &&
      !(mount.c.hero === 'typhon' && mount.effect === 'typhon_attack_01_start')) return;
  if (LAN.active) {
    if (attackEvent40 && (attackEvent40.slot ?? -1) < 0) shotMountByAttack002.set(attackEvent40, mount);
  } else if (mount.c.local) {
    localShotMount002 = mount;
  }
}
function mountPointForShot002(mount) {
  if (mount.frozen) return mount.frozen.point;
  const actor = rangedMountActor194(mount.c);
  if (!actor) return null;
  const held = rangedMountProjection194.point(mount.skin, mount.mount, actor.model, actor);
  return held.ready ? held.point : null;
}
bindShotMount002 = function bindRangedShotMount(p) {
  const mount = LAN.active ? shotMountByAttack002.get(attackEvent40) : localShotMount002;
  if (!mount || mount.c.hero !== p.h || !rangedMountGroups194.has(mount)) return;
  if (!LAN.active && (!vfxContext?.basic13 || vfxContext.slot >= 0)) return;
  const point = mountPointForShot002(mount);
  p.pendingMount002 = mount;
  if (point) {
    p.muzzle002 = point.clone();
    p.g.position.copy(point);
  }
};
`;

// The generic trajectory lives outside installRangedNative194. Register only
// its mount resolver across that boundary; leave native skin state private.
const trajectory = `
let bindShotMount002;
function correctShotPath002(p, t, v) {
  // The first visible step uses the same resolved frame as the flash. Future
  // steps keep that point fixed, even if the bone moves during recoil.
  if (p.pendingMount002 && p.g.visible) {
    const mount = p.pendingMount002;
    if (mount.last && mount.root.visible) p.muzzle002 = mount.root.position.clone();
    p.pendingMount002 = null;
  }
  if (!p.muzzle002) return v;
  const start = p.muzzle002, remain = 1 - t;
  // Work on the display position only. The native projectiles may be shared
  // with combat and the network bridge refreshes their authoritative origin.
  const pos = p.native ? v.clone() : v;
  pos.x += (start.x - p.from.x) * remain;
  pos.y += (start.y - 3) * remain;
  pos.z += (start.z - p.from.z) * remain;
  return pos;
}
`;

const edits = [
  ['function nShot10(from,to,h,strong,owner,native)', trajectory + 'function nShot10(from,to,h,strong,owner,native)'],
  ['function rangedMountRelease194(s)', helpers + 'function rangedMountRelease194(s)'],
  ['rangedMountGroups194.add(state);rangedMountStats194.created++;', 'rangedMountGroups194.add(state);rememberShotMount002(state);rangedMountStats194.created++;'],
  ['SHOTS10.push(p);return p}function nProjectiles10', 'bindShotMount002?.(p);SHOTS10.push(p);return p}function nProjectiles10'],
  ['const t=Math.min(1,p.age/p.life),v=p.native?p.native.mesh.position:', 'const t=Math.min(1,p.age/p.life),centerPath002=p.native?p.native.mesh.position:'],
  ['p.from.z+(p.to.z-p.from.z)*t);p.g.position.copy(v);p.history.unshift', 'p.from.z+(p.to.z-p.from.z)*t);const v=correctShotPath002(p,t,centerPath002);p.g.position.copy(v);p.history.unshift'],
  ['b=worldToScreen(p.from.x,3,p.from.z);p.sprite.material.rotation=-Math.atan2', 'b=p.muzzle002?worldToScreen(p.muzzle002.x,p.muzzle002.y,p.muzzle002.z):worldToScreen(p.from.x,3,p.from.z);p.sprite.material.rotation=-Math.atan2'],
  ['p.from.z-=spread;p.g.position.set(p.from.x,3,p.from.z);', 'p.from.z-=spread;if(!p.muzzle002)p.g.position.set(p.from.x,3,p.from.z);'],
  ['rangedMountProjection194.clear();rangedMountWorld194.clear();', 'localShotMount002=null;rangedMountProjection194.clear();rangedMountWorld194.clear();']
];

function replaceOnce(source, before, after) {
  const index = source.indexOf(before);
  assert(index >= 0 && source.indexOf(before, index + 1) === -1, 'Unexpected muzzle patch anchor ' + before.slice(0, 70));
  return source.slice(0, index) + after + source.slice(index + before.length);
}

exports.apply = runtime => edits.reduce((s, [old, patched]) => replaceOnce(s, old, patched), runtime);
exports.strip = runtime => edits.reduceRight((s, [old, patched]) => replaceOnce(s, patched, old), runtime);

