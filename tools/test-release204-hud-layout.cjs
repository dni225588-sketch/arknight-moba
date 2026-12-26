'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const H=require('../art-source/release204/hud-layout.cjs');
const root=path.resolve(__dirname,'..');
const input=path.resolve(root,process.argv[2]||'.local/performance205/game-b3/assets/runtime-05-44dd3adad9f34a27953f.js');
const source=fs.readFileSync(input,'utf8'),patched=H.patchRuntime(source);
assert.equal(H.stripRuntime(patched),source,'Strip restores every baseline byte');
assert.equal(H.patchRuntime(patched),patched,'Patch is idempotent');
assert.equal(H.stripRuntime(source),source,'Clean input is unchanged');
assert.equal(patched.length-source.length,H.BLOCK.length,'Only one style insertion');
assert.throws(()=>H.patchRuntime(source.replace(H.ANCHOR,' missingTalulahAnchor(')),/anchor/);
assert.throws(()=>H.stripRuntime(source+H.END),/Orphan/);
assert.throws(()=>H.stripRuntime(patched.replace(H.BLOCK,H.BLOCK.replace('padding:3px','padding:7px'))),/modified/);
assert.throws(()=>H.stripRuntime(patched+H.BLOCK),/duplicate/);
assert(H.CSS.includes('width:55px;height:55px'));
assert(H.CSS.includes('gap:9px'));
assert(H.CSS.includes('background-origin:content-box'));
assert(H.CSS.includes('61 * var(--t204-u)'));
assert(H.CSS.includes('65 * var(--t204-u)'));
assert(H.CSS.includes('var(--m151-u,clamp(.85px,.25641vh,1.45px))'));
assert(H.CSS.includes('env(safe-area-inset-right,0px)'));
assert(H.CSS.includes('env(safe-area-inset-bottom,0px)'));
for(const selector of H.CSS.split('{').slice(0,-1).map(s=>s.slice(s.lastIndexOf('}')+1).trim())){
 if(selector.startsWith('@media'))continue;
 assert(selector.includes('#talulah202-preview-hud'),'Rule escapes Talulah overlay: '+selector);
}
console.log(JSON.stringify({passed:true,task:'HUD-002',input:path.relative(root,input).replaceAll('\\','/'),checks:['exact-reversal','idempotence','single-style-insertion','strict-anchor-and-markers','desktop-size-gap-content-inset','mobile-unit-and-ultimate-size','safe-area','talulah-only-selectors'],limitations:['Browser dimensions, hit testing, skill ranks/states/bindings, screenshots and visual review are separate acceptance.']}));
