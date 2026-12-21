'use strict';
// OP250-08. Keep the released Q velocity, point of convergence, level and damage rules.
function patch(core){
  const begin=core.indexOf('/* THERESIS_HERO_BEGIN */'),end=core.indexOf('/* THERESIS_HERO_END */',begin);
  if(begin<0||end<begin||core.includes('/* THER250 */'))throw Error('Theresis core boundary mismatch');
  let body=core.slice(begin,end);
  function replace(needle,next){
    if(body.indexOf(needle)<0||body.indexOf(needle)!==body.lastIndexOf(needle))throw Error('Theresis anchor mismatch '+needle);
    body=body.replace(needle,()=>next);
  }
  const source=fn=>fn.toString();
  function aim250(source,origin,pt,until,backup){
    let dx=pt.x-origin.x,dz=pt.z-origin.z;
    let len=Math.hypot(dx,dz);
    // Q converges on a single world point. A shade directly under the cursor
    // uses its owner's direction, the same fallback as launchQ.
    if(len<.001&&backup){dx=backup.x;dz=backup.z;len=Math.hypot(dx,dz);}
    if(!Number.isFinite(len)||len<.001)return null;
    source.theresisAim250={x:dx/len,z:dz/len,until};
    source.face=(Math.abs(dz)>.0001?dz:dx)>=0?1:-1;
    return {...source.theresisAim250};
  }
  replace('  function castAnimation(m,p,i) {','  /* THER250 */ '+source(aim250)+'\n  function castAnimation(m,p,i) {');
  replace('hero:HERO,slot:i,x:p.x,z:p.z','hero:HERO,slot:i,x:p.x,z:p.z,...(i===0?{theresisAim250:{...p.theresisAim250}}:{})');
  replace('const at=point(pt);if(D(p,at)<.001)return false;',
    'const at=point(pt);if(Math.abs(at.x)>=1000||Math.abs(at.z)>=1000||D(p,at)<.001)return false;aim250(p,p,at,m.t+V.q.windup+.5);');
  replace("origins.set(u.id,point(u));u.anim='attack';","origins.set(u.id,point(u));aim250(u,u,at,c.launchAt+.5,p.theresisAim250);u.anim='attack';");
  replace("if(clone){source.anim='attack';","aim250(source,origin,b.toPoint,m.t+.5);if(clone){source.anim='attack';");
  replace('speed:V.q.speed,launchAt:b.launchAt,...data','speed:V.q.speed,launchAt:b.launchAt,...((phase===\'cast\'||phase===\'launch\')&&source.theresisAim250?{theresisAim250:{...source.theresisAim250}}:{}),...data');
  const protect=function installTheresisVisibility250(Match){
    const P=Match.prototype,base=P.snapshot;
    const is=u=>u?.hero==='theresis'&&u.kind==='hero'||u?.kind==='theresisClone';
    P.snapshot=function(team,...args){
      const snap=base.call(this,team,...args);
      let lookup,visible;
      const sources={};
      for(const row of snap.units){
        if(!is(row))continue;
        if(!lookup)lookup=new Map(this.units.map(v=>[v.id,v]));
        const u=lookup.get(row.id);
        if(!u)continue;
        const a=u.theresisAim250;
        // Explicit null resets the field in unitDelta41, including on death.
        row.theresisAim250=u.alive&&a&&a.until>this.t+1e-7?{...a}:null;
        if(row.theresisAim250)row.face=(Math.abs(a.z)>.0001?a.z:a.x)>=0?1:-1;
        if(!team||team===u.team){
          const other=u.team==='A'?'E':'A',inside=!!u.alive&&!!BRUSH9.at(this.map,u);
          // Reuse the authoritative visibility query, including detector range,
          // allies in the same brush, attack exposure and item reveals.
          const hidden=inside&&!this.visible(other,u,sources[other]||(sources[other]=this.visionSources(other)));
          row.theresisBrush250={inside,hidden};
        }else if(row.theresis?.r){
          visible=visible||new Set(snap.units.map(v=>v.id));
          row.theresis.r.cloneIds=row.theresis.r.cloneIds.filter(id=>visible.has(id));
        }
      }
      if(team){
        // Roster persists after units leave vision. It must not cache a hidden
        // cast point, shield or shade list, even on full snapshots/reconnects.
        for(const row of snap.roster)if(row.hero==='theresis'&&row.team!==team){
          delete row.theresis;delete row.shield;
        }
        if(snap.events.some(e=>e.type==='theresisR'&&e.cloneId)){
          visible=visible||new Set(snap.units.map(v=>v.id));
          snap.events=snap.events.filter(e=>e.type!=='theresisR'||!e.cloneId||visible.has(e.cloneId));
        }
      }
      return snap;
    };
  };
  return core.slice(0,begin)+body+core.slice(end)+'\n;('+source(protect)+')(Match);\n';
}
module.exports={patch};
