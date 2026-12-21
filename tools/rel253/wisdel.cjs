'use strict';
// REL253-05. Real attacks against a living outer tower with E and R active.
// Include unempowered hits across operator levels and Q's summoned attack stat.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const c=require('../../docs/project-state.json').candidate;
assert.equal(c.version,'2.5.3');
const file=path.resolve('tools/combat254/test-wisadel.cjs'),src=fs.readFileSync(file,'utf8');
process.argv[2]=c.game;
const {fixture,engine,cores,runtimeSHA256}=new Function('require','__filename',src.slice(0,src.indexOf('function check(C,old)'))+'return {fixture,engine,cores,runtimeSHA256}')(require('module').createRequire(file),file);
assert.equal(runtimeSHA256,c.fingerprint.runtimeSHA256);
function run(body){
 const C=engine(body);
 function hit(slot,rank,level=18){
  const {m,p,u,order,step,launches}=fixture(C);
  p.level=level;if(slot>=0)p.skillLv[slot]=rank;
  m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
  if(slot===2)m.ewState195(p).reserveQuarters=4;
  if(slot>=0)assert(m.intent(p.id,{type:'skill',i:slot,p:slot?{x:u.x,z:u.z}:{x:p.x+4,z:p.z+4}}));
  if(!slot){
   const shadow=m.ewShadows195(p)[0];assert(shadow);
   assert(Math.abs(shadow.ad-p.ad*(.55+.05*rank))<.0001);
   return shadow.ad;
  }
  assert(order());step(24);assert.equal(launches().length,slot===1?3:1);
  assert(u.alive&&u.hp<u.maxHp);return u.maxHp-u.hp;
 }
 const series={basic:[1,6,12,18].map(l=>hit(-1,0,l)),q:[1,2,3,4,5].map(k=>hit(0,k)),e:[1,2,3,4,5].map(k=>hit(1,k)),r:[1,2,3].map(k=>hit(2,k))};
 for(const [label,values] of Object.entries(series))assert(values.every((x,i)=>!i||x>values[i-1]),label+JSON.stringify(values));
 return series;
}
const server=run(cores.server),offline=run(cores.offline);assert.deepEqual(server,offline);console.log(server);
fs.writeFileSync('reports/rel253/b1/wisdel.json',JSON.stringify({passed:true,runtimeSHA256,server,offline,script:W.fileHash(__filename),fixture:W.fileHash(file)},null,2)+'\n');
