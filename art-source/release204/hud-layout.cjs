'use strict';
// HUD-002: normalize only Talulah's independent four-skill overlay. Existing
// skill state, input, art, audio and ordinary operator controls stay byte-exact.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* RELEASE204_TALULAH_HUD_LAYOUT_BEGIN */';
const END='/* RELEASE204_TALULAH_HUD_LAYOUT_END */';
const ANCHOR=' function pt(e){const r=mapCanvas.getBoundingClientRect(),ndc=new THREE.Vector2';
const CSS=`
#talulah202-preview-hud{gap:9px}
#talulah202-preview-hud .t202-wrap{box-sizing:border-box;width:55px;height:55px}
#talulah202-preview-hud .t202-skill{box-sizing:border-box;padding:3px;background-color:#151e20;background-origin:content-box;background-clip:padding-box;background-size:100% 100%;background-repeat:no-repeat}
html.industrial20 #talulah202-preview-hud .t202-skill{background-color:#171c25}
html.champion23 #talulah202-preview-hud .t202-skill{background-color:#233938}
@media(max-height:550px),(pointer:coarse){
 #talulah202-preview-hud{--t204-u:var(--m151-u,clamp(.85px,.25641vh,1.45px));--t204-right:var(--m-safe-right,env(safe-area-inset-right,0px));--t204-bottom:var(--m-safe-bottom,env(safe-area-inset-bottom,0px))}
 #talulah202-preview-hud .t202-wrap{width:calc(61 * var(--t204-u));height:calc(61 * var(--t204-u))}
 #talulah202-preview-hud .t202-wrap:nth-child(1){right:calc(var(--t204-right) + 158 * var(--t204-u));bottom:calc(var(--t204-bottom) + 18 * var(--t204-u))}
 #talulah202-preview-hud .t202-wrap:nth-child(2){right:calc(var(--t204-right) + 132 * var(--t204-u));bottom:calc(var(--t204-bottom) + 94 * var(--t204-u))}
 #talulah202-preview-hud .t202-wrap:nth-child(3){right:calc(var(--t204-right) + 65 * var(--t204-u));bottom:calc(var(--t204-bottom) + 158 * var(--t204-u))}
 #talulah202-preview-hud .t202-wrap:nth-child(4){right:calc(var(--t204-right) + 12 * var(--t204-u));bottom:calc(var(--t204-bottom) + 224 * var(--t204-u));width:calc(65 * var(--t204-u));height:calc(65 * var(--t204-u))}
 #talulah202-preview-hud .t202-skill{padding:4px}
 #talulah202-preview-hud .t202-key{left:50%;transform:translateX(-50%);white-space:nowrap}
}
`;
const BLOCK='\n'+BEGIN+'\n const layoutStyle204=document.createElement(\'style\');layoutStyle204.id=\'talulahHudLayout204\';layoutStyle204.textContent='+JSON.stringify(CSS)+';document.head.appendChild(layoutStyle204);\n'+END+'\n';
function stripRuntime(source){
 assert.equal(typeof source,'string');
 if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan Talulah HUD layout marker');return source;}
 assert.equal(source.split(BLOCK).length,2,'Missing, modified or duplicate Talulah HUD layout block');
 const result=source.replace(BLOCK,'');
 assert(!result.includes(BEGIN)&&!result.includes(END),'Extra Talulah HUD layout marker');
 return result;
}
function patchRuntime(source){
 const base=stripRuntime(source);
 assert.equal(base.split(ANCHOR).length,2,'Missing or duplicate Talulah overlay anchor');
 assert(base.includes('/* RELEASE201_TALULAH_HUD_VIEW_END */'),'Existing skill state/gray/rank contract is required');
 const out=base.replace(ANCHOR,BLOCK+ANCHOR);
 new vm.Script(out,{filename:'release204-talulah-hud-layout.js'});
 assert.equal(stripRuntime(out),base,'HUD layout must reverse exactly');
 return out;
}
module.exports={BEGIN,END,ANCHOR,CSS,BLOCK,patchRuntime,stripRuntime};
