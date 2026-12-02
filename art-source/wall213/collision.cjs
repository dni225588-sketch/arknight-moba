'use strict';

// Apply the same source changes to the authoritative and the embedded offline core.
const changes = [
  {
    name: 'Ines E landing',
    before: 'let end=pt;if(i===1){end=from;for(let t=.1;t<=len+.1;t+=.1){const k=Math.min(len,t),q={x:from.x+(pt.x-from.x)*k/len,z:from.z+(pt.z-from.z)*k/len};if(Math.max(Math.abs(q.x),Math.abs(q.z))>this.map.halfX-2||this.map.duel149h&&!this.nav.inside149h(q.x,q.z))break;if(!this.nav.near(q.x,q.z).some(w=>dist(w,q)<w.r+1.05))end=q;}if(dist(from,end)<.1)return false;}',
    after: `let end=pt;
  if(i===1){
   // Ines may cross a wall. Only the landing must be legal and within the cast.
   end=from;
   const steps=Math.ceil(len/.1);
   for(let n=steps;n>0;n--){
    const fraction=n/steps;
    const q=n===steps?pt:{x:from.x+(pt.x-from.x)*fraction,z:from.z+(pt.z-from.z)*fraction};
    if(this.nav.walkClear24(q.x,q.z)){end=q;break;}
   }
   if(dist(from,end)<.1)return false;
  }`
  },
  {
    name: 'Ines sentry placement',
    before: 'P.placeSentry149=function(p,point){const q=this.nav.resolve(point.x,point.z),u=this.add(',
    after: `P.placeSentry149=function(p,point){
  let q=this.nav.resolve(point.x,point.z);
  if(!this.nav.walkClear24(q.x,q.z)){
   if(!this.nav.walkClear24(p.x,p.z))return null;
   q=p;
  }
  const u=this.add(`
  },
  {
    name: 'Ines return destination',
    before: 'return this.sentries149(p).find(u=>dist(p,u)<=r+.001);',
    after: 'return this.sentries149(p).find(u=>dist(p,u)<=r+.001&&this.nav.walkClear24(u.x,u.z));'
  },
  {
    name: 'shared dash wall checks',
    before: 'const hits=this.nav.near(q.x,q.z).filter(s=>D(s,q)<s.r+1.05);if(hits.length){if(p.hero===\'mlynar\')continue;blocked+=.15;if(!thin||blocked>2.5||hits.some(s=>s.boss))break;}else{end=q;blocked=0;}',
    after: `if(this.nav.walkClear24(q.x,q.z)){end=q;blocked=0;continue;}
   if(p.hero==='mlynar')continue;
   blocked+=.15;
   if(!thin||blocked>2.5||this.nav.near(q.x,q.z).some(s=>s.boss&&D(s,q)<s.r+1.05))break;`
  },
  {
    name: 'active rocket navigation input',
    before: 'JUNGLE6.dash(p,pt,this.nav.s,this.map.halfX)',
    after: 'JUNGLE6.dash(p,pt,this.nav,this.map.halfX)'
  },
  {
    name: 'active rocket navigation',
    before: 'dash(a,b,solids,half=84){',
    after: 'dash(a,b,nav,half=84){'
  },
  {
    name: 'active rocket wall clearance',
    before: 'Math.abs(p.z)>half-3||solids.some(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.r+1.15)',
    after: 'Math.abs(p.z)>half-3||!nav.walkClear24(p.x,p.z)||(!nav.arenaWalls160&&nav.near(p.x,p.z).some(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.r+1.15))'
  }
];

function replaceOnce(source, name, before, after) {
  const index = source.indexOf(before);
  if (index < 0 || source.indexOf(before, index + before.length) !== -1) {
    throw new Error('Unexpected core source at ' + name);
  }
  return source.slice(0, index) + after + source.slice(index + before.length);
}

function patch(core) {
  for (const {name, before, after} of changes) core = replaceOnce(core, name, before, after);
  return core;
}

function strip(core) {
  for (const {name, before, after} of [...changes].reverse()) core = replaceOnce(core, name, after, before);
  return core;
}

module.exports = {patch, strip};
