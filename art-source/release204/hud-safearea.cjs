'use strict';
// HUD-002 R2: keep the frozen R1 sizing layer intact. Lower only the mobile R
// frame so its enlarged circle and upgrade control clear the cost button.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* RELEASE204_TALULAH_HUD_SAFEAREA_BEGIN */';
const END='/* RELEASE204_TALULAH_HUD_SAFEAREA_END */';
const ANCHOR=' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2';
const CSS='@media(max-height:550px),(pointer:coarse){#talulah202-preview-hud .t202-wrap:nth-child(4){bottom:calc(var(--t204-bottom) + 202 * var(--t204-u))}}';
const BLOCK='\n'+BEGIN+'\n const safeareaStyle204=document.createElement(\'style\');safeareaStyle204.id=\'talulahHudSafearea204\';safeareaStyle204.textContent='+JSON.stringify(CSS)+';document.head.appendChild(safeareaStyle204);\n'+END+'\n';
function stripRuntime(source){
 assert.equal(typeof source,'string');
 if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan Talulah HUD safearea marker');return source;}
 assert.equal(source.split(BLOCK).length,2,'Missing, modified or duplicate Talulah HUD safearea block');
 const out=source.replace(BLOCK,'');assert(!out.includes(BEGIN)&&!out.includes(END),'Extra Talulah HUD safearea marker');return out;
}
function patchRuntime(source){
 const base=stripRuntime(source);assert.equal(base.split(ANCHOR).length,2,'Missing or duplicate Talulah overlay anchor');
 assert(base.includes('/* RELEASE204_TALULAH_HUD_LAYOUT_END */'),'Frozen R1 HUD layout is required before safearea layer');
 const out=base.replace(ANCHOR,BLOCK+ANCHOR);new vm.Script(out,{filename:'release204-talulah-hud-safearea.js'});assert.equal(stripRuntime(out),base,'HUD safearea must reverse exactly');return out;
}
module.exports={BEGIN,END,ANCHOR,CSS,BLOCK,patchRuntime,stripRuntime};
