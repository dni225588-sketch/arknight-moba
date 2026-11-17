'use strict';
// Run exactly the installed server and embedded core, patched in memory only.
const fs=require('node:fs'),path=require('node:path');
const filename=path.resolve(__dirname,'../../../tools/audit-talulah202-multivision.cjs');
const original=fs.readFileSync(filename,'utf8'),prefix=original.slice(0,original.indexOf('for(const [name,C] of Object.entries(engines))'));
const body=`
for(const [name,C] of Object.entries(engines)){
 const {m,p,ally,e}=fixture(C);ally.hero='talulah';ally.x=5;ally.z=0;
 assert(m.intent(p.id,{type:'talulahExtra',target:ally.id}));step(m,6);assert(ally.talulahShields202?.['e:p']);
 assert(m.skill(ally,1,ally));assert(ally.talulahShields202?.['w:ally']);
 // After the event retention window, all currently visible shield layers must
 // be independently recoverable from an ordinary filtered snapshot.
 step(m,31);const now=m.snapshot('A'),row=now.units.find(u=>u.id===ally.id);
 assert(!now.events.some(e=>e.type==='talulah202'&&e.phase==='shield'),'shield event still within retention window');
 const layers=row.talulahShieldLayers202;assert.equal(layers.length,2);assert.deepEqual(layers.map(l=>[l.owner,l.kind]).sort(),[['ally','w'],['p','e']]);
 for(const l of layers){const actual=ally.talulahShields202[l.kind+':'+l.owner];assert.equal(l.value,actual.value);assert(Math.abs(l.remaining-(actual.until-m.t))<1e-7);assert(l.remaining>0);}
 const eBefore=layers.find(l=>l.owner==='p').value;m.damage(e,ally,20,false,true);
 const damaged=m.snapshot('A').units.find(u=>u.id===ally.id).talulahShieldLayers202;assert(damaged.find(l=>l.owner==='p').value<eBefore,'actual remaining strength not reflected');
 // A visible shielded hero cannot identify an unseen caster via its layers or
 // marks. Its aggregate shield can remain visible without owner attribution.
 ally.talulahMarks202={p:{n:2,until:m.t+1}};m.visible=(team,u)=>!(team==='E'&&u?.id==='p');
 const enemy=m.snapshot('E'),target=enemy.units.find(u=>u.id===ally.id);assert(target);assert(!enemy.units.some(u=>u.id==='p'));
 assert(!target.talulahShieldLayers202?.some(l=>l.owner==='p'));assert(!Object.hasOwn(target.talulahMarks202||{},'p'));assert(target.talulahShield202>0);
 assert(!JSON.stringify({layers:target.talulahShieldLayers202,marks:target.talulahMarks202}).includes('"p"'));
 // Spectator transport serializes the captured frame, not a live reference.
 m.visible=()=>true;const frame=JSON.stringify(m.snapshot()),spectator=JSON.parse(frame),old=spectator.units.find(u=>u.id===ally.id).talulahShieldLayers202;
 assert.equal(old.length,2);const capturedTime=spectator.time;step(m,100);
 assert(!m.snapshot().units.find(u=>u.id===ally.id).talulahShieldLayers202);assert.equal(JSON.parse(frame).time,capturedTime);assert.deepEqual(JSON.parse(frame).units.find(u=>u.id===ally.id).talulahShieldLayers202,old);
 // Dead caster/target and stale life cannot be reconstructed even before the
 // next cleanup tick.
 const x=fixture(C);x.ally.hero='talulah';assert(x.m.intent(x.p.id,{type:'talulahExtra',target:x.ally.id}));step(x.m,6);assert(x.m.skill(x.ally,1,x.ally));
 x.m.talulahState202(x.p).life++;let live=x.m.snapshot().units.find(u=>u.id===x.ally.id).talulahShieldLayers202;assert.deepEqual(live.map(l=>l.owner),['ally'],'stale caster life leaked');
 x.m.talulahState202(x.p).life--;x.p.alive=false;live=x.m.snapshot().units.find(u=>u.id===x.ally.id).talulahShieldLayers202;assert.deepEqual(live.map(l=>l.owner),['ally']);
 x.ally.alive=false;const dead=x.m.snapshot().units.find(u=>u.id===x.ally.id);assert(!dead.talulahShieldLayers202&&!dead.talulahShield202);
 console.log('PASS '+name+' shield rejoin, damage, visibility, simultaneous owners, death, expiry and delayed frame');
}
`;
new Function('require','__dirname',prefix+'\n'+body)(require('node:module').createRequire(filename),path.dirname(filename));
