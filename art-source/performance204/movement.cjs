'use strict';
// PERF-002-R1. The existing sendMove38 path already owns keyboard/joystick
// refreshes, LOL moveTo suppression, local deduplication and remote heartbeats.
// The older lanFrame path must not independently convert a LOL goal to move.
const assert = require('node:assert/strict');
const vm = require('node:vm');

const BEGIN = '/* PERF204_MOVEMENT_SINGLE_SENDER_BEGIN */';
const END = '/* PERF204_MOVEMENT_SINGLE_SENDER_END */';
const OLD = 'if(now-LAN.lastInput>80){LAN.lastInput=now;const b=cameraBasis(),x=(movementKey177("KeyD")||movementKey177("ArrowRight")?1:0)-(movementKey177("KeyA")||movementKey177("ArrowLeft")?1:0),z=(movementKey177("KeyW")||movementKey177("ArrowUp")?1:0)-(movementKey177("KeyS")||movementKey177("ArrowDown")?1:0),panel=document.getElementById("lanPanel"),_ld21=lolMoveDir21();if(_ld21)lanCmd({type:"move",x:_ld21.x,z:_ld21.z});else lanCmd({type:"move",x:panel&&!panel.hidden?0:b.right.x*x+b.forward.x*z,z:panel&&!panel.hidden?0:b.right.z*x+b.forward.z*z})}';
const NEW = BEGIN + 'if(now-LAN.lastInput>80){LAN.lastInput=now;/* Input is sent only by sendMove38 and its existing mobile adapter. */}' + END;
const REQUIRED = [
  'if(_ld21&&(_ld21.x||_ld21.z)){lastMove38=performance.now();return}',
  'const frame38=lanFrame;lanFrame=function(dt,now){if(LAN.active&&now-lastMove38>40)sendMove38();',
  'const sendMoveBaseMobile149o=sendMove38;',
  'if(!MOBILE149O.enabled)return sendMoveBaseMobile149o.apply(this,arguments);',
  'const movementCommandBase173=lanCmd;',
  'if(local23&&!LAN.token){state.localRefreshes++;return local23.intent(LAN.id,c);}',
  'if(now-previous.sent<100){state.remoteSuppressed++;return;}'
];
function unique(source, text, label) {
  assert.equal(source.split(text).length, 2, 'Expected one ' + label);
}
function stripRuntime(source) {
  assert.equal(typeof source, 'string');
  if (!source.includes(BEGIN)) {
    assert(!source.includes(END), 'Orphan movement marker');
    return source;
  }
  unique(source, BEGIN, 'movement start marker');
  unique(source, END, 'movement end marker');
  unique(source, NEW, 'unchanged movement patch');
  assert(!source.includes(OLD), 'Patched and original senders cannot coexist');
  return source.replace(NEW, OLD);
}
function patchRuntime(source) {
  const base = stripRuntime(source);
  unique(base, OLD, 'legacy 80ms movement sender');
  for (const anchor of REQUIRED) unique(base, anchor, 'current movement dependency: ' + anchor.slice(0, 65));
  const output = base.replace(OLD, NEW);
  new vm.Script(output, { filename: 'movement204-runtime.js' });
  assert.equal(stripRuntime(output), base, 'Movement patch must reverse byte-for-byte');
  return output;
}
module.exports = { patchRuntime, stripRuntime, BEGIN, END, OLD, NEW, REQUIRED };
