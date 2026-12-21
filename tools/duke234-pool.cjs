'use strict';
// BOSS-234-19. Installed after the duel trial on both Match implementations.
// Keep the original towers, targets, damage attribution and warm-up progression.
const assert=require('node:assert/strict');
const edits=[
  ['this.bloodCourt234={owners,seq:0',`if(DukeTrial234.active(this.c)){
     for(const u of this.units)if(u.kind==='tower'&&u.team==='E'){
       u.dukePool234=true;
       u.name='血池防御塔';
     }
   }
   this.bloodCourt234={owners,seq:0`],
  ['v.attackInterval154=u.atkCd;', 'if(u.dukePool234)v.dukePool234=true;v.attackInterval154=u.atkCd;'],
  ['structure154:true,ox:p.x','structure154:true,...(p.dukePool234?{dukePool234:true}:{}),ox:p.x'],
  // Only the native confirmed structure impact reaches this branch. Dot ticks
  // and reflected damage must never trigger additional marks.
  ["this.emit({type:'structureHit154',from:p.id",`if(p.dukePool234)this.dukeMark234(p,u);
   this.emit({type:'structureHit154',...(p.dukePool234?{dukePool234:true}:{}),from:p.id`],
  // Share the existing per-source timer and stack cap. The heal remains inside
  // dukeBasic234, and the tower never becomes a hero or an owned summon.
  ['const c=this.bloodCourt234;let b=c.marks.find(',`this.dukeMark234(p,u);
 };
 P.dukeMark234=function(p,u){
   if(!p.alive||!u.alive||!ordinary(u))return;
   const c=this.bloodCourt234;let b=c.marks.find(`],
  ['if(!active(m,p)||!u.alive)return false;',`if(!u.alive||!p.alive||m.result)return false;
     const caster=p.dukePool234?c.owners.find(o=>o.team===p.team&&o.bot):p;
     if(!caster||(!p.dukePool234&&!active(m,p)))return false;
     const source234=p.dukePool234&&caster.court234?.body?.saved||caster;`],
  ['(10+level(p)*35+p.ap*.1)','(10+level(source234)*35+source234.ap*.1)']
];
function apply(core,undo){
  for(const [before,after] of undo?[...edits].reverse():edits){
    const from=undo?after:before,to=undo?before:after;
    const halves=core.split(from);
    assert.equal(halves.length,2,'BOSS-234-19 missing/ambiguous anchor '+from.slice(0,72));
    core=halves.join(to);
  }
  return core;
}
module.exports={patchPoolCore:text=>apply(text,false),stripPoolCore:text=>apply(text,true)};
