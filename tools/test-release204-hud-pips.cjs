'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),H=require('../art-source/release204/hud-rank-pips.cjs');
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.className='';this.on=false;this.classList={toggle:(name,value)=>{assert.equal(name,'on');this.on=value;}};}
 appendChild(e){this.children.push(e);e.parentElement=this;return e;}
 setAttribute(k,v){this.attrs[k]=v;}
 get lastElementChild(){return this.children.at(-1);}
 remove(){this.parentElement.children.splice(this.parentElement.children.indexOf(this),1);}
 querySelector(selector){if(selector==='.t204-rank-pips')return this.children.find(e=>e.className==='t204-rank-pips')||null;if(selector==='[data-talulah-skill]')return this.children.find(e=>e.dataset.talulahSkill)||null;throw Error('Unknown selector '+selector);}
 querySelectorAll(selector){assert.equal(selector,'i.on');return this.children.filter(e=>e.tagName==='i'&&e.on);}
}
const buttons={},states={};for(const a of ['q','w','extra','r']){const wrap=new Element('div'),button=wrap.appendChild(new Element('button'));button.dataset.talulahSkill=a;buttons[a]=button;states[a]={label:a,max:a==='r'?3:5,rank:a==='extra'?1:0};}
const field={querySelector:s=>buttons[/"([a-z]+)"/.exec(s)[1]],querySelectorAll:s=>{assert.equal(s,'.t204-rank-pips');return Object.values(buttons).flatMap(b=>b.parentElement.children.filter(e=>e.className==='t204-rank-pips'));}};
const sandbox={document:{createElement:t=>new Element(t),head:new Element('head')},window:{},field,enabled:true,renderHud:()=>17,state201:a=>states[a]};
vm.createContext(sandbox);vm.runInContext(H.CODE,sandbox,{timeout:1000});
const draw=()=>sandbox.renderHud(),inspect=()=>JSON.parse(JSON.stringify(sandbox.window.__TALULAH_HUD_RANK204.inspect()));
assert.equal(draw(),17);let got=inspect();assert.deepEqual(got.rows.map(r=>[r.action,r.count,r.lit]),[['q',5,0],['w',5,0],['extra',5,1],['r',3,0]]);
const refs=field.querySelectorAll('.t204-rank-pips').map(e=>[e,...e.children]),first={writes:got.writes,created:got.created};for(let i=0;i<100;i++)draw();got=inspect();assert.equal(got.writes,first.writes);assert.equal(got.created,first.created);assert(refs.every((row,i)=>row.every((e,j)=>e===[field.querySelectorAll('.t204-rank-pips')[i],...field.querySelectorAll('.t204-rank-pips')[i].children][j])));
states.q.rank=1;states.extra.rank=2;draw();got=inspect();assert.equal(got.writes,first.writes+2);assert.equal(got.rows.find(x=>x.action==='q').lit,1);assert.equal(got.rows.find(x=>x.action==='extra').lit,2);
for(const s of Object.values(states))s.rank=s.max;draw();got=inspect();assert.deepEqual(got.rows.map(r=>[r.count,r.lit]),[[5,5],[5,5],[5,5],[3,3]]);assert.equal(got.created,4);
assert(!H.CODE.includes('replaceChildren'));assert(H.CSS.includes('pointer-events:none!important'));assert(H.CSS.includes('height:55px'));assert(H.CSS.includes('width:calc(36 * var(--t204-u))'));
console.log(JSON.stringify({passed:true,task:'HUD-002',checks:['actual-layer-code-in-dom-fixture','rank-zero-and-automatic-one','rank-one-and-automatic-growth','full-rank-5-5-5-3','100-steady-frames-no-dom-rebuild-or-state-writes','node-identity-stable','touch-transparent-strips'],limitations:['This DOM fixture does not validate browser layout or visuals. Actual browser matrix is separate.']}));
