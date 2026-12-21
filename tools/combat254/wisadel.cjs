'use strict';
// COMBAT254-03. Wis'adel checks LOS twice (release and flight). A building's
// own closed hull must not count as a wall separating it from its attacker.
const assert=require('node:assert/strict');
function core(s) {
  function once(from,to) {
    const i=s.indexOf(from);
    assert(i>=0 && s.indexOf(from,i+from.length)<0, 'COMBAT254-03 anchor: '+from.slice(0,80));
    s=s.slice(0,i)+to+s.slice(i+from.length);
  }
  // Reuse the existing closed-polygon test, bounds and map revision cache.
  // The minion base-distance API keeps its default base-only contract.
  once('function baseFootprint193(m,u){\n  const nav=m.nav;if(!nav.arenaWalls160||!u||u.kind!==\'base\')return null;',
       `function baseFootprint193(m,u,allowTower254=false){
  const nav=m.nav;if(!nav.arenaWalls160||!u||(u.kind!=='base'&&!(allowTower254&&u.kind==='tower')))return null;`);
  const anchor=' P.baseFootprint193=function(u){';
  once(anchor,` /* COMBAT254_WISADEL_HULL */
 P.ewStructureLine254=function(a,b,u){
  const f=baseFootprint193(this,u,true);
  // Built-in tower hulls span at most 3.8 units from their centre.
  if(!f||!f.wall.id||u.kind==='tower'&&f.radius>4)return this.clearLine23(a,b);
  const n=Math.ceil(D(a,b)/.4);
  for(let j=1;j<n;j++){
   const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
   if(this.nav.near(x,z).some(s=>Math.hypot(s.x-x,s.z-z)<s.r+.3&&
      (s.sourceWall28!==f.wall.id||D(s,u)>f.radius+.001)))return false;
  }
  return true;
 };
`+anchor);
  once('distance(origin,u)<=range+1+EPS&&m.visible(p.team,u)&&m.clearLine23(origin,u);',
       `distance(origin,u)<=range+1+EPS&&m.visible(p.team,u)&&
      (origin===p&&(u.kind==='tower'||u.kind==='base')?m.ewStructureLine254(origin,u,u):m.clearLine23(origin,u));`);
  once('if(!m.clearLine23(q,next)){q.alive=false;continue;}',
       `if(!(q.source===p&&(u.kind==='tower'||u.kind==='base')?m.ewStructureLine254(q,next,u):m.clearLine23(q,next))){q.alive=false;continue;}`);
  return s;
}
function client(s) {
  // A prior key-label replacement joined the return keyword with the
  // function name. Both Wis'adel and Logos refresh this panel during play.
  const bad='b=model.button(unit(),i);returnlabel251(i)';
  assert.equal(s.split(bad).length,3,'COMBAT254-03 mobile descriptions');
  const title="summary.textContent='W 技能说明'";
  assert.equal(s.split(title).length,2,'COMBAT254-03 Wisadel detail title');
  const names="name=skill?.name||SKILL_VFX_DATA.wisdel?.[i]?.name";
  assert.equal(s.split(names).length,2,'COMBAT254-03 Wisadel skill names');
  // Shrink the scrollable text, never the touch targets. Limit these rules
  // to a visible, expanded operator panel. The exit button is optional.
  const cssAnchor='#ewSkillDetails195{margin:4px 0;';
  assert.equal(s.split(cssAnchor).length,2,'COMBAT254-03 mobile details CSS');
  const open=':is(#ewSkillDetails195,#logosSkillDetails195)[open]:not([hidden])';
  const menu='html.mobile149o #mobileMore149o:not([hidden]):has(>'+open+')';
  const css=menu+'{display:flex;flex-direction:column;max-height:calc(100vh - var(--m-safe-top,0px) - var(--m-safe-bottom,0px) - 64px);max-height:calc(100dvh - var(--m-safe-top,0px) - var(--m-safe-bottom,0px) - 64px);gap:4px;padding:8px;overflow-y:auto;touch-action:pan-y}'+
    menu+'>:is(strong,button){flex:none}'+
    '#mobileMore149o>'+open+'{flex:0 1 auto;min-height:52px;overflow-y:auto;touch-action:pan-y;margin:0}';
  return s.replaceAll(bad,'b=model.button(unit(),i);return label251(i)')
          .replace(cssAnchor,css+cssAnchor)
          .replace(names,"name=SKILL_VFX_DATA.wisdel?.[i]?.name||skill?.name")
          .replace(title,"summary.textContent='维什戴尔 · 技能说明'");
}
module.exports={core,client};
