'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-diagonal-navigator.cjs');let source=fs.readFileSync(file,'utf8');
for(const [a,b] of [['edge-diagonal-experiment.cjs','edge-diagonal-multi-experiment.cjs'],['for(let i=4;i<10;i++)','for(const i of [4,5,6,7,8,9,32,33,34,35,36,38,39,40,41])'],['for(let i=5;i<=6;i++)','for(const i of [5,6,30,31,34,35])']]){assert.equal(source.split(a).length,2,a);source=source.replace(a,b);}
const marker='console.log(JSON.stringify({passed:true,realNavigator:true,';assert.equal(source.split(marker).length,2);
const extra=`
const conf=JSON.parse(JSON.stringify(cfg));conf.map=def.map;conf.solids=def.solids;
const match=new Core.Match(conf,[{id:'edge-a',team:'A',hero:'chen'},{id:'edge-b',team:'E',hero:'chen'}],{fillAI:false});
const hero=match.players.find(p=>p.id==='edge-a');assert(hero);let movedSamples=0,movementSteps=0;
for(const i of [5,30,34]){
 const p=diagonal[i],q=diagonal[i+1];
 for(const frac of [.2,.5,.8]){
  const target={x:p.x+(q.x-p.x)*frac,z:p.z+(q.z-p.z)*frac};let start=null;
  for(let k=0;k<32;k++){const t=k*Math.PI/16,x=target.x+Math.cos(t)*1.7,z=target.z+Math.sin(t)*1.7;if(match.nav.walkClear24(x,z)&&match.nav.walkLine24({x,z},{x:x+(target.x-x)*.15,z:z+(target.z-z)*.15})){start={x,z};break;}}
  if(!start)continue;hero.x=start.x;hero.z=start.z;hero.alive=true;hero.stun=0;hero.root23=0;hero.slow=0;hero.target=null;hero.dest=null;
  for(let step=0;step<40;step++){const before={x:hero.x,z:hero.z};match.t+=.05;match.tickNo++;match.move(hero,target.x,target.z,.05);assert(match.nav.walkClear24(hero.x,hero.z),'hero entered collision');assert(match.nav.walkLine24(before,{x:hero.x,z:hero.z}),'hero crossed collision');movementSteps++;}
  movedSamples++;
 }
}
assert(movedSamples>=3,'insufficient real Match.move approaches');console.log(JSON.stringify({realMatchMove:true,approaches:movedSamples,movementSteps,collisionChanged:false}));
`;
source=source.replace(marker,extra+'\n'+marker);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
