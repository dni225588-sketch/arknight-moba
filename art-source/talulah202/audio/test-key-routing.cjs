'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const input=require('../input-prototype/controller.js');
const src=fs.readFileSync('art-source/talulah202/runtime-preview/client-hook.js','utf8');
const begin=src.indexOf("window.addEventListener('keydown',e=>{if(!enabled||e.isComposing"),end=src.indexOf('\n',begin);
assert(begin>=0&&end>begin,'keydown hook missing');
const commands=[];let enabled=true,scheme='prts',alive=true,handler=null;const adapter=input.make({world:()=>({actor:{id:'hero',alive,x:0,z:0},units:[],wRemaining:0}),send:c=>commands.push(c)});adapter.configure('prts');const fakeWindow={addEventListener:(type,cb)=>{assert.equal(type,'keydown');handler=cb}};
const setEnabled=new Function('window','adapter','currentScheme','isEnabled',`let enabled=isEnabled();${src.slice(begin,end)};return v=>enabled=v`)(fakeWindow,adapter,()=>scheme,()=>enabled);
function fire(code,opts={}){let prevented=0,stopped=0;const e={code,repeat:!!opts.repeat,isComposing:!!opts.composing,target:opts.target||{tagName:'DIV'},preventDefault(){prevented++},stopImmediatePropagation(){stopped++}};handler(e);return{prevented,stopped}}
assert.deepEqual(fire('Space'),{prevented:1,stopped:1});assert.deepEqual(commands.map(x=>x.i),[1]);
assert.deepEqual(fire('Space',{repeat:true}),{prevented:1,stopped:1});assert.equal(commands.length,1,'key repeat must not recast');
assert.deepEqual(fire('KeyE'),{prevented:1,stopped:1});assert.equal(commands.length,1,'old key must not reach base skill');
assert.deepEqual(fire('KeyW'),{prevented:0,stopped:0},'W movement must pass through');assert.deepEqual(fire('Space',{target:{tagName:'INPUT'}}),{prevented:0,stopped:0});
alive=false;assert.deepEqual(fire('Space'),{prevented:1,stopped:1},'disabled cast must not fall through');assert.equal(commands.length,1);alive=true;
scheme='lol';adapter.configure('lol');assert.deepEqual(fire('KeyW'),{prevented:1,stopped:1});assert.deepEqual(commands.map(x=>x.i),[1,1]);assert.deepEqual(fire('KeyE'),{prevented:1,stopped:1});assert.equal(adapter.pending,'extra');assert.deepEqual(fire('Space'),{prevented:0,stopped:0},'LOL space must reach original camera handler');
setEnabled(false);assert.deepEqual(fire('KeyE'),{prevented:0,stopped:0},'other heroes must retain original keys');assert.deepEqual(fire('Space'),{prevented:0,stopped:0},'other heroes retain space');
console.log(JSON.stringify({passed:true,checks:['PRTS Space activates W','repeat and unavailable cast consumed','old E blocked','W movement passes','editable inputs pass','LOL E/W and Space passthrough']}));
