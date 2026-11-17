'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* FEEDBACK201_OFFLINE_START_BEGIN */',END='/* FEEDBACK201_OFFLINE_START_END */',ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const edits=[
 ['startLocal23({draft149s:true});setTimeout(()=>document.activeElement?.blur(),0);','window.__OFFLINE_START202.run(document.getElementById(\'startBtn\'),()=>startLocal23({draft149s:true}));setTimeout(()=>document.activeElement?.blur(),0);'],
 ['quick.onclick=event=>{event.preventDefault();event.stopPropagation();C.quickNavigation=true;if(deployMap17()){return;}C.quickNavigation=false;clear();startLocal23({skipDraft149s:true});setTimeout(()=>document.activeElement?.blur(),0);};',"quick.onclick=event=>{event.preventDefault();event.stopPropagation();window.__OFFLINE_START202.run(quick,()=>{C.quickNavigation=true;if(deployMap17()){return;}C.quickNavigation=false;clear();startLocal23({skipDraft149s:true});setTimeout(()=>document.activeElement?.blur(),0);});};"]
];
function install(){
 const S={pending:false,generation:0,started:0,paintReady:0,finished:0,startedCount:0,canceledCount:0,sceneSkipped:0,sceneRendered:0,bloomSkipped:0,bloomRendered:0};
 // Give the existing start action one painted feedback frame. The action itself,
 // all loading, the deployment countdown and the authority remain unchanged.
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.pending)S.generation++;});
 function run(button,action){if(S.pending||!button||button.disabled||document.hidden)return false;if(LAN.token||LAN.room){const panel=document.getElementById('lanPanel');if(panel)panel.hidden=false;else if(typeof lanShow==='function')lanShow();return false;}if(LAN.active||local23)return false;const oldText=button.textContent,oldDisabled=button.disabled,key=selHeroKey,map=chosenMap17,token=LAN.token,room=LAN.room,active=LAN.active,match=local23,at=performance.now(),generation=++S.generation,label=button.id==='startBtn'?'正在准备禁选…':'正在准备对局…';S.pending=true;S.started=at;button.disabled=true;button.setAttribute('aria-busy','true');button.textContent=label;
  const finish=()=>{S.pending=false;S.finished=performance.now();button.disabled=oldDisabled;button.removeAttribute('aria-busy');if(button.textContent===label)button.textContent=oldText;};
  requestAnimationFrame(()=>setTimeout(()=>{S.paintReady=performance.now();if(generation!==S.generation||document.hidden||key!==selHeroKey||map!==chosenMap17||LAN.token!==token||LAN.room!==room||LAN.active!==active||local23!==match){S.canceledCount++;finish();return;}try{S.startedCount++;action();}finally{finish();}},0));return true;
 }
 // The full-screen draft covers the arena. Do not keep submitting the hidden
 // Three.js scene while its Spine preview synchronously reads another FBO.
 // Preview rendering and world simulation are not intercepted.
 const covered=()=>!LAN.active&&(S.pending||document.getElementById('draftPanel149s')?.hidden===false);
 const render=renderer.render;renderer.render=function(...args){if(args[0]===scene&&covered()){S.sceneSkipped++;return;}S.sceneRendered++;return render.apply(this,args);};
 const bloom=bloomRender;bloomRender=function(...args){if(covered()){S.bloomSkipped++;return;}S.bloomRendered++;return bloom.apply(this,args);};
 window.__OFFLINE_START202=Object.freeze({run,status:()=>({...S})});
}
function stripRuntime(source){let s=source;for(const[old,next]of edits)s=s.replace(next,old);const a=s.indexOf(BEGIN);if(a<0){assert(!s.includes(END));return s;}const b=s.indexOf(END,a);assert(b>a&&s.indexOf(BEGIN,a+1)<0&&s[a-1]==='\n'&&s[b+END.length]==='\n');return s.slice(0,a-1)+s.slice(b+END.length+1);}
function patchRuntime(source){const base=stripRuntime(source);let s=base;for(const[old,next]of edits){assert.equal(s.split(old).length,2,'Unique offline UI start hook');s=s.replace(old,next);}const at=s.indexOf(ANCHOR);assert(at>=0&&s.indexOf(ANCHOR,at+ANCHOR.length)<0);s=s.slice(0,at)+'\n'+BEGIN+'\n('+install.toString()+')();\n'+END+'\n'+s.slice(at);new vm.Script(s);assert.equal(stripRuntime(s),base);return s;}
module.exports={patchRuntime,stripRuntime,install,BEGIN,END,edits};
