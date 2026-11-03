'use strict';
// Read-only source views. Later releases are peeled only for bounded installer
// proofs; execution and file reads always retain the installed product bytes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('./jian186-patch-utils.cjs');
const root=path.resolve(__dirname,'..');
const ACCEPTED197='2dc0b14a984ad976e085164f1425aca0fb01e3c9069b7adfbb52fa95fb4d2182';
const ACCEPTED196='398145e5030a44b3ab47982c3b08a9f2beddc8a5b8020fae5713741fb39a0eb0';
function read(game=path.join(root,'game')){
 const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),runtime=U.linkedRuntime(html),source=fs.readFileSync(path.join(game,'assets',runtime),'utf8');
 return{game,html,runtime,source};
}
function serialLoader(game,html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8')){
 const tags=[...html.matchAll(/<script\b[^>]*>/gi)].map(match=>match[0]).filter(tag=>/\bsrc=["']assets\/bootstrap(?:197|199)-[a-f0-9]+\.js["']/i.test(tag));
 assert.equal(tags.length,1,'One explicit supported serial loader is required');
 const name=tags[0].match(/\bsrc=["']assets\/(bootstrap(?:197|199)-[a-f0-9]+\.js)["']/i)[1],runtime=U.linkedRuntime(html);
 assert(tags[0].includes('assets/'+runtime),'The serial loader must declare the installed runtime explicitly');
 const source=fs.readFileSync(path.join(game,'assets',name),'utf8'),match=source.match(/const groups=(\[[\s\S]*?\]),pending=new Map/);assert(match,'Serial data groups are required');
 assert(U.sha256(source).startsWith(name.match(/-([a-f0-9]+)\.js$/)[1]),'Serial loader content-hash filename must match its actual bytes');
 const groups=JSON.parse(match[1]);assert.equal(groups.reduce((count,group)=>count+group.objects.length,0),46,'All 46 original data objects must remain present');assert.equal(groups.at(-1).runtime,'assets/'+runtime);
 return{name,source,groups,runtime,tag:tags[0]};
}
function old198(s){return s.replaceAll('ark-moba-release-198','ark-moba-release-197').replace("c.version='1.9.8';c.build='ark-moba-release-197'","c.version='1.9.7';c.build='ark-moba-release-197'");}
function new198(s){return s.replaceAll('ark-moba-release-197','ark-moba-release-198').replace("c.version='1.9.7';c.build='ark-moba-release-198'","c.version='1.9.8';c.build='ark-moba-release-198'");}
function peelTo197(source){
 const outer=source.includes('ark-moba-release-199')?require('./client199-proof-layers.cjs').peel199Runtime(source):{bare:source,restore:s=>s,changed:false};
 let bare=outer.bare,restore198=s=>s;
 if(bare.includes('/* AI_RETREAT198_CORE_BEGIN */')||bare.includes('/* PLAYER_OVERVIEW_REMOVAL198_BEGIN */')){
  const AI=require('../art-source/ai-retreat198/patch.cjs'),V=require('../art-source/ai-retreat198/vision.cjs');
  assert(bare.includes(AI.BEGIN)&&bare.includes(V.BEGIN),'All AI198 and overview-removal additions are required');
  const input=bare,withoutVision=V.stripRuntime(input);assert.equal(V.patchRuntime(withoutVision),input,'Exact installed overview inverse required');
  const withoutAI=AI.stripRuntime(withoutVision);assert.equal(AI.patchRuntime(withoutAI),withoutVision,'Exact installed AI198 inverse required');
  bare=old198(withoutAI);assert.equal(new198(bare),withoutAI,'Only the exact 198 release identity may be normalized');
  restore198=s=>V.patchRuntime(AI.patchRuntime(new198(s)));assert.equal(restore198(bare),input,'Whole AI198 restoration must preserve every original byte');
 }
 const restore=s=>outer.restore(restore198(s));assert.equal(restore(bare),source,'Every later installed layer must restore byte-for-byte');
 return{bare,restore,changed:bare!==source};
}
function accepted197(source){const view=peelTo197(source);assert.equal(U.sha256(view.bare),ACCEPTED197,'The exact accepted historical 197 source must be recovered');return view.bare;}
function baseline196(game){
 const source=accepted197(read(game).source),modules=['pc-load','render','dom','fx-budget','logos-idle'].map(name=>require('../art-source/optimization197/'+name+'.cjs'));
 const normalized=source.replaceAll('ark-moba-release-197','ark-moba-release-196').replace("c.version='1.9.7';c.build='ark-moba-release-196'","c.version='1.9.6';c.build='ark-moba-release-196'");
 let plain=normalized;for(const module of [...modules].reverse())plain=module.stripRuntime(plain);
 assert.equal(U.sha256(plain),ACCEPTED196,'Exact accepted 196 source must be recovered');
 let reapplied=plain;for(const module of modules)reapplied=module.patchRuntime(reapplied);assert.equal(reapplied,normalized,'All installed 197 transforms must restore every byte');return plain;
}
module.exports={read,serialLoader,peelTo197,accepted197,baseline196,ACCEPTED197,ACCEPTED196};
