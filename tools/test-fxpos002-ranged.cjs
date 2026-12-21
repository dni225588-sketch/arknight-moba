'use strict';

// Reuse the installed match fixture, ordinary attack command, camera, event
// queue and renderer from the original ranged VFX acceptance suite.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert/strict');
const filename = path.join(__dirname, 'audit-vfx-ranged194-browser.cjs');
let source = fs.readFileSync(filename, 'utf8');

function adapt(before, after) {
  assert(source.includes(before), 'Missing fixture anchor: ' + before.slice(0, 70));
  source = source.replace(before, () => after);
}

adapt("'**/assets/runtime-05-*.js'", "'**/assets/'+runtime");
adapt('U.linkedRuntime(', '((html)=>html.match(/data-runtime-05="assets\\/([^"]+)"/)[1])(');
adapt('child=cp.spawn(process.execPath', 'if(false)child=cp.spawn(process.execPath');
adapt("child.once('exit'", "child?.once('exit'");
adapt("assert(child.exitCode===null,'Owned capture server');", '');
adapt("document.getElementById('retreatQA149e').hidden=true",
      "if(document.getElementById('retreatQA149e'))document.getElementById('retreatQA149e').hidden=true");
adapt("assert(/NVIDIA|D3D11/.test(row.renderer));", "assert(row.renderer);");
if (!process.argv.includes('--hardware')) {
  adapt("'--use-angle=d3d11'", "'--use-angle=swiftshader','--enable-unsafe-swiftshader'");
}
adapt('row.registry=await E(', 'row.registry=false&&await E(');
adapt("localStorage.setItem('ark-scheme-chosen','1');",
      "localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_integrated_online199',JSON.stringify({mode:'local'}));");
adapt('isMobile:true,hasTouch:true', 'isMobile:true,hasTouch:true,deviceScaleFactor:2');
// Test both camera sides, with the local and remote actor taking turns.
adapt('const a=Math.PI/2+i*Math.PI/8',
      "const a=(p.id==='local23'?1:-1)*Math.PI/2+i*Math.PI/8");
adapt('if(p.id===LAN.id)lanCmd(c);else local23.intent(p.id,c);return true;',
      "c.target199=healTarget.id;return local23.intent(p.id,c);");
adapt('window.__VFX194_MANUAL=true;', 'window.__VFX194_MANUAL=true;' + `
  window.muzzleTrace002=[];window.muzzleMoved002=false;
  window.captureMuzzle002=()=>{
    const actor=m.players.find(u=>u.id===__VFX194_ACTOR), target=m.players.find(u=>u.id===__VFX194_TARGET);
    const ev=m.events.filter(e=>e.from===actor.id&&e.to===target.id);
    const shots=SHOTS10.filter(p=>p.h===actor.hero&&p.owner?.id===actor.id).map(p=>({
      visible:p.g.visible,point:p.g.position.toArray(),origin:p.muzzle002?.toArray(),age:p.age,life:p.life,
      base:[p.from.x,3,p.from.z],to:[p.to.x,3,p.to.z],native:!!p.native
    }));
    const flashes=window.__RANGED_VFX194.state().attachments.active.filter(g=>g.hero===actor.hero&&g.visible&&g.last?.point)
      .map(g=>({key:g.effect,point:g.last.point,bone:g.last.bone}));
    const impact=NATIVE10.groups.filter(g=>g.c.hero===actor.hero&&g.phase==='hit').map(g=>g.root.position.toArray());
    muzzleTrace002.push({time:m.t,dpr:devicePixelRatio,a:[actor.x,actor.z],b:[target.x,target.z],shots,ev,flashes,impact});
    if(!muzzleMoved002&&ev.some(e=>e.type==='attack')){
      muzzleMoved002=true;
      m.intent(target.id,{type:'move',x:1,z:0});
    }
  };`);
adapt('window.__VFX194_TICK(dt);', 'window.__VFX194_TICK(dt);window.captureMuzzle002?.();');
adapt('state:await snap()', 'state:await snap(),trace:await E("muzzleTrace002.splice(0)")');
const fixture = new Module(filename, module);
fixture.filename = filename;
fixture.paths = Module._nodeModulePaths(__dirname);
fixture._compile(source, filename);

