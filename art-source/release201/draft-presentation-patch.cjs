'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* RELEASE201_DRAFT_PRESENTATION_BEGIN */',END='/* RELEASE201_DRAFT_PRESENTATION_END */',ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
const native=JSON.parse(fs.readFileSync(path.join(__dirname,'draft-voice-provenance.json'),'utf8'));
const voices=Object.fromEntries(native.records.map(r=>[r.hero,r.url]));
const e2=JSON.parse(fs.readFileSync(path.join(__dirname,'draft-e2-provenance.json'),'utf8'));
const portraits=Object.fromEntries(e2.records.map(r=>[r.hero,{pc:r.variants.pc.url,mobile:r.variants.mobile.url,elite:2,eye:r.hero==='talulah'?[1540/3300,1665/3300]:[1400/2560,1550/2560],anchor:r.hero==='talulah'?[2495/3300,1280/3300]:[1040/2560,1780/2560],pcPosition:r.hero==='talulah'?'50% 50%':'50% 80%',mobilePosition:'70% 0%'}]));
// These only recognize earlier unpublished candidate variants for exact reversal.
const legacyEdits=[
 ["Object.assign(layer.style,{left:(left-bounds.left)+'px',top:(top-bounds.top)+'px',width:(right-left)+'px',height:Math.max(0,bounds.bottom-top)+'px'});", "/* RELEASE201_DRAFT_FULL_BACKGROUND */if(['talulah','kaltsit'].includes(layer.querySelector('#draftE2Background149v')?.dataset.hero)){Object.assign(layer.style,{left:'0px',top:'0px',width:bounds.width+'px',height:bounds.height+'px'});}else Object.assign(layer.style,{left:(left-bounds.left)+'px',top:(top-bounds.top)+'px',width:(right-left)+'px',height:Math.max(0,bounds.bottom-top)+'px'});"],
 ["objectPosition:configuration.portraitPosition||'50% 30%'", "objectPosition:key==='talulah'?'55.5% 0%':key==='kaltsit'?'49% 0%':configuration.portraitPosition||'50% 30%'"],
 ["if(background!==previous){previous?.remove();background.style.opacity='0';", "/* RELEASE201_DRAFT_BACKGROUND_CASCADE */if(key==='talulah'||key==='kaltsit'){background.style.setProperty('object-fit','cover','important');background.style.setProperty('object-position',key==='talulah'?'55.5% 0%':'49% 0%','important');}if(background!==previous){previous?.remove();background.style.opacity='0';"]
];
const edits=[
 ['<span id="draftSpineStatus149s">原版小人 · 待机</span>','<!-- RELEASE201_DRAFT_STATUS_REMOVED -->'],
 ["const configuration=presentationHero149v(key),href=presentationHref149v(configuration.portrait);", "/* RELEASE201_DRAFT_E2_ONLY */const configuration=window.__DRAFT_PRESENTATION_RELEASE201?.portraits?.[key]||presentationHero149v(key),href=presentationHref149v(configuration.portrait);"],
 ["if(background!==previous){previous?.remove();background.style.opacity='0';", "/* RELEASE201_DRAFT_BACKGROUND_CASCADE */if(configuration.elite===2&&window.__DRAFT_PRESENTATION_RELEASE201?.portraits?.[key]){background.style.setProperty('object-fit',MOBILE_BOOT177?'contain':'cover','important');background.style.setProperty('object-position',configuration.portraitPosition,'important');background.style.setProperty('transform','none','important');}if(background!==previous){previous?.remove();background.style.opacity='0';"],
 ["Object.assign(layer.style,{left:(left-bounds.left)+'px',top:(top-bounds.top)+'px',width:(right-left)+'px',height:Math.max(0,bounds.bottom-top)+'px'});", "/* RELEASE201_DRAFT_FULL_BACKGROUND */const artwork=layer.querySelector('#draftE2Background149v'),original=window.__DRAFT_PRESENTATION_RELEASE201?.portraits?.[artwork?.dataset.hero];if(original){Object.assign(layer.style,{left:'0px',top:'0px',width:bounds.width+'px',height:bounds.height+'px'});if(MOBILE_BOOT177){const upper=panel.querySelector('.draftTeam149s').getBoundingClientRect().top-bounds.top,pool=panel.querySelector('.draftPoolHeader149s')?.getBoundingClientRect(),lower=pool&&pool.top>upper+bounds.top+32?pool.top-bounds.top:footer.top-bounds.top,lo=Math.min(original.eye[1],original.anchor[1]),hi=Math.max(original.eye[1],original.anchor[1]),height=Math.min(bounds.height,Math.max(24,lower-upper-24)/Math.max(.01,hi-lo)),y=(upper+lower)/2-(lo+hi)/2*height;Object.assign(artwork.style,{inset:'auto',left:'0px',right:'0px',top:y+'px',width:'100%',height:height+'px'});}}else Object.assign(layer.style,{left:(left-bounds.left)+'px',top:(top-bounds.top)+'px',width:(right-left)+'px',height:Math.max(0,bounds.bottom-top)+'px'});"]
];
function block(){return `(function(){
 'use strict';
 // Reuse the existing trusted-click, single-voice, choice-deduplicated BP path.
 const voices=${JSON.stringify(voices)},sources=${JSON.stringify(portraits)},portraits=Object.fromEntries(Object.entries(sources).map(([key,s])=>[key,{portrait:MOBILE_BOOT177?s.mobile:s.pc,portraitPosition:MOBILE_BOOT177?s.mobilePosition:s.pcPosition,portraitOpacity:.55,elite:2,eye:s.eye,anchor:s.anchor}]));
 for(const [hero,voice]of Object.entries(voices)){
  const entry=DRAFT_PRESENTATION149V.heroes[hero];
  if(!entry?.portrait)throw Error('Release201 BP portrait must be registered before voice: '+hero);
  DRAFT_PRESENTATION149V.heroes[hero]={...entry,voice};
 }
 window.__DRAFT_PRESENTATION_RELEASE201=Object.freeze({voices,portraits,inspect:()=>Object.fromEntries(Object.keys(voices).map(key=>[key,{bp:{...portraits[key]},shared:{...DRAFT_PRESENTATION149V.heroes[key]}}]))});
})();`;}
function stripRuntime(source){let s=source;for(const[old,next]of [...edits,...legacyEdits])s=s.replace(next,old);const a=s.indexOf(BEGIN);if(a<0){assert(!s.includes(END),'Orphan BP presentation marker');return s;}const b=s.indexOf(END,a);assert(b>=0&&s.indexOf(BEGIN,a+BEGIN.length)<0&&s.indexOf(END,b+END.length)<0,'Ambiguous BP presentation markers');assert(s[a-1]==='\n'&&s[b+END.length]==='\n','BP marker boundaries changed');return s.slice(0,a-1)+s.slice(b+END.length+1);}
function patchRuntime(source){const original=stripRuntime(source);let s=original;for(const[old,next]of edits){assert.equal(s.split(old).length,2,'Unique BP presentation anchor');s=s.replace(old,next);}const at=s.indexOf(ANCHOR);assert(at>=0&&s.indexOf(ANCHOR,at+ANCHOR.length)<0,'Unique startup presentation anchor');const out=s.slice(0,at)+'\n'+BEGIN+'\n'+block()+'\n'+END+'\n'+s.slice(at);new vm.Script(out,{filename:'release201-bp-presentation-runtime.js'});assert.equal(stripRuntime(out),original,'BP presentation patch must be exactly reversible');return out;}
module.exports={patchRuntime,stripRuntime,voices,portraits,edits,block,BEGIN,END};
