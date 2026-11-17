'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {replacement}=require('../art-source/network199/client-clock.cjs');
function client(){
 const ctx={LAN:{},BUFFER41:500,HOLD41:60,Number,Math,Map,Set};
 vm.createContext(ctx);vm.runInContext(replacement,ctx);
 return ctx;
}
function feed(ctx,t,x,recv){ctx.feed41({time:t/1000,units:[{id:'unit',x,z:0}]},recv);}
function frame(ctx,v,now){ctx.interp41(v,now);return v.x;}
function makeView(){return{x:0,z:0,net:{id:'unit'}};}
{
 const c=client(),v=makeView();feed(c,0,0,0);feed(c,100,1,100);
 for(let t=100;t<=296;t+=4)frame(c,v,t);
 const before=v.x;feed(c,200,2,300);const after=frame(c,v,300);
 assert(after>=before-1e-9,'A late packet must not rewind a unit continuously moving forward');
 for(let t=304;t<500;t+=4)frame(c,v,t);
 assert(v.x>before,'Rendering resumes once the delayed stream catches up');
}
{
 const c=client(),v=makeView();feed(c,0,0,0);feed(c,100,1,100);
 for(let t=100;t<4000;t+=16)frame(c,v,t);
 assert(c.LAN.pos41.get('unit').render199<=220,'A long connection pause must not accumulate prediction debt');
 const before=v.x;feed(c,200,2,4000);for(let t=4000;t<4300;t+=16)frame(c,v,t);
 assert(v.x>before,'The renderer recovers after a long pause');
}
{
 const c=client(),v=makeView();feed(c,0,0,0);feed(c,100,1,100);feed(c,200,1,200);
 for(let t=200;t<500;t+=16)frame(c,v,t);
 assert(Math.abs(v.x-1)<.02,'A stopped unit settles without drifting');
 feed(c,300,0,500);for(let t=500;t<850;t+=16)frame(c,v,t);
 assert(v.x<.1,'A real direction reversal is still rendered');
}
{
 const c=client(),v=makeView();feed(c,0,0,0);feed(c,100,1,100);frame(c,v,180);
 const b=c.LAN.pos41.get('unit');assert(Number.isFinite(b.render199));
 feed(c,200,20,200);assert.equal(b.length,1,'A large displacement resets sample history');
 assert.equal(b.render199,undefined,'A teleport resets the render clock');
 for(let t=200;t<500;t+=16)frame(c,v,t);
 assert(Math.abs(v.x-20)<.02,'The view reaches its actual teleport destination');
 feed(c,50,21,600);assert.equal(b.render199,undefined,'A restarted simulation clock resets stale time');
 c.feed41({time:.1,units:[]},650);assert(!c.LAN.pos41.has('unit'),'Invisible or removed entities release their clocks');
 feed(c,0,3,700);assert.equal(c.LAN.pos41.get('unit').length,1,'Reappearance begins a fresh timeline');
}
{
 const c=client(),v=makeView();feed(c,0,0,0);feed(c,100,1,100);frame(c,v,200);
 const t=c.LAN.pos41.get('unit').render199;feed(c,100,1,220);frame(c,v,220);
 assert(c.LAN.pos41.get('unit').render199>=t,'Repeated timestamps cannot rewind the render clock');
}
console.log('PASS network199 interpolation: late snapshots, disconnect, stop/turn, teleport, reset, duplicate');
