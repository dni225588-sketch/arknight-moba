'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8');
const MARKERS=['REGISTER','MODELS','CLIENT','CORPSE_DRAW'].map(n=>({begin:'/* KALTSIT201_'+n+'_BEGIN */',end:'/* KALTSIT201_'+n+'_END */'}));
function once(source,anchor){const n=source.indexOf(anchor);assert(n>=0&&source.indexOf(anchor,n+anchor.length)<0,'Missing/duplicate Kaltsit anchor '+anchor);return n;}
function stripRuntime(source){let out=source;for(const m of MARKERS){const a=out.indexOf(m.begin);if(a<0){assert(!out.includes(m.end),'Orphan Kaltsit marker');continue;}const b=once(out,m.end)+m.end.length;assert(out[a-1]==='\n'&&out[b]==='\n','Kaltsit block changed');out=out.slice(0,a-1)+out.slice(b+1);}return out;}
function inject(source,index,code,anchor){const m=MARKERS[index],block='\n'+m.begin+'\n'+code+'\n'+m.end+'\n';if(!anchor)return source+block;const at=once(source,anchor);return source.slice(0,at)+block+source.slice(at);}
function normalizeAssets(a){
 assert(a?.models?.battle&&a.models.walk&&a.models.petBattle&&a.animationMap&&a.calibration,'Original Kaltsit/pet asset metadata required');
 for(const k of ['battle','walk','petBattle'])for(const ext of ['atlas','skel','png'])assert(/^assets\/[a-f0-9]{64}\./.test(a.models[k][ext]),'Expected hashed original asset URL '+k+'/'+ext);
 assert(a.avatar&&a.portrait&&['Q','E','R'].every(k=>a.icons?.[k]),'Original avatar/portrait/three icons required');return JSON.parse(JSON.stringify(a));
}
function patchRuntime(source,{hero,assets,spec}={}){
 assert(hero?.key==='kaltsit'&&hero.skills?.length===3&&hero.base,'Independent authoritative Kaltsit hero required');
 const data=normalizeAssets(assets||JSON.parse(read('assets-meta.json'))),rules=spec||JSON.parse(read('spec.json'));
 const h={...hero,battleModel:'kaltsit201',walkModel:'kaltsitWalk201',avatar:'kaltsit',atkAnim:'Attack',atkEnd:hero.atkEnd||.6,atkScale:hero.atkScale||1.8,sizeMul:1,barY:8.2,icons:['Q','E','R'].map(k=>data.icons[k]),skills:hero.skills.map((s,i)=>({...s,color:s.color||['#85cfb3','#78bdb1','#e8bf71'][i],animation:'Attack',animEnd:.6}))};
 let out=stripRuntime(source);
 out=inject(out,0,'var ASSETS_KALTSIT201='+JSON.stringify(data)+';\nvar SPEC_KALTSIT201='+JSON.stringify(rules)+';\nHEROES.kaltsit='+JSON.stringify(h)+';\nAVATARS.kaltsit=ASSETS_KALTSIT201.avatar;','const MAP_CATALOG17=');
 out=inject(out,1,read('client-models.js'),'const MODEL_HEIGHT153=');
 out=inject(out,3,'if(window.__KALTSIT201)window.__KALTSIT201.drawCorpses();','/* MINIONS194_NATIVE_DRAW */');
 // These hooks use block-scoped targeting/mobile state from the startup try.
 // DEV101 is after its catch; inserting there only exposes hoisted functions.
 out=inject(out,2,read('input-state.js')+'\n'+read('client-pet.js')+'\n'+read('client-ui.js')+'\n'+read('client-input.js')+'\nconst kaltsitStyle201=document.createElement("style");kaltsitStyle201.id="kaltsitStyle201";kaltsitStyle201.textContent='+JSON.stringify(read('client-style.css'))+';document.head.append(kaltsitStyle201);','window.__EXPANSION.ready=true;scoreInit();');
 new vm.Script(out,{filename:'kaltsit201-runtime.js'});assert.equal(stripRuntime(out),stripRuntime(source),'Kaltsit patch must be exactly reversible');return out;
}
module.exports={patchRuntime,stripRuntime,normalizeAssets,MARKERS};
