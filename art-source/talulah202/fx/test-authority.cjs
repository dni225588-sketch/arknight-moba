'use strict';
// Reuse the independent two-engine match fixture, without its report writer.
const fs=require('node:fs'),path=require('node:path');
const original=fs.readFileSync(path.join(__dirname,'../../../tools/audit-talulah202-multivision.cjs'),'utf8');
const prefix=original.slice(0,original.indexOf('for(const [name,C] of Object.entries(engines))'));
const body=`
for(const [name,C] of Object.entries(engines)){
  for(const lethal of [false,true]){
    const {m,p,e}=fixture(C);e.hp=lethal?1:1e6;const expected={x:e.x,z:e.z};
    assert(m.skill(p,0,p));p.cd=0;p.attack188=null;assert.notEqual(m.attack(p,e),false);
    for(let i=0;i<16&&!m.events.some(x=>x.type==='talulah202'&&x.phase==='qHit');i++)step(m,1);
    const q=m.events.find(x=>x.type==='talulah202'&&x.phase==='qHit');assert(q,'Q event missing');
    assert.deepEqual({x:q.impactX,z:q.impactZ},expected);if(lethal)assert(!e.alive);
    e.x+=12;e.z+=5;const visible=m.snapshot('A').events.find(x=>x.id===q.id);
    assert(visible,'visible victim event missing');assert.deepEqual({x:visible.impactX,z:visible.impactZ},expected,'impact moved after damage');
    m.visible=(team,u)=>!(team==='A'&&u?.id===e.id);assert(!m.snapshot('A').events.some(x=>x.id===q.id),'hidden victim impact leaked');
    m.visible=(team,u)=>!(team==='E'&&u?.id===p.id);assert(!m.snapshot('E').events.some(x=>x.id===q.id),'hidden caster impact leaked');
  }
  console.log('PASS '+name+' Q authoritative impact, movement, lethal hit and filtered visibility');
}`;
new Function('require','__dirname',prefix+'\n'+body)(require('node:module').createRequire(path.join(__dirname,'../../../tools/audit-talulah202-multivision.cjs')),path.join(__dirname,'../../../tools'));
