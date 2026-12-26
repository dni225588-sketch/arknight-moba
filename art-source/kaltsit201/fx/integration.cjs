'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const base=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(base,f),'utf8'),BEGIN='/* KALTSIT201_NATIVE_FX_BEGIN */',END='/* KALTSIT201_NATIVE_FX_END */';
const trustedDeath='e.kaltsitPetDeathVisible201===true&&e.type==="kaltsit201"&&e.action==="petDeath"&&e.owner==null&&e.from===e.actor';
const GATES=[
 ['if(!own&&!actor)return null;const distance=Math.hypot(at.x-charX,at.z-charZ);','if(!own&&!actor&&!('+trustedDeath+'))return null;/* KALTSIT201_AUDIO_FOG_GATE */const distance=Math.hypot(at.x-charX,at.z-charZ);'],
 ['if(actor?.alive===false)return;if(opt.attackKey){','if(actor?.alive===false&&!('+trustedDeath+'))return;/* KALTSIT201_AUDIO_DEATH_GATE */if(opt.attackKey){'],
 ['const v={source,gain,key:k,hero,from:e.from,own:now.own,attackKey:opt.attackKey,','const v={source,gain,key:k,hero,from:e.from,own:now.own,kaltsitVisibleDeath201:('+trustedDeath+'),attackKey:opt.attackKey,'],
 ['for(const v of [...S.voices])if(units.get(v.from)?.alive===false)dispose(v,true);','for(const v of [...S.voices])if(units.get(v.from)?.alive===false&&!v.kaltsitVisibleDeath201)dispose(v,true);/* KALTSIT201_AUDIO_DEATH_RETIRE */']
];
function stripRuntime(s){for(const[old,next]of GATES)s=s.replace(next,old);const a=s.indexOf(BEGIN);if(a<0){assert(!s.includes(END));return s}const b=s.indexOf(END,a);assert(b>a&&!s.includes(BEGIN,a+BEGIN.length));return s.slice(0,a-1)+s.slice(b+END.length+1)}
function patchRuntime(source,{assets,spec}={}){
 const meta=assets||JSON.parse(read('assets-meta.json'));assert(meta.native?.particles&&meta.native.ordinary&&Object.keys(meta.audio||{}).length===11);
 const modules=['fx/native-materials.js','fx/native-scene.js','fx/bridge.js','audio/router.js'].map(read).join('\n');
 const code=`\n${BEGIN}\n${modules}\n(()=>{
 const assets=${JSON.stringify({native:meta.native,audio:meta.audio})};SKILL_VFX_DATA.kaltsit=SKILL_VFX_DATA.kaltsit||[{},{},{}];let bridge=null,preparing=null,generation=0,lastError=null,engaged=false,scope=null,lastTime=-Infinity;
 async function prepare(){if(bridge?.status().ready)return true;if(preparing)return preparing;const token=generation;preparing=(async()=>{const json=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Kaltsit native JSON '+r.status);return r.json()},[db,ordinaryDb]=await Promise.all([json(assets.native.particles),json(assets.native.ordinary)]);if(token!==generation)return false;const next=createKaltsitNativeBridge201({db,ordinaryDb});bridge=next;await Promise.all([next.preload(),window.__HERO_AUDIO194?.preload('kaltsit')]);if(token!==generation){next.dispose();return false}lastError=null;return true})().catch(e=>{if(token===generation){lastError=String(e.message||e);bridge?.dispose();bridge=null}return false}).finally(()=>{if(token===generation)preparing=null});return preparing}
 function release(){generation++;preparing=null;bridge?.dispose();bridge=null;engaged=false;scope=null;lastTime=-Infinity;lastError=null;visualCursor=0;visualEvents.reset()}
 function event(e,snap){if(!bridge){prepare();return}bridge.onEvent(e);}
 const visualEvents=createKaltsitAudio201({},event),silentApi={request(){},cancel(){}};let visualCursor=0;
 window.__HERO_AUDIO194.register(createKaltsitAudio201(assets.audio,null));
 const oldSync=lanSync;lanSync=function(snap){const r=oldSync.apply(this,arguments);if(LAN.active&&snap&&!snap.winner){const fresh=(snap.events||[]).filter(e=>Number.isFinite(e.id)&&e.id>visualCursor);for(const e of fresh)visualCursor=Math.max(visualCursor,e.id);visualEvents.observe(snap,fresh,silentApi)}return r};
 const oldFrame=lanFrame;lanFrame=function(){const r=oldFrame.apply(this,arguments),snap=LAN.snapshot;if(LAN.active&&snap){const next=(typeof local23!=='undefined'&&local23)||LAN.room?.code||'offline';if(engaged&&(scope!==next||snap.time<lastTime-.1))release();engaged=true;scope=next;lastTime=snap.time;const has=(snap.units||[]).some(u=>(u.hero==='kaltsit'||u.kaltsitPet201===true)&&u.visible!==false);if(has&&!bridge&&!preparing&&!lastError)prepare();bridge?.frame(snap)}else if(engaged)release();return r};
 const oldClear=combatClear;combatClear=function(){release();return oldClear.apply(this,arguments)};
 const oldStart=lanStartView;lanStartView=function(){bridge?.clear();visualCursor=0;visualEvents.reset();return oldStart.apply(this,arguments)};
 const oldHeroPrepare=mobileLegacyHero177;mobileLegacyHero177=async function(h){const r=await oldHeroPrepare.apply(this,arguments);if(h==='kaltsit')await prepare();return r};
 window.addEventListener('pagehide',release,{once:true});window.__KALTSIT_FX_PREPARE201=prepare;
 window.__KALTSIT_FX201={prepare,release,status:()=>({preparing:!!preparing,error:lastError,native:bridge?.status()||null,audio:window.__HERO_AUDIO194.status('kaltsit')})};
})();\n${END}\n`;
 const original=stripRuntime(source);let gated=original;for(const[old,next]of GATES){assert.equal(gated.split(old).length,2,'Unique native194 narrow presentation gate');gated=gated.replace(old,next)}const anchor='window.__EXPANSION.ready=true;scoreInit();';assert.equal(gated.split(anchor).length,2,'Unique inner renderer integration anchor');const at=gated.indexOf(anchor),out=gated.slice(0,at)+code+gated.slice(at);new vm.Script(out,{filename:'kaltsit201-native-runtime.js'});assert.equal(stripRuntime(out),original);return out;
}
module.exports={patchRuntime,stripRuntime,BEGIN,END};
