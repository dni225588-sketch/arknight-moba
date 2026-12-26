'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* RELEASE201_DEPLOYMENT_PORTRAIT_BEGIN */',END='/* RELEASE201_DEPLOYMENT_PORTRAIT_END */';
const ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const SOURCE=Object.freeze({hero:'talulah',src:'assets/talulah202-illustration.png',width:1408,height:1408,sha256:'48e3f594e0110af2c5b77f7b23ccd6e9807f9ea0b05bb0bfa223335fef30a0c7',focal:[55.5,12.8,1.04]});
function stripRuntime(source){const a=source.indexOf(BEGIN);if(a<0){assert(!source.includes(END),'Orphan portrait marker');return source;}const b=source.indexOf(END,a);assert(b>=0&&source.indexOf(BEGIN,a+BEGIN.length)<0&&source.indexOf(END,b+END.length)<0,'Ambiguous portrait markers');assert(source[a-1]==='\n'&&source[b+END.length]==='\n','Portrait marker boundaries changed');return source.slice(0,a-1)+source.slice(b+END.length+1);}
function block(){return `(function(){
 'use strict';
 const source=${JSON.stringify(SOURCE)},portrait=PORTRAITS19.talulah;
 if(!portrait||portrait.src!==source.src||portrait.w!==source.width||portrait.h!==source.height)throw Error('Release201 Talulah full illustration metadata mismatch');
 // deployCard uses DRAFT presentation, not PORTRAITS19. Without this registration
 // it fell back to the square180px avatar and enlarged a face across the card.
 DRAFT_PRESENTATION149V.heroes.talulah={...(DRAFT_PRESENTATION149V.heroes.talulah||{}),portrait:source.src,portraitPosition:'55.5% 12.8%',portraitOpacity:.55,skin:'初始外观',elite:1};
 const previous=deploymentFocal179;
 deploymentFocal179=function(key){return key==='talulah'?source.focal.slice():previous.apply(this,arguments);};
 window.__PORTRAIT_RELEASE201=Object.freeze({source,inspect:()=>Object.keys(HEROES).map(key=>{const h=HEROES[key],p=DRAFT_PRESENTATION149V.heroes[key],src=typeof p?.portrait==='string'?p.portrait:p?.portrait?.href||AVATARS[h.avatar];return{key,name:h.name,disabled:!!h.disabled,implemented:h.implemented!==false,src,avatarFallback:!p?.portrait,portrait:PORTRAITS19[key]?{w:PORTRAITS19[key].w,h:PORTRAITS19[key].h}:null,focal:deploymentFocal179(key)};})});
})();`;}
function patchRuntime(source){const original=stripRuntime(source),at=original.indexOf(ANCHOR);assert(at>=0&&original.indexOf(ANCHOR,at+ANCHOR.length)<0,'Missing/duplicate startup portrait anchor');assert(original.includes('PORTRAITS19.talulah={src:"'+SOURCE.src+'",w:1408,h:1408'),'Full native Talulah illustration must already be present');const out=original.slice(0,at)+'\n'+BEGIN+'\n'+block()+'\n'+END+'\n'+original.slice(at);new vm.Script(out,{filename:'release201-portrait-runtime.js'});assert.equal(stripRuntime(out),original,'Portrait patch must be reversible');return out;}
module.exports={patchRuntime,stripRuntime,SOURCE,BEGIN,END};
