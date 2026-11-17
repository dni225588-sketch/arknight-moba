'use strict';
// HUD-003: close shared skill/learning inputs while a covering UI owns the
// screen. This authoring layer never edits a source game or combat authority.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const BEGIN = '/* HUD003_SHARED_INPUT_BEGIN */';
const END = '/* HUD003_SHARED_INPUT_END */';
const ANCHOR = 'window.__EXPANSION.ready=true;scoreInit();';

function installSharedInputHUD003() {
 const rejected = {beginAim:0,commitSkill:0,learnSkill:0,lanCmd:0};
 const guardedCommands = new Set(['skill','learn','talulahExtra']);
 const covers=[['select',2],['draftPanel149s',4],['matchDeployment',8],['lanPanel',16],['settings21',32]];
 const reasonBits=[[1,'loading'],[2,'selection'],[4,'draft'],[8,'deployment'],[16,'lobby'],[32,'settings'],[64,'console'],[128,'result'],[256,'spectating'],[512,'replay'],[1024,'network-not-active'],[2048,'network-phase']];
 function visible(id) {
  const el=document.getElementById(id);
  if(!el||el.hidden)return false;
  const style=el.style;
  if(style?.display==='none'||style?.visibility==='hidden'||style?.visibility==='collapse')return false;
  // These two legacy panels are closed by their CSS default and opened via
  // inline display. Other listed overlays are created/toggled with hidden.
  if(id==='select'||id==='console')return !!style?.display;
  return true;
 }
 function reasonMask() {
  const lan=typeof LAN==='undefined'?null:LAN,offline=typeof local23!=='undefined'&&!!local23;let mask=0;
  if(window.__LOAD_UI?.blocking)mask|=1;
  for(let i=0;i<covers.length;i++)if(visible(covers[i][0]))mask|=covers[i][1];
  if((typeof consoleOpen!=='undefined'&&consoleOpen)||visible('console'))mask|=64;
  if((typeof gameResult!=='undefined'&&gameResult)||lan?.snapshot?.winner)mask|=128;
  // activateWatch synchronously sets this class before view preparation. Avoid
  // the status() diagnostics API, which clones the room list on every call.
  if(document.body?.classList.contains('watchOnly199'))mask|=256;
  if(window.__REPLAY165?.active)mask|=512;
  // Normal offline play uses LAN.active too. Retain the older, non-networked
  // renderer's behavior when it has no room/token and no covering UI.
  if(!offline&&(lan?.token||lan?.room)&&!lan?.active)mask|=1024;
  if(!offline&&lan?.room&&lan.room.phase!=='playing')mask|=2048;
  return mask;
 }
 // Hot paths return only a primitive and do not construct diagnostic objects.
 const blocked=()=>reasonMask()!==0,displayBlocked=()=>(reasonMask()&~512)!==0;
 function allow(entry) {
  if(!blocked())return true;
  rejected[entry]++;
  return false;
 }
 const aim=beginAim;
 beginAim=function(){if(!allow('beginAim'))return false;return aim.apply(this,arguments);};
 const commit=commitSkill;
 commitSkill=function(){if(!allow('commitSkill'))return false;return commit.apply(this,arguments);};
 const learn=learnSkill;
 learnSkill=function(){if(!allow('learnSkill'))return false;return learn.apply(this,arguments);};
 const playable=mobilePlayable149o;
 mobilePlayable149o=function(){return !blocked()&&playable.apply(this,arguments);};
 const panel=mobilePanel149o;
 mobilePanel149o=function(){return blocked()||panel.apply(this,arguments);};
 // Last defense for custom operator controllers. All non-skill/learn commands
 // retain their exact previous routing, including move heartbeats and training.
 const command=lanCmd;
 lanCmd=function(c){if(guardedCommands.has(c?.type)&&!allow('lanCmd'))return false;return command.apply(this,arguments);};
 window.__HUD003_SHARED=Object.freeze({blocked,displayBlocked,inspect:()=>{const mask=reasonMask(),lan=typeof LAN==='undefined'?null:LAN,offline=typeof local23!=='undefined'&&!!local23;return{allowed:mask===0,blocked:mask!==0,displayBlocked:(mask&~512)!==0,reasons:reasonBits.filter(row=>mask&row[0]).map(row=>row[1]),active:!!lan?.active,offline,legacyAllowed:mask===0&&!lan?.active&&!offline&&!lan?.token&&!lan?.room,rejected:{...rejected},guardedCommands:[...guardedCommands]};}});
}

const CODE = '('+installSharedInputHUD003.toString()+')();';
const BLOCK = '\n'+BEGIN+'\n'+CODE+'\n'+END+'\n';
function stripRuntime(source) {
 assert.equal(typeof source,'string');
 if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan HUD003 shared-input end');return source;}
 assert.equal(source.split(BLOCK).length,2,'Missing, modified or duplicate HUD003 shared-input block');
 const out=source.replace(BLOCK,'');
 assert(!out.includes(BEGIN)&&!out.includes(END),'Extra HUD003 shared-input marker');
 return out;
}
function patchRuntime(source) {
 const base=stripRuntime(source);
 assert.equal(base.split(ANCHOR).length,2,'Missing or duplicate final initialization anchor');
 const out=base.replace(ANCHOR,BLOCK+ANCHOR);
 new vm.Script(out,{filename:'hud003-shared-input-runtime.js'});
 assert.equal(stripRuntime(out),base,'Shared-input layer must reverse exactly');
 return out;
}
module.exports={BEGIN,END,ANCHOR,CODE,BLOCK,patchRuntime,stripRuntime};
