'use strict';

// B4 embeds the installer in the browser and the server. Assemble both from
// the same checked edits, and stop if its historical source no longer matches.
function applyOperatorCombat(source) {
  let result = source;
  function replace(before, after) {
    const first = result.indexOf(before);
    if (first < 0 || result.indexOf(before, first + before.length) >= 0) {
      throw new Error('HEX-008 combat source mismatch: ' + before);
    }
    result = result.slice(0, first) + after + result.slice(first + before.length);
  }

  replace(
    'const enabled=m=>m.hex206?.enabled===true;',
    "const enabled=m=>m.hex206?.enabled===true;\n const operator=(m,u)=>m.hexOperator208(u);"
  );
  // A summoned clone may carry a hero identifier. Only a roster member can
  // own a combat card or receive its derived effect.
  replace('enabled(m)&&!!p&&!!(m.hexHas206', 'enabled(m)&&operator(m,p)&&!!(m.hexHas206');
  replace("if(!enabled(m)||p?.kind!=='hero'||['kaltsit'", "if(!enabled(m)||!operator(m,p)||['kaltsit'");
  replace('alive(u)&&u!==p&&u.team!==p.team', 'operator(m,u)&&alive(u)&&u!==p&&u.team!==p.team');
  replace('m.units.filter(u=>enemy(m,p,u,at,r))', 'm.players.filter(u=>enemy(m,p,u,at,r))');
  replace('if(!alive(p)||!alive(u)||u.team===p.team||!(n>0))', 'if(!operator(m,p)||!operator(m,u)||!alive(p)||!alive(u)||u.team===p.team||!(n>0))');
  replace('if(!alive(p)||!alive(u)||u.hexKnight206||u.hexMirror206)return 0;', 'if(!operator(m,u)||!alive(p)||!alive(u))return 0;');
  replace('if(!alive(p)||!alive(u)||u.hexKnight206||u.hexMirror206)return;', 'if(!operator(m,u)||!alive(p)||!alive(u))return;');
  replace('if(!enabled(this))return result;const own=state(p);', 'if(!enabled(this)||!operator(this,p))return result;const own=state(p);');
  replace("if(!has(this,p,'UC10')||u?.kind!=='hero'", "if(!has(this,p,'UC10')||!operator(this,u)");
  replace("if(r?.type==='flesh_mutation'&&p.kind==='hero')", "if(r?.type==='flesh_mutation'&&operator(this,p))");
  replace("if(u.kind==='hero'&&state(u).rejection?.type==='flesh_mutation')", "if(operator(this,u)&&state(u).rejection?.type==='flesh_mutation')");
  replace('if(alive(u)&&u.team!==p.team&&!structure(u))', 'if(operator(m,u)&&alive(u)&&u.team!==p.team)');
  replace('if(alive(u)&&!trueDmg){const f=world(this).fields.find', 'if(operator(this,u)&&alive(u)&&!trueDmg){const f=world(this).fields.find');
  replace('enabled(this)&&!magic?Math.max(0,value*(1-acid(this,u)))', 'enabled(this)&&!magic&&operator(this,u)?Math.max(0,value*(1-acid(this,u)))');

  replace('maxHp:Math.max(1,p.maxHp*.15)', "maxHp:Math.max(1,this.hexNativeAttribute208(p,'maxHp')*.15)");
  replace('n=1000+80*(p.level||1)+.3*p.maxHp;', "n=1000+80*(p.level||1)+.3*this.hexNativeAttribute208(p,'maxHp');");
  replace('ad:100+6*((p.level||1)-1)+.25*p.ad,armor:50,mr:20,range:4.5,speed:p.speed',
    "ad:100+6*((p.level||1)-1)+.25*this.hexNativeAttribute208(p,'ad'),armor:50,mr:20,range:4.5,speed:this.hexNativeAttribute208(p,'speed')");
  replace('u.speed=p.speed;u.ad=100+6*((p.level||1)-1)+.25*p.ad;u.maxHp=1000+80*(p.level||1)+.3*p.maxHp;',
    "u.speed=m.hexNativeAttribute208(p,'speed');u.ad=100+6*((p.level||1)-1)+.25*m.hexNativeAttribute208(p,'ad');u.maxHp=1000+80*(p.level||1)+.3*m.hexNativeAttribute208(p,'maxHp');");

  // Emit observes native AA hits even when the outer damage router skips
  // every other Hex callback for a non-operator. A target switch breaks
  // Lotus's consecutive-hit streak; it never starts one on the new minion.
  const primary = "if(id&&(primaryId===e.to||causal)&&!(context?.owner===p.id&&context.seen&&context.modified)&&controlledBasic(p,{slot:e.slot,empowered:p.oldBasic154?.skillActive}))e={...e,hexPrimaryHit206:true,hexProjectile206:id};";
  replace(primary, [
    "if(id&&(primaryId===e.to||causal)&&!(context?.owner===p.id&&context.seen&&context.modified)&&controlledBasic(p,{slot:e.slot,empowered:p.oldBasic154?.skillActive})){",
    "if(this.players.some(target=>target.id===e.to&&target.team!==p.team))e={...e,hexPrimaryHit206:true,hexProjectile206:id};",
    "else if(id==='P01'){const s=state(p);s.counter=0;s.target=null;}",
    "}"
  ].join(''));
  replace('info.n<=0||structure(u))return out;', 'info.n<=0||!operator(this,u)||u.team===p.team)return out;');

  // Active points and cosmetic projectiles remain legal world-space data.
  // Hero-only filtering is at impact/acquisition, never at the native AA or
  // native damage entry, so ordinary PvE and attacks against decoys survive.
  return result;
}
module.exports = {applyOperatorCombat};
