'use strict';
// COMBAT256-02. The Duke's blood occupies the mana channel, but mana items
// must not raise its cap and standard mana regeneration must not tick twice.
const assert=require('node:assert/strict');

function once(text,from,to) {
  const at=text.indexOf(from);
  assert(at>=0&&at===text.lastIndexOf(from),'Unexpected Duke source: '+from.slice(0,70));
  return text.slice(0,at)+to+text.slice(at+from.length);
}

function patchCore(core) {
  core=once(core,'p.maxMp=p.mp=100;', 'p.mp=p.maxMp;');
  core=once(core,'p.maxMp=100;p.mp=clamp(p.mp??100,0,100);',
    'const base=this.c.heroes[hero].base;p.maxMp=base.mp+base.mpPer*(p.level-1);p.mp=clamp(p.mp??p.maxMp,0,p.maxMp);');
  // Snap accumulated floating point drift at whole points (including the
  // guard threshold and the full bar after 40 seconds of regeneration).
  core=once(core,'d.mp=clamp(d.mp+n,0,100);',
    'const total=d.mp+n,whole=Math.round(total);d.mp=clamp(Math.abs(total-whole)<1e-8?whole:total,0,d.maxMp);');
  // Award the growth once, even on multi-level XP or a level gained when R
  // releases its borrowed body. Repeated stats() calls must never refund blood.
  core=once(core,'return old.levelUp.call(this,p,...a);',[
    'if(!p.court234)return old.levelUp.call(this,p,...a);',
    '   const previous=p.maxMp,out=old.levelUp.call(this,p,...a);',
    '   if(p.maxMp>previous)gain(p,p.maxMp-previous);',
    '   return out;'
  ].join('\n'));
  core=once(core,'if(!list.length)cost+=15;','if(!list.length)cost+=m.c.heroes[hero].skills[1].forceBlood;');
  // After releasing a borrowed body, d may point to an old saved copy.
  core=once(core,'if(p.alive)gain(p,dt*1.5);',
    'if(p.alive)gain(p,dt*(s.body?.saved||p).maxMp*m.c.heroes[hero].bloodRegenRatio);');
  core=once(core,'row.duke234={blood:(b?.saved||p).mp,',
    'row.duke234={blood:(b?.saved||p).mp,maxBlood:(b?.saved||p).maxMp,');
  return core;
}

function patch(ctx) {
  const h=ctx.cfg.heroes.duke234,original=JSON.stringify(h);
  assert.deepEqual([h.base.mp,h.base.mpPer,h.base.mpRegen],[100,0,0]);
  h.base.mpPer=4;
  h.bloodRegenRatio=.025;
  h.desc=once(h.desc,'每秒恢复1.5血液',
    '血液上限初始100，每升1级上限和当前值各增加4，18级上限168。每秒恢复上限的2.5%（2.5～4.2点）');
  const costs=[[18,19,20,21,22],[14,15,16,17,18],[55,60,65]];
  h.skills.forEach((skill,i)=>{
    skill.desc=once(skill.desc,'消耗'+skill.blood.join('/')+'血液','消耗'+costs[i].join('/')+'血液');
    skill.blood=costs[i];
  });
  const e=h.skills[1];
  e.forceBlood=10;
  e.desc=once(e.desc,'额外消耗15血液','额外消耗'+e.forceBlood+'血液');
  let rt=once(ctx.rt,'const DUKE_SPEC234='+original,'const DUKE_SPEC234='+JSON.stringify(h));
  rt=once(rt,'forceSummon()?15:0','forceSummon()?spec.skills[1].forceBlood:0');
  rt=once(rt,"'（含强召 +15）'","'（含强召 +'+spec.skills[1].forceBlood+'）'");
  rt=once(rt,"tacticalText(tacticalUI.mp,'血液 '+Math.floor(s.blood)+' / 100　'+guard);",[
    'const cap=s.maxBlood||LAN.me.maxMp||spec.base.mp;',
    "      tacticalText(tacticalUI.mp,'血液 '+Math.floor(s.blood)+' / '+cap+'　'+guard);"
  ].join('\n'));
  ctx.rt=once(rt,'Math.min(100,Math.max(0,s.blood))','Math.min(100,Math.max(0,s.blood*100/cap))');
}

module.exports={patchCore,patch};
